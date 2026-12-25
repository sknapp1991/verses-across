/**
 * The site's colour palette (Skylar, Dec 1: both new palettes as options). Plain functions and data: no React, no
 * storage, no browser APIs, so scripts/test-palette.mts can check them.
 *
 *  - Warm ("Warm and vivid"): a lighter cream page, a deep teal action colour, solid tradition badges.
 *  - Calm ("Calm and modern"): off-white / near-black, one indigo action colour, soft tradition tints.
 *  - Classic: the colours the site had before (amber on warm paper), unchanged.
 *  - Sepia (Dec 2): a warm, low-glare page for long reading; light, plus a dim brown dark.
 *  - Night (Dec 2): true black for OLED screens, softened text, no pure white; always dark (the light/dark choice is
 *    ignored: settings.ts themeIsDark and the pre-paint script both force dark).
 *  - Olive Umber (Wada No. 296) and Seashell (Wada No. 176) (Dec 15): fixed paper, panel, ink, accent and glow, light and
 *    dark; every other token derived as for the rest.
 * Warm, Calm, Sepia, Night, Olive Umber and Seashell are built in OKLCH by scripts/build-palettes.mts (docs/design-system.md).
 *
 * An Accent (Dec 2, settings.ts uiAccent): one of six curated action colours over any look, or "auto" (the look's own).
 * html[data-accent], set before the first paint like the palette.
 *
 * The tokens live in src/app/globals.css under html[data-palette="…"]; the pre-paint script (theme-script.ts) sets
 * that attribute before the first paint, and app-shell.tsx / theme-toggle.tsx keep it in step with the setting.
 * The setting is `uiPalette` in settings.ts (`palette` there is the older language-colour map).
 */

import { ACCENT_COLORS, PREVIEW_COLORS } from "./palette-colors";

export type PresetPalette = "warm" | "calm" | "classic" | "sepia" | "night" | "olive" | "seashell";
/** Custom (Dec 2, custom-palette.ts): the reader's own five colours per mode, the rest derived; its tokens are set
 * inline on <html> (they win over every look's CSS block). */
export type UiPalette = PresetPalette | "custom";
/** The seven built-in looks (each has CSS blocks and generated swatch colours). */
export const PRESET_PALETTES: readonly PresetPalette[] = ["warm", "calm", "classic", "sepia", "night", "olive", "seashell"];
/** The looks row in Settings (Dec 15): six cards. Classic stays fully working for readers who have it saved, but is not
 * on the row (it shows under Customize while it is the saved look); Custom lives under Customize too. */
export const MAIN_PALETTES: readonly PresetPalette[] = ["warm", "calm", "sepia", "night", "olive", "seashell"];
export const UI_PALETTES: readonly UiPalette[] = [...PRESET_PALETTES, "custom"];
export const isUiPalette = (v: unknown): v is UiPalette => typeof v === "string" && (UI_PALETTES as readonly string[]).includes(v);
export const isPresetPalette = (v: unknown): v is PresetPalette => typeof v === "string" && (PRESET_PALETTES as readonly string[]).includes(v);
/** Whether saved settings carry Custom's derived tokens (a light and a dark map): Custom without them falls back. */
const hasCustomTokens = (v: unknown) => {
  const t = v as { light?: unknown; dark?: unknown } | null | undefined;
  return !!t && typeof t === "object" && !!t.light && typeof t.light === "object" && !!t.dark && typeof t.dark === "object";
};
/** The five picks' names (custom-palette.ts PICK_KEYS; kept here too so this file stays free of the colour maths). */
const PICKS = ["paper", "ink", "accent", "panel", "glow"];
/** Whether saved settings carry Custom's five picks for light and dark, each strictly #rrggbb (settings.ts readCustom
 * drops Custom without them, as custom-palette.ts cleanCustomPalette does). */
