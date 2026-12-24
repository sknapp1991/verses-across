/**
 * Gap list row 5 (docs/missing-texts-gap-list.md): the Zohar's Sifra di-Tzeniuta and two Idras, from S. L. MacGregor Mathers,
 * The Kabbalah Unveiled (London: George Redway, 1887). Public domain (published 1887). Mathers translated from
 * Knorr von Rosenroth's Latin (Kabbala Denudata), collating the Aramaic. His introduction, footnotes and the plate of
 * the Schemahamphorasch are left out; his explanations in square brackets are kept, as printed.
 *
 *   npx tsx scripts/import-zohar.ts          (all)
 *   npx tsx scripts/import-zohar.ts pages    (stop after writing data/raw/zohar/pages, for reading)
 *
 * Base: archive.org's OCR with positions of the Wellcome Library scan b24884443 (500 ppi). Running heads, footnotes
 * (from the first line of a page's foot that opens with a note mark) and printer's signatures are cut. Witnesses:
 * Windows' OCR (scripts/winocr-lines.ps1) of 300 dpi renders of the same scan, and archive.org's OCR of two scans of
 * the reset later printings (1907, 1912). A base token that is no English word takes a reading all three share; merged
 * tokens the vote refuses need a reading row. Every page was read against the page images; the readings are rows in
 * scripts/data/zohar/*.read ("pdf page|as the OCR has it|as printed", "\n" = a line break), applied to that page's
 * lines, where "¶ " starts a paragraph and "HEAD:" a heading that stands before the next section. The print's small
 * capital H, Z and so on in its transliterations (BRAShITh) are given as the lower-case letters the OCR reads.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cached, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { djvuLines, hyphenRule, type DLine } from "./lib/ocr-settle";
import { winOcrPages } from "./lib/winocr";

const RAW = "zohar";
const rawPath = (...p: string[]) => path.join(ROOT, "data", "raw", RAW, ...p);
const DATA = path.join(ROOT, "scripts", "data", RAW);
const SCAN = "b24884443";
const LATER = ["kabbaladenudatak0000unse", "kabbaladenudata00rosegoog"];

type Page = { page: number; t: string };

/** pdf pages (from 0) of each book, title page to last page of text. */
const BOOKS = [
  { book: "book-of-concealed-mystery", from: 68, to: 135 },
  { book: "greater-holy-assembly", from: 136, to: 285 },
  { book: "lesser-holy-assembly", from: 286, to: 368 },
];
/** Blank leaves and plates inside those runs. */
const SKIP = new Set([76, 77, 198, 285]);
const PAGES = BOOKS.flatMap((b) => Array.from({ length: b.to - b.from + 1 }, (_, i) => b.from + i)).filter((p) => !SKIP.has(p));

