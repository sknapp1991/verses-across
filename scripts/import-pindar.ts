/**
 * Pindar's Odes and the principal Fragments, translated by Sir John Sandys (The Odes of Pindar including the
 * Principal Fragments, Loeb Classical Library; London: Heinemann / New York: Macmillan, 1915; public domain), for
 * Library Across.
 *
 * Source: the archive.org scan odesofpindarsand00pinduoft (data/raw/pindar-sandys/). The Greek is on the left-hand
 * pages and Sandys's English on the right; only the English pages are taken. The scan's own OCR (the PDF text layer)
 * drops or garbles many words on these pages (whole half-lines are missing on some), so the English pages are read
 * again with Windows' built-in OCR engine (scripts/lib/winocr.ts: page images rendered at 300 dpi with PyMuPDF), which
 * reads this type much better; that reading is the text, and its slips are corrected by hand (FIXES, by page, each
 * checked against the page image). The print marks long vowels in names with a circumflex (Thêrôn, Hâgêsias, Opûs)
 * and uses a diaeresis (Oenomaüs); the OCR reads ê as é, ô as ö, â as å and û as ü, and these are put back
 * (diaeresis only after a vowel: Alpheüs, but Thrasybûlus).
 *
 * Chapter = one ode (Olympian 1–14, Pythian 1–12, Nemean 1–11, Isthmian 1–8), titled with Sandys's heading
 * ("Olympian 1. For Hieron of Syracuse"); then the fragments, one chapter per class as Sandys groups them (Hymns,
 * Paeans, Dithyrambs …), each fragment's heading kept as its own verse. Verse = paragraph.
 *
 * Left out: Sandys's general introduction, his introduction to each ode (a summary and the date, on pages of their
 * own before the Greek) and to each class of fragments, the line-number margins, the victory subtitles ("Winner in
 * the horse race, 476 B.C."), the footnotes (short identifications, cross-references and Greek textual notes, in
 * small type at the foot of the page or under each fragment; their marks are taken out of the text) and the index.
 *
 *   npx tsx scripts/import-pindar.ts
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { alignTokens, englishVocab } from "./lib/ocr-merge";
import { mode, pageLines, pdfPages, type Line } from "./lib/pdf-lines";
import { winOcrPages } from "./lib/winocr";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

export const WORK = "pindar";
export const BOOK = "pindar";
export const VERSION = "sandys-pin";
const PDF = path.join(ROOT, "data", "raw", "pindar-sandys", "odesofpindarsand00pinduoft.pdf");
const DEBUG = process.env.DEBUG_PINDAR ? path.resolve(process.env.DEBUG_PINDAR) : "";

/**
 * The odes: [series, number, first English page, the page where the next ode's introduction begins] (0-based PDF
 * pages), and the dedication as Sandys heads it. Read off the scan.
 */
const ODES: [string, number, number, number, string][] = [
  ["Olympian", 1, 60, 71, "For Hieron of Syracuse"],
  ["Olympian", 2, 74, 86, "For Theron of Acragas"],
  ["Olympian", 3, 88, 95, "For Theron of Acragas"],
  ["Olympian", 4, 98, 101, "For Psaumis of Camarina"],
  ["Olympian", 5, 104, 107, "For Psaumis of Camarina"],
  ["Olympian", 6, 110, 123, "For Hagesias of Syracuse"],
  ["Olympian", 7, 126, 137, "For Diagoras of Rhodes"],
  ["Olympian", 8, 140, 149, "For Alcimedon of Aegina"],
  ["Olympian", 9, 152, 163, "For Epharmostus of Opus"],
  ["Olympian", 10, 166, 176, "For Hagesidamus of Locri Epizephyrii"],
  ["Olympian", 11, 178, 181, "For Hagesidamus of Locri Epizephyrii"],
  ["Olympian", 12, 184, 185, "For Ergoteles of Himera"],
  ["Olympian", 13, 188, 200, "For Xenophon of Corinth"],
  ["Olympian", 14, 202, 207, "For Asopichus of Orchomenus"],
  ["Pythian", 1, 210, 223, "For Hieron of Aetna"],
  ["Pythian", 2, 226, 237, "For Hieron of Syracuse"],
  ["Pythian", 3, 240, 251, "For Hieron of Syracuse"],
  ["Pythian", 4, 254, 287, "For Arcesilas of Cyrene"],
  ["Pythian", 5, 290, 301, "For Arcesilas of Cyrene"],
  ["Pythian", 6, 304, 310, "For Xenocrates of Acragas"],
  ["Pythian", 7, 312, 313, "For Megacles of Athens"],
  ["Pythian", 8, 316, 325, "For Aristomenes of Aegina"],
  ["Pythian", 9, 328, 341, "For Telesicrates of Cyrene"],
  ["Pythian", 10, 344, 351, "For Hippocleas of Thessaly"],
  ["Pythian", 11, 354, 361, "For Thrasydaeus of Thebes"],
  ["Pythian", 12, 364, 369, "For Midas of Acragas"],
  ["Nemean", 1, 372, 381, "For Chromius of Aetna"],
  ["Nemean", 2, 384, 387, "For Timodemus of Acharnae"],
  ["Nemean", 3, 390, 399, "For Aristocleides of Aegina"],
  ["Nemean", 4, 402, 411, "For Timasarchus of Aegina"],
  ["Nemean", 5, 414, 421, "For Pytheas of Aegina"],
  ["Nemean", 6, 424, 432, "For Alcimidas of Aegina"],
  ["Nemean", 7, 436, 447, "For Sogenes of Aegina"],
  ["Nemean", 8, 450, 457, "For Deinias of Aegina"],
  ["Nemean", 9, 460, 467, "For Chromius of Aetna"],
  ["Nemean", 10, 470, 481, "For Theaeus of Argos"],
  ["Nemean", 11, 484, 491, "For Aristagoras of Tenedos"],
  ["Isthmian", 1, 494, 501, "For Herodotus of Thebes"],
  ["Isthmian", 2, 504, 509, "For Xenocrates of Acragas"],
  ["Isthmian", 3, 512, 513, "For Melissus of Thebes"],
  ["Isthmian", 4, 516, 525, "For Melissus of Thebes"],
  ["Isthmian", 5, 528, 533, "For Phylacidas of Aegina"],
  ["Isthmian", 6, 536, 543, "For Phylacidas of Aegina"],
  ["Isthmian", 7, 546, 551, "For Strepsiades of Thebes"],
  ["Isthmian", 8, 554, 563, "For Cleandros of Aegina"],
];

/** The fragments: the English pages are the even pages 568–668 (each faces its Greek). */
const FRAG_FIRST = 568;
const FRAG_LAST = 668;

type L = Line & { page: number; note?: boolean; force?: Force; insert?: string };
type Tok = { raw: string; key: string; line: number };

/** A word's comparison key: letters only, accents off, lower case ("Thérön" and "Thêrôn" → "theron"). */
const keyOf = (raw: string) =>
  raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/œ/g, "oe")
    .replace(/[^a-z]/g, "");
const LETTER = /[A-Za-zÀ-ÿ]/;
/** A token's leading punctuation, the word, its trailing punctuation. */
function split(raw: string): [string, string, string] {
  const a = raw.search(LETTER);
  if (a < 0) return [raw, "", ""];
  let b = raw.length;
  while (b > a && !LETTER.test(raw[b - 1])) b--;
  return [raw.slice(0, a), raw.slice(a, b), raw.slice(b)];
}

const stats = { pages: 0, tokens: 0, aligned: 0, tookArchive: 0, inserted: 0, dashes: 0, repaired: 0, greekLines: 0, noteLines: 0 };
const review: string[] = [];

