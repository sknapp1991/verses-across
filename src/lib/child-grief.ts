/**
 * "When a child is grieving" (/hard-days/children, Dec 29): verses, prayers and resources for a parent helping
 * children through grief. Plain data, no imports, so scripts/test-seasons.mts can check it.
 *
 * - VERSES: a few short verses in plain open English versions, quoted exactly as the site has them (the test reads each
 *   one from data/texts/bible and fails on any difference). Bible only for now.
 * - PRAYERS: very short prayers we wrote ourselves. Shown under "Prayers we wrote", never as scripture.
 * - TIPS: honest, general things parents and caregivers often find helpful; no diagnoses or clinical claims, and a
 *   plain pointer to real people (their doctor, the school counselor, a grief group, their church) and to /help.
 */

export type KidVerse = { book: string; bookName: string; chapter: number; verse: string; version: "bbe" | "web" | "bsb"; text: string; when: string };

export const VERSIONS: Record<KidVerse["version"], string> = { bbe: "BBE", web: "WEB", bsb: "BSB" };

export const VERSES: KidVerse[] = [
  { book: "psa", bookName: "Psalm", chapter: 34, verse: "18", version: "bbe", text: "The Lord is near the broken-hearted; he is the saviour of those whose spirits are crushed down.", when: "When their heart hurts." },
  { book: "jhn", bookName: "John", chapter: 11, verse: "35", version: "web", text: "Jesus wept.", when: "Jesus cried when his friend Lazarus died. Crying is allowed." },
  { book: "mat", bookName: "Matthew", chapter: 5, verse: "4", version: "web", text: "Blessed are those who mourn, for they shall be comforted.", when: "When sadness feels like it will never stop." },
  { book: "psa", bookName: "Psalm", chapter: 56, verse: "3", version: "web", text: "When I am afraid, I will put my trust in you.", when: "When they're scared. Short enough to learn by heart." },
  { book: "psa", bookName: "Psalm", chapter: 4, verse: "8", version: "bbe", text: "I will take my rest on my bed in peace, because you only, Lord, keep me safe.", when: "At bedtime." },
  { book: "1pe", bookName: "1 Peter", chapter: 5, verse: "7", version: "bbe", text: "Putting all your troubles on him, for he takes care of you.", when: "When worries pile up." },
  { book: "mat", bookName: "Matthew", chapter: 19, verse: "14", version: "bbe", text: "But Jesus said, Let the little ones come to me, and do not keep them away: for of such is the kingdom of heaven.", when: "Jesus made room for children." },
];

/** The reading page for a verse, in its version. */
export const verseHref = (v: KidVerse) => `/read/bible/${v.book}/${v.chapter}?v=${v.version}#v${v.verse}`;
export const verseLabel = (v: KidVerse) => `${v.bookName} ${v.chapter}:${v.verse}`;

/** Prayers we wrote (not scripture). "___" is where a child says the name. */
export const KID_PRAYERS: string[] = [
  "God, I miss ___. Please hold my heart tonight. Amen.",
  "Jesus, you cried when your friend died. Thank you for staying with me when I'm sad. Amen.",
  "God, when I'm scared, help me remember you are here. Amen.",
  "Thank you for the good times with ___. Help me remember them. Amen.",
  "God, I don't understand. You can have my questions too. Amen.",
];

export const PARENT_PRAYER = "God, give me what I need to care for my children today, and hold me too. Amen.";

export const TIPS: { title: string; text: string }[] = [
  { title: "Use plain words.", text: "\u201cDied\u201d is clearer than \u201cwent to sleep\u201d or \u201cwe lost her,\u201d which can confuse or frighten a young child." },
  { title: "Grief comes in bursts.", text: "A child may cry, then ask to go and play. That is common and doesn't mean they don't care." },
  { title: "Expect the same questions again.", text: "Answer simply each time. \u201cI don't know\u201d is an honest answer." },
  { title: "Say it wasn't their fault.", text: "Young children sometimes think something they did or thought caused it. Tell them plainly that it didn't." },
  { title: "Tell them who will look after them.", text: "Many children quietly worry about this. Say it out loud, more than once." },
  { title: "Keep routines.", text: "Meals, bedtime, school. Ordinary days help a child feel safe." },
  { title: "Let them see you sad.", text: "It shows feelings are allowed. You might say: \u201cI'm sad, and I'm still here to take care of you.\u201d" },
  { title: "Make room for play.", text: "Drawing, stories and play are how many children work through big feelings. A memory box or a drawing for the person can help." },
  { title: "Expect it to come back.", text: "Birthdays, holidays and a new school year can bring grief back. That is normal too." },
];

/** When to reach out for more help (general signs, not a checklist or a diagnosis). */
export const MORE_HELP =
  "If a child's sadness or fear isn't easing over time, or they stop eating or sleeping, pull away from everyone, or keep saying they want to be with the person who died, talk with their doctor or the school counselor soon. If a child talks about hurting themselves or wanting to die, get help right away.";

/** The people who can walk with a family (general; no outside links). */
export const PEOPLE =
  "Their doctor, the school counselor, a children's or family grief group (many hospices and churches run them), and your church's children's or family leader. You don't have to do this alone.";
