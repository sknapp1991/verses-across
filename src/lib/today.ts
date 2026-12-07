/**
 * The private lab's Today page (my brother, fc612d6f reopened Dec 7: "do we have a section where we can look at all our
 * daily todos/study/plans goals in a single spot?"): what each daily tool says is due today, gathered in one list.
 * Each tool keeps its own idea of today; nothing is worked out twice:
 *   - Study paths: study-path-progress.ts todayOf (days due Monday to Friday; weekends are rest days).
 *   - Reading plans: plans.ts planStanding (the same as Plans & Goals).
 *   - Learning paths (founders): learning-paths.ts todayPicks, todayCount and ticksOn, loaded by the page after the
 *     gate (not imported here).
 * One rule for "done for today" across them: the thing due today is done (days to catch up don't hold it back).
 *   - Study later and Continue reading (an article): lists, not daily, so they never hold up "All done for today".
 * Pure helpers on plain data, so scripts/test-today.mts can check them; components/today-view.tsx draws the page.
 */
import { chapterTitle, findBook, type BookRef } from "./catalog";
import { planStanding, type PlanDef } from "./plans";
import { addDays, dayIndex, shortDay } from "./local-day";
import { dayAt, dayCount, pathPageHref, readingsRead, REST_LINE, stateOf, todayOf, whenLabel, type PathState, type Saved } from "./study-path-progress";
import { resolveReadings, type StudyPath } from "./study-paths";
import type { StudyItem } from "./storage";

/* ---------------- the heading ---------------- */

/** "Today, Mon Dec 7" (in the reader's own language when `locale` is left out). */
export function todayTitle(now = Date.now(), locale?: string): string {
  const d = new Date(now);
  const part = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(locale, o);
  return `Today, ${part({ weekday: "short" })} ${part({ month: "short" })} ${part({ day: "numeric" })}`;
}

/* ---------------- study paths ---------------- */

export type PathToday = {
  id: string;
  name: string;
  total: number;
  /** a Saturday or Sunday (or before day 1's Monday): nothing due */
  rest: boolean;
  /** today's day and its title (null on a rest day) */
  day: number | null;
  title: string;
  /** today's day's readings: how many are read ("1 of 2 readings"; null on a rest day) */
  readings: { read: number; total: number } | null;
  /** done for today (study-path-progress.ts todayOf: today's day ticked, or nothing due) */
  done: boolean;
  /** earlier days not done yet, and the first of them */
  catchUp: number;
  catchUpFrom: number | null;
  /** once today's is done (or resting): the next day not done and when it's for ("tomorrow", "Monday, Dec 14") */
  upNext: { day: number; when: string } | null;
  /** the day page to open: today's, else the first to catch up, else the next one */
  href: string;
};

const dayTitle = (p: StudyPath, n: number) => {
  let left = n;
  for (const w of p.weeks) {
    if (left <= w.days.length) return w.days[left - 1].title;
    left -= w.days.length;
  }
  return "";
};

/** How many of day n's readings are read (the read marks the day page and the reader's bar keep). */
function readingCount(p: StudyPath, st: PathState, n: number): { read: number; total: number } | null {
  const at = dayAt(p, n);
  if (!at) return null;
  // (the readings that resolve, as the day page and the bar count them: study-paths.ts resolveReadings)
  const ids = resolveReadings(p.weeks[at.w].days[at.d].readings).map((r) => r.id);
  return { read: readingsRead(st, at.w, at.d, ids).filter(Boolean).length, total: ids.length };
}

/** The paths started and not finished, each with today's day (or a rest day). */
export function studyPathsToday(saved: Saved, paths: StudyPath[], now = Date.now(), locale?: string): PathToday[] {
  const out: PathToday[] = [];
  for (const p of paths) {
    const st = stateOf(saved, p.id);
    const t = todayOf(p, st, now);
    if (!t.started || t.finished) continue;
    const open = t.today ?? t.catchUp[0] ?? t.upNext ?? 1;
    out.push({
      id: p.id,
      name: p.title,
      total: dayCount(p),
      rest: t.rest,
      day: t.today,
      title: t.today !== null ? dayTitle(p, t.today) : "",
      readings: t.today !== null ? readingCount(p, st, t.today) : null,
      done: t.doneForToday,
      catchUp: t.catchUp.length,
      catchUpFrom: t.catchUp.length ? t.catchUp[0] : null,
      upNext: t.doneForToday && t.upNext !== null ? { day: t.upNext, when: whenLabel(st, t.upNext, now, locale) ?? "" } : null,
      href: pathPageHref(p.id, open, true),
    });
  }
  return out;
}

