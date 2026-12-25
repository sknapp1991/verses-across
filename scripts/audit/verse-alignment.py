"""Meaning-alignment check for the English Bibles (text audit, part 2).

For each verse of each English version, compare its meaning (bge-base-en-v1.5,
local) with the same verse in a reference (KJV; WEB when checking KJV) and with
the reference's neighbouring verses. A verse that matches a neighbour better
than its own number, or matches nothing, is flagged: the usual signs of a
shifted, swapped, merged or wrong verse. Flags are leads to check against the
source, never fixes.

Writes data/raw/text-audit/alignment.json + alignment.md (gitignored).
Run:  .venv-tts/Scripts/python.exe -I scripts/audit/verse-alignment.py
"""
import json, os, sys, glob
from collections import defaultdict, Counter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
BIBLE = os.path.join(ROOT, "data", "texts", "bible")
OUT = os.path.join(ROOT, "data", "raw", "text-audit")
MODEL = "BAAI/bge-base-en-v1.5"
REVISION = "a5beb1e3e68b9ab74eb54cfd186867f64f240e1a"
VERSIONS = ["kjv", "web", "asv", "ylt", "bbe", "tyndale", "geneva", "webster", "brenton", "leeser", "darby", "rv1895", "dra"]

def load(ver):
    out = {}
    for f in glob.glob(os.path.join(BIBLE, ver, "*", "*.json")):
        d = json.load(open(f, encoding="utf-8"))
        for x in d["verses"]:
            t = (x.get("t") or "").strip()
            if t and str(x["v"]).isdigit():
                out[(d["book"], int(d["chapter"]), int(x["v"]))] = t
    return out

def main():
    sys.stdout.reconfigure(encoding="utf-8")
    import numpy as np
    from sentence_transformers import SentenceTransformer
    model = SentenceTransformer(MODEL, revision=REVISION, device="cuda")
    texts = {v: load(v) for v in VERSIONS}
    emb = {}
    for v in VERSIONS:
        keys = sorted(texts[v])
        E = model.encode([texts[v][k][:1000] for k in keys], batch_size=256, normalize_embeddings=True, show_progress_bar=False, convert_to_numpy=True)
        emb[v] = {k: E[i] for i, k in enumerate(keys)}
        print(f"{v}: {len(keys)} verses", file=sys.stderr)
    flags = []
    for v in VERSIONS:
        ref = "web" if v == "kjv" else "kjv"
        R = emb[ref]
        if v in ("brenton", "dra"):  # Greek/Latin numbering: KJV is a poor reference
            pass
        for k, e in emb[v].items():
            if k not in R: continue
            b, c, n = k
            same = float(e @ R[k])
            nb = []
            for d in (-2, -1, 1, 2):
                kk = (b, c, n + d)
                if kk in R: nb.append((float(e @ R[kk]), n + d))
            best = max(nb) if nb else (0.0, None)
            if best[0] > same + 0.06 and same < 0.85:
                flags.append(dict(version=v, ref=ref, book=b, chapter=c, verse=n, kind="matches-neighbour", same=round(same, 3), neighbour=best[1], nscore=round(best[0], 3), text=texts[v][k][:140]))
            elif same < 0.55:
                flags.append(dict(version=v, ref=ref, book=b, chapter=c, verse=n, kind="matches-nothing", same=round(same, 3), text=texts[v][k][:140], reftext=texts[ref][k][:140]))
    # group into runs: 2+ flagged verses in a row in one chapter = likely a shift
    by = defaultdict(list)
    for f in flags: by[(f["version"], f["book"], f["chapter"])].append(f["verse"])
    runs = []
    for (v, b, c), ns in by.items():
        ns.sort(); start = prev = ns[0]
        for n in ns[1:] + [None]:
            if n is not None and n == prev + 1: prev = n; continue
            if prev - start >= 1: runs.append(dict(version=v, book=b, chapter=c, start=start, end=prev))
            if n is not None: start = prev = n
    os.makedirs(OUT, exist_ok=True)
    json.dump(dict(flags=flags, runs=runs), open(os.path.join(OUT, "alignment.json"), "w", encoding="utf-8"), ensure_ascii=False)
    L = [f"# Verse alignment (English Bibles)\n\n{len(flags)} flagged verses, {len(runs)} runs of 2+.\n", "## Flags per version\n"]
    cnt = Counter((f["version"], f["kind"]) for f in flags)
    for v in VERSIONS: L.append(f"- {v}: neighbour {cnt[(v,'matches-neighbour')]}, nothing {cnt[(v,'matches-nothing')]}")
    L.append("\n## Runs (likely shifts), longest first\n")
    for r in sorted(runs, key=lambda r: r["start"] - r["end"])[:80]:
        L.append(f"- {r['version']} {r['book']} {r['chapter']}:{r['start']}-{r['end']}")
    open(os.path.join(OUT, "alignment.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")
    print("\n".join(L[:60]))

if __name__ == "__main__":
    main()
