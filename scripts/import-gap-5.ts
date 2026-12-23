/**
 * Gap list, batch 5 (docs/missing-texts-gap-list.md): public-domain texts from traditions the site does not hold yet.
 *
 *   npx tsx scripts/import-gap-5.ts                (all)
 *   npx tsx scripts/import-gap-5.ts amatongo       (some)
 *
 *   amatongo, diviners, abatakati
 *             The Religious System of the Amazulu, Parts II-IV (Henry Callaway, Springvale, Natal: J. A. Blair; London:
 *             Trübner, 1868-70): Part II "Amatongo; or, Ancestor Worship", Part III "Izinyanga Zokubula; or, Diviners",
 *             Part IV "Abatakati; or, Medical Magic, and Witchcraft". The English column only, Callaway's translation of
 *             the accounts dictated to him in isiZulu, built as Part I is in scripts/import-gap-4.ts: one chapter for each
 *             of the sections the print heads across both columns. Base: archive.org's OCR of the scan
 *             relamazulu00calluoft (the 1870 collected issue, in the Folk-Lore Society's 1884 binding of the same sheets),
 *             from its djvu.xml; each word settled by a vote of the English column of three other scans of the same
 *             sheets; then every paragraph read in full on the page images (<PART>_READ). The isiZulu column,
 *             Callaway's own remarks set across the page, the footnotes and the signatures are left out. Where a
 *             paragraph's line is lost in the base scan, it is read in the other scans (Part II, 13:18). The book stops
 *             in mid-sentence at the foot of p. 448: Part IV was never finished, and the text ends where the print does.
 *   plotinus2 Plotinus, the Second Ennead (Stephen MacKenna, "Plotinus: Psychic and Physical Treatises; comprising the
 *             Second and Third Enneads", London: Philip Lee Warner, publisher to the Medici Society, 1921): the nine
 *             tractates of the Second Ennead (the volume prints the Third first), each verse one of MacKenna's numbered
 *             sections, his paragraphs kept inside it. Base: archive.org's OCR of the scan plotinuspsychicp00plotuoft,
 *             from its djvu.xml; each word settled by a vote of the OCR of two other scans of the 1921 printing; then
 *             every section read in full on the page images (PLOTINUS_READ). The Third Ennead, the contents, the note on
 *             the order of the tractates and the footnotes are left out.
 *
 * Raw downloads: data/raw/gap-5/ (scans/: the OCR files and base PDFs; img/<key>/pNNN.png: the page images the readers
 * used; <name>-doubts.txt and <name>-text.tsv: what the readers worked from). The prints' own misprints are kept as
 * printed; only the OCR's departures from the print are corrected, and damaged type is read as intended (listed in the
 * READ tables).
 * → data/texts/<work>/<version>/<book>/<n>.json
 */
