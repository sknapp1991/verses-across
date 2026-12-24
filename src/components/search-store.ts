"use client";
/**
 * The search panel's state that survives closing it (query, versions, switches) and openSearch(): a module of its
 * own, so the reader, the top bar and Word study can open search without loading the panel itself, which the app
 * shell loads only when it opens (src/components/app-shell.tsx, next/dynamic; Dec 3).
 */
import { useSyncExternalStore } from "react";
import { closePanel, openPanel } from "@/lib/ui-store";

export type UiState = {
  query: string;
  versions: string[] | null;
  nonce: number;
  /** Look up English words' equivalents in the other languages. */
  crossLanguage: boolean;
  /** Show every chosen version's text under each result (not only the ones that matched). */
  allVersions: boolean;
  /** Equivalents the user switched off ("version:word"). */
  exclude: string[];
  /** On a Library book: search every book in the Library (by chapter) instead of this one. */
  allBooks: boolean;
  /** On the scriptures: search every text at once (one version of each, English where there is one, or in the query's script: everywhereVersions). Hub 27f7e4e6. */
  everywhere: boolean;
  /** All texts: only these traditions' results (empty = every tradition). Dec 23. */
  traditions: string[];
};
let ui: UiState = { query: "", versions: null, nonce: 0, crossLanguage: true, allVersions: true, exclude: [], allBooks: false, everywhere: false, traditions: [] };
const subs = new Set<() => void>();
/** True when "All texts" was switched on only because search was opened from Home, so a chapter can put it back. */
let everywhereFromHome = false;
export const setUi = (patch: Partial<UiState>) => {
  if ("everywhere" in patch) everywhereFromHome = false; // the reader chose it (openSearch re-marks its own)
  ui = { ...ui, ...patch };
  subs.forEach((l) => l());
};
const SERVER_UI: UiState = { query: "", versions: null, nonce: 0, crossLanguage: true, allVersions: true, exclude: [], allBooks: false, everywhere: false, traditions: [] };

export function useSearchUi() {
  return useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    () => ui,
    () => SERVER_UI,
  );
}

const onHomePath = () => typeof window !== "undefined" && ["/", "/read", "/read/"].includes(window.location.pathname);

/** Open the panel, optionally with a query and the versions to search in (e.g. from a double-clicked word). */
export function openSearch(query?: string, versions?: string[]) {
  const scope = query === undefined && !versions ? homeScope() : null;
  setUi({
    ...(query !== undefined ? { query } : {}),
    ...(versions ? { versions } : {}),
    // a word double-clicked (or sent from Word study) is searched in this book
    ...(query !== undefined || versions ? { allBooks: false, everywhere: false } : {}),
    // from Home there is no text to search "in", so it opens on All texts; from a chapter it stays This text
    // (UX study, Dec 15). A choice the reader made themselves is left alone.
    ...(scope ?? {}),
    nonce: ui.nonce + 1,
  });
  if (scope?.everywhere) everywhereFromHome = true;
  openPanel("search");
}
function homeScope(): Partial<UiState> {
  if (onHomePath()) {
    return ui.everywhere ? {} : { everywhere: true };
  }
  return everywhereFromHome && ui.everywhere ? { everywhere: false } : {};
}
export const closeSearch = () => closePanel("search");
