/**
 * Verse of the day: a list of well-known, short passages from the traditions in the library, one per day (the same
 * for everyone on a given date, in turn through the list).
 *
 * Two lists: LIST_V1 (the original 40) is what every date before Mon 21 Dec 2026 shows, exactly as it always did
 * (daily shorts were already scheduled from it). From that day on LIST (v2: those 40 plus about 85 more, in an order
 * that rotates across traditions) is used, counted from its start, so 21 Dec 2026 is LIST[0].
 * scripts/make-shorts.mjs reads both arrays from this file by their `const LIST_V1` / `const LIST` lines: keep those.
 */
import type { BookRef } from "./catalog";
import { dailyFrom } from "./my-scriptures";

export type Daily = BookRef & { verse: string };

const LIST_V1: Daily[] = [
  { work: "bible", book: "jhn", chapter: 3, verse: "16" },
  { work: "dhammapada", book: "dhp", chapter: 1, verse: "5" },
  { work: "quran", book: "quran", chapter: 2, verse: "255" },
  { work: "gita", book: "gita", chapter: 2, verse: "47" },
  { work: "bible", book: "psa", chapter: 23, verse: "1" },
  { work: "tanakh", book: "mic", chapter: 6, verse: "8" },
  { work: "yoga-sutras", book: "ys", chapter: 1, verse: "2" },
  { work: "bible", book: "mat", chapter: 5, verse: "9" },
  { work: "dhammapada", book: "dhp", chapter: 1, verse: "1" },
  { work: "quran", book: "quran", chapter: 94, verse: "5" },
  { work: "gita", book: "gita", chapter: 6, verse: "5" },
  { work: "bible", book: "1co", chapter: 13, verse: "4" },
  { work: "tanakh", book: "deu", chapter: 6, verse: "4" },
  { work: "bible", book: "pro", chapter: 3, verse: "5" },
  { work: "dhammapada", book: "dhp", chapter: 8, verse: "103" },
  { work: "quran", book: "quran", chapter: 49, verse: "13" },
  { work: "gita", book: "gita", chapter: 18, verse: "66" },
  { work: "bible", book: "rom", chapter: 8, verse: "28" },
  { work: "tanakh", book: "psa", chapter: 46, verse: "11" },
  { work: "bible", book: "isa", chapter: 40, verse: "31" },
  { work: "dhammapada", book: "dhp", chapter: 15, verse: "204" },
  { work: "quran", book: "quran", chapter: 2, verse: "286" },
  { work: "gita", book: "gita", chapter: 4, verse: "7" },
  { work: "bible", book: "mat", chapter: 6, verse: "34" },
  { work: "yoga-sutras", book: "ys", chapter: 2, verse: "46" },
  { work: "bible", book: "php", chapter: 4, verse: "13" },
  { work: "tanakh", book: "ecc", chapter: 3, verse: "1" },
  { work: "dhammapada", book: "dhp", chapter: 17, verse: "223" },
  { work: "quran", book: "quran", chapter: 13, verse: "28" },
  { work: "gita", book: "gita", chapter: 2, verse: "20" },
  { work: "bible", book: "jhn", chapter: 14, verse: "27" },
  { work: "bible", book: "gal", chapter: 5, verse: "22" },
  { work: "mishnah", book: "pirkei-avot", chapter: 1, verse: "14" },
  { work: "enoch", book: "1en", chapter: 1, verse: "8" },
  { work: "thomas", book: "gth", chapter: 1, verse: "3" },
  { work: "upanishads", book: "isha", chapter: 1, verse: "1" },
  { work: "vedas", book: "rv10", chapter: 129, verse: "1" },
];

/** Day number (days since 1970-01-01, UTC of the local date) of Mon 21 Dec 2026: the first day of LIST (v2). */
export const LIST_V2_START = Math.floor(Date.UTC(2026, 11, 21) / 86_400_000);

