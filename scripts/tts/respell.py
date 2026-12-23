"""What the English voice reads, never the text on screen (Dec 23 2026, from the first read-aloud run of the new
books): Kokoro's English voice spells Greek letter name by letter name, so Greek words are respelled in Latin letters;
the few Hebrew words are skipped; "&c." is read as "et cetera" (it was heard as "and see"); in Pargiter's Markandeya
Purana s' and c' (his s-acute and c) are read as "sh" and "ch"."""
import re
import unicodedata

_G = dict(zip("αβγδεζηθικλμνξοπρσςτυφχψω",
              ["a", "b", "g", "d", "e", "z", "ay", "th", "i", "k", "l", "m", "n", "x", "o", "p", "r", "s", "s", "t", "u",
               "ph", "kh", "ps", "oh"]))


def _greek(m: "re.Match[str]") -> str:
    d = unicodedata.normalize("NFD", m[0])
    rough = "\u0314" in d
    w = "".join(c for c in d.lower() if not unicodedata.combining(c))
    for a, b in (("ου", "oo"), ("ει", "ay"), ("οι", "oy"), ("αι", "eye"), ("ευ", "eu"), ("γγ", "ng")):
        w = w.replace(a, b)
    return ("h" if rough else "") + "".join(_G.get(c, c) for c in w)


def respell(t: str, work: str = "") -> str:
    t = re.sub(r"[\u0370-\u03ff\u1f00-\u1fff][\u0300-\u036f\u0370-\u03ff\u1f00-\u1fff]*", _greek, t)
    t = re.sub(r"[\u0590-\u05ff]+", "", t)
    t = re.sub(r"&c\.?(?=\s*(?:$|[\"'\u201d\u2019)]*\s+[A-Z]))", "et cetera.", t)
    t = t.replace("&c.", "et cetera,").replace("&c", "et cetera")
    if work == "markandeya-purana":
        t = re.sub(r"([SsCc])['\u2019](?=[A-Za-z])(?!s\b)", lambda m: {"S": "Sh", "s": "sh", "C": "Ch", "c": "ch"}[m[1]], t)
    return t
