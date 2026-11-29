"""
Human readings from LibriVox (public domain) for Bibles other than the KJV, cut into chapters with verse
timings in the same layout as every other voice:
  .cache-audio/<version>/librivox/<book>/<chapter>.mp3  +  <chapter>.json  {"verses": [{"v","s","e"}], ...}

Sets (LibriVox project title → our version): Spanish Reina-Valera 1909, French Louis Segond 1910, German
Luther 1912, Hebrew (Masoretic text), Greek (Patriarchal / Stephanus New Testament). Skylar OK'd it Nov 12.

  .venv-tts/Scripts/python -u scripts/tts/librivox-sets.py fetch [--set rvr1909]   # MP3s from archive.org
  .venv-tts/Scripts/python -u scripts/tts/librivox-sets.py align [--set rvr1909] [--limit N]

Library Across books (Nov 28): scripts/tts/librivox-lit.json lists literature works (data/literature-catalog.json)
with an explicit LibriVox project id each (titles repeat: Pride and Prejudice has 7 projects). Each becomes a set
named after the work ("lit-christmas-carol"), cut into .cache-audio/pg<N>/librivox/<book>/. They only run when
asked for (--set lit-<slug>, or --lit for all of them), never in the default all-sets run.

  .venv-tts/Scripts/python -u scripts/tts/librivox-sets.py fetch --set lit-christmas-carol
  .venv-tts/Scripts/python -u scripts/tts/librivox-sets.py align --set lit-christmas-carol   # + .cache-audio/lit-report.csv

How: the LibriVox catalogue lists the projects; each project's 64 kbps MP3s come from its archive.org item.
A file may hold one chapter, several, or a whole small book, and file titles aren't reliable, so each file is
transcribed with Whisper (large-v3-turbo, GPU; cached), matched against the project's books by shared
three-word runs to find which chapters it holds, then word by word (as scripts/tts/align-librivox.py does for
the KJV) to time each verse. A book read twice keeps the first reading. Safe to stop and re-run.

Engines (Nov 28): --engine openai (default, openai-whisper fp16) or --engine faster (faster-whisper / CTranslate2,
int8_float16, same model and decoding settings). Transcripts are cached without the engine's name, so to compare
engines on a book already done, give --out-root: transcripts, cut chapters, .done marks and lit-report.csv then go
under that folder in the same layout as .cache-audio (the source MP3s are still read from .cache-audio).

  .venv-tts/Scripts/python -u scripts/tts/librivox-sets.py align --set lit-alices-adventures-in-wonderland --engine faster --out-root .cache-audio/_fw-test

--rematch (Nov 29): the matching step alone on a Library book already cut: cached transcripts, no Whisper, no cutting;
the chapter files stay and their paragraph timings are written again (then run word-times.py). With --out-root the
new timings and lit-report.csv go there instead. --old-matcher leaves out the recovery of unheard paragraphs.

  .venv-tts/Scripts/python -u scripts/tts/librivox-sets.py align --set lit-pride-and-prejudice --rematch
"""
import argparse
import difflib
import json
import os
import re
import subprocess
import sys
import time
import unicodedata
import urllib.parse

if os.name == "nt":
    # Started from a background shell, every ffmpeg/ffprobe would open its own hidden console, and the small
    # desktop heap of a background session runs out after a few hundred (Windows rc 0xC0000142: "can't start").
    # No console at all for child processes (ours and Whisper's own ffmpeg calls).
    _popen_init = subprocess.Popen.__init__

    def _no_window(self, *a, **kw):
        kw["creationflags"] = kw.get("creationflags", 0) | 0x08000000  # CREATE_NO_WINDOW
        _popen_init(self, *a, **kw)

    subprocess.Popen.__init__ = _no_window
import urllib.request
from pathlib import Path

os.environ.setdefault("CUDA_MODULE_LOADING", "LAZY")  # CUDA kernels load when first used: less memory committed

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache-audio"
CATALOG = json.loads((ROOT / "data" / "catalog.json").read_text(encoding="utf-8"))
UA = {"User-Agent": "versesacross-audio-import/1.0"}

