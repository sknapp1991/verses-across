/**
 * Gap list, batch 15: the Letter of Aristeas, tr. Herbert T. Andrews, in R. H. Charles, ed., The Apocrypha and
 * Pseudepigrapha of the Old Testament in English, vol. 2 (Oxford: Clarendon Press, 1913), pp. 94-122 (his
 * introduction, pp. 83-93, and all notes left out).
 *
 *   npx tsx scripts/import-gap-15.ts
 *
 * Method and hard checks as scripts/import-gap-11.ts (the same volume). Base: Windows' OCR of 300 dpi grey renders
 * of the scan apocryphapseudep0002rhch_w1w3; each word settled by a vote of archive.org's OCR of the same scan
 * (weight 1), of the Toronto copy of the same printing (charles2, weight 1) and of its second OCR
 * (apocryphapseudep02charuoft, weight 0.5); then every line read against the page images (READ).
 *
 * The print has no chapters and no headings within the text: one chapter. Its figures 1-322 (the Greek sections)
 * stand in the margin beside the line in which a section begins; where on the line each begins is given in STARTS,
 * with a guard that each start lies within 22 words after its figure (verses 1:17 and 1:18 share one round bracket). Daggers (a corrupt passage) are left out, the words kept.
 * Italics are not shown. Single quotation marks as printed, straight, closed up to their words.
 *
 * Raw: data/raw/gap-15/ (img300/, winocr-charles.txt, aristeas-pages.txt, -doubts.txt, -gaps.txt, -checks.txt,
 * -notes-cut.txt). The scans are those downloaded for batch 10 (data/raw/gap-10/scans).
 */
import { writeFileSync } from "node:fs";
import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { cached, ROOT, writeChapter, type Verse } from "./lib/world";
import { daggerNotes } from "./lib/charles-daggers";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { fill, hyphenRule, lineWords, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";

const RAW = "gap-15";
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
  if (!oddBracketsOk && (t.match(/\(/g) ?? []).length !== (t.match(/\)/g) ?? []).length) throw new Error(`${where}: unbalanced round brackets: ${t.slice(0, 160)}`);
  if (!oddBracketsOk && (t.match(/[<⟨]/g) ?? []).length !== (t.match(/[>⟩]/g) ?? []).length) throw new Error(`${where}: unbalanced angle brackets: ${t.slice(0, 160)}`);
  // note figures or marks left glued to a word or a stop; the daggers, which are left out
  if (/[a-z][,;:.!?'"\])]?\d|\d[a-z]|[A-Za-z][,;:.][!?*†‡]|\*|†|‡/i.test(t.replace(/\b\d+(?:st|nd|rd|th)\b/g, ""))) throw new Error(`${where}: a figure or mark stuck to a word (a note mark? a dagger?): ${t.slice(0, 160)}`);
  // points of omission are always spaced in this print (". . ."): run together, they are the OCR's or a witness's
  if (/\.\.\.|\w\.\.(?!\.)/.test(t)) throw new Error(`${where}: unspaced points of omission: ${t.slice(0, 160)}`);
  // a lone figure left in a verse (a verse number the split did not take)
  if (/(?:^|\s)\(?\d{1,3}\)?(?=\s(?!million)|,(?!\d{3})|$)/.test(t)) throw new Error(`${where}: a lone figure (a verse number left in the text?): ${t.slice(0, 160)}`);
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
    if (!x || ((x.t.match(/\(/g) ?? []).length === (x.t.match(/\)/g) ?? []).length && (x.t.match(/\[/g) ?? []).length === (x.t.match(/\]/g) ?? []).length && (x.t.match(/⟨/g) ?? []).length === (x.t.match(/⟩/g) ?? []).length)) throw new Error(`${work}/${book} ${k}: listed as unbalanced brackets, but it is not`);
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

// ───────────────────────────── Charles, APOT vol. 2 (1913), pdf 113-141 ─────────────────────────────

const BASE = "winocr-charles";
const WITS: [string, number][] = [
  ["apocryphapseudep0002rhch_w1w3", 1],
  ["charles2", 1],
  ["apocryphapseudep02charuoft", 0.5],
];
const FIRST = 113;
const LAST = 141;

/** A page's lines without its running head, its footnotes (from the first wide gap down) and its page figure. */
function body(ls0: PLine[]) {
  const merged: PLine[] = [];
  for (const l of ls0.slice().sort((a, b) => a.top - b.top)) {
    const m = merged.find((x) => Math.abs(x.top - l.top) < 18);
    if (!m) {
      merged.push({ ...l });
      continue;
    }
    const [a, b] = m.x <= l.x ? [m, l] : [l, m];
    Object.assign(m, { x: a.x, top: Math.min(a.top, b.top), t: `${a.t} ${b.t}`, boxes: [...a.boxes, ...b.boxes], textX: a.textX, right: Math.max(a.right, b.right) });
  }
  let ls = merged.sort((a, b) => a.top - b.top);
  while (ls.length && /THE|ARISTEAS|LETTER/.test(ls[0].t) && ls[0].t === ls[0].t.replace(/[a-z]{3}/, "")) ls = ls.slice(1);
  let foot = ls.length;
  for (let i = 1; i < ls.length; i++)
    if (ls[i].top - ls[i - 1].top >= NOTE_GAP) {
      foot = i;
      break;
    }
  return { lines: ls.slice(0, foot), notes: ls.slice(foot) };
}
const NOTE_GAP = 52;

type TL = TLine;
/** The base lines, each with its join: a paragraph (its first line set in) or run on. */
function textLines(pages: PLine[][], notesOut: string[]) {
  const out: TL[] = [];
  for (let p = FIRST; p <= LAST; p++) {
    const { lines, notes } = body(pages[p]);
    // the left edge of the text (the margin figures aside); a line's text begins at its first box not out in the margin
    const xs = lines.map((l) => l.textX).sort((a, b) => a - b);
    const left = xs[Math.floor(xs.length / 2)];
    for (const l of lines) {
      const tx = (l.boxes.find((b) => b[0] >= left - 20) ?? l.boxes[0])[0];
      out.push({ ...l, key: "ar", join: !out.length || tx > left + 20 ? "para" : "run" });
    }
    notesOut.push(`pdf ${p}\t${lines.length} text lines\tlast: ${lines.at(-1)?.t}\tfirst note: ${notes[0]?.t ?? "(no notes)"}`);
  }
  return out;
}

/** The OCR's habits with this type: specks at a line's edge read as "|", "}", "_", ">" or "~". */
const charlesPre = (t: string) => t.replace(/(^|\s)[|}_~>]+(?=\s)/g, "$1").replace(/\s[|}_>]+(?=\s|$)/g, "").replace(/_+/g, " ");
const charlesWord = (w: string) => w.replace(/^[|}_~]+|[|}_~>»©]+$/g, "");

