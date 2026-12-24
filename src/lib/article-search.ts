/**
 * Articles in the site's search (recs-articles-dec23 #3): the search panel lists the published articles whose title,
 * description, summary, themes or traditions hold every word typed (a word may be the start of a longer one: "fast"
 * finds "Fasting"), best first, above the verse results. The list is public/articles/search.json (published articles
 * only, a few KB), written by scripts/build-articles.mts and fetched once, the first time a word is searched.
 * Words are normalised as the verse search does (src/lib/search-text.ts: case and accents ignored).
 */
import { words } from "./search-text";

export type ArticleSearchEntry = { slug: string; title: string; description: string; summary: string; tags: string[] };
export type ArticleMatch = { slug: string; title: string; description: string };

/** Words too common to search an article by on their own. */
const STOP = new Set(
  "a an and are as at be but by for from has have he her his i in is it its of on or our she so that the their them they this to was we were what when which who with you your".split(" "),
);

/** The query's words worth matching: normalised, without the common ones (and nothing when no word is 2+ letters). */
export function articleTerms(query: string): string[] {
  const all = words(query).filter((w) => !STOP.has(w));
  return all.some((w) => w.length >= 2) ? [...new Set(all)] : [];
}

/**
 * The entries that hold every term (as a whole word or the start of one), best first: a word in the title counts 3,
 * in the themes or traditions 2, in the description or summary 1. At most `max`.
 */
export function matchArticles(entries: ArticleSearchEntry[], query: string, max = 3): ArticleMatch[] {
  const terms = articleTerms(query);
  if (!terms.length) return [];
  const has = (list: string[], t: string) => list.some((w) => w.startsWith(t));
  const scored: { e: ArticleSearchEntry; score: number; at: number }[] = [];
  entries.forEach((e, at) => {
    const title = words(e.title);
    const tags = words(e.tags.join(" "));
    const body = words(`${e.description} ${e.summary}`);
    let score = 0;
    for (const t of terms) {
      const s = has(title, t) ? 3 : has(tags, t) ? 2 : has(body, t) ? 1 : 0;
      if (!s) return; // every word must be found
      score += s;
    }
    scored.push({ e, score, at });
  });
  return scored
    .sort((a, b) => b.score - a.score || a.at - b.at)
    .slice(0, max)
    .map(({ e }) => ({ slug: e.slug, title: e.title, description: e.description }));
}

let list: Promise<ArticleSearchEntry[]> | null = null;
/** The published articles' search list (fetched once; a failed fetch is tried again next time). */
export function loadArticleSearch(): Promise<ArticleSearchEntry[]> {
  return (list ??= fetch("/articles/search.json")
    .then((r) => (r.ok ? (r.json() as Promise<ArticleSearchEntry[]>) : Promise.reject(new Error(String(r.status)))))
    .then((l) => (Array.isArray(l) ? l : []))
    .catch(() => {
      list = null;
      return [];
    }));
}