SETS = {
    "rvr1909": {"title": r"^Bible \(Reina Valera\)", "query": "Bible (Reina Valera)", "lang": "es"},
    "lsg1910": {"title": r"^Bible \(LSG, 1910\)", "query": "Bible (LSG, 1910)", "lang": "fr"},
    "luther1912": {"title": r"^Bibel \(LB 1912\)", "query": "Bibel (LB 1912)", "lang": "de"},
    "hebrew": {"title": r"^Bible \(Hebrew\)", "query": "Bible (Hebrew)", "lang": "he"},
    "greek": {"title": r"^Bible \((?:PE|STE)\)", "query": ["Bible (PE)", "Bible (STE)"], "lang": "el"},
    # English Bibles after the other scriptures (Skylar, Nov 14): BBE, ASV, YLT, WEB last.
    "bbe": {"title": r"^Bible \(BBE\)", "query": "Bible (BBE)", "lang": "en"},
    "asv": {"title": r"^Bible \(ASV\)", "query": "Bible (ASV)", "lang": "en"},
    "ylt": {"title": r"^Bible \(YLT\)", "query": "Bible (YLT)", "lang": "en"},
    # WEB: one complete single-reader recording (Ron Altman, LibriVox 21093) instead of the scattered per-book
    # projects, which cover only 29 books (mostly the NT) plus a Psalms "Selections" that would be cut as all of Psalms.
    "web": {"title": r"^Bible \(WEB\): Complete$", "query": "Bible (WEB): Complete", "lang": "en", "complete": True},
    # Beyond the Bible (Skylar, Nov 14: other scriptures first, fastest first). Each reads the same edition the
    # site shows (checked against LibriVox's source text). "work" = our work; "version" = our version id;
    # without "books", a project may hold any book of the work (found by matching the words).
    "higginson": {"title": r"^Enchiridion \(Higginson", "query": "Enchiridion (Higginson", "lang": "en", "work": "enchiridion"},
    "parker": {"title": r"^Australian Legendary", "query": "Australian Legendary", "lang": "en", "work": "australian"},
    "jennings": {"title": r"^Analects of Confucius$", "query": "Analects of Confucius", "lang": "en", "work": "analects"},  # Jennings, not Legge
    "johnston": {"title": r"^Yoga Sutras of Patanjali: The Book of the Spiritual Man", "query": "Yoga Sutras of Patanjali", "lang": "en", "work": "yoga-sutras"},
    "charles": {"title": r"^Book of Enoch$", "query": "Book of Enoch", "lang": "en", "work": "enoch"},
    "mclaughlin": {"title": r"^Myths and Legends of the Sioux", "query": "Myths and Legends of the Sioux", "lang": "en", "work": "sioux"},
    "chrystal": {"title": r"^Meditations of the Emperor Marcus Aurelius", "query": "Meditations of the Emperor", "lang": "en", "work": "meditations"},  # Chrystal, not Long
    "chamberlain": {"title": r"^Kojiki", "query": "Kojiki", "lang": "en", "work": "kojiki"},
    "leonard": {"title": r"^On the Nature of Things \(Leonard", "query": "On the Nature of Things", "lang": "en", "work": "lucretius"},
    "pusey": {"title": r"^Confessions \(Pusey", "query": "Confessions (Pusey", "lang": "en", "work": "confessions"},
    "griffith-ry": {"title": r"^Ramayan, Book \d", "query": "Ramayan, Book", "lang": "en", "work": "ramayana", "book_re": r"Book (\d+)", "book_fmt": "ry{}"},
    # Nov 18 (Skylar: go): every LibriVox reading whose source text is the edition the site shows (LibriVox's
    # url_text_source checked against catalog.json's sourceUrl; same Gutenberg ebook, or the same translation).
    # Scripture first, then classics and philosophy.
    "pickthall": {"title": r"^Meaning of the Glorious Koran$", "query": "Meaning of the Glorious Koran", "lang": "en", "work": "quran"},
    # One book per project (matching by words alone ran Genesis on into Exodus).
    "jps1917": {"title": r"^Torah \(JPSA\) 0[1-5]:", "query": "Torah (JPSA)", "lang": "en", "work": "tanakh",
                "book_re": r"\) 0(\d):", "book_ids": ["gen", "exo", "lev", "num", "deu"]},
    "long": {"title": r"^Meditations$", "query": "Meditations", "lang": "en", "work": "meditations"},  # Harvard Classics = Long
    "benham": {"title": r"^Imitation of Christ$", "query": "Imitation of Christ", "lang": "en", "work": "imitation"},
    "legge-ttc": {"title": r"^Tao Teh King$", "query": "Tao Teh King", "lang": "en", "work": "tao-te-ching"},
    "legge-ic": {"title": r"^Yi King - I Ching", "query": "Yi King", "lang": "en", "work": "i-ching"},
    "legge-gl": {"title": r"^Great Learning & The Doctrine of the Mean$", "query": "Great Learning", "lang": "en", "work": "great-learning"},
    "legge-mean": {"title": r"^Great Learning & The Doctrine of the Mean$", "query": "Great Learning", "lang": "en", "work": "mean"},
    "legge-men": {"title": r"^Works of Mencius$", "query": "Works of Mencius", "lang": "en", "work": "mencius"},
    "dryden": {"title": r"^Aeneid$", "query": "Aeneid", "lang": "en", "work": "aeneid"},
    "butler-il": {"title": r"^Iliad$", "query": "Iliad", "lang": "en", "work": "iliad"},
    "butler-od": {"title": r"^Odyssey$", "query": "Odyssey", "lang": "en", "work": "odyssey"},
    "evelyn-white": {"title": r"^Works and Days, The Theogony", "query": "Works and Days", "lang": "en", "work": "hesiod",
                     "books": ["works-days", "theogony"]},
    "zimmern": {"title": r"^Beyond Good and Evil$", "query": "Beyond Good and Evil", "lang": "en", "work": "beyond-good-evil"},
    "common": {"title": r"^Thus Spake Zarathustra: A Book for All and None$", "query": "Thus Spake Zarathustra", "lang": "en", "work": "zarathustra"},
    "veitch": {"title": r"^Discourse on the Method of Rightly", "query": "Discourse on the Method", "lang": "en", "work": "discourse-method"},
    "emerson": {"title": r"^Essays, First Series$", "query": "Essays, First Series", "lang": "en", "work": "emerson-essays"},
    "hall": {"title": r"^General Introduction to Psychoanalysis$", "query": "General Introduction to Psychoanalysis", "lang": "en", "work": "freud-intro"},
    "hinkle": {"title": r"^Psychology of the Unconscious$", "query": "Psychology of the Unconscious", "lang": "en", "work": "jung-unconscious"},
    "hume": {"title": r"^Dialogues Concerning Natural Religion$", "query": "Dialogues Concerning Natural Religion", "lang": "en", "work": "hume-dialogues"},
    "abbott-cpr": {"title": r"^Critique of Practical Reason$", "query": "Critique of Practical Reason", "lang": "en", "work": "kant-practical"},
    "meiklejohn": {"title": r"^Critique of Pure Reason$", "query": "Critique of Pure Reason", "lang": "en", "work": "kant-pure"},
    "abbott-gw": {"title": r"^Fundamental Principles of the Metaphysic of Morals$", "query": "Fundamental Principles of the Metaphysic", "lang": "en", "work": "kant-groundwork"},
    "hobbes": {"title": r"^Leviathan \(Books", "query": "Leviathan (Books", "lang": "en", "work": "leviathan"},
    "mill": {"title": r"^On Liberty$", "query": "On Liberty", "lang": "en", "work": "on-liberty"},  # Harvard Classics text
    "trotter": {"title": r"^Pensées$", "query": "Pensées", "lang": "en", "work": "pensees"},  # Harvard Classics = Trotter
    "jowett-rep": {"title": r"^Republic$", "query": "Republic", "lang": "en", "work": "republic"},
    "russell": {"title": r"^Problems of Philosophy$", "query": "Problems of Philosophy", "lang": "en", "work": "russell-problems"},
    "locke": {"title": r"^Two Treatises of Civil Government$", "query": "Two Treatises of Civil Government", "lang": "en", "work": "second-treatise"},
    "elwes": {"title": r"^Ethics$", "query": "Ethics", "lang": "en", "work": "spinoza-ethics"},
    "james": {"title": r"^Varieties of Religious Experience$", "query": "Varieties of Religious Experience", "lang": "en", "work": "varieties"},
    "le-bon": {"title": r"^Crowd: A Study of the Popular Mind$", "query": "Crowd: A Study", "lang": "en", "work": "the-crowd"},
    "kjv-apoc": {
        "title": r"^Bible \(KJV\) Apocrypha/Deuterocanon:",
        "query": "Bible (KJV) Apocrypha",
        "lang": "en",
        "work": "bible",
        "version": "kjv",
        "books": ["tob", "wis", "1ma", "2ma", "sus", "bel"],
    },
}
ENGINE = "openai"  # --engine: "openai" (openai-whisper) or "faster" (faster-whisper, CTranslate2)
OUT = CACHE  # --out-root: where transcripts, chapters and reports go (default .cache-audio itself)
REMATCH = False  # --rematch: re-time the chapters already cut, from the cached transcripts (no Whisper, no ffmpeg)
RECOVER = True  # align(): recover unheard paragraphs between heard neighbours (False = the matcher before Nov 29)
WORK = "bible"  # set per set in main(): the work whose texts are matched
VERSION = ""  # …and the version (our id)

# Book order (Old Testament 1–39, New Testament 1–27), as LibriVox numbers its Bible projects.
OT, NT = [], []
for rel in CATALOG["religions"]:
    for col in rel["collections"]:
        if col["id"] == "ot":
            OT = [it["id"] for it in col["items"]]
        if col["id"] == "nt":
            NT = [it["id"] for it in col["items"]]
CHAPTERS = {it["id"]: it["chapters"] for rel in CATALOG["religions"] for col in rel["collections"] if col["id"] in ("ot", "nt") for it in col["items"]}
# Every work's books and chapter counts: {"work": {"book": chapters}} (in shelf order)
WORK_BOOKS: dict = {}
for rel in CATALOG["religions"]:
    for col in rel["collections"]:
        for it in col["items"]:
            if it.get("work") and it.get("chapters"):
                WORK_BOOKS.setdefault(it["work"], {}).setdefault(it["id"], it["chapters"])


