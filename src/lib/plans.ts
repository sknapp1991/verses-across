"use client";
/**
 * Reading plans: a scripture (or, on Library Across, a classic novel) split into daily readings. Progress is the "studied" mark on each chapter
 * (the same tick as "Mark as studied" at the end of a chapter, so it shows in My Study and the library).
 * The plans you've started (and when) are kept on this device, and so are the reader's own plans (made by the helper,
 * create_study_plan in src/lib/helper/tools.ts): a list of days, each with its chapters and an optional note. With sync
 * on, both travel to the other devices (sync.ts: "plans" for the started ones, "custom" for the reader's own, Dec 23).
 */
import { useSyncExternalStore } from "react";
import { booksOfWork, type BookRef } from "./catalog";
import { SITE_SIDE, type Side } from "./site";
import { touch } from "./stamps";
import { dayIndex } from "./local-day";
import { STARTERS, starterDays } from "./starter-plans";
import { bookPlanDefs, bookPlanEntry, bookPlanId, isBookPlanId, planDayStart, type StartMode } from "./book-plans";
import { mcheyneDays, pickUpStart } from "./reading-plans";

/** side: the site the plan's texts are on (each site offers only its own plans; scriptures when left out). */
/** `fixedDays`: the reader's own plan, already split into days (with a note each); planDays uses it as it is. */
export type PlanDef = {
  id: string;
  name: string;
  blurb: string;
  days: number;
  chapters: () => BookRef[];
  weights?: () => number[];
  side?: Side;
  fixedDays?: { refs: BookRef[]; note?: string }[];
  /** A built-in "New here? Start here" plan (starter-plans.ts): fixed days with a note each, but not the reader's own, so it is stopped, never deleted. */
  starter?: boolean;
  /** The tradition (religion id) a starter belongs to. */
  trad?: string;
  /** A "Read this book in N days" plan (book-plans.ts): one book at the reader's pace; stopped, not deleted. */
  bookPlan?: boolean;
  /** A book plan's ticks count from this time (book-plans.ts bookPlanEntry), and its XP days from `paced`. */
  since?: number;
  paced?: number;
  /** A built-in plan already split into days (M'Cheyne's calendar): stopped, never deleted, like the starters. */
  builtIn?: boolean;
  /**
   * Its chapters come up more than once (M'Cheyne: the New Testament and Psalms twice, long chapters split): each time
   * counts only when ticked again since the plan began (reading-plans.ts repeatDone; book-plan-progress.ts planDone).
   */
  repeats?: boolean;
  /** The order the plan reads in, in a few words (shown on the plan: the Bible-in-a-year plans differ only in this). */
  order?: string;
  /** Plans offered together as choices of one row in the Plans list ("The Bible in a year"). */
  group?: { id: string; title: string; choice: string };
};

/** A day's one-line note (starter plans and the reader's own), or null. */
export const dayNote = (p: Pick<PlanDef, "fixedDays">, i: number): string | null => p.fixedDays?.[i]?.note?.trim() || null;
/** The reader's own plan (made with the helper), as opposed to a built-in one: only these are deleted rather than stopped. */
export const isOwnPlan = (p: Pick<PlanDef, "fixedDays" | "starter" | "bookPlan" | "builtIn">) => !!p.fixedDays && !p.starter && !p.bookPlan && !p.builtIn;

const QURAN_VERSES = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]; // prettier-ignore

/** All chapters of these books (by collection or ids), in reading order. */
function chaptersOf(work: string, pick: (b: ReturnType<typeof booksOfWork>[number]) => boolean): BookRef[] {
  return booksOfWork(work)
    .filter(pick)
    .flatMap((b) => Array.from({ length: b.chapters ?? 0 }, (_, i) => ({ work, book: b.id, chapter: i + 1 })));
}

