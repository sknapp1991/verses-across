/**
 * Gap list, batch 11 (docs/missing-texts-gap-list.md, row 6): the first Old Testament Pseudepigrapha from R. H.
 * Charles, ed., The Apocrypha and Pseudepigrapha of the Old Testament in English, vol. 2 (Oxford: Clarendon Press,
 * 1913): the Psalms of Solomon (G. Buchanan Gray's translation) and the Assumption of Moses (Charles's own).
 *
 *   npx tsx scripts/import-gap-11.ts                 (all)
 *   npx tsx scripts/import-gap-11.ts psalms          (some)
 *
 *   psalms    The Psalms of Solomon, tr. G. Buchanan Gray (pp. 631-652): the 18 psalms with Gray's verse figures as
 *             printed (Ryle and James's division); the second numbering he prints in brackets beside them ("17 (15)")
 *             is left out. The psalms' superscriptions, set as headings over them ("A Psalm. Of Solomon. Concerning
 *             Jerusalem."), are the chapter titles. His lines of verse are kept as lines.
 *   assumption  The Assumption of Moses, tr. R. H. Charles (pp. 414-424): 12 chapters, Charles's verse figures as
 *             printed. They stand in the margin, beside the line in which the verse begins, and verses begin mid-line:
 *             where on the line each one begins is given in ASM_STARTS (from the print's own footnote lemmas and
 *             its sentences), with a guard that each start lies on its figure's line.
 *
 * Base: Windows' OCR of the page images of the scan apocryphapseudep0002rhch_w1w3 (300 dpi grey renders of its PDF;
 * the only one of the three archive.org scans whose margins, and so verse figures, are whole on every page); each
 * word settled by a vote of archive.org's OCR of the same scan (weight 1) and of the other scan of the same 1913
 * printing, the Toronto copy (charles2, weight 1, and its second OCR apocryphapseudep02charuoft, weight 0.5: the
 * same page images, so together they count as one and a half readings, never more than the base scan's two);
 * then every line read against the page images (PSALMS_READ, ASM_READ).
 *
 * Charles's signs (vol. 2, list of symbols): ( ) words supplied for clearness, [ ] an interpolation, < > a
 * restoration: kept as printed. † † a corrupt passage: the daggers are left out (as in our Jubilees from Charles), the
 * words between them kept. Thick type marks an emendation of the text: plain text cannot show it, so the emended word
 * stands without its mark (the licenseNote says so). Italics are not shown. Footnotes and introductions left out.
 *
 * Raw: data/raw/gap-11/ (img300/: the base scan's page renders; winocr-charles.txt; <name>-pages.txt, -text.tsv,
 * -doubts.txt, -gaps.txt, -checks.txt, -notes-cut.txt: what the readers worked from). The scans' OCR files are those
 * downloaded for batch 10 (data/raw/gap-10/scans). Damaged type (a broken stroke) is read as intended, a wrong whole
 * letter is kept, decided on 500 dpi crops in two scans. → data/texts/<work>/<version>/<book>/<n>.json
 */
import { writeFileSync } from "node:fs";
import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { cached, ROOT, writeChapter, type Verse } from "./lib/world";
import { daggerNotes } from "./lib/charles-daggers";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { fill, hyphenRule, lineWords, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";

const RAW = "gap-11";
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
    if (!x || ((x.t.match(/\[/g) ?? []).length === (x.t.match(/\]/g) ?? []).length && (x.t.match(/⟨/g) ?? []).length === (x.t.match(/⟩/g) ?? []).length)) throw new Error(`${work}/${book} ${k}: listed as unbalanced brackets, but it is not`);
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

/** A line of the base, and its text's left edge (the first word that is no margin figure) and right edge. */
type PLine = DLine & { textX: number; right: number };

/** Windows' OCR as a base: its lines with their places, page by page. */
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
    const ws = t.trim().split(/\s+/);
    const first = ws.length === bs.length ? ws.findIndex((w) => !/^\(?[\d,.]+\)?$/.test(w)) : 0;
    pages[page].push({ page, x: bs[0][0], top, h: Math.max(...bs.map((b) => b[1] + b[3])) - top, t: t.trim(), boxes: bs, textX: bs[Math.max(0, first)][0], right: Math.max(...bs.map((b) => b[0] + b[2])) });
  }
  return pages;
}

/** What a dump shows for a verse's breaks: " / " a line break, " ¶ " a paragraph break. */
const shown = (t: string) => t.replace(/\n\n/g, " ¶ ").replace(/\n/g, " / ");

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

// ───────────────────────────── a page's lines ─────────────────────────────

/** The first line of a page's footnotes: after a gap wider than the text's, a note's reference ("15 d.", "16b.", "V. 4.", "10-13.", "I. 1."). */
const NOTE_START = /^(?:[IVXL](?: ?[IVXL])*\. ?)?[\dl]{1,2} ?[a-z]?(?:[-—–][\dl]{1,2}[a-z]?)?\. /;
const NOTE_GAP = 50;
/** Pages whose footnotes begin with a note run on from the page before, or a lemma without its figure (seen on the images): their first line. */
const NOTES_AT: Record<number, RegExp> = {
  435: /^appoint\. Text dimittes/,
  439: /^from sunrise to sunset, not/,
  442: /^CCL times, i\. e\./,
  654: /^and Z\) from/,
  655: /^the psalmist, or to the leader/,
  666: /^\(2\) that /,
  668: /^in their cities to their gods/,
  443: /^worthy of the Lord\. Cf\. Wisd/,
  653: /^Esteemed of less account than the least\. Held/,
  659: /^VIII\. TITLE\./,
};

