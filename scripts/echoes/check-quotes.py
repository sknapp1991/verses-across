"""
Second look at data/echoes/quotations.json: how much each pair's KJV wording overlaps, and whether two outside lists
agree that the pair is a quotation or allusion. Prints the doubtful pairs for a person to read; it changes nothing.

  python -I scripts/echoes/check-quotes.py [--openbible cross_references.txt] [--lp quotations_single.csv] [--all]

  --openbible  OpenBible.info cross references (CC BY, https://www.openbible.info/labs/cross-references/)
  --lp         Luke Plant's Bible quotation database CSV (no licence stated: used only here as a private cross-check,
               never shipped or copied into the site's data)
A pair is DOUBTFUL when its content words barely overlap AND neither outside list has it (either direction, any verse
of each range). Allusions overlap less by nature, so they get a lower bar.
"""
import csv, json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
BOOKS = "gen exo lev num deu jos jdg rut 1sa 2sa 1ki 2ki 1ch 2ch ezr neh est job psa pro ecc sng isa jer lam ezk dan hos jol amo oba jon mic nam hab zep hag zec mal mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev".split()
OSIS = "Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev".split()
NAMES = "Genesis Exodus Leviticus Numbers Deuteronomy Joshua Judges Ruth 1_Samuel 2_Samuel 1_Kings 2_Kings 1_Chronicles 2_Chronicles Ezra Nehemiah Esther Job Psalms Proverbs Ecclesiastes Song_of_Solomon Isaiah Jeremiah Lamentations Ezekiel Daniel Hosea Joel Amos Obadiah Jonah Micah Nahum Habakkuk Zephaniah Haggai Zechariah Malachi Matthew Mark Luke John Acts Romans 1_Corinthians 2_Corinthians Galatians Ephesians Philippians Colossians 1_Thessalonians 2_Thessalonians 1_Timothy 2_Timothy Titus Philemon Hebrews James 1_Peter 2_Peter 1_John 2_John 3_John Jude Revelation".split()
osis = dict(zip(OSIS, BOOKS))
names = {n.replace("_", " "): b for n, b in zip(NAMES, BOOKS)}
names.update({"Psalm": "psa", "Song of Songs": "sng", "Revelations": "rev"})
STOP = set("the and of to that in he shall unto for i his a they be is him not them it with all thou thy which my was have me but by ye as are from this were their when on there or upon then so will an no thee if at what had out who hath also come one even said say saith up into her we our us you your she more do because before let things these man men lord god".split())

def text(ref):
    b, cv = ref.split("/")
    c, vs = cv.split(":")
    a, _, e = vs.partition("-")
    with open(os.path.join(ROOT, "data", "texts", "bible", "kjv", b, f"{c}.json"), encoding="utf8") as f:
        ch = json.load(f)
    want = {str(i) for i in range(int(a), int(e or a) + 1)}
    return " ".join(x["t"] for x in ch["verses"] if x["v"] in want)

def words(t):
    out = set()
    for w in re.findall(r"[a-z]+", t.lower()):
        if w in STOP or len(w) < 3: continue
        out.add(re.sub(r"(eth|est|ed|es|s)$", "", w) or w)
    return out

def verses(ref):
    b, cv = ref.split("/")
    c, vs = cv.split(":")
    a, _, e = vs.partition("-")
    return [(b, int(c), v) for v in range(int(a), int(e or a) + 1)]

def main():
    sys.stdout.reconfigure(encoding="utf-8")
    args = sys.argv[1:]
    ob, lp, lpq = set(), set(), set()  # lpq: the "obvious quotations only" source (kalvesmaki.com)
    if "--openbible" in args:
        with open(args[args.index("--openbible") + 1], encoding="utf8") as f:
            next(f)
            for line in f:
                a, b, _ = line.rstrip("\n").split("\t")
                def span(s):
                    p = s.split("-")
                    x = p[0].split(".")
                    y = p[-1].split(".")
                    if x[0] not in osis or x[1] != y[1]: return [(osis.get(x[0]), int(x[1]), int(x[2]))]
                    return [(osis[x[0]], int(x[1]), v) for v in range(int(x[2]), int(y[2]) + 1)]
                for p in span(a):
                    for q in span(b): ob.add((p, q)); ob.add((q, p))
    if "--lp" in args:
        rx = re.compile(r"^(.*) (\d+):(\d+)$")
        with open(args[args.index("--lp") + 1], encoding="utf8") as f:
            for row in csv.DictReader(f):
                m1, m2 = rx.match(row["scripture_reference"].strip()), rx.match(row["quoted_from"].strip())
                if not m1 or not m2 or m1.group(1) not in names or m2.group(1) not in names: continue
                p = (names[m1.group(1)], int(m1.group(2)), int(m1.group(3)))
                q = (names[m2.group(1)], int(m2.group(2)), int(m2.group(3)))
                lp.add((p, q)); lp.add((q, p))
                if "kalvesmaki" in row.get("source", ""): lpq.add((p, q)); lpq.add((q, p))
    items = json.load(open(os.path.join(ROOT, "data", "echoes", "quotations.json"), encoding="utf8"))
    doubtful = 0
    stats = {"ob": 0, "lp": 0, "both": 0, "none": 0}
    for it in items:
        nt = it["nt"].removeprefix("bible/")
        for ot in it["ot"]:
            ot = ot.removeprefix("bible/")
            nw, ow = words(text(nt)), words(text(ot))
            ov = len(nw & ow) / max(1, min(len(nw), len(ow)))
            in_ob = any((p, q) in ob for p in verses(nt) for q in verses(ot)) if ob else None
            in_lp = any((p, q) in lp for p in verses(nt) for q in verses(ot)) if lp else None
            stats["ob"] += bool(in_ob); stats["lp"] += bool(in_lp); stats["both"] += bool(in_ob and in_lp); stats["none"] += not in_ob and not in_lp
            bar = 0.34 if it["kind"] == "quote" else 0.2
            flag = ov < bar and not in_ob and not in_lp
            in_lpq = any((p, q) in lpq for p in verses(nt) for q in verses(ot)) if lpq else None
            weak_quote = it["kind"] == "quote" and not in_lpq and ov < 0.5
            if flag or weak_quote or "--all" in args:
                doubtful += flag
                tag = "DOUBTFUL" if flag else ("QUOTE?" if weak_quote else "")
                print(f"{tag:9} {it['kind']:8} {nt:12} <- {ot:12} overlap {ov:.2f} openbible {in_ob} lp {in_lp}/{in_lpq}  shared: {' '.join(sorted(nw & ow))[:80]}")
    print(f"{len(items)} items; pairs in OpenBible {stats['ob']}, in LP {stats['lp']}, both {stats['both']}, neither {stats['none']}; doubtful {doubtful}")

main()
