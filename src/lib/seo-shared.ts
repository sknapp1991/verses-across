/**
 * Search-engine helpers that need no server APIs (also used by scripts/build-og.tsx).
 */
import { catalog, chapterTitle, DEFAULT_VERSIONS, findBook, getVersion, sideOfWork, versionsForWork, type BookEntry } from "./catalog";
import type { Version } from "./schema";

import { SITE_ORIGIN } from "./site";

/** This site's address (versesacross.com or libraryacross.com, src/lib/site.ts). */
export const SITE = SITE_ORIGIN;

/** The versions a chapter's main address (no ?v=) shows a first-time visitor, and so what search engines see. */
export function seoVersions(work: string): Version[] {
  const ids = DEFAULT_VERSIONS[work] ?? versionsForWork(work).slice(0, 1).map((v) => v.id);
  return ids.map(getVersion).filter((v): v is Version => !!v);
}

/** "KJV, WEB & RVR1909" */
export function joinAbbrs(vs: Version[]): string {
  const a = vs.map((v) => v.abbr);
  return a.length < 2 ? (a[0] ?? "") : `${a.slice(0, -1).join(", ")} & ${a[a.length - 1]}`;
}

const workName = (work: string) => catalog.works.find((w) => w.id === work)?.name ?? "";
const core = (s: string) => s.toLowerCase().replace(/^the /, "").replace(/\s*\(.*\)\s*/g, "").trim();

/**
 * "Surah 1 · The Quran": the chapter's own title, plus the work's name when the title doesn't already
 * say which text it is ("Dhammapada 1" and "Bhagavad Gita, Chapter 2" stay as they are).
 */
export function seoChapterName(book: BookEntry, chapter: number): string {
  const t = chapterTitle(book, chapter, book.id);
  const w = workName(book.work!);
  return w && !core(t).startsWith(core(w)) ? `${t} · ${w}` : t;
}

export type ChapterRef = { work: string; book: string; chapter: number };

/** Validate route params against the catalog. */
export function parseChapter(work: string, bookId: string, chapter: string): (ChapterRef & { entry: BookEntry }) | null {
  const entry = findBook(work, bookId);
  // only the plain form ("3"): "03", "3.0", "+3" or "3e0" are other addresses for the same chapter (a 404, not a copy)
  if (!entry || !/^[1-9]\d*$/.test(chapter)) return null;
  const n = Number(chapter);
  if (n > (entry.chapters ?? 0)) return null;
  return { work, book: bookId, chapter: n, entry };
}

export const chapterPath = (r: ChapterRef) => `/read/${r.work}/${r.book}/${r.chapter}`;
/** Each scripture book has its own preview picture; Library Across's books use the site's (not 1,000 more files). */
export const ogImagePath = (r: { work: string; book: string }) => (sideOfWork(r.work) === "library" ? "/opengraph-image.png" : `/og/${r.work}/${r.book}.png`);

/** First words of a verse for a description: whole words, about `max` characters. */
export function snippet(text: string, max = 120): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t.replace(/[,;:]$/, "");
  const cut = t.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).replace(/[,;:.\s]+$/, "")}…`;
}
