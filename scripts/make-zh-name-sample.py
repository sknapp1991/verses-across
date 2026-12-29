"""
The frozen sample for the Chinese name check (scripts/test-strongs-key.mts): run ONCE, Dec 29, then never again.

    python -I scripts/make-zh-name-sample.py   ->  scripts/zh-name-sample.json   (refuses to overwrite it)

Why: the answer key (strongs-answer-key.json: Gen 1, Ps 23, John 1, Rom 8) has almost no names, so it can't see a name
carrying the wrong number (Fable, Dec 29: 阿拉法 / 俄梅戛 swapped, 路得's number on 麦穗). This draws 200 places where a
name of scripts/zh-names.json (two characters or more) stands in the CUV text, across the whole Bible, with a fixed seed;
from the text, not from the tags, so an untagged name counts too (coverage).

The answer for each: the Strong's numbers of names (lexicon KJV renderings all capitalised) in that verse's KJV,
Hebrew/Greek tags. When they come to ONE name (numbers whose first KJV rendering is the same word count as one name:
Shadrach H7714 / H7715), that is the answer ("auto"). Otherwise the entry is left for an AI helper (Claude) to answer
from the verse's Chinese text and the English names with their numbers, without seeing any cuv-s tags ("ai"), and the
file is frozen after that. "-" = the name has no number in this verse (the Chinese names someone the Hebrew calls "he").
"""
import json
import os
import random
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "scripts", "zh-name-sample.json")
SEED = 20261229
N = 200

if os.path.exists(OUT):
    sys.exit("make-zh-name-sample: scripts/zh-name-sample.json exists; it is frozen (delete it by hand only to start over)")

names = [x for x in json.load(open(os.path.join(ROOT, "scripts", "zh-names.json"), encoding="utf8")) if len(x) > 1]
lex = json.load(open(os.path.join(ROOT, "data", "lexicon", "strongs.json"), encoding="utf8"))


def items(k: str) -> list[str]:
    return [x.strip() for x in re.sub(r"\[(?:idiom|phrase)\]|\bX\b", "", k).split(",") if x.strip()]


proper = {n for n, e in lex.items() if items(e.get("kjv") or "") and all(re.match(r"[A-Z][a-z]", x) for x in items(e.get("kjv") or ""))}
texts = os.path.join(ROOT, "data", "texts", "bible", "cuv-s")
places = []
for book in sorted(os.listdir(texts)):
    bdir = os.path.join(texts, book)
    if not os.path.isdir(bdir):
        continue
    for f in sorted(os.listdir(bdir), key=lambda x: (len(x), x)):
        if not (f.endswith(".json") and f[0].isdigit()):
            continue
        c = json.load(open(os.path.join(bdir, f), encoding="utf8"))
        for v in c["verses"]:
            t = v.get("t") or ""
            if v.get("cont") or not t:
                continue
            # longest names first, each place counted once
            taken = [False] * len(t)
            for nm in sorted(names, key=lambda x: (-len(x), x)):
                i = t.find(nm)
                nth = 0
                while i >= 0:
                    if not any(taken[i : i + len(nm)]):
                        places.append((book, f"{c['chapter']}:{v['v']}", nm, t[:i].count(nm), t))
                        for k in range(i, i + len(nm)):
                            taken[k] = True
                    i = t.find(nm, i + 1)
rng = random.Random(SEED)
sample = rng.sample(places, N)
tags = {}
out = []
for book, key, nm, nth, text in sorted(sample):
    for ref in ("kjv", "hebrew", "greek"):
        if (ref, book) not in tags:
            p = os.path.join(ROOT, "data", "strongs", ref, f"{book}.json")
            tags[(ref, book)] = json.load(open(p, encoding="utf8")) if os.path.exists(p) else {}
    nums = []
    eng = []
    for ref in ("kjv", "hebrew", "greek"):
        for w, *ns in tags[(ref, book)].get(key, []):
            for n in ns:
                if n in proper and n not in nums:
                    nums.append(n)
                    if ref == "kjv":
                        eng.append(f"{w}={n}")
    classes = {}
    for n in nums:
        classes.setdefault(items(lex[n]["kjv"])[0].lower(), []).append(n)
    entry = {"ref": f"{book} {key}", "name": nm, "nth": nth, "text": text, "kjv": eng, "numbers": nums}
    if len(classes) == 1:
        entry["answer"] = "|".join(next(iter(classes.values())))
        entry["how"] = "auto"
    else:
        entry["answer"] = None
        entry["how"] = "ai"
    out.append(entry)
with open(OUT, "w", encoding="utf8", newline="\n") as fh:
    json.dump({"seed": SEED, "made": "2026-12-29", "names_from": "scripts/zh-names.json as of that day", "sample": out}, fh, ensure_ascii=False, indent=1)
print(f"make-zh-name-sample: {len(places)} name places, {N} drawn; {sum(e['how'] == 'auto' for e in out)} answered automatically, {sum(e['how'] == 'ai' for e in out)} for the AI helper")
