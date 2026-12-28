/**
 * Two Old and Middle Irish myths for the Pre-Christian Europe shelf (religion "european", collection "irish"), each in
 * its first English translation, both public domain (published before 1931, translators long dead):
 *
 *   bran     The Voyage of Bran son of Febal (Imram Brain), tr. Kuno Meyer, in Kuno Meyer and Alfred Nutt, The Voyage
 *            of Bran son of Febal to the Land of the Living, vol. 1 (London: David Nutt, 1895), pp. 2-34 (the even
 *            pages: the English faces Meyer's Irish text). Scan: archive.org voyageofbransono01meye (pdf pages 25-57).
 *   moytura  The Second Battle of Moytura (Cath Maige Tuired), tr. Whitley Stokes, Revue Celtique 12 (Paris, 1891),
 *            pp. 52-130 and his Addenda et Corrigenda, pp. 306-308 (the English is on the odd pages 57-111, facing
 *            the Irish). Scan: archive.org revueceltique12pari (pdf pages 72-126, 321-323).
 *
 *   npx tsx scripts/import-irish-myths.ts
 *
 * Only the English is taken: the Irish texts, the variant readings, the footnotes, Meyer's notes and Nutt's essay
 * (the rest of the volume), Stokes' preface and indexes are left out. (CELT, University College Cork, has a
 * transcription of Stokes, but its terms do not allow republishing it, so the 1891 print itself is read here.)
 *
 * How the text is made, the house way for scans (see the digitise-and-proofread notes):
 *  - base: Windows' own OCR (scripts/windows-ocr.ps1) of archive.org's page images of the scan
 *    (https://archive.org/download/<scan>/page/n<pdf page>.jpg), kept in data/raw/irish-myths/winocr-<name>.txt as
 *    "### pdf page N" blocks. Its word boxes are used to take off the running head, the footnotes (set in smaller
 *    type below the text; the cut is printed to data/raw/irish-myths/<name>-cuts.txt for checking) and the raised
 *    note figures in the text (a figure or sign standing above the line).
 *  - witnesses: archive.org's own OCR of the same scan and of a second scan of the same printing
 *    (voyageofbransono01scuoft; revueceltiqu12pari). Where they differ from the base, the place is listed in
 *    data/raw/irish-myths/<name>-doubts.txt; words they both have that the base lacks are listed in <name>-gaps.txt and
 *    must each be answered in GAPS_READ. The witnesses change nothing by themselves.
 *  - readings: every page was read against its image; what the OCR got wrong is a row in
 *    scripts/data/irish-myths/<name>.read ("pdf page|as the OCR has it|as printed"), applied to that page's lines,
 *    where "¶ " starts a paragraph and "/ " a new line of verse. A row must match exactly once.
 *  - Stokes' own Addenda et Corrigenda (pp. 306-308) are applied to the translation as rows in
 *    scripts/data/irish-myths/moytura.errata ("§|as first printed|as corrected"), each read on the page images.
 *  - hard checks before writing: brackets and quotation marks balanced, no lone figures or OCR marks, spacing.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { cached, resetVersion, ROOT, type Verse } from "./lib/world";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { attach, hyphenRule } from "./lib/ocr-settle";
import { chapterSchema } from "../src/lib/schema";

const RAW = path.join(ROOT, "data", "raw", "irish-myths");
const DATA = path.join(ROOT, "scripts", "data", "irish-myths");
const readData = (f: string) => (existsSync(path.join(DATA, f)) ? readFileSync(path.join(DATA, f), "utf8").replace(/\r/g, "") : "");

type Word = { x: number; y: number; w: number; h: number; t: string };
type Line = { x: number; y: number; words: Word[] };
type Page = { page: number; t: string };

type Book = {
  name: "bran" | "moytura";
  work: string;
  version: string;
  book: string;
  pages: number[];
  scans: string[];
  /** a page's running head (the first line, when it is one) */
  head: RegExp;
  sections: number;
  /** chapters: the first section of each, and its title */
  chapters: [number, string][];
  /** the manuscript's own title, printed above section 1 */
  title: string;
  /** how the footnotes are told from the text: by a raised note figure opening the line (Meyer), or by NOTES_Y (Stokes) */
  notes: "raised" | "table";
  /** the first page's text starts at this line (what stands above it is the editor's preface and the title) */
  start?: string;
};

