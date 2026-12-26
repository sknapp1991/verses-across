"""OCR spot-check: a local vision model re-reads sample scan pages and our text is compared with it.

For every OCR-imported version with a scan on disk (data/raw/...), sample ~10 pages that carry our text,
read each with deepseek-ocr (qwen3-vl if that reading fails) through Ollama, align the reading to our text
and list short word-level disagreements. Nothing under data/texts is written.

Writes to data/raw/text-audit/ (gitignored): ocr-spotcheck-flags.json, ocr-spotcheck-raw.md, the page
renders, the cached model readings and one image strip per flag.

The scan PDF's own OCR layer, where there is one, is used as a third witness: "model" means it agrees with
the fresh reading against our text (look first), "ours" means it agrees with us (likely a model misreading).

Run:  python -I -W ignore scripts/audit/ocr-spotcheck.py [work/version ...] [--pages 10] [--no-ocr]
Needs Ollama running, PyMuPDF and Pillow. Model readings are cached, so a rerun is cheap.
"""
import base64, difflib, glob, io, json, os, random, re, sys, time, unicodedata, urllib.request
from collections import defaultdict

import fitz  # PyMuPDF
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
TEXTS = os.path.join(ROOT, "data", "texts")
RAW = os.path.join(ROOT, "data", "raw")
OUT = os.path.join(RAW, "text-audit")
PAGES, CACHE, CROPS = (os.path.join(OUT, d) for d in ("ocr-pages", "ocr-cache", "ocr-crops"))
OLLAMA = "http://localhost:11434/api/generate"
SEED = 1225

# (work, version, [scan PDFs or page-image globs under data/raw])
WORKS = [
    ("callimachus", "mair-call", ["aratus-mair/callimachuslycop00calluoft.pdf"]),
    ("alexandra", "mair-lyc", ["aratus-mair/callimachuslycop00calluoft.pdf"]),
    ("phaenomena", "mair-ar", ["aratus-mair/callimachuslycop00calluoft.pdf"]),
    ("pindar", "sandys-pin", ["pindar-sandys/odesofpindarsand00pinduoft.pdf"]),
    ("fasti", "riley-fasti", ["fasti-riley/fastitristiapont00ovid.pdf"]),
    ("hippocrates", "jones-hipp", ["hippocrates-jones/hippocrates01hippuoft.pdf"]),
    ("astronomica", "creech-man", ["manilius-creech/*.pdf"]),
    ("ptolemy-catalogue", "peters-knobel", ["star-catalogue-peters/cu31924012300491.pdf"]),
    ("cuentos-y-leyendas", "hills-cano", ["language-readers/hills-cano-1922.pdf"]),
    ("siddur", "singer", ["siddur/main.pdf"]),
    ("ramcharitmanas", "growse-rcm", ["ramcharitmanas/scans/growse1914.pdf"]),
    ("zohar", "mathers-idra", ["zohar/scans/b24884443.pdf"]),
    ("surya-siddhanta", "burgess-ss", ["vedic-astro/pages/jstor-592174/book.pdf"]),
    ("panchasiddhantika", "thibaut-ps", ["vedic-astro/pages/dli.csl.6388/book.pdf"]),
    ("bundahishn", "west-bd", ["bundahishn-sbe/pages/*.jpg"]),
    ("matsya-purana", "sbh-mtp", ["matsya/google-part1.pdf", "matsya/118363.pdf"]),
    ("vivekachudamani", "madhavananda", ["gap-3/scans/viveka-base.pdf"]),
    ("tamil-saivite-hymns", "kingsbury-phillips", ["gap-3/scans/saivite-base.pdf"]),
    ("mandaean-john-book", "mead", ["gap-3/scans/mead-base.pdf"]),
    ("alvar-hymns", "hooper", ["gap-4/scans/alvars-base.pdf"]),
    ("plotinus-enneads", "mackenna", ["gap-4/scans/plotinus-base.pdf", "gap-5/scans/plotinus2-base.pdf"]),
    ("amazulu-unkulunkulu", "callaway", ["gap-4/scans/callaway-base.pdf"]),
    ("amazulu-amatongo", "callaway-amatongo", ["gap-4/scans/callaway-base.pdf"]),
    ("amazulu-diviners", "callaway-diviners", ["gap-4/scans/callaway-base.pdf"]),
    ("amazulu-abatakati", "callaway-abatakati", ["gap-4/scans/callaway-base.pdf"]),
    ("sallustius", "murray", ["gap-6/scans/sallustius-base.pdf"]),
    ("iamblichus-mysteries", "taylor-iamblichus", ["gap-7/scans/b24884170.pdf"]),
    ("porphyry-marcella", "zimmern-marcella", ["gap-7/scans/cu31924029006141.pdf"]),
    ("hermetica", "mead-hermes", ["gap-8/scans/thricegreatesthe02hermuoft.pdf"]),
    ("awakening-of-faith", "suzuki-awakening", ["gap-9/scans/avaghoshasdisc00asva.pdf"]),
    ("philo", "yonge-philo", ["gap-9/scans/worksphilojudaeu01philuoft.pdf"]),
    ("nt-apocrypha", "james-ant", ["gap-10/scans/apocryphalnewtes0000mont_v2n2.pdf"]),
    ("ot-pseudepigrapha", "charles-apot", ["gap-10/scans/apocryphapseudep0002rhch_w1w3.pdf"]),
    ("bardo-thodol", "evans-wentz-1927", ["gap-12/scans/tibetanbookofdea0000unse_w2j5.pdf"]),
    ("sukhavati-smaller", "muller-sukhavati", ["gap-12/scans/buddhistmahy02cowe.pdf"]),
    ("sukhavati-larger", "muller-sukhavati-larger", ["gap-12/scans/buddhistmahy02cowe.pdf"]),
    ("heart-sutra", "muller-heart", ["gap-12/scans/buddhistmahy02cowe.pdf"]),
    ("amitayurdhyana", "takakusu-amitayus", ["gap-12/scans/buddhistmahy02cowe.pdf"]),
    ("origin-of-man", "nukariya-origin", ["gap-16/scans/religionofsamura00nuka.pdf"]),
]

