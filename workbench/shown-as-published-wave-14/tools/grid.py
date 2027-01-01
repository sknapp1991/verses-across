# usage: python -I grid.py <repo> id... : KJV NT verses with no cell, per text (cells "a-b" cover a..b)
import json, os, sys, re
sys.stdout.reconfigure(encoding='utf-8')
root = sys.argv[1]
kidx = json.load(open(os.path.join(root, 'data/texts/bible/kjv/index.json'), encoding='utf-8'))['verseCounts']
NT = "mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev".split()
for vid in sys.argv[2:]:
    miss = []
    for b in NT:
        for c, n in enumerate(kidx[b], 1):
            p = os.path.join(root, f'data/texts/bible/{vid}/{b}/{c}.json')
            have = set()
            if os.path.exists(p):
                for v in json.load(open(p, encoding='utf-8'))['verses']:
                    m = re.match(r'^(\d+)(?:-(\d+))?', v['v'])
                    if m: have.update(range(int(m.group(1)), int(m.group(2) or m.group(1)) + 1))
            miss += [f"{b} {c}:{v}" for v in range(1, n + 1) if v not in have]
    print(vid, len(miss), ', '.join(miss))
