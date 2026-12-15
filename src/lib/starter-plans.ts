/**
 * "New here? Start here" (Dec 15, owner-approved; research: where to start is the top newcomer question in every
 * tradition). Short starter reading plans, built as ordinary plans (plans.ts turns each into a PlanDef with fixed days,
 * so plan-walk, "Next in your plan" and Home's Day card all work), each day with a one-line note on what it is and why.
 * Plain data and pure functions: no React, no storage, no catalog, so scripts/test-starter-plans.mts can check them
 * (it also checks every reference against data/catalog.json). Verses Across only.
 *
 * Notes describe the texts and say what to expect; they never say what to believe.
 */

export type StarterRef = { book: string; chapters: readonly number[] };
export type StarterDay = { refs: readonly StarterRef[]; note: string };
export type Starter = {
  id: string;
  /** The catalog work and the tradition (religion id) it belongs to. */
  work: string;
  trad: string;
  name: string;
  blurb: string;
  /** The short "Before you start" tips for this plan (shown once, then from the plan). */
  tips: readonly string[];
  days: readonly StarterDay[];
};

const d = (book: string, chapters: number | number[], note: string): StarterDay => ({ refs: [{ book, chapters: Array.isArray(chapters) ? chapters : [chapters] }], note });

const BIBLE_TIPS = [
  "A reference like John 3:16 means the book (John), chapter 3, verse 16.",
  "Translations word things differently. WEB is written in plain modern English; use the versions button to add it, or to read two side by side.",
  "Long lists of names or old laws? It is fine to skim them and keep going.",
  "Going slow, or missing a day, is fine. Your plan waits, and you pick up right where you left off.",
  "Tap any verse to see related verses or the original words.",
];

export const STARTERS: readonly Starter[] = [
  {
    id: "start-bible-14",
    work: "bible",
    trad: "christianity",
    name: "New to the Bible: first 2 weeks",
    blurb: "A gentle first look: all of Mark, a few Psalms, the opening of Genesis, John 1, Acts, Philippians. 14 days, about two chapters a day.",
    tips: BIBLE_TIPS,
    days: [
      // (all of Mark, two chapters a day: a first reader should meet the whole story, not jump to its ending)
      d("mrk", [1, 2], "Mark is the shortest Gospel: a fast, clear first look at Jesus' life. Two short chapters a day."),
      d("mrk", [3, 4], "Jesus chooses his first followers, then teaches in parables: short stories with a point."),
      d("mrk", [5, 6], "Healings, a storm on the lake, and the followers sent out on their own."),
      d("mrk", [7, 8], "An argument about tradition, then Jesus' question to his followers: who do you say I am?"),
      d("mrk", [9, 10], "On the road toward Jerusalem, with teaching about who is first and who is last."),
      d("mrk", [11, 12], "Jesus arrives in Jerusalem and is questioned in the temple."),
      d("mrk", [13, 14], "Words about hard times to come, then the last supper and the arrest."),
      d("mrk", [15, 16], "How Mark's story ends: the cross, and the morning after."),
      d("psa", [1, 23, 139], "Psalms are poems and songs. Three short, well-loved ones: two ways of living, being looked after, being known."),
      d("gen", [1, 2, 3], "The opening of the Bible: two tellings of the beginning, then the story of the garden. Read it as a story first; the questions can wait."),
      d("jhn", 1, "John is another Gospel, written in a more reflective voice. Its first chapter sets out who it says Jesus is."),
      d("act", [1, 2], "Acts picks up after the Gospels: how the first followers began to gather and spread their message."),
      d("php", [1, 2], "Philippians is a short, warm letter. Letters are one person writing to a group, so read it like a letter."),
      d("php", [3, 4], "The rest of the letter, and the end of the two weeks. Next, if you like: the Gospels in 30 days, or carry on in Acts."),
    ],
  },
  {
    id: "start-quran-10",
    work: "quran",
    trad: "islam",
    name: "New to the Qur'an: first 10 days",
    blurb: "Start with the opening chapter and the short surahs, then two longer stories. Not Al-Baqarah first.",
    tips: [
      "A reference like 2:255 means surah (chapter) 2, verse (ayah) 255.",
      "Translations word things differently, and a translation is not the Arabic itself. Use the versions button to read another one or compare.",
      "You do not need to start at the beginning. Many readers start with Al-Fatiha and the short surahs; Al-Baqarah, the second and longest, comes easier later.",
      "A few verses a day is a good pace. Going slow, or missing a day, is fine: pick up where you left off.",
      "Tap any verse to see related verses.",
    ],
    days: [
      d("quran", 1, "Al-Fatiha, the opening: seven short verses."),
      d("quran", 112, "Al-Ikhlas: four short verses, one of the most recited."),
      d("quran", [113, 114], "Al-Falaq and An-Nas: two short surahs, usually read together."),
      d("quran", [103, 108], "Al-Asr and Al-Kawthar: two very short surahs, a few lines each."),
      d("quran", [93, 94], "Ad-Duha and Ash-Sharh: two short, gentle surahs that are often read together."),
      d("quran", [97, 99], "Al-Qadr and Az-Zalzalah: two more short surahs from the last section."),
      d("quran", 12, "Yusuf: a single story told from start to finish. The longest day of the plan."),
      d("quran", 19, "Maryam: a story surah that tells of Maryam, Zakariya and Isa."),
      d("quran", 55, "Ar-Rahman: a lyrical surah with a refrain that repeats."),
      d("quran", 36, "Ya-Sin: a medium-length surah, a bridge to the longer ones. Next, if you like: the Quran in 30 days."),
    ],
  },
  {
    id: "start-gita-6",
    work: "gita",
    trad: "hinduism",
    name: "New to the Bhagavad Gita: start at chapter 2",
    blurb: "Six chapters, one a day, starting where the teaching begins.",
    tips: [
      "Chapter 1 sets the scene on a battlefield; the teaching starts in chapter 2, so you can begin there and come back to 1 later.",
      "The Gita is a book to sit with, not rush. A chapter a day, or a few verses of it, is plenty.",
      "Translations differ a lot. Use the versions button to compare, or read another one later.",
      "If a verse does not land, skip it and keep going. Missing a day is fine too.",
    ],
    days: [
      d("gita", 2, "Chapter 2: where the teaching begins, in answer to Arjuna's doubt."),
      d("gita", 3, "Chapter 3: on acting without clinging to the results."),
      d("gita", 4, "Chapter 4: how action, knowledge and offering fit together."),
      d("gita", 6, "Chapter 6: on meditation, and how to sit and steady the mind."),
      d("gita", 12, "Chapter 12: one of the shortest, on devotion."),
      d("gita", 18, "Chapter 18: the last chapter, which sums up what came before. Chapter 1 is waiting if you want the scene-setting."),
    ],
  },
  {
    id: "start-dhammapada-7",
    work: "dhammapada",
    trad: "buddhism",
    name: "New to the Dhammapada: first week",
    blurb: "One short chapter a day for a week, in the order they come.",
    tips: [
      "The Dhammapada is a collection of short verses grouped into 26 chapters. Each is a few minutes.",
      "You can read it one verse at a time. Pausing on one that stays with you is the whole idea.",
      "Translations differ. Use the versions button to read another one or compare.",
      "Going slow, or missing a day, is fine. Pick up where you left off.",
    ],
    days: [
      d("dhp", 1, "Chapter 1, the Twin Verses: short paired sayings about how the mind shapes what follows."),
      d("dhp", 2, "Chapter 2, on heedfulness: being awake to what you are doing."),
      d("dhp", 3, "Chapter 3, on the mind: how it wanders and how it can be steadied."),
      d("dhp", 4, "Chapter 4, Flowers: images from the garden and the path."),
      d("dhp", 5, "Chapter 5, on the fool: the habits of a mind not yet at ease."),
      d("dhp", 6, "Chapter 6, on the wise: what a settled person looks like."),
      d("dhp", 20, "Chapter 20, the Path: a good place to stop. Next, if you like: the Dhammapada in 26 days."),
    ],
  },
];

