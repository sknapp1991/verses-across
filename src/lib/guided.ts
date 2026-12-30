/**
 * Guided reading (Dec 15, owner-approved after a mock-up, "big idea C"): one place for Plans, Study paths, Themes and
 * what to read next. The "For you" tab picks a few calm cards; this file holds the picking rules, plain data and pure
 * functions (no React, no storage), so scripts/test-guided.mts can check them. The panel is components/guided-reading.tsx.
 */
import { workAllowed } from "./my-scriptures";

export type GuidedTab = "foryou" | "plans" | "paths" | "themes";
export const GUIDED_LABEL: Record<GuidedTab, string> = { foryou: "For you", plans: "Plans", paths: "Paths", themes: "Themes" };

/** The tabs on this site: Library Across has no study paths (they read across the scriptures), so no Paths tab there. */
export const guidedTabs = (library: boolean): GuidedTab[] => (library ? ["foryou", "plans", "themes"] : ["foryou", "plans", "paths", "themes"]);

/** The catalog work each built-in plan reads (to keep suggestions inside the reader's chosen scriptures). */
export const PLAN_WORK: Record<string, string> = {
  "gospels-30": "bible",
  "psalms-30": "bible",
  "nt-90": "bible",
  "bible-365": "bible",
  "mcheyne-365": "bible",
  "torah-50": "tanakh",
  "quran-30": "quran",
  "gita-18": "gita",
  "dhp-26": "dhammapada",
  "mn-76": "tipitaka",
  "ys-4": "yoga-sutras",
};

const GOSPELS = ["mat", "mrk", "luk", "jhn"];
const NT = [...GOSPELS, "act", "rom", "1co", "2co", "gal", "eph", "php", "col", "1th", "2th", "1ti", "2ti", "tit", "phm", "heb", "jas", "1pe", "2pe", "1jn", "2jn", "3jn", "jud", "rev"];

/** "Because you read John": the plan that goes with the book last read, or null (nothing fits: the caller falls back). */
export function planForBook(work: string, book: string): string | null {
  if (work === "bible") return book === "psa" ? "psalms-30" : GOSPELS.includes(book) ? "gospels-30" : NT.includes(book) ? "nt-90" : "bible-365";
  if (work === "tanakh") return "torah-50";
  if (work === "quran") return "quran-30";
  if (work === "gita") return "gita-18";
  if (work === "dhammapada") return "dhp-26";
  if (work === "tipitaka") return "mn-76";
  if (work === "yoga-sutras") return "ys-4";
  return null;
}

/** Whether a built-in plan is in the chosen scriptures (a plan not in PLAN_WORK, like a Library novel, always is). */
export const planAllowed = (planId: string, chosen: readonly string[], religionsOf: (work: string) => readonly string[]) => {
  const work = PLAN_WORK[planId];
  return !work || workAllowed(work, chosen, religionsOf);
};

/**
 * The plan to suggest: the one that goes with the last book read, else the first other plan in the chosen scriptures;
 * never one already started. `order` is the site's plans (starters excluded: those have their own card).
 */
export function suggestPlan(o: {
  last: { work: string; book: string } | null;
  order: readonly string[];
  started: readonly string[];
  chosen: readonly string[];
  religionsOf: (work: string) => readonly string[];
}): { id: string; because: boolean } | null {
  const ok = (id: string) => o.order.includes(id) && !o.started.includes(id) && planAllowed(id, o.chosen, o.religionsOf);
  const mine = o.last ? planForBook(o.last.work, o.last.book) : null;
  if (mine && ok(mine)) return { id: mine, because: true };
  const next = o.order.find(ok);
  return next ? { id: next, because: false } : null;
}

/**
 * One item for a card, from the reader's chosen scriptures first. Nothing fits their choice: the first of the rest,
 * flagged `outside` (the card then says so quietly, instead of pushing another tradition without a word).
 */
export function pickFitting<T>(items: readonly T[], fits: (t: T) => boolean, prefer: (t: T) => boolean = () => true): { item: T; outside: boolean } | null {
  const inside = items.filter(fits);
  const best = inside.find(prefer) ?? inside[0];
  if (best) return { item: best, outside: false };
  return items.length ? { item: items[0], outside: true } : null;
}

/** A study path fits when every work it reads is in the chosen scriptures (no choice: all fit). */
export const pathFits = (path: { weeks: { days: { readings: { work: string }[] }[] }[] }, chosen: readonly string[], religionsOf: (work: string) => readonly string[]) =>
  path.weeks.every((w) => w.days.every((d) => d.readings.every((r) => workAllowed(r.work, chosen, religionsOf))));

/** The helper's starter question for "Make your own plan" (it opens the box filled in; the reader sends it). */
export const ownPlanPrompt = (library: boolean) => (library ? "Make me a 2-week reading plan of short stories and poems" : "Make me a 7-day plan on forgiveness");