const range = (a: number, b: number) => Array.from({ length: (b - a) / 2 + 1 }, (_, i) => a + 2 * i);

const BOOKS: Book[] = [
  {
    name: "bran",
    work: "voyage-of-bran",
    version: "meyer-bran",
    book: "voyage-of-bran",
    pages: range(25, 57),
    scans: ["voyageofbransono01meye", "voyageofbransono01scuoft"],
    head: /THE VO.*BRAN|^\W*\d+\W*$/,
    sections: 66,
    chapters: [
      [1, "The Silver Branch and the Woman's Song"],
      [31, "Bran Puts to Sea: Manannan's Song"],
      [61, "The Isle of Joy, the Land of Women and the Return"],
    ],
    title: "The Voyage of Bran son of Febal, and his Expedition here below",
    notes: "raised",
  },
  {
    name: "moytura",
    work: "cath-maige-tuired",
    version: "stokes-moytura",
    book: "cath-maige-tuired",
    pages: range(72, 126),
    scans: ["revueceltique12pari", "revueceltiqu12pari"],
    head: /second|Mo[yv]t|^\W*\d[\d ]*\W*$/i,
    sections: 167,
    // Stokes numbers paragraphs only; the chapters are ours, at turns of the story
    chapters: [
      [1, "The Tuatha Dé Come to Ireland"],
      [14, "The Begetting of Bres and His Kingship"],
      [25, "The Reign of Bres: the Dagdae, Miach and the First Satire"],
      [41, "Bres Goes to the Fomorians"],
      [53, "Samildánach Comes to Tara"],
      [75, "The Council, the Morrígan and the Dagdae's Porridge"],
      [95, "Lugh Asks His People Their Powers"],
      [122, "The Battle: the Well of Healing, Ruadán and Balor's Eye"],
      [138, "The Rout of the Fomorians: Loch and Bres Spared"],
      [162, "The Sword of Tethra, the Dagdae's Harp and the Morrígan's Prophecies"],
    ],
    title: "This tale below (is the second) Battle of Moytura, and the birth of Bres son of Elathan, and his reign.",
    notes: "table",
    start: "1. The Tuatha",
  },
];

// ───────────────────────────── the base: Windows OCR, page by page ─────────────────────────────

