# usage: python -I vgrep.py <raw_dir> <tid> <regex> [max] [width] : VPL lines matching; prints count of lines and of matches
import sys, os, re, zipfile
sys.stdout.reconfigure(encoding='utf-8')
raw, tid, pat = sys.argv[1], sys.argv[2], sys.argv[3]
mx = int(sys.argv[4]) if len(sys.argv) > 4 else 40
w = int(sys.argv[5]) if len(sys.argv) > 5 else 220
z = zipfile.ZipFile(os.path.join(raw, f"{tid}_vpl.zip")); n = [x for x in z.namelist() if x.endswith('_vpl.txt')][0]
L = z.read(n).decode('utf-8').lstrip('\ufeff').splitlines()
r = re.compile(pat)
hits = [l for l in L if r.search(l)]
print(f"{tid}: {len(hits)} verses, {sum(len(r.findall(l)) for l in hits)} matches")
for l in hits[:mx]:
    m = r.search(l); s = max(0, m.start() - w // 2)
    print("  " + l.split(' ', 2)[0] + ' ' + l.split(' ', 2)[1] + ': …' + l[s:s + w] + '…' if w < 900 else "  " + l)
