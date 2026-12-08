/**
 * W. H. S. Jones, Hippocrates, vol. I (Loeb Classical Library; London: Heinemann / New York: Putnam, 1923; public
 * domain), for Library Across: the English of Ancient Medicine, Airs Waters Places, Epidemics I and III, The Oath,
 * Precepts and Nutriment.
 *
 * Sources (data/raw/hippocrates-jones/):
 *  - perseus/tlg0627.tlg00{1,2,6}.perseus-eng4.xml: the Perseus Digital Library's TEI of Jones's English for Ancient
 *    Medicine, Airs Waters Places and Epidemics I + III (encoding CC BY-SA 4.0; credit "Perseus Digital Library").
 *    These four works come from Perseus, with Jones's footnotes, and are checked word by word against the scan's OCR
 *    (CROSS-CHECK below; differences fixed in PERSEUS_FIXES where the printed page shows Perseus slipped).
 *  - hippocrates01hippuoft.pdf (archive.org scan, University of Toronto copy): its OCR text layer, read with
 *    scripts/pdf-lines.py (line boxes), gives The Oath, Precepts and Nutriment, which Perseus lacks. Greek is on the
 *    left-hand pages; only the English pages are read.
 *
 * Book "hippocrates", one chapter per work (Epidemics I and III are two), titled with Jones's titles. Verse = one of
 * Jones's numbered chapters ("n" = his numeral, "XII"); in the Epidemics a case or a day's paragraph is its own verse
 * (the first carrying "Case IV"), and the headings Jones prints ("First Constitution", "Fourteen Cases") are verses
 * of their own. The Oath, which Jones does not divide, is one verse.
 *
 * Notes: for the Perseus works, Jones's footnotes follow the text after a verse "Notes", one verse each, in order,
 * as "Note. XII. <text>" (XII = the chapter, or "Case IV", the note belongs to; Perseus keeps no note numbers). Greek
 * in the notes is kept as Perseus has it. For the three OCR works the notes are left out: most are textual notes in
 * Greek, which the English OCR reads badly, and many run over onto the facing Greek page. Nutriment's running
 * paraphrase ("(iii) It assimilates …"), printed under the text like the notes, is left out with them.
 *
 * Left out: the general introduction, each work's introduction, the Appendix to Ancient Medicine, "The Characters"
 * (Jones's account of the symbols after the cases, before Epidemics III), the "Additional Note" to Precepts and the
 * Postscript.
 *
 *     npx tsx scripts/import-hippocrates.ts        (HIPPOCRATES_DEBUG=<dir> writes the cross-check and OCR dumps)
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { englishVocab, keyOf, alignTokens, lev } from "./lib/ocr-merge";
import { plain } from "./lib/perseus-tei";
import { joinLines, vocabulary } from "./lib/pdf-lines";
import { ROOT, resetVersion, writeChapter, type Verse } from "./lib/world";

const WORK = "hippocrates";
const BOOK = "hippocrates";
const VERSION = "jones-hipp";
const RAW = path.join(ROOT, "data", "raw", "hippocrates-jones");
const DEBUG = process.env.HIPPOCRATES_DEBUG;

const GREEK = /[Ͱ-Ͽἀ-῿]/;

function toRoman(n: number): string {
  const t: [number, string][] = [[50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let s = "";
  for (const [v, r] of t) while (n >= v) [n, s] = [n - v, s + r];
  return s;
}

// ───────────────────────────── Perseus

/**
 * Perseus slips, as [as in Perseus, as printed], each checked on the page image (they surface in the cross-check as
 * places where the OCR has a word and Perseus a non-word). Each must match exactly once.
 */
