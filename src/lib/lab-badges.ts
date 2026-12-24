"use client";
/**
 * Study lab badges: on the /study-lab shelf and, since Nov 28 (my brother), in Progress as their own "Study lab" group
 * (Verses Across only), each worth 100 XP like any badge (achievements.ts, XP_RULES; it only adds, so no level drops). Most are
 * worked out from what the study pages already keep on this device; where a page keeps nothing usable, it calls
 * `noteLab` (a word journeyed, a verse compared, an echo pair or a place opened) or `labBest` (the fastest chapter in
 * the speed reader). A badge once earned is remembered (`va-lab-earned:v1`, synced entry by entry as the "lab" area),
 * so clearing a page's data later doesn't take it away.
 * Old Safari safe: no .at, no structuredClone, no groupBy.
 */
import { touch } from "./stamps";
import { LETTER_FACT_IDS, LETTER_FACTS_KEY, LETTER_PUZZLES_KEY, OLD_PUZZLE_IDS } from "./letter-examples";

/** The little counters some pages add (sets of things opened, and best numbers). */
const COUNTS = "va-lab:v1";
/** Badges earned so far: id -> the day it was first seen earned (YYYY-MM-DD). */
export const LAB_EARNED = "va-lab-earned:v1";
/** Fired when the earned badges change (here or from sync). */
export const LAB_EVENT = "va-lab-badges";
const MAX_SET = 500;

type Counts = { s: Record<string, string[]>; b: Record<string, number> };
export type LabSet = "journeys" | "verses" | "echoes" | "places";

function readCounts(): Counts {
  try {
    const c = JSON.parse(localStorage.getItem(COUNTS) ?? "null") as Partial<Counts> | null;
    return { s: c && typeof c.s === "object" && c.s ? c.s : {}, b: c && typeof c.b === "object" && c.b ? c.b : {} };
  } catch {
    return { s: {}, b: {} };
  }
}
function writeCounts(c: Counts) {
  try {
    localStorage.setItem(COUNTS, JSON.stringify(c));
  } catch {
    /* private mode: not counted */
  }
}

/** One more thing opened (each distinct key counts once). */
export function noteLab(set: LabSet, key: string) {
  if (!key) return;
  const c = readCounts();
  const list = Array.isArray(c.s[set]) ? c.s[set] : [];
  if (list.indexOf(key) >= 0 || list.length >= MAX_SET) return;
  c.s[set] = list.concat(key);
  writeCounts(c);
}
/** Keep the best (highest) number seen, e.g. the fastest chapter read. */
export function labBest(name: "wpm", n: number) {
  if (!isFinite(n)) return;
  const c = readCounts();
  if ((c.b[name] ?? 0) >= n) return;
  c.b[name] = Math.round(n);
  writeCounts(c);
}

