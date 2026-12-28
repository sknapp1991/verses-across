"""
Theme passage picker: which of the closest-scoring verses a tradition shows on a theme page.

scripts/themes/build.py scores every verse against every theme (embeddings) and hands the ranked candidates here.
Similarity alone picked badly for small traditions (Dec 23 fairness test, docs/user-tests-dec23/fairness.md):
a materialist creed that a Jain sutra quotes to refute it shown as Jain teaching, "(A heretic may say)",
a Bahá'í fine on adultery leading Forgiveness, a Jain rule on disposing of excrement leading Afterlife,
Quran warfare verses leading "Loving enemies". So a candidate is now also checked against the curation file
data/themes-curation.json (the rules and every review decision live there, reviewed, with a reason each):

  exclude      a passage never shown (global, or for one theme and tradition)
  pin          passages a tradition leads with on a theme (read in context: the tradition's own view). A pin whose
               why says what it says was chosen (written out with "chosen": true, marked on the page); one whose why
               starts "found by similarity" was one of the AI's own picks, kept (no mark). "at": the words its
               excerpt starts from, when the passage sits deep in a long verse (the Mahabharata's golden rule).
  only         a reviewed tradition shows its pins and nothing else (no unreviewed passages filled in after them)
  hide         a tradition shown nothing on a theme (nothing on the site states its view: no bad fit instead)
  patterns     opponent   the verse voices a view the text refutes, a heretic, an elided formula
               context    the same, said in the verse just before (the speech runs on into this one)
               penalty    fines, floggings, death sentences: kept only on themes about law and justice
               impurity   waste, corpses, menstrual impurity: never a theme's point unless the theme names it
  fragments    a verse that starts mid-sentence (lower-case first word) says little without the one before
  repeats      the same words in another edition (the four Baltimore Catechisms) are shown once

scripts/test-theme-curation.mts checks the built files against the same file.
"""
import json
import os
import re
import unicodedata
from collections import defaultdict

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CURATION = os.path.join(ROOT, "data", "themes-curation.json")
TEXTS = os.path.join(ROOT, "public", "texts")
# a pin whose why starts so was found by similarity and kept in a review, not chosen as the passage (no "chosen" mark)
KEPT = "found by similarity"
# versions that are AI translations (data/catalog.json kind "ai"): a passage read from one is written out "ai": true
# and labelled "AI translation" on the page, chosen or not
AI_VERSIONS = {v["id"] for v in json.load(open(os.path.join(ROOT, "data", "catalog.json"), encoding="utf8"))["versions"] if v.get("kind") == "ai"}


def load_curation():
    c = json.load(open(CURATION, encoding="utf8"))
    pat = {k: [re.compile(p, re.I) for p in v] for k, v in c["patterns"].items() if isinstance(v, list)}
    return c, pat


class Texts:
    """Verse text and its neighbours, from the same English version the embeddings used."""

    def __init__(self, embed):
        self.embed = embed
        self.books = {}

    def chapter(self, work, book, ch):
        key = (work, book)
        if key not in self.books:
            p = os.path.join(TEXTS, work, self.embed.get(work, ""), book + ".json")
            self.books[key] = json.load(open(p, encoding="utf8"))["chapters"] if os.path.exists(p) else {}
        return self.books[key].get(str(ch), {}).get("verses", [])

    def verse(self, ref):
        """(text, [up to 2 verses before, nearest last]) for "work/book/ch:v"."""
        m = re.match(r"^([^/]+)/([^/]+)/(\d+):(.+)$", ref)
        w, b, c, v = m.group(1), m.group(2), int(m.group(3)), m.group(4)
        vs = self.chapter(w, b, c)
        for i, x in enumerate(vs):
            if str(x["v"]) == v:
                before = [(y.get("t") or "").strip() for y in vs[max(0, i - 2):i]]
                return (x.get("t") or "").strip()[:1200], before
        return None, []

    def is_ai(self, ref):
        """Whether the version this ref's words are read from is an AI translation."""
        return self.embed.get(ref.split("/", 1)[0], "") in AI_VERSIONS

    def full(self, ref):
        """The whole verse, spaces evened out (verse() cuts at 1,200 characters)."""
        m = re.match(r"^([^/]+)/([^/]+)/(\d+):(.+)$", ref)
        for x in self.chapter(m.group(1), m.group(2), int(m.group(3))):
            if str(x["v"]) == m.group(4):
                return " ".join((x.get("t") or "").split())
        return ""


