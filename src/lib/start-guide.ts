/**
 * "New here? Start here" (/start; the owner, Dec 29: he wanted the site to answer the questions a
 * beginner asks about reading the Bible, the Bible first and every other tradition after it). For each scripture: which of OUR versions reads most easily and what each one is,
 * where people commonly start and why, and how to keep going. Plain data and pure functions (no React, no storage), so
 * scripts/test-start-guide.mts can check every version id, reference, starter plan, study path and quoted verse against
 * the catalog and the texts.
 *
 * Rules for the words (the owner's and his brother's): plain, warm, short; no "best Bible" and no doctrinal
 * endorsement; starting points are common suggestions, never rules; facts about a version come from the catalog's own
 * notes (data/catalog.json: year, translator, licence notes) or are things the sample verse shows on the page. Every
 * sample quote is the site's own text, word for word (the test reads the chapter files).
 */

export type GuideRef = { work: string; book: string; chapter: number };

export type GuideVersion = {
  /** a catalog version id */
  id: string;
  /** one plain line: what it is and the trade-off */
  line: string;
  /** the chapter its link opens, when it isn't the guide's first step (a version of another work) */
  at?: GuideRef;
};

export type GuideStep = { title: string; ref: GuideRef; why: string };

export type Guide = {
  /** the picker's id and the address's #hash */
  id: string;
  /** the tradition (tradition-ids.ts): its colour (data-trad) and its page */
  trad: string;
  /** the picker's short name */
  tab: string;
  title: string;
  /** a small painting (public/article-img/...), decoration only */
  img: string;
  /** the main work, for the links */
  work: string;
  intro: string;
  versionsIntro: string;
  versions: GuideVersion[];
  /** one line under the list (older or other versions also here) */
  versionsMore?: string;
  /** the same verse in several of the versions, quoted from the site's own text */
  sample?: { label: string; ref: GuideRef & { verse: string }; quotes: { version: string; text: string }[]; note: string };
  /** two versions to open side by side (Advanced mode shows both; Simple shows the first) */
  sideBySide?: { label: string; ref: GuideRef; versions: [string, string] };
  /** the version the steps' links open (none: the work's default versions) */
  stepVersion?: string;
  stepsIntro: string;
  steps: GuideStep[];
  /** a note on canons or reading customs, below the steps */
  custom?: string;
  pace: string;
  /** a starter plan (starter-plans.ts) */
  starter?: string;
  /** a study path (data/study-paths) */
  path?: string;
};

const IMG = "/article-img/";

