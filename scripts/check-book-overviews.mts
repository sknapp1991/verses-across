/**
 * Checks the book overviews (src/lib/book-overviews.ts, data/book-overviews/<work>/<book>.json). Run:
 *   npx tsx scripts/check-book-overviews.mts              (also part of npm run validate)
 *   npx tsx scripts/check-book-overviews.mts bible/gen …  only these files (while writing them)
 *   npx tsx scripts/check-book-overviews.mts --urls       also opens every outside source address
 *
 *  - every file in data/book-overviews/ is listed in src/lib/book-overviews-data.ts, at its own work/book path
 *    (scripts/list-book-overviews.mts writes that list)
 *  - the book is in the catalog; every outline range, key passage, starting point, read-next and source link exists
 *    (the chapter in the book's range, the verse in the chapter's text in data/texts)
 *  - quotes: every double-quoted phrase in the prose is in "quotes", and each of those is in its verse of our text;
 *    a chapter:verse written in the prose exists
 *  - required sections: 2-3 sentence summary, tradition and historians kept apart, where to start, 4-8 passages,
 *    3-6 themes, sources beyond the text itself; a reference slug (people, places) is a real /ref entry
 *  - the page says "Written with AI"
 *  - no "forgery", "forged", "fake" or "myth" in the prose (Greek "mythology" is not used either: say what it tells)
 *  - about 450 words at most; plain punctuation (no long dashes, no exclamation marks)
 *  - honest sources: each says whether it was opened and read; at least one opened source beyond the text itself
 * And planted mistakes, to show the checks can fail.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { booksOfWork, catalog, defaultVersionIds, findBook, versionsForWork } from "../src/lib/catalog";
import { bookLandingPath } from "../src/lib/landing";
import { overviewView, overviewWords, parseSpan, type BookOverview, type OverviewLink } from "../src/lib/book-overviews";
import { BookOverview as BookOverviewSection } from "../src/components/book-overview";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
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

const flat = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** The text of a verse (or "14-15") in every English version we have of it. */
function textsOf(work: string, book: string, chapter: number, verse: string): string[] {
  const m = /^([^-]+)(?:-(\d+))?$/.exec(verse);
  if (!m) return [];
  const out: string[] = [];
  for (const v of catalog.versions) {
    if (v.work !== work || v.language !== "en") continue;
    const f = path.join(ROOT, "data", "texts", work, v.id, book, `${chapter}.json`);
    if (!existsSync(f)) continue;
    const vs = (JSON.parse(readFileSync(f, "utf8")) as { verses: { v: string; t: string }[] }).verses;
    const i = vs.findIndex((x) => String(x.v) === m[1]);
    const j = m[2] ? vs.findIndex((x) => String(x.v) === m[2]) : i;
    if (i >= 0 && j >= i) out.push(vs.slice(i, j + 1).map((x) => x.t).join(" "));
  }
  return out;
}

/** Every double-quoted phrase is one of the listed quotes; each listed quote is in its verse; written references exist. */
function quoteErrors(o: BookOverview, prose: string[]): string[] {
  const e: string[] = [];
  const quotes = o.quotes ?? [];
  for (const q of quotes) {
    const texts = textsOf(q.work, q.book, q.chapter, String(q.verse));
    if (!texts.length) e.push(`quote "${q.text}": no English text at ${q.work}/${q.book} ${q.chapter}:${q.verse}`);
    else if (!texts.some((t) => ` ${flat(t)} `.includes(` ${flat(q.text)} `))) e.push(`quote "${q.text}" is not in ${q.work}/${q.book} ${q.chapter}:${q.verse}`);
  }
  for (const s of prose) {
    const marks = s.replace(/[\u201c\u201d]/g, '"').split('"');
    if (marks.length % 2 === 0) e.push(`an unclosed quote mark: "${s.slice(0, 50)}"`);
    for (let i = 1; i < marks.length; i += 2)
      if (!quotes.some((q) => ` ${flat(q.text)} `.includes(` ${flat(marks[i])} `))) e.push(`quoted words with no verse in "quotes": ${marks[i]}`);
    if (/\u2018/.test(s)) e.push(`single quote marks (use double quotes, so the words are checked): "${s.slice(0, 50)}"`);
  }
  return e;
}

