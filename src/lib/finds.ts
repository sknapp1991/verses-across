"use client";
/**
 * Garland finds (v2, my brother OK'd Nov 29): one-of-a-kind ornaments found along the way, kept in a "Finds" drawer
 * on the Garland page and hung in the garland's special places.
 * - Milestone finds: from reading stats (hours, streaks, whole books...), checked whenever the stats change; each is
 *   granted once (a find, once kept, stays: no double grants, nothing taken back).
 * - World drops: favoriting a verse while reading has about a 1 in 15 chance of a find, at most one a day. The roll is
 *   a hash of the verse and the day, so reloading or favoriting the same verse again can't roll again.
 * - Secret finds: reading at dawn, one chapter in three languages, opening the private lab.
 *
 * Stored on this device (va-finds:v1, every read and write in try/catch) and synced as the "finds" area (sync.ts reads
 * the key directly). Until launch only a founder's device ever grants one (founder-gate.tsx FindsSlot loads the
 * watcher), so for everyone else this file is never loaded and the key never exists.
 */
import { useMemo, useSyncExternalStore } from "react";
import type { Stats } from "./achievements";
import { touch } from "./stamps";

export const FINDS_KEY = "va-finds:v1";
export const FINDS_EVENT = "va-finds";
/** Sent with the ids just found (the watcher shows the quiet toast). */
export const FOUND_EVENT = "va-finds-new";

export type Rarity = "common" | "uncommon" | "rare" | "legendary";
export const RARITY: Record<Rarity, { name: string; hex: string; weight: number }> = {
  common: { name: "Common", hex: "#8a8478", weight: 6 },
  uncommon: { name: "Uncommon", hex: "#3f8f5a", weight: 3 },
  rare: { name: "Rare", hex: "#3d6fb8", weight: 1.5 },
  legendary: { name: "Legendary", hex: "#c9971a", weight: 0.5 },
};

/** The ornament's drawing (find-art.tsx): a shape and two colours of its own. */
export type FindShape =
  | "bead"
  | "drop"
  | "coin"
  | "star"
  | "shell"
  | "feather"
  | "egg"
  | "acorn"
  | "cone"
  | "key"
  | "lamp"
  | "rings"
  | "sunrise"
  | "knot"
  | "scroll"
  | "quill"
  | "bell"
  | "compass"
  | "moon"
  | "clasp"
  | "flower"
  | "stone"
  | "glass"
  | "pearl";
export type Find = {
  id: string;
  name: string;
  line: string;
  rarity: Rarity;
  how: "milestone" | "world" | "secret";
  /** What to do for it (shown before it's found; secrets stay vague). */
  hint: string;
  art: { shape: FindShape; a: string; b: string };
  test?: (s: Stats) => boolean;
};