export const GUIDES: readonly Guide[] = [
  {
    id: "bible",
    trad: "christianity",
    tab: "Bible",
    title: "New to the Bible?",
    img: `${IMG}tradition-christianity/galilee-morning-sm.webp`,
    work: "bible",
    intro:
      "The Bible is a library more than one book: stories, poems, letters, laws and sayings, written over many centuries. You don't have to read it front to back, and you don't have to understand it all the first time.",
    versionsIntro: "Reading it in the English you actually speak helps more than anything else. These are all free here. None is \u201cthe best\u201d; they make different trade-offs.",
    versions: [
      { id: "web", line: "Plain modern English. A good one to start with. It also has the extra books Catholic and Orthodox Bibles keep." },
      { id: "bsb", line: "Modern English too, public domain since 2023. The 66 books of most Protestant Bibles." },
      { id: "bbe", line: "The plainest here, written in Basic English, a small, simple vocabulary. With fewer words to work with, it sometimes says things more loosely." },
      { id: "kjv", line: "The classic of 1611, in its 1769 text. Beautiful and widely quoted, but its English is 400 years old: thee and thou, and some words whose meaning has changed." },
      { id: "ylt", line: "Word for word from the Hebrew and Greek. Good for seeing the shape of the original; hard going as a first read." },
      { id: "dra", line: "The older Catholic English Bible, translated from the Latin, with the books Catholic Bibles have." },
    ],
    versionsMore:
      "Also here: the ASV, Darby, Webster, Geneva, Tyndale's New Testament and the 1895 Revised Version (older English), Brenton's English Septuagint (the Greek Old Testament), Leeser's Jewish translation of the Hebrew Bible, and Bibles in many other languages.",
    sample: {
      label: "Philippians 4:6",
      ref: { work: "bible", book: "php", chapter: 4, verse: "6" },
      quotes: [
        { version: "kjv", text: "Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God." },
        { version: "web", text: "In nothing be anxious, but in everything, by prayer and petition with thanksgiving, let your requests be made known to God." },
        { version: "bbe", text: "Have no cares; but in everything with prayer and praise put your requests before God." },
      ],
      note: "In the King James, \u201ccareful\u201d still meant \u201cfull of care\u201d: worried. The verse hasn't changed; English has.",
    },
    sideBySide: { label: "John 1", ref: { work: "bible", book: "jhn", chapter: 1 }, versions: ["web", "kjv"] },
    stepVersion: "web",
    stepsIntro: "Common first steps, not rules. Churches and readers start in different places, and any of these is fine.",
    steps: [
      { title: "Mark 1", ref: { work: "bible", book: "mrk", chapter: 1 }, why: "A Gospel first. Mark is the shortest account of Jesus' life and moves fast; 16 chapters, so two a day takes eight days." },
      { title: "John 1", ref: { work: "bible", book: "jhn", chapter: 1 }, why: "John is another favourite first read, slower and more reflective." },
      { title: "Luke 15", ref: { work: "bible", book: "luk", chapter: 15 }, why: "Three short stories Jesus told: the lost sheep, the lost coin and the lost son." },
      { title: "Genesis 1", ref: { work: "bible", book: "gen", chapter: 1 }, why: "Then the beginning. Genesis is the story the rest of the Bible grows out of." },
      { title: "Psalm 23", ref: { work: "bible", book: "psa", chapter: 23 }, why: "Psalms are 150 songs and prayers. Many people read one a day." },
      { title: "Proverbs 3", ref: { work: "bible", book: "pro", chapter: 3 }, why: "Short, practical sayings. 31 chapters: one a day is a month." },
      { title: "Acts 1", ref: { work: "bible", book: "act", chapter: 1 }, why: "What the first followers did next. After it come the letters; Philippians and James are short ones." },
    ],
    custom:
      "Bibles differ in which books they hold. Most Protestant Bibles have 66; Catholic and Orthodox Bibles add books such as Tobit, Wisdom and Sirach. Here the WEB, the Douay-Rheims and the King James (in its Apocrypha) have them; the BSB and the BBE have the 66.",
    pace:
      "Ten or fifteen minutes is plenty. Read a chapter, then stop and ask yourself two things: what happened, and what stood out to me? Long lists of names or old laws can be skimmed. Missing a day is fine; pick up where you left off.",
    starter: "start-bible-14",
    path: "first-week-bible",
  },
  {
    id: "torah",
    trad: "judaism",
    tab: "Torah",
    title: "New to the Torah and the Hebrew Bible?",
    img: `${IMG}tradition-judaism/jerusalem-hills-sm.webp`,
    work: "tanakh",
    intro:
      "The Tanakh is the Hebrew Bible: the Torah (the five books of Moses), the Prophets and the Writings. They are the same books as the Protestant Old Testament, in a different order.",
    versionsIntro: "Here you can read it in a Jewish English translation, with the Hebrew beside it.",
    versions: [
      { id: "jps1917", line: "The Jewish Publication Society's translation of 1917, in the older English of its day. Its verse numbers follow the Hebrew, so many Psalms, and a few other places, are one off from Christian Bibles." },
      { id: "mt", line: "The Hebrew text itself (the Westminster Leningrad Codex), to read beside the English." },
      { id: "leeser", at: { work: "bible", book: "gen", chapter: 1 }, line: "Isaac Leeser's 1853 translation, the first English Hebrew Bible by an American Jew (listed with the Bibles)." },
    ],
    stepsIntro: "Common ways in, not rules.",
    steps: [
      { title: "Genesis 1", ref: { work: "tanakh", book: "gen", chapter: 1 }, why: "The first chapter of the Torah, the start of the story read through every year." },
      { title: "Exodus 1", ref: { work: "tanakh", book: "exo", chapter: 1 }, why: "The story of slavery in Egypt and the way out, which the Passover meal retells." },
      { title: "Deuteronomy 6", ref: { work: "tanakh", book: "deu", chapter: 6 }, why: "The Shema, said morning and evening, and the command to teach these words to one's children." },
      { title: "Psalm 23", ref: { work: "tanakh", book: "psa", chapter: 23 }, why: "The Psalms: songs and prayers, many still prayed today." },
      { title: "Pirkei Avot 1", ref: { work: "mishnah", book: "pirkei-avot", chapter: 1 }, why: "Ethics of the Fathers: short sayings of the early sages, the easiest way into the Mishnah." },
    ],
    custom: "Many Jewish communities read the Torah in weekly portions, finishing it once a year. Reading along with the week's portion is a common way to start.",
    pace: "A chapter at a time is plenty. Read slowly; much of it was meant to be read aloud and talked over.",
  },
  {
    id: "quran",
    trad: "islam",
    tab: "Quran",
    title: "New to the Quran?",
    img: `${IMG}tradition-islam/courtyard-dawn-sm.webp`,
    work: "quran",
    intro:
      "The Quran has 114 surahs (chapters). After the short opening one they run roughly from longest to shortest, so the very start isn't the easiest place to begin.",
    versionsIntro: "We have three English translations, all in older English, and the Arabic. Pickthall's is the most recent.",
    versions: [
      { id: "pickthall", line: "The Meaning of the Glorious Koran (1930). Its title says what many Muslims hold: a translation carries the meaning, and the Quran itself is the Arabic. About 2% of verses could not be read from the scan and show as gaps." },
      { id: "rodwell", line: "J. M. Rodwell (1861), an older translation by a non-Muslim. His verses were matched to the usual numbers by computer and can be one off in places." },
      { id: "sale", line: "George Sale (1734), the oldest here, also by a non-Muslim, with the same caution about verse numbers." },
      { id: "tanzil", line: "The Arabic (Uthmani script), to read beside any of them." },
    ],
    sample: {
      label: "Surah 1:5",
      ref: { work: "quran", book: "quran", chapter: 1, verse: "5" },
      quotes: [
        { version: "pickthall", text: "Thee (alone) we worship; Thee (alone) we ask for help." },
        { version: "rodwell", text: "Thee only do we worship, and to Thee do we cry for help." },
        { version: "sale", text: "Thee do we worship, and of thee do we beg assistance." },
      ],
      note: "One verse, three wordings. Reading two side by side shows what each translator chose.",
    },
    sideBySide: { label: "Al-Fatiha", ref: { work: "quran", book: "quran", chapter: 1 }, versions: ["pickthall", "tanzil"] },
    stepVersion: "pickthall",
    stepsIntro: "Common ways in, not rules.",
    steps: [
      { title: "Al-Fatiha (1)", ref: { work: "quran", book: "quran", chapter: 1 }, why: "The opening: seven short verses, recited in every unit of the daily prayers." },
      { title: "The short surahs, such as 112 to 114", ref: { work: "quran", book: "quran", chapter: 112 }, why: "The last section is short surahs, a few lines each. Many people learn these first." },
      { title: "Yusuf (12)", ref: { work: "quran", book: "quran", chapter: 12 }, why: "One story told from start to finish." },
      { title: "Maryam (19)", ref: { work: "quran", book: "quran", chapter: 19 }, why: "Stories of Zakariya, Yahya, Maryam and the birth of Isa." },
      { title: "Ar-Rahman (55)", ref: { work: "quran", book: "quran", chapter: 55 }, why: "A poetic surah with a refrain that repeats." },
    ],
    custom: "Al-Baqarah, the second and longest surah, comes easier after these.",
    pace: "A few verses a day is a good pace. Many readers listen to the Arabic recited, too.",
    starter: "start-quran-10",
  },
  {
    id: "gita",
    trad: "hinduism",
    tab: "Gita",
    title: "New to the Bhagavad Gita?",
    img: `${IMG}tradition-hinduism/temple-dawn-sm.webp`,
    work: "gita",
    intro: "The Gita is a conversation in 18 chapters between the prince Arjuna and his charioteer Krishna, whom Hindus revere as God, on the eve of a battle.",
    versionsIntro: "We have one English translation, with the Sanskrit beside it.",
    versions: [
      { id: "besant", line: "Annie Besant (4th edition, 1922), in older English. Her footnotes are not included." },
      { id: "sanskrit", line: "The Sanskrit (Devanagari), to read beside the English." },
    ],
    stepsIntro: "Common ways in, not rules.",
    steps: [
      { title: "Chapter 2", ref: { work: "gita", book: "gita", chapter: 2 }, why: "Chapter 1 sets the scene; the teaching begins here, in answer to Arjuna's despair." },
      { title: "Chapter 3", ref: { work: "gita", book: "gita", chapter: 3 }, why: "On acting without clinging to the results." },
      { title: "Chapter 12", ref: { work: "gita", book: "gita", chapter: 12 }, why: "One of the shortest, on devotion." },
      { title: "Chapter 18", ref: { work: "gita", book: "gita", chapter: 18 }, why: "The last chapter, which draws the rest together. Chapter 1 is there whenever you want the scene." },
    ],
    pace: "It is a book to sit with, not rush. A chapter a day, or a few verses of one, is plenty.",
    starter: "start-gita-6",
  },
  {
    id: "dhammapada",
    trad: "buddhism",
    tab: "Dhammapada",
    title: "New to the Buddha's teachings?",
    img: `${IMG}tradition-buddhism/bodhi-seat-sm.webp`,
    work: "dhammapada",
    intro:
      "The Dhammapada is 423 short verses in 26 chapters, one of the best-known Buddhist texts and an easy way in. The Pali Canon, the much larger collection of the Buddha's discourses, is here too.",
    versionsIntro: "Both are in modern English, with the Pali beside them.",
    versions: [
      { id: "sujato", line: "Sayings of the Dhamma, Bhikkhu Sujato's modern English Dhammapada (2021)." },
      { id: "pli", line: "The Pali (Mahāsaṅgīti edition), to read beside it." },
      { id: "sc-en", at: { work: "tipitaka", book: "sn56", chapter: 11 }, line: "For the Pali Canon: SuttaCentral's modern English (Bhikkhu Sujato; the Vinaya by Bhikkhu Brahmali)." },
    ],
    stepsIntro: "Common ways in, not rules.",
    steps: [
      { title: "Dhammapada 1: Pairs", ref: { work: "dhammapada", book: "dhp", chapter: 1 }, why: "Short paired sayings about how the mind shapes what follows." },
      { title: "Dhammapada 20: The Path", ref: { work: "dhammapada", book: "dhp", chapter: 20 }, why: "A short chapter on the way the Buddha taught." },
      { title: "The first sermon (SN 56.11)", ref: { work: "tipitaka", book: "sn56", chapter: 11 }, why: "The Buddha's first teaching, on the Four Noble Truths." },
      { title: "The Discourse on Love (Metta Sutta)", ref: { work: "tipitaka", book: "kp", chapter: 9 }, why: "Ten verses on loving-kindness, chanted daily in many Buddhist countries." },
    ],
    pace: "A chapter takes a few minutes. Stopping on one verse that stays with you is the whole idea.",
    starter: "start-dhammapada-7",
  },
  {
    id: "granth",
    trad: "sikhism",
    tab: "Guru Granth Sahib",
    title: "New to the Guru Granth Sahib?",
    img: `${IMG}tradition-sikhism/golden-temple-sm.webp`,
    work: "ggs",
    intro: "The Guru Granth Sahib is poetry, most of it written to be sung, arranged by raag (musical measure). Its pages are called Angs.",
    versionsIntro: "We have one English translation, with the Gurmukhi beside it.",
    versions: [
      { id: "khalsa", line: "Dr. Sant Singh Khalsa's English (1995), shared freely online for decades." },
      { id: "ggs-gurmukhi", line: "The Gurmukhi, to read beside the English." },
    ],
    stepsIntro: "Common ways in, not rules.",
    steps: [
      { title: "Japji Sahib (Ang 1)", ref: { work: "ggs", book: "opening-banis-japji-so-dar-sohila", chapter: 1 }, why: "Guru Nanak's morning prayer, beginning with the Mul Mantar." },
      { title: "The Aarti, from Sohila (Ang 13)", ref: { work: "ggs", book: "opening-banis-japji-so-dar-sohila", chapter: 13 }, why: "A hymn where the sky is the worship plate and the sun and moon its lamps; part of the bedtime prayer." },
    ],
    pace: "A page (Ang) at a time is plenty. Reading it aloud, or listening to it sung, helps.",
  },
  {
    id: "tao",
    trad: "taoism",
    tab: "Tao Te Ching",
    title: "New to the Tao Te Ching?",
    img: `${IMG}tradition-taoism/mountain-way-sm.webp`,
    work: "tao-te-ching",
    intro: "The Tao Te Ching is 81 short chapters, most only a few lines. You can read one in a minute and think about it all day.",
    versionsIntro: "We have one English translation, with the Chinese beside it. The Chinese is very terse, so translations of it differ a lot.",
    versions: [
      { id: "legge-ttc", line: "James Legge (1891), in older English, with words he added in parentheses." },
      { id: "ttc-zh", line: "The Classical Chinese, to read beside it." },
    ],
    stepsIntro: "Common ways in, not rules.",
    steps: [
      { title: "Chapter 1", ref: { work: "tao-te-ching", book: "ttc", chapter: 1 }, why: "The short opening chapter. Then one a day, in order." },
      { title: "Chapter 8", ref: { work: "tao-te-ching", book: "ttc", chapter: 8 }, why: "On water, which serves everything and does not strive." },
      { title: "Zhuangzi, chapter 1", ref: { work: "zhuangzi", book: "zhuangzi", chapter: 1 }, why: "After it, the Zhuangzi: stories of freedom and perspective, starting with a giant fish that becomes a bird." },
    ],
    pace: "One chapter a day. Reading it twice, slowly, is better than reading more.",
  },
];

/** The "Other traditions" tab's id. */
export const OTHERS_ID = "others";

/** The traditions with a guide of their own (the rest are in "Other traditions"). */
export const GUIDE_TRADS = new Set(GUIDES.map((g) => g.trad));

export const guideById = (id: string) => GUIDES.find((g) => g.id === id);

/** The tab an address's #hash opens: a guide's id, or a tradition id with a guide ("#islam" is the Quran), else none. */
export function guideFromHash(hash: string): string | undefined {
  let h: string;
  try {
    h = decodeURIComponent(hash.replace(/^#/, "")).toLowerCase();
  } catch {
    return undefined; // (a malformed address: /start#%)
  }
  if (!h) return undefined;
  if (h === OTHERS_ID) return OTHERS_ID;
  return (GUIDES.find((g) => g.id === h) ?? GUIDES.find((g) => g.trad === h))?.id;
}

export const START_PATH = "/start";
export const START_TITLE = "New here? Start here";

/** This page's address for a tradition (its own guide, else the other traditions' list). */
export const startHref = (trad: string) => `${START_PATH}#${GUIDES.find((g) => g.trad === trad)?.id ?? OTHERS_ID}`;
