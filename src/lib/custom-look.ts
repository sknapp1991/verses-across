/**
 * The Custom look on the page (custom-palette.ts): its tokens as inline custom properties on <html>, which win over
 * every look's CSS block. The pre-paint script (theme-script.ts, customTokensJs) does the same before the first paint;
 * app-shell.tsx and theme-toggle.tsx keep it in step with the setting and light/dark; the editor (custom-colours.tsx)
 * applies its unsaved colours live while it is open.
 */
import { isDarkPage, isHex, PAGE_EXTRAS, TOKEN_KEYS, type Tokens } from "./custom-palette";

/**
 * Sets the tokens on <html> (null removes exactly those, back to the look's CSS). Only the known token names are set,
 * each strictly #rrggbb. Whether the page shows dark (the dark class, so the CSS's dark rules and Tailwind's dark:
 * classes apply; color-scheme; the group chat colours) follows the set's own Background, not the light/dark setting,
 * which only picks the set: a dark "light" set (Start from Night) still gets the dark rules. Returns that darkness
 * (or null when nothing was applied).
 */
export function applyCustomLook(tokens: Tokens | null): boolean | null {
  const root = document.documentElement;
  const st = root.style;
  for (const k of TOKEN_KEYS) {
    if (tokens && isHex(tokens[k])) st.setProperty(`--${k}`, tokens[k]);
    else st.removeProperty(`--${k}`);
  }
  if (!tokens || !isHex(tokens.paper)) {
    for (const k of Object.keys(PAGE_EXTRAS.light)) st.removeProperty(`--${k}`);
    st.removeProperty("color-scheme");
    return null;
  }
  const dark = isDarkPage(tokens.paper);
  root.classList.toggle("dark", dark);
  for (const [k, v] of Object.entries(PAGE_EXTRAS[dark ? "dark" : "light"])) st.setProperty(`--${k}`, v);
  st.colorScheme = dark ? "dark" : "light";
  return dark;
}

/* While the editor is open it owns <html>'s look (its live preview); the usual sync waits until it closes. */
let editing = false;
export const colourEditorOpen = () => editing;
export const setColourEditorOpen = (on: boolean) => {
  editing = on;
};
