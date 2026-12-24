/**
 * The public Study lab's tools (my brother, Dec 2: the public lab keeps seven). The index (src/app/study-lab/page.tsx),
 * the helper's prompt (helper/prompt.ts) and the helper's whitelist (helper/paths.ts) follow this list; the six that
 * moved to the private lab keep their addresses and wait in private-lab.ts GRADUATING_PAGES. When one graduates, move
 * its entry back here (same address) and see docs/pop-culture-roadmap.md "Pending releases".
 * Plain data: safe on the server, in the browser and in scripts. scripts/test-lab-seven.mts checks it.
 */
export const PUBLIC_LAB_PAGES = [
  { href: "/pop-culture-bible", title: "Pop culture Bible", note: "Everyday sayings, films, books and songs that come from the Bible, sayings people only think are in it, and famous lines from other traditions, each with a plain answer and its source." },
  { href: "/time-and-place", title: "Time and place", note: "When and where the texts were written, and the places a chapter names on a map." },
  { href: "/study-paths", title: "Study paths", note: "Guided courses of lessons across traditions, at your own pace, with a question to reflect on in each." },
  { href: "/word-journeys", title: "Word journeys", note: "Follow one Hebrew or Greek word through the Bible, every place it appears, or see one idea (mercy, peace, light) in several traditions' own words." },
  { href: "/aleph-alpha-alif", title: "Letters as numbers", note: "Count any word, name or verse in Hebrew, Greek or Arabic, see the famous numbers with honest notes, and flip through odd facts and old traditions." },
  { href: "/echoes", title: "Echoes", note: "Every New Testament quotation of the Old, and stories and sayings told in more than one tradition, side by side." },
  { href: "/speed-reader", title: "Speed reader", note: "One word at a time, at the pace you choose. Best for reviewing a passage you know." },
] as const;

/**
 * The new Study lab index's left rail (hub 3f0f602e): the public tools in four groups. Every public tool
 * is in exactly one group (scripts/test-article-badges.mts checks it); a graduating tool joins one when it comes back.
 */
export const LAB_GROUPS: { id: string; name: string; note: string; hrefs: string[] }[] = [
  { id: "read-deeper", name: "Read deeper", note: "Courses, echoes between the texts, and the Bible in films and books.", hrefs: ["/study-paths", "/echoes", "/pop-culture-bible"] },
  { id: "maps-time", name: "Maps and time", note: "Where and when: places on a map and the texts in time.", hrefs: ["/time-and-place"] },
  { id: "words", name: "Words and languages", note: "Follow a Hebrew or Greek word through the Bible, or one idea across traditions.", hrefs: ["/word-journeys"] },
  { id: "play", name: "Play and practise", note: "Letters as numbers with tones and \u201cDid you know\u201d cards, and reading at speed.", hrefs: ["/aleph-alpha-alif", "/speed-reader"] },
];

/**
 * "Try this" on the Study lab index (docs/recs-study-lab-dec23.md #4, my brother's "lets do it", Dec 23): two real
 * examples per public tool, each opening the tool on that example (no empty picker first). Every address here is
 * checked by scripts/test-lab-deep-links.mts against the tool's own data (journeys.json, STARTERS, QUOTATIONS,
 * PARALLELS, the Pop culture items, the Study paths, LAYER_VERSES), so a renamed example fails the test, not the reader.
 * Since the v4 index (my brother, hub 2e7c22cb: "let's not have it jump rank or hierarchy") the index no longer shows
 * them; they stay here as known-good deep links (scripts/test-word-journeys.mts uses them too).
 */
