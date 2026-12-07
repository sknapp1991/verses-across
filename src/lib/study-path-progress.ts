/**
 * Study paths' progress on this device (study-paths:v1 in localStorage), shared by the Study paths page
 * (components/study-paths.tsx) and the reader's Study path bar (components/study-path-bar.tsx), so a day ticked in
 * either place is the same tick. The lab's "The whole path" badge reads the same record (lab-badges.ts).
 * Not part of sync (sync.ts): ticks, start dates and answers stay on this device, as the page says.
 *
 * Days are counted two ways: (week, day) inside a path (the page's "Week 2, day 3"), and a day number from 1 to
 * the path's length (the reader bar's "Day 8 of 20"). A reading opened from a study path carries
 * ?path=<id>&day=<n> (withPathDay), and the reader keeps that as the tab's "active path day" (sessionStorage), so
 * the bar stays while the reader walks through the day's readings.
 *
 * Plain storage calls and URLSearchParams only (Safari 15.6, my brother's test browser).
 */

export type PathState = { start?: string; done: Record<string, boolean>; notes: Record<string, string> };
export type Saved = { open?: string; paths: Record<string, PathState> };
/** Just the shape these functions need (a raw StudyPath or a ResolvedPath). */
export type PathShape = { weeks: { days: unknown[] }[] };
export type WeekDay = { w: number; d: number };

export const KEY = "study-paths:v1";
/** Fired on window after the record changes here, so an open page or bar redraws. */
export const PATHS_EVENT = "va-study-paths";
export const EMPTY: PathState = { done: {}, notes: {} };
export const dayKey = (w: number, d: number) => `${w}-${d}`;

const store = (kind: "local" | "session"): Storage | null => {
  try {
    return typeof window === "undefined" ? null : kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null; // (blocked storage)
  }
};

export function parseSaved(raw: string | null): Saved {
  try {
    if (raw) {
      const s = JSON.parse(raw) as Saved;
      if (s && typeof s === "object" && s.paths && typeof s.paths === "object") return s;
    }
  } catch {
    /* (unreadable: start fresh) */
  }
  return { paths: {} };
}

/** The raw record (a string, so it can be a useSyncExternalStore snapshot). */
export function readSavedRaw(): string | null {
  try {
    return store("local")?.getItem(KEY) ?? null;
  } catch {
    return null;
  }
}

export function loadPaths(): Saved {
  return parseSaved(readSavedRaw());
}

export function savePaths(s: Saved) {
  try {
    store("local")?.setItem(KEY, JSON.stringify(s));
  } catch {
    /* (not saved: the page still works for this visit) */
  }
  try {
    window.dispatchEvent(new Event(PATHS_EVENT));
  } catch {
    /* (no window: a test) */
  }
}

const rec = <T>(x: unknown): Record<string, T> => (x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, T>) : {});

/** One path's state, with `done` and `notes` always there (a record from elsewhere may lack them). */
export function stateOf(s: Saved, id: string): PathState {
  const st = rec<PathState | undefined>(s.paths)[id];
  if (!st || typeof st !== "object") return EMPTY;
  return { ...st, done: rec<boolean>(st.done), notes: rec<string>(st.notes) };
}

/**
 * Change the record as it is saved now (not as a page last read it), and save it: a tick made in another tab or
 * by the reader's bar is never written over by an older copy.
 */
export function updatePaths(fn: (s: Saved) => Saved): Saved {
  const s = fn(loadPaths());
  savePaths(s);
  return s;
}

/* ---------------- counting days ---------------- */

export const dayCount = (p: PathShape) => p.weeks.reduce((n, w) => n + w.days.length, 0);
export const doneCount = (p: PathShape, st: PathState) =>
  p.weeks.reduce((n, w, wi) => n + w.days.filter((_, di) => st.done[dayKey(wi, di)]).length, 0);
export const isFinished = (p: PathShape, st: PathState) => dayCount(p) > 0 && doneCount(p, st) === dayCount(p);

/** The first day not yet done (or the last day when all are done). */
export function firstOpen(p: PathShape, st: PathState): WeekDay {
  for (let wi = 0; wi < p.weeks.length; wi++)
    for (let di = 0; di < p.weeks[wi].days.length; di++) if (!st.done[dayKey(wi, di)]) return { w: wi, d: di };
  const w = p.weeks.length - 1;
  return { w, d: p.weeks[w].days.length - 1 };
}

/** Day number n (1 = week 1, day 1) as week and day, or null when the path has no such day. */
export function dayAt(p: PathShape, n: number): WeekDay | null {
  if (!Number.isInteger(n) || n < 1) return null;
  let left = n;
  for (let wi = 0; wi < p.weeks.length; wi++) {
    const len = p.weeks[wi].days.length;
    if (left <= len) return { w: wi, d: left - 1 };
    left -= len;
  }
  return null;
}

/** The day number (from 1) of week w, day d. */
export function dayNumber(p: PathShape, w: number, d: number): number {
  let n = 0;
  for (let wi = 0; wi < w; wi++) n += p.weeks[wi].days.length;
  return n + d + 1;
}

/** The day after day n, or null after the last day. */
export function nextDay(p: PathShape, n: number): number | null {
  return n >= 1 && n < dayCount(p) ? n + 1 : null;
}

/**
 * Coming back to the path from day n: the day to scroll to and highlight. Day n itself while it isn't done; once
 * it is, the first day after it not done yet (wrapping to an earlier open day), else day n (the path is finished).
 */
