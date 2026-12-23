/**
 * Checks the book overviews (src/lib/book-overviews.ts, data/book-overviews/<work>/<book>.json). Run:
 *   npx tsx scripts/check-book-overviews.mts        (also part of npm run validate)
 *
 *  - every file in data/book-overviews/ is listed in src/lib/book-overviews-data.ts, at its own work/book path
 *  - the book is in the catalog; every outline range, key passage, read-next and source link exists (the chapter in the
 *    book's range, the verse in the chapter's text in data/texts)
 *  - the fields are all there: 2-3 sentence summary, tradition and historians kept apart, 4-8 passages, 3-6 themes,
 *    sources beyond the text itself; a reference slug (people, places) is a real /ref entry
 *  - about 450 words at most; plain punctuation (no long dashes, no exclamation marks)
 *  - honest sources: each says whether it was opened and read; at least one opened source beyond the text itself
 *    (the rest show as "For further reading"); the text itself counts as opened
 *  - published only with a second reader's check (authoring.checkedBy and checkedOn)
 * And planted mistakes, to show the checks can fail.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { defaultVersionIds, findBook, versionsForWork } from "../src/lib/catalog";
import { BOOK_OVERVIEWS } from "../src/lib/book-overviews-data";
import { overviewView, overviewWords, parseSpan, type BookOverview, type OverviewLink } from "../src/lib/book-overviews";
import refIndex from "../public/ref/index.json";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIR = path.join(ROOT, "data", "book-overviews");
const MAX_WORDS = 470; // "under ~450", with a little room
const REF_SLUGS = new Set((refIndex as { rows: { s: string }[] }).rows.map((r) => r.s));

const verseCache = new Map<string, Set<string> | null>();
/** The verse numbers of a chapter, from the work's first default version that has the file (null: no text here). */
function versesOf(work: string, book: string, chapter: number): Set<string> | null {
  const key = `${work}/${book}/${chapter}`;
  if (verseCache.has(key)) return verseCache.get(key)!;
  const order = [...defaultVersionIds(work), ...versionsForWork(work).map((v) => v.id)];
  let got: Set<string> | null = null;
  for (const v of order) {
    const f = path.join(ROOT, "data", "texts", work, v, book, `${chapter}.json`);
    if (!existsSync(f)) continue;
    const j = JSON.parse(readFileSync(f, "utf8")) as { verses: { v: string }[] };
    got = new Set(j.verses.map((x) => String(x.v)));
    break;
  }
  verseCache.set(key, got);
  return got;
}

/** What's wrong with a place in a book (chapter, and verse when given): null when it exists. */
function placeError(work: string, book: string, chapter: number, verse?: number | string): string | null {
  const b = findBook(work, book);
  if (!b) return `${work}/${book} is not a book in the catalog`;
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > (b.chapters ?? 0)) return `${work}/${book} has no chapter ${chapter} (it has ${b.chapters})`;
  if (verse === undefined) return null;
  const vs = versesOf(work, book, chapter);
  if (!vs) return `${work}/${book} ${chapter}: no text in data/texts to check verse ${verse} against`;
  return vs.has(String(verse)) ? null : `${work}/${book} ${chapter}:${verse} is not a verse in our text`;
}

function linkError(l: OverviewLink): string | null {
  if (!l.chapter) return l.verse ? `${l.work}/${l.book}: a verse needs a chapter` : findBook(l.work, l.book) ? null : `${l.work}/${l.book} is not a book in the catalog`;
  return placeError(l.work, l.book, l.chapter, l.verse);
}

/** Every range in one book: its start and end exist, in order. */
function spanErrors(o: BookOverview, s: string): string[] {
  const p = parseSpan(s);
  if (!p) return [`"${s}" is not a range or reference (use 3, 1-11, 3:16, 1:1-5 or 25:19-36:43)`];
  return [placeError(o.work, o.book, p.from.c, p.from.v), placeError(o.work, o.book, p.to.c, p.to.v)].filter((e): e is string => !!e);
}

