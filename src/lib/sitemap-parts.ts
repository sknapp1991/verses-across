/**
 * The sitemap, in parts (docs/seo-plan.md plan #11 / 1.7): /sitemap.xml is an index (src/app/sitemap.xml/route.ts)
 * of /sitemap/<id>.xml files (src/app/sitemap/[part]/route.ts; plain route handlers, not the sitemap.ts convention, which claims /sitemap.xml): "pages" (home, the directory, About and the other pages),
 * "articles", "themes", "lab" (the public Study lab), "languages" (/languages and each language's page), and one per tradition (shelf, on Library Across) holding the tradition's own page
 * (/traditions/<id>, Verses Across), its works' and books' own pages
 * (/read/bible, /read/bible/jhn: src/lib/landing.ts) and its chapters. Search Console then shows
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
import { bookLandingPath, workLandingPath } from "./landing";
import type { Side } from "./site";
import themes from "../../public/themes/index.json";
import articleIndex from "../../public/articles/index.json";
import type { ArticleSummary } from "./articles";
import { PUBLIC_LAB_PAGES } from "./study-lab";
import { POP_PAGES, popIndexable, popPagePath } from "./pop-pages";
import { stubTarget } from "./stub-chapters";
import { DOORWAYS, doorwayPath } from "./restricted-doorways";
import { isTraditionDoorway, START_HERE_PATH } from "./tradition-doorways";
import { hubIds, hubPath } from "./tradition-hubs";
import { languagePages, languagePath, LANGUAGES_PATH } from "./language-pages";

export type SitemapEntry = { url: string; lastModified?: string; priority?: number };
export type SitemapPart = { id: string; entries: SitemapEntry[] };

const articles = articleIndex as ArticleSummary[];
/** Part ids that aren't traditions (a tradition with one of these ids would clash: the test checks). */
export const PAGE_PARTS = ["pages", "articles", "themes", "lab", "languages"] as const;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const newest = (entries: SitemapEntry[]) =>
  entries
    .map((e) => e.lastModified)
    .filter((d): d is string => !!d)
    .sort()
    .pop();

/** A part's address: /sitemap/<id>.xml (src/app/sitemap/[part]/route.ts). */
export const partPath = (id: string) => `/sitemap/${id}.xml`;
/** The part a /sitemap/[part] parameter names ("christianity.xml" → christianity), or null. */
export const partOf = (parts: readonly SitemapPart[], param: string) => (param.endsWith(".xml") ? (parts.find((p) => `${p.id}.xml` === param) ?? null) : null);