import { writeFileSync } from "node:fs";
import { rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { cached, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { englishVocab, keyOf } from "./lib/ocr-merge";
import { djvuLines, hyphenRule, lineWords, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";

const RAW = "gap-5";
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const rightOf = (l: DLine) => Math.max(...l.boxes.map((b) => b[2]));
type Chapter = { title: string; verses: Verse[]; note?: string };

/** The hard checks every verse must pass before it is written. */
function check(where: string, t: string, oddQuotesOk = false) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (!oddQuotesOk && (t.match(/"/g) ?? []).length % 2) throw new Error(`${where}: unbalanced double quotation marks: ${t.slice(0, 160)}`);
  if (!oddQuotesOk && /[“”]/.test(t) && (t.match(/“/g) ?? []).length !== (t.match(/”/g) ?? []).length) throw new Error(`${where}: unbalanced curly double quotation marks: ${t.slice(0, 160)}`);
  if (/\[\d+\]|_|\{\{|<\/?[a-z]+(?:\s+[a-z-]+=|\s*\/?>)|&[a-z]+;|\^|¶/.test(t)) throw new Error(`${where}: markup left: ${t.slice(0, 120)}`);
  // note figures left glued to a word or a stop
  if (/[a-z][,;:.!?'"]?\d|\d[a-z]/i.test(t.replace(/\b\d+(?:st|nd|rd|th)\b/g, ""))) throw new Error(`${where}: a figure stuck to a word (a note mark?): ${t.slice(0, 160)}`);
  // (one blank line inside a verse is allowed: a paragraph break inside a section)
  // (the print's spaced points of omission, ". . .", are not a stop set apart)
  if (/ {2}|^\s|\s$| [,;:.!?]|\n\n\n|^\n|\n$| \n|\n /.test(t.replace(/ ?\.(?: \.)+(?: (?=[,;:.]))?/g, "."))) throw new Error(`${where}: spacing: ${JSON.stringify(t.slice(0, 120))}`);
}

async function writeBook(work: string, version: string, book: string, chapters: Chapter[], expect?: number, oddQuotes = new Set<string>()) {
  if (expect !== undefined && chapters.length !== expect) throw new Error(`${work}/${book}: ${chapters.length} chapters, expected ${expect}`);
  for (const [i, c] of chapters.entries()) {
    if (!c.verses.length) throw new Error(`${work}/${book} ${i + 1}: empty`);
    for (const v of c.verses) check(`${work}/${book} ${i + 1}:${v.v}`, v.t, oddQuotes.has(`${i + 1}:${v.v}`));
  }
  // the allow-list must itself be true: every verse in it really is unbalanced
  for (const k of oddQuotes) {
    const [c, v] = k.split(":").map(Number);
    const x = chapters[c - 1]?.verses.find((y) => +y.v === v);
    if (!x || (x.t.match(/"/g) ?? []).length % 2 === 0) throw new Error(`${work}/${book} ${k}: listed as unbalanced in the print, but it is not`);
  }
  for (const [i, c] of chapters.entries()) await writeChapter(work, version, book, i + 1, c.verses, c.note, c.title);
  const words = chapters.reduce((n, c) => n + c.verses.reduce((m, v) => m + v.t.split(/\s+/).length, 0), 0);
  console.log(`${work.padEnd(22)} ${version.padEnd(18)} ${book.padEnd(20)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses ${String(words).padStart(7)} words`);
}

// ───────────────────────────── scans ─────────────────────────────

const iaUrl = (id: string, file: string) => `https://archive.org/download/${id}/${encodeURIComponent(file)}`;
const iaText = (id: string, file: string) => cached(`${RAW}/scans`, `${id}.txt`, iaUrl(id, file)).then((t) => t.replace(/\r/g, ""));
const iaXml = (id: string, file: string) => cached(`${RAW}/scans`, `${id}_djvu.xml`, iaUrl(id, file));
const rawPath = (...p: string[]) => path.join(ROOT, "data", "raw", RAW, ...p);

/** A line of the base reading that belongs to a verse: its key, and what joins it to the line before in that verse. */
type VLine = DLine & { key: string; sep?: string };

/** The base's lines settled word by word by the witnesses (scripts/lib/ocr-settle.ts); the unsettled → <name>-doubts.txt. */
async function settleLines(name: string, lines: VLine[], wits: { id: string; file: string; weight?: number; text?: string }[], lostHyphens = false) {
  const vocab = await englishVocab();
  const wtexts = await Promise.all(wits.map((w) => w.text ?? iaText(w.id, w.file)));
  if (lostHyphens) {
    // a word broken at a line's end whose hyphen the base OCR lost ("Unku" / "lunkulu"): put back where the joined
    // word stands whole in a witness or the dictionary
    const whole = new Set(wtexts.flatMap((t) => t.replace(/([A-Za-z])[-‐¬]\s*\n\s*(?=[a-z])/g, "$1").split(/\s+/).map(keyOf)));
    let n = 0;
    lines = lines.map((l, i) => {
      const nx = lines[i + 1];
      const a = /([A-Za-z]+)$/.exec(l.t)?.[1];
      const b = nx && nx.key === l.key ? /^([a-z]+)/.exec(nx.t)?.[1] : undefined;
      if (!a || !b || /[-‐¬]$/.test(l.t)) return l;
      const j = keyOf(a + b);
      if (whole.has(j) || (vocab.has(j) && !(vocab.has(keyOf(a)) && vocab.has(keyOf(b))))) {
        n++;
        return { ...l, t: `${l.t}-` };
      }
      return l;
    });
    console.log(`${name}: ${n} lost line-end hyphens put back`);
  }
  const join = hyphenRule(lines.map((l) => l.t).join("\n"), wtexts, vocab);
  const words = lineWords(lines.map((l) => ({ t: l.t, kind: l.key })), join);
  const witnesses: Witness[] = wits.map((w, k) => ({ name: w.id, words: tokens(wtexts[k], join), weight: w.weight }));
  const r = settle(words.map((x) => x.w), words.map((x) => lines[x.line].page), witnesses, vocab);
  console.log(`${name}: ${words.length} words; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  const around = (i: number) => words.slice(Math.max(0, i - 5), i + 6).map((x, k) => (k === Math.min(5, i) ? `[${x.w}]` : x.w)).join(" ");
  await writeFile(
    rawPath(`${name}-doubts.txt`),
    r.doubts.map((d) => `${lines[words[d.at].line].key}\tpdf ${lines[words[d.at].line].page}\t${d.kind}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n") + "\n",
  );
  const out = lines.map(() => [] as string[]);
  words.forEach((x, i) => out[x.line].push(...r.out[i]));
  return lines.map((l, i) => ({ ...l, t: out[i].join(" ").replace(/ +([,;:.!?])/g, "$1").trim() }));
}

/** Settled lines → verses (each line joined to the one before by its sep), with the pages each verse stands on. */
function gather(settled: VLine[], tidy: (t: string) => string) {
  const verses = new Map<string, string>();
  const pages = new Map<string, number[]>();
  for (const l of settled) {
    if (!l.t) continue;
    verses.set(l.key, verses.has(l.key) ? `${verses.get(l.key)}${l.sep ?? " "}${l.t}` : l.t);
    pages.set(l.key, [...(pages.get(l.key) ?? []), l.page]);
  }
  // a section or stanza number the vote put in from a witness, at a paragraph's end (the readers check every verse)
  let cut = 0;
  for (const [k, t] of verses)
    verses.set(
      k,
      tidy(t)
        .split("\n\n")
        .map((x) => x.replace(/ [\dIl]{1,2}[.,;:]$/, () => (cut++, "")))
        .join("\n\n"),
    );
  if (cut) console.log(`(${cut} stray section or stanza numbers taken off paragraph ends)`);
  return { verses, pages };
}
const tidyProse = (t: string) =>
  t
    .split("\n")
    .map((x) => quotes(x).replace(/ +([,;:.!?])/g, "$1").replace(/ ?— ?/g, "—").replace(/ {2,}/g, " ").trim())
    .join("\n");

/** What a dump shows for a verse's breaks: " / " a line break, " ¶ " a paragraph break. */
const shown = (t: string) => t.replace(/\n\n/g, " ¶ ").replace(/\n/g, " / ");

/**
 * Readings from the page images, one per line: "ref|as the vote left it|as printed" ("#" lines are notes; "\n" is a
 * line break, "\n\n" a paragraph break, "¦" a "|"). The old text must stand exactly once in the verse; "ref|=|text"
 * replaces the whole verse, "ref|-|" deletes it. Every row must be used.
 */
function applyRead(name: string, table: string, verses: Map<string, string>) {
  let n = 0;
  const failed: string[] = [];
  for (const row of table.split("\n")) {
    if (!row.trim() || row.startsWith("#")) continue;
    const [ref, bad, good] = row.split("|").map((x) => x.replace(/\\n/g, "\n").replace(/¦/g, "|"));
    if (good === undefined) throw new Error(`${name}: bad row ${row}`);
    if (bad === "+") {
      // a verse the parse missed, put in after the one named before the "+" (e.g. 9:3+1 after 9:3)
      if (verses.has(ref) || !ref.includes("+")) throw new Error(`${name}: bad insertion ${ref}`);
      const after = ref.replace(/\+\d+$/, (x) => (+x.slice(1) > 1 ? `+${+x.slice(1) - 1}` : ""));
      if (!verses.has(after)) throw new Error(`${name}: ${ref}: no verse ${after} to follow`);
      const all = [...verses];
      all.splice(all.findIndex(([k]) => k === after) + 1, 0, [ref, good]);
      verses.clear();
      for (const [k2, v2] of all) verses.set(k2, v2);
      n++;
      continue;
    }
    const t = verses.get(ref);
    if (t === undefined) throw new Error(`${name}: no verse ${ref}`);
    if (bad === "=") verses.set(ref, good);
    else if (bad === "-") {
      if (good) throw new Error(`${name} ${ref}: a deletion row has text`);
      verses.delete(ref);
    } else {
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

/** A text dump for the readers: ref, PDF page(s), text. */
async function dump(name: string, verses: Map<string, string>, pages: Map<string, number[]>) {
  await writeFile(rawPath(`${name}-text.tsv`), [...verses].map(([ref, t]) => `${ref}\tpdf ${[...new Set(pages.get(ref) ?? [])].join(",")}\t${shown(t)}`).join("\n") + "\n");
}

/** Before the readers' table is filled, an import only writes the dumps. */
const unread = (table: string) => !table.split("\n").some((r) => r.trim() && !r.startsWith("#"));

/** Line spacing of the body type (median gap between neighbouring lines within the given band). */
const stepOf = (pages: DLine[][], lo: number, hi: number) =>
  median(pages.flatMap((ls) => { const s = ls.slice().sort((a, b) => a.top - b.top); return s.slice(1).map((l, k) => l.top - s[k].top); }).filter((d) => d > lo && d < hi));

/**
 * A page's lines in blocks (split where the space is over 1.25 lines); a block of two or more lines set closer than
 * the body type (median gap under 0.88 of it) is small type: notes, comments, footnotes.
 */
function smallType(ls: DLine[], step: number) {
  const small = new Set<DLine>();
  let block: DLine[] = [];
  const close = () => {
    if (block.length >= 2 && median(block.slice(1).map((l, k) => l.top - block[k].top)) < step * 0.88) for (const l of block) small.add(l);
    block = [];
  };
  for (const [k, l] of ls.entries()) {
    if (k > 0 && l.top - ls[k - 1].top > step * 1.25) close();
    block.push(l);
  }
  close();
  return small;
}


// ───────────────────────────── The Religious System of the Amazulu, Parts II-IV (Callaway) ─────────────────────────────

const CALLAWAY_BASE = { id: "relamazulu00calluoft", xml: "relamazulu00calluoft_djvu.xml" };
/** Other scans of the same sheets (the part issues and the 1870 collected issue): their English column, from the djvu.xml. */
const CALLAWAY_WITS = [
  { id: "ReligiousSystemOfTheAmazulu", xml: "TheReligiousSystemOfTheAmazulu_djvu.xml" },
  { id: "religioussystem00callgoog", xml: "religioussystem00callgoog_djvu.xml" },
  { id: "religioussystem04callgoog", xml: "religioussystem04callgoog_djvu.xml" },
];
type Part = {
  work: string;
  version: string;
  book: string;
  /** the English column's first line (and words from its second, for a witness whose OCR garbles the first) */
  first: RegExp;
  second: RegExp;
  /** the part's own title, for the accounts before its first heading */
  opening: string;
  read: string;
  starts: [string, string][];
  noted: string[];
  odd: string[];
};

type Col = { eng: DLine; account: boolean; heading?: string }[];
/**
 * The English column of a part (pages first..last-1) in reading order. A heading set across both columns (centred, in
 * italics: "The Initiation of a Diviner.") opens a new section, marked on the next English line. No line of these OCRs
 * runs across both columns; the footnotes and Callaway's remarks, set across the page, are left out.
 */
function englishColumn2(pages: DLine[][], first: number, last: number) {
  const out: Col = [];
  let pending: string | undefined = "";
  for (let p = first; p < last; p++) {
    let ls = pages[p].slice().sort((a, b) => a.top - b.top).filter((l) => /[A-Za-z]/.test(l.t));
    // the running head (in capitals, with the page number; the OCR may read a capital as a small letter)
    const caps = (t: string) => (t.match(/[A-Z]/g) ?? []).length / Math.max(1, (t.match(/[A-Za-z]/g) ?? []).length);
    if (ls.length && (!/[a-z]{2}/.test(ls[0].t) || caps(ls[0].t) >= 0.6)) ls = ls.slice(1);
    if (!ls.length) continue;
    const L = Math.min(...ls.map((l) => l.x));
    const R = Math.max(...ls.map(rightOf));
    const mid = (L + R) / 2;
    const kind = (l: DLine) => (l.x > mid - 60 ? "eng" : rightOf(l) < mid + 60 ? "zulu" : "wide");
    let lastHead = -1;
    for (const [k, l] of ls.entries()) {
      const t = l.t.trim();
      const w = rightOf(l) - l.x;
      const centred = Math.abs((l.x + rightOf(l)) / 2 - mid) < 45 && w < (R - L) * 0.7 && l.x < mid - 25 && rightOf(l) > mid + 25;
      if (centred && /^[A-Z"'‘“(]/.test(t) && /[a-z]{2}/.test(t) && !/^\d/.test(t)) {
        pending = lastHead === k - 1 && pending ? `${pending} ${t}` : t;
        lastHead = k;
        if (process.env.SHOW) console.log(`callaway: heading pdf ${p}: ${t}`);
        continue;
      }
      if (kind(l) !== "eng" || !/[a-z]{2}/.test(l.t)) continue;
      const account = pending !== undefined;
      out.push(account ? { eng: l, account, heading: pending } : { eng: l, account });
      pending = undefined;
    }
  }
  return out;
}

const PART_BOUNDS = (ps: DLine[][], part: Part) => {
  let f = ps.findIndex((ls) => ls.some((l) => part.first.test(l.t)));
  if (f < 0) f = ps.findIndex((ls) => ls.some((l) => part.second.test(l.t)));
  if (f < 0) return undefined; // (a scan of the part issues that stops before this part)
  const e = ps.findIndex((ls, i) => i > f && ls.some((l) => /^PART\s+[IVlY1]+\.?$|^INDEX\.?$/.test(l.t.trim())));
  return [f, e < 0 ? ps.length : e];
};

async function callawayPart(part: Part) {
  const pages = djvuLines(await iaXml(CALLAWAY_BASE.id, CALLAWAY_BASE.xml));
  const bounds = PART_BOUNDS(pages, part);
  if (!bounds) throw new Error(`callaway: ${part.book}: no start in the base`);
  const [first, last] = bounds;
  console.log(`callaway ${part.book}: pdf ${first}-${last - 1}`);
  const wits: { id: string; text: string }[] = [];
  for (const w of CALLAWAY_WITS) {
    const ps = djvuLines(await iaXml(w.id, w.xml));
    const wb = PART_BOUNDS(ps, part);
    if (!wb) {
      console.log(`callaway ${part.book}: ${w.id} does not have this part`);
      continue;
    }
    const [f, e] = wb;
    console.log(`callaway ${part.book}: ${w.id} pdf ${f}-${e - 1}`);
    wits.push({ id: w.id, text: englishColumn2(ps, f, e).map((x) => x.eng.t).join("\n") });
  }
  const col = englishColumn2(pages, first, last);
  const lines: VLine[] = [];
  const heads = new Map<string, string>(); // the heading over a section, by its first paragraph's key
  let acc = 0;
  let par = 0;
  for (const [k, { eng: l, account, heading }] of col.entries()) {
    if (account) {
      acc++;
      par = 0;
    }
    const prev = k > 0 && col[k - 1].eng.page === l.page ? col[k - 1].eng : undefined;
    const next = k + 1 < col.length && col[k + 1].eng.page === l.page ? col[k + 1].eng : undefined;
    const near = [prev, next].filter((x): x is DLine => !!x && rightOf(x) - x.x > 400).map((x) => x.x);
    if (account || (near.length && l.x - Math.min(...near) > 45) || !par) par++;
    if (account) heads.set(`${acc}:${par}`, heading || part.opening);
    const t = l.t.trim().replace(/([A-Za-z.,;:!?'")\]])\d{1,3}(?=\s|$|[,;:.!?'")])/g, "$1");
    lines.push({ ...l, t, key: `${acc}:${par}` });
  }
  console.log(`callaway ${part.book}: ${acc} sections`);
  const settled = await settleLines(`callaway-${part.book}`, lines, wits.map((w) => ({ id: w.id, file: "", text: w.text })), true);
  const { verses, pages: pageOf } = gather(settled, tidyProse);
  await dump(`callaway-${part.book}`, verses, pageOf);
  writeFileSync(rawPath(`callaway-${part.book}-heads.tsv`), [...heads].map(([k, h]) => `${k}\t${h}`).join("\n") + "\n");
  if (unread(part.read)) return console.log(`callaway ${part.book}: not read yet, dump only`);
  applyRead(`callaway-${part.book}`, part.read, verses);
  // the small capitals that open an account are set in ordinary case ("THE account of" → "The account of", "I ONCE went")
  for (const [k, t] of verses) {
    const m = /^((?:[A-Z]+ )*?[A-Z]{2,})(?= [a-z])/.exec(t);
    if (!m) continue;
    const lc = m[1].split(" ").map((w, i) => (w === "I" ? w : i === 0 ? w[0] + w.slice(1).toLowerCase() : w.toLowerCase())).join(" ");
    console.log(`callaway ${part.book} ${k}: small capitals "${m[1]}" → "${lc}"`);
    verses.set(k, lc + t.slice(m[1].length));
  }
  // the sections begin where the readers found each heading on the page images (part.starts); verses numbered afresh
  if (!part.starts.length || part.starts[0][0] !== [...verses.keys()][0]) throw new Error(`callaway ${part.book}: section starts`);
  for (const [k] of part.starts) if (!verses.has(k)) throw new Error(`callaway ${part.book}: no verse ${k} to start a section`);
  const starts = new Map(part.starts);
  const chapters: Chapter[] = [];
  const odd = new Set<string>();
  for (const [k, t] of verses) {
    if (starts.has(k)) chapters.push({ title: starts.get(k)!, verses: [], ...(part.noted.includes(k) ? { note: CALLAWAY_NOTE } : {}) });
    const c = chapters.at(-1)!;
    c.verses.push({ v: String(c.verses.length + 1), t });
    if (part.odd.includes(k)) odd.add(`${chapters.length}:${c.verses.length}`);
  }
  for (const k of part.noted) if (!starts.has(k)) throw new Error(`callaway ${part.book}: noted ${k} is not a section start`);
  if (odd.size !== part.odd.length) throw new Error(`callaway ${part.book}: odd-quote keys not all found`);
  await resetVersion(part.work, part.version);
  await writeBook(part.work, part.version, part.book, chapters, part.starts.length, odd);
}

const CALLAWAY_NOTE = "This section, recorded in the 1860s, uses terms and comparisons now considered offensive. It is reproduced unaltered as a record of the text and its translation; this site does not endorse them.";

const AMATONGO_READ = String.raw`
# Every paragraph of the English column read in full on the page images of relamazulu00calluoft by three readers (pdf 136-180,
# 180-220, 220-263). Note matter the layout pass let through (notes 17 and 21) is deleted.
# ── pp. 127-171 (pdf 136-180), REFs 1:1-9:2: one reader. Kept as printed: "Son of So-and so" (2:27), "Onkulunkulu" (2:7, the print's plural). Broken type read as intended: "thê" (6:2), "nóne" (5:3). 2:26 and 2:28 are note 17 (deleted). Quotes open in the print: 2:2. ──
1:3|Umvelinangi, Unkulunkulu|Umvelinqangi, Unkulunkulu
1:4|because Umvelinangi|because Umvelinqangi
1:5|army 1"|army?"
1:7|fight I So|fight? So
1:7|angry 1 Have|angry? Have
1:7|village t has|village? has
1:8|Amatonga|Amatongo.
1:10|anything V When|anything?" When
1:11|other people T For those who have not died say," The Amadhlozi of So-and-so have been conquered by the Amadhlozi of our tribe. "|other people?" For those who have not died say, "The Amadhlozi of So-and-so have been conquered by the Amadhlozi of our tribe."
1:12|=|Thus it is with black men; they did not come into being when it was said, "There are no Amatongo." They came into being when it was already said, "There are Amatongo." But we do not know why the man which first came into being said, "There are Amatongo." Was there ever a man who whilst living said he was a snake? For we too do not understand why Umvelinqangi said, "The Idhlozi is a snake." For a man dies having no tail; and even we in that respect do not believe in a snake; for if a man is asleep, and dreams of a snake, he awakes immediately and starts; but if he dream of a dead man, he speaks with him of affairs in a dream; but if he dream of a snake, he does not talk with it; he starts. For my part, I say there are no Amadhlozi with tails. And we say Umvelinqangi made a mistake when he said, "People are snakes." For old men, when we ask why it is said that the Amadhlozi are snakes, say, "Because they are Amadhlozi." And we ask saying, "Just tell us if dead men have tails." They are puzzled there, and cannot tell us. And so we say, "O, how is it that you do not tell us whether the Amadhlozi are snakes?" So they repeat the same words; they are puzzled and do not tell us, that we may understand. We understand if they say, "The Amadhlozi are in snakes;" we do not understand if they say, "The snake is an Idhlozi."
1:13|-|
2:1|by Umveling'angi."|by Umvelinqangi."
2:1|made by him" for|made by him;" for
2:2|know Umvelinangi?|know Umvelinqangi?
2:2|with Umvelinangi;|with Umvelinqangi;
2:3|but we not hear|but we do not hear
2:4|Unkulunkulu, Umvelingungi.|Unkulunkulu, Umvelinqangi.
2:4|called Umvelinangi|called Umvelinqangi
2:4|before men. 8 So|before men. So
2:6|foi-sooth|forsooth
2:6|We not understand|We do not understand
2:7|=|We do not know the place where Umvelinqangi gave men being, that they might have life. Neither can we any more than our fathers understand this matter; and the ancients who are dead died without knowing the country where Unkulunkulu created men that they might have life; and the old people who are still living do not say they know the country where Unkulunkulu created men; and they too want to be told about the creation of the nations by Unkulunkulu. Other Onkulunkulu of those nations are not heard of, whom their own Unkulunkulu did not create. And if we say to them, "Just tell us about Unkulunkulu, that we may understand," they reply, "We do not know." We say, "How did you hear that there was Unkulunkulu?" They reply, "We heard it of old men who were before us." We ask, "Of whom did those who were before you hear?" They say, "We cannot tell. We do not know." We say, "Unkulunkulu was a mere vanity. Why do you not understand the accounts of Unkulunkulu, which he told the nations which he made? Since you only assert continually that Unkulunkulu was, how can we understand what relates to him? We do not believe."
2:7+1|+|The people say their Amadhlozi exist. They believe in that, for they do not know where men go when they die. When they thought of the matter they discovered that they turned into snakes. They say a man dies, and when he is dead, he turns into a snake; and they gave that snake the name of Itongo, and they worship it by sacrificing cattle, for they say the cattle too belong to it; it is it that gives them cattle; and they say it is by it they live; therefore they sacrifice cattle to it. When they are going to sacrifice, they bring home the cattle, if they have been driven out to pasture; or if they are still at home, they drive three or four together; they do not collect them all; they select those which are with the one they are about to sacrifice to the Itongo, and drive them into the pen; they close the gateway with poles, and then drive the cattle together in one place. The owner of the bullock having prayed to the Amatongo, saying, "There is your bullock, ye spirits of our people;" and as he prays naming grandfathers and grandmothers who are dead, saying, "There is your food; I pray for a healthy body, that I may live comfortably; and thou, So-and-so, treat me with mercy; and thou So-and-so," mentioning by name all of their family who are dead; and then the one who is going to kill the bullock takes an assagai and goes cautiously towards it, and stabs it in the place where the ox is usually stabbed, that is, in its side; and then the ox bellows, and the owner says, "Cry, ox of the Amadhlozi." And then he again mentions the Amatongo by name, because he thinks they have given him health, because of the cry of his ox. It is then skinned. When the skinning is completed, the owner takes a little blood, and cuts off a portion of the caul, and burns it in a secret place with the blood, which also he places in a secret place; and he takes incense and burns it, having placed the caul on the incense, thinking, he is giving the spirits of their people a sweet savour. After that they eat the flesh. That is the end.
2:8|=|When a man dies among black men the grave is covered over with branches. The person to whom the dead man belongs watches the grave continually. If a son has died, his father watches the branches constantly, that when they see that the branches are rotten they may be satisfied, knowing that nothing can now disturb the remains, for they are rotten. And if he observe a snake on the grave, the man who went to look at the grave says on his return, "O, I have seen him to-day basking in the sun on the top of the grave."
2:9|-|
2:10|-|
2:13|=|Such then is the means employed to bring back a ghost; it is brought back by sacrifice and ubulawo.
2:13+1|+|Black people do not worship all Amatongo indifferently, that is, all the dead of their tribe. Speaking generally, the head of each house is worshipped by the children of that house; for they do not know the ancients who are dead, nor their laud-giving names, nor their names. But their father whom they knew is the head by whom they begin and end in their prayer, for they know him best, and his love for his children; they remember his kindness to them whilst he was living; they compare his treatment of them whilst he was living, support themselves by it, and say, "He will still treat us in the same way now he is dead. We do not know why he should regard others besides us; he will regard us only."
2:17|=|And if there is a chief wife of a village, who has given birth to children, and if her husband is not dead, her Itongo is much reverenced by her husband and all the children. And that chief wife becomes an Itongo which takes great care of the village. But it is the father especially that is the head of the village.
2:17+1|+|It is said that there is the Itongo, which is a snake. Men dream. A man dreams perhaps, and is then ill; he says, "I am ill for no other reason than because I have dreamed." Others ask him what he has dreamed. He tells them he has dreamed of a man. If his brother has died, he says, "I have seen my brother." They ask what he said. He says, "I dreamed that he was beating me, and saying, 'How is it that you do no longer know that I am?' I answered him, saying, 'When I do know you, what can I do that you may see I know you? I know that you are my brother.' He answered me as soon as I said this, and asked, 'When you sacrifice a bullock, why do you not call upon me?' I replied, 'I do call on you, and laud you by your laud-giving names. Just tell me the bullock which I have killed without calling on you. For I killed an ox, I called on you; I killed a barren cow, I called on you.' He answered, saying, 'I wish for meat.' I refused him, saying, 'No, my brother, I have no bullock; do you see any in the cattle-pen?' He replied, 'Though there be but one, I demand it.' When I awoke I had a pain in my side; when I tried to breathe, I could not; my breath was short; when I tried to speak, I could not; my breath was short."
2:18|Can man purposely|Can a man purposely
2:18|angry with a man, it destroys|angry with a man, it destroys him."
2:19|whenever 1 kill|whenever I kill
2:20|since Soand-so is|since So-and-so is
2:21|behind?" 1G|behind?"
2:22|pleasant news/ But|pleasant news.' But
2:23|for lie speaks|for he speaks
2:23|I wish soand-so,'|I wish so-and-so,'
2:23|my brother 1 He wrongs|my brother? He wrongs
2:23|such an one good V We|such an one good?' We
2:25|these people; 'but|these people;' but
2:26|-|
2:27|=|They assent and say, "Yes, yes, Son of So-and so; if in the morning you are well, then we shall see that it is indeed the spirit of your brother; if in the morning you are still ill, we will not say it is your brother; we will say it is a simple disease."
2:28|-|
2:32|Ho was able|He was able
2:32|since he does not eat" They|since he does not eat?" They
2:32|even from snuff" They|even from snuff?" They
2:34|lie replied|He replied
2:34|with a village you had|with a village; you had
2:39|snufF,|snuff,
2:39|in the morning. with a village, that is, I died, which I possessed,|in the morning."
2:40|He prayed, saying:—"|He prayed, saying:—
2:41|Well then, eat,|"Well then, eat,
2:41|being ill? 1 I say|being ill? I say
2:41|its owner 1 "|its owner?"
2:42|returns thanks, saying:—"|returns thanks, saying:—
2:43|There are the cattle which|"There are the cattle which
2:43|fond of meat. "|fond of meat."
3:1|he makes him go away directly, saying, "|he makes him go away directly, saying, "Get away, you are hurting me; it is as if you sat upon me."
3:2|-|
5:2|Cnkomidhlilale|Unkomidhlilale
5:4|"Soand-so is pretending|"So-and-so is pretending
5:4|will kill you What|will kill you? What
5:4|on that account" And|on that account." And
5:4|made mo quarrel|made me quarrel
6:1|Undhlebekazizwa,' Unotshelwa ezitsliela,|Undhlebekazizwa, Unotshelwaezitshela,
6:2|Aniancolosi|Amancolosi
6:3|is hungry.|is hungry. It shall have its fill to-day."
6:4|-|
7:2|He I killed|He killed
8:1|Amakuza; ne lived|Amakuza; he lived
8:1|is Unganaza.|is Unqanqaza.
8:2|Unanaza came|Unqanqaza came
8:3|Unanaza, without|Unqanqaza, without
8:3|your care]"|your care?"
8:4|Unanaza said|Unqanqaza said
8:5|"Unanaza, correct|"Unqanqaza, correct
8:6|Unang-aza|Unqanqaza
9:2|let the diviner mention it|let the diviner mention it.
# ── pp. 171-211 (pdf 180-220), REFs 9:3-15:1: one reader (pdf 180-189 and 208-215 checked a second time against a fresh OCR of the right-hand column and crops). Kept as printed: "bnt" (13:13) and "bnllock" (14:1), turned u; "imithlazi"/"umthlazi" beside "umthlwazi" (13:26); "staid" (14:1); "before hand" (15:1); "every thing"/"any thing". Broken type: "pr▪y" (11:42) read "pray". James's speech (11:9-14, 11:21-24, 11:26-28) opens a quote in each paragraph and closes at its end; the song (13:21) is set in verse lines and reopens its quote at the top of p. 208. ──
9:3|can ¦ take|can take
9:4|tell us 1 What|tell us? What
9:5|not a sound is beard|not a sound is heard
9:5|Is that proper 1 No!|Is that proper? No!
9:7|and eat" For|and eat." For
9:7|meaning of this t"|meaning of this?"
10:1|mouths full, "|mouths full, "We are burnt." And each one has his assagai and eats standing, until the bullock is opened.
10:2|-|
11:5|=|And with some the way is barred successfully; with others without success; it is tried to no purpose, and the man dies through being claimed at the same time by the Amatongo and by living men, and dies very soon. This, then, is what I have heard.
11:5+1|+|The account of the illness of James, which is not intelligible among Christians; for although a person may appear to be affected with those symptoms which precede the power of divination, yet when he goes to a mission station all that ceases through continually hearing the word of God. There are many who were so affected, but are now so no longer. But as regards him who is now so old, it is marvellous that he should begin to be so affected, as though he had only just come to a Christian village.
11:6|looking at him"|looking at him."
11:7|at home 1"|at home?"
11:8|how are you 1"|how are you?"
11:8|He began by saying: "|He began by saying:
11:9|=|"O, truly, you are right. If it were a mere boy who asked, I would not say a single word. But since it is you who ask, I will tell you everything. At first I was afraid, and said, 'What will men say?' But now since this disease has separated me from you, I can make no concealment.
11:10|Long ago this disease began|"Long ago this disease began
11:10|heavy weight. "|heavy weight.
11:11|But now it is not that only|"But now it is not that only
11:11|learnt it. "|learnt it.
11:12|But that which troubles|"But that which troubles
11:12|do not know. "|do not know.
11:13|I see also elephants|"I see also elephants
11:13|in my sleep. "|in my sleep.
11:14|=|"Again, I see that I am flying, no longer treading on this earth."
11:16|by this ease|by this disease
11:19|save you 1"|save you?"
11:20|that 1 am still|that I am still
11:21|medicine;;|medicine;
11:21|my present state."|my present state.
11:22|There are many things|"There are many things
11:22|Again T threw|Again I threw
11:22|to this day. "|to this day.
11:23|But the great thing is meat|"But the great thing is meat
11:23|kill cattle. "|kill cattle.
11:24|I am harassed|"I am harassed
11:24|diviner j lie may come|diviner; he may come
11:24|by the bell. "|by the bell."
11:26|getting rid of it 1|getting rid of it?
11:26|tell you the day."|tell you the day.
11:27|I am not ill every day|"I am not ill every day
11:27|my disease. "|my disease.
11:28|=|"Go. I will accompany you; I will come back from the top of the hill."
11:31|'0, O, since|'O, since
11:34|go down to river|go down to the river
11:37|for long time|for a long time
11:38|=|The diviners tell James that he too is beginning, and will soon be a doctor. But they say he must not be treated with black medicines to lay the Itongo, for he will die; he must be just left alone. His friends therefore do not know what to do, since it is said, he will die. They merely look on. The diviners' word is their law; they can on no account go beyond it.
11:38+1|+|The snakes into which men turn are not many; they are distinct and well known. They are the black Imamba, and the green Imamba, which is called Inyandezulu. Chiefs turn into these. Common people turn into the Umthlwazi, and chieftainesses. Another snake is called Ubulube or Inkwakwa, and another Umzingandhlu; common people turn into these only.
11:40|side)"|side?"
11:41|kill me 1|kill me?
11:42|goat; and and eat|goat; and pray and eat
11:44|men j and truly|men; and truly
12:1|isalukazana; f another an imamba f another|isalukazana; another an imamba; another
12:1|may bo green|may be green
13:2|of the diviners they tell us|of the diviners; they tell us
13:3|mentioned 1"|mentioned?"
13:4|=|Just as with us, our uncle was ill; the diviners said, "He is made ill by his brother, because he says, 'In that village when they have food, I am no longer remembered;' and he asks, 'How is it that you do not begin with him when you call on the Amatongo?'"
13:6|=|This then is the word about making a distinction between the Amatongo.
13:6+1|+|The account of the Imamba which is the Itongo of our people among the Amapepete. The chief of that nation was Umaziya. That chief became an Imamba when he went out of his human body. He was killed by the Abambo. When the people were scattered from the country of the Amazulu, they wished to come here to the English. But he had been dead for some time. It was his son, Umyeka, who remained in his father's place, and his brother too, Umgwaduyana, died, and left two sons, one named Umadikane, and the younger one, Ubafako.
13:12|father?C|father?
13:13|returned I to|returned to
13:13|but dug|bnt dug
13:13|"Ungyokwane,|"Ungqokqwane,
13:16|the chief" I said|the chief." I said
# the last line of p. 208's English column (pdf 215) is cut off in the base scan: read in two other scans of the sheets
13:18|when worship is chief man|when worship is performed at a house, it is the chief man
13:19|chiefs kraal|chief's kraal
13:20|sung:—"Dig for the chief, and watch|sung:—
13:21|=|"Dig for the chief, and watch our gardens which are at Isiwandiye.\n"Those words are naught.\nDig for the chief, and watch our gardens which are at Isiwandiye.\nThose words are naught.\nWhich are at Isiwandiye, I-i-i-zi—which are at Isiwandiye.\nThose words are naught."
13:23|=|In the midst of these doings, one of the young men, named Umathlati, went out; on his return he said, "The chief has come, even whilst we are singing. There he is, coiled up on the house." A hole was made in the house, that he might look on at the singing. They sang until it was near morning, rejoicing exceedingly because it was said, "The Idhlozi of our people has now united with us; our village will stand." Thus then it was. That is the end of the tale.
13:24|-|
13:25|chiefs kraal|chief's kraal
13:26|Ito- I ngo.|Itongo.
14:1|couutry|country
15:1|Amanamsa.|Amanxusa.
# ── pp. 211-256 (pdf 220-263), REFs 15:2-23:24: one reader. Kept as printed: "he who is is about to live" (21:13), "cattle ho does the same" (21:16), "fantacy" (23:8), "Uklass" (22:10), "Usichile" (21:18). 16:1 is the run-on of 15:4 (no heading). Callaway's remarks on pdf 233-235 and 260 are left out. ──
15:4|=|Amanxusa are men who used to wait upon Utshaka. And after his death all the great men who used to wait on him, when they died, joined him that they might wait on him. It is said there are many snakes among the Amazulu; these snakes are Amanxusa; when Utshaka is seen, then too are seen the snakes; for it is said he is a large imamba; he is seen continually, followed by snakes; and they are all said to be Amanxusa. It is said that he was once seen fighting with Udingane, when both were dead; they fought a long time, until at length a very great number went out to see the fight. It is said Umpande wished to help Utshaka and kill Udingane, because Udingane had wished to kill Umpande, but Undhlela saved him. The Amanxusa remain in the chief house of our chief among the Amapepete. The Amanxusa used to remain in Usokane's house, a great man. One day a woman said, "I am troubled. I am sometimes unable even to put down a vessel, there being always snakes in the way." Those who knew them said, "They are Amanxusa of the chief; people who were living with the chief before he died."
16:1|-|
17:2|he no longer sees it They|he no longer sees it. They
17:4|What do we want 1 See|What do we want? See
17:8|=|If they are frequently seen, and disease arises, a bullock is sacrificed if there is one, and the people say, "Eat, and go home. What do you want here? Why are you an enemy come to destroy the village? Go home. Here is food for you. Eat and depart." But though they say thus, they do not depart; on the following day we still see them where they were the day before. But the old people are not afraid afterwards, for they say, "We are no longer guilty of aught, for we have paid a ransom."
17:8+1|+|It is a custom with black doctors, for a doctor when digging up medicines, to dig worshipping the Itongo at the place where he is digging; he says, "Here is a bullock I may gain, ye people of ours. I dig up this medicine trusting in you, that you will give it power to take away the disease from the sick man, that I may become celebrated among the nations, as a great doctor, by your power, ye people of ours."
17:9|nothing but com."|nothing but corn."
17:12|Son of Soand-so,|Son of So-and-so,
17:13|what is meant crying at the holes.|what is meant by crying at the holes.
18:7|=|The Amakxosa say, "Utikxo of our people, look upon me, and be ever with me, that I may live in prosperity." It is not known what they used to say before they used the word Utikxo, who is the Itongo of the Amakxosa. And now among the Amakxosa believers when they sneeze no longer say to the Itongo "Father," but, "Preserver, look upon me," or, "Creator of heaven and earth." Thus a change has taken place.
18:7+1|+|When a man among black men sneezes, he says, "I am now blessed. The Idhlozi is with me; it has come to me. Let me hasten and praise it, for it is it which causes me to sneeze. As I have sneezed, I will see the things for which it is proper for me to praise the spirits of the dead belonging to our family, and say, 'Ye of such a place, which did such and such great actions, I ask of you that I may get cattle and children and wives, and have children by them, that your name may not perish, but it may still be said, That is the village of So-and-so yonder. For if I have no children, it will not be said, That is the village of So-and-so yonder. If I am alone, it may be I shall live long on the earth; if I have no children, at my death my name will come to an end; and you will be in trouble when you have to eat grasshoppers; for at the time of my death my village will come to an end, and you will have no place into which you can enter; you will die of cold on the mountains. Other Amadhlozi bless their people. And I too say, Give me abundantly; do not forget me. Why are you unable to give me, I being alone? If we were many, how would it be?'"
19:1|that you may eat How shall|that you may eat? How shall
19:1|does not get well 1"|does not get well?"
20:1|And does he hate me 1 I thank|And does he hate me? I thank
20:2|pursuing me 1"|pursuing me?"
20:2|going into danger? 1"|going into danger?"
20:3|body is unstrung f you know|body is unstrung; you know
20:3|because he will not die" it|because he will not die?" it
20:4|Perhaps just he has|Perhaps just as he has
20:6|the snake which they have seen. not an Itongo.|the snake which they have seen.
21:5|How will he escape" But|How will he escape?" But
21:8|I remember of UndayenL We|I remember of Undayeni. We
21:8|where water stood: and|where water stood; and
21:8|as a looking glass t" We replied, "What harm is there in that 1" He|as a looking glass?" We replied, "What harm is there in that?" He
21:11|=|And as regards the ecstasy into which he fell, he was a man who did not like to sit in the midst of many people; but liked to sit alone, for he was a man who, we said, spoke the truth. I do not mean that he never sat amidst other people, but he did not usually do so.
21:11+1|+|In like manner among black men the real meaning of dreams is not known. For some dreams have every appearance of reality, but they are not true; others point out something which is about to happen. For among black men it is supposed that if a man dream of a great assembly, where they are dancing, if there is any one ill, we have no confidence that he will get well; but immediately the man who dreamt of the dance is much alarmed, and if he is not a man of the same village as that where the man is ill, he continually listens, expecting to hear the funeral wail. And although the wail is not heard on the same day, he is still fearful and without confidence.
21:13|'0, it is so, he is dead.'|'O, it is so, he is dead.'
21:16|that you do not give thanks" And|that you do not give thanks?" And
21:18|whose name was chile;|whose name was Usichile;
22:5|=|Immediately after I had dreamt of the wedding, a man came, and I was alarmed. As soon as I saw him I went out of the cooking house, and saluted him, and said, "Although I thus salute you, as soon as I saw you I felt alarmed; it felt as if there was something you have come to tell me." For as soon as I saw him I felt alarmed. He said, "O, you felt alarm with reason. There is bad news at your home. Your mother-in-law is dead." I said, "Of what disease did she die?" He said, "She complained of pain in her throat. And on that very day we heard the funeral lamentation. We could not tell who had died. But asked, 'What is it? Since there is lamentation, what has happened?' They said, 'Uguaise's mother-in-law is dead.' We asked, 'What was the disease? For only the day before yesterday we were with her, and she was not ill?' They answered, 'O, we do not know, and we too are startled. We too hear only by the lamentation.' We said, 'O, what disease is it said to be?' They said, 'She complained of pain in her windpipe. Then her head was affected, and she died.'"
22:6|kills a man witlv out his having been ilL"|kills a man without his having been ill."
22:7|a captain of vil-|a captain of villages."
22:8|formerly and it came true?"|formerly and it came true?'"
22:10|=|It was Umpengula who answered me thus; and he said, "Yes, yes, Uguaise, but since you have dreamed of a wedding-dance, a wedding-dance is a bad dream." And Uklass answered, "O, as to that, Uguaise, one dream will turn out to be a bad omen; and a man may dream the same dream another time, and it turn out to be but a dream, and nothing come of it."
22:10+1|+|Umpengula answered, "Yes, yes, you say truly, Uklass, it is so sometimes; a man dreams merely of another, and nothing comes of it. And I too, Uguaise, once dreamt a dream. Undayeni was ill. During his illness I dreamt I saw him dressed in his best attire, with his umuntsha of wild cat's skins, and having put on his tails; I dreamt there was a dance. I awoke in the morning, Uguaise, with my heart depressed. I told the people my dream, and remained waiting, my eyes filling with tears. I said, 'If Undayeni is dead—' As I was saying those words,—for I was working with the white men,—I said, 'I will turn my eyes towards the road,' and I saw a lad coming; it was a lad belonging to us. I said, 'O, Undayeni is dead. The lad is coming to tell us.' As soon as he came I said to him, 'Lad, you have come because Undayeni is dead.' The boy said, 'Yes, yes; I come merely for the purpose of telling you that Undayeni is dead.' I replied, 'I too had already seen that it was so.'"
23:7|when the man was stabbing me|when the man was now stabbing me
23:9|they are not real? 1 for I|they are not real? for I
23:11|you will go home uninjured you will not be really devoured as it appears to you that you|you will go home uninjured; you will not be really devoured as it appears to you that you will be." And so it turns out; and he tells his friend, "O, So-and-so, forsooth I was deceived by fantasies."
23:12|=|It happened when I was being instructed for baptism, I used habitually to pray at all times in secret. I did so because when I prayed it was as if I really saw the Lord; and I went away from prayer with my heart very white indeed. I did so because I saw that it would be well for me too to believe in the Lord, and to become His child. But once when I was praying I saw a venomous beast coming to me as though it was about to injure me. I started up and left off praying. But forsooth I saw nothing. This happened twice; but on the third time I strengthened myself and said, "Let me just see if it will injure me or no." I strengthened myself till I had ended my prayer. And I saw nothing when I had finished. I doubted about it, and asked what it meant. But I had already heard from believers that when a man prayed alone, venomous creatures came to him when they were urged on by Satan. I saw by that that I was merely tempted by Satan. But this continued without cessation, until I took courage, and saw that it was nothing. And then there came with power a great light to me; and when I found myself full of light, I reproved myself for being continually startled by nothing. But I strengthened myself with the strength of the Lord, and saw that He was with me always. After that when I prayed I saw that the Lord is, and it was as if I could fly away to Him for the joy which overflowed my heart. So it was. But I do not say that I have mentioned every thing that I saw at that time before the time came for me to be baptised.
23:12+1|+|The account of the Inkosazana who came out on the same day that men came out of the earth.
23:14|=|If she meet with a man she conceals herself and speaks with him without his seeing her; he hears only a voice saying to him, "Turn your back; do not look on me, for I am naked." Saying thus because her buttocks are red like fire. And so the man no longer looks in that direction, but believes that it is indeed the Inkosazana about whom he has heard; and turns his back from fear, because it is said that if a man look on her face to face, he will be ill and very soon die.
23:15|-|
23:17|it shall be so longer."|it shall be so no longer."
23:19|greater than the chiefs.|greater than the chief's.
23:22|=|For example, there used to be a man in this country, living on the Umlazi, named Ubobobo; he was a man who troubled people much by appointing customs by asserting that the Inkosazana had spoken to him, and said, "Let much beer be made and poured on the mountains; let the children be weaned; let the damsels marry young men, and reject the old." Another year he would say, "She says, 'I give the damsels to the old men; let them reject the young.'"
23:24|he brings back her message. Jiul|he brings back her message.
`;
const DIVINERS_READ = String.raw`
# Every paragraph of the English column read in full on the page images of relamazulu00calluoft by four readers (pdf 266-307,
# 307-346, 347-381, 382-421). Each exchange the print sets as its own paragraph is its own verse.
# ── pp. 259-300 (pdf 266-307), REFs 1:1-2:2: one reader (a few spots on pdf 266-277 cross-checked against the base djvu OCR). Kept as printed: "Ou our arrival" (1:116, turned n), "hid" (1:46), "shew" (1:140), "mad man" (1:29, 1:34), "some one" (1:35). Note matter that crept into 1:1 is taken out. ──
1:1|muddled stir up mud in water, so as to make is hence applied by metaphor to and he becomes a house of dreams.' And|muddled and he becomes a house of dreams. And
1:1|alike all over. At last|alike all over." At last
1:4|evident 1 For|evident? For
1:12|a first-class di-|a first-class diviner."
1:14|=|When those who come to seek divination salute him, he replies, "O, you have come when I am alone. The spirits departed yesterday. I do not know where they are gone." So the people wait. When they come they are heard saluting them, saying, "Good day." They reply, "Good day to you, masters." And the man who lives with them also asks them saying, "Are you coming?" They say, they are. It is therefore difficult to understand that it is a deception, when we hear many voices speaking with the man who has familiar spirits, and him too speaking with them.
1:14+1|+|Uthlabo is known by causing a sensation of perforation of the side; and the man says, "I have pain under the armpit, beneath the shoulder-blade, in my side, in the flesh. It causes the feeling as if there was a hole there; the pain passes through my body to each side."
1:17|uk.Tulo,|ukxulo,
1:17|utlilabo|uthlabo
1:18|cease 1 When|cease? When
1:18|disease 1 Leave|disease? Leave
1:18|uthlabomedicines|uthlabo-medicines
1:23|inyanga 1"|inyanga?"
1:34|'Hai, hai, hai; 'cry thus|'Hai, hai, hai;' cry thus
1:41|=|Some say, "O, if he find all these things, will he not be tired? Why have you hidden so many?"
1:46|find 1"|find?"
1:47|=|They deny, saying, "No; we have not hidden things for you to find."
1:47+1|+|He says, "You have."
1:50|=|They say, "No; you cannot. Have we hidden then things for you to find?"
1:50+1|+|He says, "You have."
1:51|=|They deny, declaring that they have not done so. But he asserts that they have.
1:51+1|+|When they persist in their denial, he starts up, shaking his head. He goes and finds the beads; he finds the picks, and the kilts, and the bracelets; he finds the cobs of maize, and the ears of the amabele and ujiba and of upoko; he finds all the things they have hidden. They see he is a great inyanga when he has found all the things they have concealed.
1:55|=|Then the people make him presents. One comes with beads and gives him; another brings a goat; another an assagai; another a bracelet; another brings an ornament made of beads, and gives him. The chief of the village gives him a bullock; and all the chief men give him goats, because he had come to their village at the bidding of the Amatongo.
1:55+1|+|The doctor is called Isanusi, or Ibuda, or Inyanga of divination, or Umungoma; for when people are enquiring of a diviner, they say, "True, Umungoma." Doctors who treat disease are different from those who divine; for a man is a doctor of disease if he is able to treat disease; and diviners point out the doctor of medicine who is successful. They tell those who enquire of them to go to a certain doctor whom they know to have successfully treated the disease from which their friend is suffering. And so they go to the doctor of medicine that has been pointed out by the diviners. And if he has the disease which the diviners say he has, he will be cured by the medicines of the doctor that they point out.
1:61|=|He says, "O, get them some food; cook them some porridge; cook for them very thick porridge." So his wives cook for them.
1:76|We put the question|We put to the question
1:77|Smite ground again|Smite the ground again
1:78|at once medicine|at once the medicine
1:80|glad, j diviner|glad, diviner
1:80|saying, Let be!'|saying, 'Let be!'
1:81|that 1 may|that I may
1:83|=|He says, "For my part I tell you that the medicine that will cure him is inyamazane. The man has umsizi."
1:87|=|They say, "We are glad, diviner, for what you say. But we do not know. It is customary for all doctors to say so; and yet the man gets worse, and dies. You doctors no longer inspire us with courage. It is customary for them all to speak thus. And we now rejoice when we see a man already in health; and then we say, 'He is a diviner,' when we see the man getting well. If the disease increases, we do not say the inyanga has divined. We say, 'He has wandered. He is lost.' If a man has got well, we say, 'The diviner has divined;' and we praise him much, saying, 'He is one who divines.' Forsooth we say so because the man has got well."
1:90|=|He says, "The hiccup is nothing. Our people say it is not dangerous; they say, the hiccup is nothing. They say they will tell you a medicine that will cure him. They find fault with my friend to whom you went seeking divination; they say, he did not see what medicine would cure him; he merely pointed out a doctor to treat him, and did not mention the medicine which would cure him."
1:90+1|+|Then they smite the ground.
1:90+2|+|He says, "Smite the ground vehemently."
1:90+3|+|They do so.
1:102|=|They say, "O, as to the doctor, we merely bring the medicine; the diviner gave it to us, and said it would keep him alive till the doctor came to treat the disease. He said he would not die if we reached home with this medicine, until the doctor came whom he named."
1:102+1|+|But he lights up only, and does not die. They take courage from what the diviner said. They stay one night, and on the following morning say, "O, yes, the diviner pointed out a doctor of such a place to come and treat him. He said he has umsizi, and that the doctor will bring medicine for him to drink; then he will give another medicine, and scarify him. So now we will go to that doctor."
1:106|=|They say, "From our home."
1:106+1|+|"Where are you going?"
1:106+2|+|"We have come to this place."
1:106+3|+|"What business have you here?"
1:112|ilL"|ill."
1:116|On our arrival|Ou our arrival
1:118|=|They say, "Tell us where he is."
1:118+1|+|They say, "There he is."
1:130|yon go|you go
1:136|looking out for I shall|looking out for it. I shall
1:137|"0, sirs, I shall now get well"|"O, sirs, I shall now get well."
1:138|morning; ing; I wish|morning; I wish
1:139|"0, yes|"O, yes
1:139|nearly welL"|nearly well."
1:143|gallbladder|gall-bladder
2:2|cry, "Hear."—And he then says, "You have come for such and such a matter."—"And then they smite the ground.—He then says," You have come for so and so; "and he proceeds|cry, "Hear."—And he then says, "You have come for such and such a matter."—And then they smite the ground.—He then says, "You have come for so and so;" and he proceeds
# ── pp. 300-339 (pdf 307-346), REFs 2:3-9:1: one reader. The exchanges on pp. 301-303 are each their own printed paragraph (split). Kept as printed: "izinganga" (6:4), "rests an another", "What does the elephant and hyena say?" (7:36), "if he see them" (2:37), "Umwahleni" (heading) beside "Umwathleni". 4:1 is not a new section (joined to 3:6). ──
2:7|here I"|here?"
2:11|=|He said, "You are in trouble."
2:11+1|+|We said, "Hear."
2:12|=|He said, "Let me just understand what kind of a bullock it is?"
2:12+1|+|We smote our hands together.
2:12+2|+|He said, "It is a cow."
2:12+3|+|We smote our hands.
2:12+4|+|He said, "No; it is an ox."
2:12+5|+|We smote our hands.
2:12+6|+|He said, "No; it is not an ox."
2:12+7|+|We smote our hands.
2:12+8|+|He said, "You are in trouble, lads."
2:12+9|+|We smote our hands.
2:14|=|And there he spoke truly.
2:14+1|+|We smote our hands.
2:18|=|We smote our hands.
2:18+1|+|He said, "It is one that is lost."
2:18+2|+|And there too he spoke the truth.
2:18+3|+|We smote with our hands.
2:20|=|We smote with our hands.
2:20+1|+|He said, "It is a red and white cow."
2:24|=|We smote our hands.
2:24+1|+|And there too he spoke truly.
2:26|=|We smote our hands.
2:26+1|+|He said, "No, the heifer is dead."
2:26+2|+|We smote our hands.
2:26+3|+|He said, "No, it is still living."
2:28|=|We smote our hands.
2:28+1|+|He said, "It is in the mimosa thorn-country."
2:28+2|+|We smote our hands.
2:29|=|He said, "Just let me understand in what part of the thorn-country it is."
2:29+1|+|We smote our hands.
2:29+2|+|He said, "It has gone down the Umsunduze."
2:29+3|+|We smote our hands.
2:34|=|Then we gave him the shilling, and returned to Pietermaritzburg. When we came to Mr. G. we told him that the diviner said it was in the thorn-country, and that we were to go and look for it down the Umsunduze.
2:35|-|
2:36|-|
2:37|=|He told us to go and look for it in the place mentioned by the diviner. We went to look for it, going down the Umsunduze. As we went along we looked for it, going towards the thorn-country which he had pointed out. At length we got as far as T.'s, and sought for it in that neighbourhood; we could not find it, for the thorns were very thick. As we went we enquired at all the native villages in the thorn-country. The people said they knew nothing about it; and others told us to go to T., the white man who ate up the cattle of the people that were lost. But we were afraid to go to him, for he is a passionate white man who beats any coloured men whom he does not know if he see them passing through his land. So we went back to Pietermaritzburg without going to T.; and told Mr. G. that we had not found the heifer at the place pointed out by the diviner. So he told us to give up the search. We did so, and that was the end of it.
2:38|-|
3:6|=|We called him, saying, "Here is your game!" He came running and asking where it was. We pointed it out, and he saw it. He laid his weapons on the ground, and climbed the tree and went to it. I said in my heart, "I shall now see. For since he has not taken a stick, what will he do to this snake which is as large as a post? Will it not devour him?" He put his hand in his mouth and gently bit it all over; he took it out and extended it towards the snake; it started and raised its head, and turned in every direction, wishing to escape. But his hand followed it constantly wherever it went on the tree. When I thought it would strike him on his head, he withdrew himself and it did nothing; and then raised his hand again; at length it became gentle, and laid its head in his hand, not placing it there in a hostile manner, but laying its head with all gentleness in his hand, and letting him do what he liked with it. He seized its head, and put it in his mouth, and chewed it; the snake's teeth broke in his mouth; he picked out the teeth when he had killed the snake, and nothing happened; it was as if he picked out thorns merely; he took no medicine to counteract the poison; he merely picked out the teeth.
4:1|-|
5:9|that diviner, and|that diviner, and say, he is a true diviner.
5:10|=|When a doctor bars the way for a man who has isidhlalo, he takes certain known medicines with him to the sick man, and takes some of his blood and goes to a hard ant-hill which the ants will repair again if broken down; he makes a hole in it, and places in it the medicine with the blood of the sick man, and closes up the hole with a stone, and leaves the place without looking back till he gets home. So it is said the disease is barred out, and will never return again.
5:12|So-and-so he does|So-and-so; he does
5:12|able to bar out the dream.|able to bar out the dream."
5:13|told her: the|told her; the
5:13|Bring it me then|Bring it to me then
5:15|he-shuts|he shuts
6:1|THERE was|There was
6:1|Umwathleni, If|Umwathleni. If
7:5|strike the ground 1"|strike the ground?"
7:6|the things says|the things he says
7:7|knows no tiling."|knows nothing."
7:8|at once 1"|at once?"
7:9|set light by|set right by
7:10|before 1"|before?"
7:20|=|John replied in the affirmative, saying, "O, it is I indeed who enquire, for I am now the responsible head of our village; there is no other man in it; there is no one but me."
7:32|Unomantshintslii|Unomantshintshi
7:35|un-fastens|unfastens
7:35|all the bones fell.|all the bones fall.
7:35|to enquire if he|to enquire; if he
7:36|and hyena say"|and hyena say?"
7:38|ask them why it is|ask them why it is so."
7:40|for himself The|for himself. The
7:41|TJmatula|Umatula
8:1|=|It is said that doctors are the authors of magical practices. As when a doctor takes a pot and pours water into it; and then begins to medicate it. But I do not understand the medication, how it is done. He then kindles a fire under the pot, but it does not boil. He kindles a very great fire.
8:1+1|+|Or he may take an assagai or a needle, and place even a large pot on it, and it does not fall. That is called an umlingo, or magical practice.
9:1|=|There is among black men a something which is divination within them. When any thing valuable is lost, they look for it at once; when they cannot find it, each one begins to practise this inner divination, trying to feel where the thing is; for not being able to see it, he feels internally a pointing, which tells him if he will go down to such a place, it is there, and he will find it; at length it says he will find it; at length he sees it, and himself approaching it; before he begins to move from where he is, he sees it very clearly indeed, and there is an end of doubt. That sight is so clear that it is as though it was not an inner sight, but as if he saw the very thing itself and the place where it is; so he quickly arises and goes to the place; if it is a hidden place, he throws himself into it, as though there was something that impelled him to go as swiftly as the wind. And in fact he finds the thing, if he has not acted by mere head-guessing. If it has been done by real inner divination, he really sees it. But if it is done by mere head-guessing, and knowledge that he has not gone to such a place and such a place, and that therefore it must be in such another place, he generally misses the mark.
9:1+1|+|When cattle are lost, and it is not known where they are, a little animal whose name is Isipungumangati is found, and we ask it, saying, "Mantis, where are the cattle?" We hold it in our hand, and place it with its pointed head looking upwards; if it points in another direction with its head, and it is clear in what direction it points, we shall pay no attention to the various directions in which it points, but look earnestly to the place where it points its head steadily; and perhaps we find them there; and perhaps we do not.
# ── pp. 345-379 (pdf 347-381), REFs 10:1-13:63: one reader. Kept as printed: "staid" (12:2, 13:47), "no where" (12:9), "any thing"/"every thing" where set apart, "to-morrow", "to-day". Quotes open in the print: 13:45. ──
10:2|If you chum it|If you churn it
10:7|and chums it continually|and churns it continually
10:11|and thus chums her|and thus churns her
# (found by the sample check: the print sets the ligature, as in Part IV)
12:29|diarrhoea|diarrhœa
12:1|=|When my aunt was ill, the wife of my father by adoption, my father went to the forest-country to find a doctor to dig up the poison which was killing her. The people directed him to a doctor with familiar spirits, saying, "Go to Umancele; it is he who will help you." When he came to him he said, "My friend, you see I come to you, for I have got no good from all the other doctors; I think that perhaps you can help me more than they. I wish you to go with me in the morning." Umancele assented.
12:9|How has this happened i 'But we|How has this happened?' But we
12:9|Your wife died" for|Your wife died for
12:9|the matter stand 1 Since|the matter stand? Since
12:9|as well as me.' "|as well as me.'"
12:12|so ugly a beggar as that I will|so ugly a beggar as that? I will
12:12|before Umaicele he and|before Umancele; he and
12:12|So good bye. They went.|So good bye." They went.
12:13|matter turn out 1"|matter turn out?"
12:14|they will say, Be quiet; we are come.'|they will say, 'Be quiet; we are come.'
12:14|and say, Be quiet, you|and say, 'Be quiet, you
12:14|Do you not hear?' 'Thus it|Do you not hear?' Thus it
12:16|"Who are you" It replied|"Who are you?" It replied
12:16|all the rest V" It replied|all the rest?" It replied
12:16|I shall not sleep|I shall not sleep here."
12:18|=|We retired to rest on the fifth day. On the morrow at noon, as we were sitting unconscious of any thing, we heard the spirits speaking at the upper part of the house, saying, "Cease your noise; we are come; but we are not all here; some have been carried away by the river."
12:18+1|+|Umancele asked who they were.
12:20|We beard our|We heard our
12:24|things which yon have|things which you have
12:28|Umancclc|Umancele
12:29|Umantsliayo|Umantshayo
12:31|no child bom to live|no child born to live
13:3|merely salute your"|merely salute you?"
13:12|=|We struck the ground, and asked, saying, "How big is the man in whom the omen has appeared?"
13:12+1|+|They replied, "It is a young person."
13:14|=|They said, "I say the omen is a disease."
13:14+1|+|We smote the ground vehemently.
13:21|=|They said, "There he is; I see him; it is as though he had convulsions."
13:21+1|+|Upon that we smote the ground vehemently.
13:23|to ask of you 1"|to ask of you?"
13:26|The mother said, You heard|The mother said, 'You heard
13:29|Just so, you truly|Just so, you say truly
13:36|was he stabbed 1"|was he stabbed?"
13:40|your own village." We smote the ground.|your own village."
13:40+1|+|We smote the ground.
13:43|"lie is your cousin|"He is your cousin
13:46|How do you see it?|How do you see it?"
13:47|in the midst of another 1 It injures|in the midst of another?' It injures
13:47|the lad, saying, Let the village|the lad, saying, 'Let the village
13:48|my money." We took out the money.|my money."
13:48+1|+|We took out the money.
13:51|=|The woman with the familiar spirits sat in the midst of the house, at the time of full daylight, when we enquired of her; for the spirits cannot go alone when they are going to divine; their possessor goes with them. For if they wish to go they tell their possessor, saying to her, "Let us go to such a place," wherever they wish to go. The possessor of them cannot speak; she usually says little, for she too enquires of the spirits, and says, "So-and-so, when you say so, do you tell the people who come to enquire of you, the truth?" In reply they say, they do tell the truth, and those who come to enquire will see it. She says, "Tell them the truth. They will come to me here if they come to take back their money; and if you tell them falsehoods, I shall give them back their money again. If you do not tell them the truth, I shall give it back to them." The spirits assent, saying, "You may give it back. For our parts we speak truly; we tell no lies."
13:62|His name is pini.|His name is Umpini.
13:63|is UmkaukazL It was|is Umkaukazi. It was
# ── pp. 375-414 (pdf 382-421), REFs 14:1-22:13: one reader. Kept as printed: "At last it has it back to the east" (15:7), "it is not sung before the new year, when it is sung" (22:12), "to this side the Utukela" (14:18), "staid", "sung" as a past tense, "any thing", "Forsooth is such a doctor" (14:15). The English below the rule on p. 375 (pdf 382), "Heaven-herds are said to herd the heaven ...", belongs to note 21 and is left out with the notes. The father's song (22:7) keeps the print's verse lines; its quotation marks are open in the print. ──
14:1|=|We do not make a great distinction between hail and lightning; we say, each is an army of the lord who smites us in this world. We distinguish them, however, by the effect of the hail, which is different from that of the lightning; and the hail is heard in the direction from which it is coming; for after great thunder there is heard a great sound in the sky, which resembles the singing of maize in a pot when the water has boiled away. And the doctors, who are herds of the sky, when they hear that, go out at once, whilst the sound of the hail is still afar off, and begin to light a fire in the isolo; they do this before it has come near, whilst it is still audible at a distance, that when it comes near it may have lost its power, and chiding be sufficient. For if when it thunders the doctor does not at once go out, but stays indoors till the hail comes, even should he go out when it has come, he has no longer power to overcome the hail; for it is difficult to make it turn back again when once it has come.
14:2|For as to tothe hail|For as to the hail
14:5|We have corn to cat through|We have corn to eat through
14:7|And you go with him|And if you go with him
14:9|hide himself But|hide himself. But
14:9|me medicine; 1 am|me medicine; I am
14:12|understand;3S for|understand; for
14:14|at Inya-ma, down|at Inyama, down
14:18|his name was Umkaekana.|his name was Umkqaekana.
14:18|Umkaekana therefore|Umkqaekana therefore
14:20|heard that Unikaekana was|heard that Umkqaekana was
14:20|"Umkaekana says|"Umkqaekana says
14:23|body of Umkaekana with|body of Umkqaekana with
14:24|named Un'eto,|named Unqeto,
14:24|wished; 4a for|wished; for
15:1|THE blue heaven|The blue heaven
15:1|encircles the cnrth,|encircles the earth,
15:7|full;;5(i it rises|full; it rises
16:3|hiding itself in the sun" And|hiding itself in the sun?" And
18:2|and tke emetics|and take emetics
19:1|they arc going|they are going
20:1|TJbokgo also|Ubokqo also
20:1|he may pull' at it|he may puff at it
21:1|THE account of|The account of
21:1|having com to eat|having corn to eat
21:3|Another bird, the Ingungulu,|Another bird, the Ingqungqulu,
21:3|But the Ingunggiilu gives|But the Ingqungqulu gives
21:3|which the Ingungulu gives|which the Ingqungqulu gives
22:4|Umbava." r>7|Umbava."
22:5|following morning set out|following morning Umyeka set out
22:6|song:—"Dig for the chief, and watch|song:—
22:7|=|"Dig for the chief, and watch our gardens which are at Isiwandiye.\nThose words are naught.\nDig for the chief, and watch our gardens which are at Isiwandiye.\nThose words are naught.\n"Which are at Isiwandiye, I-i-i-zi—which are at Isiwandiye.\nThose words are naught."
22:8|-|
22:9|"0, let us|"O, let us
`;
const ABATAKATI_READ = String.raw`
# Every paragraph of the English column read in full on the page images of relamazulu00calluoft by one reader (pdf 424-455).
# ── pp. 417-448 (pdf 424-455), REFs 1:1-6:15: one reader. Kept as printed: "Umdava" beside "Umndava" (1:22-23), the print's "œ". 2:4 is footnote 97 (deleted); 5:11-12 and 6:10-14 joined (6:10 and 6:12 hold inset song lines). The print stops in mid-sentence at the foot of p. 448: Part IV was never finished. Quotes open in the print: 5:1. ──
1:1|presence f a common|presence; a common
1:1|felt by the chiefs body|felt by the chief's body
1:3|Umkcoseli. 81 And|Umkcoseli. And
1:3|with the man 1"|with the man?"
1:4|sensations iu different|sensations in different
1:6|saying, "0, So-and-so|saying, "O, So-and-so
1:12|among the Anianth 1 wenga.|among the Amanthlwenga.
1:16|Usopetu, "0, I am|Usopetu, "O, I am
1:23|diarrhoea|diarrhœa
1:25|waggons. 0, as|waggons. O, as
1:25|to them. 0, we|to them. O, we
1:27|ingonyama. -11|ingonyama.
2:3|the Umkomanzi and on this side|the Umkomanzi; and on this side
2:3|Umgeni Umkgundane was|Umgeni Umkqundane was
2:4|-|
2:6|to the chief And|to the chief. And
3:1|=|THE account of the magic of Ufaku, the son of Ungqungqushe, which he practised on Uncapayi, the son of Umadikane.
3:6|=|The woman said, "When it is still night?"
3:6+1|+|He said, "Yes."
3:7|=|The woman asked, "Will it never be daylight, that you may go then?"
3:7+1|+|He replied, "No, I am going now."
3:7+2|+|And indeed he quitted the house, and went on his way speedily. His wife remained behind. She roused the people and said to them, "Your chief has departed. Follow him." And the people left their home at once during the night, and followed him till the morning. Uncapayi reached the village of Ufaku during the night. Ufaku was told that Uncapayi had arrived.
3:8|Where is he going t"|Where is he going?"
4:1|like women it is women only|like women; it is women only
4:1|an injury f if he|an injury; if he
4:4|water only\ for he|water only; for he
5:1|semicircle no man speaks|semicircle; no man speaks
5:1|assembles at the chiefs, the|assembles at the chief's, the
5:1|with umsizi. "All eat|with umsizi." All eat
5:1|the chief says," Troops|the chief says, "Troops
5:1|you are cowards. "|you are cowards."
5:5|have become men it is they|have become men; it is they
5:11|=|There is a custom which is carried out by the doctor when an army is about to take the field, which is a sign by which it is known whether the army will be conquered or conquer. For when the army is assembled there are wise men appointed to look earnestly, who stand at a distance from it, endeavouring to discover whether it is a trustworthy army or not. And if they see that it is contemptible in their eyes, they say to the chief, "No, O chief! The army which is assembled this day we cannot see; it is contemptible. How is it that the army is without awfulness, and weight in our sight? No; we do not see an army. It is light; it has not been properly handled. Return and set the army to rights, that it may be awful, that if one look on it, it may not appear a common thing to him, but strike him with awe. This is not an army." And indeed they again sprinkle it with intelezi, that it may be awful.
5:12|-|
5:13|people. lie was not|people. He was not
5:14|his young wife behind.' Marriage|his young wife behind. Marriage
6:2|seek food for himself"|seek food for himself?"
6:6|excelled by you I How|excelled by you? How
6:8|and stalled till|and stuffed till
6:10|=|And the doctor says, "I say that you may be satisfied with me, you will go home; the birds are conquered. When you see them begin to come and sit by the fire, then you will know that I am about to conquer them. When you drive them away you shall say,\nDie, die, mbalane;\nDie, thlokothloko."\nHe says further, "Do you watch yourselves for my sake; let no man of you go to his house; it is proper that you should guard your heart for my sake; then you will see my skill."
6:11|-|
6:12|=|And having shut out the birds for two days, on the third they wash, the doctor having given them intelezi to wash with. They go to the river to wash. He says to them, "When you have washed, and are going up from the river to the gardens, sing this song,\nO, die, mbalane;\nO, die, thlokothloko.\nWhen you say thus, see on reaching the gardens how much they have eaten."
6:13|-|
6:14|-|
6:15|to say, "0, for my part|to say, "O, for my part
`;

const PARTS: Record<string, Part> = {
  amatongo: {
    work: "amazulu-amatongo",
    version: "callaway-amatongo",
    book: "amatongo",
    first: /^\S+ say they possessed amatongo/i,
    second: /^as soon as they came/i,
    opening: "Amatongo",
    read: AMATONGO_READ,
    // the headings as printed (pdf 136 the part's own title; 142, 151, 166, 167, 169, 172, 176, 178, 186, 190, 203, 207, 209,
    // 211, 219, 219, 222, 226, 229, 232, 235, 239, 248, 253, 260)
    starts: [
      ["1:1", "Amatongo; or, Ancestor Worship"],
      ["2:1", "Ukwaba equivalent to Create"],
      ["2:13+1", "The people do not worship all Amatongo indifferently"],
      ["3:1", "The Amatongo are felt in the Shoulders"],
      ["4:1", "Laying the Itongo, or Spirit"],
      ["5:1", "The Amatongo reveal Medicines, &c., in dreams"],
      ["6:1", "A man's Itongo resembles him in character"],
      ["8:1", "A Doctor of Medicine deceived by the Itongo"],
      ["9:1", "How the Amatongo are worshipped"],
      ["10:1", "The mode of slaughtering a Bullock"],
      ["11:1", "Laying the Spirit of Divination"],
      ["11:38+1", "How to distinguish Snakes which are Amatongo from common Snakes"],
      ["12:1", "Men turn into many kinds of Animals"],
      ["13:1", "The order in which the Amatongo are worshipped"],
      ["13:6+1", "Tale of an Imamba"],
      ["14:1", "Removing from one country to another"],
      ["15:1", "Royal Attendants"],
      ["17:1", "Izalukazana"],
      ["17:8+1", "Crying at the Holes from which Medicines have been dug"],
      ["18:1", "Sneezing"],
      ["19:1", "Vows to Sacrifice to the Amatongo"],
      ["20:1", "The Amatongo make revelations by Dreams"],
      ["21:1", "Ecstasy and Dreams"],
      ["22:1", "Uguaise's Dream"],
      ["23:1", "Subjective Apparitions"],
      ["23:12+1", "Inkosazana"],
    ],
    noted: [],
    odd: ["2:2", "11:9", "11:10", "11:11", "11:12", "11:13", "11:21", "11:22", "11:23", "11:26", "11:27", "13:21"],
  },
  diviners: {
    work: "amazulu-diviners",
    version: "callaway-diviners",
    book: "diviners",
    first: /^\S+ condition of a man who/i,
    second: /^about to be an inyanga/i,
    opening: "Diviners",
    read: DIVINERS_READ,
    // the headings as printed (pdf 266, 275, 287, 306, 312, 318, 321, 326, 330, 343, 345, 347, 352, 355, 368, 382, 400, 405,
    // 408, 409, 411, 412, 414, 416); "Heaven-herds. Rain-doctors" stands under the division title "Heaven-Doctors, &c."
    starts: [
      ["1:1", "The Initiation of a Diviner"],
      ["1:14+1", "The way in which a person begins to be a Diviner"],
      ["1:55+1", "The Doctor of Divination, the Isanusi, Ibuda, or Umungoma"],
      ["2:1", "The Diviner mistaken"],
      ["3:1", "The Account of Ukanzi"],
      ["5:1", "Consulting the Diviner"],
      ["5:10", "To bar the way against the Amatongo and against disease supposed to be occasioned by them"],
      ["6:1", "Umwahleni, the Diviner"],
      ["7:1", "Divining with Sticks and Bones"],
      ["8:1", "Magical Practices"],
      ["9:1", "Other modes of divining"],
      ["10:1", "Chiefs divine"],
      ["11:1", "The Chief's Vessel"],
      ["12:1", "Divining by Familiar Spirits"],
      ["13:1", "Another account"],
      ["14:1", "Heaven-herds. Rain-doctors"],
      ["15:1", "The Sky, Sun, Moon, and Stars"],
      ["16:1", "The Sun, Moon, and Stars"],
      ["17:1", "The Male and Female Heavens"],
      ["18:1", "The Smiting of the Heaven"],
      ["19:1", "Treating the Heaven"],
      ["20:1", "Heaven-Medicines"],
      ["21:1", "The Insingizi and Ingqungqulu"],
      ["22:1", "Magical Songs"],
    ],
    // "beats any coloured men" (2:37 of our reading, in "The Diviner mistaken")
    noted: ["2:1"],
    odd: ["13:45", "22:7"],
  },
  abatakati: {
    work: "amazulu-abatakati",
    version: "callaway-abatakati",
    book: "abatakati",
    first: /^\S+ are medicines which give/i,
    second: /^chiefs strength and presence/i,
    opening: "Medical Magic and Witchcraft",
    read: ABATAKATI_READ,
    starts: [
      ["1:1", "The Strength of Medicines"],
      ["2:1", "It is difficult to drink out of the Cup of a Chief"],
      ["3:1", "The Magic of Ufaku"],
      ["4:1", "Intelezi"],
      ["5:1", "Intelezi for Soldiers"],
      ["6:1", "The Bird-doctor"],
    ],
    noted: [],
    odd: ["5:1"],
  },
};

// ───────────────────────────── Plotinus, the Second Ennead (MacKenna) ─────────────────────────────

const PLOTINUS_BASE = { id: "plotinuspsychicp00plotuoft", xml: "plotinuspsychicp00plotuoft_djvu.xml" };
/** Other scans of the 1921 printing (the 1930 one-volume issue is not used). */
const PLOTINUS_WITS = [
  { id: "plotinustranslat02burkuoft", file: "plotinustranslat02burkuoft_djvu.txt" },
  { id: "plotinustranslat00plot", file: "plotinustranslat00plot_djvu.txt" },
];
const ORD = ["FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH", "SIXTH", "SEVENTH", "EIGHTH", "NINTH"];
/** The tractates: MacKenna's titles, and the number of sections he prints in each. */
const PLOTINUS_TRACTATES: [string, number][] = [
  ["II. 1. On the Kosmos or on the Heavenly System", 8],
  ["II. 2. The Heavenly Circuit", 3],
  ["II. 3. Are the Stars Causes?", 18],
  ["II. 4. Matter in its Two Kinds", 16],
  ["II. 5. On Potentiality and Actuality", 5],
  ["II. 6. Quality and Form-Idea", 3],
  ["II. 7. On Complete Transfusion", 3],
  ["II. 8. Why Distant Objects Appear Small", 2],
  ["II. 9. Against Those that Affirm the Creator of the Kosmos and the Kosmos Itself to be Evil (\"Against the Gnostics\")", 18],
];
/** Section numbers the base OCR lost (set alone above the section; read on the page images): [tractate, section, first words]. */
const PLOTINUS_SECTIONS: [number, number, RegExp, "skip"?][] = [];
const PLOTINUS_READ = String.raw`
# Every section read in full on the page images of plotinuspsychicp00plotuoft by five readers (pdf 154-175, 175-194,
# 194-216, 216-236, 236-254). Section numbers the vote left on paragraph ends ("4-") and a running head are taken out.
# ── band 1 (pdf 154-175), REFs 1:1-3:5: one reader. Kept as printed: "soulless or unsouled" (3:2), "Or, better;" (2:1), "Ideal-form" (1:1), the ligature in "Timæus". ──
1:2|sphere. "\n\nHow, "he asks," can these corporeal and visible entities continue eternally unchanged in identity? evidently|sphere.\n\n"How," he asks, "can these corporeal and visible entities continue eternally unchanged in identity?"—evidently
1:3|And our answer is "Because the flux is not outgoing where there|And our answer is "Because the flux is not outgoing": where there
1:3|embracing, sustaining ing; and since|embracing, sustaining; and since
1:3|abidingly self-identical. 4-|abidingly self-identical.
1:6|Timaeus pronounced|Timæus pronounced
1:6|(with Timaeus; as|(with Timæus; as
1:6|No doubt Timaeus speaks|No doubt Timæus speaks
1:7|celestial fire-not as being|celestial fire—not as being
1:7|where we read:—"\n\nAt the second circuit from the earth, God kindled a light he is speaking|where we read:—\n\n"At the second circuit from the earth, God kindled a light": he is speaking
2:1|is dis- tinctively a point|is distinctively a point
2:3|in which it is involved for if a single|in which it is involved: for if a single
3:3|no main function in our regard. 4-|no main function in our regard.
# ── band 2 (pdf 175-194), REFs 3:6-4:6: one reader. "Timæus" as printed; line-end hyphens judged: "faintheartedness", "unrightly", "fore-planning", "forming-Idea" (the print uses both forms nearby). ──
3:9|Timaeus|Timæus
3:9|for the "We\n\nThe "We"|for the "We"?\n\nThe "We"
3:11|faintheartedness and ambition... in love...;|faintheartedness; and ambition . . . in love . . .;
3:11|Intelligence towards the highest|Intelligence (=towards the highest
3:12|Human- Principle|Human-Principle
3:13|"following upon Zeus it has been said—" as he proceeds towards the Intelligible Kind. "|"following upon Zeus"—it has been said—"as he proceeds towards the Intelligible Kind."
3:13|musical effect. 14-|musical effect.
3:14|un-rightly|unrightly
3:16|act of the Reason- Principles|act of the Reason-Principles
3:16|evil to the Reason- Principles|evil to the Reason-Principles
3:16|bring the Reason- Principles|bring the Reason-Principles
3:17|Ideal- Principles|Ideal-Principles
4:1|the stuff lying the primal-constituents|the stuff underlying the primal-constituents
4:2|in the Supreme. 3-|in the Supreme.
4:5|forming- Idea|forming-Idea
4:5|indetermination(= Matter)|indetermination (=Matter)
4:6|other than Idea. 7-|other than Idea.
# ── band 3 (pdf 194-216), REFs 4:7-6:1: one reader. Kept as printed: "warmness" (6:1), "undeterminateness" (4:11), "can not" (5:4), "co-æval" (4:7). Broken type read as intended: "naturc", "a·y", "darknes?", "foı", "th3", "ȷn", "Reaĺity". The Greek of 6:1 is printed in Latin letters with Greek accents and breathings (the breathing written as U+0313), checked on the page image. ──
4:7|co-aeval|co-æval
4:10|towards darknesr,|towards darkness,
4:10|an Ideal- Principle|an Ideal-Principle
4:10|about Non-Being. "|about Non-Being.
4:11|But, given Magnitude|"But, given Magnitude
4:11|existence of body? "|existence of body?"
4:11|container of all the rest. "|container of all the rest.
4:11|A certain mass then|"A certain mass then
4:11|by way of Matter. ""|by way of Matter."
4:11|Or, taking a larger view|"Or, taking a larger view
4:11|without a content. "|without a content."
4:12|the Ideal- Forms of body|the Ideal-Forms of body
4:15|boundlessness and determination|boundlessness and indetermination
4:15|between phase and phase of Indefiniteness|between phase and phase of Indefiniteness?
4:15|of the Image- Kind|of the Image-Kind
5:1|in (i) bronze|in (1) bronze
5:1|water(= primal-liquid)|water (=primal-liquid)
5:3|Intellectual Principle. 4-|Intellectual Principle.
6:1|(to on and he ousia)|(tò o̓̀n and hē ou̓sía)
6:1|a perf ectionment|a perfectionment
# ── band 4 (pdf 216-236), REFs 6:2-9:7: one reader. Kept as printed: "foreborne" (9:4), "unmistakeably" (7:1), "irremoveably" (7:3), "Timæus". Broken type: "tnen" (7:2) read "then". ──
6:3|("Quality- Activities")|("Quality-Activities")
6:3|distinctive in these Activities ")—not|distinctive in these ("Quality-Activities")—not
7:1|so we find a new magnitude the blending|so we find a new magnitude; the blending
7:2|everywhere in the pulp. "\n\nNot the water; the quality of the water. "\n\nBut|everywhere in the pulp.\n\n"Not the water; the quality of the water."\n\nBut
7:2|without producing disintegration the bodilessness|without producing disintegration: the bodilessness
7:2|If, tnen, what|If, then, what
7:2|reject magnitude. 3-|reject magnitude.
8:2|elsewhere dismissed one point|elsewhere dismissed; one point
9:6|from the Timaeus, where we read:—"\n\nAs many|from the Timæus, where we read:—\n\n"As many
9:6|contained in this All. "\n\nMisunderstanding|contained in this All."\n\nMisunderstanding
# ── band 5 (pdf 236-254), REFs 9:8-9:18: one reader. Kept as printed: "negligeable" (9:13), "a Providence watching entires", "inconsistency; Where we love", "immoveable" (9:16). Broken type: "nction" (9:17, p. 252) read "notion". ──
9:8|outgoing there must|outgoing; there must
9:8|the Divine? 9-|the Divine?
9:9|perfect-though not|perfect—though not
9:9|the Intel- 228 PLOTINUS Intellectual Sphere|the Intellectual Sphere
9:9|above the Intellectual- Principle is to fall|above the Intellectual-Principle is to fall
9:9|the very heavens others take|the very heavens"; others take
9:11|terminology-brought into|terminology—brought into
9:12|the Creator had not wit|the Creator had not wit to do so.
9:13|ask that ail men|ask that all men
9:13|not Sense- Perception|not Sense-Perception
9:13|than the Intellectual- Principle, and That|than the Intellectual-Principle, and That
9:17|path of process or, if|path of process: or, if
`;
const PLOTINUS_ODD: string[] = [];

async function plotinus2() {
  const pages = djvuLines(await iaXml(PLOTINUS_BASE.id, PLOTINUS_BASE.xml));
  const first = pages.findIndex((ls) => ls.some((l) => /^THE\s+SECOND\s+ENNEAD/.test(l.t.trim())));
  if (first < 0) throw new Error("plotinus2: no Second Ennead");
  const step = stepOf(pages.slice(first, first + 30), 40, 95);
  const lines: VLine[] = [];
  let tr = 0;
  let sec = 0;
  let title = false; // the tractate's title lines (centred), after its heading
  let done = false;
  for (let p = first; p < pages.length && !done; p++) {
    // (a printed line the OCR split in two at a wide space is put together again)
    const rows: DLine[] = [];
    for (const l of pages[p].slice().sort((a, b) => a.top - b.top || a.x - b.x)) {
      const r = rows.at(-1);
      if (r && Math.abs(l.top - r.top) < Math.min(l.h, r.h) / 2) {
        const [a, b] = l.x < r.x ? [l, r] : [r, l];
        rows[rows.length - 1] = { ...a, t: `${a.t} ${b.t}`, boxes: [...a.boxes, ...b.boxes] };
      } else rows.push(l);
    }
    let ls = rows.filter((l) => /[A-Za-z]{3}/.test(l.t) || /^[\dIilnoOS.,\-–]{1,5}$/.test(l.t.trim()));
    if (ls.some((l) => /^NOTE ON THE ORDER/.test(l.t.trim()))) break;
    if (ls.length && (/\d/.test(ls[0].t) || /PLOTINUS/.test(ls[0].t)) && ls[0].t.length < 70 && (ls[1] ? ls[1].top - ls[0].top > step * 1.2 : true)) ls = ls.slice(1);
    if (ls.length && /^\d+$/.test(ls.at(-1)!.t.trim())) ls = ls.slice(0, -1);
    if (!ls.some((l) => /[a-z]{3} [a-z]{2,} [a-z]{2,}/.test(l.t))) {
      if (tr) done = true;
      continue;
    }
    const small = smallType(ls, step);
    const body = ls.filter((l) => rightOf(l) - l.x > 1000);
    const left = median(body.map((l) => l.x));
    const right = median(body.map(rightOf));
    for (const [k, l] of ls.entries()) {
      const t = l.t.trim();
      if (/^THE\s+SECOND\s+ENNEAD/.test(t)) continue;
      const head = new RegExp(`^${ORD[tr] ?? "NONE"}\\s+TRACTATE`).exec(t);
      if (head) {
        tr++;
        sec = 0;
        title = true;
        continue;
      }
      if (!tr) continue;
      const gapBefore = k > 0 ? l.top - ls[k - 1].top : step * 2;
      const lone = rightOf(l) - l.x < 160 && t.length <= 5 && l.x - left < 80 && (gapBefore > step * 1.3 || title);
      if (title) {
        const centred = Math.abs((l.x + rightOf(l)) / 2 - (left + right) / 2) < 80 && l.x - left > 100;
        // (II. 9's long title, set across the measure in three lines)
        if ((centred || /^Against Those that Affirm|^the Kosmos Itself to be Evil|Against the Gnostics/.test(t)) && !lone) continue;
        title = false;
      }
      if (small.has(l) && process.env.SHOW) console.log(`plotinus2: small type (kept; a note?): pdf ${p} ${t.slice(0, 70)}`);
      const lost = PLOTINUS_SECTIONS.find(([a, b, re]) => a === tr && b === sec + 1 && re.test(t));
      if (lone || lost) {
        sec++;
        if (process.env.SHOW) console.log(`section ${tr}:${sec} pdf ${p} "${t}"`);
        if (lone || lost?.[3]) continue;
      }
      if (!sec) sec = 1; // (a first section whose number the OCR lost)
      const para = l.x - left > 70 && !/^[a-z]/.test(t); // (a line that opens with the second half of a broken word can carry a wrong place)
      lines.push({ ...l, key: `${tr}:${sec}`, sep: para ? "\n\n" : " " });
    }
  }
  const got = new Map<number, number>();
  for (const l of lines) got.set(+l.key.split(":")[0], Math.max(got.get(+l.key.split(":")[0]) ?? 0, +l.key.split(":")[1]));
  const off = PLOTINUS_TRACTATES.map(([, n], i) => (got.get(i + 1) === n ? "" : `II.${i + 1}: ${got.get(i + 1)} sections, expected ${n}`)).filter(Boolean);
  if (off.length) console.log(`plotinus2: SECTION COUNTS OFF:\n${off.join("\n")}`);
  const settled = await settleLines("plotinus2", lines, PLOTINUS_WITS);
  const { verses, pages: pageOf } = gather(settled, (t) => t.split("\n\n").map(tidyProse).join("\n\n"));
  await dump("plotinus2", verses, pageOf);
  if (off.length) throw new Error("plotinus2: section counts off");
  if (unread(PLOTINUS_READ)) return console.log("plotinus2: not read yet, dump only");
  applyRead("plotinus2", PLOTINUS_READ, verses);
  const chapters: Chapter[] = PLOTINUS_TRACTATES.map(([title], i) => ({
    title,
    verses: [...verses].filter(([k]) => k.startsWith(`${i + 1}:`)).map(([k, t]) => ({ v: k.split(":")[1], t })),
  }));
  // (the version also holds the First Ennead, scripts/import-gap-4.ts: only this book is cleared)
  await rm(path.join(ROOT, "data", "texts", "plotinus-enneads", "mackenna", "second-ennead"), { recursive: true, force: true });
  await writeBook("plotinus-enneads", "mackenna", "second-ennead", chapters, 9, new Set(PLOTINUS_ODD));
}

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = {
  amatongo: () => callawayPart(PARTS.amatongo),
  diviners: () => callawayPart(PARTS.diviners),
  abatakati: () => callawayPart(PARTS.abatakati),
  plotinus2,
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
