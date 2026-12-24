"""
Themes (TH): ~60 themes (data/themes.json: forgiveness, the flood, exile…) traced across every tradition and the
Library's books, from the same sentence embeddings as the cross references (scripts/xref/build.py). No AI writes
any passage: each theme's one-line description is embedded as a search query and every verse / book paragraph is
scored against it; the closest ones are kept.

  .venv-tts/Scripts/python.exe scripts/themes/build.py   (needs the two xref embedding caches in data/raw/)
  .venv-tts/Scripts/python.exe scripts/themes/build.py --pick   (no GPU: re-pick from data/raw/theme-candidates.json
                                                                 after editing data/themes-curation.json)
      → public/themes/index.json          [{id, name, group, text, traditions, books}]
        public/themes/<id>.json           {id, name, group, text, traditions: [{id, name, passages}], books: [...]}
        public/themes/refs.json           {"<work>/<book>/<chapter>:<verse>": [theme ids]}  (chips in Cross references)

Per tradition the best PER_TRADITION passages (at most 2 from one chapter); for the Library the BOOKS books whose
best paragraphs score highest (2 paragraphs each). Which candidates a tradition may show (no refuted opponent
speaking, no fines or waste rules, no mid-sentence fragments, hand pins and hides) is scripts/themes/pick.py with
data/themes-curation.json (Dec 23 fairness test). The theme descriptions were written with AI (Claude) and are
labelled so on the page; the passages are the texts' own words.
"""
import hashlib
import json
import math
import os
import shutil
import sys
import unicodedata
from collections import defaultdict

import torch
from sentence_transformers import SentenceTransformer

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "xref"))
import build as xref  # noqa: E402

sys.path.insert(0, os.path.dirname(__file__))
import pick as picker  # noqa: E402

ROOT = xref.ROOT
OUT = os.path.join(ROOT, "public", "themes")
PER_TRADITION = 8
PER_CHAPTER = 2
MIN_SCORE = 0.56
MIN_CHARS = 40
BOOKS = 8
BOOK_CANDIDATES = 30
BOOK_THEMES = 5  # a book appears in at most this many themes
# Library themes ("side": "library": coming of age, revenge, voyages at sea…): the books are the point, so many more
# of them, ranked by how much of the book carries the theme; the scriptures only echo it (a few traditions).
LIB_BOOKS = 24
LIB_MIN_SCORE = 0.52  # a story's paragraph matches an abstract description less tightly than an essay's
LIB_BOOK_THEMES = 6
LIB_TRADITIONS = 4
LIB_PER_TRADITION = 2
BOOK_PARAS = 2
EXCERPT = 420
CAND_N = 400  # candidates kept per theme and tradition (the picker skips some; pins may sit lower)
CAND_MIN = 0.45
CAND = os.path.join(ROOT, "data", "raw", "theme-candidates.json")  # scored once, picked from many times (--pick)
SKIPPED = os.path.join(ROOT, "data", "raw", "theme-skipped.tsv")  # what the rules turned away, to review
QUERY = "Represent this sentence for searching relevant passages: "


def lit_refs():
    """The Library paragraphs, exactly as scripts/xref/build.py literature() embedded them (same order)."""
    lit = json.load(open(os.path.join(ROOT, "data", "literature-catalog.json"), encoding="utf8"))
    main_version = {}
    for work, _book, _title, _chapters, editions in lit["books"]:
        en = [e for e in editions if e[1] == "en"]
        if en:
            main_version[work] = f"pg{en[0][0]}"
    for it in lit.get("refs", {}).values():
        if it["work"] in xref.EMBED:
            main_version.setdefault(it["work"], xref.EMBED[it["work"]])
    lrefs, ltexts = [], []
    for work, ver in sorted(main_version.items()):
        d = os.path.join(xref.TEXTS, work, ver)
        if not os.path.isdir(d):
            continue
        for f in sorted(os.listdir(d)):
            book = json.load(open(os.path.join(d, f), encoding="utf8"))
            for ch, c in book["chapters"].items():
                for x in c["verses"]:
                    t = (x.get("t") or "").strip()
                    if len(t) >= xref.LIT_MIN_LEN:
                        lrefs.append((work, f[:-5], int(ch), x["v"]))
                        ltexts.append(t[:1200])
    return lit, lrefs, ltexts