/** Every plan: a plan started on either site stays visible, stoppable and counted on both (plans-panel, stats-now). */
export const ALL_PLANS: PlanDef[] = [
  { id: "gospels-30", name: "The Gospels in 30 days", blurb: "Matthew, Mark, Luke and John — about 3 chapters a day.", days: 30, chapters: () => chaptersOf("bible", (b) => ["mat", "mrk", "luk", "jhn"].includes(b.id)) },
  { id: "psalms-30", name: "Psalms in 30 days", blurb: "5 psalms a day.", days: 30, chapters: () => chaptersOf("bible", (b) => b.id === "psa") },
  { id: "nt-90", name: "New Testament in 90 days", blurb: "About 3 chapters a day.", days: 90, chapters: () => chaptersOf("bible", (b) => b.collection.id === "nt") },
  // The Bible in a year, two ways (offered as one row with a choice: plans-panel.tsx). bible-365's id and days are unchanged (started plans keep their progress).
  {
    id: "bible-365",
    name: "The Bible in a year",
    blurb: "Genesis to Revelation in order, about 3 chapters a day.",
    days: 365,
    chapters: () => chaptersOf("bible", (b) => b.collection.id === "ot" || b.collection.id === "nt"),
    order: "Bible order, Genesis to Revelation",
    group: { id: "bible-year", title: "The Bible in a year", choice: "In Bible order" },
  },
  {
    id: "mcheyne-365",
    name: "M'Cheyne's Bible in a year",
    blurb: "Robert Murray M'Cheyne's 1842 calendar: four readings a day from different parts of the Bible. The Old Testament once, the New Testament and Psalms twice.",
    days: 365,
    chapters: () => mcheyneDays().flatMap((d) => d.refs),
    fixedDays: mcheyneDays(),
    builtIn: true,
    repeats: true,
    order: "M'Cheyne's 1842 calendar, four places in the Bible at once",
    group: { id: "bible-year", title: "The Bible in a year", choice: "M'Cheyne's calendar (4 readings a day)" },
  },
  { id: "torah-50", name: "The Torah in 50 days", blurb: "Genesis to Deuteronomy, about 4 chapters a day.", days: 50, chapters: () => chaptersOf("tanakh", (b) => b.collection.id === "torah") },
  {
    id: "quran-30",
    name: "The Quran in 30 days",
    blurb: "About 200 verses a day (whole surahs, balanced by length).",
    days: 30,
    chapters: () => chaptersOf("quran", () => true),
    weights: () => QURAN_VERSES,
  },
  { id: "gita-18", name: "Bhagavad Gita in 18 days", blurb: "One chapter a day.", days: 18, chapters: () => chaptersOf("gita", () => true) },
  { id: "dhp-26", name: "Dhammapada in 26 days", blurb: "One chapter (vagga) a day.", days: 26, chapters: () => chaptersOf("dhammapada", () => true) },
  { id: "mn-76", name: "Middle Discourses in 76 days", blurb: "Two suttas of the Majjhima Nikāya a day.", days: 76, chapters: () => chaptersOf("tipitaka", (b) => b.id === "mn") },
  { id: "ys-4", name: "Yoga Sutras in 4 days", blurb: "One book a day.", days: 4, chapters: () => chaptersOf("yoga-sutras", () => true) },
  // "New here? Start here" (starter-plans.ts): short plans with a note on each day; Verses Across only
  ...STARTERS.map((s): PlanDef => ({ id: s.id, name: s.name, blurb: s.blurb, days: s.days.length, chapters: () => starterDays(s).flatMap((x) => x.refs), fixedDays: starterDays(s), starter: true, trad: s.trad })),
  // Library Across (parity audit, Nov 28): a classic novel at an easy pace
  { id: "pride-31", name: "Pride and Prejudice in a month", blurb: "Jane Austen's novel, 2 chapters a day for 31 days.", days: 31, chapters: () => chaptersOf("lit-pride-and-prejudice", () => true), side: "library" },
  { id: "frankenstein-14", name: "Frankenstein in two weeks", blurb: "Mary Shelley's novel, 2 chapters a day.", days: 14, chapters: () => chaptersOf("lit-frankenstein", () => true), side: "library" },
  { id: "jane-eyre-20", name: "Jane Eyre in 20 days", blurb: "Charlotte Brontë's novel, about 2 chapters a day.", days: 20, chapters: () => chaptersOf("lit-jane-eyre", () => true), side: "library" },
];
/** The plans this site offers to start. */
export const PLANS: PlanDef[] = ALL_PLANS.filter((p) => (p.side ?? "scriptures") === SITE_SIDE);
/** The starters, for the Plans list's "New here? Start here" part (empty on Library Across). */
export const STARTER_PLANS: PlanDef[] = PLANS.filter((p) => p.starter);

/** The Plans list's rows: plans that share a group ("The Bible in a year") are one row with a choice each, when more than one of them is offered. */
export function planRows(plans: PlanDef[]): (PlanDef | PlanDef[])[] {
  const rows: (PlanDef | PlanDef[])[] = [];
  for (const p of plans) {
    const g = p.group ? plans.filter((q) => q.group?.id === p.group?.id) : [];
    if (g.length < 2) rows.push(p);
    else if (g[0] === p) rows.push(g);
  }
  return rows;
}

/**
 * The words for days missed (Plans panel, under the day's readings): never a count of failure, just the two ways on:
 * read on from the first day not read, or "pick up where you left off" (pickUpPlan) to make it today's. `next` is 0-based.
 */
export const catchUp = (next: number) => ({
  before: `Missed a day or a few? That’s fine: read on from day ${next + 1} when you can, or`,
  button: "pick up where you left off",
  after: "to make it today’s reading.",
  done: `Day ${next + 1} is today’s reading now.`,
});