export const starterById = (id: string) => STARTERS.find((s) => s.id === id);
export const isStarterId = (id: string) => STARTERS.some((s) => s.id === id);

/** A starter's days as plan days: each chapter a reference, with the day's note. */
export const starterDays = (s: Starter): { refs: { work: string; book: string; chapter: number }[]; note: string }[] =>
  s.days.map((day) => ({ refs: day.refs.flatMap((r) => r.chapters.map((chapter) => ({ work: s.work, book: r.book, chapter }))), note: day.note }));

/**
 * Which starters to offer for the traditions the reader chose (religion ids; none = everything): those of the chosen
 * traditions, or all of them when none of the choice has one (Judaism alone) or nothing is chosen. One result means
 * "start that one" with no chooser.
 */
export function startersFor(chosen: readonly string[]): readonly Starter[] {
  const mine = chosen.length ? STARTERS.filter((s) => chosen.includes(s.trad)) : [];
  return mine.length ? mine : STARTERS;
}

/** Starters in the Plans list: the reader's own traditions first (a stable sort). */
export const startersOrdered = (chosen: readonly string[]): Starter[] => {
  const first = chosen.length ? STARTERS.filter((s) => chosen.includes(s.trad)) : [];
  return [...first, ...STARTERS.filter((s) => !first.includes(s))];
};

/** Whether the "New to this? Start here" link shows on Home's Today area: a brand-new reader (nothing read, no plan started). */
export const showStartHere = (o: { hasLast: boolean; anyPlanStarted: boolean; library: boolean }) => !o.library && !o.hasLast && !o.anyPlanStarted;

/** Whether a starter plan's "Before you start" card is due: a starter, on its first day, not dismissed. */
export const tipsDue = (planId: string, dayIndex: number, dismissed: readonly string[]) => isStarterId(planId) && dayIndex === 0 && !dismissed.includes(planId);
