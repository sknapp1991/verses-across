"use client";
/**
 * Which verse the Commentary panel shows (src/components/commentary-panel.tsx, loaded only when it opens). Kept apart
 * from the panel so the verse menu can open it without pulling the panel's code into the page.
 */
import { useSyncExternalStore } from "react";
import { openPanel } from "./ui-store";
import { setSnap } from "./snap-sheet";

export type CommentaryRef = { work: string; book: string; chapter: number; verse: string };

let current: CommentaryRef | null = null;
const subs = new Set<() => void>();

/** Show what the commentators say on this verse (and open the panel). */
export function showCommentary(r: CommentaryRef) {
  current = r;
  subs.forEach((l) => l());
  setSnap("commentary", "open"); // (phone: asked for outright, so the sheet starts open)
  openPanel("commentary");
}

export const useCommentaryRef = () =>
  useSyncExternalStore(
    (l) => {
      subs.add(l);
      return () => subs.delete(l);
    },
    () => current,
    () => null,
  );