/** Split chapters into `days` readings, balancing by weight (verse counts) when given. */
export function planDays(p: PlanDef): BookRef[][] {
  if (p.fixedDays) return p.fixedDays.map((d) => d.refs).filter((d) => d.length);
  const ch = p.chapters();
  const w = p.weights?.() ?? ch.map(() => 1);
  const total = w.reduce((a, b) => a + b, 0);
  const days: BookRef[][] = Array.from({ length: p.days }, () => []);
  let acc = 0;
  ch.forEach((c, i) => {
    // Put the chapter on the day where its middle falls.
    const mid = acc + w[i] / 2;
    days[Math.min(p.days - 1, Math.floor((mid / total) * p.days))].push(c);
    acc += w[i];
  });
  return days.filter((d) => d.length);
}

/* ---------- started plans (this device) ---------- */

const KEY = "gs:plans:v1";
/** `split`: a book plan's chapters per day (book-plans.ts); the built-in and own plans keep only their start. */
export type StartedEntry = { start: number; split?: number[]; since?: number; paced?: number };
type Started = Record<string, StartedEntry>;
let started: Started | null = null;
const subs = new Set<() => void>();
const EMPTY: Started = {};
function read(): Started {
  if (started) return started;
  try {
    started = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Started;
  } catch {
    started = {};
  }
  return started;
}
/** Replace the started plans (from sync). */
export const setStartedPlans = (next: Started) => write(next, true);
export const getStartedPlans = () => read();
function write(next: Started, fromSync = false) {
  started = next;
  if (!fromSync) touch("plans");
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode */
  }
  subs.forEach((l) => l());
}
export function useStartedPlans(): Started {
  return useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    read,
    () => EMPTY,
  );
}
/** Start a plan today (day 1 is today). A plan whose chapters come up more than once keeps `since`: its ticks count from midnight today (reading-plans.ts). */
export const startPlan = (id: string, now = Date.now()) =>
  write({ ...read(), [id]: ALL_PLANS.some((p) => p.id === id && p.repeats) ? { start: now, since: planDayStart(now) } : { start: now } });
/**
 * "Pick up where I left off": move a started plan's start so `next` (0-based, its first day not read) is today. Nothing
 * read is lost (ticks are the chapters' own; `since` is kept, or set from the old start for a plan that repeats).
 */
export function pickUpPlan(id: string, next: number, now = Date.now()) {
  const old = read()[id];
  if (!old) return;
  const entry: StartedEntry = { ...old, start: pickUpStart(next, now) };
  if (ALL_PLANS.some((p) => p.id === id && p.repeats) && typeof old.since !== "number") entry.since = planDayStart(old.start);
  write({ ...read(), [id]: entry });
}
/**
 * Start "Read this book in N days" (book-plans.ts) with its split (chapters per day). `mode` (book-plans.ts
 * bookPlanEntry): "first" counts from midnight today, "again" (read it again, start over) from now, "pace" keeps the
 * plan under way and only changes its days.
 */
