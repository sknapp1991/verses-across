"use client";
/**
 * Display settings remembered on this device (localStorage). Small external store so
 * components read it with useSyncExternalStore (no hydration mismatch, no effects).
 * Phase 3 extends this; later it can sync to a user account.
 */
import { useEffect, useSyncExternalStore } from "react";
import { STORAGE_KEY } from "./theme-script";
import { touch } from "./stamps";
import { cleanTabs, isBookTab, MAX_TABS } from "./tab-kinds";
import { deviceMode, startMode, type OpenOn, type UiMode } from "./simple-home";
import { cleanRestDays, isStreakView, streakViewOf, type StreakView } from "./streak-view";
import { coloursNewsDue, paletteForcesDark, startAccent, startPalette, type UiAccent, type UiPalette } from "./palette";
import { cleanChoice, cleanOff, cleanOn, migrateOff, partsOf, scripturesCardDue, scopeOn, withParts } from "./my-scriptures";

/** A saved addonsOff, its newer parts taken from partsOff when that record exists (my-scriptures.ts incomingOff). */
const readOff = (p: object): string[] => {
  const r = p as { addonsOff?: unknown; partsOff?: unknown };
  return Array.isArray(r.partsOff) ? withParts(r.addonsOff, r.partsOff) : cleanOff(r.addonsOff);
};
import { isCanon, type Canon } from "./library-layers";
import { cleanLetterSpacing, cleanWordSpacing } from "./text-spacing";
import { cleanCustomPalette, cleanCustomTokens, CUSTOM_TOKENS_V, deriveAll, type CustomPalette, type CustomTokens } from "./custom-palette";
import { isUiLang, type UiLang } from "@/i18n/ui-lang-flag";

export type ViewMode = "column" | "stacked";
export type Theme = "light" | "dark" | "system";
/**
 * Whether a theme shows dark (the pre-paint THEME_INIT_SCRIPT in theme-script.ts repeats this rule as a string: keep them
 * alike). The Night look is always dark, whatever the theme (palette.ts paletteForcesDark).
 */
export const themeIsDark = (theme: Theme, osDark: boolean, palette?: UiPalette) =>
  paletteForcesDark(palette) || theme === "dark" || (theme === "system" && osDark);

/** A saved study setup ("template"): versions + how they look. */
export type TextAlign = "start" | "center" | "end" | "justify";
export type TextContrast = "soft" | "normal" | "strong";
// The reading typefaces live in reader-fonts.ts (the pre-paint script needs them too, and can't import this file).
import type { ReaderFont } from "./reader-fonts";
export { READER_FONTS, type ReaderFont } from "./reader-fonts";
/**
 * The verse text's colour under the contrast setting: Soft mixes it toward the page (the version's own colour,
 * or the inherited one), leaving verse numbers, red letters and highlights as they are.
 */
export function readerInk(color: string | undefined, contrast: TextContrast) {
  return contrast === "soft" ? `color-mix(in srgb, ${color ?? "currentColor"} 74%, var(--paper))` : color;
}
export const LINE_SPACINGS = { tight: 1.45, normal: 1.65, loose: 1.95 } as const;
export const PARA_SPACINGS = [0.4, 0.7, 1, 1.5, 2.2] as const; // × the usual space between verses

export type Setup = {
  id: string;
  name: string;
  work: string;
  versions: string[];
  view: ViewMode | null;
  fontSize: number;
  langColors: boolean;
  palette: Record<string, string>;
  versionColors: Record<string, string>;
  colWidth: number | null;
  colWidthLandscape: number | null;
  stackWidth: number | null;
};

