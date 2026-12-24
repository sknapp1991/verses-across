/**
 * Gap list, batch 17: the Larger Sukhavati-vyuha (the longer Pure Land sutra), tr. F. Max Muller, pp. 1-72 of
 * Buddhist Mahayana Texts, Part II, Sacred Books of the East 49 (Oxford: Clarendon Press, 1894).
 * Public domain (published 1894).
 *
 *   npx tsx scripts/import-gap-17.ts
 *
 * The same approach as batch 16 (scripts/import-gap-16.ts) and the same scan: base, Windows' OCR of 300 dpi grey
 * renders of archive.org's scan buddhistmahy02cowe (data/raw/gap-16/winocr-sbe.txt), running heads and footnotes cut
 * at the print's own rules (scripts/data/gap-16/sbe.cuts). Witnesses: archive.org's OCR of that scan, of two other
 * scans of the 1894 printing and of the Delhi photographic reprint; every place where two of them agree against the
 * base is listed (data/raw/gap-17/larger-doubts.txt), and every page was read against the page images. The readings
 * are rows in scripts/data/gap-17/larger.read ("pdf page|as the OCR has it|as printed"), applied to that page's lines,
 * where "¶ " starts a paragraph (a verse on the site) and "/ " a new line within it. The witnesses change nothing by
 * themselves. The series' italic letters are given as plain letters.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cached, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { hyphenRule } from "./lib/ocr-settle";

const RAW = "gap-17";
/** The OCR and the page cuts of this volume were made for batch 16. */
const SBE49 = "gap-16";
const rawPath = (...p: string[]) => path.join(ROOT, "data", "raw", RAW, ...p);
const dataPath = (f: string) => path.join(ROOT, "scripts", "data", RAW, f);
const readData = (f: string) => (existsSync(dataPath(f)) ? readFileSync(dataPath(f), "utf8").replace(/\r/g, "") : "");
type Chapter = { title?: string; verses: Verse[] };