const PERSEUS_FIXES: Record<string, [string, string][]> = {
  "Ancient Medicine": [],
  // the page has "become", its b broken (the OCR reads "pvecome")
  "Airs Waters Places": [["they oecome emaciated", "they become emaciated"]],
  // Perseus lost a run of the Loeb's dashes in the Epidemics, gluing the words ("feversin"); the page has them
  "Epidemics I": [
    ["This was the character of them:—-flabby", "This was the character of them:—flabby"],
    ["The epidemio was", "The epidemic was"],
    ["IN Thasos during autumn", "In Thasos during autumn"], // small capitals, as each work opens
    ["ὑπδ in expressions", "ὑπὸ in expressions"],
    ["punctuating after ͂̔ωτα", "punctuating after ὦτα"],
    ["continuous feversin some few cases ardentday fevers", "continuous fevers—in some few cases ardent—day fevers"],
    ["especially childrenthose just weaned", "especially children—those just weaned"],
    ["two thingsto help", "two things—to help"],
    ["which disappearedand after", "which disappeared—and after"],
    ["of the hipafter the crisis", "of the hip—after the crisis"],
    ["after the relapsein the case of Pantacles", "after the relapse—in the case of Pantacles"],
    ["after the relapsein the case of Phanocritus", "after the relapse—in the case of Phanocritus"],
    ["with convulsionsher attendants seldom reminding herwhich", "with convulsions—her attendants seldom reminding her—which"],
    ["diarrhéa", "diarrhœa"],
  ],
  "Epidemics III": [
    ["I believe that after?̓γδόῃ has", "I believe that after ὀγδόῃ has"], // Perseus "?̓γδόῃ" for ὀγδόῃ
    ["the nostrilsshe could not swallowstools", "the nostrils—she could not swallow—stools"],
    ["mostly childrenall in fact who were approaching pubertyand", "mostly children—all in fact who were approaching puberty—and"],
  ],
};

/**
 * Perseus slips in Jones's NOTES (the cross-check covers the text only), found in review on Dec 8 2026; the first five
 * were checked on the page image, the rest are plain misspellings. Applied to every note; each must be used.
 * Two doubtful Greek forms (φαγὼμ, Χπόνον) are left as Perseus has them.
 */
const NOTE_FIXES: [string, string][] = [
  ["χαινῆς", "καινῆς"],
  ["Kéhlewein", "Kühlewein"],
  ["copions", "copious"],
  ["suptum", "sputum"],
  ["κάλλιδτα", "κάλλιστα"],
  ["disoussion", "discussion"],
  ["Epidcmics", "Epidemics"],
  ["in apite of", "in spite of"],
  ["there wore", "there were"],
];

type Para = { label?: string; head?: boolean; text: string; notes: string[] };

/** TEI fragment → text; <q> as double quotes (plain() would drop the marks with the tags). */
function teiText(x: string): string {
  return plain(x.replace(/<q\b[^>]*>/g, "“").replace(/<\/q>/g, "”"))
    .replace(/“ /g, "“")
    .replace(/ ”/g, "”")
    .replace(/ ([;:])/g, "$1"); // "sleep ;" — the Loeb's thin space before ; and :, kept by Perseus as a space
}

/**
 * One work (or one book of the Epidemics) → paragraphs. Labels: a section div's n as a Roman numeral, or a
 * <head>CASE IV</head> as "Case IV"; other <head>s become heading paragraphs.
 */
