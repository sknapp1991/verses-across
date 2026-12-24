/**
 * Gap list, batch 13: the Testaments of the Twelve Patriarchs, translated by R. H. Charles, from R. H. Charles, ed.,
 * The Apocrypha and Pseudepigrapha of the Old Testament in English, vol. 2 (Oxford: Clarendon Press, 1913).
 *
 *   npx tsx scripts/import-gap-13.ts
 *
 * Method as scripts/import-gap-11.ts (same volume): base = Windows' OCR of 300 dpi grey renders of the scan
 * apocryphapseudep0002rhch_w1w3 (pdf pages 315-379), each word settled by a vote of archive.org's OCR of that scan and
 * of the Toronto copy of the same printing (charles2, apocryphapseudep02charuoft); then every line read against the
 * page images (READ); verses begin where STARTS says, each checked against the line of its margin figure.
 *
 * Charles's signs kept as printed: ( ) [ ] < > and the half brackets; points of omission spaced. Daggers left out,
 * the words kept (as in gap-11). Footnotes, introduction and the two appendices (late Hebrew and Aramaic/Greek texts) left out.
 *
 * Every correction, verse start and parallel column is a row in the tables in scripts/data/gap-13/.
 * Raw: data/raw/gap-13/. -> data/texts/ot-pseudepigrapha/charles-apot/<book>/<n>.json
 */