export type Settings = {
  /** The whole app's zoom in percent, like a browser's (my brother's ticket c3ae6ef4): 100 = normal. */
  appZoom: number;
  /** null = automatic (Column on wide screens, Stacked on phones) */
  view: ViewMode | null;
  fontSize: number; // px
  theme: Theme;
  /** last chosen versions per work (in display order), used when the URL has no ?v= */
  versions: Record<string, string[]>;
  /** Column view: minimum column width in rem (null = automatic). Separate values for phone landscape. */
  colWidth: number | null;
  colWidthLandscape: number | null;
  /** Stacked view: maximum reading width in rem (null = automatic). */
  stackWidth: number | null;
  /** Colour each language's text differently (Stacked and Column views). */
  langColors: boolean;
  /** Per-language colour overrides, e.g. { es: "#dc2626" }. */
  palette: Record<string, string>;
  /** Per-version colours, e.g. { kjv: "#2563eb", web: "#059669" } — win over the language colour. */
  versionColors: Record<string, string>;
  /** Open reading tabs ("bible/mat/5") and the active one. */
  tabs: string[];
  /** Books by most recent use ("bible/mat"), to return to the last tab of a tradition. */
  tabsRecent: string[];
  /** Read-along: speech rate (0.5–2), chosen voice per language (voiceURI), keep going into the next chapter. */
  ttsRate: number;
  ttsVoices: Record<string, string>;
  /** Speed per language when several versions are read in turn (else ttsRate). */
  ttsRates: Record<string, number>;
  /** Recorded voice per version ("<version>/<voice>"), or "device" to use the device's voices. */
  ttsRecorded: Record<string, string>;
  ttsContinue: boolean;
  /** Keep the screen on while reading aloud (speech stops on most phones when the screen locks). */
  ttsKeepAwake: boolean;
  /** Keep going from a book's last chapter into the next book (with ttsContinue). */
  ttsContinueBook: boolean;
  /** Read aloud, "Say each…" (ticket c1ec4dc5): say the verse number, the chapter ("Exodus 1") and/or the book as it begins. */
  ttsSay: { verse: boolean; chapter: boolean; book: boolean };
  /** Listen to several versions: each verse in turn ("verse") or each whole chapter in turn ("chapter"). */
  ttsMix: string[];
  ttsMixOrder: "verse" | "chapter";
  /** Pause after each verse (press play for the next) instead of reading on. */
  ttsVerseStop: boolean;
  /** Highlight mode: tapping a verse paints it with this colour. */
  highlightMode: boolean;
  /** Words mode: tap a word for its meaning and the same word across versions. */
  wordMode: boolean;
  /** Reading levels: underline words from this CEFR level up ("archaic" = only old-fashioned words). */
  levelMarks: "off" | "B1" | "B2" | "C1" | "archaic";
  highlightColor: string;
  /** Extra highlight colours this reader added with "+" (ids of EXTRA_HIGHLIGHTS in study.ts; hub 74253cbe). */
  highlightExtra: string[];
  /** Cross-reference mode: tapping a verse shows similar verses. Where to look: its own religion and/or others (religion ids). */
  xrefMode: boolean;
  /** Desktop: width of the My Study / Search panel in px (null = default). */
  panelWidth: number | null;
  xrefSame: boolean;
  /** Cross references: also show the other side's (the Library's on a scripture, the Scriptures' on a book). */
  xrefOtherSide: boolean;
  /** Words of Jesus in red (versions that mark them). */
  redLetter: boolean;
  /** KJV+: a small Strong's number after each word that has one, in Bibles tagged with them (strongs-numbers.tsx). */
  strongsNums: boolean;
  xrefOthers: string[];
  /** Swipe sideways to change chapter: one finger, two fingers, or off. */
  chapterSwipe: "one" | "two" | "off";
  /** Continuous scroll: the next chapter follows below; scrolling into it moves on to it. */
  continuousScroll: boolean;
  /** The Library's books read as one long scroll (the next chapter follows below); on by default, its own switch. */
  continuousLibrary: boolean;
  /** Continuous scroll: a chapter scrolled past on into the next one is marked as studied. */
  autoStudied: boolean;
  /** Floating ‹ › chapter buttons (fade while scrolling). */
  floatingNav: boolean;
  /**
   * Book mood (book-mood.tsx, Dec 28): true (the default) follows the switch in book-mood-flag.ts (on for everyone once
   * the owner turns it on; until then this device's ?mood=1 preview); false hides the painting, the backdrop and the
   * book's colours. Per device; read before the first paint too (theme-script.ts sets html[data-mood]).
   */
  bookMood: boolean;
  /** Phone: a bottom tab bar (Read, Search, My Study, Guided, More; bottom-tabs.tsx). Off until the owner has tried it. */
  bottomTabs: boolean;
  /**
   * Show reading progress (Dec 15, calm by default): Simple's weekly dots, the level number and ring on the Progress
   * buttons, and the quiet level / badge toasts. On by default; off hides all of that. The Progress panel itself stays
   * one tap away. Per device.
   */
  showProgress: boolean;
  /**
   * The streak: Show, Quiet or Hidden (Dec 22, docs/psychology-for-people-and-ai.md b2.2), set beside "Show reading
   * progress". Null (never chosen) follows the mode: Simple Quiet, Advanced Show, and Quiet when "Show reading
   * progress" is off (as before). Read it through streak-view.ts streakViewOf / useStreakView. Synced (Fable, Dec 22: groups
   * sync, so linked devices must agree on what a group sees).
   */
  streakView: StreakView | null;
  /**
   * Translator's notes on AI translations (Dec 29, translation-notes.ts notesOn): a small "tn" after a verse with a note.
   * Null (never chosen) follows the mode: on in Advanced, off in Simple. Per device.
   */
  translatorNotes: boolean | null;
  /**
   * Rest days (Dec 22, Skylar: "a day grace period" for people who like streaks): how many missed days in any 7 a streak
   * skips over without breaking, used automatically. 0, 1 (default) or 2. Synced. See activity.ts streaks().
   */
  restDays: number;
  /**
   * Private mode (Skylar, Nov 10): nothing leaves this device. Ask AI is hidden, feedback becomes an email address to
   * copy, the anonymous reading counts stop, sync and study groups pause. Reading, audio, notes, word study and
   * offline downloads are unaffected (they never send anything). See src/lib/privacy.ts.
   */
  privateMode: boolean;
  /** Verse text alignment ("start" = left, or right for Hebrew and Arabic). */
  textAlign: TextAlign;
  /** Typeface, line spacing, space between verses (× the usual) and text contrast (hub 1e79e2c3, Nov 21). */
  readerFont: ReaderFont;
  lineSpacing: number;
  paraSpacing: number;
  textContrast: TextContrast;
  /** Letter and word spacing in em (Dec 22, text-spacing.ts): 0 = off (the default). Synced. */
  letterSpacing: number;
  wordSpacing: number;
  /** Saved setups, in the order they were made. */
  setups: Setup[];
  /** The saved setup last switched to (so changes can be saved back into it). */
  activeSetup: string | null;
  /**
   * Simple or Advanced (my brother, Nov 28): Simple hides the study tools (src/lib/mode.ts); nothing is deleted.
   * Per device (not synced). Read before the first paint too (theme-script.ts sets html[data-mode]).
   * A first visit starts by the device (Dec 1: Simple on a phone, Advanced on a computer or tablet; simple-home.ts
   * deviceMode); that is saved with the first setting saved, and a saved mode is never changed except by the reader.
   */
  uiMode: UiMode;
  /** What "/" opens (Dec 1): Home, or the chapter left off at. null = by mode (Simple: Home; Advanced: where I left off). Per device. */
  openOn: OpenOn | null;
  /**
   * The colour palette, the look (src/lib/palette.ts): Warm, Calm, Classic (Dec 1), Sepia or Night (Dec 2; Night is
   * always dark). A first visit starts on Warm; saved settings from before palettes existed start on Classic (their look
   * does not change); a saved choice always wins.
   * Per device, like the mode (not synced, so a new device's default can never replace a choice made elsewhere).
   * Read before the first paint too (theme-script.ts sets html[data-palette]).
   */
  uiPalette: UiPalette;
  /**
   * The Accent (Dec 2, palette.ts): one of six action colours over any look, or "auto" (the look's own). Per device, like
   * the palette. Read before the first paint too (theme-script.ts sets html[data-accent]; Auto sets none).
   */
  uiAccent: UiAccent;
  /**
   * The Custom look's own colours (Dec 2, custom-palette.ts): five picks for light and five for dark, each strictly
   * #rrggbb; null until the reader saves one. Per device, like the palette.
   */
  customPalette: CustomPalette | null;
  /** Every token derived from customPalette, light and dark, kept beside it so the pre-paint script only copies it. */
  customTokens: CustomTokens | null;
  /** Which version of the derivation made customTokens (custom-palette.ts CUSTOM_TOKENS_V): older ones are derived again. */
  customTokensV: number;
  /** The one-time "New: choose your colours" card (colours-news.tsx) has been seen or isn't for this reader. Per device. */
  coloursNewsSeen: boolean;
  /**
   * My scriptures (Dec 1, src/lib/my-scriptures.ts): the traditions (catalog religion ids) this reader wants to see in
   * the menu, Home's Explore row, the verse of the day, and first in themes and search. Empty = everything (the
   * default). Synced (SYNCED_SETTINGS). Verses Across only: Library Across ignores it.
   */
  myScriptures: string[];
  /**
   * The add-ons that are switched OFF inside the chosen traditions (my-scriptures.ts ADDONS: "christianity:deuterocanon"
   * = no Apocrypha & Deuterocanon shelves). [] (the default, and every setting saved before add-ons) = all on.
   * Synced (SYNCED_SETTINGS). Verses Across only.
   */
  addonsOff: string[];
  /**
   * Late add-ons (my-scriptures.ts LATE_ADDONS) the reader has on by their own choice, recorded at each save of a
   * choice; settings without it are from before the add-on (migrateOff then reads it as off for a narrowed choice).
   * Synced. Verses Across only.
   */
  addonsOn: string[];
  /**
   * The newer add-ons (Dec 31: the other traditions' parts) that are off, kept apart from addonsOff too, because an
   * older client strips their ids from addonsOff and syncs it back (my-scriptures.ts incomingOff, restoreDropped in
   * sync.ts). addonsOff always holds them as well; this is the record that survives. Synced. Verses Across only.
   */
  partsOff: string[];
  /** Home's one-time "Which scriptures do you read?" card has been answered or skipped (my-scriptures.ts scripturesCardDue). Per device. */
  scripturesAsked: boolean;
  /** Advanced: opening a tradition in the menu closes the others ("Keep one tradition open"); Simple always does. Per device. */
  libraryAccordion: boolean;
  /** Advanced: the menu shows every tradition's layers open (Beyond the canon, Teaching & commentary; library-layers.ts). Simple never does. Per device. */
  libraryLayersOpen: boolean;
  /**
   * "Which books are in your Bible?" (library-layers.ts CANONS): which of Christianity's shelves the menu shows as Scripture.
   * "any" (the default) is the menu as the catalog places it. Synced (SYNCED_SETTINGS). Verses Across only.
   */
  bibleCanon: Canon;
  /**
   * Interface language (Dec 28, i18n/ui-lang-flag.ts): the menus' and buttons' language, English (the default) or
   * Español, where the switch is available (everyone since Dec 28: i18n/ui-lang-flag.ts UI_LANG_DEFAULT_ON); scripture
   * text is never affected. Per device (not synced). Read before the first paint too.
   */
  uiLang: UiLang;
};
export type { OpenOn, UiMode, UiPalette };