const hasCustomPicks = (v: unknown) => {
  const c = v as Record<string, unknown> | null | undefined;
  if (!c || typeof c !== "object") return false;
  return ["light", "dark"].every((m) => {
    const x = c[m] as Record<string, unknown> | null | undefined;
    return !!x && typeof x === "object" && PICKS.every((k) => typeof x[k] === "string" && /^#[0-9a-f]{6}$/.test(x[k] as string));
  });
};
/** Night is always dark: the light/dark choice is ignored while it is on. */
export const paletteForcesDark = (p: UiPalette | null | undefined) => p === "night";

/**
 * The palette to use from what is saved. `saved` is the parsed settings, or null when nothing is saved on this
 * device (a first visit: Warm). Saved settings without a palette are from before palettes existed (Dec 1): that
 * reader keeps the look they know (Classic). A saved palette always wins.
 */
export function startPalette(saved: { uiPalette?: unknown; customTokens?: unknown; customPalette?: unknown } | null): UiPalette {
  if (!saved) return "warm";
  // Custom needs its saved tokens and valid picks; without them (a broken save) the look falls back to Classic, as for junk
  if (saved.uiPalette === "custom") return hasCustomTokens(saved.customTokens) && hasCustomPicks(saved.customPalette) ? "custom" : "classic";
  return isUiPalette(saved.uiPalette) ? saved.uiPalette : "classic";
}
/**
 * startPalette for the pre-paint script, as a JavaScript expression giving the palette's name: `raw` names the saved
 * string (null on a first visit), `s` the parsed settings. Keep it alike with startPalette (the test runs both).
 */
export const startPaletteJs = (raw: string, s: string) =>
  `(${raw}?(${s}.uiPalette==="custom"?(${s}.customTokens&&typeof ${s}.customTokens=="object"&&${s}.customTokens.light&&typeof ${s}.customTokens.light=="object"&&${s}.customTokens.dark&&typeof ${s}.customTokens.dark=="object"&&(function(c){if(!c||typeof c!="object")return!1;for(var m=0;m<2;m++){var x=c[m?"dark":"light"];if(!x||typeof x!="object")return!1;for(var i=0;i<${PICKS.length};i++){var v=x[${JSON.stringify(PICKS)}[i]];if(typeof v!="string"||!/^#[0-9a-f]{6}$/.test(v))return!1}}return!0})(${s}.customPalette)?"custom":"classic"):${JSON.stringify(PRESET_PALETTES)}.indexOf(${s}.uiPalette)>=0?${s}.uiPalette:"classic"):"warm")`;

/* ---------- accents ---------- */

export type UiAccent = "auto" | "teal" | "indigo" | "wine" | "forest" | "amber" | "slate";
/** Auto (the look's own accent), then the six curated accents (scripts/build-palettes.mts ACCENT_SPECS). */
export const UI_ACCENTS: readonly UiAccent[] = ["auto", "teal", "indigo", "wine", "forest", "amber", "slate"];
export const ACCENT_NAMES: Record<UiAccent, string> = { auto: "Auto", teal: "Teal", indigo: "Indigo", wine: "Wine", forest: "Forest", amber: "Amber", slate: "Slate" };
export const isUiAccent = (v: unknown): v is UiAccent => typeof v === "string" && (UI_ACCENTS as readonly string[]).includes(v);
/** The saved accent, or Auto (nothing saved, or a value this version does not know). */
export const startAccent = (saved: { uiAccent?: unknown } | null): UiAccent => (saved && isUiAccent(saved.uiAccent) ? saved.uiAccent : "auto");
/**
 * startAccent for the pre-paint script: a JavaScript expression giving the value for html[data-accent], or "" for Auto
 * (no attribute is set). `s` names the parsed settings. Keep it alike with startAccent (the test runs both).
 */
export const startAccentJs = (s: string) => `(${JSON.stringify(UI_ACCENTS.filter((a) => a !== "auto"))}.indexOf(${s}.uiAccent)>=0?${s}.uiAccent:"")`;
/** Each accent's swatch colour, light and dark (generated with the tokens). */
export const ACCENT_SWATCH: Record<Exclude<UiAccent, "auto">, { readonly light: string; readonly dark: string }> = ACCENT_COLORS;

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
  yezidi: { tag: "Ye", hue: "ochre" },
  mandaean: { tag: "Ma", hue: "green" },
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
 * shows its own palette whatever is in use. Classic has no tradition hues: its dots are its two bar colours. The colours
 * are generated with the tokens (palette-colors.ts); Night's light and dark are the same (it is always dark). */
type Four = readonly [string, string, string, string];
export const PALETTE_PREVIEW: Record<UiPalette, { name: string; hint: string; light: Four; dark: Four }> = {
  warm: { name: "Warm", hint: "Cream, teal, bold tradition colours", ...PREVIEW_COLORS.warm },
  calm: { name: "Calm", hint: "Off-white, indigo, soft tints", ...PREVIEW_COLORS.calm },
  classic: { name: "Classic", hint: "The original amber", ...PREVIEW_COLORS.classic },
  sepia: { name: "Sepia", hint: "Warm, low-glare paper for long reading", ...PREVIEW_COLORS.sepia },
  night: { name: "Night", hint: "True black for OLED screens. Always dark: the light or dark setting is ignored", ...PREVIEW_COLORS.night },
  olive: { name: "Olive Umber", hint: "Warm ivory page, umber brown accent", ...PREVIEW_COLORS.olive },
  seashell: { name: "Seashell", hint: "Pale shell pink, sea blue", ...PREVIEW_COLORS.seashell },
  // (Custom's swatch shows the reader's own colours when saved: controls.tsx; these are the empty swatch's)
  custom: { name: "Custom", hint: "Your own colours. Tap Custom again to change them", light: ["#ffffff", "#8a8a8a", "#c4c4c4", "#c4c4c4"], dark: ["#1c1c1c", "#8a8a8a", "#4a4a4a", "#4a4a4a"] },
};
