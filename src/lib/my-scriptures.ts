/**
 * "My scriptures" and the labelled menu (Simple mode refinement, phase 2, Skylar Dec 1: "It can feel cluttered
 * sometimes if I'm only wanting to study Christianity"). Plain functions and data: no React, no storage, no catalog,
 * so scripts/test-simple-mode.mts can check them. The setting is `myScriptures` in settings.ts (religion ids from
 * data/catalog.json; empty = everything, the default), synced with the other synced settings.
 *
 * What a choice does (Verses Across only; Library Across hides My scriptures, see components/my-scriptures.tsx):
 *  - the menu's Scriptures list shows the chosen traditions (plus the one being read, so the reader is never lost),
 *    with a quiet "Show all scriptures" row at the end;
 *  - Home's Explore row shows the chosen traditions;
 *  - the verse of the day comes from the chosen traditions when the list has any of theirs;
 *  - a theme page lists the chosen traditions first, and search puts their results first (it still finds everything).
 */

/** A choice as saved: known-looking ids only, each once, at most 40. Anything else is "everything" ([]). */
export function cleanChoice(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((x): x is string => typeof x === "string" && /^[a-z0-9-]{1,40}$/.test(x)))].slice(0, 40);
}

/** Tap a chip: add it, or take it away. */
export const toggleChoice = (chosen: readonly string[], id: string): string[] => (chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]);

/** A choice that names none of the traditions on offer counts as everything (an old id, another site's). */
export const effectiveChoice = (chosen: readonly string[], all: readonly string[]): string[] => chosen.filter((id) => all.includes(id));

/**
 * The menu's traditions, in the catalog's order: every one with no choice (or with "Show all"); else the chosen ones
 * and the one being read (`current`), so the chapter on screen always has its place in the list.
 */
export function visibleTraditions(all: readonly string[], chosen: readonly string[], current: string | null = null, showAll = false): string[] {
  const mine = effectiveChoice(chosen, all);
  if (showAll || !mine.length) return [...all];
  return all.filter((id) => mine.includes(id) || id === current);
}
/** How many traditions "Show all scriptures" would add. */
export const hiddenCount = (all: readonly string[], chosen: readonly string[], current: string | null = null) =>
  all.length - visibleTraditions(all, chosen, current).length;

/**
 * Chosen traditions first, the rest after, each part in its own order (a stable sort). `idsOf` gives an item's
 * tradition(s): an item counts as chosen when any of them is.
 */
export function chosenFirst<T>(items: readonly T[], chosen: readonly string[], idsOf: (t: T) => string | readonly string[]): T[] {
  if (!chosen.length) return [...items];
  const isMine = (t: T) => {
    const ids = idsOf(t);
    return typeof ids === "string" ? chosen.includes(ids) : ids.some((x) => chosen.includes(x));
  };
  return [...items.filter(isMine), ...items.filter((t) => !isMine(t))];
}

/**
 * Whether a work is in the chosen traditions (`religionsOf`: the traditions a work is shelved under; 1 Enoch is on
 * two). No choice: every work. A work on no scripture shelf (a Library book) never is.
 */
export function workAllowed(work: string, chosen: readonly string[], religionsOf: (work: string) => readonly string[]): boolean {
  if (!chosen.length) return true;
  return religionsOf(work).some((r) => chosen.includes(r));
}

/**
 * The verse of the day from a list (lib/daily.ts LIST), by day number: from the chosen traditions' entries when the
 * list has any, else from the whole list (a choice like Sikhism alone, with nothing of its own in the list yet).
 * The same day gives the same verse to everyone with the same choice.
 */
export function dailyFrom<T extends { work: string }>(list: readonly T[], day: number, chosen: readonly string[], religionsOf: (work: string) => readonly string[]): T {
  const mine = chosen.length ? list.filter((d) => workAllowed(d.work, chosen, religionsOf)) : [];
  const pool = mine.length ? mine : list;
  return pool[((day % pool.length) + pool.length) % pool.length];
}