function perseusParas(xml: string, book?: string): Para[] {
  let body = xml.slice(xml.indexOf("<body"), xml.indexOf("</body>"));
  if (book) {
    const at = body.search(new RegExp(`<div type="textpart" subtype="book"[^>]*n="${book}">`));
    const next = body.slice(at + 10).search(/<div type="textpart" subtype="book"/);
    if (at < 0) throw new Error(`hippocrates: Perseus book ${book} not found`);
    body = next < 0 ? body.slice(at) : body.slice(at, at + 10 + next);
  }
  // notes first, as markers: a long note holds paragraphs of its own (<note>Because:— <p>(1) Health …</p> …</note>)
  const noteText: string[] = [];
  body = body.replace(/<note\b[^>]*>([\s\S]*?)<\/note>/g, (_, x: string) => `\u0002${noteText.push(x) - 1}\u0003`);
  const out: Para[] = [];
  let label: string | undefined;
  let pending: string | undefined; // label for the next paragraph
  let skip = false;
  const re = /<div type="textpart" subtype="(\w+)"[^>]*n="([^"]+)">|<head\b[^>]*>([\s\S]*?)<\/head>|<p\b[^>]*>([\s\S]*?)<\/p>/g;
  for (let m; (m = re.exec(body)); ) {
    if (m[1]) {
      if (m[1] === "book") continue;
      skip = m[2] === "appendix"; // Ancient Medicine's Appendix: left out
      // a section that holds subsections takes its numbers from them (Epidemics); else its own n is Jones's chapter
      if (/^\d+$/.test(m[2])) label = pending = toRoman(Number(m[2]));
    } else if (m[3] !== undefined) {
      if (skip) continue;
      const h = teiText(m[3]);
      const c = /^CASE ([IVXL]+)$/.exec(h);
      if (c) label = pending = `Case ${c[1]}`;
      else if (!/^EPIDEMICS I+$/.test(h)) out.push({ head: true, text: h.replace(/\b([A-Z])([A-Z]+)\b/g, (_, a, b) => a + b.toLowerCase()), notes: [] });
    } else if (m[4] !== undefined) {
      if (skip) continue;
      const notes: string[] = [];
      for (const n of m[4].matchAll(/\u0002(\d+)\u0003/g)) notes.push(`Note. ${label ? `${label}. ` : ""}${teiText(noteText[Number(n[1])])}`);
      const text = teiText(m[4].replace(/\u0002\d+\u0003/g, ""));
      if (!text) throw new Error("hippocrates: empty Perseus paragraph");
      out.push({ label: pending, text, notes });
      pending = undefined;
    }
  }
  return out;
}

// ───────────────────────────── the scan's OCR text layer

type Line = { x: number; y: number; h: number; t: string; block: number };

function pdfLines(): Line[][] {
  const raw = execFileSync("python", ["-I", "-W", "ignore", path.join(ROOT, "scripts", "pdf-lines.py"), path.join(RAW, "hippocrates01hippuoft.pdf")], {
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });
  const pages = JSON.parse(raw) as [number, number, number, number, string, number][][];
  return pages.map((p) => {
    // the OCR splits a printed line into pieces (at wide word gaps): pieces at the same height are one line
    const ls = p.map(([x0, y0, , y1, t, block]) => ({ x: x0, y: y0, h: y1 - y0, t, block })).sort((a, b) => a.y - b.y || a.x - b.x);
    const out: Line[] = [];
    for (const l of ls) {
      const o = out.find((q) => Math.abs(q.y - l.y) < 3.5);
      if (o) {
        const parts = [o, l].sort((a, b) => a.x - b.x);
        o.t = `${parts[0].t} ${parts[1].t}`;
        o.x = Math.min(o.x, l.x);
        o.h = Math.max(o.h, l.h);
      } else out.push({ ...l });
    }
    return out.sort((a, b) => a.y - b.y);
  });
}

const isEnglish = (p: Line[]) => {
  const t = p.map((l) => l.t).join(" ");
  // (a last page can be short: Precepts ends after three lines, over Greek notes)
  const lat = t.match(/[A-Za-z]/g)?.length ?? 0;
  return lat > 60 && lat > 3 * (t.match(/[Ͱ-Ͽἀ-῿]/g)?.length ?? 0);
};

/**
 * An English page's text lines: the running head (first line) and the page number / "VOL. I." line go; the
 * footnotes go. Footnotes are smaller type in OCR blocks of their own, under the text: they start at the first block
 * that opens like a note ("1 Apparently…", "* So…", Nutriment's paraphrase "(iii) It…") or is in small type
 * throughout (a note carried over from the page before), whichever comes first.
 */
function textLines(p: Line[]): Line[] {
  const ls = p.slice(1).filter((l) => !/^(VOL[.,]?\s.*|\d{1,3})$/.test(l.t.trim()));
  const blocks = new Map<number, Line[]>();
  for (const l of ls) blocks.set(l.block, [...(blocks.get(l.block) ?? []), l]);
  let cut = Infinity;
  for (const b of blocks.values()) {
    const mean = b.reduce((s, l) => s + l.h, 0) / b.length;
    const first = b[0].t;
    const noteStart = /^\(([ivxl1]+)\)\s/.test(first) || (mean < 7.8 && /^(\d{1,2}\.?|[*Σ§])\s/.test(first)) || mean < 7.2;
    if (noteStart) cut = Math.min(cut, b[0].y);
  }
  return ls.filter((l) => l.y < cut - 1);
}

