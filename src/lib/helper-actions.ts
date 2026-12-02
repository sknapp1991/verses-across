"use client";
/**
 * The helper's actions, done in the browser (Skylar, Dec 2: "if they ask where something is, it can pull up the page
 * for them instead of telling them where to find it"). The Worker has already checked and resolved each one
 * (src/lib/helper/server-tools.ts): a chapter arrives as ids, a page as a whitelisted internal path. Each action is also
 * shown as a short line under the answer, tappable to do it again (src/components/ai-window.tsx).
 */
import { readHref } from "./catalog";
import { saveCustomPlan } from "./plans";
import { hiddenNow, openPanel, openSettings } from "./ui-store";
import { WIDE_QUERY } from "./settings";
import { safeInternalPath } from "./helper/paths";
import type { HelperAction, HighlightTarget } from "./helper/protocol";
// Search and the tour are loaded when used, not imported: tour.tsx → ai-chat.ts → this file → tour.tsx is a cycle that
// broke the production build ("Cannot access 'C' before initialization" while prerendering).

/** The app's router (set by the helper window, which has it); a full page load until then. */
let navigate: ((href: string) => void) | null = null;
export const setHelperNavigate = (f: ((href: string) => void) | null) => void (navigate = f);
function go(href: string) {
  if (/^https?:\/\//.test(href)) window.location.assign(href); // a book of the sister site
  else if (navigate) navigate(href);
  else window.location.assign(href);
}

/** Which buttons a highlight can point at, most specific first; the first one visible on this screen is used. */
const TARGETS: Record<HighlightTarget, string[]> = {
  menu: ['header[data-top-bar] button[aria-label="Menu"]'],
  home: ['header[data-top-bar] a[aria-label="Home"]', 'header[data-top-bar] a[aria-label$=" home"]'],
  search: ['header[data-top-bar] [aria-label="Search the text"]'],
  listen: ['header[data-top-bar] [aria-label^="Listen:"]'],
  ask: ["header[data-top-bar] [data-helper-button]"],
  "my-study": ['header[data-top-bar] [aria-label="My Study"]', 'header[data-top-bar] button[aria-label="Menu"]'],
  plans: ['header[data-top-bar] [aria-label="Plans and goals"]', 'header[data-top-bar] button[aria-label="Menu"]'],
  versions: ['header[data-top-bar] [aria-label="Versions and languages"]', '[aria-label^="Versions"]'],
  "display-options": ['header[data-top-bar] [aria-label="Display options"]', 'header[data-top-bar] button[aria-label="Menu"]'],
  settings: ['header[data-top-bar] [aria-label="Display options"]', 'header[data-top-bar] button[aria-label="Menu"]'],
};
const visible = (el: Element) => el instanceof HTMLElement && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";

/** A short pulse on a button (globals.css .helper-pulse). False when it isn't on this screen. */
export function pulse(target: HighlightTarget): boolean {
  for (const sel of TARGETS[target] ?? []) {
    const el = Array.from(document.querySelectorAll(sel)).find(visible) as HTMLElement | undefined;
    if (!el) continue;
    el.classList.remove("helper-pulse");
    void el.offsetWidth; // restart the animation when asked twice
    el.classList.add("helper-pulse");
    window.setTimeout(() => el.classList.remove("helper-pulse"), 2600);
    return true;
  }
  return false;
}

/** Whether an action takes the reader somewhere (on a phone the helper sheet then steps aside, like a verse link does). */
export const movesScreen = (a: HelperAction) => a.kind !== "highlight";

/**
 * Do one action. Returns false when it couldn't be done here (the line then says so). `again`: the reader tapped the
 * line to redo it; a plan is then only shown, never saved twice.
 */
export function performAction(a: HelperAction, again = false): boolean {
  try {
    switch (a.kind) {
      case "open_passage":
        go(readHref(a.ref, a.versions, a.verse));
        return true;
      case "open_page": {
        const path = safeInternalPath(a.path); // checked again here: never anything but this site's own pages
        if (!path) return false;
        go(path);
        return true;
      }
      case "open_panel":
        switch (a.panel) {
          case "settings":
            openSettings(a.section ?? null);
            return true;
          case "my-study":
            openPanel("study");
            return true;
          case "plans":
            openPanel("plans");
            return true;
          case "search":
            void import("@/components/search-panel").then((m) => m.openSearch(a.query));
            return true;
          case "groups":
            // Simple mode has no Study groups panel for a reader in no group: the page to find one instead
            if (hiddenNow("groups")) go("/groups");
            else openPanel("groups");
            return true;
          case "tour":
            void import("@/components/tour").then((m) => m.openTour());
            return true;
          case "themes":
            go("/themes");
            return true;
          case "about":
            go("/about");
            return true;
          case "articles":
            go("/articles");
            return true;
          case "study-lab":
            go("/study-lab");
            return true;
        }
        return false;
      case "create_plan":
        if (!again) saveCustomPlan(a.title, a.days);
        openPanel("plans");
        return true;
      case "highlight":
        return pulse(a.target);
    }
  } catch {
    return false;
  }
  return false;
}

export const isWide = () => typeof window !== "undefined" && window.matchMedia(WIDE_QUERY).matches;
