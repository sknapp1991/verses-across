/**
 * Study paths' progress on this device (study-paths:v1 in localStorage), shared by the Study paths page
 * (components/study-paths.tsx) and the reader's Study path bar (components/study-path-bar.tsx), so a day ticked in
 * either place is the same tick. The lab's "The whole path" badge reads the same record (lab-badges.ts).
 * Not part of sync (sync.ts): ticks, start dates and answers stay on this device, as the page says.
 *
 * Lessons are counted two ways: (part, lesson) inside a path (storage keeps week/day: "w-d", unchanged, so saved ticks
 * keep working), and a lesson number from 1 to the path's length (the reader bar's "Lesson 8 of 20"). A reading opened
 * from a study path carries ?path=<id>&day=<n> (withPathDay; the address keeps the name "day"), and the reader keeps
 * that as the tab's "active path day" (sessionStorage), so the bar stays while the reader walks through the lesson's
 * readings.
 *
 * Lessons at your own pace (my brother, hub bcb361d0, Dec 13): each step is a lesson, done whenever; no schedule, no due
 * dates, no today, no weekends, no ahead or behind. The current lesson is the first not done (progressOf). This
 * replaced the weekday schedule of fc612d6f (Dec 7).
 *
 * Plain storage calls and URLSearchParams only (Safari 15.6, my brother's test browser).
 */
/** `start`: when the path was begun (no schedule now); `started`: an older first start kept by the retired Restart (shown as "Started"). */
export type PathState = {
  start?: string;
  started?: string;
  done: Record<string, boolean>;
  notes: Record<string, string>;
  /** each reading of a day read (readKey: "w-d:<reading id>"); added Dec 7, so older records have none (stateOf gives {}) */
  read?: Record<string, boolean>;
};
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
  return { ...st, done: rec<boolean>(st.done), notes: rec<string>(st.notes), read: rec<boolean>(st.read) };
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

/** Lesson number n (1 = part 1, lesson 1) as week and day, or null when the path has no such day. */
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
export function withDayDone(s: Saved, id: string, w: number, d: number, done: boolean, now = Date.now()): Saved {
  const st = stateOf(s, id);
  const k = dayKey(w, d);
  const doneMap = { ...st.done };
  if (done) doneMap[k] = true;
  else delete doneMap[k];
  return { ...s, paths: { ...s.paths, [id]: { ...st, start: st.start ?? new Date(now).toISOString(), done: doneMap } } };
}

/** Tick (or untick) day n of a path in the saved record. Returns the new record, or null if there's no such day. */
export function markDayDone(id: string, p: PathShape, n: number, done = true, now = Date.now()): Saved | null {
  const at = dayAt(p, n);
  if (!at) return null;
  return updatePaths((s) => withDayDone(s, id, at.w, at.d, done, now));
}

/* ---------------- each reading of a day read (my brother, fc612d6f: ticks beside the readings too) ---------------- */

/**
 * A reading's own id: "work/book/chapter", plus ":verses" when the reading names some (so the same chapter twice in a
 * day stays two readings). Marks are kept by this id, not by position, so reordering or editing a day's readings never
 * moves a mark onto another reading. lib/study-paths.ts gives each resolved reading this id.
 */
export const readingId = (r: { work: string; book: string; chapter: number; v?: string }) => `${r.work}/${r.book}/${r.chapter}${r.v ? `:${r.v}` : ""}`;

/** The key of one reading of week w, day d: "w-d:<reading id>". */
export const readKey = (w: number, d: number, id: string) => `${dayKey(w, d)}:${id}`;
/** The first version's keys ("w-d:<position>", Dec 7 for a few hours), moved over by migrateReadMarks. */
const OLD_KEY = /^(\d+)-(\d+):(\d+)$/;

/** The record with that reading of that day marked read (or not). The path's start date is left as it is. */
export function withReadingRead(s: Saved, id: string, w: number, d: number, reading: string, on: boolean): Saved {
  const st = stateOf(s, id);
  const read = { ...st.read };
  if (on) read[readKey(w, d, reading)] = true;
  else delete read[readKey(w, d, reading)];
  return { ...s, paths: { ...s.paths, [id]: { ...st, read } } };
}

