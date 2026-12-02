import { PREVIEW_COLORS } from "./palette-colors";
import { UI_PALETTES, type UiPalette } from "./palette";

/**
 * The browser bar's colour (<meta name="theme-color">) follows the page: the look (palette) and whether it shows dark.
 * The layout's static tags (layout.tsx viewport) only know the device's light/dark and Classic's page, so a live tag
 * (data-live, first in <head>, so browsers use it before the static ones) is set before the first paint by the
 * pre-paint script (theme-script.ts) and kept in step by the same code that sets the dark class (app-shell.tsx
 * useThemeSync, theme-toggle.tsx). Safari 15 and newer, and Chrome on Android, colour their bars from it.
 */

/** A look's page colour, light or dark (the generated swatch colours, palette-colors.ts). */
export const pageColor = (p: UiPalette, dark: boolean): string => PREVIEW_COLORS[p][dark ? "dark" : "light"][0];

/** Sets the live theme-color tag (made, first in <head>, when missing). Keep alike with THEME_COLOR_JS. */
export function setThemeColor(color: string) {
  let m = document.querySelector<HTMLMetaElement>('meta[name="theme-color"][data-live]');
  if (!m) {
    m = document.createElement("meta");
    m.name = "theme-color";
    m.setAttribute("data-live", "");
    document.head.prepend(m);
  }
  if (m.content !== color) m.content = color;
}

/**
 * For the pre-paint script: a JavaScript statement that sets the live tag. `p` names the palette's name and `d` the
 * dark boolean in that script; it never stops the rest of the script. Keep alike with setThemeColor.
 */
export const themeColorJs = (p: string, d: string) => {
  const colors = Object.fromEntries(UI_PALETTES.map((x) => [x, [pageColor(x, false), pageColor(x, true)]]));
  return `try{var tc=${JSON.stringify(colors)}[${p}];if(tc){var tm=document.createElement("meta");tm.name="theme-color";tm.setAttribute("data-live","");tm.content=tc[${d}?1:0];document.head.prepend(tm)}}catch(e){}`;
};
