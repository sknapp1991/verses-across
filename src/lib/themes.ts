/**
 * Themes (TH): ~60 themes traced across every tradition and the Library's books, built by
 * scripts/themes/build.py from the cross references' embeddings into public/themes/ (static files).
 * The theme descriptions were written with AI; the passages are the texts' own words, found by similarity.
 */
import { findBook } from "./catalog";
import { passageRef } from "./passage-ref";

/**
 * `chosen`: picked in a review as one of the tradition's classic passages on the theme, read in its text
 * (data/themes-curation.json pins; scripts/themes/pick.py); the rest were found by AI comparing meaning. `ai`: its words
 * are from an AI translation (labelled so on the page).
 */
export type ThemePassage = { ref: string; text: string; score: number; chosen?: true; ai?: true };
export type ThemeSummary = { id: string; name: string; group: string; text: string; side: "scriptures" | "library"; traditions: number; books: number; passages: number };
export type Theme = Omit<ThemeSummary, "traditions" | "books" | "passages"> & {
  traditions: { id: string; name: string; passages: ThemePassage[] }[];
  books: { work: string; title: string; shelf: string; passages: ThemePassage[] }[];
  /** Traditions with nothing on this theme on the site (data/themes-curation.json "hide"), named on the page. */
  hidden?: string[];
};
/** A theme trimmed to what its page shows at first, with how many more each list has (server-rendered, themes-server.ts). */
export type SeedPassage = Pick<ThemePassage, "ref" | "text" | "chosen" | "ai">;
export type ThemeSeed = Omit<Theme, "traditions" | "books"> & {
  traditions: { id: string; name: string; passages: SeedPassage[]; more: number }[];
  books: { work: string; title: string; passages: SeedPassage[]; more: number }[];
};
/** Philosophy and psychology: on a theme page in their own section after the scriptures (not "In the scriptures"). */
export const THOUGHT_TRADITIONS = new Set(["secular", "psychology"]);
/** Passages shown at first per tradition / per book (the rest sit behind "N more"). */
export const SHOWN_PER_TRADITION = 4;
export const SHOWN_PER_BOOK = 1;

/** "bible/gen/1:3" → its parts, a label ("Genesis 1:3") and where it opens. */
export function parseRef(ref: string) {
  const m = /^([^/]+)\/([^/]+)\/(\d+):(.+)$/.exec(ref);
  if (!m) return null;
  const [, work, book, ch, verse] = m;
  const chapter = Number(ch);
  const entry = findBook(work, book);
  return { work, book, chapter, verse, label: passageRef({ work, book, chapter }, verse), bookName: entry?.name ?? book };
}

const themeP = new Map<string, Promise<Theme>>();
export function loadTheme(id: string) {
  if (!themeP.has(id))
    themeP.set(
      id,
      fetch(`/themes/${encodeURIComponent(id)}.json`)
        .then((r) => {
          if (!r.ok) throw new Error("This theme couldn't be loaded.");
          return r.json() as Promise<Theme>;
        })
        .catch((e: Error) => {
          themeP.delete(id);
          throw e;
        }),
    );
  return themeP.get(id)!;
}

type ThemeRefs = Record<string, string[]>;
let refsP: Promise<ThemeRefs> | null = null;
/** How long refs.json (~59 KB gzipped) may take before the load counts as failed: generous, so a slow phone still gets it. */
export const REFS_TIMEOUT_MS = 30000;
/**
 * The same, but a failed load is an error (the Study Lab drawer says so rather than "nothing here"). A failed or hung
 * load isn't kept: the next call fetches again.
 */
export function loadThemeRefsStrict(timeoutMs: number = REFS_TIMEOUT_MS) {
  if (!refsP) {
    const stop = new AbortController();
    const slow = setTimeout(() => stop.abort(), timeoutMs);
    refsP = fetch("/themes/refs.json", { signal: stop.signal })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<ThemeRefs>;
      })
      .finally(() => clearTimeout(slow));
    const mine = refsP;
    mine.catch(() => {
      if (refsP === mine) refsP = null;
    });
  }
  return refsP;
}
/** Which themes a passage is one of the strongest examples of ("bible/gen/1:3" → ["creation", "light-darkness"]). */
export function loadThemeRefs() {
  return loadThemeRefsStrict().catch(() => ({}) as ThemeRefs);
}

let namesP: Promise<Record<string, string>> | null = null;
/** Theme id → name, without the descriptions in index.json (written by scripts/themes/build.py). */
export function loadThemeNames() {
  if (!namesP) {
    namesP = fetch("/themes/names.json").then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<Record<string, string>>;
    });
    namesP.catch(() => {
      namesP = null;
    });
  }
  return namesP;
}

let indexP: Promise<ThemeSummary[]> | null = null;
/** The list of themes (names for the chips). */
export function loadThemeIndex() {
  return (indexP ??= fetch("/themes/index.json")
    .then((r) => (r.ok ? (r.json() as Promise<ThemeSummary[]>) : []))
    .catch(() => {
      indexP = null;
      return [] as ThemeSummary[];
    }));
}
