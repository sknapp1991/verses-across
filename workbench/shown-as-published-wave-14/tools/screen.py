# Screen eBible candidates (USFM + VPL zips in data/raw) the way waves 9-11 did. Read-only on the zips.
# usage: python -I screen.py <raw_dir> <out_dir> id1 id2 ...
import sys, os, re, zipfile, unicodedata, json
from collections import Counter, defaultdict

raw, outdir, ids = sys.argv[1], sys.argv[2], sys.argv[3:]
os.makedirs(outdir, exist_ok=True)

VPL_TO_BOOK = {"SOL": "SNG", "EZE": "EZK", "JOE": "JOL", "NAH": "NAM", "MAR": "MRK", "JOH": "JHN", "PHI": "PHP", "JAM": "JAS",
               "1JO": "1JN", "2JO": "2JN", "3JO": "3JN"}
HEAD = re.compile(r'^\\(s\d?|ms\d?|mr|r|sr|sp|qa|cl|d0|rem|sts|toc\d?|h|mt\d?|mte\d?|ip|is\d?|imt\d?|io\d?|iot|ili\d?|ie|iex|lit|restore|periph|cd)(\s|$)')
SECTION = re.compile(r'^\\(s\d?|ms\d?|mr|sp|qa|cl|d)(\s|$)')
ENGLISH = set("""the and of to is are was were he she it we me my you your they them this that with for not but from have had be will
shall his her him said unto which who what when where there their then than into upon about because also only would could should
been being do does did done made make go went come came see saw know knew people god lord jesus christ""".split())
OMITTED = ["MAT 17:21", "MAT 18:11", "MAT 23:14", "MRK 7:16", "MRK 9:44", "MRK 9:46", "MRK 11:26", "MRK 15:28", "LUK 17:36",
           "LUK 23:17", "JHN 5:4", "ACT 8:37", "ACT 15:34", "ACT 24:7", "ACT 28:29", "ROM 16:24"]

def norm(s):
    return re.sub(r'[\s\u00b6\u200b\u200e\u200f\u2028\u2029\ufeff]', '', s)

def strip_usfm(src):
    src = re.sub(r'\\(f|fe|x|ef|ex|rq)\s[\s\S]*?\\\1\*', ' ', src)
    src = re.sub(r'\\fig\s[\s\S]*?\\fig\*', ' ', src)
    src = re.sub(r'\\(va|vp|ca|cp)\s[\s\S]*?\\\1\*', ' ', src)
    src = src.replace('//', ' ')
    src = re.sub(r'\|[^\\|]*?(?=\\\+?w\*)', '', src)
    return src

def parse_usfm(src):
    """slots: list of dict(ch, v, vl, to, t) and per-book extra info"""
    info = {"heading_brackets": [], "heading_round": [], "under_heading": [], "id": ""}
    m = re.search(r'\\id\s+([^\r\n]*)', src)
    info["id"] = m.group(1) if m else ""
    s2 = strip_usfm(src)
    lines = s2.split('\n')
    kept = []
    started = False
    ch = 0
    last_v = None
    after_heading = None
    for l in lines:
        l = l.rstrip('\r')
        if re.match(r'^\\c\s', l):
            started = True
            ch = int(re.match(r'^\\c\s+(\d+)', l).group(1))
        if not started:
            continue
        if SECTION.match(l) or HEAD.match(l):
            if SECTION.match(l):
                body = l.split(' ', 1)[1] if ' ' in l else ''
                if re.search(r'[\[\]]', body):
                    info["heading_brackets"].append(f"{ch}: {l[:100]}")
                if re.search(r'[()]', body) and not re.match(r'^\\(r|mr)\s', l):
                    info["heading_round"].append(f"{ch}: {l[:100]}")
                if last_v is not None and not re.match(r'^\\(d)(\s|$)', l):
                    after_heading = (ch, last_v, l[:60])
            continue
        if after_heading is not None and re.match(r'^\\c\s', l):
            after_heading = None
        if after_heading is not None:
            # words standing under a heading: text in this line before any \v (after markers removed)
            pre = re.split(r'\\v\s+\d', l, 1)[0]
            pre_t = re.sub(r'\\\+?[a-z]+\d*\*?', ' ', pre).strip()
            if pre_t:
                info["under_heading"].append(f"after {after_heading[0]}:{after_heading[1]} '{after_heading[2]}' -> {pre_t[:80]}")
            if re.search(r'\\v\s+\d', l) or pre_t:
                after_heading = None
            elif re.match(r'^\\c\s', l):
                after_heading = None
        for vm in re.finditer(r'\\v\s+(\d+)', l):
            last_v = int(vm.group(1))
        kept.append(l)
    body = '\n'.join(kept)
    slots = []
    ch = 0
    cur = None
    pending = ''
    for part in re.split(r'(\\c\s+\d+|\\v\s+\d+[a-z]?(?:[-\u2010-\u2015]\d+[a-z]?)?)', body):
        c = re.match(r'^\\c\s+(\d+)', part)
        v = re.match(r'^\\v\s+(\d+)([a-z]?)(?:[-\u2010-\u2015](\d+))?', part)
        if c:
            ch = int(c.group(1)); cur = None; pending = ''
        elif v:
            cur = {"ch": ch, "v": int(v.group(1)), "vl": v.group(1) + v.group(2) if v.group(2) else None,
                   "to": int(v.group(3)) if v.group(3) else None, "t": pending}
            pending = ''
            slots.append(cur)
        else:
            text = re.sub(r'\\\+?[a-z]+\d*\*', ' ', part)
            text = re.sub(r'\\\+?[a-z]+\d*\s?', ' ', text)
            if cur is not None:
                cur["t"] += ' ' + text
            else:
                pending += ' ' + text
    for s in slots:
        s["t"] = re.sub(r'\s+', ' ', s["t"]).strip()
    return slots, info