/** Every line read against the page images ("ar|as the vote has it|as printed"). */
const READ = String.raw`
# pdf 113: "SINCE" is the first word in small capitals
ar|1 SINCE I have|1 Since I have
# pdf 114 (the daggers of 7 left out; italics are words like any other)
ar|are there zz the library?|are there in the library?
ar|and he replied, More than two hundred|and he replied, 'More than two hundred
# pdf 115
ar|Zeus or 16 Dis, This name|Zeus or 16 Dis. This name
ar|—¢he king raised|—the king raised
# pdf 115 (figures 13, 15 ("5") and 17 lost or cut by the OCR)
ar|Jews to Egypt amounted|13 Jews to Egypt amounted
ar|allow 5 our deeds|allow 15 our deeds
ar|After a brief interval|17 After a brief interval
# pdf 119 (figure 57)
ar|They made the table two cubits|57 They made the table two cubits
# pdf 131 (the opening mark of an answer)
ar|And he said, If you are fair|And he said, 'If you are fair
# pdf 116 (figure 21 lost by the OCR; a speck after "devastation")
ar|I think it will be useful|21 I think it will be useful
ar|devastation. of their land|devastation of their land
# pdf 117-119 (daggers; the italic "Jewish" read "yezvish"; 44 and its "I" read "441")
ar|lived tand are living|lived and are living
ar|emancipation of the yezvish captives|emancipation of the Jewish captives
ar|441 will consent|44 I will consent
ar|many 45 (ways).|many 45 ⟨ways⟩.
ar|long (one cubit broad) one|long ⟨one cubit broad⟩ one
ar|no lack of means}.|no lack of means.
ar|presented dy the finished work|presented by the finished work
ar|in the yetvish Scriptures|in the Jewish Scriptures
# pdf 120-121
ar|What Iam describing|What I am describing
ar|+Of the two sides|Of the two sides
ar|gaze of the spectatort.|gaze of the spectator.
ar|one approached it}.|one approached it.
ar|perfora- 62 tions 7 the stones|62 perforations in the stones
ar|telaborately engraved|elaborately engraved
ar|negli- 52 gently.|52 negligently.
ar|Ofthe mixing bowls|Of the mixing bowls
ar|wrought (in gold), and|wrought ⟨in gold⟩, and
ar|two firkins each..|two firkins each.
ar|as they stood. before him|as they stood before him
ar|precious stones init.|precious stones in it.
# pdf 122 (88 read "$8", 91 read "gt"; "spct" is a printer's slip, a wrong letter, kept as printed)
ar|$8 ankles.|88 ankles.
ar|of an gt eye.|of an 91 eye.
ar|allotted tohim.|allotted to him.
# pdf 123-125 (figures 100 and 101 lost; daggers; "iz" italic "in")
ar|plate of gold... having|plate of gold . . . having
ar|But in order that we might|100 But in order that we might
ar|guarding the temple precincts|101 guarding the temple precincts
ar|between them now the cross|between them now the cross
ar|are more frequented}.|are more frequented.
ar|and tsome people|and some people
ar|from settling zz the city|from settling in the city
ar|especially (those which are contiguous to the land of Judea).|especially ⟨those which are contiguous to the land of Judea⟩.
ar|Originally (the country) contained|Originally ⟨the country⟩ contained
ar|from any ofthem.|from any of them.
ar|rule, tsince by|rule, since by
ar|entering the districtf.|entering the district.
# pdf 126-129 (a broken e, "hc"; "siz", "xot", "az" italic)
ar|effects of siz and|effects of sin and
ar|are men xot of God|are men not of God
ar|remembering (our own creation),|remembering ⟨our own creation⟩,
ar|presence az once.|presence at once.
ar|as soon 77 as he saw|as soon 177 as he saw
ar|between man and man,'|between man and man.'
# pdf 130
ar|prepared (for you) in|prepared ⟨for you⟩ in
ar|after the Fews, and|after the Jews, and
ar|cities (as) have (special) customs|cities ⟨as⟩ have ⟨special⟩ customs
ar|look after Yezvish guests|look after Jewish guests
ar|a pause zz the banquet|a pause in the banquet
# pdf 131-133 (figures 211 and 212 lost)
ar|harmful i their requests|harmful in their requests
ar|leads us to the goal.|leads us to the goal.'
ar|The king signified his agreement and said to another 'What is the essence|211 The king signified his agreement and said to another 'What is the essence
ar|The king praised him and asked another man How his deliberations|212 The king praised him and asked another man How his deliberations
ar|himself 2 righteousness|himself in righteousness
ar|the réle, which|the rôle, which
# pdf 134-137 (figures 271 and 277)
ar|And he said, The soul is|And he said, 'The soul is
ar|banished for acrime.|banished for a crime.
ar|To act well at all times|'To act well at all times
ar|'In the misfortunes that befall our friends, he replied,' when|'In the misfortunes that befall our friends,' he replied, 'when
ar|1 The king said that he had answered wisely|271 The king said that he had answered wisely
ar|273. Theking graciously|273 The king graciously
ar|27; The king loudly applauded|277 The king loudly applauded
# pdf 138-140 (figure 307 lost; the foot of pdf 140 read "and translates, when")
ar|As I have already said, they met|307 As I have already said, they met
ar|his eyes. and translates, when|his eyes. And when
# paragraph starts and spacing, from the images
ar|Chabrias.... Of|Chabrias. . . . Of
ar| 243 And having accorded|\n\n243 And having accorded
ar|for a king?\n\n'The friendship|for a king? 'The friendship
ar|Sab- 49 bataeus|49 Sabbataeus
# second proofread, every line against the images
# pdf 114: the dagger after "most learned" read "t"
ar|most learned t land|most learned land
# pdf 130: a speck after "all" (the Toronto copy has no comma)
ar|first of all, pay|first of all pay
# pdf 132: "I" lost by the OCR
ar|and then will stop|and then I will stop
# pdf 138 and 141: full stops read as commas
ar|these qualities,'|these qualities.'
ar|much time upon it,|much time upon it.
`;

