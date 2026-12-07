/**
 * The private lab's Today page (my brother, fc612d6f reopened Dec 7: "do we have a section where we can look at all our
 * daily todos/study/plans goals in a single spot?"): what each daily tool says is due today, gathered in one list.
 * Each tool keeps its own idea of today; nothing is worked out twice:
 *   - Study paths: study-path-progress.ts todayOf (day k due on start + k-1 days).
 *   - Reading plans: plans.ts planStanding (the same as Plans & Goals).
 *   - Learning paths (founders): learning-paths.ts todayPicks, read by the page after the gate (not imported here).
 *   - Study later and Continue reading (an article): lists, not daily, so they never hold up "All done for today".
 * Pure helpers on plain data, so scripts/test-today.mts can check them; components/today-view.tsx draws the page.
 */
import { chapterTitle, findBook, type BookRef } from "./catalog";
import { planStanding, type PlanDef } from "./plans";
import { dayCount, pathPageHref, stateOf, todayOf, whenLabel, type Saved } from "./study-path-progress";
import type { StudyPath } from "./study-paths";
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
  /** today's day, and its title */
  day: number;
  total: number;
  title: string;
  done: boolean;
  /** earlier days not done yet */
  catchUp: number;
  /** after today's is done: the next day and when it's for ("tomorrow") */
  upNext: { day: number; when: string } | null;
  href: string;
};

/** The paths started and not finished, each with today's day. */
export function studyPathsToday(saved: Saved, paths: StudyPath[], now = Date.now(), locale?: string): PathToday[] {
  const out: PathToday[] = [];
  for (const p of paths) {
    const st = stateOf(saved, p.id);
    const t = todayOf(p, st, now);
    if (!t.started || t.finished) continue;
    let left = t.today;
    let title = "";
    for (const w of p.weeks) {
      if (left <= w.days.length) {
        title = w.days[left - 1].title;
        break;
      }
      left -= w.days.length;
    }
    out.push({
      id: p.id,
      name: p.title,
      day: t.today,
      total: dayCount(p),
      title,
      done: t.todayDone,
      catchUp: t.catchUp.length,
      upNext: t.todayDone && t.upNext !== null ? { day: t.upNext, when: whenLabel(st, t.upNext, now, locale) ?? "" } : null,
      // today's day page (or, catching up, it still opens today's; the path page lists the earlier ones)
      href: pathPageHref(p.id, t.today, true),
    });
  }
  return out;
}

/* ---------------- reading plans ---------------- */

export type PlanToday = {
  id: string;
  name: string;
  /** the day to read now (1-based; the first one not finished) */
  day: number;
  total: number;
  refs: BookRef[];
  /** every day up to today's is read */
  done: boolean;
  behind: number;
  /** the first chapter of the day not read yet (the link) */
  go: BookRef;
};

/** The started plans not finished, with today's reading (Plans & Goals' own reckoning, plans.ts planStanding). */
export function plansToday(plans: { plan: PlanDef; start: number; days: BookRef[][] }[], isDone: (r: BookRef) => boolean, now = Date.now()): PlanToday[] {
  const out: PlanToday[] = [];
  for (const { plan, start, days } of plans) {
    if (!days.length) continue;
    const s = planStanding(days, start, isDone, now);
    if (s.next < 0) continue; // finished
    const refs = days[s.next];
    out.push({ id: plan.id, name: plan.name, day: s.next + 1, total: s.total, refs, done: s.doneForToday, behind: Math.max(0, s.behind), go: refs.find((r) => !isDone(r)) ?? refs[0] });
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

/* ---------------- learning paths (founders) ---------------- */

/**
 * Today's learning tasks: `n` a day (the learning page's own setting). Done for today once n tasks were ticked today
 * (tick values are the day ticked, learning-paths.ts KEYS.tick), or when nothing is left to pick.
 */
export function learningToday(store: Record<string, string>, today: string, n: number, openPicks: number): { tickedToday: number; done: boolean } {
  let tickedToday = 0;
  for (const [k, v] of Object.entries(store)) if (k.indexOf("lp:t:") === 0 && v === today) tickedToday++;
  return { tickedToday, done: tickedToday >= n || openPicks === 0 };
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
