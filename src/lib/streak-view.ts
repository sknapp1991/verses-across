/**
 * The streak setting, Show / Quiet / Hidden (Dec 22, docs/psychology-for-people-and-ai.md b2.2). Kept apart from
 * streak-care.ts, with no imports, so settings.ts can use it without loading the activity tracker.
 */
export type StreakView = "show" | "quiet" | "hidden";
export const STREAK_VIEWS: { id: StreakView; label: string; hint: string }[] = [
  { id: "show", label: "Show", hint: "Your streak in Progress, streak badge notes, and in groups you share progress with." },
  { id: "quiet", label: "Quiet", hint: "No streak notes pop up. Progress (in Advanced mode) shows the count, and groups you share progress with see it." },
  { id: "hidden", label: "Hidden", hint: "No streak anywhere, groups included (an older version of the app on another device may still share it until it updates). Progress shows the days you've read instead." },
];
export const isStreakView = (x: unknown): x is StreakView => x === "show" || x === "quiet" || x === "hidden";

/** The streak setting in effect (a saved choice wins; otherwise by mode, and the older "Show reading progress" switch). */
export function streakViewOf(s: { streakView?: StreakView | null; showProgress: boolean; uiMode: string }): StreakView {
  if (isStreakView(s.streakView)) return s.streakView;
  if (!s.showProgress) return "quiet";
  return s.uiMode === "simple" ? "quiet" : "show";
}

/**
 * Streak badges (achievements.ts: "streak-7", "group-streak-30"…): not announced unless the streak is on Show.
 * (Dec 22, after review: Quiet means no announcements; a group I share progress with still sees my streak. Only Hidden
 * keeps it from groups: a reader on a phone in a family group shouldn't silently drop out of it.)
 */
export const isStreakBadge = (id: string) => /^(group-)?streak-/.test(id);

/** A saved or synced "Rest days a week": 0, 1 or 2 (anything else: 1, the default). Here so settings.ts and activity.ts share it. */
export const cleanRestDays = (x: unknown): number => (x === 0 || x === 2 ? x : 1);