/** Where in its figure's line each section begins: its first words. */
// A section begins at the first sentence on or after its figure's line start; where that line holds no new
// sentence, at the line start or the nearest clause.
const STARTS: [number, string][] = [
  [1, "Since I have collected material for"],
  [2, "a quality which is the highest"],
  [3, "It was my devotion to the"],
  [4, "This embassy then I undertook with"],
  [5, "since I am convinced"],
  [6, "On a former occasion, too, I"],
  [7, "As you are so eager to"],
  [8, "For neither the pleasure derived from"],
  [9, "Demetrius of Phalerum, the president of"],
  [10, "and he replied, 'More than two"],
  [11, "'What is to prevent you from"],
  [12, "Thinking that the time had come"],
  [13, "Of these he armed thirty thousand"],
  [14, "As I have already said Ptolemy"],
  [15, "Since the law which we wish"],
  [16, "This name was very appropriately bestowed"],
  [17, "After a brief interval, while I"],
  [18, "since I was assured"],
  [19, "'It is a small boon indeed,'"],
  [20, "that twenty drachmae"],
  [21, "I think it will be useful"],
  [22, "The decree of the king ran"],
  [23, "We think that it was against"],
  [24, "Wherefore since it is acknowledged that"],
  [25, "For we consider that it will"],
  [26, "When the decree was brought to"],
  [27, "The grant for the redemption amounted"],
  [28, "When this had been done, he"],
  [29, "The following is a copy of"],
  [30, "The books of the law of"],
  [31, "It is necessary that these should"],
  [32, "If it please you, O king,"],
  [33, "When this memorial had been presented,"],
  [34, "I shall give you a full"],
  [35, "'King Ptolemy sends"],
  [36, "and many more who came"],
  [37, "and more particularly"],
  [38, "Now since I am anxious to"],
  [39, "It will be a kindness on"],
  [40, "I have sent Andreas, the chief"],
  [41, "To this letter Eleazar replied appropriately"],
  [42, "I summoned together the whole people"],
  [43, "These gifts were brought to me"],
  [44, "I will consent to everything which"],
  [45, "Immediately therefore I offered sacrifices on"],
  [46, "In the presence of all the"],
  [47, "The following are the names of"],
  [48, "Of the fourth tribe, Jonathan, Abraeus,"],
  [49, "Of the sixth tribe, Judas, Joseph,"],
  [50, "Of the tenth tribe, Jeremiah, Eleazar,"],
  [51, "I will now proceed to redeem"],
  [52, "First of all I will give"],
  [53, "And when they described the measurements,"],
  [54, "He was desirous that his gift"],
  [55, "He did not suppose that it"],
  [56, "At the same time he ordered"],
  [57, "They made the table two cubits"],
  [58, "And they made a border of"],
  [59, "For it was triangular in shape"],
  [60, "Now the upper edge of the"],
  [61, "For the sake of security they"],
  [62, "At the sides they were clamped"],
  [63, "And under the stones which had"],
  [64, "And after the crown of fruit"],
  [65, "They made and fastened under the"],
  [66, "On the table itself they engraved"],
  [67, "And next to the 'maeander' there"],
  [68, "They made the feet of the"],
  [69, "The basis of the foot on"],
  [70, "And they made the foot appear"],
  [71, "And they made the top of"],
  [72, "For since the king did not"],
  [73, "Of the mixing bowls, two were"],
  [74, "Then there was a 'maeander' a"],
  [75, "In the middle, small shields which"],
  [76, "Such then was the construction of"],
  [77, "But it is impossible to describe"],
  [78, "The impressions produced by the spectacle"],
  [79, "The golden vials they engraved in"],
  [80, "In a word it may be"],
  [81, "For oftentimes he would neglect his"],
  [82, "There was no stint of precious"],
  [83, "I have given you this description"],
  [84, "On the summit the temple had"],
  [85, "It was obvious that no expense"],
  [86, "The style of the curtain too"],
  [87, "The construction of the altar was"],
  [88, "The Temple faces the east and"],
  [89, "And there is an inexhaustible supply"],
  [90, "And all these were fastened with"],
  [91, "Such is my opinion with regard"],
  [92, "The ministration of the priests is"],
  [93, "For they take up with both"],
  [94, "There is a special place set"],
  [95, "The most complete silence reigns so"],
  [96, "We were greatly astonished, when we"],
  [97, "He was girded with a girdle"],
  [98, "On his head he wore a"],
  [99, "Their appearance created such awe and"],
  [100, "But in order that we might"],
  [101, "so that if there"],
  [102, "The towers were guarded too by"],
  [103, "They were also very careful when"],
  [104, "And they asserted that they were"],
  [105, "The size of the city is"],
  [106, "For the ground ascends, since the"],
  [107, "It was not without reason that"],
  [108, "and an abundant harvest"],
  [109, "The same thing happened in Alexandria,"],
  [110, "and so to prevent"],
  [111, "And since he considered the matter"],
  [112, "I have permitted this digression because"],
  [113, "Wherefore they rightly recognise that the"],
  [114, "A great quantity of spices and"],
  [115, "It possesses too suitable and commodious"],
  [116, "The river Jordan, as it is"],
  [117, "Other mountain torrents, as they are"],
  [118, "The country is encircled by a"],
  [119, "We were told that from the"],
  [120, "in order to prevent"],
  [121, "I shall describe the work of"],
  [122, "They were specially qualified therefore for"],
  [123, "And one could observe how they"],
  [124, "And although we promised to give"],
  [125, "For I have heard of a"],
  [126, "And he frequently asserted upon oath"],
  [127, "For, he explained, the good life"],
  [128, "It is worth while to mention"],
  [129, "When we asked why, since there"],
  [130, "he began his reply"],
  [131, "Our Lawgiver first of all laid"],
  [132, "For he proved first of all"],
  [133, "Working out these truths carefully and"],
  [134, "Beginning from this starting point he"],
  [135, "For when they have made statues"],
  [136, "For it would be utterly foolish"],
  [137, "and so it is"],
  [138, "Why need we speak of other"],
  [139, "'Now our Lawgiver being a wise"],
  [140, "Hence the leading Egyptian priests having"],
  [141, "Among our people such things are"],
  [142, "Therefore lest we should be corrupted"],
  [143, "For though, speaking generally, all things"],
  [144, "For you must not fall into"],
  [145, "For all the birds that we"],
  [146, "But the birds which are forbidden"],
  [147, "And not only so, but"],
  [148, "Our legislator taught us therefore that"],
  [149, "For since it is considered unseemly"],
  [150, "Wherefore all the rules which he"],
  [151, "For the strength of our whole"],
  [152, "For most other men defile themselves"],
  [153, "But we have been kept separate"],
  [154, "For the act of chewing the"],
  [155, "wherefore he exhorts us in the"],
  [156, "and the separation"],
  [157, "Wherefore he exhorts us to remember"],
  [158, "For in the matter of meats"],
  [159, "And upon our hands, too, he"],
  [160, "He bids men also, when lying"],
  [161, "The excellency of the analogy in"],
  [162, "For by means of the directions"],
  [163, "In the case of the wild"],
  [164, "Mice defile and damage everything, not"],
  [165, "The weasel class, too, is peculiar:"],
  [166, "And it is for this reason"],
  [167, "Then I said 'I suppose you"],
  [168, "'Yes,' he replied, 'these are the"],
  [169, "And so concerning meats and things"],
  [170, "He seemed to me to have"],
  [171, "I think that these particulars with"],
  [172, "And Eleazar, after offering the sacrifice,"],
  [173, "And when we reached Alexandria, the"],
  [174, "The king was very anxious to"],
  [175, "Now this excited general surprise, for"],
  [176, "When they entered with the gifts"],
  [177, "And when they had taken the"],
  [178, "And when all, the envoys and"],
  [179, "He commanded them to put the"],
  [180, "I have enacted that this day,"],
  [181, "Therefore I shall be glad to"],
  [182, "And Nicanor summoned the lord high"],
  [183, "All the stores which were under"],
  [184, "Therefore he dispensed with the services"],
  [185, "and may He grant"],
  [186, "All the arrangements for service at"],
  [187, "Taking an opportunity afforded by a"],
  [188, "After pondering for a moment he"],
  [189, "The king praised the answer and"],
  [190, "The king complimented this man, too,"],
  [191, "After expressing his agreement with the"],
  [192, "And you will do this if"],
  [193, "The king praised the man warmly"],
  [194, "Welcoming this answer, he asked another"],
  [195, "This man the king praised and"],
  [196, "The king exclaimed that the man"],
  [197, "The king expressed his agreement with"],
  [198, "Delighted with the man's reply, the"],
  [199, "Thereupon he asked the man, What"],
  [200, "When all had signified by their"],
  [201, "And Menedemus, the philosopher of Eretria,"],
  [202, "When the king had nodded his"],
  [203, "On the following day they sat"],
  [204, "He began to open the conversation"],
  [205, "After a brief reflection, the man"],
  [206, "The king bestowed praise upon him"],
  [207, "The king received the answer with"],
  [208, "The king praised him and asked"],
  [209, "The king received the answer with"],
  [210, "Having signified his approval, the king"],
  [211, "The king signified his agreement and"],
  [212, "The king praised him and asked"],
  [213, "Having praised him, the king asked"],
  [214, "For our souls possess the feeling"],
  [215, "So far as it is possible"],
  [216, "For the mind mostly busies itself"],
  [217, "The king bestowed praise on the"],
  [218, "How can I avoid"],
  [219, "For you must not appear to"],
  [220, "When the king had applauded loud"],
  [221, "On the following day, the same"],
  [222, "What is the highest"],
  [223, "It is probable that most men"],
  [224, "Pleased with these words, the king"],
  [225, "The king praised the man in"],
  [226, "Having praised this answer the king"],
  [227, "The king expressed his approval and"],
  [228, "Having expressed his agreement with the"],
  [229, "The king spoke kindly to him"],
  [230, "The king in the most gracious"],
  [231, "But if any man does fail,"],
  [232, "Delighted with these words, the king"],
  [233, "But we must pray to God"],
  [234, "The king bestowed great praise upon"],
  [235, "With loud voice the king greeted"],
  [236, "On the following day the same"],
  [237, "The king expressed approval and asked"],
  [238, "The king spoke kindly to the"],
  [239, "The king expressed agreement and asked"],
  [240, "The king praised him and asked"],
  [241, "The king acknowledged the man's answer"],
  [242, "for it is only"],
  [243, "And having accorded to him the"],
  [244, "The king expressed his approval and"],
  [245, "The king gave a kindly reception"],
  [246, "Having bestowed praise upon him, the"],
  [247, "But God will incline your mind,"],
  [248, "And on the next day, when"],
  [249, "The king said that he had"],
  [250, "After listening to this man, the"],
  [251, "For the successful conduct of life"],
  [252, "The king expressed his agreement and"],
  [253, "Delighted with these words, the king"],
  [254, "What need was there for wrath,"],
  [255, "The king said that he had"],
  [256, "The king said that this man"],
  [257, "The king signified his consent and"],
  [258, "Having expressed his approval at this"],
  [259, "For observing how God provides for"],
  [260, "The king said that this man,"],
  [261, "Since it is from these, O"],
  [262, "And the next day the banquet"],
  [263, "'How can a man"],
  [264, "The king spoke kindly to him"],
  [265, "The king praised him and asked"],
  [266, "The king praised him and inquired"],
  [267, "The king said that he had"],
  [268, "The king was delighted by this"],
  [269, "The king said that he had"],
  [270, "The king gave his confirmation to"],
  [271, "The king said that he had"],
  [272, "The king spoke words of encouragement"],
  [273, "The king graciously acknowledged the answer"],
  [274, "For you never fail to make"],
  [275, "On the seventh day much more"],
  [276, "and he replied, 'By noticing carefully"],
  [277, "The king loudly applauded the answer"],
  [278, "Hence, injustice springs up and a"],
  [279, "The king said that he had"],
  [280, "The king said that this man,"],
  [281, "The king loudly acclaimed the answer"],
  [282, "The king said that he had"],
  [283, "The king expressed his approval and"],
  [284, "The king spoke enthusiastically to the"],
  [285, "For there is some edification to"],
  [286, "The king, pleased with the words"],
  [287, "since such men"],
  [288, "Delighted with the reply, the king"],
  [289, "'He who is best"],
  [290, "But, as I have said, a"],
  [291, "The king spent some time in"],
  [292, "These results are achieved through the"],
  [293, "And when he ceased, loud and"],
  [294, "I have profited much by the"],
  [295, "I have written at length and"],
  [296, "For though the questioner had given"],
  [297, "But it is unseemly to misrepresent"],
  [298, "For it is the custom, as"],
  [299, "For on the following day the"],
  [300, "I obtained therefore, as has been"],
  [301, "Three days later Demetrius took the"],
  [302, "So they set to work comparing"],
  [303, "And the session lasted until the"],
  [304, "Everything they wanted was furnished for"],
  [305, "And as is the custom of"],
  [306, "and I put the question"],
  [307, "As I have already said, they"],
  [308, "When the work was completed, Demetrius"],
  [309, "They bestowed warm praise upon Demetrius,"],
  [310, "After the books had been read,"],
  [311, "And when the whole company expressed"],
  [312, "When the matter was reported to"],
  [313, "And he replied, 'Because the law"],
  [314, "He said that he had heard"],
  [315, "And it was revealed to him"],
  [316, "that when he was"],
  [317, "And after the king, as I"],
  [318, "And he urged the translators to"],
  [319, "He ordered preparations to be made"],
  [320, "And with the escort he sent"],
  [321, "He urged him also in a"],
  [322, "And now Philocrates, you have the"],
];

