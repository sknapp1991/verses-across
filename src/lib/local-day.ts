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

/** Local YYYY-MM-DD (the learning paths use this one too: learning-paths.ts re-exports it). */
export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "Tue, Dec 8" (in the reader's own language when `locale` is left out). */
export function shortDay(d: Date, locale?: string): string {
  return d.toLocaleDateString(locale, { weekday: "short", month: "short", day: "numeric" });
}

/** "Monday, Dec 14". */
export function longDay(d: Date, locale?: string): string {
  return d.toLocaleDateString(locale, { weekday: "long", month: "short", day: "numeric" });
}

/* ---------------- weekdays (the study paths: Monday to Friday) ---------------- */

/** Local midnight of the day `t` falls on. */
export const dayStart = (t: number | Date) => {
  const a = new Date(t);
  return new Date(a.getFullYear(), a.getMonth(), a.getDate());
};
export const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

/** The day itself if it's Monday to Friday, else the Monday after. */
export function onOrNextWeekday(t: number | Date): Date {
  const d = dayStart(t);
  while (isWeekend(d)) d.setDate(d.getDate() + 1);
  return d;
}

/** `k` weekdays after (or, negative, before) a weekday `from`; weekends are skipped. */
export function addWeekdays(from: Date, k: number): Date {
  const d = dayStart(from);
  const step = k < 0 ? -1 : 1;
  for (let left = Math.abs(k); left > 0; ) {
    d.setDate(d.getDate() + step);
    if (!isWeekend(d)) left--;
  }
  return d;
}

/** How many weekdays from `a` to `b`, both included (0 when b is before a). */
export function weekdaysFromTo(a: Date, b: Date): number {
  const span = dayIndex(a.getTime(), b.getTime());
  if (span < 0) return 0;
  const full = Math.floor((span + 1) / 7);
  let n = full * 5;
  const d = dayStart(a);
  d.setDate(d.getDate() + full * 7);
  for (let i = full * 7; i <= span; i++) {
    if (!isWeekend(d)) n++;
    d.setDate(d.getDate() + 1);
  }
  return n;
}
