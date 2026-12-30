/**
 * What each version covers, read from its text files on disk (data/texts/<work>/<version>/) by
 * scripts/build-language-scopes.mts into data/language-scopes.json, which the language pages read (language-scopes.ts).
 * Never imported by a page: reading data/texts inside next build made the Workers build run out of time (Dec 30).
 * Words for it: language-pages.ts describeScope.
 *
 *  - A version with a verse index (index.json "verseCounts": every Bible) has a book when any of its chapters has
 *    verses, and has it whole when every chapter has verses and its verse count is close enough to the grid (bookIsWhole).
 *  - Any other version: the books it has a folder for (whether each chapter has text isn't known: describeScope then
 *    says "has text in", never "whole").
 *  - "Start reading" opens the first chapter of the start book that has verses (an empty chapter's file says
 *    "verses":[] with a note, as Djinang's Luke 1 does).
 *
 * Node only (fs): the build script and scripts/test-languages-pages.mts (which checks the JSON is current).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { booksOfWork, findBook, isLiteratureWork } from "./catalog";
import { describeScope, startBook, type Coverage, type Scope } from "./language-pages";
import type { Version } from "./schema";
import { PASSAGES } from "./omitted-verses";
import marks from "../../data/bible-differences-marks.json";

const TEXTS = () => join(process.cwd(), "data", "texts");

/**
 * The Bible's verse grid (every Bible here is lined up on the KJV's: its index.json), and the verses a book may lack
 * and still count as whole: the "Not in every Bible" verses (data/bible-differences-marks.json; a marked passage by
 * its whole length, omitted-verses.ts PASSAGES), plus a verse or two of slack for verses shown joined to the one
 * before (3 John 15 with 14). A short book with only some of its verses (Obadiah with five) is in part.
 */
let grid: Record<string, number[]> | null | undefined;
function kjvGrid(): Record<string, number[]> | null {
  if (grid === undefined) {
    try {
      grid = (JSON.parse(readFileSync(join(TEXTS(), "bible", "kjv", "index.json"), "utf8")) as { verseCounts: Record<string, number[]> }).verseCounts;
    } catch {
      grid = null;
    }
  }
  return grid;
}
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
export function verseAllowance(book: string, total: number): number {
  let variants = 0;
  for (const k of Object.keys(marks)) if (k.startsWith(`${book}/`)) variants += PASSAGES[k.replace(/\//g, "-")] ? PASSAGES[k.replace(/\//g, "-")].to - Number(k.split("/")[2]) + 1 : 1;
  return variants + Math.max(1, Math.ceil(total * 0.01));
}
/** Whole: every chapter has verses and, on the Bible's grid, no more verses are missing than the allowance. */
export function bookIsWhole(work: string, book: string, chapters: number, counts: readonly number[]): boolean {
  if (counts.filter((x) => x > 0).length < chapters) return false;
  const g = work === "bible" ? kjvGrid()?.[book] : undefined;
  if (!g) return true;
  const want = sum(g);
  return sum(counts) >= want - verseAllowance(book, want);
}
const EMPTY = /"verses"\s*:\s*\[\s*\]/;

/** The books a version has text in, or null when its folder isn't there. */
export function coverageOf(v: Pick<Version, "work" | "id">): Coverage | null {
  const dir = join(TEXTS(), v.work, v.id);
  if (!existsSync(dir)) return null;
  const out: Coverage = new Map();
  const index = join(dir, "index.json");
  if (existsSync(index)) {
    try {
      const counts = (JSON.parse(readFileSync(index, "utf8")) as { verseCounts?: Record<string, number[]> }).verseCounts;
      if (counts) {
        for (const b of booksOfWork(v.work)) {
          const c = counts[b.id] ?? [];
          if (c.some((x) => x > 0)) out.set(b.id, { full: bookIsWhole(v.work, b.id, b.chapters ?? 0, c) });
        }
        return out;
      }
    } catch {
      /* unreadable index: fall back to the folders */
    }
  }
  // literature: one book, kept whole by its importer (and thousands of files we needn't look at)
  const books = booksOfWork(v.work);
  if (isLiteratureWork(v.work)) {
    for (const b of books) out.set(b.id, { full: null });
    return out;
  }
  const folders = new Set(readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name));
  for (const b of books) if (folders.has(b.id)) out.set(b.id, { full: null });
  return out;
}

/** The first chapter of a book that has verses in this version (1 when it can't tell). */
export function firstChapterWithText(v: Pick<Version, "work" | "id">, book: string): number {
  const last = findBook(v.work, book)?.chapters ?? 1;
  if (isLiteratureWork(v.work)) return 1;
  for (let c = 1; c <= last; c++) {
    const f = join(TEXTS(), v.work, v.id, book, `${c}.json`);
    if (!existsSync(f)) continue;
    try {
      if (!EMPTY.test(readFileSync(f, "utf8").slice(0, 4000))) return c;
    } catch {
      return c;
    }
  }
  return 1;
}

export type VersionScope = Scope & { start: { book: string; chapter: number } | null; known: boolean };

/** A version's scope line and where to start reading it, from its files (scripts/build-language-scopes.mts). */
export function computeVersionScope(v: Pick<Version, "work" | "id">): VersionScope {
  const has = coverageOf(v);
  // a version with no text folder would be listed with nothing said about it: fail the build (and the test) instead
  if (!has) throw new Error(`[language-scope] data/texts/${v.work}/${v.id} not found: the language page can't say what it covers.`);
  const scope = describeScope(v, has);
  const book = startBook(v, has, scope);
  return { ...scope, start: book ? { book, chapter: firstChapterWithText(v, book) } : null, known: !!has };
}