def excerpt(t):
    t = " ".join(t.split())
    if len(t) <= EXCERPT:
        return t
    cut = t[:EXCERPT].rsplit(" ", 1)[0]
    return cut + "…"


def main():
    themes = json.load(open(os.path.join(ROOT, "data", "themes.json"), encoding="utf8"))
    cat = json.load(open(os.path.join(ROOT, "data", "catalog.json"), encoding="utf8"))
    rel_name = {r["id"]: r["name"] for r in cat["religions"]}
    dev = "cuda" if torch.cuda.is_available() else "cpu"

    refs, texts, rels = xref.load()
    cached = torch.load(xref.CACHE)
    if cached["n"] != len(refs):
        sys.exit("scripture embeddings are out of date: run scripts/xref/build.py first")
    emb = cached["emb"].half().to(dev)
    del cached
    lit, lrefs, ltexts = lit_refs()
    sig = hashlib.sha1("|".join(f"{w}/{b}/{c}:{v}:{len(t)}" for (w, b, c, v), t in zip(lrefs, ltexts)).encode()).hexdigest()
    lc = torch.load(xref.LIT_CACHE)
    if lc["emb"].shape[0] == len(lrefs):
        if lc.get("sig") != sig:
            print("note: some Library paragraphs changed slightly since they were embedded (same paragraphs, same order)")
        lemb = lc["emb"]
    else:
        # The books changed (paragraphs added or dropped): embed them again, and refresh the cache the cross
        # references use too (same format as scripts/xref/build.py literature()).
        print(f"Library: {lc['emb'].shape[0]} cached, {len(lrefs)} now: embedding again", flush=True)
        model = SentenceTransformer(xref.MODEL, device=dev)
        if dev == "cuda":
            model.half()
        model.max_seq_length = 256
        order = sorted(range(len(ltexts)), key=lambda i: len(ltexts[i]))
        e = model.encode([ltexts[i] for i in order], batch_size=256, normalize_embeddings=True, convert_to_tensor=True, show_progress_bar=True).cpu()
        del model
        lemb = torch.empty_like(e)
        lemb[torch.tensor(order)] = e
        del e
        lemb = lemb.half()
        torch.save({"sig": sig, "emb": lemb}, xref.LIT_CACHE)
        if dev == "cuda":
            torch.cuda.empty_cache()
    del lc
    lemb = lemb.half().to(dev)
    print(f"{len(refs)} verses, {len(lrefs)} book paragraphs")

    model = SentenceTransformer(xref.MODEL, device=dev)
    q = model.encode([QUERY + t["name"] + ": " + t.get("query", t["text"]) for t in themes], normalize_embeddings=True, convert_to_tensor=True).half().to(dev)
    del model

    title = {b[0]: b[2] for b in lit["books"]}
    shelf_of = {}
    for s in lit["shelves"]:
        for c in s["collections"]:
            for w in c["books"]:
                shelf_of.setdefault(w, s["id"])
    library = {w for w, s in shelf_of.items() if s in ("literature", "fiction", "freethought")}
    # Library themes are about stories: fiction, poetry, drama and children's books (not essays or non-fiction)
    stories = {w for s in lit["shelves"] if s["id"] == "literature" for c in s["collections"] if c.get("section") != "Non-fiction" for w in c["books"]}

    by_rel = defaultdict(list)
    for i, r in enumerate(rels):
        by_rel[r].append(i)
    rel_idx = {r: torch.tensor(ix, device=dev) for r, ix in by_rel.items()}
    lwork = [r[0] for r in lrefs]
    lib_mask = torch.tensor([w in library for w in lwork], device=dev)
    story_mask = torch.tensor([w in stories for w in lwork], device=dev)

    cands, docs, trad_cands = [], [], []
    for ti, th in enumerate(themes):
        lib_side = th.get("side") == "library"
        sims = (emb @ q[ti]).float()
        tcand = {}
        for r, ix in rel_idx.items():
            val, pos = sims[ix].topk(min(CAND_N, len(ix)))
            tcand[r] = [(f"{w}/{b}/{c}:{v}", round(sc, 4)) for sc, p in zip(val.tolist(), pos.tolist()) if sc >= CAND_MIN for w, b, c, v in [refs[ix[p].item()]]]
        trad_cands.append(tcand)
        # Library: books ranked by the mean of their 3 best paragraphs
        ls = (lemb @ q[ti]).float()
        ls = torch.where(story_mask if lib_side else lib_mask, ls, torch.full_like(ls, -1))
        val, pos = ls.topk(20000 if lib_side else 4000)
        per_book = defaultdict(list)
        for sc, j in zip(val.tolist(), pos.tolist()):
            if sc < (LIB_MIN_SCORE if lib_side else MIN_SCORE):
                break
            per_book[lwork[j]].append((sc, j))
        if lib_side:
            # how strongly (the best 5 paragraphs) and how much of the book (a little extra for many matches)
            key = lambda hits: sum(s for s, _ in hits[:5]) / 5 + 0.01 * math.log1p(len(hits))
        else:
            key = lambda hits: sum(s for s, _ in hits[:3]) / 3
        ranked = sorted(per_book.items(), key=lambda kv: -key(kv[1]))[: BOOK_CANDIDATES * (3 if lib_side else 1)]
        cands.append([(w, key(hits), hits) for w, hits in ranked])
        docs.append({k: v for k, v in th.items() if k != "query"})
    # A book that echoes many themes (a broad essay on religion) is kept only for the BOOK_THEMES it fits best,
    # so each theme's books are its own, not the same few everywhere.
    # (each side on its own: a book may be in 5 scripture themes and 6 Library themes)
    best_for = defaultdict(list)
    for ti, lst in enumerate(cands):
        side = docs[ti].get("side", "scriptures")
        for w, sc, _ in lst:
            best_for[(side, w)].append((sc, ti))
    allowed = {k: {ti for _, ti in sorted(v, reverse=True)[: LIB_BOOK_THEMES if k[0] == "library" else BOOK_THEMES]} for k, v in best_for.items()}
    for ti, doc in enumerate(docs):
        side = doc.get("side", "scriptures")
        books = []
        for w, _, hits in cands[ti]:
            if ti not in allowed[(side, w)] or len(books) >= (LIB_BOOKS if side == "library" else BOOKS):
                continue
            ps = []
            for sc, j in hits[:BOOK_PARAS]:
                _, b, c, v = lrefs[j]
                ps.append({"ref": f"{w}/{b}/{c}:{v}", "text": excerpt(ltexts[j]), "score": round(sc * 100)})
            books.append({"work": w, "title": title.get(w, w), "shelf": shelf_of.get(w, ""), "passages": ps})
        doc["books"] = books
    with open(CAND, "w", encoding="utf8") as fh:
        json.dump({"rel_name": rel_name, "docs": docs, "traditions": trad_cands}, fh, ensure_ascii=False, separators=(",", ":"))
    del emb, lemb
    write(themes)


