/**
 * My Study's "this site only / Everything" switch (my brother, hub 3398dc66): saved items are shared by both sites
 * (sync and the move between domains carry them along), so on Library Across My Study also listed every Verses Across
 * verse, and the other way round. By default each site now shows its own items; "Everything" shows both, and the
 * other site's items still link to that site (readHref → ORIGINS).
 *
 * The choice is remembered on this device only (localStorage, not synced).
 */
import { useSyncExternalStore } from "react";
import { SCRIPTURE_WORK_IDS, sideOfWork } from "./catalog";
import { SITE_SIDE, type Side } from "./site";

export type StudyScope = "site" | "all";
export const SCOPE_KEY = "va-study-scope:v1"; // localStorage: StudyScope (this device)

const SCRIPTURE_WORKS = new Set(SCRIPTURE_WORK_IDS);

/**
 * A saved item's site, by its work: a book on a Library shelf is Library Across's (Paine's Age of Reason too, as
 * sideOfWork says), a work on the other shelves is Verses Across'. A work in neither list (renamed, removed, not yet
 * in the catalog) can't be decided and counts as both.
 */
export function itemSide(work: string): Side | "both" {
  if (sideOfWork(work) === "library") return "library";
  return SCRIPTURE_WORKS.has(work) ? "scriptures" : "both";
}

/** Whether an item shows under a scope on a site (side defaults to this build's). */
export function inScope(work: string, scope: StudyScope, side: Side = SITE_SIDE): boolean {
  if (scope === "all") return true;
  const s = itemSide(work);
  return s === "both" || s === side;
}

/** Whether an item belongs only to the other site (what "this site only" hides). */
export const fromOtherSite = (work: string, side: Side = SITE_SIDE) => !inScope(work, "site", side);

const listeners = new Set<() => void>();
function read(): StudyScope {
  try {
    return localStorage.getItem(SCOPE_KEY) === "all" ? "all" : "site";
  } catch {
    return "site";
  }
}
export function setStudyScope(scope: StudyScope) {
  try {
    localStorage.setItem(SCOPE_KEY, scope);
  } catch {
    /* private mode: it still changes for this visit below */
  }
  current = scope;
  listeners.forEach((l) => l());
}
let current: StudyScope | null = null;
const snapshot = () => (current ??= read());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export function useStudyScope(): StudyScope {
  return useSyncExternalStore(subscribe, snapshot, () => "site");
}
