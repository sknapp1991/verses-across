"use client";
/**
 * Simple / Advanced (my brother, Nov 28). Advanced is the default: everything as it was. Simple keeps the reader with
 * one version, the verse of the day, search, highlights and notes, read aloud, reading plans, articles and the home
 * page basics, and hides the study tools: compare columns, the full version picker, interlinear, Strong's and Words
 * mode, the Study lab, badges, levels and Progress, study groups, the open-books tab bar and the tour's advanced steps.
 *
 * Switching only hides things: highlights, notes, groups, plans, badges and the saved versions all stay as they are,
 * and switching back shows everything again.
 *
 * Where it lives: the `uiMode` setting (settings.ts: this device's localStorage; per device, not synced).
 * Before the first paint the theme script (theme-script.ts) sets html[data-mode="simple"]; useModeSync keeps it
 * current after that. Things on the page from the start (the top bar, the home tiles) carry the class `adv-only`,
 * which globals.css hides in Simple mode, so nothing jumps on load (the reader's extra columns and version names too).
 * Everything else asks useMode(), which is Advanced on the server and on the hydration render, so it never disagrees
 * with the server's HTML; the CSS has already hidden what Simple hides by then.
 *
 * Versions: Simple never shortens the saved list (lib/mode-versions.ts; use-reader-state.ts).
 */
import { getSettings, updateSettings, useSettings, WIDE_QUERY, type UiMode } from "./settings";
import { useEffect, useRef } from "react";
import { DEFAULT_VERSIONS, parseVersionParam, setLinkVersions, sortVersions } from "./catalog";
import { closePanel, getUi, toast, type PanelId } from "./ui-store";
import { dropSimpleAddress, simpleLinkVersions } from "./mode-versions";

// Simple mode's chapter links: no ?v= when the one version shown is the first of the full list (catalog.ts readHref).
if (typeof window !== "undefined")
  setLinkVersions((work, versions) => {
    if (!isSimple()) return versions;
    const saved = parseVersionParam(work, getSettings().versions[work]?.join(","));
    const first = saved.length ? saved[0] : sortVersions(DEFAULT_VERSIONS[work] ?? [])[0];
    return simpleLinkVersions(versions, first);
  });

export type { UiMode };

/** The side panels Simple mode doesn't show (Progress, Study groups, Interlinear; openPanel in ui-store.ts ignores them too). */
export const SIMPLE_HIDDEN_PANELS: PanelId[] = ["progress", "groups", "interlinear"];

/** The class for anything shown only in Advanced mode (hidden by CSS before the first paint). */
export const ADV = "adv-only";

export function useMode(): { mode: UiMode; simple: boolean } {
  const { uiMode } = useSettings();
  const simple = uiMode === "simple";
  return { mode: simple ? "simple" : "advanced", simple };
}

/** Read outside React (handlers, effects). */
export const isSimple = () => getSettings().uiMode === "simple";

const HINT_KEY = "va-simple-hint:v1";

export function setMode(mode: UiMode) {
  if (getSettings().uiMode === mode) return;
  updateSettings({ uiMode: mode });
  applyModeAttr(mode);
  if (mode === "simple") {
    closeHiddenPanels();
    let seen = false;
    try {
      seen = localStorage.getItem(HINT_KEY) === "1";
      localStorage.setItem(HINT_KEY, "1");
    } catch {
      /* private mode: say it each time */
    }
    if (!seen) {
      const wide = typeof window !== "undefined" && window.matchMedia(WIDE_QUERY).matches;
      toast(`Simple mode hides study tools. Switch back any time in ${wide ? "Display options (the sliders button at the top)" : "More (⋯ at the top)"}.`, 7000);
    }
  } else {
    restoreVersionsInAddress();
  }
}

function applyModeAttr(mode: UiMode) {
  if (typeof document === "undefined") return;
  if (mode === "simple") document.documentElement.setAttribute("data-mode", "simple");
  else document.documentElement.removeAttribute("data-mode");
}

function closeHiddenPanels() {
  const { tabs } = getUi();
  for (const p of SIMPLE_HIDDEN_PANELS) if (tabs.includes(p)) closePanel(p);
}

/**
 * Simple mode's links carry the one version shown (?v=kjv). Back in Advanced, a chapter opened that way would show
 * only that version, so the address drops a single version when more are saved (the saved ones show).
 */
function restoreVersionsInAddress() {
  if (typeof window === "undefined") return;
  const m = /^\/read\/([^/]+)\//.exec(window.location.pathname);
  if (!m) return;
  const params = new URLSearchParams(window.location.search);
  const v = params.get("v");
  if (!dropSimpleAddress(v, getSettings().versions[m[1]])) return;
  params.delete("v");
  const q = params.toString();
  // (the Next router follows the native history API: useSearchParams updates; node_modules/next/dist/docs/01-app/
  // 01-getting-started/04-linking-and-navigating.md, "window.history.replaceState")
  window.history.replaceState(null, "", `${window.location.pathname}${q ? `?${q}` : ""}${window.location.hash}`);
}

/** In the app shell: keeps html[data-mode] in step with the setting (a sync from another device, another tab). */
export function useModeSync() {
  const { mode } = useMode();
  const was = useRef<UiMode | null>(null);
  useEffect(() => {
    applyModeAttr(mode);
    if (mode === "simple") closeHiddenPanels();
    // Simple → Advanced however it happened (here, or another tab through the storage event): drop Simple's ?v=.
    // Not on load: a shared single-version link opened in Advanced keeps its version.
    if (mode === "advanced" && was.current === "simple") restoreVersionsInAddress();
    was.current = mode;
  }, [mode]);
}