/** The hard checks every verse must pass before it is written. */
/** Plural possessives the print has, which are not closing quotation marks. */
const POSSESSIVES = /\b(outsiders|latters)'/g;
function singleQuotesOdd(t: string) {
  // an apostrophe inside a word is not a quotation mark
  const q = t.replace(POSSESSIVES, "$1").replace(/(?<=\p{L})'(?=\p{L})/gu, "");
  return (q.match(/(?<=^|[\s(\["—])'(?=\S)/g) ?? []).length !== (q.match(/(?<=[^\s(\[—])'(?!\p{L})/gu) ?? []).length;
}

// The sutra's speeches run over many paragraphs, two deep: the Buddha's in single quotation marks and, inside them,
// Dharmakara's verses and vows in double ones. Each continuation paragraph opens its marks again and only the last
// one closes. So both kinds are balanced along the whole book, not paragraph by paragraph.
function checkRunningQuotes(where: string, chapters: Chapter[]) {
  let depth = 0;
  let double = false;
  for (const [i, c] of chapters.entries()) for (const v of c.verses) {
    const at = `${where} ${i + 1}:${v.v}`;
    let q = v.t.replace(POSSESSIVES, "$1").replace(/(?<=\p{L})'(?=\p{L})/gu, "");
    // the marks opened again at the head of a continuation paragraph, after its number
    const num = /^\d{1,2}\. /.exec(q)?.[0] ?? "";
    q = q.slice(num.length);
    if (depth > 0 && !REOPENS_NOT.includes(`${i + 1}:${v.v}`)) {
      if (q.startsWith("'")) q = q.slice(1);
      // verses and vows, set in double marks, are not given the Buddha's single mark again
      else if (!q.startsWith('"')) throw new Error(`${at}: a speech is still open (a closing quotation mark is missing before this): ${v.t.slice(0, 160)}`);
    }
    if (double) {
      if (!q.startsWith('"')) throw new Error(`${at}: a verse or vow is still open: ${v.t.slice(0, 160)}`);
      q = q.slice(1);
    }
    for (const m of q.matchAll(/(")|(?<=^|[\s(\["—])(')(?=\S)|(?<=[^\s(\[—])'(?!\p{L})/gu)) {
      if (m[1]) double = !double;
      else depth += m[2] ? 1 : -1;
      if (depth < 0 || depth > 2) throw new Error(`${at}: unbalanced single quotation marks: ${v.t.slice(0, 300)}`);
    }
  }
  if (depth || double) throw new Error(`${where}: a speech is never closed`);
}

/** Continuation paragraphs the print does not open with a quotation mark again. */
const REOPENS_NOT: string[] = [];

function check(where: string, t: string, oddQuotesOk: boolean, running = false) {
  if (!running && !oddQuotesOk && singleQuotesOdd(t)) throw new Error(`${where}: unbalanced single quotation marks: ${t.slice(0, 300)}`);
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (!running && !oddQuotesOk && (t.match(/"/g) ?? []).length % 2) throw new Error(`${where}: unbalanced double quotation marks: ${t.slice(0, 200)}`);
  if (/[“”‘’«»]/.test(t)) throw new Error(`${where}: curly or angle quotation marks: ${t.slice(0, 120)}`);
  if (/\[\d+\]|_|=|\{|\}|<|>|&[a-z]+;|\^|¶|\\|•|■|[¢@®°|~$%#*†‡/]|å/.test(t)) throw new Error(`${where}: markup or an OCR mark left: ${t.slice(0, 160)}`);
  if ((t.match(/\[/g) ?? []).length !== (t.match(/\]/g) ?? []).length) throw new Error(`${where}: unbalanced square brackets: ${t.slice(0, 200)}`);
  if ((t.match(/\(/g) ?? []).length !== (t.match(/\)/g) ?? []).length) throw new Error(`${where}: unbalanced round brackets: ${t.slice(0, 200)}`);
  if (/[A-Za-zÀ-ÿ][,;:.!?'"\])]?\d|\d[A-Za-z]/.test(t)) throw new Error(`${where}: a figure stuck to a word (a note mark?): ${t.slice(0, 160)}`);
  // a lone figure left in a verse (vows, stanzas and numbered items are "12." and pass)
  if (/(?:^|\s)\d{1,4}(?=\s|$)/.test(t)) throw new Error(`${where}: a lone figure: ${t.slice(0, 160)}`);
  if (/ {2}|^\s|\s$| [,;:.!?](?!\.)|\n\n\n| \n|\n /.test(t.replace(/(?: \.){2,}/g, ""))) throw new Error(`${where}: spacing: ${JSON.stringify(t.slice(0, 160))}`);
  if (/(^|\s)["'](?=\s|$)/.test(t)) throw new Error(`${where}: a quotation mark standing alone: ${t.slice(0, 160)}`);
}

async function writeBook(work: string, version: string, book: string, chapters: Chapter[], expect: number, oddQuotes: Set<string>, notes: (string | undefined)[] = [], runningQuotes = false) {
  if (chapters.length !== expect) throw new Error(`${work}/${book}: ${chapters.length} chapters, expected ${expect}`);
  const odd: string[] = [];
  for (const [i, c] of chapters.entries()) {
    if (!c.verses.length) throw new Error(`${work}/${book} ${i + 1}: empty`);
    for (const v of c.verses) {
      const ref = `${i + 1}:${v.v}`;
      if (!runningQuotes && (v.t.match(/"/g) ?? []).length % 2) odd.push(ref);
      check(`${work}/${book} ${ref}`, v.t, oddQuotes.has(ref), runningQuotes);
    }
  }
  // the allow-list must itself be true: every verse in it really is unbalanced
  for (const k of oddQuotes) if (!odd.includes(k)) throw new Error(`${work}/${book} ${k}: listed as unbalanced in the print, but it is not`);
  if (runningQuotes) checkRunningQuotes(`${work}/${book}`, chapters);
  await resetVersion(work, version);
  for (const [i, c] of chapters.entries()) await writeChapter(work, version, book, i + 1, c.verses, notes[i], c.title);
  const words = chapters.reduce((n, c) => n + c.verses.reduce((m, v) => m + v.t.split(/\s+/).length, 0), 0);
  console.log(`${work.padEnd(18)} ${version.padEnd(22)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses ${String(words).padStart(7)} words`);
}

/** Readings from the page images, "place|old|new" ("#" lines are notes; "\n" is a line break). Old must stand exactly once; every row must apply. */
function applyRows(name: string, table: string, get: (place: string) => { t: string; set: (t: string) => void } | undefined) {
  let n = 0;
  const failed: string[] = [];
  for (const row of table.split("\n")) {
    if (!row.trim() || row.startsWith("#")) continue;
    const [place, bad, good] = row.split("|").map((x) => x.replace(/\\n/g, "\n"));
    if (good === undefined) throw new Error(`${name}: bad row ${row}`);
    const x = get(place);
    if (!x) {
      failed.push(`${name}: no place ${place}`);
      continue;
    }
    const at = x.t.indexOf(bad);
    if (at < 0 || x.t.indexOf(bad, at + 1) >= 0) {
      failed.push(`${name} ${place}: "${bad}" ${at < 0 ? "not found" : "found twice"}`);
      continue;
    }
    x.set(x.t.slice(0, at) + good + x.t.slice(at + bad.length));
    n++;
  }
  if (failed.length) throw new Error(`${failed.length} rows did not apply:\n${failed.join("\n")}`);
  console.log(`${name}: ${n} readings from the page images`);
}

/** "*|as read|as printed" rows: the print's diacritics and names, for every occurrence of the word. Each must be used. */
function applyTerms(name: string, table: string, texts: { t: string }[]) {
  for (const row of table.split("\n").filter((r) => r.startsWith("*|"))) {
    const [, bad, good] = row.split("|");
    const re = new RegExp(`(?<![A-Za-z\\u00c0-\\u024f\\u1e00-\\u1eff])${bad}(?![A-Za-z\\u00c0-\\u024f\\u1e00-\\u1eff])`, "g");
    let n = 0;
    for (const x of texts) x.t = x.t.replace(re, () => (n++, good));
    if (!n) throw new Error(`${name}: term row "${bad}" matched nothing`);
  }
}

// ───────────────────────────── the SBE texts ─────────────────────────────

const WITNESSES = ["buddhistmahy02cowe", "buddhistmahayana0049vari", "buddhistmahynate0049unse", "mlbd.buddhistmahayana0000vol-49.unse_o9r1"];
const iaText = (id: string) => cached("gap-12/scans", `${id}.txt`, `https://archive.org/download/${id}/${id}_djvu.txt`).then((t) => t.replace(/\r/g, ""));

/** The OCR's habits, mended before the readings: quotation marks straight and closed up, note figures off, â for å. */
function mend(t: string) {
  return (
    t
      .replace(/å/g, "â")
      .replace(/ü/g, "û")
      .replace(/\\+[VW]+(?=[a-zA-Z])/g, "W")
      .replace(/(?:NV )?(?:\bWorld|\bVorld|\bNVorld|\bWWorld)-? ?I[- ]?I? ?[Ioh]?o?n\.?our(ed|ecl)/g, "World-Honoured")
      .replace(/\b(?:NV|WV) (?=h[ea]|ho)/g, "W")
      .replace(/\bIne\b/g, "me")
      .replace(/\bIny\b/g, "my")
      .replace(/Å/g, "Â")
      .replace(/[‘’]/g, "'")
      .replace(/[“”«»]/g, '"')
      // note figures: after a word or a stop, not a number that opens a line or is followed by its full point
      .replace(/(?<=[A-Za-zÀ-ÿ\])'"?!,;:.]) ?[1-9](?=[,;:?!'"\])]| |$)/g, "")
      .replace(/(?<=[a-zâîû])[1-9](?=\.)/g, "")
      .replace(/ +([,;:?!])/g, "$1")
      // the print's thin space inside quotation marks
      .replace(/(^|[\s([])(['"]) (?=\S)/g, "$1$2")
      .replace(/(?<=[^\s([]) (['"])(?=[\s,;:.!?)\]—]|$)/g, "$1")
      .replace(/ {2,}/g, " ")
      .trim()
  );
}

type Page = { page: number; t: string };

/** The base's pages: the body lines between the running head and the footnotes, paragraphs marked by their indent. */
function basePages(from: number, to: number): Page[] {
  const cuts = new Map(readFileSync(path.join(ROOT, "scripts", "data", SBE49, "sbe.cuts"), "utf8").replace(/\r/g, "").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split("\t").map(Number)).map(([p, h, f]) => [p, [h, f]]));
  const raw = readFileSync(path.join(ROOT, "data", "raw", SBE49, "winocr-sbe.txt"), "utf8").replace(/\r/g, "");
  const pages: Page[] = [];
  for (const block of raw.split(/^### pdf page /m).slice(1)) {
    const [first, ...rows] = block.split("\n");
    const page = +first;
    if (page < from || page > to) continue;
    const cut = cuts.get(page);
    if (!cut) throw new Error(`no cut for pdf ${page}`);
    const lines = rows
      .filter((r) => r.includes("\t"))
      .map((r) => {
        const [boxes, t] = r.split("\t");
        const b = boxes.split(" ")[0].split(",").map(Number);
        return { x: b[0], y: b[1] + b[3] / 2, t };
      })
      // (a page with no rule under its head keeps the head; the reading rows take it off)
      .filter((l) => l.y > cut[0] && l.y < cut[1])
      .sort((a, b) => a.y - b.y);
    // the OCR breaks some lines in two (at a wide space): pieces at one height are one line, left to right
    const rowsOf: (typeof lines)[] = [];
    for (const l of lines) {
      const last = rowsOf.at(-1);
      if (last && l.y - last.at(-1)!.y < 34) last.push(l);
      else rowsOf.push([l]);
    }
    const whole = rowsOf.map((r) => {
      r.sort((a, b) => a.x - b.x);
      return { x: r[0].x, t: r.map((l) => l.t).join(" ") };
    });
    // the left margin, line by line from the left-most lines (the scan is a little askew)
    const xs = whole.map((l) => l.x).sort((a, b) => a - b);
    const margin = xs[Math.floor(xs.length * 0.15)] ?? 0;
    pages.push({ page, t: whole.map((l) => `${l.x - margin > 35 ? "¶ " : ""}${mend(l.t)}`).join("\n") });
  }
  if (pages.length !== to - from + 1) throw new Error(`pages ${from}-${to}: ${pages.length} found`);
  return pages;
}

const bare = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "");

/**
 * Where two or more witnesses agree against the base. A base word that is no English word and carries no
 * diacritic takes their reading when at least three agree on an English word (listed in <name>-voted.txt, and read on
 * the images like the rest); every other place is only listed for the reader.
 */
async function doubts(name: string, pages: Page[]) {
  const wits = (await Promise.all(WITNESSES.map(iaText))).map((t) => bare(t.replace(/([A-Za-z]) ?-\s*\n\s*(?=[a-z])/g, "$1")).split(/\s+/).filter((w) => keyOf(w)));
  const mine: { w: string; page: number }[] = [];
  for (const p of pages) for (const w of p.t.replace(/([A-Za-z])-\n(?=[a-z])/g, "$1").replace(/(^|\n)[¶/] /g, "$1").split(/\s+/)) if (keyOf(bare(w))) mine.push({ w, page: p.page });
  const loose = (w: string) => bare(w).replace(/[‘’]/g, "'").replace(/[“”«»]/g, '"').replace(/[^A-Za-z.,;:?!'"()[\]-]/g, "");
  const found = new Map<number, string[]>();
  const vocab = await englishVocab();
  const voted: { page: number; from: string; to: string }[] = [];
  const refused: { page: number; token: string }[] = [];
  const maps = wits.map((w) => alignTokens(mine.map((x) => keyOf(bare(x.w))), w.map(keyOf)));
  for (let i = 0; i < mine.length; i++) {
    const got = maps.map((m, k) => (m[i] >= 0 ? loose(wits[k][m[i]]) : "")).filter(Boolean);
    const other = got.filter((g) => keyOf(g) !== keyOf(bare(mine[i].w)));
    const tally = new Map<string, number>();
    for (const g of other) tally.set(keyOf(g), (tally.get(keyOf(g)) ?? 0) + 1);
    const best = [...tally].sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] >= 2 && !got.some((g) => keyOf(g) === keyOf(bare(mine[i].w)))) {
      const to = other.find((g) => keyOf(g) === best[0])!;
      const core = (w: string) => w.replace(/^[^A-Za-z\u00c0-\u00ff]+|[^A-Za-z\u00c0-\u00ff]+$/g, "");
      const from = core(mine[i].w);
      // a token that holds the witness word and more (a merged "ofa", "open;—such") would lose letters or words
      const more = from.length > core(to).length && from.toLowerCase().includes(core(to).toLowerCase());
      const settles = from && bare(from) === from && !vocab.has(keyOf(from)) && /^[A-Za-z]+$/.test(core(to)) && vocab.has(keyOf(core(to)));
      // a refused token is usually a misreading all the same ("sinsl", "prayer),—such"): each needs a reading row
      if (more && settles) refused.push({ page: mine[i].page, token: mine[i].w });
      if (!more && best[1] >= 3 && settles) {
        voted.push({ page: mine[i].page, from, to: core(to) });
        continue;
      }
      const list = found.get(mine[i].page) ?? [];
      list.push(`${mine[i - 1]?.w ?? ""} [${mine[i].w} ~ ${other.find((g) => keyOf(g) === best[0])}]`);
      found.set(mine[i].page, list);
    }
  }
  // words two witnesses have between two neighbouring base words, on one page: a lost word or line
  const lost = new Map<string, number>();
  maps.forEach((m, k) => {
    for (let i = 0; i + 1 < mine.length; i++) {
      const n = m[i + 1] - m[i] - 1;
      if (m[i] >= 0 && n >= 1 && n <= 40 && mine[i].page === mine[i + 1].page) {
        const key = `p${mine[i].page}: ${mine[i].w} [+] ${mine[i + 1].w}`;
        if (/[A-Za-z]{2}/.test(wits[k].slice(m[i] + 1, m[i + 1]).join(" "))) lost.set(key, (lost.get(key) ?? 0) + 1);
      }
    }
  });
  writeFileSync(rawPath(`${name}-gaps.txt`), [...lost].filter(([, n]) => n >= 2).map(([k]) => k).join("\n") + "\n");
  for (const v of voted) {
    const p = pages.find((x) => x.page === v.page)!;
    p.t = p.t.replace(new RegExp(`(?<![A-Za-z\\u00c0-\\u00ff])${v.from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z\\u00c0-\\u00ff])`), v.to);
  }
  writeFileSync(rawPath(`${name}-voted.txt`), voted.map((v) => `p${v.page}: ${v.from} -> ${v.to}`).join("\n") + "\n");
  console.log(`${name}: ${voted.length} words settled by the vote (${name}-voted.txt)`);
  writeFileSync(rawPath(`${name}-doubts.txt`), [...found].map(([p, l]) => `p${p}: ${l.join(" | ")}`).join("\n") + "\n");
  console.log(`${name}: ${[...found.values()].reduce((n, l) => n + l.length, 0)} places where two witnesses differ from the base (${name}-doubts.txt)`);
  return refused;
}

/** Merged tokens the vote's guard refuses that are right as they stand ("pdf page token"): none needs a row. */
const BROKEN = [["Sukhâ-vatî", "Sukhâvatî"], ["Asaṅgata-prabha", "Asaṅgataprabha"], ["wish —What", "wish—What"]];

const ACCEPTED: string[] = ["46 Bhikshu;—the", "52 music;—and", "80 —What?—How"];

/** Every token the guard refused must be covered by a reading row of its page, or be listed as accepted. */
function checkRefused(name: string, refused: { page: number; token: string }[], table: string) {
  const olds = table.split("\n").filter((r) => r && !r.startsWith("#") && !r.startsWith("*|")).map((r) => r.split("|"));
  const open = refused.filter((r) => !ACCEPTED.includes(`${r.page} ${r.token}`) && !olds.some(([p, old]) => p === String(r.page) && old.replace(/\\n/g, " ").includes(r.token)));
  if (open.length) throw new Error(`${name}: refused by the vote and no reading row covers it: ${open.map((r) => `p${r.page} ${r.token}`).join(" | ")}`);
  for (const a of ACCEPTED) if (!refused.some((r) => a === `${r.page} ${r.token}`)) throw new Error(`${name}: listed as accepted, but not refused: ${a}`);
}

/**
 * Every lost-word flag (<name>-gaps.txt) has its line in <name>.gaps, read on the image: "flag|the words as printed",
 * and those words stand in that page's text after the reading rows.
 */
function checkGaps(name: string, pages: Page[]) {
  const flags = readFileSync(rawPath(`${name}-gaps.txt`), "utf8").split("\n").filter(Boolean);
  const read = new Map<string, string>();
  for (const line of readData(`${name}.gaps`).split("\n")) {
    if (!line || line.startsWith("#")) continue;
    const at = line.indexOf("|");
    read.set(line.slice(0, at), line.slice(at + 1));
  }
  const bad: string[] = [];
  for (const flag of flags) {
    const words = read.get(flag);
    const page = pages.find((p) => flag.startsWith(`p${p.page}: `));
    const text = (page?.t ?? "").replace(/(^|\n)[¶/] /g, "$1").replace(/([A-Za-zÀ-ÿ])-\n(?=[a-zà-ÿ])/g, "$1").replace(/\s+/g, " ");
    if (!words) bad.push(`not read: ${flag}`);
    else if (!text.includes(words)) bad.push(`words not in the text: ${flag} -> ${words}`);
  }
  for (const flag of read.keys()) if (!flags.includes(flag)) bad.push(`no longer flagged: ${flag}`);
  if (bad.length) throw new Error(`${name}: lost-word flags: ${bad.join(" | ")}`);
}

type Sbe = { work: string; version: string; book: string; from: number; to: number; sections: number; odd: string[] };
const SBE: Record<"larger", Sbe> = {
  larger: { work: "sukhavati-larger", version: "muller-sukhavati-larger", book: "larger-sukhavati", from: 36, to: 107, sections: 47, odd: [] },
};

async function sbe(name: keyof typeof SBE) {
  const T = SBE[name];
  const pages = basePages(T.from, T.to);
  const refused = await doubts(name, pages);
  writeFileSync(rawPath(`${name}-base.txt`), pages.map((p) => `### ${p.page}\n${p.t}`).join("\n") + "\n");
  const byPage = new Map(pages.map((p) => [String(p.page), p]));
  const table = readData(`${name}.read`);
  checkRefused(name, refused, table);
  applyRows(name, table.split("\n").filter((r) => !r.startsWith("*|")).join("\n"), (place) => {
    const p = byPage.get(place);
    return p && { t: p.t, set: (t: string) => (p.t = t) };
  });
  applyTerms(name, table, pages);
  checkGaps(name, pages);
  writeFileSync(rawPath(`${name}-read.txt`), pages.map((p) => `### ${p.page}\n${p.t}`).join("\n") + "\n");

  const all = pages.map((p) => p.t).join("\n").split("\n").filter((l) => l.trim());
  const join = hyphenRule(all.join("\n"), await Promise.all(WITNESSES.map(iaText)), await englishVocab());
  // paragraphs: "¶ " starts one; "/ " starts a line within one
  const paras: string[] = [];
  for (const line of all) {
    if (line.startsWith("¶ ")) {
      paras.push(line.slice(2));
      continue;
    }
    if (!paras.length) throw new Error(`${name}: text before the first paragraph: ${line}`);
    const at = paras.length - 1;
    if (line.startsWith("/ ")) paras[at] += `\n${line.slice(2)}`;
    else {
      const m = /([A-Za-zÀ-ÿ]+)-$/.exec(paras[at]);
      const n = /^([a-zà-ÿ]+)/.exec(line);
      if (m && n) paras[at] = paras[at].slice(0, -m[0].length) + join(m[1], n[1]) + line.slice(n[1].length);
      else paras[at] += /[—-]$/.test(paras[at]) ? line : ` ${line}`;
    }
  }
  // chapters by the print's "§ n."; what stands before § 1 (the invocation) opens chapter 1; a paragraph
  // marked "HEAD:" stands at the head of the next one
  const chapters: Chapter[] = [];
  const before: string[] = [];
  let head = "";
  for (let p of paras) {
    if (p.startsWith("HEAD:")) {
      head += `${p.slice(5).trim()}\n\n`;
      continue;
    }
    const m = /^§ (\d+)\. /.exec(p);
    if (m) {
      if (+m[1] !== chapters.length + 1) throw new Error(`${name}: § ${m[1]} after ${chapters.length}`);
      chapters.push({ verses: before.splice(0).map((t, i) => ({ v: String(i + 1), t })) });
      p = p.slice(m[0].length);
    }
    const c = chapters[chapters.length - 1];
    if (c) c.verses.push({ v: String(c.verses.length + 1), t: head + p });
    else before.push(head + p);
    head = "";
  }
  // line ends the joining gets wrong: a word the hyphen rule leaves hyphenated, and a dash that opens a line
  for (const c of chapters) for (const v of c.verses) for (const [a, b] of BROKEN) v.t = v.t.split(a).join(b);
  if (head) throw new Error(`${name}: a head with nothing under it`);
  writeFileSync(rawPath(`${name}-text.tsv`), chapters.flatMap((c, i) => c.verses.map((v) => `${i + 1}:${v.v}\t${v.t.replace(/\n\n/g, " ¶ ").replace(/\n/g, " / ")}`)).join("\n") + "\n");
  await writeBook(T.work, T.version, T.book, chapters, T.sections, new Set(T.odd), [], true);
}

sbe("larger").catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