def write(themes):
    """Choose each tradition's passages (scripts/themes/pick.py + data/themes-curation.json) and write public/themes/."""
    cache = json.load(open(CAND, encoding="utf8"))
    rel_name, docs, trad_cands = cache["rel_name"], cache["docs"], cache["traditions"]
    if [d["id"] for d in docs] != [t["id"] for t in themes]:
        sys.exit("data/themes.json changed since the candidates were scored: run without --pick")
    cur, pat = picker.load_curation()
    texts = picker.Texts(xref.EMBED)
    # written to a new folder and swapped in only when every theme is done (a bad pin stops the build, never
    # leaving public/themes half-written or empty)
    tmp = OUT + ".new"
    if os.path.isdir(tmp):
        shutil.rmtree(tmp)
    os.makedirs(tmp)
    chips = defaultdict(list)  # "work/book/ch:v" → [theme ids]
    index, log = [], []
    for th, doc, tcand in zip(themes, docs, trad_cands):
        lib_side = th.get("side") == "library"
        got = picker.pick(th, {r: [tuple(x) for x in lst] for r, lst in tcand.items()}, texts, cur, pat,
                          LIB_PER_TRADITION if lib_side else PER_TRADITION, PER_CHAPTER, MIN_SCORE, MIN_CHARS, log)
        traditions = [{"id": r, "name": rel_name.get(r, r), "passages": ps} for r, ps in got.items()]
        if lib_side:  # the Library's themes echo only a few traditions, each reviewed by hand (curation "only");
            # a new closest tradition isn't added unreviewed (the Dec 23 review found most such echoes off-theme)
            reviewed = {r for r, rule in cur.get("themes", {}).get(th["id"], {}).items() if rule.get("only")}
            traditions = [x for x in traditions if x["id"] in reviewed]
            traditions.sort(key=lambda x: -sum(p["score"] for p in x["passages"][:3]) / min(3, len(x["passages"])))
            traditions = traditions[:LIB_TRADITIONS]
        # A to Z by name, said so on the page: no tradition comes first by default (the page shows philosophy and
        # psychology in their own section after the scriptures; a reader's chosen traditions move to the top there)
        traditions.sort(key=lambda x: "".join(ch for ch in unicodedata.normalize("NFD", x["name"]) if not unicodedata.combining(ch)).casefold())
        books = doc["books"]
        out = {**{k: v for k, v in doc.items() if k != "books"}, "traditions": traditions, "books": books}
        # traditions the curation hid on this theme (nothing on it on the site), named on the page ("Not shown here")
        shown_ids = {t["id"] for t in traditions}
        hidden = sorted({rel_name.get(r, r) for r, rule in cur.get("themes", {}).get(th["id"], {}).items() if rule.get("hide") and r not in shown_ids})
        if hidden and not lib_side:
            out["hidden"] = hidden
        for t in traditions:
            for p in t["passages"]:
                chips[p["ref"]].append(doc["id"])
        for bk in books:
            for p in bk["passages"]:
                chips[p["ref"]].append(doc["id"])
        with open(os.path.join(tmp, f"{doc['id']}.json"), "w", encoding="utf8") as fh:
            json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
        out.setdefault("side", "scriptures")
        index.append({**{k: out[k] for k in ("id", "name", "group", "text", "side")}, "traditions": len(traditions), "books": len(books), "passages": sum(len(t["passages"]) for t in traditions) + sum(len(b["passages"]) for b in books)})
        print(f"  {out['name']}: {len(traditions)} traditions, {len(books)} books · " + ", ".join(t["name"] for t in traditions[:4]) + " · " + ", ".join(b["title"] for b in books[:4]), flush=True)
    with open(os.path.join(tmp, "index.json"), "w", encoding="utf8") as fh:
        json.dump(index, fh, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(tmp, "names.json"), "w", encoding="utf8") as fh:  # id → name (the reader's Study Lab drawer)
        json.dump({t["id"]: t["name"] for t in index}, fh, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(tmp, "refs.json"), "w", encoding="utf8") as fh:
        json.dump(chips, fh, ensure_ascii=False, separators=(",", ":"))
    old = OUT + ".old"
    if os.path.isdir(old):
        shutil.rmtree(old)
    if os.path.isdir(OUT):
        os.rename(OUT, old)
    os.rename(tmp, OUT)
    if os.path.isdir(old):
        shutil.rmtree(old)
    with open(SKIPPED, "w", encoding="utf8") as fh:
        fh.write("theme\ttradition\tref\twhy\ttext\n" + "".join("\t".join(" ".join(str(y).split()) for y in x) + "\n" for x in log))
    print(f"themes: {len(index)} themes, {len(chips)} passages with theme chips; {len(log)} candidates skipped by the curation rules ({SKIPPED})")


if __name__ == "__main__":
    if "--pick" in sys.argv:
        write(json.load(open(os.path.join(ROOT, "data", "themes.json"), encoding="utf8")))
    else:
        main()
