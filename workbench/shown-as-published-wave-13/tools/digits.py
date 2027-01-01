import sys, os, re, zipfile
sys.stdout.reconfigure(encoding='utf-8')
raw = sys.argv[1]; mx = int(sys.argv[2])
for tid in sys.argv[3:]:
    z = zipfile.ZipFile(os.path.join(raw, f"{tid}_vpl.zip")); n = [x for x in z.namelist() if x.endswith('_vpl.txt')][0]
    hits = []; par = 0
    for l in z.read(n).decode('utf-8').lstrip('\ufeff').splitlines():
        m = re.match(r'^(\S+ \d+:\d+\S*) ?(.*)$', l)
        if not m: continue
        t = m.group(2)
        if re.search(r'\d', t):
            if re.search(r'\(\s*[\d.,/]+\s*\)', t): par += 1
            hits.append(f"{m.group(1)}: " + ' | '.join(t[max(0, x.start()-35):x.end()+15] for x in re.finditer(r'[\d][\d.,:/]*', t))[:200])
    print(f"== {tid}: {len(hits)} verses with figures, {par} with a figure in parentheses")
    for h in hits[:mx]: print("   " + h)
