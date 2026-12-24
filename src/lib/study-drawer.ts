/**
 * The reader's Study Lab drawer (hub 70070689, "that study lab drawer could be fun. desktop first"): its small store.
 * Open or closed (remembered on this device) and the verse last tapped. Deliberately tiny and data-free: the reader,
 * the app shell and the helper's dock import it, and nothing is looked up until the drawer is on screen
 * (components/study-drawer.tsx loads study-drawer-body.tsx only then). Phones keep the verse menu for now.
 */
import { useSyncExternalStore } from "react";
import { SITE_SIDE } from "./site";
import { useMediaQuery } from "./settings";

/** `version`: the column that was tapped, passed on to the verse menu. */
export type DrawerVerse = { work: string; book: string; chapter: number; verse: string; version?: string };

/** Wide screens only (and not a phone held sideways). */
export const DRAWER_QUERY = "(min-width: 1024px) and (min-height: 501px)";
export const DRAWER_W = 320;
/** The toolbar's button: where focus goes back to when the drawer closes. */
export const DRAWER_TOGGLE_ID = "study-drawer-toggle";
const KEY = "va.studyDrawer";

type State = { open: boolean; mounted: boolean; verse: DrawerVerse | null };
const CLOSED: State = { open: false, mounted: false, verse: null };
let state: State | null = null;
const subs = new Set<() => void>();

function read(): State {
  if (!state) {
    let open = false;
    try {
      open = localStorage.getItem(KEY) === "1";
    } catch {
      /* private browsing: closed */
    }
    state = { ...CLOSED, open };
  }
  return state;
}
function set(part: Partial<State>) {
  state = { ...read(), ...part };
  subs.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  subs.add(l);
  return () => {
    subs.delete(l);
  };
};
// each hook returns one value, so only a change of that value re-renders (a verse tap doesn't touch the shell's row)
export const useStudyDrawerOpen = () => useSyncExternalStore(subscribe, () => read().open, () => false);
export const useStudyVerse = () => useSyncExternalStore(subscribe, () => read().verse, () => null);
const useDrawerUp = () => useSyncExternalStore(subscribe, () => read().open && read().mounted, () => false);

/** True only right after the reader opened it by hand: then (and not on page load) focus moves into the drawer. */
let focusWanted = false;
export function takeDrawerFocus() {
  const f = focusWanted;
  focusWanted = false;
  return f;
}
export function setStudyDrawer(open: boolean) {
  focusWanted = open;
  try {
    localStorage.setItem(KEY, open ? "1" : "0");
  } catch {
    /* not remembered */
  }
  set({ open });
}
export function selectStudyVerse(v: DrawerVerse) {
  const c = read().verse;
  if (c && c.work === v.work && c.book === v.book && c.chapter === v.chapter && c.verse === v.verse && c.version === v.version) return;
  set({ verse: { work: v.work, book: v.book, chapter: v.chapter, verse: v.verse, version: v.version } });
}
/** The reader is on screen (the drawer lives in it): only then does the drawer take room from the row. */
export const setDrawerMounted = (mounted: boolean) => set({ mounted });
export const hasStudyDrawer = SITE_SIDE === "scriptures";

/** Open, in a reader, on a wide screen: the drawer is showing. */
export function useStudyDrawerShowing(): boolean {
  const up = useDrawerUp();
  const wide = useMediaQuery(DRAWER_QUERY, false);
  return hasStudyDrawer && up && wide;
}