import { writeFileSync } from "node:fs";
import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { cached, ROOT, writeChapter, type Verse } from "./lib/world";
import { daggerNotes } from "./lib/charles-daggers";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { fill, hyphenRule, lineWords, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";

const RAW = "gap-13";
/** The scans' OCR files, downloaded for batch 10. */
const SCANS = "gap-10/scans";
type Chapter = { title?: string; verses: Verse[]; note?: string };
const rawPath = (...p: string[]) => path.join(ROOT, "data", "raw", RAW, ...p);

/** The hard checks every verse must pass before it is written. */
function check(where: string, t: string, oddQuotesOk = false, oddBracketsOk = false) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (!oddQuotesOk && (t.match(/"/g) ?? []).length % 2) throw new Error(`${where}: unbalanced double quotation marks: ${t.slice(0, 160)}`);
  if (/[“”‘’]/.test(t)) throw new Error(`${where}: curly quotation marks (the house writes straight ones): ${t.slice(0, 120)}`);
  if (/\[\d+\]|_|=|\{\{|<\/?[a-z]+(?:\s+[a-z-]+=|\s*\/?>)|&[a-z]+;|\^|¶|\\|•|■|[¢@®°§|~}{]/.test(t)) throw new Error(`${where}: markup or an OCR mark left: ${t.slice(0, 120)}`);
  // square brackets (interpolations), round ones (words supplied) and angle ones (restorations) must pair up
  if (!oddBracketsOk && (t.match(/\[/g) ?? []).length !== (t.match(/\]/g) ?? []).length) throw new Error(`${where}: unbalanced square brackets: ${t.slice(0, 160)}`);
  if ((t.match(/\(/g) ?? []).length !== (t.match(/\)/g) ?? []).length) throw new Error(`${where}: unbalanced round brackets: ${t.slice(0, 160)}`);
  if (!oddBracketsOk && (t.match(/[<⟨]/g) ?? []).length !== (t.match(/[>⟩]/g) ?? []).length) throw new Error(`${where}: unbalanced angle brackets: ${t.slice(0, 160)}`);
  if (!oddBracketsOk && (t.match(/⌈/g) ?? []).length !== (t.match(/⌉/g) ?? []).length) throw new Error(`${where}: unbalanced half brackets: ${t.slice(0, 160)}`);
  // note figures or marks left glued to a word or a stop; the daggers, which are left out
  if (/[a-z][,;:.!?'"\])]?\d|\d[a-z]|[A-Za-z][,;:.][!?*†‡]|\*|†|‡/i.test(t.replace(/\b\d+(?:st|nd|rd|th)\b/g, ""))) throw new Error(`${where}: a figure or mark stuck to a word (a note mark? a dagger?): ${t.slice(0, 160)}`);
  // points of omission are always spaced in this print (". . ."): run together, they are the OCR's or a witness's
  if (/\.\.\.|\w\.\.(?!\.)/.test(t)) throw new Error(`${where}: unspaced points of omission: ${t.slice(0, 160)}`);
  // a lone figure left in a verse (a verse number the split did not take)
  if (/(?:^|\s)\(?\d{1,3}\)?(?=\s|,(?!\d{3})|$)/.test(t)) throw new Error(`${where}: a lone figure (a verse number left in the text?): ${t.slice(0, 160)}`);
  // (one blank line inside a verse is allowed: a paragraph break inside a verse; one line break: a line of verse)
  if (/ {2}|^\s|\s$| [,;:.!?]|\n\n\n|^\n|\n$| \n|\n /.test(t.replace(/ ?\.(?: \.)+(?: (?=[,;:.]))?/g, "."))) throw new Error(`${where}: spacing: ${JSON.stringify(t.slice(0, 120))}`);
}

async function writeBook(work: string, version: string, book: string, chapters: Chapter[], expect?: number, oddQuotes = new Set<string>(), oddBrackets = new Set<string>()) {
  if (expect !== undefined && chapters.length !== expect) throw new Error(`${work}/${book}: ${chapters.length} chapters, expected ${expect}`);
  for (const [i, c] of chapters.entries()) {
    if (!c.verses.length) throw new Error(`${work}/${book} ${i + 1}: empty`);
    for (const v of c.verses) check(`${work}/${book} ${i + 1}:${v.v}`, v.t, oddQuotes.has(`${book} ${i + 1}:${v.v}`), oddBrackets.has(`${book} ${i + 1}:${v.v}`));
  }
  // the allow-lists must themselves be true: every verse in them really is unbalanced
  const uneven = (t: string, a: string, b: string) => t.split(a).length !== t.split(b).length;
  for (const [list, what] of [[oddQuotes, "quotation marks"], [oddBrackets, "brackets"]] as const)
    for (const k of list) {
      if (!k.startsWith(`${book} `)) continue;
      const [c, v] = k.split(" ")[1].split(":").map(Number);
      const t = chapters[c - 1]?.verses.find((y) => +y.v === v)?.t;
      const odd = t !== undefined && (what === "brackets" ? uneven(t, "[", "]") || uneven(t, "⟨", "⟩") || uneven(t, "⌈", "⌉") : (t.match(/"/g) ?? []).length % 2 === 1);
      if (!odd) throw new Error(`${work}/${book} ${k}: listed as unbalanced ${what}, but it is not`);
    }
  for (const [i, c] of daggerNotes(book, chapters).entries()) await writeChapter(work, version, book, i + 1, c.verses, c.note, c.title);
  const words = chapters.reduce((n, c) => n + c.verses.reduce((m, v) => m + v.t.split(/\s+/).length, 0), 0);
  console.log(`${work.padEnd(22)} ${version.padEnd(14)} ${book.padEnd(26)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses ${String(words).padStart(7)} words`);
  return words;
}

// ───────────────────────────── scans ─────────────────────────────

const iaUrl = (id: string, file: string) => `https://archive.org/download/${id}/${encodeURIComponent(file)}`;
/** Scans whose archive.org files are not named after their id: the name they are cached under → [id, file stem]. */
const IA_ALIAS: Record<string, [string, string]> = {
  charles2: ["Charles_The-Apocrypha-of-the-Old-Testament-vol-2_1913", "charles2"],
};
const iaFile = (name: string, ext: string) => (IA_ALIAS[name] ? iaUrl(IA_ALIAS[name][0], `${IA_ALIAS[name][1]}${ext}`) : iaUrl(name, `${name}${ext}`));
const iaText = (name: string) => cached(SCANS, `${name}.txt`, iaFile(name, "_djvu.txt")).then((t) => t.replace(/\r/g, ""));

/**
 * Windows' built-in OCR of the base scan's page images (scripts/windows-ocr.ps1 over PyMuPDF renders at 300 dpi, grey,
 * data/raw/gap-11/img300; data/raw/gap-11/winocr-charles.txt: "### pdf page N", then "boxes<TAB>text" per line).
 */
const winocrText = (name: string) => readFile(rawPath(`${name}.txt`), "utf8").then((t) => t.replace(/\r/g, "").split("\n").filter((l) => !l.startsWith("###")).map((l) => l.replace(/^[^\t]*\t/, "")).join("\n"));

/** A line of the base: its box figures in the margin are taken out of the text and kept (figs). */
type PLine = DLine & { right: number; figs: string };

/** Windows' OCR as a base: its lines with their places, page by page. */
async function winocrLines(name: string): Promise<PLine[][]> {
  const pages: PLine[][] = [];
  let page = -1;
  for (const row of (await readFile(rawPath(`${name}.txt`), "utf8")).replace(/^\uFEFF/, "").replace(/\r/g, "").split("\n")) {
    const m = /^### pdf page (\d+)/.exec(row);
    if (m) {
      page = +m[1];
      pages[page] = [];
      continue;
    }
    const [boxes, t] = row.split("\t");
    if (t === undefined || !t.trim()) continue;
    const bs = boxes.split(" ").map((b) => b.split(",").map(Number));
    const top = Math.min(...bs.map((b) => b[1]));
    const ws = t.trim().split(/\s+/);
    pages[page].push({ page, x: bs[0][0], top, h: Math.max(...bs.map((b) => b[1] + b[3])) - top, t: t.trim(), boxes: bs, right: Math.max(...bs.map((b) => b[0] + b[2])), figs: "" });
  }
  return pages;
}

/** What a dump shows for a verse's breaks: " / " a line break, " ¶ " a paragraph break. */
const shown = (t: string) => t.replace(/\n\n/g, " ¶ ").replace(/\n/g, " / ");

/** A pattern for the OCR's readings of a printed phrase: at each half bracket or dagger, the marks it made of it. */
function printed(want: string) {
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
  const parts = want.split(/[⌈⌉†]/);
  const edge = "['!1|rt{}\\]¹]{0,3}";
  let re = "";
  parts.forEach((x, i) => {
    const piece = i && i < parts.length - 1 ? x.trim() : i ? x.replace(/^ +/, "") : x.replace(/ +$/, "");
    if (i) re += !parts.slice(0, i).join("") || !parts.slice(i).join("") ? edge : "[\\s'!1|rt{}\\]\\[¹\"]{0,4}?";
    re += esc(piece);
  });
  return re;
}

/**
 * Readings from the page images, one per line: "ref|as the vote has it|as printed" ("#" lines are notes; "\n" is a
 * line break, "\n\n" a paragraph break, "¦" a "|"). The old text must stand exactly once in the text; "ref|=|text"
 * replaces the whole of it. Every row must be used.
 */
function applyRead(name: string, table: string, verses: Map<string, string>, quiet = false) {
  let n = 0;
  const failed: string[] = [];
  for (const row of table.split("\n")) {
    if (!row.trim() || row.startsWith("#")) continue;
    // "ref|~as printed": the print's words alone; the vote's reading of its half brackets and daggers is found by itself
    const fz = /^([^|]+)\|~(.*)$/.exec(row);
    if (fz) {
      const t = verses.get(fz[1]);
      const want = fz[2].replace(/\\n/g, "\n");
      let hits = t === undefined ? [] : [...t.matchAll(new RegExp(printed(want), "g"))];
      // several: the one where the OCR left a mark is the one meant
      const marked = hits.filter((h) => h[0] !== want.replace(/[⌈⌉†]/g, ""));
      if (hits.length > 1 && marked.length === 1) hits = marked;
      if (t === undefined || hits.length !== 1) failed.push(`${name} ${fz[1]}: "${want}" ${hits.length ? "found twice" : "not found"}`);
      else {
        verses.set(fz[1], t.slice(0, hits[0].index) + want.replace(/†/g, "") + t.slice(hits[0].index! + hits[0][0].length));
        n++;
      }
      continue;
    }
    const [ref, bad, good] = row.split("|").map((x) => x.replace(/\\n/g, "\n").replace(/¦/g, "|"));
    if (good === undefined) throw new Error(`${name}: bad row ${row}`);
    const t = verses.get(ref);
    if (t === undefined) {
      failed.push(`${name}: no verse ${ref}`);
      continue;
    }
    if (bad === "=") verses.set(ref, good);
    else {
      const at = t.indexOf(bad);
      if (at < 0 || t.indexOf(bad, at + 1) >= 0) {
        failed.push(`${name} ${ref}: "${bad}" ${at < 0 ? "not found" : "found twice"}`);
        continue;
      }
      verses.set(ref, t.slice(0, at) + good + t.slice(at + bad.length));
    }
    n++;
  }
  if (failed.length) throw new Error(`${failed.length} rows did not apply:\n${failed.join("\n")}`);
  if (!quiet) console.log(`${name}: ${n} readings from the page images`);
  writeFileSync(rawPath(`${name}-read.tsv`), [...verses].map(([ref, t]) => `${ref}\t${shown(t)}`).join("\n") + "\n");
}

/**
 * The vote, the guards and the dumps, for one text: each word of the base settled by the witnesses; the texts (by key)
 * as the vote leaves them. `pre` mends a line's text before it is cut into words (base lines and witness texts alike);
 * `fixw` mends the OCR's habits with a word; `drop` is a token that is no word of the text.
 */
async function vote(name: string, lines: TLine[], wits: [string, number][], fixw: (w: string) => string, drop: (w: string) => boolean, pre: (t: string) => string = (t) => t) {
  const vocab = await englishVocab();
  const wtexts = (await Promise.all(wits.map(([w]) => (w.startsWith("winocr-") ? winocrText(w) : iaText(w))))).map(pre);
  lines = lines.map((l) => ({ ...l, t: pre(l.t) }));
  const join = hyphenRule(lines.map((l) => l.t).join("\n"), wtexts, vocab);
  const words = lineWords(lines.map((l) => ({ t: l.t, kind: l.key })), join, fixw).filter((x) => !drop(x.w));
  const witnesses: Witness[] = wits.map(([w, weight], k) => ({ name: w, weight, words: tokens(wtexts[k], join).map(fixw).filter((x) => !drop(x)) }));
  const r = settle(words.map((x) => x.w), words.map((x) => lines[x.line].page), witnesses, vocab);
  // A word at a page's edge (last before the turn, first after it) has no neighbour on its own page to hold the
  // witnesses' alignment, and they can pair it with a copy in the footnotes or the running head (Pss. 4:1 "the Lord,"
  // became the footnote's "the Lord..."): there the base's own reading stands, and each such change is listed
  // (<name>-edges.txt) for a look at the images.
  {
    const edges: string[] = [];
    words.forEach((x, i) => {
      const pg = lines[x.line].page;
      const edge = (i + 1 < words.length && lines[words[i + 1].line].page !== pg) || (i > 0 && lines[words[i - 1].line].page !== pg);
      const got = r.out[i].filter((w) => w !== '"');
      if (edge && got.join(" ") !== x.w.replace(/["“”]/g, "")) {
        edges.push(`pdf ${pg}\t${x.w} (vote: ${got.join(" ")})`);
        const q = r.out[i].filter((w) => w === '"');
        r.out[i] = [...(r.out[i][0] === '"' ? q.slice(0, 1) : []), x.w.replace(/["“”]/g, ""), ...(r.out[i].at(-1) === '"' && r.out[i].length > 1 ? q.slice(-1) : [])];
      }
    });
    await writeFile(rawPath(`${name}-edges.txt`), edges.join("\n") + "\n");
    console.log(`${name}: ${edges.length} changes at a page's edge undone (${name}-edges.txt)`);
  }
  console.log(`${name}: ${words.length} words; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  // the guard against lines lost from the text: every run of 5 or more words that two witnesses have between two of
  // the base's words on one page → <name>-gaps.txt, each read on the images
  {
    const gapRuns = new Map<number, string[]>();
    for (const w of witnesses) {
      const m = fill(alignTokens(words.map((x) => keyOf(x.w)), w.words.map(keyOf)));
      for (let i = 0; i + 1 < words.length; i++)
        if (m[i] >= 0 && m[i + 1] - m[i] > 5 && m[i + 1] - m[i] < 60 && lines[words[i].line].page === lines[words[i + 1].line].page) gapRuns.set(i, [...(gapRuns.get(i) ?? []), w.words.slice(m[i] + 1, m[i + 1]).join(" ")]);
    }
    const rows = [...gapRuns].filter(([, rs]) => rs.length >= 2).map(([i, rs]) => `${i}\tpdf ${lines[words[i].line].page}\t${words[i].w} | ${words[i + 1].w}\t${rs[0].slice(0, 300)}`);
    await writeFile(rawPath(`${name}-gaps.txt`), rows.join("\n") + "\n");
    console.log(`${name}: ${rows.length} runs of 5+ words in two witnesses that the base lacks (${name}-gaps.txt)`);
  }
  const around = (i: number) => words.slice(Math.max(0, i - 5), i + 6).map((x, k) => (k === Math.min(5, i) ? `[${x.w}]` : x.w)).join(" ");
  await writeFile(
    rawPath(`${name}-doubts.txt`),
    r.doubts.map((d) => `pdf ${lines[words[d.at].line].page}\t${d.kind}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n") + "\n",
  );
  for (let i = 0; i + 1 < words.length; i++) {
    const a = lines[words[i].line];
    const b = lines[words[i + 1].line];
    if (words[i].line !== words[i + 1].line && (a.key !== b.key || b.join !== "run") && /^["“”]/.test(words[i + 1].w) && r.out[i].at(-1) === '"') {
      r.out[i].pop();
      r.out[i + 1].unshift('"');
    }
  }
  const out = lines.map(() => [] as string[]);
  words.forEach((x, i) => out[x.line].push(...r.out[i]));
  // the settled text line by line, page by page, for the readers (who read it beside the page images)
  {
    const rows: string[] = [];
    let pg = -1;
    lines.forEach((l, i) => {
      if (l.page !== pg) rows.push(`=== pdf ${(pg = l.page)}`);
      rows.push(`${l.key.includes(":title") ? "head " : l.join === "para" ? "  ¶  " : l.join === "line" ? "  /  " : "     "}${out[i].join(" ").replace(/ +([,;:.!?])/g, "$1")}`);
    });
    await writeFile(rawPath(`${name}-pages.txt`), rows.join("\n") + "\n");
  }
  const verses = new Map<string, string>();
  const pageOf = new Map<string, number[]>();
  lines.forEach((l, i) => {
    const t = out[i].join(" ").replace(/ +([,;:.!?])/g, "$1").trim();
    if (!t) return;
    verses.set(l.key, verses.has(l.key) ? `${verses.get(l.key)}${l.join === "para" ? "\n\n" : l.join === "line" ? "\n" : " "}${t}` : t);
    pageOf.set(l.key, [...new Set([...(pageOf.get(l.key) ?? []), l.page])]);
  });
  for (const [k, t] of verses)
    verses.set(
      k,
      t
        .split("\n\n")
        .map((p) => p.split("\n").map((x) => x.replace(/ +([,;:.!?])/g, "$1").replace(/ {2,}/g, " ").trim()).join("\n"))
        .map((p) => quotes(p.replace(/\n/g, " \u0001 ")).replace(/ ?\u0001 ?/g, "\n").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/ ?— ?/g, "—"))
        .join("\n\n"),
    );
  return { verses, pageOf, words, lines, out };
}

/** The dumps the readers work from: the text with its PDF pages, and what the hard checks would stop on. */
async function dumps(name: string, verses: Map<string, string>, odd: string[] = []) {
  await writeFile(rawPath(`${name}-text.tsv`), [...verses].map(([ref, t]) => `${ref}\t${shown(t)}`).join("\n") + "\n");
  const fails: string[] = [];
  for (const [k, t] of verses)
    try {
      check(k, t, odd.includes(k));
    } catch (e) {
      fails.push((e as Error).message.replace(/\n/g, " / "));
    }
  await writeFile(rawPath(`${name}-checks.txt`), fails.join("\n") + "\n");
  console.log(`${name}: ${fails.length} verses the hard checks would stop on (${name}-checks.txt)`);
}


// ───────────────────────────── Charles, APOT vol. 2: the Testaments ───────────────────────────

const BASE = "winocr-charles";
const BASE_SCAN = "apocryphapseudep0002rhch_w1w3";
const WITS: [string, number][] = [
  [BASE_SCAN, 1],
  ["charles2", 1],
  ["apocryphapseudep02charuoft", 0.5],
];

/** book id, the name in the print's title line, chapters as printed */
const BOOKS: [string, string, number][] = [
  ["treu", "REUBEN", 7],
  ["tsim", "SIMEON", 9],
  ["tlev", "LEVI", 19],
  ["tjud", "JUDAH", 26],
  ["tiss", "ISSACHAR", 7],
  ["tzeb", "ZEBULUN", 10],
  ["tdan", "DAN", 7],
  ["tnap", "NAPHTALI", 9],
  ["tgad", "GAD", 8],
  ["tash", "ASHER", 8],
  ["tjos", "JOSEPH", 20],
  ["tben", "BENJAMIN", 12],
];

/** Pages whose first footnote is not found by the gap and the smaller type: their first note line. */
const NOTES_AT: Record<number, RegExp> = {
  315: /^TITLE/,
  319: /^xviii\. 1, 2/,
  322: /^3\. The destruction/,
  323: /^II\. III\. The/,
  343: /^Thy king cometh/,
  365: /^TITLE/,
  366: /^7\. ten g/,
  374: /^II\. 1.{0,4}Jashar/,
};

/** A page without its running head and its footnotes (the first line after a wider gap that is set in smaller type). */
function body(ls0: PLine[]) {
  const merged: PLine[] = [];
  for (const l of ls0.slice().sort((a, b) => a.top - b.top)) {
    const m = merged.find((x) => Math.abs(x.top - l.top) < 14);
    if (!m) {
      merged.push({ ...l });
      continue;
    }
    const [a, b] = m.x <= l.x ? [m, l] : [l, m];
    Object.assign(m, { x: a.x, top: Math.min(a.top, b.top), t: `${a.t} ${b.t}`, boxes: [...a.boxes, ...b.boxes], right: Math.max(a.right, b.right) });
  }
  const ls = merged.sort((a, b) => a.top - b.top);
  const page = ls[0]?.page ?? -1;
  const cw = ls.map((l) => l.boxes.reduce((n, b) => n + b[2], 0) / Math.max(1, l.t.replace(/\s+/g, "").length));
  const med = (a: number[]) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  let foot = ls.length;
  for (let i = 2; i < ls.length; i++) {
    if (NOTES_AT[page]) {
      if (NOTES_AT[page].test(ls[i].t)) {
        foot = i;
        break;
      }
      continue;
    }
    const nx = [0, 1, 2, 3].map((k) => i + k).filter((j) => j < ls.length && ls[j].t.replace(/\s+/g, "").length > 30).map((j) => cw[j]);
    if (ls[i].top - ls[i - 1].top >= 46 && nx.length && med(nx) < 16.9) {
      foot = i;
      break;
    }
  }
  let lines = ls.slice(0, foot);
  const notes = ls.slice(foot);
  if (lines[0] && lines[0].top < 250) lines = lines.slice(1); // the running head
  while (lines.length && /^[^A-Za-z]*$/.test(lines.at(-1)!.t)) lines.pop(); // the page's figure
  return { lines, notes };
}

/** The margin figures (verse and chapter numbers) taken out of a line: tokens wholly left of the text's left edge. */
function margin(lines: PLine[]) {
  const xs = lines
    .filter((l) => l.t.length > 50)
    .map((l) => l.boxes[l.t.split(/\s+/).findIndex((w) => /^["'(\[<⌈A-Za-z]{2}/.test(w))]?.[0] ?? l.x)
    .sort((a, b) => a - b);
  const left = xs[Math.floor(xs.length / 10)] ?? 0;
  for (const l of lines) {
    const ws = l.t.split(/\s+/);
    if (ws.length !== l.boxes.length) continue;
    let k = 0;
    while (k < ws.length && l.boxes[k][0] + l.boxes[k][2] < left - 4) k++;
    if (!k) continue;
    l.figs = ws.slice(0, k).join(" ");
    l.t = ws.slice(k).join(" ");
    l.boxes = l.boxes.slice(k);
    l.x = l.boxes[0]?.[0] ?? left;
  }
  return left;
}

/** Lines set in parallel columns (two or three recensions) on these pages, by their tops: their verses are typed from the images (COLUMN_VERSES) and left out of the vote. */
const COLUMNS: Record<number, [number, number][]> = {
  323: [[750, 4000]],
  324: [[200, 545], [790, 4000]],
  325: [[0, 1400]],
  331: [[180, 485], [575, 1270]],
  336: [[550, 780]],
  340: [[640, 810]],
  342: [[860, 1420]],
  343: [[200, 920]],
  344: [[1060, 1290]],
  346: [[1270, 1480]],
  347: [[310, 450]],
  348: [[950, 1690]],
  350: [[860, 1800]],
  351: [[190, 345], [1340, 1530], [1640, 1785]],
  352: [[385, 530]],
  355: [[1180, 1485]],
  359: [[700, 1070]],
  360: [[1110, 1360]],
  362: [[815, 1040]],
  364: [[370, 550]],
  365: [[1450, 1650]],
  366: [[760, 925]],
  367: [[735, 1030], [1140, 1345]],
  368: [[500, 1260]],
  370: [[1450, 4000]],
  371: [[150, 480], [590, 790]],
  372: [[150, 4000]],
  373: [[200, 675], [850, 1030], [1150, 1390]],
  374: [[350, 1200], [1320, 1940]],
  375: [[330, 670], [1000, 1260], [1560, 1780]],
  376: [[720, 1295], [1390, 4000]],
  377: [[150, 385], [520, 790], [1080, 4000]],
  378: [[100, 345], [570, 775], [1040, 4000]],
  379: [[250, 1045], [1230, 4000]],
};

type TLine = PLine & { key: string; join: "para" | "line" | "run" };

function textLines(pages: PLine[][], cutOut: string[]) {
  const out: TLine[] = [];
  let book = -1;
  let prevRight = 0;
  let pageRight = 0;
  for (let p = 315; p <= 379; p++) {
    const { lines, notes } = body(pages[p]);
    const left = margin(lines);
    pageRight = Math.max(...lines.filter((l) => l.t.length > 40).map((l) => l.right));
    cutOut.push(`pdf ${p}\t${lines[0].top}\t${lines.at(-1)!.top + lines.at(-1)!.h}\t${lines.at(-1)?.t}\t||\t${notes[0]?.t ?? "(no notes)"}`);
    for (const l of lines) {
      const next = BOOKS[book + 1];
      if (next && new RegExp(`TESTAMENT.{1,8}${next[1]}[,;:.] ?THE`, "i").test(l.t)) {
        book++;
        prevRight = 0;
        continue;
      }
      if (book < 0 || !l.t || (COLUMNS[p] ?? []).some(([a, b]) => l.top >= a && l.top < b)) continue;
      const short = prevRight > 0 && prevRight < pageRight - 110;
      const indented = l.x > left + 30;
      const join = !prevRight ? "para" : indented && (short || l.right < pageRight - 110) ? "line" : short ? "para" : "run";
      prevRight = l.right;
      out.push({ ...l, key: BOOKS[book][0], join });
    }
  }
  if (book !== 11) throw new Error(`only ${book + 1} testament titles found`);
  return out;
}

/** The OCR's habits with this type: specks at a line's edge. */
const charlesPre = (t: string) => t.replace(/(^|\s)[|}_~]+(?=\s)/g, "$1").replace(/\s[|}_]+(?=\s|$)/g, "").replace(/_+/g, " ");
const charlesWord = (w: string) => w.replace(/^[|}_~]+|[|}_~»©]+$/g, "").replace(/^\d{1,2}(?=[A-Za-z]{2})/, "");

async function settleAll() {
  const pages = await winocrLines(BASE);
  const cut: string[] = [];
  const lines = textLines(pages, cut);
  await writeFile(rawPath("charles-notes-cut.txt"), cut.join("\n") + "\n");
  // (bare figures are the margins, in base and witnesses alike; the text writes its numbers in words)
  const drop = (w: string) => /^[*†‡|}_~]{1,3}$/.test(w) || /^[('"]*([2-9]|\d\d|[1-9] ?,)[,.')]*$/.test(w);
  const r = await vote("charles", lines, WITS, charlesWord, drop, charlesPre);
  // the readers' dump with each line's margin figures
  const rows: string[] = [];
  let pg = -1;
  r.lines.forEach((l, i) => {
    const L = l as TLine;
    if (L.page !== pg) rows.push(`=== pdf ${(pg = L.page)}`);
    rows.push(`${L.figs.padEnd(7)}${L.join === "para" ? "¶ " : L.join === "line" ? "/ " : "  "}${r.out[i].join(" ")}`);
  });
  await writeFile(rawPath("charles-figs.txt"), rows.join("\n") + "\n");
  return r;
}

/** Verses whose marks do not pair inside the verse, because the print opens them in one verse and closes them in another. */
const ODD_QUOTES = new Set<string>([]);
const ODD_BRACKETS = new Set<string>([
  "treu 2:3", "treu 3:2", "tlev 10:1", "tlev 10:2", "tjud 3:2", "tjud 3:3", "tjud 10:3", "tjud 10:4", "tjud 17:2", "tjud 18:1", "tjud 21:2", "tjud 21:4", "tiss 3:3", "tiss 3:4", "tiss 3:6", "tiss 3:8", "tiss 4:2", "tiss 4:3", "tiss 5:1", "tiss 5:2", "tiss 6:1", "tiss 6:2", "tiss 7:1", "tiss 7:2", "tiss 7:6", "tiss 7:7", "tzeb 3:6", "tzeb 3:7", "tzeb 5:1", "tzeb 5:2", "tzeb 6:4", "tzeb 6:6", "tzeb 7:1", "tzeb 8:3", "tdan 5:6", "tdan 5:7", "tnap 1:6", "tnap 1:7", "tgad 1:8", "tgad 1:9", "tgad 6:7", "tgad 7:1", "tash 7:4", "tash 7:7", "tjos 9:1", "tjos 9:4", "tjos 10:2", "tjos 10:4", "tben 5:1", "tben 5:2", "tben 6:6", "tben 6:7", "tben 9:3", "tben 9:5", "tben 11:1", "tben 11:2", "tben 11:5",
]);
/** What a chapter's note says beyond the columns. */
const NOTES: Record<string, string> = {
  "tlev 2": "The three columns here are α, Aα (the Armenian) and β Aβ S1, in that order.",
  "tlev 3": "The three columns here are α, Aα (the Armenian) and β Aβ S1, in that order.",
  "tsim 4": "In verses 5 and 8 the print splits single lines into parallel readings; both are kept, as separate paragraphs.",
  "tsim 6": "In verse 5 the print sets two forms of the saying side by side; both are kept, as separate paragraphs.",
  "tzeb 6": "The print notes that verses 4-6 are found in only some of the manuscripts (b d g).",
  "tzeb 7": "The print notes that chapters 7 to 8 verse 3 are found in only some of the manuscripts (b d g).",
  "tjos 2": "In verse 6 the two lines that follow the columns belong to the whole verse and are given last.",
  "tjos 19": "Verses 3 to 7 stand only in the right-hand column (the Armenian version).",
  "tben 2": "Verses 6 to 8 stand only in the right-hand column (the Armenian version).",
  "tben 3": "The right-hand column (the Armenian version) covers verses 2 to 5 in one passage; it is given with verse 2.",
  "tben 11": "Verses 3 to 5 are printed in one column, headed with the sign of one manuscript family only.",
};
/** Verses the page's turn or the OCR's line ends split into paragraphs that the print does not have. */
const JOIN = new Set(["treu 3:6", "treu 6:5", "tsim 4:4", "tlev 9:6", "tjud 13:3", "tjud 19:3", "tjud 22:1", "tzeb 4:9", "tnap 1:3", "tgad 1:4", "tjos 5:2", "tjos 10:2", "tben 3:6"]);
const WORK = "ot-pseudepigrapha";
const VERSION = "charles-apot";

const ORDINAL = ["First-born", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth", "Eleventh", "Twelfth"];
const MOTHER = ["Leah", "Leah", "Leah", "Leah", "Leah", "Leah", "Bilhah", "Bilhah", "Zilpah", "Zilpah", "Rachel", "Rachel"];
const title = (k: number) => {
  const n = BOOKS[k][1];
  return `The Testament of ${n[0]}${n.slice(1).toLowerCase()}, the ${ORDINAL[k]} Son of Jacob and ${MOTHER[k]}`;
};

/** A text without the marks a start phrase may or may not carry, and where each kept character stood. */
function bare(t: string) {
  let s = "";
  const at: number[] = [];
  for (let i = 0; i < t.length; i++) {
    const c = /\s/.test(t[i]) ? " " : t[i];
    if (/[⌈⌉'"\[\]†]/.test(c) || (c === " " && (!s || s.endsWith(" ")))) continue;
    s += c;
    at.push(i);
  }
  return { s, at };
}
const letters = (t: string) => t.toLowerCase().replace(/[^a-z]/g, "");

/** The hand-made tables (readings from the page images, verse starts, parallel columns): tracked, in scripts/data/gap-13/. */
const table = (book: string, kind: string) => readFile(path.join(ROOT, "scripts", "data", "gap-13", `${book}.${kind}`), "utf8").then((t) => t.replace(/\r/g, ""), () => "");

async function build(r: Awaited<ReturnType<typeof settleAll>>) {
  const verses = r.verses;
  await writeFile(rawPath("charles-stream.txt"), [...verses].map(([b, t]) => `=== ${b}\n${t}`).join("\n"));
  applyRead("charles", (await Promise.all(BOOKS.map(([b]) => table(b, "read")))).join("\n"), verses);
  const guard: string[] = [];
  let guarded = 0;
  let unfigured = 0;
  const books: [string, Chapter[]][] = [];
  const tsv: string[] = [];
  const problems: string[] = [];
  for (const [k, [book, , expected]] of BOOKS.entries()) {
    const stream = verses.get(book)!;
    const hay = bare(stream);
    // ── the margin figures: where each line that has one begins and ends in the text (in letters) ──
    const flat = letters(stream);
    const figured: { page: number; figs: string[]; from: number; to: number }[] = [];
    {
      let from = 0;
      r.lines.forEach((l, i) => {
        const L = l as TLine;
        if (L.key !== book) return;
        const own = letters(r.out[i].join(" "));
        let at = -1;
        for (let off = 0; off + 12 <= own.length && at < 0; off += 6) {
          const hit = flat.indexOf(own.slice(off, off + 12), from);
          if (hit >= 0 && hit - from < 600) at = hit - off;
        }
        if (at < 0) return;
        from = Math.max(from, at);
        const figs = L.figs.replace(/[Iil|]/g, "1").replace(/[oO]/g, "0").match(/\d+/g) ?? [];
        figured.push({ page: L.page, figs, from: at, to: at + own.length });
      });
    }
    // ── where each verse begins ──
    const starts: { c: number; v: number; at: number }[] = [];
    let pos = 0;
    for (const row of (await table(book, "starts")).split("\n")) {
      const m = /^(\d+):(\d+) (.*)$/.exec(row.trim());
      if (!m || m[3] === "-") continue;
      const want = bare(m[3]).s.trim();
      let hit = hay.s.indexOf(want, pos);
      while (hit > 0 && /[A-Za-z]/.test(hay.s[hit - 1])) hit = hay.s.indexOf(want, hit + 1);
      if (hit < 0) {
        problems.push(`${book} ${m[1]}:${m[2]}: start "${m[3]}" not found`);
        continue;
      }
      pos = hit + want.length;
      let at = hay.at[hit];
      while (at > 0 && /[⌈\['"]/.test(stream[at - 1])) at--;
      starts.push({ c: +m[1], v: +m[2], at });
      const n = letters(stream.slice(0, at)).length;
      const near = figured.filter((f) => n >= f.from - 60 && n <= f.to + 60);
      if (near.some((f) => f.figs.includes(m[2]))) guarded++;
      else {
        unfigured++;
        const same = figured.filter((f) => f.figs.includes(m[2]) && Math.abs(f.from - n) < 400);
        if (same.length) guard.push(`${book} ${m[1]}:${m[2]} "${m[3]}": the figure ${m[2]} stands ${same.map((f) => f.from - n).join(", ")} letters away (pdf ${same[0].page})`);
      }
    }
    if (starts.length && starts[0].at !== 0) problems.push(`${book}: text before its first verse: ${stream.slice(0, starts[0].at)}`);
    const found = new Map<string, string>();
    starts.forEach((x, i) => found.set(`${x.c}:${x.v}`, stream.slice(x.at, starts[i + 1]?.at ?? stream.length).trim()));
    // ── verses set in columns, typed from the images ──
    const columns = new Set<string>();
    for (const row of (await table(book, "cols")).split("\n")) {
      if (!row.trim()) continue;
      const [ref, text] = row.split("\t");
      if (found.has(ref)) problems.push(`${book} ${ref}: both in the text and in the column table`);
      found.set(ref, text.replace(/\\n/g, "\n"));
      columns.add(ref);
    }
    for (const ref of found.keys()) if (JOIN.has(`${book} ${ref}`)) found.set(ref, found.get(ref)!.replace(/\n\n/g, " "));
    const chapters: Chapter[] = [];
    for (let c = 1; c <= expected; c++) {
      const vs = [...found.keys()].filter((x) => +x.split(":")[0] === c).map((x) => +x.split(":")[1]).sort((a, b) => a - b);
      vs.forEach((v, i) => {
        if (v !== i + 1) problems.push(`${book} ${c}: verse ${i + 1} missing before ${v}`);
      });
      const cols = vs.filter((v) => columns.has(`${c}:${v}`));
      const notes: string[] = [];
      if (cols.length)
        notes.push(
          `The print sets different forms of the text (recensions, from different manuscript families) in parallel columns here. None is merged or dropped: each column is given as its own paragraph of the verse, left to right in the order the print sets them (the columns are headed with the signs of manuscript families and versions; A is the Armenian version). Where a paragraph is missing, that column has no text there. ${cols.length > 1 ? "Verses" : "Verse"} ${cols.join(", ")}.`,
        );
      if (NOTES[`${book} ${c}`]) notes.push(NOTES[`${book} ${c}`]);
      chapters.push({ title: c === 1 ? title(k) : undefined, note: notes.join(" ") || undefined, verses: vs.map((v) => ({ v: String(v), t: found.get(`${c}:${v}`)! })) });
      for (const v of vs) tsv.push(`${book} ${c}:${v}\t${shown(found.get(`${c}:${v}`)!)}`);
    }
    for (const ref of found.keys()) if (+ref.split(":")[0] > expected) problems.push(`${book} ${ref}: no such chapter`);
    books.push([book, chapters]);
  }
  await writeFile(rawPath("charles-verses.tsv"), tsv.join("\n") + "\n");
  await writeFile(rawPath("charles-guard.txt"), guard.join("\n") + "\n");
  console.log(`verse starts: ${guarded} stand by their margin figure, ${unfigured} have no figure read on their line, ${guard.length} to look at (charles-guard.txt)`);
  for (const [book, chapters] of books)
    chapters.forEach((c, i) =>
      c.verses.forEach((v) => {
        const id = `${book} ${i + 1}:${v.v}`;
        try {
          check(id, v.t, ODD_QUOTES.has(id), ODD_BRACKETS.has(id));
        } catch (e) {
          problems.push((e as Error).message);
        }
      }),
    );
  if (problems.length) throw new Error(`${problems.length} problems:\n${problems.join("\n")}`);
  // only this batch's own book folders are cleared
  for (const [book, chapters] of books) {
    await rm(path.join(ROOT, "data", "texts", WORK, VERSION, book), { recursive: true, force: true });
    await writeBook(WORK, VERSION, book, chapters, BOOKS.find((b) => b[0] === book)![2], ODD_QUOTES, ODD_BRACKETS);
  }
}

async function main() {
  const r = await settleAll();
  await build(r);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
