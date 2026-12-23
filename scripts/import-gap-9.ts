/**
 * Gap list, batch 9 (docs/missing-texts-gap-list.md): the Awakening of Faith (Mahayana Buddhism) and Philo of
 * Alexandria's On the Creation and Allegories of the Sacred Laws (Hellenistic Judaism).
 *
 *   npx tsx scripts/import-gap-9.ts                 (all)
 *   npx tsx scripts/import-gap-9.ts awakening       (some)
 *
 *   awakening Acvaghosha's Discourse on the Awakening of Faith in the Mahayana (D. T. Suzuki, from Sikshananda's
 *             Chinese version, Chicago: Open Court, 1900): the Adoration, the Discourse's opening, and its five parts,
 *             each a chapter; each of Suzuki's paragraphs a verse; his heads ("A. The Soul as Suchness.") at the head
 *             of the paragraph under them. Suzuki's introduction, footnotes, glossary and index are left out. Base:
 *             archive.org's OCR of the scan avaghoshasdisc00asva, from its djvu.xml (line heights and places tell the
 *             text from the footnotes and running heads); each word settled by a vote of the OCR of four other scans
 *             of the 1900 printing; then every verse read in full against the page images (AWAKENING_READ).
 *   philo     Philo Judaeus, On the Account of the Creation of the World, as Given by Moses, and the three books of
 *             the Allegories of the Sacred Laws (C. D. Yonge, The Works of Philo Judaeus, vol. 1, London: Henry G.
 *             Bohn, 1854): each treatise a book, each book of the Allegories a chapter, each of Yonge's Roman-numbered
 *             sections a verse, its paragraphs and the verse it quotes kept. Yonge's footnotes are left out. Base:
 *             archive.org's OCR of the scan worksphilojudaeu01philuoft, settled by a vote of the OCR of three other
 *             scans of Bohn's printing (worksofphilojuda01phil, worksphilojudae02yonggoog, and the 1890 reprint
 *             from the same plates, worksofphilojuda01yonguoft); what the vote left in doubt, the hard checks and a
 *             sample read on the page images (PHILO_READ).
 *
 * Raw downloads: data/raw/gap-9/ (scans/: OCR files and PDFs; img-*: page images; <name>-doubts.txt, -gaps.txt,
 * -checks.txt, -text.tsv: what the readers worked from). The prints' own misprints are kept as printed; damaged type
 * is read as intended. → data/texts/<work>/<version>/<book>/<n>.json
 */
import { writeFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { cached, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { fill, hyphenRule, lineWords, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";

const RAW = "gap-9";
type Chapter = { title?: string; verses: Verse[]; note?: string };
const rawPath = (...p: string[]) => path.join(ROOT, "data", "raw", RAW, ...p);

/** Stops the print really sets together, which the check for note marks would stop on (seen on the page images). */
const PRINTED_MARKS = ["faculties.?"]; // Philo, AL 3:36 (pdf 150)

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
  // (one blank line inside a verse is allowed: a paragraph break inside a section; one line break: a line of verse)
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
  console.log(`${work.padEnd(22)} ${version.padEnd(18)} ${book.padEnd(30)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses ${String(words).padStart(7)} words`);
  return words;
}

// ───────────────────────────── scans ─────────────────────────────

const iaUrl = (id: string, file: string) => `https://archive.org/download/${id}/${encodeURIComponent(file)}`;
/** Scans whose archive.org files are not named after their id: the name they are cached under → [id, file stem]. */
const IA_ALIAS: Record<string, [string, string]> = {
  "india.history.resource.111098": ["india.history.resource.111098", "111098"],
  "in.ernet.dli.2015.279457": ["in.ernet.dli.2015.279457", "2015.279457.Acvaghoshas-Discourse"],
};
const iaFile = (name: string, ext: string) => (IA_ALIAS[name] ? iaUrl(IA_ALIAS[name][0], `${IA_ALIAS[name][1]}${ext}`) : iaUrl(name, `${name}${ext}`));
const iaXml = (name: string) => cached(`${RAW}/scans`, `${name}_djvu.xml`, iaFile(name, "_djvu.xml"));
const iaText = (name: string) => cached(`${RAW}/scans`, `${name}.txt`, iaFile(name, "_djvu.txt")).then((t) => t.replace(/\r/g, ""));

/** What a dump shows for a verse's breaks: " / " a line break, " ¶ " a paragraph break. */
const shown = (t: string) => t.replace(/\n\n/g, " ¶ ").replace(/\n/g, " / ");

/**
 * Readings from the page images, one per line: "ref|as the vote has it|as printed" ("#" lines are notes; "\n" is a
 * line break, "\n\n" a paragraph break, "¦" a "|"). The old text must stand exactly once in the verse; "ref|=|text"
 * replaces the whole verse. Every row must be used.
 */
function applyRead(name: string, table: string, verses: Map<string, string>) {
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

/** archive.org's djvu.xml → its lines, page by page (page = place in the book's PDF, from 0), with the OCR's paragraphs. */
function djvuLinesP(xml: string): PLine[][] {
  const ent = (s: string) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  return xml
    .split("<OBJECT")
    .slice(1)
    .map((o, page) =>
      o.split(/<PARAGRAPH[^>]*>/).flatMap((par) =>
        [...par.matchAll(/<LINE>([\s\S]*?)<\/LINE>/g)].flatMap((m, k) => {
          const ws = [...m[1].matchAll(/coords="(\d+),(\d+),(\d+),(\d+)[^"]*"[^>]*>([^<]*)</g)].map((w) => ({ b: [+w[1], +w[4], +w[3], +w[2]], t: ent(w[5]).trim() })).filter((w) => w.t);
          if (!ws.length) return [];
          const top = Math.min(...ws.map((w) => w.b[1]));
          return [{ page, x: Math.min(...ws.map((w) => w.b[0])), top, h: Math.max(...ws.map((w) => w.b[3])) - top, t: ws.map((w) => w.t).join(" "), boxes: ws.map((w) => w.b), pstart: k === 0 }];
        }),
      ),
    );
}

/** How a printing sets its pages: the running head's lowest top; the line spacing of footnotes and the gap above them; how a lone footnote line begins. */
type Layout = { headTop: number; footSpacing: number; footGap: number; noteStart: RegExp };

/**
 * A page's lines without its running head, signature or page number at the foot, and footnotes (the block of lines at
 * the foot set closer than the text, after a wider gap; or one such line alone that begins with its mark). Each line's
 * indent from the page's text margin.
 */
function pageBody(ls0: PLine[], L: Layout) {
  let ls = ls0.slice().sort((a, b) => a.top - b.top);
  if (ls.length && ls[0].top < L.headTop) {
    const t = ls[0].t;
    const caps = (t.match(/[A-Z]/g) ?? []).length / Math.max(1, (t.match(/[A-Za-z]/g) ?? []).length);
    if (caps > 0.6 || /^\d/.test(t)) ls = ls.slice(1);
  }
  // signatures ("B 2"), page figures, specks
  while (ls.length && ls.at(-1)!.t.length <= 4 && !/[.,;:!?]$/.test(ls.at(-1)!.t)) ls.pop();
  let foot = ls.length;
  let s = ls.length - 1;
  while (s >= 1 && ls[s].top - ls[s - 1].top < L.footSpacing) s--;
  if (s >= 1 && s < ls.length - 1 && ls[s].top - ls[s - 1].top >= L.footGap) foot = s;
  else if (s === ls.length - 1 && s >= 1 && ls[s].top - ls[s - 1].top >= L.footGap && L.noteStart.test(ls[s].t)) foot = s;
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
 * scans of the same printing); the verses as the vote leaves them. `fixw` mends the OCR's habits with this type, in
 * base and witnesses alike; `drop` is a token that is no word of the text (a note mark, a section figure).
 */
async function vote(name: string, lines: TLine[], wits: string[], fixw: (w: string) => string, drop: (w: string) => boolean) {
  const vocab = await englishVocab();
  const wtexts = await Promise.all(wits.map((w) => iaText(w)));
  const join = hyphenRule(lines.map((l) => l.t).join("\n"), wtexts, vocab);
  const words = lineWords(lines.map((l) => ({ t: l.t, kind: l.key })), join, fixw).filter((x) => !drop(x.w));
  const witnesses: Witness[] = wits.map((w, k) => ({ name: w, words: tokens(wtexts[k], join).map(fixw).filter((x) => !drop(x)) }));
  const r = settle(words.map((x) => x.w), words.map((x) => lines[x.line].page), witnesses, vocab);
  console.log(`${name}: ${words.length} words; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  // the guard against lines lost from the text (a footnote cut that took a line of text): every run of 5 or more words
  // that two witnesses have between two of the base's words on one page → <name>-gaps.txt, each read on the images
  {
    const gapRuns = new Map<number, string[]>();
    for (const w of witnesses.slice(0, 3)) {
      const m = fill(alignTokens(words.map((x) => keyOf(x.w)), w.words.map(keyOf)));
      for (let i = 0; i + 1 < words.length; i++)
        if (m[i] >= 0 && m[i + 1] - m[i] > 5 && lines[words[i].line].page === lines[words[i + 1].line].page) gapRuns.set(i, [...(gapRuns.get(i) ?? []), w.words.slice(m[i] + 1, m[i + 1]).join(" ")]);
    }
    const rows = [...gapRuns].filter(([, rs]) => rs.length >= 2).map(([i, rs]) => `${lines[words[i].line].key}\tpdf ${lines[words[i].line].page}\t${words[i].w} | ${words[i + 1].w}\t${rs[0].slice(0, 300)}`);
    await writeFile(rawPath(`${name}-gaps.txt`), rows.join("\n") + "\n");
    console.log(`${name}: ${rows.length} runs of 5+ words in two witnesses that the base lacks (${name}-gaps.txt)`);
  }
  const around = (i: number) => words.slice(Math.max(0, i - 5), i + 6).map((x, k) => (k === Math.min(5, i) ? `[${x.w}]` : x.w)).join(" ");
  await writeFile(
    rawPath(`${name}-doubts.txt`),
    r.doubts.map((d) => `${lines[words[d.at].line].key}\tpdf ${lines[words[d.at].line].page}\t${d.kind}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n") + "\n",
  );
  // an opening quotation mark at the head of a section or paragraph: the vote counts it in the gap before the word,
  // which the settled text writes after the word before it; it goes with the word the base has it on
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
  return { verses, pageOf };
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

// ───────────────────────────── Suzuki, The Awakening of Faith (1900) ─────────────────────────────

const AWAKENING_BASE = "avaghoshasdisc00asva";
/** Other scans of the 1900 Open Court printing (archive.org's OCR of each). */
const AWAKENING_WITS = ["avaghoshasdis00asva", "cu31924077155764", "india.history.resource.111098", "in.ernet.dli.2015.279457"];
const AWAKENING_LAYOUT: Layout = { headTop: 330, footSpacing: 86, footGap: 112, noteStart: /^[\d*'"‘“]/ };
/** The chapters: the PDF page and OCR line of each head, and the head as printed. */
const AW_CHAPTERS: [number, RegExp, string][] = [
  [67, /^ADORATION\.$/, "Adoration"],
  [69, /^DISCOURSE\.$/, "Discourse"],
  [70, /^I\. INTRODUCTORY\.$/, "I. Introductory"],
  [73, /^II\. GENERAL STATEMENT\.$/, "II. General Statement"],
  [76, /^Ill\. THE EXPLANATION\.$/, "III. The Explanation"],
  [148, /^iV: PRACTICE OF FATEH\.$/, "IV. Practice of Faith"],
  [167, /^V\. BENEFITS\.$/, "V. Benefits"],
];
/** The heads inside a chapter (PDF page, OCR line, as printed), set over the paragraph under them; a head of two lines has its second line listed too. */
const AW_HEADS: [number, RegExp, string][] = [
  [76, /^I\. The Revelation of the True Doctrine\.$/, "1. The Revelation of the True Doctrine."],
  [76, /^A\. The Soul as Suchness\.$/, "A. The Soul as Suchness."],
  [81, /^b\. The Soul as Birth-and-Death\.$/, "B. The Soul as Birth-and-Death."],
  [127, /^2\. The Refutation of False Doctrines\.$/, "2. The Refutation of False Doctrines."],
  [127, /^a\. Five False Views Held by Those Who Believe in a$/, "a. Five False Views Held by Those Who Believe in a Personal Atman."],
  [127, /^Personal Atman\.$/, ""],
  [134, /^3\. Ways of Practising the Right Path\.$/, "3. Ways of Practising the Right Path."],
];
/** Lines set as a list or as verse inside a paragraph: each begins a new line of the verse (PDF page, OCR line). */
const AW_LINES: [number, RegExp][] = [
  [70, /^I\. Introductory\.$/],
  [70, /^II\. General Statement of Principles\.$/],
  [70, /^III\. The Explanation Itself\.$/],
  [70, /^PVs The Practice,of Faith:$/],
  [70, /^V\. Benefits \[derived therefrom\]\.$/],
  [76, /^1\. The Revelation of the True Doctrine\.$/],
  [76, /^2\. The Refutation of False Doctrines\.$/],
  [76, /^3\. The Practice of the Right Path\.$/],
  [170, /^The deepest and greatest/],
  [170, /^May its merit/],
  [170, /^And make them/],
];
/**
 * Suzuki's long vowels and palatal s in the names and terms he uses most, which the OCR reads without their marks
 * ("Mahayana", "Mahéyéna", "Mahdydna"): written as printed wherever the word stands (seen on the page images; every
 * place read again by the readers, who list any place the print sets otherwise).
 */
const AW_TERMS: [RegExp, string][] = [
  [/\bMah[a-zé]y[a-zé]n(a|ist|ists|ism)\b/g, "Mahâyân$1"],
  [/\bTath[a-zé]gat(a|as|a's|ahood)\b/g, "Tathâgat$1"],
  [/\bS(?:u|û|ii|i|fi|fl|û)tra(s?)\b/g, "Sûtra$1"],
  [/\bNirv[a-zé]na\b/g, "Nirvâna"],
  [/\b[CÇ¢]r[a-zé]vak(a|as|ahood)\b/g, "Çrâvak$1"],
  [/\bA[cç¢g]vaghosha('s)?\b/g, "Açvaghosha$1"],
  [/\bDharmak[a-zé]y(a|as)\b/g, "Dharmakây$1"],
  [/\bsam[a-zé]dhi(s?)\b/g, "samâdhi$1"],
  [/\bM[a-zé]ra(s?)\b/g, "Mâra$1"],
];
const AWAKENING_READ = String.raw`
# Every verse read in full against the page images of avaghoshasdisc00asva (pdf 67-170) by two readers (1:1-5:157,
# 5:158-7:10), each also settling the vote's doubts, gaps and hard checks in their pages.
# Proofread band A: 1:1 - 5:157 (pdf 67-123), read against img-aw page images.
# Settled: every doubts/gaps/checks row in 1:1-5:157. Gaps rows are all footnote text (correctly out) except 5:17 "such-/ness]" and 5:28 "consciousness [or mentation] starts. This will truly be called", both restored below.
# Run-in italic heads ("The Essence-Perfuming.—", "The Activity-Perfuming.—", "The Individual Cause.—", "The Universal Cause.—") left inline as the print sets them.
# 1:3 pdf 68: kept as printed: "samvaksambodhi" (print has v for y)
1:1|ADORATION to|Adoration to
1:2|Dharma? whose|Dharma whose
1:2|principle of anatman|principle of anâtman
1:3|(samvaksambodht )|(samvaksambodhi)
1:4|(sarvasativa)|(sarvasattva)
1:4|(¢raddha)|(çraddha)
2:1|OR the purpose|For the purpose
3:4|(Avga/amd/a)|(kuçalamûla)
3:5|(avaivartzkatva)|(avaivartikatva)
3:6|karmdvarana|karmâvarana
3:7|tranquilisation ¢amatha¦ and|tranquilisation çamatha] and
3:7|(w:dargana)|(vidarçana)
3:10|the people? are|the people are
3:11|(¢éstra)|(çâstra)
4:3|the soul? of|the soul of
4:3|supra-phenomenal; 2 and|supra-phenomenal; and
# 4:4 pdf 74: "the at. tributes" joined to "the attributes" (slip)
4:4|(dhétatathatéa)|(bhûtatathatâ)
4:4|(sam-s@ra)|(samsâra)
4:4|the at. tributes|the attributes
4:6|(samaté)|(samatâ)
4:7|Tathâgata's! womb? (¢athégatagarbha)|Tathâgata's womb (tathâgatagarbha)
4:8|name A/ahédyana (great|name Mahâyâna (great
4:9|the Mahayéua;]|the Mahâyâna;]
4:9|(yéza)|(yâna)
4:9|Bodhisattvas! when|Bodhisattvas when
5:3|(dhzé¢atathaté)|(bhûtatathatâ)
5:3|(samsdéra)|(samsâra)
5:4|(dh2tata-~ that@)|(bhûtatathatâ)
5:4|(dharmadhéatu)|(dharmadhâtu)
5:5|(smrzz)|(smrti)
5:6|(samaté)|(samatâ)
5:8|which has: to be added,|which has to be added.
5:11|(¢ényatd)|(çûnyatâ)
5:11|(a¢zénya?d)|(açûnyatâ)
# 5:13 pdf 80: text after "unity and plurality." is the foot of a footnote (on Nâgârjuna) run into the verse: cut
5:13|(dhé¢atathata)|(bhûtatathatâ)
5:13|unity and plurality. who is supposed to be the founder of the nihilistic Prajiapadramita system by Christian students of Buddhism, says in his W/édhyamika-castra, Chap. XXII., that the idea of ¢finyata and that of a¢tinyata are both wrong, but that from the deficiency of language to denote the exact state of things he has made use of these terms. (Observe that Açvaghosha says the very same thing in the preceding passages.) Nagarjuna therefore apparently had something in his mind to define, but that something having nothing in common with things we daily encounter in our sense-world, he designated it ¢inya, empty, and he hoped by thus abnegating all phenomenal existences, we could reach the highest reality, for ignorant minds are deeply saturated with wrong affirmations and false judgements.|unity and plurality.
# 5:14 pdf 80-81: verse began with footnote 1 of pdf 80 ("Cf. Nagarjuna's Eight No's ..."): replaced by the body paragraph of pdf 81 only
5:14|=|In a word, as suchness cannot be comprehended by the particularising consciousness of all beings, we call it the negation [or nothingness, çûnyatâ].
# 5:15 pdf 81: kept as printed: "(çûnjatâ)" (j for y)
5:15|(¢zémazt@)|(çûnjatâ)
5:15|(¢énya)|(çûnya)
5:16|non-emptiness, acényatd]|non-emptiness, açûnyatâ]
5:16|(smrtz)|(smrti)
# 5:17 pdf 81: kept as printed: sub-head letter is lower-case "b." (after "A. The Soul as Suchness.")
5:17|B. The Soul as|b. The Soul as
5:17|(samséra)|(samsâra)
5:17|(Tathégatagarbha)|(Tathâgatagarbha)
5:17|[i. e., ness]|[i. e., suchness]
5:17|(@/aya-vijwdna)|(âlaya-vijñâna)
5:19|(i) Enlightenment|(1) Enlightenment
5:20|(smrzz). As is free|(smrti). As it is free
# 5:20 pdf 83: "dharma-/dhâtu" broken at line end; written "dharmadhâtu" as in 5:4
5:20|(éké@g¢a)|(âkâça)
5:20|(dharma-dhétu)|(dharmadhâtu)
5:22|enlightenment priori.|enlightenment a priori.
5:23|there is non- there is enlightenment,|there is non-enlightenment,
5:25|people! (prthagjana)|people (prthagjana)
# 5:26 pdf 85: kept as printed: "transscending" (print "trans-/scending" across the line)
5:28|the origin from which enlightenment.|the origin from which consciousness [or mentation] starts. This will truly be called enlightenment.
5:31|(dahujana)|(bahujana)
5:31|{avidya)|(avidya)
5:31|(smrtz)|(smrti)
5:33|enlightenment posteriori|enlightenment a posteriori
# 5:35 pdf 87: the "?" in "(prajñâ?)" and "(karma?)" is printed (italic query in the text), kept
5:35|(i) Pure wisdom (praj#é?)|(1) Pure wisdom (prajñâ?)
5:36|perfuming! power|perfuming power
5:36|[i. e., @/aya-vijnéna]|[i. e., âlaya-vijñâna]
5:39|(vimana)|(vijñâna)
5:41|(Adya)|(kâya)
5:43|(¢ényatd)|(çûnyatâ)
# 5:44 pdf 90: kept as printed: "(acûnyatâ)" (no cedilla under c)
5:44|(acényatd)|(acûnyatâ)
5:45|(@varana)|(âvarana)
5:45|(A/ecévarana) and intellectual varana)|(kleçâvarana) and intellectual (jñeyâvarana)
5:45|[i. e., @/aya-vijnana]|[i. e., âlaya-vijñâna]
5:46|root! of merit (Auca/amizla)|root of merit (kuçalamûla)
5:47|(smrdz)|(smrti)
5:49|enlightenment priori.|enlightenment a priori.
# 5:50 pdf 92: the "?" in "(avidyakarma?)" is printed, kept
5:50|A disturbance? of the mind [i. e., @/aya-vijwana]|A disturbance of the mind [i. e., âlaya-vijñâna]
5:50|{duhkha)|(duhkha)
5:57|[or ideas, samara]|[or ideas, samjñâ]
5:61|(i) identity|(1) identity
# 5:62 pdf 95: kept as printed: "transcient"
5:62|(andcrava)' and ignorance (avzdya)|(anâçrava) and ignorance (avidya)
5:62|teaches? that|teaches that
5:65|(samsdéra)|(samsâra)
5:65|[i. e., @/aya-vijfwaéna]|[i. e., âlaya-vijñâna]
5:65|(v4- wana)|(vijñâna)
5:67|(@/aya-vijfdna)|(âlaya-vijñâna)
5:67|the ego manas,|the ego (manas).
# 5:69 pdf 97: "Karma-/vijñâna?" broken at line end; joined as "Karmavijñâna?" (as the word stands later in the text); "?" printed, kept
5:69|(Xarmavijniana?)|(Karmavijñâna?)
# 5:70 pdf 97: "pra-/vrtti-vijñâna" broken at line end, joined
5:70|[praurtti-vijndna,|[pravrtti-vijñâna,
5:73|and also in the the sense|and also in the sense
5:74|(¢7z/oka)|(triloka)
5:74|[i. e., éaya-vijndna which|[i. e., âlaya-vijñâna which
5:74|bhitatathaté¦.|bhûtatathatâ].
5:76|(d@/aya-vijidna)|(âlaya-vijñâna)
5:76|{avidya)|(avidya)
5:76|(smrtz) on the part|(smrti) on the part
# 5:77 pdf 99: kept as printed: "(manovijñâña)" (second n printed with tilde)
5:77|(manovijidna)|(manovijñâña)
5:77|conception of/ and noi-I|conception of I and not-I
5:77|perfuming! influence|perfuming influence
5:77|(@¢rava)|(âçrava)
5:78|[or consciousness, vi/#éna]|[or consciousness, vijñâna]
5:78|(grthagjana)|(prthagjana)
5:80|the Tathâgata.' Why?|the Tathâgata. Why?
5:83|(dharma-dhétu)|(dharmadhâtu)
5:83|defiled! mind|defiled mind
5:90|(dharmadhdtu)|(dharmadhâtu)
5:93|(klecdvarana)|(kleçâvarana)
5:93|(diétatathaté@)|(bhûtatathatâ)
5:93|(j#eydvarana)|(jñeyâvarana)
5:95|{samatd)|(samatâ)
5:97|[i. e., @/aya-vijwdna, under|[i. e., âlaya-vijñâna, under
5:97|(samséra)|(samsâra)
5:97|[of the d@/aya-vijiana as|[of the âlaya-vijñâna as
5:98|=|The birth-and-death (samsâra) has its raison d'être (hetu) and its cause [or condition, pratyaya]. Non-enlightenment is the raison d'être, and the external world as produced by subjectivity is the condition. When the raison d'être is annihilated, the condition is annihilated [i. e., loses its conditioning power]. When the condition is annihilated, the state of an interrelated mind is annihilated. When the raison d'être is annihilated, the state of a non-interrelated mind [too] is annihilated.
5:102|(dha¢atathatad)|(bhûtatathatâ)
5:102|(karmavijndna?)|(karmavijñâna?)
5:102|(véshaya)|(vishaya)
5:104|On the the other hand|On the other hand
5:106|raison d'étre|raison d'être
5:106|(smrtz)|(smrti)
5:106|(i) that which strengthens particularisation|(1) that which strengthens particularisation
5:106|(i) that which strengthens the fundamental|(1) that which strengthens the fundamental
5:106|{karma)|(karma)
5:107|(i) a fundamental|(1) a fundamental
5:108|birth and death! and|birth and death and
5:108|(dayavijndna) and have no reality of their Since|(âlaya-vijñâna) and have no reality of their own. Since
5:109|[i. e., dlaya-vijnina¦ is|[i. e., âlaya-vijñâna] is
5:110|(frthagjana)|(prthagjana)
# 5:110 pdf 109: "bodhi-/parinishpatti" broken at line end; hyphen kept as a compound hyphen (cf. âlaya-vijñâna, pravrtti-vijñâna) -- unsure
5:110|(d0dh1- parinishpatt?)|(bodhi-parinishpatti)
5:111|(i) essence-perfuming|(1) essence-perfuming
5:112|(amé@crava)|(anâçrava)
5:113|(czt¢otpdda)|(cittotpâda)
5:115|{klea or dgrava)|(kleça or âçrava)
5:116|raison d'étre|raison d'être
5:117|raison d'étre|raison d'être
5:118|raison detre,|raison d'être,
5:118|(caryd)|(caryâ)
5:118|{prajnd)|(prajñâ)
5:118|(A/e¢ga)|(kleça)
5:119|as the raison d'étre.|as the raison d'être.
5:119|raison d'etre and|raison d'être and
5:120|raison d'étre|raison d'être
5:121|(maitré) and compassion (aruné)|(maitrî) and compassion (karunâ)
5:121|(Augalamd/a)|(kuçalamûla)
5:123|(i) individual|(1) individual
5:124|(citZotpdda)|(cittotpâda)
5:126|six paramitas,|six pâramitâs,
5:126|{bodhi')|(bodhi)
5:127|(mahdékaruné)|(mahâkarunâ)
5:127|(Au¢alamila)|(kuçalamûla)
5:128|(i) that which|(1) that which
5:131|(i) that which increases|(1) that which increases
5:131|(marga)|(mârga)
5:132|(samatéjvdna?)|(samatâjñâna?)
5:132|(samatéprantahdna?)all|(samatâpranidhâna?) all
5:132|(Az¢azé@)|(hitatâ)
5:132|(samaté)|(samatâ)
5:132|(sarva/oka)|(sarvaloka)
5:133|(i) that which is not yet|(1) that which is not yet
5:134|(frthagjana)|(prthagjana)
5:134|(¢vaddhébala)|(çraddhâbala)
5:134|(manovyjfdna)|(manovijñâna)
# 5:134 pdf 115: the "?" in "(svayamkarma?)" is printed, kept
5:134|(svayamkarma?)',|(svayamkarma?),
# 5:135 pdf 115: kept as printed: "They have attended to the state" (for "attained")
5:139|(dhétatathat@)|(bhûtatathatâ)
5:140|the dharmadhatu [universe]|the dharmadhâtu [universe]
5:140|(ekértha) nor not-identical (zdndrtha)|(ekârtha) nor not-identical (nânârtha)
5:140|(¢athégatagarbha)|(tathâgatagarbha)
5:141|(/akshana)|(lakshana)
5:142|(karmavijnina?)|(karmavijñâna?)
# 5:144 pdf 117-118: verse began with footnote 2 of pdf 117 ("Observe here again that Dharmakâya ..."): cut, body sentence of pdf 118 kept
5:144|=|How are those qualifications to be assigned to suchness?
5:145|[i. e., @/aya-vijndna]|[i. e., âlaya-vijñâna]
5:145|(wishaya)|(vishaya)
5:146|(dharmadhitu)|(dharmadhâtu)
5:148|(/athégatagarbha)|(tathâgatagarbha)
5:149|(mahékarund)|(mahâkarunâ)
5:149|all paramitas,|all pâramitâs,
5:149|(catvari-sangrahavastini)|(catvâri-sangrahavastûni)
5:149|(sama/é)|(samatâ)
# 5:150 pdf 120: the "?" in "(upâyajñâ?)" is printed, kept; "karma?" was footnote figure 3
5:150|(wpdyajrd?)|(upâyajñâ?)
5:150|karma? as well|karma as well
5:150|(dharmadhdtu)|(dharmadhâtu)
# 5:152 pdf 121: "samvrtti-/satya" broken at line end; joined as "samvrttisatya" to match "paramârthasatya" in the same sentence -- unsure (could be a compound hyphen)
5:152|(paraméarthasatya)|(paramârthasatya)
5:152|(samvrtt7- and|(samvrttisatya) and
5:153|(frthagjana)|(prthagjana)
5:153|(xirmdnakéya)|(nirmânakâya)
# 5:154 pdf 121: "pra-/vrtti-vijñâna" broken at line end, joined
5:154|(pravriti-viyndna)|(pravrtti-vijñâna)
5:155|(karmaviyndna)|(karmavijñâna)
5:155|(cttlotpdda)|(cittotpâda)
# 5:155 pdf 122: "sambhoga-/kâya" broken at line end, joined
5:155|(sambhogakiya)|(sambhogakâya)
5:156|rewards! of|rewards of
5:157|the paramitas', etc.,|the pâramitâs, etc.,
5:157|[of enlightenment@ priori'],|[of enlightenment a priori],
5:157|the Sambhogakaya|the Sambhogakâya
# awakening-rows-B: band 5:158 to 7:10 (pdf 122-170), read word by word against the page images (pdf rendered at 6x).
# Footnote figures dropped throughout (arrest?, Nirvâna!, worlds!, four?, impure!, heaven?, samâdhi?, Sûtra'S, ', ®); footnote text that the OCR had pulled into 5:200, 6:2, 6:10/6:11, 6:22/6:23, 7:4/7:5 removed (it is the page-foot notes, not body text).
# Sanskrit words restored letter by letter from the italic print (ç, â, î, û, ñ as printed).
# 5:176 pdf 128: kept as printed: (âkâsa) with plain s (not âkâça).
# 5:188 pdf 132: kept as printed: sub-head "Atman" without circumflex (also "Personal Atman" in 5:175), as the italic heads print it.
# 5:199 pdf 136: kept as printed: "osciliate".
# 5:215 pdf 142: kept as printed: "Prayekabuddhahood".
# 5:225 pdf 144: kept as printed: "(darmacakrapravartana)" (no h).
# 6:26 pdf 160: kept as printed: "will take possession of in his mind".
# 6:53 pdf 165: kept as printed: "most excellant knowledge".
# 6:54 pdf 165: kept as printed: "three venomous passions (akuçalamûla)".
# 7:4 pdf 168: kept as printed: "(vijâkarana)" (for vyâkarana).
# 7:8 pdf 169: kept as printed: "Dhamrakâya" and "(anuttarajñânâ)".
# 5:191 pdf 134: "upâya-kau-/çalya" across a line end: joined as upâya-kauçalya (line-break hyphen; the first hyphen is real) (slip).
# 5:216 pdf 142: "Buddha. hood": line-end hyphen read as a full stop, joined as Buddhahood (slip).
# 5:228 pdf 146: "sarvâ-/kârajñâna" across a line end joined (slip).
# 5:229 pdf 147: "multitudinous-/ness" at a line end joined as multitudinousness (slip).
# 6:32 pdf 161: "attenu ated" (hyphen missing at line end) joined as attenuated (slip).
# 6:48 pdf 163: "understand ing" (hyphen missing at line end) joined as understanding (slip).
# 7:4/7:5 pdf 168-169: "su-/perior" across the page and the footnotes: "superior" written whole in 7:4, so 7:5 starts "to those" (see STRUCTURE join).
# Gaps rows in the band (5:164, 5:176, 5:182, 5:186, 5:195, 6:13, 6:18, 6:20, 6:21, 6:27, 6:45, 6:49, 7:3, 7:10) are all footnotes or the glossary/index after the text: none is body text. 5:164 "inces-/santly" is already whole.
5:159|free from arrest? [i. e.,|free from arrest [i. e.,
5:161|(sambhogakéya)|(sambhogakâya)
5:163|(rupa)|(rûpa)
5:163|(c?¢¢a)|(citta)
5:163|(prajnakiya)|(prajñakâya)
5:163|(dharmakaya)|(dharmakâya)
5:166|(72ji)， etc.|(rûpa), etc.
5:168|{anu)|(anu)
5:170|(dharmaadhéiu)|(dharmadhâtu)
5:173|of the atman-conception.|of the âtman-conception.
5:174|of the atman-conception: (i) Belief|of the âtman-conception: (1) Belief
5:174|a personal atman [or|a personal âtman [or
5:174|existence of atman in things|existence of âtman in things
5:176|(ékésa)|(âkâsa)
5:178|(vzfa)|(rûpa)
5:179|(a¢yantacényatéd), that even Nirvâna! or|(atyantaçûnyatâ), that even Nirvâna or
5:179|(dakshan@)|(lakshanâ)
5:180|(svabhdva)|(svabhâva)
5:180|(¢ényazd)|(çûnyatâ)
5:180|{guna')|(guna)
5:181|(/athégatagarbha)|(tathâgatagarbha)
5:181|(7#fa)|(rûpa)
5:182|(dAétatathazd@)|(bhûtatathatâ)
5:183|(¢athégatagarbha)|(tathâgatagarbha)
5:184|(gua)|(guna)
5:184|(é¢rava or &lega)|(âçrava or kleça)
5:184|(svabhdéva)|(svabhâva)
5:185|(samsdra)|(samsâra)
5:186|it isa view held by the tirthaka|it is a view held by the tîrthaka
5:186|the Vaicesika]|the Vaiçesika]
5:186|three worlds! (¢7z/oka)|three worlds (triloka)
5:187|These four? erroneous|These four erroneous
5:187|a personal an, and|a personal âtman, and
5:189|non-personal atman,|non-personal âtman,
5:191|matter (72a), not mind {citta'), nor intelligence (frajvd@), nor consciousness (vyfidna), nor non-being (adhdva), nor being (dhdva);|matter (rûpa), nor mind (citta), nor intelligence (prajñâ), nor consciousness (vijñâna), nor non-being (abhâva), nor being (bhâva);
5:191|wpdya-kaucalya¦.|upâya-kauçalya].
5:191|(¢at#/va)|(tattva)
5:191|(¢attvajndna)|(tattvajñâna)
5:192|(c7ttotpdda)'|(cittotpâda)
5:192|(carydcarana)|(caryâcarana)
5:192|(mérga)|(mârga)
5:193|(i) Aspiration|(1) Aspiration
5:194|(¢raddhé)|(çraddhâ)
5:195|(aniyatardc)|(aniyatarâçi)
5:195|(Aucalami/la)|(kuçalamûla)
5:195|(dacakucalénz)|(daçakuçalâni)
5:195|(Samyaksambodhi and|(Samyaksambodhi), and
5:196|(mahékaruné)|(mahâkarunâ)
5:197|(samyakivantzyata-réci)|(samyaktvaniyata-râçi)
5:198|(kucalamé/a)|(kuçalamûla)
5:198|{klepa or d¢rava)|(kleça or âçrava)
5:199|the Mahabodhi|the Mahâbodhi
5:200|mahakalpas (aeons)|mahâkalpas (æons)
5:200|priests The older translation reads "Mahâyâna. (samgha)|priests (samgha)
5:202|(i) rightness|(1) rightness
5:202|(dhutatathaté)|(bhûtatathatâ)
5:202|(mahékarund)|(mahâkarunâ)
5:203|(dharmadhétu)|(dharmadhâtu)
5:207|updya]|upâya]
5:208|mz/a]|mûla]
5:208|(Ae/u~)|(hetu)
5:208|(fratyaya)|(pratyaya)
5:210|(kucalamzla)|(kuçalamûla)
5:210|(¢vzratna)|(triratna)
5:210|(dodhiparinishpatti)|(bodhiparinishpatti)
5:210|(karmévarana)|(karmâvarana)
5:211|(mahdapranidhdna)|(mahâpranidhâna)
5:211|Anupadhicesa|Anupadhiçesa
5:212|(pranidhénavaca)|(pranidhânavaça)
5:212|Tushita heaven? [to|Tushita heaven [to
5:212|his Parinirvana.|his Parinirvâna.
5:213|the impure! karma|the impure karma
5:213|(pranidhanavaga)|(pranidhânavaça)
5:214|truth]through|truth] through
5:214|(aféyagatz)|(apâyagati)
5:214|samyaktvantyata]|samyaktvaniyata]
5:215|(apédyaga?7)|(apâyagati)
5:216|Buddha. hood|Buddhahood
5:216|Pratyekabuddhas? then could|Pratyekabuddhas? How then could
5:216|(apdyagatz)?|(apâyagati)?
5:217|(c7ttotpdda)|(cittotpâda)
5:218|(dénapdramitéd)|(dânapâramitâ)
5:218|(ddnapdramitéa)|(dânapâramitâ)
5:219|(célapéramitéa)|(çîlapâramitâ)
5:219|(¢z/apéramtd)|(çîlapâramitâ)
5:220|(kshantipdramitéd)|(kshântipâramitâ)
5:220|(kshéntipadramité)|(kshântipâramitâ)
5:221|(viryapdramité)|(vîryapâramitâ)
5:221|(v/ryapdramité)|(vîryapâramitâ)
5:222|(dhyénapdéramité)|(dhyânapâramitâ)
5:222|(dhyanapdramita)|(dhyânapâramitâ)
5:223|(prajndpéramitd)|(prajñâpâramitâ)
5:223|(frajndpdramité)|(prajñâpâramitâ)
5:224|(pravrtti-vijnéna)|(pravrtti-vijñâna)
5:224|(dhdétatathat@)|(bhûtatathatâ)
5:225|(upaya)|(upâya)
5:226|[desstined to]|[destined to]
5:227|(i) Pure|(1) Pure
5:227|[lit., wpdya-cit/a?]|[lit., upâya-citta?]
5:227|(Larmavyndnacitta)|(karmavijñânacitta)
5:228|a priori he has|a priori], he has
5:228|(sarvaké- rajndna),¦ he|(sarvâkârajñâna), he
5:229|(véshaya)|(vishaya)
5:229|multitudinous-ness]|multitudinousness]
5:229|(sarvékérajndna)?|(sarvâkârajñâna)?
5:230|(paraméartha)|(paramârtha)
5:230|(upéyakaucalya)|(upâyakauçalya)
5:230|{sarvdkdrajndna)|(sarvâkârajñâna)
5:231|{updya)|(upâya)
6:1|(¢raddhé)|(çraddhâ)
6:3|(i) To believe|(1) To believe
6:3|(dhé¢atathaté)|(bhûtatathatâ)
6:3|(sarvajnvana)|(sarvajñâna)
6:3|all paramitas.|all pâramitâs.
6:4|(i) charity (dana)|(1) charity (dâna)
6:4|(¢é/a)|(çîla)
6:4|(Ashdntz)|(kshânti)
6:4|(virya)|(vîrya)
6:4|¢amatha]|çamatha]
6:4|(vidarcana or vipacyana)|(vidarçana or vipaçyana)
6:5|(déna)|(dâna)
6:6|(i) If persons|(1) If persons
6:6|(vazcdradya)|(vaiçâradya)
6:7|(anutfarasamyaksambodnt )|(anuttarasamyaksambodhi)
6:8|(¢é/a)|(çîla)
6:10|of Cramanas|of Çramanas
6:10|(A/e¢a or d¢rava)|(kleça or âçrava)
6:10|the Dhitaguna. Even at the violation of minor 1 Açvaghosha evidently refers to the ten virtues (dacakucalant), for which see p. 114, though this list counts more than ten.|the Dhûtaguna. Even at the violation of minor
6:11|There are twelve dhutagunas or dhfitagangas to be observed by Bhikshus; data means shaking off, that is, shaking off the dust of evil passions: (i) Pazndapdtika, the rule to live on whatever food they can get by begging from door to door, that they rules (¢é/a) they|rules (çîla) they
6:12|(Ashdntz)|(kshânti)
6:14|(virya)|(vîrya)
6:15|{kausidya)|(kausîdya)
6:15|(2a/fa)|(kalpa)
6:15|(mahékaruna)|(mahâkaruna)
6:15|(Larmdvarana)|(karmâvarana)
6:15|(f#7@)|(pûjâ)
6:15|(4shamé)|(kshamâ)
6:15|(mahipranidhina)|(mahâpranidhâna)
6:15|(kucalamila)|(kuçalamûla)
6:16|¢amatha]|çamatha]
6:16|{vidarana or vipagyana)|(vidarçana or vipaçyana)
6:18|(évanyaka)|(âranyaka)
6:18|(4@ndpdnasmrtz)|(ânâpânasmrti)
6:18|(samjna)|(samjña)
6:18|(ééca)|(âkâça)
6:18|(vijndnakrtsndyatana)'.|(vijñânakrtsnâyatana).
6:18|(a/akshana)|(alakshana)
6:19|[inner citta\\ while|[inner citta]; while
6:20|(kleca or dprava)|(kleça or âçrava)
6:20|(¢raddha)|(çraddhâ)
6:20|(évarana)|(âvarana)
6:21|samâdhi? attains|samâdhi attains
6:21|(dharmadhaétu)|(dharmadhâtu)
6:21|{samatd)|(samatâ)
6:21|(ekalakshanasamédht)|(ekalakshanasamâdhi)
6:22|(Aucalamidéla)|(kuçalamûla)
6:22|Mâras, tirthakas,|Mâras, tîrthakas,
6:22|a Boddhisattva|a Bodhisattva
6:22|about dharani or the paramita,|about dhârani or the pâramitâ,
6:22|(mwuk7z)|(mukti)
6:22|no causation, no 1 The older translation has the following passage inserted here: If he [the practiser] remembers that these are merely subjective, the phenomena will disappear by themselves and will no more trouble him. "2 Buddha is supposed to have thirty-two general and eighty minor marks of bodily perfection. For particulars see the Dharmasamgraha, pp. 18, 19, 51 et seq., edited by Kasawara Kenjiu.|no causation, no
6:23|3 Dhéranz, which comes from the root dv, meaning to hold, to maintain, to retain, to support, etc., is the name given to any concise statement describing Buddha's virtue, or stating some essential points of Buddhist teachings, or expressing supplication, or containing the exclamations of a vehement feeling; and it implies many significances in a few words, it is a kind of epigram. But later Buddhists came to use the term in quite a different sense; they called a dharani any tantric expression which was considered to have some mysterious, supernatural powers to bring wealth to destroy enemies, to keep away calamities, etc., etc. Here dhdrant means simply any epigrammatic proposition which will serve as a key to the deep significance of the Doctrine. retribution,|retribution,
6:23|(atyantacényaté)|(atyantaçûnyatâ)
6:24|[i. e., tirthaka]|[i. e., tîrthaka]
6:25|(A/eca)|(kleça)
6:25|(Aucalamé/a)|(kuçalamûla)
6:25|(karmévarana)|(karmâvarana)
6:27|the tirthakas|the tîrthakas
6:27|of this samâdhi|of this samâdhi.
6:32|(gambhiradharma)|(gambhîradharma)
6:32|be attenu ated.|be attenuated.
6:37|g. If not|9. If not
6:37|(é¢rava)|(âçrava)
6:39|(camatha)|(çamatha)
6:39|(mahékaruna)|(mahâkaruna)
6:39|(vidarcana)|(vidarçana)
6:41|things-in-themselves e., atman].|things-in-themselves [i. e., âtman].
6:43|(é¢rava)|(âçrava)
6:45|causes yaya)|causes (pratyaya)
6:46|(paramérthasatya)|(paramârthasatya)
6:47|{avidya)|(avidya)
6:48|[or unerring understand ing]|[or unerring understanding]
6:48|(Aaruna)|(karuna)
6:48|(mahdpranidhina)|(mahâpranidhâna)
6:49|May my mind be freed|"May my mind be freed
6:49|(wpéya)|(upâya)
6:49|of Nirvâna. "After|of Nirvâna." After
6:49|(wdargana or vipagyana)|(vidarçana or vipaçyana)
6:50|(svadhéva)|(svabhâva)
6:52|(ALucalamila)|(kuçalamûla)
6:53|cessation and: intellectual|cessation and intellectual
6:53|(6odhiparinishpattt)|(bodhiparinishpatti)
6:54|[sahdlokadhdtu,|[sahâlokadhâtu,
6:54|(akugalamd/a)|(akuçalamûla)
6:54|(¢raddha)|(çraddhâ)
6:55|(aé/ij#d)|(abhijñâ)
6:55|(upayakaucalya)|(upâyakauçalya)
6:56|(mahapranidhéna)|(mahâpranidhâna)
6:56|(éuddha-kshetra)|(buddha-kshetra)
6:56|(apéya)|(apâya)
6:57|the Sûtra'S that|the Sûtra that
6:57|of Amitabha Buddha|of Amitâbha Buddha
6:57|(su&hdvatz)|(sukhâvatî)
6:57|(farindéma)|(parinâma)
6:58|(samyaktva-ré¢z)|(samyaktva-râçi)
7:3|(mérga)|(mârga)
7:3|(sarvakarajnana)|(sarvâkârajñâna)
7:4|(vidkarana)'|(vijâkarana)
7:4|(triséhasramahéséhasra),'|(trisâhasramahâsâhasra),
7:4|(dacakucalamarga)|(daçakuçalamârga)
7:4|will not be su- 1This is not a mere prophecy of one's destiny, but Buddha's assurance for those Bodhisattvas who, having accumulated sufficient amount of merits, are qualified to attain in the future the most excellent, perfect knowledge and to achieve final salvation both for themselves and for all other beings. See how five hundred disciples received this assurance from Buddha in the Saddharmapundartka SUtra, Chap. VIII.|will not be superior
7:5|2 Our earth which was supposed by ancient Indians to be flat, infinitely extending in space, is not the only region inhabited by sentient beings; but there are innumerable worlds outside of this Manushyalokadhétu, which exist above as well as below us. Now according to the Abhidharmakoga-¢astra by Vasubandhu, a small chiliocosm (séhasralokadhdtu) consists of one thousand of lokas and of the first Dhyana heavens, and one thousand of small chiliocosms make a middling chiliocosm, a thousand of which in turn making a great chiliocosm. So we may take the great chiliocosm {mahdsdhasralokadhdtu) as including all possible heavenly bodies which fill up this boundless space. perior to those|to those
7:7|(¢rzratina)|(triratna)
7:8|(anuttarajnand)|(anuttarajñânâ)
7:8|the Dhamrakaya of|the Dhamrakâya of
7:9|{<raddha)|(çraddhâ)
7:10|the Doctrine, of Suchness,|the Doctrine of Suchness.
6:2|(samyaktvantyata-réc¢?). numerable means [of salvation], whereby, according to the intellectual capacity of all beings, they can reveal to them various significances of the Doctrine. Therefore it is called the Sarwé- kadrajnéna. "' In the older translation we read:" The Dharmakâya of all Buddha-Tathâgatas is universal (samazdé)and pervades every thing; it is free from compulsion and therefore spontaneous, manifesting itself through the minds of all beings. "What is|(samyaktvaniyata-râçi). What is
`;
/**
 * What the readers found of the paragraphs: a verse is one paragraph of the print. "split" a verse before a text,
 * "delete" a verse that is a footnote the cut missed, "join" two verses (with "head", a sub-head the OCR set apart,
 * which opens the paragraph under it; with "run", one paragraph over a page and its footnotes). Applied after the
 * readings, on the verses as they were numbered then; the chapters are numbered again afterwards.
 */
const AW_STRUCTURE: [string, string, string?][] = [
  ["split", "5:80", "Why?"],
  ["split", "5:99", "In reply we say"],
  ["split", "5:106", "There are two senses in what we call"],
  ["split", "5:106", "There are again two senses"],
  ["split", "5:108", "Suchness perfumes ignorance"],
  ["delete", "5:129"],
  ["delete", "5:130"],
  ["head", "5:138"],
  ["delete", "5:143"],
  ["head", "5:188"],
  ["split", "6:2", "What is meant by faith?"],
  ["run", "6:10"],
  ["run", "6:22"],
  ["split", "6:49", "After these vows the practiser"],
  ["run", "7:4"],
];
const AWAKENING_ODD: string[] = [];

function awakeningLines(pages: PLine[][]) {
  const out: TLine[] = [];
  const notes: string[] = [];
  let ch = 0;
  let n = 0;
  const used = new Set<string>();
  const heads = new Map<string, string>();
  let pending = "";
  for (let p = 67; p <= 170; p++) {
    const { lines, notes: ns } = pageBody(pages[p], AWAKENING_LAYOUT);
    for (const l of ns) notes.push(`pdf ${p}\t${l.t}`);
    for (const l of lines) {
      const t = l.t.trim();
      const c = AW_CHAPTERS.findIndex(([pg, re]) => pg === p && re.test(t));
      if (c >= 0) {
        if (c !== ch) throw new Error(`awakening: chapter head ${c + 1} after ${ch}`);
        used.add(`c${c}`);
        ch++;
        n = 0;
        out.push({ ...l, t, key: HEAD, join: "head" });
        continue;
      }
      const h = AW_HEADS.findIndex(([pg, re]) => pg === p && re.test(t));
      if (h >= 0) {
        used.add(`h${h}`);
        if (AW_HEADS[h][2]) pending += (pending ? "\n\n" : "") + AW_HEADS[h][2];
        out.push({ ...l, t, key: HEAD, join: "head" });
        continue;
      }
      if (!ch) continue;
      const li = AW_LINES.findIndex(([pg, re]) => pg === p && re.test(t));
      if (li >= 0) used.add(`l${li}`);
      // a paragraph: a line set in from the margin, after a line that ends a sentence
      const prev = out.at(-1);
      const para = li < 0 && l.indent > 45 && (!prev || prev.key === HEAD || /[.:;!?"'\])][!?}®°*\d]{0,3}$/.test(prev.t));
      if (para || n === 0) {
        n++;
        const key = `${ch}:${n}`;
        if (pending) heads.set(key, pending);
        pending = "";
        out.push({ ...l, t, key, join: "para" });
      } else out.push({ ...l, t, key: `${ch}:${n}`, join: li >= 0 ? "line" : "run" });
    }
  }
  const missing = [...AW_CHAPTERS.keys()].filter((k) => !used.has(`c${k}`)).map((k) => AW_CHAPTERS[k][2]);
  missing.push(...[...AW_HEADS.keys()].filter((k) => !used.has(`h${k}`)).map((k) => String(AW_HEADS[k][1])));
  missing.push(...[...AW_LINES.keys()].filter((k) => !used.has(`l${k}`)).map((k) => String(AW_LINES[k][1])));
  if (missing.length) throw new Error(`awakening: not found: ${missing.join("; ")}`);
  return { lines: out, notes, heads };
}

/**
 * The OCR's habits with this type, mended in base and witnesses alike: a footnote figure after a word or its stop,
 * read as a figure, "!", "?", "}", "®" or "*" ("Mahayana,!", "Discourse.!", "Buddhas,?®").
 */
const awWord = (w: string) =>
  /^\(?\d{1,2}[.)]?$/.test(w)
    ? w
    : w
        .replace(/([.,;:])[!?}®°*¹²³\d]{1,3}$/, "$1")
        .replace(/([a-z\])])[¹²³®°*}]{1,2}$/, "$1")
        .replace(/([a-z])\d{1,2}([.,;:]?)$/, "$1$2");

async function awakening() {
  const pages = djvuLinesP(await iaXml(AWAKENING_BASE));
  const { lines, notes, heads } = awakeningLines(pages);
  await writeFile(rawPath("awakening-notes-cut.txt"), notes.join("\n") + "\n");
  const keys = [...new Set(lines.map((l) => l.key))];
  for (let c = 1; c <= AW_CHAPTERS.length; c++) console.log(`awakening: chapter ${c}: ${keys.filter((k) => k.startsWith(`${c}:`)).length} paragraphs`);
  const { verses, pageOf } = await vote("awakening", lines, AWAKENING_WITS, awWord, (w) => /^[*†‡!?}]$/.test(w));
  // the heads, as printed, over the paragraph under them
  for (const [k, h] of heads) verses.set(k, `${h}\n\n${verses.get(k)}`);
  for (const [k, t] of verses) verses.set(k, AW_TERMS.reduce((x, [re, to]) => x.replace(re, to), t));
  await dumps("awakening", verses, pageOf, AWAKENING_ODD);
  if (unread(AWAKENING_READ)) return console.log("awakening: not read yet, dump only");
  applyRead("awakening", AWAKENING_READ, verses);
  // the paragraphs, as the readers found them: each verse a list of the paragraphs it becomes
  const parts = new Map([...verses].map(([k, t]) => [k, [t]]));
  const next = (k: string) => {
    const [c, v] = k.split(":").map(Number);
    return `${c}:${v + 1}`;
  };
  for (const [op, ref, at] of AW_STRUCTURE) {
    const ps = parts.get(ref);
    if (!ps?.length) throw new Error(`awakening: structure: no verse ${ref}`);
    if (op === "split") {
      const last = ps.pop()!;
      const i = last.indexOf(at!);
      if (i <= 0 || last.indexOf(at!, i + 1) >= 0) throw new Error(`awakening: structure: "${at}" not once in ${ref}`);
      ps.push(last.slice(0, i).trimEnd(), last.slice(i));
    } else if (op === "delete") parts.set(ref, []);
    else {
      const nx = parts.get(next(ref));
      if (!nx?.length || ps.length !== 1) throw new Error(`awakening: structure: cannot join ${ref}`);
      nx[0] = `${ps[0]}${op === "head" ? "\n\n" : " "}${nx[0]}`;
      parts.set(ref, []);
    }
  }
  verses.clear();
  const count = new Map<number, number>();
  for (const [k, ps] of parts)
    for (const t of ps) {
      const c = +k.split(":")[0];
      count.set(c, (count.get(c) ?? 0) + 1);
      verses.set(`${c}:${count.get(c)}`, t);
    }
  await resetVersion("awakening-of-faith", "suzuki-awakening");
  /** Chapter notes: Suzuki's period wording. */
  const NOTES: Record<number, string> = {
    5: "Suzuki (1900) renders the Chinese hsin (xin: mind, heart) as \"soul\", as in \"The Soul as Suchness\". His own note says he does not mean it in a dualistic sense: \"soul\" stands for the absolute aspect of suchness and \"mind\" for its relative aspect. Later translators write \"mind\" throughout.",
    4: "Suzuki (1900) renders the Chinese hsin (xin: mind, heart) as \"soul\". His own note says he does not mean it in a dualistic sense: \"soul\" stands for the absolute aspect of suchness and \"mind\" for its relative aspect. Later translators write \"mind\" throughout.",
  };
  const chapters: Chapter[] = AW_CHAPTERS.map(([, , title], c) => ({
    title,
    ...(NOTES[c + 1] ? { note: NOTES[c + 1] } : {}),
    verses: [...verses].filter(([k]) => k.startsWith(`${c + 1}:`)).map(([k, t]) => ({ v: k.split(":")[1], t })),
  }));
  await writeBook("awakening-of-faith", "suzuki-awakening", "awakening-of-faith", chapters, AW_CHAPTERS.length, new Set(AWAKENING_ODD.map((k) => `awakening-of-faith ${k}`)));
}

// ───────────────────────────── Yonge, The Works of Philo Judaeus, vol. 1 (1854) ─────────────────────────────

const PHILO_BASE = "worksphilojudaeu01philuoft";
/** Other scans of Bohn's printing (archive.org's OCR of each); the last is the 1890 reprint from the same plates. */
const PHILO_WITS = ["worksofphilojuda01phil", "worksphilojudae02yonggoog", "worksofphilojuda01yonguoft"];
const PHILO_LAYOUT: Layout = { headTop: 240, footSpacing: 47, footGap: 62, noteStart: /^[*†‡tf§|]/ };
/** The treatises and books: their heads' PDF page and top in the base scan; the text begins at the head's section I. */
const PHILO_PARTS: { key: string; pdf: number; top: number }[] = [
  { key: "CR 1", pdf: 14, top: 0 },
  { key: "AL 1", pdf: 65, top: 850 },
  { key: "AL 2", pdf: 93, top: 1180 },
  { key: "AL 3", pdf: 120, top: 950 },
];
/** Where the next treatise (On the Cherubim) begins. */
const PHILO_END = { pdf: 188, top: 980 };
/** Section figures the OCR misread (key → PDF page and the line's first words). */
const PHILO_SECTIONS: [string, number, RegExp][] = [
  ["CR 1:27", 37, /^XXYII\. I have now/],
  ["CR 1:47", 53, /^XL VII\. But the original/],
  ["CR 1:59", 62, /^IjIX\. But its juggleries/],
  ["AL 1:11", 72, /^XL " But a fountain/],
  ["AL 2:1", 93, /^I\. " And the Lord God said/],
  ["AL 2:9", 101, /^JX\. After this preface/],
  ["AL 2:13", 104, /^XIIL " And she shall/],
  ["AL 2:16", 108, /^XVI \. This is the most/],
  // (the print's own figures: "VI." for IV, "XV." for XIV, and Arabic 16 and 17; PHILO_NOTES)
  ["AL 3:4", 123, /^VI\. Be thou therefore/],
  ["AL 3:14", 131, /^XV\. On which account in another/],
  ["AL 3:15", 132, /^XV\. " For the hands/],
  ["AL 3:16", 133, /^1[06G]\. " ?And the Lord God called/],
  ["AL 3:17", 133, /^17\. And the expression/],
  ["AL 3:33", 147, /^XXXUI\. There is also/],
  ["AL 3:41", 152, /^XLI On which account/],
  ["AL 3:48", 157, /^XLVIIT\. So, also, now/],
];
/** Chapter notes: where the print's section figures are not I, II, III ... */
const PHILO_NOTES: Record<string, string> = {
  "AL 3": "Yonge's section figures here are as the 1854 print sets them, with three slips: it numbers section IV as VI and section XIV as XV, and sets sections 16 and 17 in Arabic figures. The verse numbers here count the sections in order.",
};
const PHILO_READ = String.raw`
# What the vote left in doubt (philo-doubts.txt), the gaps and the hard checks, every Greek word and every non-word,
# read on the page images of worksphilojudaeu01philuoft.
# Philo (Yonge 1854) gap-9 proofread: CR 1:1-61, AL 1-3. Every row below was settled on the page images img-ph/pNNNN.png.
# Kept as printed (misprints / odd forms in the type itself):
# CR 1:2 pdf 16: kept as printed: superintendant
# CR 1:15 pdf 25: kept as printed: seeems (base had silently corrected it to "seems"; restored)
# CR 1:17 pdf 27: kept as printed: well-ordered-revolutions
# CR 1:23 pdf 33: kept as printed: intellible (intelli-/ble)
# CR 1:28 pdf 38: kept as printed: fiue
# CR 1:34 pdf 42: kept as printed: "external senses. it displays" (full stop before lower case; restored)
# CR 1:34 pdf 43: kept as printed: "four, in in which" (repeated across the line end)
# CR 1:35 pdf 43: kept as printed: pnberty (restored)
# CR 1:36 pdf 45: kept as printed: "doubles the the third" (repeated across the line end)
# CR 1:37 pdf 45-46: kept as printed: arithmetrical ("arith-" at the foot of p45 + "metrical" at the head of p46)
# CR 1:41 pdf 49: "seventh" (the h has lost its ascender, in both scans: damaged type, read as intended); "front and the the other"; "aspirated sound. the fifth" (stop restored)
# CR 1:42 pdf 49: kept as printed: conversaut (restored); "vowels are. correctly"
# CR 1:42 pdf 50: "septem" (the italic e has lost its bar, in both scans: damaged type, read as intended; Yonge's footnote on the page prints "septem")
# AL 1:9 pdf 70: kept as printed: brillant
# AL 1:10 pdf 72: kept as printed: "by the the external senses"; "external senses But" (no stop)
# AL 1:18 pdf 80: kept as printed: bnt
# AL 1:23 pdf 84: kept as printed: "When the the three parts"; "injustice For" (no stop)
# AL 1:27 pdf 87: kept as printed: encompasing
# AL 2:12 pdf 103: kept as printed: "why Adam adde word" (p103 ends "adde", p104 begins "word")
# AL 3:10 pdf 129: kept as printed: streched
# AL 3:13 pdf 131: kept as printed: snrrounded (and "might be", not the OCR's "might he")
# AL 3:21 pdf 138: kept as printed: "not a a peculiar property"
# AL 3:27 pdf 142: kept as printed: lore ("unspeakable lore of knowledge")
# AL 3:33 pdf 147: kept as printed: "Thou shall make"
# AL 3:34 pdf 148: kept as printed: "and the the other"
# AL 3:46 pdf 155: kept as printed: accommodotion
# AL 3:46 pdf 156: "holy" (the y has lost its tail, in both scans: damaged type, read as intended)
# AL 3:48 pdf 157: kept as printed: nncleanliness
# AL 3:55 pdf 162: kept as printed: "for it it is nourished"
# AL 3:62 pdf 167: kept as printed: "the word ot God"
# AL 3:75 pdf 177: kept as printed: perceptionof
# AL 3:80/82 pdf 180/182: kept as printed: Arnon (the vote had made it "Amon"; restored)
# AL 3:83 pdf 182: kept as printed: Debon (the vote had made it "Dibon"; restored)
# AL 3:85 pdf 184, AL 3:84 pdf 183: kept as printed: Pentephoë (with diaeresis)
# AL 3:87 pdf 185: kept as printed: sister-like (the vote had dropped "-like")
# Slips (word broken at a line end with no hyphen, or split by a space; joined):
# CR 1:14 pdf 25: slip: chario/teer -> charioteer
# AL 1:9 pdf 70: slip: sen/sation -> sensation
# AL 1:13 pdf 74: slip: mys/tery -> mystery
# AL 1:23 pdf 84: slip: cha/rioteer -> charioteer
# AL 2:6 pdf 97: slip: mor/tal -> mortal
# AL 3:58 pdf 164: slip: "ci ted" (space inside the word) -> cited
# AL 3:64 pdf 168: slip: com/panion -> companion
# AL 3:74 pdf 176: slip: sur/rendering -> surrendering
# AL 3:75 pdf 177: slip: per/verted -> perverted
# CR 1:2 pdf 15: tight spacing "ButMoses" read as two words
# Broken type read as the intended letter:
# CR 1:1 pdf 15: "things oı colossal": damaged f read as "of"
# CR 1:23 pdf 33: "guide oı wisdom": damaged f read as "of"
# AL 3:8 pdf 126: "Just as Abraham" (OCR "us")
# AL 3:21 pdf 138: "times ana under": damaged d at the line end read as "and"
# AL 3:35 pdf 149: "land mark,'" : the second stroke of the closing double quote is broken; read as ,"
# Greek written in Greek letters without accents/breathings: CR 1:42 σεμνος, σεβασμος; CR 1:45 μητηρ, (γη or δη); AL 1:21 ευθυνοντες; AL 1:26 εξομολογησεως, εκτος; AL 2:6 τι, δια τι (six places); AL 2:26 ιππευς, αναβατης; AL 3:17 που; AL 3:89 τριβολια
# Removed as not body text: footnote figures/marks (* † ‡ § || ¶ read as f t J } { $ + etc.), footnote reference lines that had leaked into verses (AL 2:8, 3:1, 3:8, 3:10, 3:24, 3:59, 3:60, 3:75, 3:89), the footnote and sum in CR 1:32, "By addition, that is" (footnote) in CR 1:15, running heads (CR 1:37 "THE WORLD.", AL 3:51 "SACRED LAWS.", AL 3:73 "THE SACRED LAWS."), and section numerals of the next section left at verse ends (CR 1:57 LVI1I., AL 1:20 XXI,, AL 3:15 6., AL 3:16 17., AL 3:40 XLI, AL 3:46 XL)
# Vocatives: the print has "O" in AL 1:15 (x2), 2:13, 2:26, 3:4, 3:7, 3:8, 3:9, 3:11, 3:14, 3:15, 3:17, 3:23 (x2), 3:39, 3:57, 3:77, 3:82; the OCR had dropped every one (restored)
# ODD AL 3:6: the print closes "...ignorance and inexperience." with no opening mark after "world?" (p125)
# ODD AL 3:8: the print opens "that he would take nothing..." and then nests "the action of his soul," inside it without closing the outer quotation (p126)
# ODD AL 3:26: the print closes "...no other besides him." with no opening mark (p142)
# ODD AL 3:63: the print opens "O my friend, know thou... fill me with it." and never closes it (p168)
# ODD AL 3:77: the print nests "Shall a son be born..." inside "And Abraham fell upon his face..." and closes only once (p178)
# Gaps (philo-gaps.txt, 19 rows): all footnotes, running heads or front matter (title page, introduction); no body text was lost.
# Paragraphing CR 1:1-10: every printed indent on pp.14-22 matched against the text; 0 wrong breaks found (8 breaks inside sections, all correct; the 10 section starts I-X also match). Elsewhere extra breaks from footnote leaks and page ends were removed (CR 1:15, 1:35, AL 1:13, 2:15, 3:59, 3:75, 3:83) and breaks the base lost were restored (AL 1:13, 3:1, 3:57, 3:70, 3:71).
# Verse lines: CR 1:35 (Solon, 20 lines) read line by line on p44: all match after "th'earliest" restored; AL 1:3 (3 lines, p67) match; AL 3:71 (Euripides, 6 lines, p174) was run together in the base: now set as 6 lines.
# Doubts: 255 body rows (+14 on the title page, outside the text): about 153 were the OCR's own and needed no change; the rest are covered by the rows below.
# Unsettled: AL 2:8 pdf 101 "girded. and" looks like a stop (probably a damaged comma), left as a comma; AL 3:46 pdf 156 "for this reason, because": comma or stop can't be told apart at this scan size, left as is.
CR 1:1|things oi colossal|things of colossal
CR 1:2|ButMoses,|But Moses,
CR 1:4|impossible; i for|impossible; for
CR 1:4|embraces tnat beautiful|embraces that beautiful
CR 1:4|as a God mus do,|as a God must do,
CR 1:5|own excellentnature,|own excellent nature,
CR 1:9|place houndaries in|place boundaries in
CR 1:10|very naturally contiasting that|very naturally contrasting that
CR 1:10|visible.things|visible things
CR 1:14|not yet bom,|not yet born,
CR 1:14|as a chario tear holding|as a charioteer holding
CR 1:15|as it seems, is in potentiality|as it seeems, is in potentiality
CR 1:15|that in fours, and in\n\nBy addition, that is\n\nfifths, and|that in fours, and in fifths, and
CR 1:21|if T may so|if I may so
CR 1:22|among the Jimbs and|among the limbs and
CR 1:23|the guide Oi wisdom|the guide of wisdom
CR 1:29|are placed their backs|are placed at their backs
CR 1:29|that is the stem are|that is the stern are
CR 1:30|or any Other proportion|or any other proportion
CR 1:31|is contained m the number ten|is contained in the number ten
CR 1:32|according to This discussion about numbers is not very intelligible; but here Philo is probably referring to the problem of Euclid on the subject of the square of the hypothenuse. Thus, if and represent the sides containing the angle, and the side subtending it, we get 3x3= 5x5=25. 4x4=l()\n\n25.\n\nto the number three.|according to the number three.
CR 1:34|by the external senses, it displays|by the external senses. it displays
CR 1:35|age of puberty: at the end|age of pnberty: at the end
CR 1:35|enfeeble\n\nthem all.\n\nAnd Solon|enfeeble them all.\n\nAnd Solon
CR 1:35|from earliest breath|from th'earliest breath
CR 1:37|proportions of THE WORLD. metrical proportion|proportions of arithmetrical proportion
CR 1:38|or the contrary our sensation|or the contrary; our sensation
CR 1:40|into themouth do|into the mouth do
CR 1:41|the aspirated sound, the fifth|the aspirated sound. the fifth
CR 1:42|which are conversant about music|which are conversaut about music
CR 1:42|calling it septem, as derived from 0-t», venerable|calling it septem, as derived from σεμνος, venerable
CR 1:42|from sejSaa-fjhg, veneration|from σεβασμος, veneration
CR 1:45|mother (,arjTri), and earth M or dr,).|mother (μητηρ), and earth (γη or δη).
CR 1:57|kindred to all animals. LVI1I.|kindred to all animals.
CR 1:58|proper to be,eaten,|proper to be eaten,
CR 1:58|given esnecial praise|given especial praise
CR 1:59|employing them as its, easily|employing them as baits, easily
AL 1:6|had made." t Now,|had made." Now,
AL 1:7|begun to make." Andtliisis the reason|begun to make." And this is the reason
AL 1:8|when they were created. This is perfect|when they were created." This is perfect
AL 1:8|adds the words," when they were created, "not defining|adds the words, "when they were created," not defining
AL 1:9|idea of sen sation to two|idea of sensation to two
AL 1:10|sensation to wVn'-b he gave|sensation to which he gave
AL 1:13|first question wo must|first question we must
AL 1:13|more secret mys tery of nature|more secret mystery of nature
AL 1:13|"the god of Pharaoh." For of all|"the god of Pharaoh."\n\nFor of all
AL 1:13|do nevertheless\n\nemit a|do nevertheless emit a
AL 1:14|whom he had formed: for he called|whom he had formed:" for he called
AL 1:15|but if, mind, you fix|but if, O mind, you fix
AL 1:15|these laws, soul! you|these laws, O soul! you
AL 1:16|to guard it." f Must|to guard it." Must
AL 1:16|for the present only Who, then,|for the present only. Who, then,
AL 1:19|what is to be distributed. "|what is to be distributed.
AL 1:20|' "The name of one river|"The name of one river
AL 1:20|and the emerald. XXI,|and the emerald.
AL 1:21|tongue is ihSuvovn:, (directors).|tongue is ευθυνοντες, (directors).
AL 1:21|the most tameable of beasts|the most untameable of beasts
AL 1:23|disregard the cha rioteer,|disregard the charioteer,
AL 1:24|at all times in travail When|at all times in travail. When
AL 1:26|the sapphire.":}: And|the sapphire." And
AL 1:26|confession {sofjoXoy/ja-icog) shows|confession (εξομολογησεως) shows
AL 1:26|external to (Jxtoj) himself|external to (εκτος) himself
AL 1:31|freely eat." f He exhorts|freely eat." He exhorts
AL 1:32|not Thou shalt die. "We must|not "Thou shalt die." We must
AL 1:32|for he says, We are living according to the death of those men; and we have died according to their life. "As if he had said,|for he says, "We are living according to the death of those men; and we have died according to their life." As if he had said,
AL 2:4|in the sensations.... But|in the sensations. . . . But
AL 2:4|"And besides he made..." and|"And besides he made . . ." and
AL 2:4|"And God said. Let the earth|"And God said, Let the earth
AL 2:6|the expression ri instead of bia ri; (why?) as when we say, why (n) have you washed yourself? why (ri) are you walking? why (ri) are you conversing? for in all these cases ri is used instead of dia, ri; when|the expression τι instead of δια τι; (why?) as when we say, why (τι) have you washed yourself? why (τι) are you walking? why (τι) are you conversing? for in all these cases τι is used instead of δια τι; when
AL 2:6|had said hia ri (why), instead of ri (what)|had said δια τι (why), instead of τι (what)
AL 2:6|the mor tal race|the mortal race
AL 2:8|he bids him to\n\nDeuteronomy xxiii. 3.\n\nbear it upon|he bids him to bear it upon
AL 2:9|to smite them." Foihe does|to smite them." For he does
AL 2:10|spoils of the captivity" t What|spoils of the captivity." What
AL 2:13|equivalent to saying. On this|equivalent to saying, On this
AL 2:13|I shall die.'" And he replied: "Because, mistaken woman|I shall die." And he replied: "Because, O mistaken woman
AL 2:13|But Rachel was barren." f But|But Rachel was barren." But
AL 2:13|of her who is hated. For the productions|of her who is hated." For the productions
AL 2:14|is his inheritance." f And,|is his inheritance." And,
AL 2:14|Do you not see that he bids him|Do you not see that "he bids him
AL 2:14|for the scape-goat. "For the sufferings|for the scape-goat." For the sufferings
AL 2:15|God had made:" §—the mind|God had made:"—the mind
AL 2:15|tabernacle of testimony.¦¦ And this|tabernacle of testimony. And this
AL 2:15|reaching to the feet; but having|reaching to the feet;" but having
AL 2:15|Nadab and Abihu,f who came|Nadab and Abihu, who came
AL 2:15|which overshadow\n\nthe rational part.\n\nAbraham|which overshadow the rational part.\n\nAbraham
AL 2:15|from thy kindred;" 'J and as|from thy kindred;" and as
AL 2:15|down into Egypt,§ that|down into Egypt, that
AL 2:16|when he drank wine.f But|when he drank wine. But
AL 2:16|or one's husband, while|or one's husband," while
AL 2:16|for then also" the master of all things "will purify it|for then also "the master of all things" will purify it
AL 2:16|for" whatever, "says he," she has vowed against her own soul shall abide to her, "and very|for "whatever," says he, "she has vowed against her own soul shall abide to her," and very
AL 2:19|children of Israel died. For in real|children of Israel died." For in real
AL 2:19|confesses its sin,' for the Israelites, coming to Moses, say," We have sinned|confesses its sin, for the Israelites, coming to Moses, say, "We have sinned
AL 2:19|the serpents from us. "It is well put|the serpents from us." It is well put
AL 2:22|by you—what shall say to them?|by you—what shall I say to them?
AL 2:24|salvation of the Lord." + The fifth|salvation of the Lord." The fifth
AL 2:26|the horseman Qt-tivs), and the other the rider (amlSdrrn).|the horseman (ιππευς), and the other the rider (αναβατης).
AL 2:26|to leap with them among which|to leap with them:" among which
AL 2:26|and the acris.J and in|and the acris, and in
AL 2:26|Fight thou then, my mind,|Fight thou then, O my mind,
AL 3:1|and a rude man." t For it|and a rude man." For it
AL 3:1|who is full of wis-\n\nGenesis viii. 8. Genesis xxv. 27.\n\ndom, is both|who is full of wisdom, is both
AL 3:1|also "the mid wives,|also "the midwives,
AL 3:1|made themselves houses." For they,|made themselves houses."\n\nFor they,
AL 3:2|anywhere but he." t And in|anywhere but he." And in
AL 3:2|things; for i stance, let|things; for instance, let
AL 3:2|"they hid themselves V" The bad|"they hid themselves?" The bad
AL 3:3|with the impious," J him who|with the impious," him who
AL 3:4|Be thou therefore my soul|Be thou therefore O my soul
AL 3:4|in the land of jMidian" t that is|in the land of Midian" that is
AL 3:4|children of Israel cautious," } "but not bold|children of Israel cautious," but not bold
AL 3:6|seeking the things that are the earth|seeking the things that are on the earth
AL 3:6|ignorance and inexperience. "On which account he adds," You have stripped me, "that is to say|ignorance and inexperience." On which account he adds, "You have stripped me," that is to say
AL 3:7|we are fleeing, Laban, thou|we are fleeing, O Laban, thou
AL 3:8|which was in Shechem.'"  "!' These are|which was in Shechem." These are
AL 3:8|Just us Abraham|Just as Abraham
AL 3:8|in exchange for men," that he would|in exchange for men, "that he would
AL 3:8|most high God;¦ "for that|most high God; "for that
AL 3:8|for wealthy virtue.\n\nLeviticus xix. 4. Genesis xxxv. 4. Genesis xiv. 21.\n\nThe passions|for wealthy virtue.\n\nThe passions
AL 3:8|which I am doing Well done, Saviour,|which I am doing?" Well done, O Saviour,
AL 3:9|of the garden;" J that is|of the garden;" that is
AL 3:9|dost thou not see, soul, the|dost thou not see, O soul, the
AL 3:10|him who is smitten.\n\nExodus xxiL 2.\n\nBut as a man|him who is smitten.\n\nBut as a man
AL 3:11|For why, mind, do you|For why, O mind, do you
AL 3:13|count the stars," t which|count the stars," which
AL 3:13|which might he surrounded by|which might be snrrounded by
AL 3:14|"Come forth, Isaac,|"Come forth, O Isaac,
AL 3:14|my hands," $ and I will|my hands," and I will
AL 3:15|up to Ur,t that is|up to Ur, that is
AL 3:15|tabernacle of testimony that is to say|tabernacle of testimony;" that is to say
AL 3:15|if you seek God, my mind,|if you seek God, O my mind,
AL 3:15|all the most excellent. 6.|all the most excellent.
AL 3:16|the external senses. 17.|the external senses.
AL 3:17|the particle tou "where."|the particle που "where."
AL 3:17|Where hast thou been, soul?|Where hast thou been, O soul?
AL 3:18|it is out of une and|it is out of tune and
AL 3:21|shall be heard," f and that|shall be heard," and that
AL 3:21|deceived me," { did he|deceived me," did he
AL 3:21|at different times ana under|at different times and under
AL 3:22|not visible,to all men|not visible to all men
AL 3:23|When, then, Soul! shall|When, then, O Soul! shall
AL 3:23|if you consider, good friend,|if you consider, O good friend,
AL 3:24|we may most correctly\n\nGenesis vi. 8.\n\nmake answer,|we may most correctly make answer,
AL 3:25|out of Egypt," f that is|out of Egypt," that is
AL 3:26|no other besides hira. "f But he|no other besides him." But he
AL 3:27|should give him?J And that|should give him? And that
AL 3:27|"Lofty Father;" § a title|"Lofty Father;" a title
AL 3:30|greater than he." t What,|greater than he." What,
AL 3:30|who is bom of forgetfulness|who is born of forgetfulness
AL 3:33|conversed with him," t and he|conversed with him," and he
AL 3:33|but not clearly.§ But with|but not clearly. But with
AL 3:35|the tree of death," Cursed indeed is he who causeth the blind man to wander in the road. "This also|the tree of death, "Cursed indeed is he who causeth the blind man to wander in the road." This also
AL 3:35|neighbour's land mark,' for God|neighbour's land mark," for God
AL 3:36|good for evil? On this account|good for evil." On this account
AL 3:36|against it," Thou shalt be cursed "says God," above all creatures. "Therefore,|against it, "Thou shalt be cursed" says God, "above all creatures." Therefore,
AL 3:39|ever inquire, my mind, what|ever inquire, O my mind, what
AL 3:40|they are. XLI|they are.
AL 3:46|and restiflf horse|and restiff horse
AL 3:46|his benefactor. XL|his benefactor.
AL 3:48|burnt offering." t Speaking|burnt offering." Speaking
AL 3:48|"For forty-eiglit years|"For forty-eight years
AL 3:48|did not drink water,' because|did not drink water," because
AL 3:48|his bowels and his feet,'!' and not|his bowels and his feet," and not
AL 3:49|his feet with water,"]; without|his feet with water," without
AL 3:49|"they do wash;" § speaking|"they do wash;" speaking
AL 3:50|but he washes it.f Why so?|but he washes it. Why so?
AL 3:51|for the SACRED LAWS. appetites|for the appetites
AL 3:52|outside of 'the camp;"|outside of the camp;"
AL 3:53|"with the peg." f That is|"with the peg." That is
AL 3:53|what is indecorous," J speaking|what is indecorous," speaking
AL 3:55|a living soul." t It is|a living soul." It is
AL 3:56|earthly but hea-verily the Holy|earthly but heavenly the Holy
AL 3:56|great sorrow,t for he|great sorrow, for he
AL 3:57|Collect therefore, my soul,|Collect therefore, O my soul,
AL 3:57|number of his house.' And in|number of his house." And in
AL 3:57|of his house." And in the case|of his house."\n\nAnd in the case
AL 3:58|I have ci ted above|I have cited above
AL 3:59|small as coriander seed,} and white|small as coriander seed, and white
AL 3:59|it was, and Exodus xii. 4. Exodus xvi. 4. Numbers xi. 7. Moses said|it was, and Moses said
AL 3:59|hath commanded\n\nyou. "\n\nYou see|hath commanded you."\n\nYou see
AL 3:60|Therefore the Exodus xvi. 13. Exodus vi. IG.+ Exodus xvi. 16. souls inquire|Therefore the souls inquire
AL 3:61|doth man live." f Now this|doth man live." Now this
AL 3:62|Isaac were wellpleased;|Isaac were well-pleased;
AL 3:63|in that land, for," hasten ye, "said Joseph," and go up to my father, and say unto him. Thus says Joseph, "and so on, and presently he adds," Come down unto me, and do not tarry, come with all thou hast, and I will feed thee in that land; for still the famine lasts for five years. "Jacob, therefore, speaks as he does reproving and at the same time instructing this imaginary wise man, and he says to him," O my friend,|in that land," for, "hasten ye," said Joseph, "and go up to my father, and say unto him, Thus says Joseph," and so on, and presently he adds, "Come down unto me, and do not tarry, come with all thou hast, and I will feed thee in that land; for still the famine lasts for five years." Jacob, therefore, speaks as he does reproving and at the same time instructing this imaginary wise man, and he says to him, "O my friend,
AL 3:63|but Rachel was barren." f And consider|but Rachel was barren." And consider
AL 3:64|between the woman." J In reality|between the woman." In reality
AL 3:64|a flatterer a com panion|a flatterer a companion
AL 3:66|beginning of nations;" f because|beginning of nations;" because
AL 3:67|his heel,";}; is, as|his heel," is, as
AL 3:70|"My birthright and my blessing. For these are the words of men who have fallen into immoderate ignorance, since it belongs to God alone to say," Mine; "for to him alone do all things properly belong. And to this he will himself bear witness when he says," My gifts, my offerings, my first fruits. "¦ You must|"My birthright and my blessing." For these are the words of men who have fallen into immoderate ignorance, since it belongs to God alone to say, "Mine;" for to him alone do all things properly belong. And to this he will himself bear witness when he says, "My gifts, my offerings, my first fruits."\n\nYou must
AL 3:70|given to him by God:" but sends back the horses of the king of Sodom "§ as the wages|given to him by God: "but sends back the horses of the king of Sodom" as the wages
AL 3:70|as he who says," I have loved my master, and my wife, and my children; I will not depart and be free. "He does well in confessing that slavery is proper for him; for can he be any thing but a slave who says," Mine is mind,|as he who says, "I have loved my master, and my wife, and my children; I will not depart and be free." He does well in confessing that slavery is proper for him; for can he be any thing but a slave who says, "Mine is mind,
AL 3:70|both the mind and the outward senses? "But it is not sufficient ibr such|both the mind and the outward senses?" But it is not sufficient for such
AL 3:71|in this manner:—"Now scorch and burn my flesh, and fill yourself With ample draughts of my life's purpled blood;\n\nFor sooner shall the stars' bright orbs descend\nBeneath the darkened earth, the earth uprise\nAbove the sky, and all things be confounded,\n\nThan you shall wrench one flattering word from me. "|in this manner:—\n\n"Now scorch and burn my flesh, and fill yourself\nWith ample draughts of my life's purpled blood;\nFor sooner shall the stars' bright orbs descend\nBeneath the darkened earth, the earth uprise\nAbove the sky, and all things be confounded,\nThan you shall wrench one flattering word from me."
AL 3:72|on the shore of the sea.¦ He says this|on the shore of the sea." He says this
AL 3:72|the mere -words of God|the mere words of God
AL 3:73|possibility of THE SACRED LAWS. mistake.|possibility of mistake.
AL 3:74|"Because thou hast done this thing, is a symbol|"Because thou hast done this thing," is a symbol
AL 3:74|prosperity, sur rendering it|prosperity, surrendering it
AL 3:74|a good one," In blessing I will bless thee. "For some|a good one, "In blessing I will bless thee." For some
AL 3:75|for the unfortunate\n\nDeuteronomy vi. 13. Genesis xxii. 16.\n\nexternal sense|for the unfortunate external sense
AL 3:75|again be per verted,|again be perverted,
AL 3:75|had been condemned\n\nby God.|had been condemned by God.
AL 3:77|Open your ears, therefore, ye initiated|Open your ears, therefore, O ye initiated
AL 3:77|a son from her." t And,|a son from her." And,
AL 3:77|laughed, and said," Shall a son be born to him who is a hundred years old; and shall Sarah, who is ninety years old, have a son? "Abraham,|laughed, and said, "Shall a son be born to him who is a hundred years old; and shall Sarah, who is ninety years old, have a son?" Abraham,
AL 3:77|speaking thus," And it had ceased to be with Sarah after the manner of women, and she laughed in her mind and said, such happiness has never yet happened to me to this time, and my lord, "that is to say, the divine Lord," is older than I; "in whose power|speaking thus, "And it had ceased to be with Sarah after the manner of women, and she laughed in her mind and said, such happiness has never yet happened to me to this time, and my lord," that is to say, the divine Lord, "is older than I;" in whose power
AL 3:78|to thy husband." t There|to thy husband." There
AL 3:80|fires in Moab." f For this|fires in Moab." For this
AL 3:80|high places of Amon. Woe|high places of Arnon. Woe
AL 3:82|the pillars are Amon, which|the pillars are Arnon, which
AL 3:82|"Woe unto thee, city of Moab!"|"Woe unto thee, O city of Moab!"
AL 3:83|as far as Dibon; which|as far as Debon; which
AL 3:83|a great conflagration\n\nto have an effect upon it.|a great conflagration to have an effect upon it.
AL 3:83|without any co-operation\n\nor agency|without any co-operation or agency
AL 3:84|One of these women is Pentephoe,|One of these women is Pentephoë,
AL 3:85|nor of Pentephoe, but|nor of Pentephoë, but
AL 3:87|two kindred and sister virtues.|two kindred and sister-like virtues.
AL 3:87|to the midwives," f because they disregarded the commands of the wasteful Pharaoh, saving the male children of the soul alive, "which he wished to destroy, being a lover of the female offspring alone, and rejecting all knowledge of the Cause of all things, and saying," I know him not. "¦ But we must|to the midwives," because they disregarded the commands of the wasteful Pharaoh, "saving the male children of the soul alive," which he wished to destroy, being a lover of the female offspring alone, and rejecting all knowledge of the Cause of all things, and saying, "I know him not." But we must
AL 3:87|such actions as were good.§ For before|such actions as were good. For before
AL 3:87|out of Agar,¦¦ which name|out of Agar, which name
AL 3:87|obey her voice." IF Let that|obey her voice." Let that
AL 3:88|"Cursed art thou; not, cursed|"Cursed art thou;" not, cursed
AL 3:88|God adds, that" In sorrow thou shalt eat of it. "'" Which is|God adds, that "In sorrow thou shalt eat of it." Which is
AL 3:89|attains to what it\n\nGenesis iii. 17. Exodus xxii. 6.\n\nhas been|attains to what it has been
AL 3:89|thistles (rg//3oX/a), because|thistles (τριβολια), because

# Second look (VA builder, crops at 400-500 dpi): three more vocative "O"s the OCR read as "0" (pdf 93, 152, 171; at
# AL 3:41 it is the letter O); "musiciau" kept as printed (a turned n, pdf 152); "faculties.?" kept as printed (AL
# 3:36, pdf 150: a stop and a question mark).
AL 2:1|Why, prophet|Why, O prophet
AL 3:41|letter E is 0?|letter E is O?
AL 3:41|musician pointing|musiciau poiuting
# The damaged-type rule (VA builder, after review; 500-dpi crops of this scan and of worksofphilojuda01phil in
# data/raw/gap-9/crops/, index.tsv): a letter missing a stroke (a lost ascender, tail, bar or top) is damaged type and
# read as intended, even where both scans show the same damage (the plates are one); a whole letter that is the wrong
# one (a turned n read as u, "musiciau", "poiuting", "pnberty", "snrrounded", "nncleanliness"; "conversaut",
# "accommodotion", "brillant", "bnt") is kept as printed. Marks in one scan only (pdf 49 "affirmed" and "powers", pdf
# 50 "inspiring", pdf 182 "perception": whole in worksofphilojuda01phil) are blemishes of that copy, not of the print.
CR 1:41|the seventn that|the seventh that
# The sweep for misprints the vote made into words (data/raw/gap-9/philo-sweep.tsv: 2,303
# places where one scan or more has a non-word against the text): the 108 where two scans or more have one, minus OCR
# noise and note marks, read as word crops in both scans (crops/sweep-*.png): one misprint the vote had normalised,
# "paiu" (a turned n, AL 3:75, pdf 177). The 2,195 places only one scan supports were not read.
AL 3:75|pressing pain. Now|pressing paiu. Now
AL 3:46|the holv things|the holy things
AL 3:69|took, foolish|took, O foolish
# The fresh check (16 sections, 5,137 words): one paragraph break the base lost (AL 1:10, pdf 72; the print's missing
# stop after "senses" is kept); a speck between "is" and "virtuous" (AL 3:22, pdf 139) left out, like the one at AL 3:52.
AL 1:10|external senses But when Moses|external senses\n\nBut when Moses
AL 3:22|what is 'virtuous|what is virtuous
`;
/** Verses whose double quotation marks the print leaves unbalanced (see the ODD notes above). */
const PHILO_ODD = ["AL 3:6", "AL 3:8", "AL 3:26", "AL 3:63", "AL 3:77"];

function philoLines(pages: PLine[][]) {
  const out: TLine[] = [];
  const notes: string[] = [];
  const log: string[] = [];
  let part = -1;
  let sec = 0;
  let mode: "out" | "head" | "text" = "out";
  let poem = false;
  const num = (s: string) => s.replace(/[l1|]/g, "I").replace(/[,]$/, ".");
  for (let p = PHILO_PARTS[0].pdf; p <= PHILO_END.pdf; p++) {
    const { lines, notes: ns } = pageBody(pages[p], PHILO_LAYOUT);
    if (mode !== "out" || p === PHILO_PARTS[0].pdf) for (const l of ns) notes.push(`pdf ${p}\t${l.t}`);
    for (const l of lines) {
      if (p === PHILO_END.pdf && l.top >= PHILO_END.top) {
        mode = "out";
        break;
      }
      const nx = PHILO_PARTS.findIndex((x, i) => i === part + 1 && x.pdf === p && l.top >= x.top);
      if (nx >= 0) {
        part = nx;
        sec = 0;
        mode = "head";
      }
      if (mode === "out" || part < 0) continue;
      const t = l.t.trim();
      // (a speck or a quotation mark the OCR read before the figure: "■ XIV.")
      const m = /^(?:["'■•*.,]\s*){0,3}([IVXLCl1|]{1,8}[.,])\s+(.*)$/.exec(t);
      const forced = PHILO_SECTIONS.find(([, pg, re]) => pg === p && re.test(t));
      const val = m ? fromRoman(num(m[1]).replace(/\.$/, "")) : 0;
      const isNext = forced ? true : m !== null && val > sec && val <= sec + 3 && (l.indent > 15 || sec === 0);
      if (mode === "head") {
        if (!isNext || sec !== 0) {
          out.push({ ...l, t, key: HEAD, join: "head" });
          continue;
        }
        mode = "text";
      }
      const key = (s: number) => `${PHILO_PARTS[part].key}:${s}`;
      if (isNext) {
        const was = sec;
        sec = forced ? +forced[0].split(":")[1] : val;
        if (sec !== was + 1) log.push(`philo: ${key(sec)}: section ${ROMAN(was + 1)} not found before it (pdf ${p})`);
        poem = false;
        out.push({ ...l, t: forced ? t.replace(/^(?:XL VII\.|XVI \.|\S+)\s+/, "") : m![2], key: key(sec), join: "para" });
        continue;
      }
      if (m && /^[IVXLC]+\.$/.test(num(m[1])) && l.indent > 15) log.push(`philo: ${key(sec)}: a figure not taken as the next section (pdf ${p}): ${t.slice(0, 60)}`);
      // a quoted poem: short lines set in far from the margin, each a line (a long line far in is the OCR's misplaced box)
      if (l.indent > 120 && t.length < 48) {
        out.push({ ...l, t, key: key(sec), join: poem ? "line" : "para" });
        poem = true;
        continue;
      }
      const prev = out.at(-1);
      // a paragraph: set in from the margin (about 55), after a line that ends a sentence; set in much further, only
      // where the OCR began a paragraph too (a word box the OCR misplaced moves a line's start)
      const para = poem || (/[.:;!?"')\]]$/.test(prev?.t ?? ".") && ((l.indent > 30 && l.indent < 110) || (l.indent >= 110 && l.pstart)));
      poem = false;
      out.push({ ...l, t, key: key(sec), join: para ? "para" : "run" });
    }
  }
  return { lines: out, notes, log };
}

/** A footnote mark glued to a word ("philosophy,*", "seven*", "completed."*"): taken off, in base and witnesses alike. */
const philoWord = (w: string) => w.replace(/([A-Za-z.,;:!?'"\])])[*†‡]+(?=[.,;:!?'")\]]*$)/, "$1");

async function philo() {
  const pages = djvuLinesP(await iaXml(PHILO_BASE));
  const { lines, notes, log } = philoLines(pages);
  for (const x of log) console.log(x);
  await writeFile(rawPath("philo-notes-cut.txt"), notes.join("\n") + "\n");
  const keys = [...new Set(lines.map((l) => l.key))];
  for (const part of PHILO_PARTS) {
    const ns = keys.filter((k) => k.startsWith(`${part.key}:`)).map((k) => +k.split(":")[1]);
    console.log(`philo: ${part.key}: ${ns.length} sections${ns.some((n, i) => n !== i + 1) ? ` (${ns.join(",")})` : ""}`);
  }
  // (lone note marks; section figures, which the base has taken off already; page figures)
  // (the dagger and double dagger are often read "f", "t", "J" or "|")
  const drop = (w: string) => /^[*†‡ftJ|§]{1,3}$/.test(w) || /^[IVXLC]{1,8}\.$/.test(w) || /^\d{1,3}$/.test(w);
  const { verses, pageOf } = await vote("philo", lines, PHILO_WITS, philoWord, drop);
  await dumps("philo", verses, pageOf, PHILO_ODD);
  if (unread(PHILO_READ)) return console.log("philo: not read yet, dump only");
  applyRead("philo", PHILO_READ, verses);
  await resetVersion("philo", "yonge-philo");
  const chapter = (pre: string, title: string): Chapter => ({ title, ...(PHILO_NOTES[pre] ? { note: PHILO_NOTES[pre] } : {}), verses: [...verses].filter(([k]) => k.startsWith(`${pre}:`)).map(([k, t]) => ({ v: k.split(":")[1], t })) });
  const odd = (book: string, pre: string) => new Set(PHILO_ODD.filter((k) => k.startsWith(pre)).map((k) => `${book} ${k.slice(pre.length + 1)}`));
  let total = await writeBook("philo", "yonge-philo", "on-the-creation", [chapter("CR 1", "On the Account of the Creation of the World, as Given by Moses")], 1, odd("on-the-creation", "CR"));
  total += await writeBook(
    "philo",
    "yonge-philo",
    "allegories-of-the-sacred-laws",
    [chapter("AL 1", "The First Book"), chapter("AL 2", "The Second Book"), chapter("AL 3", "The Third Book")],
    3,
    odd("allegories-of-the-sacred-laws", "AL"),
  );
  console.log(`philo: ${total} words in all`);
}

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = {
  awakening,
  philo,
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
