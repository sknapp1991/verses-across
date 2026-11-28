"""
The LibriVox queue for Library Across (Phase 3a of docs/librivox-roadmap.md): every book whose best reading in
data/raw/librivox/best-per-book.csv is a finished SOLO reading of the exact Gutenberg text we show, added to
scripts/tts/librivox-lit.json so librivox-sets.py (--set lit-<slug>) and catalog.ts (the reader's name) know it.

  .venv-tts/Scripts/python -I scripts/tts/librivox-queue.py            # rewrite the queue part of librivox-lit.json
  .venv-tts/Scripts/python -I scripts/tts/librivox-queue.py --dry-run  # only print what it would write

Rules: type "solo" (one reader over every section; "mostly solo", group and dramatic readings are left out), LibriVox
status "done", matched by Gutenberg number (not title + author: that can be another translation or an abridgement),
no "dramatic" in the LibriVox title, and our text for that edition exists in data/texts. Most-downloaded first
(archive.org downloads; ties by title). Entries without a "queue" number (the 5 pilot books) are kept as they are,
first; queue entries are regenerated each run, except that a book already published by the nightly run
(data/raw/librivox/nightly-state.json, status "done") is always kept, so its reader label never disappears.
"""
import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CSV = ROOT / "data" / "raw" / "librivox" / "best-per-book.csv"
LIT = ROOT / "scripts" / "tts" / "librivox-lit.json"
STATE = ROOT / "data" / "raw" / "librivox" / "nightly-state.json"
CATALOG = ROOT / "data" / "literature-catalog.json"


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    dry = "--dry-run" in sys.argv
    books = {b[0]: b for b in json.loads(CATALOG.read_text(encoding="utf-8"))["books"]}
    current = json.loads(LIT.read_text(encoding="utf-8")) if LIT.exists() else []
    fixed = [x for x in current if "queue" not in x]  # the pilot books (and any hand-made entries)
    have = {x["work"] for x in fixed}
    state = json.loads(STATE.read_text(encoding="utf-8")).get("books", {}) if STATE.exists() else {}
    skipped = {}
    out = []
    seen_versions = {}
    for r in csv.DictReader(CSV.open(encoding="utf-8")):
        why = None
        if r["our_id"] in have:
            why = "already done (pilot)"
        elif r["type"] != "solo" or r["readers_count"] != "1":
            why = f"not solo ({r['type']})"
        elif r["status"] != "done":
            why = "LibriVox project not finished"
        elif r["match"] != "gutenberg-id":
            why = "not our exact Gutenberg text"
        elif "dramatic" in r["librivox_title"].lower():
            why = "dramatic reading"
        elif r["our_id"] not in books or int(r["our_gutenberg"]) not in [e[0] for e in books[r["our_id"]][4]]:
            why = "edition not in the literature catalog"
        else:
            work, book = r["our_id"], books[r["our_id"]][1]
            version = f"pg{r['our_gutenberg']}"
            if not (ROOT / "data" / "texts" / work / version / book).is_dir():
                why = "no imported text"
            elif version in seen_versions:
                why = f"same edition as {seen_versions[version]}"
        if why:
            skipped[why] = skipped.get(why, 0) + 1
            continue
        seen_versions[version] = work
        out.append({
            "work": work,
            "set": work,  # librivox-sets.py names a Library set after its work
            "lv_id": int(r["librivox_id"]),
            "reader": r["readers"].strip(),
            "url": r["librivox_url"],
            "version": version,
            "title": r["our_title"],
            "chapters": int(r["our_chapters"]),
            "sections": int(r["sections"] or 0),
            "hours": round(int(r["total_secs"] or 0) / 3600, 2),
            "downloads": int(r["ia_downloads"] or 0),
            "ia": r["archive_org"],
        })
    out.sort(key=lambda x: (-x["downloads"], x["title"].lower()))
    gen = {x["work"] for x in out}
    # Published books stay listed even if the CSV changes (their reader label comes from this file)
    kept = [x for x in current if "queue" in x and x["work"] not in gen and state.get(x["work"], {}).get("status") == "done"]
    for i, x in enumerate(out + kept, 1):
        x["queue"] = i
    entries = fixed + out + kept
    print(f"queue: {len(out)} books, {sum(x['hours'] for x in out):.0f} hours of audio ({len(fixed)} pilot entries kept, {len(kept)} published kept)")
    for why, n in sorted(skipped.items(), key=lambda kv: -kv[1]):
        print(f"  skipped {n}: {why}")
    for x in out[:10]:
        print(f"  {x['queue']:>3}. {x['title']} ({x['version']}), read by {x['reader']}, LibriVox {x['lv_id']}, {x['hours']} h, {x['chapters']} ch, {x['downloads']:,} downloads")
    if dry:
        return
    LIT.write_text("[\n" + ",\n".join(" " + json.dumps(x, ensure_ascii=False) for x in entries) + "\n]\n", encoding="utf-8")
    print(f"wrote {LIT.relative_to(ROOT)} ({len(entries)} entries)")


if __name__ == "__main__":
    main()
