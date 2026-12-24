/**
 * Quran word by word (docs/quran-word-by-word-plan.md): which surahs have AI-written English glosses under each
 * Arabic word, and whether to show them. The glosses are built by scripts/quran-words/build.mts into
 * public/quran-words/<surah>.json (static files, like the site's other small data); scripts/test-quran-words.mts
 * checks this list against public/quran-words/index.json.
 */
import { features } from "./features";

/** The surahs glossed so far (the pilot: Al-Fatiha and the last three). */
export const QURAN_WORDS_SURAHS: readonly number[] = [1, 112, 113, 114];
/** One word: Arabic exactly as Tanzil writes it (pause signs kept), transliteration, English gloss, a note on the word. */
export type QuranWord = [arabic: string, translit: string, gloss: string, note?: string];
/** A built surah file, public/quran-words/<surah>.json: the credit travels with every copy. */
export type QuranWordsFile = { credit: string; verses: Record<string, QuranWord[]> };
export const QURAN_WORDS_KEY = "va-quran-words";

/** Shown to everyone once the flag is on; until then only in a browser that opted in (localStorage). */
export function quranWordsOn(): boolean {
  if (features.quranWords) return true;
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(QURAN_WORDS_KEY) === "1";
  } catch {
    return false;
  }
}
export const hasQuranWords = (chapter: number | undefined) => chapter !== undefined && QURAN_WORDS_SURAHS.indexOf(chapter) >= 0 && quranWordsOn();
export const quranWordsUrl = (chapter: number) => `/quran-words/${chapter}.json`;

/* The AI label and the credits: every place that shows them imports them from here (the view, the verse menu, the build). */
export const QURAN_WORDS_LABEL = "AI glosses";
/** The tag on a tapped word's card. */
export const QURAN_WORDS_TAG = "AI gloss";
/** The line above every verse's words. */
export const QURAN_WORDS_LINE = "The English under each word was written by AI from the Arabic. It may contain errors.";
/** The verse menu button's tooltip. */
export const QURAN_WORDS_MENU_TITLE = "This verse word by word in Arabic, with AI-written English glosses";
/** The full note (the credit's details, the tag's tooltip). */
export const QURAN_WORDS_NOTE =
  "The English under each word was written by AI (Claude) from the Arabic for Verses Across, then checked against Pickthall's, Rodwell's and Sale's translations. It aims to give each word's plain sense rather than an interpretation, and may contain errors: compare with the translations.";
/** Who wrote the glosses (the data files' by-line). */
export const QURAN_WORDS_BY = "AI glosses (Claude), checked against Pickthall, Rodwell and Sale";
/** The Arabic's source and licence (Tanzil's terms: credit, link, text unchanged). */
export const TANZIL = { name: "Tanzil Project, Quran Text (Uthmani)", url: "https://tanzil.net/" } as const;
export const TANZIL_LICENSE = { name: "CC BY 3.0", url: "https://creativecommons.org/licenses/by/3.0/", note: "verbatim text: shown unchanged, split only at its spaces" } as const;
/** The short notice carried inside each built surah file. */
export const QURAN_WORDS_CREDIT = `Arabic: ${TANZIL.name}, ${TANZIL.url}, ${TANZIL_LICENSE.name} (${TANZIL_LICENSE.url}), verbatim. English: ${QURAN_WORDS_BY}, for Verses Across; may contain errors. Transliteration made by rule.`;
