"use client";
/**
 * Plans that walk with you (UX batch 4): where the chapter being read sits in a started reading plan's day, and what
 * comes next in that day. The pure part (walkOf) is checked by scripts/test-plan-walk.mts; usePlanWalk feeds it the
 * started plans and the "studied" ticks (a plan item is the same tick as "Mark as studied", so nothing is stored twice).
 */
import { useMemo } from "react";
import type { BookRef } from "./catalog";
import { spanLabel } from "./book-plans";
import { planDone } from "./book-plan-progress";
import { dayNote, planDays, planStanding, startedPlanDefs, useCustomPlans, useStartedPlans } from "./plans";
import { getItem, useStudy } from "./study";

export type PlanWalk = {
  planId: string;
  name: string;
  /** 1-based day this chapter is part of, and how many readings that day has. */
  day: number;
  count: number;
  /** 1-based place of this chapter in the day. */
  pos: number;
  /** The next reading not ticked yet: later in this day first, then earlier ones, then the first one of a later day. */
  next: BookRef | null;
  /** The day `next` belongs to (1-based). */
  nextDay: number | null;
  /** The one-line note on this day (a starter plan's, or the reader's own plan's), or null. */
  note: string | null;
  /** How many days the plan has. */
  total: number;
  /** A book plan's ("Read in N days", book-plans.ts) day as chapters: "chapters 5–6"; null for other plans. */
  span: string | null;
};

const same = (a: BookRef, b: BookRef) => a.work === b.work && a.book === b.book && a.chapter === b.chapter;

type Entry = { id: string; name: string; start: number; days: BookRef[][]; /** a note per day, same order as days */ notes?: (string | null)[]; bookPlan?: boolean; /** this plan's own (book-plan-progress.ts planDone) */ isDone?: (r: BookRef) => boolean };

/**
 * The plan (most recently started first) whose current day, or today's calendar day, holds `ref`. A finished plan
 * never shows. Days to catch up are not "today", so a chapter from an old day shows no bar.
 */
export function walkOf(plans: Entry[], ref: BookRef, defaultDone: (r: BookRef) => boolean, now = Date.now()): PlanWalk | null {
  const sorted = [...plans].sort((a, b) => b.start - a.start);
  for (const p of sorted) {
    const isDone = p.isDone ?? defaultDone;
    const st = planStanding(p.days, p.start, isDone, now);
    if (st.next < 0) continue;
    for (const i of new Set([st.next, st.calendar])) {
      const day = p.days[i];
      const at = day?.findIndex((r) => same(r, ref)) ?? -1;
      if (at < 0) continue;
      const after = day.slice(at + 1).find((r) => !isDone(r));
      const before = day.slice(0, at).find((r) => !isDone(r));
      let next: BookRef | null = after ?? before ?? null;
      let nextDay: number | null = next ? i + 1 : null;
      if (!next) {
        const j = p.days.findIndex((d, k) => k > i && d.some((r) => !isDone(r)));
        if (j >= 0) {
          next = p.days[j].find((r) => !isDone(r)) ?? null;
          nextDay = j + 1;
        }
      }
      return { planId: p.id, name: p.name, day: i + 1, count: day.length, pos: at + 1, next, nextDay, note: p.notes?.[i] ?? null, total: p.days.length, span: p.bookPlan ? spanLabel(day) : null };
    }
  }
  return null;
}

/** The walk for the chapter on screen (null when no started plan has it in today's day, or before the ticks are read). */
export function usePlanWalk(ref: BookRef): PlanWalk | null {
  const started = useStartedPlans();
  const mine = useCustomPlans();
  const { ready, items } = useStudy();
  const entries = useMemo<Entry[]>(() => {
    const defs = startedPlanDefs(started, mine, true);
    return defs.map((p) => ({ id: p.id, name: p.name, start: started[p.id].start, days: planDays(p), notes: planDays(p).map((_, i) => dayNote(p, i)), bookPlan: !!p.bookPlan, isDone: planDone(p, started[p.id].start) }));
  }, [started, mine]);
  return useMemo(
    () => (ready && entries.length ? walkOf(entries, ref, (r) => !!getItem("studied", r)) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- (items changes when a chapter is ticked; getItem reads the same snapshot)
    [ready, entries, items, ref.work, ref.book, ref.chapter],
  );
}