const LIST: Daily[] = [
  { work: "quran", book: "quran", chapter: 93, verse: "5" },
  { work: "dhammapada", book: "dhp", chapter: 15, verse: "201" },
  { work: "bible", book: "psa", chapter: 118, verse: "24" },
  { work: "gita", book: "gita", chapter: 6, verse: "35" },
  { work: "tanakh", book: "amo", chapter: 5, verse: "24" },
  { work: "bible", book: "mat", chapter: 7, verse: "7" },
  { work: "mishnah", book: "pirkei-avot", chapter: 1, verse: "15" },
  { work: "vedas", book: "rv10", chapter: 191, verse: "4" },
  { work: "yoga-sutras", book: "ys", chapter: 2, verse: "42" },
  { work: "bible", book: "jhn", chapter: 13, verse: "34" },
  { work: "thomas", book: "gth", chapter: 1, verse: "70" },
  { work: "quran", book: "quran", chapter: 29, verse: "69" },
  { work: "dhammapada", book: "dhp", chapter: 15, verse: "204" },
  { work: "bible", book: "jos", chapter: 1, verse: "9" },
  { work: "tanakh", book: "psa", chapter: 133, verse: "1" },
  { work: "gita", book: "gita", chapter: 9, verse: "26" },
  { work: "tao-te-ching", book: "ttc", chapter: 33, verse: "1" },
  { work: "bible", book: "gal", chapter: 6, verse: "9" },
  { work: "upanishads", book: "katha", chapter: 2, verse: "20" },
  { work: "quran", book: "quran", chapter: 1, verse: "1" },
  { work: "analects", book: "analects", chapter: 2, verse: "17" },
  { work: "dhammapada", book: "dhp", chapter: 1, verse: "1" },
  { work: "bible", book: "1co", chapter: 13, verse: "4" },
  { work: "tanakh", book: "mic", chapter: 6, verse: "8" },
  { work: "gita", book: "gita", chapter: 18, verse: "66" },
  { work: "bible", book: "mat", chapter: 22, verse: "39" },
  { work: "hidden-words", book: "hw", chapter: 1, verse: "11" },
  { work: "quran", book: "quran", chapter: 41, verse: "34" },
  { work: "bible", book: "gal", chapter: 5, verse: "22" },
  { work: "ggs", book: "opening-banis-japji-so-dar-sohila", chapter: 1, verse: "4" },
  { work: "meditations", book: "med", chapter: 10, verse: "16" },
  { work: "dhammapada", book: "dhp", chapter: 1, verse: "5" },
  { work: "tanakh", book: "psa", chapter: 46, verse: "11" },
  { work: "bible", book: "isa", chapter: 41, verse: "10" },
  { work: "gita", book: "gita", chapter: 4, verse: "7" },
  { work: "enoch", book: "1en", chapter: 1, verse: "8" },
  { work: "quran", book: "quran", chapter: 2, verse: "186" },
  { work: "bible", book: "luk", chapter: 6, verse: "31" },
  { work: "mishnah", book: "pirkei-avot", chapter: 4, verse: "3" },
  { work: "yoga-sutras", book: "ys", chapter: 1, verse: "33" },
  { work: "dhammapada", book: "dhp", chapter: 9, verse: "122" },
  { work: "bible", book: "heb", chapter: 11, verse: "1" },
  { work: "quran", book: "quran", chapter: 13, verse: "28" },
  { work: "gita", book: "gita", chapter: 4, verse: "11" },
  { work: "tanakh", book: "deu", chapter: 30, verse: "19" },
  { work: "bible", book: "mat", chapter: 5, verse: "9" },
  { work: "tao-te-ching", book: "ttc", chapter: 71, verse: "1" },
  { work: "vedas", book: "rv10", chapter: 129, verse: "1" },
  { work: "dhammapada", book: "dhp", chapter: 9, verse: "116" },
  { work: "bible", book: "isa", chapter: 40, verse: "31" },
  { work: "thomas", book: "gth", chapter: 1, verse: "3" },
  { work: "quran", book: "quran", chapter: 94, verse: "5" },
  { work: "tanakh", book: "pro", chapter: 15, verse: "1" },
  { work: "bible", book: "1jn", chapter: 4, verse: "8" },
  { work: "gita", book: "gita", chapter: 2, verse: "47" },
  { work: "mishnah", book: "pirkei-avot", chapter: 1, verse: "14" },
  { work: "bible", book: "psa", chapter: 139, verse: "14" },
  { work: "quran", book: "quran", chapter: 16, verse: "90" },
  { work: "dhammapada", book: "dhp", chapter: 3, verse: "35" },
  { work: "analects", book: "analects", chapter: 4, verse: "17" },
  { work: "bible", book: "jhn", chapter: 8, verse: "12" },
  { work: "yoga-sutras", book: "ys", chapter: 2, verse: "35" },
  { work: "upanishads", book: "isha", chapter: 1, verse: "6" },
  { work: "gita", book: "gita", chapter: 4, verse: "38" },
  { work: "tanakh", book: "deu", chapter: 6, verse: "4" },
  { work: "bible", book: "psa", chapter: 34, verse: "8" },
  { work: "quran", book: "quran", chapter: 2, verse: "255" },
  { work: "dhammapada", book: "dhp", chapter: 8, verse: "100" },
  { work: "bible", book: "pro", chapter: 3, verse: "5" },
  { work: "gita", book: "gita", chapter: 2, verse: "70" },
  { work: "tanakh", book: "ecc", chapter: 3, verse: "1" },
  { work: "bible", book: "lam", chapter: 3, verse: "22" },
  { work: "thomas", book: "gth", chapter: 1, verse: "94" },
  { work: "tao-te-ching", book: "ttc", chapter: 8, verse: "1" },
  { work: "quran", book: "quran", chapter: 2, verse: "286" },
  { work: "dhammapada", book: "dhp", chapter: 12, verse: "160" },
  { work: "bible", book: "2ti", chapter: 1, verse: "7" },
  { work: "vedas", book: "rv1", chapter: 164, verse: "46" },
  { work: "hidden-words", book: "hw", chapter: 1, verse: "1" },
  { work: "bible", book: "php", chapter: 4, verse: "13" },
  { work: "quran", book: "quran", chapter: 2, verse: "256" },
  { work: "tanakh", book: "lev", chapter: 19, verse: "18" },
  { work: "gita", book: "gita", chapter: 2, verse: "48" },
  { work: "dhammapada", book: "dhp", chapter: 1, verse: "2" },
  { work: "bible", book: "rom", chapter: 8, verse: "28" },
  { work: "mishnah", book: "pirkei-avot", chapter: 1, verse: "18" },
  { work: "enoch", book: "1en", chapter: 5, verse: "1" },
  { work: "bible", book: "psa", chapter: 119, verse: "105" },
  { work: "yoga-sutras", book: "ys", chapter: 2, verse: "46" },
  { work: "quran", book: "quran", chapter: 2, verse: "153" },
  { work: "gita", book: "gita", chapter: 9, verse: "22" },
  { work: "bible", book: "jhn", chapter: 3, verse: "16" },
  { work: "tanakh", book: "zec", chapter: 4, verse: "6" },
  { work: "dhammapada", book: "dhp", chapter: 15, verse: "197" },
  { work: "bible", book: "psa", chapter: 121, verse: "1" },
  { work: "ggs", book: "opening-banis-japji-so-dar-sohila", chapter: 1, verse: "1" },
  { work: "quran", book: "quran", chapter: 55, verse: "13" },
  { work: "meditations", book: "med", chapter: 6, verse: "6" },
  { work: "bible", book: "jas", chapter: 1, verse: "5" },
  { work: "tanakh", book: "psa", chapter: 30, verse: "6" },
  { work: "gita", book: "gita", chapter: 2, verse: "20" },
  { work: "dhammapada", book: "dhp", chapter: 14, verse: "183" },
  { work: "bible", book: "jhn", chapter: 14, verse: "27" },
  { work: "upanishads", book: "isha", chapter: 1, verse: "1" },
  { work: "analects", book: "analects", chapter: 15, verse: "23" },
  { work: "quran", book: "quran", chapter: 2, verse: "152" },
  { work: "bible", book: "psa", chapter: 23, verse: "1" },
  { work: "vedas", book: "rv1", chapter: 89, verse: "1" },
  { work: "gita", book: "gita", chapter: 6, verse: "30" },
  { work: "tao-te-ching", book: "ttc", chapter: 22, verse: "1" },
  { work: "tanakh", book: "isa", chapter: 2, verse: "4" },
  { work: "bible", book: "mat", chapter: 11, verse: "28" },
  { work: "dhammapada", book: "dhp", chapter: 17, verse: "223" },
  { work: "quran", book: "quran", chapter: 49, verse: "13" },
  { work: "yoga-sutras", book: "ys", chapter: 1, verse: "2" },
  { work: "bible", book: "psa", chapter: 46, verse: "10" },
  { work: "thomas", book: "gth", chapter: 1, verse: "25" },
  { work: "mishnah", book: "pirkei-avot", chapter: 1, verse: "12" },
  { work: "bible", book: "jer", chapter: 29, verse: "11" },
  { work: "gita", book: "gita", chapter: 6, verse: "5" },
  { work: "dhammapada", book: "dhp", chapter: 8, verse: "103" },
  { work: "tanakh", book: "num", chapter: 6, verse: "26" },
  { work: "quran", book: "quran", chapter: 7, verse: "199" },
  { work: "bible", book: "mat", chapter: 6, verse: "34" },
];

