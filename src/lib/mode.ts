"use client";
/**
 * Simple / Advanced (my brother, Nov 28). Advanced is everything as it was. A first visit starts in Simple on a phone and
 * in Advanced on a computer or tablet (Dec 1; simple-home.ts deviceMode); a saved mode is kept. Simple keeps the reader with
 * one version, the verse of the day, search, highlights and notes, read aloud, reading plans, articles and the home
 * page basics, and hides the study tools: compare columns, the full version picker, interlinear, Words mode (and the
 * Strong's numbers, unless the reader switches them on in the Aa Text panel; their column-header "#" stays hidden), the Study lab, badges, levels and Progress, study groups, the open-books tab bar and the tour's advanced steps.
 * A reader in a family group keeps it in Simple (Dec 1): joining never switches modes, and the Study groups panel, a
 * "My group" row in the menu and a group card on Home show only while the reader is in at least one group.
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
import { useEffect, useLayoutEffect, useRef } from "react";
import { bareLinkVersions, DEFAULT_VERSIONS, parseVersionParam, plainLinkVersions, setLinkVersions, sortVersions } from "./catalog";
import { closePanel, getUi, hiddenNow, toast } from "./ui-store";
import { dropSimpleAddress, simpleLinkVersions } from "./mode-versions";
import { simpleHides } from "./simple-home";
import { useGroups } from "./groups";

// Simple mode's chapter links: no ?v= when the one version shown is the first of the full list (catalog.ts readHref).
// Advanced: no ?v= when the link names exactly what the bare address shows (the saved versions, else the defaults), so
// nothing changes for the reader and the link is the chapter's main address (docs/seo-plan.md: ?v= copies).
// Until the page has hydrated, Advanced links follow the server's rule (the defaults, as useSettings' server snapshot
// gives), so the first client render matches the server's HTML; after it, the saved versions count
// (useLinkHydration, mounted once in the root layout: src/components/link-hydration.tsx).
let linksHydrated = false;
if (typeof window !== "undefined")
  setLinkVersions((work, versions) => {
    if (!isSimple() && !linksHydrated) return plainLinkVersions(work, versions);
    const saved = parseVersionParam(work, getSettings().versions[work]?.join(","));
    if (!isSimple()) return saved.length ? bareLinkVersions(versions, saved) : plainLinkVersions(work, versions);
    const first = saved.length ? saved[0] : sortVersions(DEFAULT_VERSIONS[work] ?? [])[0];
    return simpleLinkVersions(versions, first);
  });

/**
 * Marks the page hydrated for chapter links (above). A layout effect: it runs in the hydration commit, before the
 * passive effects where useSyncExternalStore swaps the server snapshot for the saved settings and re-renders, so that
 * re-render already makes its links with the saved versions.
 */
export function useLinkHydration() {
  useLayoutEffect(() => {
    linksHydrated = true;
  }, []);
}

export type { UiMode };

/**
 * Whether Simple mode hides a side panel now (Progress, Interlinear, and Study groups unless the reader is in a group;
 * simple-home.ts simpleHides is the one list, and openPanel in ui-store.ts uses it too). Always false in Advanced.
 */
export function useSimpleHides(): (panel: string) => boolean {
  const { simple } = useMode();
  const inGroup = useGroups().length > 0;
  return (panel) => simple && simpleHides(panel, inGroup);
}

/** The class for anything shown only in Advanced mode (hidden by CSS before the first paint). */
export const ADV = "adv-only";
/** The class for anything shown only in Simple mode (my brother, hub 652ff0a9: Advanced's top bar drops what the left menu has). */
export const SIMPLE = "simple-only";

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
  markHeadsUpDone(); // (the reader has picked a mode: Home's one-time note about Simple mode never shows)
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
      toast(`Simple mode hides study tools. Switch back anytime on Home, or in Settings${wide ? "" : " (the menu ☰)"}.`, 7000);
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
  for (const p of getUi().tabs) if (hiddenNow(p)) closePanel(p);
}

/**
 * Home's one-time note in Simple mode ("You're in Simple mode…", home-page.tsx), per browser: done once dismissed,
 * once shown on a Home visit that has ended, or once the reader switches modes.
 */
const HEADS_UP_KEY = "va-simple-headsup:v1";
export function headsUpDone() {
  try {
    return localStorage.getItem(HEADS_UP_KEY) === "1";
  } catch {
    return false; // (storage blocked: it shows, and the × hides it for this visit)
  }
}
export function markHeadsUpDone() {
  try {
    localStorage.setItem(HEADS_UP_KEY, "1");
  } catch {
    /* private mode */
  }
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
  const inGroup = useGroups().length > 0;
  const was = useRef<UiMode | null>(null);
  useEffect(() => {
    if (mode === "simple") closeHiddenPanels(); // (also when the last group is left)
  }, [mode, inGroup]);
  useEffect(() => {
    applyModeAttr(mode);
    // Simple → Advanced however it happened (here, or another tab through the storage event): drop Simple's ?v=.
    // Not on load: a shared single-version link opened in Advanced keeps its version.
    if (mode === "advanced" && was.current === "simple") restoreVersionsInAddress();
    was.current = mode;
  }, [mode]);
}
