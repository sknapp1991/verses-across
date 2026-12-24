/**
 * The chapter list on a book's own page with and without the one-line summaries (src/components/chapter-list.tsx).
 *   npx tsx scripts/test-chapter-summaries.mts
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { findBook } from "../src/lib/catalog";
import { CHAPTER_LINES_PUBLIC, CHAPTER_SUMMARIES, chapterLinesOf, type ChapterSummaries } from "../src/lib/chapter-summaries";
import { ChapterList } from "../src/components/chapter-list";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (f: string) => readFileSync(path.join(ROOT, f), "utf8");
// the pilot books as they will be once a second reader is named
const checked = CHAPTER_SUMMARIES.map((s) => ({ ...s, checkedBy: "test" }));
const html = (work: string, id: string, show?: boolean, all: readonly ChapterSummaries[] = checked) =>
  renderToStaticMarkup(createElement(ChapterList, { work, book: findBook(work, id)!, summaries: chapterLinesOf(work, id, show, all) }));
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

// off by default: the number grid, no line, no label
assert.equal(CHAPTER_LINES_PUBLIC, false);
const off = html("bible", "gen");
assert.equal(count(off, /<a /g), 50);
assert.ok(off.includes("grid-cols-") && !off.includes("written with AI") && !off.includes("Cain kills"));

// on: a row per chapter, labelled, 44px targets
const on = html("bible", "gen", true);
assert.equal(count(on, /<a /g), 50);
assert.equal(count(on, /min-h-11/g), 50);
assert.ok(on.includes("written with AI") && on.includes("Checked against the chapters by a second reader"));
assert.ok(on.includes("Cain kills his brother Abel") && on.includes('href="/read/bible/gen/4"'));
assert.ok(!on.includes("grid-cols-"));

// the flag alone is not enough: a book with no named second reader keeps the grid
const unread = html("bible", "gen", true, CHAPTER_SUMMARIES.map((s) => ({ ...s, checkedBy: null })));
assert.equal(unread, off);

// a book whose name starts with a number: only the chapter number comes off the screen reader's book name
const sam = html("bible", "1sa", true, [{ work: "bible", book: "1sa", checkedBy: "test", lines: { "1": "A line." } }]);
assert.ok(sam.includes('<span class="sr-only">1 Samuel </span>1</span>'), "1 Samuel 1");

// part-written (Quran 1-10): rows, then the grid for the rest, every surah once and in order
const q = html("quran", "quran", true);
assert.equal(count(q, /<a /g), 114);
assert.deepEqual([...q.matchAll(/href="\/read\/quran\/quran\/(\d+)"/g)].map((m) => Number(m[1])), Array.from({ length: 114 }, (_, i) => i + 1));
assert.ok(q.indexOf("divide-y") < q.indexOf("grid-cols-"));
assert.ok(q.includes('<span class="sr-only">Surah </span>1'));

// a book with no lines keeps the grid even when on
assert.ok(html("bible", "exo", true).includes("grid-cols-"));

// the landing page draws this list, gated by the flag (it passes no "show")
assert.match(read("src/components/landing-page.tsx"), /<ChapterList [^>]*summaries=\{chapterLinesOf\(l\.work, book\.id\)\}/);

// no newer web APIs or CSS (Safari 15.6)
for (const f of ["src/components/chapter-list.tsx", "src/lib/chapter-summaries.ts"])
  assert.doesNotMatch(read(f), /\.at\(|structuredClone|:has\(|has-\[|\(\?<[=!]|findLast|color-mix/, f);

console.log("chapter summaries: list, flag and part-written book OK");