/**
 * Study paths v2 (hub 67f64799): the day page's one "Done with this lesson" button. The day is ticked done and each of its
 * readings marked read too (the readings are shown on the day itself now), so the reader's bar and the "1 of 2 read"
 * counts agree with it. Unticking only takes the day's tick away: the read marks stay, as they would in the reader.
 */
export function withDayFinished(s: Saved, id: string, w: number, d: number, readings: string[], done: boolean, now = Date.now()): Saved {
  let next = withDayDone(s, id, w, d, done, now);
  if (done) for (const r of readings) if (r) next = withReadingRead(next, id, w, d, r, true);
  return next;
}

/** Mark one reading of day n read (opened from the path, or ticked by hand), in the saved record. Null if no such day. */
export function markReadingRead(id: string, p: PathShape, n: number, reading: string, on = true): Saved | null {
  const at = dayAt(p, n);
  if (!at || !reading) return null;
  return updatePaths((s) => withReadingRead(s, id, at.w, at.d, reading, on));
}

/** Which of a day's readings (their ids, in order) are read. */
export function readingsRead(st: PathState, w: number, d: number, ids: string[]): boolean[] {
  const read = st.read ?? {};
  return ids.map((id) => !!read[readKey(w, d, id)]);
}

/**
 * The gentle prompt: every reading of the day read, but the day not ticked done ("All readings done · Mark lesson N
 * done"). Never ticked for the reader, so the day's question still gets its chance.
 */
export function readingsPrompt(st: PathState, w: number, d: number, ids: string[]): boolean {
  return ids.length > 0 && !st.done[dayKey(w, d)] && readingsRead(st, w, d, ids).every(Boolean);
}

/**
 * Old position keys ("0-3:1") to reading ids, using each day's current readings (`idsFor`: the day's reading ids in
 * order, as the first version counted them: the readings that resolve). A key with no reading at its position is
 * dropped. Returns null when there was nothing to move.
 */
export function migrateReadMarks(s: Saved, idsFor: (path: string, w: number, d: number) => string[] | null): Saved | null {
  let changed = false;
  const paths: Record<string, PathState> = { ...s.paths };
  for (const pid of Object.keys(s.paths)) {
    const st = stateOf(s, pid);
    const read = st.read ?? {};
    if (!Object.keys(read).some((k) => OLD_KEY.test(k))) continue;
    const next: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(read)) {
      const m = OLD_KEY.exec(k);
      if (!m) {
        next[k] = v;
        continue;
      }
      const ids = idsFor(pid, Number(m[1]), Number(m[2]));
      const rid = ids ? ids[Number(m[3])] : undefined;
      if (rid && v) next[readKey(Number(m[1]), Number(m[2]), rid)] = true;
    }
    paths[pid] = { ...st, read: next };
    changed = true;
  }
  return changed ? { ...s, paths } : null;
}

/** Move old position keys in the saved record, once (nothing is written when there are none). */
export function migrateStoredReadMarks(idsFor: (path: string, w: number, d: number) => string[] | null): boolean {
  const moved = migrateReadMarks(loadPaths(), idsFor);
  if (!moved) return false;
  updatePaths((s) => migrateReadMarks(s, idsFor) ?? s);
  return true;
}

/**
 * Whether the reader's bar marks the reading here read: only the chapter that arrived from the path (with ?path=&day=,
 * `arrived`) for the active day, and only once. A chapter reached by search or the next-chapter arrow (no arrival),
 * or a link for another day while this one is active, marks nothing.
 */
export function marksHere(arrived: (PathDay & { chapterId: string }) | null, active: PathDay | null, chapterId: string, hereId: string, alreadyRead: boolean): boolean {
  return !!arrived && !!active && !!hereId && !alreadyRead && arrived.path === active.path && arrived.day === active.day && arrived.chapterId === chapterId;
}

/**
 * Which of a day's readings the reader is on: the one in this chapter; when the day has the same chapter twice, the
 * one whose verses hold the verse in the address (#v12, #v30-35), else the first of them. -1 when none.
 */
