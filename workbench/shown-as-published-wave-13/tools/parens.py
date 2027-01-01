# Per text: verses with ( ), [ ], and other bracket marks; segments; figures-only; whole-verse; Spanish/Portuguese-looking; examples
import sys, os, re, zipfile, collections
sys.stdout.reconfigure(encoding='utf-8')
raw = sys.argv[1]; mx = int(sys.argv[2])
for tid in sys.argv[3:]:
    z = zipfile.ZipFile(os.path.join(raw, f"{tid}_vpl.zip")); n = [x for x in z.namelist() if x.endswith('_vpl.txt')][0]
    rv = 0; segs = []; sqv = 0; sqsegs = []; other = collections.Counter()
    for l in z.read(n).decode('utf-8').lstrip('\ufeff').splitlines():
        m = re.match(r'^(\S+ \d+:\d+\S*) ?(.*)$', l)
        if not m: continue
        ref, t = m.groups()
        if '(' in t or ')' in t:
            rv += 1
            for s in re.findall(r'\([^()]*\)', t): segs.append((ref, s))
        if '[' in t or ']' in t:
            sqv += 1
            for s in re.findall(r'\[[^\[\]]*\]', t): sqsegs.append((ref, s))
        for ch in t:
            if ch in '{}<>«»‹›˻˼⌊⌋⸢⸣': other[ch] += 1
    fig = [s for s in segs if re.fullmatch(r'\(\s*[\d.,/ ]+\s*\)', s[1])]
    short = [s for s in segs if s not in fig]
    fv = len({r for r, _ in fig})
    print(f"== {tid}: round brackets in {rv} verses, {len(segs)} pairs ({len(fig)} figures only, in {fv} verses); square in {sqv} verses, {len(sqsegs)} pairs; other marks {dict(other)}")
    c = collections.Counter(s for _, s in short)
    for s, k in c.most_common(6): print(f"     {k}x {s[:70]}")
    for r, s in short[:mx]: print(f"   {r}: {s[:90]}")
    for r, s in sqsegs[:4]: print(f"   SQ {r}: {s[:90]}")
