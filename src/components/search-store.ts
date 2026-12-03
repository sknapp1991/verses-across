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
  /** On the scriptures: search every text at once (one version of each, English where there is one). Hub 27f7e4e6. */
  everywhere: boolean;
};
let ui: UiState = { query: "", versions: null, nonce: 0, crossLanguage: true, allVersions: true, exclude: [], allBooks: false, everywhere: false };
const subs = new Set<() => void>();
export const setUi = (patch: Partial<UiState>) => {
  ui = { ...ui, ...patch };
  subs.forEach((l) => l());
};
const SERVER_UI: UiState = { query: "", versions: null, nonce: 0, crossLanguage: true, allVersions: true, exclude: [], allBooks: false, everywhere: false };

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

/** Open the panel, optionally with a query and the versions to search in (e.g. from a double-clicked word). */
export function openSearch(query?: string, versions?: string[]) {
  setUi({
    ...(query !== undefined ? { query } : {}),
    ...(versions ? { versions } : {}),
    // a word double-clicked (or sent from Word study) is searched in this book
    ...(query !== undefined || versions ? { allBooks: false, everywhere: false } : {}),
    nonce: ui.nonce + 1,
  });
  openPanel("search");
}
export const closeSearch = () => closePanel("search");
