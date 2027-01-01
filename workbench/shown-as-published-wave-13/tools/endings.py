# For each text: each book's last sentence(s), how many verses elsewhere hold it, and the words at the KJV's inner "Amen" places.
import sys, os, re, zipfile, collections
sys.stdout.reconfigure(encoding='utf-8')
raw = sys.argv[1]
AMEN = ["MAT 6:13", "ROM 1:25", "ROM 9:5", "ROM 11:36", "ROM 15:33", "GAL 1:5", "EPH 3:21", "1TI 1:17", "REV 1:6", "REV 5:14", "REV 7:12", "1CO 14:16"]
for tid in sys.argv[2:]:
    z = zipfile.ZipFile(os.path.join(raw, f"{tid}_vpl.zip")); n = [x for x in z.namelist() if x.endswith('_vpl.txt')][0]
    V = collections.OrderedDict()
    for l in z.read(n).decode('utf-8').lstrip('\ufeff').splitlines():
        m = re.match(r'^(\S+) (\d+:\d+\S*) ?(.*)$', l)
        if m: V[f"{m.group(1)} {m.group(2)}"] = m.group(3).replace('\ufeff', '')
    last = {}
    for k in V: last[k.split()[0]] = k
    allt = list(V.values())
    print(f"######## {tid}")
    for b, k in last.items():
        t = V[k].strip()
        sents = re.findall(r'[^.!?»”]+[.!?»”]*\s*', t)
        tail = ''.join(sents[-2:]).strip() if sents else t
        last1 = sents[-1].strip() if sents else t
        c = sum(1 for x in allt if last1 and last1 in x)
        print(f"  {k}: …{tail[-110:]}   [{c}x]")
    print("  -- at the KJV's inner Amen places:")
    for a in AMEN:
        b, cv = a.split()
        for k in V:
            if k.split()[0] in (b, {"MRK": "MAR", "JHN": "JOH"}.get(b, b)) and (k.split()[1] == cv.split()[0] if False else k.split()[1].split('-')[0] == cv):
                print(f"    {a}: …{V[k][-80:]}")
