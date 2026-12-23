/**
 * "Read this book in N days" (Dec 23): a reading plan for any one book with chapters, at the reader's own pace.
 *
 * Storage: no store of its own. A book plan is a started plan (plans.ts, gs:plans:v1) whose id is
 * "book:<work>/<book>" and whose entry keeps, beside its start, the split: how many chapters each day has
 * ({ start, split: [2, 3, 2, …] }). So it syncs like every other plan (the "plans" area, entry by entry, end-to-end
 * encrypted with the rest), and an older client simply doesn't list it (it only looks up the ids it knows). The split is
 * kept rather than worked out again, so a device that can't load the text (offline) still has the same days.
 *
 * Progress is the "studied" tick, but only ticks made on or after the plan's start day (readSince): a chapter studied
 * before then is studied again (study.ts studyAgain) when it's read for the plan, so a book can be read again with a
 * new plan, and ticks sync as study items do. Reading a chapter of a book plan in the reader for 30 seconds
 * (activity.ts's "chapter read") ticks it (plan-walk-bar.tsx useBookPlanAutoTick), and the plan's day can be ticked
 * by hand as before. Days to catch up are never counted against anyone ("gentle progress"); nothing is lost.
 *
 * Pure (no storage, no DOM): scripts/test-book-plans.mts checks it. Old Safari safe (no .at, lookbehind, structuredClone).
 */
import { findBook, sideOfWork, type BookRef } from "./catalog";
import type { PlanDef } from "./plans";