export const FONT_MIN = 10;
export const FONT_MAX = 32;
export const COL_MIN = 10, COL_MAX = 40; // rem
export const STACK_MIN = 24, STACK_MAX = 100; // rem
/** Open book tabs kept (across every tradition); past this the oldest is closed (tab-kinds.ts). */
export { MAX_TABS };
export const TTS_RATE_MIN = 0.5, TTS_RATE_MAX = 2;

/** Colour-blind-friendly defaults (Okabe–Ito based), tuned for both themes via CSS mix. */
export const DEFAULT_PALETTE: Record<string, string> = {
  en: "", // base language keeps the normal text colour
  es: "#d55e00",
  fr: "#0072b2",
  it: "#009e73",
  pt: "#2b6cb0",
  de: "#7c3aed",
  ru: "#b45309",
  la: "#6b7280",
  el: "#0e7490",
  ar: "#be185d",
  he: "#4d7c0f",
  pi: "#a16207",
  sa: "#c2410c",
};

const DEFAULTS: Settings = {
  appZoom: 100,
  view: null,
  fontSize: 18,
  theme: "system",
  versions: {},
  colWidth: null,
  colWidthLandscape: null,
  stackWidth: null,
  langColors: false,
  palette: {},
  versionColors: {},
  tabs: [],
  tabsRecent: [],
  ttsRate: 1,
  ttsVoices: {},
  ttsRates: {},
  ttsRecorded: {},
  ttsContinue: true,
  ttsKeepAwake: true,
  ttsContinueBook: true,
  ttsSay: { verse: false, chapter: false, book: false },
  ttsMix: [],
  ttsMixOrder: "verse",
  ttsVerseStop: false,
  highlightMode: false,
  wordMode: false,
  levelMarks: "off",
  highlightColor: "yellow",
  highlightExtra: [],
  xrefMode: false,
  panelWidth: null,
  xrefSame: true,
  xrefOtherSide: false,
  redLetter: false,
  strongsNums: false,
  xrefOthers: [],
  chapterSwipe: "one",
  continuousScroll: false,
  continuousLibrary: true,
  autoStudied: true,
  floatingNav: true,
  bookMood: true,
  bottomTabs: true, // on by default on Verses Across phones (owner, Dec 15); an explicit false stays off
  showProgress: true,
  streakView: null,
  translatorNotes: null,
  restDays: 1,
  privateMode: false,
  textAlign: "start",
  readerFont: "reading",
  lineSpacing: LINE_SPACINGS.normal,
  paraSpacing: 1,
  textContrast: "normal",
  letterSpacing: 0,
  wordSpacing: 0,
  setups: [],
  activeSetup: null,
  uiMode: "advanced",
  openOn: null,
  uiPalette: "warm",
  uiAccent: "auto",
  customPalette: null,
  customTokens: null,
  customTokensV: CUSTOM_TOKENS_V,
  coloursNewsSeen: true,
  myScriptures: [],
  addonsOff: [],
  addonsOn: [],
  partsOff: [],
  scripturesAsked: true,
  libraryAccordion: false,
  libraryLayersOpen: false,
  bibleCanon: "any",
  uiLang: "en",
};

