/**
 * Gap list, batch 10 (docs/missing-texts-gap-list.md, row 7): the first books of the New Testament Apocrypha, from
 * M. R. James's translation (1924). The Old Testament Pseudepigrapha from Charles (row 6) are left for a later batch.
 *
 *   npx tsx scripts/import-gap-10.ts                 (all)
 *   npx tsx scripts/import-gap-10.ts james           (some)
 *
 *   james     M. R. James, The Apocryphal New Testament (Oxford: Clarendon Press, 1924): four texts. The Book of James,
 *             or Protevangelium (25 chapters); the Gospel of Thomas, Greek text A (19 chapters; James's Greek text B
 *             and Latin text are left for later); the Gospel of Peter (the Akhmim fragment: Armitage Robinson's
 *             sections I-XIV as chapters, Harnack's verses 1-60 as verses, both as James prints them); and the Acts of
 *             Paul and Thecla (one chapter, James's sections 1-43 as verses). James's chapter and verse figures as
 *             printed; his introductions, footnotes and italics are left out; his brackets and his "(or ...)"
 *             alternative renderings, which stand in the text, are kept. Base: Windows' OCR of the page images of the
 *             only archive.org scan of the first edition, apocryphalnewtes0000mont_v2n2 (1924); each word settled by a
 *             vote of archive.org's OCR of the same scan (weight 1) and of the OCR of five scans of later impressions
 *             (1926, and the corrected ones of 1953 and after: weight 0.25 each, 1.25 together, so they can never
 *             outvote the two readings of the 1924 scan when those agree, and only break a tie when they do not);
 *             then every line read against the page images of the 1924 scan (JAMES_PRE).
 *
 * Raw downloads: data/raw/gap-10/ (scans/: OCR files and PDFs; img-*: page images; crops/: 500 dpi crops;
 * <name>-doubts.txt, -gaps.txt, -checks.txt, -text.tsv: what the readers worked from). The prints' own misprints are
 * kept as printed; damaged type (a broken stroke) is read as intended, a wrong whole letter is kept, decided on 500 dpi
 * crops in two scans. → data/texts/<work>/<version>/<book>/<n>.json
 */
import { writeFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cached, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { fill, hyphenRule, lineWords, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";

const RAW = "gap-10";
type Chapter = { title?: string; verses: Verse[]; note?: string };
const rawPath = (...p: string[]) => path.join(ROOT, "data", "raw", RAW, ...p);

/** Stops the print really sets together, which the check for note marks would stop on (seen on the page images). */
const PRINTED_MARKS: string[] = [];

/** The hard checks every verse must pass before it is written. */
function check(where: string, t: string, oddQuotesOk = false, oddBracketsOk = false) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (!oddQuotesOk && (t.match(/"/g) ?? []).length % 2) throw new Error(`${where}: unbalanced double quotation marks: ${t.slice(0, 160)}`);
  if (/[“”‘’]/.test(t)) throw new Error(`${where}: curly quotation marks (the house writes straight ones): ${t.slice(0, 120)}`);
  if (/\[\d+\]|_|=|\{\{|<\/?[a-z]+(?:\s+[a-z-]+=|\s*\/?>)|&[a-z]+;|\^|¶|\\|•|■|[¢@®°§|~}{]/.test(t)) throw new Error(`${where}: markup or an OCR mark left: ${t.slice(0, 120)}`);
  // square brackets (the translators' supplements) and round ones must pair up
  if (!oddBracketsOk && (t.match(/\[/g) ?? []).length !== (t.match(/\]/g) ?? []).length) throw new Error(`${where}: unbalanced square brackets: ${t.slice(0, 160)}`);
  if ((t.match(/\(/g) ?? []).length !== (t.match(/\)/g) ?? []).length) throw new Error(`${where}: unbalanced round brackets: ${t.slice(0, 160)}`);
  // note figures or marks left glued to a word or a stop
  if (/[a-z][,;:.!?'"\])]?\d|\d[a-z]|[A-Za-z][,;:.][!?*†‡]|\*|†|‡/i.test(PRINTED_MARKS.reduce((x, m) => x.replace(m, ""), t).replace(/\b\d+(?:st|nd|rd|th)\b/g, ""))) throw new Error(`${where}: a figure or mark stuck to a word (a note mark?): ${t.slice(0, 160)}`);
  // a lone figure left in a verse (a verse or section number the split did not take)
  if (/(?:^|\s)\d{1,3}(?=\s|$)/.test(t)) throw new Error(`${where}: a lone figure (a verse number left in the text?): ${t.slice(0, 160)}`);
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
  for (const k of oddQuotes) {
    if (!k.startsWith(`${book} `)) continue;
    const [c, v] = k.split(" ")[1].split(":").map(Number);
    const x = chapters[c - 1]?.verses.find((y) => +y.v === v);
    if (!x || (x.t.match(/"/g) ?? []).length % 2 === 0) throw new Error(`${work}/${book} ${k}: listed as unbalanced in the print, but it is not`);
  }
  for (const k of oddBrackets) {
    if (!k.startsWith(`${book} `)) continue;
    const [c, v] = k.split(" ")[1].split(":").map(Number);
    const x = chapters[c - 1]?.verses.find((y) => +y.v === v);
    if (!x || (x.t.match(/\[/g) ?? []).length === (x.t.match(/\]/g) ?? []).length) throw new Error(`${work}/${book} ${k}: listed as unbalanced brackets, but it is not`);
  }
  for (const [i, c] of chapters.entries()) await writeChapter(work, version, book, i + 1, c.verses, c.note, c.title);
  const words = chapters.reduce((n, c) => n + c.verses.reduce((m, v) => m + v.t.split(/\s+/).length, 0), 0);
  console.log(`${work.padEnd(22)} ${version.padEnd(14)} ${book.padEnd(26)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses ${String(words).padStart(7)} words`);
  return words;
}

// ───────────────────────────── scans ─────────────────────────────

const iaUrl = (id: string, file: string) => `https://archive.org/download/${id}/${encodeURIComponent(file)}`;
/** Scans whose archive.org files are not named after their id: the name they are cached under → [id, file stem]. */
const IA_ALIAS: Record<string, [string, string]> = {
  JAMESApocryphalNewTestament1924: ["JAMESApocryphalNewTestament1924", "JAMES_Apocryphal_New_Testament_1924"],
  charles2: ["Charles_The-Apocrypha-of-the-Old-Testament-vol-2_1913", "charles2"],
};
const iaFile = (name: string, ext: string) => (IA_ALIAS[name] ? iaUrl(IA_ALIAS[name][0], `${IA_ALIAS[name][1]}${ext}`) : iaUrl(name, `${name}${ext}`));
const iaXml = (name: string) => cached(`${RAW}/scans`, `${name}_djvu.xml`, iaFile(name, "_djvu.xml"));
const iaText = (name: string) => cached(`${RAW}/scans`, `${name}.txt`, iaFile(name, "_djvu.txt")).then((t) => t.replace(/\r/g, ""));

/**
 * Windows' built-in OCR of the base scan's own page images (scripts/windows-ocr.ps1 over PyMuPDF renders at 300 dpi,
 * grey; data/raw/gap-10/winocr-<name>.txt: "### pdf page N", then "boxes<TAB>text" per line): the second reading of
 * the same printing, where archive.org has only one scan of it.
 */
const winocrText = (name: string) => readFile(rawPath(`${name}.txt`), "utf8").then((t) => t.replace(/\r/g, "").split("\n").filter((l) => !l.startsWith("###")).map((l) => l.replace(/^[^\t]*\t/, "")).join("\n"));

/** Windows' OCR as a base: its lines with their places (x and top of the line's first word; h its height), page by page. */
async function winocrLines(name: string): Promise<PLine[][]> {
  const pages: PLine[][] = [];
  let page = -1;
  for (const row of (await readFile(rawPath(`${name}.txt`), "utf8")).replace(/\r/g, "").split("\n")) {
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
    pages[page].push({ page, x: bs[0][0], top, h: Math.max(...bs.map((b) => b[1] + b[3])) - top, t: t.trim(), boxes: bs, pstart: false });
  }
  return pages;
}

/** What a dump shows for a verse's breaks: " / " a line break, " ¶ " a paragraph break. */
const shown = (t: string) => t.replace(/\n\n/g, " ¶ ").replace(/\n/g, " / ");

/**
 * Readings from the page images, one per line: "ref|as the vote has it|as printed" ("#" lines are notes; "\n" is a
 * line break, "\n\n" a paragraph break, "¦" a "|"). The old text must stand exactly once in the verse; "ref|=|text"
 * replaces the whole verse. Every row must be used.
 */
function applyRead(name: string, table: string, verses: Map<string, string>, quiet = false) {
  let n = 0;
  const failed: string[] = [];
  for (const row of table.split("\n")) {
    if (!row.trim() || row.startsWith("#")) continue;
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
        failed.push(`${name} ${ref}: "${bad}" ${at < 0 ? "not found" : "found twice"} in: ${shown(t).slice(0, 400)}`);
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

/** Before the readers' table is filled, an import only writes the dumps. */
const unread = (table: string) => !table.split("\n").some((r) => r.trim() && !r.startsWith("#"));

const fromRoman = (s: string) => {
  const v: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  if (!/^[IVXLC]+$/.test(s)) return 0;
  let n = 0;
  for (let i = 0; i < s.length; i++) n += v[s[i]] < (v[s[i + 1]] ?? 0) ? -v[s[i]] : v[s[i]];
  return ROMAN(n) === s ? n : 0;
};
const ROMAN = (n: number) => {
  const r: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let s = "";
  for (const [v, x] of r) while (n >= v) (s += x), (n -= v);
  return s;
};

// ───────────────────────────── a scan's lines ─────────────────────────────

/** A line of the djvu.xml, and whether the OCR began a paragraph with it. */
type PLine = DLine & { pstart: boolean };

/**
 * archive.org's djvu.xml → its lines, page by page (page = place in the book's PDF, from 0), with the OCR's paragraphs.
 * (These scans' OCR marks some lines <LINE x-struct="header">, inside the text: they are read like the others.)
 */
function djvuLinesP(xml: string): PLine[][] {
  const ent = (s: string) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  return xml
    .split("<OBJECT")
    .slice(1)
    .map((o, page) =>
      o.split(/<PARAGRAPH[^>]*>/).flatMap((par) =>
        [...par.matchAll(/<LINE[^>]*>([\s\S]*?)<\/LINE>/g)].flatMap((m, k) => {
          const ws = [...m[1].matchAll(/coords="(\d+),(\d+),(\d+),(\d+)[^"]*"[^>]*>([^<]*)</g)].map((w) => ({ b: [+w[1], +w[4], +w[3], +w[2]], t: ent(w[5]).trim() })).filter((w) => w.t);
          if (!ws.length) return [];
          const top = Math.min(...ws.map((w) => w.b[1]));
          return [{ page, x: Math.min(...ws.map((w) => w.b[0])), top, h: Math.max(...ws.map((w) => w.b[3])) - top, t: ws.map((w) => w.t).join(" "), boxes: ws.map((w) => w.b), pstart: k === 0 }];
        }),
      ),
    );
}

/** How a printing sets its pages: the running head's lowest top; the line spacing of footnotes and the gap above them; how a lone footnote line begins. */
type Layout = { headTop: number; footSpacing: number; footGap: number; noteStart: RegExp; markedOnly?: boolean };

/**
 * A page's lines without its running head, signature or page number at the foot, and footnotes (the block of lines at
 * the foot set closer than the text, after a wider gap; or one such line alone that begins with its mark). Each line's
 * indent from the page's text margin.
 */
function pageBody(ls0: PLine[], L: Layout) {
  let ls = ls0.slice().sort((a, b) => a.top - b.top);
  // specks the OCR read as lines above the running head ("4" at the very top)
  while (ls.length > 1 && ls[0].top < L.headTop && ls[0].t.replace(/[^A-Za-z]/g, "").length < 2 && ls[1].top < L.headTop) ls = ls.slice(1);
  // the running head (Windows' OCR reads its words and its page figure as two lines)
  while (ls.length && ls[0].top < L.headTop) {
    const t = ls[0].t;
    const caps = (t.match(/[A-Z]/g) ?? []).length / Math.max(1, (t.match(/[A-Za-z]/g) ?? []).length);
    if (caps > 0.6 || /^[\d,.' ]/.test(t)) ls = ls.slice(1);
    else break;
  }
  // signatures ("B 2"), page figures, specks
  while (ls.length && ls.at(-1)!.t.length <= 4 && !/[.,;:!?]$/.test(ls.at(-1)!.t)) ls.pop();
  let foot = ls.length;
  let s = ls.length - 1;
  while (s >= 1 && ls[s].top - ls[s - 1].top < L.footSpacing) s--;
  if (s >= 1 && s < ls.length - 1 && ls[s].top - ls[s - 1].top >= L.footGap) foot = s;
  else if (s === ls.length - 1 && s >= 1 && ls[s].top - ls[s - 1].top >= L.footGap && L.noteStart.test(ls[s].t)) foot = s;
  // (a printing whose notes are set no closer than its text: the first line in the page's lower half that begins with
  // a note's mark after a wider gap)
  if (foot === ls.length && L.markedOnly)
    for (let i = Math.max(1, Math.floor(ls.length / 2)); i < ls.length; i++)
      if (ls[i].top - ls[i - 1].top >= L.footGap && L.noteStart.test(ls[i].t)) {
        foot = i;
        break;
      }
  const notes = ls.slice(foot);
  ls = ls.slice(0, foot);
  const xs = ls.filter((l) => l.t.length > 25).map((l) => l.x).sort((a, b) => a - b);
  const margin = xs.length ? xs[Math.floor(xs.length * 0.3)] : 0;
  return { lines: ls.map((l) => ({ ...l, indent: l.x - margin })), notes };
}

/** A line of a text as the walkers leave it: its verse, and how it joins the line before (a paragraph, a line of verse, or run on). */
type TLine = PLine & { key: string; join: "para" | "line" | "run" | "head" };
/** The key of a line that is voted on (so the witnesses' copy of it is paired) but is no part of a verse: a head. */
const HEAD = "-";

/**
 * The vote, the guards and the dumps, for one text: each word of the base settled by the witnesses (the OCR of other
 * scans: weight 1 the same printing, less for other impressions); the verses as the vote leaves them. `pre` mends a line's
 * text before it is cut into words (base lines and witness texts alike); `fixw` mends the OCR's habits with a word,
 * in base and witnesses alike; `drop` is a token that is no word of the text (a note mark).
 */
async function vote(name: string, lines: TLine[], wits: [string, number][], fixw: (w: string) => string, drop: (w: string) => boolean, pre: (t: string) => string = (t) => t) {
  const vocab = await englishVocab();
  const wtexts = (await Promise.all(wits.map(([w]) => (w.startsWith("winocr-") ? winocrText(w) : iaText(w))))).map(pre);
  lines = lines.map((l) => ({ ...l, t: pre(l.t) }));
  const join = hyphenRule(lines.map((l) => l.t).join("\n"), wtexts, vocab);
  const words = lineWords(lines.map((l) => ({ t: l.t, kind: l.key })), join, fixw).filter((x) => !drop(x.w));
  const witnesses: Witness[] = wits.map(([w, weight], k) => ({ name: w, weight, words: tokens(wtexts[k], join).map(fixw).filter((x) => !drop(x)) }));
  const r = settle(words.map((x) => x.w), words.map((x) => lines[x.line].page), witnesses, vocab);
  console.log(`${name}: ${words.length} words; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  // the guard against lines lost from the text (a line the base's OCR missed, or a footnote cut that took a line of
  // text): every run of 5 or more words that two witnesses have between two of the base's words on one page →
  // <name>-gaps.txt, each read on the images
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
      rows.push(`${l.key === HEAD ? "head " : l.join === "para" ? "  ¶  " : "     "}${out[i].join(" ").replace(/ +([,;:.!?])/g, "$1")}`);
    });
    await writeFile(rawPath(`${name}-pages.txt`), rows.join("\n") + "\n");
  }
  const verses = new Map<string, string>();
  const pageOf = new Map<string, number[]>();
  lines.forEach((l, i) => {
    const t = out[i].join(" ").replace(/ +([,;:.!?])/g, "$1").trim();
    if (!t || l.key === HEAD) return;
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
  return { verses, pageOf, words, lines };
}

/** The dumps the readers work from: the text with its PDF pages, and what the hard checks would stop on. */
async function dumps(name: string, verses: Map<string, string>, pageOf: Map<string, number[]>, odd: string[] = []) {
  await writeFile(rawPath(`${name}-text.tsv`), [...verses].map(([ref, t]) => `${ref}\tpdf ${pageOf.get(ref)?.join(",")}\t${shown(t)}`).join("\n") + "\n");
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

/**
 * A book's settled text (paragraphs "\n\n") → its chapters and verses, by the figures the print sets in it: "IV." the
 * next chapter (at a paragraph's head), "3" the next verse (before a capital, a quotation mark or a bracket). A
 * chapter whose first verse has no figure (Thomas A, I) begins with verse 1. Paragraph breaks at a chapter or verse are
 * the break between verses; others stay inside the verse. Returns "c:v" → text, and the PDF pages of each verse
 * (approximate: the book's own pages).
 */
function splitByFigures(name: string, text: string, skips = new Set<string>()) {
  const out = new Map<string, string>();
  const log: string[] = [];
  let head = "";
  const toks = text.replace(/\n\n/g, " \u0002 ").split(/ +/).filter(Boolean);
  let ch = 0;
  let v = 0;
  let cur: string[] = [];
  const flush = () => {
    const t = cur.join(" ").replace(/ ?\u0002 ?/g, "\n\n").trim();
    if (ch && v) out.set(`${ch}:${v}`, t);
    else if (!ch) head = t;
    cur = [];
  };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const nx = toks[i + 1] ?? "";
    const atPara = i === 0 || toks[i - 1] === "\u0002";
    if (/^[IVXL]+\.$/.test(t) && fromRoman(t.slice(0, -1)) === ch + 1 && (atPara || nx === "1")) {
      flush();
      ch++;
      v = nx === "1" ? 0 : 1;
      continue;
    }
    // (the type's 3 is read "8" by every OCR of these scans)
    if (/^\d{1,2}$/.test(t) && (+t === v + 1 || (t === "8" && v + 1 === 3) || (+t === v + 2 && skips.has(`${ch}:${v + 2}`))) && /^["'(\[]?[A-Z]/.test(nx)) {
      flush();
      v = t === "8" && v + 1 === 3 ? 3 : +t;
      continue;
    }
    if (/^\d{1,3}$/.test(t)) log.push(`${name}: ${ch}:${v}: a figure "${t}" not taken (next verse ${v + 1}): ...${toks.slice(Math.max(0, i - 4), i + 5).join(" ")}...`);
    cur.push(t);
  }
  flush();
  // a paragraph break left at a verse's end or head is the break between verses
  for (const [k, t] of out) out.set(k, t.replace(/^(\n\n)+|(\n\n)+$/g, "").trim());
  return { out, log, head };
}

// ───────────────────────────── M. R. James, The Apocryphal New Testament (1924) ─────────────────────────────

const JAMES_BASE = "apocryphalnewtes0000mont_v2n2";
/**
 * The witnesses. archive.org has one scan of the 1924 printing, so its second reading is Windows' OCR of that scan's
 * page images (weight 1). The later impressions are other settings of the text in places: the 1926 one already
 * corrects 1924 (4:2 "shall conceive" → "hath conceived", seen on the images), and 1953 says "corrected" on its title
 * page; they weigh 0.25 each (1.25 together), so they can never outvote the two readings of the 1924 scan when
 * those agree (2), and only break a tie between them. (At 0.2 each, 1.0 together, the words the base OCR lost at a
 * line's end in the gutter are no longer put back by the vote, which wants a weight of 2: about 50 readings worse,
 * all of them read right on the images at 0.25.)
 */
const JAMES_WITS: [string, number][] = [
  [JAMES_BASE, 1],
  ["bwb_KT-565-085", 0.25],
  ["apocryphalnewtes0000mont", 0.25],
  ["apocryphalnewtes0000mont_n1i9", 0.25],
  ["apocryphalnewtes0000mont_y0v0", 0.25],
  ["JAMESApocryphalNewTestament1924", 0.25],
];
/** (This scan sets its footnotes no closer than its text, so they are cut where JAMES_NOTES says they begin.) */
const JAMES_LAYOUT: Layout = { headTop: 90, footSpacing: 0, footGap: 9999, noteStart: /^$^/ };
/** The first line of each page's footnotes (PDF page, OCR line), seen on the page images: from it to the page's foot is cut. */
const JAMES_NOTES: [number, RegExp][] = [
  [82, /^(?:1 )?The italicized words are from the LXX/],
  [83, /^(?:1 )?al\. and \(the panels\) were split/],
  [84, /^(?:1 )?Peeters is convinced/],
  [88, /^(?:1 )?Probably .repeated it to him/],
  [307, /^(?:1 )?The Acts of Titus tell us/],
  [313, /^(?:1 )?With the figure of Caesar/],
];

/** Each text: its book key, the PDF page and OCR line it starts at (that line is its first), and where it ends (that line is not in it). */
const JAMES_TEXTS: { key: string; from: [number, RegExp]; to: [number, RegExp]; drop?: RegExp[] }[] = [
  { key: "protevangelium", from: [74, /^I\. 1 In the histories/], to: [84, /GOSPEL OF THOMAS$/] },
  { key: "infancy-thomas", from: [84, /^The stories of Thomas the Isra/], to: [90, /^GREEK TEXT B$/] },
  { key: "gospel-of-peter", from: [125, /^I\. 1 But of the Jews/], to: [129, /^\(For Fragment II see Apocalypse of Peter\.\)$/] },
  { key: "acts-paul-thecla", from: [307, /^1 When Paul went up unto Iconium/], to: [316, /^A good many manuscripts add/] },
];

function jamesLines(pages: PLine[][]) {
  const out: TLine[] = [];
  const notes: string[] = [];
  for (const T of JAMES_TEXTS) {
    let on = false;
    let done = false;
    for (let p = T.from[0]; p <= T.to[0] && !done; p++) {
      const body = pageBody(pages[p], JAMES_LAYOUT);
      const cut = JAMES_NOTES.findIndex(([pg]) => pg === p);
      const at = cut < 0 ? -1 : body.lines.findIndex((l) => JAMES_NOTES[cut][1].test(l.t));
      if (cut >= 0 && at < 0) throw new Error(`james: the footnotes of pdf ${p} not found`);
      const lines = at < 0 ? body.lines : body.lines.slice(0, at);
      const ns = [...body.notes, ...(at < 0 ? [] : body.lines.slice(at))];
      for (const l of lines) {
        const t = l.t.trim();
        if (p === T.to[0] && T.to[1].test(t)) {
          done = true;
          break;
        }
        if (!on && p === T.from[0] && T.from[1].test(t)) on = true;
        if (!on) continue;
        const prev = out.at(-1);
        const first = !prev || prev.key !== T.key;
        // a paragraph: set in from the margin (about 45), after a line that ends a sentence (or a chapter's figure)
        const para = first || (l.indent > 25 && l.indent < 90 && /[.:;!?"')\]]['"’”]?$/.test(prev.t));
        out.push({ ...l, t, key: T.key, join: para ? "para" : "run" });
      }
      if (on) for (const l of ns) notes.push(`${T.key}\tpdf ${p}\t${l.t}`);
    }
    if (!on || !done) throw new Error(`james: ${T.key}: ${on ? "end" : "start"} not found`);
  }
  return { lines: out, notes };
}

/**
 * The OCR's habits with this type, mended in base and witnesses alike: specks and rules at a line's edge read as "|",
 * "}", "_", ">" or "!"; a chapter figure run into its verse figure ("V.1_And", "XXV.1").
 */
const jamesPre = (t: string) =>
  t
    .replace(/(^|\s)([IVXL])((?: [IVXL]){1,4})\.(?= )/g, (_, a: string, b: string, c: string) => `${a}${b}${c.replace(/ /g, "")}.`)
    .replace(/(^|\s)([IVXL]+)\.(\d{1,2})[_\s]/g, "$1$2. $3 ")
    .replace(/(^|\s)[|}_~>]+(?=\s)/g, "$1")
    .replace(/\s[|}_>]+(?=\s|$)/g, "")
    .replace(/_+/g, " ");
const jamesWord = (w: string) =>
  w
    .replace(/^[|}_~]+|[|}_~>»©]+$/g, "")
    // the print's "Ioacim" (Joachim), which the OCRs read "loacim", "Joacim", "Toacim"
    .replace(/^[IlJT]oac[il1]m\b/, "Ioacim");

/**
 * Every line of the four texts read against the page images of apocryphalnewtes0000mont_v2n2 (150 dpi pages, 500 dpi
 * crops where in doubt), beside the vote's text (data/raw/gap-10/james-pages.txt); what differed, fixed here on each
 * book's settled text before it is split into chapters and verses ("book|as the vote has it|as printed").
 * The print's own forms are kept: "said unto her O thou" (Prot. 13:2, no stop after "her"), the missing figure 2 in
 * Prot. 20 (JAMES_SKIPS), James's "(or ...)", "(lit. ...)", "(al. ...)" and "(MSS. ...)" alternatives. His italics
 * are not shown.
 */
const JAMES_PRE = String.raw`
# pdf 74
protevangelium|8 And Anna was sore grieved|3 And Anna was sore grieved
# pdf 75
protevangelium|unto what ani likened?|unto what am I likened?
protevangelium|and called herdsmen saying|and called his herdsmen saying
# pdf 77
protevangelium|magnified t hv name|magnified thy name
protevangelium|the house of Israel I VIII.|the house of Israel loved her. VIII.
protevangelium|gave t henl back to|gave them back to
protevangelium|said unto Joseph: thee hath it fallen|said unto Joseph: Unto thee hath it fallen
protevangelium|the Lord t hv God|the Lord thy God
# pdf 78
protevangelium|and Io a voice|and lo a voice
protevangelium|among women. And she looked about her|among women.\n\nAnd she looked about her
# pdf 79 ("said unto her O thou": no stop after "her", as printed, 500 dpi crop)
protevangelium|the seed of h, and I|the seed of an angel, and I
# pdf 80 (a speck above the e of "they", 500 dpi crop; the five other scans' OCR read "they")
protevangelium|And théy drew|And they drew
# pdf 82: the print has no figure 2 in chapter XX (1, then 3, 4): kept (JAMES_SKIPS)
# pdf 83
protevangelium|LXX it is But when Herod|XXII. 1 But when Herod
protevangelium|and they rent! their clothes|and they rent their clothes
# pdf 86
infancy-thomas|that I am: i strove|that I am: I strove
infancy-thomas|even as he corn, manded which|even as he commanded which
# pdf 87 ("threshing-/floor" broken at the line's end: kept as a compound, as James writes hill-country, laurel-tree, fore-court; unsure)
infancy-thomas|I IX. 1 Now after|IX. 1 Now after
infancy-thomas|X [I. 1 Again, in the time|XII. 1 Again, in the time
infancy-thomas|in theirland: land: and|in their land: and
infancy-thomas|unto the threshingfloor|unto the threshing-floor
# pdf 88 (a footnote figure after "time")
infancy-thomas|a long time 1 and answered|a long time and answered
# pdf 89
infancy-thomas|she said: I Iam. And|she said: I am. And
# pdf 90
infancy-thomas|for ever and ever Amen,|for ever and ever. Amen.
# pdf 307 (a footnote figure after "Titus"; James's note on the Coptic title "After the flight from Antioch ..." is his introduction, left out)
acts-paul-thecla|for Titus! 1 had told|for Titus had told
# pdf 308 (each beatitude is its own paragraph)
acts-paul-thecla|unto God. Blessed are they that possess|unto God.\n\nBlessed are they that possess
acts-paul-thecla|day of judgement. Blessed are the bodies|day of judgement.\n\nBlessed are the bodies
# pdf 310 (a reader's pen strokes through "sever them" and "God hath sent": the print beneath read on a 400 dpi crop)
acts-paul-thecla|I may sever—them from|I may sever them from
acts-paul-thecla|Wherefore Child, whom|Wherefore God hath sent his own Child, whom
# pdf 312 (the comma's tail is faint in this scan, 600 dpi crop; five other scans' OCR read a comma: damaged type, read as intended)
acts-paul-thecla|thou speakest. neither|thou speakest, neither
# pdf 313 (two footnote figures)
acts-paul-thecla|took the wreath 1 from his|took the wreath from his
acts-paul-thecla|to the beasts. 2 But the women|to the beasts. But the women
# pdf 315 (the figure 38, read "88")
acts-paul-thecla|88 And when the governor heard this|38 And when the governor heard this
# pdf 316
acts-paul-thecla|she slept a good sleep,|she slept a good sleep.
# pdf 129: the fragment breaks off after "whom the Lord", without a stop
`;

/** Verses the print numbers past a missing figure ("c:v" of the verse after the gap). */
const JAMES_SKIPS: Record<string, Set<string>> = { protevangelium: new Set(["20:3"]) };

/**
 * The Gospel of Peter: James sets Harnack's verse figures in the margin, beside the line in which the verse begins (42
 * stands one line high, beside "heard a voice"), and Robinson's section figures before them. Where on the line each
 * verse begins is taken from Harnack's division, as James places them: the first words of each verse, and the section
 * it opens. James sets the fragment as running text, broken only where a section or a verse starts a new line, so
 * no paragraph breaks are kept inside a chapter (as at 20 and 22, which begin their lines). The import
 * checks that each margin figure stands on the verse's line (no more than 16 words before its first word; 42, set a line high, 20).
 */
const PETER_STARTS: [number, string, string?][] = [
  [1, "But of the Jews", "I"], [2, "And then Herod the king"], [3, "Now there stood there Joseph", "II"], [4, "And Pilate sending unto Herod"],
  [5, "And Herod said: Brother Pilate"], [6, "And he delivered him unto the people", "III"], [7, "And they put on him a purple robe"],
  [8, "And one of them brought a crown"], [9, "and others stood and did spit"], [10, "And they brought two malefactors", "IV"],
  [11, "But he kept silence"], [12, "And they laid his garments"], [13, "But one of those malefactors"], [14, "And they were wroth with him"],
  [15, "Now it was noonday", "V"], [16, "And one of them said: Give ye him"], [17, "and they fulfilled all things"], [18, "And many went about with"],
  [19, "And the Lord cried out aloud"], [20, "And in the same hour was the veil"], [21, "And then they plucked the nails", "VI"],
  [22, "Then the sun shone forth"], [23, "And the Jews rejoiced"], [24, "And he took the Lord and washed him"], [25, "Then the Jews and the elders", "VII"],
  [26, "But I with my fellows"], [27, "And beside all these things"], [28, "But the scribes and Pharisees", "VIII"], [29, "And the elders were afraid"],
  [30, "Give us soldiers"], [31, "And Pilate gave them Petronius"], [32, "and when they had rolled a great stone"], [33, "and plastered thereon seven seals"],
  [34, "And early in the morning", "IX"], [35, "Now in the night whereon"], [36, "there came a great sound"], [37, "And that stone which had been set"],
  [38, "When therefore those soldiers", "X"], [39, "and while they were yet telling"], [40, "And of the two they saw"], [41, "And they heard a voice"],
  [42, "And an answer was heard"], [43, "Those men therefore took counsel", "XI"], [44, "And while they yet thought"], [45, "And they that were with the centurion"],
  [46, "Pilate answered and said"], [47, "Then all they came"], [48, "For, said they"], [49, "Pilate therefore charged"], [50, "Now early on the Lord's day", "XII"],
  [51, "took with her the women"], [52, "And they feared lest"], [53, "But who will roll away"], [54, "for the stone was great"],
  [55, "And they went and found", "XIII"], [56, "Wherefore are ye come?"], [57, "Then the women were affrighted"], [58, "Now it was the last day", "XIV"],
  [59, "But we, the twelve disciples"], [60, "But I, Simon Peter"],
];

function peterChapters(text: string) {
  const toks = text.replace(/\n+/g, " ").split(/ +/).filter(Boolean);
  // the margin figures (the type's 3 read "8": "81", "83", "58") and the section figures, with their places
  const figs = new Map<number, number>();
  const words: string[] = [];
  for (const t of toks) {
    if (/^\d{1,2}$/.test(t)) {
      const n = [+t, +t.replace(/8/g, "3")].find((x) => x === figs.size + 1);
      if (n === undefined) throw new Error(`peter: figure ${t} where ${figs.size + 1} was due: ...${words.slice(-6).join(" ")}`);
      figs.set(n, words.length);
    } else if (/^[IVX]+\.$/.test(t) && fromRoman(t.slice(0, -1))) continue;
    else words.push(t);
  }
  if (figs.size !== 60) throw new Error(`peter: ${figs.size} margin figures`);
  const flat = words.join(" ");
  const at: number[] = [];
  let from = 0;
  for (const [n, start] of PETER_STARTS) {
    const i = flat.indexOf(start, from);
    if (i < 0) throw new Error(`peter: verse ${n} "${start}" not found`);
    const w = flat.slice(0, i).split(" ").length - 1;
    const d = w - figs.get(n)!;
    if (d < 0 || d > (n === 42 ? 20 : 16)) throw new Error(`peter: verse ${n} begins ${d} words from its margin figure`);
    at.push(i);
    from = i + 1;
  }
  const chapters: Chapter[] = [];
  PETER_STARTS.forEach(([n, , sec], k) => {
    const t = flat.slice(at[k], at[k + 1] ?? flat.length).trim();
    if (sec) chapters.push({ verses: [] });
    chapters.at(-1)!.verses.push({ v: String(n), t });
  });
  return chapters;
}

/** Verses whose double quotation marks the print leaves unbalanced. */
const JAMES_ODD: string[] = [];

async function james() {
  const pages = await winocrLines("winocr-james");
  const { lines, notes } = jamesLines(pages);
  await writeFile(rawPath("james-notes-cut.txt"), notes.join("\n") + "\n");
  const drop = (w: string) => /^[*†‡|}_~]{1,3}$/.test(w);
  const { verses: books, pageOf: bookPages } = await vote("james", lines, JAMES_WITS, jamesWord, drop, jamesPre);
  applyRead("james-pre", JAMES_PRE, books, true);
  const verses = new Map<string, string>();
  const pageOf = new Map<string, number[]>();
  const heads = new Map<string, string>();
  for (const [key, text] of books) {
    if (key === "gospel-of-peter") continue;
    // (the Acts of Paul and Thecla is one chapter: its sections, numbered 1-43 at their paragraphs' heads, the verses)
    const { out, log, head } = splitByFigures(key, key === "acts-paul-thecla" ? `I. ${text}` : text, JAMES_SKIPS[key]);
    for (const x of log) console.log(x);
    if (head) heads.set(key, head);
    for (const [k, t] of out) {
      verses.set(`${key} ${k}`, t);
      pageOf.set(`${key} ${k}`, bookPages.get(key)!);
    }
    const chs = [...new Set([...out.keys()].map((k) => k.split(":")[0]))];
    console.log(`james: ${key}: ${chs.length} chapters, ${out.size} verses`);
  }
  await writeFile(rawPath("james-peter-stream.txt"), books.get("gospel-of-peter")! + "\n");
  // the title Greek text A has over its first chapter ("The stories of Thomas the Israelite ..."): at the head of 1:1
  for (const [key, h] of heads) verses.set(`${key} 1:1`, `${h}\n\n${verses.get(`${key} 1:1`)}`);
  if ([...heads.keys()].join() !== "infancy-thomas") throw new Error(`james: text before chapter I in ${[...heads.keys()].join()}`);
  await dumps("james", verses, pageOf, JAMES_ODD);
  const book = (key: string, n: number): Chapter[] =>
    Array.from({ length: n }, (_, c) => ({ verses: [...verses].filter(([k]) => k.startsWith(`${key} ${c + 1}:`)).map(([k, t]) => ({ v: k.split(":")[1], t })) }));
  await resetVersion("nt-apocrypha", "james-ant");
  const odd = new Set(JAMES_ODD);
  let total = await writeBook("nt-apocrypha", "james-ant", "protevangelium", book("protevangelium", 25), 25, odd);
  total += await writeBook("nt-apocrypha", "james-ant", "infancy-thomas", book("infancy-thomas", 19), 19, odd);
  total += await writeBook("nt-apocrypha", "james-ant", "gospel-of-peter", peterChapters(books.get("gospel-of-peter")!), 14, odd);
  total += await writeBook("nt-apocrypha", "james-ant", "acts-paul-thecla", book("acts-paul-thecla", 1), 1, odd);
  console.log(`james: ${total} words in all`);
}

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = {
  james,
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