/**
 * Today's passage (local date). With My scriptures (`chosen`, religion ids; `religionsOf` gives a work's), from the
 * chosen traditions' passages when the list has any (my-scriptures.ts dailyFrom); else from the whole list.
 */
export function dailyVerse(date = new Date(), chosen: readonly string[] = [], religionsOf: (work: string) => readonly string[] = () => []): Daily {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return dailyOnDay(day, chosen, religionsOf);
}
/** The passage for a day number: the v1 list (and its count from day 0) before 21 Dec 2026, else v2 counted from that day. */
export function dailyOnDay(day: number, chosen: readonly string[] = [], religionsOf: (work: string) => readonly string[] = () => []): Daily {
  return day < LIST_V2_START ? dailyFrom(LIST_V1, day, chosen, religionsOf) : dailyFrom(LIST, day - LIST_V2_START, chosen, religionsOf);
}
/** The lists themselves (scripts/test-simple-mode.mts, scripts/check-daily-list.mts): DAILY_LIST is the current (v2) one. */
export const DAILY_LIST: readonly Daily[] = LIST;
export const DAILY_LIST_V1: readonly Daily[] = LIST_V1;
export const todayKey = (date = new Date()) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

/* ---------- the day's text, precomputed (test round Dec 28: Home's verse came from a 122 KB book file) ---------- */

