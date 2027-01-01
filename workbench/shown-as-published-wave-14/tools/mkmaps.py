import sys, os, re, zipfile, json
raw, outdir, shdir = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'screen.py'), encoding='utf-8').read().split("print(\"id\\tsame/books")[0]
sys.argv = ['x', raw, outdir]; exec(src)
IDS = {"seyNT": "sey-wbt", "snnNT": "snn-wbt", "sri": "sri-wbt", "srnNT": "srn-wbt", "stpNT": "stp-wbt", "taj": "taj-wbt",
       "tav": "tav-wbt", "tcaNT": "tca-wbt", "teeNT": "tee-wbt", "tim": "tim-wbt", "tiy": "tiy-wbt", "tkuNT": "tku-wbt",
       "tojNT": "toj-wbt", "tooNT": "too-wbt", "topNT": "top-wbt"}
J15 = {"3jn 1:15": "3jn 1:14"}
R18 = {"rev 12:18": "rev 13:1"}
R1718 = ({"rev 12:17": "rev 12:17"}, {"rev 12:17": "17\u201318"})
SPECIAL = {
 "sey-wbt": ({**J15, **R1718[0]}, R1718[1]), "snn-wbt": ({**J15, **R1718[0]}, R1718[1]),
 "tav-wbt": ({**J15, **R1718[0]}, R1718[1]), "tim-wbt": ({**J15, **R1718[0]}, R1718[1]),
 "sri-wbt": ({**J15, **R18}, {}), "stp-wbt": ({**J15, **R18}, {}), "taj-wbt": ({**J15, **R18}, {}),
 "srn-wbt": ({**J15, **R18, "2co 13:12": "2co 13:12-13", "2co 13:13": "2co 13:14"}, {"2co 13:13": "13\u201314"}),
 "tiy-wbt": ({**J15, **R18, "2co 13:12": "2co 13:12-13", "2co 13:13": "2co 13:14"}, {}),
 "tca-wbt": (J15, {}), "tee-wbt": (J15, {}), "tku-wbt": (J15, {}), "toj-wbt": (J15, {}), "too-wbt": (J15, {}), "top-wbt": (J15, {}),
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