/**
 * A page's lines without its running head (and the specks above it), its footnotes (from the first line that begins
 * as a note does, after a wider gap) and its page figure or signature at the foot. Returns the text lines and the cut.
 */
function charlesBody(ls0: PLine[]) {
  // (Windows' OCR breaks a line in two at a wide space: pieces whose tops lie within a third of a line are one line)
  const merged: PLine[] = [];
  for (const l of ls0.slice().sort((a, b) => a.top - b.top)) {
    const m = merged.find((x) => Math.abs(x.top - l.top) < 14);
    if (!m) {
      merged.push({ ...l });
      continue;
    }
    const [a, b] = m.x <= l.x ? [m, l] : [l, m];
    Object.assign(m, { x: a.x, top: Math.min(a.top, b.top), t: `${a.t} ${b.t}`, boxes: [...a.boxes, ...b.boxes], textX: a.textX, right: Math.max(a.right, b.right) });
  }
  let ls = merged.sort((a, b) => a.top - b.top);
  while (ls.length && ls[0].top < 200) {
    const t = ls[0].t;
    const caps = (t.match(/[A-Z]/g) ?? []).length / Math.max(1, (t.match(/[A-Za-z]/g) ?? []).length);
    if (caps > 0.6 || t.replace(/[^A-Za-z]/g, "").length < 3) ls = ls.slice(1);
    else break;
  }
  let foot = ls.length;
  const page = ls[0]?.page ?? -1;
  for (let i = 1; i < ls.length; i++)
    if (NOTES_AT[page] ? NOTES_AT[page].test(ls[i].t) : ls[i].top - ls[i - 1].top >= NOTE_GAP && NOTE_START.test(ls[i].t)) {
      foot = i;
      break;
    }
  if (NOTES_AT[page] && foot === ls.length) throw new Error(`pdf ${page}: the footnotes' first line not found`);
  const notes = ls.slice(foot);
  ls = ls.slice(0, foot);
  while (ls.length && ls.at(-1)!.t.replace(/[^A-Za-z]/g, "").length < 3 && ls.at(-1)!.t.length <= 6) notes.unshift(ls.pop()!);
  return { lines: ls, notes };
}

/** A line of a text as the walkers leave it: its text (key), and how it joins the line before (a paragraph, a line of verse, or run on). */
type TLine = PLine & { key: string; join: "para" | "line" | "run" };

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
  return { verses, pageOf, words, lines };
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

// ───────────────────────────── Charles, APOT vol. 2 (1913) ─────────────────────────────

const BASE = "winocr-charles";
/** The base scan, as its PDF pages are numbered (its djvu.xml and the renders in img300 alike). */
const BASE_SCAN = "apocryphapseudep0002rhch_w1w3";
const WITS: [string, number][] = [
  [BASE_SCAN, 1],
  ["charles2", 1],
  ["apocryphapseudep02charuoft", 0.5],
];

/** Each text: its key, the PDF page and line it starts at (that line is its first), and where it ends (that line is not in it). */
const TEXTS: { key: string; from: [number, RegExp]; to: [number, RegExp] }[] = [
  { key: "pss", from: [650, /^[I1l]\.$/], to: [672, /^$^/] },
  { key: "asm", from: [433, /^1 ?1? The Testament of Moses/], to: [444, /^$^/] },
];

/** The base lines of one text, each with its join: what the layout says (a line of verse, a paragraph, or run on). */
function textLines(pages: PLine[][], key: string, notesOut: string[]) {
  const T = TEXTS.find((x) => x.key === key)!;
  const out: TLine[] = [];
  let on = false;
  let done = false;
  let psalm = 0;
  let poem = false;
  const rights = new Map<number, number>();
  for (let p = T.from[0]; p <= T.to[0] && !done && pages[p]; p++) {
    const { lines, notes } = charlesBody(pages[p]);
    const right = Math.max(...lines.filter((l) => l.t.length > 40).map((l) => l.right));
    rights.set(p, right);
    const contX = (() => {
      // the left edge of a verse line's turn (the psalms: lines set in under a verse's first line)
      const xs = lines.filter((l) => !/^\(?\d/.test(l.t)).map((l) => l.textX).sort((a, b) => a - b);
      return xs[Math.floor(xs.length / 2)] ?? 0;
    })();
    for (const l of lines) {
      if (p === T.to[0] && T.to[1].test(l.t)) {
        done = true;
        break;
      }
      if (!on && p === T.from[0] && T.from[1].test(l.t)) on = true;
      if (!on) continue;
      const prev = out.at(-1);
      if (key === "pss") {
        // a psalm's heading: "V. A Psalm. Of Solomon." set in the middle of the line
        // (the OCR reads "I." as "1.", "II." as "Il.", "XII." as "X II.")
        const head = /^([IVXLl1](?: ?[IVXLl1])*)\.(?: |$)/.exec(l.t);
        if (head && fromRoman(head[1].replace(/ /g, "").replace(/[l1]/g, "I")) === psalm + 1 && l.x > 300) {
          psalm++;
          out.push({ ...l, key: `pss:title:${psalm}`, join: "para" });
          continue;
        }
        const join = prev && prev.key.includes(":title") ? "para" : prev && !/^\(?\d/.test(l.t) && l.textX > contX + 45 && prev.right > right - 120 ? "run" : "line";
        out.push({ ...l, key, join });
      } else {
        // prose: a line after a short one begins a paragraph (each chapter is one); the hymn of 10:1-10 is set in
        // lines of verse, and the line after it goes on in lines too (as printed, 10:11 follows on the next line)
        if (/And then His kingdom shall appear/.test(l.t)) poem = true;
        // (measured against the right margin of the line's own page: a page turn is no paragraph)
        const short = prev && prev.right < (rights.get(prev.page) ?? right) - 110;
        const join = !prev ? "para" : poem && short ? "line" : short ? "para" : "run";
        if (/And do thou, Joshua/.test(l.t)) poem = false;
        out.push({ ...l, key, join });
      }
    }
    if (on) {
      notesOut.push(`${key}\tpdf ${p}\t${notes[0]?.top ?? 9999}\t${notes[0]?.t ?? "(no notes)"}`);
    }
  }
  if (!on) throw new Error(`${key}: start not found`);
  return out;
}

/** The second numbering in brackets ("(15)", read "(r 5)", "(22,)"): left out, in base and witnesses alike. */
const unbracket = (t: string) => t.replace(/\((?=[^)]*\d)[\dIlrtT ,.]{1,6}\)\s?/g, "");
/** The OCR's habits with this type: specks at a line's edge read as "|", "}", "_", ">" or "~". */
const charlesPre = (t: string) => t.replace(/(^|\s)[|}_~>]+(?=\s)/g, "$1").replace(/\s[|}_>]+(?=\s|$)/g, "").replace(/_+/g, " ");
const charlesWord = (w: string) => w.replace(/^[|}_~]+|[|}_~>»©]+$/g, "");