# Library Across literature works: one book each, one version per Gutenberg edition (as src/lib/catalog.ts expands them).
LIT = json.loads((ROOT / "data" / "literature-catalog.json").read_text(encoding="utf-8"))
LIT_VERSION = {}  # work -> "pg<N>" (the first edition)
for _work, _book, _title, _chs, _eds in LIT["books"]:
    WORK_BOOKS.setdefault(_work, {}).setdefault(_book, _chs)
    if _eds:
        LIT_VERSION[_work] = f"pg{_eds[0][0]}"
LIT_SETS = {}
_lit_list = Path(__file__).resolve().parent / "librivox-lit.json"
for _x in json.loads(_lit_list.read_text(encoding="utf-8")) if _lit_list.exists() else []:
    _w = _x["work"]
    LIT_SETS[_w] = {"lv_id": int(_x["lv_id"]), "lang": _x.get("lang", "en"), "work": _w,
                    "version": _x.get("version") or LIT_VERSION[_w], "books": list(WORK_BOOKS[_w])}
SETS.update(LIT_SETS)


def chapters_of(book: str) -> int:
    return WORK_BOOKS.get(WORK, {}).get(book, CHAPTERS.get(book, 0) if WORK == "bible" else 0)
NUMS = re.compile(r"\)\s*(NT\s*|AT\s*)?(\d+)(?:\s*-\s*(\d+))?\s*:")


def get(url: str) -> bytes:
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                return r.read()
        except Exception:
            if attempt == 3:
                raise
            time.sleep(5 * (attempt + 1))


def projects(name: str):
    """LibriVox projects of a set: [{id, title, ia, books}] (one reading per book)."""
    s = SETS[name]
    if s.get("lv_id"):
        # One project, named by its LibriVox id (titles repeat). Readers come from the sections (extended=1).
        url = "https://librivox.org/api/feed/audiobooks?" + urllib.parse.urlencode({"id": s["lv_id"], "format": "json", "extended": 1})
        b = json.loads(get(url))["books"][0]
        ia = re.search(r"archive\.org/(?:compress|download)/([^/]+)", b.get("url_zip_file") or "")
        if not ia:
            raise RuntimeError(f"{name}: no archive.org item for LibriVox {s['lv_id']}")
        readers = []
        for sec in b.get("sections") or []:
            for r in sec.get("readers") or []:
                if r.get("display_name") and r["display_name"] not in readers:
                    readers.append(r["display_name"])
        return [{"id": b["id"], "title": b["title"], "ia": ia.group(1), "books": s["books"], "readers": readers, "url": b.get("url_librivox") or ""}]
    queries = s["query"] if isinstance(s["query"], list) else [s["query"]]
    found = {}
    for q in queries:
        off = 0
        while True:
            url = "https://librivox.org/api/feed/audiobooks?" + urllib.parse.urlencode(
                {"title": "^" + q, "format": "json", "limit": 50, "offset": off, "fields": "{id,title,url_zip_file}"}
            )
            d = json.loads(get(url))
            books = d.get("books") or []
            for b in books:
                if re.search(s["title"], b["title"]):
                    found[b["id"]] = b
            if len(books) < 50:
                break
            off += 50
    out, taken = [], set()
    for b in sorted(found.values(), key=lambda x: int(x["id"])):
        if re.search(r"version 2", b["title"], re.I):
            continue
        ia = re.search(r"archive\.org/(?:compress|download)/([^/]+)", b.get("url_zip_file") or "")
        if s.get("complete") and ia:  # one recording of the whole Bible: every book, found per file by which_chapters
            out.append({"id": b["id"], "title": b["title"], "ia": ia.group(1), "books": OT + NT})
            continue
        if s.get("work", "bible") != "bible" or s.get("books"):
            # Not numbered like LibriVox's Bible projects: the set's books (or the work's), or "Book N" in the title.
            if not ia:
                print("?? skipped", b["title"])
                continue
            bm = re.search(s["book_re"], b["title"]) if s.get("book_re") else None
            if bm and s.get("book_ids"):  # "Torah (JPSA) 03: Leviticus" -> the 3rd of the set's books
                books = [s["book_ids"][int(bm.group(1)) - 1]]
            else:
                books = [s["book_fmt"].format(bm.group(1))] if bm else (s.get("books") or list(WORK_BOOKS.get(s.get("work", "bible"), {})))
            books = [x for x in books if x not in taken] if bm else books
            if not books:
                continue
            if bm:
                taken.update(books)
            out.append({"id": b["id"], "title": b["title"], "ia": ia.group(1), "books": books})
            continue
        m = NUMS.search(b["title"])
        if not m or not ia:
            print("?? skipped", b["title"])
            continue
        order = NT if (m.group(1) or "").strip() == "NT" else OT
        a, z = int(m.group(2)), int(m.group(3) or m.group(2))
        books = [order[i - 1] for i in range(a, z + 1) if 0 < i <= len(order)]
        books = [x for x in books if x not in taken]  # a book read twice: keep the first reading
        if not books:
            continue
        taken.update(books)
        out.append({"id": b["id"], "title": b["title"], "ia": ia.group(1), "books": books})
    return out


def fetch(name: str):
    dest = CACHE / f"librivox-{name}"
    dest.mkdir(parents=True, exist_ok=True)
    items = projects(name)
    total = 0
    for it in items:
        meta = json.loads(get(f"https://archive.org/metadata/{it['ia']}"))
        files = sorted(f["name"] for f in meta.get("files", []) if f["name"].endswith("_64kb.mp3"))
        it["files"] = files
        for f in files:
            p = dest / it["ia"] / f
            if p.exists() and p.stat().st_size > 0:
                continue
            p.parent.mkdir(parents=True, exist_ok=True)
            data = get(f"https://archive.org/download/{it['ia']}/{urllib.parse.quote(f)}")
            p.write_bytes(data)
            total += len(data)
        print(f"{it['title']}: {len(files)} files", flush=True)
    (dest / "items.json").write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{name}: {len(items)} projects, {sum(len(i['books']) for i in items)} books, {total / 1e6:.0f} MB downloaded")


HE_FINALS = str.maketrans("ךםןףץ", "כמנפצ")
LANG = "en"  # set per set in align_set: Hebrew needs its own matching


def roman(w: str) -> str:
    """"xiv" → "14" ("" if w isn't a Roman numeral)."""
    v = {"i": 1, "v": 5, "x": 10, "l": 50, "c": 100}
    if not w or not re.fullmatch(r"[ivxlc]+", w):
        return ""
    n = sum(-v[a] if v[a] < v[b] else v[a] for a, b in zip(w, w[1:])) + v[w[-1]]
    return str(n)


