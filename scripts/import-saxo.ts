/**
 * Saxo Grammaticus, The First Nine Books of the Danish History, translated by Oliver Elton, with some considerations on
 * Saxo's sources, historical methods, and folk-lore by Frederick York Powell (London: David Nutt, 1894), public domain
 * (Elton died 1945, York Powell 1904; published before 1931). For the Pre-Christian Europe shelf (religion "european",
 * collection "danish").
 *
 *   npx tsx scripts/import-saxo.ts            (writes the chapters; lists in data/raw/saxo/)
 *
 * Taken: Saxo's own Preface and his Books 1-9, Elton's English (pp. 1-390). Left out: York Powell's long
 * Introduction, the footnotes, the Appendixes and the Index, and the bracketed page numbers of Müller's Latin
 * edition printed in the margin.
 *
 * How the text is made, the house way for scans (see the digitise-and-proofread notes):
 *  - base: archive.org's OCR (djvu.xml, with word boxes) of Cornell's scan of the 1894 printing, cu31924089406593.
 *    The box heights and gaps take off the running heads, the footnotes (set in smaller type, closer, after a gap)
 *    with the printer's signature marks, and the margin's [page] numbers; a line set in from the margin starts a
 *    paragraph. What was cut from each page is printed to data/raw/saxo/cuts.txt.
 *  - witnesses: archive.org's OCR of three more scans of the same 1894 printing (firstninebooksof00saxouoft,
 *    firstninebooksd00powegoog, and firstninebookso00saxo, which lacks pp. 32-84), each weighing 1, and Project
 *    Gutenberg's e-text #1150 (Douglas B. Killings, from the 1905 Norroena Society reprint of the same translation),
 *    weighing 0.5 (another printing: it breaks ties only). Each word is settled by their vote (scripts/lib/ocr-settle.ts);
 *    what the vote leaves open is listed in data/raw/saxo/doubts.txt.
 *  - readings: places read on the page images (https://archive.org/details/cu31924089406593) are rows in
 *    scripts/data/saxo/read.txt ("book:paragraph|as the vote left it|as printed"); each must match exactly once.
 *    The print's own slips are kept as printed and listed in LICENSES.md.
 *  - paragraphs: the four scans' indents vote, checked against the Gutenberg text's paragraphs (data/raw/saxo/paras.txt
 *    lists where they differ at the start of a printed line; PARA_READ answers each one from the page image;
 *    PARA_FORCE adds a break both miss).
 *  - whole-text check: every run of 5 or more of the Gutenberg text's words that the import lacks, and every run of 5
 *    or more of ours that Gutenberg lacks, is listed in data/raw/saxo/runs.txt and must be answered in RUNS_READ.
 *  - the vote's dictionary rules (a rare word yields to a common one) are undone where the readings favour the base's
 *    letters (names: "Hother" read as "Mother"), listed in reverted.txt; a line the base lost and two other scans have
 *    alike is put back (lost.txt); a word broken at a line's end and kept twice ("Halfdan, dan,") is closed (doubled.txt).
 *  - Elton's own Additions and Corrections (the leaf after the Index) are rows in scripts/data/saxo/errata.txt
 *    ("page|as printed|as corrected"; a page range changes every occurrence there).
 *  - hard checks before writing (check()): no figures stuck to words, no margin page numbers, no OCR marks, brackets
 *    balanced, spacing; Elton's double quotation marks balanced along each book (quoteErrors(): a speech of several
 *    paragraphs reopens each one). Tested with planted mistakes in scripts/test-saxo.mts.
 *
 * Books: the Preface, then Books 1-9 (book ids saxo-preface, saxo-1 ... saxo-9). Verse = Elton's paragraph, numbered
 * from 1 in each chapter. Elton divides the books no further: the chapters, and their titles, are ours, at the turns of
 * the story (mostly a new king's reign), listed in CHAPTERS.
 * → data/texts/saxo/elton/<book>/<n>.json
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { alignTokens, englishVocab, keyOf, lev } from "./lib/ocr-merge";
import { djvuLines, fill, hyphenRule, quotes, settle, type DLine, type Witness } from "./lib/ocr-settle";
import { cached, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

const WORK = "saxo";
const VERSION = "elton";
const RAW = path.join(ROOT, "data", "raw", WORK);
const DATA = path.join(ROOT, "scripts", "data", WORK);
const BASE = "cu31924089406593";
const SCANS = [BASE, "firstninebooksof00saxouoft", "firstninebooksd00powegoog", "firstninebookso00saxo"];
const PG = "https://www.gutenberg.org/cache/epub/1150/pg1150.txt";
/** The printed pages taken: the Preface starts on p. 1, Book Nine ends on p. 390. */
const FIRST_PAGE = 1;
const LAST_PAGE = 390;