function winocr(name: string) {
  const file = path.join(RAW, `winocr-${name}.txt`);
  if (!existsSync(file)) throw new Error(`${file} missing: make it with scripts/windows-ocr.ps1 over the page images (see the header)`);
  const out = new Map<number, Line[]>();
  for (const block of readFileSync(file, "utf8").replace(/\r/g, "").split(/^### pdf page /m).slice(1)) {
    const [first, ...rows] = block.split("\n");
    const lines: Line[] = [];
    for (const r of rows) {
      if (!r.includes("\t")) continue;
      const [boxes, t] = r.split("\t");
      const bs = boxes.split(" ").map((b) => b.split(",").map(Number));
      const ts = t.split(" ").filter(Boolean);
      if (bs.length !== ts.length) throw new Error(`pdf ${first}: ${bs.length} boxes for ${ts.length} words: ${t}`);
      const words = ts.map((w, i) => ({ x: bs[i][0], y: bs[i][1], w: bs[i][2], h: bs[i][3], t: w }));
      lines.push({ x: words[0].x, y: Math.min(...words.map((w) => w.y)), words });
    }
    out.set(+first, lines);
  }
  return out;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};
/** the height of a line's type: the median box of its words with a capital or tall letter */
const typeHeight = (l: Line) => median(l.words.filter((w) => /[A-Zbdfhklt]/.test(w.t) && w.t.length > 1).map((w) => w.h));

/**
 * A page's text lines: running head off, footnotes off, raised note figures off. The notes start at the first line, in
 * the lower half of the page, that opens with a small raised figure or sign (the note's number), or at NOTES_AT.
 */
function bodyLines(b: Book, page: number, lines0: Line[]) {
  // pieces of one line the OCR split (a wide space, a section number set apart): same height, left to right
  const sorted = [...lines0].sort((a, c) => a.y - c.y);
  const lines: Line[] = [];
  for (const l of sorted) {
    const last = lines.at(-1);
    if (last && Math.abs(l.y - last.y) < 25) {
      last.words.push(...l.words);
      last.words.sort((a, c) => a.x - c.x);
      last.x = last.words[0].x;
    } else lines.push({ ...l, words: [...l.words] });
  }
  const text = (l: Line) => l.words.map((w) => w.t).join(" ");
  if (lines.length && b.head.test(text(lines[0]))) lines.shift();
  // a page number alone at the foot, "THE END"
  while (lines.length && /^\W*\d+\W*$|^THE END$/.test(text(lines.at(-1)!))) lines.pop();
  if (b.start && page === b.pages[0]) {
    const at = lines.findIndex((l) => text(l).startsWith(b.start!));
    if (at < 0) throw new Error(`${b.name}: start line not found on pdf ${page}`);
    lines.splice(0, at);
  }
  const mid = lines.length ? (lines[0].y + lines.at(-1)!.y) / 2 : 0;
  const heights = lines.map(typeHeight);
  let cut = lines.findIndex((l, i) => {
    if (NOTES_AT[page] !== undefined) return text(l).startsWith(NOTES_AT[page]);
    if (l.y <= mid) return false;
    // Stokes' notes open with a figure of the body's size, so the cut is read off each page: the notes' first line
    if (b.notes === "table") return l.y >= (NOTES_Y[page] ?? Infinity);
    const first = l.words[0];
    const th = heights[i] || 45;
    return l.words.length > 1 && /^[\d*^°†‡§■•]+$/.test(first.t) && first.h < th * 0.7;
  });
  if (cut < 0) {
    if (NOTES_AT[page]) throw new Error(`${b.name} pdf ${page}: NOTES_AT line not found`);
    cut = lines.length;
  }
  const kept = lines.slice(0, cut).map((l) => {
    const base = median(l.words.filter((w) => /[a-z]{2}/.test(w.t)).map((w) => w.y + w.h));
    const xh = median(l.words.filter((w) => /^[aceimnorsuvwxz,.;:]+$/.test(w.t)).map((w) => w.h)) || 30;
    // a raised figure or sign: no letters, its foot well above the line's foot
    const th = typeHeight(l) || 44;
    const words = l.words
      .filter((w, i) => !(/^[\d*^'°†‡§■•]+$/.test(w.t) && !/^\d+\.$/.test(w.t) && w.y + w.h < base - xh * 0.35 && i > 0))
      // a note figure in small type after a word (Stokes sets them barely raised): "science ¹." read as "science l."
      .map((w, i) => (i > 0 && /^(?:\d{1,2}|[lIi])[.,;:]?$/.test(w.t) && w.h < th * 0.82 ? { ...w, t: w.t.replace(/^(?:\d{1,2}|[lIi])/, "") } : w))
      .filter((w) => w.t);
    return { x: l.x, y: l.y, words };
  });
  return { kept, notes: lines.slice(cut) };
}

/** Where a page's footnotes start, when the rule above does not find it: the first words of the first note line. */
const NOTES_AT: Record<number, string> = { 45: "| take foirbthe" };
/**
 * Stokes: the height on the page image (pixels from the top, in the OCR's boxes) between the text's last line and the
 * notes' first line, read off each page; pages without notes are not listed. The running "Revue Celtique" signature
 * at the foot of some pages is below the notes and goes with them.
 */
const NOTES_Y: Record<number, number> = {
  74: 2500, 78: 2600, 80: 2650, 82: 2550, 84: 2600, 86: 2600, 90: 2650, 92: 2550, 94: 2500, 96: 2580, 98: 2650, 100: 2580,
  102: 2650, 104: 2650, 106: 2550, 108: 2500, 110: 2590, 112: 2580, 114: 2650, 116: 2500, 118: 2650, 120: 2630, 122: 2510,
  124: 2420,
};

/** The OCR's habits, mended before the readings: straight apostrophes and quotation marks. */
const mendWord = (w: string) =>
  w
    .replace(/[‘’`]/g, "'")
    .replace(/[“”]/g, '"')
    // a note figure the OCR joined to its word: after a letter or a stop, at the word's end ("Findargat.7", "surge,5—")
    .replace(/(?<=[A-Za-zÀ-ÿ.,;:!?')\]])\d{1,2}(?=[—.,;:!?')]*$)/, "");

/** A lone « goes with the word after it (attach() takes only the English marks as openers). */
function openers(ws: string[]) {
  const out: string[] = [];
  for (let i = 0; i < ws.length; i++) out.push(ws[i] === "«" && i + 1 < ws.length ? `«${ws[++i]}` : ws[i]);
  return out;
}

type PLine = { mark: "" | "¶ " | "/ "; words: string[] };
type TPage = { page: number; lines: PLine[] };
/** A page's lines as text: a stop the OCR set apart from its word closed up. */
const render = (p: TPage) =>
  p.lines
    .map((l) => (l.mark + l.words.join(" ")).replace(/ +([,;:?!.])(?!\.)/g, "$1"))
    .join("\n");

function basePages(b: Book): TPage[] {
  const all = winocr(b.name);
  const pages: TPage[] = [];
  const cuts: string[] = [];
  const body = b.pages.map((page) => {
    const lines = all.get(page);
    if (!lines) throw new Error(`${b.name}: no OCR for pdf ${page}`);
    return { page, ...bodyLines(b, page, lines) };
  });
  // the prose margin: over the whole book where some pages are all verse (Meyer), else page by page (the scan's
  // pages sit at different places)
  const leftOf = (ls: Line[]) => {
    const xs = ls.map((l) => l.x).sort((a, c) => a - c);
    return xs[Math.floor(xs.length * 0.05)] ?? 0;
  };
  const bookMargin = leftOf(body.flatMap((p) => p.kept));
  for (const { page, kept, notes } of body) {
    const margin = b.notes === "raised" ? bookMargin : leftOf(kept);
    cuts.push(`### ${page}: last kept: ${kept.at(-1)?.words.map((w) => w.t).join(" ")}\n    first cut: ${notes[0]?.words.map((w) => w.t).join(" ") ?? "(none)"} (${notes.length} lines)`);
    pages.push({
      page,
      lines: kept.map((l) => {
        // a lone stop goes with the word before it, a lone opening mark with the word after it
        const words = attach(openers(l.words.map((w) => mendWord(w.t))));
        const indent = l.x - margin;
        // a numbered section starts a paragraph; verse is set well in from the margin; a paragraph's first line a little
        const mark = /^\d+\.$/.test(words[0]) ? "¶ " : indent > (b.notes === "raised" ? 110 : 130) ? "/ " : indent > 25 ? "¶ " : "";
        return { mark, words };
      }),
    });
  }
  mkdirSync(RAW, { recursive: true });
  writeFileSync(path.join(RAW, `${b.name}-cuts.txt`), cuts.join("\n") + "\n");
  return pages;
}

// ───────────────────────────── witnesses ─────────────────────────────

const iaText = (id: string) => cached("irish-myths", `${id}_djvu.txt`, `https://archive.org/download/${id}/${id}_djvu.txt`).then((t) => t.replace(/\r/g, ""));

/**
 * The witnesses against the base, word by word. Where both put an opening quotation mark before a word that the base
 * reads without one ("'There" for "There"), it is taken (two readings against one; listed in
 * <name>-voted.txt). Every other place where a witness reads the letters otherwise is listed in <name>-doubts.txt for
 * the page images; words both have that the base lacks, on one page, in <name>-gaps.txt.
 */
async function doubts(b: Book, pages: TPage[]) {
  const wits = (await Promise.all(b.scans.map(iaText))).map((t) => attach(openers(t.replace(/([A-Za-z]) ?-\s*\n\s*(?=[a-z])/g, "$1").split(/\s+/).filter(Boolean))).filter((w) => keyOf(w)));
  // the base's words (a word broken at a line's end counts once, at its first half)
  const mine: { page: number; line: PLine; k: number; key: string }[] = [];
  for (const p of pages)
    for (const [li, l] of p.lines.entries())
      for (const [k, w] of l.words.entries()) {
        if (!keyOf(w)) continue;
        const next = p.lines[li + 1];
        let key = keyOf(w);
        if (/[A-Za-z]-$/.test(w) && k === l.words.length - 1 && next && next.words[0]) key = keyOf(w + next.words[0]);
        if (k === 0 && li > 0 && /[A-Za-z]-$/.test(p.lines[li - 1].words.at(-1) ?? "") && /^[a-z]/.test(w)) continue;
        mine.push({ page: p.page, line: l, k, key });
      }
  const maps = wits.map((w) => alignTokens(mine.map((x) => x.key), w.map(keyOf)));
  const lines: string[] = [];
  const voted: string[] = [];
  const letters = (w: string) => w.replace(/[^A-Za-zÀ-ÿ]/g, "");
  const clean = /^[\['(«]*[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'-]*[.,;:?!'")\]»—]*$/;
  const ctx = (i: number) => mine.slice(Math.max(0, i - 3), i + 4).map((x, j) => (j === Math.min(3, i) ? `[${x.line.words[x.k]}]` : x.line.words[x.k])).join(" ");
  for (let i = 0; i < mine.length; i++) {
    const m = mine[i];
    const w = m.line.words[m.k];
    if (/-$/.test(w) && m.k === m.line.words.length - 1) continue;
    const got = maps.map((mp, k) => (mp[i] >= 0 ? wits[k][mp[i]] : ""));
    // (only an opening quotation mark: the two archive.org readings come from one OCR engine and share its slips of
    // stops, "range." for "range,", so those are left to the page images)
    if (got[0] && got[0] === got[1] && (got[0] === `'${w}` || got[0] === `«${w}`) && clean.test(got[0])) {
      voted.push(`p${m.page}: ${w} -> ${got[0]}\t${ctx(i)}`);
      m.line.words[m.k] = got[0];
      continue;
    }
    if (!got.some((g) => g && letters(g).toLowerCase() !== letters(w).toLowerCase())) continue;
    const both = got[0] && got[1] && letters(got[0]) === letters(got[1]);
    lines.push(`p${m.page} ${both ? "both" : "one "}: ${ctx(i)}  ~ ${got.join(" | ")}`);
  }
  writeFileSync(path.join(RAW, `${b.name}-doubts.txt`), lines.join("\n") + "\n");
  writeFileSync(path.join(RAW, `${b.name}-voted.txt`), voted.join("\n") + "\n");
  const lost = new Map<string, number>();
  maps.forEach((mp, k) => {
    for (let i = 0; i + 1 < mine.length; i++) {
      const n = mp[i + 1] - mp[i] - 1;
      if (mp[i] >= 0 && n >= 1 && n <= 30 && mine[i].page === mine[i + 1].page) {
        const key = `p${mine[i].page}: ${mine[i].line.words[mine[i].k]} [+] ${mine[i + 1].line.words[mine[i + 1].k]}`;
        if (/[A-Za-z]{2}/.test(wits[k].slice(mp[i] + 1, mp[i + 1]).join(" "))) lost.set(key, (lost.get(key) ?? 0) + 1);
      }
    }
  });
  const gaps = [...lost].filter(([, n]) => n >= 2).map(([k]) => k);
  writeFileSync(path.join(RAW, `${b.name}-gaps.txt`), gaps.join("\n") + "\n");
  console.log(`${b.name}: ${voted.length} marks settled by the two witnesses, ${lines.length} places they read otherwise, ${gaps.length} possible lost words`);
  return { gaps, wits: await Promise.all(b.scans.map(iaText)) };
}

/** Every lost-word flag, read on the page image: what the print has there ("" = nothing lost: a note or a mark). */
const GAPS_READ: Record<string, string> = {
  "p37: without [+] He": "end,", // the base lost "end," (a row puts it back)
  "p39: Fiachna—that [+] was": "", // the witnesses split "Fiachna—that"
  "p51: will [+] be—his": "",
  "p53: there,—it [+] chanced": "",
  // Stokes: what the base lacked is put back by reading rows ("weak", "what", "Tallan", "«Good food", "Gebat foss",
  // "Oak of two"); the rest are the witnesses' splits ("is in", "the battle") and § 101's number
  "p84: was [+] from": "weak",
  "p88: silverin [+] the": "",
  "p90: then, [+] counsel": "what",
  "p92: of [+] T": "",
  "p92: T [+] allani": "",
  "p102: Dagdae: [+] Goodfood": "",
  "p104: battle?» [+] «Not": "",
  "p118: Gebatfoss, [+] etc.": "",
  "p118: the [+] battle.»": "",
  "p122: is [+] in": "",
  "p122: in [+] sooth.": "",
  "p124: «Oak [+] oftwo": "",
};

// ───────────────────────────── readings and assembly ─────────────────────────────

/** Rows "place|old|new" ("#" lines are notes; "\n" is a line break). Old must stand exactly once; every row must apply. */
function applyRows(name: string, table: string, get: (place: string) => { t: string; set: (t: string) => void } | undefined) {
  let n = 0;
  const failed: string[] = [];
  for (const row of table.split("\n")) {
    if (!row.trim() || row.startsWith("#")) continue;
    const [place, bad, good] = row.split("|").map((x) => x.replace(/\\n/g, "\n"));
    if (good === undefined) throw new Error(`${name}: bad row ${row}`);
    const x = get(place);
    if (!x) {
      failed.push(`${name}: no place ${place}`);
      continue;
    }
    const at = x.t.indexOf(bad);
    if (at < 0 || x.t.indexOf(bad, at + 1) >= 0) {
      failed.push(`${name} ${place}: "${bad}" ${at < 0 ? "not found" : "found twice"}`);
      continue;
    }
    x.set(x.t.slice(0, at) + good + x.t.slice(at + bad.length));
    n++;
  }
  if (failed.length) throw new Error(`${failed.length} rows did not apply:\n${failed.join("\n")}`);
  console.log(`${name}: ${n} rows applied`);
}

/** Lines → paragraphs: "¶ " starts one, "/ " starts a line of verse within one, a broken word is joined again. */
function paragraphs(name: string, pages: Page[], join: (a: string, b: string) => string) {
  const paras: string[] = [];
  for (const line of pages.flatMap((p) => p.t.split("\n")).filter((l) => l.trim())) {
    if (line.startsWith("¶ ")) {
      paras.push(line.slice(2));
      continue;
    }
    if (!paras.length) throw new Error(`${name}: text before the first paragraph: ${line}`);
    const at = paras.length - 1;
    if (line.startsWith("/ ")) paras[at] += `\n${line.slice(2)}`;
    else {
      const m = /([A-Za-zÀ-ÿ]+)-$/.exec(paras[at]);
      const n = /^([a-zà-ÿ]+)/.exec(line);
      if (m && n) paras[at] = paras[at].slice(0, -m[0].length) + join(m[1], n[1]) + line.slice(n[1].length);
      else paras[at] += /—$/.test(paras[at]) ? line : ` ${line}`;
    }
  }
  return paras;
}

/** Paragraphs → sections by their printed number; an unnumbered paragraph belongs to the section before it. */
function sections(name: string, paras: string[], expect: number, title: string) {
  const out: { n: number; t: string }[] = [];
  const letters = (t: string) => t.replace(/[^A-Za-z]/g, "").toLowerCase();
  // the manuscript's title, printed above § 1, is the first chapter's head
  if (title && letters(paras[0]) === letters(title)) paras = paras.slice(1);
  for (const p of paras) {
    const m = /^(\d+)\. /.exec(p);
    if (m) {
      if (+m[1] !== out.length + 1) throw new Error(`${name}: § ${m[1]} after § ${out.length}: ${p.slice(0, 80)}`);
      out.push({ n: +m[1], t: p.slice(m[0].length) });
    } else if (out.length) out[out.length - 1].t += `\n${p}`;
    else throw new Error(`${name}: a paragraph before § 1: ${p.slice(0, 80)}`);
  }
  if (out.length !== expect) throw new Error(`${name}: ${out.length} sections, expected ${expect}`);
  return out;
}

/**
 * Stokes' sections whose « » the print itself leaves unbalanced (each read on the page image): §§ 21 (Elotha's words),
 * 29 (the Mac Óc's counsel), 39 (Corpre's satire), 81 ("It is thou art the Dagdae"), 102, 106 and 145 (Lugh's and
 * Loch's questions) open a speech that is never closed; § 91 closes the old man's words twice; § 108 opens Lugh's
 * question again inside the bracket.
 */
export const ODD_GUILLEMETS = [21, 29, 39, 81, 91, 102, 106, 108, 145];

/** The hard checks every verse must pass before it is written. */
export function check(where: string, t: string, guillemets: boolean, oddOk = false) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (/[“”‘’]/.test(t)) throw new Error(`${where}: curly quotation marks: ${t.slice(0, 120)}`);
  if (!guillemets && /[«»"]/.test(t)) throw new Error(`${where}: a double quotation mark: ${t.slice(0, 120)}`);
  if (/_|=|\{|\}|<|>|&[a-z]+;|\^|¶|\\|•|■|[¢@®°|~$%#*†‡/]|å/.test(t.replace(" = «", " «"))) throw new Error(`${where}: markup or an OCR mark left: ${t.slice(0, 160)}`);
  for (const [a, b] of [["[", "]"], ["(", ")"], ["«", "»"]])
    if ((t.split(a).length !== t.split(b).length) !== (a === "«" && oddOk)) throw new Error(`${where}: ${oddOk ? "listed as unbalanced in the print, but balanced" : "unbalanced"} ${a}${b}: ${t.slice(0, 200)}`);
  if (/[A-Za-zÀ-ÿ][,;:.!?'\])»]?\d|\d[A-Za-z]/.test(t)) throw new Error(`${where}: a figure stuck to a word (a note mark?): ${t.slice(0, 160)}`);
  if (/(?:^|\s)\d{1,4}(?=[\s,.;:]|$)/.test(t)) throw new Error(`${where}: a lone figure: ${t.slice(0, 160)}`);
  if (/ {2}|^\s|\s$| [,;:!?]| \.(?!\.)|\n\n| \n|\n /.test(t.replace(/(?:\. ){3,}\./g, "."))) throw new Error(`${where}: spacing: ${JSON.stringify(t.slice(0, 160))}`);
  if (/(^|\s)'(?=\s|$)/.test(t)) throw new Error(`${where}: a quotation mark standing alone: ${t.slice(0, 160)}`);
  if (/[a-z]\. [a-z]|\w- \w|\?;|[a-z][A-Z]/.test(t.replace(/\bi\. e\./g, "").replace(/\b(?:i\.e|e\.g|viz|sc|lit)\. [a-z]/g, ""))) throw new Error(`${where}: a stray mark: ${t.slice(0, 160)}`);
}

/**
 * Meyer's single quotation marks, along the whole poem: a speech of many quatrains opens each quatrain again and
 * closes only after the last one. Apostrophes ('Twas, 'tis, Bran's) are not marks.
 */
export function checkRunningQuotes(name: string, secs: { n: number; t: string }[]) {
  let depth = 0;
  for (const s of secs) {
    let q = s.t.replace(/(?<!\p{L})'(?=(?:Tis|Twas|tis|twas)\b)/gu, "").replace(/(?<=\p{L})'(?=\p{L})/gu, "").replace(/(?<=s)'(?= )/g, "");
    // a quatrain that opens a speech already open
    if (depth === 1 && q.startsWith("'")) q = q.slice(1);
    for (const m of q.matchAll(/'/g)) {
      const prev = m.index ? q[m.index - 1] : " ";
      depth += /[\s(—]/.test(prev) ? 1 : -1;
      if (depth < 0 || depth > 1) throw new Error(`${name} § ${s.n}: unbalanced quotation marks: ${s.t.slice(0, 200)}`);
    }
  }
  if (depth) throw new Error(`${name}: a speech is never closed`);
}

async function writeChapterWithHead(b: Book, chapter: number, verses: Verse[], title: string, head?: string) {
  const data = chapterSchema.parse({ work: b.work, version: b.version, book: b.book, chapter, verses, title, ...(head ? { head } : {}) });
  const dir = path.join(ROOT, "data", "texts", b.work, b.version, b.book);
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    path.join(dir, `${chapter}.json`),
    `{"work":"${b.work}","version":"${b.version}","book":"${b.book}","chapter":${chapter},"title":${JSON.stringify(data.title)}${data.head ? `,"head":${JSON.stringify(data.head)}` : ""},"verses":[\n${data.verses.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`,
  );
}

async function run(b: Book) {
  const tpages = basePages(b);
  const { gaps, wits } = await doubts(b, tpages);
  const pages: Page[] = tpages.map((p) => ({ page: p.page, t: render(p) }));
  writeFileSync(path.join(RAW, `${b.name}-base.txt`), pages.map((p) => `### ${p.page}\n${p.t}`).join("\n") + "\n");
  const byPage = new Map(pages.map((p) => [String(p.page), p]));
  applyRows(b.name, readData(`${b.name}.read`), (place) => {
    const p = byPage.get(place);
    return p && { t: p.t, set: (t: string) => (p.t = t) };
  });
  writeFileSync(path.join(RAW, `${b.name}-read.txt`), pages.map((p) => `### ${p.page}\n${p.t}`).join("\n") + "\n");
  const unread = gaps.filter((g) => !(g in GAPS_READ));
  for (const g of unread) console.log(`  gap not yet read: ${g}`);
  const join = hyphenRule(pages.map((p) => p.t).join("\n"), wits, await englishVocab());
  const secs = sections(b.name, paragraphs(b.name, pages, join), b.sections, b.title);
  if (b.name === "moytura") {
    const bySec = new Map(secs.map((s) => [String(s.n), s]));
    applyRows(`${b.name} errata`, readData("moytura.errata"), (place) => {
      const s = bySec.get(place);
      return s && { t: s.t, set: (t: string) => (s.t = t) };
    });
  }
  writeFileSync(path.join(RAW, `${b.name}-text.tsv`), secs.map((s) => `${s.n}\t${s.t.replace(/\n/g, " / ")}`).join("\n") + "\n");
  for (const s of secs) check(`${b.name} § ${s.n}`, s.t, b.name === "moytura", b.name === "moytura" && ODD_GUILLEMETS.includes(s.n));
  if (b.name === "bran") checkRunningQuotes(b.name, secs);
  if (unread.length) throw new Error(`${b.name}: ${unread.length} lost-word flags not read yet`);
  if (!b.chapters.length) throw new Error(`${b.name}: chapters not set yet`);
  await resetVersion(b.work, b.version);
  for (const [i, [first, title]] of b.chapters.entries()) {
    const last = (b.chapters[i + 1]?.[0] ?? b.sections + 1) - 1;
    const verses = secs.filter((s) => s.n >= first && s.n <= last).map((s) => ({ v: String(s.n), t: s.t }));
    await writeChapterWithHead(b, i + 1, verses, title, i === 0 ? b.title : undefined);
  }
  const words = secs.reduce((n, s) => n + s.t.split(/\s+/).length, 0);
  console.log(`${b.work}/${b.version}: ${b.chapters.length} chapters, ${secs.length} sections, ${words} words`);
}

// (run only as a script: scripts/test-irish-myths.mts imports the checks)
if (/import-irish-myths\.ts$/.test(process.argv[1] ?? ""))
  (async () => {
    const only = process.argv[2];
    for (const b of BOOKS) if (!only || only === b.name) await run(b);
  })().catch((e) => {
    console.error(e.message ?? e);
    process.exit(1);
  });