SPLIT = re.compile(r"[\s\-‐‑‒–—―/.,;:!?()\[\]{}\"“”«»|*_#=+<>~^…·]+")
ROMAN = re.compile(r"^[ivxl]+$")
LIG = str.maketrans({"æ": "ae", "œ": "oe", "ſ": "s", "ß": "ss"})
LONG_S = {"astronomica"}  # printed with the long s, which readers take for f: f and s compare as equal
fold_f = False


def norm(tok):
    t = unicodedata.normalize("NFKD", tok.lower().translate(LIG))
    t = "".join(c for c in t if c.isalnum())
    if fold_f:
        t = t.replace("f", "s")
    if t.isdigit():
        return ""
    return re.sub(r"^\d+(?=[^\d]{2})|(?<=[^\d]{2})\d+$", "", t)  # footnote numbers stuck to a word


def words(text):
    """[(normalised, as printed)]"""
    return [(n, t) for t in SPLIT.split(text) if t and (n := norm(t))]


def natural(s):
    return [int(p) if p.isdigit() else p for p in re.split(r"(\d+)", s)]


class Ours:
    def __init__(self, work, ver):
        self.n, self.meta = [], []  # words; (raw, relative path, line)
        base = os.path.join(TEXTS, work, ver)
        for path in sorted(glob.glob(os.path.join(base, "*", "*.json")), key=natural):
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
            rel = os.path.relpath(path, ROOT).replace("\\", "/")
            for i, v in enumerate(data.get("verses", [])):
                for n, raw in words(v.get("t", "") or ""):
                    self.n.append(n)
                    self.meta.append((raw, rel, i + 2))  # line 1 is the header
        self.index = defaultdict(list)
        for i in range(len(self.n) - 3):
            self.index[tuple(self.n[i:i + 4])].append(i)

    def hits(self, page):
        """(position in our text, position on the page) for every distinctive shared 4-gram."""
        out = []
        for j in range(len(page) - 3):
            at = self.index.get(tuple(page[j:j + 4]))
            if at and len(at) <= 3:
                out.extend((i, j) for i in at)
        return out


