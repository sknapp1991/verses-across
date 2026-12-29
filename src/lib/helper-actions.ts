"use client";
/**
 * The helper's actions, done in the browser (Skylar, Dec 2: "if they ask where something is, it can pull up the page
 * for them instead of telling them where to find it"). The Worker has already checked and resolved each one
 * (src/lib/helper/server-tools.ts): a chapter arrives as ids, a page as a whitelisted internal path. Each action is also
 * shown as a short line under the answer, tappable to do it again (src/components/ai-window.tsx).
 */
import { readHref } from "./catalog";
import { saveCustomPlan, startPlan } from "./plans";
import { hiddenNow, openPanel, openSettings } from "./ui-store";
import { getSettings, setPalette, setScriptureScope, updateSettings, WIDE_QUERY } from "./settings";
import { setMode } from "./mode";
import { cleanChoice, cleanOff, PRESETS, ADDONS } from "./my-scriptures";
import { TEXT_SIZES, type SettingsChanges } from "./helper/setup";
import { safeInternalPath } from "./helper/paths";
import { isCardAction, type HelperAction, type HighlightTarget } from "./helper/protocol";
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

/**
 * Which buttons a highlight can point at, most specific first; the first one visible on this screen is used.
 * data-hk names (top-bar.tsx, Dec 28) come first: they stay the same whatever the interface language (i18n), the
 * English aria-labels after them are the fallback.
 */
const MENU = ['header[data-top-bar] button[data-hk="menu"]', 'header[data-top-bar] button[aria-label="Menu"]'];
const TARGETS: Record<HighlightTarget, string[]> = {
  menu: MENU,
  home: ['header[data-top-bar] a[data-hk="home"]', 'header[data-top-bar] a[aria-label="Home"]', 'header[data-top-bar] a[aria-label$=" home"]'],
  search: ['header[data-top-bar] [data-hk="search"]', 'header[data-top-bar] [aria-label="Search the text"]'],
  listen: ['header[data-top-bar] [data-hk="listen"]', 'header[data-top-bar] [aria-label^="Listen:"]'],
  ask: ["header[data-top-bar] [data-helper-button]"],
  "my-study": ['header[data-top-bar] [data-hk="my-study"]', 'header[data-top-bar] [aria-label="My Study"]', ...MENU],
  plans: ['header[data-top-bar] [data-hk="plans"]', 'header[data-top-bar] [aria-label="Guided reading"]', ...MENU],
  versions: ['header[data-top-bar] [data-hk="versions"]', 'header[data-top-bar] [aria-label="Versions and languages"]', '[aria-label^="Versions"]'],
  "display-options": ['header[data-top-bar] [data-hk="display-options"]', 'header[data-top-bar] [aria-label="Display options"]', ...MENU],
  settings: ['header[data-top-bar] [data-hk="display-options"]', 'header[data-top-bar] [aria-label="Display options"]', ...MENU],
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
export const movesScreen = (a: HelperAction) => a.kind !== "highlight" && !isCardAction(a);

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
            void import("@/components/search-store").then((m) => m.openSearch(a.query));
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
      case "ask_choice":
      case "propose_plan":
      case "propose_settings":
        return true; // cards the reader answers in the chat (helper-cards.tsx): nothing happens by itself
    }
  } catch {
    return false;
  }
  return false;
}

export const isWide = () => typeof window !== "undefined" && window.matchMedia(WIDE_QUERY).matches;

/** The card's Save: the proposed plan is stored like any plan of the reader's own (plan-walk, Guided reading) and started today. */
export function saveProposedPlan(a: Extract<HelperAction, { kind: "propose_plan" }>): boolean {
  try {
    saveCustomPlan(a.title, a.days);
    return true;
  } catch {
    return false;
  }
}

/**
 * The confirm card's Apply: only the whitelisted changes (helper/setup.ts; the action was checked again when it arrived),
 * each through the same setter the Settings screen uses. Nothing runs before the reader taps Apply.
 */
export function applySettingChanges(c: SettingsChanges): boolean {
  try {
    const s = getSettings();
    let trads = cleanChoice(s.myScriptures);
    let off = cleanOff(s.addonsOff);
    let canon: string | undefined;
    const preset = PRESETS.find((p) => p.id === c.preset);
    if (preset) {
      trads = [...preset.scope.trads];
      off = [...preset.scope.off];
      canon = preset.scope.canon;
    }
    const tradOf = (id: string) => ADDONS.find((a) => a.id === id)?.trad;
    for (const id of c.addons_off ?? []) if (trads.includes(tradOf(id) ?? "")) off = [...new Set([...off, id])];
    for (const id of c.addons_on ?? []) off = off.filter((x) => x !== id);
    if (preset || c.addons_on?.length || c.addons_off?.length) setScriptureScope(trads, off);
    // (the canon setter lives in a component file: loaded when used, like search and the tour above)
    if (canon) void import("@/components/bible-canon").then((m) => m.setBibleCanon(canon as Parameters<typeof m.setBibleCanon>[0]));
    if (c.text_size) updateSettings({ fontSize: TEXT_SIZES[c.text_size] });
    if (c.look) setPalette(c.look);
    if (c.light_dark) updateSettings({ theme: c.light_dark });
    if (c.mode) setMode(c.mode);
    if (c.start_plan) startPlan(c.start_plan);
    return true;
  } catch {
    return false;
  }
}