export const BOOK_IDS = ["saxo-preface", "saxo-1", "saxo-2", "saxo-3", "saxo-4", "saxo-5", "saxo-6", "saxo-7", "saxo-8", "saxo-9"];
const BOOK_WORDS = ["PREFACE", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE"];

const xml = (id: string) => cached(WORK, `${id}_djvu.xml`, `https://archive.org/download/${id}/${id}_djvu.xml`);
const pageNumbers = async (id: string) => {
  const j = JSON.parse(await cached(WORK, `${id}_page_numbers.json`, `https://archive.org/download/${id}/${id}_page_numbers.json`)) as { pages: { leafNum: number; pageNumber: string }[] };
  // djvu.xml's objects are the scan's leaves in order; page_numbers lists the same leaves
  return j.pages.map((p) => (/^\d+$/.test(p.pageNumber) ? +p.pageNumber : 0));
};

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

type Line = { page: number; leaf: number; x: number; top: number; words: string[]; para: boolean; book: number; heading?: boolean };

/** The heading of a book ("BOOK ONE.", "PREFACE."): the book's index, or -1. */
function headingOf(t: string): number {
  const s = t.trim();
  if (s.length > 20) return -1;
  if (/^PREFACE\W*$/.test(s)) return 0;
  // (the OCR's slips: "BOOK FOUE.", "BOOK TWO.i" with the note figure)
  const m = /^BOOK\s+([A-Z]{3,6})\W*[a-z\d]?\W*$/.exec(s);
  if (!m) return -1;
  const k = BOOK_WORDS.findIndex((w, i) => i > 0 && lev(w, m[1], 1) <= 1);
  return k;
}
const isEnd = (t: string) => /^END OF BOOK/i.test(t.trim());
/** A running head: "SAXO GRAMMATICUS.", "BOOK ONE. 17", "18 SAXO GRAMMATICUS.", "PREFACE. 3". */
const isHead = (t: string) => /GRAM|SAXO|^\W*\d*\W*(BOOK [A-Z]+|PREFACE)\.?\W*\d*\W*$/i.test(t) && t.length < 40;

/**
 * One scan's text lines, page by page: running head off, footnotes and signature marks off (they follow a gap wider
 * than the text's line pitch), margin numbers off (words standing outside the text's measure).
 */
function readScan(id: string, pages: DLine[][], nums: number[], inText: (t: string) => boolean, cuts?: string[]): Line[] {
  // the text's line pitch: the commonest gap between lines on the book's pages
  const bins = new Map<number, number>();
  pages.forEach((ls, leaf) => {
    if (nums[leaf] < FIRST_PAGE || nums[leaf] > LAST_PAGE) return;
    const s = [...ls].sort((a, b) => a.top - b.top);
    for (let i = 1; i < s.length; i++) {
      const g = Math.round((s[i].top - s[i - 1].top) / 2) * 2;
      if (g > 30) bins.set(g, (bins.get(g) ?? 0) + 1);
    }
  });
  const pitch = [...bins].sort((a, b) => b[1] - a[1])[0][0];
  const out: Line[] = [];
  let book = -1;
  let ended = false;
  // (pp. 1-2 carry no printed number: the leaves before p. 3)
  const leaf3 = nums.indexOf(3);
  const pageOf = (leaf: number) => (nums[leaf] ? nums[leaf] : leaf === leaf3 - 1 ? 2 : leaf === leaf3 - 2 ? 1 : 0);
  for (const [leaf, ls0] of pages.entries()) {
    const page = pageOf(leaf);
    if (page < FIRST_PAGE || page > LAST_PAGE) continue;
    const ls = [...ls0].sort((a, b) => a.top - b.top);
    if (!ls.length) continue;
    // the running head, a page number set apart, specks above them
    let k = 0;
    const isNew = (t: string) => headingOf(t) > book || (headingOf(t) === 0 && book < 0);
    // (a head the OCR garbled, "142 SaXO feRAMMAtlCtS.", "fiooit HVE. 159": a short line above a gap wider than the text's)
    const headLike = (i: number) => isHead(ls[i].t) || (ls[i].t.length <= 32 && ls[i].t.split(" ").length <= 5 && i + 1 < ls.length && ls[i + 1].top - ls[i].top > pitch * 1.3);
    while (k < ls.length && k < 3 && !isNew(ls[k].t) && (headLike(k) || /^\W*\d*\W*$/.test(ls[k].t) || ls[k].t.replace(/[^A-Za-z]/g, "").length < 2)) k++;
    // the text's measure on this page: the median left edge and right edge of its full lines
    const full = ls.slice(k).filter((l) => l.boxes.length >= 6);
    const left = median(full.map((l) => Math.min(...l.boxes.map((b) => b[0]))));
    const right = median(full.map((l) => Math.max(...l.boxes.map((b) => b[2]))));
    const kept: Line[] = [];
    let cut = -1;
    for (let i = k; i < ls.length; i++) {
      const l = ls[i];
      const h = headingOf(l.t);
      if (h >= 0 && isNew(l.t)) {
        book = h;
        ended = false;
        kept.push({ page, leaf, x: l.x, top: l.top, words: [], para: true, book, heading: true });
        continue;
      }
      if (isEnd(l.t)) {
        ended = true;
        kept.push({ page, leaf, x: l.x, top: l.top, words: [], para: false, book, heading: true });
        continue;
      }
      const prev = ls[i - 1];
      const afterHeading = kept.length && kept[kept.length - 1].heading;
      // the notes: after a gap wider than the text's, in smaller type (or only a signature mark, "C", "L2", is left)
      if (i > k && !afterHeading && !isEnd(l.t) && headingOf(l.t) < 0 && l.top - prev.top > pitch * 1.12) {
        const hs = (xs: DLine[]) => median(xs.filter((x) => /[a-z]{3}/.test(x.t)).map((x) => x.h));
        const rest = ls.slice(i);
        const above = hs(ls.slice(k, i));
        const gaps = rest.slice(1, 6).map((x, j) => x.top - rest[j].top);
        // (a note opens with its figure, "1 This sentence", "I Gorm's dream", or a lemma, "^ Be not moved]")
        const lemma = /^(?:\d{1,2}|[\^*'■•Il-]{1,2})?\s?[A-Z][^\][]{0,60}\]/.test(rest[0].t) || /^(?:\d{1,2}|[Il^*'■])\s+[A-Z]/.test(rest[0].t);
        // (but not verse or a quotation set apart, closer, in the text: Gutenberg's e-text has those words, never the notes)
        const body = rest.filter((x) => x.t.split(" ").length >= 3).slice(0, 2);
        if (!lemma && body.length && body.every((x) => inText(x.t))) {
          // (the text goes on)
        } else if (rest.every((x) => x.t.replace(/\s/g, "").length <= 5) || !above || (hs(rest.slice(0, 3)) < above * 0.9 && !/^[a-z]/.test(rest[0].t)) || (gaps.length >= 2 && median(gaps) < pitch * 0.92) || lemma) {
          cut = i;
          break;
        }
      }
      if (ended) continue;
      if (book < 0) continue;
      // words outside the measure: the margin's [page] numbers and stray marks
      const words: string[] = [];
      const boxes: number[][] = [];
      l.t.split(" ").forEach((w, j) => {
        const b = l.boxes[j];
        if (b && (b[0] > right + 12 || b[2] < left - 12) && !/[A-Za-z][a-z]{2}/.test(w)) return;
        words.push(w);
        boxes.push(b);
      });
      // (a number taken off the start: the line starts at the next word)
      const first = boxes[stripMargin(words)];
      if (!words.length) continue;
      kept.push({ page, leaf, x: first ? first[0] : l.x, top: l.top, words, para: false, book });
    }
    // paragraphs: a line set in from the margin (by about two ems), unless the line before ended in a broken word
    const body = kept.filter((l) => !l.heading);
    body.forEach((l, i) => {
      // (the margin: the lower fifth of the left edges near the line, as a dialogue page indents every other line)
      const near = body.slice(Math.max(0, i - 6), i + 7).map((x) => x.x).sort((a, c) => a - c);
      const indent = l.x - near[Math.floor((near.length - 1) * 0.2)];
      const prevBroken = i > 0 && /[A-Za-z]-$/.test(body[i - 1].words[body[i - 1].words.length - 1]);
      if (indent > pitch * 0.55 && indent < pitch * 1.6 && !prevBroken) l.para = true;
    });
    kept.forEach((l, i) => {
      if (i > 0 && kept[i - 1].heading && !l.heading && !isEnd(kept[i - 1].words.join(" "))) l.para = true;
    });
    if (process.env.PAGE && process.env.PAGE.split(",").includes(String(page)) && id === BASE) for (const l of kept) console.log(`p${page} ${l.heading ? "H" : l.para ? "¶" : " "} ${l.book} ${l.x} ${l.top} ${l.words.join(" ")}`);
    out.push(...kept.filter((l) => !l.heading));
    if (cuts) {
      const last = kept.filter((l) => !l.heading).at(-1);
      cuts.push(`p${page} (leaf ${leaf}): last kept: ${last?.words.join(" ") ?? "(none)"}\n    first cut: ${cut >= 0 ? ls[cut].t : "(none)"} (${cut >= 0 ? ls.length - cut : 0} lines)`);
    }
  }
  return out;
}

/**
 * Müller's page numbers in the margin, read inside the measure or split by the OCR ("[lo]", "[i2i]", "[306I", ".L30iJ",
 * "[ 1 40]"): taken off the start or end of a line. Returns how many words were taken off the start.
 */
export function stripMargin(words: string[]) {
  const isNum = (c: string) => {
    const t = c.replace(/\s/g, "");
    if (!/^[\[(.]?[\dIlioOSsjJL|]{1,4}[\])IJ|]?$/.test(t)) return false;
    return (/[\[\]]/.test(t) && /\d/.test(t)) || /^\[[\dIlioOSsjJL|]{1,4}\]$/.test(t);
  };
  let start = 0;
  for (const end of [true, false])
    for (let n = 3; n >= 1; n--) {
      if (words.length < n) continue;
      const part = end ? words.slice(-n) : words.slice(0, n);
      if (isNum(part.join(" "))) {
        words.splice(end ? words.length - n : 0, n);
        if (!end) start = n;
        break;
      }
    }
  return start;
}

/** A word's own marks mended: straight quotation marks, a note figure stuck to a word ("discretion1", "Dudo,2"). */
const mend = (w: string) =>
  w
    .replace(/[‘’`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/(?<=[A-Za-z][.,;:!?'")\]]?)(?:\d{1,2}|[\^*†‡§]+)(?=[.,;:!?'")\]]*$)/, "")
    // ("SKIOLD": a name in capitals, as Gutenberg's e-text sets the kings' names)
    .replace(/^([("'[]*)([A-Z])([A-Z]+)(?=[^A-Za-z]*$)/, (m, a: string, b: string, c: string) => (/^[IVXLC]+$/.test(b + c) ? m : a + b + c.toLowerCase()));

/** Lines → words, broken words joined across lines (and pages), each word with its page, paragraph start and book. */
function lineWords(lines: Line[], join: (a: string, b: string) => string) {
  type Wd = { w: string; page: number; leaf: number; top: number; para: boolean; book: number; lineStart: boolean };
  const W: Wd[] = [];
  let carry: Wd | null = null;
  for (const l of lines) {
    const ws = l.words.join(" ").replace(/([A-Za-z]) ?- (?=[a-z])/g, "$1-").replace(/ +([-‐¬])$/, "-").replace(/—(?=\S)/g, "— ").replace(/(?<=\S)—/g, " —").split(/\s+/).filter(Boolean);
    ws.forEach((w0, j) => {
      let w = mend(w0);
      let para = l.para && j === 0;
      if (carry) {
        if (/^[a-z]/.test(w) && j === 0 && l.book === carry.book) {
          w = join(carry.w.replace(/[-‐¬]$/, ""), w);
          para = carry.para;
          W.push({ ...carry, w, para });
          carry = null;
          return;
        }
        W.push(carry);
        carry = null;
      }
      const x = { w, page: l.page, leaf: l.leaf, top: l.top, para, book: l.book, lineStart: j === 0 };
      if (j === ws.length - 1 && /[A-Za-z][-‐¬]$/.test(w)) carry = x;
      else W.push(x);
    });
  }
  if (carry) W.push(carry);
  // a lone stop or mark goes with the word before it; a lone opening mark with the word after it
  const out: typeof W = [];
  for (let i = 0; i < W.length; i++) {
    const x = W[i];
    if (/^["'(\[]+$/.test(x.w) && i + 1 < W.length && W[i + 1].book === x.book) {
      W[i + 1] = { ...W[i + 1], w: x.w + W[i + 1].w, para: W[i + 1].para || x.para, lineStart: W[i + 1].lineStart || x.lineStart, top: x.top };
      continue;
    }
    if (keyOf(x.w) === "" && !/\d/.test(x.w) && x.w !== "—" && out.length && !x.para && out[out.length - 1].book === x.book) {
      out[out.length - 1] = { ...out[out.length - 1], w: out[out.length - 1].w + x.w };
      continue;
    }
    out.push(x);
  }
  return out;
}

/** Gutenberg #1150: the Preface and Books One-Nine, its endnotes and their marks off, "--" as a dash. */
async function gutenberg() {
  const t = (await cached(WORK, "pg1150.txt", PG)).replace(/\r/g, "");
  const start = t.indexOf("\nPREFACE.\n", t.indexOf("THE DANISH HISTORY OF SAXO GRAMMATICUS."));
  const end = t.indexOf("*** END OF THE PROJECT GUTENBERG");
  if (start < 0 || end < 0) throw new Error("Gutenberg #1150: Preface or end not found");
  const body = t
    .slice(start, end)
    .split(/\n\s*ENDNOTES:\n(?:[ \t]+.*\n|\n)*/)
    .join("\n\n")
    .replace(/\s*\(\d{1,2}\)/g, "")
    .replace(/--/g, "—");
  const paras = body.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter((p) => p && !/^(PREFACE|BOOK [A-Z]+)\.?$/.test(p));
  const words: string[] = [];
  const paraStart: boolean[] = [];
  for (const p of paras)
    p.replace(/—/g, " — ")
      .split(/\s+/)
      .filter(Boolean)
      .forEach((w, j) => {
        words.push(mend(w));
        paraStart.push(j === 0);
      });
  // (a lone dash is a mark, not a word, for the vote)
  const W: string[] = [];
  const P: boolean[] = [];
  words.forEach((w, i) => {
    if (w === "—" && W.length) W[W.length - 1] += "—";
    else {
      W.push(w);
      P.push(paraStart[i]);
    }
  });
  return { words: W, paraStart: P, text: body };
}

// ───────────────────────────── what the page images say ─────────────────────────────

/**
 * Where our paragraphs and Gutenberg's differ, read on the page image: "p<page>: <first words>" → true if the print
 * starts a paragraph there.
 */
const PARA_READ: Record<string, boolean> = {
  // (read on the page images, Dec 28; the rest of the differences are Gutenberg's own breaks inside a printed line)
  "p38: Then Hadding turned back and": true,
  "p48: Thus the Ruthenians were conquered,": true,
  "p63: Rolf, the son of Urse,": false,
  "p142: Fortune shielded the old father": false,
  'p171: So Gotwar began thus: "Quando': true,
  "p171: Erik rej oined: ''Ut ouivis": true,
  "p171: Motus quippe suos nam labor": false,
  "p171: Vulva capit, quid ad haec": false,
  "p179: Brak. Then he turned to": false,
  "p190: Afterwards Roller received his realm": false,
  "p206: when the king found their": false,
  "p217: many men of deeper understanding": false,
  "p217: He was received by the": false,
  "p242: As this man departed, another": false,
  "p243: While she also was departing,": false,
  "p270: Some years passed, and he": false,
  "p273: After this a battle was": true,
  "p304: Now the maiden was wont": false,
  "p348: Gudmund, stubborn to his purpose,": false,
  "p349: Here Thorkill again warned the": false,
  "p367: Ladgerda, who had a matchless": false,
  // (the Latin flyting is set as verse, each speech apart)
  'p171: "Quando tuam limas admiasa cote': true,
  "p171: ''Ut ouivis natura pilos in": true,
  'p219: "While Hythin sweeps over the': false,
  'p272: "Wouldst thou rather hearken to': true,
  "p278: 'This man is not prized": true,
};
/** Paragraph breaks that the indents and Gutenberg both miss, read on the page image ("p<page>: <first words>"). */
const PARA_FORCE: string[] = ['p254: "It had been fitter for'];
/** Runs of 5+ words in one text and not the other (data/raw/saxo/runs.txt), each answered on the page image. */
const RUNS_READ: Record<string, string> = {
  // the print has these (the 1905 reprint, which Gutenberg follows, rewords or leaves them out)
  "ours: [Follows the strain magically uttered:]": "printed, p. 27 (Elton's bracketed heading, from the Ed. Pr.)",
  "ours: You have me to thank for the recovery of the blessings of freedom, for release from the power of him who vexed you, for relief from the oppressor's yoke, for shaking off the sway of the murderer, for trampling the despot's sceptre under foot.": "printed, p. 121",
  "ours: Without more words he went home to visit": "printed, p. 179",
  "ours: filled with the mirth of": "printed, p. 215",
  "ours: Then, to revile the actor more at length, he composed a song after this manner... But the queen marvelled at the valour which she was powerless to enfeeble, and ended by admiring the man whom she had vainly courted with benefits.": "printed, p. 250 (Elton's dots: the song is lost)",
  "ours: [Concerning King Sigar, whence the town Syersted took its name.]": "printed, p. 274 (Elton's bracketed heading)",
  "ours: passed a great succession of": "printed, p. 389 (Gutenberg: 'having been blind for many years')",
  // Gutenberg's own: not in the 1894 print
  "Gutenberg: won Groa, Bess proceeded and": "1894: 'Going further, he learnt', p. 21",
  "Gutenberg: (a device practiced by Hadding and also by Frode),": "1894: a footnote, p. 160",
  "Gutenberg: (one of his men), to": "1894: not in the text, p. 179",
  "Gutenberg: (as he had done before in the district of Wik),": "1894: not in the text, p. 202",
  "Gutenberg: After Ragnar had thus triumphed": "1894: p. 366 starts 'The king scanned'",
  // Elton's own Additions and Corrections (applied by errata.txt): Gutenberg has them already
  "Gutenberg: tossing a goat's hide from one to the other": "errata, p. 349, replaces these words (Gutenberg keeps both readings)",
  "ours: not of the following of Ebb,": "printed, p. 330",
};
/** Paragraphs whose double quotation marks the print leaves open (a speech running on), read on the images. */
export const QUOTES_OPEN: string[] = [];

/** The chapters (ours): per book, the first words of each chapter's first paragraph, and its title. */
export const CHAPTERS: Record<string, [string, string][]> = {
  "saxo-preface": [
    ["Forasmuch as all other nations are", "To Absalon and Andrew"],
    ["And I would not have it forgotten", "Saxo's Sources: Runes and the Men of Iceland"],
    ["Wherefore, Waldemar, healthful Pri", "To King Waldemar"],
    ["The extremes, then, of this countr", "The Lands of the North"],
  ],
  "saxo-1": [
    ["Now Dan and Angul, with whom the s", "Dan, Angul, Humble and Lother"],
    ["Skiold, his son, inherited his nat", "Skiold"],
    ["Gram, chancing to hear that Groa,", "Gram, Groa and Bess"],
    ["Guthorm and Hadding, the sons of G", "Hadding and Hardgrep"],
    ["Hadding, thus bereft of his foster", "Hadding, Lysir and Odin"],
    ["Meanwhile Asmund, the son of Swipd", "Hadding's Wars with Asmund and Uffe"],
    ["Hadding chanced to hear that a cer", "Ragnhild and the Journey Under the Earth"],
    ["Meantime Uffe, who had a marvellou", "Uffe and Thuning"],
    ["Thus his enemy was now removed, an", "Hadding's Last Years and Death"],
  ],
  "saxo-2": [
    ["Hadding was succeeded by Frode, hi", "Frode and the Dragon's Hoard"],
    ["The money which the King found mad", "Frode's Wars in the East"],
    ["Meantime Thorhild, wife of Hunding", "Ragnar and Swanhwid"],
    ["Meantime one Ubbe, who had long si", "Ubbe"],
    ["Meantime the design occurred to Fr", "Frode's Campaign in Britain"],
    ["He left three sons, Halfdan,", "Halfdan, Ro and Helge"],
    ["He was succeeded by his son Rolf,", "Rolf and Biarke"],
    ["Meantime Skulda was stung with hum", "The Fall of Rolf: the Lay of Biarke"],
  ],
  "saxo-3": [
    ["After Hiartuar, Hother, whom I men", "Hother, Gewar and Nanna"],
    ["While this was passing in Halogala", "The War of Hother and Balder"],
    ["But Odin, though he was accounted", "Odin, Rinda and the Exile of Odin"],
    ["News came meantime that Gewar had", "Gewar Avenged; Hother and Boe; Rorik"],
    ["At this time Horwendil and Feng, w", "Horwendil, Feng and the Young Amleth"],
    ["Feng now suspected that his stepso", "Amleth in Britain"],
  ],
  "saxo-4": [
    ["Amleth, when he had accomplished t", "Amleth's Speech to the Jutes"],
    ["After these deeds in Denmark he eq", "Amleth, Hermutrude and the Second Journey to Britain"],
    ["Meanwhile Rorik had died, and Wigl", "The Death of Amleth"],
    ["Wermund, his son, succeeded him.", "Wermund and Uffe"],
    ["Uffe was succeeded by his son Dan,", "Dan, Hugleik, Frode, Dan and Fridleif"],
  ],
  "saxo-5": [
    ["After the death of Fridleif, his s", "Frode's Childhood and His Guardians"],
    ["When Gotar, the King of Norway, he", "Erik the Eloquent and Roller"],
    ["Grep. \"Fool, who art thou?", "Erik's Flyting with Grep"],
    ["The king consulted the opinion of", "Erik at Frode's Court"],
    ["So Gotwar began thus:", "The Flyting with Gotwar and Erik's Escape"],
    ["Then came tidings of an inroad of", "Frode's Wars and Laws"],
    ["Meanwhile Hedin, prince of a consi", "Hedin, Arngrim and the Wars of the North"],
    ["After the triumphs in Britain and", "The Peace of Frode and His Death"],
  ],
  "saxo-6": [
    ["After the death of Frode, the Dane", "Hiarn the Poet-King"],
    ["Now the Danes had long ago had fal", "Fridleif"],
    ["At the same time one Starkad, the", "Starkad: His Birth, Odin and Wikar"],
    ["Frode was succeeded by his son Ing", "King Ingild and Helga"],
    ["Now Ingild had two sisters, Helga", "Helga's Wedding: Starkad and the Nine Champions"],
    ["Ingild, on his return from hunting", "Starkad's Lay at Ingild's Feast"],
  ],
  "saxo-7": [
    ["We are told by historians of old,", "The Sons of Ingild; Harald and Halfdan"],
    ["After Frode was killed, Halfdan re", "Halfdan"],
    ["Siwald's daughter, Sigrid, was of", "Sigrid and Ottar"],
    ["[Concerning King Sigar, whence the", "Sigar: Hagbard and Signe"],
    ["Hakon, the son of Hamund, heard of", "Siwald's Revenge; Borgar and Gunnar"],
    ["At this period, Rothe, a Ruthenian", "Rothe, Gurid and Halfdan"],
    ["Harald, being of great beauty and", "Harald, Favoured of Odin"],
    ["At this time Ole, the son of Siwar", "Ole"],
  ],
  "saxo-8": [
    ["Starkad was the first to set in or", "The Battle of Bravalla"],
    ["Now the Danes made Omund, the son", "Omund and Rusla"],
    ["Meantime Starkad, who was now worn", "The Death of Starkad"],
    ["Now Omund, as I have heard, died m", "Siward, Jarmerik and Swanhild"],
    ["The next king was Siwald. His son", "Snio and the Famine"],
    ["Snio was succeeded by Biorn; and a", "Gorm and Thorkill's Voyages"],
    ["After the death of Gorm, Gotrik hi", "Gotrik and Karl the Great"],
  ],
  "saxo-9": [
    ["After Gotrik's death reigned his s", "Olaf, Hemming and Siward Ring"],
    ["He was succeeded on the throne by", "Ragnar, Ladgerda and Thora"],
    ["Now Ragnar had spent almost five y", "Ragnar's Wars and Death"],
    ["Thus Siward, by the sovereign vote", "Ragnar's Sons and Those After Them"],
    ["After this the throne was obtained", "Gorm, Thyra and the Death of Kanute"],
  ],
};

// ───────────────────────────── checks ─────────────────────────────

/** The hard checks every paragraph must pass before it is written. */
export function check(where: string, t: string) {
  const fail = (what: string, re: RegExp, s = t) => {
    const m = re.exec(s);
    if (m) throw new Error(`${where}: ${what}: …${s.slice(Math.max(0, m.index - 50), m.index + m[0].length + 50)}…`);
  };
  fail("control or stray character", /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/);
  fail("curly quotation marks", /[“”‘’]/);
  fail("markup or an OCR mark left", /_|=|\{|\}|<|>|&[a-z]+;|\^|¶|\\|•|■|[¢@®°|~$%#*†‡/]|«|»/);
  for (const [a, b] of [["[", "]"], ["(", ")"]]) if (t.split(a).length !== t.split(b).length) throw new Error(`${where}: unbalanced ${a}${b}: ${t.slice(0, 200)}`);
  fail("a figure stuck to a word (a note mark?)", /[A-Za-z][,;:.!?'"\])]?\d|\d[A-Za-z]/, t.replace(/\b\d+(?:st|nd|rd|th)\b/g, ""));
  fail("a margin page number left", /\[\s*\d+\s*\]/);
  fail("spacing", / {2}|^\s|\s$| [,;:!?]| \.(?!\.)|\n/);
  fail("a quotation mark standing alone", /(^|\s)['"](?=\s|$)/);
  fail("a stray mark", /[a-z]\. [a-z]|\w- \w|\?;|[a-z][A-Z]/, t.replace(/\b(?:i\.e|e\.g|viz|sc|cf)\. [a-z]/g, ""));
}

/**
 * Elton's double quotation marks along a book: a speech of several paragraphs opens each of them again and closes only
 * after the last one, as English printing does. A mark opens after a space, a bracket or a dash, else it closes.
 * `open`: paragraphs ("book:paragraph") the print leaves open with no paragraph after that reopens (read on the images).
 */
export function quoteErrors(name: string, paras: string[], open: string[] = []): string[] {
  const errors: string[] = [];
  let depth = 0;
  paras.forEach((p0, k) => {
    let p = p0;
    if (depth === 1) {
      if (p.startsWith('"')) p = p.slice(1);
      else {
        errors.push(`${name} ¶${k + 1}: a speech left open in ¶${k} is not reopened: ${p.slice(0, 120)}`);
        depth = 0;
      }
    }
    for (const m of p.matchAll(/"/g)) {
      const prev = m.index ? p[m.index - 1] : " ";
      depth += /[\s(\[—]/.test(prev) ? 1 : -1;
      if (depth < 0 || depth > 1) {
        errors.push(`${name} ¶${k + 1}: unbalanced quotation marks: ${p0.slice(0, 200)}`);
        depth = 0;
        return;
      }
    }
    if (depth === 1 && open.includes(`${name}:${k + 1}`)) depth = 0;
  });
  if (depth) errors.push(`${name}: a speech is never closed`);
  return errors;
}
export function checkRunningQuotes(name: string, paras: string[], open: string[] = []) {
  const e = quoteErrors(name, paras, open);
  if (e.length) throw new Error(e[0]);
}

/** A paragraph's spacing as a transcription sets it: no space before a stop, dashes closed up, quotation marks by order. */
export function tidy(t: string) {
  return quotes(t)
    .replace(/ ?— ?/g, "—")
    .replace(/ +([,;:!?])/g, "$1")
    .replace(/ \.(?!\.)/g, ".")
    .replace(/\s+/g, " ")
    .trim();
}

// ───────────────────────────── the import ─────────────────────────────

async function main() {
  mkdirSync(RAW, { recursive: true });
  const vocab = await englishVocab();
  const pg = await gutenberg();
  // a line of the scan is in the e-text when a quarter of its three-word runs are (OCR slips spoil the rest)
  const tri = new Set<string>();
  const pk = pg.words.map(keyOf);
  for (let i = 0; i + 2 < pk.length; i++) tri.add(`${pk[i]} ${pk[i + 1]} ${pk[i + 2]}`);
  const inText = (t: string) => {
    const k = t.split(" ").map((w) => keyOf(mend(w))).filter(Boolean);
    let n = 0;
    for (let i = 0; i + 2 < k.length; i++) if (tri.has(`${k[i]} ${k[i + 1]} ${k[i + 2]}`)) n++;
    return k.length >= 3 && n >= (k.length - 2) / 4;
  };
  const scans = await Promise.all(
    SCANS.map(async (id) => {
      const cuts: string[] = [];
      const pages = djvuLines(await xml(id));
      const nums = await pageNumbers(id);
      if (pages.length !== nums.length) throw new Error(`${id}: ${pages.length} leaves in djvu.xml, ${nums.length} in page_numbers.json`);
      const lines = readScan(id, pages, nums, inText, id === BASE ? cuts : undefined);
      if (id === BASE) writeFileSync(path.join(RAW, "cuts.txt"), cuts.join("\n") + "\n");
      return { id, lines };
    }),
  );
  const text = (ls: Line[]) => ls.map((l) => l.words.join(" ")).join("\n");
  const join = hyphenRule(text(scans[0].lines), [pg.text, ...scans.slice(1).map((s) => text(s.lines))], vocab);
  const per = scans.map((s) => lineWords(s.lines, join));
  const B = per[0];
  for (let b = 0; b < BOOK_IDS.length; b++) if (!B.some((x) => x.book === b)) throw new Error(`base: no words in ${BOOK_IDS[b]}`);
  const witnesses: Witness[] = [...per.slice(1).map((ws, k) => ({ name: SCANS[k + 1], words: ws.map((x) => x.w) })), { name: "Gutenberg #1150", words: pg.words, weight: 0.5 }];
  const r = settle(
    B.map((x) => x.w),
    B.map((x) => x.page),
    witnesses,
    vocab,
  );
  console.log(`base ${B.length} words; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  const around = (i: number) => B.slice(Math.max(0, i - 5), i + 6).map((y, k) => (k === Math.min(5, i) ? `[${y.w}]` : y.w)).join(" ");
  // a line the base's OCR lost (it skips lines on some warped pages): 5 to 25 words that two other scans both have,
  // alike, between two words of one base page, are put back (listed in lost.txt, each checked on the page image)
  const lost: string[] = [];
  const maps = per.slice(1).map((ws) => fill(alignTokens(B.map((x) => keyOf(x.w)), ws.map((x) => keyOf(x.w)))));
  const pmap = fill(alignTokens(B.map((x) => keyOf(x.w)), pg.words.map(keyOf)));
  const pgWords = new Set(pg.words.map(keyOf));
  // The vote's dictionary rules (a rare word yields to a common one a letter or two away) suit plain prose, not a
  // book of names: "Hother" became "Mother", "Swerting" "Swelling", "dowered" "covered". Where the readings
  // themselves (the scans 1 each, Gutenberg 0.5) favour the base's letters, the base's word is kept (reverted.txt).
  {
    const reverted: string[] = [];
    B.forEach((x, i) => {
      const o = r.out[i];
      const j = i === 0 ? o.findIndex((t) => t !== '"') : 0;
      if (j < 0 || !o[j] || o[j] === '"') return;
      const k0 = keyOf(x.w);
      if (!k0 || keyOf(o[j]) === k0) return;
      const tally = new Map<string, number>([[k0, 1]]);
      maps.forEach((m, k) => m[i] >= 0 && tally.set(keyOf(per[k + 1][m[i]].w), (tally.get(keyOf(per[k + 1][m[i]].w)) ?? 0) + 1));
      if (pmap[i] >= 0) tally.set(keyOf(pg.words[pmap[i]]), (tally.get(keyOf(pg.words[pmap[i]])) ?? 0) + 0.5);
      const chosen = tally.get(keyOf(o[j])) ?? 0;
      // (only a clean reading: a name, or a word the dictionary or the e-text knows; "laughto", "oflT" are slips)
      const core = /^[("'[]*([A-Za-z][a-z]*(?:-[a-z]+)*)[^A-Za-z]*$/.exec(x.w)?.[1];
      const clean = !!core && (/^[A-Z]/.test(core) || (vocab.get(keyOf(core)) ?? 0) >= 3 || pgWords.has(keyOf(core)));
      if (clean && tally.get(k0)! > chosen) {
        // (with the base's own marks, a doubled stop single: "Hother,," → "Hother,")
        const m = /^([^A-Za-z]*)(.*?)([^A-Za-z]*)$/.exec(x.w.replace(/[‘’`]/g, "'").replace(/[“”]/g, '"'))!;
        const now = m[1] + core + m[3].replace(/([.,;:])\1+/g, "$1");
        reverted.push(`p${x.page}: ${o[j]} → ${now}\t(${[...tally].map(([w, n]) => `${w} ${n}`).join(", ")})\t${around(i)}`);
        o[j] = now;
      }
    });
    writeFileSync(path.join(RAW, "reverted.txt"), reverted.join("\n") + "\n");
    console.log(`${reverted.length} words the vote's dictionary rules changed against the readings, kept as read`);
  }
  {
    for (let i = 0; i + 1 < B.length; i++) {
      if (B[i].page !== B[i + 1].page) continue;
      const runs = maps.map((m, k) => (m[i] >= 0 && m[i + 1] - m[i] - 1 >= 5 && m[i + 1] - m[i] - 1 <= 25 ? per[k + 1].slice(m[i] + 1, m[i + 1]).map((x) => x.w) : null));
      const ok = runs.filter((x): x is string[] => !!x);
      const same = ok.find((x, a) => ok.some((y, b) => b !== a && y.map(keyOf).join(" ") === x.map(keyOf).join(" ")));
      if (!same) continue;
      r.out[i].push(...same);
      lost.push(`p${B[i].page} leaf ${B[i].leaf}: ${B[i].w} [+ ${same.join(" ")} +] ${B[i + 1].w}`);
    }
    writeFileSync(path.join(RAW, "lost.txt"), lost.join("\n") + "\n");
    console.log(`${lost.length} lost lines put back from two other scans`);
  }
  writeFileSync(path.join(RAW, "doubts.txt"), r.doubts.map((d) => `${d.kind}\tp${B[d.at].page} leaf ${B[d.at].leaf} top ${B[d.at].top}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n") + "\n");

  // paragraphs: each scan's indents vote (the base's wins a tie); where the result and Gutenberg's paragraphs differ,
  // the page image decides (PARA_READ)
  const paraRows: string[] = [];
  let gutenbergOnly = 0;
  let forced = 0;
  const isPara = B.map((x, i) => {
    const votes = [x.para, ...maps.map((m, k) => (m[i] >= 0 ? per[k + 1][m[i]].para : undefined))].filter((v): v is boolean => v !== undefined);
    const yes = votes.filter(Boolean).length;
    return yes * 2 > votes.length || (yes * 2 === votes.length && x.para);
  });
  B.forEach((x, i) => {
    if (i === 0 || B[i - 1].book !== x.book) {
      isPara[i] = true;
      return;
    }
    const theirs = pmap[i] >= 0 ? pg.paraStart[pmap[i]] : undefined;
    // (a break both readings miss, read on the page image: PARA_FORCE)
    if (x.lineStart && PARA_FORCE.includes(`p${x.page}: ${B.slice(i, i + 5).map((y) => y.w).join(" ")}`)) {
      isPara[i] = true;
      forced++;
      return;
    }
    if (theirs === undefined || theirs === isPara[i]) return;
    // (a word inside a line of the print cannot start a paragraph: Gutenberg's own break, nothing to read)
    if (!x.lineStart && !B[i - 1].w.endsWith("-")) {
      gutenbergOnly++;
      return;
    }
    const key = `p${x.page}: ${B.slice(i, i + 5).map((y) => y.w).join(" ")}`;
    const read = PARA_READ[key];
    paraRows.push(`${key}\tours ${isPara[i] ? "para" : "-"}, Gutenberg ${theirs ? "para" : "-"}\tleaf ${x.leaf} top ${x.top}${read === undefined ? "\tNOT READ" : `\tread: ${read ? "para" : "-"}`}`);
    if (read !== undefined) isPara[i] = read;
  });
  // (where the scans' indents disagree with the result, for a look: data/raw/saxo/para-votes.txt)
  writeFileSync(
    path.join(RAW, "para-votes.txt"),
    B.flatMap((x, i) => (x.lineStart && x.para !== isPara[i] ? [`p${x.page}: ${B.slice(i, i + 5).map((y) => y.w).join(" ")}\tbase ${x.para ? "para" : "-"}, result ${isPara[i] ? "para" : "-"}\tleaf ${x.leaf} top ${x.top}`] : [])).join("\n") + "\n",
  );
  writeFileSync(path.join(RAW, "paras.txt"), paraRows.join("\n") + "\n");
  if (forced !== PARA_FORCE.length) throw new Error(`PARA_FORCE: ${forced} of ${PARA_FORCE.length} found`);
  console.log(`${gutenbergOnly} paragraph breaks of Gutenberg's own inside a printed line (not ours)`);

  // assemble
  const books: string[][] = BOOK_IDS.map(() => []);
  let cur: string[] = [];
  // (the vote puts a quotation mark after the word before it: one that opens the next paragraph goes with that one)
  const outs = r.out.map((o) => [...o]);
  // A mark that closes a speech opened in the paragraph stays with it, the rest open the next paragraph; but where
  // the paragraph's speech is left open and the next one reopens it (Elton's way with a speech of several
  // paragraphs), as the base attaches the mark, it goes to the next, if that one then leaves its own speech open
  // only where the paragraph after it reopens again.
  const q = (w: string, end: boolean) => (end ? /"*$/ : /^"*/).exec(w.replace(/[“”]|''/g, '"'))![0].length;
  const starts = isPara.flatMap((p, i) => (p ? [i] : []));
  const marks = (from: number, to: number) => outs.slice(from, to).reduce((n, o) => n + o.filter((t) => t === '"').length, 0);
  for (let s = 0; s + 1 < starts.length; s++) {
    const [a, b, c] = [starts[s], starts[s + 1], starts[s + 2] ?? outs.length];
    const i = b - 1;
    let n = 0;
    while (n < outs[i].length - 1 && outs[i][outs[i].length - 1 - n] === '"') n++;
    const inside = marks(a, b) - n;
    let stay = Math.min(n, inside % 2);
    if (stay === 1 && n === 1 && q(B[i].w, true) === 0 && q(B[b].w, false) > 0) {
      // reopened? the next paragraph's marks with this one must be odd (left open) only if the one after reopens
      const next = marks(b, c) + 1;
      if (next % 2 === 0 || (c < B.length && q(B[c].w, false) > 0)) stay = 0;
    }
    for (let k = 0; k < n - stay; k++) outs[b].unshift(outs[i].pop()!);
  }
  const pagesOf: number[][][] = BOOK_IDS.map(() => []);
  B.forEach((x, i) => {
    if (isPara[i]) {
      books[x.book].push("");
      pagesOf[x.book].push([]);
      cur = books[x.book];
    }
    cur[cur.length - 1] += (cur[cur.length - 1] ? " " : "") + outs[i].join(" ");
    const ps = pagesOf[x.book][pagesOf[x.book].length - 1];
    if (!ps.includes(x.page)) ps.push(x.page);
  });
  // a word broken at a line's end that one reading closed up and another kept apart, both kept by the vote:
  // "grandsire, sire," "Halfdan, dan," "bedizenment ment" (listed in data/raw/saxo/doubled.txt)
  const doubled: string[] = [];
  const STOP = new Set(["in", "on", "an", "as", "at", "it", "is", "he", "me", "we", "us", "so", "to", "be", "by", "or", "no", "of", "up", "all", "one", "the", "and", "her", "his", "him", "them", "then", "there", "ever", "self", "our", "out", "own"]);
  const paras = books.map((ps) =>
    ps.map(tidy).map((t) =>
      t.replace(/\b([A-Za-z]{2,})([a-z]{2,})([,.;:]?) \2\3(?=[\s"]|$)/g, (m, a: string, b: string, c: string) => {
        if (STOP.has(b) || a.length > 10) return m;
        doubled.push(m);
        return a + b + c;
      }),
    ),
  );
  writeFileSync(path.join(RAW, "doubled.txt"), doubled.join("\n") + "\n");

  // Elton's own Additions and Corrections (p. [436]), as rows "page|as printed|as corrected" (page "72-80": every
  // occurrence on those pages), each read on the page images; scripts/data/saxo/errata.txt
  {
    let n = 0;
    const failed: string[] = [];
    for (const row of readFileSync(path.join(DATA, "errata.txt"), "utf8").replace(/\r/g, "").split("\n")) {
      if (!row.trim() || row.startsWith("#")) continue;
      const [place, bad, good] = row.split("|");
      if (good === undefined) throw new Error(`errata.txt: bad row ${row}`);
      const [from, to] = place.includes("-") ? place.split("-").map(Number) : [+place, +place];
      const all = place.includes("-");
      const hits: [number, number][] = [];
      paras.forEach((ps, b) => ps.forEach((t, k) => pagesOf[b][k].some((pg) => pg >= from && pg <= to) && t.includes(bad) && hits.push([b, k])));
      const count = hits.reduce((c, [b, k]) => c + paras[b][k].split(bad).length - 1, 0);
      if (!count || (!all && count !== 1)) {
        failed.push(`errata ${place}: "${bad}" found ${count} times`);
        continue;
      }
      for (const [b, k] of hits) paras[b][k] = paras[b][k].split(bad).join(good);
      n += count;
    }
    if (failed.length) throw new Error(`${failed.length} errata rows did not apply:\n${failed.join("\n")}`);
    console.log(`${n} places corrected by Elton's Additions and Corrections`);
  }

  // whole-text check: runs of 5+ words in one and not the other
  const flat = paras.flatMap((ps, b) => ps.flatMap((p, k) => p.split(" ").map((w) => ({ w, at: `${b}:${k + 1}` }))));
  const runs: string[] = [];
  const m1 = alignTokens(flat.map((x) => keyOf(x.w)), pg.words.map(keyOf));
  for (let i = 0, n = 0; i <= flat.length; i++) {
    if (i < flat.length && m1[i] < 0 && keyOf(flat[i].w)) n++;
    else {
      if (n >= 5) runs.push(`ours ${flat[i - n].at}: ${flat.slice(i - n, i).map((x) => x.w).join(" ")}`);
      n = 0;
    }
  }
  const m2 = alignTokens(pg.words.map(keyOf), flat.map((x) => keyOf(x.w)));
  for (let i = 0, n = 0; i <= pg.words.length; i++) {
    if (i < pg.words.length && m2[i] < 0 && keyOf(pg.words[i])) n++;
    else {
      if (n >= 5) {
        let near = -1;
        for (let j = i - n - 1; j >= 0 && near < 0; j--) if (m2[j] >= 0) near = m2[j];
        runs.push(`Gutenberg, after ours ${near >= 0 ? flat[near].at : "start"}: ${pg.words.slice(i - n, i).join(" ")}`);
      }
      n = 0;
    }
  }
  writeFileSync(path.join(RAW, "runs.txt"), runs.join("\n") + "\n");
  const runKey = (x: string) => x.replace(/^ours [\d:]+: /, "ours: ").replace(/^Gutenberg, after ours [\w:]+: /, "Gutenberg: ");
  const unread = runs.filter((x) => !(runKey(x) in RUNS_READ));
  console.log(`${paraRows.length} paragraph differences with Gutenberg (${paraRows.filter((x) => x.includes("NOT READ")).length} not read); ${runs.length} runs of 5+ words (${unread.length} not read)`);

  // (the text as the vote and the errata leave it, before the readings: what read.txt rows are written against)
  writeFileSync(path.join(RAW, "text-vote.tsv"), paras.flatMap((ps, b) => ps.map((p, k) => `${b}:${k + 1}\tp${pagesOf[b][k].join(",")}\t${p}`)).join("\n") + "\n");
  // readings from the page images
  const readFile = path.join(DATA, "read.txt");
  if (existsSync(readFile)) {
    let n = 0;
    const failed: string[] = [];
    for (const row of readFileSync(readFile, "utf8").replace(/\r/g, "").split("\n")) {
      if (!row.trim() || row.startsWith("#")) continue;
      const [ref, bad, good] = row.split("|").map((x) => x.replace(/¦/g, "|"));
      if (good === undefined) throw new Error(`read.txt: bad row ${row}`);
      const [b, k] = ref.split(":").map(Number);
      const t = paras[b]?.[k - 1];
      if (t === undefined) {
        failed.push(`no paragraph ${ref}`);
        continue;
      }
      const at = t.indexOf(bad);
      if (at < 0 || t.indexOf(bad, at + 1) >= 0) {
        failed.push(`${ref}: "${bad}" ${at < 0 ? "not found" : "found twice"}`);
        continue;
      }
      paras[b][k - 1] = t.slice(0, at) + good + t.slice(at + bad.length);
      n++;
    }
    if (failed.length) throw new Error(`${failed.length} read rows did not apply:\n${failed.join("\n")}`);
    console.log(`${n} readings from the page images`);
  }
  writeFileSync(path.join(RAW, "text.tsv"), paras.flatMap((ps, b) => ps.map((p, k) => `${b}:${k + 1}\tp${pagesOf[b][k].join(",")}\t${p}`)).join("\n") + "\n");

  const errors: string[] = [];
  paras.forEach((ps, b) =>
    ps.forEach((p, k) => {
      try {
        check(`${BOOK_IDS[b]} ¶${k + 1}`, p);
      } catch (e) {
        errors.push((e as Error).message);
      }
    }),
  );
  paras.forEach((ps, b) => errors.push(...quoteErrors(BOOK_IDS[b], ps, QUOTES_OPEN)));
  writeFileSync(path.join(RAW, "check-errors.txt"), errors.join("\n") + "\n");
  if (errors.length) throw new Error(`${errors.length} paragraphs fail the checks (data/raw/saxo/check-errors.txt); first: ${errors[0]}`);
  if (unread.length) throw new Error(`${unread.length} runs not read yet (data/raw/saxo/runs.txt)`);
  if (paraRows.some((x) => x.includes("NOT READ"))) throw new Error("paragraph differences not read yet (data/raw/saxo/paras.txt)");

  await resetVersion(WORK, VERSION);
  let words = 0;
  for (const [b, book] of BOOK_IDS.entries()) {
    const ps = paras[b];
    const chs = CHAPTERS[book];
    if (!chs?.length) throw new Error(`${book}: chapters not set yet`);
    const starts = chs.map(([first, title]) => {
      const k = ps.findIndex((p) => p.startsWith(first));
      if (k < 0 || ps.findIndex((p, j) => j > k && p.startsWith(first)) >= 0) throw new Error(`${book}: chapter "${title}" start "${first}" not found once`);
      return k;
    });
    if (starts[0] !== 0 || starts.some((s, i) => i > 0 && s <= starts[i - 1])) throw new Error(`${book}: chapters out of order: ${starts.join(",")}`);
    for (const [i, [, title]] of chs.entries()) {
      const from = starts[i];
      const to = i + 1 < starts.length ? starts[i + 1] : ps.length;
      const verses: Verse[] = ps.slice(from, to).map((t, j) => ({ v: String(j + 1), t }));
      await writeChapter(WORK, VERSION, book, i + 1, verses, undefined, title);
    }
    words += ps.reduce((n, p) => n + p.split(" ").length, 0);
    console.log(`${book}: ${chs.length} chapters, ${ps.length} paragraphs`);
  }
  console.log(`${WORK}/${VERSION}: ${words} words`);
}

if (/import-saxo\.ts$/.test(process.argv[1] ?? ""))
  main().catch((e) => {
    console.error(e.message ?? e);
    process.exit(1);
  });
