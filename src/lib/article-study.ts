"use client";
/**
 * What a reader saves from the articles' Study guide (hub b53fdab9): a verse, a word, a name, a book, a theme or a
 * related article, ticked to study later. Kept on this device (like the reflection answers), shown in My Study's
 * Articles tab with the articles read there, and used for the bookcase's "Suggested for you" shelf.
 */
import { useSyncExternalStore } from "react";
import { touch } from "./stamps";
import { cleanType, DEFAULT_TYPE, MARKS_KEY, RESUME_KEY, TYPE_KEY, withSpot, type ArticleMark, type ArticleType, type ResumeSpot } from "./article-reading";

export const SAVED = "va-article-saved:v1"; // localStorage: { [id]: SavedRef }
export const READ = "va-article-read:v1"; // localStorage: { slug: { depth: "YYYY-MM-DD" } } (article-reader writes it)
const EVENT = "va-article-study";

export type SavedKind = "verse" | "word" | "name" | "book" | "theme" | "article" | "text";
export type SavedRef = {
  id: string;
  kind: SavedKind;
  label: string;
  /** where it opens: a verse or chapter in the reader, an article, a Wikipedia page… */
  href?: string;
  /** the article it was saved from */
  slug: string;
  articleTitle: string;
  note?: string;
  at: number;
};

function read<T>(key: string, empty: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? empty;
  } catch {
    return empty;
  }
}

/** A storage listener (another tab) that runs only when `key` changed, or when the whole store was cleared (key null). */
const onlyFor = (key: string, on: () => void) => (e: StorageEvent) => {
  if (e.key === null || e.key === key) on();
};

let snapshot: Record<string, SavedRef> | null = null;
const subscribe = (cb: () => void) => {
  const on = () => {
    snapshot = null;
    cb();
  };
  const onStorage = onlyFor(SAVED, on);
  window.addEventListener(EVENT, on);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, on);
    window.removeEventListener("storage", onStorage);
  };
};
const get = () => (snapshot ??= read<Record<string, SavedRef>>(SAVED, {}));
const EMPTY: Record<string, SavedRef> = {};

/** Everything saved from the articles, by id (the server and first paint see nothing). */
export function useSavedRefs(): Record<string, SavedRef> {
  return useSyncExternalStore(subscribe, get, () => EMPTY);
}

export function toggleSaved(ref: Omit<SavedRef, "at">, on: boolean) {
  const all = { ...read<Record<string, SavedRef>>(SAVED, {}) };
  if (on) all[ref.id] = { ...ref, at: Date.now() };
  else delete all[ref.id];
  try {
    localStorage.setItem(SAVED, JSON.stringify(all));
  } catch {
    /* storage blocked: nothing kept */
  }
  touch("articles"); // (sync carries it to the other devices)
  snapshot = null;
  window.dispatchEvent(new Event(EVENT));
}

/** The articles read on this device, by slug: the depths and the day each was marked read. */
export function readArticles(): Record<string, Partial<Record<string, string>>> {
  return read(READ, {});
}
/** Tell the bookcase and My Study that an article was marked read (article-reader calls it). */
export const articleStudyChanged = () => window.dispatchEvent(new Event(EVENT));

let readSnap: Record<string, Partial<Record<string, string>>> | null = null;
const subscribeRead = (cb: () => void) => {
  const on = () => {
    readSnap = null;
    cb();
  };
  const onStorage = onlyFor(READ, on);
  window.addEventListener(EVENT, on);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, on);
    window.removeEventListener("storage", onStorage);
  };
};
const EMPTY_READ: Record<string, Partial<Record<string, string>>> = {};
export function useReadArticles() {
  return useSyncExternalStore(subscribeRead, () => (readSnap ??= readArticles()), () => EMPTY_READ);
}

/**
 * Articles to suggest: unread ones that share the most themes and traditions with what this reader has read and
 * saved (each read article counts its themes twice), newest first among equals. With nothing read yet: the newest.
 */
export function suggestArticles<T extends { slug: string; themes: string[]; traditions: string[]; date: string }>(
  all: T[],
  read: Record<string, unknown>,
  saved: Record<string, SavedRef>,
  limit = 4,
): T[] {
  const weight = new Map<string, number>();
  const bump = (k: string, n: number) => weight.set(k, (weight.get(k) ?? 0) + n);
  for (const a of all)
    if (read[a.slug]) {
      a.themes.forEach((t) => bump(`t:${t}`, 2));
      a.traditions.forEach((t) => bump(`r:${t}`, 1));
    }
  for (const s of Object.values(saved)) if (s.kind === "theme") bump(`t:${s.label}`, 3);
  const unread = all.filter((a) => !read[a.slug]);
  if (!weight.size) return [...unread].sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
  return unread
    .map((a) => ({ a, s: a.themes.reduce((n, t) => n + (weight.get(`t:${t}`) ?? 0), 0) + a.traditions.reduce((n, t) => n + (weight.get(`r:${t}`) ?? 0), 0) }))
    .sort((x, y) => y.s - x.s || y.a.date.localeCompare(x.a.date))
    .slice(0, limit)
    .map((x) => x.a);
}

