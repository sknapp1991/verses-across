/** The reading text's typeface (Hebrew, Greek and Arabic keep their own). */
export type ReaderFont = "reading" | "literata" | "readable" | "serif" | "sans" | "mono";

/**
 * CSS font stacks for each ReaderFont (the "reading" face is Source Serif 4, loaded in the layout). Literata (Dec 2) is a
 * serif drawn for long reading on screens; the layout declares it without a preload, so its file is only fetched when
 * text uses it (this choice, or the Aa sample on the Font buttons).
 * In a module of its own (Dec 24) so the pre-paint script (theme-script.ts, via text-spacing.ts readingVarsJs) can use
 * it: settings.ts imports theme-script.ts, so theme-script.ts can't import settings.ts. settings.ts re-exports both.
 */
export const READER_FONTS: Record<ReaderFont, string> = {
  reading: "var(--font-serif)",
  literata: 'var(--font-literata), "Noto Serif", Georgia, serif',
  // Atkinson Hyperlegible (Dec 22, Braille Institute, OFL): letters drawn to be told apart (I l 1, O 0, b d p q). Self-hosted
  // in public/fonts, declared in globals.css; the browser fetches it only when text is set in it. Latin only: other
  // scripts fall through to the sans stack.
  readable: '"VA Atkinson Hyperlegible", var(--font-sans)',
  serif: 'Georgia, "Times New Roman", "Noto Serif", serif',
  sans: "var(--font-sans)",
  mono: 'ui-monospace, "Cascadia Mono", Consolas, "Courier New", monospace',
};