/**
 * The Psalms of Solomon as the vote and the readers leave them → psalms and verses by the figures the print sets:
 * a psalm's own figure (2, 3, ...) before its verse 1 after the heading, and each verse's figure where the verse
 * begins (in the margin before its first line, or in the line: "O God, 7 when we are in distress").
 */
function psalmsChapters(text: string, titles: Map<number, string>) {
  const toks = text.replace(/\n\n/g, " \u0002 ").replace(/\n/g, " \u0001 ").split(/ +/).filter(Boolean);
  const chapters: Chapter[] = [{ verses: [] }];
  const bad: string[] = [];
  let v = 0;
  let cur: string[] = [];
  const flush = () => {
    const t = cur.join(" ").replace(/ ?\u0001 ?/g, "\n").trim().replace(/^\n+|\n+$/g, "");
    if (v) chapters.at(-1)!.verses.push({ v: String(v), t });
    else if (t) bad.push(`psalms ${chapters.length}: text before verse 1: ${t.slice(0, 80)}`);
    cur = [];
  };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t === "\u0002") {
      flush();
      chapters.push({ verses: [] });
      v = 0;
      if (toks[i + 1] === String(chapters.length) && toks[i + 2] === "1") i++;
      continue;
    }
    if (/^\d{1,2}$/.test(t)) {
      if (+t === v + 2 && PSALM_SKIPS.has(`${chapters.length}:${v + 2}`)) {
        flush();
        v = +t;
        continue;
      }
      if (+t !== v + 1) {
        bad.push(`psalms ${chapters.length}:${v}: figure ${t} where ${v + 1} was due: ...${toks.slice(Math.max(0, i - 6), i + 4).join(" ")}`);
        // (taken as the next figure if it is a few ahead, so one lost figure is one complaint)
        if (+t > v + 1 && +t <= v + 4) {
          flush();
          v = +t;
        } else cur.push(t);
        continue;
      }
      flush();
      v = +t;
      continue;
    }
    cur.push(t);
  }
  flush();
  if (bad.length) throw new Error(bad.join("\n"));
  chapters.forEach((c, i) => {
    const h = titles.get(i + 1);
    if (h) c.title = h;
  });
  return chapters;
}

/** Verses the print numbers past a missing figure ("c:v" of the verse after the gap): 13 has no 6 (both scans of the printing). */
const PSALM_SKIPS = new Set(["13:7"]);

/** Gray's last verse figure in each psalm, as printed (read on the page images). */
const PSALM_LAST = [8, 41, 16, 29, 21, 9, 9, 40, 19, 8, 9, 7, 11, 7, 15, 15, 51, 14];

/**
 * Every line of the Psalms read against the page images of the base scan (300 dpi renders, 500 dpi crops where in
 * doubt), beside the vote's text (data/raw/gap-11/psalms-pages.txt); what differed, fixed here on the settled text
 * ("pss|as the vote has it|as printed"; titles "pss:title:N").
 */