export const LAB_TRY: Record<string, { label: string; href: string }[]> = {
  "/pop-culture-bible": [
    { label: "Is \u201cGod helps those who help themselves\u201d in the Bible?", href: "/pop-culture-bible/god-helps" },
    { label: "\u201cThe writing on the wall\u201d", href: "/pop-culture-bible/writing-wall" },
    { label: "Did Gandhi say \u201can eye for an eye\u2026\u201d?", href: "/pop-culture-bible/whole-world-blind" },
  ],
  "/time-and-place": [
    { label: "Paul\u2019s second journey, stop by stop", href: "/time-and-place?journey=paul2" },
    { label: "The places in Acts 27, the shipwreck", href: "/time-and-place?ch=act.27" },
  ],
  "/study-paths": [
    { label: "Water across traditions: the first lesson", href: "/study-paths?path=water&day=1&view=day" },
    { label: "Mercy: the first lesson", href: "/study-paths?path=mercy&day=1&view=day" },
  ],
  "/word-journeys": [
    { label: "Follow chesed (loyal love)", href: "/word-journeys?w=H2617" },
    { label: "Mercy in five scriptures\u2019 own words", href: "/word-journeys?m=mercy" },
  ],
  "/aleph-alpha-alif": [
    { label: "Count your own name, letter by letter", href: "/aleph-alpha-alif#count" },
    { label: "John 1:1 in Greek, as beads and tones", href: "/aleph-alpha-alif#verse-jhn" },
  ],
  "/echoes": [
    { label: "Isaiah 7:14, quoted in Matthew", href: "/echoes?v=bible/isa/7:14" },
    { label: "The great flood across traditions", href: "/echoes?story=flood" },
  ],
  "/speed-reader": [
    { label: "Psalm 23, one word at a time", href: "/speed-reader?ch=psa.23" },
    { label: "John 1", href: "/speed-reader?ch=jhn.1" },
  ],
};

/**
 * The public lab's search titles and descriptions (open to search since Dec 23, recs #1: the index, the seven tools
 * and Pop culture Bible's sayings; the private lab and the six graduating tools stay noindex and out of the sitemap).
 * Titles say what someone would search for; the layout adds " · Verses Across".
 */
export const LAB_SEO: Record<string, { title: string; description: string }> = {
  "/study-lab": {
    title: "Study lab: Bible maps, word studies, echoes and sayings",
    description:
      "Free study tools: the places Bible chapters name, on a map, one Hebrew or Greek word through the whole Bible, where the New Testament quotes the Old, everyday sayings that come from the Bible, and guided study paths across traditions.",
  },
  "/pop-culture-bible": {
    title: "Is it in the Bible? Everyday sayings, films and songs from the Bible",
    description:
      "Sayings we use every day (the writing on the wall, a drop in the bucket), the ones people think are biblical but aren't, famous lines from other traditions, and books, films and songs, each with a plain answer and its source.",
  },
  "/time-and-place": {
    title: "Bible maps: the places Bible chapters name, Paul's journeys, and when the scriptures were written",
    description:
      "A map of the places each Bible chapter names, Abraham's, the Exodus and Paul's journeys stop by stop, the empires of each era, and a timeline of when the world's scriptures were written.",
  },
  "/study-paths": {
    title: "Study paths: guided lessons across the world's scriptures",
    description: "Short guided courses (creation, the Word, mercy, water) reading the scriptures of several traditions side by side, at your own pace, with a question to reflect on in each lesson.",
  },
  "/word-journeys": {
    title: "Word journeys: follow a Hebrew or Greek word through the Bible",
    description: "Choose a Hebrew or Greek word (chesed, shalom, logos, agapē) and see every verse where it appears, what it means and how the KJV translates it, or one idea like mercy across the Quran, the Gita and more.",
  },
  "/aleph-alpha-alif": {
    title: "Letters as numbers: gematria, isopsephy and abjad",
    description: "Hebrew gematria, Greek isopsephy and Arabic abjad: count any word, name or verse of the Hebrew Bible, Greek New Testament or Quran letter by letter, with the famous numbers (26, 18, 666, 786) and curious facts.",
  },
  "/echoes": {
    title: "Echoes: where the New Testament quotes the Old, and stories told across traditions",
    description: "Over 500 Old Testament quotations and allusions in the New, side by side; and 75 stories and sayings told across traditions, from the flood to the golden rule.",
  },
  "/speed-reader": {
    title: "Speed reader: read scripture one word at a time",
    description: "Read any chapter on the site one word at a time, at the pace you choose, with the verse shown around the word. Good for reviewing a passage you know.",
  },
};
