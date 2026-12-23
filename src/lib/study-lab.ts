/**
 * The public Study lab's tools (my brother, Dec 2: the public lab keeps seven). The index (src/app/study-lab/page.tsx),
 * the helper's prompt (helper/prompt.ts) and the helper's whitelist (helper/paths.ts) follow this list; the six that
 * moved to the private lab keep their addresses and wait in private-lab.ts GRADUATING_PAGES. When one graduates, move
 * its entry back here (same address) and see docs/pop-culture-roadmap.md "Pending releases".
 * Plain data: safe on the server, in the browser and in scripts. scripts/test-lab-seven.mts checks it.
 */
export const PUBLIC_LAB_PAGES = [
  { href: "/pop-culture-bible", title: "Pop culture Bible", note: "Everyday sayings, films, books and songs that come from the Bible, each linked to its verse, and deep dives into single films." },
  { href: "/time-and-place", title: "Time and place", note: "When and where the texts were written, and the places a chapter names on a map." },
  { href: "/study-paths", title: "Study paths", note: "Guided courses of lessons across traditions, at your own pace, with a question to reflect on in each." },
  { href: "/word-journeys", title: "Word journeys", note: "Follow one Hebrew or Greek word through the whole Bible: every place it appears." },
  { href: "/aleph-alpha-alif", title: "Letters as numbers", note: "Hebrew, Greek and Arabic letters as numbers: strands, circles, a score and puzzles, and the Bible verses as tones." },
  { href: "/echoes", title: "Echoes", note: "Where later texts quote or retell earlier ones, and a map of the Bible's books by verses closest in meaning." },
  { href: "/speed-reader", title: "Speed reader", note: "One word at a time, at the pace you choose. Best for reviewing a passage you know." },
] as const;

/**
 * The new Study lab index's left rail (hub 3f0f602e): the public tools in four groups. Every public tool
 * is in exactly one group (scripts/test-article-badges.mts checks it); a graduating tool joins one when it comes back.
 */
export const LAB_GROUPS: { id: string; name: string; note: string; hrefs: string[] }[] = [
  { id: "read-deeper", name: "Read deeper", note: "Courses, echoes between the texts, and the Bible in films and books.", hrefs: ["/study-paths", "/echoes", "/pop-culture-bible"] },
  { id: "maps-time", name: "Maps and time", note: "Where and when: places on a map and the texts in time.", hrefs: ["/time-and-place"] },
  { id: "words", name: "Words and languages", note: "Follow a Hebrew or Greek word through the whole Bible.", hrefs: ["/word-journeys"] },
  { id: "play", name: "Play and practise", note: "Letters as numbers with puzzles and tones, and reading at speed.", hrefs: ["/aleph-alpha-alif", "/speed-reader"] },
];