const hours = (s: Stats) => (s.readSecs + s.listenSecs) / 3600;
export const FINDS: Find[] = [
  // milestones
  { id: "amber-bead", name: "Amber bead", line: "Warm as the first hour you spent here.", rarity: "common", how: "milestone", hint: "Read or listen for an hour in all.", art: { shape: "bead", a: "#d9822b", b: "#f6c56b" }, test: (s) => hours(s) >= 1 },
  { id: "honey-drop", name: "Honey drop", line: "Ten hours, slow and sweet.", rarity: "uncommon", how: "milestone", hint: "Read or listen for 10 hours in all.", art: { shape: "drop", a: "#c98a12", b: "#ffd770" }, test: (s) => hours(s) >= 10 },
  { id: "hour-lamp", name: "Lamp of hours", line: "A hundred hours of light kept burning.", rarity: "rare", how: "milestone", hint: "Read or listen for 100 hours in all.", art: { shape: "lamp", a: "#8a5a2b", b: "#ffcf5a" }, test: (s) => hours(s) >= 100 },
  { id: "week-knot", name: "Seven-day knot", line: "Seven days tied together without a gap.", rarity: "common", how: "milestone", hint: "Keep a 7 day streak.", art: { shape: "knot", a: "#3f7d4a", b: "#9fd0a2" }, test: (s) => s.bestStreak >= 7 },
  { id: "moon-bead", name: "Moon bead", line: "A whole moon of days in a row.", rarity: "uncommon", how: "milestone", hint: "Keep a 30 day streak.", art: { shape: "moon", a: "#c9ccd6", b: "#5a6b7d" }, test: (s) => s.bestStreak >= 30 },
  { id: "evergreen", name: "Evergreen cone", line: "A hundred days, green in every season.", rarity: "rare", how: "milestone", hint: "Keep a 100 day streak.", art: { shape: "cone", a: "#6b4a2b", b: "#2f6a3a" }, test: (s) => s.bestStreak >= 100 },
  { id: "year-ring", name: "Year ring", line: "Every day for a year, ring on ring like a tree.", rarity: "legendary", how: "milestone", hint: "Keep a 365 day streak.", art: { shape: "coin", a: "#a8743c", b: "#f3d9a4" }, test: (s) => s.bestStreak >= 365 },
  { id: "scroll-bead", name: "Scroll bead", line: "For the first whole book you studied.", rarity: "uncommon", how: "milestone", hint: "Study a whole book, every chapter.", art: { shape: "scroll", a: "#c9a66b", b: "#f6ead0" }, test: (s) => s.booksDone >= 1 },
  { id: "clasp", name: "Bookbinder's clasp", line: "Ten books, bound and kept.", rarity: "rare", how: "milestone", hint: "Study 10 whole books.", art: { shape: "clasp", a: "#7a520c", b: "#e9bc45" }, test: (s) => s.booksDone >= 10 },
  { id: "hearing-bell", name: "Bell of hearing", line: "A whole book heard, start to end.", rarity: "uncommon", how: "milestone", hint: "Listen to a whole book.", art: { shape: "bell", a: "#b07a1a", b: "#f4d27a" }, test: (s) => s.booksHeard >= 1 },
  { id: "quill", name: "Margin quill", line: "Fifty notes in the margins.", rarity: "uncommon", how: "milestone", hint: "Write 50 notes.", art: { shape: "quill", a: "#f3efe4", b: "#5a6b7d" }, test: (s) => s.notes >= 50 },
  { id: "compass", name: "Three roads compass", line: "You walked in three traditions.", rarity: "rare", how: "milestone", hint: "Read in 3 traditions.", art: { shape: "compass", a: "#7a520c", b: "#f1c94f" }, test: (s) => s.traditions >= 3 },
  { id: "shelf-star", name: "Shelf star", line: "A whole collection, every book in it.", rarity: "legendary", how: "milestone", hint: "Study every book of a collection.", art: { shape: "star", a: "#d4a017", b: "#fff4c7" }, test: (s) => s.levelCounts.collectionsDone.length >= 1 },
  // world drops (favoriting a verse while reading)
  { id: "sea-glass", name: "Sea glass", line: "Worn smooth by a long way of water.", rarity: "common", how: "world", hint: "Found now and then when you favorite a verse.", art: { shape: "glass", a: "#5fb3a8", b: "#c9eee6" } },
  { id: "river-stone", name: "River stone", line: "Small, grey and steady.", rarity: "common", how: "world", hint: "Found now and then when you favorite a verse.", art: { shape: "stone", a: "#7d8288", b: "#c4c8cc" } },
  { id: "violet", name: "Pressed violet", line: "Kept between two pages.", rarity: "common", how: "world", hint: "Found now and then when you favorite a verse.", art: { shape: "flower", a: "#7a4d8f", b: "#f2c23a" } },
  { id: "wren-feather", name: "Wren feather", line: "From the smallest bird with the loudest song.", rarity: "common", how: "world", hint: "Found now and then when you favorite a verse.", art: { shape: "feather", a: "#8a6a45", b: "#d8c3a0" } },
  { id: "acorn", name: "Acorn", line: "A whole oak, waiting.", rarity: "common", how: "world", hint: "Found now and then when you favorite a verse.", art: { shape: "acorn", a: "#8a5a2b", b: "#c9a66b" } },
  { id: "robin-egg", name: "Robin's egg", line: "That blue no paint quite gets.", rarity: "uncommon", how: "world", hint: "Found now and then when you favorite a verse.", art: { shape: "egg", a: "#7fc4d6", b: "#3f6f7d" } },
  { id: "cowrie", name: "Cowrie shell", line: "Carried a long way from the sea.", rarity: "uncommon", how: "world", hint: "Found now and then when you favorite a verse.", art: { shape: "shell", a: "#f0dcc0", b: "#a8743c" } },
  { id: "copper-coin", name: "Old copper coin", line: "Worn thin by many hands.", rarity: "uncommon", how: "world", hint: "Found now and then when you favorite a verse.", art: { shape: "coin", a: "#9a4f26", b: "#e39a6a" } },
  { id: "lapis-drop", name: "Lapis drop", line: "The blue of old painted skies.", rarity: "rare", how: "world", hint: "Found now and then when you favorite a verse.", art: { shape: "drop", a: "#1f3f8f", b: "#7fa0e6" } },
  { id: "firefly-glass", name: "Firefly glass", line: "A little light caught on a summer night.", rarity: "rare", how: "world", hint: "Found now and then when you favorite a verse.", art: { shape: "glass", a: "#c9b81a", b: "#fff8a0" } },
  { id: "dew-pearl", name: "Morning dew pearl", line: "Gone by noon, but this one stayed.", rarity: "legendary", how: "world", hint: "Found now and then when you favorite a verse.", art: { shape: "pearl", a: "#e8e1d3", b: "#ffffff" } },
  // secrets
  { id: "dawn-bead", name: "Dawn bead", line: "Read while the sky was still turning gold.", rarity: "rare", how: "secret", hint: "A secret. Some hours are quieter than others.", art: { shape: "sunrise", a: "#e58fa3", b: "#ffd36b" } },
  { id: "threefold-cord", name: "Threefold cord", line: "One chapter, three tongues, one cord.", rarity: "rare", how: "secret", hint: "A secret. Try reading one chapter more than one way.", art: { shape: "rings", a: "#b3364a", b: "#5f8fc4" } },
  { id: "lab-key", name: "Lab key", line: "For the door nobody guesses.", rarity: "legendary", how: "secret", hint: "A secret.", art: { shape: "key", a: "#7a520c", b: "#f1c94f" } },
];
export const findOf = (id: string) => FINDS.find((f) => f.id === id);