const PSALMS_READ = String.raw`
# pdf 650 (the first verse's figure, the empty brackets and verse 7's figure lost by the OCR)
pss|I cried unto the Lord when I was in distress\nUnto God|1 I cried unto the Lord when I was in distress [ ],\nUnto God
pss|And.. 7\nTheir sins were in secret|And . . .\n7 Their sins were in secret
pss|2 2τ When the sinner waxed|2 1 When the sinner waxed
pss:title:2|Ferusalem|Jerusalem
# (pdf 651-667: the words at a page's end, which the vote had paired with footnote text, now stand as the base reads them: VOTE edges)
# pdf 651 (a line of points after verse 4, set as a line of the verse)
pss|Cast them far from Me;\n5 It was set|Cast them far from Me;\n. . . . . . .\n5 It was set
pss|Sealed(?) (was) their neck, branded(?) (was it)|Sealed (?) (was) their neck, branded (?) (was it)
pss|among the nations.\nAccording to their sins|among the nations.\n7 According to their sins
pss|ro And the heavens were angry|10 And the heavens were angry
pss|r r For no man upon it|11 For no man upon it
pss|as they themselves were wont to do,|as they themselves were wont to do;
# pdf 652 (a speck after "Thou" in 17, not a comma: the Toronto scan's page has none)
pss|17 For Thou, hast rendered|17 For Thou hast rendered
pss|tg Thou hast wiped out|19 Thou hast wiped out
pss|slain on the mountains of Egypt,|Slain on the mountains of Egypt,
# pdf 653
pss|His body(, too,) borne|His body (, too,) borne
pss:title:3|Concerning the righteous. 3|Concerning the righteous.
# pdf 654 (the daggers of 3:2 left out)
pss|Sing and +be wakeful against His awakingf,|Sing and be wakeful against His awaking,
pss|to And the Lord counteth guiltless|10 And the Lord counteth guiltless
pss|2 He addeth sins to sins, while he liveth(?);|12 He addeth sins to sins, while he liveth (?);
# pdf 655 (figure 10 read on a line of its own after its line; 11 lost)
pss|righteous,\n(Even the) man-pleaser who uttereth law guilefully.\n10\nAnd their eyes|righteous,\n10 (Even the) man-pleaser who uttereth law guilefully.\n11 And their eyes
pss|destroy the wisdom of... with words of transgressors.|destroy the wisdom of . . . with words of transgressors.
pss|5 He fills one (house)|15 He fills one (house)
# pdf 656 (a speck between "off" and "the": the Toronto scan's page has none)
pss|tg Let him come home|19 Let him come home
pss|God's anger and vexed Him,|God's anger and vexed Him.
pss|from off.the earth|from off the earth
pss|5 O Lord God, I will praise|5 1 O Lord God, I will praise
# pdf 657 (Gray's italic "Thou" read "7hou", "Zou"; the closing line of 5, set apart without a figure, stays in verse 21)
pss|And 7hou wilt give to me. 11\nBirds and fish|And Thou wilt give to me.\n11 Birds and fish
pss|peoples Zou dost nourish|peoples Thou dost nourish
pss|grudgingly and...;|grudgingly and . . .;
pss:title:6|VI. Hope. Of Solomon.|VI. In Hope. Of Solomon.
# pdf 658
pss|7« Make not Thy dwelling|7 1 Make not Thy dwelling
# pdf 659 (a piece of the footnote on the title, read beside the last line of text, cut)
pss|8 Distress and the sound|8 1 Distress and the sound
pss|Surely(?) God judgeth us;|Surely (?) God judgeth us;
# pdf 660
pss|drunken.\nHe brought him that is from|drunken.\n16 He brought him that is from
pss|17 He decreed(?) war|17 He decreed (?) war
pss|8 The princes of the land|18 The princes of the land
pss|9 They made the rough ways|19 They made the rough ways
pss|walls.\nAs a father (entereth)|walls.\n20 As a father (entereth)
pss|great safety.\nHe captured her fortresses|great safety.\n21 He captured her fortresses
pss|water of uncleanness.\nHe led away|water of uncleanness.\n24 He led away
pss|9 Worthy to be praised is the Lord|29 Worthy to be praised is the Lord
pss|righteousness.\nBehold, now, O God|righteousness.\n30 Behold, now, O God
# pdf 661 (verse figures set in from the margin read as lines of their own; the title's stop is a damaged "." beside a damaged "e")
pss:title:9|For rebuke|For rebuke.
pss|Q; When Israel was led away|9 1 When Israel was led away
pss|who redeemed them, 2\nThey were cast away|who redeemed them,\n2 They were cast away
pss|the word of God,\nThat Thou mightest be justified|the word of God,\n3 That Thou mightest be justified
pss|transgressions:\n3\nFor Thou art a just judge|transgressions:\n4 For Thou art a just judge
pss|Our works are subject to our own choice|7 Our works are subject to our own choice
pss|g And in Thy righteousness Thou visitest|8 And in Thy righteousness Thou visitest
pss|to destruction;\nFor the judgements of the Lord are (given)|to destruction;\n10 For the judgements of the Lord are (given)
pss|(his) house.\n11\nUnto whom art Thou good|(his) house.\n11 Unto whom art Thou good
pss|upon the Lord? 12\nHe cleanseth|upon the Lord?\n12 He cleanseth
pss|acknowledgement;\n13\nFor shame is upon us|acknowledgement;\n13 For shame is upon us
pss|that have sinned? 1;\nThou blessest|that have sinned?\n15 Thou blessest
pss|For Thou didst choose the seed of Abraham|17 For Thou didst choose the seed of Abraham
# pdf 662 (a speck after "And" in 9:18)
pss|upon us, O Lord,\nAnd Thou wilt not reject (us)|upon us, O Lord,\n18 And Thou wilt not reject (us)
pss|concerning us;\nAnd we hope in Thee|concerning us;\n19 And we hope in Thee
pss|IO 1 Happy is the man|10 1 Happy is the man
pss|gladness(?) of Israel|gladness (?) of Israel
pss|Blow ye in Zion on the trumpet|11 1 Blow ye in Zion on the trumpet
pss|(the) saints,\nCause ye to be heard|(the) saints,\n2 Cause ye to be heard
# pdf 663 (12:2-3, the points of omission as printed)
pss|0 Lord, deliver my soul|12 1 O Lord, deliver my soul
pss|2 Manifoldly twisted(?) are|2 Manifoldly twisted (?) are
pss|Even as... a fire that burneth up.....\n3... to fill houses with a lying tongue,\nTo cut down the trees of gladness...\n4 To involve|Even as . . . a fire that burneth up . . .\n3 . . . to fill houses with a lying tongue,\nTo cut down the trees of gladness . . .\n4 To involve
# pdf 664 (13 has no figure 6, in both scans: PSALM_SKIPS; 13:9 "ones," in this scan, the comma's tail broken in the Toronto one)
pss|Secretly(?) is the righteous|Secretly (?) is the righteous
pss|g 10) For the Lord spareth|9 For the Lord spareth
pss|IO But sinners shall be taken|10 But sinners shall be taken
pss|14 x Faithful is the Lord|14 1 Faithful is the Lord
# pdf 665
pss|7 10) But the pious of the Lord|7 But the pious of the Lord
pss:title:15|With a song.|With a Song.
pss|10 ©For the mark of destruction is upon their forehead. 11\nAnd the inheritance|10 For the mark of destruction is upon their forehead.\n11 And the inheritance
# pdf 666 ("God of Israel—" is the turn of the line above, set in under it)
pss|departed from the Lord\nGod of Israel—|departed from the Lord God of Israel—
pss|subject to(?) unprofitable sin|subject to (?) unprofitable sin
pss:title:17|With song.|With Song.
# pdf 667 (a reader's pen line under "a man" in 17:9)
pss|with mercy, 4\nAnd the kingdom of our God|with mercy,\n4 And the kingdom of our God
pss|from the earth,\nIn that there rose up against them|from the earth,\n9 In that there rose up against them
pss|race.\nro\nAccording to their sins|race.\n10 According to their sins
pss|16 And all... Jerusalem,\nAs also the nations...\nAnd the children of the covenant in the midst of the mingled peoples.|16 And all . . . Jerusalem,\nAs also the nations . . .\n17 And the children of the covenant in the midst of the mingled peoples . . .
# pdf 668 (17:30: "the covenant by", put in by the vote from a witness, is not on the page)
pss|8) Over the whole earth|20 Over the whole earth
pss|2; And that he may purge|25 And that he may purge
pss|all sons of the covenant by their God.|all sons of their God.
# pdf 669 (17:38, Gray's empty angle brackets of a restoration: set as "⟨ ⟩")
pss|righteousness. Se/ah.|righteousness. Selah.
pss|to be seen of(?) all the earth|to be seen of (?) all the earth
pss|confidence from(?) a multitude(?) for|confidence from (?) a multitude (?) for
pss|() All nations (shall be)|⟨ ⟩ All nations (shall be)
# pdf 670 (lines that turn under themselves joined; a rule over 18:11, not kept)
pss|. Blessed be they that shall be in those days|50 Blessed be they that shall be in those days
pss|in the gathering\ntogether of the tribes.|in the gathering together of the tribes.
pss|18 Lord, Thy mercy is over|18 1 Lord, Thy mercy is over
pss|only-begotten son, 5\nTo turn back|only-begotten son,\n5 To turn back
pss|for the generation that is\nto come,|for the generation that is to come,
pss|Io A good generation (living)|10 A good generation (living)
pss|(ro) Great is our God|11 Great is our God
# pdf 671
pss|seasons from\nyear to year,|seasons from year to year,
pss|3 In the fear of God (they pursue)|13 In the fear of God (they pursue)
pss|by the command of His Servants|by the command of His servants.
`;