/**
 * A short fingerprint of the current list (FNV-1a over its entries): the folder public/daily/<hash>/ holds one small
 * file per entry, so a changed list gets a new folder and an old cached file can never be read for the wrong verse.
 */
export const DAILY_HASH = (() => {
  let h = 0x811c9dc5;
  const s = LIST.map((d) => `${d.work}/${d.book}/${d.chapter}/${d.verse}`).join("|");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
})();

/**
 * One entry's file (scripts/build-daily-verses.mts): the passage and its text in each English version of the work
 * (and the default one), so Home shows the verse from a ~1 KB file instead of the whole book.
 */
export type DailyFile = { work: string; book: string; chapter: number; verse: string; t: Record<string, string> };

/** The address of a passage's small file (public/daily/<hash>/<n>.json), or null when it isn't in the current list. */
export function dailyFileUrl(d: Daily): string | null {
  for (let i = 0; i < LIST.length; i++) {
    const x = LIST[i];
    if (x.work === d.work && x.book === d.book && x.chapter === d.chapter && x.verse === d.verse) return `/daily/${DAILY_HASH}/${i}.json`;
  }
  return null;
}

/** The text of `d` in `version` from its small file, when the file is that passage's and has that version. */
export function textFromDailyFile(file: unknown, d: Daily, version: string): string | undefined {
  const f = file as Partial<DailyFile> | null;
  if (!f || f.work !== d.work || f.book !== d.book || f.chapter !== d.chapter || f.verse !== d.verse || !f.t) return undefined;
  const t = f.t[version];
  return typeof t === "string" && t ? t : undefined;
}
