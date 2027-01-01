import sys, os, re, zipfile
raw = sys.argv[1]
sys.stdout.reconfigure(encoding='utf-8')
for tid in sys.argv[2:]:
    z = zipfile.ZipFile(os.path.join(raw, f"{tid}_vpl.zip")); n = [x for x in z.namelist() if x.endswith('_vpl.txt')][0]
    whole, across, sq = [], [], []
    prev = None; depth = 0; start = None
    for line in z.read(n).decode('utf-8').lstrip('\ufeff').splitlines():
        m = re.match(r'^(\S+ \d+:\d+\S*) ?(.*)$', line)
        if not m: continue
        ref, t = m.groups()
        if re.fullmatch(r'\s*\(.*\)\s*[.]?\s*', t) and t.count('(') == 1: whole.append(ref)
        if '[' in t or ']' in t: sq.append(f"{ref}: {t[:100]}")
        for c in t:
            if c == '(':
                if depth == 0: start = ref
                depth += 1
            elif c == ')':
                depth = max(0, depth - 1)
                if depth == 0 and start != ref: across.append(f"{start}..{ref}")
    print(f"== {tid}: whole-verse parens {len(whole)}: {', '.join(whole)}")
    print(f"   across {len(across)}: {', '.join(across)}")
    print(f"   square {len(sq)}: " + ' | '.join(sq[:6]))