/* ---------------- storage ---------------- */

/** `found`: find id -> when; `day`: the last day a world drop was found (synced, so it's one a day across devices); `tri`: languages per chapter (this device only). */
type Store = { v: 1; found: Record<string, number>; day?: string; tri?: Record<string, string[]> };
/** Find ids, known or not: a find this version doesn't know (added later, synced in) is kept, never dropped. */
const FIND_ID = /^[a-z0-9-]{1,40}$/;
const fresh = (): Store => ({ v: 1, found: {} });
function clean(x: unknown): Store {
  if (!x || typeof x !== "object") return fresh();
  const s = x as Record<string, unknown>;
  const found: Record<string, number> = {};
  if (s.found && typeof s.found === "object")
    for (const [k, v] of Object.entries(s.found as Record<string, unknown>)) if (FIND_ID.test(k) && typeof v === "number" && isFinite(v)) found[k] = v;
  const tri: Record<string, string[]> = {};
  if (s.tri && typeof s.tri === "object")
    for (const [k, v] of Object.entries(s.tri as Record<string, unknown>).slice(-40)) if (Array.isArray(v)) tri[k] = v.filter((l): l is string => typeof l === "string").slice(0, 8);
  return { v: 1, found, ...(typeof s.day === "string" ? { day: s.day } : {}), tri };
}
export function readFinds(): Store {
  try {
    return clean(JSON.parse(localStorage.getItem(FINDS_KEY) ?? "null"));
  } catch {
    return fresh();
  }
}
function write(s: Store, local = true) {
  try {
    localStorage.setItem(FINDS_KEY, JSON.stringify(s));
  } catch {
    /* private mode: not kept */
  }
  if (local) touch("finds");
  if (typeof window !== "undefined") window.dispatchEvent(new Event(FINDS_EVENT));
}

