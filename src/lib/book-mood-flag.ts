/**
 * Book mood on or off (components/book-mood.tsx): shared by the pre-paint script (theme-script.ts), the reader and
 * Settings > Reading. No React, no DOM of its own, so scripts/test-book-mood.mts checks it.
 *
 * On = the reader hasn't turned it off in Settings (settings.ts bookMood, default true = "follow the flag") and either
 * MOOD_DEFAULT_ON is true or this device has the preview flag (?mood=1 remembers it, ?mood=0 forgets it).
 * The pre-paint script sets html[data-mood="on"] from the same rule, so the painting's room is there from the first
 * paint (globals.css shows .book-mood-head and the colours only under it).
 */

/** THE switch: true shows book mood to everyone (each reader can still turn it off in Settings > Reading). */
export const MOOD_DEFAULT_ON = false;
/** This device's preview flag (localStorage "1"). */
export const MOOD_PREVIEW_KEY = "va-mood-preview";

/** Whether book mood shows: `setting` is settings.bookMood (anything but false follows the flag). */
export function moodOn(setting: unknown, preview: boolean, defaultOn: boolean = MOOD_DEFAULT_ON): boolean {
  return setting !== false && (defaultOn || preview);
}

/** Whether Settings offers the switch at all (nothing to turn off while it isn't available on this device). */
export const moodAvailable = (preview: boolean, defaultOn: boolean = MOOD_DEFAULT_ON) => defaultOn || preview;

/** What ?mood= in a query asks for: "1" remember, "0" forget, null leave as it is. */
export function moodAsked(search: string): "1" | "0" | null {
  const m = /[?&]mood=([01])(?:&|$)/.exec(search);
  return m ? (m[1] as "1" | "0") : null;
}

/** The preview flag on this device after any ?mood= in `search` is applied (storage errors: off). */
export function readPreview(search: string): boolean {
  try {
    const asked = moodAsked(search);
    if (asked === "1") localStorage.setItem(MOOD_PREVIEW_KEY, "1");
    else if (asked === "0") localStorage.removeItem(MOOD_PREVIEW_KEY);
    return localStorage.getItem(MOOD_PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}

/** The preview flag as stored on this device, without applying any ?mood= (storage errors: off). */
export function previewStored(): boolean {
  try {
    return localStorage.getItem(MOOD_PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * The same rule as a string for the pre-paint script: `s` names the parsed settings object. Inside the script's own
 * try; storage errors leave the preview off.
 */
export const moodInitJs = (s: string) =>
  `var mf=false;try{var mq=/[?&]mood=([01])(?:&|$)/.exec(location.search);if(mq){if(mq[1]==="1")localStorage.setItem(${JSON.stringify(MOOD_PREVIEW_KEY)},"1");else localStorage.removeItem(${JSON.stringify(
    MOOD_PREVIEW_KEY,
  )})}mf=localStorage.getItem(${JSON.stringify(MOOD_PREVIEW_KEY)})==="1"}catch(e){}if(${s}.bookMood!==false&&(${MOOD_DEFAULT_ON ? "true" : "false"}||mf))document.documentElement.setAttribute("data-mood","on");`;
