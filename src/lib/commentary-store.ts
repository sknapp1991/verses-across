"use client";
/**
 * Which verse the Commentary panel shows (src/components/commentary-panel.tsx, loaded only when it opens). Kept apart
 * from the panel so the verse menu can open it without pulling the panel's code into the page.
 */
import { useSyncExternalStore } from "react";
import { openPanel } from "./ui-store";

export type CommentaryRef = { work: string; book: string; chapter: number; verse: string };

let current: CommentaryRef | null = null;
const subs = new Set<() => void>();

/** Show what the commentators say on this verse (and open the panel). */
export function showCommentary(r: CommentaryRef) {
  current = r;
  subs.forEach((l) => l());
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
