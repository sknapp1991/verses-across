/**
 * The Custom look on the page (custom-palette.ts): its tokens as inline custom properties on <html>, which win over
 * every look's CSS block. The pre-paint script (theme-script.ts, customTokensJs) does the same before the first paint;
 * app-shell.tsx and theme-toggle.tsx keep it in step with the setting and light/dark; the editor (custom-colours.tsx)
 * applies its unsaved colours live while it is open.
 */
import { TOKEN_KEYS, type Tokens } from "./custom-palette";

/** Sets the tokens on <html> (null removes them all, back to the look's CSS) and the colour scheme. */
export function applyCustomLook(tokens: Tokens | null, dark: boolean) {
  const st = document.documentElement.style;
  for (const k of TOKEN_KEYS) {
    if (tokens?.[k]) st.setProperty(`--${k}`, tokens[k]);
    else st.removeProperty(`--${k}`);
  }
  if (tokens) st.colorScheme = dark ? "dark" : "light";
  else st.removeProperty("color-scheme");
}

/* While the editor is open it owns <html>'s look (its live preview); the usual sync waits until it closes. */
let editing = false;
export const colourEditorOpen = () => editing;
export const setColourEditorOpen = (on: boolean) => {
  editing = on;
};