/**
 * The Assumption of Moses: Charles sets his verse figures in the margin beside the line in which each verse begins
 * ("2, 3" where two begin on one line), and his chapter figure before the first. Where in the line each verse begins:
 * its first words, below, read from the print's footnotes (whose lemmas name the words of each verse) and its
 * sentences. The import checks that each start lies on its figure's line (no more than 22 words after it).
 */
const ASM_STARTS: [number, number, string][] = [
  // I. (2: Charles's Latin "qui est bis millesimus ..."; 3 and 4: his note 3 takes in "four hundredth after the departure from Phoenicia")
  [1, 1, "The Testament of Moses"], [1, 2, "that is the two thousand five hundredth"], [1, 3, "[But according to oriental"],
  [1, 4, "when the people had gone forth"], [1, 5, "in the prophecy that was made"], [1, 6, "and he called to him Joshua"],
  [1, 7, "that he might be the minister"], [1, 8, "and that he might bring"], [1, 9, "that it should be given to them"],
  [1, 10, "these words:"], [1, 11, "So saith the Lord"], [1, 12, "For He hath created"], [1, 13, "But He was not pleased"],
  [1, 14, "Accordingly He designed"], [1, 15, "And now I declare"], [1, 16, "And receive thou"], [1, 17, "and thou shalt set these"],
  [1, 18, "that His name should be called"],
  // II.
  [2, 1, "And now they shall go"], [2, 2, "in the which thou shalt bless"], [2, 3, "And it shall come to pass"], [2, 4, "And the twelve tribes"],
  [2, 5, "but the ten tribes"], [2, 6, "And they shall offer sacrifices"], [2, 7, "and seven shall entrench"], [2, 8, "And they shall sacrifice"],
  [2, 9, "And in the house of the Lord"],
  // III. (9: "crying unto heaven" is under note 8; 11: its figure lost by the OCR, restored in ASM_READ)
  [3, 1, "And in those days"], [3, 2, "And he shall burn"], [3, 3, "And he shall cast forth"], [3, 4, "Then the two tribes shall call"],
  [3, 5, "And they shall cry aloud"], [3, 6, "Then the ten tribes shall mourn"], [3, 7, "and they shall say: 'What"], [3, 8, "And all the tribes shall mourn"],
  [3, 9, "and saying: 'God of Abraham"], [3, 10, "Then they"], [3, 11, "'Is not this"], [3, 12, "and assuredly called"], [3, 13, "Behold these things"],
  [3, 14, "Who shall be also in bondage"],
  // IV. (2: the prayer; 4: note 3 takes in "around" and "vanity")
  [4, 1, "Then there shall enter"], [4, 2, "'Lord of all"], [4, 3, "And yet they have gone"], [4, 4, "Regard and have"], [4, 5, "Then God will remember"],
  [4, 6, "And He will put it"], [4, 7, "Then some portions"], [4, 8, "And the two tribes shall continue"], [4, 9, "And the ten tribes shall increase"],
  // V.
  [5, 1, "And when the times of chastisement"], [5, 2, "they themselves also"], [5, 3, "Wherefore it hath been said"], [5, 4, "For they shall not follow"],
  [5, 5, "And many in those times"], [5, 6, "And on this account"],
  // VI. (9: note 8 takes in "who")
  [6, 1, "Then there shall be raised up"], [6, 2, "And an insolent king"], [6, 3, "And he shall cut off"], [6, 4, "He shall slay"], [6, 5, "Then the fear of him"],
  [6, 6, "And he shall execute"], [6, 7, "And he shall beget"], [6, 8, "Into their parts"], [6, 9, "and he shall take them captive"],
  // VII. (2: Charles's note gives the Latin of 2 as "Coguntur ...", "They shall be forced"; 5: "This verse of seven lines is undecipherable": the points alone; 8: note 7 takes in "from sunrise to sunset")
  [7, 1, "And when this is done"], [7, 2, "They shall be forced"], [7, 3, "And, in the time of these"], [7, 4, "And these shall stir up"],
  [7, 5, ". . . Devourers"], [7, 6, "Devourers of the goods"], [7, 7, "but in reality"], [7, 8, "saying: 'We shall have"], [7, 9, "And though their hands"],
  [7, 10, "and they shall say furthermore"],
  // VIII.
  [8, 1, "And there shall come upon them"], [8, 2, "and those who conceal"], [8, 3, "And their wives"], [8, 4, "And others amongst them"],
  [8, 5, "And they shall likewise"],
  // IX. (2: note 1 takes in "seven sons" and "shall speak")
  [9, 1, "Then in that day"], [9, 2, "'Observe, my sons"], [9, 3, "For what nation"], [9, 4, "Now, therefore"], [9, 5, "And ye know"], [9, 6, "Let us fast"],
  [9, 7, "For if we do this"],
  // X. (the hymn of 1-10 in lines; 13 runs on to "consummated", 14 is Moses' sleep, his note 14)
  [10, 1, "And then His kingdom"], [10, 2, "Then the hands of the angel"], [10, 3, "For the Heavenly One"], [10, 4, "And the earth shall tremble"],
  [10, 5, "And the horns of the sun"], [10, 6, "And the sea shall retire"], [10, 7, "For the Most High"], [10, 8, "Then thou, O Israel"],
  [10, 9, "And God will exalt thee"], [10, 10, "And thou shalt look"], [10, 11, "And do thou, Joshua"], [10, 12, "For from my death"],
  [10, 13, "And this is the course"], [10, 14, "And I shall go to sleep"], [10, 15, "Wherefore, Joshua"],
  // XI. (17: note 17 "wrought impiously against")
  [11, 1, "And when Joshua had heard"], [11, 2, "And Moses comforted him"], [11, 3, "And Joshua answered him"], [11, 4, "'Why dost thou comfort me"],
  [11, 5, "⟨But now⟩"], [11, 6, "Or what shall be the sign"], [11, 7, "Or who shall dare"], [11, 8, "For all men when they die"],
  [11, 9, "My lord, thou art departing"], [11, 10, "Or who is there"], [11, 11, "Or who shall pray"], [11, 12, "How therefore am I"],
  [11, 13, "⟨And how⟩"], [11, 14, "For of them there shall be"], [11, 15, "And what wisdom"], [11, 16, "And the kings of the Amorites"],
  [11, 17, "If the enemy"], [11, 18, "For they shall say"], [11, 19, "What shall then become"],
  // XII. (6 begins inside Charles's restoration "⟨into the light. . . . The Lord⟩", as his note 6 lemma "appointed me to ⟨pray⟩" and the figure's line allow)
  [12, 1, "And when Joshua had finished"], [12, 2, "And Moses took his hand"], [12, 3, "'Joshua, do not despise"], [12, 4, "All the nations"],
  [12, 5, "⟨Yea⟩ all things"], [12, 6, "The Lord⟩ hath"], [12, 7, "For not for any virtue"], [12, 8, "For I say unto you"], [12, 9, "The lights of the heaven"],
  [12, 10, "Those, therefore"], [12, 11, "but those who sin"], [12, 12, "But wholly to root out"], [12, 13, "For God will go forth"],
];

