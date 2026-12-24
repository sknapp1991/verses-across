/**
 * Letters as numbers (hub fee6cfd5): the famous numbers, the Sefer Yetzirah's letters and the puzzles. Every value
 * here is computed on the page by letter-values.ts, and scripts/test-letters-numbers.mts checks each one against the
 * number written beside it, so a typo can't slip through. Notes keep what a tradition holds apart from what scholars
 * propose, and say plainly where a reading is a reading.
 */
import type { Script } from "./letter-values";

export type Famous = {
  id: string;
  title: string;
  /** the word or words, as the tradition spells them */
  word: string;
  script: Script;
  /** its value, checked by the test */
  value: number;
  say: string;
  note: string;
  /** a second spelling to compare (666 and 616) */
  alt?: { word: string; value: number; say: string };
  link?: { href: string; text: string };
};

export const FAMOUS: Famous[] = [
  {
    id: "yhwh",
    title: "The divine name: 26",
    word: "יהוה",
    script: "hebrew",
    value: 26,
    say: "yod, he, vav, he",
    note: "The four-letter name of God in the Hebrew Bible. In Jewish practice it is not pronounced: it is read aloud as Adonai, \u201cmy Lord\u201d, and many write HaShem, \u201cthe Name\u201d. Its value, 26, is often discussed in Jewish teaching and Kabbalah.",
    link: { href: "/read/bible/exo/3?v=kjv,hebrew#v15", text: "Exodus 3:15" },
  },
  {
    id: "chai",
    title: "Chai, life: 18",
    word: "חי",
    script: "hebrew",
    value: 18,
    say: "chet, yod",
    note: "Because \u201clife\u201d is 18, Jewish gifts are often given in multiples of 18, and the word is worn as a pendant. A custom of love, not a claim about the number.",
  },
  {
    id: "one-love",
    title: "One and love: 13",
    word: "אחד",
    script: "hebrew",
    value: 13,
    say: "echad: aleph, chet, dalet",
    alt: { word: "אהבה", value: 13, say: "ahavah: aleph, he, bet, he" },
    note: "Echad, \u201cone\u201d (as in \u201cthe LORD our God is one LORD\u201d), and ahavah, \u201clove\u201d, share a value. Teachers have used the match as a prompt to think about love and oneness.",
    link: { href: "/read/bible/deu/6?v=kjv,hebrew#v4", text: "Deuteronomy 6:4" },
  },
  {
    id: "eliezer",
    title: "Abram\u2019s 318: Eliezer",
    word: "אליעזר",
    script: "hebrew",
    value: 318,
    say: "aleph, lamed, yod, ayin, zayin, resh",
    note: "Abram went out with 318 trained men (Genesis 14:14), and his steward is named soon after (Genesis 15:2). A rabbinic reading takes the 318 to be Eliezer alone, since his name adds up to 318. Others read the verse plainly.",
    link: { href: "/read/bible/gen/14?v=kjv,hebrew#v14", text: "Genesis 14:14" },
  },
  {
    id: "beast",
    title: "666, and 616",
    word: "נרון קסר",
    script: "hebrew",
    value: 666,
    say: "Neron Qesar, \u201cNero Caesar\u201d in Hebrew letters",
    alt: { word: "נרו קסר", value: 616, say: "the Latin-style spelling, without the last nun" },
    note: "\u201cLet him that hath understanding count the number of the beast\u201d (Revelation 13:18). Many modern scholars propose Nero, and some early copies read 616, which the shorter spelling gives. It is a proposal, not a settled answer: Irenaeus, in the second century, listed several names that make 666 and declined to choose.",
    link: { href: "/read/bible/rev/13?v=kjv,greek#v18", text: "Revelation 13:18" },
  },
  {
    id: "chi-xi-stigma",
    title: "666 written as letters",
    word: "χξϛ",
    script: "greek",
    value: 666,
    say: "chi 600, xi 60, stigma 6",
    note: "In the Greek text on this site (the Textus Receptus) Revelation 13:18 writes the number itself in letters, the old way: no digits at all.",
    link: { href: "/read/bible/rev/13?v=kjv,greek#v18", text: "Revelation 13:18 in Greek" },
  },
  {
    id: "lateinos",
    title: "Lateinos: Irenaeus\u2019s example",
    word: "ΛΑΤΕΙΝΟΣ",
    script: "greek",
    value: 666,
    say: "\u201cthe Latin (man)\u201d",
    note: "Irenaeus (Against Heresies 5.30) showed that Lateinos makes 666, then showed other names that do too, and concluded it was \u201cmore certain, and less hazardous, to await the fulfilment of the prophecy\u201d than to guess.",
  },
  {
    id: "iesous",
    title: "Jesus: 888",
    word: "Ἰησοῦς",
    script: "greek",
    value: 888,
    say: "iota, eta, sigma, omicron, upsilon, sigma",
    note: "Early Christian writers noticed that the Greek name adds up to 888. Some set it beside 666; the comparison is theirs, not the Gospels\u2019.",
    link: { href: "/read/bible/mat/1?v=kjv,greek#v21", text: "Matthew 1:21" },
  },
  {
    id: "alpha-omega",
    title: "Alpha and Omega: 1 and 800",
    word: "αω",
    script: "greek",
    value: 801,
    say: "alpha 1, omega 800",
    note: "\u201cI am Alpha and Omega, the beginning and the end\u201d (Revelation 22:13): the first and last letters of the Greek alphabet, and of its number line up to 800.",
    link: { href: "/read/bible/rev/22?v=kjv,greek#v13", text: "Revelation 22:13" },
  },
  {
    id: "bismillah",
    title: "786: the Bismillah",
    word: "بسم الله الرحمن الرحيم",
    script: "arabic",
    value: 786,
    say: "Bismillah ar-Rahman ar-Rahim, \u201cIn the name of God, the Most Gracious, the Most Merciful\u201d",
    note: "Some Muslims, mainly in South Asia, write 786 at the top of a letter in place of the Bismillah, so the sacred words aren\u2019t thrown away with the paper. Others prefer to write the words themselves.",
    link: { href: "/read/quran/quran/1?v=pickthall,tanzil#v1", text: "Quran 1:1" },
  },
  {
    id: "alif-lam-mim",
    title: "Alif, Lam, Mim: 71",
    word: "الم",
    script: "arabic",
    value: 71,
    say: "alif 1, lam 30, mim 40",
    note: "Twenty-nine surahs open with letters alone, the muqatta\u02bfat. Many Muslim scholars hold that God alone knows their meaning; adding them up is one more reading among many, not their meaning.",
    link: { href: "/read/quran/quran/2?v=pickthall,tanzil#v1", text: "Quran 2:1" },
  },
  {
    id: "hafez",
    title: "A chronogram: 791",
    word: "خاک مصلی",
    script: "arabic",
    value: 791,
    say: "khak-e Mosalla, \u201cthe earth of Mosalla\u201d (Persian)",
    note: "A chronogram (tarikh) hides a year in a phrase. Hafez, the Persian poet, is buried in the Mosalla garden at Shiraz, and a couplet carved on his gravestone says to seek his date \u201cin the earth of Mosalla\u201d: 791 of the Islamic calendar. The preface to his Divan gives 792, and many scholars prefer that year: a chronogram records what its author believed, not a fact checked by arithmetic.",
  },
];

