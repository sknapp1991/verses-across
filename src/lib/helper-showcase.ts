/**
 * Showing readers that the helper (Ask) can take them places (Skylar, Dec 3: "not sure how to navigate? ask me and I
 * can pull it up for you and show you how"). Quiet, in context, phones first, minimal popups. Plain functions and
 * data: no React, no storage, so scripts/test-helper-showcase.mts can check them.
 *
 *  - The helper's empty state: one line and a few example questions as chips that send at once (helperChips, chosen by
 *    Simple or Advanced, Verses Across or Library Across, and whether a chapter is open). Private mode: no helper, no chips.
 *  - A one-time bubble by the Ask button (askHintDue): "Lost? Ask me. I'll pull it up." At most on 3 visits, for readers
 *    who haven't used Ask; only on Home, after ~6 s there (never mid-reading); never with another note or card on screen; never again once Ask was used or the bubble was closed; never
 *    when this device's storage can't be read or written (Safari with storage blocked would show it every visit).
 *  - Gentle nudges that open Ask with a question filled in (findPrompt, notFoundPrompt, SHOW_AROUND).
 */

export const EMPTY_LINE = "Not sure where something is? Ask me and I'll take you there.";
export const HINT_TEXT = "Lost? Ask me. I'll pull it up.";

/* ---------- the chips ---------- */

export type ChipContext = { simple: boolean; library: boolean; inChapter: boolean };

/**
 * The example questions in the empty helper (4 to 6), each a real thing the helper can do: open a chapter, a setting,
 * a plan, versions side by side. Simple: one version at a time, so nothing about columns; Advanced: comparing.
 * Library Across: books, not scriptures. A chapter open adds a question about it first.
 */
export function helperChips({ simple, library, inChapter }: ChipContext): string[] {
  const here: string[] = inChapter ? [library ? "Summarize this chapter" : simple ? "Explain this chapter simply" : "Why do the translations differ here?"] : [];
  const rest = library
    ? simple
      ? ["Take me to Pride and Prejudice", "Where do I change the text size?", "Find me a poem about the sea", "Make me a 7-day plan of short stories"]
      : ["Take me to Pride and Prejudice", "Where do I change the colours?", "Find me a poem about the sea", "Show me a book with its translation beside it", "Make me a 7-day plan of short stories"]
    : simple
      ? ["Take me to Psalm 23", "Where do I change the text size?", "Make me a 7-day plan on forgiveness", "What does John 3:16 say in Spanish?"]
      : ["Take me to Psalm 23", "Where do I change the colours?", "Show me the Quran beside the Bible", "Make me a 7-day plan on forgiveness", "What does John 3:16 say in Spanish?"];
  return [...here, ...rest].slice(0, 6);
}

/* ---------- the bubble by the Ask button ---------- */

/** What this device remembers about the bubble (localStorage, va-ask-hint:v1). */
export type HintStore = { shown: number; closed: boolean };
export const HINT_MAX_VISITS = 3;
/**
 * Only on Home, never mid-reading, after this long on it (visible time). Later than the tour's 4 s auto-open
 * (tour.tsx useAutoOpen) and the backup nudge's 4 s (backup-nudge.tsx), so when either comes up first the bubble
 * stays away for that Home visit (one note at a time).
 */
export const HINT_HOME_MS = 6000;
/** It fades by itself after this long. */
export const HINT_SHOW_MS = 8000;

/** A saved value, cleaned: anything odd counts as a fresh start (never as "closed", never a crash). */
export function cleanHintStore(v: unknown): HintStore {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  const shown = typeof o.shown === "number" && Number.isFinite(o.shown) ? Math.max(0, Math.floor(o.shown)) : 0;
  return { shown, closed: o.closed === true };
}

export type HintState = {
  /** null: this device's storage couldn't be read (or written): never show. */
  store: HintStore | null;
  /** The helper has been opened on this device before (Ask used). */
  askUsed: boolean;
  /** Already shown in this visit (once per visit). */
  shownThisVisit: boolean;
  /** The helper is on (a service set up, not Private mode) and its window is closed. */
  helperReady: boolean;
  helperOpen: boolean;
  /** Another note or card is on screen (the colours news, the install card, the tour, Home's scriptures card, Simple's heads-up, any dialog). */
  otherNote: boolean;
  onHome: boolean;
  /** How long this page has been open (ms). */
  msOnPage: number;
};

/** Whether the bubble shows now. */
export function askHintDue(s: HintState): boolean {
  if (!s.store || s.store.closed || s.store.shown >= HINT_MAX_VISITS) return false;
  if (s.askUsed || s.shownThisVisit || !s.helperReady || s.helperOpen || s.otherNote) return false;
  return s.onHome && s.msOnPage >= HINT_HOME_MS;
}

/** Home is "/" (the site's address) and "/read" (the app's own Home). */
export const isHomePath = (path: string) => path === "/" || path === "/read" || path === "/read/";

/** What another note or card on screen looks like in the page (checked before and while the bubble shows). */
export const OTHER_NOTE_SELECTOR = 'dialog[open], [role=dialog], .news-card, .install-card, [data-one-note], .toast, [aria-label="Read aloud"]';

/* ---------- the nudges ---------- */

/** The menu's search found no book: Ask, with their words in it. */
export function findPrompt(q: string): string {
  const t = q.replace(/\s+/g, " ").trim().slice(0, 200);
  return t ? `Help me find "${t}"` : "";
}

/** A page that isn't here: Ask, with the address they tried. */
export function notFoundPrompt(path: string): string {
  const p = path.replace(/\s+/g, "").slice(0, 200);
  return p && p !== "/" ? `I tried to open ${p} and it isn't here. Can you help me find what I was looking for?` : "Can you help me find what I was looking for?";
}

/** Settings → About & help (sent at once). */
export const SHOW_AROUND = "Show me around: what can I do here, and where is everything?";

/**
 * The interviews (owner idea, Dec 15): "Build my plan" (Guided reading) and "Help me set up" (Home for a new reader,
 * Settings → About & help) open the helper with these, sent at once; the helper then asks a few tap-answer questions
 * (ask_choice) and ends with a preview or a confirm card, never a change by itself. Verses Across only.
 */
export const BUILD_PLAN_PROMPT = "Help me build a reading plan. Ask me a few quick questions first.";
export const SET_ME_UP_PROMPT = "Help me set up the app for me. Ask me a few quick questions first.";

/** The address that opens the app's Home with Ask and a question filled in (the not-found page has no helper of its own). */
export const askHref = (prefill: string) => `/read?ask=${encodeURIComponent(prefill.slice(0, 400))}`;
/** The question from such an address (?ask=…), or "". */
export function askFromSearch(search: string): string {
  try {
    return (new URLSearchParams(search).get("ask") ?? "").replace(/\s+/g, " ").trim().slice(0, 400);
  } catch {
    return "";
  }
}