/** The OCR's habits, mended before the readings: quotation marks straight and closed up, dashes closed up, th read tb. */
function mend(t: string) {
  return t
    // a section number read with a gap or a capital I ("I 5.", "2 5.")
    .replace(/^([1-9I]) (\d)(?=\d* ?\.)/, (_, a: string, b: string) => (a === "I" ? "1" : a) + b)
    .replace(/‘‘|``|“\s*‘‘/g, "“")
    .replace(/’’/g, "”")
    .replace(/([“‘])\s+/g, "$1")
    .replace(/\s+([”’])(?=[\s,;:.!?)\]—]|$)/g, "$1")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/ *— */g, "—")
    .replace(/ +([,;:?!.])(?=[\s"')\]—]|$)/g, "$1")
    .replace(/\( +/g, "(")
    .replace(/ +\)/g, ")")
    .replace(/\[ +/g, "[")
    .replace(/ +\]/g, "]")
    .replace(/(^|[\s(\["—])Tb(?=[a-z])/g, "$1Th")
    .replace(/(?<=[a-z])tb\b/g, "th")
    .replace(/(^|[\s(\["'—])bis(?=$|[\s,;:.!?])/g, "$1his")
    .replace(/(^|[\s(\["'—])bim(?=$|[\s,;:.!?])/g, "$1him")
    .replace(/(^|[\s"'])0(?=\s+[a-z])/g, "$1O")
    .replace(/ ?[*†‡]+/g, "")
    .replace(/ {2,}/g, " ")
    .trim();
}

const pct = (xs: number[], q: number) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length * q)] ?? 0;

/** A page's lines: head, footnotes and signature off; "¶ " where a paragraph opens (by the indent, or a change of type). */
function pageText(page: number, ls0: DLine[]) {
  let ls = [...ls0].sort((a, b) => a.top - b.top);
  // pieces at one height are one line, left to right
  const rows: DLine[][] = [];
  for (const l of ls) {
    const last = rows.at(-1);
    if (last && l.top - last[0].top < 35) last.push(l);
    else rows.push([l]);
  }
  ls = rows.map((r) => (r.sort((a, b) => a.x - b.x), { ...r[0], h: Math.max(...r.map((l) => l.h)), t: r.map((l) => l.t).join(" ") }));
  // the running head: the top line or two (a page number, KABBALAH, or the book's name)
  while (ls.length && ls[0].top < 500 && (/K ?A ?B ?B ?A ?L|HOL ?Y ASSEMBL|CONCEALED MYSTERY\. *\S{0,4}$|^.{0,4}$|^\d+ /.test(ls[0].t) && !/^CHAPTER/.test(ls[0].t))) ls.shift();
  // footnotes
  const foot = ls.findIndex((l, i) => i > 0 && l.top > 900 && /^[*†‡§]( |[A-Z"“‘(])|^[*†‡] ?\S/.test(l.t) && !/^§§? ?\d/.test(l.t));
  if (foot >= 0) ls = ls.slice(0, foot);
  while (ls.length && /^[A-Z] ?\d?$/.test(ls.at(-1)!.t)) ls.pop();
  const margin = pct(ls.map((l) => l.x), 0.15);
  // small type (the bracketed explanations) by the line pitch
  const small = ls.map((l, i) => {
    const d = [i ? l.top - ls[i - 1].top : 0, i + 1 < ls.length ? ls[i + 1].top - l.top : 0].filter((x) => x > 40);
    return d.length ? Math.min(...d) < 77 : l.h < 66;
  });
  return ls
    .map((l, i) => {
      const t = mend(l.t);
      // (the OCR misplaces the first word after a hyphened line end: that indent says nothing)
      const broken = i > 0 && /[A-Za-z]-$/.test(ls[i - 1].t) && /^[a-z]/.test(t);
      const starts = /^\d{1,4}\. /.test(t) || (!broken && l.x - margin > 40) || (i > 0 && small[i] !== small[i - 1] && (/^\[/.test(t) || (!small[i] && /^\d/.test(t))));
      return `${starts ? "¶ " : ""}${t}`;
    })
    .join("\n");
}

const iaText = (id: string) => cached(`${RAW}/scans`, `${id}.txt`, `https://archive.org/download/${id}/${id}_djvu.txt`).then((t) => t.replace(/\r/g, ""));

async function witnesses() {
  const win = winOcrPages(rawPath("scans", `${SCAN}.pdf`), PAGES);
  const same = PAGES.map((p) => (win.get(p) ?? []).sort((a, b) => a.y0 - b.y0).map((l) => l.t).join("\n")).join("\n");
  return [same, ...(await Promise.all(LATER.map(iaText)))];
}

const bare = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "");
const straight = (w: string) => w.replace(/[‘’]/g, "'").replace(/[“”«»]/g, '"').replace(/[^A-Za-z.,;:?!'"()[\]-]/g, "");

/**
 * A base token that is no English word takes the witnesses' reading when all three agree on an English word
 * (listed in voted.txt and read on the images like the rest); every place where two differ from the base is listed.
 */
async function doubts(pages: Page[]) {
  const wits = (await witnesses()).map((t) => bare(t.replace(/([A-Za-z]) ?-\s*\n\s*(?=[a-z])/g, "$1")).split(/\s+/).filter((w) => keyOf(w)));
  const mine: { w: string; page: number }[] = [];
  for (const p of pages) for (const w of p.t.replace(/([A-Za-z])-\n(?=[a-z])/g, "$1").replace(/(^|\n)¶ /g, "$1").split(/[\s—]+/)) if (keyOf(bare(w))) mine.push({ w, page: p.page });
  const vocab = await englishVocab();
  const found = new Map<number, string[]>();
  const voted: { page: number; from: string; to: string }[] = [];
  const refused: { page: number; token: string }[] = [];
  // (the witnesses' dashes join two words into one token: split them as the base's are)
  const split = wits.map((w) => w.flatMap((x) => x.split("—")).filter((x) => keyOf(x)));
  const maps = split.map((w) => alignTokens(mine.map((x) => keyOf(bare(x.w))), w.map(keyOf)));
  for (let i = 0; i < mine.length; i++) {
    const got = maps.map((m, k) => (m[i] >= 0 ? straight(split[k][m[i]]) : "")).filter(Boolean);
    const other = got.filter((g) => keyOf(g) !== keyOf(bare(mine[i].w)));
    const tally = new Map<string, number>();
    for (const g of other) tally.set(keyOf(g), (tally.get(keyOf(g)) ?? 0) + 1);
    const best = [...tally].sort((a, b) => b[1] - a[1])[0];
    if (!best || best[1] < 2 || got.some((g) => keyOf(g) === keyOf(bare(mine[i].w)))) continue;
    const to = other.find((g) => keyOf(g) === best[0])!;
    const core = (w: string) => w.replace(/^[^A-Za-z\u00c0-\u00ff]+|[^A-Za-z\u00c0-\u00ff]+$/g, "");
    const from = core(mine[i].w);
    const more = from.length > core(to).length && from.toLowerCase().includes(core(to).toLowerCase());
    const settles = from && bare(from) === from && !vocab.has(keyOf(from)) && /^[A-Za-z]+$/.test(core(to)) && vocab.has(keyOf(core(to)));
    if (more && settles) refused.push({ page: mine[i].page, token: mine[i].w });
    if (!more && best[1] >= 3 && settles) {
      voted.push({ page: mine[i].page, from, to: core(to) });
      continue;
    }
    found.set(mine[i].page, [...(found.get(mine[i].page) ?? []), `${mine[i - 1]?.w ?? ""} [${mine[i].w} ~ ${to}]`]);
  }
  for (const v of voted) {
    const p = pages.find((x) => x.page === v.page)!;
    p.t = p.t.replace(new RegExp(`(?<![A-Za-z\\u00c0-\\u00ff])${v.from}(?![A-Za-z\\u00c0-\\u00ff])`), v.to);
  }
  writeFileSync(rawPath("voted.txt"), voted.map((v) => `p${v.page}: ${v.from} -> ${v.to}`).join("\n") + "\n");
  writeFileSync(rawPath("doubts.txt"), [...found].map(([p, l]) => `p${p}: ${l.join(" | ")}`).join("\n") + "\n");
  console.log(`${voted.length} words settled by the vote (voted.txt); ${[...found.values()].reduce((n, l) => n + l.length, 0)} places where two witnesses differ (doubts.txt)`);
  return { refused, found };
}

const BARS: [page: number, marks: number][] = [[150, 1], [172, 1], [202, 1], [283, 1]];

/** Readings from the page images, "pdf page|old|new". Old must stand exactly once on its page; every row must apply. */
function applyRows(pages: Page[]) {
  const byPage = new Map(pages.map((p) => [String(p.page), p]));
  const rows: string[][] = [];
  const failed: string[] = [];
  for (const f of readdirSync(DATA).filter((x) => x.endsWith(".read")).sort()) {
    for (const row of readFileSync(path.join(DATA, f), "utf8").replace(/\r/g, "").split("\n")) {
      if (!row.trim() || row.startsWith("#")) continue;
      const [place, bad, good] = row.split("|").map((x) => x.replace(/\\n/g, "\n"));
      if (good === undefined) throw new Error(`${f}: bad row ${row}`);
      const p = byPage.get(place);
      const at = p ? p.t.indexOf(bad) : -1;
      if (!p || at < 0 || p.t.indexOf(bad, at + 1) >= 0) {
        failed.push(`${f} ${place}: "${bad}" ${!p ? "no such page" : at < 0 ? "not found" : "found twice"}`);
        continue;
      }
      p.t = p.t.slice(0, at) + good + p.t.slice(at + bad.length);
      rows.push([place, bad, good]);
    }
  }
  // note marks the OCR read as bars: a row cannot hold "|", so they come off here, each counted
  for (const [page, n] of BARS) {
    const p = byPage.get(String(page))!;
    const found = p.t.match(/\|+/g)?.length ?? 0;
    if (found !== n) failed.push(`p${page}: ${found} bar marks, expected ${n}`);
    p.t = p.t.replace(/ \|+(?=\s|$)|\|+ ?/g, "");
  }
  if (failed.length) throw new Error(`${failed.length} rows did not apply:\n${failed.join("\n")}`);
  console.log(`${rows.length} readings from the page images`);
  return rows;
}

/** Merged tokens the vote's guard refuses that are right as they stand ("pdf page token"). */
const ACCEPTED = ["212 HoaVA,"];

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50 };
const roman = (r: string) => [...r].reduce((n, c, i) => n + (ROMAN[c] < (ROMAN[r[i + 1]] ?? 0) ? -ROMAN[c] : ROMAN[c]), 0);
const SMALL = new Set(["of", "the", "and", "in", "to", "a", "an", "or", "on", "with", "from", "unto", "its"]);
const titleCase = (t: string) =>
  t
    .replace(/\.$/, "")
    .toLowerCase()
    .replace(/[\p{L}']+/gu, (w, i: number) => (i && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1)));

type Chapter = { title?: string; verses: Verse[] };

/**
 * Where the print's own numbering is wrong (each looked up on the page image): "book printed after last" → the id
 * given. A misprinted figure takes its place in the run; a number printed twice gets an "a"; a skipped number stays
 * skipped.
 */
const NUMBERS: Record<string, string> = {
  "book-of-concealed-mystery 55 after 34": "35",
  "greater-holy-assembly 545 after 344": "345",
  "greater-holy-assembly 595 after 394": "395",
  "lesser-holy-assembly 33 after 33": "33a",
  "lesser-holy-assembly 235 after 233": "235",
};

/** A book's pages → chapters ("CHAPTER n.", its title) and verses (Mathers' section numbers). */
function assemble(book: string, pages: Page[], join: (a: string, b: string) => string): Chapter[] {
  const paras: string[] = [];
  for (const line of pages.flatMap((p) => p.t.split("\n")).filter((l) => l.trim())) {
    if (line.startsWith("¶ ") || !paras.length || /^CHAPTER [IVXL]+\.?$/.test(paras.at(-1)!)) {
      paras.push(line.replace(/^¶ /, ""));
      continue;
    }
    const at = paras.length - 1;
    const m = /([A-Za-z]+)-$/.exec(paras[at]);
    const n = /^([a-z]+)/.exec(line);
    if (m && n) paras[at] = paras[at].slice(0, -m[0].length) + join(m[1], n[1]) + line.slice(n[1].length);
    else paras[at] += /[—-]$/.test(paras[at]) || /^—/.test(line) ? line : ` ${line}`;
  }
  const chapters: Chapter[] = [];
  let head = "";
  let last = 0;
  let titleNext = false;
  let suffix = "";
  const used = new Set<string>();
  for (const p of paras) {
    const c = chapters.at(-1);
    const ch = /^CHAPTER ([IVXL]+)\.?$/.exec(p);
    if (ch) {
      if (roman(ch[1]) !== chapters.length + 1) throw new Error(`${book}: chapter ${ch[1]} after ${chapters.length}`);
      chapters.push({ verses: [] });
      if (suffix) [suffix, last] = ["", 0];
      titleNext = true;
      continue;
    }
    if (!c) continue; // the book's title page
    if (titleNext && !c.verses.length && /^[^a-z]{6,}$/.test(p.replace(/(?<=[A-Z])[hz](?![a-z])/g, ""))) {
      // the title's lines in capitals, a word broken at a line's end joined; cased once all are in
      c.title = !c.title ? p : c.title.endsWith("-") ? c.title.slice(0, -1) + p : `${c.title} ${p}`;
      continue;
    }
    if (p.startsWith("HEAD:")) {
      head += `${p.slice(5).trim()}\n\n`;
      // the Annotation inside Chapter III numbers its own sections from 1: they are given as 1a, 2a…
      if (/^ANNOTATION/.test(p.slice(5).trim())) [suffix, last, head] = ["a", 0, "Annotation.\n\n"];
      continue;
    }
    if (head && p.startsWith("(Belonging to")) {
      head += `${p}\n\n`;
      continue;
    }
    // (a number the print leaves without its full point still counts, when it is the next one)
    const m = /^(\d+)\. /.exec(p) ?? (new RegExp(`^(${last + 1}) (?=[A-Z"'(\\[])`).exec(p));
    if (m) {
      const fix = NUMBERS[`${book} ${m[1]} after ${last}`];
      if (fix) used.add(`${book} ${m[1]} after ${last}`);
      const n = fix ? parseInt(fix) : +m[1];
      if (!fix && n !== last + 1 && !(n === 1 && !c.verses.length)) throw new Error(`${book} chapter ${chapters.length}: section ${n} after ${last}: ${p.slice(0, 80)}`);
      last = n;
      titleNext = false;
      c.verses.push({ v: `${fix ?? n}${suffix}`, t: head + p.slice(m[0].length) });
    } else {
      if (!c.verses.length) throw new Error(`${book} chapter ${chapters.length}: text before the first section: ${p.slice(0, 120)}`);
      c.verses.at(-1)!.t += `\n\n${head}${p}`;
    }
    head = "";
  }
  if (head) throw new Error(`${book}: a head with nothing under it`);
  for (const c of chapters) if (c.title) c.title = titleCase(c.title);
  for (const k of Object.keys(NUMBERS)) if (k.startsWith(`${book} `) && !used.has(k)) throw new Error(`${k}: not found`);
  return chapters;
}

/**
 * Quotation marks and brackets. A speech runs over many sections: each continuation paragraph opens with the mark
 * again and only the last one closes, so the marks are balanced along the whole book. Mathers' bracketed
 * explanations are balanced each on its own.
 */
function balance(book: string, chapters: Chapter[]) {
  const bad: string[] = [];
  const depth: Record<string, number> = { '"': 0, "'": 0 };
  const scan = (at: string, text: string, state: Record<string, number>) => {
    let t = text.replace(/(?<=\p{L})'(?=\p{L})/gu, "");
    // continuation marks at the head of a paragraph, for the speeches still open
    const open = { ...state };
    let lead = "";
    while (t && (t[0] === '"' || t[0] === "'") && open[t[0]] > 0) {
      open[t[0]]--;
      lead += t[0];
      t = t.slice(1);
    }
    for (const q of ['"', "'"])
      if (open[q] > 0 && lead) {
        bad.push(`${at}\topen ${q} not taken up again`);
        state[q] -= open[q];
      }
    if (!lead && (state['"'] || state["'"])) bad.push(`${at}\tspeech open (${state['"']}/${state["'"]}), paragraph does not reopen: ${text.slice(0, 70)}`);
    // report once, then start clean
    if (!lead) state['"'] = state["'"] = 0;
    for (const m of t.matchAll(/["']/g)) {
      const q = m[0];
      const before = t[m.index - 1] ?? " ";
      const after = t[m.index + 1] ?? " ";
      const opens = /[\s(\["'—]/.test(before) && !/[\s)\]]/.test(after) && !(/["']/.test(before) && state[q] > 0);
      state[q] += opens ? 1 : -1;
      if (state[q] < 0 || state[q] > 2) {
        bad.push(`${at}\t${state[q] < 0 ? "closes" : "opens"} ${q} too often: ${t.slice(Math.max(0, m.index - 50), m.index + 20)}`);
        state[q] = state[q] < 0 ? 0 : 1;
      }
    }
  };
  for (const [i, c] of chapters.entries())
    for (const v of c.verses) {
      const at = `${book} ${i + 1}:${v.v}`;
      for (const [a, b] of [["[", "]"], ["(", ")"]])
        if (v.t.split(a).length !== v.t.split(b).length) bad.push(`${at}\tunbalanced ${a}${b}`);
      for (const para of v.t.split("\n\n")) {
        if (para.startsWith("[")) {
          const own = { '"': 0, "'": 0 };
          scan(at, para.slice(1).replace(/\]$/, ""), own);
          if (own['"'] || own["'"]) bad.push(`${at}\ta quotation in an explanation is never closed: ${para.slice(0, 80)}`);
        } else scan(at, para, depth);
      }
    }
  if (depth['"'] || depth["'"]) bad.push(`${book} end\ta speech is never closed`);
  return bad;
}

function check(where: string, t: string) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (/[“”‘’«»]/.test(t)) throw new Error(`${where}: curly or angle quotation marks: ${t.slice(0, 120)}`);
  // ("=", "+" and "×" are Mathers' Gematria; "* *) * * *" is printed so, where he holds a passage back)
  const mark = /.{0,40}(?:_|\{|\}|<|>|&[a-z]+;|\^|¶|\\|•|■|[¢@®°|~$%#*†‡]).{0,30}/.exec(t.replace("* *) * * *", ""));
  if (mark) throw new Error(`${where}: markup or an OCR mark left: ${mark[0]}`);
  const fig = /.{0,30}(?:[A-Za-z][,;:.!?'"\])]?\d|\d[A-Za-z]).{0,30}/.exec(t.replace(/\b\d*(?:1st|[23]r?d|[2-9]?th)\b/g, "").replace(/\^|⁴/g, ""));
  if (fig) throw new Error(`${where}: a figure stuck to a word: ${fig[0]}`);
  const sp = /.{0,30}(?: {2}|^\s|\s$| [,;:.!?](?!\.)| \n|\n ).{0,30}/.exec(t.replace(/(?: \.){2,}/g, ""));
  if (sp) throw new Error(`${where}: spacing: ${JSON.stringify(sp[0])}`);
}

/** Places where the balance check's finding is what the print has, each looked up on the page image: "book ch:v<TAB>…". */
const printOpen = () => (existsSync(path.join(DATA, "print-open.txt")) ? readFileSync(path.join(DATA, "print-open.txt"), "utf8").replace(/\r/g, "").split("\n").filter((l) => l && !l.startsWith("#")) : []);

/** Chapter notes: what the text cannot show. */
const NOTES: Record<string, string> = {
  "book-of-concealed-mystery 2": "Verse 33: the print draws a cross here, I at the top, an H at each arm and V at the foot; it is given as I / H—H / V.",
};

async function main() {
  const xml = djvuLines(readFileSync(rawPath("scans", `${SCAN}.xml`), "utf8"));
  const pages: Page[] = PAGES.map((p) => ({ page: p, t: pageText(p, xml[p]) }));
  const { refused } = await doubts(pages);
  // the voted text page by page, for reading against the images
  mkdirSync(rawPath("pages"), { recursive: true });
  for (const p of pages) writeFileSync(rawPath("pages", `p${String(p.page).padStart(3, "0")}.txt`), `${p.t}\n`);
  if (process.argv.includes("pages")) return;
  const rows = applyRows(pages);
  // a token the vote refused is a misreading unless the reading rows took it away or it is listed here as right
  const open = refused.filter((r) => !ACCEPTED.includes(`${r.page} ${r.token}`) && pages.find((p) => p.page === r.page)!.t.replace(/([A-Za-z])-\n(?=[a-z])/g, "$1").split(/[\s—]+/).includes(r.token));
  if (open.length) throw new Error(`refused by the vote and no reading row covers it: ${open.map((r) => `p${r.page} ${r.token}`).join(" | ")}`);

  mkdirSync(rawPath("read"), { recursive: true });
  for (const p of pages) writeFileSync(rawPath("read", `p${String(p.page).padStart(3, "0")}.txt`), `${p.t}\n`);

  const vocab = await englishVocab();
  const join = hyphenRule(pages.map((p) => p.t).join("\n"), await Promise.all(LATER.map(iaText)), vocab);
  const books = BOOKS.map((b) => ({ ...b, chapters: assemble(b.book, pages.filter((p) => p.page >= b.from && p.page <= b.to), join) }));
  writeFileSync(rawPath("text.tsv"), books.flatMap((b) => b.chapters.flatMap((c, i) => c.verses.map((v) => `${b.book} ${i + 1}:${v.v}\t${c.title && v === c.verses[0] ? `{${c.title}} ` : ""}${v.t.replace(/\n\n/g, " ¶ ")}`))).join("\n") + "\n");

  const found = books.flatMap((b) => balance(b.book, b.chapters));
  writeFileSync(rawPath("balance.txt"), found.join("\n") + "\n");
  const allowed = printOpen();
  const left = found.filter((f) => !allowed.includes(f));
  if (left.length) throw new Error(`${left.length} quotation or bracket findings (balance.txt):\n${left.join("\n")}`);
  const stale = allowed.filter((a) => !found.includes(a));
  if (stale.length) throw new Error(`listed as the print's, but not found:\n${stale.join("\n")}`);

  for (const b of books) for (const [i, c] of b.chapters.entries()) for (const v of c.verses) check(`${b.book} ${i + 1}:${v.v}`, v.t);
  await resetVersion("zohar", "mathers-idra");
  for (const b of books) {
    for (const [i, c] of b.chapters.entries()) await writeChapter("zohar", "mathers-idra", b.book, i + 1, c.verses, NOTES[`${b.book} ${i + 1}`], c.title);
    const n = b.chapters.reduce((m, c) => m + c.verses.length, 0);
    const words = b.chapters.reduce((m, c) => m + c.verses.reduce((k, v) => k + v.t.split(/\s+/).length, 0), 0);
    console.log(`${b.book.padEnd(28)} ${b.chapters.length} chapters ${n} verses ${words} words`);
  }
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