/** Keep these finds (those not already kept); returns the new ones and tells the watcher. */
export function grant(ids: string[], patch?: Partial<Store>): string[] {
  const s = { ...readFinds(), ...(patch ?? {}) };
  const now = Date.now();
  const added = ids.filter((id) => findOf(id) && !s.found[id]);
  if (!added.length && !patch) return [];
  for (const id of added) s.found[id] = now;
  write(s);
  if (added.length && typeof window !== "undefined") window.dispatchEvent(new CustomEvent(FOUND_EVENT, { detail: added }));
  return added;
}

/* ---------------- how finds are found ---------------- */

/** FNV-1a: the same verse on the same day always rolls the same. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Milestones the stats now reach. */
export const checkMilestones = (s: Stats) => grant(FINDS.filter((f) => f.how === "milestone" && f.test && f.test(s)).map((f) => f.id));

/** A verse favorited while reading: about 1 in 15, at most one find a day, never re-rolled for the same verse and day. */
export function rollWorldDrop(verseKey: string, day: string): string | null {
  const s = readFinds();
  if (s.day === day) return null;
  if (hash(`${verseKey}|${day}`) % 15 !== 0) return null;
  const pool = FINDS.filter((f) => f.how === "world" && !s.found[f.id]);
  if (!pool.length) return null;
  const total = pool.reduce((n, f) => n + RARITY[f.rarity].weight, 0);
  let pick = ((hash(`${day}|${verseKey}|pick`) % 10000) / 10000) * total;
  let got = pool[pool.length - 1];
  for (const f of pool) {
    pick -= RARITY[f.rarity].weight;
    if (pick < 0) {
      got = f;
      break;
    }
  }
  return grant([got.id], { day })[0] ?? null;
}

/** A chapter read in these languages (adds to what this chapter has seen; 3 or more finds the Threefold cord). */
export function noteLanguages(chapter: string, langs: string[]) {
  const s = readFinds();
  if (s.found["threefold-cord"]) return;
  const tri = { ...(s.tri ?? {}) };
  const had = tri[chapter] ?? [];
  const all = [...had];
  for (const l of langs) if (all.indexOf(l) < 0) all.push(l);
  if (all.length === had.length) return;
  tri[chapter] = all;
  const keys = Object.keys(tri);
  for (const k of keys.slice(0, Math.max(0, keys.length - 40))) delete tri[k];
  if (all.length >= 3) grant(["threefold-cord"], { tri });
  else write({ ...s, tri }, false); // (languages alone aren't synced: no sync stamp)
}

/* ---------------- sync (sync.ts writes the key itself; this is the same shape) ---------------- */

/** Finds kept on this device that this version knows how to draw. */
export const knownFound = (found: Record<string, number>) => FINDS.filter((f) => !!found[f.id]).length;

/** The kept finds, live on the page. */
function subscribe(f: () => void) {
  window.addEventListener(FINDS_EVENT, f);
  window.addEventListener("storage", f);
  return () => {
    window.removeEventListener(FINDS_EVENT, f);
    window.removeEventListener("storage", f);
  };
}
const snapshot = () => {
  try {
    return localStorage.getItem(FINDS_KEY) ?? "";
  } catch {
    return "";
  }
};
export function useFinds(): Record<string, number> {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  return useMemo(() => {
    try {
      return clean(JSON.parse(raw || "null")).found;
    } catch {
      return {};
    }
  }, [raw]);
}
