# Reading packet per text: key passages, omitted-verse cells with neighbours, last verses, joins, chapter-length differences.
import sys, os, json, zipfile, re
sys.argv_saved = sys.argv
raw, kjvdir, outdir = sys.argv[1], sys.argv[2], sys.argv[3]
TIDS = sys.argv[4:]
sys.argv = ['x', raw, outdir]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'screen.py'), encoding='utf-8').read()
src = src.split("print(\"id\\tsame/books")[0]
exec(src)
kidx = json.load(open(os.path.join(kjvdir, 'index.json'), encoding='utf-8'))['verseCounts']
def kjv(b, c, v):
    try:
        ch = json.load(open(os.path.join(kjvdir, b.lower(), f"{c}.json"), encoding='utf-8'))
        for x in ch['verses']:
            if x['v'] == str(v): return x['t']
    except Exception: pass
    return ''
OMIT = [("MAT",17,21),("MAT",18,11),("MAT",23,14),("MRK",7,16),("MRK",9,44),("MRK",9,46),("MRK",11,26),("MRK",15,28),("LUK",17,36),
        ("LUK",23,17),("JHN",5,4),("ACT",8,37),("ACT",15,34),("ACT",24,7),("ACT",28,29),("ROM",16,24)]
for tid in TIDS:
    uz = zipfile.ZipFile(os.path.join(raw, f"{tid}_usfm.zip"))
    books = {}
    for n in uz.namelist():
        if not re.search(r'\.u?sfm$', n, re.I): continue
        s = uz.read(n).decode('utf-8').lstrip('\ufeff')
        m = re.search(r'\\id\s+(\S+)', s)
        if m: books[m.group(1).upper()] = parse_usfm(s)[0]
    L = []
    def show(b, c, lo, hi, cut=None):
        for s_ in books.get(b, []):
            if s_['ch'] == c and (lo <= s_['v'] <= hi or (s_['to'] and s_['v'] <= hi and s_['to'] >= lo)):
                t = s_['t'] if not cut else (s_['t'][:cut] + (' …' if len(s_['t']) > cut else ''))
                L.append(f"  {b} {c}:{s_['v']}{'-'+str(s_['to']) if s_['to'] else ''}  {t}")
    for (b, c, lo, hi, title) in [("2CO",13,10,14,"2 Corinthians 13:10-end"),("3JN",1,12,15,"3 John 12-end"),("REV",12,15,18,"Revelation 12:15-end"),("REV",13,1,2,"Revelation 13:1-2")]:
        L.append(f"== {title}")
        show(b, c, lo, hi)
        for v in range(lo, hi+1):
            k = kjv(b, c, v)
            if k: L.append(f"     KJV {c}:{v} {k}")
    L.append("== commonly omitted verses (cell + neighbours)")
    for (b, c, v) in OMIT:
        cell = [s_ for s_ in books.get(b, []) if s_['ch'] == c and s_['v'] <= v <= (s_['to'] or s_['v'])]
        if cell and not cell[0]['to'] and cell[0]['t']:
            L.append(f" -- {b} {c}:{v} own verse: {cell[0]['t'][:90]} …")
            continue
        L.append(f" -- {b} {c}:{v} JOINED/MISSING/EMPTY   KJV: {kjv(b,c,v)}")
        if cell and cell[0]['to']:
            for vv in range(cell[0]['v'], cell[0]['to']+1): L.append(f"     KJV {c}:{vv} {kjv(b,c,vv)}")
        show(b, c, v-1, v+1)
    L.append("== last verses of each book")
    for b, sl in books.items():
        if sl: L.append(f"  {b} {sl[-1]['ch']}:{sl[-1]['v']}{'-'+str(sl[-1]['to']) if sl[-1]['to'] else ''}  …{sl[-1]['t'][-120:]}")
    L.append("== joins (\\v N-M)")
    j = [f"{b} {s_['ch']}:{s_['v']}-{s_['to']}" for b, sl in books.items() for s_ in sl if s_['to']]
    L.append(f"  {len(j)}: " + ", ".join(j))
    L.append("== chapter ends that differ from the KJV")
    for b, sl in books.items():
        bl = b.lower()
        mx = {}
        for s_ in sl: mx[s_['ch']] = max(mx.get(s_['ch'], 0), s_['to'] or s_['v'])
        for c, n in sorted(mx.items()):
            k = kidx.get(bl, [])
            kn = k[c-1] if c-1 < len(k) else None
            if kn != n: L.append(f"  {b} {c}: source ends at {n}, KJV {kn}")
        # missing verse numbers inside chapters
        seen = {}
        for s_ in sl:
            for v in range(s_['v'], (s_['to'] or s_['v'])+1): seen.setdefault(s_['ch'], set()).add(v)
        for c, vs in seen.items():
            miss = [v for v in range(1, max(vs)+1) if v not in vs]
            if miss: L.append(f"  {b} {c}: no verse number {miss}")
        empt = [f"{s_['ch']}:{s_['v']}" for s_ in sl if not s_['t']]
        if empt: L.append(f"  {b}: empty verses {empt}")
    open(os.path.join(outdir, f"{tid}.packet.txt"), 'w', encoding='utf-8').write("\n".join(L) + "\n")
    print(tid, "ok")
