/** Feature flags. NEXT_PUBLIC_* values are inlined at build time. */
export const features = {
  /** "Ask in…" hand-off to Gemini / ChatGPT / Claude (Phase 3). */
  askInExternal: true,
  /**
   * Quran word by word (docs/quran-word-by-word-plan.md): AI-written English glosses under each Arabic word, in the
   * Interlinear panel. Off until the glosses are reviewed and my brother and Skylar say go; while off, one browser
   * can still try it with localStorage "va-quran-words" = "1" (src/lib/quran-words.ts).
   */
  quranWords: false,
} as const;