// ───────────────────────────── the OCR works

/**
 * OCR slips in the three OCR works, as [as OCR'd, as printed], each checked on the page image. Footnote marks the
 * OCR read as letters or signs go here too when the general rule (markFree) can't tell them from text. Each must
 * match exactly once.
 */
const OCR_FIXES: Record<string, [string, string][]> = {
  "The Oath": [
    ["1 swear by Apollo", "I swear by Apollo"], // "I SWEAR" in small capitals
    ["to my Own parents", "to my own parents"],
    ["I will-use treatment", "I will use treatment"],
    ["the sick—aecording to", "the sick according to"],
    ["will Tadminister a poison", "will I administer a poison"],
  ],
  Precepts: [
    ["each of itsimpressions", "each of its impressions"],
    ["as 1 have said", "as I have said"],
    ["a plausible fiction,’ it", "a plausible fiction, it"], // ’ = note mark 1
    ["so as to observe what is seemly,", "so as to observe what is seemly."],
    ["a ‘brother of the art”", "a “brother of the art”"],
    ["to receive anything.”", "to receive anything."], // ” = note mark 2
    ["in this matter.t Physicians", "in this matter. Physicians"], // t = note mark 1
    ["has naturaily attained", "has naturally attained"],
    ["the fundamental nature.t For", "the fundamental nature. For"],
    ["by a disease., Wherever", "by a disease. Wherever"],
    ["“visible affection” socalled", "“visible affection” so-called"], // "so-|called": the line-end hyphen is the word's own
    ["it will be along one", "it will be a long one"],
  ],
  Nutriment: [
    ["Nurriment and form of nutriment", "Nutriment and form of nutriment"], // "NUTRIMENT" in small capitals
    ["biting,’ grease", "biting, grease"], // ’ = note mark 1
    ["if it ean nourish", "if it can nourish"],
    ["where the navel is,", "where the navel is."],
    ["harmonise tor the embryo", "harmonise for the embryo"],
    ["need ἃ slower", "need a slower"],
    ["moisture generally, Pus is", "moisture generally. Pus is"],
    ["for vein and artery,", "for vein and artery."],
    ["a callus forms,", "a callus forms."],
    ["nourishment and birth,", "nourishment and birth."],
  ],
};

/**
 * Footnote marks after words: a superscript figure read as a digit ("power ;1", "spoils.4"), "!" or "?" read for 1
 * or 2 (Jones uses no "!" in these works; a "?" that is a real question ends a sentence, a mark is followed by more of
 * it in lower case: "instruction? to my own sons"), "®" or "*" for 3.
 */
