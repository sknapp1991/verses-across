"use client";
/**
 * "Read this book in N days" on the device (book-plans.ts has the pure part): the plan for one book as the button and
 * the reader see it, the automatic tick when a chapter of a planned book is read, and the XP for each plan day read.
 *
 * Automatic tick: activity.ts already counts a chapter as read once it has been on screen for 30 seconds of real
 * reading (the "chapters read" of Progress and goals). While a book plan for that book is under way, that read sets
 * the chapter's "studied" tick for the plan (setPlanTick: studied again if it was studied before the plan began), the
 * same tick the Plans panel, Today and the reader's line read (planDone), and it syncs as ticks do. Each chapter is ticked this way once per plan: if the reader unticks it, it stays unticked.
 */
import { useEffect, useMemo } from "react";
import { dayKey, getActivity, useActivity } from "./activity";
import { bookPlanDef, bookPlanId, planDayStart, readSince } from "./book-plans";
import type { BookRef } from "./catalog";
import { notePlanDay } from "./depth";
import { getStartedPlans, planDays, planStanding, useStartedPlans, type PlanDef } from "./plans";
import { repeatDone, type PlanRef } from "./reading-plans";
import { getItem, markForPlan, toggle, untickOnceSince, untickSince, useStudy } from "./study";

const isStudied = (r: BookRef) => !!getItem("studied", r);

/** The time a book plan's ticks count from (its entry's `since`; an older entry: midnight of its start day). */
const sinceOf = (plan: Pick<PlanDef, "since">, start: number) => (typeof plan.since === "number" ? plan.since : planDayStart(start));

/**
 * Is a chapter read for this plan? Built-in and own plans: its "studied" tick, whenever made. A book plan: ticked,
 * studied again or ticked for a plan at or after the plan's `since` (book-plans.ts readSince), so a book can be read
 * again with a new plan. A plan whose chapters come up more than once (M'Cheyne): ticked as many times since the plan
 * began as this is the chapter's time in the plan (reading-plans.ts repeatDone), so the second reading of John 3 isn't
 * done by the first.
 */
export function planDone(plan: Pick<PlanDef, "bookPlan" | "since"> & Partial<Pick<PlanDef, "id" | "repeats">>, start: number): (r: BookRef) => boolean {
  if (plan.repeats) {
    const since = repeatSince(plan, start);
    return (r) => repeatDone(getItem("studied", r), r as PlanRef, since);
  }
  if (!plan.bookPlan) return isStudied;
  const since = sinceOf(plan, start);
  return (r) => readSince(getItem("studied", r), since);
}

/** A plan whose chapters come up more than once (M'Cheyne): its ticks count from its entry's `since` (plans.ts startPlan), else midnight of its start day. */
function repeatSince(plan: Partial<Pick<PlanDef, "id">>, start: number): number {
  const s = plan.id ? getStartedPlans()[plan.id]?.since : undefined;
  return typeof s === "number" ? s : planDayStart(start);
}

/**
 * Tick (on) or untick a chapter for this plan. A book plan: a chapter studied before the plan gets a plan tick
 * (study.ts markForPlan: not a re-read, no extra XP); an untick takes back only what was ticked since the plan began
 * (earlier studies stay). Other plans: the plain toggle.
 */
export async function setPlanTick(plan: Pick<PlanDef, "bookPlan" | "since"> & Partial<Pick<PlanDef, "id" | "repeats">>, start: number, r: BookRef, on: boolean): Promise<void> {
  const done = planDone(plan, start)(r);
  if (done === on) return;
  // a chapter that comes up again (M'Cheyne): one more plan tick, or take back the latest one since the plan began
  if (plan.repeats) return on ? markForPlan(r) : untickOnceSince(r, repeatSince(plan, start));
  if (!plan.bookPlan) return void toggle("studied", r);
  if (on) await markForPlan(r);
  else await untickSince(r, sinceOf(plan, start));
}

/** The book plan for this book, if one is started (its def, start and days). */
export function useBookPlan(work: string, book: string): { def: PlanDef; start: number; days: BookRef[][] } | null {
  const started = useStartedPlans();
  const id = bookPlanId(work, book);
  const entry = started[id];
  return useMemo(() => {
    if (!entry) return null;
    const def = bookPlanDef(id, entry);
    return def ? { def, start: entry.start, days: planDays(def) } : null;
  }, [id, entry]);
}

/**
 * The XP keys a book plan has earned (depth.ts notePlanDay: once each, a few a day): a day all read, with at least one
 * chapter ticked since the plan's last pace change (`paced`), so a finer split can't turn days already read into new
 * ones. Keyed by the plan, its `since` and the day's chapters ("…#5-6"). Pure (scripts/test-book-plans.mts).
 */
