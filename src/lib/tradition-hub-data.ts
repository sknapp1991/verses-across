/**
 * What a tradition hub (/traditions/<id>, src/app/traditions/[id]) shows beyond the tradition's overview
 * (data/traditions/<id>.json): its texts on this site (each linking to the work's own page), its articles (the doorway
 * first), the study paths that read from it, and the page's title, description, picture and structured data.
 * Plain facts from the catalog and the indexes, nothing written here. Plain functions (no React, no Next.js), so
 * scripts/test-seo.mts can check them.
 */
import { booksOfWork, sideOfWork } from "./catalog";
import { chapterPath } from "./seo-shared";
import { chapterCount, workLandingPath, workName } from "./landing";
import { hubPath, traditionWorkIds } from "./tradition-hubs";
import { doorwayOfTradition, TRADITION_DOORWAYS } from "./tradition-doorways";
import { STUDY_PATHS } from "./study-paths";
import type { ArticleSummary } from "./articles";
import type { Side } from "./site";
import type { Metadata } from "next";
import { pageMetadata } from "./page-meta";
import articleIndex from "../../public/articles/index.json";

const ARTICLES = (articleIndex as ArticleSummary[]).filter((a) => a.status === "published");

export type HubWork = { work: string; name: string; href: string; books: number; chapters: number };

/** A tradition's works on a site, in shelf order: name, its own page (else its one chapter), size. */
export function hubWorks(id: string, side: Side): HubWork[] {
  return traditionWorkIds(id)
    .filter((w) => sideOfWork(w) === side)
    .flatMap((w) => {
      const books = booksOfWork(w);
      if (!books.length) return [];
      const href = workLandingPath(w) ?? chapterPath({ work: w, book: books[0].id, chapter: 1 });
      return [{ work: w, name: workName(w), href, books: books.length, chapters: chapterCount(books) }];
    });
}

/** The study paths that read from a tradition's works (a reading in any of its lessons), in the map's order. */
export function hubStudyPaths(id: string): { id: string; title: string; blurb: string; href: string }[] {
  const works = new Set(traditionWorkIds(id));
  return STUDY_PATHS.filter((p) => p.weeks.some((w) => w.days.some((d) => d.readings.some((r) => works.has(r.work))))).map((p) => ({
    id: p.id,
    title: p.title,
    blurb: p.blurb,
    href: `/study-paths?path=${encodeURIComponent(p.id)}&day=1`,
  }));
}

/**
 * The articles' tradition labels that aren't a tradition page's own name ("Norse religion" is Pre-Christian Europe's).
 * A label not here matches the tradition whose page or catalog name it is ("Judaism", "Yezidi Faith").
 */
const LABELS: Record<string, string> = {
  "African & Diaspora": "african",
  "Egyptian religion": "ancient-near-east",
  "Mesopotamian religion": "ancient-near-east",
  "Canaanite religion": "ancient-near-east",
  "Greek religion": "greco-roman",
  "Roman religion": "greco-roman",
  Indigenous: "indigenous",
  "Mesoamerican religion": "indigenous",
  Philosophy: "secular",
  "Norse religion": "european",
  "Celtic religion": "european",
  "Finnish religion": "european",
};

export type HubArticle = { slug: string; title: string; text: string; href: string };

/** A tradition's published articles: its doorways first (Judaism: Judaism, then Kabbalah), then the others that name it. */
export function hubArticles(id: string, names: readonly string[], max = 8): HubArticle[] {
  const doors = TRADITION_DOORWAYS.filter((d) => d.id === id).map((d) => d.slug);
  const named = (a: ArticleSummary) => a.traditions.some((t) => (LABELS[t] ?? (names.includes(t) ? id : null)) === id);
  const list = [...doors.map((s) => ARTICLES.find((a) => a.slug === s)).filter((a): a is ArticleSummary => !!a), ...ARTICLES.filter((a) => !doors.includes(a.slug) && named(a))];
  return list.slice(0, max).map((a) => ({ slug: a.slug, title: a.title, text: a.description ?? a.summary, href: `/articles/${a.slug}` }));
}

/**
 * The hub's <title> (the layout adds the site's name), in neutral words that fit the shelf: no "sacred" (the Yezidi
 * books here are ones published as scripture, which many Yezidis dispute), "myths" for the mythology shelves, "ideas"
 * for philosophy. A long name gets the short form, so the title stays near 60 characters.
 */