/** /sitemap.xml: the index of the parts. */
export function sitemapIndexXml(parts: readonly SitemapPart[], origin = SITE): string {
  const items = parts.map((p) => {
    const d = newest(p.entries);
    return `<sitemap><loc>${esc(origin + partPath(p.id))}</loc>${d ? `<lastmod>${esc(d)}</lastmod>` : ""}</sitemap>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join("\n")}\n</sitemapindex>\n`;
}

/** One part as a sitemap file. */
export function sitemapPartXml(part: SitemapPart): string {
  const items = part.entries.map(
    (e) => `<url><loc>${esc(e.url)}</loc>${e.lastModified ? `<lastmod>${esc(e.lastModified)}</lastmod>` : ""}${e.priority !== undefined ? `<priority>${e.priority}</priority>` : ""}</url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join("\n")}\n</urlset>\n`;
}

/** All parts of a site's sitemap, in order; parts with no addresses are left out. */
export function sitemapParts(side: Side, origin = SITE): SitemapPart[] {
  const pages: SitemapEntry[] = [
    { url: `${origin}/`, priority: 1 },
    { url: `${origin}${DIRECTORY_PATHS[side]}`, priority: 0.8 },
    { url: `${origin}/themes`, priority: 0.6 },
    ...(side === "scriptures" ? [{ url: `${origin}/differences`, priority: 0.5 }, { url: `${origin}/bible-history`, priority: 0.5 }] : []),
    // (Dec 29) "New here? Start here": which version, where to begin (src/app/start), Verses Across only
    ...(side === "scriptures" ? [{ url: `${origin}/start`, priority: 0.7 }] : []),
    { url: `${origin}/about`, priority: 0.5 },
    // (Dec 30) what anyone may take and build on (src/app/reuse), both sites
    { url: `${origin}/reuse`, priority: 0.4 },
    // (Dec 29) how our AI translations are made and checked, Verses Across only
    ...(side === "scriptures" ? [{ url: `${origin}/about/ai-translations`, priority: 0.4 }] : []),
    { url: `${origin}/whats-new`, priority: 0.3 },
    { url: `${origin}/coming-soon`, priority: 0.3 },
  ];
  // Articles: only published ones (previews in review are unlisted and noindex), plus the list once there is one.
  const published = side === "scriptures" ? articles.filter((a) => a.status === "published") : [];
  if (published.length) {
    const newest = published.map((a) => a.modified || a.date).filter(Boolean).sort().pop();
    pages.push({ url: `${origin}/articles`, priority: 0.5, ...(newest ? { lastModified: newest } : {}) });
  }
  // "Start here: the world's traditions" (src/app/traditions), the doorway articles on one page
  if (published.some((a) => isTraditionDoorway(a.slug))) pages.push({ url: `${origin}${START_HERE_PATH}`, priority: 0.7 });
  const articleEntries: SitemapEntry[] = published.map((a) => ({
    url: `${origin}/articles/${a.slug}`,
    priority: 0.5,
    ...(a.modified || a.date ? { lastModified: a.modified || a.date } : {}),
  }));
  const themeEntries: SitemapEntry[] = themes
    .filter((t) => ((t as { side?: string }).side ?? "scriptures") === side)
    .map((t) => ({ url: `${origin}/themes/${t.id}`, priority: 0.5 }));

  // The public Study lab (Verses Across; open to search since Dec 23, docs/recs-study-lab-dec23.md #1): its index, the
  // public tools (study-lab.ts PUBLIC_LAB_PAGES, never the private lab or the six graduating tools) and Pop culture
  // Bible's saying pages (pop-pages.ts).
  const labEntries: SitemapEntry[] =
    side === "scriptures"
      ? [
          { url: `${origin}/study-lab`, priority: 0.6 },
          ...PUBLIC_LAB_PAGES.map((p) => ({ url: `${origin}${p.href}`, priority: 0.5 })),
          ...POP_PAGES.filter(popIndexable).map((p) => ({ url: `${origin}${popPagePath(p.item.id)}`, priority: 0.4 })),
        ]
      : [];

  // (Dec 30) the languages: /languages and each language's own page (src/lib/language-pages.ts), both sites
  const languageEntries: SitemapEntry[] = [
    { url: `${origin}${LANGUAGES_PATH}`, priority: 0.6 },
    ...languagePages(side).map((p) => ({ url: `${origin}${languagePath(p.slug)}`, priority: 0.6 })),
  ];

  // The works' and books' own pages (src/lib/landing.ts), then the chapters, by the tradition (shelf) each book is first
  // shelved under (a work's page: its first book's).
  const byTradition = new Map<string, SitemapEntry[]>();
  // each tradition's own page first (/traditions/<id>, tradition-hubs.ts; Verses Across only)
  for (const id of hubIds(side)) byTradition.set(id, [{ url: `${origin}${hubPath(id)}`, priority: 0.8 }]);
  for (const w of catalog.works.filter((w) => sideOfWork(w.id) === side)) {
    const books = booksOfWork(w.id);
    const work = workLandingPath(w.id);
    if (work && books.length) {
      const list = byTradition.get(books[0].religion.id) ?? [];
      byTradition.set(books[0].religion.id, list);
      list.push({ url: `${origin}${work}`, priority: 0.7 });
    }
    for (const b of books) {
      const list = byTradition.get(b.religion.id) ?? [];
      byTradition.set(b.religion.id, list);
      const page = books.length > 1 ? bookLandingPath(w.id, b.id) : null;
      if (page) list.push({ url: `${origin}${page}`, priority: 0.6 });
      // Literature: one address per book (every chapter would make Library Across's list very long; the chapters link on).
      const last = isLiteratureWork(w.id) ? 1 : b.chapters!;
      // (a note-only chapter, "Part of AN 4.304–783: see chapter 304", is left out: its page points to that chapter)
      for (let c = 1; c <= last; c++) if (stubTarget(w.id, b.id, c) === undefined) list.push({ url: `${origin}${chapterPath({ work: w.id, book: b.id, chapter: c })}` });
    }
  }
  // the doorway pages for texts their communities keep private (restricted-doorways.ts), Verses Across only
  if (side === "scriptures")
    for (const d of DOORWAYS) byTradition.set(d.religion, [...(byTradition.get(d.religion) ?? []), { url: `${origin}${doorwayPath(d.id)}`, priority: 0.5 }]);

  // in the catalog's order of traditions
  const traditionParts = catalog.religions.filter((r) => byTradition.get(r.id)?.length).map((r) => ({ id: r.id, entries: byTradition.get(r.id)! }));

  return [{ id: "pages", entries: pages }, { id: "articles", entries: articleEntries }, { id: "themes", entries: themeEntries }, { id: "lab", entries: labEntries }, { id: "languages", entries: languageEntries }, ...traditionParts].filter((p) => p.entries.length > 0);
}
