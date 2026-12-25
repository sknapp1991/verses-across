/**
 * Letters as numbers (hub fee6cfd5): the famous numbers, the Sefer Yetzirah's letters and the "Did you know" cards. Every value
 * here is computed on the page by letter-values.ts, and scripts/test-letters-numbers.mts checks each one against the
 * number written beside it, so a typo can't slip through. Notes keep what a tradition holds apart from what scholars
 * propose, and say plainly where a reading is a reading.
 */
import type { Script } from "./letter-values";

/** One counted word (or letter) of a famous number, with how to say it and its English. */
export type FamousPart = { w: string; say: string; en: string };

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
  /** every word (or letter) counted, in order: together they are `word`, and their values add up to `value` */
  parts: FamousPart[];
  /** what is and isn't counted, said plainly (joining words above all) */
  counted: string;
  /** a second spelling to compare (666 and 616), or a second word with the same value (one and love) */
  alt?: { word: string; value: number; say: string; parts: FamousPart[] };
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
    parts: [{ w: "יהוה", say: "YHWH", en: "the LORD (God\u2019s name)" }],
    counted: "One word, four letters.",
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
    parts: [{ w: "חי", say: "chai", en: "life, alive" }],
    counted: "One word, two letters.",
    note: "Because \u201clife\u201d is 18, Jewish gifts are often given in multiples of 18, and the word is worn as a pendant. A custom of love, not a claim about the number.",
  },
  {
    id: "one-love",
    title: "One and love: 13",
    word: "אחד",
    script: "hebrew",
    value: 13,
    say: "echad: aleph, chet, dalet",
    parts: [{ w: "אחד", say: "echad", en: "one" }],
    counted: "Two separate words, each 13: echad (one) and ahavah (love). \u201cAnd\u201d is not counted: nothing joins them in the sum.",
    alt: { word: "אהבה", value: 13, say: "ahavah: aleph, he, bet, he", parts: [{ w: "אהבה", say: "ahavah", en: "love" }] },
    note: "Echad, \u201cone\u201d (as in \u201cthe LORD our God is one LORD\u201d), and ahavah, \u201clove\u201d, share a value. That is what the counting shows; reading it as a lesson about love and oneness is a traditional reading.",
    link: { href: "/read/bible/deu/6?v=kjv,hebrew#v4", text: "Deuteronomy 6:4" },
  },
  {
    id: "eliezer",
    title: "Abram\u2019s 318: Eliezer",
    word: "אליעזר",
    script: "hebrew",
    value: 318,
    say: "aleph, lamed, yod, ayin, zayin, resh",
    parts: [{ w: "אליעזר", say: "Eliezer", en: "a name: \u201cmy God is help\u201d" }],
    counted: "Only the one name, Eliezer. The verse\u2019s own \u201c318\u201d is written out in words and isn\u2019t counted. That the 318 men were Eliezer alone is a traditional reading, not something the sum shows.",
    note: "Abram went out with 318 trained men (Genesis 14:14), and his steward Eliezer is named soon after (Genesis 15:2). A traditional reading (in the Talmud) takes the 318 to be Eliezer alone, since his name adds up to 318. Others read the verse plainly.",
    link: { href: "/read/bible/gen/14?v=kjv,hebrew#v14", text: "Genesis 14:14" },
  },
  {
    id: "beast",
    title: "666, and 616",
    word: "נרון קסר",
    script: "hebrew",
    value: 666,
    say: "Neron Qesar, \u201cNero Caesar\u201d in Hebrew letters",
    parts: [{ w: "נרון", say: "Neron", en: "Nero" }, { w: "קסר", say: "Qesar", en: "Caesar" }],
    counted: "Both words, Nero and Caesar; there is no joining word. Choosing this name and spelling is a proposal.",
    alt: { word: "נרו קסר", value: 616, say: "the Latin-style spelling, without the last nun", parts: [{ w: "נרו", say: "Nero", en: "Nero" }, { w: "קסר", say: "Qesar", en: "Caesar" }] },
    note: "\u201cLet him that hath understanding count the number of the beast\u201d (Revelation 13:18). Many modern scholars propose Nero, and some early copies read 616, which the shorter spelling gives. It is a proposal, not a settled answer: Irenaeus, in the second century, listed several names that make 666; he leaned toward Teitan but would not assert it.",
    link: { href: "/read/bible/rev/13?v=kjv,greek#v18", text: "Revelation 13:18" },
  },
  {
    id: "chi-xi-stigma",
    title: "666 written as letters",
    word: "χξϛ",
    script: "greek",
    value: 666,
    say: "chi 600, xi 60, stigma 6",
    parts: [{ w: "χξϛ", say: "chi xi stigma", en: "the number 666 itself" }],
    counted: "Three letters used as digits, not a word.",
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
    parts: [{ w: "ΛΑΤΕΙΝΟΣ", say: "Lateinos", en: "Latin (man)" }],
    counted: "One word. \u201cThe\u201d isn\u2019t written here, so it isn\u2019t counted.",
    note: "Irenaeus (Against Heresies 5.30) showed that Lateinos makes 666, then showed other names that do too, and concluded it was \u201cmore certain, and less hazardous, to await the fulfilment of the prophecy\u201d than to guess.",
  },
  {
    id: "iesous",
    title: "Jesus: 888",
    word: "Ἰησοῦς",
    script: "greek",
    value: 888,
    say: "iota, eta, sigma, omicron, upsilon, sigma",
    parts: [{ w: "Ἰησοῦς", say: "Iēsous", en: "Jesus" }],
    counted: "One word, the name alone.",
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
    parts: [{ w: "α", say: "alpha", en: "the first letter" }, { w: "ω", say: "omega", en: "the last letter" }],
    counted: "Only the two letters. The verse\u2019s \u201cand\u201d (kai) is not counted, and neither is its \u201cthe\u201d (to), which comes twice.",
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
    parts: [{ w: "بسم", say: "bism", en: "in the name (of)" }, { w: "الله", say: "Allah", en: "God" }, { w: "الرحمن", say: "ar-Rahman", en: "the Most Gracious" }, { w: "الرحيم", say: "ar-Rahim", en: "the Most Merciful" }],
    counted: "All four words, and no joining word. The \u201cin\u201d is a letter written onto the first word, so it is counted; so is the al- (\u201cthe\u201d) of ar-Rahman and ar-Rahim, which is written as part of each.",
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
    parts: [{ w: "ا", say: "alif", en: "a letter" }, { w: "ل", say: "lam", en: "a letter" }, { w: "م", say: "mim", en: "a letter" }],
    counted: "Three letters, read by their names; not a word.",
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
    parts: [{ w: "خاک", say: "khak", en: "earth" }, { w: "مصلی", say: "Mosalla", en: "Mosalla, a garden in Shiraz" }],
    counted: "Two words. The little \u201c-e\u201d (of) between them isn\u2019t written, so it isn\u2019t counted; nor is the \u201cfrom\u201d (az) of the couplet.",
    note: "A chronogram (tarikh) hides a year in a phrase. Hafez, the Persian poet, is buried in the Mosalla garden at Shiraz, and a couplet said to be carved on his gravestone says to seek his date \u201cfrom (az) the earth of Mosalla\u201d: 791 of the Islamic calendar. The preface to his Divan gives 792, and many scholars prefer that year: a chronogram records what its author believed, not a fact checked by arithmetic.",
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

/**
 * "Did you know": a deck of cards, one fact each (my brother, hub fee6cfd5, Dec 24: "remove puzzles or redo. dont ask
 * questions with unknown answers. rather use it to reveal odd info or flashcards ... logos 373 is interesting, genesis
 * 37*73 is interesting"). Each card is either something a tradition itself wrote down (`tradition`, with where: the
 * Talmud, Irenaeus, the Sefer Yetzirah, a wall at Pompeii) or plain arithmetic that people have noticed (`curiosity`).
 * Every number on a card is computed: `words` are counted on the page (letter-values.ts) and checked against `value`
 * by scripts/test-letters-numbers.mts, which also checks each card's sums and products. None of it is offered as proof.
 *
 * Ids never change once out: a card's id is what "seen" keeps (LETTER_FACTS_KEY, read by lab-badges.ts). The first
 * seven old puzzles' ids are cards' ids, so a puzzle solved before Dec 24 counts as its card seen.
 */
export type FactWord = { word: string; script: Script; value: number; say: string; means: string };
export type Fact = {
  id: string;
  tag: "tradition" | "curiosity";
  /** the number or sum shown large */
  big: string;
  title: string;
  body: string;
  /** the words the card counts, shown letter by letter */
  words?: FactWord[];
  /** what is and isn't counted, under the words (joining words above all) */
  counted?: string;
  /** where a tradition wrote it down (tradition cards) */
  source?: string;
  link?: { href: string; text: string };
};

export const LETTER_FACTS: Fact[] = [
  {
    id: "73",
    tag: "curiosity",
    big: "2701 = 37 \u00d7 73",
    title: "The Bible\u2019s first verse, and two mirrored numbers",
    body: "Genesis 1:1 in Hebrew adds up to 2701, which is 37 times 73: two numbers that are each other\u2019s mirror. It\u2019s arithmetic people enjoy noticing, not a message.",
    link: { href: "/read/bible/gen/1?v=kjv,hebrew#v1", text: "Genesis 1:1" },
  },
  {
    id: "triangle",
    tag: "curiosity",
    big: "1 + 2 + \u2026 + 73 = 2701",
    title: "A triangle of 73 rows",
    body: "2701, the total of Genesis 1:1, is also a triangular number: stack 1, 2, 3 \u2026 up to 73 dots in rows and you have 2701 dots.",
    link: { href: "#verse-gen", text: "See its 28 letters as beads" },
  },
  {
    id: "seven",
    tag: "curiosity",
    big: "7 words \u00b7 28 letters",
    title: "Sevens in the first verse",
    body: "Genesis 1:1 has 7 words and 28 letters, which is 4 \u00d7 7, in an account built on seven days. Readers have long pointed this out; count them yourself on the strand.",
    link: { href: "#verse-gen", text: "Count them on the strand" },
  },
  {
    id: "86",
    tag: "tradition",
    big: "86",
    title: "God and nature: 86 each",
    body: "The third word of the Bible, Elohim (God), adds up to 86. Kabbalah, and later teachers after it, noticed that ha-teva, \u201cnature\u201d, is 86 too: God at work in the ordinary order of things.",
    words: [
      { word: "אלהים", script: "hebrew", value: 86, say: "Elohim", means: "God" },
      { word: "הטבע", script: "hebrew", value: 86, say: "ha-teva", means: "nature" },
    ],
    source: "A traditional observation in Kabbalah, repeated by later teachers such as the Shelah (Isaiah Horowitz, 17th century).",
    link: { href: "/read/bible/gen/1?v=kjv,hebrew#v1", text: "Genesis 1:1" },
    counted: "In ha-teva, the ha- (\u201cthe\u201d) is part of what is counted: without it, teva alone isn\u2019t 86.",
  },
  {
    id: "373",
    tag: "curiosity",
    big: "373",
    title: "The Word, three times",
    body: "Logos, \u201cWord\u201d, is 30 + 70 + 3 + 70 + 200 = 373, a number that reads the same both ways. John 1:1 says it three times in one verse.",
    words: [{ word: "λόγος", script: "greek", value: 373, say: "logos", means: "word" }],
    link: { href: "/word-journeys?w=G3056", text: "Follow logos in Word journeys" },
  },
  {
    id: "284",
    tag: "curiosity",
    big: "284",
    title: "God and holy: 284 each",
    body: "In John 1:1\u2019s last words, \u201cand the Word was God\u201d, God is Theos: 284. Hagios, \u201choly\u201d, is also 284.",
    words: [
      { word: "θεός", script: "greek", value: 284, say: "theos", means: "God" },
      { word: "ἅγιος", script: "greek", value: 284, say: "hagios", means: "holy" },
    ],
    link: { href: "/read/bible/jhn/1?v=kjv,greek#v1", text: "John 1:1" },
    counted: "Two separate words, each 284, not added together.",
  },
  {
    id: "dove",
    tag: "tradition",
    big: "1 + 800 = 801",
    title: "Alpha and Omega, and the dove",
    body: "Alpha (1) and omega (800) make 801, and so does peristera, \u201cdove\u201d. A second-century group read the dove at Jesus\u2019 baptism this way; Irenaeus reported it in order to argue against them.",
    words: [
      { word: "αω", script: "greek", value: 801, say: "alpha \u00b7 omega", means: "the first and the last" },
      { word: "περιστερά", script: "greek", value: 801, say: "peristera", means: "dove" },
    ],
    source: "Irenaeus, Against Heresies 1.14.6.",
    link: { href: "/read/ante-nicene-fathers/irenaeus-1/14#v6", text: "Read Irenaeus 1.14.6" },
    counted: "Alpha and omega are counted as two letters; \u201cand\u201d is not counted.",
  },
  {
    id: "888",
    tag: "curiosity",
    big: "888",
    title: "888 isn\u2019t only Jesus",
    body: "Early Christians noticed that Iēsous, Jesus, is 888. In the Greek New Testament, other words make 888 too, such as legōn, \u201csaying\u201d. Sharing a number is common.",
    words: [
      { word: "Ἰησοῦς", script: "greek", value: 888, say: "Iēsous", means: "Jesus" },
      { word: "λέγων", script: "greek", value: 888, say: "legōn", means: "saying" },
    ],
    link: { href: "#famous-iesous", text: "The famous number 888" },
  },
  {
    id: "13",
    tag: "tradition",
    big: "13 + 13 = 26",
    title: "One plus love: the Name\u2019s number",
    body: "Echad (one) and ahavah (love) are both 13. The two added make 26, the value of God\u2019s four-letter name. The sum is plain counting; seeing in it a teaching about love and oneness is a traditional reading.",
    words: [
      { word: "אחד", script: "hebrew", value: 13, say: "echad", means: "one" },
      { word: "אהבה", script: "hebrew", value: 13, say: "ahavah", means: "love" },
      { word: "יהוה", script: "hebrew", value: 26, say: "YHWH", means: "the divine name" },
    ],
    source: "A common teaching in Jewish thought.",
    link: { href: "#famous-yhwh", text: "The famous number 26" },
    counted: "Only echad and ahavah are added. \u201cAnd\u201d is not counted: in Hebrew it is a letter (vav, 6) written onto a word, and it isn\u2019t written here.",
  },
  {
    id: "amen",
    tag: "tradition",
    big: "26 + 65 = 91",
    title: "Amen matches two names added",
    body: "Amen is 91: the divine name as written (26) plus Adonai, \u201cmy Lord\u201d, the way it is read aloud (65).",
    words: [
      { word: "אמן", script: "hebrew", value: 91, say: "amen", means: "amen, so be it" },
      { word: "יהוה", script: "hebrew", value: 26, say: "YHWH", means: "the divine name" },
      { word: "אדני", script: "hebrew", value: 65, say: "Adonai", means: "my Lord" },
    ],
    source: "A traditional teaching, found in Kabbalistic writing.",
    counted: "Three words counted separately; the \u201cplus\u201d is arithmetic, not a word in the text.",
  },
  {
    id: "wine",
    tag: "tradition",
    big: "70",
    title: "Wine goes in, a secret comes out",
    body: "Yayin, \u201cwine\u201d, is 70, and so is sod, \u201csecret\u201d. The Talmud draws the lesson: when wine goes in, a secret comes out.",
    words: [
      { word: "יין", script: "hebrew", value: 70, say: "yayin", means: "wine" },
      { word: "סוד", script: "hebrew", value: 70, say: "sod", means: "secret" },
    ],
    source: "Talmud, Eruvin 65a.",
    link: { href: "/read/talmud/eruvin/65#v19", text: "Read Eruvin 65a" },
    counted: "Two separate words, each 70.",
  },
  {
    id: "satan",
    tag: "tradition",
    big: "364",
    title: "The accuser\u2019s days",
    body: "Ha-satan, \u201cthe accuser\u201d, is 364. The Talmud reads it as his days: on 364 days of the year he may accuse, and on the one left, Yom Kippur, he may not.",
    words: [{ word: "השטן", script: "hebrew", value: 364, say: "ha-satan", means: "the accuser" }],
    source: "Talmud, Yoma 20a.",
    link: { href: "/read/talmud/yoma/20#v1", text: "Read Yoma 20a" },
    counted: "The ha- (\u201cthe\u201d) is part of what is counted.",
  },
  {
    id: "318",
    tag: "tradition",
    big: "318",
    title: "Abram\u2019s 318 men",
    body: "Abram took 318 men to rescue Lot. One rabbi read the number as one man: Eliezer, his servant, whose name is 318.",
    words: [{ word: "אליעזר", script: "hebrew", value: 318, say: "Eliezer", means: "a name: my God is help" }],
    source: "Talmud, Nedarim 32a.",
    link: { href: "/read/talmud/nedarim/32#v17", text: "Read Nedarim 32a" },
    counted: "Only the name Eliezer is counted. Reading the 318 men as him is the tradition\u2019s reading, not something the sum shows.",
  },
  {
    id: "serpent",
    tag: "tradition",
    big: "358",
    title: "Messiah and serpent: 358 each",
    body: "Mashiach, \u201cMessiah\u201d, and nachash, \u201cserpent\u201d, are both 358. Jewish mystics noted the pair; some Christians set it beside the bronze serpent Moses lifted up (Numbers 21, John 3:14).",
    words: [
      { word: "משיח", script: "hebrew", value: 358, say: "mashiach", means: "Messiah, anointed" },
      { word: "נחש", script: "hebrew", value: 358, say: "nachash", means: "serpent" },
    ],
    source: "A pairing noted in Kabbalistic writing.",
    link: { href: "/read/bible/num/21?v=kjv,hebrew#v9", text: "Numbers 21:9" },
    counted: "Two separate words, each 358, without \u201cthe\u201d or \u201cand\u201d.",
  },
  {
    id: "15",
    tag: "tradition",
    big: "9 + 6 = 15",
    title: "Why 15 isn\u2019t written 10 + 5",
    body: "In Hebrew numerals 15 should be yod-he, 10 + 5, but those letters spell part of God\u2019s name. So 9 + 6, tet-vav, is written instead, and 16 as tet-zayin, 9 + 7.",
    words: [
      { word: "טו", script: "hebrew", value: 15, say: "tet \u00b7 vav", means: "15, as written" },
      { word: "יה", script: "hebrew", value: 15, say: "yod \u00b7 he", means: "Yah, a short form of the Name" },
    ],
    source: "Jewish writing practice, still followed (on dates and page numbers).",
    link: { href: "#tables", text: "The letter key" },
  },
  {
    id: "786",
    tag: "tradition",
    big: "786",
    title: "A number for the Bismillah",
    body: "The Quran\u2019s first verse, \u201cIn the name of Allah, the Beneficent, the Merciful\u201d (Pickthall), adds up to 786. Some Muslims, mainly in South Asia, write 786 at the top of a letter in place of the words.",
    source: "A custom of South Asian Muslims; others prefer to write the words themselves.",
    link: { href: "#verse-fatiha", text: "See its letters as beads" },
  },
  {
    id: "545",
    tag: "tradition",
    big: "545",
    title: "A love note on a wall at Pompeii",
    body: "Scratched on a wall at Pompeii, in Greek: \u201cI love her whose number is 545.\u201d Φ 500 + Μ 40 + Ε 5. Many names fit, so only the two of them knew.",
    words: [{ word: "φμε", script: "greek", value: 545, say: "phi \u00b7 mu \u00b7 epsilon", means: "545, in letters" }],
    source: "A graffito at Pompeii, before AD 79.",
    link: { href: "/articles/letters-as-numbers", text: "Read the essay" },
  },
  {
    id: "231",
    tag: "tradition",
    big: "22 \u00d7 21 \u00f7 2 = 231",
    title: "The 231 gates",
    body: "The Sefer Yetzirah sets the 22 Hebrew letters around a sphere and joins every pair: 231 \u201cgates\u201d, through which, it says, all things were formed.",
    source: "Sefer Yetzirah 2:4.",
    link: { href: "/read/sepher-yetzirah/sepher-yetzirah/2#v4", text: "Read Sefer Yetzirah 2:4" },
  },
];

/** Every card's id (lab-badges.ts counts these: "Flip through every card"). */
export const LETTER_FACT_IDS: readonly string[] = LETTER_FACTS.map((f) => f.id);

/**
 * The seven puzzles the section had until Dec 24 (hub fee6cfd5). A device that solved all seven keeps the badge: it
 * counts as the whole deck seen (lab-badges.ts), so no one loses what they earned.
 */
export const OLD_PUZZLE_IDS: readonly string[] = ["86", "373", "786", "73", "13", "284", "231"];
/** Where the old puzzles kept what was solved (read only now: lab-badges.ts and the deck's "seen"). */
export const LETTER_PUZZLES_KEY = "va-layers:v1";
/** The cards seen on this device (an array of card ids). */
export const LETTER_FACTS_KEY = "va-letters-facts:v1";
