# Build draft catalog entries (workbench/drafts/catalog-entries.json) and the shadow catalog for the importer.
import json, sys
W = sys.argv[1]; REAL = sys.argv[2]; SH = sys.argv[3]
pages = json.load(open(f"{W}/copr/pages.json", encoding='utf-8'))
notes = json.load(open(f"{W}/drafts/notes.json", encoding='utf-8')) if len(sys.argv) < 5 else {}
META = {
 "mcr": ("mcr-wbt", "Menya", "Papua New Guinea"), "mizNT": ("miz-wbt", "Coatzospan Mixtec", "Mexico"),
 "nsn": ("nsn-wbt", "Nehan", "Papua New Guinea"), "nwi": ("nwi-wbt", "Southwest Tanna", "Vanuatu"),
 "otmNT": ("otm-wbt", "Eastern Highland Otomi", "Mexico"), "otnNT": ("otn-wbt", "Tenango Otomi", "Mexico"),
 "padNT": ("pad-wbt", "Paumarí", "Brazil"), "pioNT": ("pio-wbt", "Piapoco", "Colombia"),
 "poiNT": ("poi-wbt", "Highland Popoluca", "Mexico"), "ppo": ("ppo-wbt", "Folopa", "Papua New Guinea"),
 "nclNT": ("ncl-wbt", "Michoacán Nahuatl", "Mexico"), "poeNT": ("poe-wbt", "San Juan Atzingo Popoloca", "Mexico"),
 "qulNT": ("qul-wbt", "North Bolivian Quechua", "Bolivia"), "qxhNT": ("qxh-wbt", "Panao Huánuco Quechua", "Peru"),
 "sabNT": ("sab-wbt", "Buglere", "Panama"),
}
entries = []
for eid, (cid, lang, country) in META.items():
    p = pages[eid]
    nd_only = p["nd_only"]
    lic = "CC BY-ND 4.0" if nd_only else "CC BY-NC-ND 4.0"
    url = "https://creativecommons.org/licenses/by-nd/4.0/" if nd_only else "https://creativecommons.org/licenses/by-nc-nd/4.0/"
    terms = "it may be shared only unchanged, with its copyright and source." if nd_only else "it may be shared only unchanged, with its copyright and source, and not for profit."
    base = (f"{lang}, a language of {country}: the New Testament, and only that. {lic}, as its copyright page on eBible.org says: {terms} "
            "Shown as published: its words and punctuation are exactly as eBible.org has them, with no fixes; any fault we notice is listed in "
            "docs/errata/ebible.md, not changed. Left out, as in every Bible here: footnotes, cross-references, section headings and book introductions.")
    extra = notes.get(cid, "")
    ci = f" (Copyright Information {p['copyrightInfo']})" if p["copyrightInfo"] else ""
    attribution = f"{p['title']}, copyright © {p['year']} {p['holder']}{ci}, {lic} ({url}), via eBible.org (https://ebible.org/{eid}/copr.htm)."
    e = {"id": cid, "work": "bible", "abbr": lang, "name": p["title"], "language": cid.split('-')[0], "kind": "native", "dir": "ltr",
         "year": int(p["year"][:4]), "translator": p["translator"] or p["holder"], "license": lic,
         "licenseNote": base + (" " + extra if extra else ""), "attribution": attribution,
         "sourceUrl": f"https://ebible.org/Scriptures/details.php?id={eid}", "licensed": False, "versification": "eng",
         "asPublished": "nd" if nd_only else "nc-nd", "import": {"provider": "ebible", "id": eid}}
    entries.append(e)
open(f"{W}/drafts/catalog-entries.json", 'w', encoding='utf-8').write(
    "[\n" + ",\n".join("    " + json.dumps(e, ensure_ascii=False) for e in entries) + "\n]\n")
lines = open(f"{REAL}/data/catalog.json", encoding='utf-8').read().split('\n')
assert not any(f'"id": "{e["id"]}"' in l for e in entries for l in lines), "already in catalog"
i = next(k for k, l in enumerate(lines) if l.startswith('    {"id": "nvm-wbt"'))
assert lines[i].endswith('},')
lines[i+1:i+1] = ["    " + json.dumps(e, ensure_ascii=False) + "," for e in entries]
open(f"{REAL}/data/catalog.json", 'w', encoding='utf-8').write('\n'.join(lines))
print(len(entries), "entries")