export function planDayKeys(plan: Pick<PlanDef, "id" | "since" | "paced">, start: number, days: BookRef[][], item: (r: BookRef) => Parameters<typeof readSince>[0]): string[] {
  const since = sinceOf(plan, start);
  const paced = typeof plan.paced === "number" ? plan.paced : since;
  const out: string[] = [];
  for (const d of days) {
    if (!d.length || !d.every((r) => readSince(item(r), since))) continue;
    if (!d.some((r) => readSince(item(r), paced))) continue;
    out.push(`${plan.id}@${since}#${d[0].chapter}-${d[d.length - 1].chapter}`);
  }
  return out;
}

/** Count a book plan's finished days for XP. */
export function noteBookPlanDays(plan: Pick<PlanDef, "id" | "bookPlan" | "since" | "paced">, start: number, days: BookRef[][]) {
  if (!plan.bookPlan) return;
  const today = dayKey();
  for (const k of planDayKeys(plan, start, days, (r) => getItem("studied", r))) notePlanDay(k, today);
}

/* chapters already ticked by reading, per plan ("<plan id>@<start>|<chapter>"), so an untick is respected */
const AUTO = "va-book-plan-ticked:v1";
const AUTO_MAX = 3000;
function autoTicked(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(AUTO) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function rememberAuto(k: string) {
  const all = autoTicked();
  if (all.indexOf(k) >= 0) return;
  all.push(k);
  try {
    localStorage.setItem(AUTO, JSON.stringify(all.slice(-AUTO_MAX)));
  } catch {
    /* private browsing: may tick again next visit, which is harmless */
  }
}

/**
 * A plan that counts from later than midnight ("Read it again", "Start over", Start after a Stop the same day:
 * book-plans.ts bookPlanEntry): today's chapters read so far were read before it began, and activity's list has no
 * times, so they are marked as already handled here and reading them earlier today doesn't tick them for it.
 * Returns the keys added (pure part: `readToday`, `done`; the caller saves them).
 */
export function preReadKeys(plan: { id: string; start: number; since: number }, work: string, book: string, readToday: string[]): string[] {
  if (plan.since <= planDayStart(plan.start)) return [];
  const prefix = `${work}/${book}/`;
  const out: string[] = [];
  for (const k of readToday) if (k.indexOf(prefix) === 0) out.push(`${plan.id}@${plan.start}|${k.slice(prefix.length)}`);
  return out;
}
/** Save preReadKeys for a plan just started (book-plan-button.tsx). */
export function skipReadToday(work: string, book: string, entry: { start: number; since?: number }) {
  if (typeof entry.since !== "number") return;
  for (const k of preReadKeys({ id: bookPlanId(work, book), start: entry.start, since: entry.since }, work, book, getActivity().days[dayKey()]?.ch ?? [])) rememberAuto(k);
}

/**
 * Pure: should reading `ref` today tick it? (scripts/test-book-plans.mts). Yes when its book has a plan under way,
 * the chapter is in it, it was read today (activity's chapters read), it isn't ticked, and it wasn't ticked this way before.
 */
export function shouldAutoTick(ref: BookRef, plan: { id: string; start: number; days: BookRef[][] } | null, readToday: string[], ticked: boolean, done: string[]): string | null {
  if (!plan || ticked) return null;
  const inPlan = plan.days.some((d) => d.some((r) => r.chapter === ref.chapter && r.book === ref.book && r.work === ref.work));
  if (!inPlan || readToday.indexOf(`${ref.work}/${ref.book}/${ref.chapter}`) < 0) return null;
  const k = `${plan.id}@${plan.start}|${ref.chapter}`;
  return done.indexOf(k) >= 0 ? null : k;
}

/** In the reader: tick the chapter on screen once it has been read, while its book has a plan; count finished days. */
export function useBookPlanAutoTick(ref: BookRef) {
  const plan = useBookPlan(ref.work, ref.book);
  const { ready, items } = useStudy();
  const a = useActivity();
  // (activity's day grows in place: its length says when a chapter has been added)
  const readCount = a.days[dayKey()]?.ch.length ?? 0;
  useEffect(() => {
    if (!ready || !plan) return;
    const readToday = getActivity().days[dayKey()]?.ch ?? [];
    const done = planDone(plan.def, plan.start);
    const k = shouldAutoTick(ref, { id: plan.def.id, start: plan.start, days: plan.days }, readToday, done(ref), autoTicked());
    if (k) {
      rememberAuto(k);
      void setPlanTick(plan.def, plan.start, ref, true);
    }
    if (planStanding(plan.days, plan.start, done).finished > 0) noteBookPlanDays(plan.def, plan.start, plan.days);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- (items changes when a chapter is ticked; the ref by its parts)
  }, [ready, items, plan, readCount, ref.work, ref.book, ref.chapter]);
}
