"use client";
/**
 * Streaks that serve the person (Dec 22, docs/psychology-for-people-and-ai.md section b2, items 2 to 4). The pure parts,
 * so scripts/test-streak-care.mts can check them:
 * - streakViewOf: Show / Quiet / Hidden, folded into Settings > "Show reading progress". Never chosen: Simple is Quiet
 *   (nothing changes there: Simple only shows the weekly dots), Advanced is Show; a reader who had switched "Show
 *   reading progress" off is Quiet, as before (the count stays inside Progress, nothing else).
 * - repairOf / repairLine: when sync brings in another device's days and that fills a gap, so the current streak grows,
 *   one quiet line says so, once.
 * - nudgeFor: two kind, one-time prompts to link devices (sync off only, never in Private mode): at a 7-day streak, and
 *   at the moment a streak of 7 or more breaks after a short gap. Shown on Show and Quiet (Dec 22, owner's call after
 *   review: Simple phones default to Quiet, and the prompt is for exactly that reader); never when Hidden.
 * The little bit kept for this (va-streak-care:v1) stays on this device; it isn't synced.
 */
import { dayCounts, dayKey, streaks, type Activity } from "./activity";
import type { StreakView } from "./streak-view";

export { STREAK_VIEWS, isStreakBadge, isStreakView, streakViewOf, type StreakView } from "./streak-view";

/* ---------------- repair: another device's reading filled a gap ---------------- */

export type Repair = { days: string[]; before: number; after: number };

const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};

/**
 * The days a "studied" tick counts toward the streak (each time through, re-reads too), as achievements.ts
 * computeStats gives streaks(): so a day a tick already covered is never announced as filled in (Fable, Dec 22).
 */
export function studyDaysOf(items: Iterable<{ kind: string; createdAt: number; again?: unknown }>): string[] {
  const out: string[] = [];
  for (const it of items) {
    if (it.kind !== "studied") continue;
    out.push(dayKey(it.createdAt));
    if (Array.isArray(it.again)) for (const t of it.again) if (typeof t === "number") out.push(dayKey(t));
  }
  return out;
}

/**
 * What merging other devices' days did to the current streak: null unless it grew because a past day (not today) now
 * counts that didn't before, inside the current run. `study`: the studied-tick days (studyDaysOf), counted on both
 * sides as Progress counts them. `rest` as in streaks() (default: the saved setting).
 */
export function repairOf(before: Activity, after: Activity, rest?: number, today = dayKey(), study: string[] = []): Repair | null {
  const b = rest === undefined ? streaks(before, study) : streaks(before, study, rest);
  const a = rest === undefined ? streaks(after, study) : streaks(after, study, rest);
  if (a.current <= b.current) return null;
  const from = addDays(today, -(a.current + a.restUsed.length));
  const ticked = new Set(study);
  const days = Object.keys(after.days)
    .filter((k) => k < today && k >= from && !ticked.has(k) && dayCounts(after.days[k]) && !(before.days[k] && dayCounts(before.days[k])))
    .sort();
  return days.length ? { days, before: b.current, after: a.current } : null;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "yesterday", "Tuesday" (this past week), or "Dec 3". (No Intl here: the same words on every browser.) */
export function dayLabel(day: string, today = dayKey()): string {
  if (day === addDays(today, -1)) return "yesterday";
  const d = new Date(`${day}T12:00:00`);
  if (day >= addDays(today, -6)) return WEEKDAYS[d.getDay()];
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** The one quiet line: "Your other device's reading filled in Tuesday. Your streak is back to 41 days." */
export function repairLine(days: string[], streak: number, today = dayKey()): string {
  const what = days.length === 1 ? dayLabel(days[0], today) : `${days.length} days`;
  return `Your other device’s reading filled in ${what}. Your streak is back to ${streak} ${streak === 1 ? "day" : "days"}.`;
}

/* ---------------- prompts to link devices ---------------- */

export type Nudge = "seven" | "broke";
export const NUDGE_TEXT: Record<Nudge, { title: string; body: string }> = {
  seven: { title: "Read on more than one phone or computer?", body: "Link them and your days count together. You'll find it any time in My Study → Sync." },
  broke: { title: "Were you reading on another device?", body: "Link it and those days fill back in. You'll find it any time in My Study → Sync." },
};

/** Days missed in a row just before today (0: yesterday counted). `study` as in repairOf. At most 60 looked at. */
export function missedRun(a: Activity, study: string[] = [], today = dayKey()): number {
  const ticked = new Set(study);
  let n = 0;
  for (let k = addDays(today, -1); n < 60; k = addDays(k, -1), n++) if (ticked.has(k) || (a.days[k] && dayCounts(a.days[k]))) break;
  return n;
}

/**
 * Which prompt to show now, if any. `last`: the streak this device saw last time (null: never looked). A break is the
 * current streak falling to 0 or 1 from 7 or more, after a short gap only: `missed` (missedRun) at most 2 days past
 * what the rest days cover (Fable, Dec 22: "another device?" makes sense after a day or two, not a long absence).
 * Each prompt is shown once ever (`seen`).
 */
export function nudgeFor(o: {
  current: number;
  last: number | null;
  missed: number;
  rest: number;
  syncOn: boolean;
  privateMode: boolean;
  view: StreakView;
  seen: { seven?: boolean; broke?: boolean };
}): Nudge | null {
  if (o.syncOn || o.privateMode || o.view === "hidden") return null;
  const broke = o.last !== null && o.last >= 7 && o.current <= 1 && o.current < o.last;
  if (broke && o.missed >= 1 && o.missed <= o.rest + 2 && !o.seen.broke) return "broke";
  if (o.current >= 7 && !o.seen.seven) return "seven";
  return null;
}

/* ---------------- what this device keeps ---------------- */

export const CARE_KEY = "va-streak-care:v1";
export const REPAIR_EVENT = "va-streak-repair";
export type Care = { last?: number; seven?: boolean; broke?: boolean; repair?: { days: string[]; at: number } };
export function readCare(): Care {
  try {
    const c = JSON.parse(localStorage.getItem(CARE_KEY) ?? "null") as Care | null;
    return c && typeof c === "object" ? c : {};
  } catch {
    return {};
  }
}
export function writeCare(patch: Partial<Care>) {
  const next: Care = { ...readCare(), ...patch };
  if (!next.repair) delete next.repair;
  try {
    localStorage.setItem(CARE_KEY, JSON.stringify(next));
  } catch {
    /* private browsing: shown again another time, which is fine */
  }
}

/** Sync merged other devices' days (sync.ts): keep a repair to tell the reader about, once. */
export function noteRepair(before: Activity, after: Activity, study: string[] = []) {
  const r = repairOf(before, after, undefined, dayKey(), study);
  if (!r) return;
  const had = readCare().repair;
  const days = had ? [...new Set([...had.days, ...r.days])].sort() : r.days;
  writeCare({ repair: { days, at: Date.now() } });
  if (typeof window !== "undefined") window.dispatchEvent(new Event(REPAIR_EVENT));
}

/** A repair worth telling only with a streak of 2 or more (never "back to 0 days"; Fable, Dec 22). */
export const repairWorthTelling = (streak: number) => streak >= 2;

/** A repair still worth telling (a few days at most: after that it's old news). */
export function pendingRepair(now = Date.now()): string[] | null {
  const r = readCare().repair;
  if (!r || !Array.isArray(r.days) || !r.days.length) return null;
  if (now - r.at > 3 * 86_400_000) {
    writeCare({ repair: undefined });
    return null;
  }
  return r.days;
}