def screen(tid):
    rep = []
    flags = Counter()
    notes = defaultdict(list)
    uz = zipfile.ZipFile(os.path.join(raw, f"{tid}_usfm.zip"))
    vz = zipfile.ZipFile(os.path.join(raw, f"{tid}_vpl.zip"))
    vname = [n for n in vz.namelist() if n.endswith('_vpl.txt')][0]
    vpl = defaultdict(list)
    for line in vz.read(vname).decode('utf-8').lstrip('\ufeff').splitlines():
        if not line.strip():
            continue
        m = re.match(r'^(\S+) (\d+):(\d+[a-z]?) ?(.*)$', line)
        if not m:
            notes["vpl_unparsed"].append(line[:80]); continue
        b = VPL_TO_BOOK.get(m.group(1), m.group(1))
        vpl[b].append((int(m.group(2)), m.group(3), m.group(4)))
        if re.search(r'[a-z]$', m.group(3)):
            flags["ab_vpl"] += 1; notes["ab"].append(f"VPL {b} {m.group(2)}:{m.group(3)}")
    books = {}
    raw_src = {}
    copr = None
    for n in uz.namelist():
        if n.endswith('copr.htm'):
            copr = uz.read(n).decode('utf-8', 'replace')
        if not re.search(r'\.u?sfm$', n, re.I):
            continue
        src = uz.read(n).decode('utf-8').lstrip('\ufeff')
        m = re.search(r'\\id\s+(\S+)', src)
        if not m:
            continue
        bid = m.group(1).upper()
        raw_src[bid] = src
        books[bid] = parse_usfm(src)
    if copr:
        open(os.path.join(outdir, f"{tid}.copr.htm"), 'w', encoding='utf-8').write(copr)
    nt = [b for b in books]
    rep.append(f"books in USFM: {len(books)}: {' '.join(nt)}")
    rep.append(f"books in VPL: {len(vpl)}")
    # 0. draft / id lines
    for b, (slots, info) in books.items():
        if re.search(r'draft|borrador|preliminar|provisional', info["id"], re.I):
            flags["draft_id"] += 1; notes["draft"].append(f"{b}: {info['id']}")
    # 1. full compare VPL vs USFM per book
    same = 0
    for b, (slots, info) in books.items():
        a = norm(''.join(t for _, _, t in vpl.get(b, [])))
        u = norm(''.join(s["t"] for s in slots))
        if a == u:
            same += 1
        else:
            flags["vpl_differs"] += 1
            # first difference
            i = 0
            while i < min(len(a), len(u)) and a[i] == u[i]:
                i += 1
            notes["vpl_diff"].append(f"{b}: at {i}: VPL …{a[max(0,i-20):i+40]}… / USFM …{u[max(0,i-20):i+40]}…")
    rep.append(f"VPL = USFM: {same}/{len(books)} books")
    for b, src in raw_src.items():
        # 2. a/b verses, \vp, \va
        for m in re.finditer(r'\\v\s+(\d+[a-z])\b', src):
            flags["ab"] += 1; notes["ab"].append(f"{b} \\v {m.group(1)}")
        for m in re.finditer(r'\\(vp|va)\s([^\\]*)', src):
            flags["vp_va"] += 1; notes["vp_va"].append(f"{b} \\{m.group(1)} {m.group(2)[:20]}")
        # open note marks
        for mk in ['f', 'x', 'fe']:
            o = len(re.findall(r'\\' + mk + r'\s', src)); c = len(re.findall(r'\\' + mk + r'\*', src))
            if o != c:
                flags["open_note"] += 1; notes["open_note"].append(f"{b} \\{mk}: {o} open, {c} close")
        if re.search(r'\\(f|x)\s[^\\]*$', src):
            pass
    # per-verse scans
    eng = Counter()
    eng_ex = defaultdict(list)
    comb = 0
    comb_chars = Counter()
    lastv = []
    for b, (slots, info) in books.items():
        for h in info["heading_brackets"]:
            flags["heading_brackets"] += 1; notes["heading_brackets"].append(f"{b} {h}")
        for h in info["heading_round"]:
            notes["heading_round"].append(f"{b} {h}")
        maxv = {}
        for s_ in slots:
            maxv[s_["ch"]] = max(maxv.get(s_["ch"], 0), s_["to"] or s_["v"])
        for h in info["under_heading"]:
            mm = re.match(r'after (\d+):(\d+)', h)
            end = mm and int(mm.group(2)) >= maxv.get(int(mm.group(1)), 0)
            if end:
                flags["under_heading_END"] += 1; notes["under_heading_END"].append(f"{b} {h}")
            else:
                flags["under_heading_mid"] += 1; notes["under_heading"].append(f"{b} {h}")
        if slots:
            ls = slots[-1]
            lastv.append(f"{b} {ls['ch']}:{ls['v']}{'-'+str(ls['to']) if ls['to'] else ''}: …{ls['t'][-110:]}")
        open_sq = None
        open_rd = None
        for s in slots:
            t = s["t"]
            ref = f"{b} {s['ch']}:{s['v']}{'-'+str(s['to']) if s['to'] else ''}"
            if s["to"]:
                flags["joined"] += 1
            if not t:
                notes["empty"].append(ref)
            if re.search(r'\b\d+\s*:\s*\d+\b', t) or re.search(r'\(\s*v\.?\s*\d', t) or re.search(r'\d+[A-Za-z]{3,}', t) and re.search(r'\d+:\d+', t):
                flags["typed_ref"] += 1; notes["typed_ref"].append(f"{ref}: {t[:120]}")
            if '(-)' in t or re.fullmatch(r'\s*[-–—]\s*', t):
                flags["dash_placeholder"] += 1; notes["dash_placeholder"].append(f"{ref}: {t[:80]}")
            if re.search(r'[*+#$`{}=|\\<>_~@\x00-\x08\x0b-\x1f\x7f-\x9f]', t):
                flags["odd_marks"] += 1; notes["odd_marks"].append(f"{ref}: {t[:120]}")
            if re.search(r'\(\s*\d+\s*\)', t) or re.match(r'^\s*\d+[\s.)]', t):
                flags["typed_number"] += 1; notes["typed_number"].append(f"{ref}: {t[:120]}")
            if re.search(r'\d', t):
                notes["digits"].append(f"{ref}: {t[:120]}")
            sq = t.count('[') - t.count(']'); rd = t.count('(') - t.count(')')
            if sq:
                flags["unbal_square"] += 1; notes["unbal_square"].append(f"{ref} ({sq:+d}): {t[:140]}")
            if rd:
                flags["unbal_round"] += 1; notes["unbal_round"].append(f"{ref} ({rd:+d}): {t[:140]}")
            if '[' in t or ']' in t:
                notes["square_any"].append(f"{ref}: {t[:140]}")
            if re.search(r'[\u00ad]', t):
                flags["soft_hyphen"] += 1; notes["soft_hyphen"].append(ref)
            inv = re.findall(r'[\u200b-\u200f\u2060-\u2064\ufeff\u00ad\u034f\u180e]', t)
            if inv:
                flags["invisible"] += 1; notes["invisible"].append(f"{ref}: {sorted({f'U+{ord(x):04X}' for x in inv})} {t[:80]}")
            if re.search('\ufffd', t):
                flags["replacement_char"] += 1; notes["replacement_char"].append(f"{ref}: {t[:100]}")
            if re.search(r'\u00b6', t):
                flags["pilcrow"] += 1; notes["pilcrow"].append(ref)
            for w in re.findall(r"[A-Za-z']+", t):
                if w in ENGLISH and w not in ("God", "Jesus", "Lord", "Christ"):
                    eng[w] += 1
                    if len(eng_ex[w]) < 3:
                        eng_ex[w].append(f"{ref}: {t[:100]}")
            for m in re.finditer(r"\b(of the|in the|to the|and the|on the|for the|it is|this is|that the|from the|with the|o' ?clock|AM|PM|Lord God|the Lord|is the|will be|shall be|he said|said to)\b", t):
                flags["english_phrase"] += 1; notes["english_phrase"].append(f"{ref}: [{m.group(0)}] {t[max(0,m.start()-50):m.end()+50]}"); break
            for ch_ in t:
                if unicodedata.category(ch_) == 'Mn':
                    comb += 1; comb_chars[f"U+{ord(ch_):04X}"] += 1
            # in-verse repeated stretch: >=3 words immediately repeated
            ws = t.split()
            found = None
            for n in range(6, 2, -1):
                for i in range(len(ws) - 2 * n + 1):
                    if [x.strip('.,;:!?') .lower() for x in ws[i:i+n]] == [x.strip('.,;:!?').lower() for x in ws[i+n:i+2*n]]:
                        found = ' '.join(ws[i:i+n]); break
                if found:
                    break
            if found:
                flags["inverse_repeat"] += 1; notes["inverse_repeat"].append(f"{ref}: [{found}] in {t[:140]}")
            for m in re.finditer(r'\.\s+(\w)', t):
                if not m.group(1).islower():
                    continue
                if not re.search(r'\b(etc|vs|cf|p|pp|v|vv|cap|st|sr|dr|ap|c|a|e)\.\s+[a-z]$', t[:m.end()], re.I):
                    flags["lower_after_stop"] += 1; notes["lower_after_stop"].append(f"{ref}: …{t[max(0,m.start()-40):m.end()+30]}…"); break
    # brackets across verses: walk each book
    for b, (slots, info) in books.items():
        depth_sq = 0; start = None
        for s in slots:
            for c_ in s["t"]:
                if c_ == '[':
                    if depth_sq == 0: start = f"{b} {s['ch']}:{s['v']}"
                    depth_sq += 1
                elif c_ == ']':
                    depth_sq -= 1
                    if depth_sq == 0 and start != f"{b} {s['ch']}:{s['v']}":
                        notes["square_across"].append(f"{start} .. {s['ch']}:{s['v']}")
        depth = 0; start = None
        for s in slots:
            for c_ in s["t"]:
                if c_ == '(':
                    if depth == 0: start = f"{b} {s['ch']}:{s['v']}"
                    depth += 1
                elif c_ == ')':
                    depth -= 1
                    if depth == 0 and start != f"{b} {s['ch']}:{s['v']}":
                        notes["round_across"].append(f"{start} .. {s['ch']}:{s['v']}")
                    if depth < 0: depth = 0
    # English words: flag when any appears >= 1 (to read)
    eng_list = sorted(eng.items(), key=lambda x: -x[1])
    if eng_list:
        flags["english_words"] = sum(eng.values())
    # commonly omitted verses
    omit = []
    idx = {}
    for b, (slots, info) in books.items():
        for s in slots:
            idx[(b, s["ch"], s["v"])] = s
    for r in OMITTED:
        b, cv = r.split(); c, v = map(int, cv.split(':'))
        hit = None
        for s in books.get(b, ([], {}))[0]:
            lo = s["v"]; hi = s["to"] or s["v"]
            if s["ch"] == c and lo <= v <= hi:
                hit = s; break
        if hit is None:
            omit.append(f"{r}: no slot")
        else:
            omit.append(f"{r}: \\v {hit['v']}{'-'+str(hit['to']) if hit['to'] else ''} {'(empty)' if not hit['t'] else ''} {hit['t'][:90]}")
    # summary
    summ = {k: v for k, v in flags.items()}
    rep.append("FLAGS: " + json.dumps(summ, ensure_ascii=False))
    rep.append(f"combining marks: {comb} {dict(comb_chars.most_common(8))}")
    rep.append("English words: " + ', '.join(f"{w}×{n}" for w, n in eng_list[:20]))
    for w, n in eng_list[:8]:
        for e in eng_ex[w]:
            rep.append(f"    {w}: {e}")
    rep.append("commonly omitted verses:")
    rep += ["    " + o for o in omit]
    rep.append("last verse of each book:")
    rep += ["    " + l for l in lastv]
    for k in ["draft", "vpl_diff", "vpl_unparsed", "ab", "vp_va", "open_note", "heading_brackets", "heading_round", "under_heading_END", "under_heading", "typed_ref",
              "dash_placeholder", "odd_marks", "typed_number", "unbal_square", "unbal_round", "square_any", "square_across", "round_across",
              "soft_hyphen", "invisible", "replacement_char", "pilcrow", "english_phrase", "inverse_repeat", "lower_after_stop", "empty", "digits"]:
        if notes[k]:
            rep.append(f"--- {k} ({len(notes[k])})")
            rep += ["    " + x for x in notes[k][:40]]
    open(os.path.join(outdir, f"{tid}.screen.txt"), 'w', encoding='utf-8').write('\n'.join(rep) + '\n')
    return same, len(books), summ, eng_list[:6], len(notes["round_across"]), len(notes["square_across"])

print("id\tsame/books\tflags\tenglish\tround_across\tsquare_across")
for tid in ids:
    try:
        same, nb, summ, eng, ra, sa = screen(tid)
        print(f"{tid}\t{same}/{nb}\t{json.dumps(summ)}\t{eng}\t{ra}\t{sa}")
    except Exception as e:
        print(f"{tid}\tERROR {e!r}")
