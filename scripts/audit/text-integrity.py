"""Text integrity audit: plain checks over every hosted text (no AI).

Reads data/texts/<work>/<version>/<book>/<chapter>.json and writes
data/raw/text-audit/issues.json + report.md (gitignored).

Per chapter: unreadable file, empty verses, duplicate / out-of-order / skipped
verse numbers, a verse identical to its neighbour, encoding damage (U+FFFD,
mojibake), control characters, leftover markup, scan junk (page headers,
"Digitized by", lone page numbers).

Across versions of one work: chapters missing in one version, verse counts far
from the other versions, and verses whose length is far off the same verse in
the other versions (after scaling each version to its own language/style), the
usual sign of a shifted or merged verse.

Run:  python -I scripts/audit/text-integrity.py
"""
import json, os, re, sys, statistics as st
from collections import defaultdict, Counter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
TEXTS = os.path.join(ROOT, "data", "texts")
OUT = os.path.join(ROOT, "data", "raw", "text-audit")

MOJIBAKE = re.compile(r"Ã[\x80-\xbf]|â€|Â[\xa0-\xbf]|ï»¿|Ä[\x80-\xbf]")
CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
MARKUP = re.compile(r"</?(?:p|br|i|b|span|div|sup|font|em|strong)\b[^>]*>|&(?:amp|lt|gt|nbsp|quot|#\d+);", re.I)
SCANJUNK = re.compile(r"Digitized by|Google\b.*Digitized|Project Gutenberg|\[Page \d+\]|\[Illustration|^\s*\d{1,4}\s*$|\bp\.\s*\d+\s*$", re.I)

def num(v):
    m = re.match(r"^(\d+)", v)
    return int(m.group(1)) if m else None

