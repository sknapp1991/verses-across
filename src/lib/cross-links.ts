/**
 * Articles and the Study lab, linked to each other (my brother, hub 21f5c6fa: "link to articles from study lab, link to
 * study lab from articles"): a pill on each landing, an "Articles" link in the lab's top bar, and one quiet line at the
 * end of an article (Further study) that names a lab tool when the article clearly fits one.
 *
 * Both are Verses Across pages: on Library Across /articles redirects to versesacross.com and /study-lab (and every lab
 * tool) is a 404, so the links show only on the scriptures side (crossLinksOn).
 *
 * Plain data: safe on the server, in the browser and in scripts. scripts/test-cross-links.mts checks it.
 */
import { POP_SERIES, type Article, type Depth } from "./articles";
import type { Side } from "./site";

export const LAB_CROSS = { href: "/study-lab", name: "Study lab", line: "hands-on tools for going deeper" } as const;
export const ARTICLES_CROSS = { href: "/articles", name: "Articles", line: "essays that read across traditions" } as const;

/** The two pages exist only on Verses Across. */
export const crossLinksOn = (side: Side) => side === "scriptures";

/** How many Hebrew or Greek words an article's study guide needs, and their share of its words, to be a word study. */
export const WORD_STUDY_MIN = 4;

export type LabLine = { href: string; text: string };

/**
 * The line at the end of an article: an article written beside one tool goes to it (ARTICLE_TOOL); a Pop culture Bible article goes to that tool; a word study (at least
 * WORD_STUDY_MIN Hebrew or Greek words in this depth's study guide, and at least half of its words) goes to Word
 * journeys, which follows exactly those two languages; anything else to the Study lab itself. (No reliable signal for
 * places yet: the guide's names don't tell a place from a person, so Time and place isn't picked.)
 */
/** Articles written beside one lab tool: their line names it (my brother, hub fee6cfd5: the essay and the tool link both ways). */
export const ARTICLE_TOOL: Record<string, LabLine> = {
  "letters-as-numbers": { href: "/aleph-alpha-alif", text: "Count any word or verse yourself in Letters as numbers" },
};

export function labLineFor(article: Pick<Article, "series" | "tiers"> & { slug?: string }, depth: Depth): LabLine {
  const tool = article.slug ? ARTICLE_TOOL[article.slug] : undefined;
  if (tool) return tool;
  if (article.series === POP_SERIES) return { href: "/pop-culture-bible", text: "More films, books and sayings in the Pop culture Bible" };
  const words = (article.tiers[depth]?.study ?? []).filter((r) => r.kind === "word");
  const biblical = words.filter((r) => r.lang === "Hebrew" || r.lang === "Greek").length;
  if (biblical >= WORD_STUDY_MIN && biblical * 2 >= words.length) return { href: "/word-journeys", text: "Follow a Hebrew or Greek word through the Bible in Word journeys" };
  return { href: LAB_CROSS.href, text: "More ways in: the Study lab" };
}