export const BOOK_PLAN_PREFIX = "book:";
const ID = /^book:([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*)$/;
/** The longest plan offered (a chapter a day for a long book is still fine; past this it's a goal, not a plan). */
export const MAX_PLAN_DAYS = 400;

export const bookPlanId = (work: string, book: string) => `${BOOK_PLAN_PREFIX}${work}/${book}`;
export function parseBookPlanId(id: string): { work: string; book: string } | null {
  const m = ID.exec(id);
  return m ? { work: m[1], book: m[2] } : null;
}
export const isBookPlanId = (id: string) => id.indexOf(BOOK_PLAN_PREFIX) === 0;

/** How many chapters a book has (0 when unknown). */
export const chaptersIn = (work: string, book: string) => findBook(work, book)?.chapters ?? 0;
/** One-chapter works (and unknown books) get no plan. */
export const canPlan = (work: string, book: string) => chaptersIn(work, book) >= 2;

/**
 * Split chapters of these sizes (characters, verses, or 1 each) into `days` days, in order, each day at least one
 * chapter, balanced by size: each day ends at the chapter boundary nearest to where its share of the whole book ends.
 * Returns how many chapters each day has (sums to weights.length; length min(days, chapters)).
 */
export function splitByWeight(weights: number[], days: number): number[] {
  const n = weights.length;
  const d = Math.max(1, Math.min(Math.floor(days) || 1, n));
  if (!n) return [];
  // a missing or broken size counts as an average chapter
  const good = weights.filter((w) => typeof w === "number" && isFinite(w) && w > 0);
  const avg = good.length ? good.reduce((a, b) => a + b, 0) / good.length : 1;
  const w = weights.map((x) => (typeof x === "number" && isFinite(x) && x > 0 ? x : avg));
  const cum: number[] = [0];
  for (let i = 0; i < n; i++) cum.push(cum[i] + w[i]);
  const total = cum[n];
  const out: number[] = [];
  let at = 0; // chapters placed so far
  for (let k = 0; k < d - 1; k++) {
    const target = ((k + 1) * total) / d;
    const lo = at + 1; // at least one chapter today
    const hi = n - (d - k - 1); // and at least one left for each day after
    let end = lo;
    for (let e = lo; e <= hi; e++) {
      if (Math.abs(cum[e] - target) < Math.abs(cum[end] - target)) end = e;
      if (cum[e] > target) break;
    }
    out.push(end - at);
    at = end;
  }
  out.push(n - at);
  return out;
}

/** `perDay` chapters a day (the last day gets what's left). */
export function splitByCount(chapters: number, perDay: number): number[] {
  const p = Math.max(1, Math.floor(perDay) || 1);
  const out: number[] = [];
  for (let left = Math.max(0, Math.floor(chapters)); left > 0; left -= p) out.push(Math.min(p, left));
  return out;
}

/** A kept split is used only if it still fits the book (whole positive numbers adding up to its chapters). */
export function validSplit(split: unknown, chapters: number): split is number[] {
  if (!Array.isArray(split) || !split.length || split.length > MAX_PLAN_DAYS) return false;
  let sum = 0;
  for (const x of split) {
    if (typeof x !== "number" || !Number.isInteger(x) || x < 1) return false;
    sum += x;
  }
  return sum === chapters;
}

/** The days' chapters from a split (a split that no longer fits gives an even one over the same number of days). */
export function daysOfSplit(work: string, book: string, split: unknown, chapters = chaptersIn(work, book)): BookRef[][] {
  if (chapters < 1) return [];
  const counts = validSplit(split, chapters) ? split : splitByWeight(new Array<number>(chapters).fill(1), Array.isArray(split) && split.length ? split.length : 1);
  const out: BookRef[][] = [];
  let c = 1;
  for (const k of counts) {
    const day: BookRef[] = [];
    for (let i = 0; i < k; i++) day.push({ work, book, chapter: c++ });
    out.push(day);
  }
  return out;
}

/* ---------------- ticks of this plan ---------------- */

/** Local midnight of the day a plan started: what's read from then on counts for it. */
export function planDayStart(start: number): number {
  const d = new Date(start);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}
/**
 * Is a chapter read for a plan that counts from `since` (an absolute time: book-plans entry `since`)? Its "studied"
 * mark was made, studied again, or ticked for a plan (planAt) at or after it. A tick from before doesn't count, so a
 * book can be read again with a new plan.
 */
export function readSince(item: { createdAt: number; again?: number[]; planAt?: number[] } | undefined, since: number): boolean {
  if (!item) return false;
  if (item.createdAt >= since) return true;
  for (const t of item.again ?? []) if (t >= since) return true;
  for (const t of item.planAt ?? []) if (t >= since) return true;
  return false;
}

/**
 * What a book plan's entry keeps when it is started (all absolute times, so devices in other time zones agree):
 * - "first": no plan for this book under way: it counts from local midnight today, so a chapter read this morning counts
 *   (but from `stoppedAt` if a plan of this book was stopped later than that, on this device: Stop then Start the same
 *   day doesn't bring the stopped plan's ticks back). Its `paced` is the start itself, so days read before the plan
 *   began count as read but earn no XP: that holds even where the stop time isn't known (another device);
 * - "again": "Read it again" or "Start over from today": it counts from this very moment, so nothing ticked before
 *   (today's ticks included) finishes the new plan;
 * - "pace": a new pace for the plan under way: its start and `since` are kept (every day read stays read), and `paced`
 *   (the time of the change) stops a finer split from turning chapters already read into new XP days;
 * - "restart": a new pace while still on day 1: day 1 is today, and what was read for the plan stays read.
 */
export type StartMode = "first" | "again" | "pace" | "restart";
export function bookPlanEntry(split: number[], mode: StartMode, now: number, old?: { start: number; since?: number }, stoppedAt = 0): { start: number; split: number[]; since: number; paced: number } {
  const oldSince = old ? (typeof old.since === "number" ? old.since : planDayStart(old.start)) : 0;
  if (mode === "pace" && old) return { start: old.start, split: split.slice(), since: oldSince, paced: now };
  if (mode === "restart" && old) return { start: now, split: split.slice(), since: oldSince, paced: now };
  if (mode === "first") {
    const stop = stoppedAt > 0 && stoppedAt <= now ? stoppedAt : 0;
    return { start: now, split: split.slice(), since: Math.max(planDayStart(now), stop), paced: now };
  }
  return { start: now, split: split.slice(), since: now, paced: now };
}

/**
 * What the button's chooser does (book-plan-button.tsx), from where the book's plan stands (`next`: the first day not
 * read, -1 when finished; null: no plan). `startOver`: offer "Start over from today" (asked inline, two taps).
 */
export function chooserFor(next: number | null): { mode: StartMode; label: string; startOver: boolean } {
  if (next === null) return { mode: "first", label: "Start", startOver: false };
  if (next < 0) return { mode: "again", label: "Start", startOver: false }; // "Read it again": counts from now
  if (next === 0) return { mode: "restart", label: "Start", startOver: false };
  return { mode: "pace", label: "Use this pace", startOver: true };
}
/** Stopping a plan under way loses its days read for a later plan (a new one counts from its own start): asked inline. */
export const stopAsks = (next: number | null) => next !== null && next >= 0;

/** "chapter 5" or "chapters 5–6" (a day of one book; the reader's plan line). */
export function spanLabel(refs: BookRef[]): string {
  if (!refs.length) return "";
  const a = refs[0].chapter;
  const b = refs[refs.length - 1].chapter;
  return a === b ? `chapter ${a}` : `chapters ${a}–${b}`;
}

/** A started book plan as a PlanDef (null when the id isn't a book plan or the book isn't in the catalog). */
export function bookPlanDef(id: string, entry: { start: number; split?: unknown; since?: unknown; paced?: unknown } | undefined): PlanDef | null {
  const p = parseBookPlanId(id);
  if (!p) return null;
  const b = findBook(p.work, p.book);
  const n = b?.chapters ?? 0;
  if (!b || n < 2) return null;
  const days = daysOfSplit(p.work, p.book, entry?.split, n);
  const per = n / days.length;
  return {
    id,
    name: `${b.name} in ${days.length} day${days.length === 1 ? "" : "s"}`,
    blurb: per <= 1 ? "A chapter a day, at your own pace." : `About ${Math.round(per * 10) / 10} chapters a day, at your own pace.`,
    days: days.length,
    chapters: () => days.reduce<BookRef[]>((a, d) => a.concat(d), []),
    fixedDays: days.map((refs) => ({ refs })),
    side: sideOfWork(p.work),
    bookPlan: true,
    since: typeof entry?.since === "number" && isFinite(entry.since) ? entry.since : planDayStart(entry?.start ?? 0),
    ...(typeof entry?.paced === "number" && isFinite(entry.paced) ? { paced: entry.paced } : {}),
  };
}

/** Every started book plan (sorted as given). */
export function bookPlanDefs(started: Record<string, { start: number; split?: unknown; since?: unknown; paced?: unknown }>): PlanDef[] {
  const out: PlanDef[] = [];
  for (const id of Object.keys(started)) {
    if (!isBookPlanId(id)) continue;
    const d = bookPlanDef(id, started[id]);
    if (d) out.push(d);
  }
  return out;
}

/* ---------------- paces offered ---------------- */

export type Pace = { kind: "days"; days: number } | { kind: "perDay"; perDay: number };
export type PaceOption = { pace: Pace; label: string; days: number };

/** How many days a pace takes for a book of `chapters`. */
export const paceDays = (pace: Pace, chapters: number) =>
  pace.kind === "days" ? Math.max(1, Math.min(chapters, Math.floor(pace.days))) : splitByCount(chapters, pace.perDay).length;

/**
 * The paces offered for a book of `chapters` (none for one chapter): a few day counts that fit (7, 14, 30, 60, 90, …,
 * never more days than chapters), then "1/2/3 chapters a day" where that gives a plan of 2 days or more and differs from
 * a day count already offered. `simple`: three day counts only (Simple mode: fewer choices).
 */
export function paceOptions(chapters: number, simple = false): PaceOption[] {
  if (chapters < 2) return [];
  const out: PaceOption[] = [];
  const seen = new Set<number>();
  const add = (pace: Pace, label: string) => {
    const days = paceDays(pace, chapters);
    if (days < 2 || days > MAX_PLAN_DAYS || seen.has(days)) return;
    seen.add(days);
    out.push({ pace, label, days });
  };
  const counts = [3, 7, 14, 30, 60, 90, 180, 365].filter((d) => d < chapters);
  // the three nearest a comfortable pace (about 1 to 5 chapters a day), else the longest that fit
  const comfy = counts.filter((d) => chapters / d >= 1 && chapters / d <= 5);
  const pick = (comfy.length ? comfy : counts).slice(-3);
  for (const d of pick) add({ kind: "days", days: d }, `${d} days`);
  if (chapters <= 3 || !pick.length) add({ kind: "days", days: chapters }, `${chapters} days`);
  if (!simple) for (const k of [1, 2, 3]) add({ kind: "perDay", perDay: k }, `${k} chapter${k === 1 ? "" : "s"} a day`);
  // Simple mode, a short book (4 to 7 chapters): a pair to choose from, about 2 a day or one a day
  if (simple && out.length < 2) {
    add({ kind: "days", days: Math.ceil(chapters / 2) }, `${Math.ceil(chapters / 2)} days`);
    add({ kind: "days", days: chapters }, `${chapters} days`);
    out.sort((a, b) => a.days - b.days);
  }
  return simple ? out.slice(0, 3) : out;
}

/** The split for a pace: by size for a number of days (when sizes are known), exact counts for "N a day". */
export function splitFor(pace: Pace, chapters: number, weights?: number[] | null): number[] {
  if (pace.kind === "perDay") return splitByCount(chapters, pace.perDay);
  const w = weights && weights.length === chapters ? weights : new Array<number>(chapters).fill(1);
  return splitByWeight(w, Math.min(pace.days, MAX_PLAN_DAYS));
}

/** A chapter's size for balancing: the characters of its text (verses or paragraphs). */
export function chapterSize(ch: { verses?: { t?: string }[] } | undefined): number {
  let n = 0;
  for (const v of ch?.verses ?? []) n += typeof v?.t === "string" ? v.t.length : 0;
  return n;
}
