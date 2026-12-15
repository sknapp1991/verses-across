"use client";
/**
 * The phone's docked sheets (Related verses, Original words, Commentary) each rest in one of two places: PEEK (just the
 * title bar, low) or OPEN (the full panel). One module-level store, a snap per sheet id, so a panel can be asked to open
 * outright (the verse menu) or drop to its bar (a jump to another verse) from outside React. The sheet itself and its
 * drag logic: components/snap-sheet.tsx.
 */
import { useSyncExternalStore } from "react";

export type Snap = "peek" | "open";
const state = new Map<string, Snap>();
const subs = new Set<() => void>();
const sub = (l: () => void) => {
  subs.add(l);
  return () => void subs.delete(l);
};
export const getSnap = (id: string): Snap => state.get(id) ?? "peek";
export function setSnap(id: string, next: Snap) {
  if (getSnap(id) === next) return;
  state.set(id, next);
  subs.forEach((l) => l());
}
export const useSnap = (id: string) => useSyncExternalStore(sub, () => getSnap(id), () => "peek" as Snap);