/* ---- The Articles page's Library view (my brother's ticket e555be87): the whole page as a bookcase. On this device. ---- */
const VIEW = "va-articles-view:v1";
const viewSubs = new Set<() => void>();
function readView(): boolean {
  try {
    return localStorage.getItem(VIEW) === "library";
  } catch {
    return false;
  }
}
export function setLibraryView(on: boolean) {
  try {
    if (on) localStorage.setItem(VIEW, "library");
    else localStorage.removeItem(VIEW);
  } catch {
    /* fine without */
  }
  viewSubs.forEach((l) => l());
}
export function useLibraryView(): boolean {
  return useSyncExternalStore(
    (l) => {
      viewSubs.add(l);
      return () => viewSubs.delete(l);
    },
    readView,
    () => false,
  );
}

/* ---- The bookcase in HD (my brother's ticket 126db598): textures and spine details; SD (the plain one) by default ---- */
const HD = "va-bookcase-hd:v1";
const hdSubs = new Set<() => void>();
function readHd(): boolean {
  try {
    return localStorage.getItem(HD) === "1";
  } catch {
    return false;
  }
}
export function setBookcaseHd(on: boolean) {
  try {
    if (on) localStorage.setItem(HD, "1");
    else localStorage.removeItem(HD);
  } catch {
    /* fine without */
  }
  hdSubs.forEach((l) => l());
}
export function useBookcaseHd(): boolean {
  return useSyncExternalStore(
    (l) => {
      hdSubs.add(l);
      return () => hdSubs.delete(l);
    },
    readHd,
    () => false,
  );
}

/* ---- Aa on the article page (docs/articles-review.md, 2): text size and line spacing, on this device ---- */
const typeSubs = new Set<() => void>();
let typeSnap: ArticleType | null = null;
function readType(): ArticleType {
  return (typeSnap ??= cleanType(read<unknown>(TYPE_KEY, null)));
}
export function setArticleType(t: ArticleType) {
  try {
    localStorage.setItem(TYPE_KEY, JSON.stringify(cleanType(t)));
  } catch {
    /* fine without: this visit only */
  }
  typeSnap = cleanType(t);
  typeSubs.forEach((l) => l());
}
export function useArticleType(): ArticleType {
  return useSyncExternalStore(
    (l) => {
      typeSubs.add(l);
      return () => typeSubs.delete(l);
    },
    readType,
    () => DEFAULT_TYPE,
  );
}

/* ---- Highlights and notes in the text (7): kept with the reflection answers, synced the same way ---- */
let marksSnap: Record<string, ArticleMark> | null = null;
const subscribeMarks = (cb: () => void) => {
  const on = () => {
    marksSnap = null;
    cb();
  };
  const onStorage = onlyFor(MARKS_KEY, on);
  window.addEventListener(EVENT, on);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, on);
    window.removeEventListener("storage", onStorage);
  };
};
const EMPTY_MARKS: Record<string, ArticleMark> = {};
/** Every highlight and note made in the articles, by id (the server and first paint see none). */
export function useArticleMarks(): Record<string, ArticleMark> {
  return useSyncExternalStore(subscribeMarks, () => (marksSnap ??= read<Record<string, ArticleMark>>(MARKS_KEY, {})), () => EMPTY_MARKS);
}
export function readMarks(): Record<string, ArticleMark> {
  return read<Record<string, ArticleMark>>(MARKS_KEY, {});
}
/** Save (or, with null, remove) one mark. */
export function saveMark(id: string, mark: ArticleMark | null) {
  const all = { ...readMarks() };
  if (mark) all[id] = mark;
  else delete all[id];
  try {
    localStorage.setItem(MARKS_KEY, JSON.stringify(all));
  } catch {
    /* storage blocked: nothing kept */
  }
  touch("marks"); // (sync carries it to the other devices, in an area of its own)
  marksSnap = null;
  window.dispatchEvent(new Event(EVENT));
}

/* ---- Resume where you left off (3): the spot in each article and depth, on this device only (not synced) ---- */
export function loadSpot(id: string): ResumeSpot | undefined {
  return read<Record<string, ResumeSpot>>(RESUME_KEY, {})[id];
}
export function saveSpot(id: string, spot: ResumeSpot | null) {
  try {
    localStorage.setItem(RESUME_KEY, JSON.stringify(withSpot(read<Record<string, ResumeSpot>>(RESUME_KEY, {}), id, spot)));
  } catch {
    /* storage blocked: nothing kept */
  }
}
