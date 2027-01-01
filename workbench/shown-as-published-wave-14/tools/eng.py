import sys, zipfile, re, os
raw=sys.argv[1]
E=set("""the and of to is are was were he she it we me my you your they them this that with for not but from have had be will shall his her him
said unto which who what when where there their then than into upon about because also only would could should been being do does did done made
make go went come came see saw know knew people in on at by as an a or so if no all one two three day days man men woman son father mother lord
god jesus christ am pm a.m. p.m. o'clock clock note see verse chapter book page footnote""".split())
for tid in sys.argv[2:]:
    z=zipfile.ZipFile(os.path.join(raw,f"{tid}_vpl.zip")); n=[x for x in z.namelist() if x.endswith('_vpl.txt')][0]
    hits=[]
    for line in z.read(n).decode('utf-8').lstrip('\ufeff').splitlines():
        m=re.match(r'^(\S+ \d+:\d+\S*) (.*)$',line)
        if not m: continue
        toks=re.findall(r"[A-Za-z.']+",m.group(2))
        run=[]
        for t in toks+['§']:
            if t.lower().strip(".'") in E or t.lower() in E: run.append(t)
            else:
                if len(run)>=3: hits.append(f"{m.group(1)}: {' '.join(run)}")
                run=[]
        if re.search(r'\b[AP]\.?M\b\.?|o.clock', m.group(2)): hits.append(f"{m.group(1)}: CLOCK {m.group(2)[:80]}")
    print(f"== {tid} {len(hits)}"); [print('   ',h) for h in hits[:8]]