const WORDING: Record<string, [string, string]> = {
  secular: ["ideas, history and texts to read", "ideas and texts to read"],
  "greco-roman": ["myths, history and texts to read", "myths and texts to read"],
  european: ["myths, history and texts to read", "myths and texts to read"],
  "ancient-near-east": ["myths, history and texts to read", "myths and texts to read"],
};
const DEFAULT_WORDING: [string, string] = ["history, beliefs and texts to read", "history and texts to read"];
export const hubTitle = (name: string, id = "") => {
  const [long, short] = WORDING[id] ?? DEFAULT_WORDING;
  return `${name}: ${name.length + long.length > 58 ? short : long}`;
};

/**
 * The meta description: the tradition's one line, then its texts here while it stays under 160 characters: first the
 * ones its page says to start with (`first`: its "Start reading" works), then the rest in shelf order.
 */
export function hubDescription(tagline: string, works: readonly HubWork[], first: readonly string[] = []): string {
  const base = tagline.trim();
  const order = [...works.filter((w) => first.includes(w.work)).sort((a, b) => first.indexOf(a.work) - first.indexOf(b.work)), ...works.filter((w) => !first.includes(w.work))];
  const names = order.map((w) => w.name.replace(/^The /, "the "));
  // the whole line first; a long one shortened at a clause (":", ";" or ","), so the texts still fit
  const lines = [base, ...shorterLines(base)];
  for (const line of lines)
    for (let n = Math.min(names.length, 4); n > 0; n--) {
      const d = `${line} Read ${names.slice(0, n).join(", ")}${names.length > n ? " and more" : ""}, free.`;
      if (d.length <= 160) return d;
    }
  return lines.find((l) => l.length <= 160) ?? `${base.slice(0, 157).replace(/\s+\S*$/, "")}…`;
}

/**
 * A line cut at each clause break from the last back (each ending with a full stop), longest first, at least 40
 * chars. A break is ":" or ";", or a comma before a new clause ("…, rooted in", "…, now spread"), never a comma
 * inside a list ("hymns, spells, epics").
 */
const BREAK = /(?:[:;]|,(?= (?:and|now|together|known|rooted|taught|teaching|honoring|built|centered|whom|who|which|with|from)\b)) /g;
function shorterLines(line: string): string[] {
  const out: string[] = [];
  for (const m of [...line.matchAll(BREAK)].reverse()) {
    const cut = `${line.slice(0, m.index).trim()}.`;
    if (cut.length >= 40 && cut.length < line.length) out.push(cut);
  }
  return out;
}

/** Title, description, main address and picture for a hub, shared by /traditions/<id> and /read?tradition=<id>. */
export function hubMetadata(page: { id: string; name: string; tagline: string; startHere: { work: string }[] }, side: Side): Metadata {
  const image = hubImage(page.id, page.name);
  return pageMetadata({
    title: hubTitle(page.name, page.id),
    description: hubDescription(page.tagline, hubWorks(page.id, side), page.startHere.map((x) => x.work)),
    path: hubPath(page.id),
    ...(image ? { image } : {}),
  });
}

/** The hub's share picture: its doorway article's (built at build time: scripts/build-article-og.tsx), when it has one. */
export function hubImage(id: string, name: string): { url: string; width: number; height: number; alt: string } | null {
  const door = doorwayOfTradition(id);
  if (!door || !ARTICLES.some((a) => a.slug === door.slug)) return null;
  return { url: `/og/articles/${door.slug}.png`, width: 1200, height: 630, alt: `${name}: a tradition on Verses Across` };
}

/** Structured data: the breadcrumb (site › traditions › this one) and the page, with its texts as a list of books. */
export function hubJsonLd(o: { id: string; name: string; description: string; works: readonly HubWork[]; siteName: string; origin: string; listPath: string; listName: string }) {
  const url = `${o.origin}${hubPath(o.id)}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: o.siteName, item: `${o.origin}/` },
          { "@type": "ListItem", position: 2, name: o.listName, item: `${o.origin}${o.listPath}` },
          { "@type": "ListItem", position: 3, name: o.name, item: url },
        ],
      },
      {
        "@type": "CollectionPage",
        "@id": url,
        url,
        name: hubTitle(o.name, o.id),
        description: o.description,
        about: { "@type": "Thing", name: o.name },
        isPartOf: { "@type": "WebSite", name: o.siteName, url: `${o.origin}/` },
        isAccessibleForFree: true,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: o.works.map((w, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "Book", name: w.name, url: `${o.origin}${w.href}` } })),
        },
      },
    ],
  };
}
