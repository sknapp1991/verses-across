/**
 * Checks the one-line chapter summaries (src/lib/chapter-summaries.ts, data/chapter-summaries/<work>/<book>.json;
 * docs/chapter-summaries-plan.md). Run:
 *   npx tsx scripts/check-chapter-summaries.mts      (also part of npm run validate)
 *
 *  - every file is listed in chapter-summaries.ts and every listed book is in the catalog; never a text its community
 *    keeps private (restricted-doorways.ts)
 *  - a line for every chapter, and none past the end
 *  - (a) each line is at most MAX_LINE characters; one sentence, plain punctuation, no quote marks, no judging words
 *  - (b) every capitalised word (names, places) is in that chapter's text, in one of the English versions the page
 *    shows by default. The first word is let off only when it is an ordinary word (found in lower case in the book's
 *    own text, or listed in OPENERS), so a name that opens a line is still checked.
 * And planted mistakes, to show the checks can fail.
 * NOT checked here: whether the line says the right thing about the names (a second reader's job).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { booksOfWork, defaultVersionIds, findBook, versionsForWork } from "../src/lib/catalog";
import { CHAPTER_SUMMARIES, MAX_LINE, type ChapterSummaries } from "../src/lib/chapter-summaries";
import { DOORWAYS } from "../src/lib/restricted-doorways";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIR = path.join(ROOT, "data", "chapter-summaries");
/** Words of our own summarising that another version happens to use too: not a drift from the default's terms. */
const PLAIN_WORDS = new Set([
  "animals", "arrest", "asked", "birth", "boy", "brothers", "daughter-in-law", "descendants", "descended", "divorce",
  "explains", "fasting", "fed", "has", "instead", "lives", "one", "over", "peace", "recognize", "return", "teaching",
  "tomb", "who",
]);
/** The Quran pilot is surahs 1 to this one; the rest have no line yet. */
const QURAN_PILOT_SURAHS = 10;
/** Ordinary words that may open a line though the book's text never has them. */
const OPENERS = new Set(["assorted", "duties", "ending", "impurities", "looking", "paired", "patience", "rejection"]);