const num = (v: unknown, lo: number, hi: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null;

export const ZOOM_MIN = 70; // (my brother asked for 70; the Zoom buttons are px-sized, so they stay tappable)
export const ZOOM_MAX = 150;

/** simple-home.ts deviceMode, measured here (a first visit only). */
function firstVisitMode(): UiMode {
  try {
    return deviceMode(window.matchMedia("(pointer: coarse)").matches, window.screen.width, window.screen.height);
  } catch {
    return "advanced";
  }
}

/**
 * The look and Custom's colours from saved settings: the picks are validated strictly; the stored tokens are used when
 * every one is valid and they come from this version of the derivation (customTokensV), else they are derived again
 * from the picks (and saved, see snapshot). Custom without valid picks falls back to Classic (as the pre-paint script
 * does, palette.ts startPalette).
 */
let tokensStale = false;
function readCustom(p: Partial<Settings>): Pick<Settings, "uiPalette" | "customPalette" | "customTokens" | "customTokensV"> {
  const customPalette = cleanCustomPalette(p.customPalette);
  const stored = customPalette && p.customTokensV === CUSTOM_TOKENS_V ? cleanCustomTokens(p.customTokens) : null;
  const customTokens = customPalette ? (stored ?? deriveAll(customPalette)) : null;
  tokensStale = !!customPalette && !stored;
  const uiPalette = startPalette(p);
  return { uiPalette: uiPalette === "custom" && !customPalette ? "classic" : uiPalette, customPalette, customTokens, customTokensV: CUSTOM_TOKENS_V };
}

let current: Settings | null = null;
let pageTabsStale = false;
const listeners = new Set<() => void>();

function read(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    // A first visit: the mode by the device (the pre-paint script, theme-script.ts, uses the same rule)
    if (!raw) return { ...DEFAULTS, uiMode: firstVisitMode(), uiPalette: startPalette(null), coloursNewsSeen: !coloursNewsDue(null), scripturesAsked: !scripturesCardDue(null) };
    const p = JSON.parse(raw) as Partial<Settings>;
    // the Dec 9 article / lab tabs (tab-kinds.ts): dropped below, and saved without them at once (snapshot)
    pageTabsStale =
      "tabLabels" in p ||
      [p.tabs, p.tabsRecent].some((l) => Array.isArray(l) && l.some((t) => typeof t === "string" && !isBookTab(t)));
    return {
      appZoom: typeof p.appZoom === "number" ? Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(p.appZoom / 5) * 5)) : 100,
      view: p.view === "column" || p.view === "stacked" ? p.view : null,
      fontSize:
        typeof p.fontSize === "number" ? Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(p.fontSize))) : DEFAULTS.fontSize,
      theme: p.theme === "light" || p.theme === "dark" ? p.theme : "system",
      versions: p.versions && typeof p.versions === "object" ? p.versions : {},
      colWidth: num(p.colWidth, COL_MIN, COL_MAX),
      colWidthLandscape: num(p.colWidthLandscape, COL_MIN, COL_MAX),
      stackWidth: num(p.stackWidth, STACK_MIN, STACK_MAX),
      langColors: p.langColors === true,
      palette: p.palette && typeof p.palette === "object" ? p.palette : {},
      versionColors: p.versionColors && typeof p.versionColors === "object" ? p.versionColors : {},
      // (books only: an article or lab tab saved on Dec 9 is dropped here, and gone with the next save; tab-kinds.ts)
      tabs: Array.isArray(p.tabs) ? cleanTabs(p.tabs.filter((t): t is string => typeof t === "string")).slice(0, MAX_TABS) : [],
      tabsRecent: Array.isArray(p.tabsRecent) ? cleanTabs(p.tabsRecent.filter((t): t is string => typeof t === "string")).slice(0, MAX_TABS) : [],
      ttsRate: num(p.ttsRate, TTS_RATE_MIN, TTS_RATE_MAX) ?? 1,
      ttsVoices: p.ttsVoices && typeof p.ttsVoices === "object" ? p.ttsVoices : {},
      ttsRates: p.ttsRates && typeof p.ttsRates === "object" ? p.ttsRates : {},
      ttsRecorded: p.ttsRecorded && typeof p.ttsRecorded === "object" ? p.ttsRecorded : {},
      ttsContinue: p.ttsContinue !== false,
      ttsKeepAwake: p.ttsKeepAwake !== false,
      ttsContinueBook: (p as { ttsContinueBook?: unknown }).ttsContinueBook !== false,
      ttsSay: (() => {
        const x = (p as { ttsSay?: Partial<Record<"verse" | "chapter" | "book", unknown>> }).ttsSay ?? {};
        return { verse: x.verse === true, chapter: x.chapter === true, book: x.book === true };
      })(),
      ttsMix: Array.isArray(p.ttsMix) ? p.ttsMix.filter((x): x is string => typeof x === "string") : [],
      ttsMixOrder: p.ttsMixOrder === "chapter" ? "chapter" : "verse",
      ttsVerseStop: p.ttsVerseStop === true,
      highlightMode: p.highlightMode === true,
      wordMode: (p as { wordMode?: unknown }).wordMode === true,
      levelMarks: (["B1", "B2", "C1", "archaic"] as const).find((x) => x === (p as { levelMarks?: unknown }).levelMarks) ?? "off",
      highlightColor: typeof p.highlightColor === "string" ? p.highlightColor : "yellow",
      highlightExtra: Array.isArray(p.highlightExtra) ? [...new Set(p.highlightExtra.filter((x): x is string => typeof x === "string"))].slice(0, 12) : [],
      xrefMode: (p as { xrefMode?: unknown }).xrefMode === true,
      panelWidth: typeof (p as { panelWidth?: unknown }).panelWidth === "number" ? (p as { panelWidth: number }).panelWidth : null,
      xrefSame: (p as { xrefSame?: unknown }).xrefSame !== false,
      xrefOtherSide: (p as { xrefOtherSide?: unknown }).xrefOtherSide === true,
      redLetter: (p as { redLetter?: unknown }).redLetter === true,
      strongsNums: (p as { strongsNums?: unknown }).strongsNums === true,
      xrefOthers: Array.isArray((p as { xrefOthers?: unknown }).xrefOthers) ? ((p as { xrefOthers: unknown[] }).xrefOthers.filter((x) => typeof x === "string") as string[]) : [],
      chapterSwipe: p.chapterSwipe === "two" || p.chapterSwipe === "off" ? p.chapterSwipe : "one",
      continuousScroll: (p as { continuousScroll?: unknown }).continuousScroll === true,
      continuousLibrary: (p as { continuousLibrary?: unknown }).continuousLibrary !== false,
      autoStudied: (p as { autoStudied?: unknown }).autoStudied !== false,
      floatingNav: p.floatingNav !== false,
      bookMood: (p as { bookMood?: unknown }).bookMood !== false,
      bottomTabs: (p as { bottomTabs?: unknown }).bottomTabs !== false,
      showProgress: (p as { showProgress?: unknown }).showProgress !== false,
      streakView: isStreakView((p as { streakView?: unknown }).streakView) ? (p as { streakView: StreakView }).streakView : null,
      translatorNotes: typeof (p as { translatorNotes?: unknown }).translatorNotes === "boolean" ? (p as { translatorNotes: boolean }).translatorNotes : null,
      restDays: cleanRestDays((p as { restDays?: unknown }).restDays),
      privateMode: (p as { privateMode?: unknown }).privateMode === true,
      textAlign: (["center", "end", "justify"] as const).find((x) => x === (p as { textAlign?: unknown }).textAlign) ?? "start",
      readerFont: (["literata", "readable", "serif", "sans", "mono"] as const).find((x) => x === (p as { readerFont?: unknown }).readerFont) ?? "reading",
      lineSpacing: Object.values(LINE_SPACINGS).find((x) => x === (p as { lineSpacing?: unknown }).lineSpacing) ?? LINE_SPACINGS.normal,
      paraSpacing: PARA_SPACINGS.find((x) => x === (p as { paraSpacing?: unknown }).paraSpacing) ?? 1,
      textContrast: (["soft", "strong"] as const).find((x) => x === (p as { textContrast?: unknown }).textContrast) ?? "normal",
      letterSpacing: cleanLetterSpacing((p as { letterSpacing?: unknown }).letterSpacing),
      wordSpacing: cleanWordSpacing((p as { wordSpacing?: unknown }).wordSpacing),
      setups: Array.isArray(p.setups)
        ? p.setups.filter((x): x is Setup => !!x && typeof x.name === "string" && Array.isArray(x.versions)).slice(0, 30)
        : [],
      activeSetup: typeof p.activeSetup === "string" ? p.activeSetup : null,
      uiMode: startMode(p, "advanced"),
      openOn: (["home", "resume"] as const).find((x) => x === (p as { openOn?: unknown }).openOn) ?? null,
      ...readCustom(p),
      uiAccent: startAccent(p),
      coloursNewsSeen: !coloursNewsDue(p),
      myScriptures: cleanChoice((p as { myScriptures?: unknown }).myScriptures),
      // (a choice saved before a late add-on keeps it off: my-scriptures.ts migrateOff)
      // (the newer parts from their own record when there is one: my-scriptures.ts withParts)
      addonsOff: migrateOff(cleanChoice((p as { myScriptures?: unknown }).myScriptures), readOff(p), cleanOn((p as { addonsOn?: unknown }).addonsOn)),
      partsOff: partsOf(readOff(p)),
      addonsOn: cleanOn((p as { addonsOn?: unknown }).addonsOn),
      scripturesAsked: !scripturesCardDue(p),
      libraryAccordion: (p as { libraryAccordion?: unknown }).libraryAccordion === true,
      libraryLayersOpen: (p as { libraryLayersOpen?: unknown }).libraryLayersOpen === true,
      bibleCanon: cleanCanon((p as { bibleCanon?: unknown }).bibleCanon),
      uiLang: isUiLang((p as { uiLang?: unknown }).uiLang) ? (p as { uiLang: UiLang }).uiLang : "en",
    };
  } catch {
    // (storage unreadable or broken: the pre-paint script sets no palette either, which shows Classic)
    return { ...DEFAULTS, uiPalette: "classic" };
  }
}