const readJson = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
};
const obj = (x: unknown): Record<string, unknown> => (x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

export type LabBadge = { id: string; name: string; icon: string; how: string; href: string };
/** Every lab badge, resting ones too (achievements.ts counts any earned one, so a reader's XP never drops). */
export const ALL_LAB_BADGES: LabBadge[] = [
  { id: "first-journey", name: "First journey", icon: "🧭", how: "Follow one word in Word journeys.", href: "/word-journeys" },
  { id: "seven-translations", name: "Seven translations", icon: "📜", how: "Compare 7 different verses in the Translation lab.", href: "/translation-lab" },
  { id: "aleph-bet", name: "Aleph-bet", icon: "א", how: "Finish every Hebrew lesson in Learn the alphabets, reading included.", href: "/learn-alphabets" },
  { id: "alpha-beta", name: "Alpha-beta", icon: "α", how: "Finish every Greek lesson in Learn the alphabets, reading included.", href: "/learn-alphabets" },
  { id: "alif-ba", name: "Alif-ba", icon: "ا", how: "Finish every Arabic lesson in Learn the alphabets, reading included.", href: "/learn-alphabets" },
  { id: "path-walked", name: "The whole path", icon: "🛤️", how: "Tick every lesson of one Study path.", href: "/study-paths" },
  { id: "by-heart", name: "By heart", icon: "💛", how: "Learn 10 verses in Memorize (each one due a week or more away).", href: "/memorize" },
  { id: "still-waters", name: "Still waters", icon: "🌊", how: "Sit with a passage 7 times in Slow reading.", href: "/slow-reading" },
  { id: "cartographer", name: "Cartographer", icon: "🗺️", how: "Open 100 places in Time and place.", href: "/time-and-place" },
  { id: "echo-hunter", name: "Echo hunter", icon: "🔔", how: "Open 25 pairs of books in Echoes.", href: "/echoes" },
  { id: "swift-reader", name: "Swift reader", icon: "⚡", how: "Read a whole chapter at 600 words a minute or faster in the Speed reader.", href: "/speed-reader" },
  { id: "letters-as-numbers", name: "Letters as numbers", icon: "🔢", how: `Flip through all ${LETTER_FACT_IDS.length} \u201cDid you know\u201d cards in Letters as numbers.`, href: "/aleph-alpha-alif" },
  // more (my brother, hub 4de9ca22): public tools only, from what they already keep. Ids never change once out; new ones
  // go at the end.
  { id: "word-wanderer", name: "Word wanderer", icon: "🔤", how: "Follow 10 different words in Word journeys.", href: "/word-journeys" },
  { id: "hebrew-and-greek", name: "Hebrew and Greek", icon: "🌐", how: "Follow a Hebrew word and a Greek word in Word journeys.", href: "/word-journeys" },
  { id: "two-paths", name: "Two paths", icon: "🥾", how: "Tick every lesson of 2 Study paths.", href: "/study-paths" },
  { id: "path-journal", name: "Path journal", icon: "📓", how: "Write answers to 7 days' Reflect questions in Study paths.", href: "/study-paths" },
  { id: "far-traveler", name: "Far traveler", icon: "🧳", how: "Open 250 places in Time and place.", href: "/time-and-place" },
  { id: "echo-trail", name: "Echo trail", icon: "🏔️", how: "Open 75 pairs of books in Echoes.", href: "/echoes" },
];

/**
 * Resting badges (my brother, Dec 2): their pages (Translation lab, Learn the alphabets, Memorize, Slow reading) moved to
 * the private lab until they graduate. Meanwhile they are not shown on the shelf or in Progress and not earnable; one
 * already earned stays in `va-lab-earned:v1` (and in sync) and shows again when its page comes back: then take its id
 * out of this set.
 */
export const RESTING_LAB_BADGES: ReadonlySet<string> = new Set(["seven-translations", "aleph-bet", "alpha-beta", "alif-ba", "by-heart", "still-waters"]);
/** The badges on the public shelf and in Progress (every badge not resting). */
export const LAB_BADGES: LabBadge[] = ALL_LAB_BADGES.filter((b) => !RESTING_LAB_BADGES.has(b.id));

export type LabStatus = { earned: boolean; since?: string; have: number; need: number };

export function readEarned(): Record<string, string> {
  const e = obj(readJson(LAB_EARNED));
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(e)) if (typeof v === "string") out[k] = v;
  return out;
}
/** Saves the store; false when the device refused (private mode, or storage full). */
function writeEarned(e: Record<string, string>, fromSync = false): boolean {
  let ok = true;
  try {
    localStorage.setItem(LAB_EARNED, JSON.stringify(e));
  } catch {
    ok = false; /* private mode, or full */
  }
  if (!fromSync && ok) touch("lab");
  // only when saved: a refused write would make every listener's labStatus try (and fail, and fire) again
  if (ok && typeof window !== "undefined") window.dispatchEvent(new Event(LAB_EVENT));
  return ok;
}
/** The earned badges as synced from another device (sync.ts). */
export const setEarnedFromSync = (e: Record<string, string>) => writeEarned(e, true);
/**
 * Remember other badges earned today in the same store (the Articles' badges, article-badges.ts: ids "article-…"), so
 * they stay once won and sync with the lab's ("lab" area, entry by entry; older clients carry the extra ids as they are).
 */
export function rememberEarned(ids: string[]) {
  if (!ids.length) return;
  const e = readEarned();
  let fresh = false;
  for (const id of ids)
    if (!e[id]) {
      e[id] = today();
      fresh = true;
    }
  if (fresh) writeEarned(e);
}

/**
 * Set or remove other entries kept in the same store (the private lab's learning paths, learning-paths.ts: keys "lp:…",
 * values plain strings), so they sync with the lab's entry by entry; older clients keep string values whatever the id,
 * just as they carry the Articles' badge ids. `null` removes an entry (sync then carries the removal).
 * Returns false if the device couldn't save it.
 */
