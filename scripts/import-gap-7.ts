/**
 * Gap list, batch 7 (docs/missing-texts-gap-list.md): more of the Neoplatonists.
 *
 *   npx tsx scripts/import-gap-7.ts                 (all)
 *   npx tsx scripts/import-gap-7.ts iamblichus      (some)
 *
 *   iamblichus Iamblichus, On the Mysteries of the Egyptians, Chaldeans, and Assyrians (Thomas Taylor's translation of
 *             1821, second edition, London: Bertram Dobell and Reeves and Turner, 1895, which reprints it unaltered):
 *             Porphyry's Epistle to Anebo (one book, each verse a paragraph) and the ten Sections of Abammon's answer
 *             (a book each, each chapter one of Taylor's "Chap.", each verse a paragraph). Base: Project Gutenberg #72815
 *             (Distributed Proofreaders, from an archive.org scan of the 1895 printing). Each word compared with the OCR of
 *             three scans of the 1895 printing (b24884170, iamblichusonmys00taylgoog, iamblichusonmyst0000iamb); every
 *             place where two of them agree against the e-text was read on the page images of b24884170 (IAMBLICHUS_READ).
 *             The e-text "silently corrected obvious typographical errors": where the print differs, the print is
 *             restored. Taylor's introduction, footnotes and Additional Notes are left out; his square brackets (his
 *             supplements) are kept.
 *   cave      Porphyry, On the Cave of the Nymphs in the Thirteenth Book of the Odyssey (Thomas Taylor, in "Select Works
 *             of Porphyry", London: Thomas Rodd, 1823): the 18 numbered sections, each a verse, the paragraphs and the
 *             verse quotations (Pope's Homer and others; their lines kept) inside it. Base: Project Gutenberg #77014,
 *             compared as above with two OCRs of the scan selectworksporp00taylgoog and the OCR of the 1917 reprint
 *             (onthecaveoftheny00porpuoft); the doubts read on the page images of selectworksporp00taylgoog (CAVE_READ).
 *             Taylor's footnotes are left out.
 *   marcella  Porphyry the Philosopher to his Wife Marcella (Alice Zimmern, London: George Redway, 1896, pp. 53-78): the
 *             35 numbered sections, each a verse, as one chapter. Base: archive.org's OCR of the scan cu31924029006141,
 *             from its djvu.xml; each word settled by a vote of the OCR of two other scans of the 1896 printing; then
 *             every section read in full on the page images (MARCELLA_READ). Garnett's preface and Zimmern's
 *             introduction are left out.
 *
 * Raw downloads: data/raw/gap-7/ (scans/: e-texts, OCR files and PDFs; <name>-doubts.txt, <name>-text.tsv: what the
 * readers worked from). The prints' own misprints are kept as printed; damaged type is read as intended.
 * → data/texts/<work>/<version>/<book>/<n>.json
 */
import { writeFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { cached, gutenbergBody, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { djvuLines, fill, hyphenRule, lineWords, norm, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";

const RAW = "gap-7";
type Chapter = { title?: string; verses: Verse[]; note?: string };
const rawPath = (...p: string[]) => path.join(ROOT, "data", "raw", RAW, ...p);

/** The hard checks every verse must pass before it is written. */
function check(where: string, t: string, oddQuotesOk = false) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (!oddQuotesOk && (t.match(/"/g) ?? []).length % 2) throw new Error(`${where}: unbalanced double quotation marks: ${t.slice(0, 160)}`);
  if (!oddQuotesOk && /[“”]/.test(t) && (t.match(/“/g) ?? []).length !== (t.match(/”/g) ?? []).length) throw new Error(`${where}: unbalanced curly double quotation marks: ${t.slice(0, 160)}`);
  if (/\[\d+\]|_|=|\{\{|<\/?[a-z]+(?:\s+[a-z-]+=|\s*\/?>)|&[a-z]+;|\^|¶/.test(t)) throw new Error(`${where}: markup left: ${t.slice(0, 120)}`);
  // square brackets (the translators' supplements) must pair up
  if ((t.match(/\[/g) ?? []).length !== (t.match(/\]/g) ?? []).length) throw new Error(`${where}: unbalanced square brackets: ${t.slice(0, 160)}`);
  // note figures left glued to a word or a stop
  if (/[a-z][,;:.!?'"’”\]]?\d|\d[a-z]/i.test(t.replace(/\b\d+(?:st|nd|rd|th)\b/g, ""))) throw new Error(`${where}: a figure stuck to a word (a note mark?): ${t.slice(0, 160)}`);
  // (one blank line inside a verse is allowed: a paragraph break inside a section; one line break: a line of verse)
  if (/ {2}|^\s|\s$| [,;:.!?]|\n\n\n|^\n|\n$| \n|\n /.test(t.replace(/ ?\.(?: \.)+(?: (?=[,;:.]))?/g, "."))) throw new Error(`${where}: spacing: ${JSON.stringify(t.slice(0, 120))}`);
}

async function writeBook(work: string, version: string, book: string, chapters: Chapter[], expect?: number, oddQuotes = new Set<string>()) {
  if (expect !== undefined && chapters.length !== expect) throw new Error(`${work}/${book}: ${chapters.length} chapters, expected ${expect}`);
  for (const [i, c] of chapters.entries()) {
    if (!c.verses.length) throw new Error(`${work}/${book} ${i + 1}: empty`);
    for (const v of c.verses) check(`${work}/${book} ${i + 1}:${v.v}`, v.t, oddQuotes.has(`${book} ${i + 1}:${v.v}`));
  }
  // the allow-list must itself be true: every verse in it really is unbalanced
  for (const k of oddQuotes) {
    if (!k.startsWith(`${book} `)) continue;
    const [c, v] = k.split(" ")[1].split(":").map(Number);
    const x = chapters[c - 1]?.verses.find((y) => +y.v === v);
    const odd = (s: string) => (s.match(/"/g) ?? []).length % 2 === 1 || (s.match(/“/g) ?? []).length !== (s.match(/”/g) ?? []).length;
    if (!x || !odd(x.t)) throw new Error(`${work}/${book} ${k}: listed as unbalanced in the print, but it is not`);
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
  "zimmern-marcella-1896": ["zimmern-letter-to-his-wife-marcella-en-1896", "Zimmern - Letter to His Wife Marcella, [en], 1896"],
};
const iaFile = (name: string, ext: string) => (IA_ALIAS[name] ? iaUrl(IA_ALIAS[name][0], `${IA_ALIAS[name][1]}${ext}`) : iaUrl(name, `${name}${ext}`));
const iaXml = (name: string) => cached(`${RAW}/scans`, `${name}_djvu.xml`, iaFile(name, "_djvu.xml"));
const iaText = (name: string) => cached(`${RAW}/scans`, `${name}.txt`, iaFile(name, "_djvu.txt")).then((t) => t.replace(/\r/g, ""));
const pg = async (id: number) => gutenbergBody(await cached(`${RAW}/scans`, `pg${id}.txt`, `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`));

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

/** A scan's djvu.xml → its words in order, a word broken at a line's end joined again (with the box of its first half). */
function witnessWords(xml: string): WWord[] {
  const out: WWord[] = [];
  let carry: WWord | undefined;
  for (const ls of djvuLines(xml))
    for (const l of ls) {
      const ws = l.t.split(" ");
      for (const [k, w0] of ws.entries()) {
        for (const w of w0.replace(/—(?=\S)/g, "— ").split(" ").filter(Boolean)) {
          let x: WWord = { w, page: l.page, box: l.boxes[k] ?? l.boxes.at(-1)! };
          if (carry) {
            x = /^[a-z]/.test(w) ? { ...carry, w: carry.w.replace(/[-‐¬]$/, "") + w } : x;
            if (!/^[a-z]/.test(w)) out.push(carry);
            carry = undefined;
          }
          if (k === ws.length - 1 && /[A-Za-z][-‐¬]$/.test(x.w)) carry = x;
          else out.push(x);
        }
      }
    }
  if (carry) out.push(carry);
  // lone stops and marks go with the word before them
  const W: WWord[] = [];
  for (const x of out) {
    if (keyOf(x.w) === "" && !/\d/.test(x.w) && W.length && !/^["“‘'(\[]+$/.test(x.w)) W.at(-1)!.w += x.w;
    else W.push({ ...x });
  }
  return W;
}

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
  const W = await Promise.all(wits.map(async (id) => witnessWords(await iaXml(id))));
  const maps = W.map((ws) => fill(alignTokens(B.map((x) => alignKey(x.w)), ws.map((x) => alignKey(x.w)))));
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
  for (let i = 0; i < B.length; i++) {
    const b = cmpForm(B[i].w);
    const reads = maps.map((m, k) => (m[i] >= 0 ? W[k][m[i]].w : null));
    const votes = new Map<string, number>();
    for (const r of reads) if (r !== null) votes.set(cmpForm(r), (votes.get(cmpForm(r)) ?? 0) + 1);
    // a word the witnesses lack, where they go straight from the word before to the word after
    const group = (k: number) => sameScan.find((g) => g.includes(wits[k]))?.[0] ?? wits[k];
    const gaps = new Set(maps.flatMap((m, k) => (m[i] < 0 && i > 0 && i + 1 < B.length && m[i - 1] >= 0 && m[i + 1] === m[i - 1] + 1 ? [group(k)] : []))).size;
    const loc = where(i);
    const at = loc ? `pdf ${loc.page}\t${loc.box.join(",")}` : "pdf ?\t";
    // (the image witness must be one of the two, or have nothing there: the other two scans share their OCR's habits)
    const img = reads[0] === null ? null : cmpForm(reads[0]);
    // (two OCRs of one scan's images count as one reading: the agreement must reach a second scan or setting)
    const scans = (r: string) => new Set(reads.flatMap((x, k) => (x !== null && cmpForm(x) === r ? [sameScan.find((g) => g.includes(wits[k]))?.[0] ?? wits[k]] : []))).size;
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

/** An e-text's paragraphs (blank-line separated); a block whose every line is indented is verse (its lines kept). */
function pgParagraphs(s: string) {
  return s
    .split(/\n[ \t]*\n/)
    .filter((p) => p.trim())
    .map((p) => {
      const ls = p.split("\n").filter((l) => l.trim());
      const poem = ls.every((l) => /^ {2,}\S/.test(l));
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
      return { poem, t: poem ? ls.map(tidy).join("\n") : tidy(ls.join(" ")) };
    });
}

/** Paragraphs → verses: a verse block joins the paragraph before it, and a paragraph that goes on in small letters after it joins too. */
function joinPoems(ps: { poem: boolean; t: string }[]) {
  const out: string[] = [];
  let after = false;
  for (const p of ps) {
    if ((p.poem || (after && /^[a-z]/.test(p.t))) && out.length) out[out.length - 1] += `\n${p.t}`;
    else out.push(p.t);
    after = p.poem;
  }
  return out;
}

// ───────────────────────────── Iamblichus, On the Mysteries (Taylor) ─────────────────────────────

const IAMBLICHUS_WITS = ["b24884170", "iamblichusonmys00taylgoog", "iamblichusonmyst0000iamb"];
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI", "XXII", "XXIII", "XXIV", "XXV", "XXVI", "XXVII", "XXVIII", "XXIX", "XXX", "XXXI"];
/** Chapters in each Section, as printed. */
const IAMBLICHUS_CHAPTERS = [21, 11, 31, 13, 26, 7, 5, 8, 10, 8];
const IAMBLICHUS_READ = String.raw`
# Every place where two or more of the three scans' OCR agreed against the e-text (data/raw/gap-7/iamblichus-doubts.txt,
# 84 places) read on the page images of b24884170. 47 were the OCR's own (footnotes the alignment strayed into, marks,
# italics run together) and change nothing. The rest: the e-text's slips, and its silent corrections of the print, put
# back as printed. Kept as printed: "aud" (1 18:2), "comixture" (3 21:1), "beautful" (4 12:1), "ignornant" (5 11:1),
# "ferquently" (5 16:1), "sancity" (5 18:2), "occulations" (8 4:1). Words the print breaks at a line's end with a hyphen
# take the form the print sets mid-line: "where-/ever" (1 8:3, 3 14:5) → "wherever" (so mid-line, pdf 93, 172, 183,
# 210); "all-/perfect" (5 22:1) → "all-perfect" (so mid-line at 3 17:1, pdf 191; the print also has "all perfect" mid-line,
# pdf 77, 160). "Saïs" (8 5:1) has its diaeresis in the print (pdf 337-338). A speck before "faith" (3 26:2) is not a
# quotation mark.
0 1:5|Invocations,—likewise|Invocations, likewise
0 1:36|genethlialogy|genethliology
0 1:40|methods, which|methods which
1 4:4|genetically|generically
1 5:2|is hot of|is not of
1 7:1|by all-various measures|by all various measures
1 7:2|similitude, to|similitude to
1 10:4|genera, which|genera which
1 10:4|the Gods].|the Gods]
1 15:3|ourselves, with|ourselves with
1 18:2|immaterial and etherial|immaterial aud etherial
2 1:1|principles], of|principles] of
2 2:1|becoming, connascent|becoming connascent
2 2:1|being, assimilated|being assimilated
2 2:1|which, dæmons|which dæmons
2 2:1|angelic, order|angelic order
3 13:2|contact he produced|contact be produced
3 17:1|an all perfect manner|an all-perfect manner
5 22:1|and all perfect, and is united|and all-perfect, and is united
3 21:1|commixture|comixture
4 5:1|that, a fulfil|that a fulfil
4 12:1|It is, necessary|It is necessary
4 12:1|beautiful,|beautful,
5 10:2|For soul indeed|For soul, indeed
5 11:1|ignorant|ignornant
5 16:1|We also frequently|We also ferquently
5 18:2|sanctity.|sancity.
7 2:1|stem,|stern,
7 3:1|powers, from|powers from
7 4:1|can, scientifically|can scientifically
7 4:1|nations such|nations, such
8 1:1|of corporeal|or corporeal
8 2:1|himself unfolds himself, into|himself, unfolds himself into
8 3:1|power; of|power of
8 4:1|occultations|occulations
8 5:1|therefore these|therefore, these
8 6:1|affected.|effected.
9 6:1|the all-various life|the all various life
9 6:1|the all-various body|the all various body
10 6:1|self begotten|self-begotten
`;
/** Verses whose double quotation marks the print leaves open ("book chapter:verse"). */
const IAMBLICHUS_ODD: string[] = [];

async function iamblichus() {
  const body = await pg(72815);
  const a = body.search(/EPISTLE OF PORPHYRY\s*\n\s*TO THE\s*\n\s*EGYPTIAN ANEBO\./);
  const b = body.search(/\n\s*ADDITIONAL NOTES\.\s*\n/);
  if (a < 0 || b < 0) throw new Error("iamblichus: start or end not found");
  // (the one side-note, a footnote set in the margin, and its mark)
  const text = body.slice(a, b).replace(/\s*\[Sidenote A: [^\]]*\]\s*/, " ").replace(/\[A\]/, "");
  if (/Sidenote|\[[A-Z]\]/.test(text)) throw new Error("iamblichus: a side-note left");
  const answer = text.search(/\n\s*=Iamblichus\[22\] on the Mysteries, &c\.=/);
  const s1 = text.search(/\n\s*SECTION I\.\s*\n/);
  if (answer < 0 || s1 < answer) throw new Error("iamblichus: the answer's title not found");
  const verses = new Map<string, string>();
  // Porphyry's Epistle (book 0): its greeting line, then paragraphs
  const ep = text.slice(0, answer).replace(/^EPISTLE OF PORPHYRY\s*\n\s*TO THE\s*\n\s*EGYPTIAN ANEBO\.\s*\n/, "");
  joinPoems(pgParagraphs(ep)).forEach((t, i) => verses.set(`0 1:${i + 1}`, t));
  // the ten Sections
  const parts = text.slice(s1).split(/\n\s*SECTION ([IVX]+)\.\s*\n/);
  let sec = 0;
  for (let k = 1; k < parts.length; k += 2) {
    sec++;
    if (parts[k] !== ROMAN[sec - 1]) throw new Error(`iamblichus: section ${parts[k]} out of order`);
    const chs = parts[k + 1].split(/(?:^|\n)\s*CHAP\. ([IVXL]+)\.\s*\n/);
    if (chs[0].trim()) throw new Error(`iamblichus: text before chapter I of section ${sec}: ${chs[0].slice(0, 80)}`);
    let ch = 0;
    for (let j = 1; j < chs.length; j += 2) {
      ch++;
      if (chs[j] !== ROMAN[ch - 1]) throw new Error(`iamblichus: section ${sec} chapter ${chs[j]} out of order`);
      joinPoems(pgParagraphs(chs[j + 1])).forEach((t, i) => verses.set(`${sec} ${ch}:${i + 1}`, t));
    }
    if (ch !== IAMBLICHUS_CHAPTERS[sec - 1]) throw new Error(`iamblichus: section ${sec} has ${ch} chapters, expected ${IAMBLICHUS_CHAPTERS[sec - 1]}`);
  }
  if (sec !== 10) throw new Error(`iamblichus: ${sec} sections`);
  for (const [k, t] of verses) verses.set(k, t.replace(/ ?— ?/g, "—"));
  await writeFile(rawPath("iamblichus-text.tsv"), [...verses].map(([ref, t]) => `${ref}\t${shown(t)}`).join("\n") + "\n");
  await compareWithScans("iamblichus", verses, IAMBLICHUS_WITS);
  if (unread(IAMBLICHUS_READ)) return console.log("iamblichus: not read yet, dump only");
  applyRead("iamblichus", IAMBLICHUS_READ, verses);
  await resetVersion("iamblichus-mysteries", "taylor-iamblichus");
  const odd = new Set(IAMBLICHUS_ODD);
  let words = 0;
  const book = (n: number) => (n === 0 ? "epistle-to-anebo" : `mysteries-${n}`);
  for (let n = 0; n <= 10; n++) {
    const count = n === 0 ? 1 : IAMBLICHUS_CHAPTERS[n - 1];
    const chapters: Chapter[] = Array.from({ length: count }, (_, c) => ({
      verses: [...verses].filter(([k]) => k.startsWith(`${n} ${c + 1}:`)).map(([k, t]) => ({ v: k.split(":")[1], t })),
    }));
    words += await writeBook("iamblichus-mysteries", "taylor-iamblichus", book(n), chapters, count, new Set([...odd].map((k) => k.replace(/^(\d+) /, (_, x: string) => `${book(+x)} `))));
  }
  console.log(`iamblichus: ${words} words in all`);
}

// ───────────────────────────── Porphyry, On the Cave of the Nymphs (Taylor) ─────────────────────────────

/**
 * The image witness first: archive.org's OCR of the scan selectworksporp00taylgoog; then a second OCR (Tesseract) of the
 * same page images, uploaded again as select-works-of-porphyry-containing-his-four-books-on-abstinence-from-animal-foo
 * (cached as select-works-tess); then the 1917 reprint of Taylor's Cave (London: J. M. Watkins, onthecaveoftheny00porpuoft),
 * another setting of the same words. (The other 1823 scan, b28747197, was read by its OCR as Greek and is no use.)
 */
const CAVE_WITS = ["selectworksporp00taylgoog", "select-works-tess", "onthecaveoftheny00porpuoft"];
const CAVE_READ = String.raw`
# The six places where the scan's OCR and the 1917 reprint's agreed against the e-text, read on the page images of
# selectworksporp00taylgoog: all six are note marks or Greek the OCR left out; the e-text stands. Then the e-text's
# slips found by independent proofreaders reading whole sections on the page images:
1:3|as likewise to Nymphs, on account|as likewise to Nymphs; on account
1:13|For he says.|For he says,
1:1|pliable matter, but|pliable matter; but
# 1:7 "generation. For water": the print has a gap where the full stop failed to print (pdf 206); read as intended.
# 1:6 "[ηεροειδης],": a note mark on the bracket hides whether a comma stands under it; the e-text's comma stands.
`;
const CAVE_ODD: string[] = [];

async function cave() {
  const body = await pg(77014);
  const a = body.search(/\nON THE CAVE OF THE NYMPHS, IN THE THIRTEENTH BOOK OF THE ODYSSEY\.\n/);
  // (the essay ends where its footnotes begin)
  const b = body.search(/\nFOOTNOTES:\n+\[116\] This Cronius/);
  if (a < 0 || b < 0) throw new Error("cave: start or end not found");
  const text = body.slice(body.indexOf("\n", a + 1) + 1, b);
  const ps = pgParagraphs(text);
  const verses = new Map<string, string>();
  let sec = 0;
  for (const p of ps) {
    const m = /^(\d+)\. ([\s\S]*)$/.exec(p.t);
    if (!p.poem && m) {
      if (+m[1] !== sec + 1) throw new Error(`cave: section ${m[1]} after ${sec}`);
      sec++;
      verses.set(`1:${sec}`, m[2]);
      continue;
    }
    if (!sec) throw new Error(`cave: text before section 1: ${p.t.slice(0, 60)}`);
    // (a verse quotation and its prose stand apart as paragraphs; the lines of verse stay lines)
    verses.set(`1:${sec}`, `${verses.get(`1:${sec}`)}\n\n${p.t}`);
  }
  if (sec !== 18) throw new Error(`cave: ${sec} sections, expected 18`);
  for (const [k, t] of verses) verses.set(k, t.replace(/ ?— ?/g, "—"));
  await writeFile(rawPath("cave-text.tsv"), [...verses].map(([ref, t]) => `${ref}\t${shown(t)}`).join("\n") + "\n");
  await compareWithScans("cave", verses, CAVE_WITS, [["selectworksporp00taylgoog", "select-works-tess"]]);
  if (unread(CAVE_READ)) return console.log("cave: not read yet, dump only");
  applyRead("cave", CAVE_READ, verses);
  await resetVersion("porphyry-cave-nymphs", "taylor-cave");
  const chapters: Chapter[] = [{ verses: [...verses].map(([k, t]) => ({ v: k.split(":")[1], t })) }];
  await writeBook("porphyry-cave-nymphs", "taylor-cave", "cave-of-the-nymphs", chapters, 1, new Set(CAVE_ODD.map((k) => `cave-of-the-nymphs ${k}`)));
}

// ───────────────────────────── Porphyry to Marcella (Zimmern) ─────────────────────────────

const MARCELLA_BASE = "cu31924029006141";
/** Two other scans of the 1896 printing. */
const MARCELLA_WITS = [
  { id: "porphyryphiloso00garngoog" },
  { id: "zimmern-marcella-1896" }, // (archive.org zimmern-letter-to-his-wife-marcella-en-1896: IA_ALIAS)
];
const MARCELLA_READ = String.raw`
# Every section read in full on the page images of cu31924029006141 (pdf 58-84) by one reader. Page numbers, running
# heads and a signature ("E") the vote left in the text are taken out; Zimmern's spaced points of omission are kept as
# printed (". . . ."). The first words of the letter, in small capitals ("I CHOSE"), are written "I chose". The displayed
# line of verse in 1:5 keeps its line. One paragraph break restored (1:24, "There are four"). A missing space after a
# comma ("ours,and", 1:2) is a typesetting slip and is closed up as "ours, and". Damaged type read as intended: "G od"
# (1:32). The print's "[Here the MS. ends abruptly.]" after 1:35 is Zimmern's note and is left out.
1:1|I cHosE|I chose
1:1|on your behalf|on your behalf.
1:2|ours,and|ours, and
1:5|thy house, And keep all things in safety, "left|thy house,\n"And keep all things in safety,"\nleft
1:5|does\ not|does not
1:7|But S8 other|But other
1:9|since the 60 divine|since the divine
1:10|unity to 6i which|unity to which
1:10|'Thou shouldst|Thou shouldst
1:11|image..... Now|image. . . . Now
1:14|godless,,|godless,
1:14|the body godless|the body as godless
1:15|opinions, cannot|opinions cannot
1:15|itis|it is
1:15|better keep|better to keep
1:15|Nowa man|Now a man
1:16|soul 65 E upward|soul upward
1:16|'The wicked|The wicked
1:16|Tis not his|'Tis not his
1:16|'Thus the wise|Thus the wise
1:16|how to pray,|how to pray.
1:23|attainto God. Noris is it|attain to God. Nor is it
1:24|acceptable. There are four|acceptable.\n\nThere are four
1:27|'The true|The true
1:27|through the 73 PORPHYRY the grievous|through the grievous
1:30|"Tis hard, too|'Tis hard, too
1:32|on_ towards|on towards
1:33|woman,,|woman,
1:35|Th who|They who
1:35|by intemperance 78 TO MARCELLA temperance.... correct the vice of thy nature..... If|by intemperance . . . . correct the vice of thy nature. . . . . If
1:35|share of honour.... for|share of honour . . . . for
1:35|thy piety. and|thy piety. And . . . .
`;
const MARCELLA_ODD: string[] = [];

async function marcella() {
  const pages = djvuLines(await iaXml(MARCELLA_BASE));
  // the letter begins under its second heading, at "I. I CHOSE thee"; it ends where the manuscript breaks off
  const first = pages.findIndex((ls) => ls.some((l) => /^I\.\s+I\s+CHOSE/.test(l.t.trim())));
  if (first < 0) throw new Error("marcella: start not found");
  const lines: (DLine & { key: string })[] = [];
  let sec = 0;
  let done = false;
  for (let p = first; p < pages.length && !done; p++) {
    for (const l of pages[p].slice().sort((x, y) => x.top - y.top)) {
      const t = l.t.trim();
      if (/^(PORPHYRY\s+THE\s+PHILOSOPHER|TO\s+MARC\s*ELLA)$/.test(t)) continue; // running heads
      if (/^[\dnIl]{1,3}$/.test(t)) continue; // page numbers
      if (/^\[?here\s+the\s+MS/i.test(t)) {
        done = true;
        break;
      }
      // the section number ("I.", "II.", "1 6.", "15-": the OCR's readings of 1., 11., 16., 15.)
      const m = /^([\dIl](?: ?[\dIl])?)[.,-]\s+(.*)$/.exec(t);
      if (m && +m[1].replace(/ /g, "").replace(/[Il]/g, "1") === sec + 1) {
        sec++;
        lines.push({ ...l, t: m[2], key: `1:${sec}` });
        continue;
      }
      if (!sec) continue;
      lines.push({ ...l, key: `1:${sec}` });
    }
  }
  if (sec !== 35) throw new Error(`marcella: ${sec} sections, expected 35`);
  const vocab = await englishVocab();
  const wtexts = await Promise.all(MARCELLA_WITS.map((w) => iaText(w.id)));
  const join = hyphenRule(lines.map((l) => l.t).join("\n"), wtexts, vocab);
  const words = lineWords(lines.map((l) => ({ t: l.t, kind: l.key })), join);
  const witnesses: Witness[] = MARCELLA_WITS.map((w, k) => ({ name: w.id, words: tokens(wtexts[k], join) }));
  const r = settle(words.map((x) => x.w), words.map((x) => lines[x.line].page), witnesses, vocab);
  console.log(`marcella: ${words.length} words; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  const around = (i: number) => words.slice(Math.max(0, i - 5), i + 6).map((x, k) => (k === Math.min(5, i) ? `[${x.w}]` : x.w)).join(" ");
  await writeFile(
    rawPath("marcella-doubts.txt"),
    r.doubts.map((d) => `${lines[words[d.at].line].key}\tpdf ${lines[words[d.at].line].page}\t${d.kind}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n") + "\n",
  );
  const out = lines.map(() => [] as string[]);
  words.forEach((x, i) => out[x.line].push(...r.out[i]));
  const verses = new Map<string, string>();
  const pageOf = new Map<string, number[]>();
  lines.forEach((l, i) => {
    const t = out[i].join(" ").replace(/ +([,;:.!?])/g, "$1").trim();
    if (!t) return;
    verses.set(l.key, verses.has(l.key) ? `${verses.get(l.key)} ${t}` : t);
    pageOf.set(l.key, [...new Set([...(pageOf.get(l.key) ?? []), l.page])]);
  });
  // (the next section's number, which the vote put in from a witness at a section's end)
  for (const [k, t] of verses) verses.set(k, t.replace(/ [\dIl]{1,2}[.,]$/, ""));
  for (const [k, t] of verses) verses.set(k, quotes(t).replace(/ +([,;:.!?])/g, "$1").replace(/ ?— ?/g, "—").replace(/ {2,}/g, " ").trim());
  await writeFile(rawPath("marcella-text.tsv"), [...verses].map(([ref, t]) => `${ref}\tpdf ${pageOf.get(ref)!.join(",")}\t${shown(t)}`).join("\n") + "\n");
  if (unread(MARCELLA_READ)) return console.log("marcella: not read yet, dump only");
  applyRead("marcella", MARCELLA_READ, verses);
  await resetVersion("porphyry-marcella", "zimmern-marcella");
  const chapters: Chapter[] = [{ verses: [...verses].map(([k, t]) => ({ v: k.split(":")[1], t })) }];
  await writeBook("porphyry-marcella", "zimmern-marcella", "letter-to-marcella", chapters, 1, new Set(MARCELLA_ODD.map((k) => `letter-to-marcella ${k}`)));
}

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = {
  iamblichus,
  cave,
  marcella,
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
