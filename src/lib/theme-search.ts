/**
 * Themes in the site's search (Skylar, Dec 23: "searching themes ... dont see anything for searching themes"): the
 * search panel lists this site's themes whose name, group or one-line description hold every word typed (a word may be
 * the start of a longer one: "forgiv" finds "Forgiveness"), best first, above the articles and verses. The list is
 * public/themes/index.json (loadThemeIndex, ~25 KB), fetched the first time a word is searched.
 * Words are normalised as the verse search does (case and accents ignored); the common words are left out as for
 * articles (articleTerms).
 */
import { articleTerms } from "./article-search";
import { words } from "./search-text";
import type { ThemeSummary } from "./themes";

export type ThemeMatch = Pick<ThemeSummary, "id" | "name" | "group" | "text" | "traditions" | "books">;

/**
 * The themes of `side` that hold every term (as a whole word or the start of one), best first. Each term adds 3 when
 * it is in the name, 2 in the group and 1 in the description (added up, so "death" in the name, the group and the
 * description beats "death" in the group only). At most `max`.
 */
export function matchThemes(themes: ThemeSummary[], query: string, side: ThemeSummary["side"], max = 4): ThemeMatch[] {
  const terms = articleTerms(query);
  if (!terms.length) return [];
  const has = (list: string[], t: string) => list.some((w) => w.startsWith(t));
  const scored: { t: ThemeSummary; score: number; at: number }[] = [];
  themes.forEach((t, at) => {
    if ((t.side ?? "scriptures") !== side) return;
    const name = words(t.name);
    const group = words(t.group);
    const text = words(t.text);
    let score = 0;
    for (const term of terms) {
      const s = (has(name, term) ? 3 : 0) + (has(group, term) ? 2 : 0) + (has(text, term) ? 1 : 0);
      if (!s) return; // every word must be found
      score += s;
    }
    scored.push({ t, score, at });
  });
  return scored
    .sort((a, b) => b.score - a.score || a.at - b.at)
    .slice(0, max)
    .map(({ t }) => ({ id: t.id, name: t.name, group: t.group, text: t.text, traditions: t.traditions, books: t.books }));
}