export function readingHere(readings: { parts: { work: string; book: string; chapter: number; verse?: string; endVerse?: string } }[], ref: { work: string; book: string; chapter: number }, hash = ""): number {
  const same: number[] = [];
  readings.forEach((r, i) => {
    if (r.parts.work === ref.work && r.parts.book === ref.book && r.parts.chapter === ref.chapter) same.push(i);
  });
  if (same.length <= 1) return same.length ? same[0] : -1;
  const m = /^#v(\d+)/.exec(hash);
  const v = m ? Number(m[1]) : NaN;
  if (isFinite(v))
    for (const i of same) {
      const { verse, endVerse } = readings[i].parts;
      const from = Number(verse);
      const to = endVerse ? Number(endVerse) : from;
      if (isFinite(from) && v >= from && v <= to) return i;
    }
  return same[0];
}

/* ---------------- where a path stands (no schedule) ---------------- */

const isDone = (p: PathShape, st: PathState, n: number) => {
  const at = dayAt(p, n);
  return !!at && !!st.done[dayKey(at.w, at.d)];
};

export type PathProgress = {
  started: boolean;
  finished: boolean;
  /** lessons done, and how many there are */
  done: number;
  total: number;
  /** the lesson to do next: the first not done (null once the path is finished) */
  current: number | null;
};

/**
 * Where a path stands. Lessons at your own pace (my brother, hub bcb361d0, Dec 13): no due dates, no today, no rest
 * days, no ahead or behind; the current lesson is simply the first one not done. Replaces the weekday schedule
 * (todayOf, Dec 7), which is gone; the saved record is the same (`start` is only "when you began" now).
 */
export function progressOf(p: PathShape, st: PathState): PathProgress {
  const total = dayCount(p);
  const done = doneCount(p, st);
  const finished = isFinished(p, st);
  const f = firstOpen(p, st);
  return { started: !!st.start || done > 0, finished, done, total, current: finished || total === 0 ? null : dayNumber(p, f.w, f.d) };
}

/**
 * What the reader's bar says once lesson n is ticked: "Lesson 4 done" with a link to the next lesson not done (the first
 * one after n, lessons ticked out of order are skipped), or "Path finished" after the last.
 */
export function afterDone(p: PathShape, st: PathState, n: number): { text: string; next: number | null; link: "next" | null } {
  if (isFinished(p, st)) return { text: "Path finished", next: null, link: null };
  for (let k = n + 1; k <= dayCount(p); k++) if (!isDone(p, st, k)) return { text: `Lesson ${n} done`, next: k, link: "next" };
  // all later lessons done but an earlier one still open: wrap back to it (not finished, so one exists)
  for (let k = 1; k < n; k++) if (!isDone(p, st, k)) return { text: `Lesson ${n} done`, next: k, link: "next" };
  return { text: `Lesson ${n} done`, next: null, link: null };
}

/** The date the path was first started ("Started Nov 2"; kept from the old schedule's `started`, else `start`). */
export const startedOn = (st: PathState) => st.started ?? st.start;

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

/** Set (or clear) the tab's active path day. */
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

/* ---------------- moving between a day's readings (the reader bar) ---------------- */

export type Step = { i: number; here: boolean; seen: boolean };

/**
 * A day's readings as numbered steps ("Readings: 1 2 3"), the one open here marked, the ones read (`seen`: their
 * positions, from the read marks) ticked, and the one before and after this one (so any reading reaches every other, starting anywhere). `here` is -1
 * when the reader is on none of them: then "next" is the first.
 */
export function readingSteps(count: number, here: number, seen: number[]): { steps: Step[]; prev: number | null; next: number | null } {
  const steps: Step[] = [];
  for (let i = 0; i < count; i++) steps.push({ i, here: i === here, seen: seen.indexOf(i) >= 0 || i === here });
  return { steps, prev: here > 0 ? here - 1 : null, next: here + 1 < count ? here + 1 : null };
}

/** A path's one button on the Study paths landing: begin it, go on (`cont`: the lesson), or look back over it. */
export function pathButton(t: { started: boolean; finished: boolean }, cont: number | null): { state: "new" | "going" | "finished"; action: string } {
  if (!t.started) return { state: "new", action: "Start lesson 1" };
  if (t.finished) return { state: "finished", action: "Look back" };
  return { state: "going", action: cont !== null ? `Continue: lesson ${cont}` : "Continue" };
}