const sentences = (s: string) => s.split(/[.?]["\u201d)]?(?:\s+|$)/).filter((x) => x.trim()).length;
const plain = (s: string) => !/[\u2013\u2014!]/.test(s);

export function overviewErrors(o: BookOverview): string[] {
  const e: string[] = [];
  const str = (k: "summary" | "tradition" | "historians") => {
    if (typeof o[k] !== "string" || o[k].trim().length < 40) e.push(`${k}: missing or too short`);
  };
  str("summary");
  str("tradition");
  str("historians");
  if (typeof o.published !== "boolean") e.push("published: true or false");
  if (o.authoring?.by !== "ai") e.push('authoring.by: "ai" (the label says so)');
  if (o.published && !(o.authoring?.checkedBy && o.authoring?.checkedOn)) e.push("published without a second reader's check (authoring.checkedBy, checkedOn)");
  if (!findBook(o.work, o.book)) return [...e, `${o.work}/${o.book} is not a book in the catalog`];
  if (o.summary && (sentences(o.summary) < 2 || sentences(o.summary) > 3)) e.push(`summary: 2-3 sentences (has ${sentences(o.summary)})`);
  if (o.tradition && o.historians && o.tradition.trim() === o.historians.trim()) e.push("tradition and historians must say different things");
  if (!Array.isArray(o.outline) || o.outline.length < 1) e.push("outline: at least one section");
  for (const s of o.outline ?? []) {
    if (!s.title?.trim()) e.push(`outline ${s.range}: no title`);
    e.push(...spanErrors(o, s.range).map((x) => `outline: ${x}`));
  }
  if (!Array.isArray(o.passages) || o.passages.length < 4 || o.passages.length > 8) e.push(`passages: 4-8 (has ${o.passages?.length ?? 0})`);
  for (const p of o.passages ?? []) {
    if (!p.why?.trim()) e.push(`passage ${p.ref}: no "why"`);
    e.push(...spanErrors(o, p.ref).map((x) => `passage: ${x}`));
  }
  if (!Array.isArray(o.themes) || o.themes.length < 3 || o.themes.length > 6) e.push(`themes: 3-6 (has ${o.themes?.length ?? 0})`);
  for (const x of [...(o.people ?? []), ...(o.places ?? [])]) {
    if (!x.name?.trim()) e.push("a person or place without a name");
    if (x.ref !== undefined && !REF_SLUGS.has(x.ref)) e.push(`${x.name}: no reference entry "${x.ref}" (public/ref/index.json)`);
  }
  for (const r of o.readNext ?? []) {
    if (!r.why?.trim()) e.push(`read next ${r.link?.work}/${r.link?.book}: no "why"`);
    const le = r.link ? linkError(r.link) : "no link";
    if (le) e.push(`read next: ${le}`);
  }
  if (!Array.isArray(o.sources) || !o.sources.some((s) => s.kind !== "text" && s.opened === true))
    e.push("sources: at least one source beyond the text itself must have been opened and read (opened: true)");
  for (const s of o.sources ?? []) {
    if (typeof s.opened !== "boolean") e.push(`source "${s.title}": opened is true (read for this overview) or false (further reading)`);
    if (s.kind === "text" && s.opened === false) e.push(`source "${s.title}": the text itself is always read (opened: true)`);
    if (!["text", "public-domain", "modern"].includes(s.kind)) e.push(`source "${s.title}": kind is text, public-domain or modern`);
    if (s.link) {
      const le = linkError(s.link);
      if (le) e.push(`source: ${le}`);
    }
    if (s.url && !/^https:\/\//.test(s.url)) e.push(`source "${s.title}": url must be https`);
  }
  const words = overviewWords(o);
  if (words > MAX_WORDS) e.push(`${words} words (at most ${MAX_WORDS})`);
  const prose = [o.summary, o.tradition, o.historians, ...(o.outline ?? []).map((s) => s.title), ...(o.passages ?? []).map((p) => p.why), ...(o.themes ?? []), ...(o.readNext ?? []).map((r) => r.why)];
  for (const s of prose) if (typeof s === "string" && !plain(s)) e.push(`plain punctuation, no long dashes or "!": "${s.slice(0, 50)}"`);
  // and the page can draw it
  try {
    const v = overviewView(o, true);
    if (v.passages.some((p) => !p.href.startsWith("/read/"))) e.push("a passage link doesn't go into the reader");
  } catch (err) {
    e.push(`overviewView threw: ${String(err)}`);
  }
  return e;
}

/* ---- run ---- */
let failed = 0;
const fail = (m: string) => {
  failed++;
  console.error(`FAIL ${m}`);
};

// every file listed, at its own path
const files: string[] = [];
for (const w of existsSync(DIR) ? readdirSync(DIR) : []) for (const f of readdirSync(path.join(DIR, w))) if (f.endsWith(".json")) files.push(`${w}/${f.replace(/\.json$/, "")}`);
const listed = BOOK_OVERVIEWS.map((o) => `${o.work}/${o.book}`);
for (const f of files) if (!listed.includes(f)) fail(`data/book-overviews/${f}.json is not listed in src/lib/book-overviews-data.ts (or its work/book don't match its path)`);
for (const l of listed) if (!files.includes(l)) fail(`book-overviews-data.ts lists ${l}, which has no file at data/book-overviews/${l}.json`);
if (new Set(listed).size !== listed.length) fail("a book has two overviews");

for (const o of BOOK_OVERVIEWS) {
  const errs = overviewErrors(o);
  for (const x of errs) fail(`${o.work}/${o.book}: ${x}`);
  const read = o.sources.filter((s) => s.opened).length;
  if (!errs.length) console.log(`ok ${o.work}/${o.book}: ${overviewWords(o)} words, ${o.passages.length} passages, ${read} sources read + ${o.sources.length - read} further reading, ${o.published ? "published" : "draft"}`);
}

// planted mistakes: each must be caught
const base = BOOK_OVERVIEWS.find((o) => o.work === "bible" && o.book === "jhn");
if (base) {
  const planted: [string, BookOverview][] = [
    ["a verse that doesn't exist", { ...base, passages: [...base.passages.slice(0, 7), { ref: "3:99", why: "x" }] }],
    ["a chapter past the end", { ...base, outline: [{ range: "1-22", title: "x" }] }],
    ["published unchecked", { ...base, published: true }],
    ["a made-up reference entry", { ...base, places: [{ name: "Atlantis", ref: "atlantis-xyz" }] }],
    ["a missing read-next book", { ...base, readNext: [{ link: { work: "bible", book: "zzz" }, why: "x" }] }],
    ["a long dash", { ...base, summary: `${base.summary} Then \u2014 more.` }],
    ["too many words", { ...base, historians: `${base.historians} ${"word ".repeat(300)}` }],
    ["a backwards range", { ...base, outline: [{ range: "5-2", title: "x" }] }],
    ["no source opened beyond the text", { ...base, sources: base.sources.map((s) => (s.kind === "text" ? s : { ...s, opened: false })) }],
    ["a source without opened", { ...base, sources: [...base.sources, { title: "x", kind: "modern" } as BookOverview["sources"][number]] }],
    ["published with nothing opened", { ...base, published: true, authoring: { by: "ai", checkedBy: "x", checkedOn: "2026-12-23" }, sources: base.sources.filter((s) => s.kind === "text") }],
  ];
  for (const [name, o] of planted) if (!overviewErrors(o).length) fail(`planted mistake not caught: ${name}`);
}
for (const [s, ok] of [["3", true], ["1-11", true], ["3:16", true], ["1:1-5", true], ["25:19-36:43", true], ["1:5-3", false], ["3:16-1", false], ["a", false], ["1-2-3", false]] as const)
  if (!!parseSpan(s) !== ok) fail(`parseSpan("${s}") should ${ok ? "" : "not "}parse`);

if (failed) {
  console.error(`\n${failed} problem(s) in the book overviews`);
  process.exit(1);
}
console.log(`\nbook overviews: ${BOOK_OVERVIEWS.length} checked, planted mistakes caught`);