def norm(w: str) -> str:
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")  # accents, Hebrew points, Greek breathings
    if LANG == "he":
        # Whisper writes modern (full) spelling and the reader says "Adonai" for the divine name, while the
        # Masoretic text is written defectively: compare consonant skeletons without the vowel letters.
        w = w.translate(HE_FINALS).replace("יהוה", "אדני")
        w = re.sub(r"[^א-ת]", "", w)
        return re.sub(r"[ויא]", "", w)
    if LANG == "el":
        # Read with modern pronunciation, so Whisper often picks another spelling of the same sound (ει/οι/η/υ/ι
        # all say "i", ω/ο "o", αι/ε "e"): compare by sound.
        w = re.sub(r"[^\w]", "", w).replace("_", "").replace("ς", "σ")
        for a, b in (("ει", "ι"), ("οι", "ι"), ("υι", "ι"), ("αι", "ε"), ("η", "ι"), ("υ", "ι"), ("ω", "ο")):
            w = w.replace(a, b)
        return re.sub(r"(.)\1", r"\1", w)  # double letters sound single
    return re.sub(r"[^\w]", "", w).replace("_", "")


def ref_words(version: str, chapters):
    """Words of these (book, chapter)s in our text, each tagged (book, chapter, verse)."""
    out = []
    for book, ch in chapters:
        p = ROOT / "data" / "texts" / WORK / version / book / f"{ch}.json"
        if not p.exists():
            continue
        for x in json.loads(p.read_text(encoding="utf-8"))["verses"]:
            for w in re.split(r"[\s־]+", x.get("t") or ""):  # (the Hebrew maqaf joins words)
                n = norm(w)
                if n:
                    out.append((n, book, ch, x["v"]))
    return out


_model = None


def transcribe(mp3: Path, lang: str):
    cache = OUT / mp3.parent.parent.name / "transcripts" / (mp3.stem + ".json")
    if cache.exists():
        return json.loads(cache.read_text(encoding="utf-8"))
    if REMATCH:
        # --rematch never listens again: the transcripts .cache-audio already has (with --out-root too)
        live = CACHE / mp3.parent.parent.name / "transcripts" / (mp3.stem + ".json")
        if live.exists():
            return json.loads(live.read_text(encoding="utf-8"))
        raise RuntimeError(f"--rematch: no transcript for {mp3.name}")
    global _model
    if ENGINE == "faster":
        if _model is None:
            if os.name == "nt":
                # CTranslate2's wheel brings no cuBLAS: use the copy torch already ships (without importing torch)
                import importlib.util

                tlib = Path(importlib.util.find_spec("torch").submodule_search_locations[0]) / "lib"
                if tlib.is_dir():
                    os.add_dll_directory(str(tlib))
                    os.environ["PATH"] = str(tlib) + os.pathsep + os.environ.get("PATH", "")
            from faster_whisper import WhisperModel

            _model = WhisperModel("large-v3-turbo", device="cuda", compute_type="int8_float16")
        # As close to the openai call as faster-whisper allows: greedy (openai's default without beam_size), the
        # same temperature fallback, no VAD (openai has none), each 30 s window decoded on its own.
        # Decoded by ffmpeg exactly as openai-whisper does (16 kHz mono s16le): both engines hear the same samples,
        # and faster-whisper's own PyAV decoder isn't needed (PyAV 19 broke it: "metadata_errors").
        import numpy as np

        pcm = subprocess.run(["ffmpeg", "-nostdin", "-threads", "0", "-i", str(mp3), "-f", "s16le", "-ac", "1", "-acodec", "pcm_s16le", "-ar", "16000", "-"],
                             capture_output=True, check=True).stdout
        audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768.0
        segs, _info = _model.transcribe(audio, language=lang, beam_size=1, best_of=5, word_timestamps=True,
                                        condition_on_previous_text=False, vad_filter=False)
        words = [(w.word, round(w.start, 3), round(w.end, 3)) for s in segs for w in (s.words or [])]
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
        return words
    if _model is None:
        import whisper

        _model = whisper.load_model("large-v3-turbo", device="cuda")
        # The checkpoint's CPU copy goes now, not whenever Python gets to it (the PC's commit limit is shared)
        import gc

        import torch

        gc.collect()
        torch.cuda.empty_cache()
    r = _model.transcribe(str(mp3), language=lang, word_timestamps=True, condition_on_previous_text=False, fp16=True)
    words = [(w["word"], round(w["start"], 3), round(w["end"], 3)) for s in r["segments"] for w in s.get("words", [])]
    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
    return words


def duration(mp3: Path) -> float:
    # ffprobe now and then prints nothing (seen once mid-run on a good file): try again before giving up.
    for attempt in range(4):
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(mp3)], capture_output=True, text=True)
        if out.stdout.strip():
            return float(out.stdout.strip())
        time.sleep(2 + attempt * 3)
    # Still nothing (happens deep into a long GPU run, rc printed below): LibriVox's _64kb files are constant
    # 64 kbit/s, so the size gives the length closely enough for the cut's end limit.
    print(f"  ffprobe gave nothing for {mp3.name} (rc {out.returncode}); length from file size", flush=True)
    return mp3.stat().st_size * 8 / 64000


def which_chapters(version: str, books, words):
    """The run of (book, chapter)s this file holds: chapters sharing enough three-word runs with the transcript."""
    hyp = [norm(w) for w, _, _ in words]
    grams = {tuple(hyp[i : i + 3]) for i in range(len(hyp) - 2)}
    order, hits = [], {}
    for b in books:
        for c in range(1, chapters_of(b) + 1):
            ws = [w for w, *_ in ref_words(version, [(b, c)])]
            g = [tuple(ws[i : i + 3]) for i in range(len(ws) - 2)]
            if not g:
                continue
            order.append((b, c))
            hits[(b, c)] = sum(1 for x in g if x in grams) / len(g)
    good = [i for i, k in enumerate(order) if hits[k] >= 0.25]
    if not good:
        return []
    # The main run only: near-identical chapters elsewhere (Psalm 14 and Psalm 53, Kings and Chronicles) must
    # not stretch the range. Runs allow one missed chapter in between; the one with the most matching wins.
    runs, cur = [], [good[0]]
    for i in good[1:]:
        if i - cur[-1] <= 2:
            cur.append(i)
        else:
            runs.append(cur)
            cur = [i]
    runs.append(cur)
    best = max(runs, key=lambda r: sum(hits[order[i]] for i in r))
    return order[best[0] : best[-1] + 1]


HEARD: dict = {}  # (book, chapter) -> [verses with a heard start, verses], from the last align()
STATUS: dict = {}  # (book, chapter, verse) -> "heard" | "recovered" | "between" | "guess", from the last align()


