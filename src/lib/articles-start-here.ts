/**
 * "New here? Start with these": the hand-picked row at the top of /articles (docs/articles-review.md, suggestion 10).
 *
 * To change it: list three or four article slugs (the folder names in data/articles/), in the order a first-time
 * reader should take them. Only published articles show; `npx tsx scripts/test-articles.mts` says if a slug is
 * misspelt, not published yet, or listed twice.
 */
export const START_HERE: readonly string[] = [
  "worship", // a wide door in: what every tradition means by worship
  "clean-vs-pure", // one concrete question, three traditions side by side
  "truth-part-1", // the first part of the On Truth series
  "blind-sculptor", // the scriptures on knowing, in an age of AI
];

/** The short line under each pick (optional; else the card shows the article's subtitle). */
export const START_HERE_NOTE: Readonly<Record<string, string>> = {
  worship: "Start wide: what the traditions mean by worship.",
  "clean-vs-pure": "One question, three traditions side by side.",
  "truth-part-1": "What the scriptures and the philosophers mean by truth.", // (the row adds "Part 1 of N" itself)
  "blind-sculptor": "Machines, names and the image of God.",
};
