/**
 * Letter and word spacing for the reading text (Dec 22, docs/psychology-for-people-and-ai.md rec. 10): a few steps each,
 * off by default, up to and a little past WCAG 1.4.12's values (letter spacing 0.12em, word spacing 0.16em). Values are
 * in em, so they grow with the text size. Pure (no React), so scripts/test-sync-merge.mts can check the cleaning.
 * Synced (settings.ts SYNCED_SETTINGS): a reader who needs more space wants it on every device.
 */

import { READER_FONTS, type ReaderFont } from "./reader-fonts";

export const LETTER_SPACINGS = [0, 0.04, 0.08, 0.12] as const;
export const WORD_SPACINGS = [0, 0.08, 0.16, 0.24] as const;
export const SPACING_NAMES = ["Off", "A little", "More", "Most"] as const;

/** The settings keys, and their "nothing chosen" value as synced JSON (sync.ts: never sent until chosen). */
export const SPACING_KEYS = ["letterSpacing", "wordSpacing"] as const;
export const SPACING_OFF_JSON = "0";

/** A saved or synced value: one of the steps, anything else is off. */
export const cleanLetterSpacing = (x: unknown): number => LETTER_SPACINGS.find((s) => s === x) ?? 0;
export const cleanWordSpacing = (x: unknown): number => WORD_SPACINGS.find((s) => s === x) ?? 0;

/**
 * "Easier reading" (Dec 24, reading access): one switch, in Settings > Reading in both modes, that sets the Readable
 * font (Atkinson Hyperlegible) with a little letter spacing and more word spacing. Simple shows just the switch;
 * Advanced shows it above the fine letter and word spacing rows. Derived from the settings, not saved on its own: on
 * means the Readable font with some spacing, so a pick made row by row in Advanced reads back here too.
 */
export const EASIER_READING = { readerFont: "readable", letterSpacing: 0.04, wordSpacing: 0.16 } as const;
const PLAIN_READING = { readerFont: "reading", letterSpacing: 0, wordSpacing: 0 } as const;

type SpacingState = { readerFont: string; letterSpacing: number; wordSpacing: number };

export const isEasierReading = (s: SpacingState): boolean => s.readerFont === "readable" && (s.letterSpacing > 0 || s.wordSpacing > 0);

/** The settings patch for the switch: on = the Readable font and spacing; off = the default font, no extra spacing. */
export const easierReadingPatch = (on: boolean) => (on ? EASIER_READING : PLAIN_READING);

/**
 * Whether the fine letter and word spacing rows show: always in Advanced; in Simple only when spacing is set some
 * other way than the switch (chosen in Advanced, or synced from another device), so it can still be changed or undone.
 */
export const spacingRowsShown = (simple: boolean, s: SpacingState): boolean =>
  !simple || ((s.letterSpacing > 0 || s.wordSpacing > 0) && !isEasierReading(s));

/**
 * The reading text's typeface and spacing as CSS custom properties on <html> (Dec 24), set before the first paint by
 * theme-script.ts (readingVarsJs, the same rule as a string) and kept in step by app-shell.tsx, as the app's Zoom is.
 * The chapter's first text comes with the page, so a reader with the Readable font or extra spacing sees it from the
 * first paint, not the default for a moment. Only what differs from the default is set; the rest is removed.
 * globals.css .reader-text reads them (var(--reader-font), --reader-tracking, --reader-wordsp).
 */
export const READING_VARS = ["--reader-font", "--reader-tracking", "--reader-wordsp"] as const;

export function readingVars(s: { readerFont?: unknown; letterSpacing?: unknown; wordSpacing?: unknown }): Partial<Record<(typeof READING_VARS)[number], string>> {
  const out: Partial<Record<(typeof READING_VARS)[number], string>> = {};
  const f = s.readerFont;
  if (typeof f === "string" && f !== "reading" && Object.prototype.hasOwnProperty.call(READER_FONTS, f)) out["--reader-font"] = READER_FONTS[f as ReaderFont];
  const l = cleanLetterSpacing(s.letterSpacing);
  const w = cleanWordSpacing(s.wordSpacing);
  if (l) out["--reader-tracking"] = `${l}em`;
  if (w) out["--reader-wordsp"] = `${w}em`;
  return out;
}

/** readingVars as ES5 for the pre-paint script: `s` names the parsed saved settings (theme-script.ts). */
export function readingVarsJs(s: string): string {
  const fonts = JSON.stringify(Object.fromEntries(Object.entries(READER_FONTS).filter(([k]) => k !== "reading")));
  return (
    `var rs=document.documentElement.style,rf=${fonts};` +
    `if(typeof ${s}.readerFont==="string"&&Object.prototype.hasOwnProperty.call(rf,${s}.readerFont))rs.setProperty("--reader-font",rf[${s}.readerFont]);` +
    `if(${JSON.stringify(LETTER_SPACINGS.filter(Boolean))}.indexOf(${s}.letterSpacing)>=0)rs.setProperty("--reader-tracking",${s}.letterSpacing+"em");` +
    `if(${JSON.stringify(WORD_SPACINGS.filter(Boolean))}.indexOf(${s}.wordSpacing)>=0)rs.setProperty("--reader-wordsp",${s}.wordSpacing+"em");`
  );
}
