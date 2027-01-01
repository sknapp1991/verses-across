import sys, os, re, zipfile, json
raw, outdir, shdir = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'screen.py'), encoding='utf-8').read().split("print(\"id\\tsame/books")[0]
sys.argv = ['x', raw, outdir]; exec(src)
IDS = {"mcr": "mcr-wbt", "mizNT": "miz-wbt", "nsn": "nsn-wbt", "nwi": "nwi-wbt", "otmNT": "otm-wbt", "otnNT": "otn-wbt",
       "padNT": "pad-wbt", "pioNT": "pio-wbt", "poiNT": "poi-wbt", "ppo": "ppo-wbt", "nclNT": "ncl-wbt", "poeNT": "poe-wbt",
       "qulNT": "qul-wbt", "qxhNT": "qxh-wbt", "sabNT": "sab-wbt"}
J15 = {"3jn 1:15": "3jn 1:14"}
R18 = {"rev 12:18": "rev 13:1"}
SPECIAL = {
 "miz-wbt": (J15, {}), "otm-wbt": (J15, {}), "otn-wbt": (J15, {}), "poi-wbt": (J15, {}), "ncl-wbt": (J15, {}), "poe-wbt": (J15, {}),
 "nwi-wbt": ({**J15, **R18}, {}), "pad-wbt": ({**J15, **R18}, {}), "qul-wbt": ({**J15, **R18}, {}), "qxh-wbt": ({**J15, **R18}, {}),
 "ppo-wbt": (R18, {}),
 "nsn-wbt": ({"2co 13:13": "2co 13:13-14", **J15, **R18}, {}),
 "mcr-wbt": ({**J15, "rev 12:17": "rev 12:17"}, {"rev 12:17": "17–18"}),
 "pio-wbt": ({"3jn 1:13": "3jn 1:13-14", "3jn 1:15": "3jn 1:14"}, {}),
 "sab-wbt": ({**J15, "rev 12:18": "rev 13:1-2", "rev 13:1": "rev 13:1-2"}, {"rev 13:1": "1–2"}),
}
for tid, cid in IDS.items():
    uz = zipfile.ZipFile(os.path.join(raw, f"{tid}_usfm.zip"))
    m = {}
    order = ["MAT","MRK","LUK","JHN","ACT","ROM","1CO","2CO","GAL","EPH","PHP","COL","1TH","2TH","1TI","2TI","TIT","PHM","HEB","JAS","1PE","2PE","1JN","2JN","3JN","JUD","REV"]
    books = {}
    for n in uz.namelist():
        if not re.search(r'\.u?sfm$', n, re.I): continue
        s = uz.read(n).decode('utf-8').lstrip('\ufeff')
        mm = re.search(r'\\id\s+(\S+)', s)
        if mm: books[mm.group(1).upper()] = parse_usfm(s)[0]
    special, labels = SPECIAL[cid]
    for b in order:
        for s in books.get(b, []):
            if s["to"] and s["to"] > s["v"]:
                k = f"{b.lower()} {s['ch']}:{s['v']}"
                if k in special: continue
                m[k] = f"{b.lower()} {s['ch']}:{s['v']}-{s['to']}"
    m.update(special)
    doc = {"$comment": f"Maps {cid} verse slots onto the canonical \"eng\" grid used by kjv: verses the source joins span their slots, and where it numbers a verse differently the words go with their KJV verse. Format only: the words, their order and the source's own verse numbers (shown beside them) are unchanged; this text is shown as published (docs/shown-as-published.md).",
           "reference": "kjv", "map": m}
    if labels: doc["labels"] = labels
    body = json.dumps(doc, ensure_ascii=False, indent=2) + "\n"
    open(os.path.join(outdir, f"{cid}.json"), 'w', encoding='utf-8').write(body)
    open(os.path.join(shdir, f"{cid}.json"), 'w', encoding='utf-8').write(body)
    print(cid, len(m))
