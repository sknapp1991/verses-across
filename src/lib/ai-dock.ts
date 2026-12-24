"use client";
/**
 * The one rule for docking the helper at the right (hub c86e65d7), used by its window (ai-window.tsx: the button, the
 * frame and the width) and the app shell (app-shell.tsx: folding the Library list). It docks only on a desktop screen
 * (AI_DOCK_QUERY) with room for at least AI_DOCK_MIN_W beside the reading's minimum and any open side panel; with less,
 * the helper floats (and the dock button hides) while the reader's choice stays saved for when there's room again.
 */
import { useSyncExternalStore } from "react";
import { useAiDockShowing } from "./ai-chat";
import { DRAWER_W, useStudyDrawerShowing } from "./study-drawer";
import { AI_DOCK_MIN_W, AI_DOCK_QUERY, aiDockMax, sideDockWidth } from "./dock-layout";
import { useSimpleHides } from "./mode";
import { usePrivate } from "./privacy";
import { useMediaQuery, useSettings, WIDE_QUERY } from "./settings";
import { useUi } from "./ui-store";

function subscribeWidth(l: () => void) {
  window.addEventListener("resize", l);
  return () => window.removeEventListener("resize", l);
}
/** The window's width, right from the first client render (the server: a typical laptop). */
export function useViewportWidth(): number {
  return useSyncExternalStore(subscribeWidth, () => window.innerWidth, () => 1280);
}

export type AiDockLayout = {
  /** The helper can dock here now (desktop, and enough room): the dock button shows. */
  canDock: boolean;
  /** The most its docked width may be. */
  maxW: number;
  /** It is showing, docked (the app shell makes room for it). */
  dockedShowing: boolean;
};

/**
 * `scope`: "shell", the reader's row (the Library list and the side panels share it); "page", a Study lab page
 * (lab-page.tsx: just the tool and the helper; side panels left open in the reader don't count there).
 */
export function useAiDockLayout(scope: "shell" | "page" = "shell"): AiDockLayout {
  const wide = useMediaQuery(WIDE_QUERY, true);
  const dockWide = useMediaQuery(AI_DOCK_QUERY, false);
  const vw = useViewportWidth();
  const { tabs, split } = useUi();
  const { xrefMode, panelWidth } = useSettings();
  const hides = useSimpleHides();
  const showing = useAiDockShowing();
  const privateMode = usePrivate();
  const count = scope === "page" ? 0 : tabs.filter((t) => !hides(t)).length + (xrefMode ? 1 : 0);
  // (the reader's Study Lab drawer takes room too)
  const drawer = useStudyDrawerShowing() && scope === "shell";
  const sideW = sideDockWidth({ count, split, each: panelWidth ?? null, vw }) + (drawer ? DRAWER_W : 0);
  const maxW = aiDockMax({ vw, sideW, sidePanel: count > 0 || drawer, list: scope === "shell" });
  const canDock = wide && dockWide && maxW >= AI_DOCK_MIN_W;
  return { canDock, maxW, dockedShowing: canDock && showing && !privateMode };
}