function snapshot() {
  if (!current) {
    current = read();
    if (tokensStale) saveCurrent(); // (Custom's tokens were derived again: save them, so the next first paint has them)
    else if (pageTabsStale) saveCurrent(); // (old article / lab tabs left out: tab-kinds.ts)
  }
  return current;
}

function saveCurrent() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    /* private mode / storage full: keep in memory */
  }
}
/** Whether settings can be saved on this device (false: storage blocked or full, so they last for this visit only). */
export function settingsSaveWorks(): boolean {
  try {
    const k = `${STORAGE_KEY}:probe`;
    localStorage.setItem(k, "1");
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

/** Current settings, read straight from the store (use inside effects/handlers, not for rendering). */
export function getSettings(): Settings {
  return snapshot();
}

/** Settings that follow you to other devices with sync (sizes and layout stay per device; letter and word spacing follow, as an access need). */
export const SYNCED_SETTINGS = ["versions", "setups", "activeSetup", "palette", "versionColors", "langColors", "redLetter", "strongsNums", "levelMarks", "highlightColor", "highlightExtra", "theme", "xrefOthers", "xrefOtherSide", "ttsMix", "ttsMixOrder", "ttsRecorded", "myScriptures", "addonsOff", "addonsOn", "partsOff", "letterSpacing", "wordSpacing", "restDays", "bibleCanon", "streakView"] as const;

/** A saved or synced "Which books are in your Bible?" (anything unknown: "any"). */
export const cleanCanon = (x: unknown): Canon => (isCanon(x) ? x : "any");

export function updateSettings(patch: Partial<Settings>, fromSync = false) {
  current = { ...snapshot(), ...patch };
  if (!fromSync && SYNCED_SETTINGS.some((k) => k in patch)) touch("settings");
  saveCurrent();
  listeners.forEach((l) => l());
}

/** Picks a colour palette; picking one anywhere also counts as having seen the "choose your colours" card. */
export function setPalette(uiPalette: UiPalette) {
  updateSettings({ uiPalette, coloursNewsSeen: true });
}

/**
 * Saves the Custom look's colours (and their derived tokens) and switches to it. The reader stays on the light or dark
 * they were seeing: leaving Night (always dark) with the setting on light or system-light would otherwise flip the
 * page to light, so the setting becomes dark then. `osDark`: whether the device is dark now.
 */
export function setCustomPalette(customPalette: CustomPalette, osDark = false) {
  const s = snapshot();
  const keepDark = themeIsDark(s.theme, osDark, s.uiPalette) && !themeIsDark(s.theme, osDark, "custom");
  updateSettings({
    customPalette,
    customTokens: deriveAll(customPalette),
    customTokensV: CUSTOM_TOKENS_V,
    uiPalette: "custom",
    coloursNewsSeen: true,
    ...(keepDark ? { theme: "dark" as const } : {}),
  });
}
/** Deletes the Custom look's colours; if Custom was on, the look goes back to Warm. */
export function deleteCustomPalette() {
  const s = snapshot();
  updateSettings({ customPalette: null, customTokens: null, ...(s.uiPalette === "custom" ? { uiPalette: "warm" as const } : {}) });
}

/** Picks an Accent ("auto" = the look's own). */
export function setAccent(uiAccent: UiAccent) {
  updateSettings({ uiAccent });
}

/** Sets My scriptures ([] = everything); choosing anywhere also answers Home's one-time "Which scriptures" card. */
export function setMyScriptures(myScriptures: string[]) {
  const trads = cleanChoice(myScriptures);
  const s = getSettings();
  const off = migrateOff(trads, cleanOff(s.addonsOff), s.addonsOn);
  updateSettings({ myScriptures: trads, addonsOff: off, addonsOn: scopeOn(trads, off, s.addonsOn), partsOff: partsOf(off), scripturesAsked: true });
}
/** Sets the traditions and which of their add-ons are off in one save (the canon picker; presets also set the canon). */
export function setScriptureScope(myScriptures: string[], addonsOff: string[], asked = true) {
  // (the reader's own choice: what it shows of a late add-on is recorded as theirs, my-scriptures.ts scopeOn)
  const trads = cleanChoice(myScriptures);
  const off = cleanOff(addonsOff);
  updateSettings({ myScriptures: trads, addonsOff: off, addonsOn: scopeOn(trads, off, getSettings().addonsOn), partsOff: partsOf(off), ...(asked ? { scripturesAsked: true } : {}) });
}

/** Calls `l` on any settings change (this tab or another): for a store that derives one value from the settings (i18n/use-t.tsx). */
export function subscribeSettings(l: () => void) {
  return subscribe(l);
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      current = read();
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, snapshot, () => DEFAULTS);
}

const noSubscribe = () => () => {};
/**
 * Keeps html[data-palette] and html[data-accent] (none for Auto) in step with the settings (a pick, another tab, a
 * restore). The first paint already has them
 * (theme-script.ts); nothing is set until the page is in the browser, so the server's default never shows for a moment.
 * Used by app-shell.tsx and the Study lab's theme-toggle.tsx, beside the dark class.
 */
export function usePaletteSync() {
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const { uiPalette, uiAccent } = useSettings();
  useEffect(() => {
    if (mounted) document.documentElement.setAttribute("data-palette", uiPalette);
  }, [mounted, uiPalette]);
  useEffect(() => {
    if (!mounted) return;
    // (Custom's accent is one of its own picks: no Accent layer over it)
    if (uiAccent === "auto" || uiPalette === "custom") document.documentElement.removeAttribute("data-accent");
    else document.documentElement.setAttribute("data-accent", uiAccent);
  }, [mounted, uiAccent, uiPalette]);
}

const mediaSubscribers = new Map<string, (l: () => void) => () => void>();
function subscribeMedia(query: string) {
  let fn = mediaSubscribers.get(query);
  if (!fn) {
    fn = (l: () => void) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", l);
      return () => m.removeEventListener("change", l);
    };
    mediaSubscribers.set(query, fn);
  }
  return fn;
}

