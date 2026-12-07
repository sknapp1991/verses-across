/**
 * The desktop row's widths (pure; app-shell.tsx and the helper's dock, ai-dock.ts, hub c86e65d7): the Library list,
 * the reading, the side panels' Dock and the helper docked at the right. Kept in one place so the helper's width is
 * worked out from the room the others actually leave, and the reading never gets squeezed to nothing.
 */

/** Wide enough to dock the helper beside the reading (narrower: it floats, and the dock button is hidden). */
export const AI_DOCK_QUERY = "(min-width: 1024px) and (min-height: 501px)";
export const AI_DOCK_W = 400;
export const AI_DOCK_MIN_W = 300;
/** The reading column keeps at least this much (22rem). */
export const READING_MIN_W = 352;
/** The Library list (app-shell.tsx: w-72, lg:w-80; the helper docks only from 1024 px, so lg's 320). */
export const LIST_W = 320;
/** Under this width, any side panel (or the docked helper) folds the Library list away. */
export const LIST_ROOMY_W = 1100;
/** Under this width, the docked helper and a side panel together fold the list away. */
export const LIST_BOTH_W = 1500;
/** Side by side: three columns from here. */
export const HUGE_W = 1800;
const DEFAULT_PANEL_W = 384;

/** The side panels' Dock's width (app-shell.tsx Dock): `count` panels open, `split` side by side, `each` the setting. */
export function sideDockWidth({ count, split, each, vw }: { count: number; split: boolean; each: number | null; vw: number }): number {
  if (count <= 0) return 0;
  const w = each ?? DEFAULT_PANEL_W;
  const cols = split && count > 1 ? Math.min(count, vw >= HUGE_W ? 3 : 2) : 1;
  return cols > 1 ? Math.min(w * cols, Math.max(vw * 0.5, vw - 704)) : Math.min(w, vw * 0.6);
}

/** The Library list folds into the ☰ drawer (desktop): a side panel or the docked helper on a narrower screen, or both. */
export function listFolds({ vw, sidePanel, aiDocked }: { vw: number; sidePanel: boolean; aiDocked: boolean }): boolean {
  return (vw < LIST_ROOMY_W && (sidePanel || aiDocked)) || (aiDocked && sidePanel && vw < LIST_BOTH_W);
}

/**
 * The most the docked helper may take: 45% of the screen (at most 640 px), and never so much that the reading gets
 * under READING_MIN_W beside the Library list (if it stays) and the side panels. Under AI_DOCK_MIN_W: it can't dock.
 * `list: false`: a page with no Library list (the Study lab pages, lab-page.tsx).
 */
export function aiDockMax({ vw, sideW, sidePanel, list = true }: { vw: number; sideW: number; sidePanel: boolean; list?: boolean }): number {
  const listW = !list || listFolds({ vw, sidePanel, aiDocked: true }) ? 0 : LIST_W;
  return Math.floor(Math.min(640, vw * 0.45, vw - listW - sideW - READING_MIN_W));
}

/** The docked width: the saved one (or the default), kept between the minimum and `max`. */
export const clampDockW = (w: number | null, max: number) => Math.round(Math.max(AI_DOCK_MIN_W, Math.min(w ?? AI_DOCK_W, max)));
