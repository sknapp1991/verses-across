/**
 * The site's colour palette (Skylar, Dec 1: both new palettes as options). Plain functions and data: no React, no
 * storage, no browser APIs, so scripts/test-palette.mts can check them.
 *
 *  - Warm ("Warm and vivid"): a lighter cream page, a deep teal action colour, solid tradition badges.
 *  - Calm ("Calm and modern"): off-white / near-black, one indigo action colour, soft tradition tints.
 *  - Classic: the colours the site had before (amber on warm paper), unchanged.
 *
 * The tokens live in src/app/globals.css under html[data-palette="…"]; the pre-paint script (theme-script.ts) sets
 * that attribute before the first paint, and app-shell.tsx / theme-toggle.tsx keep it in step with the setting.
 * The setting is `uiPalette` in settings.ts (`palette` there is the older language-colour map).
 */

export type UiPalette = "warm" | "calm" | "classic";
export const UI_PALETTES: readonly UiPalette[] = ["warm", "calm", "classic"];
export const isUiPalette = (v: unknown): v is UiPalette => v === "warm" || v === "calm" || v === "classic";

/**
 * The palette to use from what is saved. `saved` is the parsed settings, or null when nothing is saved on this
 * device (a first visit: Warm). Saved settings without a palette are from before palettes existed (Dec 1): that
 * reader keeps the look they know (Classic). A saved palette always wins.
 */
export function startPalette(saved: { uiPalette?: unknown } | null): UiPalette {
  if (!saved) return "warm";
  return isUiPalette(saved.uiPalette) ? saved.uiPalette : "classic";
}
/**
 * startPalette for the pre-paint script, as a JavaScript expression giving the palette's name: `raw` names the saved
 * string (null on a first visit), `s` the parsed settings. Keep it alike with startPalette (the test runs both).
 */
export const startPaletteJs = (raw: string, s: string) =>
  `(${raw}?(${s}.uiPalette==="warm"||${s}.uiPalette==="calm"||${s}.uiPalette==="classic"?${s}.uiPalette:"classic"):"warm")`;

/**
 * The one-time "New: choose your colours" card (colours-news.tsx), for readers who were here before palettes: the
 * same signal that starts them on Classic (saved settings with neither a palette nor this flag). A first visit never
 * sees it (it starts on Warm). Once dismissed, or once a colour is picked anywhere, it is never shown again.
 */
export function coloursNewsDue(saved: { uiPalette?: unknown; coloursNewsSeen?: unknown } | null): boolean {
  if (!saved) return false;
  if (typeof saved.coloursNewsSeen === "boolean") return !saved.coloursNewsSeen;
  return !isUiPalette(saved.uiPalette);
}
/** Where the card may show: on Home, or at the end of a chapter; never in the middle of one. */
export type NewsPlace = "home" | "chapter-end" | "elsewhere";
export const coloursNewsShows = (due: boolean, place: NewsPlace) => due && (place === "home" || place === "chapter-end");

/* ---------- traditions ---------- */

export type Hue = "wine" | "blue" | "green" | "orange" | "violet" | "magenta" | "ochre" | "sky" | "olive" | "slate";
/**
 * Each tradition's hue and two-letter tag (catalog religion ids, data/catalog.json). The CSS mapping in globals.css
 * ([data-trad="…"]) repeats the hues: scripts/test-palette.mts checks the two agree. Neighbours in the menu order
 * never share a hue, and the tag and name always show, so colour is never the only signal.
 */
export const TRADITIONS: Record<string, { tag: string; hue: Hue }> = {
  christianity: { tag: "Ch", hue: "wine" },
  judaism: { tag: "Ju", hue: "blue" },
  islam: { tag: "Is", hue: "green" },
  hinduism: { tag: "Hi", hue: "orange" },
  yoga: { tag: "Yo", hue: "violet" },
  buddhism: { tag: "Bu", hue: "ochre" },
  sikhism: { tag: "Si", hue: "sky" },
  jainism: { tag: "Ja", hue: "olive" },
  zoroastrianism: { tag: "Zo", hue: "magenta" },
  bahai: { tag: "Ba", hue: "slate" },
  taoism: { tag: "Ta", hue: "green" },
  confucianism: { tag: "Co", hue: "ochre" },
  shinto: { tag: "Sh", hue: "wine" },
  african: { tag: "Af", hue: "orange" },
  indigenous: { tag: "In", hue: "olive" },
  secular: { tag: "Ph", hue: "slate" },
  "greco-roman": { tag: "Gr", hue: "violet" },
  european: { tag: "Eu", hue: "sky" },
  "ancient-near-east": { tag: "An", hue: "ochre" },
  psychology: { tag: "Ps", hue: "blue" },
};
export const traditionTag = (id: string) => TRADITIONS[id]?.tag ?? null;

/* ---------- the settings swatches ---------- */

/** A tiny preview per palette (paper, accent, two tradition dots), light and dark: fixed colours, so every swatch
 * shows its own palette whatever is in use. Classic has no tradition hues: its dots are its two bar colours. */
export const PALETTE_PREVIEW: Record<UiPalette, { name: string; hint: string; light: [string, string, string, string]; dark: [string, string, string, string] }> = {
  warm: { name: "Warm", hint: "Cream, teal, bold tradition colours", light: ["#faf6ee", "#0e6168", "#a3123a", "#1d4fd7"], dark: ["#16130f", "#4fc9bd", "#fb7a95", "#8fb0ff"] },
  calm: { name: "Calm", hint: "Off-white, indigo, soft tints", light: ["#f9f9f7", "#4535c9", "#a4304e", "#2f5bb8"], dark: ["#0f1013", "#a8b1ff", "#ef9cb0", "#9db9ef"] },
  classic: { name: "Classic", hint: "The original amber", light: ["#fbfaf7", "#b45309", "#c2410c", "#0f766e"], dark: ["#15130f", "#f59e0b", "#fb923c", "#2dd4bf"] },
};