LEAD_JUNK = re.compile(r"^(?:\s|\d+[.:)]?|[ivxl]+\.|\(ll?\.[^)]*\)|\([^)]{0,12}\)|['\"\u2018\u2019\u201c\u201d(\[])+", re.I)


def is_fragment(text):
    s = LEAD_JUNK.sub("", text)
    return bool(s) and s[0].islower()


def plain(t):
    """Accents and diacritics off (the Aqdas's "miṯẖqals" → "mithqals"), so the patterns stay plain ASCII."""
    return "".join(ch for ch in unicodedata.normalize("NFD", t) if not unicodedata.combining(ch))


def judge(theme, text, before, pat, cur):
    """None if the passage may be shown on this theme, else the reason it may not."""
    text, before = plain(text), [plain(b) for b in before]
    if any(p.search(text) for p in pat["opponent"]):
        return "opponent"
    if before and any(p.search(before[-1]) for p in pat["context"]):
        return "opponent (verse before)"
    if is_fragment(text):
        return "fragment"
    words = (theme["name"] + " " + theme.get("query", theme["text"])).lower()
    if theme["id"] not in cur["penalty_ok_themes"] and any(p.search(text) for p in pat["penalty"]):
        return "penalty"
    if theme["id"] not in cur.get("impurity_ok_themes", []) and not any(p.search(words) for p in pat["impurity"]) and any(p.search(text) for p in pat["impurity"]):
        return "impurity"
    return None


def excerpt(t, n=420):
    t = " ".join(t.split())
    if len(t) <= n:
        return t
    return t[:n].rsplit(" ", 1)[0] + "…"


def pick(theme, cands, texts, cur, pat, per_trad, per_chapter, min_score, min_chars, log=None):
    """cands: {tradition: [(ref, score 0-1), …] best first} → {tradition: [passages]} (traditions with none left out)."""
    tc = cur.get("themes", {}).get(theme["id"], {})
    out = {}
    for r, lst in cands.items():
        rule = tc.get(r, {})
        if rule.get("hide"):
            continue
        excl = set(cur["exclude"]) | set(rule.get("exclude", {}))
        score_of = dict(lst)
        got, per_ch, seen, said = [], defaultdict(int), set(), set()
        key = lambda t: re.sub(r"\W+", " ", t.lower())[:160]  # the same words in another edition (Baltimore Catechism 1-4)
        for pin in rule.get("pin", []):
            ref = pin["ref"]
            t, _ = texts.verse(ref)
            if not t:
                raise SystemExit(f"themes-curation: pinned {ref} ({theme['id']}/{r}) not found in the texts")
            shown = excerpt(t)
            if pin.get("at"):
                full = texts.full(ref)
                i = full.find(pin["at"])
                if i < 0:
                    raise SystemExit(f"themes-curation: pinned {ref} ({theme['id']}/{r}) hasn't got the words {pin['at']!r}")
                shown = ("… " if i else "") + excerpt(full[i:])
            p = {"ref": ref, "text": shown, "score": round(score_of.get(ref, min_score) * 100)}
            if not pin.get("why", "").startswith(KEPT):
                p["chosen"] = True
            if texts.is_ai(ref):
                p["ai"] = True
            got.append(p)
            seen.add(ref)
            said.add(key(t))
            w, b, c = ref.rsplit(":", 1)[0].rsplit("/", 2)
            per_ch[(w, b, c)] += 1
        for ref, sc in ([] if rule.get("only") else lst):
            if sc < min_score or len(got) >= per_trad:
                break
            if ref in seen or ref in excl:
                continue
            w, b, c = ref.rsplit(":", 1)[0].rsplit("/", 2)
            if per_ch[(w, b, c)] >= per_chapter:
                continue
            t, before = texts.verse(ref)
            if not t or len(t) < min_chars or key(t) in said:
                continue  # (a one-word verse or a heading says little on its own; a repeat says nothing new)
            why = judge(theme, t, before, pat, cur)
            if why:
                if log is not None:
                    log.append((theme["id"], r, ref, why, t[:140]))
                continue
            per_ch[(w, b, c)] += 1
            seen.add(ref)
            said.add(key(t))
            got.append({"ref": ref, "text": excerpt(t), "score": round(sc * 100), **({"ai": True} if texts.is_ai(ref) else {})})
        if got:
            out[r] = got
    return out
