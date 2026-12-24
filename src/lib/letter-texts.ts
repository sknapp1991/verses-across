/**
 * The original-language texts Letters as numbers can count a verse from (hub fee6cfd5), as served in public/texts:
 * the Hebrew Bible (Westminster Leningrad Codex), the Greek New Testament (Textus Receptus) and the Quran (Tanzil,
 * Uthmani script). Plain data, safe in the browser and in scripts; the verses themselves are fetched only when asked.
 */
import type { Script } from "./letter-values";

export type LetterBook = { id: string; name: string };
export type LetterText = {
  id: "hebrew-bible" | "greek-nt" | "quran";
  script: Script;
  name: string;
  short: string;
  work: string;
  version: string;
  /** the reader's columns to open a verse in: an English one beside the original */
  read: string;
  books: LetterBook[];
};

const book = (s: string): LetterBook[] => s.split("|").map((x) => ({ id: x.split(":")[0], name: x.split(":")[1] }));

export const LETTER_TEXTS: LetterText[] = [
  {
    id: "hebrew-bible",
    script: "hebrew",
    name: "Hebrew Bible (Westminster Leningrad Codex)",
    short: "Hebrew Bible",
    work: "bible",
    version: "hebrew",
    read: "kjv,hebrew",
    books: book(
      "gen:Genesis|exo:Exodus|lev:Leviticus|num:Numbers|deu:Deuteronomy|jos:Joshua|jdg:Judges|rut:Ruth|1sa:1 Samuel|2sa:2 Samuel|1ki:1 Kings|2ki:2 Kings|1ch:1 Chronicles|2ch:2 Chronicles|ezr:Ezra|neh:Nehemiah|est:Esther|job:Job|psa:Psalms|pro:Proverbs|ecc:Ecclesiastes|sng:Song of Songs|isa:Isaiah|jer:Jeremiah|lam:Lamentations|ezk:Ezekiel|dan:Daniel|hos:Hosea|jol:Joel|amo:Amos|oba:Obadiah|jon:Jonah|mic:Micah|nam:Nahum|hab:Habakkuk|zep:Zephaniah|hag:Haggai|zec:Zechariah|mal:Malachi",
    ),
  },
  {
    id: "greek-nt",
    script: "greek",
    name: "Greek New Testament (Textus Receptus)",
    short: "Greek New Testament",
    work: "bible",
    version: "greek",
    read: "kjv,greek",
    books: book(
      "mat:Matthew|mrk:Mark|luk:Luke|jhn:John|act:Acts|rom:Romans|1co:1 Corinthians|2co:2 Corinthians|gal:Galatians|eph:Ephesians|php:Philippians|col:Colossians|1th:1 Thessalonians|2th:2 Thessalonians|1ti:1 Timothy|2ti:2 Timothy|tit:Titus|phm:Philemon|heb:Hebrews|jas:James|1pe:1 Peter|2pe:2 Peter|1jn:1 John|2jn:2 John|3jn:3 John|jud:Jude|rev:Revelation",
    ),
  },
  {
    id: "quran",
    script: "arabic",
    name: "Quran (Tanzil, Uthmani script)",
    short: "Quran",
    work: "quran",
    version: "tanzil",
    read: "pickthall,tanzil",
    books: [{ id: "quran", name: "Quran" }],
  },
];

export const LETTER_TEXT_OF: Record<Script, LetterText> = { hebrew: LETTER_TEXTS[0], greek: LETTER_TEXTS[1], arabic: LETTER_TEXTS[2] };

/** A verse's name, e.g. "Genesis 1:1" or "Quran 1:1". */
export function letterRefName(t: LetterText, book: string, chapter: number, verse?: string) {
  const name = t.books.find((b) => b.id === book)?.name ?? book;
  return `${name} ${chapter}${verse ? `:${verse}` : ""}`;
}

/** Where to read it: the reader with an English column beside the original. */
export const letterReadHref = (t: LetterText, book: string, chapter: number, verse?: string) =>
  `/read/${t.work}/${book}/${chapter}?v=${t.read}${verse ? `#v${verse}` : ""}`;
