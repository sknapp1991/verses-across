/**
 * Example study notes and a what-to-highlight key (/study-notes, Dec 29): for beginners unsure how to study,
 * what to highlight or what to write, and for readers who want to see other styles of notes. These are notes WE wrote as examples, labelled so: no reader's
 * notes are shared anywhere. Plain data, no imports, so scripts/test-seasons.mts can check it; every quoted verse is
 * checked word for word against data/texts/bible.
 *
 * HIGHLIGHT_KEY is only a suggestion: it never changes a reader's colours or saved highlights (study.ts HIGHLIGHTS stays
 * the source of the colours; the key names the five default colour ids and shows their dots).
 */

export type ExampleVerse = { book: string; bookName: string; chapter: number; verses: string; version: "bsb" | "web" | "bbe"; text: string };

/** The passage every example uses, so the styles are easy to compare. */
export const EXAMPLE_PASSAGE: ExampleVerse = {
  book: "pro",
  bookName: "Proverbs",
  chapter: 3,
  verses: "5-6",
  version: "bsb",
  text: "Trust in the LORD with all your heart, and lean not on your own understanding; in all your ways acknowledge Him, and He will make your paths straight.",
};
/** The verse texts the example is made of (each checked against the site's text). */
export const EXAMPLE_PARTS = [
  { verse: "5", text: "Trust in the LORD with all your heart, and lean not on your own understanding;" },
  { verse: "6", text: "in all your ways acknowledge Him, and He will make your paths straight." },
];

export type NoteStyle = { id: string; name: string; what: string; lines: { label?: string; text: string }[] };

export const NOTE_STYLES: NoteStyle[] = [
  {
    id: "caught",
    name: "What caught me",
    what: "Write down the word or line that made you stop, and a few words about why. If this is what you already do, you are already studying: everything else here builds on it.",
    lines: [
      { text: "\u201clean not\u201d: I lean on my own plans a lot. Leaning is what you do when you're tired." },
      { text: "\u201call your heart\u201d, not part of it." },
    ],
  },
  {
    id: "soap",
    name: "SOAP",
    what: "Four short parts: Scripture (copy the verse), Observation (what it says), Application (what it means for today), Prayer.",
    lines: [
      { label: "S", text: "Proverbs 3:5-6." },
      { label: "O", text: "Two instructions (trust, acknowledge) and one promise (straight paths). It's written to someone who has to choose a way." },
      { label: "A", text: "Before the call I'm dreading tomorrow, stop and ask for help first instead of planning every word." },
      { label: "P", text: "God, I don't see the whole path. Help me trust you with the next step." },
    ],
  },
  {
    id: "margin",
    name: "Margin notes",
    what: "Tiny notes beside the verse, like a pencil in a paper Bible: a circled word, a question mark, a link to another verse.",
    lines: [
      { text: "\u25ef \u201ctrust\u201d: the same word again in Psalm 56:3?" },
      { text: "? what does \u201cacknowledge\u201d look like on a normal Tuesday" },
      { text: "\u2192 see Philippians 4:6-7 (worry and peace)" },
      { text: "\u2605 read this on hard mornings" },
    ],
  },
  {
    id: "questions",
    name: "Question journal",
    what: "Ask the passage a few questions and answer in a line each. It's fine to leave one unanswered.",
    lines: [
      { label: "Who is speaking?", text: "A father teaching his son (Proverbs 3:1 says \u201cMy son\u201d)." },
      { label: "What does it say about God?", text: "He can be trusted with all of me, and he guides." },
      { label: "What does it say about me?", text: "My understanding is real but not enough to lean my full weight on." },
      { label: "What's still unclear?", text: "Does \u201cstraight\u201d mean easy? Look at how other versions put it." },
    ],
  },
  {
    id: "prayer",
    name: "Pray it back",
    what: "Turn the verse into your own prayer, in your own words. A prayer journal is a study notebook too.",
    lines: [{ text: "Lord, I want to trust you with all my heart, not just the parts I've worked out. Show me the next step, and I'll take it." }],
  },
];

/** "What to highlight": an optional key. Colour ids are the five defaults in study.ts HIGHLIGHTS (dots shown from there). */
export const HIGHLIGHT_KEY: { color: "yellow" | "green" | "blue" | "pink" | "orange"; what: string; example: string }[] = [
  { color: "yellow", what: "Promises", example: "what God says he will do" },
  { color: "green", what: "Things to do", example: "commands, invitations, \u201ccome\u201d, \u201ctrust\u201d" },
  { color: "blue", what: "Who God is", example: "his names and what he is like" },
  { color: "pink", what: "Verses that stop you", example: "the ones you want to come back to" },
  { color: "orange", what: "Questions", example: "what you don't understand yet" },
];
export const HIGHLIGHT_KEY_NOTE = "Only an idea. Use any colour for anything, or one colour for everything: there's no wrong way.";

/** The reading page for the example passage. */
export const exampleHref = (v: ExampleVerse) => `/read/bible/${v.book}/${v.chapter}?v=${v.version}#v${v.verses.split("-")[0]}`;
