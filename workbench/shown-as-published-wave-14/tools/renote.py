# usage: python -I renote.py <repo> : rewrite the wave 14 entries' licenseNote in data/catalog.json from drafts/notes.json
import json, sys, re
root = sys.argv[1]; W = root + '/workbench/shown-as-published-wave-14'
notes = json.load(open(W + '/drafts/notes.json', encoding='utf-8'))
lines = open(root + '/data/catalog.json', encoding='utf-8').read().split('\n')
n = 0
for i, l in enumerate(lines):
    m = re.match(r'^    (\{"id": "([a-z]+-wbt)".*\}),?$', l)
    if m and m.group(2) in notes:
        e = json.loads(m.group(1))
        base = e['licenseNote'].split(' Left out, as in every Bible here: footnotes, cross-references, section headings and book introductions.')[0]
        e['licenseNote'] = base + ' Left out, as in every Bible here: footnotes, cross-references, section headings and book introductions. ' + notes[e['id']]
        lines[i] = '    ' + json.dumps(e, ensure_ascii=False) + (',' if l.endswith(',') else '')
        n += 1
open(root + '/data/catalog.json', 'w', encoding='utf-8').write('\n'.join(lines))
json.load(open(root + '/data/catalog.json', encoding='utf-8'))
print(n, 'notes rewritten')
