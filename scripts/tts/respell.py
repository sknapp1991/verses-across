"""What the English voice reads, never the text on screen (Dec 23 2026, from the first read-aloud run of the new
books): Kokoro's English voice spells Greek letter name by letter name, so Greek words are respelled in Latin letters;
the few Hebrew words are skipped; Roman chapter numbers in references are said as numbers; "&c." is read as "et cetera" (it was heard as "and see"); in Pargiter's Markandeya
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


# Roman chapter numbers in references: Kokoro reads "Matt. vi. 19" as "Matt. Roman six nineteen". Only a numeral that
# directly follows a book's name or abbreviation (or "ch.") is turned into digits, so "I", "civil", "did" and a king's
# or pope's number are left alone.
_ABBR = ("Gen|Jos|Ex|Exod|Lev|Num|Numb|Deut|Josh|Judg|Sam|Kgs|Chron|Chr|Neh|Esth|Ps|Pss|Psa|Prov|Eccl|Eccles|Ecclus|Cant|Isa|"
         "Is|Jer|Lam|Ezek|Dan|Hos|Obad|Mic|Nah|Hab|Zeph|Hag|Zech|Mal|Matt|Mat|Mk|Lk|Jn|Rom|Cor|Gal|Eph|Ephes|Phil|Col|"
         "Thess|Tim|Tit|Philem|Heb|Jas|Pet|Rev|Apoc|Tob|Wisd|Sir|Bar|Macc|Esdr|ch|Ch|chap|Chap|chaps|Chaps")
_NAMES = ("Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|"
          "Job|Psalm|Psalms|Proverbs|Ecclesiastes|Ecclesiasticus|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|"
          "Amos|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|"
          "Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|"
          "Peter|Jude|Revelation|Tobit|Judith|Wisdom|Baruch|Maccabees|Esdras|chapter|Chapter")
_ROMAN = r"(?=[ivxlc])c{0,3}(?:xc|xl|l?x{0,3})(?:ix|iv|v?i{0,3})"
_UPPER = r"(?=[IVXLC])C{0,3}(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})"
_NUM = rf"(?P<n>{_ROMAN}|{_UPPER})(?![^\W\d_])"
_VERSE = r"(?=[.,:]\s*\d{1,3}(?!\d))"
_END = r"(?=\s*$|\.(?![^\W\d_])|\s*[;,:)\]\"'\u201d\u2019])"
_HEAD = re.compile(rf"\b(?:(?P<abbr>(?:{_ABBR})\.)|(?P<name>{_NAMES}))\s+{_NUM}")
_NEXT = re.compile(rf"(?:[.,:]?\s*\d{{1,3}}(?!\d)(?:\s*[-\u2013,]\s*\d{{1,3}}(?!\d))*(?:\s*ff?\b)?)?\.?\s*(?:[;,\u2013\u2014-]|and\b|&)\s*{_NUM}")


def _arabic(r: str) -> str:
    v = [{"i": 1, "v": 5, "x": 10, "l": 50, "c": 100}[c] for c in r.lower()]
    return str(sum(-a if a < b else a for a, b in zip(v, v[1:] + [0])))


def _is_ref(t: str, m: "re.Match[str]", abbr: str, chained: bool) -> bool:
    n, rest = m["n"], t[m.end("n"):]
    if re.match(_VERSE, rest) or (n.islower() and len(n) > 1 and re.match(r"\s+\d{1,3}(?!\d)", rest)):
        return not (chained and n == "I")
    if not re.match(_END, rest) or (n == "v" and re.match(r"\.\s+[A-Z]", rest) and not abbr):
        return False  # "Doe v. Roe"
    if chained:
        return n.islower() and len(n) > 1
    # no verse number: "James II." and "John XXIII." are people; "I" is mostly the pronoun
    return n.islower() or (bool(abbr) and (n != "I" or abbr.lower().startswith("ch")))


def _references(t: str) -> str:
    spans = []
    for m in _HEAD.finditer(t):
        if not _is_ref(t, m, m["abbr"] or "", False):
            continue
        while m:
            spans.append(m.span("n"))
            m = _NEXT.match(t, m.end("n"))
            if m and not _is_ref(t, m, "", True):
                m = None
    for a, b in sorted(set(spans), reverse=True):
        t = t[:a] + _arabic(t[a:b]) + t[b:]
    return t


def respell(t: str, work: str = "") -> str:
    # Ligatures: "Phœnician" was said "fo-nishan" and "Æschylus" "EE-shilus"; spelled out they are read properly.
    t = t.replace("œ", "oe").replace("Œ", "Oe").replace("æ", "ae").replace("Æ", "Ae")
    t = re.sub(r"[\u0370-\u03ff\u1f00-\u1fff][\u0300-\u036f\u0370-\u03ff\u1f00-\u1fff]*", _greek, t)
    t = re.sub(r"[\u0590-\u05ff]+", "", t)
    t = re.sub(r"&c\.?(?=\s*(?:$|[\"'\u201d\u2019)]*\s+[A-Z]))", "et cetera.", t)
    t = t.replace("&c.", "et cetera,").replace("&c", "et cetera")
    t = _references(t)
    if work == "markandeya-purana":
        t = re.sub(r"([SsCc])['\u2019](?=[A-Za-z])(?!s\b)", lambda m: {"S": "Sh", "s": "sh", "C": "Ch", "c": "ch"}[m[1]], t)
    # Dec 23 2026 (second read-aloud run): Kokoro read dotted and accented letters (ṇ ḷ ṣ š ḫ Ḥ á) as letter names and
    # code numbers. These works were rendered with this rule; keep it or a re-render brings the gibberish back.
    if work == "idea-of-the-holy":
        t = re.sub("[śṣŚṢ]", "sh", unicodedata.normalize("NFC", t)).replace("ẖ", "h")
    # Mead's macrons: not spelled out, but "Aphroditē" came out as "AF-ro-dite"; without the mark it is said right.
    if work == "hermetica":
        t = unicodedata.normalize("NFC", unicodedata.normalize("NFD", t).replace("\u0304", ""))
    indic = work in ("tamil-saivite-hymns", "alvar-hymns")
    if indic or work in ("mandaean-john-book", "tarjuman-al-ashwaq", "yezidi-books", "bijak"):
        t = unicodedata.normalize("NFC", t).replace("\u202f", " ").replace("ᵉ", "e")
        t = re.sub(r"[ʿʾ]", "", t)
        t = re.sub(r"(?<=[^\W\d_])[’‘](?=[ûâîáíú])", "", t)
        soft = "śṣšŚṢŠ" if indic else "šŚŠ"  # Semitic ṣ stays a plain s
        t = re.sub(f"[{soft}](h?)", lambda m: "Sh" if m[0][0].isupper() else "sh", t)
        t = t.replace("ḫ", "kh").replace("Ḫ", "Kh")
        t = "".join(c if c in "éèÉÈ" else "".join(x for x in unicodedata.normalize("NFD", c) if not unicodedata.combining(x)) for c in t)
    return t