export const startBookPlan = (work: string, book: string, split: number[], mode: StartMode, now = Date.now()): StartedEntry => {
  const id = bookPlanId(work, book);
  const entry = bookPlanEntry(split, mode, now, read()[id], stoppedAt(id));
  write({ ...read(), [id]: entry });
  return entry;
};
/* When a book plan was last stopped on this device (book-plans.ts bookPlanEntry "first"); this device only, kept a day. */
const STOPPED = "va-book-plans-stopped:v1";
function stoppedAt(id: string): number {
  try {
    const v = (JSON.parse(localStorage.getItem(STOPPED) ?? "{}") as Record<string, unknown>)[id];
    return typeof v === "number" && isFinite(v) ? v : 0;
  } catch {
    return 0;
  }
}
export const stopPlan = (id: string, now = Date.now()) => {
  const next = { ...read() };
  delete next[id];
  write(next);
  if (!isBookPlanId(id)) return;
  try {
    const all = JSON.parse(localStorage.getItem(STOPPED) ?? "{}") as Record<string, number>;
    const kept: Record<string, number> = {};
    for (const [k, t] of Object.entries(all)) if (typeof t === "number" && now - t < 86_400_000) kept[k] = t; // (a day is enough)
    kept[id] = now;
    localStorage.setItem(STOPPED, JSON.stringify(kept));
  } catch {
    /* private browsing: the XP rule still holds (book-plans.ts bookPlanEntry) */
  }
};
/* Plans finished and then stopped (so they still count for badges and levels). "<id>@<start>" each. */
const DONE = "va-plans-done:v1";
export function finishedPlans(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(DONE) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
export function recordFinished(id: string, start: number) {
  const k = `${id}@${start}`;
  const all = finishedPlans();
  if (all.includes(k)) return;
  try {
    localStorage.setItem(DONE, JSON.stringify([...all, k]));
  } catch {
    /* private mode */
  }
}

/* ---------- the reader's own plans (made by the helper; synced in the "custom" area) ---------- */

export type CustomPlan = { id: string; name: string; created: number; days: { refs: BookRef[]; note?: string }[] };
const CUSTOM = "va-plans-custom:v1";
let custom: CustomPlan[] | null = null;
const NONE: CustomPlan[] = [];
const isRef = (r: unknown): r is BookRef =>
  !!r && typeof r === "object" && typeof (r as BookRef).work === "string" && typeof (r as BookRef).book === "string" && Number.isInteger((r as BookRef).chapter);
/** The reader's own plans that are well formed (from storage or another device); anything else is dropped. */
export function cleanCustomPlans(v: unknown): CustomPlan[] {
  return Array.isArray(v)
    ? v.filter(
        (p): p is CustomPlan =>
          !!p && typeof p.id === "string" && typeof p.name === "string" && Array.isArray(p.days) && p.days.every((d: { refs?: unknown }) => Array.isArray(d?.refs) && d.refs.every(isRef)),
      )
    : [];
}
function readCustom(): CustomPlan[] {
  if (custom) return custom;
  try {
    custom = cleanCustomPlans(JSON.parse(localStorage.getItem(CUSTOM) ?? "[]"));
  } catch {
    custom = [];
  }
  return custom;
}
/** Replace the reader's own plans (from sync: not a change of this device's, so no stamp). Oldest first. */
export function setCustomPlansFromSync(list: unknown[]) {
  writeCustom(cleanCustomPlans(list).sort((a, b) => (a.created ?? 0) - (b.created ?? 0)), true);
}
function writeCustom(next: CustomPlan[], fromSync = false) {
  if (!fromSync) touch("custom"); // (sync carries it to the other devices)
  custom = next;
  try {
    localStorage.setItem(CUSTOM, JSON.stringify(next));
  } catch {
    /* private mode: kept for this visit */
  }
  subs.forEach((l) => l());
}
export const getCustomPlans = () => readCustom();
export function useCustomPlans(): CustomPlan[] {
  return useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    readCustom,
    () => NONE,
  );
}
/** Save a new plan of the reader's own and start it today. Returns its id. */
export function saveCustomPlan(name: string, days: CustomPlan["days"]): string {
  const id = `my-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  writeCustom([...readCustom(), { id, name, created: Date.now(), days }]);
  startPlan(id);
  return id;
}
export function removeCustomPlan(id: string) {
  writeCustom(readCustom().filter((p) => p.id !== id));
  stopPlan(id);
}
/** A plan of the reader's own as a PlanDef (for the Plans panel). */
export const customPlanDef = (p: CustomPlan): PlanDef => ({
  id: p.id,
  name: p.name,
  blurb: "Your own plan",
  days: p.days.length,
  chapters: () => p.days.flatMap((d) => d.refs),
  fixedDays: p.days,
});

/**
 * Every started plan's definition, newest kinds first: the reader's own plans, then book plans ("Read in N days"), then
 * the built-in ones. `siteOnly`: only this site's (the reader's own plans have no site, so they always count).
 */
export function startedPlanDefs(started: Started, mine: CustomPlan[], siteOnly = false): PlanDef[] {
  const here = (p: PlanDef) => !siteOnly || (p.side ?? "scriptures") === SITE_SIDE;
  return [...mine.map(customPlanDef), ...bookPlanDefs(started).filter(here), ...ALL_PLANS.filter(here)].filter((p) => started[p.id]);
}

/** 0-based day number since the plan started (calendar days, local time; lib/local-day.ts, shared with the study paths). */
export { dayIndex };

/**
 * Where a started plan stands today (Plans & Goals and the lab's Today page read it the same way): `next` is the first
 * day not finished (-1 when all are), `calendar` the day the start date points to (0-based), `behind` how many days
 * the reader is behind it, and `doneForToday` true once today's day is read (or the plan is finished; days to catch up
 * are shown beside it, but do not hold it back).
 */
export function planStanding(days: BookRef[][], start: number, isDone: (r: BookRef) => boolean, now = Date.now()) {
  const dayDone = (d: BookRef[]) => d.every(isDone);
  const finished = days.filter(dayDone).length;
  const total = days.length;
  const next = days.findIndex((d) => !dayDone(d));
  // (clamped: a clock set back before the start still points at day 1, never at "day 0")
  const calendar = Math.max(0, Math.min(total - 1, dayIndex(start, now)));
  const behind = next >= 0 ? calendar - next : 0;
  // done for today: today's day is read (days to catch up are shown beside it, but don't hold it back)
  return { finished, total, next, calendar, behind, doneForToday: next < 0 || (total > 0 && dayDone(days[calendar])) };
}
