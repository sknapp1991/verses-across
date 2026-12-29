/**
 * The interface language (Dec 28, docs/multilingual-plan.md section 5): which language the app's menus, buttons and
 * labels are in. Scripture text is never translated by this; each version keeps its own language.
 *
 * On for everyone since Dec 28 (it shipped dark first; Fable GO, the owner's yes for it to go public):
 *  - UI_LANG_DEFAULT_ON = true: Settings > Reading offers "Interface language" (English / Español / Português /
 *    Français; Portuguese and French added Dec 28), saved as settings.uiLang (per device, not synced). English stays the
 *    default: nobody gets another language without choosing it.
 *  - ?ui=es (or pt, fr) on any page picks that language on this device, ?ui=en English (all saved, so they stick); ui=
 *    then leaves the address. (While the flag was off, ?ui=es also turned on a per-device preview, UI_PREVIEW_KEY; setting the flag back
 *    to false brings that back as it was.)
 * No URL changes (no /es/ paths yet) and nothing for search engines: the server always renders English.
 *
 * No React and no DOM of its own, so scripts/test-ui-lang.mts checks the rule, and the pre-paint script (theme-script.ts)
 * carries the same rule as a string (uiLangInitJs).
 */

/** THE switch: true offers the interface language to everyone (each reader still picks it in Settings). */
export const UI_LANG_DEFAULT_ON = true;
/** This device's preview flag (localStorage "1"). */
export const UI_PREVIEW_KEY = "va-ui-preview";

export type UiLang = "en" | "es" | "pt" | "fr";
/** The interface languages, with their own names (shown as they are in any interface language). */
export const UI_LANGS: readonly { id: UiLang; name: string }[] = [
  { id: "en", name: "English" },
  { id: "es", name: "Español" },
  { id: "pt", name: "Português" },
  { id: "fr", name: "Français" },
];
const IDS: readonly string[] = UI_LANGS.map((l) => l.id);
export const isUiLang = (x: unknown): x is UiLang => typeof x === "string" && IDS.indexOf(x) >= 0;
/** The ?ui= values, for the regexes here and in the pre-paint script ("en|es|pt|fr"). */
const UI_ALT = IDS.join("|");
const UI_RE = new RegExp(`[?&]ui=(${UI_ALT})(?:&|$)`);

/** What ?ui= in a query asks for: "es", "pt", "fr" turn on and pick that language, "en" turn off, null leave as it is. */
export function uiAsked(search: string): UiLang | null {
  const m = UI_RE.exec(search);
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
    if (asked && asked !== "en") localStorage.setItem(UI_PREVIEW_KEY, "1");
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

/**
 * What a ?ui= does on this device: es, pt or fr turns the preview on and saves that language; en turns the preview off and saves
 * English (so, with the flag on for everyone, ?ui=en sticks on the next visit too). `save` is null when the saved
 * setting already says so (nothing written: a first visit with ?ui=en saves no settings at all).
 */
export function uiParamStep(asked: UiLang, saved: UiLang): { preview: boolean; save: UiLang | null } {
  return { preview: asked !== "en", save: saved === asked ? null : asked };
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
  `var uq=/[?&]ui=(${UI_ALT})(?:&|$)/.exec(location.search),uf=false;try{if(uq){if(uq[1]!=="en")localStorage.setItem(${JSON.stringify(UI_PREVIEW_KEY)},"1");else localStorage.removeItem(${JSON.stringify(
    UI_PREVIEW_KEY,
  )})}uf=localStorage.getItem(${JSON.stringify(UI_PREVIEW_KEY)})==="1"}catch(e){}var ul=uq?uq[1]:((${UI_LANG_DEFAULT_ON ? "true" : "false"}||uf)&&${JSON.stringify(IDS)}.indexOf(${s}.uiLang)>0?${s}.uiLang:"en");if(ul!=="en"){var ud=document.documentElement;ud.setAttribute("lang",ul);ud.setAttribute("data-ui",ul);ud.setAttribute("data-ui-wait","");setTimeout(function(){ud.removeAttribute("data-ui-wait")},${UI_WAIT_MS})}`;