/**
 * The Sefer Yetzirah's twenty-two letters (1:2, 3:1, 4:1, 5:1 in Westcott's numbering): three mothers, seven doubles,
 * twelve simple, and the 231 gates, every pair of letters (2:4).
 */
export const SEFER_YETZIRAH = {
  mothers: "אמש",
  doubles: "בגדכפרת",
  simple: "הוזחטילנסעצק",
  gates: (22 * 21) / 2,
} as const;

/** The puzzles, one open at a time; what's solved is kept on the device (va-layers:v1, read by lab-badges.ts too). */
export type Puzzle = { id: string; ask: string; hint: string; answer: string; accept: RegExp; after: string };
export const LETTER_PUZZLES: Puzzle[] = [
  {
    id: "86",
    ask: "In Genesis 1:1, one word adds up to 86. Which word is it? (Type it in English.)",
    hint: "It's the third word: the one who creates.",
    answer: "God (Elohim, אֱלֹהִים)",
    accept: /^(god|elohim|elohiym)$/i,
    after: "Elohim: aleph 1 + lamed 30 + he 5 + yod 10 + mem 40 = 86.",
  },
  {
    id: "373",
    ask: "John 1:1 says one word three times. What is that word's value?",
    hint: "The Word: lambda, omicron, gamma, omicron, sigma.",
    answer: "373",
    accept: /^373$/,
    after: "Logos: 30 + 70 + 3 + 70 + 200 = 373, said three times in one verse.",
  },
  {
    id: "786",
    ask: "What is the value of the whole first verse of the Quran?",
    hint: "Add its 19 counted letters (the small alif isn't counted).",
    answer: "786",
    accept: /^786$/,
    after: "786: a number some Muslims, mainly in South Asia, write in place of the Bismillah.",
  },
  {
    id: "73",
    ask: "Genesis 1:1 adds up to 2701. That's 37 times what?",
    hint: "Divide, or try the number with 37's digits turned around.",
    answer: "73",
    accept: /^73$/,
    after: "2701 = 37 × 73, and 37 and 73 are each other's mirror. Make of it what you will; it's arithmetic, not a message.",
  },
  {
    id: "13",
    ask: "Echad (one, אחד) and ahavah (love, אהבה) add up to the same number. What is it?",
    hint: "Aleph 1, chet 8, dalet 4. Or: aleph 1, he 5, bet 2, he 5.",
    answer: "13",
    accept: /^13$/,
    after: "Both make 13. A teacher's prompt to think about love and oneness; the counter above shows many other words that make 13 too.",
  },
  {
    id: "284",
    ask: "John 1:1 ends \u201cand the Word was God\u201d: Θεός. What is Θεός worth?",
    hint: "Theta 9, epsilon 5, omicron 70, final sigma 200.",
    answer: "284",
    accept: /^284$/,
    after: "Θεός: 9 + 5 + 70 + 200 = 284.",
  },
  {
    id: "231",
    ask: "The Sefer Yetzirah sets the 22 letters on a sphere with a \u201cgate\u201d for every pair of letters. How many gates?",
    hint: "Each of the 22 pairs with the 21 others, and each pair is counted once: 22 × 21 ÷ 2.",
    answer: "231",
    accept: /^231$/,
    after: "231 gates, as the book itself says (Sefer Yetzirah 2:4): every pair of the twenty-two letters.",
  },
];

/** The ids a finished set needs (lab-badges.ts counts only these). */
export const LETTER_PUZZLE_IDS: readonly string[] = LETTER_PUZZLES.map((p) => p.id);
