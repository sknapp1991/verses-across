/**
 * The Bible-in-a-year plans beyond plain Bible order (Dec 29), and the pieces any plan can use:
 *
 * - M'Cheyne's calendar (1842, public domain; data/reading-plans/mcheyne.json, sources in docs/reading-plans.md): four
 *   readings a day. It reads the New Testament and the Psalms twice, and splits a few long chapters (Psalm 119, Luke 1,
 *   Exodus 12, ...) over two or more days, so the same chapter comes up more than once. Each time is its own item
 *   (`pass`: 1 the first time in the plan, 2 the second ...), and it counts as read when the chapter has been ticked
 *   that many times since the plan began (timesSince; book-plan-progress.ts planDone). A part of a chapter is shown
 *   as the whole chapter with its verses (`part`, and the day's note), since a reading opens a chapter.
 * - pickUpStart: "Pick up where I left off" moves a plan's start so the first day not read is today (plans-panel.tsx).
 *
 * Pure (no storage, no DOM): scripts/test-reading-plans.mts checks it. Old Safari safe (no .at, lookbehind, structuredClone).
 */
import { findBook, type BookRef } from "./catalog";
import MCHEYNE from "../../data/reading-plans/mcheyne.json";

/** A chapter in a plan day: `pass` the how-many-th time this chapter comes up in the plan (1 when left out); `part` the verses when the day reads only part of it ("1–21", "22 to the end"). */
export type PlanRef = BookRef & { pass?: number; part?: string };
export type PlanDay = { refs: PlanRef[]; note?: string };

const PIECE = /^([a-z0-9]+) (\d+)(?::(\d+)-(\d+|end))?$/;

/** One piece of a reading ("exo 12:1-21", "psa 119:145-end", "gen 9"), or null when it can't be read. */
export function parsePiece(s: string, work = "bible"): PlanRef | null {
  const m = PIECE.exec(s);
  if (!m) return null;
  const ref: PlanRef = { work, book: m[1], chapter: Number(m[2]) };
  if (m[3]) ref.part = m[4] === "end" ? `${m[3]} to the end` : m[3] === m[4] ? m[3] : `${m[3]}–${m[4]}`;
  return ref;
}

/** Number each chapter's times in the plan, in reading order (pass 1, 2 ...). Returns new day objects. */
export function numberPasses(days: PlanDay[]): PlanDay[] {
  const seen: Record<string, number> = {};
  return days.map((d) => ({
    ...d,
    refs: d.refs.map((r) => {
      const k = `${r.work}/${r.book}/${r.chapter}`;
      seen[k] = (seen[k] ?? 0) + 1;
      return seen[k] > 1 ? { ...r, pass: seen[k] } : { ...r };
    }),
  }));
}

/** "Exodus 12:1–21", "Psalm 119:1–24" (the catalog's name for one chapter of the book). */
export const partLabel = (r: PlanRef) => {
  const b = findBook(r.work, r.book);
  return `${b?.chapterName ?? b?.name ?? r.book} ${r.chapter}${r.part ? `:${r.part}` : ""}`;
};

let mcheyneCache: PlanDay[] | null = null;
/** M'Cheyne's 365 days: the four readings' chapters in the printed order, with a note on days that read part of a chapter. */
export function mcheyneDays(): PlanDay[] {
  if (mcheyneCache) return mcheyneCache;
  const days: PlanDay[] = (MCHEYNE.days as string[][][]).map((day) => {
    const refs = day.flatMap((reading) => reading.map((p) => parsePiece(p)).filter((r): r is PlanRef => !!r));
    const parts = refs.filter((r) => r.part).map(partLabel);
    return parts.length ? { refs, note: `Part of a chapter today: ${parts.join(", ")}.` } : { refs };
  });
  mcheyneCache = numberPasses(days);
  return mcheyneCache;
}

/** How many times a chapter's "studied" mark was made, studied again, or ticked for a plan at or after `since`. */
export function timesSince(item: { createdAt: number; again?: number[]; planAt?: number[] } | undefined, since: number): number {
  if (!item) return 0;
  let n = item.createdAt >= since ? 1 : 0;
  for (const t of item.again ?? []) if (t >= since) n++;
  for (const t of item.planAt ?? []) if (t >= since) n++;
  return n;
}

/** Read for a plan whose chapters come up more than once: ticked at least `pass` times since the plan began. */
export const repeatDone = (item: Parameters<typeof timesSince>[0], r: PlanRef, since: number) => timesSince(item, since) >= (r.pass ?? 1);

/**
 * "Pick up where I left off": the start that makes day `next` (0-based, the first day not read) today. Midday of that
 * calendar day (local time), so a daylight-saving change can't move it to another day (local-day.ts dayIndex).
 */
export function pickUpStart(next: number, now = Date.now()): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - Math.max(0, next), 12).getTime();
}
