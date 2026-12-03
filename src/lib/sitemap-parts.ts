/**
 * The sitemap, in parts (docs/seo-plan.md plan #11 / 1.7): /sitemap.xml is an index (src/app/sitemap.xml/route.ts)
 * of /sitemap/<id>.xml files (src/app/sitemap.ts): "pages" (home, the directory, About and the other pages),
 * "articles", "themes", and one per tradition (shelf, on Library Across) holding its chapters. Search Console then shows
 * indexed counts per part (which traditions Google reads), and the 50,000-addresses-per-file limit is far off.
 *
 * Every address is listed once: a chapter goes in the part of the tradition its book is first shelved under (1 Enoch
 * is on two shelves, listed once). Dates (lastmod) only where they're known: an article's modified date. Texts carry
 * none (their files' dates aren't known on the server; a wrong date is worse than none).
 *
 * Plain data, no Next.js imports, so scripts/test-seo.mts can check that the parts cover every address exactly once.
 */
import { booksOfWork, catalog, isLiteratureWork, sideOfWork } from "./catalog";
import { chapterPath, SITE } from "./seo-shared";
import { DIRECTORY_PATHS } from "./directory";
import type { Side } from "./site";
import themes from "../../public/themes/index.json";
import articleIndex from "../../public/articles/index.json";
import type { ArticleSummary } from "./articles";

export type SitemapEntry = { url: string; lastModified?: string; priority?: number };
export type SitemapPart = { id: string; entries: SitemapEntry[] };

const articles = articleIndex as ArticleSummary[];
/** Part ids that aren't traditions (a tradition with one of these ids would clash: the test checks). */
export const PAGE_PARTS = ["pages", "articles", "themes"] as const;

/** All parts of a site's sitemap, in order; parts with no addresses are left out. */
export function sitemapParts(side: Side, origin = SITE): SitemapPart[] {
  const pages: SitemapEntry[] = [
    { url: `${origin}/`, priority: 1 },
    { url: `${origin}${DIRECTORY_PATHS[side]}`, priority: 0.8 },
    { url: `${origin}/themes`, priority: 0.6 },
    ...(side === "scriptures" ? [{ url: `${origin}/differences`, priority: 0.5 }, { url: `${origin}/bible-history`, priority: 0.5 }] : []),
    { url: `${origin}/about`, priority: 0.5 },
    { url: `${origin}/whats-new`, priority: 0.3 },
    { url: `${origin}/coming-soon`, priority: 0.3 },
  ];
  // Articles: only published ones (previews in review are unlisted and noindex), plus the list once there is one.
  const published = side === "scriptures" ? articles.filter((a) => a.status === "published") : [];
  if (published.length) {
    const newest = published.map((a) => a.modified || a.date).filter(Boolean).sort().pop();
    pages.push({ url: `${origin}/articles`, priority: 0.5, ...(newest ? { lastModified: newest } : {}) });
  }
  const articleEntries: SitemapEntry[] = published.map((a) => ({
    url: `${origin}/articles/${a.slug}`,
    priority: 0.5,
    ...(a.modified || a.date ? { lastModified: a.modified || a.date } : {}),
  }));
  const themeEntries: SitemapEntry[] = themes
    .filter((t) => ((t as { side?: string }).side ?? "scriptures") === side)
    .map((t) => ({ url: `${origin}/themes/${t.id}`, priority: 0.5 }));

  // Chapters, by the tradition (shelf) each book is first shelved under.
  const byTradition = new Map<string, SitemapEntry[]>();
  for (const w of catalog.works.filter((w) => sideOfWork(w.id) === side))
    for (const b of booksOfWork(w.id)) {
      const list = byTradition.get(b.religion.id) ?? [];
      byTradition.set(b.religion.id, list);
      // Literature: one address per book (every chapter would make Library Across's list very long; the chapters link on).
      const last = isLiteratureWork(w.id) ? 1 : b.chapters!;
      for (let c = 1; c <= last; c++) list.push({ url: `${origin}${chapterPath({ work: w.id, book: b.id, chapter: c })}` });
    }
  // in the catalog's order of traditions
  const traditionParts = catalog.religions.filter((r) => byTradition.get(r.id)?.length).map((r) => ({ id: r.id, entries: byTradition.get(r.id)! }));

  return [{ id: "pages", entries: pages }, { id: "articles", entries: articleEntries }, { id: "themes", entries: themeEntries }, ...traditionParts].filter((p) => p.entries.length > 0);
}