export function focusAfter(p: PathShape, st: PathState, n: number): WeekDay | null {
  const here = dayAt(p, n);
  if (!here) return null;
  if (!st.done[dayKey(here.w, here.d)]) return here;
  const total = dayCount(p);
  for (let i = 1; i < total; i++) {
    const at = dayAt(p, ((n - 1 + i) % total) + 1)!;
    if (!st.done[dayKey(at.w, at.d)]) return at;
  }
  return here;
}

/* ---------------- ticking a day ---------------- */

/** The record with week w, day d of path `id` ticked (or not); the path's start date is set if it had none. */
export function withDayDone(s: Saved, id: string, w: number, d: number, done: boolean): Saved {
  const st = stateOf(s, id);
  const k = dayKey(w, d);
  const doneMap = { ...st.done };
  if (done) doneMap[k] = true;
  else delete doneMap[k];
  return { ...s, paths: { ...s.paths, [id]: { ...st, start: st.start ?? new Date().toISOString(), done: doneMap } } };
}

/** Tick (or untick) day n of a path in the saved record. Returns the new record, or null if there's no such day. */
export function markDayDone(id: string, p: PathShape, n: number, done = true): Saved | null {
  const at = dayAt(p, n);
  if (!at) return null;
  return updatePaths((s) => withDayDone(s, id, at.w, at.d, done));
}

/* ---------------- the link into the reader, and back ---------------- */

const ID = /^[a-z0-9-]{1,40}$/;

/** "path=<id>&day=<n>": what a reading's link carries into the reader. */
export const pathDayQuery = (id: string, n: number) => `path=${encodeURIComponent(id)}&day=${n}`;

/** `href` with `query` added (after any ?v=, before any #verse). */
export function withQuery(href: string, query?: string): string {
  if (!query) return href;
  const hash = href.indexOf("#");
  const base = hash < 0 ? href : href.slice(0, hash);
  const tail = hash < 0 ? "" : href.slice(hash);
  return `${base}${base.includes("?") ? "&" : "?"}${query}${tail}`;
}

/** A reader link that remembers the study path day it was opened from. */
export const withPathDay = (href: string, id: string, n: number) => withQuery(href, pathDayQuery(id, n));

export type PathDay = { path: string; day: number };

/** ?path=<id>&day=<n> from an address's search part (or null when either is missing or malformed). */
export function parsePathDay(search: string): PathDay | null {
  let q: URLSearchParams;
  try {
    q = new URLSearchParams(search);
  } catch {
    return null;
  }
  const path = q.get("path") ?? "";
  const dayText = q.get("day") ?? "";
  if (!ID.test(path) || !/^\d{1,3}$/.test(dayText)) return null;
  const day = Number(dayText);
  return day >= 1 ? { path, day } : null;
}

/** The address without ?path=&day= (kept: ?v= and the #verse), so a copied or shared address carries no path bar. */
export function withoutPathDay(pathname: string, search: string, hash: string): string {
  // (by hand: URLSearchParams would rewrite "?v=kjv,web" as "?v=kjv%2Cweb")
  const rest = search
    .replace(/^\?/, "")
    .split("&")
    .filter((kv) => kv && !/^(path|day)(=|$)/.test(kv))
    .join("&");
  return `${pathname}${rest ? `?${rest}` : ""}${hash}`;
}

/** The Study paths page opened on this path, scrolled to the day after n (`open`: open day n itself). */
export const pathPageHref = (id: string, n: number, open = false) => `/study-paths?${pathDayQuery(id, n)}${open ? "&view=day" : ""}`;

/* ---------------- the tab's active path day (the reader bar) ---------------- */

const ACTIVE = "study-paths:active";
export const ACTIVE_EVENT = "va-study-path-active";
/** An active path day is forgotten after this long (a phone's tab can stay open for weeks). */
export const ACTIVE_MAX_AGE = 12 * 60 * 60 * 1000;

/** Kept here too, for a browser that blocks storage (the bar then lasts until the page is reloaded). */
let mem: string | null = null;

export function readActiveRaw(): string | null {
  try {
    const s = store("session");
    return s ? (s.getItem(ACTIVE) ?? mem) : mem;
  } catch {
    return mem;
  }
}

/** The active path day, if it's well formed and was set less than ACTIVE_MAX_AGE ago. */
export function parseActive(raw: string | null, now = Date.now()): PathDay | null {
  if (!raw) return null;
  try {
    const a = JSON.parse(raw) as PathDay & { at?: number };
    if (!a || typeof a.at !== "number" || !(now - a.at < ACTIVE_MAX_AGE) || a.at > now + 60_000) return null;
    return typeof a.path === "string" && ID.test(a.path) && Number.isInteger(a.day) && a.day >= 1 ? { path: a.path, day: a.day } : null;
  } catch {
    return null;
  }
}

export function setActive(a: PathDay | null, now = Date.now()) {
  mem = a ? JSON.stringify({ path: a.path, day: a.day, at: now }) : null;
  try {
    const s = store("session");
    if (mem) s?.setItem(ACTIVE, mem);
    else s?.removeItem(ACTIVE);
  } catch {
    /* (blocked storage: the bar shows for this page only) */
  }
  try {
    window.dispatchEvent(new Event(ACTIVE_EVENT));
  } catch {
    /* (no window: a test) */
  }
}