// (the KJV writes "Bartimæus"; NFD leaves the ligature alone)
const plainLetters = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/\u00e6/g, "ae").replace(/\u00c6/g, "Ae").replace(/\u2019/g, "'");
const wordsOf = (s: string) => plainLetters(s).match(/\p{L}+(?:['-]\p{L}+)*/gu) ?? [];

/**
 * A chapter's text in the default English versions that have it, the page's first one first (KJV for the Bible).
 * That first text is the source for names and terms ("ark", "LORD"); the others only show where wording drifted.
 */
const cache = new Map<string, string[]>();
function chapterTexts(work: string, book: string, chapter: number): string[] {
  const key = `${work}/${book}/${chapter}`;
  let got = cache.get(key);
  if (got === undefined) {
    const english = new Set(versionsForWork(work).filter((v) => v.language === "en").map((v) => v.id));
    got = defaultVersionIds(work)
      .filter((id) => english.has(id))
      .map((id) => path.join(ROOT, "data", "texts", work, id, book, `${chapter}.json`))
      .filter((f) => existsSync(f))
      .map((f) => (JSON.parse(readFileSync(f, "utf8")) as { verses: { t: string }[] }).verses.map((v) => v.t).join(" "));
    cache.set(key, got);
  }
  return got;
}
const chapterText = (work: string, book: string, chapter: number) => chapterTexts(work, book, chapter)[0] ?? "";

/** The words the book's chapters write in lower case (so: not names). */
const vocabCache = new Map<string, Set<string>>();
function ordinaryWords(work: string, book: string): Set<string> {
  const key = `${work}/${book}`;
  let got = vocabCache.get(key);
  if (!got) {
    got = new Set(OPENERS);
    const n = findBook(work, book)?.chapters ?? 0;
    for (let c = 1; c <= n; c++) for (const w of wordsOf(chapterText(work, book, c))) if (w[0] === w[0].toLowerCase()) got.add(w);
    vocabCache.set(key, got);
  }
  return got;
}

/** The capitalised words of a line that its chapter doesn't have. */
export function missingNames(work: string, book: string, chapter: number, line: string): string[] {
  const inText = new Set(wordsOf(chapterText(work, book, chapter)).map((w) => w.toLowerCase().replace(/'s$/, "")));
  const has = (name: string) =>
    // the word itself, its plural ("Flowers": "flower"), or a people's name ("Edom": "Edomites")
    [name, name.replace(/s$/, ""), `${name}s`, `${name}ite`, `${name}ites`].some((f) => inText.has(f));
  return wordsOf(line).filter((w, i) => {
    if (w[0] === w[0].toLowerCase()) return false;
    const name = w.toLowerCase().replace(/'s$/, "");
    if (i === 0 && ordinaryWords(work, book).has(name)) return false;
    return !has(name);
  });
}

/** Words of a line that only a non-default version's chapter uses ("ship" where the KJV says "ark"). */
export function driftedWords(work: string, book: string, chapter: number, line: string): string[] {
  const [own = "", ...others] = chapterTexts(work, book, chapter).map((t) => wordsOf(t).map((w) => w.toLowerCase().replace(/'s$/, "")));
  const mine = new Set(own);
  const theirs = new Set(others.flat());
  const forms = (w: string) => [w, w.replace(/s$/, ""), `${w}s`];
  return wordsOf(line)
    .map((w) => w.toLowerCase().replace(/'s$/, ""))
    .filter((w) => !PLAIN_WORDS.has(w) && !forms(w).some((f) => mine.has(f)) && forms(w).some((f) => theirs.has(f)));
}

export function summaryErrors(s: ChapterSummaries): string[] {
  if (DOORWAYS.some((d) => d.id === s.work || d.id === s.book)) return [`${s.work}/${s.book}: kept private by its community, gets no lines`];
  const book = findBook(s.work, s.book);
  if (!book) return [`${s.work}/${s.book} is not a book in the catalog`];
  const e: string[] = [];
  const count = book.chapters ?? 0;
  for (let c = 1; c <= count; c++) if (!s.lines[String(c)]?.trim()) e.push(`${c}: no line`);
  for (const [key, line] of Object.entries(s.lines)) {
    const c = Number(key);
    if (!/^[1-9]\d*$/.test(key) || c > count) {
      e.push(`${key}: the book has no such chapter`);
      continue;
    }
    if (line.length > MAX_LINE) e.push(`${c}: ${line.length} characters (at most ${MAX_LINE})`);
    if (line !== line.trim() || !line.endsWith(".")) e.push(`${c}: ends with one full stop, no outer spaces`);
    if (/[\u2013\u2014!?"\u201c\u201d\n]|\.\s/.test(line)) e.push(`${c}: one plain sentence, no long dashes, quotes, "!" or "?"`);
    if (/\bmyth|\blegend|forger|\bforged\b|\bfake/i.test(line)) e.push(`${c}: a judging word`);
    if (!chapterText(s.work, s.book, c)) e.push(`${c}: no English text to check against`);
    else {
      for (const name of missingNames(s.work, s.book, c, line)) e.push(`${c}: "${name}" is not in the chapter's text`);
      for (const w of driftedWords(s.work, s.book, c, line)) e.push(`${c}: "${w}" is another version's word, not the default's`);
    }
  }
  return e;
}

/* ---- run ---- */
let failed = 0;
const fail = (m: string) => {
  failed++;
  console.error(`FAIL ${m}`);
};

const files: string[] = [];
for (const w of readdirSync(DIR)) for (const f of readdirSync(path.join(DIR, w))) files.push(`${w}/${f.replace(/\.json$/, "")}`);
const listed = CHAPTER_SUMMARIES.map((s) => `${s.work}/${s.book}`);
for (const f of files) if (!listed.includes(f)) fail(`data/chapter-summaries/${f}.json is not listed in src/lib/chapter-summaries.ts`);
for (const s of CHAPTER_SUMMARIES) {
  const f = `${s.work}/${s.book}`;
  if (!files.includes(f)) fail(`${f} is listed but has no file`);
  else if (JSON.stringify(JSON.parse(readFileSync(path.join(DIR, `${f}.json`), "utf8"))) !== JSON.stringify(s.lines)) fail(`${f}: listed with another book's file`);
  const partial = s.work === "quran";
  for (const x of summaryErrors(s)) if (!(partial && /^\d+: no line$/.test(x) && Number(x.split(":")[0]) > QURAN_PILOT_SURAHS)) fail(`${f}: ${x}`);
}

// planted mistakes: each must be caught, for the reason given
const gen = CHAPTER_SUMMARIES.find((s) => s.work === "bible" && s.book === "gen")!;
const planted: [string, string, string, RegExp][] = [
  ["a name from another book", "1", "God creates the world, and Moses writes it down.", /"Moses" is not/],
  ["a name from the next chapter", "3", "Cain is born after Adam and Eve leave the garden.", /"Cain" is not/],
  ["a place not in the chapter", "12", "God calls Abram, who travels to Babylon.", /"Babylon" is not/],
  ["a wrong name opening the line", "22", "Jacob is nearly offered on an altar.", /"Jacob" is not/],
  ["a misspelled name", "24", "Abraham's servant finds Rebecca at a well.", /"Rebecca" is not/],
  ["another version's word", "6", "God tells Noah to build a ship.", /"ship" is another version's/],
  ["another version's name for a thing", "9", "God gives Noah the rainbow.", /"rainbow" is another version's/],
  ["a later name", "17", "God gives Jacob the name Israel.", /"Israel" is not/],
  ["a line too long", "1", `God creates ${"and creates ".repeat(8)}the earth.`, /characters/],
  ["a judging word", "1", "The creation myth.", /judging/],
  ["two sentences", "1", "God creates. God rests.", /one plain sentence/],
  ["a chapter past the end", "51", "Joseph dies.", /no such chapter/],
];
for (const [name, key, line, why] of planted) {
  if (!summaryErrors({ ...gen, lines: { ...gen.lines, [key]: line } }).some((x) => why.test(x))) fail(`planted mistake not caught: ${name}`);
}
if (!summaryErrors({ ...gen, lines: {} }).length) fail("planted mistake not caught: missing lines");
if (!summaryErrors({ ...gen, work: DOORWAYS[0].id, book: DOORWAYS[0].id }).some((x) => /kept private/.test(x))) fail("planted mistake not caught: a private text");

if (failed) {
  console.error(`\n${failed} problem(s) in the chapter summaries`);
  process.exit(1);
}
const n = CHAPTER_SUMMARIES.reduce((a, s) => a + Object.keys(s.lines).length, 0);
const longest = Math.max(...CHAPTER_SUMMARIES.flatMap((s) => Object.values(s.lines).map((l) => l.length)));
console.log(`chapter summaries: ${n} lines in ${CHAPTER_SUMMARIES.length} books (${booksOfWork("quran")[0].chapters! - QURAN_PILOT_SURAHS} surahs not written yet), longest ${longest}/${MAX_LINE}, ${planted.length + 2} planted mistakes caught`);