/** The text with its figures in the stream → the sections, by STARTS. */
function sections(text: string) {
  const toks = text.replace(/\n\n/g, " \u0002 ").split(/ +/).filter(Boolean);
  const figs = new Map<number, number>();
  const words: string[] = [];
  let v = 0;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i].replace(/,$/, "");
    // (the "60 million acres" of 116 is the text's own number)
    if (/^\d{1,3}$/.test(t) && toks[i + 1] !== "million") {
      if (+t !== v + 1) throw new Error(`figure ${toks[i]} where ${v + 1} was due: ...${toks.slice(Math.max(0, i - 6), i + 4).join(" ")}`);
      v++;
      figs.set(v, words.filter((w) => w !== "\u0002").length);
      continue;
    }
    words.push(toks[i]);
  }
  const plain: number[] = [];
  words.forEach((w, i) => w !== "\u0002" && plain.push(i));
  const flat = plain.map((i) => words[i]).join(" ");
  const flatStart = (k: number) => plain.slice(0, k).reduce((n, i) => n + words[i].length + 1, 0);
  // sections whose first words end the line above their figure (147: "And not only so, but" goes with its sentence)
  const EARLY = new Set([147]);
  if (STARTS.length !== figs.size) throw new Error(`${figs.size} section figures, ${STARTS.length} starts`);
  const at: number[] = [];
  let from = 0;
  for (const [n, start] of STARTS) {
    const fig = figs.get(n);
    if (fig === undefined) throw new Error(`no figure for ${n}`);
    const i = flat.indexOf(start, Math.max(from, flatStart(EARLY.has(n) ? fig - 8 : fig)));
    if (i < 0) throw new Error(`${n}: "${start}" not found after its figure`);
    if (i > 0 && flat[i - 1] !== " " && flat[i - 1] !== "—") throw new Error(`${n}: "${start}" begins inside a word`);
    const w = flat.slice(0, i).split(" ").length - 1;
    if (w - fig > 22) throw new Error(`${n}: "${start}" begins ${w - fig} words after its figure`);
    at.push(w);
    from = i + 1;
  }
  if (at[0] !== 0) throw new Error("words before section 1");
  return STARTS.map(([n], k) => ({
    v: String(n),
    t: words
      .slice(plain[at[k]], k + 1 < at.length ? plain[at[k + 1]] : words.length)
      .join(" ")
      .replace(/ ?\u0002 ?/g, "\n\n")
      .replace(/^\n+|\n+$/g, "")
      .trim(),
  }));
}

const WORK = "ot-pseudepigrapha";
const VERSION = "charles-apot";
const BOOK = "aristeas";

async function main() {
  const pages = await winocrLines(BASE);
  const notes: string[] = [];
  const lines = textLines(pages, notes);
  await writeFile(rawPath("aristeas-notes-cut.txt"), notes.join("\n") + "\n");
  const drop = (w: string) => /^[*†‡|}_~]{1,3}$/.test(w);
  const { verses: v } = await vote("aristeas", lines, WITS, charlesWord, drop, charlesPre);
  applyRead("aristeas", READ, v);
  await writeFile(rawPath("aristeas-stream.txt"), v.get("ar")! + "\n");
  if (!STARTS.length) return;
  const verses = sections(v.get("ar")!);
  await dumps("aristeas", new Map(verses.map((x) => [`ar ${x.v}`, x.t])));
  if (verses.length !== 322) throw new Error(`${verses.length} sections, 322 printed`);
  await rm(path.join(ROOT, "data", "texts", WORK, VERSION, BOOK), { recursive: true, force: true });
  // one round bracket opens in 17 and closes in 18
  await writeBook(WORK, VERSION, BOOK, [{ verses }], 1, new Set(), new Set(["aristeas 1:17", "aristeas 1:18"]));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
