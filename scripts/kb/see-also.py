"""
"See also" for the reference entries (docs/knowledge-base-plan.md 4.2: nearest neighbours by meaning, precomputed at
build, top 5, cosine >= 0.75). Offline and free: the local BAAI/bge-base-en-v1.5 (the same model Workers AI serves
as @cf/baai/bge-base-en-v1.5), on the CPU, normalized embeddings, so cosine = dot product. No Vectorize, no upload.

  .venv-tts/Scripts/python.exe scripts/kb/see-also.py        (after npx tsx scripts/kb/build.mts; seconds on a CPU)
      reads   public/ref/e/*.json (every /ref entry)
      writes  data/kb/see-also.json  {"v":1, "model", "revision", "threshold": {"place", "other"}, "k", "n": {slug: [[slug, score], ...]}}
              data/raw/kb/see-also-embeddings.npz  (the vectors, gitignored; reused when the texts haven't changed)

Text per entry: its name, its one line and its summary, cut to the first 300 words (BGE's 512-token limit holds that
with room to spare). Passages are embedded as they are (BGE's query prefix is only for short questions).

Rules: never itself; never an entry it already links to (a /ref/<slug> href among its links); at most K; only scores
at or above the threshold for that pair. Two thresholds, because the place summaries share one pattern (a Bible town,
the verses, today's site) that lifts every place-to-place score: on the Dec 24 slice the median place-place score was
0.63 against 0.51 for people, gods and creatures, and a spot-read found 0.75 right for two places (the plan's number)
but too strict for the rest (Ramana Maharshi and Adi Shankara 0.71, Ashoka and Sanghamitta 0.69). So: 0.75 when both
are places, 0.70 otherwise. Scores are rounded to 3 places.
Checked by scripts/test-see-also.mts.
"""
import glob
import hashlib
import json
import os
import re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SHARDS = os.path.join(ROOT, "public", "ref", "e")
OUT = os.path.join(ROOT, "data", "kb", "see-also.json")
CACHE = os.path.join(ROOT, "data", "raw", "kb", "see-also-embeddings.npz")
MODEL = "BAAI/bge-base-en-v1.5"
# The Hugging Face snapshot the vectors were made with (pinned so a rerun gives the same numbers).
REVISION = "a5beb1e3e68b9ab74eb54cfd186867f64f240e1a"
K = 5
THRESHOLD_PLACES = 0.75  # both entries are places
THRESHOLD_OTHER = 0.70  # any pair with a person, god, creature, group or thing in it
MAX_WORDS = 300
# Hand overrides (the plan allows them): pairs the spot-read found alike in name or pattern only, never shown.
BLOCK = {
    frozenset(("gezer", "jazer")),  # names alike
    frozenset(("aroer", "jezreel")),  # both "town above a valley/gorge"
    frozenset(("babylon", "rabbah")),  # both capitals, no shared story
    frozenset(("beth-shemesh", "shechem")),  # both "ancient town", no shared story
}


def entry_text(e):
    words = f"{e['name']}. {e['line']}. {e['summary']}".split()
    return " ".join(words[:MAX_WORDS])


def linked_slugs(e):
    """Entries this one already links to: any /ref/<slug> href in its links or works."""
    out = set()
    groups = [e.get("works", [])] + [v for v in e.get("links", {}).values() if isinstance(v, list)]
    for g in groups:
        for l in g:
            href = l.get("href", "") if isinstance(l, dict) else ""
            m = re.match(r"^/ref/([a-z0-9][a-z0-9-]*)", href)
            if m:
                out.add(m.group(1))
    return out


def main():
    import numpy as np

    entries = {}
    for f in sorted(glob.glob(os.path.join(SHARDS, "*.json"))):
        with open(f, encoding="utf-8") as fh:
            entries.update(json.load(fh))
    slugs = sorted(entries)
    texts = [entry_text(entries[s]) for s in slugs]
    digest = hashlib.sha256(json.dumps([MODEL, REVISION, slugs, texts], ensure_ascii=False).encode("utf-8")).hexdigest()

    vecs = None
    if os.path.exists(CACHE):
        z = np.load(CACHE, allow_pickle=False)
        if str(z["digest"]) == digest:
            vecs = z["vecs"]
            print(f"embeddings: cached ({len(slugs)} entries)")
    if vecs is None:
        from sentence_transformers import SentenceTransformer

        model = SentenceTransformer(MODEL, revision=REVISION, device="cpu")
        vecs = model.encode(texts, batch_size=16, normalize_embeddings=True, show_progress_bar=False, convert_to_numpy=True)
        vecs = vecs.astype(np.float32)
        os.makedirs(os.path.dirname(CACHE), exist_ok=True)
        np.savez(CACHE, vecs=vecs, digest=np.array(digest))
        print(f"embeddings: {len(slugs)} entries embedded on the CPU")

    sims = vecs @ vecs.T
    is_place = [entries[s]["kind"] == "place" for s in slugs]
    out = {}
    for i, s in enumerate(slugs):
        skip = linked_slugs(entries[s]) | {s}
        order = np.argsort(-sims[i], kind="stable")
        row = []
        for j in order:
            t = slugs[j]
            score = float(sims[i, j])
            if score < min(THRESHOLD_PLACES, THRESHOLD_OTHER) or len(row) >= K:
                break
            if t in skip or frozenset((s, t)) in BLOCK:
                continue
            if score < (THRESHOLD_PLACES if is_place[i] and is_place[j] else THRESHOLD_OTHER):
                continue
            row.append([t, round(score, 3)])
        if row:
            out[s] = row

    data = {"v": 1, "model": MODEL, "revision": REVISION, "threshold": {"place": THRESHOLD_PLACES, "other": THRESHOLD_OTHER}, "k": K, "n": out}
    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(data, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write("\n")
    n = sum(len(v) for v in out.values())
    print(f"see also: {len(out)}/{len(slugs)} entries have neighbours, {n} links, thresholds {THRESHOLD_PLACES}/{THRESHOLD_OTHER} -> {os.path.relpath(OUT, ROOT)} ({os.path.getsize(OUT)} bytes)")


if __name__ == "__main__":
    main()
