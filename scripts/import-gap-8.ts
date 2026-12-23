/**
 * Gap list, batch 8 (docs/missing-texts-gap-list.md): the Hermetica, Proclus, and the rest of Porphyry.
 *
 *   npx tsx scripts/import-gap-8.ts                 (all)
 *   npx tsx scripts/import-gap-8.ts abstinence      (some)
 *
 *   abstinence Porphyry, On Abstinence from Animal Food (Thomas Taylor, in "Select Works of Porphyry", London: Thomas
 *             Rodd, 1823): the four books, each a chapter, each of Porphyry's numbered sections a verse, the
 *             paragraphs and the verse quotations inside it kept. Base: Project Gutenberg #77014 (the volume the Cave of
 *             the Nymphs came from in scripts/import-gap-7.ts). Each word compared with two OCRs of the scan
 *             selectworksporp00taylgoog (archive.org's and a Tesseract one) and with Windows' OCR of the page images of
 *             the other 1823 scan, b28747197 (whose archive.org OCR read the English as Greek); every place where both
 *             scans agree against the e-text read on the page images of selectworksporp00taylgoog (ABSTINENCE_READ).
 *             Taylor's footnotes are left out.
 *   elements  Proclus, The Elements of Theology (Thomas Taylor, in "The Six Books of Proclus ... on the Theology of
 *             Plato", vol. 2, London: Law and Co., 1816): the 211 propositions, each a chapter; the proposition itself
 *             is verse 1 and each paragraph of its demonstration a verse after it. Taylor's heads ("Concerning Unity")
 *             are the titles of the chapters they stand before. Base: Project Gutenberg #78800 (Distributed
 *             Proofreaders, from a HathiTrust scan; its notes say obvious misprints were "corrected silently"). Each
 *             word compared with the OCR of two archive.org scans of the 1816 volume (thomastaylor, a PDF of both
 *             volumes, and taylor-theology-of-plato-en-t.-2-1816); every place where both agree against the e-text
 *             read on the page images of the first (ELEMENTS_READ), and the print restored where it differs.
 *   hermes    The Corpus Hermeticum and the Asclepius (G. R. S. Mead, "Thrice-Greatest Hermes", vol. 2, London and
 *             Benares: Theosophical Publishing Society, 1906): Mead's translations only, without his commentaries,
 *             footnotes and the "(Text: ...)" lines under the titles. Book corpus-hermeticum: the 17 sermons Mead
 *             prints (I-XIV, then XVI-XVIII: the Corpus has no XV; the "General Sermon" (II) is a title only), each a
 *             chapter, each of Mead's numbered sections a verse; book asclepius: the Perfect Sermon, each of its 41
 *             chapters (the numbers usually printed, Mead says) a chapter, each of Mead's numbered paragraphs a verse. Base: archive.org's OCR of the scan
 *             thricegreatesthe02hermuoft, from its djvu.xml (line heights and places tell the text from the
 *             footnotes and running heads); each word settled by a vote of the OCR of four other scans of the 1906
 *             printing and the 1949 reprint from the same plates; what the vote left in doubt read on the page images
 *             (HERMES_READ).
 *
 * Raw downloads: data/raw/gap-8/ (scans/: e-texts, OCR files and PDFs; winocr-*.txt: Windows' OCR; <name>-doubts.txt,
 * <name>-text.tsv: what the readers worked from). The prints' own misprints are kept as printed; damaged type is read
 * as intended. → data/texts/<work>/<version>/<book>/<n>.json
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { cached, gutenbergBody, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { djvuLines, fill, hyphenRule, lineWords, norm, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";

const RAW = "gap-8";
type Chapter = { title?: string; verses: Verse[]; note?: string };
const rawPath = (...p: string[]) => path.join(ROOT, "data", "raw", RAW, ...p);

/** The hard checks every verse must pass before it is written. */
function check(where: string, t: string, oddQuotesOk = false, oddBracketsOk = false) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (!oddQuotesOk && (t.match(/"/g) ?? []).length % 2) throw new Error(`${where}: unbalanced double quotation marks: ${t.slice(0, 160)}`);
  if (!oddQuotesOk && /[“”]/.test(t) && (t.match(/“/g) ?? []).length !== (t.match(/”/g) ?? []).length) throw new Error(`${where}: unbalanced curly double quotation marks: ${t.slice(0, 160)}`);
  if (/[“”‘’]/.test(t)) throw new Error(`${where}: curly quotation marks (the house writes straight ones): ${t.slice(0, 120)}`);
  if (/\[\d+\]|_|=|\{\{|<\/?[a-z]+(?:\s+[a-z-]+=|\s*\/?>)|&[a-z]+;|\^|¶|\\|•|■/.test(t)) throw new Error(`${where}: markup left: ${t.slice(0, 120)}`);
  // square brackets (the translators' supplements) and round ones must pair up
  if (!oddBracketsOk && (t.match(/\[/g) ?? []).length !== (t.match(/\]/g) ?? []).length) throw new Error(`${where}: unbalanced square brackets: ${t.slice(0, 160)}`);
  if ((t.match(/\(/g) ?? []).length !== (t.match(/\)/g) ?? []).length) throw new Error(`${where}: unbalanced round brackets: ${t.slice(0, 160)}`);
  // note figures left glued to a word or a stop
  if (/[a-z][,;:.!?'"’”\])]?\d|\d[a-z]/i.test(t.replace(/\b\d+(?:st|nd|rd|th)\b/g, ""))) throw new Error(`${where}: a figure stuck to a word (a note mark?): ${t.slice(0, 160)}`);
  // (one blank line inside a verse is allowed: a paragraph break inside a section; one line break: a line of verse)
  if (/ {2}|^\s|\s$| [,;:.!?]|\n\n\n|^\n|\n$| \n|\n /.test(t.replace(/ ?\.(?: \.)+(?: (?=[,;:.]))?/g, "."))) throw new Error(`${where}: spacing: ${JSON.stringify(t.slice(0, 120))}`);
}

async function writeBook(work: string, version: string, book: string, chapters: Chapter[], expect?: number, oddQuotes = new Set<string>(), oddBrackets = new Set<string>()) {
  if (expect !== undefined && chapters.length !== expect) throw new Error(`${work}/${book}: ${chapters.length} chapters, expected ${expect}`);
  for (const [i, c] of chapters.entries()) {
    if (!c.verses.length) throw new Error(`${work}/${book} ${i + 1}: empty`);
    for (const v of c.verses) check(`${work}/${book} ${i + 1}:${v.v}`, v.t, oddQuotes.has(`${book} ${i + 1}:${v.v}`), oddBrackets.has(`${book} ${i + 1}:${v.v}`));
  }
  // the allow-list must itself be true: every verse in it really is unbalanced
  for (const k of oddQuotes) {
    if (!k.startsWith(`${book} `)) continue;
    const [c, v] = k.split(" ")[1].split(":").map(Number);
    const x = chapters[c - 1]?.verses.find((y) => +y.v === v);
    const odd = (s: string) => (s.match(/"/g) ?? []).length % 2 === 1;
    if (!x || !odd(x.t)) throw new Error(`${work}/${book} ${k}: listed as unbalanced in the print, but it is not`);
  }
  for (const k of oddBrackets) {
    if (!k.startsWith(`${book} `)) continue;
    const [c, v] = k.split(" ")[1].split(":").map(Number);
    const x = chapters[c - 1]?.verses.find((y) => +y.v === v);
    if (!x || (x.t.match(/\[/g) ?? []).length === (x.t.match(/\]/g) ?? []).length) throw new Error(`${work}/${book} ${k}: listed as unbalanced brackets, but it is not`);
  }
  for (const [i, c] of chapters.entries()) await writeChapter(work, version, book, i + 1, c.verses, c.note, c.title);
  const words = chapters.reduce((n, c) => n + c.verses.reduce((m, v) => m + v.t.split(/\s+/).length, 0), 0);
  console.log(`${work.padEnd(22)} ${version.padEnd(18)} ${book.padEnd(20)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses ${String(words).padStart(7)} words`);
  return words;
}

// ───────────────────────────── scans ─────────────────────────────

const iaUrl = (id: string, file: string) => `https://archive.org/download/${id}/${encodeURIComponent(file)}`;
/** Scans whose archive.org files are not named after their id: the name they are cached under → [id, file stem]. */
const IA_ALIAS: Record<string, [string, string]> = {
  "select-works-tess": [
    "select-works-of-porphyry-containing-his-four-books-on-abstinence-from-animal-foo",
    "Select works of Porphyry containing his four books On abstinence from animal food his treatise On the Homeric cave of the nymphs and his Auxiliaries to the perception of intelligible natures",
  ],
  "thomastaylor-elements": ["thomastaylor", "elementsoftheology_proclus"],
  "taylor-plato-2": ["taylor-theology-of-plato-en-t.-2-1816", "Taylor - Theology of Plato, [en], t.2, 1816"],
  "mead-vol2-1906": ["MeadGRSThriceGreatestHermesVolII1906", "Mead GRS - Thrice Greatest Hermes Vol II 1906"],
};
const iaFile = (name: string, ext: string) => (IA_ALIAS[name] ? iaUrl(IA_ALIAS[name][0], `${IA_ALIAS[name][1]}${ext}`) : iaUrl(name, `${name}${ext}`));
const iaXml = (name: string) => cached(`${RAW}/scans`, `${name}_djvu.xml`, iaFile(name, "_djvu.xml"));
const iaText = (name: string) => cached(`${RAW}/scans`, `${name}.txt`, iaFile(name, "_djvu.txt")).then((t) => t.replace(/\r/g, ""));
const pg = async (id: number) => gutenbergBody(await cached(`${RAW}/scans`, `pg${id}.txt`, `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`));

/**
 * Windows' OCR of a scan's page images (scripts/windows-ocr.ps1 over PNGs rendered from the PDF at 300 dpi grey with
 * PyMuPDF; data/raw/gap-8/winocr-<name>.txt): "### pdf page N", then a line per OCR line, "boxes<TAB>text".
 */
const WINOCR: Record<string, string> = { "b28747197-win": "winocr-b28.txt", "taylor-plato-2-win": "winocr-tp2.txt" };

/** What a dump shows for a verse's breaks: " / " a line break, " ¶ " a paragraph break. */
const shown = (t: string) => t.replace(/\n\n/g, " ¶ ").replace(/\n/g, " / ");

/**
 * Readings from the page images, one per line: "ref|as the e-text or the vote has it|as printed" ("#" lines are notes;
 * "\n" is a line break, "\n\n" a paragraph break, "¦" a "|"). The old text must stand exactly once in the verse;
 * "ref|=|text" replaces the whole verse. Every row must be used.
 */
function applyRead(name: string, table: string, verses: Map<string, string>) {
  let n = 0;
  const failed: string[] = [];
  for (const row of table.split("\n")) {
    if (!row.trim() || row.startsWith("#") || row.trim() === "(read: no changes)") continue;
    const [ref, bad, good] = row.split("|").map((x) => x.replace(/\\n/g, "\n").replace(/¦/g, "|"));
    if (good === undefined) throw new Error(`${name}: bad row ${row}`);
    const t = verses.get(ref);
    if (t === undefined) throw new Error(`${name}: no verse ${ref}`);
    if (bad === "=") verses.set(ref, good);
    else {
      const at = t.indexOf(bad);
      if (at < 0 || t.indexOf(bad, at + 1) >= 0) {
        failed.push(`${name} ${ref}: "${bad}" ${at < 0 ? "not found" : "found twice"} in: ${shown(t)}`);
        continue;
      }
      verses.set(ref, t.slice(0, at) + good + t.slice(at + bad.length));
    }
    n++;
  }
  if (failed.length) throw new Error(`${failed.length} rows did not apply:\n${failed.join("\n")}`);
  console.log(`${name}: ${n} readings from the page images`);
  writeFileSync(rawPath(`${name}-read.tsv`), [...verses].map(([ref, t]) => `${ref}\t${shown(t)}`).join("\n") + "\n");
}

/** Before the readers' table is filled, an import only writes the dumps. */
const unread = (table: string) => !table.split("\n").some((r) => r.trim() && !r.startsWith("#"));

// ───────────────────────────── an e-text against the scans ─────────────────────────────

/** A word of an OCR witness, with the page (from 0, the PDF's page) and box it stands in. */
type WWord = { w: string; page: number; box: number[] };

/** Words broken at a line's end joined again (with the box of their first half); lone stops go with the word before. */
function joinWords(lines: { page: number; words: { w: string; box: number[] }[] }[]): WWord[] {
  const out: WWord[] = [];
  let carry: WWord | undefined;
  for (const l of lines) {
    for (const [k, w0] of l.words.entries()) {
      for (const w of w0.w.replace(/—(?=\S)/g, "— ").split(" ").filter(Boolean)) {
        let x: WWord = { w, page: l.page, box: w0.box };
        if (carry) {
          x = /^[a-z]/.test(w) ? { ...carry, w: carry.w.replace(/[-‐¬]$/, "") + w } : x;
          if (!/^[a-z]/.test(w)) out.push(carry);
          carry = undefined;
        }
        if (k === l.words.length - 1 && /[A-Za-z][-‐¬]$/.test(x.w)) carry = x;
        else out.push(x);
      }
    }
  }
  if (carry) out.push(carry);
  const W: WWord[] = [];
  for (const x of out) {
    if (keyOf(x.w) === "" && !/\d/.test(x.w) && W.length && !/^["“‘'(\[]+$/.test(x.w)) W.at(-1)!.w += x.w;
    else W.push({ ...x });
  }
  return W;
}

/** A scan's djvu.xml → its words in order. */
const witnessWords = (xml: string): WWord[] => joinWords(djvuLines(xml).flatMap((ls) => ls.map((l) => ({ page: l.page, words: l.t.split(" ").map((w, k) => ({ w, box: l.boxes[k] ?? l.boxes.at(-1)! })) }))));

/** Windows' OCR file → its words in order (the box of a line's first word for each of its words). */
function winocrWords(txt: string): WWord[] {
  const lines: { page: number; words: { w: string; box: number[] }[] }[] = [];
  let page = -1;
  for (const row of txt.replace(/\r/g, "").split("\n")) {
    const m = /^### pdf page (\d+)/.exec(row);
    if (m) {
      page = +m[1];
      continue;
    }
    const tab = row.indexOf("\t");
    if (tab < 0 || page < 0) continue;
    const b = row.slice(0, tab).split(" ")[0].split(",").map(Number);
    const box = [b[0], b[1], b[0] + b[2], b[1] + b[3]];
    lines.push({ page, words: row.slice(tab + 1).split(" ").filter(Boolean).map((w) => ({ w, box })) });
  }
  return joinWords(lines);
}

const witness = async (name: string) => (WINOCR[name] ? winocrWords(readFileSync(rawPath(WINOCR[name]), "utf8")) : witnessWords(await iaXml(name)));

/** The form two readings are compared in: one kind of quotation mark, no footnote signs or hyphens, æ as "ae" (which OCR reads "se"). */
const cmpForm = (w: string) =>
  norm(w)
    .replace(/[-‐¬]/g, "")
    .replace(/æ/g, "ae")
    .replace(/Æ/g, "Ae")
    .replace(/se/g, "ae")
    .replace(/[’‘]/g, "'");
const alignKey = (w: string) => keyOf(w.replace(/æ/g, "ae")).replace(/se/g, "ae");
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/**
 * A difference the OCR makes on its own, which says nothing about the print (the e-text's reading stands, and the
 * sampling proofread checks it): the æ diphthong read as "e", "se", "ce" or "z"; a chapter's first word in small
 * capitals; half a word broken at a page's end; two words run together; an opening quotation mark the OCR lost.
 */
function ocrOnly(b: string, r: string) {
  const strip = (s: string) => s.replace(/[“”"]/g, "");
  b = b.replace(/[’‘]/g, "'");
  r = r.replace(/[’‘]/g, "'");
  if (/[æÆ]/.test(b) && new RegExp(`^${esc(b).replace(/æ|Æ/g, "(?:æ|ae|se|ce|ze|e|ee|œ|a|z|ue|ie|o)")}$`, "i").test(r)) return true;
  if (/[æÆ]/.test(b) && new RegExp(`^${esc(strip(b)).replace(/æ|Æ/g, "(?:æ|ae|se|ce|ze|e|ee|œ|a|z|ue|ie|o)")}$`, "i").test(strip(r))) return true;
  if (r.toLowerCase() === b.toLowerCase() && r !== b && (r === r.toUpperCase() || /^[A-Z]/.test(r))) return true;
  if (/[-‐¬]$/.test(r)) return true;
  const kb = keyOf(b);
  const kr = keyOf(r);
  if (kr.length >= 2 && kr.length < kb.length && (kb.endsWith(kr) || kb.startsWith(kr))) return true;
  if (kb.length >= 2 && kr.length > kb.length + 1 && kr.startsWith(kb)) return true;
  // the e-text's quotation mark, which the OCR lost (a mark the OCR has and the e-text lacks is still a doubt)
  if ((b.match(/[“”"]/g) ?? []).length > (r.match(/[“”"]/g) ?? []).length && strip(b) === strip(r)) return true;
  return false;
}

/**
 * An e-text's verses against the OCR of scans of the same printing: every place where two witnesses or more agree on
 * a reading other than the e-text's (a word or its stops, a word left out, one to three words put in) → doubts file,
 * with the page and box of the image witness (the first) for a look at the print. Nothing is changed here.
 */
async function compareWithScans(name: string, verses: Map<string, string>, wits: string[], sameScan: string[][] = []) {
  const base: { w: string; ref: string }[] = [];
  for (const [ref, t] of verses) for (const w of t.replace(/—(?=\S)/g, "— ").split(/\s+/).filter(Boolean)) base.push({ w, ref });
  // (lone stops go with the word before)
  const B: { w: string; ref: string }[] = [];
  for (const x of base) {
    if (keyOf(x.w) === "" && !/\d/.test(x.w) && B.length && !/^["“‘'(\[]+$/.test(x.w)) B.at(-1)!.w += x.w;
    else B.push({ ...x });
  }
  const W = await Promise.all(wits.map(witness));
  const maps = W.map((ws) => fill(alignTokens(B.map((x) => alignKey(x.w)), ws.map((x) => alignKey(x.w)))));
  // (how much of the e-text each witness covers, and agrees with: a witness that drifts says nothing)
  for (const [k, m] of maps.entries()) {
    const paired = [...m].filter((j) => j >= 0).length;
    const same = [...m].filter((j, i) => j >= 0 && cmpForm(W[k][j].w) === cmpForm(B[i].w)).length;
    console.log(`${name}: ${wits[k]}: ${((100 * paired) / B.length).toFixed(1)}% of the words paired, ${((100 * same) / B.length).toFixed(1)}% the same`);
  }
  const where = (i: number) => {
    // the place in the image witness (the first): this word, else the nearest that was paired
    for (let d = 0; d < 40; d++)
      for (const j of [i - d, i + d]) if (j >= 0 && j < B.length && maps[0][j] >= 0) return W[0][maps[0][j]];
    return undefined;
  };
  const around = (i: number) => B.slice(Math.max(0, i - 6), i + 7).map((x, k) => (k === Math.min(6, i) ? `[${x.w}]` : x.w)).join(" ");
  const rows: string[] = [];
  // (page numbers, running heads, and half a word broken at a page's end, with the page number before or after it)
  const junk = (r: string) => /^[\dIVXLC.,*†‡]+$/.test(r) || r === r.toUpperCase() || r.split(" ").some((x) => /^\d+$/.test(x));
  const group = (k: number) => sameScan.find((g) => g.includes(wits[k]))?.[0] ?? wits[k];
  for (let i = 0; i < B.length; i++) {
    const b = cmpForm(B[i].w);
    const reads = maps.map((m, k) => (m[i] >= 0 ? W[k][m[i]].w : null));
    const votes = new Map<string, number>();
    for (const r of reads) if (r !== null) votes.set(cmpForm(r), (votes.get(cmpForm(r)) ?? 0) + 1);
    // a word the witnesses lack, where they go straight from the word before to the word after
    const gaps = new Set(maps.flatMap((m, k) => (m[i] < 0 && i > 0 && i + 1 < B.length && m[i - 1] >= 0 && m[i + 1] === m[i - 1] + 1 ? [group(k)] : []))).size;
    const loc = where(i);
    const at = loc ? `pdf ${loc.page}\t${loc.box.join(",")}` : "pdf ?\t";
    // (the image witness must be one of the two, or have nothing there)
    const img = reads[0] === null ? null : cmpForm(reads[0]);
    // (two OCRs of one scan's images count as one reading: the agreement must reach a second scan or setting)
    const scans = (r: string) => new Set(reads.flatMap((x, k) => (x !== null && cmpForm(x) === r ? [group(k)] : []))).size;
    for (const [r, n] of votes) if (n >= 2 && scans(r) >= 2 && r !== b && (img === null || img === r) && !ocrOnly(B[i].w, reads.find((x) => x !== null && cmpForm(x) === r)!)) rows.push(`${B[i].ref}\tword\t${B[i].w} → ${r}\t(${reads.map((x) => x ?? "-").join(" | ")})\t${at}\t${around(i)}`);
    if (gaps >= 2) rows.push(`${B[i].ref}\tdropped\t${B[i].w} → (none)\t\t${at}\t${around(i)}`);
    // words the witnesses have after this one which the e-text lacks
    if (i + 1 < B.length) {
      const runs = new Map<string, Set<string>>();
      maps.forEach((m, k) => {
        if (m[i] >= 0 && m[i + 1] > m[i] + 1 && m[i + 1] - m[i] <= 4) {
          const r = W[k].slice(m[i] + 1, m[i + 1]).map((x) => cmpForm(x.w)).join(" ");
          runs.set(r, (runs.get(r) ?? new Set<string>()).add(group(k)));
        }
      });
      for (const [r, n] of runs) if (n.size >= 2 && !junk(r) && keyOf(r)) rows.push(`${B[i].ref}\tmissing\t+ ${r}\t\t${at}\t${around(i)}`);
    }
  }
  writeFileSync(rawPath(`${name}-doubts.txt`), rows.join("\n") + "\n");
  console.log(`${name}: ${B.length} words compared with ${wits.length} scans; ${rows.length} places where two or more agree against the e-text`);
}

/** Inside an e-text paragraph: footnote marks, italics and bold marks out; straight quotation marks and apostrophes. */
const tidy = (x: string) =>
  x
    .replace(/\[\d+\]/g, "")
    .replace(/_/g, "")
    .replace(/=/g, "")
    // (straight quotation marks and apostrophes, as the site's other imports write them)
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/ {2,}/g, " ")
    .trim();

/** An e-text's paragraphs (blank-line separated); a block whose every line is indented is verse (its lines kept). */
function pgParagraphs(s: string) {
  return s
    .split(/\n[ \t]*\n/)
    .filter((p) => p.trim())
    .map((p) => {
      const ls = p.split("\n").filter((l) => l.trim());
      const poem = ls.every((l) => /^ {2,}\S/.test(l));
      // (a paragraph wholly in italics, not set in: one of Taylor's heads, "_The Arguments of the Epicureans, ..._")
      const head = !poem && /^_[^_]+_$/.test(ls.join(" ").replace(/\[\d+\]/g, "").trim());
      return { poem, head, t: poem ? ls.map(tidy).join("\n") : tidy(ls.join(" ")) };
    });
}

const ROMAN = (n: number) => {
  const r: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let s = "";
  for (const [v, x] of r) while (n >= v) (s += x), (n -= v);
  return s;
};

// ───────────────────────────── Porphyry, On Abstinence from Animal Food (Taylor) ─────────────────────────────

/** The image witness first; then a second OCR of the same images (one group); then Windows' OCR of the other 1823 scan. */
const ABSTINENCE_WITS = ["selectworksporp00taylgoog", "select-works-tess", "b28747197-win"];
const ABSTINENCE_READ = String.raw`
# The 27 places where both scans agreed against the e-text (data/raw/gap-8/abstinence-doubts.txt), read on the page
# images of selectworksporp00taylgoog and, for every stop in doubt, of b28747197. 25 are the OCR's own (Greek run onto
# a word, a dropped "a", words from the footnotes, full stops that look like commas in the Google scan but are clear
# stops in the other) and change nothing. Kept as printed: "diety" (2:14, pdf 76; so in both scans): the e-text had
# silently corrected it to "piety".
2:14|universal piety.|universal diety.
3:15|for instance; as|for instance, as
`;
/** Verses whose double quotation marks the print leaves open ("chapter:verse"). */
const ABSTINENCE_ODD: string[] = [];

async function abstinence() {
  const body = await pg(77014);
  const verses = new Map<string, string>();
  const BOOKS = ["FIRST", "SECOND", "THIRD", "FOURTH"];
  let heads = 0;
  for (const [k, nth] of BOOKS.entries()) {
    const a = body.search(new RegExp(`\\nON ABSTINENCE FROM ANIMAL FOOD\\.\\n+BOOK THE ${nth}\\.\\n`));
    if (a < 0) throw new Error(`abstinence: book ${nth} not found`);
    const start = body.indexOf(`BOOK THE ${nth}.`, a) + `BOOK THE ${nth}.`.length;
    const b = body.indexOf("\nFOOTNOTES:\n", start);
    if (b < 0) throw new Error(`abstinence: end of book ${nth} not found`);
    let sec = 0;
    // Taylor's heads ("The Arguments of the Peripatetics and Stoics, ...") stand at the head of the section under them
    let head = "";
    for (const p of pgParagraphs(body.slice(start, b))) {
      if (p.head) {
        if (head) throw new Error(`abstinence: two heads together: ${p.t}`);
        head = p.t;
        heads++;
        continue;
      }
      const m = /^(\d+)\. ([\s\S]*)$/.exec(p.t);
      if (!p.poem && m && +m[1] === sec + 1) {
        sec++;
        verses.set(`${k + 1}:${sec}`, head ? `${head}\n\n${m[2]}` : m[2]);
        head = "";
        continue;
      }
      if (head) throw new Error(`abstinence: a head not followed by a section: ${head}`);
      if (!p.poem && m) throw new Error(`abstinence: book ${k + 1} section ${m[1]} after ${sec}`);
      if (!sec) throw new Error(`abstinence: book ${k + 1}: text before section 1: ${p.t.slice(0, 60)}`);
      verses.set(`${k + 1}:${sec}`, `${verses.get(`${k + 1}:${sec}`)}\n\n${p.t}`);
    }
    console.log(`abstinence: book ${k + 1}, ${sec} sections`);
  }
  // (the e-text closes up "i. e."; the print spaces it, pdf 70 and on)
  if (heads !== 3) throw new Error(`abstinence: ${heads} heads, expected 3 (I 4, 7, 13)`);
  for (const [k, t] of verses) verses.set(k, t.replace(/ ?— ?/g, "—").replace(/\bi\.e\./g, "i. e."));
  await writeFile(rawPath("abstinence-text.tsv"), [...verses].map(([ref, t]) => `${ref}\t${shown(t)}`).join("\n") + "\n");
  await compareWithScans("abstinence", verses, ABSTINENCE_WITS, [["selectworksporp00taylgoog", "select-works-tess"]]);
  if (unread(ABSTINENCE_READ)) return console.log("abstinence: not read yet, dump only");
  applyRead("abstinence", ABSTINENCE_READ, verses);
  await resetVersion("porphyry-abstinence", "taylor-abstinence");
  const chapters: Chapter[] = BOOKS.map((_, c) => ({ verses: [...verses].filter(([k]) => k.startsWith(`${c + 1}:`)).map(([k, t]) => ({ v: k.split(":")[1], t })) }));
  await writeBook("porphyry-abstinence", "taylor-abstinence", "on-abstinence", chapters, 4, new Set(ABSTINENCE_ODD.map((k) => `on-abstinence ${k}`)));
}

// ───────────────────────────── Proclus, The Elements of Theology (Taylor) ─────────────────────────────

/** The image witness first (its PDF holds both volumes: the Elements are at pdf 800-ish). */
const ELEMENTS_WITS = ["thomastaylor-elements", "taylor-plato-2-win"];
const ELEMENTS_READ = String.raw`
# The 92 places where both copies' OCR agreed against the e-text (data/raw/gap-8/elements-doubts.txt; 73 once the e-text's
# "--" are written as dashes), read on the page
# images of thomastaylor (Google) and every change and doubtful case again in the second copy (taylor-plato-2, rendered
# at 300 dpi). 77 are the OCR's own (footnote figures read as quotation marks or "if", the e-text's dashes split, Greek,
# specks) and change nothing. The rest are the e-text's silent corrections and slips, put back as printed. Kept as
# printed (so in both copies): "prion" (57:1, pdf 845), "hut" (86:3, pdf 864), "accoridng" (201:2, pdf 939), "iu" (209:2,
# a turned n, pdf 944), commas for full stops at 55:2, 55:3 ("COROLLARY,") and 175:3 (pdf 844, 922; the marks have a
# short tail in both copies: worn or foul sorts, but commas as they stand), no stop at 193:2. Damaged or dropped type read
# as intended: "his" (182:2, pdf 928: "h" with "is" fallen out of the forme in both copies), "former" (18:2, a blot),
# "are" (34:2, a worn e), "alone" (40:2, a speck). "dianoëtic" (123:2) has its diaeresis in the print. 170:1-2: the
# print's bracket runs across the paragraph break.
8:2|something less than it will|something less than it, will
55:2|imitating an eternal nature.|imitating an eternal nature,
55:3|Corollary.|Corollary,
55:3|according to prior and posterior.|according to prior and posterior,
57:1|energizes prior to|energizes prion to
66:2|some of then comprehend|some of them comprehend
86:3|impartible, but the infinite|impartible, hut the infinite
150:2|is incapacity.|is in capacity.
170:1|[according to one].|[according to one.
170:2|[For if]|For if]
175:3|proximately of intellect.|proximately of intellect,
193:2|proceeds from intellect.|proceeds from intellect
201:2|indeed according to|indeed accoridng to
208:1|indivisible and impassive|indivisible, and impassive
209:2|invested in its|invested iu its
`;
/** Verses whose square brackets the print runs across a paragraph break (allowed unbalanced). */
const ELEMENTS_BRACKETS = ["170:1", "170:2"];
const ELEMENTS_ODD: string[] = [];

async function elements() {
  const body = await pg(78800);
  const a = body.search(/\n\s*ELEMENTS OF THEOLOGY\.\s*\n\s*\n\s*PROPOSITION I\.\s*\n/);
  const b = body.search(/\n\s*ON\s*\n\s*PROVIDENCE AND FATE,\s*\n/);
  if (a < 0 || b < a) throw new Error("elements: start or end not found");
  const text = body.slice(body.lastIndexOf("\n", body.indexOf("PROPOSITION I.", a)), b);
  const parts = text.split(/\n[ \t]*PROPOSITION ([CLXVI]+)\.[ \t]*\n/);
  if (parts[0].trim()) throw new Error(`elements: text before proposition I: ${parts[0].slice(0, 80)}`);
  const verses = new Map<string, string>();
  const titles = new Map<number, string>();
  let n = 0;
  for (let k = 1; k < parts.length; k += 2) {
    n++;
    if (parts[k] !== ROMAN(n)) throw new Error(`elements: proposition ${parts[k]} after ${n - 1}`);
    let chunk = parts[k + 1];
    // a head for the propositions that follow, set in italics under this one's number ("_Concerning Unity._")
    const head = /^\s*\n((?:[ \t]+\S[^\n]*\n)+)/.exec(chunk);
    if (head) {
      if (!/^\s*_/.test(head[1])) throw new Error(`elements: proposition ${n}: an indented line that is no head: ${head[1]}`);
      titles.set(n, tidy(head[1].replace(/\s+/g, " ")).replace(/\.$/, ""));
      chunk = chunk.slice(head[0].length);
    }
    // the rule between the proposition and its demonstration
    const [prop, ...rest] = chunk.split(/\n[ \t]*\*(?:[ \t]+\*){4}[ \t]*\n/);
    if (rest.length > 1) throw new Error(`elements: proposition ${n}: two rules`);
    const ps0 = [...pgParagraphs(prop), ...pgParagraphs(rest.join(""))];
    // "COROLLARY." stands on a line of its own over the paragraph it heads
    const ps: typeof ps0 = [];
    for (let i = 0; i < ps0.length; i++) {
      if (ps0[i].poem && ps0[i].t === "COROLLARY.") {
        if (!ps0[i + 1] || ps0[i + 1].poem) throw new Error(`elements: proposition ${n}: a corollary head with no paragraph`);
        ps.push({ poem: false, head: false, t: `Corollary.\n${ps0[++i].t}` });
      } else ps.push(ps0[i]);
    }
    if (ps.some((p) => p.poem)) throw new Error(`elements: proposition ${n}: an indented block: ${ps.find((p) => p.poem)!.t.slice(0, 80)}`);
    if (!rest.length) console.log(`elements: proposition ${n} has no rule (${ps.length} paragraphs)`);
    const pv = rest.length ? pgParagraphs(prop) : ps.slice(0, 1);
    if (pv.length !== 1) throw new Error(`elements: proposition ${n}: ${pv.length} paragraphs before the rule`);
    ps.forEach((p, i) => verses.set(`${n}:${i + 1}`, p.t));
  }
  if (n !== 211) throw new Error(`elements: ${n} propositions`);
  // (the e-text closes up "i. e."; the print spaces it, p. 302 and on; its "--" is the print's dash)
  for (const [k, t] of verses) verses.set(k, t.replace(/ ?-- ?/g, "—").replace(/ ?— ?/g, "—").replace(/\bi\.e\./g, "i. e."));
  await writeFile(rawPath("elements-text.tsv"), [...verses].map(([ref, t]) => `${ref}\t${shown(t)}`).join("\n") + "\n");
  await compareWithScans("elements", verses, ELEMENTS_WITS);
  if (unread(ELEMENTS_READ)) return console.log("elements: not read yet, dump only");
  applyRead("elements", ELEMENTS_READ, verses);
  await resetVersion("proclus-elements", "taylor-elements");
  const chapters: Chapter[] = Array.from({ length: n }, (_, c) => ({
    ...(titles.has(c + 1) ? { title: titles.get(c + 1) } : {}),
    verses: [...verses].filter(([k]) => k.startsWith(`${c + 1}:`)).map(([k, t]) => ({ v: k.split(":")[1], t })),
  }));
  await writeBook("proclus-elements", "taylor-elements", "elements-of-theology", chapters, 211, new Set(ELEMENTS_ODD.map((k) => `elements-of-theology ${k}`)), new Set(ELEMENTS_BRACKETS.map((k) => `elements-of-theology ${k}`)));
}

// ───────────────────────────── Mead, Thrice-Greatest Hermes vol. 2: the Corpus Hermeticum and the Asclepius ─────────────────────────────

const HERMES_BASE = "thricegreatesthe02hermuoft";
/**
 * Other scans of the 1906 printing (archive.org's OCR of each): Michigan's afx0734.0002.001.umich.edu, two Google scans,
 * and MeadGRSThriceGreatestHermesVolII1906 (cached as mead-vol2-1906); then the 1949 reprint (London: John M. Watkins,
 * 20200326161719), printed from the same plates.
 */
const HERMES_WITS = ["afx0734.0002.001.umich.edu", "thricegreatesth02meadgoog", "thricegreatesth02hermgoog", "mead-vol2-1906", "20200326161719"];
/** The sermons as Mead numbers them (the Corpus has no XV; the General Sermon, (II.), is a title only, and left out). */
const CH = [
  ["I", "Pœmandres, the Shepherd of Men"],
  ["II", "To Asclepius"],
  ["III", "The Sacred Sermon"],
  ["IV", "The Cup or Monad"],
  ["V", "Though Unmanifest God Is Most Manifest"],
  ["VI", "In God Alone Is Good and Elsewhere Nowhere"],
  ["VII", "The Greatest Ill among Men Is Ignorance of God"],
  ["VIII", "That No One of Existing Things Doth Perish, but Men in Error Speak of Their Changes as Destructions and as Deaths"],
  ["IX", "On Thought and Sense"],
  ["X", "The Key"],
  ["XI", "Mind unto Hermes"],
  ["XII", "About the Common Mind"],
  ["XIII", "The Secret Sermon on the Mountain"],
  ["XIV", "[A Letter] of Thrice-Greatest Hermes to Asclepius"],
  ["XVI", "The Definitions of Asclepius unto King Ammon"],
  ["XVII", "[Of Asclepius to the King]"],
  ["XVIII", "[The Encomium of Kings]"],
];
const HERMES_READ = String.raw`
# Every verse read in full against the page images of thricegreatesthe02hermuoft (pdf 18-405) by four readers, each
# also settling the vote's doubts (hermes-doubts.txt) and the hard checks (hermes-checks.txt) in their pages: CH 1-9,
# CH 10-13, CH 14-17 with AS 1-11, AS 12-41 (254 rows). Most rows take out paragraph breaks the OCR's line boxes made
# where the print only turns a line, and put back stops lost beside a footnote figure. Kept as printed: "invitiated"
# (AS 22:1), "develope" (AS 22:2), "and the that which" (AS 17:1), "His Image" with no stop (AS 26:3), "belovèd" (CH
# 11:13), "Heimarmenē", "Erōs", "Aphroditē", "a-eidēs" with their macrons, "æther", "Cosmos's". Damaged type read as
# intended: "be" (CH 1:20), "the" (CH 3:3), "material" (CH 9:5), "[artist's]" (CH 17:1), "praises!" (CH 13:18). Pencil
# marks in the scan ("JL", AS 16:3; "I", AS 33:3) are not print. Words broken at a line's end are hyphenated only where
# Mead sets the compound so mid-line, or it is plainly one ("all-masterhood", CH 1:2; "out-thinkings", CH 10:18; and
# "bringings-forth", AS 36:2, are the readers' best judgement). Mead's points of omission are written closed up here and spaced
# afterwards, as printed (". . . .").
CH 1:2|Mind of masterhood;|Mind of all-masterhood;
CH 1:6|Darkness;\n\nthe Light-Word|Darkness; the Light-Word
CH 1:7|reason of Shepherd's Word|reason of Man-Shepherd's Word
CH 1:12|His own Form and on him|His own Form; and on him
CH 1:16|Fire and Spirit 2—Nature|Fire and Spirit—Nature
CH 1:16|O Shepherd,... for now|O Shepherd,...; for now
CH 1:17|the J generation|the generation
CH 1:17|spirit from iEther|spirit from Æther
CH 1:18|(Logos): "\n\nIncrease|(Logos):\n\n"Increase
CH 1:18|though Love is all. "|though Love is all."
CH 1:21|happen st to be|happen'st to be
CH 1:21|Thus did Shepherd speak.|Thus did Man-Shepherd speak.
CH 1:21|how shall/ come|how shall I come
CH 1:25|[now] de-energized unto the third|[now] de-energized; unto the third
CH 1:27|Man -Shepherd mingled|Man-Shepherd mingled
CH 1:27|irrational sleep 2!|irrational sleep!
CH 1:28|make of Ignorance\n\nthe sharer|make of Ignorance the sharer
CH 1:29|the words (logos) of wisdom of Deathless|the words (logoi) of wisdom; of Deathless
CH 1:30|heart Man -Shepherd's|heart Man-Shepherd's
CH 1:30|that is Man- Shepherd, Word|that is Man-Shepherd, Word
CH 1:32|being's nature and fill|being's nature; and fill
CH 2:1|Hermes} All|Hermes. All
CH 2:4|But bodiless\n\nmust|But bodiless must
CH 2:5|it transcends\n\nsubstance.|it transcends substance.
CH 2:7|"round-same"—"the contrary|"round-same"—the contrary
CH 2:8|the resistance\n\nof his hands|the resistance of his hands
CH 2:8|other thing corporal.|other thing incorporal.
CH 2:8|\n\nTis not its body|\n\n'Tis not its body
CH 2:9|this surely's 's not a body|this surely's not a body
CH 2:11|Asc. It 'is'|Asc. It is.
CH 2:17|nature of all things,|nature of all things.
CH 3:1|THE Glory|The Glory
CH 3:1|Necessity,\n\nand End|Necessity, and End
CH 3:2|undefined and yet wrought|undefined and yet unwrought
CH 4:1|universal World so that|universal World; so that
CH 4:1|to consecrate\n\nthis [Body]|to consecrate this [Body]
CH 4:4|Her He filled|Her. He filled
CH 4:9|\n\nTis very hard|\n\n'Tis very hard
CH 4:10|engendered every number|engendereth every number
CH 4:11|is increasable increases\n\nfrom the Oneness|is increasable increases from the Oneness
CH 4:11|as it can be and if|as it can be; and if
CH 5:1|But the Unmanifest\n\nfor ever is|But the Unmanifest for ever is
CH 5:1|by thinking-manifest,\n\nHe thinketh|by thinking-manifest, He thinketh
CH 5:2|but manifests\n\nHimself|but manifests Himself
CH 5:6|image of the Man,\n\nWho|image of the Man.\n\nWho
CH 5:8|depth of blindness,\n\nwhat deep|depth of blindness, what deep
CH 5:11|and of mind GOD|and of mind God.)
CH 6:1|Good O Asclepius|Good, O Asclepius
CH 6:1|part of bad.\n\nno\n\nNor is there|part of bad.\n\nNor is there
CH 6:4|or they with God|or they with God.
CH 6:6|Asclepius—things which|Asclepius,—things which
CH 7:1|from fetching\n\nport within|from fetching port within
CH 7:2|the carapace\n\nof darkness|the carapace of darkness
CH 8:1|Soul is deathless,\n\nand whence comes the activity in composing\n\nand dissolving Body.|Soul is deathless, and whence comes the activity in composing and dissolving Body.
CH 8:2|eternal and transcending\n\nbirth|eternal and transcending birth
CH 8:3|round the life 4—[a sphere]|round the life—[a sphere]
CH 8:3|enclosed the universal\n\nbody|enclosed the universal body
CH 8:4|as their rule and it is by the restoration\n\nof each one [of them] this order is preserved\n\nindissolute.|as their rule; and it is by the restoration of each one [of them] this order is preserved indissolute.
CH 8:4|their dissolution\n\nrestores|their dissolution restores
CH 8:5|of all things—is in God|of all things is God.
CH 9:1|I GAVE the Perfect Sermon (Logos) yesterday,\n\nAsclepius;|I gave the Perfect Sermon (Logos) yesterday, Asclepius;
CH 9:2|thought conceived\n\nby mind|thought conceived by mind
CH 9:3|[it receiveth\n\nthem]|[it receiveth them]
CH 9:3|casting down precipices,\n\nand all|casting down precipices, and all
CH 9:4|laughed at they're|laughed at; they're
CH 9:5|[consorting]\n\nwith the bad|[consorting] with the bad
CH 9:10|Let so much then suffice on thought-and-sense ";|Let so much, then, suffice on thought-and-sense.
CH 10:1|to him. "\n\nGod, Father and the Good, "then|to him.\n\n"God, Father and the Good," then
CH 10:1|human things which|human things; which
CH 10:3|he sometimes\n\nmaketh|he sometimes maketh
CH 10:5|the Good- Beauty|the Good—Beauty
CH 10:7|Her} Didst|Her. Didst
CH 10:10|freely passible and though|freely passible; and though
CH 10:11|intelligible,\n\nbut all|intelligible, but all
CH 10:12|living things yet|living things; yet
CH 10:13|thiswise\n\nvehicled|thiswise vehicled
CH 10:13|congeals\n\nand veins|congeals and veins
CH 10:14|perpetually\n\nand is|perpetually and is
CH 10:17|breathe with him nay|breathe with him; nay
CH 10:18|all divine thinkings|all divine out-thinkings
CH 10:19|something\n\nand divine|something and divine
CH 10:20|the very soul\n\nDost|the very soul?\n\nDost
CH 10:23|Her Dost|Her. Dost
CH 10:25|Cosmos and Man 2—but|Cosmos and Man—but
CH 11:2|Becoming.\n\nTHRICE-GREATEST HERMES\n\nThe Good,—the Beautiful, Wisdom, Blessedness,—\n\nis essence|Becoming.\n\nThe Good,—the Beautiful, Wisdom, Blessedness,—is essence
CH 11:2|Sameness of Cosmos|Sameness; of Cosmos
CH 11:2|thereof of Time|thereof; of Time
CH 11:3|Blessedness,\n\nand Virtue's all, and\n\nthen, ordereth|Blessedness, and Virtue's all, and Æon. Æon, then, ordereth
CH 11:4|indestructible,\n\nbut on|indestructible, but on
CH 11:4|all lives above,|all lives; above,
CH 11:4|below,\n\non Earth|below, on Earth
CH 11:5|"inaction"\n\nis a name|"inaction" is a name
CH 11:10|cannot\n\ndie|cannot die
CH 11:13|My beloved, Life|My belovèd, Life
CH 11:14|understand\n\n[this work]|understand [this work]
CH 11:14|God is it 4—then|God is it—then
CH 11:17|(logos)\n\nthe sermon. 186 THRICE-GREATEST HERMES and mountain-tops|(logos) and mountain-tops
CH 11:19|immediately\n\n'twill|immediately 'twill
CH 11:19|nor aether|nor æther
CH 11:20|transcends all\n\nTHRICE-GREATEST HERMES measure; leap forth from every body; transcend\n\nall Time; become Eternity and|transcends all measure; leap forth from every body; transcend all Time; become Eternity; and
CH 11:21|beautiful\n\nand good|beautiful and good
CH 11:21|God's Good but|God's Good; but
CH 12:1|immortal\n\nmen, and men are mortal gods. "|immortal men, and men are mortal gods."
CH 12:2|devoid of mind for Mind|devoid of mind; for Mind
CH 12:3|prepossessed\n\nby sickness|prepossessed by sickness
CH 12:3|godlessness then|godlessness; then
CH 12:4|exceeding\n\ngreat|exceeding great
CH 12:6|[Tat.]|[Tat,]
CH 12:7|the beginning\n\nand the end|the beginning and the end
CH 12:7|since they freed themselves\n\nfrom|since they've freed themselves from
CH 12:8|Him say: "\n\nAll things|Him say:\n\n"All things
CH 12:8|can do whatever it wills. "|can do whate'er it wills."
CH 12:9|(logos), thou wilt discover\n\nthat|(logoi), thou wilt discover that
CH 12:11|Bat bodies|But bodies
CH 12:11|therefore\n\nare they|therefore are they
CH 12:13|declared:\n\n"\n\nSoul|declared:\n\n"Soul
CH 12:13|of [all] these. "|of [all] these."
CH 12:14|permeateth all while|permeateth all; while
CH 12:15|composition,\n\nor decomposition|composition, or decomposition
CH 12:15|Re-establishment,——nor|Re-establishment,—nor
CH 12:16|dead things 5?|dead things?
CH 12:18|immortal\n\nall|immortal all
CH 12:19|immortality\n\nunto|immortality unto
CH 12:21|have become,\n\nor are|have become, or are
CH 13:1|conversing\n\non Divinity|conversing on Divinity
CH 13:1|conversed\n\nwith me|conversed with me
CH 13:3|cannot\n\nbe seen|cannot be seen
CH 13:5|before,........ for [now]|before,....; for [now]
CH 13:7|Intemperance;\n\nthe fourth|Intemperance; the fourth
CH 13:7|Error the eighth|Error; the eighth
CH 13:7|Guile the tenth|Guile; the tenth
CH 13:8|articulation\n\nof the Reason|articulation of the Reason
CH 13:9|Desire.....\n\nThis step|Desire.\n\n.... This step
CH 13:10|understanding\n\nis complete|understanding is complete
CH 13:12|composed\n\nof elements|composed of elements
CH 13:15|fair things wherefore|fair things; wherefore
CH 13:19|oblation 1!|oblation!
CH 13:18|Truth's praises! f|Truth's praises!
CH 13:20|being sung O father|being sung, O father
CH 13:20|Bat further|But further
CH 13:21|offerings.\n\nO God|offerings. O God
CH 13:22|thyself\n\nand of|thyself and of
CH 14:1|I was compelled\n\nto tell|I was compelled to tell
CH 14:3|comprehending,\n\n[it is meet] to marvel; and marvelling,\n\nto count|comprehending, [it is meet] to marvel; and marvelling, to count
CH 14:6|"that which folio weth."|"that which followeth."
CH 14:10|in whom are all that are,|in whom are all that are.
CH 15:1|the many's prejudice,\n\nsince|the many's prejudice, since
CH 15:2|full-filled with deeds.\n\nthe THRICE-GREATEST HERMES|full-filled with deeds.
CH 15:4|of its abundance,\n\nand in the place|of its abundance, and in the place
CH 15:9|[its] permanence\n\n[consists in]|[its] permanence [consists in]
CH 15:10|they watch er the|they watch o'er the
CH 15:13|multitudinous\n\nand very varied|multitudinous and very varied
CH 15:14|the authority er things|the authority o'er things
CH 15:16|called Heimarmene.|called Heimarmenē.
CH 15:18|ranked underneath\n\nthe Gods, regulate|ranked underneath the Gods, regulate
CH 15:18|for He Himself\n\nis ceaseless.|for He Himself is ceaseless.
CH 15:18|so doth His making have no end and no beginning|so doth His making have no end and no beginning.
CH 16:1|forms 1—do|forms—do
CH 17:1|[artist's j weakness|[artist's] weakness
CH 17:2|and afterwards\n\nthe flautists|and afterwards the flautists
CH 17:3|Unwearied Spirit 2—for ever|Unwearied Spirit—for ever
CH 17:5|pour upon that maker,|pour upon that Music-maker,
CH 17:8|sceptre's power since Kings|sceptre's power; since Kings
CH 17:10|(About the Blessing of the Better [One]\n\nAND Praising of the King)|(About the Blessing of the Better [One] and Praising of the King)
CH 17:11|power of germination\n\n[in us]|power of germination [in us]
CH 17:12|Tis fit ten thousand|'Tis fit ten thousand
CH 17:14|in Himself\n\neternally the limit|in Himself eternally the limit
AS 2:1|"One" -"All," or|"One"-"All," or
AS 2:2|the multiform\n\nequality|the multiform equality
AS 3:1|all that thou skill in penetration|all that thou skill'st in penetration
AS 3:2|said above, er which|said above, o'er which
AS 4:1|are subdivided\n\ninto species|are subdivided into species
AS 5:1|or species be configured\n\nwithout the help|or species be configured without the help
AS 6:2|obstructs the penetration\n\nof his mind.|obstructs the penetration of his mind.
AS 6:3|stationary 3—these|stationary—these
AS 6:3|out of the aether.|out of the æther.
AS 7:1|won true reason but wildly|won true reason; but wildly
AS 7:2|and all things similar, will set forth|and all things similar, I will set forth
AS 8:1|the Visible and Sensible,——I call|the Visible and Sensible,—I call
AS 8:2|complete accomplishment;\n\ninasmuch|complete accomplishment; inasmuch
AS 8:3|in or from them such as|in or from them; such as
AS 8:3|intercommunications,\n\nmutual services|intercommunications, mutual services
AS 9:3|have been entrusted\n\nwith the sacred|have been entrusted with the sacred
AS 9:3|not as yet withdrawn\n\ntheir inner reason|not as yet withdrawn their inner reason
AS 10:2|ruler of the compound thing the whole|ruler of the compound thing; the whole
AS 10:2|this divine compost\n\nof man,|this divine compost of man,
AS 10:4|all things committed\n\nto his care|all things committed to his care
AS 11:3|that man investigates\n\nthe differences|that man investigates the differences
AS 13:1|'Tisinthis way,Asclepius;—|'Tis in this way, Asclepius;—
AS 13:1|arithmetic,\n\nand music|arithmetic, and music
AS 14:2|as in God nor were there|as in God; nor were there
AS 15:1|be distinguished\n\nof those|be distinguished of those
AS 16:3|conceived,—\n\nas Him|conceived,—as Him
AS 16:3|however great it be. JL|however great it be.
AS 17:3|a-eides since|a-eidēs; since
AS 17:3|in Latin Infers.|in Latin Inferi.
AS 18:1|Asa. All things|Asc. All things
AS 18:2|commingled\n\nwith the soul|commingled with the soul
AS 19:3|Fortune and Heimarmene,|Fortune and Heimarmenē,
AS 20:2|One and All so that|One and All; so that
AS 20:3|henceforth\n\nthe nature|henceforth the nature
AS 21:1|what they are. mean that|what they are. I mean that
AS 21:1|call Eros or Aphrodite,|call Erōs or Aphroditē,
AS 22:1|Godlike\n\nReason|Godlike Reason
AS 22:1|persist,\n\nall vicious|persist, all vicious
AS 22:2|with all lives by reason|with all lives; by reason
AS 23:3|the Gods seonian,|the Gods æonian,
AS 23:3|according\n\nto the likeness|according to the likeness
AS 24:1|foretelling\n\nthings|foretelling things
AS 24:1|image of the Heaven or,|image of the Heaven; or,
AS 24:2|proscription\n\nof them.|proscription of them.
AS 26:1|its ancient form so that|its ancient form; so that
AS 26:2|Determination\n\nof the Will|Determination of the Will
AS 26:2|is it not so, Thrice-greatest One|is it not so, Thrice-greatest one?
AS 27:1|[more correctly]\n\ngenera,|[more correctly] genera,
AS 27:2|by Zeus Below he is|by Zeus Below; he is
AS 27:3|distributed\n\n[through|distributed [through
AS 27:3|setting\n\nsun,|setting sun,
AS 28:1|the judgment\n\nand the weighing|the judgment and the weighing
AS 30:1|bound together\n\nas it were,|bound together as it were,
AS 30:4|He Himself\n\nalone is|He Himself alone is
AS 31:2|motionless,\n\nand fixed,|motionless, and fixed,
AS 31:3|tracked out. For where,|tracked out.\n\nFor where,
AS 31:4|transcends\n\nthe bounds|transcends the bounds
AS 32:1|immoveable,\n\ndoth set|immoveable, doth set
AS 32:3|untruths,\n\nand births|untruths, and births
AS 32:4|ourselves,\n\nand after|ourselves, and after
AS 32:5|transcendent\n\nthings,|transcendent things,
AS 33:1|"Void," 1—which|"Void,"—which
AS 33:1|completely\n\nfull;|completely full;
AS 33:3|be little I or be big|be little or be big
AS 34:1|concerning "Space, a term which by itself is void of" sense. "|concerning "Space,"—a term which by itself is void of "sense."
AS 34:1|distinguished\n\nwhat it is.|distinguished what it is.
AS 34:3|understood\n\nby His own|understood by His own
AS 34:4|understand,\n\nAsclepius,|understand, Asclepius,
AS 36:2|her bringingsforth with|her bringings-forth with
AS 36:2|its flowings and before|its flowings; and before
AS 36:2|conversions,\n\nand divine.|conversions, and divine.
AS 37:3|discoverer\n\nof medicine,|discoverer of medicine,
AS 38:1|considered\n\nterrene Gods?|considered terrene Gods?
AS 38:3|Asclepius, pray thee,|Asclepius, I pray thee,
AS 39:1|does the Heimarmene, or Fate|does the Heimarmenē, or Fate
AS 39:1|we call Heimarmene, Asclepius|we call Heimarmenē, Asclepius
AS 39:1|interlinked\n\nenchainments.|interlinked enchainments.
AS 39:2|inseparable\n\ncohesion.|inseparable cohesion.
AS 39:2|the Heimarmene, gives|the Heimarmenē, gives
AS 39:2|interblend of Order\n\nThat Cosmos|interblend of Order.\n\nThat Cosmos
AS 40:2|unchangeable,\n\nabides|unchangeable, abides
AS 40:3|throughout its limbs so that|throughout its limbs; so that
AS 40:3|their revolution since|their revolution; since
AS 40:3|commingled\n\nin all cosmic|commingled in all cosmic
AS 41:1|thitherwards so also|thitherwards; so also
AS 41:2|profanation\n\nof [our]|profanation of [our]
AS 41:3|appearances of things with means|appearances of things; with means
# Mead's rows of stars, his mark of a gap in the text (pdf 74, 283, 285, 291, 300, 309, 313), each written as one
# paragraph "* * * * *"; the salutation of XIV (pdf 272), set in small capitals under the title; the small-capital heads
# "The Secret Hymnody" (pdf 245) and "(About the Blessing ...)" (pdf 309) put at the head of the section they stand over.
CH 2:1|Hermes. All that is moved|* * * * *\n\nHermes. All that is moved
CH 14:1|Since in thy absence|Unto Asclepius Good Health of Soul!\n\nSince in thy absence
CH 15:3|may not be destroyed.|may not be destroyed.\n\n* * * * *
CH 15:6|only, knows.\n\nOr rather|only, knows.\n\n* * * * *\n\nOr rather
CH 15:18|His making have no end and no beginning.|His making have no end and no beginning.\n\n* * * * *
CH 16:1|Asclepius. If thou dost think|* * * * *\n\nAsclepius. If thou dost think
CH 17:10|doth quake.\n\n(About the Blessing of the Better [One] and Praising of the King)|doth quake.\n\n* * * * *
CH 17:11|But now our theme|(About the Blessing of the Better [One] and Praising of the King)\n\nBut now our theme
CH 17:16|freedom from hurt and fear.|freedom from hurt and fear.\n\n* * * * *
CH 13:16|be still!\n\nThe Secret Hymnody|be still!
CH 2:10|"is-not" 's void|"is-not"'s void
CH 13:17|Let every nature of the World|The Secret Hymnody\n\nLet every nature of the World
`;
const HERMES_ODD: string[] = [];

type MLine = DLine & { key: string; para: boolean };

/** A footnote figure glued to a word ("are,2", "thanksgiving4", "Good.2"): taken off, in the base and the witnesses alike. */
const unfigure = (w: string) => (/^\d+\.?$/.test(w) ? w : w.replace(/([A-Za-z.,;:!?'"’”\])])[\d*]{1,2}(?=[;:,.!?)\]—'"]*$)/, "$1"));
/**
 * The OCR's habits with Mead's type, mended in the base and the witnesses alike before the vote: "Æon" ("JEon", ".ZEon",
 * "iEon", "^Eon", "Mon"), the speakers' names in square brackets ("[Tris.~\\", "\\_Trismegistus.']", "[TrisJ]").
 */
const meadWord = (w: string) =>
  w
    .replace(/^(?:[\^.]?Z?E|JE|iE|j5C|\/E|Ai|Af|AZ|M)on(?=(?:'s)?[;:,.?!]?$)/, "Æon")
    .replace(/^[\[\\(]?_?(Trismegistus|Tris|Asc|Hermes|Her|Tat|Asclepius|Ammon)[.,]?[~'’\\\]J}]*\.?\]?$/, (m, n: string) => (/^[\[\\(_]/.test(m) ? `[${n}.]` : m));
/** A line of the base: a footnote figure set apart ("masterhood l;", "Form 2;", "rule*;") goes, its stop stays with the word; "Man- Shepherd" closed up. */
const meadLine = (t: string) =>
  t
    .replace(/ (?:[\d*]{1,2}|l)([;:,.!?)\]—]+)(?= |$)/g, "$1")
    .replace(/([A-Za-z])- (?=[A-Z])/g, "$1-");

/**
 * The base scan's lines of Mead's translation: from each "CORPUS HERMETICUM" head (and the Perfect Sermon's) to its
 * Commentary; without the heads and "(Text: ...)" lines, running heads, page numbers and signatures, and the footnotes
 * (smaller type, set closer, after a wider gap: the block of such lines at a page's foot). Each line's verse key; a
 * line set in from the page's margin begins a paragraph.
 */
function meadLines(pages: DLine[][]) {
  const out: MLine[] = [];
  const notes: string[] = [];
  let ch = 0; // the sermon (1-17), or 100 + the Asclepius' chapter
  let sec = 0;
  let mode: "out" | "head" | "text" = "out";
  let depth = 0; // inside the "(Text: ...)" note
  let first = false;
  const skipped: string[] = [];
  for (let p = 0; p < pages.length; p++) {
    let ls = pages[p].slice().sort((a, b) => a.top - b.top);
    if (!ls.length) continue;
    // running head; page number and signature at the foot
    if (ls[0].top < 760 && /\d|HERMES|SERMON|^[A-Z ,.'-]+$/.test(ls[0].t) && ls[0].t === ls[0].t.toUpperCase()) ls = ls.slice(1);
    while (ls.length && ls.at(-1)!.top > 3350 && /^[\dIlJ.,\s]{1,4}$|VOL|J\.OL/.test(ls.at(-1)!.t.trim())) ls.pop();
    // the footnotes: the block of lines at the foot set closer than the text (about 70 against 105), after a wider gap;
    // one footnote line alone: small, after a wide gap, beginning with its figure
    let foot = ls.length;
    {
      let s = ls.length - 1;
      while (s >= 1 && ls[s].top - ls[s - 1].top < 85) s--;
      if (s >= 1 && s < ls.length - 1 && ls[s].top - ls[s - 1].top >= 100) foot = s;
      else if (s === ls.length - 1 && s >= 1 && ls[s].h <= 66 && ls[s].top - ls[s - 1].top >= 115 && /^[\d*]/.test(ls[s].t)) foot = s;
      // (or from the first note's figure: "1 Cf. ...", small, low on the page, and only small lines after it)
      const f = ls.findIndex((l, i) => i > 0 && l.top > 1400 && l.h <= 72 && /^\d{1,2}\s+\S/.test(l.t) && ls.slice(i).every((x) => x.h <= 75));
      if (f > 0 && f < foot) foot = f;
    }
    if (mode !== "out") for (const l of ls.slice(foot)) notes.push(`pdf ${p}\t${l.t}`);
    ls = ls.slice(0, foot);
    const margin = (() => {
      const xs = ls.filter((l) => l.h > 50 && l.t.length > 25).map((l) => l.x).sort((a, b) => a - b);
      return xs.length ? xs[Math.floor(xs.length * 0.3)] : 0;
    })();
    for (const l of ls) {
      const t = l.t.trim();
      const head = /^CO[A-Z]PUS\s+HE[A-Z]{2}ETICUM\s*(.*)$/.exec(t);
      if (head) {
        if (/^\(II\.\)/.test(head[1])) {
          mode = "out"; // the General Sermon: a title only
          continue;
        }
        ch++;
        sec = 0;
        mode = "head";
        continue;
      }
      if (/^THE PERFECT SERMON$/.test(t) && mode === "out" && ch === 17) {
        ch = 100;
        sec = 0;
        mode = "head";
        continue;
      }
      if (/^COMMENT\s*A[A-Z]{2}$/.test(t)) {
        mode = "out";
        continue;
      }
      if (mode === "out") continue;
      // the Asclepius' chapters: a Roman figure alone, set in the middle of the line
      if (ch > 100 && /^[IVXLl]+$/.test(t) && l.x > margin + 300) {
        ch++;
        sec = 0;
        continue;
      }
      if (mode === "head") {
        // the heads, the "(Text: ...)" note (some run over lines) and rows of stars, then the text
        if (depth > 0 || /^\(Text/.test(t)) {
          depth += (t.match(/\(/g) ?? []).length - (t.match(/\)/g) ?? []).length;
          continue;
        }
        const caps = (t.match(/[A-Z]/g) ?? []).length / Math.max(1, (t.match(/[A-Za-z]/g) ?? []).length);
        if (/^[*»«+.\s]+$/.test(t) || (caps > 0.8 && !/^(?:1\.?|I\.)\s/.test(t))) continue;
        mode = "text";
        first = true;
        if (ch >= 100) ch = 101;
      }
      let text = t;
      let para = l.x - margin > 40;
      // (the OCR sometimes loses the stop after a section's figure: "1 Hermes.")
      const m = (first ? /^(1)\.?\s+(.*)$/ : /^(\d \d|\d{1,2})\.\s+(.*)$/).exec(text);
      if (m) m[1] = m[1].replace(" ", "");
      first = false;
      // (one chapter figure of the Asclepius the OCR did not read: its first section begins again at 1)
      if (ch > 100 && m && +m[1] === 1 && sec > 1 && para) {
        ch++;
        sec = 0;
        console.log(`hermes: Asclepius chapter ${ch - 100} begins on pdf ${p} without its figure read`);
      }
      if (/^[\dIlSs]{1,2}[.,]?\s/.test(text) && !(m && +m[1] === sec + 1 && (para || sec === 0))) console.log(`hermes: not taken as a section (${ch}:${sec}, pdf ${p}, x+${l.x - margin}): ${text.slice(0, 50)}`);
      // (Mead's own numbering passes over a figure twice: XVI has no 5, the Asclepius' XXIX no 4; so in the other scans)
      if (m && +m[1] === sec + 2 && para && sec > 0) {
        console.log(`hermes: ${ch}: section ${sec + 1} is not printed (pdf ${p})`);
        skipped.push(`${ch >= 100 ? "AS " + (ch - 100) : "CH " + ch}:${sec + 1}`);
        sec++;
      }
      if (m && +m[1] === sec + 1 && (para || sec === 0)) {
        sec++;
        text = m[2];
      } else if (sec === 0) {
        sec = 1;
        if (ch === 101) text = text.replace(/^I\.\S*\s+/, "");
        para = true;
      }
      // Ménard's parts in the Asclepius ("[I. M.]"), Mead's cross-reference, are left out
      if (ch >= 100) text = text.replace(/\[[IVXLl1]+\.?\s*M\.\S*\]\s*/, "");
      // (a section's first word is set in small capitals: "IT chanced", "THE Glory")
      if (para && sec >= 1 && m) text = text.replace(/^([\[(]?[A-Z])([A-Z]+)\b/, (_, a: string, b: string) => a + b.toLowerCase());
      text = meadLine(text);
      out.push({ ...l, t: text, key: `${ch >= 100 ? "AS " + (ch - 100) : "CH " + ch}:${sec}`, para });
    }
  }
  return { lines: out, notes, skipped };
}

async function hermes() {
  const pages = djvuLines(await iaXml(HERMES_BASE));
  const { lines, notes, skipped } = meadLines(pages);
  await writeFile(rawPath("hermes-notes-cut.txt"), notes.join("\n") + "\n");
  const keys = [...new Set(lines.map((l) => l.key))];
  const chs = [...new Set(keys.map((k) => k.split(":")[0]))];
  console.log(`hermes: ${lines.length} lines, ${chs.length} chapters, ${keys.length} verses`);
  for (const c of chs) {
    const ns = keys.filter((k) => k.startsWith(`${c}:`)).map((k) => +k.split(":")[1]);
    if (ns.some((n, i) => n !== i + 1)) console.log(`hermes: ${c}: sections ${ns.join(",")}`);
    else console.log(`hermes: ${c}: ${ns.length} sections`);
  }
  if (chs.filter((c) => c.startsWith("CH")).length !== CH.length) throw new Error(`hermes: ${chs.filter((c) => c.startsWith("CH")).length} sermons`);
  if (chs.filter((c) => c.startsWith("AS")).length !== 41) throw new Error(`hermes: ${chs.filter((c) => c.startsWith("AS")).length} Asclepius chapters`);
  const vocab = await englishVocab();
  const wtexts = await Promise.all(HERMES_WITS.map((w) => iaText(w)));
  const join = hyphenRule(lines.map((l) => l.t).join("\n"), wtexts, vocab);
  // (a lone "0" is the vocative O)
  const fixw = (w: string) => meadWord(unfigure(w).replace(/^0([,!]?)$/, "O$1"));
  // (lone figures are footnote marks, or section figures, which the base has taken off already; Ménard's parts likewise)
  const figure = (w: string) => /^(?:[\d*]{1,2}|l)[.,;]?$/.test(w) || /^[IVXLY]{2,}[.,]?$/.test(w) || /^[VX]$/.test(w);
  const words = lineWords(lines.map((l) => ({ t: l.t, kind: l.key })), join, fixw).filter((x) => !figure(x.w));
  const witnesses: Witness[] = HERMES_WITS.map((w, k) => ({ name: w, words: tokens(wtexts[k].replace(/\[[IVXLl1]+\.?\s*M\.\S*\]/g, " "), join).map(fixw).filter((x) => !figure(x)) }));
  const r = settle(words.map((x) => x.w), words.map((x) => lines[x.line].page), witnesses, vocab);
  console.log(`hermes: ${words.length} words; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  // the guard against lines lost from the text (a footnote cut that took a line of text): every run of 5 or more words
  // that two witnesses have between two of the base's words on one page → hermes-gaps.txt, each read on the images
  {
    const gapRuns = new Map<number, string[]>();
    for (const w of witnesses.slice(0, 2)) {
      const m = fill(alignTokens(words.map((x) => keyOf(x.w)), w.words.map(keyOf)));
      for (let i = 0; i + 1 < words.length; i++)
        if (m[i] >= 0 && m[i + 1] - m[i] > 5 && lines[words[i].line].page === lines[words[i + 1].line].page) gapRuns.set(i, [...(gapRuns.get(i) ?? []), w.words.slice(m[i] + 1, m[i + 1]).join(" ")]);
    }
    const rows = [...gapRuns].filter(([, rs]) => rs.length === 2).map(([i, rs]) => `${lines[words[i].line].key}\tpdf ${lines[words[i].line].page}\t${words[i].w} | ${words[i + 1].w}\t${rs[0].slice(0, 300)}`);
    await writeFile(rawPath("hermes-gaps.txt"), rows.join("\n") + "\n");
    console.log(`hermes: ${rows.length} runs of 5+ words in two witnesses that the base lacks (hermes-gaps.txt)`);
  }
  const around = (i: number) => words.slice(Math.max(0, i - 5), i + 6).map((x, k) => (k === Math.min(5, i) ? `[${x.w}]` : x.w)).join(" ");
  await writeFile(
    rawPath("hermes-doubts.txt"),
    r.doubts.map((d) => `${lines[words[d.at].line].key}\tpdf ${lines[words[d.at].line].page}\t${d.kind}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n") + "\n",
  );
  const out = lines.map(() => [] as string[]);
  words.forEach((x, i) => out[x.line].push(...r.out[i]));
  const verses = new Map<string, string>();
  const pageOf = new Map<string, number[]>();
  lines.forEach((l, i) => {
    const t = out[i].join(" ").replace(/ +([,;:.!?])/g, "$1").trim();
    if (!t) return;
    verses.set(l.key, verses.has(l.key) ? `${verses.get(l.key)}${l.para ? "\n\n" : " "}${t}` : t);
    pageOf.set(l.key, [...new Set([...(pageOf.get(l.key) ?? []), l.page])]);
  });
  for (const [k, t] of verses)
    verses.set(
      k,
      t
        .split("\n\n")
        .map((p) => quotes(p).replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/ +([,;:.!?])/g, "$1").replace(/ ?— ?/g, "—").replace(/ {2,}/g, " ").trim())
        .join("\n\n"),
    );
  await writeFile(rawPath("hermes-text.tsv"), [...verses].map(([ref, t]) => `${ref}\tpdf ${pageOf.get(ref)!.join(",")}\t${shown(t)}`).join("\n") + "\n");
  // (what the hard checks would stop on, for the readers: hermes-checks.txt)
  const fails: string[] = [];
  for (const [k, t] of verses)
    try {
      check(k, t, HERMES_ODD.includes(k));
    } catch (e) {
      fails.push((e as Error).message.replace(/\n/g, " / "));
    }
  await writeFile(rawPath("hermes-checks.txt"), fails.join("\n") + "\n");
  console.log(`hermes: ${fails.length} verses the hard checks would stop on (hermes-checks.txt)`);
  if (unread(HERMES_READ)) return console.log("hermes: not read yet, dump only");
  applyRead("hermes", HERMES_READ, verses);
  // Mead's points of omission, spaced as the print sets them ("again . . . . for"), as in Zimmern's Marcella
  for (const [k, t] of verses) verses.set(k, t.replace(/(^|\n|.) ?(\.{3,})/g, (_, b: string, d: string) => `${b}${b && b !== "\n" ? " " : ""}${[...d].join(" ")}`));
  await resetVersion("hermetica", "mead-hermes");
  /** Chapter notes: Mead's numbering, where it is not 1, 2, 3 ... */
  const NOTES: Record<string, string> = {
    "CH 3": "Under the title: Of Hermes.",
    "CH 4": "Under the title: Of Hermes to Tat.",
    "CH 5": "Under the title: Of Hermes to his Son Tat.",
    "CH 8": "Under the title: [Of Hermes to Tat].",
    "CH 9": "Under the title: That the Beautiful and Good Is in God Only and Elsewhere Nowhere.",
    "CH 10": "Under the title: Of Thrice-Greatest Hermes.",
    "CH 12": "Under the title: Of Hermes to Tat.",
    "CH 13": "Under the title: Concerning Rebirth and the Promise of Silence. Of Thrice-greatest Hermes unto Tat his Son.",
    "CH 15": "Under the title: The Perfect Sermon of Asclepius unto the King. Mead numbers this sermon (XVI.): the Corpus Hermeticum has no XV. His numbering of its sections passes from 4 to 6. The rows of stars are his marks of gaps in the text.",
    "CH 16": "Mead does not number the sections of this sermon (XVII.), a fragment; the rows of stars are his mark of the text lost before it.",
    "CH 17": "Under the title: (About the Soul's being hindered by the Passion of the Body). The rows of stars are Mead's marks of gaps in the text.",
    "CH 2": "The row of stars is Mead's mark of the text lost before this sermon's first section.",
    "AS 29": "Mead's numbering of this chapter's paragraphs passes from 3 to 5.",
  };
  for (const k of skipped) if (!NOTES[k.split(":")[0]]) throw new Error(`hermes: a section figure Mead passes over with no note: ${k}`);
  const chapters = (pre: string, n: number, title: (c: number) => string | undefined): Chapter[] =>
    Array.from({ length: n }, (_, c) => ({
      ...(title(c) ? { title: title(c) } : {}),
      ...(NOTES[`${pre} ${c + 1}`] ? { note: NOTES[`${pre} ${c + 1}`] } : {}),
      verses: [...verses].filter(([k]) => k.startsWith(`${pre} ${c + 1}:`)).map(([k, t]) => ({ v: k.split(":")[1], t })),
    }));
  const odd = (book: string, pre: string) => new Set(HERMES_ODD.filter((k) => k.startsWith(pre)).map((k) => `${book} ${k.slice(pre.length + 1)}`));
  let total = await writeBook("hermetica", "mead-hermes", "corpus-hermeticum", chapters("CH", CH.length, (c) => `${CH[c][0]}. ${CH[c][1]}`), CH.length, odd("corpus-hermeticum", "CH"));
  total += await writeBook("hermetica", "mead-hermes", "asclepius", chapters("AS", 41, () => undefined), 41, odd("asclepius", "AS"));
  console.log(`hermes: ${total} words in all`);
}

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = {
  abstinence,
  elements,
  hermes,
};

async function main() {
  const want = process.argv.slice(2);
  for (const w of want) if (!ALL[w]) throw new Error(`unknown job ${w}`);
  for (const [name, fn] of Object.entries(ALL)) if (!want.length || want.includes(name)) await fn();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