def regions(ours, page):
    """Stretches of our text that are on this page: (ours lo, ours hi, page lo, page hi)."""
    hits = sorted(ours.hits(page))
    groups = []
    for i, j in hits:
        if groups and i - groups[-1][-1][0] <= 80:
            groups[-1].append((i, j))
        else:
            groups.append([(i, j)])
    for g in groups:
        if len(g) < 5:
            continue
        a = [i for i, _ in g]
        b = [j for _, j in g]
        yield (max(0, min(a) - 8), min(len(ours.n), max(a) + 12), max(0, min(b) - 8), min(len(page), max(b) + 12))


def align(ours, our_words, page):
    """Short disagreements bracketed by agreement, and the spans of our text that were compared."""
    flags, spans, seen = [], [], set()
    for lo, hi, plo, phi in regions(ours, [n for n, _ in page]):
        a = our_words[lo:hi]
        b = [n for n, _ in page[plo:phi]]
        ops = difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes()
        eq = [o for o in ops if o[0] == "equal" and o[2] - o[1] >= 3]
        if not eq:
            continue
        spans.append((lo + eq[0][1], lo + eq[-1][2]))
        for k in range(1, len(ops) - 1):
            tag, i1, i2, j1, j2 = ops[k]
            if tag == "equal" or i2 - i1 > 3 or j2 - j1 > 3:
                continue
            before, after = ops[k - 1], ops[k + 1]
            if before[0] != "equal" or after[0] != "equal":
                continue
            left, right = before[2] - before[1], after[2] - after[1]
            if min(left, right) < 2 or left + right < 6:
                continue
            x, y = a[i1:i2], b[j1:j2]
            if "".join(x) == "".join(y):
                continue  # hyphenation, split or joined words
            extra = x or y
            if (not x or not y) and all(ROMAN.match(w) or (len(w) == 1 and w not in "aio") for w in extra):
                continue  # verse numerals, footnote letters
            if (lo + i1, tuple(y)) in seen:
                continue
            seen.add((lo + i1, tuple(y)))
            flags.append({"i1": lo + i1, "i2": lo + i2, "j1": plo + j1, "j2": plo + j2,
                          "pre": a[max(i1 - 2, 0):i1], "post": a[i2:i2 + 2], "x": x, "y": y})
    return flags, spans