/** The Assumption as the vote leaves it (figures in the stream) → chapters and verses, by ASM_STARTS. */
function assumptionChapters(text: string) {
  const toks = text.replace(/\n\n/g, " \u0002 ").replace(/\n/g, " \u0001 ").split(/ +/).filter(Boolean);
  const figs = new Map<string, number>();
  const words: string[] = [];
  let ch = 0;
  let v = 0;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i].replace(/,$/, "");
    if (/^\d{1,2}$/.test(t)) {
      if (+t === ch + 1 && toks[i + 1]?.replace(/,$/, "") === "1") {
        ch++;
        v = 0;
        continue;
      }
      if (+t !== v + 1) throw new Error(`assumption ${ch}:${v}: figure ${toks[i]} where ${v + 1} was due: ...${toks.slice(Math.max(0, i - 6), i + 4).join(" ")}`);
      v++;
      figs.set(`${ch}:${v}`, words.filter((w) => !/^[\u0001\u0002]$/.test(w)).length);
      continue;
    }
    words.push(toks[i]);
  }
  const plain: number[] = []; // plain word k → its place in words
  words.forEach((w, i) => !/^[\u0001\u0002]$/.test(w) && plain.push(i));
  const flat = plain.map((i) => words[i]).join(" ");
  const flatStart = (k: number) => plain.slice(0, k).reduce((n, i) => n + words[i].length + 1, 0);
  if (ASM_STARTS.length !== figs.size) throw new Error(`assumption: ${figs.size} verse figures, ${ASM_STARTS.length} starts`);
  const at: number[] = [];
  let from = 0;
  for (const [c, n, start] of ASM_STARTS) {
    const fig = figs.get(`${c}:${n}`);
    if (fig === undefined) throw new Error(`assumption: no figure for ${c}:${n}`);
    const i = flat.indexOf(start, Math.max(from, flatStart(fig)));
    if (i < 0) throw new Error(`assumption ${c}:${n}: "${start}" not found after its figure`);
    if (i > 0 && flat[i - 1] !== " ") throw new Error(`assumption ${c}:${n}: "${start}" begins inside a word`);
    const w = flat.slice(0, i).split(" ").length - 1;
    if (w - fig > 22) throw new Error(`assumption ${c}:${n}: begins ${w - fig} words after its figure`);
    at.push(w);
    from = i + 1;
  }
  const chapters: Chapter[] = [];
  ASM_STARTS.forEach(([c, n], k) => {
    const a = plain[at[k]];
    const b = k + 1 < at.length ? plain[at[k + 1]] : words.length;
    const t = words
      .slice(a, b)
      .join(" ")
      .replace(/ ?\u0002 ?/g, "\n\n")
      .replace(/ ?\u0001 ?/g, "\n")
      .replace(/^\n+|\n+$/g, "")
      .trim();
    if (!chapters[c - 1]) chapters[c - 1] = { verses: [] };
    chapters[c - 1].verses.push({ v: String(n), t });
  });
  return chapters;
}

