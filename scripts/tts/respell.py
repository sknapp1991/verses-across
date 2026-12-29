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


# Dec 24 2026 (third read-aloud run: Siddur, Pure Land sutras, Origin of Man, Zohar, Ramcharitmanas), each checked
# against the voice's phonemes. Siddur: Hebrew words the voice says with an English "ch", "j" or soft g.
_SIDDUR = {
    "Cong.": "Congregation", "Chanukah": "Hanukkah", "Chamochah": "Kha-mokha", "Selichah": "Selikha",
    "Selichoth": "Selikhoth", "Geulah": "Gay-oolah", "Gevurot": "Ghevurot", "Zebachim": "Zevahim", "Rachum": "Rahum",
    "Tachanun": "Tahanun", "Malchut": "Malkhut", "Barechu": "Barkhu", "Hamapil": "Hamappeel", "Refuah": "Refooah",
}
# Mathers' short reference names (said as "prov", "kant", "egzod"), expanded only before a chapter number.
_BOOKS = {
    "Gen": "Genesis", "Exod": "Exodus", "Lev": "Leviticus", "Levit": "Leviticus", "Num": "Numbers", "Deut": "Deuteronomy",
    "Josh": "Joshua", "Sam": "Samuel", "Chron": "Chronicles", "Est": "Esther", "Ps": "Psalm", "Psa": "Psalm",
    "Prov": "Proverbs", "Eccl": "Ecclesiastes", "Eccles": "Ecclesiastes", "Cant": "Canticles", "Isa": "Isaiah",
    "Is": "Isaiah", "Jer": "Jeremiah", "Lam": "Lamentations", "Ezek": "Ezekiel", "Dan": "Daniel", "Hos": "Hosea",
    "Obad": "Obadiah", "Mic": "Micah", "Hab": "Habakkuk", "Zeph": "Zephaniah", "Zech": "Zechariah",
    "Zach": "Zechariah", "Mal": "Malachi",
}


def _words(t: str, table: "dict[str, str]") -> str:
    for a, b in table.items():
        t = re.sub(rf"(?<![^\W\d_]){re.escape(a)}(?![^\W\d_])", b, t)
    return t


def _no_marks(t: str, keep: str = "") -> str:
    return "".join(c if c in keep else "".join(x for x in unicodedata.normalize("NFD", c) if not unicodedata.combining(x))
                   for c in unicodedata.normalize("NFC", t))


def _say(t: str, sounds: "dict[str, str]") -> str:
    """Kokoro's "[word](/phonemes/)" form, for names no plain respelling gets right."""
    return re.sub(rf"(?<![^\W\d_])(?:{'|'.join(sorted(map(re.escape, sounds), key=len, reverse=True))})(?![^\W\d_])",
                  lambda m: f"[{m[0]}](/{sounds[m[0]]}/)", t)


# Dec 28 2026 (Berean read-aloud): some Bible words in all capitals were spelled out letter by letter ("MENE" as
# "em ee en ee", "LORDS", sometimes "JEWS" and "AM"). "LORD" and "GOD" are already said as words.
_CAPS = {"AM": "Am", "JEWS": "Jews", "LORDS": "Lords"}
_WALL = {"MENE": "mˈini", "TEKEL": "tˈɛkəl", "PARSIN": "pˈɑɹsɪn", "PERES": "pˈɛɹɛz"}


def respell(t: str, work: str = "") -> str:
    # Ligatures: "Phœnician" was said "fo-nishan" and "Æschylus" "EE-shilus"; spelled out they are read properly.
    t = t.replace("œ", "oe").replace("Œ", "Oe").replace("æ", "ae").replace("Æ", "Ae")
    t = re.sub(r"[\u0370-\u03ff\u1f00-\u1fff][\u0300-\u036f\u0370-\u03ff\u1f00-\u1fff]*", _greek, t)
    t = re.sub(r"[\u0590-\u05ff]+", "", t)
    t = re.sub(r"&c\.?(?=\s*(?:$|[\"'\u201d\u2019)]*\s+[A-Z]))", "et cetera.", t)
    t = t.replace("&c.", "et cetera,").replace("&c", "et cetera")
    t = _references(t)
    if work == "bible":
        t = _say(_words(t, _CAPS), _WALL)
    if work == "markandeya-purana":
        t = re.sub(r"([SsCc])['\u2019](?=[A-Za-z])(?!s\b)", lambda m: {"S": "Sh", "s": "sh", "C": "Ch", "c": "ch"}[m[1]], t)
    # Dec 23 2026 (second read-aloud run): Kokoro read dotted and accented letters (ṇ ḷ ṣ š ḫ Ḥ á) as letter names and
    # code numbers. These works were rendered with this rule; keep it or a re-render brings the gibberish back.
    if work == "idea-of-the-holy":
        t = re.sub("[śṣŚṢ]", "sh", unicodedata.normalize("NFC", t)).replace("ẖ", "h")
    # Mead's macrons: not spelled out, but "Aphroditē" came out as "AF-ro-dite"; without the mark it is said right.
    if work == "hermetica":
        t = unicodedata.normalize("NFC", unicodedata.normalize("NFD", t).replace("\u0304", ""))
    # Verse and section ranges: "Deut. 6. 4—9" was read "six four nine".
    if work in ("siddur", "zohar"):
        t = re.sub(r"(?<=\d)\s*[-\u2013\u2014]\s*(?=\d)", " to ", t)
    if work == "siddur":
        t = _words(t, _SIDDUR)
    if work == "zohar":
        t = re.sub(r"\b([A-Z][a-z]+)\.(?=\s*\d)", lambda m: _BOOKS.get(m[1], m[1] + "."), t)
        t = t.replace("§§", "sections ").replace("§", "section ").replace("viz.", "namely")
        t = _words(t, {"Schimeon": "Shimeon", "Däath": "Da-ath", "II": "I I"})  # II = two letters Yod
    # Müller and Takakusu: the circumflexes are said well and help the stress; ṅ and ñ are spelled out as code.
    if work in ("sukhavati-larger", "amitayurdhyana"):
        t = unicodedata.normalize("NFC", t)
        t = t.replace("Mañgusr", "Manjushr").replace("Gaṅg", "Gang").replace("ṅ", "n").replace("ñ", "n")
        t = t.replace("Ânanda", "Ananda").replace("Srâvaka", "Shravaka").replace("viz.", "namely")
        t = _say(t, {"Amitâyus": "ˌʌmɪtˈɑjʊs", "Amitâyu": "ˌʌmɪtˈɑju"})
    # Nukariya: macrons and dotted letters came out as letter names.
    if work == "origin-of-man":
        t = unicodedata.normalize("NFC", t).replace("ṁ", "m")
        t = re.sub("[çÇṣśṢŚ]", lambda m: "Sh" if m[0].isupper() else "sh", t)
        t = _no_marks(t, "éèÉÈ")
        v = "vɪʤnjˈɑnə"
        t = _say(t, {"Vijnana": v, "vijnana": v, "Vijnanas": v + "z", "vijnanas": v + "z"})
    # Growse: the acute accents are mostly read well; these names were not. Indian digit grouping: "1,00,000".
    if work == "ramcharitmanas":
        t = unicodedata.normalize("NFC", t)
        t = re.sub(r"\b(\d),00,000\b", r"\g<1>00,000", t)
        t = _words(t, {"Mayá": "Maaya", "Siva": "Shiva", "Avadh": "Awadh"})
        t = _say(t, {"Ayodhyá": "əjˈOdjə"})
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
