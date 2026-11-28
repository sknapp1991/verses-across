"use client";
/**
 * Two sites from one codebase (src/lib/site.ts, Skylar, Nov 10): until then the **Scriptures** and the **Library**
 * were two sides of one app with a switch; now Verses Across is the Scriptures and Library Across is the Library.
 * The helpers keep their names (sidebar, search, themes, cross references use them): the side shown is always this
 * site's, and choosing the other side goes to the other site, taking the reader's saved data along.
 *
 * (The one-time pop-up about the split, and its schedule, were removed Nov 28: the home page card and the left
 * list's footer line point to the sister site instead.)
 */
import { useSyncExternalStore } from "react";
import { catalog, sideOfWork } from "./catalog";
import { LIBRARY_SHELVES, ORIGINS, SITE_NAMES, SITE_SIDE, type Side } from "./site";
import { forwardTo } from "@/components/domain-move";

export type { Side };
export { LIBRARY_SHELVES, sideOfWork };
export const shelvesOf = (side: Side) => catalog.religions.filter((r) => LIBRARY_SHELVES.has(r.id) === (side === "library"));
export const SIDE_NAME: Record<Side, string> = SITE_NAMES;

/** Called by the reader with the work on screen (kept for the reader; the side no longer changes within a site). */
export function setPageWork(work: string) {
  void work;
}
/** The other side lives on the other site: go there (same path when it's a page both have), with the saved data. */
export function chooseSide(side: Side, path = "/", newTab = false) {
  if (side === SITE_SIDE) return;
  forwardTo(ORIGINS[side], path, newTab);
}
const noop = () => () => {};
export function useSide(): Side {
  return useSyncExternalStore(noop, () => SITE_SIDE, () => SITE_SIDE);
}
