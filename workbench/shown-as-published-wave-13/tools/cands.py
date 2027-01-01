import csv, json, sys, re
root = sys.argv[1]
tr = list(csv.DictReader(open(root+'/workbench/shown-as-published-wave-13/src/translations.csv', encoding='utf-8-sig')))
surv = {r['ebible_id']: r for r in csv.DictReader(open(root+'/docs/ebible-texts-licences.csv', encoding='utf-8'))}
cat = json.load(open(root+'/data/catalog.json', encoding='utf-8'))
langs = set(v.get('language') for v in cat['versions'])
imported = set((v.get('import') or {}).get('id') for v in cat['versions'])
errata = open(root+'/docs/errata/ebible.md', encoding='utf-8').read()
from collections import Counter
bylang = Counter(r['languageCode'] for r in tr)
out=[]
for r in tr:
    tid=r['translationId']; lc=r['languageCode']
    if bylang[lc]!=1: continue
    if lc in langs: continue
    lic=r['license']
    if not any(k in lic for k in ['No Derivatives','Non-Commercial','NonCommercial']): continue
    if r['OTbooks']!='0' or r['DCbooks']!='0' or r['NTbooks']!='27': continue
    s=surv.get(tid,{})
    named = re.search(r'\b'+re.escape(tid)+r'\b', errata) is not None
    out.append((tid,lc,r['languageNameInEnglish'],lic,s.get('class',''),s.get('self_declared_draft',''),s.get('licence_on_copyright_page',''),'NAMED' if named else '', r['UpdateDate']))
for o in out: print('\t'.join(o))
