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
  { href: "/study-paths", title: "Study paths", note: "Guided four-week courses across traditions, with a question to reflect on each day." },
  { href: "/word-journeys", title: "Word journeys", note: "Follow one Hebrew or Greek word through the whole Bible: every place it appears." },
  { href: "/aleph-alpha-alif", title: "Letters as numbers", note: "Hebrew, Greek and Arabic letters as numbers: strands, circles, a score and puzzles, and the Bible verses as tones." },
  { href: "/echoes", title: "Echoes", note: "Where later texts quote or retell earlier ones, and a map of the Bible's books by verses closest in meaning." },
  { href: "/speed-reader", title: "Speed reader", note: "One word at a time, at the pace you choose, from slow to very fast." },
] as const;
