"""Faithfulness check for our AI translations (text audit, part 4).

Each AI translation is compared verse by verse with the text it was made from,
across languages, by two local models (bge-m3 + LaBSE). A verse is flagged when
BOTH models agree that it matches some other source verse in the chapter better
than its own, or when its score is far below that pair's usual level, or when it
is much shorter than its source (after scaling for the language): signs of a
mistranslation, a skipped passage or a shifted verse. Leads for review, not fixes.

Ge'ez sources (Meqabyan, Sinodos) are weak spots for both models: their flags
carry low confidence.

Writes data/raw/text-audit/ai-translations.json + .md.
Run:  .venv-tts/Scripts/python.exe -I scripts/audit/ai-translation-check.py
"""
import json, os, sys, glob, statistics as st
from collections import defaultdict

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
TEXTS = os.path.join(ROOT, "data", "texts")
OUT = os.path.join(ROOT, "data", "raw", "text-audit")
MODELS = [("BAAI/bge-m3", "5617a9f61b028005a4858fdac845db406aefb181"),
          ("sentence-transformers/LaBSE", "836121a0533e5664b21c7aacc5d22951f2b8b25b")]
PAIRS = [  # (work, ai version, source version, note)
    ("galilee", "ai-gal", "guerrier-gal", ""),
    ("qalementos", "ai-qal", "grebaut-qal", ""),
    ("hadith", "hadith-en-ai", "hadith-ar", ""),
    ("mencius", "ai-men", "mencius-zh", ""),
    ("popol-vuh-full", "ai-popol", "ximenez", ""),
    ("huainanzi", "ai-hnz", "huainanzi-zh", ""),
    ("bible", "rvr1909-ai-deut", "greek", "LXX source"),
    ("bible", "lsg1910-ai-deut", "greek", "LXX source"),
    ("bible", "luther1912-ai-deut", "greek", "LXX source"),
    ("bible", "diodati-ai-deut", "greek", "LXX source"),
    ("bible", "synodal-ai-deut", "greek", "LXX source"),
    ("meqabyan", "ai-meq", "geez-meq", "Ge'ez: low confidence"),
    ("sinodos", "ai-sin", "geez-sin", "Ge'ez: low confidence"),
]

def load(work, ver):
    out = {}
    for f in glob.glob(os.path.join(TEXTS, work, ver, "*", "*.json")):
        d = json.load(open(f, encoding="utf-8"))
        for x in d["verses"]:
            t = (x.get("t") or "").strip()
            if t and str(x["v"]).isdigit():
                out[(d["book"], int(d["chapter"]), int(x["v"]))] = t
    return out

def main():
    sys.stdout.reconfigure(encoding="utf-8")
    import torch
    from sentence_transformers import SentenceTransformer
    data = {}
    for work, ai, src, note in PAIRS:
        A, S = load(work, ai), load(work, src)
        keys = sorted(k for k in A if k in S)
        data[(work, ai)] = (A, S, keys, src, note)
    res = defaultdict(dict)  # (work, ai, key) -> {model: (same, rank, z)}
    for name, rev in MODELS:
        m = SentenceTransformer(name, revision=rev, device="cuda"); m.half(); m.max_seq_length = 512
        enc = lambda t: m.encode(t, batch_size=64, normalize_embeddings=True, convert_to_tensor=True, show_progress_bar=False)
        for (work, ai), (A, S, keys, src, note) in data.items():
            if not keys: continue
            AE = enc([A[k][:1500] for k in keys]); SE = enc([S[k][:1500] for k in keys])
            same = (AE * SE).sum(1).tolist()
            mu, sd = st.mean(same), (st.pstdev(same) or 1)
            bych = defaultdict(list)
            for i, k in enumerate(keys): bych[(k[0], k[1])].append(i)
            for ch, idx in bych.items():
                sims = AE[idx] @ SE[idx].T
                for r, i in enumerate(idx):
                    row = sims[r]
                    better = int((row > row[r] + 0.02).sum())
                    res[(work, ai, keys[i])][name] = (round(same[i], 3), better, round((same[i] - mu) / sd, 2))
            print(f"{name.split('/')[-1]} {work}/{ai}: {len(keys)} verses, mean {mu:.3f}", file=sys.stderr, flush=True)
        del m; torch.cuda.empty_cache()
    flags = []
    for (work, ai), (A, S, keys, src, note) in data.items():
        lr = [len(A[k]) / max(1, len(S[k])) for k in keys]
        med = st.median(lr) if lr else 1
        for k, r in zip(keys, lr):
            mv = res.get((work, ai, k), {})
            if len(mv) < 2: continue
            why = []
            if all(v[1] >= 1 for v in mv.values()): why.append("another source verse fits better")
            if all(v[2] <= -3 for v in mv.values()): why.append("far below this text's usual match")
            if r / med < 0.4 and len(S[k]) > 60: why.append(f"much shorter than source ({r/med:.2f}x)")
            if why:
                flags.append(dict(work=work, ai=ai, src=src, note=note, book=k[0], chapter=k[1], verse=k[2], why="; ".join(why),
                                  scores={mm.split('/')[-1]: v for mm, v in mv.items()}, ai_text=A[k][:200], src_text=S[k][:200]))
    os.makedirs(OUT, exist_ok=True)
    json.dump(flags, open(os.path.join(OUT, "ai-translations.json"), "w", encoding="utf-8"), ensure_ascii=False)
    L = ["# AI translations vs their sources (bge-m3 + LaBSE)\n"]
    for (work, ai), (A, S, keys, src, note) in data.items():
        n = sum(1 for f in flags if f["ai"] == ai)
        L.append(f"- {work}/{ai} vs {src}: {len(keys)} verses compared, {n} flagged {('(' + note + ')') if note else ''}")
    L.append("\n## Flags\n")
    for f in flags[:300]:
        L.append(f"- {f['ai']} {f['book']} {f['chapter']}:{f['verse']} — {f['why']}\n  - AI: {f['ai_text'][:140]}\n  - SRC: {f['src_text'][:140]}")
    open(os.path.join(OUT, "ai-translations.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")
    print("\n".join(L[:14]))

if __name__ == "__main__":
    main()
