/**
 * Gap list, batch 12 (docs/missing-texts-gap-list.md, rows 15-16): Tibetan Buddhism and the Pure Land and Heart sutras.
 *
 *   npx tsx scripts/import-gap-12.ts                 (all)
 *   npx tsx scripts/import-gap-12.ts bardo           (some)
 *
 *   bardo     The Tibetan Book of the Dead (Bardo Thödol), Lama Kazi Dawa-Samdup's English rendering, edited by
 *             W. Y. Evans-Wentz (Oxford University Press, 1927; public domain in the United States). Only the
 *             translated text: Book I (the Chikhai and Chönyid Bardo), Book II (the Sidpa Bardo) and the Appendix of
 *             prayers and the colophon (pp. 85-209 of the first printing). Evans-Wentz's preface, foreword,
 *             introduction, epigraphs, plates, footnotes and addenda are left out; his bracketed words and his
 *             bracketed notes inside the text are kept, as printed. Chapters by the text's own heads (the days of the
 *             Chönyid Bardo, the sections of the Sidpa Bardo, the five pieces of the Appendix); verse = paragraph
 *             (a prayer or stanza: one verse, its lines kept). The heads stand at the head of the paragraph under
 *             them, as printed (the book heads "[BOOK I]", "[BOOK II]" and "[THE APPENDIX]" are the books' names).
 *             Base: Wikisource's transcription of the 1927 printing (Page:The Tibetan Book of the Dead (1927).djvu,
 *             footnotes left out; most of Book I proofread or validated there, most of Book II and the Appendix not),
 *             and, for the 23 pages Wikisource lacks, a transcription of the page images (data/raw/gap-12/bardo-fill/).
 *             Each word settled by a vote of archive.org's OCR of the 1927 scan tibetanbookofdea0000unse_w2j5
 *             (weight 1), Windows' OCR of that scan's page images (1), archive.org's second OCR of the same images
 *             (the-tibetan-book-of-the-dead_202401, 0.25) and the OCR of the 1957 third edition (in.gov.ignca.16167,
 *             0.25); the diacritics, which no OCR reads, are the base's (compared without them). Then every change
 *             and doubt, and every page Wikisource has not proofread, read against the page images (BARDO_READ).
 *
 * Raw downloads: data/raw/gap-12/ (scans/: OCR files and the PDF; ws-bardo/: the Wikisource pages; img-bardo/: page
 * images at 300 dpi; <name>-doubts.txt, -changes.txt, -gaps.txt, -checks.txt, -text.tsv, -pages.txt: what the
 * readers worked from). → data/texts/<work>/<version>/<book>/<n>.json
 */
import { writeFileSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cached, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { fill, hyphenRule, lineWords, norm, quotes, settle, tokens, type Witness } from "./lib/ocr-settle";

const RAW = "gap-12";
type Chapter = { title?: string; verses: Verse[]; note?: string };
const rawPath = (...p: string[]) => path.join(ROOT, "data", "raw", RAW, ...p);

/** Stops the print really sets together, which the check for note marks would stop on (seen on the page images). */
const PRINTED_MARKS: string[] = [];

/** The hard checks every verse must pass before it is written. */
function check(where: string, t: string, oddQuotesOk = false, oddBracketsOk = false) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (!oddQuotesOk && (t.match(/"/g) ?? []).length % 2) throw new Error(`${where}: unbalanced double quotation marks: ${t.slice(0, 160)}`);
  if (/[“”‘’]/.test(t)) throw new Error(`${where}: curly quotation marks (the house writes straight ones): ${t.slice(0, 120)}`);
  if (/\[\d+\]\S|_|=|\{\{|\}\}|<\/?[a-z]+(?:\s+[a-z-]+=|\s*\/?>)|&[a-z]+;|\^|¶|\\|•|■|[¢@®°§|~}{]/.test(t)) throw new Error(`${where}: markup or an OCR mark left: ${t.slice(0, 120)}`);
  // square brackets (the editor's supplements) and round ones must pair up
  if (!oddBracketsOk && (t.match(/\[/g) ?? []).length !== (t.match(/\]/g) ?? []).length) throw new Error(`${where}: unbalanced square brackets: ${t.slice(0, 160)}`);
  if ((t.match(/\(/g) ?? []).length !== (t.match(/\)/g) ?? []).length) throw new Error(`${where}: unbalanced round brackets: ${t.slice(0, 160)}`);
  // note figures or marks left glued to a word or a stop
  if (/[a-z][,;:.!?'"\])]?\d|\d[a-z]|[A-Za-z][,;:.][!?*†‡]|\*|†|‡/i.test(PRINTED_MARKS.reduce((x, m) => x.replace(m, ""), t).replace(/\b\d+(?:st|nd|rd|th)\b/g, ""))) throw new Error(`${where}: a figure or mark stuck to a word (a note mark?): ${t.slice(0, 160)}`);
  // a lone figure left in a verse (a page or note figure)
  if (/(?:^|\s)\d{1,3}(?=\s|$)/.test(t)) throw new Error(`${where}: a lone figure: ${t.slice(0, 160)}`);
  // (one blank line inside a verse is allowed: a head over its paragraph; one line break: a line of verse or of a head)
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
  console.log(`${work.padEnd(22)} ${version.padEnd(18)} ${book.padEnd(22)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses ${String(words).padStart(7)} words`);
  return words;
}

// ───────────────────────────── scans ─────────────────────────────

const iaUrl = (id: string, file: string) => `https://archive.org/download/${id}/${encodeURIComponent(file)}`;
/** Scans whose archive.org files are not named after their id: the name they are cached under → [id, file stem]. */
const IA_ALIAS: Record<string, [string, string]> = {
  tbd202401: ["the-tibetan-book-of-the-dead_202401", "the tibetan book of the dead"],
  ignca16167: ["in.gov.ignca.16167", "16167"],
};
const iaFile = (name: string, ext: string) => (IA_ALIAS[name] ? iaUrl(IA_ALIAS[name][0], `${IA_ALIAS[name][1]}${ext}`) : iaUrl(name, `${name}${ext}`));
const iaText = (name: string) => cached(`${RAW}/scans`, `${name}.txt`, iaFile(name, "_djvu.txt")).then((t) => t.replace(/\r/g, ""));

/**
 * Windows' built-in OCR of the base scan's own page images (scripts/windows-ocr.ps1 over PyMuPDF renders at 300 dpi,
 * grey; data/raw/gap-12/winocr-<name>.txt: "### pdf page N", then "boxes<TAB>text" per line).
 */
const winocrText = (name: string) => readFile(rawPath(`${name}.txt`), "utf8").then((t) => t.replace(/\r/g, "").split("\n").filter((l) => !l.startsWith("###")).map((l) => l.replace(/^[^\t]*\t/, "")).join("\n"));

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

/** A base word as the vote's tokens: its double quotation marks apart, the word itself as norm() has it. */
const unquoteBase = (w: string) => {
  const n = norm(w);
  const lead = /^"*/.exec(n)![0].length;
  const core = n.replace(/^"+/, "");
  const inner = core.replace(/"+$/, "");
  return [...Array<string>(lead).fill('"'), ...(inner ? [inner] : []), ...Array<string>(core.length - inner.length).fill('"')];
};

/** A word without its diacritics (the OCRs read none of them): ā → a, ṣ → s, ö → o. */
const bare = (w: string) => w.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");

// ───────────────────────────── the vote ─────────────────────────────

/** A line of the base: its PDF page, its verse, and how it joins the line before (a paragraph, a line of verse, run on, a head). */
type TLine = { page: number; t: string; key: string; join: "para" | "line" | "run" | "head" };

/**
 * The vote, the guards and the dumps, for one text: each word of the base settled by the witnesses (the OCR of the
 * same printing: weight 1; of a second OCR of the same images or of a later edition: less), compared without
 * diacritics, which are the base's where the vote keeps its word; the verses as the vote leaves them. `fixw` mends
 * the OCR's habits with a word, in base and witnesses alike; `drop` is a token that is no word of the text.
 */
async function vote(name: string, lines: TLine[], wits: [string, number][], fixw: (w: string) => string, drop: (w: string) => boolean, trusted: (page: number) => boolean = () => true, baseOnly = false) {
  // the English words, and the text's own words (Bardo, Thodol, Sangsara) where the base is a proofread transcription
  // and has them three times or more: so the OCRs' "Bard" does not stand for the base's "Bardo"
  const vocab = new Map(await englishVocab());
  {
    const own = new Map<string, number>();
    for (const l of lines) if (trusted(l.page)) for (const w of bare(l.t).split(/\s+/)) own.set(keyOf(w), (own.get(keyOf(w)) ?? 0) + 1);
    for (const [k, n] of own) if (k && n >= 3 && !vocab.has(k)) vocab.set(k, n);
  }
  const wtexts0 = (await Promise.all(wits.map(([w]) => (w.startsWith("winocr-") ? winocrText(w) : iaText(w))))).map(bare);
  const join = hyphenRule(bare(lines.map((l) => l.t).join("\n")), wtexts0, vocab);
  // a word broken at a line's end before a capital: a compound of names ("Vajra-/Sattva", "Father-/Mother") keeps its
  // hyphen; a word in capitals (a head: "EMAN-/CIPATING") is closed up as the same word is written elsewhere
  const wtexts = wtexts0.map((t) =>
    t.replace(/([A-Za-z]+)[-‐¬]\s*\n\s*([A-Z][A-Za-z]*)/g, (_, a: string, b: string) => {
      if (a === a.toUpperCase() && b === b.toUpperCase()) {
        const j = join(a.toLowerCase(), b.toLowerCase());
        return j.includes("-") ? `${a}-${b}` : `${a}${b}`;
      }
      return `${a}-${b}`;
    }).replace(/\bi\. e\./g, "i.e."),
  );
  // a word broken at a line's end after a letter with a diacritic ("Sukhâ-" / "vatî", "Tathâ-" / "gata"), which the
  // shared line-joining rule (ASCII letters only) leaves apart: joined here, as the rest are
  lines = lines.map((l) => ({ ...l }));
  for (let i = 0; i + 1 < lines.length; i++) {
    const m = /(\S*[^\x00-\x7f\s])-$/.exec(lines[i].t);
    const n = /^([a-z\u00e0-\u024f\u1e00-\u1eff]\S*)(.*)$/.exec(lines[i + 1].t);
    if (!m || !n || lines[i + 1].key !== lines[i].key || lines[i + 1].join !== "run") continue;
    const tail = n[1].replace(/[,;:.!?'")\]]+$/, "");
    const j = join(bare(m[1]), bare(tail));
    lines[i].t = lines[i].t.slice(0, m.index).trimEnd();
    lines[i + 1].t = `${m[1]}${j.includes("-") && !bare(m[1] + tail).includes("-") ? "-" : ""}${n[1]}${n[2]}`;
  }
  const kinds = lines.map((l) => ({ t: l.t, kind: l.key }));
  const orig = lineWords(kinds, (a, b) => {
    const j = join(bare(a), bare(b));
    return j.includes("-") && !`${bare(a)}${bare(b)}`.includes("-") ? `${a}-${b}` : `${a}${b}`;
  }, fixw).filter((x) => !drop(x.w));
  const words = orig.map((x) => ({ ...x, w: bare(x.w) }));
  const witnesses: Witness[] = wits.map(([w, weight], k) => ({ name: w, weight, words: tokens(wtexts[k], join).map(fixw).filter((x) => !drop(x)) }));
  const r = settle(words.map((x) => x.w), words.map((x) => lines[x.line].page), witnesses, vocab);
  // a word with diacritics, which no OCR reads, is the base's (the readers check them on the images)
  r.out.forEach((ts, i) => {
    if (orig[i].w === words[i].w) return;
    const k = ts.findIndex((t) => t !== '"');
    const b = norm(words[i].w);
    if (k >= 0 && ts[k] !== b) ts.splice(k, ts.filter((t) => t !== '"').length, b);
    else if (k < 0) ts.push(b);
  });
  // (a base read in full on the page images: the witnesses only list where they differ, for a second look; the text is the base's)
  const voted = r.out.map((ts) => ts.slice());
  if (baseOnly) r.out.forEach((ts, i) => ts.splice(0, ts.length, ...unquoteBase(orig[i].w)));
  // the base's diacritics back, wherever the vote kept its word
  const back = new Map<number, string>();
  r.out.forEach((ts, i) => {
    const b = norm(words[i].w);
    const k = ts.findIndex((t) => t === b);
    if (k >= 0 && orig[i].w !== words[i].w) {
      ts[k] = norm(orig[i].w);
      back.set(i, ts[k]);
    }
  });
  console.log(`${name}: ${words.length} words; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts; ${back.size} words with diacritics kept`);
  // every word the vote changed, for the readers (the base is a transcription, so each is read on the images)
  {
    const rows: string[] = [];
    const around = (i: number) => words.slice(Math.max(0, i - 5), i + 6).map((x, k) => (k === Math.min(5, i) ? `[${x.w}]` : x.w)).join(" ");
    voted.forEach((ts, i) => {
      const got = ts.filter((t) => t !== '"').join(" ");
      if (got !== norm(orig[i].w) && got !== norm(words[i].w)) rows.push(`pdf ${lines[words[i].line].page}\t${lines[words[i].line].key}\t${norm(orig[i].w)} → ${got || "(left out)"}\t${around(i)}`);
    });
    await writeFile(rawPath(`${name}-changes.txt`), rows.join("\n") + "\n");
    console.log(`${name}: ${rows.length} words changed by the vote (${name}-changes.txt)`);
  }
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
    r.doubts.map((d) => `pdf ${lines[words[d.at].line].page}\t${lines[words[d.at].line].key}\t${d.kind}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n") + "\n",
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
  const lineText = (i: number) => out[i].join(" ").replace(/ +([,;:.!?])/g, "$1").trim();
  // the settled text line by line, page by page, for the readers (who read it beside the page images)
  {
    const rows: string[] = [];
    let pg = -1;
    lines.forEach((l, i) => {
      if (l.page !== pg) rows.push(`=== pdf ${(pg = l.page)}`);
      rows.push(`${l.join === "head" ? "head " : l.join === "para" ? "  ¶  " : l.join === "line" ? "  /  " : "     "}${lineText(i)}\t${l.key}`);
    });
    await writeFile(rawPath(`${name}-pages.txt`), rows.join("\n") + "\n");
  }
  // a verse: its heads (one per line), a blank line, then its text (paragraphs "\n\n", lines of verse "\n")
  const heads = new Map<string, string[]>();
  const verses = new Map<string, string>();
  const pageOf = new Map<string, number[]>();
  lines.forEach((l, i) => {
    const t = lineText(i);
    pageOf.set(l.key, [...new Set([...(pageOf.get(l.key) ?? []), l.page])]);
    if (!t) return;
    if (l.join === "head") {
      heads.set(l.key, [...(heads.get(l.key) ?? []), t]);
      return;
    }
    verses.set(l.key, verses.has(l.key) ? `${verses.get(l.key)}${l.join === "para" ? "\n\n" : l.join === "line" ? "\n" : " "}${t}` : t);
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
  for (const [k, hs] of heads) {
    if (!verses.has(k)) throw new Error(`${name}: heads with no text under them at ${k}: ${hs.join(" / ")}`);
    verses.set(k, `${hs.join("\n")}\n\n${verses.get(k)}`);
  }
  return { verses, pageOf };
}

/** The dumps the readers work from: the text with its PDF pages, and what the hard checks would stop on. */
async function dumps(name: string, verses: Map<string, string>, pageOf: Map<string, number[]>, odd: string[] = [], oddB: string[] = []) {
  await writeFile(rawPath(`${name}-text.tsv`), [...verses].map(([ref, t]) => `${ref}\tpdf ${pageOf.get(ref)?.join(",")}\t${shown(t)}`).join("\n") + "\n");
  const fails: string[] = [];
  for (const [k, t] of verses)
    try {
      check(k, t, odd.includes(k), oddB.includes(k));
    } catch (e) {
      fails.push((e as Error).message.replace(/\n/g, " / "));
    }
  await writeFile(rawPath(`${name}-checks.txt`), fails.join("\n") + "\n");
  console.log(`${name}: ${fails.length} verses the hard checks would stop on (${name}-checks.txt)`);
}

// ───────────────────────────── The Tibetan Book of the Dead (1927) ─────────────────────────────

/** A line of the base before it is given its verse. */
type BLine = { page: number; t: string; join: "para" | "line" | "run" | "head" };

/** The PDF pages of the text (pdf = Wikisource's djvu page - 1): from Book I's title page to the colophon. */
const BARDO_FROM = 132;
const BARDO_TO = 264;
/** Not the translation: the editor's epigraphs (pdf 133, 207) and the plates with their captions. */
const BARDO_SKIP = new Set([133, 168, 169, 188, 189, 207, 220, 221]);

/** The template heads of Wikisource's pages (centred lines). */
const WS_HEAD = /^\{\{(?:c|h|hi|sh|center|sp)\|/;

/** The inner text of "{{name|...}}" at `at` (balanced braces), and where it ends. */
function template(t: string, at: number) {
  let depth = 0;
  for (let i = at; i < t.length - 1; i++) {
    if (t[i] === "{" && t[i + 1] === "{") {
      depth++;
      i++;
    } else if (t[i] === "}" && t[i + 1] === "}") {
      depth--;
      i++;
      if (depth === 0) return { inner: t.slice(t.indexOf("|", at) + 1, i - 1), end: i + 1 };
    }
  }
  throw new Error(`unclosed template at ${t.slice(at, at + 60)}`);
}

/** Wikisource's markup in a line → its text: templates flattened ("uc" set in capitals), italics and links dropped. */
function flat(t: string): string {
  let s = t;
  for (;;) {
    const m = /\{\{(\w+)(\||\}\})/.exec(s);
    if (!m) break;
    if (m[2] === "}}") {
      // {{nop}}, {{peh}} (a hyphen at a page's end), {{dhr}}
      s = s.slice(0, m.index) + (m[1] === "peh" ? "-" : "") + s.slice(m.index + m[0].length);
      continue;
    }
    const { inner, end } = template(s, m.index);
    const keep = ["c", "h", "hi", "sh", "center", "sp", "larger", "smaller", "fine", "sc", "uc", "right"].includes(m[1]);
    const x = keep ? (m[1] === "uc" ? flat(inner).toUpperCase() : inner) : "";
    s = s.slice(0, m.index) + x + s.slice(end);
  }
  return s.replace(/'''?/g, "").replace(/<\/?(?:span|small|big|sup|sub|nowiki)[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/[ \t]+/g, " ").trim();
}

/** Function words a line of verse does not end on: a turn-over line follows (Wikisource's unproofread pages keep the print's lines). */
const RUN_ON = /\b(?:the|of|and|a|an|to|in|on|my|our|thy|thine|by|with|from|unto|be|is|are|that|which|may)$/i;

/**
 * One of Wikisource's pages → its lines: paragraphs (a blank line between), heads (centred templates), prayers in
 * <poem>, {{ppoem}} and <blockquote> (each line a line of verse; on pages not yet proofread, a line that only turns
 * over runs on); and whether the page ends a paragraph ({{nop}} at its end, or a head or a prayer).
 */
function wsLines(page: number, src: string, proofread: boolean) {
  let t = src.replace(/<noinclude>[\s\S]*?<\/noinclude>/g, "");
  t = t.replace(/<ref[^>]*\/>/g, "").replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "");
  // (Wikisource's page 141 closes a note twice, after "will be sure to pass out", body text: the stray tag only is dropped)
  if (page === 140) t = t.replace("will be sure to pass out</ref>", "will be sure to pass out");
  if (/<\/?ref/.test(t)) throw new Error(`ws pdf ${page}: a note left: ${t.slice(t.search(/<\/?ref/) - 80, t.search(/<\/?ref/) + 80)}`);
  // {{ppoem|...}} as <poem>
  for (let at = t.indexOf("{{ppoem|"); at >= 0; at = t.indexOf("{{ppoem|")) {
    const { inner, end } = template(t, at);
    t = `${t.slice(0, at)}\n<poem>\n${inner}\n</poem>\n${t.slice(end)}`;
  }
  t = t.replace(/\{\{blockquote\/[se]\}\}/g, "").replace(/<blockquote>/g, "\n<poem>\n").replace(/<\/blockquote>/g, "\n</poem>\n").replace(/<poem>/g, "\n<poem>\n").replace(/<\/poem>/g, "\n</poem>\n");
  const endsNop = /\{\{nop\}\}\s*$/.test(t);
  const out: BLine[] = [];
  let poem = false;
  let gap = true;
  let first = true;
  let startsPoem = false;
  for (const raw of t.replace(/<br ?\/?>/g, "\n").split("\n")) {
    if (raw.trim() === "<poem>" || raw.trim() === "</poem>") {
      poem = raw.trim() === "<poem>";
      gap = true;
      continue;
    }
    const head = WS_HEAD.test(raw.trim());
    const x = flat(raw);
    if (!x) {
      if (!poem) gap = true;
      continue;
    }
    // ("[Here endeth the Tibetan Book of the Dead]", centred, ends Book II: a line of the text, not a head)
    if (head && !/^\[Here endeth/.test(x)) out.push({ page, t: x, join: "head" });
    else if (poem) {
      const prev = out.at(-1);
      const turn = !proofread && !gap && prev && prev.join !== "head" && (/^[a-z]/.test(x) || /-$/.test(prev.t) || RUN_ON.test(prev.t));
      out.push({ page, t: x, join: gap ? "para" : turn ? "run" : "line" });
    } else out.push({ page, t: x, join: gap ? "para" : "run" });
    // (the first line of a page: "para" stands for "a new paragraph, if the page before ended one" — settled by the caller)
    if (first) {
      first = false;
      startsPoem = poem;
    }
    gap = false;
  }
  // ({{nop}} marks a paragraph's end only after a stop: Wikisource's pages 175 and 177 set it mid-sentence)
  const last = out.at(-1);
  const endsPoem = /<\/poem>\s*$/.test(t.trim());
  return { lines: out, startsPoem, endsPoem, endsPara: (endsNop && !!last && /[.!?:]['"’”)\]]*$/.test(last.t)) || last?.join === "head" || endsPoem };
}

/**
 * A page transcribed from the images (data/raw/gap-12/bardo-fill/<pdf>.fill): one printed line per line, "P|" a
 * paragraph's first line, "R|" a line that runs on, "L|" a line of verse, "H|" a head, "S|n" a stanza's figure.
 */
function fillLines(page: number, src: string) {
  const out: BLine[] = [];
  for (const row of src.replace(/\r/g, "").split("\n")) {
    if (!row.trim()) continue;
    const m = /^([PRLHS])\|(.*)$/.exec(row);
    if (!m) throw new Error(`fill pdf ${page}: bad line ${row}`);
    const t = m[2].trim().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
    if (m[1] === "S") out.push({ page, t: `[${t}]`, join: "head" });
    // (a stanza's first line, under its figure, begins its verse)
    else out.push({ page, t, join: m[1] === "P" ? "para" : m[1] === "R" ? "run" : m[1] === "L" ? (out.at(-1)?.join === "head" ? "para" : "line") : "head" });
  }
  return out;
}

/**
 * The chapters, by the head that opens each (the first head of its group of heads; the text's own wording, compared
 * in capitals without brackets or diacritics), and the title each is given. The book heads only open a book.
 */
const BARDO_BOOKS: { key: string; opens: RegExp; chapters: [RegExp, string][] }[] = [
  {
    key: "book-1",
    opens: /^BOOK I$/,
    chapters: [
      [/^HEREIN LIETH THE SETTING-FACE-TO-FACE/, "The Obeisances"],
      [/^THE INTRODUCTION$/, "The Introduction"],
      [/^INSTRUCTIONS ON THE SYMPTOMS OF DEATH/, "The Primary Clear Light Seen at the Moment of Death"],
      [/^INSTRUCTIONS CONCERNING THE SECOND STAGE/, "The Secondary Clear Light Seen Immediately after Death"],
      [/^INTRODUCTORY INSTRUCTIONS CONCERNING THE EXPERIENCING OF REALITY/, "The Experiencing of Reality: Introductory Instructions"],
      [/^THE DAWNING OF THE PEACEFUL DEITIES/, "The Peaceful Deities: The First Day"],
      [/^THE SECOND DAY$/, "The Second Day"],
      [/^THE THIRD DAY$/, "The Third Day"],
      [/^THE FOURTH DAY$/, "The Fourth Day"],
      [/^THE FIFTH DAY$/, "The Fifth Day"],
      [/^THE SIXTH DAY$/, "The Sixth Day"],
      [/^THE SEVENTH DAY$/, "The Seventh Day"],
      [/^THE DAWNING OF THE WRATHFUL DEITIES/, "The Wrathful Deities: Introduction"],
      [/^THE EIGHTH DAY$/, "The Eighth Day"],
      [/^THE NINTH DAY$/, "The Ninth Day"],
      [/^THE TENTH DAY$/, "The Tenth Day"],
      [/^THE ELEVENTH DAY$/, "The Eleventh Day"],
      [/^THE TWELFTH DAY$/, "The Twelfth Day"],
      [/^THE THIRTEENTH DAY$/, "The Thirteenth Day"],
      [/^THE FOURTEENTH DAY$/, "The Fourteenth Day"],
      [/^THE CONCLUSION, SHOWING THE FUNDAMENTAL IMPORTANCE/, "The Conclusion"],
    ],
  },
  {
    key: "book-2",
    opens: /^BOOK II$/,
    chapters: [
      [/^THIS IS KNOWN AS THE GOOD HEAD-PART/, "The Obeisances and Introductory Verses"],
      [/^THE AFTER-DEATH WORLD$/, "The After-Death World: The Bardo Body, Its Birth and Its Supernormal Faculties"],
      [/^CHARACTERISTICS OF EXISTENCE IN THE INTERMEDIATE STATE$/, "Characteristics of Existence in the Intermediate State"],
      [/^THE JUDGEMENT$/, "The Judgement"],
      [/^THE ALL-DETERMINING INFLUENCE OF THOUGHT$/, "The All-Determining Influence of Thought"],
      [/^THE DAWNING OF THE LIGHTS OF THE SIX LOKAS$/, "The Dawning of the Lights of the Six Lokas"],
      [/^THE CLOSING OF THE DOOR OF THE WOMB$/, "The Closing of the Door of the Womb"],
      [/^THE CHOOSING OF THE WOMB-DOOR$/, "The Choosing of the Womb-Door"],
      [/^THE ALTERNATIVE CHOOSING/, "The Alternative Choosing: Supernormal Birth or Womb-Birth"],
      [/^THE GENERAL CONCLUSION$/, "The General Conclusion"],
    ],
  },
  {
    key: "appendix",
    opens: /^THE APPENDIX$/,
    chapters: [
      [/^IN OUR MANUSCRIPT/, "The Invocation of the Buddhas and Bodhisattvas"],
      [/^II[:.]? 'THE PATH OF GOOD WISHES FOR SAVING/, "The Path of Good Wishes for Saving from the Dangerous Narrow Passage-Way of the Bardo"],
      [/^III[:.]? (?:HERE BEGINNETH )?'THE ROOT VERSES OF THE SIX BARDOS/, "The Root Verses of the Six Bardos"],
      [/^IV[:.]? (?:HERE BEGINNETH )?'THE PATH OF GOOD WISHES WHICH PROTECT/, "The Path of Good Wishes Which Protecteth from Fear in the Bardo"],
      [/^V[:.]? THE COLOPHON$/, "The Colophon"],
    ],
  },
];
const headKey = (t: string) => bare(t).toUpperCase().replace(/[[\]]/g, "").replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();

async function bardoBase() {
  const files = await readdir(rawPath("ws-bardo"));
  const ws = new Map(files.map((f) => [+f.slice(0, 3) - 1, f]));
  const out: BLine[] = [];
  let endsPara = true;
  let endsPoem = false;
  const from: string[] = [];
  for (let p = BARDO_FROM; p <= BARDO_TO; p++) {
    if (BARDO_SKIP.has(p)) continue;
    let ls: BLine[];
    let ends: boolean;
    let startsPoem = false;
    let poemEnds = false;
    const f = ws.get(p);
    if (f) {
      const r = wsLines(p, await readFile(rawPath("ws-bardo", f), "utf8"), !/-q[01]\./.test(f));
      ls = r.lines;
      ends = r.endsPara;
      startsPoem = r.startsPoem;
      poemEnds = r.endsPoem;
      from.push(`${p}\t${f}`);
    } else {
      ls = fillLines(p, await readFile(rawPath("bardo-fill", `${p}.fill`), "utf8"));
      ends = false;
      from.push(`${p}\tfill`);
    }
    // the page's first line: a new paragraph if the page before ended one (Wikisource), or as the transcription says
    // (a prayer at a page's head: its own verse, or the same prayer going on if the page before ended inside it)
    if (f && ls.length && ls[0].join !== "head")
      ls[0] = { ...ls[0], join: startsPoem ? (endsPoem ? (/^[a-z]/.test(ls[0].t) ? "run" : "line") : "para") : endsPara ? "para" : "run" };
    out.push(...ls);
    endsPara = ends;
    endsPoem = poemEnds;
  }
  await writeFile(rawPath("bardo-sources.txt"), from.join("\n") + "\n");
  // a head set on two lines ("[THE ALTERNATIVE CHOOSING: SUPERNORMAL" / "BIRTH; OR WOMB-BIRTH]") is one head
  for (let i = 0; i + 1 < out.length; i++)
    if (out[i].join === "head" && out[i + 1].join === "head" && /^\[[^\]]*$/.test(out[i].t) && /^[^[]*\]$/.test(out[i + 1].t)) {
      out[i] = { ...out[i], t: `${out[i].t} ${out[i + 1].t}` };
      out.splice(i + 1, 1);
    }
  // Wikisource's page 218 runs two of the print's paragraphs together ("... depend upon karma." / "Thou wilt see thine own home")
  {
    const i = out.findIndex((l) => l.page === 217 && l.t.includes("upon karma. Thou wilt see thine own home"));
    if (i < 0) throw new Error("bardo: pdf 217's two paragraphs not found");
    const at = out[i].t.indexOf("Thou wilt see thine own home");
    out.splice(i, 1, { ...out[i], t: out[i].t.slice(0, at).trim() }, { ...out[i], t: out[i].t.slice(at), join: "para" });
  }
  // Book II's obeisances are one prayer of three lines, set flush (Wikisource has them as three paragraphs)
  {
    const h = out.findIndex((l) => l.page === 208 && l.join === "head" && /OBEISANCES/.test(l.t));
    if (h < 0 || out[h + 1].join !== "para" || out[h + 2].join !== "para" || out[h + 3].join !== "para" || out[h + 4].join !== "head") throw new Error("bardo: Book II's obeisances not as expected");
    out[h + 2] = { ...out[h + 2], join: "line" };
    out[h + 3] = { ...out[h + 3], join: "line" };
  }
  // an all-capital paragraph is a head (the titles of Book I and Book II as the text gives them)
  for (const [i, l] of out.entries()) if (l.join === "para" && l.t.length > 40 && l.t === l.t.toUpperCase() && /^[A-Z]/.test(l.t) && out[i + 1]?.join !== "run") l.join = "head";
  return out;
}

/** Each line its verse ("book c:v"): the chapters open at their heads; a paragraph (or a prayer) is a verse; heads go with the verse under them. */
function bardoKeys(base: BLine[]) {
  const lines: TLine[] = [];
  let b = -1;
  let c = 0;
  let v = 0;
  const pendingHeads: number[] = [];
  const seen: string[] = [];
  for (let i = 0; i < base.length; i++) {
    const l = base[i];
    if (l.join === "head") {
      const k = headKey(l.t);
      const nb = BARDO_BOOKS.findIndex((x, j) => j === b + 1 && x.opens.test(k));
      if (nb >= 0) {
        b = nb;
        c = 0;
        v = 0;
        seen.push(`${BARDO_BOOKS[b].key}: book head "${l.t}"`);
        // the book's subtitle (the next head) is its name too
        if (base[i + 1]?.join === "head" && /^(?:THE CHIKHAI BARDO AND THE CHONYID BARDO|THE SIDPA BARDO)$/.test(headKey(base[i + 1].t))) i++;
        continue;
      }
      // a head that opens the next chapter, as the first of a group of heads
      // (the head that names it may stand under a part's head: "[PART I]" over "[INSTRUCTIONS ON THE SYMPTOMS ...]")
      const ch = BARDO_BOOKS[b]?.chapters[c];
      let group = i;
      while (base[group + 1]?.join === "head") group++;
      if (ch && !pendingHeads.length && base.slice(i, group + 1).some((h) => ch[0].test(headKey(h.t)))) {
        c++;
        v = 0;
        seen.push(`${BARDO_BOOKS[b].key} ${c}: "${l.t}"`);
      }
      pendingHeads.push(lines.length);
      lines.push({ ...l, key: "" });
      continue;
    }
    if (b < 0 || c === 0) throw new Error(`bardo: text before the first chapter, pdf ${l.page}: ${l.t}`);
    // (the Appendix opens with the editor's bracketed note, before its first head; its own chapter is the first)
    if (l.join === "para") v++;
    if (v === 0) throw new Error(`bardo: a chapter that begins with a run-on line, pdf ${l.page}: ${l.t}`);
    const key = `${BARDO_BOOKS[b].key} ${c}:${v}`;
    for (const h of pendingHeads.splice(0)) lines[h].key = key;
    lines.push({ ...l, key });
  }
  if (pendingHeads.length) throw new Error("bardo: heads at the end");
  return { lines, seen };
}

/** The appendix's editor's note opens it before its first head: as the first paragraph of its first chapter. */
function appendixNote(base: BLine[]) {
  const i = base.findIndex((l) => l.join === "head" && headKey(l.t) === "THE APPENDIX");
  if (i < 0) throw new Error("bardo: no appendix head");
  // (its note, "[In our Manuscript ...]", stands between the book head and the first piece's head: the chapter opens at it)
  const j = base.findIndex((l, k) => k > i && l.join === "para");
  if (!/^\[In our Manuscript/.test(base[j].t)) throw new Error(`bardo: the appendix's note not found: ${base[j].t}`);
  base.splice(j, 0, { page: base[j].page, t: "IN OUR MANUSCRIPT", join: "head" });
}

/** The OCR's habits with this type, in base and witnesses alike: note figures and marks after a word or a stop. */
const bardoWord = (w: string) =>
  w
    // a note's figure read as "!" after a stop ("Truth,!", "Deeds.!"), or as "™"
    .replace(/([,;:.])[!™]+$/, "$1")
    .replace(/^([A-Za-z][A-Za-z'.,;:!?\]\)-]*?[a-z.,;:'\]\)])[\d¹²³⁴⁵⁶]{1,2}([,;:.]?)$/, "$1$2")
    .replace(/[®°]+/g, "");

const BARDO_WITS: [string, number][] = [
  ["tibetanbookofdea0000unse_w2j5", 1],
  ["winocr-bardo", 1],
  ["tbd202401", 0.25],
  ["ignca16167", 0.25],
];

/** Readings from the page images ("ref|as the vote has it|as printed"), page by page. */
const BARDO_READ = String.raw`
# pdf 132
book-1 1:1|PEACEFUL AND WRATHFUL SECTIONS|PEACEFUL AND WRATHFUL DEITIES'
# pdf 134
book-1 2:3|CONSCIOUSNESS-PRINCIPLE7™]|CONSCIOUSNESS-PRINCIPLE]
# pdf 135
book-1 2:5|merely remembering the process|merely remembering [the process].
# pdf 137
book-1 2:11|Bodhisattvas'! should|Bodhisattvas' should
# pdf 138
book-1 3:1|[PART 1]|[PART I]
book-1 3:2|Great Perpendicular Path'.|Great Perpendicular Path.
# pdf 139
# MANUAL (row cannot hold a bar): book-1 3:5 'of these instructions¦:' -> 'of these instructions]:' (OCR bar for the closing bracket)
book-1 3:8|motion of the 'vital-force', is|motion of the vital-force] is
# pdf 142
book-1 3:22|water are come,|water are come.
# pdf 143
book-1 3:28|beings] whomsoever'. I will|beings] whomsoever: I will
# pdf 145
book-1 3:38|divine mind of the Buddha|divine mind of the Buddha.
# pdf 146
book-1 3:39|will be certain.}|will be certain.
# pdf 147
book-1 4:2|apertures [of the body].2_ Then|apertures [of the body]. Then
book-1 4:4|heareth the wailings, The|heareth the wailings. The
# pdf 151
book-1 5:6|the Chönyid Bardo and the Sidpa Bardo:|the Chönyid Bardo and the Sidpa Bardo.
# pdf 157
# broken at line end Kṣḥiti-/garbha; the footnote prints Kṣḥitigarbha closed
book-1 7:3|Bodhisattvas Kṣḥiti-garbha and|Bodhisattvas Kṣḥitigarbha and
# pdf 158
# print has a raised point after "pray" (stop set high/broken type); read as a full stop
book-1 7:5|refuge in it'; and pray|refuge in it'; and pray.
# pdf 166
book-1 10:5|it [i. the green|it [i.e. the green
book-1 10:6|intense jealousy,' thou|intense jealousy, thou
# pdf 172
book-1 11:10|upon thee. the deities|upon thee. The deities
# pdf 173
book-1 11:12|one complete conclave? They|one complete conclave. They
# pdf 176
book-1 11:29|own inner ('light'):|own inner light;
# pdf 179
# line-end breaks half-/angry and twenty-/four: compounds hyphenated elsewhere (half-smiling, twenty-two, forty-two)
book-1 12:7|with a halfangry, half-smiling|with a half-angry, half-smiling
book-1 12:8|of the twentyfour places|of the twenty-four places
# pdf 183
book-1 13:5|of the radiances—produce] fear|of the radiances—[which produce] fear
# pdf 184
book-1 13:9|the reasons for it,|the reasons for it.
# pdf 186
book-1 13:13|this Thödol is indispensable.} But|this Thödol is indispensable. But
# pdf 187
book-1 13:15|the Tahdol [doctrine] 1, when|the Tahdol [doctrine], when
# pdf 190
# print at-one-/ment (line break), at-one-ment throughout
book-1 14:3|in at-onement, into|in at-one-ment, into
# pdf 195
book-1 19:4|Pramoha, holding a -banner;|Pramoha, holding a makara-banner;
# pdf 197
book-1 20:3|Serpent-Headed Brahma-Goddess|Serpent-Headed Brāhma-Goddess
# the print's bar marks (folio boundary, see its note 2) are main text: "thee ; | fear" and "Moon-Goddess, | holding"
# MANUAL (row cannot hold a bar): book-1 20:3 'thee;¦ fear' -> 'thee; ¦ fear' (the bar IS printed, folio mark, see print note 2; only a space before it is missing)
# MANUAL (row cannot hold a bar): book-1 20:4 'Peaceful-¦ Goddess],' -> 'Peaceful-[Goddess],' (OCR bar for the bracket; print has no bar here)
book-1 20:4|the White Headed Moon-Goddess, holding|the White Kite-Headed Moon-Goddess, holding
# MANUAL: the print also sets its folio bar here: 'Moon-Goddess, ¦ holding' (end of the bar-to-bar span of note 2); add the bar if bars are kept (they are kept in 20:3 and 11:6)
# pdf 198-199: the print has Yoginīs (macron) every time
book-1 20:5|the Six Yoginis of the West|the Six Yoginīs of the West
book-1 20:6|the Six Yoginis of the North|the Six Yoginīs of the North
book-1 20:7|the Four Yoginis of the Door|the Four Yoginīs of the Door
book-1 20:7|Door-Keeping Yoginis, issuing|Door-Keeping Yoginīs, issuing
# pdf 219
book-2 4:2|the Evil Genius,' who|the Evil Genius, who
# pdf 219 (line end "The" / pdf 222 "Lords of Death")
book-2 4:7|be afraid. THE Lords of Death|be afraid. The Lords of Death
# pdf 222
book-2 4:8|Spirit of Death.2—Act so|Spirit of Death. Act so
book-2 4:11|the Ādi-Kāya. and the power|the Ādi-Kāya. And the power
# pdf 241
book-2 8:16|evil spirits and rāk- ṣḥasas [or demons]|evil spirits and rākṣḥasas [or demons]
book-2 8:16|interfering with one.' For|interfering with one. For
# pdf 242
book-2 8:18|in the mental-body on the BARDO|in the mental-body [on the Bardo-plane].
# pdf 258
appendix 3:5|terror of all phenomena.\nMay I|terror of all [phenomena],\nMay I
# pdf 171: the print's folio bars "Realm | 1 of" and "upon | thee" are main text (space both sides, as printed); footnote figure dropped
# MANUAL (row cannot hold a bar): book-1 11:6 'Realm¦ of' -> 'Realm ¦ of' (bar printed, space both sides; footnote figure 1 after it dropped)
# MANUAL (row cannot hold a bar): book-1 11:6 'upon¦ thee' -> 'upon ¦ thee' (bar printed, space both sides)

# pdf 203: read in full, no corrections (doubt "Sambhoga-Kāya": print Sambhoga-Kāya, text right)
# pdf 204
# head: the print sets BARDO with no macron (crop checked); bardo-heads.txt line "book-1 21" has the same BARDŌ and needs the same fix
book-1 21:1|OF THE BARDŌ TEACHINGS]|OF THE BARDO TEACHINGS]
# pdf 205
# the "'" after finished. is footnote mark 4 (changes: "finished. -> finished.'" was wrong); "Attached'," with note 3 is right
book-1 21:5|is finished.'|is finished.
# pdf 206
# the title head: print "PROFOUND ESSENCE" (no stop), "HEARING',—THE", all in capitals, ends "SEEKING REBIRTH" + note 1. "Worldly Existence (i.e. Rebirth)" is from the footnote, not the head (changes on 206 and the doubt "missing → Worldly Existence (i.e." were wrong). bardo-heads.txt "book-2 1" also has the stray "PROFOUND." stop.
book-2 1:1|PROFOUND. ESSENCE OF THE LIBERATION BY HEARING'— THE REMINDER, THE CLEAR Setting-Face-to-Face in the Intermediate State when seeking] Worldly Existence (i.e. Rebirth),|PROFOUND ESSENCE OF THE LIBERATION BY HEARING',—THE REMINDER, THE CLEAR SETTING-FACE-TO-FACE IN THE INTERMEDIATE STATE WHEN SEEKING REBIRTH
# NOTE: above the title the print has the book head "[BOOK II]" and a subtitle "[THE SIDPA BARDO]" (centred, like a second book head); the subtitle is not in the text or bardo-heads.txt (builder's call how book subtitles are kept)
# pdf 208
# BREAK: book-2 1:1 (last line "To the assembled Deities, ... Gurus,"), 1:2 "Humbly is obeisance paid:" and 1:3 "May Liberation ... by Them." are ONE three-line prayer under [THE OBEISANCES]: no paragraph indents, flush lines with a hanging indent for "Them." -> join 1:2 and 1:3 onto 1:1 as verse lines ("...to the Gurus, / Humbly is obeisance paid: / May Liberation in the Intermediate State be vouchsafed by Them."), as book-1 1:1 keeps its obeisances in one verse
# head "BODY:" right (changes/doubt on 208 settled as now)
book-2 2:1|in the Chödnyid Bardo|in the Chönyid Bardo
# pdf 209: read in full, no corrections
# BREAK (information only, no change asked): 2:6 "Such, then, is the teaching." is set flush (no indent) after the quoted verses 2:5, i.e. it continues the 2:4 paragraph; keeping 2:5 and 2:6 as their own verses is acceptable
# pdf 210
# "'" after brute, is footnote mark 1 (changes/doubt "brute, -> brute,'" wrong)
book-2 2:9|a brute,' or a preta|a brute, or a preta
# print "[i.e. the fleshly body" (changes/doubt "[i.e. -> e." wrong)
book-2 2:10|referreth to these e. the fleshly|referreth to these [i.e. the fleshly
# print "thy guru," (changes/doubt "guru, -> gurz," wrong); "Chönyid" (doubt) right
book-2 2:12|and thy gurz, meditate|and thy guru, meditate
# 2:12 "fondness": print "fcndness" is broken type for "fondness" (gaps line); text right
# pdf 211
# "2" is footnote mark 2 after seat; "'" after impeded. is footnote mark 3 (changes/doubts on 211 wrong)
book-2 2:15|from its seat 2—is not|from its seat—is not
book-2 2:15|without being impeded.' Excepting|without being impeded. Excepting
# pdf 212
# print "'Visible to pure celestial eyes of like nature' implieth" (changes "nature' -> nature" wrong); doubt 2:16 "action," right (note mark 1)
book-2 2:18|eyes of like nature implieth|eyes of like nature' implieth
# pdf 213: read in full, no corrections
# pdf 214: read in full, no corrections
# pdf 222/223 (4:11 starts on pdf 222, checked there for this verse): print "Ādi-Kāya. And the power"
# pdf 223
# doubt 4:11 "Nirmāṇa-Kāya." settled: print Nirmāṇa-Kāya, text right
# the saying is two verse lines (print: two lines, each its own line)
book-2 4:14|differentiation is created; In a moment|differentiation is created;\nIn a moment
# print "Saṅgha" with dot above n (crop checked), as in 5:7
book-2 4:17|and the Sangha, the Dharma|and the Saṅgha, the Dharma
# pdf 224: read in full, no corrections (doubt 4:17 "Death." right, note mark 1; 5:1 "setting-face-to-face" and 5:4 "may—by" already right)
# pdf 225: read in full, no corrections
# pdf 226
# "2" is footnote mark 2 after prescience
book-2 5:6|of prescience 2—thou mayst|of prescience—thou mayst
# print "[i.e. the priests]" (changes "e. -> [i.e." left a doubled "[i. [i.e.")
book-2 5:7|these [i. [i.e. the priests]|these [i.e. the priests]
# print "refuge in them'." (closing quote of 'What! ...; changes "them'. -> them." wrong)
book-2 5:7|I will take refuge in them.|I will take refuge in them'.
# pdf 227: read in full, no corrections

# pdf 228: read in full, no corrections (6:1 "Yet—though" / "repeated—if" already right; changes 103-104 and doubt 93 settled as now)
# pdf 229
# stray footnote figure 2 after Voidness (changes 105, doubt 94: the "2" is the footnote mark, not text)
book-2 6:4|the Voidness 2—which|the Voidness—which
# pdf 230: read in full, no corrections
# pdf 231: read in full, no corrections (doubt 95 "remember": print "re-/member" across pdf 231/232, text right; gaps 13-14 are footnote text, correctly left out)
# pdf 232: read in full, no corrections (doubt 96: print "Hcld" is broken type for "Hold"; text "Hold" right)
# pdf 233
# stray quote is footnote mark 1 after "Mother," (changes 106, doubt 97)
book-2 7:15|Divine Mother,' meditate|Divine Mother, meditate
# doubt 98 (7:18 "to"): print "tó" is a type speck, "to" right
# pdf 235
# "?" is footnote mark 1 after the closing quote (changes 108, doubt 100); opening quote 'The (changes 107) is right
book-2 7:30|the Illusory'? the womb|the Illusory' the womb
# pdf 236: read in full, no corrections
# pdf 249: read in full, no corrections
# pdf 250: read in full, no corrections (changes 117-118, doubt 108: print "[i. e. the Teaching]" with thin space; text "[i.e." kept as the book's normal form, cf. 7:22 "[i.e.")
# pdf 251: read in full, no corrections (doubt 109: "The Guide" + footnote 1, text right)
# pdf 252
# The print has no head "IN OUR MANUSCRIPT": the only head on pdf 252 is the book head "[THE APPENDIX]" (bardo-heads.txt line 34), then the editor's bracketed note straight away. "in OUR MANUSCRIPT" is a Wikisource section title (changes 119, doubts 110-111); removed. NOTE for builder: bardo-heads.txt line 35 "appendix 1: IN OUR MANUSCRIPT" should not be re-added as a chapter head.
# doubt 112 "Thödol": print Thödol, text right
# changes 120: print "sweet-/smelling" across the line end; compound, as "sweet-smelling" elsewhere in the book
appendix 1:3|hand swectsmelling incense|hand sweet-smelling incense
# pdf 253: read in full, no corrections

# MANUAL rows (a "|" is written ¦): OCR bars for brackets; the print's folio bars (book-1 11:6, 20:3, 20:4: the manuscript's folio limits, explained in a footnote) are left out with the notes
book-1 3:5|of these instructions¦:|of these instructions]:
book-1 20:4|Peaceful-¦ Goddess],|Peaceful-[Goddess],
book-1 20:3|thee;¦ fear|thee; fear
book-1 11:6|Realm¦ of|Realm of
book-1 11:6|upon¦ thee|upon thee
`;
/** Verses whose double quotation marks or square brackets the print leaves unbalanced. */
const BARDO_ODD: string[] = [];
const BARDO_ODD_BRACKETS: string[] = [];

async function bardo() {
  const base = await bardoBase();
  appendixNote(base);
  await writeFile(rawPath("bardo-base.txt"), base.map((l) => `${l.page}\t${l.join}\t${l.t}`).join("\n") + "\n");
  const { lines, seen } = bardoKeys(base);
  await writeFile(rawPath("bardo-heads.txt"), seen.join("\n") + "\n");
  // (a note's figure standing alone: the text has no bare figures)
  const drop = (w: string) => /^[*†‡|}_~]{1,3}$/.test(w) || /^[\d™]{1,3}$/.test(w);
  const q1 = new Set((await readFile(rawPath("bardo-sources.txt"), "utf8")).split("\n").filter((r) => /-q[01]\./.test(r)).map((r) => +r.split("\t")[0]));
  const { verses, pageOf } = await vote("bardo", lines, BARDO_WITS, bardoWord, drop, (p) => !q1.has(p));
  // the placeholder head over the appendix's note is no head of the print
  for (const [k, t] of verses) if (/^in our manuscript\n\n/i.test(t)) verses.set(k, t.replace(/^in our manuscript\n\n/i, ""));
  applyRead("bardo", BARDO_READ, verses, true);
  await dumps("bardo", verses, pageOf, BARDO_ODD, BARDO_ODD_BRACKETS);
  await resetVersion("bardo-thodol", "evans-wentz-1927");
  let total = 0;
  for (const B of BARDO_BOOKS) {
    const chs: Chapter[] = B.chapters.map(([, title], c) => ({
      title,
      verses: [...verses].filter(([k]) => k.startsWith(`${B.key} ${c + 1}:`)).map(([k, t]) => ({ v: k.split(":")[1], t })),
    }));
    // (the books' ids in the library: "bardo-1", "bardo-2", "bardo-appendix")
    total += await writeBook("bardo-thodol", "evans-wentz-1927", `bardo-${B.key.replace("book-", "")}`, chs, B.chapters.length, new Set(BARDO_ODD), new Set(BARDO_ODD_BRACKETS));
  }
  console.log(`bardo: ${total} words in all`);
}

// ───────────────────────────── SBE 49: the Smaller Sukhāvatī-vyūha and the two Heart Sutras ─────────────────────────────

/**
 * F. Max Müller's translations in Buddhist Mahâyâna Texts, Part II (Sacred Books of the East 49, Oxford 1894). Base: a
 * transcription of the page images of archive.org's scan buddhistmahy02cowe (data/raw/gap-12/sbe-fill/<pdf>.fill: "T|"
 * the title, "V|n|" the first line of section n, "P|" a paragraph, "R|" a line run on, "L|" a line set apart); each word
 * checked by a vote of archive.org's OCR of that scan and of two other scans of the 1894 printing (weight 1 each) and
 * of the Delhi photographic reprint (0.5); then every change and doubt read on the images (SBE_READ). Müller's
 * footnotes (mostly readings of other manuscripts) and his note after the Sukhāvatī-vyūha are left out.
 */
const SBE_TEXTS: { key: string; work: string; version: string; book: string; title: string; from: number; to: number; sections: boolean }[] = [
  { key: "sukhavati", work: "sukhavati-smaller", version: "muller-sukhavati", book: "smaller-sukhavati", title: "The Smaller Sukhâvatî-vyûha", from: 124, to: 138, sections: true },
  { key: "heart-larger", work: "heart-sutra", version: "muller-heart", book: "heart-sutra-larger", title: "The Larger Heart Sutra", from: 182, to: 184, sections: false },
  { key: "heart-smaller", work: "heart-sutra", version: "muller-heart", book: "heart-sutra-smaller", title: "The Smaller Heart Sutra", from: 188, to: 189, sections: false },
];
const SBE_WITS: [string, number][] = [
  ["buddhistmahy02cowe", 1],
  ["buddhistmahayana0049vari", 1],
  ["buddhistmahynate0049unse", 1],
  ["mlbd.buddhistmahayana0000vol-49.unse_o9r1", 0.5],
];
/** Readings from the page images ("ref|as the vote has it|as printed"). */
const SBE_READ = String.raw`
`;
const SBE_ODD: string[] = [];

async function sbe() {
  const lines: TLine[] = [];
  const titles = new Map<string, string>();
  for (const T of SBE_TEXTS) {
    let v = 0;
    for (let p = T.from; p <= T.to; p++) {
      let src: string;
      try {
        src = await readFile(rawPath("sbe-fill", `${p}.fill`), "utf8");
      } catch {
        continue;
      }
      for (const row of src.replace(/\r/g, "").split("\n")) {
        if (!row.trim()) continue;
        const m = /^([TVPRLH])\|(?:(\d+)\|)?(.*)$/.exec(row);
        if (!m) throw new Error(`sbe pdf ${p}: bad line ${row}`);
        const t = m[3].trim().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
        if (m[1] === "T") {
          titles.set(T.key, `${titles.get(T.key) ? `${titles.get(T.key)} ` : ""}${t}`);
          continue;
        }
        let join: TLine["join"] = m[1] === "R" ? "run" : m[1] === "L" ? "line" : m[1] === "H" ? "head" : "para";
        if (m[1] === "V") {
          if (+m[2] !== v + 1) throw new Error(`sbe ${T.key}: section ${m[2]} after ${v}`);
          v++;
        } else if (m[1] === "P" && !T.sections) v++;
        // (a paragraph inside a section: a blank line inside its verse; "Adoration to the Omniscient!" before section 1 heads it)
        if (m[1] === "P" && T.sections && v === 0) {
          lines.push({ page: p, t, key: `${T.key} 1:1`, join: "head" });
          continue;
        }
        if (v === 0) throw new Error(`sbe ${T.key}: text before the first verse: ${t}`);
        if (m[1] === "V") join = "para";
        lines.push({ page: p, t, key: `${T.key} 1:${v}`, join });
      }
    }
  }
  const drop = (w: string) => /^[*†‡|}_~]{1,3}$/.test(w) || /^\d{1,3}$/.test(w);
  const { verses, pageOf } = await vote("sbe", lines, SBE_WITS, bardoWord, drop, () => true, true);
  applyRead("sbe", SBE_READ, verses, true);
  await dumps("sbe", verses, pageOf, SBE_ODD);
  for (const [k, t] of titles) console.log(`sbe: ${k}: title as printed: ${t}`);
  const done = new Set<string>();
  for (const T of SBE_TEXTS) {
    if (!done.has(`${T.work}/${T.version}`)) await resetVersion(T.work, T.version);
    done.add(`${T.work}/${T.version}`);
    const vs = [...verses].filter(([k]) => k.startsWith(`${T.key} 1:`)).map(([k, t]) => ({ v: k.split(":")[1], t }));
    await writeBook(T.work, T.version, T.book, [{ title: T.title, verses: vs }], 1, new Set(SBE_ODD));
  }
}

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = {
  bardo,
  sbe,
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
