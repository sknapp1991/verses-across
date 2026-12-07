/**
 * Calendar days in the reader's own time zone, shared by the reading plans (plans.ts) and the study paths
 * (study-path-progress.ts), so "today" means the same thing in both. Days are counted from the local year, month and
 * date (never by adding 24 hours), so a daylight-saving change or a month's end can't shift a day. Old Safari safe.
 */

/** 0-based day number since `start` (calendar days, local time). */
export function dayIndex(start: number, now = Date.now()) {
  const a = new Date(start);
  const b = new Date(now);
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000);
}

/** The local date `days` calendar days after `start`'s (midnight, local time). */
export function addDays(start: number, days: number): Date {
  const a = new Date(start);
  return new Date(a.getFullYear(), a.getMonth(), a.getDate() + days);
}

/** Local YYYY-MM-DD. */
export function ymdOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "Tue, Dec 8" (in the reader's own language when `locale` is left out). */
export function shortDay(d: Date, locale?: string): string {
  return d.toLocaleDateString(locale, { weekday: "short", month: "short", day: "numeric" });
}