async function main() {
  const pages: { page: number; chapter: number }[] = [];
  ODES.forEach(([, , a, b], c) => {
    for (let p = a; p < b; p++) pages.push({ page: p, chapter: c });
  });
  for (let p = FRAG_FIRST; p <= FRAG_LAST; p += 2) pages.push({ page: p, chapter: -1 });
  const win = winOcrPages(
    PDF,
    pages.map((p) => p.page),
  );
  const arch = pdfPages(PDF, 0, FRAG_LAST);
  const vocab = await englishVocab();

  // names: capitalised words both readings give at least twice
  const capCount = (lines: string[]) => {
    const m = new Map<string, number>();
    for (const l of lines) for (const w of l.split(/\s+/)) if (/^[A-Z]/.test(split(w)[1]) && keyOf(w).length >= 3) m.set(keyOf(w), (m.get(keyOf(w)) ?? 0) + 1);
    return m;
  };
  const capW = capCount(pages.flatMap((p) => (win.get(p.page) ?? []).map((l) => l.t)));
  const capA = capCount(pages.flatMap((p) => arch[p.page].map((l) => l.t)));
  const names = new Set([...capW].filter(([k, n]) => n >= 2 && (capA.get(k) ?? 0) >= 2).map(([k]) => k));
  NAMES = names;
  FREQ = (k) => vocab.get(k) ?? 0;
  const known = (k: string) => !!k && ((vocab.get(k) ?? 0) >= 3 || names.has(k));

  type PLine = { t: string; indent: boolean; head: boolean; page: number };
  const byChapter = new Map<number, PLine[]>();
  const dump: string[] = [];
  for (const { page, chapter } of pages) {
    // ("«r" is how Windows reads this type's g: "amon«r", "wanderin«r")
    const ls = (win.get(page) ?? []).map((l) => ({ ...l, page, t: l.t.replace(/«r?/g, "g") }) as L);
    if (chapter >= 0 && !isEnglish(ls)) continue;
    stats.pages++;
    const split0 = splitPage(ls, chapter < 0);
    override(page, split0);
    const body = split0.filter((l) => !l.note);
    const notes = split0.filter((l) => l.note);
    stats.noteLines += notes.length;
    const pd: [number, string][] = notes.map((l) => [l.y0, `${String(page).padStart(3)} N ${l.t}`]);
    // the ode's heading at the top of its first page (series, number and dedication, victory, date): all capitals
    // (the first line of the text has lower-case words: "EVEN as water is most excellent")
    if (chapter >= 0 && page === ODES[chapter][2]) while (body.length && body[0].t.split(" ").filter((w) => /^[a-z]/.test(w)).length < 3) body.shift();
    const lines = body.filter((l) => {
      const greek = !l.force && isGreek(l.t, known);
      if (greek) {
        stats.greekLines++;
        pd.push([l.y0, `${String(page).padStart(3)} G ${l.t}`]);
      }
      return !greek;
    });
    // archive.org's reading of the same page, to set against Windows'
    const A: Tok[] = [];
    pageLines(arch[page]).forEach((l, i) => l.t.split(/\s+/).forEach((raw) => raw && A.push({ raw, key: keyOf(raw), line: i })));
    const B: Tok[] = [];
    lines.forEach((l, i) =>
      dropMarks(l.t)
        .split(/\s+/)
        .forEach((raw) => raw && B.push({ raw, key: keyOf(raw), line: i })),
    );
    const map = alignTokens(
      B.map((t) => t.key),
      A.map((t) => t.key),
    );
    stats.tokens += B.length;
    const out: string[][] = lines.map(() => []);
    const skip = new Set<number>();
    for (let i = 0; i < B.length; i++) {
      if (skip.has(i)) continue;
      const t = B[i];
      const j = map[i];
      let raw = t.raw;
      if (j >= 0) {
        stats.aligned++;
        const [lead, word, trail] = split(t.raw);
        const [, aw, atrail] = split(A[j].raw);
        // Windows misread a word that archive.org read right ("Svracuse" / "Syracuse")
        // or read as another word: one of Windows' usual slips on this type ("bv", "eves"), or one checked on the page
        const slip = SLIPS_WORD.has(word) || TAKE.has(`${page}|${word}`);
        if (slip) usedTake.add(`${page}|${word}`);
        if (word && aw && A[j].key !== t.key && (!known(t.key) || slip) && known(A[j].key)) {
          // (a stop that Windows ran into a footnote mark, "Cyprus.i", is archive.org's to give back)
          raw = lead + aw + (trail || (/[.,;:!?]/.test(word) && /^[.,;:!?]/.test(atrail) ? atrail[0] : ""));
          stats.tookArchive++;
          review.push(`A p${page}: ${t.raw} → ${raw}`);
        } else if (word && aw && A[j].key !== t.key && known(A[j].key)) review.push(`D p${page}: ${t.raw} / ${A[j].raw} || ${lines[t.line].t}`);
      }
      // a word still unknown: the usual slips of this OCR on this type (see repair)
      const fixed = repair(raw, known, (k) => vocab.get(k) ?? 0);
      if (fixed !== raw) {
        stats.repaired++;
        review.push(`R p${page}: ${raw} → ${fixed}`);
        raw = fixed;
      }
      // the ":—" before a speech ("spake and said :—") is too faint for Windows, which drops it or keeps only the
      // colon: when archive.org has ":—" after this word, and Windows has no dash here, give it back
      const after = B[i + 1]?.line === t.line ? B[i + 1].raw : "";
      if (j >= 0 && /[A-Za-z]/.test(raw) && !/[:—-]$/.test(raw) && (after === ":" || !/^[:;,.!?—-]/.test(after))) {
        const next = A[j + 1];
        if (/:\s*[-—]+\W*$/.test(A[j].raw) || (next && next.line === A[j].line && /^:\s*[-—]+\W*$/.test(next.raw))) {
          review.push(`T p${page}: ${raw} ${after} → ${raw} :—`);
          raw += " :—";
          if (after === ":") skip.add(i + 1); // (the lone colon is replaced)
          stats.dashes++;
        }
      }
      out[t.line].push(raw);
      // words Windows left out ("full [bloom] of song"): the archive.org words between this word's match and the
      // next one's, when Windows has nothing between them on the same line and they are all English words (≤ 3)
      const j2 = i + 1 < B.length ? map[i + 1] : -1;
      // (not before a bare stop or quote, where archive.org tends to repeat the next word: "spears [and] ; and")
      if (j >= 0 && j2 > j + 1 && j2 - j - 1 <= 3 && B[i + 1].line === t.line && B[i + 1].key) {
        const gap = A.slice(j + 1, j2);
        const ok = (g: Tok) =>
          known(g.key) && (g.key.length >= 2 || g.raw === "a" || g.raw === "I") && /^[A-Za-z][a-z]*[,;:.!?]?$/.test(g.raw) && g.key !== t.key && g.key !== B[i + 1].key;
        if (gap.every(ok)) {
          for (const g of gap) out[t.line].push(g.raw);
          stats.inserted += gap.length;
          review.push(`I p${page}: ${t.raw} [${gap.map((g) => g.raw).join(" ")}] ${B[i + 1].raw}`);
        }
      }
    }
    const margin = mode(lines.filter((l) => l.x1 - l.x0 > 150).map((l) => l.x0));
    const list = byChapter.get(chapter) ?? [];
    lines.forEach((l, i) => {
      if (l.insert) list.push({ t: l.insert, indent: true, head: true, page });
      const merged = out[i].join(" ");
      // a heading is taken as Windows read it (its number, "2. FOR THE ABDERITANS", is not a footnote mark)
      const isHead = l.force === "head" || (chapter < 0 && !l.force && isHeading(l, merged, margin));
      const t = fix(page, isHead ? l.t : merged);
      if (!t) return;
      // the half-title before each set of odes ("THE PYTHIAN ODES"), on a page of its own after the last ode
      if (/^THE (OLYMPIAN|PYTHIAN|NEMEAN|ISTHMIAN) ODES$/.test(t)) return;
      // a footnote set alone on its line (no close neighbour to give it away): it begins with its number
      if (/^\d{1,2} [A-Za-z(]/.test(t) || /^(Cp|cp|See|i\.e)\. /.test(t)) {
        pd.push([l.y0, `${String(page).padStart(3)} N1 ${t}`]);
        return;
      }
      const head = isHead;
      const indent = l.force === "para" || (l.force !== "join" && l.x0 >= margin + 6);
      list.push({ t, indent, head, page });
      pd.push([l.y0, `${String(page).padStart(3)} ${head ? "H" : indent ? ">" : " "} ${t}  ⟨${l.t.slice(0, 32)}⟩`]);
    });
    byChapter.set(chapter, list);
    dump.push(...pd.sort((a, b) => a[0] - b[0]).map((x) => x[1]));
  }

  noteInline([...byChapter.values()].flat().map((l) => l.t));
  const chapters: { title: string; verses: Verse[] }[] = [];
  ODES.forEach(([series, n, , , dedication], c) => {
    const paras = paragraphs(byChapter.get(c) ?? [], known);
    chapters.push({ title: `${series} ${n}. ${dedication}`, verses: paras.map((t, k) => ({ v: String(k + 1), t })) });
  });
  // the fragments: a new chapter at each class heading; each fragment's heading a verse of its own
  let frag: { title: string; verses: Verse[] } | null = null;
  let run: PLine[] = [];
  const flush = () => {
    if (!run.length) return;
    if (!frag) throw new Error(`fragment text before any class heading: ${run[0].t}`);
    for (const t of paragraphs(run, known)) frag.verses.push({ v: String(frag.verses.length + 1), t });
    run = [];
  };
  let heads: PLine[] = [];
  const flushHead = () => {
    if (!heads.length) return;
    // a heading in capitals followed by a line in small letters is a title and its subtitle
    // ("TO THRASYBULUS OF ACRAGAS" / "A song for the end of a feast"); the parts of one title are joined by a space
    let h = "";
    heads.forEach((l, i) => {
      const caps = (x: string) => !/[a-z]/.test(x);
      const sep = !h ? "" : caps(heads[i - 1].t) && !caps(l.t) ? ". " : " ";
      h += sep + titleCase(l.t);
    });
    h = clean(h);
    heads = [];
    if (!frag) throw new Error(`fragment heading before any class heading: ${h}`);
    frag.verses.push({ v: String(frag.verses.length + 1), t: h });
  };
  for (const l of byChapter.get(-1) ?? []) {
    const cls = l.head ? CLASSES.find(([re]) => re.test(titleCase(l.t).replace(/[.:]$/, ""))) : undefined;
    if (cls) {
      flush();
      flushHead();
      usedClass.add(cls[1]);
      frag = { title: `Fragments: ${cls[1]}`, verses: [] };
      chapters.push(frag);
    } else if (l.head) {
      flush();
      heads.push(l);
    } else {
      flushHead();
      run.push(l);
    }
  }
  flush();
  flushHead();
  for (const [, name] of CLASSES) if (!usedClass.has(name)) console.error(`fragment class not found: ${name}`);

  const errors = verify(chapters);
  for (const [p, a] of FIXES) if (!usedFix.has(`${p}|${a}`)) errors.push(`FIX not used: p${p} ${a}`);
  for (const w of Object.keys(WORDS)) if (!usedWords.has(w)) errors.push(`WORD not used: ${w}`);
  for (const k of TAKE) if (!usedTake.has(k)) errors.push(`TAKE not used: ${k}`);
  for (const [p, a] of OVERRIDES) if (!usedOverride.has(`${p}|${a}`)) errors.push(`OVERRIDE not used: p${p} ${a}`);
  for (const m of markStops) review.push(`S ${m}`);
  if (DEBUG) writeFileSync(DEBUG, dump.join("\n") + "\n\n" + review.join("\n") + "\n\n" + chapters.map((c) => `### ${c.title}\n` + c.verses.map((v) => `${v.v} ${v.t}`).join("\n")).join("\n\n"));
  if (errors.length) {
    console.error(errors.join("\n"));
    throw new Error(`${errors.length} problems`);
  }
  await resetVersion(WORK, VERSION);
  let n = 0;
  for (const [i, c] of chapters.entries()) {
    await writeChapter(WORK, VERSION, BOOK, i + 1, c.verses, undefined, c.title);
    n += c.verses.length;
  }
  console.log(stats);
  for (const c of chapters) console.log(`${c.title}: ${c.verses.length}`);
  console.log(`${chapters.length} chapters, ${n} verses`);
}

const EN = new Set("the and of to in a that his he with for is as was by from but thou thy which who on at her not him it be or their this all when they hath them o i me my thee so even unto".split(" "));
function isEnglish(ls: L[]): boolean {
  if (!ls.length) return false;
  if (/PINDAR/.test(ls[0].t)) return false;
  const ws = ls.map((l) => l.t).join(" ").toLowerCase().split(/[^a-z]+/).filter(Boolean);
  return ws.filter((w) => EN.has(w)).length / Math.max(1, ws.length) >= 0.2;
}

/** A line of Greek (read by the OCR as Latin letters and symbols): mostly not English words. */
function isGreek(t: string, known: (k: string) => boolean): boolean {
  const ws = t.split(/\s+/).filter((w) => keyOf(w));
  if (!ws.length) return true;
  if (/[€ßø»]/.test(t)) return true;
  const ok = ws.filter((w) => known(keyOf(w))).length;
  return ws.length >= 2 && ok / ws.length < 0.5;
}

/** A fragment's heading: set off from the margin, short, no sentence. */
function isHeading(l: L, t: string, margin: number) {
  return l.x0 >= margin + 25 && l.x1 - l.x0 < 190 && !/[.,;:!?"”'’)]$/.test(t.trim()) || /^[^a-z]{6,}$/.test(t);
}

/**
 * A page → its lines (pieces the OCR split on one printed line joined), without the running head, the page number
 * and the footnotes. Footnotes are in smaller type, set closer (about 0.8 of the text's line spacing) and with more
 * letters to the inch; the two are told apart line by line by the likeliest sequence of text / note (Viterbi), from
 * the spacing between line centres (relative to the page's own) and, for full lines, the letters per point. A
 * footnote begins after at least a full line's space. One-line footnotes give no spacing to go by: the last line of
 * a page is taken as a footnote when it stands well in from the margin and is short ("1 Erginus."), or begins with
 * its number.
 */
function splitPage(ls0: L[], fragments: boolean) {
  const ls = pageLines(ls0).map((l) => ({ ...l, page: ls0[0].page }) as L);
  // the running head: "OLYMPIAN ODES I 18-40", "PAEANS I, II" (capitals; "lox" for IX)
  if (ls.length && ls[0].y0 < 42 && (/[A-Z]{4}/.test(ls[0].t) || !/[a-z]{3}/.test(ls[0].t))) ls.shift();
  const last = ls[ls.length - 1];
  if (last && last.y0 > 360 && last.t.replace(/\s/g, "").length <= 6) ls.pop();
  const n = ls.length;
  if (!n) return [] as L[];
  const ctr = ls.map((l) => (l.y0 + l.y1) / 2);
  const gaps: number[] = [];
  for (let i = 1; i < n; i++) gaps.push(ctr[i] - ctr[i - 1]);
  const P = median(gaps.filter((g) => g > 8.8 && g < 16));
  const dens = ls.map((l) => (l.x1 - l.x0 > 150 ? l.t.length / (l.x1 - l.x0) : null));
  const emit = (s: number, i: number) => {
    let c = 0;
    const d = dens[i];
    if (d !== null) c += s ? ((d - 0.28) / 0.018) ** 2 : ((d - 0.235) / 0.018) ** 2;
    if (s && mark(i)) c -= 3;
    return Math.min(c, 12);
  };
  const mark = (i: number) => /^([0-9]{1,2}|[lIi]) [A-Z(]/.test(ls[i].t);
  const step = (a: number, b: number, i: number) => {
    const g = (ctr[i] - ctr[i - 1]) / P;
    // note after note: closer than the text (0.5–0.85 of its spacing, by page)
    if (a && b) return g <= 0.85 ? 0 : Math.min(((g - 0.85) / 0.06) ** 2, 12);
    // text after text: the text's own spacing; more before a heading (in the fragments, often)
    if (!a && !b) return g > 1.12 ? (fragments ? 0 : 5) : Math.min(((g - 1) / 0.09) ** 2, 12);
    // into a footnote: a full line's space or more, unless it begins with its number
    if (b) return 4 + (g < 1.05 && !mark(i) ? 6 : 0);
    return 4;
  };
  const cost: number[][] = [[emit(0, 0), emit(1, 0) + 4]];
  const back: number[][] = [[0, 0]];
  for (let i = 1; i < n; i++) {
    cost.push([0, 0]);
    back.push([0, 0]);
    for (const b of [0, 1]) {
      const c0 = cost[i - 1][0] + step(0, b, i);
      const c1 = cost[i - 1][1] + step(1, b, i);
      cost[i][b] = Math.min(c0, c1) + emit(b, i);
      back[i][b] = c0 <= c1 ? 0 : 1;
    }
  }
  const state = new Array<number>(n);
  let s = cost[n - 1][0] <= cost[n - 1][1] ? 0 : 1;
  for (let i = n - 1; i >= 0; i--) {
    state[i] = s;
    s = back[i][s];
  }
  const margin = mode(ls.filter((l) => l.x1 - l.x0 > 150).map((l) => l.x0));
  let k = n - 1;
  while (k >= 0 && state[k]) k--;
  if (k > 0 && ((ls[k].x0 > margin + 25 && ls[k].x1 - ls[k].x0 < 150) || /^[0-9]{1,2} [A-Z(]/.test(ls[k].t))) state[k] = 1;
  return ls.map((l, i) => ({ ...l, note: !!state[i] }) as L);
}

function median(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 12;
}



/**
 * Where the page layout misleads the reading above (mostly in the fragments, where Sandys's introductions to a class
 * or a fragment, his footnotes and the Greek of his notes sit among the fragments on the English pages): [PDF page,
 * the start of the line as Windows reads it, what it is, how many lines from there (default 1)]. Each was checked
 * against the page image. "drop": an introduction, note or Greek (left out); "text": translation; "head": a
 * fragment's heading; "para" / "join": the line does / does not begin a paragraph.
 */
type Force = "drop" | "text" | "head" | "para" | "join";
const OVERRIDES: [number, string, Force, number?, string?][] = [
  // the odes
  [402, "to *dvovs", "drop"], // the end of a footnote
  [158, "Opus. 2 Patroclus", "drop"], // three short footnotes set on one line
  [506, "Recognised, at Olympia", "drop"], // two short footnotes set on one line
  [110, "8ia8", "drop"], // footnote 1, "Hâgêsias."
  [270, "J ASON", "drop"], // the names in the genealogical table on this page
  [120, "Cp. W. Rhys", "drop"], // the end of a footnote
  // the scan of pp. 126 and 128 shows, at the foot, a strip of p. 130 (a folded leaf); p. 130 has these lines too
  [126, "mortal men bv their deftness", "drop", 2],
  [128, "anortal men by their deftness", "drop", 2],
  [418, "per' attav", "drop"], // Greek apparatus
  [426, "TVXEiV D", "drop"], // Greek apparatus
  [426, "scholia (MI)", "drop"],
  [346, "envious reversal", "text"], // a text line (read with a stray Greek letter)
  // the last, short line of a paragraph, taken for a footnote
  [160, "prowess.", "text"],
  [218, "peace.", "text"],
  [442, "for our allotted life", "text"],
  // footnote lines taken for text (a footnote's run-over line, set apart from the rest)
  [428, "P. vi", "drop"],
  [494, "The cattle of G", "drop"],
  [498, "the Iolaia were held", "drop"],
  [532, "amowitz prefers", "drop", 2], // the end of a footnote
  [558, "procedure was called", "drop"], // a footnote line
  // the fragments
  [614, "Aesch. Pers", "drop", 2], // the end of a footnote
  [578, ". but I fight", "join"],
  [576, "where there was a temple of Apollo", "drop"], // footnote lines taken for text
  [588, "wards cal", "drop"],
  [590, 'fount."', "drop"],
  [596, "which was Dodona", "drop"],
  [634, "(B).", "drop"],
  [644, "On one far height", "drop"], // the last line of Tennyson's, quoted in a footnote
  [666, "aloft to the liquid air", "drop"],
  [480, "bronze-clad warrior", "text"], // the ode's last line (not Greek) // "high . . . but", the paragraph's second line
  [638, "ipav Bergk", "drop"], // Greek apparatus
  [648, "That of Schr", "drop"], // the end of a footnote
  // the fragments
  [570, "COUNSELS GIVEN BV", "head"],
  [572, "power of changing", "drop"], // the end of a footnote
  [572, "on the lake Copais", "drop"], // the end of Sandys's headnote to "To Apollo"
  [574, "the worship of Apollo", "drop", 6], // the end of the introduction to the Paeans
  [574, 'thankfulness."', "drop"],
  [574, "S Housman", "drop"],
  [576, "by Xerxes at Athens", "drop"],
  [576, "For another restoration", "drop"],
  [578, "page 520.", "drop"],
  [582, "Fraccaroli.", "drop"],
  [582, "O. xiii 96", "drop"],
  [582, "Hail, holy Graces", "para", 1, "3"], // Paean 3: its number stands over the Greek, which is not read
  [582, "first celebrate the Isthmian", "drop", 2], // the end of the introduction to Paean 4
  [584, "Bacchylides. 5 Cp.", "drop"],
  [586, "Euxantius was son of Minos", "drop"],
  [586, "Bacchylides calls", "drop"],
  [588, "the island of Delos. 45", "drop"],
  [588, "The sketch of the fall of Troy", "drop", 4], // Sandys's introduction to Paean 6
  [600, "papyrus (Florence", "drop", 2], // his note under the heading "7 (a)", which has no English
  [600, "(G—H) ;", "drop"],
  [600, "But I pray to Mnemosyne", "para", 1, "7 (b)"], // the heading is not read by either OCR
  [602, "the mythological history", "drop", 9], // the end of the introduction to Paean 9
  [602, "arpazbv", "drop"],
  [604, "< > Blass", "drop"],
  [608, "by Lasus of Hermione", "drop", 5], // the end of the introduction to the Dithyrambs
  [608, "of spring. The festival", "drop", 3], // the end of the introduction to "For the Athenians"
  [610, "p. 185.", "drop"],
  [616, "Sappho und Simonide", "drop"],
  [618, "For the Aeginetans", "head"],
  [618, "Classica Review", "drop"],
  [618, "Partheneia, adding", "drop", 6], // the end of the introduction to the Maidens' Songs
  [620, "Ricista di Filologia", "drop"],
  [622, "persons directly or indirectly", "drop", 3], // the end of Sandys's introduction to "On Aeoladas II"
  [622, "termination comes from", "drop"], // the end of Sandys's introduction to "On Aeoladas II"
  [628, "without the cithara", "drop", 6], // the end of the introduction to the Dance-Songs
  [630, "Dulce bellum", "head"],
  [632, "and his ancestors", "para"],
  [634, "vow, the following ode", "drop", 5], // the end of the introduction to "For Xenophon of Corinth"
  [636, "The Corinthians.", "drop"], // a footnote
  [636, "with the father of Aristagoras", "drop"], // the end of the introduction to "On Theoxenus of Tenedos"
  [636, "PP. 829-839.)", "drop"],
  [642, '"1\'Fe cottabus', "head"],
  [642, "and (may I delight in)", "para"],
  [642, "the progress of the soul", "drop", 4], // the end of the introduction to the Dirges
  [644, "having, by happy fortune", "para"],
  [648, "( = iv 5)", "drop"],
  [652, "for this adverbial use", "drop"],
  [654, "Sweeter than the honey-comb", "head"],
  [654, "It is uncertain whether", "drop"],
  [656, "The battle betmeen the Centaurs", "head"],
  [658, "The gluttony of Heracles", "head", 2],
  [658, "Journal of Philology", "drop"],
  [662, "Where old men's counsels", "para"],
  [662, "The praise qf Sparta", "head"],
  [664, "The maddinc", "head"],
  [664, "Does richt", "head"],
  [664, "• The earth if the Lord's", "head"],
  [664, "Sunt quos curriculo", "head"],
  [666, "Man's mind devoured by gold", "head"],
  [666, "' Quam scit", "head"],
  [668, "Rirers crowned", "head"],
];
const usedOverride = new Set<string>();
function override(page: number, ls: L[]) {
  // a line of Sandys's notes on the Greek begins with the line number ("3 < τάλ'> Bergk (s).")
  for (const l of ls) if (/^\d{1,3}(-\d+)? [^.]/.test(l.t.trim())) l.note = true;
  for (const [p, start, force, count, insert] of OVERRIDES) {
    if (p !== page) continue;
    const i = ls.findIndex((l) => l.t.includes(start));
    if (i < 0) continue;
    usedOverride.add(`${p}|${start}`);
    if (insert) ls[i].insert = insert;
    for (const l of ls.slice(i, i + (count ?? 1))) {
      l.note = force === "drop";
      l.force = force;
    }
  }
}

/**
 * Footnote marks as Windows reads them: a figure standing alone ("Clymenus 1 to"), a figure or "l" after
 * punctuation ("ivory.l", "Phalaris,l", "possessions,2"), a figure after a word ("Aegimius1"). The English has no
 * figures of its own (line numbers are in the margin, which is not read).
 */
function dropMarks(t: string): string {
  return t
    .split(/\s+/)
    .map((w) =>
      /^[0-9]{1,2}[.,;:!?]?$/.test(w)
        ? w.replace(/[0-9]+/, "")
        : w.replace(/([.,;:!?"'”’)\]])(?:[0-9]{1,2}|l)$/, "$1").replace(/([a-zà-ÿ])[0-9]{1,2}([.,;:!?"'”’]*)$/, "$1$2"),
    )
    .filter(Boolean)
    .join(" ");
}

/**
 * OCR slips corrected by hand, each checked against the page image: [PDF page, as read, as printed]. Applied to the
 * page's merged lines; every one must be used.
 */
const FIXES: [number, string, string][] = [
  // the odes
  [118, "nothing 10th", "nothing loth"],
  [306, "of -Messéné", "of Messéné"], // a speck before the M, not a hyphen (checked on the image, Dec 8 review)
  [128, "cproclaim_my", "proclaim my"],
  [128, "Coucheth", "toucheth"],
  [156, "*Maenalian", "Maenalian"],
  [262, "161cus", "Iôlcus"],
  [378, "death*", "death."],
  [440, "won 60m", "won from"],
  [446, "goeth*", "goeth"],
  [74, "praise . Verilv", "praise ? Verilv"],
  [104, "Ohnis", "Oânis"],
  [114, "sent jo her", "sent to her"],
  [530, "Oenöné '", "Oenöné"],
  [112, "Pftäné", "Pitânê"],
  [126, "VI)at", "that"],
  [134, "Megafa", "Megara"],
  [152, "refrain/", "refrain,"],
  [156, "Lodrus", "Locrus"],
  [172, "()eönus", "Oeônus"],
  [184, "Philfinor", "Philânor"],
  [216, "Pamphjlus", "Pamphŷlus"],
  [226, "NflGHTV", "MIGHTY"],
  [262, "befell-them", "befell them"],
  [270, "s' I shall be even", '"I shall be even'],
  [308, "biff", "but"],
  [338, "Ira.sa", "Irasa"],
  [416, "wise,l—", "wise,—"],
  [426, "we. shooting", "were shooting"],
  [430, "dolphin -that", "dolphin that"],
  [462, "Eriph$lé", "Eriphŷlê"],
  [470, "Medüsa,i", "Medûsa,"],
  [504, "fonev,", '"Money,'],
  [504, "golden-wreathe-d", "golden-wreathed"],
  [504, "thoughts tol", "thoughts to"],
  [542, "Iri", "In"],
  [550, "compan-y", "company"],
  [250, "ea.sy", "easy"],
  // commas whose tails are faint in the scan, read as stops (checked at 400 dpi)
  [226, "car. and", "car, and"],
  [246, "And. had", "And, had"],
  [504, "loves. whensoever", "loves, whensoever"],
  [538, "voyage. he found", "voyage, he found"],
  [574, "steed. bringing", "steed, bringing"],
  [282, "lore of Oedipus .", "lore of Oedipus :—If a"], // Windows read ":—If a" as a stop
  [346, "at thß hands", "at the hands"],
  [62, ", musings, what time", "musings, what time"], // a speck at the line's start
  [112, ". had first tasted", "had first tasted"], // a speck
  [254, ", steeds, that so", "steeds, that so"], // a speck
  [254, "T Hou must", "THOU must"],
  [300, "this new guerdon at", "this new guerdon at Olympia."], // the last line's end, faint in the scan
  [304, "are we- once", "are we once"],
  [456, "of Cadmus.'", "of Cadmus."],
  [494, "O MOTHER mine", "O Mother mine"], // a full capital M here, unlike "O mother of contests"
  [140, "(rive", "give"],
  [188, 'tho" guar-', "those guar-"],
  [246, "M'e must", "We must"],
  [442, 'me "ill', "me will"],
  [654, '"race to grow', "grace to grow"],
  // specks and footnote marks read as letters or quotes
  [130, "spear. Z Now", "spear. Now"],
  [172, "car o]'", "car of"],
  [244, "the 'wooden", "the wooden"],
  [246, "J had", "I had"],
  [272, "and,. there", "and, there"],
  [278, "set 'by", "set by"],
  [284, "business 'i;", 'business";'],
  [284, "meSsage", "message"],
  [344, "but 'I am", "but I am"],
  [346, "youthFul", "youthful"],
  [356, "couching'", "couching"],
  [358, "they' win", "they win"],
  [366, "the 'maiden", "the maiden"],
  [394, "'The sage", "The sage"],
  [402, "that' bulwark", "that bulwark"],
  [540, "I' match.'\"", 'match."'],
  [542, "Äve !", "Aye !"],
  [554, "strain of'", "strain of"],
  [556, "coUrage", "courage"],
  // the fragments' headings
  [570, "COUNSELS GIVEN BV AMPHIARAÜS TO ms SON", "COUNSELS GIVEN BY AMPHIARAÜS TO HIS SON"],
  [574, "l. FOR THE THEBANS", "1. FOR THE THEBANS"],
  [574, "ABDERITAXS", "ABDERITANS"],
  [576, "island of Teos,] | [now]", "island of Teôs,] I [now]"],
  [588, "FOR TUE DELPHIANS", "FOR THE DELPHIANS"],
  [618, "maiden's sonc", "maiden's song"],
  [632, "ACRAGA8", "ACRAGAS"],
  [632, "and his ancestors colonised", ". . . and his ancestors colonised"],
  [638, "HIERON OP SYRACUSE", "HIERON OF SYRACUSE"],
  [642, `"1'Fe cottabus`, "The cottabus"],
  [642, "and (may I delight in)", ". . . and (may I delight in)"],
  [644, "survival q/ the", "survival of the"],
  [644, "having, by happy fortune", ". . . having, by happy fortune"],
  [646, "The spirits just men", "The spirits of just men"],
  [646, "The happiness the blessed", "The happiness of the blessed"],
  [648, "Iålemus", "Iâlemus"],
  [652, "Locyian", "Locrian"],
  [654, "felicity OJ' the", "felicity of the"],
  [654, 'honey-comb "', 'honey-comb"'],
  [658, "Cor6nus", "Corônus"],
  [660, "The eaploits", "The exploits"],
  [574, "cry .'", "cry !"],
  [578, ". but I fight", "high . . . but I fight"], // Windows lost the first word
  [598, ". boundless merits", ". . . boundless merits"],
  [620, ". that I may fulfil", ". . . that I may fulfil"],
  [630, "Dulce bellum inerpertis• '", '"Dulce bellum inexpertis"'],
  [646, 'Whom universal Nature did lament "', '"Whom universal Nature did lament"'],
  [654, "Sweeter than the honey-comb", '"Sweeter than the honey-comb'],
  [664, "Sunt quos", '"Sunt quos'],
  [572, "P toon", "Ptôon"],
  [572, "groves .. , \"", 'groves ..."'],
  [572, "maiden I dwelt", "maiden dwelt"],
  [570, "of' white", "of white"],
  [592, "Mnemosyne )", "Mnemosyne,)"],
  [630, "quarry, 'The", "quarry. The"],
  [632, "were' followed", "were followed"],
  [634, "GCESr-LOVING", "GUEST-LOVING"],
  [638, "Theo-xenus", "Theoxenus"],
  [636, "=vows", "vows . . ."],
  [642, "=fruit", "fruits . . ."], // "ffuits2 . . ." (the dots lost, the word repaired to "fruit")
  [662, "goddess o/' Thebes", "goddess of Thebes"],
  [662, "praise qf Sparta", "praise of Sparta"],
  [662, "depth OJ' Tartarus", "depth of Tartarus"],
  [664, "The maddinc cron'd's• ignoble stri/V '", '"The madding crowd\'s ignoble strife"'],
  [664, "Does richt. thre better than wrong ?", "Does right fare better than wrong?"],
  [664, "• The earth if the Lord's", '"The earth is the Lord\'s'],
  [664, "pult•erem", "pulverem"],
  [664, 'iueat "', 'iuvat"'],
  [666, "' Quam scit exerceat artem.", '"Quam scit . . . exerceat artem.'],
  [668, "Rirers crowned nith", '"Rivers crowned with'],
  // second proofreading pass (stray marks, dropped words and quotes; each checked on the page image)
  [68, "The god honoured,", "The god honoured"],
  [194, "Sleepest thou", '"Sleepest thou'],
  [244, "No longer can I", '"No longer can I'],
  [70, 'even "with', "even with"],
  [142, "int.o", "into"],
  [184, "hot- baths", "hot baths"],
  [192, "speak- of", "speak of"],
  [218, "SyracuSans,—-a", "Syracusans,—a"],
  [248, "for Io !", "for lo !"],
  [248, "men- cannot", "men cannot"],
  [254, "Jason :—-", "Jason :—"],
  [264, "and said :—-", "and said :—"],
  [268, "fountain];", "fountain;"],
  [270, "answer :-—", "answer :—"],
  [280, "leader- in", "leader in"],
  [328, "glor.y", "glory"],
  [364, "a.s champion", "as champion"],
  [390, "For, Io!", "For, lo!"],
  [416, "t some song", "some song"],
  [444, "retract it.s", "retract it."],
  [480, "But Io!", "But lo!"],
  [494, "But l, while", "But I, while"],
  [498, "to- say", "to say"],
  [498, "straineth his-", "straineth his"],
  [520, "But Io !", "But lo !"],
  [542, "fame- to", "fame to"],
  [546, "dragÖn-brood", "dragon-brood"],
  [576, "=Dérénian Apollö", "Dérénian Apollö . . . ."],
  [580, "far-darting son of songs", "far-darting son of Létö,] songs"],
  [582, "=us", "us !"],
  [582, "Hail, holy Graces!", '"Hail, holy Graces!'],
  [582, "enthroned in splendour", 'enthroned in splendour" . . .'],
  [582, "honour of LétÖ .", "honour of LétÖ . . ."],
  [586, "Know ye that I fear", '"Know ye that I fear'],
  [584, "greatly rejoiceth", "greatly rejoiceth ?]"],
  [588, "Oh joy O Delian", "Oh joy ! O Delian"],
  [588, "=Oh joy ! O Delian Apollo", "Oh joy ! O Delian Apollo !"],
  [604, "world wide", "world-wide"],
];
const usedFix = new Set<string>();
function fix(page: number, t: string): string {
  for (const [p, a, b] of FIXES) {
    // "=text" matches a whole line only (for a short line such as "us")
    if (p !== page || (a.startsWith("=") ? t.trim() !== a.slice(1) : !t.includes(a))) continue;
    t = a.startsWith("=") ? b : t.replace(a, b);
    usedFix.add(`${p}|${a}`);
  }
  return t.trim();
}

/** The classes of fragments, by Sandys's headings, in the order of the book. */
const CLASSES: [RegExp, string][] = [
  [/^From an Isthmian Ode$/i, "From an Isthmian Ode"],
  [/^Hymns$/i, "Hymns"],
  [/^Paeans$/i, "Paeans"],
  [/^Dithyrambs$/i, "Dithyrambs"],
  [/^Processional Songs$/i, "Processional Songs"],
  [/^Maidens. Songs$/i, "Maidens' Songs"],
  [/^Dance.Songs$/i, "Dance-Songs"],
  [/^Eulogies$/i, "Eulogies"],
  [/^Dirges$/i, "Dirges"],
  [/^From Odes of Uncertain Class$/i, "From Odes of Uncertain Class"],
];
const usedClass = new Set<string>();

const SMALL = new Set(["a", "an", "and", "as", "at", "by", "for", "from", "in", "of", "on", "or", "the", "to", "with"]);
/** A heading set in capitals → "For the Thebans". */
function titleCase(t: string): string {
  if (/[a-z]/.test(t)) return clean(t);
  return clean(
    t
      .toLowerCase()
      .split(" ")
      .map((w, i, ws) => (i > 0 && SMALL.has(w) && !/^\d+\.$/.test(ws[i - 1]) ? w : w.replace(/[a-zà-ÿ]/, (c) => c.toUpperCase())))
      .join(" "),
  );
}

/** Lines → paragraphs (a new one at each indented line), line-break hyphens joined, and cleaned. */
function paragraphs(lines: { t: string; indent: boolean }[], known: (k: string) => boolean): string[] {
  const out: string[][] = [];
  for (const l of lines) {
    if (l.indent || !out.length) out.push([]);
    out[out.length - 1].push(l.t);
  }
  return out.map((p) => clean(joinPara(p, known))).filter(Boolean);
}

/**
 * A paragraph's lines joined. A hyphen at a line end is the printer's ("con-|secrated" → "consecrated") when the
 * whole is an English word or either half is not; it is Sandys's own when both halves are words and the whole is
 * not ("breeze-|swept", "tireless-|footed"), as in the compounds he hyphenates within the line.
 */
const INLINE = new Map<string, number>();
/** Notes every word of the text that does not end a line, hyphenated compounds as "deep-zoned", others as "deep". */
function noteInline(lines: string[]) {
  for (const l of lines) {
    const ws = l.trim().split(/\s+/).slice(0, -1);
    for (const w of ws) {
      const parts = w.split("-").map(keyOf);
      if (parts.length === 2 && parts[0] && parts[1]) INLINE.set(parts.join("-"), (INLINE.get(parts.join("-")) ?? 0) + 1);
      else if (parts.length === 1 && parts[0]) INLINE.set(parts[0], (INLINE.get(parts[0]) ?? 0) + 1);
    }
  }
}
function joinPara(lines: string[], known: (k: string) => boolean): string {
  let s = "";
  for (const raw of lines) {
    const l = raw.trim();
    if (!l) continue;
    const m = /([A-Za-zÀ-ÿ]+)-$/.exec(s);
    const n = /^([a-zà-ÿ]+)/.exec(l);
    if (s && m && n && !/--$/.test(s)) {
      const whole = keyOf(m[1] + n[1]);
      const pair = `${keyOf(m[1])}-${keyOf(n[1])}`;
      // what the book itself does more often within a line decides first (Sandys prints both "fatherland" and
      // "father-land"), then the dictionary
      const [hy, one] = [INLINE.get(pair) ?? 0, INLINE.get(whole) ?? 0];
      const keep = hy || one
        ? hy > one
        : !known(whole) && known(keyOf(m[1])) && known(keyOf(n[1])) && keyOf(m[1]).length > 1;
      s = keep ? s + l : s.slice(0, -1) + l;
    } else s = s ? `${s} ${l}` : l;
  }
  return s;
}

/**
 * The usual slips of Windows' reading of this type, tried on a lower-case word that is not English, taken when the
 * result is a common word: a footnote mark run into the word ("cottabusl", "hel"), v for y ("monev", "dav"), and two
 * words run together ("hisstrength", "anupright": split where both halves are common words, if only one split is).
 */
const SLIPS: [RegExp, string][] = [
  [/v/g, "y"],
  [/rn/g, "m"],
  [/c/g, "g"],
  [/tn$/g, "th"],
  [/b/g, "e"],
];
function repair(raw: string, known: (k: string) => boolean, freq: (k: string) => number): string {
  const [lead, word, trail] = split(raw);
  // (not the half of a word broken at the line end, nor the old verb endings: "welcometh", "rejoicedst")
  if (!word || !/^[a-zà-ÿ]+$/.test(word) || known(keyOf(word)) || /-$/.test(trail) || /(eth|est|dst|'s)$/.test(word)) return raw;
  const common = (w: string) => freq(keyOf(w)) >= 30;
  if (/[^l][l1]$/.test(word) && common(word.slice(0, -1))) return lead + word.slice(0, -1) + trail;
  for (const [re, to] of SLIPS) {
    const hits = new Set<string>();
    for (const m of word.matchAll(re)) {
      const w = word.slice(0, m.index) + to + word.slice(m.index! + m[0].length);
      if (common(w)) hits.add(w);
    }
    const all = word.replace(re, to);
    if (common(all)) hits.add(all);
    if (hits.size === 1) return lead + [...hits][0] + trail;
  }
  const splits: string[] = [];
  for (let k = 1; k < word.length; k++) {
    const a = word.slice(0, k);
    const b = word.slice(k);
    const small = ["a", "an", "in", "he", "his", "the", "to", "of", "on", "my", "thy", "by", "at", "as", "is", "her"].includes(a);
    if (small && b.length >= 3 && freq(keyOf(b)) >= 20) splits.push(`${a} ${b}`);
  }
  if (splits.length === 1) return lead + splits[0] + trail;
  return raw;
}

/**
 * Words that are Windows' slips on this type wherever they stand (in this book "bv" is always "by", "eves" always
 * "eyes", "dung" always "flung"): where archive.org read an English word there, its reading is taken.
 */
const SLIPS_WORD = new Set([
  "bv", "mv", "BV", "sav", "wav", "stav", "bov", "vet", "eves", "ot", "oi", "bis", "tbe", "hatb", "ih", "ds", "hrt",
  "teil", "thö", "Hame", "nicht", "Jn", "Gut", "staved", "cain", "ve", "OP", "hel", "dung", "ire", "thre", "crave",
]);
/** Words read as other English words, where the page image shows archive.org's reading is the right one. */
const TAKE = new Set([
  "66|or", // "the time of youthful bloom"
  "322|be", // "But he"
  "378|bad", // "had turned to falsehood"
  "460|saving", // "a saying among men"
  "542|saving", // "that saying of Hesiod"
  "556|or", // "the brightest flower of"
  "664|if", // "The earth is the Lord's"
]);
const usedTake = new Set<string>();

/**
 * Whole words that Windows misreads the same way wherever they stand (v for y above all: "bv", "mv"), each checked
 * against the page images at its first place; every entry must be used.
 */
const WORDS: Record<string, string> = {
  Mv: "My", ave: "aye", Ave: "Aye", ot: "of",
  Verilv: "Verily", honev: "honey", loudlv: "loudly", purvevors: "purveyors",
  Olvmpian: "Olympian", Olimpian: "Olympian", "Cleônvmus": "Cleônymus", "Pvthô": "Pythô", "Stvrnphâlus": "Stymphâlus",
  "Thrasvbûlus": "Thrasybûlus", Thrasvclus: "Thrasyclus", "Tvndareüs": "Tyndareüs", Psalvchidae: "Psalychidae",
  betmeen: "between", byxrafty: "by crafty", cottabusl: "cottabus", coddess: "goddess", thced: "faced",
  fronvheaven: "from heaven", honqurs: "honours",
  laljsus: "Ialysus", lolcus: "Iôlcus",
  mingletn: "mingleth", proclaiK: "proclaim", triurnph: "triumph",
  trystipg: "trysting",
};
const usedWords = new Set<string>();

/** The vowels with a circumflex as Windows reads them (é, ö, å; ü after a consonant). */
const CIRCUMFLEX: Record<string, string> = { é: "ê", ö: "ô", å: "â", ä: "â", É: "Ê", Ö: "Ô", Å: "Â", Ä: "Â" };
/** Lower-case words that keep a mark in the print (checked on the page images). */
const LOWER_MARKED: Record<string, string> = { preeminent: "preëminent", pectis: "pêctis", companions: "companiôns" };
const UNMARKED = new Set(["apollo", "but"]);
/** Names (capitalised at least twice in both readings) and English word counts, set by main(). */
let NAMES = new Set<string>();
let FREQ: (k: string) => number = () => 0;
const plain = (w: string) => w.normalize("NFD").replace(/[̀-ͯ]/g, "");
/**
 * Sandys marks long vowels with a circumflex in proper names only (Thêrôn, Hâgêsias, Lêtô); Windows reads it as é,
 * ö or å, and also reads specks over ordinary words as accents ("dôwn", "fôr"). So a mark is kept (as a circumflex,
 * or a diaeresis on u after a vowel, "Alpheüs") only in a capitalised word that is a name, not an English word.
 */
function accents(w: string): string {
  if (!/[À-ÿŷŶ]/.test(w)) return w;
  const p = plain(w);
  if (/^[a-z]/.test(p)) return LOWER_MARKED[p] ?? p;
  const k = p.toLowerCase();
  // a common English word, or a word with a speck over it that Sandys never marks ("Bût" p438, "Apollô" p576)
  if ((!NAMES.has(k) && FREQ(k) >= 5000) || UNMARKED.has(k)) return p;
  return w
    .replace(/[éöåäÉÖÅÄ]/g, (c) => CIRCUMFLEX[c])
    .replace(/([^aeiouAEIOU])ü/g, "$1û");
}
function clean(t: string): string {
  return (
    t
      .replace(/[A-Za-zÀ-ÿŷŶ]+/g, accents)
      // the pronoun I read as a bar
      .replace(/(^| )\|(?= [a-z])/g, "$1I")
      // specks of dirt read as bullets
      .replace(/•/g, "")
      .replace(/([^aeiouAEIOU])ü/g, "$1û")
      // a capital circumflex vowel inside a word is a small one ("CarrhÔtus", "LêtÔ")
      .replace(/([a-zà-ÿ])([ÂÊÔÛ])/g, (_, a: string, b: string) => a + b.toLowerCase())
      // the diaeresis of a name's last syllable read as "ii" ("Alpheiis", "Talaiis")
      .replace(/\b([A-Z][a-zà-ÿ]+[aeo])iis\b/g, "$1üs")
      .replace(/[A-Za-zÀ-ÿ$]+/g, (w) => {
        if (!(w in WORDS)) return w;
        usedWords.add(w);
        return WORDS[w];
      })
      // a footnote mark read as a quote after "of" ("a thing of' grace")
      .replace(/\bof'(?=\s)/g, "of")
      // an opening quote read as c' ("c' Secret, O Phoebus!")
      .replace(/(^|\s)c' (?=[A-Za-z])/g, '$1"')
      // a stray dot or footnote mark before a word (".Aphroditê's", "friendship.±")
      .replace(/(^| )\.(?=[A-Za-z])/g, "$1")
      .replace(/±/g, "")
      .replace(/;(?=[a-z])/g, "; ")
      // the first word of an ode or fragment is set in capitals ("EVEN as water")
      .replace(/^([A-Z])([A-Z]+)\b/, (_, a: string, b: string) => a + b.toLowerCase())
      // or its first two, after "O" or "I" ("O HAPPY Thêbê", "I PRAY"): a common word, but "O ZEUS" is a name
      .replace(/^(O|I) ([A-Z]{2,})\b/, (_, a: string, w: string) => `${a} ${w === "ZEUS" ? "Zeus" : w.toLowerCase()}`)
      .replace(/\s+([;:!?])/g, "$1")
      .replace(/\s+([,.])(?=\s|$)/g, "$1")
      .replace(/(^|\s)" /g, '$1"')
      // the speech after ":—" runs on without a space, even across a line break (":—\"Sleepest thou")
      .replace(/:— +(?=\S)/g, ":—")
      .replace(/\s+/g, " ")
      .trim()
      // a footnote mark read as a full stop: a stop before a word in small letters ("aforetime. the haughty",
      // "At Athens. is the path"); every place is listed in the debug dump and was checked on the page images
      .replace(/([A-Za-zÀ-ÿ']+)\.(?= +[a-z])/g, (m, w: string) => {
        if (ABBREV.has(w.toLowerCase())) return m;
        markStops.push(m);
        return w;
      })
  );
}

/** Verses whose square brackets are left open in the print (a restoration that runs on past the paragraph). */
const BRACKET_OK = new Set<string>([]);

/** Abbreviations whose stop may stand before a small letter (none occurs in the translation today). */
const ABBREV = new Set(["i.e", "e.g", "cp", "etc", "viz"]);
const markStops: string[] = [];

const GREEK = /[\u0370-\u03ff\u1f00-\u1fff]/;
/** Checks before anything is written. */
function verify(chapters: { title: string; verses: Verse[] }[]): string[] {
  const errors: string[] = [];
  if (chapters.length !== ODES.length + CLASSES.length) errors.push(`${chapters.length} chapters`);
  for (const c of chapters) {
    if (!c.verses.length) errors.push(`${c.title}: empty`);
    for (const v of c.verses) {
      const at = `${c.title} ${v.v}`;
      if (GREEK.test(v.t)) errors.push(`${at}: Greek`);
      if (/[0-9]/.test(v.t) && !/^\d+(\. [A-Z][^0-9]*| \([ab]\))?$/.test(v.t)) errors.push(`${at}: figure: ${v.t.slice(0, 120)}`);
      if (/OLYMPIAN|PYTHIAN|NEMEAN|ISTHMIAN|PINDAR/.test(v.t)) errors.push(`${at}: running head?`);
      // stops: a stop before a small letter (a footnote mark), a stop glued to the next word, a stop after ? or !,
      // a space before punctuation (but not before an ellipsis, "groves ..."), a double space
      for (const m of v.t.matchAll(/([A-Za-zÀ-ÿ']+)\.\s+[a-z]/g)) if (!ABBREV.has(m[1].toLowerCase())) errors.push(`${at}: stop: ${m[0]}`);
      for (const m of v.t.match(/[A-Za-zÀ-ÿŷ]+/g) ?? []) if (/^[a-zà-ÿŷ]/.test(m) && /[À-ÿŷ]/.test(m) && !Object.values(LOWER_MARKED).includes(m)) errors.push(`${at}: accent in a common word: ${m}`);
      if (/(^|\s)\.[A-Za-z]|[?!][;:,.]|  | [,;:!?]| \.(?!\.\.)/.test(v.t)) errors.push(`${at}: punctuation: ${v.t.slice(0, 120)}`);
      // a word broken by a stray hyphen ("hot- baths"), a dot inside a word ("int.o"; "i.e." and "e.g." are Sandys's),
      // a capital inside a word ("SyracuSans", "dragOn"), a dash run into a hyphen (",—-a"), unmatched [ and ]
      for (const m of v.t.matchAll(/[A-Za-zÀ-ÿ]- [A-Za-zÀ-ÿ]|[A-Za-z]\.[A-Za-z]|[a-zà-ÿ][A-ZÀ-Þ]|—-|-—/g))
        if (!/^[ie]\.[eg]$/.test(m[0])) errors.push(`${at}: stray mark: ${v.t.slice(Math.max(0, m.index - 20), m.index + 20)}`);
      if ((v.t.match(/\[/g) ?? []).length !== (v.t.match(/\]/g) ?? []).length && !BRACKET_OK.has(at)) errors.push(`${at}: brackets: ${v.t.slice(0, 80)}`);
      if (/[€ß«»•|_~^#£®™§{}%@=<>*\\]/.test(v.t)) errors.push(`${at}: debris: ${v.t.slice(0, 120)}`);
    }
  }
  return errors;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