def ask(model, image_bytes, prompt):
    body = {"model": model, "prompt": prompt, "images": [base64.b64encode(image_bytes).decode()], "stream": False,
            "keep_alive": "5m", "options": {"temperature": 0, "num_predict": 3000, "num_ctx": 8192}}
    if model.startswith("qwen"):
        body["think"] = False
    req = urllib.request.Request(OLLAMA, json.dumps(body).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.load(r).get("response", "")


def looping(text):
    w = text.split()
    if len(w) < 60:
        return False
    grams = [" ".join(w[i:i + 6]) for i in range(len(w) - 5)]
    return len(set(grams)) < 0.7 * len(grams)


class Page:
    def __init__(self, source, number, doc):
        self.source, self.number, self.doc = source, number, doc
        stem = re.sub(r"[^\w]+", "-", os.path.splitext(source)[0])
        self.key = f"{stem}-p{number:04d}" if doc else stem
        self.image = os.path.join(PAGES, self.key + ".jpg") if doc else os.path.join(RAW, source)

    def layer(self):
        return self.doc[self.number].get_text("words") if self.doc else []

    def render(self):
        if not os.path.exists(self.image):
            p = self.doc[self.number]
            z = 1800 / max(p.rect.width, p.rect.height)
            pix = p.get_pixmap(matrix=fitz.Matrix(z, z), colorspace=fitz.csGRAY)
            Image.frombytes("L", (pix.width, pix.height), pix.samples).save(self.image, quality=90)
        with open(self.image, "rb") as f:
            return f.read()

    def read(self, ours, no_ocr):
        """The model's reading (cached): {"model", "text"}."""
        path = os.path.join(CACHE, self.key + ".json")
        if os.path.exists(path):
            with open(path, encoding="utf-8") as f:
                return json.load(f)
        if no_ocr:
            return None
        img = self.render()
        try:
            res = {"model": "deepseek-ocr:3b", "text": ask("deepseek-ocr:3b", img, "Free OCR.")}
            if looping(res["text"]) or not list(regions(ours, [n for n, _ in words(res["text"])])):
                alt = ask("qwen3-vl:8b", img, "Transcribe all the printed text on this page exactly as printed, line by "
                                              "line. Do not correct, translate or modernise anything. Output only the text.")
                if list(regions(ours, [n for n, _ in words(alt)])) and not looping(alt):
                    res = {"model": "qwen3-vl:8b", "text": alt}
        except Exception as e:  # one bad page must not stop the run
            print("  OCR failed", self.key, e)
            return None
        with open(path, "w", encoding="utf-8") as f:
            json.dump(res, f, ensure_ascii=False)
        return res


def coverage(ours, page_words):
    return len({j for _, j in ours.hits(page_words)})


def sample(ours, sources, want, rng, no_ocr):
    """Up to `want` (Page, reading) pairs whose reading holds a fair amount of our text."""
    with_text, blind = [], []
    for src in sources:
        paths = sorted(glob.glob(os.path.join(RAW, src)), key=natural)
        for path in paths:
            rel = os.path.relpath(path, RAW).replace("\\", "/")
            if path.lower().endswith(".pdf"):
                doc = fitz.open(path)
                has_layer = sum(len(doc[i].get_text()) for i in (len(doc) // 3, len(doc) // 2, 2 * len(doc) // 3)) > 300
                for k in range(len(doc)):
                    if not has_layer:
                        blind.append(Page(rel, k, doc))
                    elif coverage(ours, [n for n, _ in words(doc[k].get_text())]) >= 25:
                        with_text.append(Page(rel, k, doc))
            else:
                blind.append(Page(rel, 0, None))
    rng.shuffle(with_text)
    rng.shuffle(blind)
    got = []
    for page in with_text + blind[:want * 6]:
        if len(got) >= want:
            break
        res = page.read(ours, no_ocr)
        if res and coverage(ours, [n for n, _ in words(res["text"])]) >= 20:
            page.render() if page.doc else None
            got.append((page, res))
    return got, len(with_text) or len(blind)


def witness(flag, layer_words):
    if not layer_words:
        return "none"
    s = "".join(n for w in layer_words for n, _ in words(w[4]))
    has_ours = "".join(flag["pre"] + flag["x"] + flag["post"]) in s
    has_model = "".join(flag["pre"] + flag["y"] + flag["post"]) in s
    return "model" if has_model and not has_ours else "ours" if has_ours and not has_model else "unclear"


def crop(flag, page, out):
    """A strip of the page around the flagged words (needs the PDF's OCR layer to find the line)."""
    lw = page.layer()
    if not lw:
        return None
    toks = [(n, w) for w in lw for n, _ in words(w[4])]
    seq = [n for n, _ in toks]
    want = flag["pre"] + flag["x"] + flag["post"]
    best, at = 0, None
    for i in range(len(seq)):
        score = sum((w in seq[i:i + len(want) + 1]) for w in want) + (seq[i] == want[0])
        if score > best:
            best, at = score, i
    if at is None or best < 3:
        return None
    hit = [w for _, w in toks[at:at + len(want)]]
    page.render()
    img = Image.open(page.image)
    z = img.height / page.doc[page.number].rect.height
    top, bot = min(w[1] for w in hit) * z, max(w[3] for w in hit) * z
    img.crop((0, max(0, int(top - 25)), img.width, min(img.height, int(bot + 25)))).save(out)
    return out


def corrupt(word, rng):
    for a, b in rng.sample([("rn", "m"), ("m", "rn"), ("h", "b"), ("e", "c"), ("cl", "d"), ("li", "h"), ("n", "u"),
                            ("u", "n"), ("t", "l"), ("a", "o"), ("o", "a"), ("s", "f")], 12):
        if a in word:
            return word.replace(a, b, 1)
    return word + "s"


def control(ours, page_words, rng, k=3):
    """Plant k errors in a copy of our words inside what the page covers; count how many get flagged."""
    _, spans = align(ours, ours.n, page_words)
    spots = [i for lo, hi in spans for i in range(lo, hi) if len(ours.n[i]) >= 3]
    if len(spots) < 20:
        return None
    planted = rng.sample(spots, k)
    copy = list(ours.n)
    for i in planted:
        copy[i] = corrupt(copy[i], rng)
    flags, _ = align(ours, copy, page_words)  # regions are still located with the true index
    found = [any(f["i1"] <= i < max(f["i2"], f["i1"] + 1) for f in flags) for i in planted]
    return [{"was": ours.n[i], "planted": copy[i], "at": f"{ours.meta[i][1]}:{ours.meta[i][2]}", "flagged": ok}
            for i, ok in zip(planted, found)]


def main(argv):
    global fold_f
    want = 10
    if "--pages" in argv:
        k = argv.index("--pages")
        want = int(argv[k + 1])
        del argv[k:k + 2]
    no_ocr = "--no-ocr" in argv
    only = {a for a in argv if not a.startswith("--")}
    for d in (PAGES, CACHE, CROPS):
        os.makedirs(d, exist_ok=True)
    report, flags_out, controls = [], [], []
    for work, ver, sources in WORKS:
        if only and f"{work}/{ver}" not in only and work not in only:
            continue
        t0 = time.time()
        rng = random.Random(f"{SEED}-{work}")
        fold_f = work in LONG_S
        ours = Ours(work, ver)
        if not ours.n:
            print(work, ver, "NO TEXT")
            continue
        pages, pool = sample(ours, sources, want, rng, no_ocr)
        n_flags = compared = 0
        joined = f" {' '.join(ours.n)} "
        for page, res in pages:
            pw = words(res["text"])
            flags, spans = align(ours, ours.n, pw)
            compared += sum(hi - lo for lo, hi in spans)
            c = control(ours, pw, rng)
            if c:
                controls.append({"work": f"{work}/{ver}", "page": page.key, "errors": c})
            layer = page.layer()
            seq = [n for n, _ in pw]
            for f in flags:
                i1, i2 = f["i1"], max(f["i2"], f["i1"] + 1)
                raw, path, line = ours.meta[min(i1, len(ours.meta) - 1)]
                num = len(flags_out)
                flags_out.append({
                    "id": num, "work": f"{work}/{ver}", "file": path, "line": line,
                    "ours": " ".join(ours.meta[i][0] for i in range(f["i1"], f["i2"])),
                    "model": " ".join(r for _, r in pw[f["j1"]:f["j2"]]),
                    "context": " ".join(ours.meta[i][0] for i in range(max(0, i1 - 5), min(len(ours.n), i2 + 5))),
                    # the page's wording, with its neighbours, stands elsewhere in our text: a repeated
                    # passage lined up against its twin, not an error
                    "witness": "parallel" if f" {' '.join(seq[max(0, f['j1'] - 4):f['j2'] + 4])} " in joined
                               else witness(f, layer),
                    "reader": res["model"],
                    "image": os.path.relpath(page.image, ROOT).replace("\\", "/"),
                    "crop": None})
                if crop(f, page, os.path.join(CROPS, f"{work}-{num:04d}.png")):
                    flags_out[-1]["crop"] = os.path.relpath(os.path.join(CROPS, f"{work}-{num:04d}.png"), ROOT).replace("\\", "/")
                n_flags += 1
        report.append({"work": f"{work}/{ver}", "pages": len(pages), "pool": pool, "words": compared, "flags": n_flags,
                       "readers": sorted({r["model"] for _, r in pages}), "page_keys": [p.key for p, _ in pages]})
        print(f"{work}/{ver}: {len(pages)} pages of {pool}, {compared} words compared, {n_flags} flags, "
              f"{time.time() - t0:.0f}s", flush=True)
        with open(os.path.join(OUT, "ocr-spotcheck-flags.json"), "w", encoding="utf-8") as f:
            json.dump({"works": report, "flags": flags_out, "controls": controls}, f, ensure_ascii=False, indent=1)
    planted = [e for c in controls for e in c["errors"]]
    hit = sum(e["flagged"] for e in planted)
    lines = ["# OCR spot-check, raw output", "",
             f"Control: {hit}/{len(planted)} planted errors flagged, over {len(controls)} pages (3 each).", ""]
    for r in report:
        lines.append(f"## {r['work']}: {r['pages']} pages, {r['words']} words, {r['flags']} flags")
        for f in flags_out:
            if f["work"] == r["work"]:
                lines.append(f"- [{f['id']}] {f['file']}:{f['line']} ours `{f['ours']}` / model `{f['model']}` "
                             f"(layer: {f['witness']}) … {f['context']} ({f['image']})")
        lines.append("")
    with open(os.path.join(OUT, "ocr-spotcheck-raw.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"control {hit}/{len(planted)}; {len(flags_out)} flags")


if __name__ == "__main__":
    main(sys.argv[1:])