export function setLabEntries(changes: Record<string, string | null>): boolean {
  const e = readEarned();
  let changed = false;
  for (const [k, v] of Object.entries(changes)) {
    if (v === null) {
      if (k in e) {
        delete e[k];
        changed = true;
      }
    } else if (e[k] !== v) {
      e[k] = v;
      changed = true;
    }
  }
  return changed ? writeEarned(e) : true;
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Every lab badge's state on this device (the course data is loaded only when this runs). */
export async function labStatus(): Promise<Record<string, LabStatus>> {
  const [{ ALPHABETS }, { STUDY_PATHS }] = await Promise.all([import("./alphabet-lessons"), import("./study-paths")]);
  const c = readCounts();
  const size = (s: LabSet) => (Array.isArray(c.s[s]) ? c.s[s].length : 0);
  const got: Record<string, [number, number]> = {};

  got["first-journey"] = [size("journeys"), 1];
  got["word-wanderer"] = [size("journeys"), 10];
  // one Hebrew word (H…) and one Greek word (G…): the journeys set keeps Strong's bases like "H2617", "G0026"
  const words = Array.isArray(c.s.journeys) ? c.s.journeys : [];
  got["hebrew-and-greek"] = [(words.some((w) => /^H\d/.test(String(w))) ? 1 : 0) + (words.some((w) => /^G\d/.test(String(w))) ? 1 : 0), 2];
  got["seven-translations"] = [size("verses"), 7];

  // Learn the alphabets: every lesson and the last reading (index lessons.length) done
  const alpha = obj(readJson("va-learn-alphabets-v1"));
  const ids: Record<string, string> = { hebrew: "aleph-bet", greek: "alpha-beta", arabic: "alif-ba" };
  for (const a of ALPHABETS) {
    const total = a.lessons.length + 1;
    const done = obj(alpha[a.id]).done;
    const n = Array.isArray(done) ? done.filter((x, i, all) => typeof x === "number" && x >= 0 && x < total && all.indexOf(x) === i).length : 0;
    if (ids[a.id]) got[ids[a.id]] = [n, total];
  }

  // Study paths: the most days ticked on any one path, against its length; paths ticked in full; days with an answer
  const paths = obj(obj(readJson("study-paths:v1")).paths);
  let bestPath: [number, number] = [0, STUDY_PATHS.length ? STUDY_PATHS[0].weeks.reduce((n, w) => n + w.days.length, 0) : 1];
  let pathsDone = 0;
  let answered = 0;
  for (const p of STUDY_PATHS) {
    const done = obj(obj(paths[p.id]).done);
    const notes = obj(obj(paths[p.id]).notes);
    const total = p.weeks.reduce((n, w) => n + w.days.length, 0);
    let n = 0;
    p.weeks.forEach((w, wi) =>
      w.days.forEach((_, di) => {
        if (done[`${wi}-${di}`] === true) n++;
        const note = notes[`${wi}-${di}`];
        if (typeof note === "string" && note.trim()) answered++; // (only days the path has; blank answers don't count)
      }),
    );
    if (total && n / total > bestPath[0] / bestPath[1]) bestPath = [n, total];
    if (total && n === total) pathsDone++;
  }
  got["path-walked"] = bestPath;
  got["two-paths"] = [pathsDone, 2];
  got["path-journal"] = [answered, 7];

  // Memorize: cards reviewed until they're due a week or more away
  const cards = obj(readJson("va-memorize:v1")).cards;
  const learned = Array.isArray(cards) ? cards.filter((x) => !obj(x).missing && Number(obj(obj(x).sched).interval) >= 7).length : 0;
  got["by-heart"] = [learned, 10];

  // Slow reading: every sitting in the journal
  const journal = readJson("va-slow-reading:journal:v1");
  const sittings = Array.isArray(journal) ? journal.reduce((n: number, e) => n + (Array.isArray(obj(e).sittings) ? (obj(e).sittings as unknown[]).length : 0), 0) : 0;
  got["still-waters"] = [sittings, 7];

  got["cartographer"] = [size("places"), 100];
  got["echo-hunter"] = [size("echoes"), 25];
  got["far-traveler"] = [size("places"), 250];
  got["echo-trail"] = [size("echoes"), 75];
  got["swift-reader"] = [Math.min(c.b.wpm ?? 0, 600), 600];

  // The "Did you know" cards seen (Dec 24, hub fee6cfd5: they replaced the puzzles). Cards seen are kept in their own
  // key; the puzzles' key (va-layers:v1) is only read now. The first seven cards have the old puzzles' ids, so a
  // solved puzzle counts as its card seen, and all seven solved counts as the whole deck: a badge earned (or due) on
  // the puzzles isn't lost. A badge already earned stays earned anyway (va-lab-earned:v1).
  const solved = readJson(LETTER_PUZZLES_KEY);
  const solvedIds = Array.isArray(solved) ? solved : [];
  const seen = readJson(LETTER_FACTS_KEY);
  const seenIds = Array.isArray(seen) ? seen : [];
  const allPuzzles = OLD_PUZZLE_IDS.every((id) => solvedIds.includes(id));
  got["letters-as-numbers"] = [allPuzzles ? LETTER_FACT_IDS.length : LETTER_FACT_IDS.filter((id) => seenIds.includes(id) || solvedIds.includes(id)).length, LETTER_FACT_IDS.length];

  // remember newly earned ones (kept even if the page's own data is cleared later)
  const earned = readEarned();
  let fresh = false;
  for (const b of ALL_LAB_BADGES) { // resting ones too, so a badge met while its tool is private isn't lost
    const [have, need] = got[b.id] ?? [0, 1];
    if (have >= need && !earned[b.id]) {
      earned[b.id] = today();
      fresh = true;
    }
  }
  if (fresh) writeEarned(earned);

  const out: Record<string, LabStatus> = {};
  for (const b of LAB_BADGES) {
    const [have, need] = got[b.id] ?? [0, 1];
    out[b.id] = { earned: !!earned[b.id], since: earned[b.id], have: Math.min(have, need), need };
  }
  return out;
}
