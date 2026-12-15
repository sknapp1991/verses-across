"use client";
/**
 * "← Back to John 3:16": after a jump from a related verse, one small chip to get back (UX study, Dec 15). Set when the
 * link is tapped; the reader (components/back-chip.tsx) shows it once the destination chapter is on screen, and it goes
 * on use, on ×, or on any further move to another chapter. In-memory only: a reload starts clean.
 */
import { useSyncExternalStore } from "react";

export type BackOrigin = { label: string; dest: string; arrived: boolean };
let current: BackOrigin | null = null;
const subs = new Set<() => void>();
const emit = (next: BackOrigin | null) => {
  current = next;
  subs.forEach((l) => l());
};

/** `dest` is the chapter being jumped to, as "work/book/chapter" (the reader's own key). */
export const setBackChip = (label: string, dest: string) => emit({ label, dest, arrived: false });
export const clearBackChip = () => current && emit(null);
export const markBackChipArrived = () => current && !current.arrived && emit({ ...current, arrived: true });
export const useBackChip = () =>
  useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    () => current,
    () => null,
  );