/** Every line of the Assumption read against the page images ("asm|as the vote has it|as printed"). */
const ASM_READ = String.raw`
# pdf 433 ("Joshua" ends the page's last line without a stop: checked at 500 dpi)
# pdf 433-443: words broken at a line's end with a verse figure in the margin of the turn ("Deutero- 6, 7 nomy"),
# closed up with the figure set before them (the figures only place the verses, which begin later in the line)
asm|Deutero- 6, 7 nomy:|6, 7 Deuteronomy:
asm|com- 11, 12 manded|11, 12 commanded
asm|compas- 5 sion|5 compassion
asm|judge- 6 ment|6 judgement
asm|fore- 12 fathers?|12 forefathers?
asm|righteous- 18 ness,|18 righteousness,
asm|interces- 7 sion)|7 intercession⟩
asm|com- 8 passion|8 compassion
asm|men- 12 tioned,|12 mentioned,
# pdf 434 (Charles's angle brackets of a restoration, read as round ones)
asm|these words: '(Be strong) and of a good courage|these words: '⟨Be strong⟩ and of a good courage
asm|2: And now they shall go|2 1 And now they shall go
# pdf 435
asm|4kings for eighteen years|4 kings for eighteen years
asm|every form of beast, eve many abominations.|every form of beast, even many abominations.
asm|I And in those days a king|3 1 And in those days a king
asm|2land. And he shall burn|2 land. And he shall burn
# pdf 436 (the figure 11 lost; the daggers of 4:3 left out)
asm|Then they shall remember me, saying|Then they 11 shall remember me, saying
asm|41 Then there shall enter one|4 1 Then there shall enter one
asm|taroundt the gates of strange peoples|around the gates of strange peoples
asm|g fathers. And the ten tribes|9 fathers. And the ten tribes
asm|1 And when the times of chastisement|5 1 And when the times of chastisement
# pdf 437 (angle brackets read as round ones, here and below: every bracket checked on the images)
asm|the altar with the 5 (very) gifts|the altar with the 5 ⟨very⟩ gifts
# pdf 438 (7:2 and 7:5, Charles's points after a stop, spaced as printed; 7:5 is the points alone, his note: "This verse of seven lines is undecipherable")
asm|beget children, (who) succeeding him|beget children, ⟨who⟩ succeeding him
asm|the (second) course shall be (ended),|the ⟨second⟩ course shall be ⟨ended⟩,
asm|They shall be forced.... And, in the time|They shall be forced. . . . And, in the time
asm|gluttons, gourmands.... Devourers of the goods of the (poor)|gluttons, gourmands. . . . Devourers of the goods of the ⟨poor⟩
asm|but iz reality to destroy them|but in reality to destroy them
# pdf 439
asm|in the place (where I stand')...|in the place ⟨where I stand'⟩ . . .
asm|t And there shall come upon them|8 1 And there shall come upon them
# pdf 440-441 (the hymn 10:1-10 in lines, as printed; the figures 10 and 1, 5, 7, 9, 10, 11 and 12 lost; the daggers of 10:8, 9 left out; 10:9 "thee," checked at 500 dpi)
asm|9 Then in that day there shall be|9 1 Then in that day there shall be
asm|avenged before the Lord.\nAnd then His kingdom|avenged before the Lord.\n10 1 And then His kingdom
asm|And the hills shall he shaken and. fall.\nAnd the horns of the sun|And the hills shall be shaken and fall.\n5 And the horns of the sun
asm|dry up.\nFor the Most High will arise|dry up.\n7 For the Most High will arise
asm|be endedt.\nAnd God will exalt thee.|be ended.\n9 And God will exalt thee,
asm|habitation.\nAnd thou shalt look from on high|habitation.\n10 And thou shalt look from on high
asm|confess thy Creator.\nAnd do thou, Joshua (the son of) Nun, keep these words and this book; For from my death\n\n13 [assumption]|confess thy Creator.\n11, 12 And do thou, Joshua (the son of) Nun, keep these words and this book; For from my death 13 [assumption]
# pdf 442
asm|Nun, (be strong and) be of good courage; (for) God hath chosen (thee) to be|Nun, ⟨be strong and⟩ be of good courage; ⟨for⟩ God hath chosen ⟨thee⟩ to be
asm|this people? (But now) what place|this people? ⟨But now⟩ what place
asm|ground. (And how) shall I supply|ground. ⟨And how⟩ shall I supply
asm|600,000 (men), for these|600,000 ⟨men⟩, for these
asm|1s thy prayers, (my) lord Moses.|15 thy prayers, (my) lord Moses.
asm|in the house (of the Lord)? And the kings|in the house ⟨of the Lord⟩? And the kings
# pdf 443 (12:5-6: one restoration runs over the verse's end, "⟨into the light. . . . The Lord⟩": ODD_BRACKETS)
asm|forth. (Yea) all things|forth. ⟨Yea⟩ all things
asm|brought forward (into the 6 light.... The Lord) hath|brought forward ⟨into the 6 light. . . . The Lord⟩ hath
asm|appointed me to (pray) for their sins and (make 7 intercession⟩|appointed me to ⟨pray⟩ for their sins and 7 ⟨make intercession⟩
asm|by the oath which...|by the oath which . . .
# the figures of chapters 6, 7, 11 and 12 (or of their verse 1) lost by the OCR
asm|1 Then there shall be raised up|6 1 Then there shall be raised up
asm|7 And when this is done|7 1 And when this is done
asm|And when Joshua had heard|11 1 And when Joshua had heard
asm|1, 2 And when Joshua had finished|12 1, 2 And when Joshua had finished
asm|of His right to hand. Those|of His right 10 hand. Those
`;