function markFree(s: string): string {
  return s
    .replace(/([A-Za-z.,;:’”)])[1-9](?=[\s,.;:_]|$)/g, "$1")
    .replace(/!/g, "")
    .replace(/[®*]/g, "")
    .replace(/\?(\s+[a-z])/g, "$1")
    .replace(/([.,;:])\?/g, "$1")
    .replace(/_/g, " ")
    .replace(/(\w)'(\w)/g, "$1’$2") // the page has the curly apostrophe throughout ("patient’s")
    .replace(/\s+([,.;:?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

type OcrWork = { title: string; pages: [number, number]; sections: number };
const OCR_WORKS: OcrWork[] = [
  { title: "The Oath", pages: [374, 376], sections: 0 },
  { title: "Precepts", pages: [388, 408], sections: 14 },
  { title: "Nutriment", pages: [418, 436], sections: 55 },
];

/** A chapter numeral at a line's start, as the OCR reads it ("I,", "ΠΙ.", "XXXIITI.", "LV,"), then text. */
const SECTION_START = /^[IVXLΙΠΧΛT1l]{1,8}[.,]\s+(?=[A-Z“‘"])/;

function ocrWork(pages: Line[][], w: OcrWork): { label?: string; text: string }[] {
  const lines: Line[] = [];
  for (let i = w.pages[0]; i <= w.pages[1]; i++) if (isEnglish(pages[i])) lines.push(...textLines(pages[i]).map((l) => ({ ...l, block: i })));
  // a chapter starts at an indented line beginning with a numeral; the page's margin = its commonest line start
  const margin = new Map<number, number>();
  for (const pg of new Set(lines.map((l) => l.block))) {
    const xs = lines.filter((l) => l.block === pg).map((l) => l.x).sort((a, b) => a - b);
    margin.set(pg, xs[Math.floor(xs.length / 2)]);
  }
  const groups: { label?: string; lines: string[] }[] = [];
  for (const l of lines) {
    const indented = l.x > margin.get(l.block)! + 6;
    if (w.sections && indented && SECTION_START.test(l.t)) {
      groups.push({ label: toRoman(groups.length + 1), lines: [l.t.replace(SECTION_START, "")] });
    } else if (!groups.length) groups.push({ lines: [l.t] });
    else groups[groups.length - 1].lines.push(l.t);
  }
  if (groups.length !== Math.max(1, w.sections)) throw new Error(`hippocrates: ${w.title}: ${groups.length} chapters, expected ${w.sections}`);
  const vocab = vocabulary(lines.map((l) => l.t));
  return groups.map((g) => ({ label: g.label, text: markFree(joinLines(g.lines, vocab)) }));
}

// ───────────────────────────── cross-check of Perseus against the OCR

const words = (s: string) => s.split(/[\s—]+/).map(keyOf).filter(Boolean);

/**
 * Aligns a work's Perseus text (no notes) with the OCR of its English pages and lists the differences: Perseus words
 * the OCR has otherwise. Most are OCR errors; the rest are Perseus slips, fixed in PERSEUS_FIXES after a look at the
 * page. Returns the share of Perseus words the OCR confirms.
 */
function crossCheck(title: string, paras: Para[], pages: Line[][], range: [number, number], vocab: Map<string, number>, dump: string[]): number {
  const ocr: string[] = [];
  for (let i = range[0]; i <= range[1]; i++) if (isEnglish(pages[i])) ocr.push(...textLines(pages[i]).map((l) => markFree(l.t)));
  const B = words(joinLines(ocr, vocabulary(ocr)));
  const A = words(paras.filter((p) => !p.head).map((p) => p.text).join(" "));
  const map = alignTokens(A, B);
  let same = 0;
  dump.push(`=== ${title}: ${A.length} Perseus words, ${B.length} OCR words`);
  for (let i = 0; i < A.length; i++) {
    const j = map[i];
    if (j >= 0 && B[j] === A[i]) same++;
    else if (j >= 0 && !vocab.get(A[i]) && vocab.get(B[j])) dump.push(`  Perseus ${A[i]} / OCR ${B[j]}   … ${A.slice(Math.max(0, i - 4), i + 5).join(" ")}`);
    else if (j >= 0 && DEBUG && lev(A[i], B[j], 9) <= 2) dump.push(`  ?? Perseus ${A[i]} / OCR ${B[j]}   … ${A.slice(Math.max(0, i - 4), i + 5).join(" ")}`);
  }
  return same / A.length;
}

function applyFixes(text: string, fixes: [string, string][], used: Set<string>): string {
  for (const [a, b] of fixes) {
    const k = text.split(a).length - 1;
    if (k > 1) throw new Error(`hippocrates: fix matches ${k} times: ${a}`);
    if (k === 1) {
      text = text.replace(a, b);
      used.add(a);
    }
  }
  return text;
}

async function main() {
  const pages = pdfLines();
  const vocab = await englishVocab();
  const dump: string[] = [];
  const chapters: { title: string; verses: Verse[] }[] = [];

  const perseus: { title: string; file: string; book?: string; pages: [number, number] }[] = [
    { title: "Ancient Medicine", file: "tlg0627.tlg001.perseus-eng4.xml", pages: [88, 138] },
    { title: "Airs Waters Places", file: "tlg0627.tlg002.perseus-eng4.xml", pages: [146, 212] },
    { title: "Epidemics I", file: "tlg0627.tlg006.perseus-eng4.xml", book: "1", pages: [222, 286] },
    { title: "Epidemics III", file: "tlg0627.tlg006.perseus-eng4.xml", book: "3", pages: [294, 362] },
  ];
  const noteFixUsed = new Set<string>();
  for (const w of perseus) {
    const used = new Set<string>();
    const paras = perseusParas(readFileSync(path.join(RAW, "perseus", w.file), "utf8"), w.book).map((p) => ({
      ...p,
      text: applyFixes(p.text, PERSEUS_FIXES[w.title], used),
      notes: p.notes.map((n) => applyFixes(n, PERSEUS_FIXES[w.title], used)),
    }));
    for (const [a] of PERSEUS_FIXES[w.title]) if (!used.has(a)) throw new Error(`hippocrates: Perseus fix not used: ${a}`);
    const share = crossCheck(w.title, paras, pages, w.pages, vocab, dump);
    console.log(`${w.title}: OCR agrees with ${(share * 100).toFixed(1)}% of Perseus words`);
    if (share < 0.9) throw new Error(`hippocrates: ${w.title}: cross-check too low; wrong pages?`);
    const verses: Verse[] = paras.map((p) => ({ v: "", t: p.text, ...(p.label ? { n: p.label } : {}) }));
    // Perseus repeats a note at each place it is referred to ("Bitter bile" five times in Epidemics III): keep the first
    const seen = new Set<string>();
    const notes = paras
      .flatMap((p) => p.notes)
      .map((n) => NOTE_FIXES.reduce((t, [a, b]) => (t.includes(a) ? (noteFixUsed.add(a), t.split(a).join(b)) : t), n))
      .filter((n) => (seen.has(n) ? false : (seen.add(n), true)));
    if (notes.length) verses.push({ v: "", t: "Notes" }, ...notes.map((t) => ({ v: "", t })));
    chapters.push({ title: w.title, verses });
  }

  for (const [a] of NOTE_FIXES) if (!noteFixUsed.has(a)) throw new Error(`hippocrates: note fix not used: ${a}`);

  const unknown = new Map<string, number>();
  for (const w of OCR_WORKS) {
    const used = new Set<string>();
    const secs = ocrWork(pages, w).map((s) => ({ ...s, text: applyFixes(s.text, OCR_FIXES[w.title], used) }));
    for (const [a] of OCR_FIXES[w.title]) if (!used.has(a)) throw new Error(`hippocrates: OCR fix not used: ${a}`);
    for (const s of secs)
      for (const k of words(s.text)) if (!vocab.get(k)) unknown.set(`${w.title}: ${k}`, (unknown.get(`${w.title}: ${k}`) ?? 0) + 1);
    chapters.push({ title: w.title, verses: secs.map((s) => ({ v: "", t: s.text, ...(s.label ? { n: s.label } : {}) })) });
    dump.push(`=== ${w.title}`, ...secs.map((s) => `${s.label ?? ""} ${s.text}`));
  }

  // checks: no Greek in the text (notes may quote it), no running heads, no leftover marks
  let total = 0;
  for (const c of chapters) {
    const notesAt = c.verses.findIndex((v) => v.t === "Notes");
    c.verses.forEach((v, k) => {
      v.v = String(k + 1);
      const inText = notesAt < 0 || k < notesAt;
      if (inText && GREEK.test(v.t)) throw new Error(`hippocrates: Greek in ${c.title} ${v.v}: ${v.t.slice(0, 80)}`);
      if (/\b(ANCIENT MEDICINE|AIRS WATERS|EPIDEMICS|PRECEPTS|NUTRIMENT)\b|[®■•|\\{}^~]/.test(v.t)) throw new Error(`hippocrates: page furniture in ${c.title} ${v.v}: ${v.t.slice(0, 80)}`);
    });
    total += c.verses.length;
  }

  await resetVersion(WORK, VERSION);
  for (let k = 0; k < chapters.length; k++) await writeChapter(WORK, VERSION, BOOK, k + 1, chapters[k].verses, undefined, chapters[k].title);
  for (const c of chapters) console.log(`  ${c.title}: ${c.verses.length} verses`);
  console.log(`hippocrates: ${chapters.length} chapters, ${total} verses`);
  if (DEBUG) {
    const u = [...unknown].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${k}`);
    writeFileSync(path.join(DEBUG, "hip-check.txt"), [...dump, "=== unknown words (OCR works)", ...u].join("\n"));
  }
}

if (process.argv[1]?.endsWith("import-hippocrates.ts"))
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
