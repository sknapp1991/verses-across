/**
 * The private lab's Today page (my brother, fc612d6f reopened Dec 7: "do we have a section where we can look at all our
 * daily todos/study/plans goals in a single spot?"): what each daily tool says is due today, gathered in one list.
 * Each tool keeps its own idea of today; nothing is worked out twice:
 *   - Study paths: study-path-progress.ts progressOf (lessons at your own pace: the next lesson, nothing due).
 *   - Reading plans: plans.ts planStanding (the same as Plans & Goals).
 *   - Learning paths (founders): learning-paths.ts todayPicks, todayCount and ticksOn, loaded by the page after the
 *     gate (not imported here).
 * One rule for "done for today" across the plans and learning paths: the thing due today is done (days to catch up don't
 * hold it back). Study paths have no "today" now, so they never hold it up.
 *   - Study later and Continue reading (an article): lists, not daily, so they never hold up "All done for today".
 * Pure helpers on plain data, so scripts/test-today.mts can check them; components/today-view.tsx draws the page.
 */
import { chapterTitle, findBook, type BookRef } from "./catalog";
import { chapterRange, passageRef } from "./passage-ref";
import { planStanding, type PlanDef } from "./plans";
import { addDays, dayIndex, shortDay } from "./local-day";
import { dayAt, pathPageHref, progressOf, readingsRead, stateOf, type PathState, type Saved } from "./study-path-progress";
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
  /** lessons done */
  done: number;
  /** the next lesson (the first not done) and its title */
  lesson: number;
  title: string;
  /** that lesson's readings: how many are read ("1 of 2 readings") */
  readings: { read: number; total: number } | null;
  /** the lesson's page to open */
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

/**
 * The paths started and not finished, each with its next lesson. Lessons at your own pace (my brother, hub bcb361d0,
 * Dec 13): nothing is due, so these never count toward "All done for today", and a finished path isn't listed.
 */
export function studyPathsToday(saved: Saved, paths: StudyPath[]): PathToday[] {
  const out: PathToday[] = [];
  for (const p of paths) {
    const st = stateOf(saved, p.id);
    const t = progressOf(p, st);
    if (!t.started || t.finished || t.current === null) continue;
    out.push({
      id: p.id,
      name: p.title,
      total: t.total,
      done: t.done,
      lesson: t.current,
      title: dayTitle(p, t.current),
      readings: readingCount(p, st, t.current),
      href: pathPageHref(p.id, t.current, true),
    });
  }
  return out;
}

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
export function plansToday(
  plans: { plan: PlanDef; start: number; days: BookRef[][]; /** this plan's own (a book plan's: book-plan-progress.ts planDone) */ isDone?: (r: BookRef) => boolean }[],
  defaultDone: (r: BookRef) => boolean,
  now = Date.now(),
  locale?: string,
): PlanToday[] {
  const out: PlanToday[] = [];
  for (const { plan, start, days, isDone: own } of plans) {
    const isDone = own ?? defaultDone;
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
  return run ? chapterRange(first, first.chapter, refs[refs.length - 1].chapter) : `${one} and ${refs.length - 1} more`;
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
  return passageRef(it, it.verse); // "John 3:16"; a Library book: "Frankenstein, Chapter 1, para. 2"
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