def main():
    issues = []  # dicts: work, version, book, chapter, verse, kind, detail
    lengths = defaultdict(dict)  # (work,book,ch) -> {version: {vnum: len}}
    chapters = defaultdict(set)  # (work,version) -> {(book,ch)}
    nfiles = 0
    empties = defaultdict(list)  # (work,book,ch,ver) -> [verse numbers with no text]
    def add(**k): issues.append(k)
    for work in sorted(os.listdir(TEXTS)):
        wdir = os.path.join(TEXTS, work)
        if not os.path.isdir(wdir): continue
        for ver in sorted(os.listdir(wdir)):
            vdir = os.path.join(wdir, ver)
            if not os.path.isdir(vdir): continue
            for book in sorted(os.listdir(vdir)):
                bdir = os.path.join(vdir, book)
                if not os.path.isdir(bdir): continue
                for fn in os.listdir(bdir):
                    if not fn.endswith(".json"): continue
                    ch = fn[:-5]
                    nfiles += 1
                    loc = dict(work=work, version=ver, book=book, chapter=ch)
                    try:
                        with open(os.path.join(bdir, fn), encoding="utf-8") as f:
                            d = json.load(f)
                        vs = d["verses"]
                    except Exception as e:
                        add(**loc, verse="", kind="unreadable", detail=str(e)[:120]); continue
                    chapters[(work, ver)].add((book, ch))
                    if not vs:
                        if d.get("note"): add(**loc, verse="", kind="ok:empty-chapter-with-note", detail=str(d["note"])[:80])
                        else: add(**loc, verse="", kind="empty-chapter", detail="")
                        continue
                    seen = Counter(); prev = None; prevt = None; lens = {}
                    for x in vs:
                        v = str(x.get("v", "")); t = x.get("t", "") or ""
                        seen[v] += 1
                        n = num(v)
                        if not t.strip() and x.get("cont"):
                            add(**loc, verse=v, kind="ok:joined-marker", detail="cont " + str(x["cont"]))
                        elif not t.strip() and n is not None:
                            empties[(work, book, ch, ver)].append(n)
                        elif not t.strip():
                            add(**loc, verse=v, kind="empty-verse", detail="unnumbered")
                        if prev is not None and n is not None:
                            if n < prev: add(**loc, verse=v, kind="out-of-order", detail=f"after {prev}")
                            elif n > prev + 1: add(**loc, verse=v, kind="skipped-numbers", detail=f"{prev} -> {n}")
                        if n is not None: prev = n
                        if prevt is not None and t.strip() and t.strip() == prevt and len(t) > 20:
                            add(**loc, verse=v, kind="same-as-previous", detail=t[:80])
                        prevt = t.strip()
                        if "\ufffd" in t: add(**loc, verse=v, kind="replacement-char", detail=t[:80])
                        if MOJIBAKE.search(t): add(**loc, verse=v, kind="mojibake", detail=MOJIBAKE.search(t).group(0) + " | " + t[:80])
                        if CONTROL.search(t): add(**loc, verse=v, kind="control-char", detail=repr(t[:60]))
                        if MARKUP.search(t): add(**loc, verse=v, kind="markup", detail=MARKUP.search(t).group(0) + " | " + t[:80])
                        if SCANJUNK.search(t): add(**loc, verse=v, kind="scan-junk", detail=t[:100])
                        if n is not None and t.strip():
                            lens[n] = lens.get(n, 0) + len(t)
                    for v, c in seen.items():
                        if c > 1: add(**loc, verse=v, kind="duplicate-number", detail=f"x{c}")
                    lengths[(work, book, ch)][ver] = lens
    print(f"read {nfiles} chapter files", file=sys.stderr)

    # ---- across versions of one work ----
    vers_of = defaultdict(set)
    for (w, v) in chapters: vers_of[w].add(v)
    # chapters missing in one version while most versions have them
    for w, vs in vers_of.items():
        if len(vs) < 3: continue
        cnt = Counter()
        for v in vs: cnt.update(chapters[(w, v)])
        for v in vs:
            have = chapters[(w, v)]
            # only compare books this version has at all (partial versions are normal)
            books = {b for b, _ in have}
            for (b, c), k in cnt.items():
                if b in books and (b, c) not in have and k >= max(2, 0.6 * len(vs)):
                    add(work=w, version=v, book=b, chapter=c, verse="", kind="missing-chapter", detail=f"{k}/{len(vs)} versions have it")
    # per-version scale (median ratio of its verse length to the cross-version median)
    ratios = defaultdict(list)
    meds = {}
    for key, per in lengths.items():
        if len(per) < 3: continue
        allv = defaultdict(list)
        for ver, lens in per.items():
            for n, L in lens.items(): allv[n].append(L)
        meds[key] = {n: st.median(L) for n, L in allv.items() if len(L) >= 3}
        for ver, lens in per.items():
            for n, L in lens.items():
                m = meds[key].get(n)
                if m: ratios[(key[0], ver)].append(L / m)
    scale = {k: st.median(r) for k, r in ratios.items() if r}
    for key, per in lengths.items():
        if key not in meds: continue
        w, b, c = key
        # verse-count check
        counts = {ver: (max(l) if l else 0) for ver, l in per.items()}
        mode = Counter(counts.values()).most_common(1)[0][0]
        for ver, k in counts.items():
            if abs(k - mode) > 2 and k < mode:
                add(work=w, version=ver, book=b, chapter=c, verse="", kind="short-chapter", detail=f"last verse {k}, most versions {mode}")
        for ver, lens in per.items():
            s = scale.get((w, ver), 1) or 1
            for n, L in lens.items():
                m = meds[key].get(n)
                if not m or m < 40: continue
                r = L / m / s
                if r > 3.0: add(work=w, version=ver, book=b, chapter=c, verse=str(n), kind="too-long-vs-others", detail=f"{r:.1f}x")
                elif r < 0.25: add(work=w, version=ver, book=b, chapter=c, verse=str(n), kind="too-short-vs-others", detail=f"{r:.2f}x")

    # empty verses: "joined" when the verse before them carries about the length of the whole run
    for (w, b, c, ver), ns in empties.items():
        key = (w, b, c); m = meds.get(key, {}); lens = lengths[key].get(ver, {})
        s = scale.get((w, ver), 1) or 1
        for n in ns:
            k = n - 1
            while k in ns: k -= 1
            run = range(k, n + 1)
            want = sum(m.get(j, 0) for j in run) * s
            have = lens.get(k, 0)
            if want and have and have / want >= 0.55:
                add(work=w, version=ver, book=b, chapter=c, verse=str(n), kind="ok:joined-verse", detail=f"v{k} holds {have/want:.2f} of v{k}-{n}")
            elif not want:
                add(work=w, version=ver, book=b, chapter=c, verse=str(n), kind="empty-verse-unchecked", detail="no other versions to compare")
            else:
                add(work=w, version=ver, book=b, chapter=c, verse=str(n), kind="empty-verse", detail=f"v{k} holds only {have/want:.2f} of v{k}-{n}: text may be missing")
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "issues.json"), "w", encoding="utf-8") as f:
        json.dump(issues, f, ensure_ascii=False)
    # ---- report ----
    by_kind = Counter(i["kind"] for i in issues)
    by_ver = defaultdict(Counter)
    for i in issues:
        if not i["kind"].startswith("ok:"): by_ver[(i["work"], i["version"])][i["kind"]] += 1
    lines = [f"# Text integrity audit\n\n{nfiles} chapter files, {len(issues)} flags.\n", "## By kind\n"]
    lines += [f"- {k}: {n}" for k, n in by_kind.most_common()]
    lines.append("\n## Versions with the most flags\n")
    for (w, v), c in sorted(by_ver.items(), key=lambda x: -sum(x[1].values()))[:60]:
        lines.append(f"- {w}/{v}: {sum(c.values())} ({', '.join(f'{k} {n}' for k, n in c.most_common(4))})")
    lines.append("\n## Samples per kind\n")
    for k in by_kind:
        lines.append(f"### {k}")
        for i in [x for x in issues if x["kind"] == k][:8]:
            lines.append(f"- {i['work']}/{i['version']}/{i['book']}/{i['chapter']}:{i['verse']} {i['detail']}")
    with open(os.path.join(OUT, "report.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print("\n".join(lines[:40]))

if __name__ == "__main__":
    main()