/** A chapter:verse written in the prose with no book named before it is this book's. */
function refErrors(o: BookOverview, prose: string[]): string[] {
  const e: string[] = [];
  const names = booksOfWork(o.work).map((b) => [b.name, b.id] as const);
  for (const s of prose) {
    const re = /(\d+):(\d+)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(s))) {
      const before = s.slice(0, m.index).replace(/(\d+(:\d+)?(-\d+(:\d+)?)?[,;]\s*)+$/, "").replace(/[\s(-]+$/, "");
      // another book's name right before: check it there; a name we don't know (a capital word): leave it
      const named = names.filter(([n]) => before.endsWith(n)).sort((a, b) => b[0].length - a[0].length)[0];
      const word = /([A-Z][\p{L}'-]+)$/u.exec(before)?.[1];
      if (!named && word && !["In", "At", "See", "Chapter", "Chapters", "Verse", "Verses", "From"].includes(word)) continue;
      const err = placeError(o.work, named?.[1] ?? o.book, Number(m[1]), Number(m[2]));
      if (err) e.push(`in the prose, ${m[0]}: ${err}`);
    }
  }
  return e;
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
  if (o.draft !== undefined && typeof o.draft !== "boolean") e.push("draft: true or false (or left out)");
  if ("published" in o) e.push('"published" is gone: a public overview says nothing, a hidden one "draft": true');
  if (o.authoring?.by !== "ai") e.push('authoring.by: "ai" (the label says so)');
  if (o.authoring?.checkedBy && !o.authoring?.checkedOn) e.push("checkedBy without checkedOn");
  if (!findBook(o.work, o.book)) return [...e, `${o.work}/${o.book} is not a book in the catalog`];
  if (o.summary && (sentences(o.summary) < 2 || sentences(o.summary) > 3)) e.push(`summary: 2-3 sentences (has ${sentences(o.summary)})`);
  if (o.tradition && o.historians && o.tradition.trim() === o.historians.trim()) e.push("tradition and historians must say different things");
  if (!Array.isArray(o.outline) || o.outline.length < 1) e.push("outline: at least one section");
  for (const s of o.outline ?? []) {
    if (!s.title?.trim()) e.push(`outline ${s.range}: no title`);
    e.push(...spanErrors(o, s.range).map((x) => `outline: ${x}`));
  }
  if (!o.start?.why?.trim() || !o.start?.ref) e.push("start: where to begin reading (ref and why)");
  else e.push(...spanErrors(o, o.start.ref).map((x) => `start: ${x}`));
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
  const prose = [o.summary, o.tradition, o.historians, o.start?.why, ...(o.outline ?? []).map((s) => s.title), ...(o.passages ?? []).map((p) => p.why), ...(o.themes ?? []), ...(o.readNext ?? []).map((r) => r.why)].filter(
    (s): s is string => typeof s === "string",
  );
  for (const s of prose) if (/\bmyth|forger|\bforged\b|\bfake/i.test(s)) e.push(`a dismissive word (myth, forgery, fake): "${s.slice(0, 60)}"`);
  e.push(...quoteErrors(o, prose), ...refErrors(o, prose));
  for (const s of prose) if (!plain(s)) e.push(`plain punctuation, no long dashes or "!": "${s.slice(0, 50)}"`);
  // and the page can draw it
  try {
    const v = overviewView(o, true);
    if ([...v.passages, v.start, ...v.outline, ...v.readNext].some((p) => !p.href.startsWith("/read/"))) e.push("a link doesn't go into the reader");
    if (v.lead.length < 30) e.push(`summary: the first sentence is only "${v.lead}"`);
    const html = renderToStaticMarkup(createElement(BookOverviewSection, { view: v }));
    for (const part of ["Written with AI", "Where to start", "What the tradition says", "What historians think", "Key passages", "Themes", "Sources"])
      if (!html.includes(part)) e.push(`the page lacks "${part}"`);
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

const args = process.argv.slice(2);
const only = args.filter((x) => !x.startsWith("--"));
const files: string[] = [];
for (const w of existsSync(DIR) ? readdirSync(DIR) : []) for (const f of readdirSync(path.join(DIR, w))) if (f.endsWith(".json")) files.push(`${w}/${f.replace(/\.json$/, "")}`);
const load = (f: string) => JSON.parse(readFileSync(path.join(DIR, `${f}.json`), "utf8")) as BookOverview;

// every file listed, at its own path
if (!only.length) {
  const { BOOK_OVERVIEWS } = await import("../src/lib/book-overviews-data");
  const listed = BOOK_OVERVIEWS.map((o) => `${o.work}/${o.book}`);
  for (const f of files) if (!listed.includes(f)) fail(`data/book-overviews/${f}.json is not listed in src/lib/book-overviews-data.ts (or its work/book don't match its path)`);
  for (const l of listed) if (!files.includes(l)) fail(`book-overviews-data.ts lists ${l}, which has no file at data/book-overviews/${l}.json`);
  if (new Set(listed).size !== listed.length) fail("a book has two overviews");
}

const all = (only.length ? only : files).map((f) => [f, load(f)] as const);
const urls = new Map<string, string>();
for (const [f, o] of all) {
  const errs = overviewErrors(o);
  if (`${o.work}/${o.book}` !== f) errs.push(`work/book say ${o.work}/${o.book}`);
  if (booksOfWork(o.work).length && !bookLandingPath(o.work, o.book)) errs.push("this book has no page of its own to show it on");
  for (const x of errs) fail(`${f}: ${x}`);
  for (const s of o.sources ?? []) if (s.url) urls.set(s.url, f);
}

if (args.includes("--urls")) {
  const queue = [...urls];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let next = queue.pop(); next; next = queue.pop()) {
        const [url, f] = next;
        let status = 0;
        for (let attempt = 0; attempt < 4; attempt++) {
          status = await fetch(url, { headers: { "User-Agent": "link-check/1.0" } }).then((r) => r.status, () => 0);
          if (status !== 429) break;
          await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
        }
        // (some sites turn scripts away: said, not failed)
        if (status === 403) console.warn(`check by hand, the site refuses scripts: ${url} (${f})`);
        else if (status !== 200) fail(`${f}: source address answered ${status}: ${url}`);
      }
    }),
  );
  console.log(`${urls.size} source addresses opened`);
}

