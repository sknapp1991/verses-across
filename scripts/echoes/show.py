"""
Print the site's own text for echo references, to check them while writing data/echoes/*.json.

  python -I scripts/echoes/show.py bible/isa/7:14 quran/quran/11:37-40 thomas/gth/20:1
  python -I scripts/echoes/show.py --grep analects "do not do to others"     (search one work in its Echoes version)
  python -I scripts/echoes/show.py --grep bible/kjv "eye for eye"             (or name the version)

A reference is work/book/chapter:verse, or chapter:verse-verse within one chapter. The version read is the one
Echoes shows for the work (VERSION below, the same as src/lib/echoes.ts ECHO_VERSION); a missing verse prints MISSING.
"""
import json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
TEXTS = os.path.join(ROOT, "data", "texts")
VERSION = {
    "bible": "kjv", "tanakh": "jps1917", "quran": "pickthall", "gilgamesh": "thompson", "thomas": "mattison",
    "enoch": "charles", "ot-pseudepigrapha": "charles-apot", "nt-apocrypha": "james-ant", "enuma-elish": "budge",
    "hammurabi": "johns", "analects": "legge-an", "tao-te-ching": "legge-ttc", "mahabharata": "ganguli",
    "phaenomena": "mair-ar", "hadith": "hadith-en-ai", "mishnah": "kulp", "talmud": "davidson",
    "dhammapada": "sujato", "metamorphoses": "riley", "popol-vuh": "spence", "kojiki": "chamberlain",
    "book-of-the-dead": "renouf", "hesiod": "evelyn-white", "jubilees": "charles-jub", "mesha-stele": "ginsburg",
    "ptahhotep": "gunn", "jataka": "rhys-davids", "kural": "aiyar", "gathas": "mills", "legends-jews": "ginzberg",
    "mencius": "ai-men", "zhuangzi": "giles", "ggs": "khalsa", "gita": "besant", "upanishads": "muller",
    "vedas": "griffith", "edda": "bellows", "prose-edda": "anderson", "apollodorus": "frazer-apd",
    "lotus": "soothill", "hidden-words": "bahai-hw", "jaina": "jacobi", "midrash-rabbah": "sefaria-midrash",
}

def version(work):
    if work in VERSION: return VERSION[work]
    return sorted(os.listdir(os.path.join(TEXTS, work)))[0]

def chapter(work, book, c, ver=None):
    p = os.path.join(TEXTS, work, ver or version(work), book, f"{c}.json")
    if not os.path.exists(p): return None
    with open(p, encoding="utf8") as f: return json.load(f)

def show(ref):
    m = re.fullmatch(r"([a-z0-9-]+)/([a-z0-9-]+)/(\d+):(\d+)(?:-(\d+))?", ref)
    if not m:
        print(f"BAD FORMAT {ref}"); return False
    work, book, c, v1, v2 = m.groups()
    ch = chapter(work, book, c)
    if not ch:
        print(f"MISSING CHAPTER {ref}"); return False
    want = [v1] if not v2 else [str(i) for i in range(int(v1), int(v2) + 1)]
    ok = True
    for v in want:
        hit = next((x for x in ch["verses"] if x["v"] == v), None)
        if not hit:
            print(f"MISSING {work}/{book}/{c}:{v}"); ok = False
        else:
            print(f"{work}/{book}/{c}:{v}  {hit.get('t','')[:700]}")
    return ok

def grep(spec, pat):
    work, _, ver = spec.partition("/")
    rx = re.compile(pat, re.I)
    base = os.path.join(TEXTS, work, ver or version(work))
    n = 0
    for book in sorted(os.listdir(base)):
        d = os.path.join(base, book)
        if not os.path.isdir(d): continue
        files = [f for f in os.listdir(d) if f.endswith(".json") and f.split(".")[0].isdigit()]
        for fn in sorted(files, key=lambda s: int(s.split(".")[0])):
            with open(os.path.join(d, fn), encoding="utf8") as f: ch = json.load(f)
            for x in ch["verses"]:
                t = x.get("t", "")
                mm = rx.search(t)
                if mm:
                    s = max(0, mm.start() - 150)
                    print(f"{work}/{book}/{ch['chapter']}:{x['v']}  …{t[s:mm.end()+200]}…")
                    n += 1
                    if n >= 60: return

if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    a = sys.argv[1:]
    if a and a[0] == "--grep": grep(a[1], a[2])
    else:
        bad = [r for r in a if not show(r)]
        sys.exit(1 if bad else 0)