def align(version: str, chapters, words):
    """Start time of every verse: [((book, ch, v), seconds)], share of words matched, end of the last word heard."""
    ref = ref_words(version, chapters)
    hyp = [norm(w) for w, _, _ in words]
    sm = difflib.SequenceMatcher(a=[r[0] for r in ref], b=hyp, autojunk=False)
    ref_time = [None] * len(ref)
    ref_hyp = [None] * len(ref)  # (the transcript word each matched text word is)
    last_end = 0.0
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            ref_time[blk.a + k] = words[blk.b + k][1]
            ref_hyp[blk.a + k] = blk.b + k
            last_end = max(last_end, words[blk.b + k][2])
    starts, order, first_of = {}, [], {}
    for i, (_, b, ch, v) in enumerate(ref):
        key = (b, ch, v)
        if key not in starts:
            starts[key] = None
            order.append((key, i))
            first_of[key] = i
        # A verse starts at its first matched word near the start, but only one the next word confirms: a lone "and"
        # matched seconds early (the previous verse's "and built there an altar") pulled Genesis 14 into 13's end.
        ok_next = ref_time[i] is not None and i + 1 < len(ref) and ref_time[i + 1] is not None and 0 <= ref_time[i + 1] - ref_time[i] < 1.5
        if starts[key] is None and ref_time[i] is not None and i - first_of[key] <= 3 and (ok_next or i + 1 >= len(ref) or ref[i + 1][1:] != key):
            starts[key] = ref_time[i] - 0.15 * (i - first_of[key])  # trust only a match near the verse's start
    times = [starts[k] for k, _ in order]
    last = -1.0
    for i, t in enumerate(times):  # times must increase
        if t is not None and t <= last:
            times[i] = None
        elif t is not None:
            last = t
    status = ["heard" if t is not None else "guess" for t in times]
    if RECOVER and any(t is not None for t in times):
        recover(order, times, status, ref, ref_time, ref_hyp, words)
    known = [i for i, t in enumerate(times) if t is not None]
    if not known:
        raise RuntimeError("nothing matched")
    # Verses whose start was heard or recovered between heard neighbours (not guessed below), per chapter: the
    # read-along gate in the lit report.
    HEARD.clear()
    STATUS.clear()
    for i, (key, _j) in enumerate(order):
        STATUS[key] = status[i]
    for i, ((b, ch, _v), _j) in enumerate(order):
        h = HEARD.setdefault((b, ch), [0, 0])
        h[1] += 1
        h[0] += times[i] is not None
    pos = [j for _, j in order]
    for i in range(len(times)):  # fill the gaps by word position
        if times[i] is None:
            prev = max((k for k in known if k < i), default=None)
            nxt = min((k for k in known if k > i), default=None)
            if prev is not None and nxt is not None:
                f = (pos[i] - pos[prev]) / max(1, pos[nxt] - pos[prev])
                times[i] = times[prev] + f * (times[nxt] - times[prev])
            elif prev is not None:
                times[i] = times[prev] + 0.4 * (pos[i] - pos[prev])
            else:
                times[i] = max(0.0, times[nxt] - 0.4 * (pos[nxt] - pos[i]))
    matched = sum(1 for t in ref_time if t is not None) / max(1, len(ref))
    return [(k, t) for (k, _), t in zip(order, times)], matched, last_end