/** The line a rest day shows (study-path-progress.ts, shared with the path page). */
export { REST_LINE };

/* ---------------- reading plans ---------------- */

export type PlanToday = {
  id: string;
  name: string;
  /** the day to read next (1-based; the first one not finished) */
  day: number;
  total: number;
  refs: BookRef[];
  /** done for today: today's day is read (plans.ts planStanding) */
  done: boolean;
  behind: number;
  /** once done for today and the next day isn't due yet: "Day 5 is for tomorrow" / "You're ahead ✓ Day 7 is for Thu, Dec 10" */
  nextLine: string | null;
  /** the first chapter of that day not read yet (the link) */
  go: BookRef;
};

/** What a plan done for today says about its next day (null when that day is already due: catching up). */
export function planNextLine(next: number, calendar: number, start: number, now = Date.now(), locale?: string): string | null {
  if (next <= calendar) return null;
  if (next === calendar + 1 && dayIndex(start, now) === calendar) return `Day ${next + 1} is for tomorrow`;
  return `You're ahead ✓ Day ${next + 1} is for ${shortDay(addDays(start, next), locale)}`;
}

/** The started plans not finished, with today's reading (Plans & Goals' own reckoning, plans.ts planStanding). */
export function plansToday(plans: { plan: PlanDef; start: number; days: BookRef[][] }[], isDone: (r: BookRef) => boolean, now = Date.now(), locale?: string): PlanToday[] {
  const out: PlanToday[] = [];
  for (const { plan, start, days } of plans) {
    if (!days.length) continue;
    const s = planStanding(days, start, isDone, now);
    if (s.next < 0) continue; // finished
    const refs = days[s.next];
    out.push({
      id: plan.id,
      name: plan.name,
      day: s.next + 1,
      total: s.total,
      refs,
      done: s.doneForToday,
      behind: Math.max(0, s.behind),
      nextLine: s.doneForToday ? planNextLine(s.next, s.calendar, start, now, locale) : null,
      go: refs.find((r) => !isDone(r)) ?? refs[0],
    });
  }
  return out;
}

/** "John 3", "Matthew 1–3", "Psalm 1 and 4 more": a day's chapters, short (as the Home page's Today card says it). */
export function refsLabel(refs: BookRef[]): string {
  if (!refs.length) return "";
  const first = refs[0];
  const entry = findBook(first.work, first.book);
  const one = chapterTitle(entry, first.chapter, first.book);
  if (refs.length === 1) return one;
  const sameBook = refs.every((r) => r.work === first.work && r.book === first.book);
  const run = sameBook && refs.every((r, i) => r.chapter === first.chapter + i);
  return run ? `${one}–${refs[refs.length - 1].chapter}` : `${one} and ${refs.length - 1} more`;
}

/* ---------------- lists (not daily) ---------------- */

/** The Study later list, newest first: how many, and the first few. */
export function laterList(items: Iterable<StudyItem>, max = 5): { total: number; list: StudyItem[] } {
  const all: StudyItem[] = [];
  for (const it of items) if (it.kind === "later") all.push(it);
  all.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return { total: all.length, list: all.slice(0, max) };
}

/** "John 3:16" / "Psalm 23": a Study later item's name. */
export function laterLabel(it: StudyItem): string {
  const base = chapterTitle(findBook(it.work, it.book), it.chapter, it.book);
  return it.verse ? `${base}:${it.verse}` : base;
}

/* ---------------- all of it ---------------- */

/** "All done for today": something was due, and every daily thing is done (lists don't count). */
export function allDoneToday(daily: { done: boolean }[]): boolean {
  return daily.length > 0 && daily.every((x) => x.done);
}

/**
 * The page's one-line status. "loading" until every source has been read (this device's records, the study items,
 * the learning paths' code), so a half-read page never claims "All done for today".
 */
export function todayStatus(loaded: boolean, daily: { done: boolean }[]): { kind: "loading" | "all-done" | "left" | "none"; left: number } {
  const left = daily.filter((x) => !x.done).length;
  if (!loaded) return { kind: "loading", left };
  if (!daily.length) return { kind: "none", left };
  return { kind: allDoneToday(daily) ? "all-done" : "left", left };
}