export function useMediaQuery(query: string, serverValue = false) {
  return useSyncExternalStore(
    subscribeMedia(query),
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

export const WIDE_QUERY = "(min-width: 768px) and (min-height: 501px)";
/** Under this width, beside the 288px menu, several columns come out 5-6 words wide (a tablet upright): the automatic view is stacked. */
export const NARROW_COLUMNS_QUERY = "(max-width: 999px)";
/** A phone turned sideways: wide enough for 2–3 columns but short. */
export const PHONE_LANDSCAPE_QUERY = "(orientation: landscape) and (max-height: 500px)";

export function languageColor(settings: Settings, lang: string): string | undefined {
  if (!settings.langColors) return undefined;
  return (settings.palette[lang] ?? DEFAULT_PALETTE[lang]) || undefined;
}

/** Text colour of a version: its own colour if set, else its language's (only while colours are on). */
export function versionColor(settings: Settings, v: { id: string; language: string }): string | undefined {
  if (!settings.langColors) return undefined;
  return settings.versionColors[v.id] || languageColor(settings, v.language);
}

/**
 * Effective view: the saved choice, or automatic by screen width: Columns on a computer (1000px and wider) and on a
 * phone turned sideways, else Stacked per verse (UX batch 4: a tablet upright gave 3 columns of 5-6 words). Choosing
 * Columns yourself always sticks.
 */
export function useViewMode(): ViewMode {
  const { view } = useSettings();
  const wide = useMediaQuery(WIDE_QUERY, true);
  const landscape = useMediaQuery(PHONE_LANDSCAPE_QUERY, false);
  const narrow = useMediaQuery(NARROW_COLUMNS_QUERY, false);
  return view ?? (landscape || (wide && !narrow) ? "column" : "stacked");
}

/** The streak setting in effect (Dec 22): Show, Quiet or Hidden. See streak-view.ts streakViewOf. */
export function useStreakView(): StreakView {
  return streakViewOf(useSettings());
}
export const getStreakView = (): StreakView => streakViewOf(getSettings());