/** Verses whose double quotation marks or square brackets the print leaves unbalanced. */
/** (11:16-17: the Amorites' words run from one verse into the next; 12:5-6: Charles's restoration "⟨into the light. . . . The Lord⟩" likewise) */
const ODD_QUOTES: string[] = ["asm 11:16", "asm 11:17"];
const ODD_BRACKETS: string[] = ["asm 12:5", "asm 12:6"];

async function settleAll() {
  const pages = await winocrLines(BASE);
  const notes: string[] = [];
  const lines = [...textLines(pages, "asm", notes), ...textLines(pages, "pss", notes)]; // (in page order: the witnesses are aligned in order)
  await writeFile(rawPath("charles-notes-cut.txt"), notes.join("\n") + "\n");
  const drop = (w: string) => /^[*†‡|}_~]{1,3}$/.test(w);
  const { verses } = await vote("charles", lines, WITS, charlesWord, drop, (t) => charlesPre(unbracket(t)));
  return verses;
}

let settled: Map<string, string> | undefined;
const texts = async () => (settled ??= await settleAll());

async function psalms() {
  const v = new Map(await texts());
  applyRead("psalms", PSALMS_READ, v, true);
  const titles = new Map<number, string>();
  for (const [k, t] of v) {
    const m = /^pss:title:(\d+)$/.exec(k);
    if (m) titles.set(+m[1], t.replace(/^[IVXLl1](?: ?[IVXLl1])*\.\s*/, ""));
  }
  await writeFile(rawPath("psalms-stream.txt"), v.get("pss")! + "\n");
  const chapters = psalmsChapters(v.get("pss")!, titles);
  const flatV = new Map<string, string>();
  chapters.forEach((c, i) => c.verses.forEach((x) => flatV.set(`pss ${i + 1}:${x.v}`, x.t)));
  await dumps("psalms", flatV, ODD_QUOTES);
  chapters.forEach((c, i) => {
    const skips = [...PSALM_SKIPS].filter((k) => k.startsWith(`${i + 1}:`)).length;
    if (c.verses.at(-1)!.v !== String(PSALM_LAST[i]) || c.verses.length !== PSALM_LAST[i] - skips) throw new Error(`psalms ${i + 1}: verses up to ${c.verses.at(-1)!.v} (${c.verses.length}), ${PSALM_LAST[i]} printed`);
  });
  await writeBook(WORK, VERSION, "pss", chapters, 18, new Set(ODD_QUOTES), new Set(ODD_BRACKETS));
}

async function assumption() {
  const v = new Map(await texts());
  applyRead("assumption", ASM_READ, v, true);
  await writeFile(rawPath("assumption-stream.txt"), v.get("asm")! + "\n");
  if (!ASM_STARTS.length) return;
  const chapters = assumptionChapters(v.get("asm")!);
  const flatV = new Map<string, string>();
  chapters.forEach((c, i) => c.verses.forEach((x) => flatV.set(`asm ${i + 1}:${x.v}`, x.t)));
  await dumps("assumption", flatV, ODD_QUOTES);
  await writeBook(WORK, VERSION, "asm", chapters, 12, new Set(ODD_QUOTES), new Set(ODD_BRACKETS));
}

const WORK = "ot-pseudepigrapha";
/** One version: Charles's edition (each book's translator in the catalog entry). */
const VERSION = "charles-apot";

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = {
  psalms,
  assumption,
};

async function main() {
  const want = process.argv.slice(2);
  for (const w of want) if (!ALL[w]) throw new Error(`unknown job ${w}`);
  // (only this batch's books: later batches add books to the same version)
  if (!want.length) for (const book of ["pss", "asm"]) await rm(path.join(ROOT, "data", "texts", WORK, VERSION, book), { recursive: true, force: true });
  for (const [name, fn] of Object.entries(ALL)) if (!want.length || want.includes(name)) await fn();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
