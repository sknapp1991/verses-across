"""Cross-language meaning check (text audit, part 3): every Bible and Quran version.

Two local multilingual models vote: BAAI/bge-m3 and sentence-transformers/LaBSE
(trained to match a sentence with its translation). For each verse we compare it
with the same verse in a reference version (Bible: KJV, Quran: Pickthall) and
with the reference's neighbours (+-1, +-2). A verse is flagged only when BOTH
models say a neighbour fits better than its own number: the sign of a shifted or
swapped verse. Leads to check against the source, never fixes.

Memory: only the reference's embeddings are kept; each version is embedded,
compared and dropped. Writes data/raw/text-audit/alignment-ml.json + .md.
Run:  .venv-tts/Scripts/python.exe -I scripts/audit/verse-alignment-ml.py [--only bible|quran]
"""
import json, os, sys, glob, time
from collections import defaultdict, Counter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
TEXTS = os.path.join(ROOT, "data", "texts")
OUT = os.path.join(ROOT, "data", "raw", "text-audit")
MODELS = [("BAAI/bge-m3", "5617a9f61b028005a4858fdac845db406aefb181"),
          ("sentence-transformers/LaBSE", "836121a0533e5664b21c7aacc5d22951f2b8b25b")]
REF = {"bible": "kjv", "quran": "pickthall"}
MARGIN = 0.04

def load(work, ver):
    out = {}
    for f in glob.glob(os.path.join(TEXTS, work, ver, "*", "*.json")):
        d = json.load(open(f, encoding="utf-8"))
        for x in d["verses"]:
            t = (x.get("t") or "").strip()
            if t and str(x["v"]).isdigit():
                out[(d["book"], int(d["chapter"]), int(x["v"]))] = t[:600]
    return out

def main():
    sys.stdout.reconfigure(encoding="utf-8")
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
    import torch
    from sentence_transformers import SentenceTransformer
    works = [w for w in REF if not only or w == only]
    votes = defaultdict(dict)  # (work,ver,key) -> {model: (same, best, bestn)}
    for name, rev in MODELS:
        m = SentenceTransformer(name, revision=rev, device="cuda")
        m.half(); m.max_seq_length = 256
        enc = lambda texts: m.encode(texts, batch_size=128, normalize_embeddings=True, convert_to_tensor=True, show_progress_bar=False)
        for work in works:
            ref = REF[work]
            R = load(work, ref); rk = sorted(R); RE = enc([R[k] for k in rk]); ri = {k: i for i, k in enumerate(rk)}
            for ver in sorted(os.listdir(os.path.join(TEXTS, work))):
                t0 = time.time()
                X = load(work, ver)
                if ver == ref:
                    continue
                keys = [k for k in sorted(X) if k in ri]
                if not keys: continue
                XE = enc([X[k] for k in keys])
                for j, k in enumerate(keys):
                    b, c, n = k
                    e = XE[j]
                    same = float(e @ RE[ri[k]])
                    best, bestn = -1.0, None
                    for d in (-2, -1, 1, 2):
                        kk = (b, c, n + d)
                        if kk in ri:
                            s = float(e @ RE[ri[kk]])
                            if s > best: best, bestn = s, n + d
                    votes[(work, ver, k)][name] = (round(same, 3), round(best, 3), bestn)
                print(f"{name.split('/')[-1]} {work}/{ver}: {len(keys)} verses, {time.time()-t0:.0f}s", file=sys.stderr, flush=True)
                del XE
            del RE
        del m; torch.cuda.empty_cache()
    flags = []
    for (work, ver, k), mv in votes.items():
        if len(mv) < 2: continue
        if all(best > same + MARGIN for same, best, _ in mv.values()):
            ns = {bn for _, _, bn in mv.values()}
            if len(ns) == 1:
                b, c, n = k
                flags.append(dict(work=work, version=ver, book=b, chapter=c, verse=n, neighbour=ns.pop(), scores={mm.split('/')[-1]: v[:2] for mm, v in mv.items()}))
    by = defaultdict(list)
    for f in flags: by[(f["work"], f["version"], f["book"], f["chapter"])].append(f["verse"])
    runs = []
    for (w, v, b, c), ns in by.items():
        ns.sort(); start = prev = ns[0]
        for n in ns[1:] + [None]:
            if n is not None and n == prev + 1: prev = n; continue
            runs.append(dict(work=w, version=v, book=b, chapter=c, start=start, end=prev, n=prev - start + 1))
            if n is not None: start = prev = n
    os.makedirs(OUT, exist_ok=True)
    json.dump(dict(flags=flags, runs=runs), open(os.path.join(OUT, "alignment-ml.json"), "w", encoding="utf-8"), ensure_ascii=False)
    cnt = Counter((f["work"], f["version"]) for f in flags)
    L = [f"# Cross-language alignment (bge-m3 + LaBSE agree)\n\n{len(flags)} flagged verses, {sum(1 for r in runs if r['n']>=2)} runs of 2+.\n", "## Flags per version\n"]
    L += [f"- {w}/{v}: {n}" for (w, v), n in cnt.most_common()]
    L.append("\n## Runs of 2+ (likely shifts), longest first\n")
    L += [f"- {r['work']}/{r['version']} {r['book']} {r['chapter']}:{r['start']}-{r['end']}" for r in sorted(runs, key=lambda r: -r["n"]) if r["n"] >= 2][:150]
    open(os.path.join(OUT, "alignment-ml.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")
    print("\n".join(L[:70]))

if __name__ == "__main__":
    main()