// planted mistakes: each must be caught
const base = files.includes("bible/jhn") ? load("bible/jhn") : undefined;
if (base) {
  const planted: [string, BookOverview][] = [
    ["a verse that doesn't exist", { ...base, passages: [...base.passages.slice(0, 7), { ref: "3:99", why: "x" }] }],
    ["a chapter past the end", { ...base, outline: [{ range: "1-22", title: "x" }] }],
    ["no starting point", { ...base, start: undefined as unknown as BookOverview["start"] }],
    ["quoted words with no verse", { ...base, summary: `${base.summary.replace(/\.$/, "")} "so".` }],
    ["a quote not in its verse", { ...base, quotes: [...(base.quotes ?? []), { text: "the moon is made of cheese", work: "bible", book: "jhn", chapter: 3, verse: "16" }] }],
    ["a written verse that doesn't exist", { ...base, historians: `${base.historians} See 3:99.` }],
    ["a dismissive word", { ...base, historians: `${base.historians} A forgery.` }],
    ["a made-up reference entry", { ...base, places: [{ name: "Atlantis", ref: "atlantis-xyz" }] }],
    ["a missing read-next book", { ...base, readNext: [{ link: { work: "bible", book: "zzz" }, why: "x" }] }],
    ["a long dash", { ...base, summary: `${base.summary} Then \u2014 more.` }],
    ["too many words", { ...base, historians: `${base.historians} ${"word ".repeat(300)}` }],
    ["a backwards range", { ...base, outline: [{ range: "5-2", title: "x" }] }],
    ["no source opened beyond the text", { ...base, sources: base.sources.map((s) => (s.kind === "text" ? s : { ...s, opened: false })) }],
    ["a source without opened", { ...base, sources: [...base.sources, { title: "x", kind: "modern" } as BookOverview["sources"][number]] }],
    ["only the text as a source", { ...base, sources: base.sources.filter((s) => s.kind === "text") }],
  ];
  for (const [name, o] of planted) if (!overviewErrors(o).length) fail(`planted mistake not caught: ${name}`);
}
for (const [s, ok] of [["3", true], ["1-11", true], ["3:16", true], ["1:1-5", true], ["25:19-36:43", true], ["1:5-3", false], ["3:16-1", false], ["a", false], ["1-2-3", false]] as const)
  if (!!parseSpan(s) !== ok) fail(`parseSpan("${s}") should ${ok ? "" : "not "}parse`);

if (failed) {
  console.error(`\n${failed} problem(s) in the book overviews`);
  process.exit(1);
}
console.log(`book overviews: ${all.length} checked (${all.filter(([, o]) => o.draft).length} drafts), planted mistakes caught`);