def recover(order, times, status, ref, ref_time, ref_hyp, words):
    """Paragraphs whose start wasn't heard, timed only between the heard paragraphs either side of them (Nov 29,
    Pride and Prejudice: 130 of 2197 paragraphs not heard, 127 of them never read aloud).

    "recovered": some of its words were heard, but not a confirmed one in its first four ("Mr. Collins's return",
      Whisper "Collins' return to"; a letter's heading read "Grace Church Street, September 6th"). It starts at the
      first transcript word after the previous paragraph's last heard word, at most as many words before its own
      first heard word as come before that word in our text.
    "between": none of its words were heard. The illustrated Gutenberg editions keep "(illustration)" and the
      picture's caption ("He rode a black horse") as paragraphs; the reader skips them. With (next to) nothing said
      between the neighbours (a spoken chapter number aside) they get short slots (0.1 s at most) in the longest pause
      there, the paragraph break; with about their number of words said there, each gets its share of them, by word
      count. Never more than 4 in a row, never a chapter's first paragraph. Marked "i" in the chapter's timings.
    Changes nothing already heard: in order, after the previous heard paragraph's last heard word and before the
    next one's start (or the end of the transcript, for the book's last lines)."""
    span = {}  # verse index -> (first ref index, end ref index)
    for n, (key, j) in enumerate(order):
        span[n] = (j, order[n + 1][1] if n + 1 < len(order) else len(ref))
    heard = [n for n, t in enumerate(times) if t is not None]

    def last_heard_word(n):  # transcript index of verse n's last heard word that comes before t_hi
        a, z = span[n]
        hs = [ref_hyp[i] for i in range(a, z) if ref_hyp[i] is not None and words[ref_hyp[i]][1] >= times[n]]
        return max(hs) if hs else None

    for p, q in zip(heard, heard[1:] + [None]):
        run = list(range(p + 1, q if q is not None else len(times)))
        if not run:
            continue
        lo_j = last_heard_word(p)
        if lo_j is None:
            continue
        hi_t = times[q] if q is not None else words[-1][2] + 1.0
        hi_j = next((j for j in range(lo_j + 1, len(words)) if words[j][1] >= hi_t - 1e-6), len(words))
        cur_j, cur_t = lo_j, words[lo_j][2]  # the bound moves on as paragraphs in the run are placed
        pending = []  # "between" paragraphs waiting for the next placed one (or the run's end) as their upper bound

        def place_between(upto_j, upto_t):
            # (only in the previous heard paragraph's chapter: a chapter's first paragraph is never placed by this,
            # its start decides where the chapter is cut)
            todo = [n for n in pending if order[n][0][:2] == order[p][0][:2]]
            if not todo or len(pending) > 4:
                pending.clear()
                return
            gap = [j for j in range(cur_j + 1, upto_j) if norm(words[j][0])]
            spoken = [j for j in gap if not (norm(words[j][0]).isdigit() or norm(words[j][0]) in NUMBER_WORDS or roman(norm(words[j][0])))]
            n_words = [max(1, span[n][1] - span[n][0]) for n in todo]
            if len(spoken) >= max(2, sum(n_words) // 2):  # their words said here, misheard: each its share, in order
                tot, acc = sum(n_words), 0
                for n, w in zip(todo, n_words):
                    t = words[spoken[min(len(spoken) - 1, int(len(spoken) * acc / tot))]][1]
                    acc += w
                    _set(n, t, "between", upto_t)
            else:  # not read (a picture's caption): short slots in the longest pause there (the paragraph break)
                # (a word left over in between may be the end of the paragraph before or the start of the next one:
                # "bennett" for "Mr. Bennet was among the earliest")
                seq = [cur_j] + gap
                best, t0 = -1.0, words[cur_j][2]
                for k, j in enumerate(seq):
                    nxt_t = words[seq[k + 1]][1] if k + 1 < len(seq) else upto_t
                    end = min(words[j][2], nxt_t)
                    if nxt_t - end > best:
                        best, t0, at = nxt_t - end, end, (words[j][1], nxt_t)
                if best < 0.3:  # Whisper often ends a word right where the next begins: the pause is in its "end"
                    t0 = max(at[0] + 0.05, at[1] - 0.3)
                    best = at[1] - t0
                step = min(0.1, max(0.0, best) / (len(todo) + 1))
                for k, n in enumerate(todo):
                    _set(n, t0 + step * (k + 1), "between", upto_t)
            pending.clear()

        def _set(n, t, how, upto_t):
            prev_t = max((times[m] for m in range(n) if times[m] is not None), default=-1.0)
            if prev_t < t < upto_t:
                times[n] = round(t, 3)
                status[n] = how

        for n in run:
            a, z = span[n]
            hits = [(i - a, ref_hyp[i]) for i in range(a, z) if ref_hyp[i] is not None and cur_j < ref_hyp[i] < hi_j]
            size = z - a
            if len(hits) >= 2 or (hits and (size <= 3 or (size <= 6 and hits[0][0] <= 2))):
                k, jk = hits[0]
                j0 = max(cur_j + 1, jk - k)
                while j0 < jk and not norm(words[j0][0]):
                    j0 += 1
                place_between(j0, words[j0][1])
                _set(n, words[j0][1], "recovered", hi_t)
                if status[n] == "recovered":
                    cur_j = max(j for _, j in hits)
                    cur_t = words[cur_j][2]
                continue
            if hits:  # a lone matched word in a longer paragraph: not enough to place it
                pending.clear()
                cur_j = max(cur_j, hits[-1][1])
                cur_t = words[cur_j][2]
                continue
            pending.append(n)
        place_between(hi_j, hi_t)


NUMBER_WORDS = {"one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen",
                "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "thirty", "forty", "fifty",
                "sixty", "seventy", "eighty", "ninety", "hundred", "chapter", "end", "of", "the", "and"}


def cut(name, version, out, mp3, chs, words, label):
    """Cut the chapters chs out of mp3 (with their verse timings); returns a log line."""
    verses, matched, last_end = align(version, chs, words)
    total = min(duration(mp3), last_end + 1.2)
    ch_start = {}
    for (b, ch, v), t in verses:
        ch_start.setdefault((b, ch), max(0.0, t - 2.5))  # "Capítulo 3" is heard just before verse 1
    # ...but never before the previous chapter's last words: readers who don't announce chapters (the Quran,
    # Meditations) ran straight on, and the 2.5 s took the end of the previous chapter's last verse with it.
    ref = ref_words(version, chs)
    vstart = {key: t for key, t in verses}
    for i, key in enumerate(chs[1:], 1):
        if key not in ch_start or chs[i - 1] not in ch_start:
            continue
        prev = [k for k, _ in verses if (k[0], k[1]) == chs[i - 1]]
        if not prev:
            continue
        # the last paragraph read aloud (a picture's caption after it isn't: its words are never heard)
        last = next((k for k in reversed(prev) if STATUS.get(k) != "between"), prev[-1])
        tail = [n for n, b, c, v in ref if (b, c, v) == last]
        t_last, t_next = vstart[last], ch_start[key] + 2.5
        p, end = 0, None
        span = [(w, s0, e0) for w, s0, e0 in words if t_last - 0.2 <= s0 < t_next]
        HEADING = {"chapter", "section", "canto", "kanto", "book", "part", "psalm", "surah", "sura", "capitulo", "salmo", "kapitel", "chapitre", "hymn"}
        for k, (w, s0, e0) in enumerate(span):
            if end is not None and s0 - end > 1.2 and p >= len(tail) - 1:
                break  # a pause after (nearly) all of the last verse: what follows is the next chapter's opening
            nw = norm(w)
            nxt = norm(span[k + 1][0]) if k + 1 < len(span) else ""
            # A spoken heading ("Chapter 14, On avoiding…", "Canto 11") or closing ("End of Canto 10") starts here:
            # the last verse is over, even if some of its words were misheard.
            if end is not None and ((nw in HEADING and (nxt.isdigit() or re.fullmatch(r"[ivxlc]+", nxt or "-"))) or (nw == "end" and nxt == "of")):
                break
            if nw and nw in tail[p : p + 4]:
                p = tail.index(nw, p) + 1
                end, end_s = e0, s0
            if p >= len(tail):
                break
        if os.environ.get("CUT_DEBUG") == f"{key[0]}/{key[1]}":
            print(f"  DEBUG {key}: t_last {t_last:.1f} t_next {t_next:.1f} p {p}/{len(tail)} end {end}", flush=True)
            print("   ", " ".join(f"{w.strip()}@{s0:.1f}" for w, s0, e0 in words if t_next - 25 <= s0 < t_next + 3), flush=True)
        if end is not None and p < len(tail):
            # The last verse's final words weren't heard as our text: the reader's wording differs (the JPS Torah read
            # in KJV words, "stretched-out arm" for "outstretched arm"), so matching stopped a few words early and
            # they went to the next chapter. Take in about as many more words as are missing, up to a real pause.
            left = len(tail) - p
            left += max(2, left // 3)
            prev_e = end
            for k, (w, s0, e0) in enumerate(span):
                nw = norm(w)
                if s0 < end - 0.01 or not nw:
                    continue
                if s0 <= end + 0.01:
                    continue
                nxt = norm(span[k + 1][0]) if k + 1 < len(span) else ""
                if left <= 0 or s0 - prev_e > 0.7 or (nw in HEADING and (nxt.isdigit() or re.fullmatch(r"[ivxlc]+", nxt or "-"))) or (nw == "end" and nxt == "of"):
                    break
                end = prev_e = e0
                end_s = s0
                left -= 1
        if end is not None:
            # the reader's closing words stay with the chapter they close ("End of chapter 29", "Fin del capítulo")
            closing = {"end", "of", "the", "chapter", "psalm", "book", "section", "canto", "kanto", "part", "fin", "del", "capitulo", "salmo", "ende", "kapitel", "des", "fin", "du", "chapitre"}
            after = [(norm(w), s0, e0) for w, s0, e0 in words if end_s < s0 < t_next]
            first = after[1][0] if len(after) > 1 and after[0][0] == "the" else (after[0][0] if after else "")
            if first not in ("end", "fin", "ende"):  # "End of canto 10", "The end of canto 10"
                after = []  # (a heading like "The Emulous Desire" is not a closing)
            for nw, s0, e0 in after[:6]:
                if nw in closing or nw.isdigit():
                    end, end_s = e0, s0
                else:
                    break
        if end is not None:
            # Right after the previous chapter's last word: a heading read before verse 1 ("Chapter 3", "The Emulous
            # Desire, revealed at Mecca. In the name of Allah...") belongs to this chapter, however long it is.
            # Whisper's word ends run early: leave 0.45 s (into the pause) so the last syllable isn't clipped, but
            # never past the next word.
            nxt_start = next((s0 for w, s0, e0 in words if s0 > end_s + 0.01 and norm(w)), t_next)
            end = min(end, nxt_start)  # (Whisper's end of "hateth" ran past the start of "Thou")
            cut_at = min(end + 0.45, max(min(end + 0.1, nxt_start - 0.02), nxt_start - 0.1))
            # (cut_at is already kept before the next word; a reader who runs straight on leaves only ~0.2 s, and the
            # old "t_next - 0.2" check then threw the cut away: 2.5 s of the previous chapter came back, Nov 20)
            if cut_at <= t_next:
                ch_start[key] = cut_at
        if end is None:
            # The last verse wasn't found at all (the reader's wording is too far from ours: Deuteronomy read in KJV
            # words). Don't take 2.5 s of it into this chapter: cut in the gap after the last word before verse 1.
            before = [(s0, e0) for w, s0, e0 in words if s0 < t_next - 0.05 and norm(w)]
            if before and before[-1][1] > ch_start[key]:
                gap = max(0.0, t_next - before[-1][1])
                ch_start[key] = before[-1][1] + min(0.45, gap / 2)
        # A spoken heading with this chapter's own number ("Chapter 2. Of thinking humbly of oneself", "Canto 11",
        # "Sura 102") starts the chapter, however long the title after it is: the 2.5 s before verse 1 isn't always
        # enough, and the last verse's words aren't always found (then the title's start went to the chapter before).
        num = str(key[1]).lstrip("0")
        for k, (w, s0, e0) in enumerate(words):
            if not (t_next - 20 <= s0 < t_next) or norm(w) not in HEADING or k + 1 >= len(words):
                continue
            n2 = norm(words[k + 1][0])
            if n2.lstrip("0") != num and roman(n2) != num:
                continue
            if k > 0 and norm(words[k - 1][0]) == "of":
                continue  # "End of chapter 2" closes a chapter, it doesn't open one
            prev_e = max((e for _, s, e in words[:k] if s < s0), default=0.0)
            h_at = max(prev_e + 0.05, s0 - 0.6)  # (Whisper starts "Chapter" late: "Chap" was left behind)
            if h_at < ch_start[key]:  # (not bounded by the last verse's start: that can be a guess, seconds late)
                ch_start[key] = h_at
            break
    for i, key in enumerate(chs):
        if key not in ch_start:
            continue
        b, c = key
        s = ch_start[key]
        e = ch_start.get(chs[i + 1], total) if i + 1 < len(chs) else total
        if e - s < 5:  # out of order or too short to be a chapter: leave it for another reading
            print(f"  skipped {b} {c}: {s:.1f}–{e:.1f} s", flush=True)
            continue
        vs = [(v, t) for (bb, ch, v), t in verses if (bb, ch) == key]
        timing = [{"v": v, "s": round(max(0.0, t - s), 3), "e": round(max(0.0, (vs[j + 1][1] if j + 1 < len(vs) else e) - s - 0.1), 3)} for j, (v, t) in enumerate(vs)]
        for x in timing:
            x["s"] = min(x["s"], round(e - s, 3))  # (a caption's slot never past the chapter's end)
            x["e"] = max(x["e"], x["s"])
            if STATUS.get((b, c, x["v"])) == "between":
                x["i"] = 1  # start placed between its neighbours, none of its words heard: no word highlight
        (out / b).mkdir(parents=True, exist_ok=True)
        subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{s:.3f}", "-to", f"{e:.3f}", "-i", str(mp3), "-c:a", "libmp3lame", "-b:a", "64k", "-ac", "1", str(out / b / f"{c}.mp3")],
            check=True,
        )
        (out / b / f"{c}.json").write_text(
            json.dumps({"version": version, "voice": "librivox", "book": b, "chapter": c, "duration": round(e - s, 3), "verses": timing}), encoding="utf-8"
        )
    line = f"{label}: {chs[0][0]} {chs[0][1]}–{chs[-1][0]} {chs[-1][1]}, {matched:.0%} of words matched"
    if SETS[name].get("lv_id"):
        lit_report(name, version, out, chs)
    return line


def retime(name, version, out, chs, words, label):
    """--rematch: the paragraph timings of chapters already cut, from align() again (same transcripts, today's
    matcher), onto the chapter files as they are: no cutting, so trim-intros' cuts and the MP3s stay. Where a chapter
    sits in the joined recording comes from its paragraphs heard both times (their offset; must agree within 50 ms)."""
    verses, matched, last_end = align(version, chs, words)
    live = CACHE / version / "librivox"
    n_ok = 0
    for b, c in chs:
        js = live / b / f"{c}.json"
        if not js.exists():
            print(f"  {b} {c}: not cut before, skipped (needs a full align)", flush=True)
            continue
        d = json.loads(js.read_text(encoding="utf-8"))
        old = {x["v"]: x for x in d["verses"]}
        vs = [(v, t) for (bb, cc, v), t in verses if (bb, cc) == (b, c)]
        diffs = sorted(t - old[v]["s"] for v, t in vs if v in old and STATUS.get((b, c, v)) == "heard" and old[v]["s"] > 0.5)
        shift = diffs[len(diffs) // 2] if diffs else None
        if shift is None or sum(abs(x - shift) < 0.05 for x in diffs) < max(3, len(diffs) // 2) or [v for v, _ in vs] != list(old):
            print(f"  {b} {c}: paragraphs don't line up with the chapter file: left as it was", flush=True)
            continue
        dur = d["duration"]
        new = []
        for j, (v, t) in enumerate(vs):
            s0 = round(min(max(0.0, t - shift), dur), 3)
            e0 = round(max(0.0, vs[j + 1][1] - shift - 0.1), 3) if j + 1 < len(vs) else old[v]["e"]
            x = {"v": v, "s": s0, "e": round(min(max(e0, s0), dur), 3)}
            if STATUS.get((b, c, v)) == "between":
                x["i"] = 1  # start placed between its neighbours, none of its words heard: no word highlight
            new.append(x)
        d["verses"] = new  # (word times go: word-times.py makes them again)
        (out / b).mkdir(parents=True, exist_ok=True)
        (out / b / f"{c}.json").write_text(json.dumps(d), encoding="utf-8")
        n_ok += 1
    if SETS[name].get("lv_id"):
        lit_report(name, version, out, [k for k in chs if (out / k[0] / f"{k[1]}.json").exists()])
    return f"{label}: re-timed {n_ok} of {len(chs)} chapters, {matched:.0%} of words matched"


def lit_report(name, version, out, chs):
    """Per chapter: paragraphs with a heard start (the read-along gate: 85%+ highlights, under plays only)."""
    rep = OUT / "lit-report.csv"
    rows = [r for r in (rep.read_text(encoding="utf-8").splitlines()[1:] if rep.exists() else []) if not r.startswith(name + ",")]
    for b, c in chs:
        h, n = HEARD.get((b, c), [0, 0])
        js = out / b / f"{c}.json"
        dur = json.loads(js.read_text(encoding="utf-8"))["duration"] if js.exists() else 0
        rows.append(f"{name},{version},{b},{c},{h},{n},{h / max(1, n):.3f},{dur:.1f},{'cut' if js.exists() else 'missing'}")
        rec = sum(1 for (bb, cc, _v), st in STATUS.items() if (bb, cc) == (b, c) and st == "recovered")
        btw = sum(1 for (bb, cc, _v), st in STATUS.items() if (bb, cc) == (b, c) and st == "between")
        more = f" ({rec} recovered, {btw} placed between heard neighbours)" if rec or btw else ""
        print(f"  {b} {c}: {h}/{n} paragraphs heard ({h / max(1, n):.0%}){more}, {dur / 60:.1f} min", flush=True)
    rep.write_text("set,version,book,chapter,heard,paragraphs,share,seconds,status\n" + "".join(r + "\n" for r in rows), encoding="utf-8")


def book_words(name, it, version, mp3s, work_dir, rematch=False):
    """A whole project as one recording (non-Bible works): its chapters and the joined transcript's words, timed on
    _joined.mp3. With rematch, nothing is cut or transcribed: the cached transcripts and the _trim parts already made
    give the same words (a part that is gone counts as its length, z - a: ~ms off, only used for re-timing)."""
    per = [transcribe(m, SETS[name]["lang"]) for m in mp3s]
    chs = which_chapters(version, it["books"], [w for ws in per for w in ws])
    if not chs:
        return [], []
    # Keep only the book in each file: from the first word that matches our text to the last (runs of 3+
    # matching words), so "This is a LibriVox recording…" and "End of section…" are left out (Skylar, Nov 14).
    ref = [r[0] for r in ref_words(version, chs)]
    hyp = [norm(w) for ws in per for w, _, _ in ws]
    hit = set()
    for blk in difflib.SequenceMatcher(a=ref, b=hyp, autojunk=False).get_matching_blocks():
        if blk.size >= 3:
            hit.update(range(blk.b, blk.b + blk.size))
    trim = work_dir / it["ia"] / "_trim"
    if not rematch:
        trim.mkdir(parents=True, exist_ok=True)
    words, parts, off, base = [], [], 0.0, 0
    for k, (m, ws) in enumerate(zip(mp3s, per)):
        idx = [i for i in range(len(ws)) if base + i in hit]
        base += len(ws)
        if not idx:
            continue  # nothing of the book in this file (an introduction, or the credits)
        a = max(0.0, ws[idx[0]][1] - 0.6)
        z = (min(duration(m), ws[idx[-1]][2] + 0.8) if m.exists() else ws[idx[-1]][2] + 0.8)
        part = trim / f"{k:03d}.mp3"
        if not rematch:
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{a:.3f}", "-to", f"{z:.3f}", "-i", str(m), "-c:a", "libmp3lame", "-b:a", "64k", "-ac", "1", str(part)], check=True)
        words += [(w, s0 - a + off, e0 - a + off) for w, s0, e0 in ws if a <= s0 and e0 <= z]
        off += duration(part) if part.exists() else z - a
        parts.append(part)
    if not rematch:
        lst = trim / "list.txt"
        lst.write_text("".join(f"file '{p.name}'\n" for p in parts), encoding="utf-8")
        # Re-encoded, not "-c copy": copying keeps every part's encoder padding (~40 ms each), so the joined
        # file ran seconds longer than the word times say (the Quran: 4.4 s by the end, chapters cut early).
        joined = work_dir / it["ia"] / "_joined.mp3"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c:a", "libmp3lame", "-b:a", "64k", "-ac", "1", str(joined)], check=True)
    return chs, words


def align_set(name: str, limit: int):
    global LANG, WORK
    LANG = SETS[name]["lang"]
    WORK = SETS[name].get("work", "bible")
    version = SETS[name].get("version", name)
    src = CACHE / f"librivox-{name}"
    out = OUT / version / "librivox"
    work_dir = OUT / f"librivox-{name}"  # _trim parts and _joined.mp3 (with --out-root, not next to the sources)
    items = json.loads((src / "items.json").read_text(encoding="utf-8"))
    if REMATCH and WORK == "bible":
        raise SystemExit("--rematch: only for works matched as one recording (not the Bible sets)")
    log = []
    done = 0
    for it in items:
        # One file per chapter (the file count is the book's chapter count): file N is chapter N. Matching by
        # words can't tell near-identical chapters apart (Numbers 1-3's census, Numbers 28-29's offerings).
        one_each = len(it["books"]) == 1 and len(it["files"]) == (chapters_of(it["books"][0]) or -1)
        if WORK != "bible":
            # Our chapters can be longer than a file (the Enchiridion is one chapter in 8 files) or shorter: join
            # the project's files into one recording and its transcripts into one, then match the whole of it.
            mp3s = [src / it["ia"] / f for f in it["files"]]
            joined = work_dir / it["ia"] / "_joined.mp3"
            mark = out / ".done" / (it["ia"] + ".txt")
            if REMATCH:
                if (CACHE / version / "librivox" / ".done" / (it["ia"] + ".txt")).exists():
                    chs, words = book_words(name, it, version, mp3s, src, rematch=True)  # (the _trim parts made then)
                    print(retime(name, version, out, chs, words, it["title"]) if chs else f"{it['title']}: no chapter found", flush=True)
                continue
            if mark.exists() or not all(m.exists() for m in mp3s):
                continue
            chs, words = book_words(name, it, version, mp3s, work_dir)
            if not chs:
                line = f"{it['title']}: no chapter found"
            else:
                line = cut(name, version, out, joined, chs, words, it["title"])
            print(line, flush=True)
            mark.parent.mkdir(parents=True, exist_ok=True)
            mark.write_text(line, encoding="utf-8")
            continue
        for n_file, f in enumerate(it["files"]):
            mp3 = src / it["ia"] / f
            if not mp3.exists():
                print("missing", f)
                continue
            mark = out / ".done" / (mp3.stem + ".txt")
            if mark.exists():
                continue
            words = transcribe(mp3, SETS[name]["lang"])
            chs = [(it["books"][0], n_file + 1)] if one_each else which_chapters(version, it["books"], words)
            if not chs:
                print(f"{f}: no chapter found (intro or other), skipped", flush=True)
                mark.parent.mkdir(parents=True, exist_ok=True)
                mark.write_text("none", encoding="utf-8")
                continue
            try:
                line = cut(name, version, out, mp3, chs, words, f)
            except (subprocess.CalledProcessError, OSError) as e:
                # Windows sometimes can't start ffmpeg deep into a long run (rc 0xC0000142): skip this file
                # (no .done mark, so the next run retries it) instead of ending the whole run.
                print(f"{f}: FAILED to cut ({e.__class__.__name__}: {str(e)[-80:]}), will retry next run", flush=True)
                time.sleep(10)
                continue
            print(line, flush=True)
            log.append(line)
            mark.parent.mkdir(parents=True, exist_ok=True)
            mark.write_text(line, encoding="utf-8")
            done += 1
            if limit and done >= limit:
                return


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["fetch", "align"])
    ap.add_argument("--set", default="")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--lit", action="store_true", help="every Library book in scripts/tts/librivox-lit.json")
    ap.add_argument("--engine", choices=["openai", "faster"], default="openai")
    ap.add_argument("--out-root", default="", help="write transcripts, chapters and reports here instead of .cache-audio")
    ap.add_argument("--rematch", action="store_true", help="align only: re-time chapters already cut, from the cached transcripts (no Whisper, no cutting)")
    ap.add_argument("--old-matcher", action="store_true", help="without the Nov 29 recovery of unheard paragraphs (to compare)")
    args = ap.parse_args()
    global ENGINE, OUT, REMATCH, RECOVER
    ENGINE = args.engine
    REMATCH = args.rematch
    RECOVER = not args.old_matcher
    if args.out_root:
        OUT = Path(args.out_root).resolve()
    if os.name == "nt":  # below-normal priority (ffmpeg inherits it): other programs share this PC
        import ctypes

        ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)
    # (the Library books run only when asked for: the default stays the scripture and classics sets)
    for name in [args.set] if args.set else list(LIT_SETS) if args.lit else [n for n in SETS if n not in LIT_SETS]:
        if args.cmd == "fetch":
            fetch(name)
        else:
            align_set(name, args.limit)


if __name__ == "__main__":
    sys.exit(main())
