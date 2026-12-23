/**
 * Letter and word spacing for the reading text (Dec 22, docs/psychology-for-people-and-ai.md rec. 10): a few steps each,
 * off by default, up to and a little past WCAG 1.4.12's values (letter spacing 0.12em, word spacing 0.16em). Values are
 * in em, so they grow with the text size. Pure (no React), so scripts/test-sync-merge.mts can check the cleaning.
 * Synced (settings.ts SYNCED_SETTINGS): a reader who needs more space wants it on every device.
 */

export const LETTER_SPACINGS = [0, 0.04, 0.08, 0.12] as const;
export const WORD_SPACINGS = [0, 0.08, 0.16, 0.24] as const;
export const SPACING_NAMES = ["Off", "A little", "More", "Most"] as const;

/** The settings keys, and their "nothing chosen" value as synced JSON (sync.ts: never sent until chosen). */
export const SPACING_KEYS = ["letterSpacing", "wordSpacing"] as const;
export const SPACING_OFF_JSON = "0";

/** A saved or synced value: one of the steps, anything else is off. */
export const cleanLetterSpacing = (x: unknown): number => LETTER_SPACINGS.find((s) => s === x) ?? 0;
export const cleanWordSpacing = (x: unknown): number => WORD_SPACINGS.find((s) => s === x) ?? 0;