/** "Showing: All scriptures", "Showing: Christianity", "Christianity and Judaism", "Christianity +2". */
export function showingLabel(chosen: readonly string[], nameOf: (id: string) => string | undefined, everything = "All scriptures"): string {
  const names = chosen.map(nameOf).filter((n): n is string => !!n);
  if (!names.length) return everything;
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names[0]} +${names.length - 1}`;
}

/**
 * Home's Explore row: the curated four with no choice; else the chosen traditions, the curated tile where there is
 * one and `fallback` (a tradition's first book) for the rest, at most `max`, in the catalog's order (`all`).
 */
export function exploreList<T extends { trad: string }>(chosen: readonly string[], curated: readonly T[], all: readonly string[], fallback: (trad: string) => T | null, max = 4): T[] {
  const mine = effectiveChoice(chosen, all);
  if (!mine.length) return curated.slice(0, max);
  const out: T[] = [];
  for (const id of all) {
    if (!mine.includes(id)) continue;
    const t = curated.find((c) => c.trad === id) ?? fallback(id);
    if (t) out.push(t);
    if (out.length >= max) break;
  }
  return out.length ? out : curated.slice(0, max);
}

/* ---------- the one-time card on Home ---------- */

/**
 * The one-time "Which scriptures do you read?" card on Home, for new readers: due on a first visit (nothing saved
 * yet); saved settings from before the card existed (no flag) are a returning reader, who isn't asked (the menu's
 * "Showing: … · Edit" and Settings have it). Once answered, skipped or edited anywhere: never again.
 */
export function scripturesCardDue(saved: { scripturesAsked?: unknown } | null): boolean {
  if (!saved) return true;
  return saved.scripturesAsked === false;
}

/**
 * Which of Home's one-time notes shows now, one at a time and never a pop-up: the scriptures card first (Simple, on
 * Verses Across, while due), then Simple mode's heads-up note, but not in the same Home visit as the card (answering
 * the card doesn't bring up another note in its place). Advanced shows neither.
 */
export function homeNote(o: { simple: boolean; library: boolean; scripturesDue: boolean; headsUpDone: boolean; cardShownThisVisit: boolean }): "scriptures" | "headsup" | null {
  if (!o.simple) return null;
  if (o.scripturesDue && !o.library) return "scriptures";
  if (o.cardShownThisVisit) return null;
  return o.headsUpDone ? null : "headsup";
}

/* ---------- the accordion library ---------- */

/**
 * The menu's open/closed state after tapping a tradition (`toggled`: what the reader opened or closed, by id; ids
 * not in it follow their default, `isOpen`). With `accordion` (Simple mode, or Advanced's "Keep one tradition open"),
 * opening one closes every other tradition; closing one, or anything below the top level, touches nothing else.
 */
export function accordionNext(toggled: Readonly<Record<string, boolean>>, id: string, isOpen: (id: string) => boolean, topIds: readonly string[], accordion: boolean): Record<string, boolean> {
  const opening = !isOpen(id);
  const next: Record<string, boolean> = { ...toggled, [id]: opening };
  if (accordion && opening && topIds.includes(id)) for (const t of topIds) if (t !== id) next[t] = false;
  return next;
}

/* ---------- the menu rows ---------- */

export type MenuRow = "home" | "study" | "plans" | "group" | "settings" | "more";
/** The labelled rows at the top of the menu (both modes): "My group" only for a reader in a group. */
export const menuRows = (inGroup: boolean): MenuRow[] => ["home", "study", "plans", ...(inGroup ? (["group"] as const) : []), "settings", "more"];

/* ---------- the Settings screen ---------- */

export type SettingsSection = "reading" | "display" | "mode" | "scriptures" | "notifications" | "privacy" | "offline" | "versions" | "about";
/**
 * The Settings screen's sections, in order. Simple: Reading, Mode, My scriptures, Privacy, About & help (which then
 * also holds Install and Offline downloads, so Simple loses nothing). Advanced adds Layout & display, Versions &
 * languages and Offline & install. Library Across has no My scriptures.
 */
export function settingsSections(simple: boolean, library: boolean): SettingsSection[] {
  const all: SettingsSection[] = simple ? ["reading", "mode", "scriptures", "notifications", "privacy", "about"] : ["reading", "display", "versions", "mode", "scriptures", "notifications", "privacy", "offline", "about"];
  // (Notifications: the daily verse, Dec 14; Verses Across only)
  return library ? all.filter((s) => s !== "scriptures" && s !== "notifications") : all;
}

/* ---------- a day's dot filling in (Android haptics) ---------- */

/**
 * A tiny buzz (navigator.vibrate, Android; iPhones have no web vibration) when today's dot fills in: only when it was
 * seen empty first in this visit (not on load, when it is already filled), and once a day (`lastBuzz`, the day key).
 */
export const shouldBuzz = (wasFilled: boolean | null, nowFilled: boolean, lastBuzz: string | null, today: string) =>
  wasFilled === false && nowFilled && lastBuzz !== today;
