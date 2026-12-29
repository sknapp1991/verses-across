/**
 * The interface language (Dec 28, docs/multilingual-plan.md section 5): which language the app's menus, buttons and
 * labels are in. Scripture text is never translated by this; each version keeps its own language.
 *
 * Shipped DARK: nobody sees a change until they opt in.
 *  - UI_LANG_DEFAULT_ON = false: Settings doesn't offer "Interface language", and everyone gets English.
 *  - ?ui=es on any page turns the preview on for this device (localStorage UI_PREVIEW_KEY) and picks Español;
 *    ?ui=en turns the preview off again (English, and the switch hidden). ui= then leaves the address.
 *  - With the preview on (or the default on, later), Settings > Reading shows "Interface language" (English / Español),
 *    saved as settings.uiLang (per device, not synced).
 * No URL changes (no /es/ paths yet) and nothing for search engines: the server always renders English.
 *
 * No React and no DOM of its own, so scripts/test-ui-lang.mts checks the rule, and the pre-paint script (theme-script.ts)
 * carries the same rule as a string (uiLangInitJs).
 */

/** THE switch: true offers the interface language to everyone (each reader still picks it in Settings). */
export const UI_LANG_DEFAULT_ON = false;
/** This device's preview flag (localStorage "1"). */
export const UI_PREVIEW_KEY = "va-ui-preview";

export type UiLang = "en" | "es";
/** The interface languages, with their own names (shown as they are in any interface language). */
export const UI_LANGS: readonly { id: UiLang; name: string }[] = [
  { id: "en", name: "English" },
  { id: "es", name: "Español" },
];
export const isUiLang = (x: unknown): x is UiLang => x === "en" || x === "es";

/** What ?ui= in a query asks for: "es" turn on and pick Spanish, "en" turn off, null leave as it is. */
export function uiAsked(search: string): UiLang | null {
  const m = /[?&]ui=(en|es)(?:&|$)/.exec(search);
  return m ? (m[1] as UiLang) : null;
}

/** Whether Settings offers the interface language at all on this device. */
export const uiLangAvailable = (preview: boolean, defaultOn: boolean = UI_LANG_DEFAULT_ON) => defaultOn || preview;

/**
 * The interface language in effect: this page's ?ui= if any (before it has been applied), else the saved setting
 * where the switch is available, else English.
 */
export function effectiveUiLang(setting: unknown, preview: boolean, asked: UiLang | null, defaultOn: boolean = UI_LANG_DEFAULT_ON): UiLang {
  if (asked) return asked;
  return uiLangAvailable(preview, defaultOn) && isUiLang(setting) ? setting : "en";
}

/** The preview flag on this device after any ?ui= in `search` is applied (storage errors: off). */
export function applyUiPreview(search: string): boolean {
  try {
    const asked = uiAsked(search);
    if (asked === "es") localStorage.setItem(UI_PREVIEW_KEY, "1");
    else if (asked === "en") localStorage.removeItem(UI_PREVIEW_KEY);
    return localStorage.getItem(UI_PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}

/** The preview flag as stored on this device, without applying any ?ui= (storage errors: off). */
export function uiPreviewStored(): boolean {
  try {
    return localStorage.getItem(UI_PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}

/** A query string without ui= (the rest kept, in order); "" when nothing is left. */
export function withoutUi(search: string): string {
  const rest = search
    .replace(/^\?/, "")
    .split("&")
    .filter((p) => p && !/^ui=/.test(p));
  return rest.length ? `?${rest.join("&")}` : "";
}

/** How long the pre-paint script hides the page at most while a non-English interface hydrates (ms). */
export const UI_WAIT_MS = 2500;

/**
 * The same rule as a string for the pre-paint script: `s` names the parsed settings object. For a non-English
 * interface it sets <html lang> and html[data-ui], and html[data-ui-wait] (globals.css hides the page) until the app has
 * put its words in (i18n/use-t.tsx UiLangSync), or UI_WAIT_MS at most, so the server's English doesn't flash first.
 * English (everyone who hasn't opted in) changes nothing. Inside its own try; storage errors leave the preview off.
 */
export const uiLangInitJs = (s: string) =>
  `var uq=/[?&]ui=(en|es)(?:&|$)/.exec(location.search),uf=false;try{if(uq){if(uq[1]==="es")localStorage.setItem(${JSON.stringify(UI_PREVIEW_KEY)},"1");else localStorage.removeItem(${JSON.stringify(
    UI_PREVIEW_KEY,
  )})}uf=localStorage.getItem(${JSON.stringify(UI_PREVIEW_KEY)})==="1"}catch(e){}var ul=uq?uq[1]:((${UI_LANG_DEFAULT_ON ? "true" : "false"}||uf)&&${s}.uiLang==="es"?"es":"en");if(ul!=="en"){var ud=document.documentElement;ud.setAttribute("lang",ul);ud.setAttribute("data-ui",ul);ud.setAttribute("data-ui-wait","");setTimeout(function(){ud.removeAttribute("data-ui-wait")},${UI_WAIT_MS})}`;
