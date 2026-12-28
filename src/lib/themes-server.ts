/**
 * Theme pages on the server (/themes/<id>): the theme file read at build time, so the page's HTML already has the
 * passages search engines read (the client view still loads the full file, src/components/theme-view.tsx).
 *
 * The file is read from public/themes/ on disk (next build prerenders every theme of this site), never imported, so
 * the theme files stay out of the Worker bundle. On Cloudflare a page is served from the prerender; if one is ever
 * rendered there, the static files binding answers instead, and failing both the page falls back to the client view.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SITE } from "./seo-shared";
import { SITE_NAME } from "./site";
import { SHOWN_PER_BOOK, SHOWN_PER_TRADITION, type SeedPassage, type Theme, type ThemePassage, type ThemeSeed, type ThemeSummary } from "./themes";
import { relatedThemes, themeMetaDescription, themeShape } from "./theme-titles";
import { hasDeepDive } from "./theme-compare";
import type { Side } from "./site";

const cache = new Map<string, Promise<Theme | null>>();

async function readTheme(id: string): Promise<Theme | null> {
  if (!/^[a-z0-9-]+$/.test(id)) return null;
  // next build (and next start, scripts): the file on disk
  try {
    return JSON.parse(await readFile(join(process.cwd(), "public", "themes", `${id}.json`), "utf8")) as Theme;
  } catch (e) {
    // Not on disk (the Worker). During next build it should always be there: say so loudly, but let the page build
    // (it then loads its passages in the browser, as before).
    if (process.env.NEXT_PHASE === "phase-production-build")
      console.warn(`[themes-server] WARNING: couldn't read public/themes/${id}.json at build time; /themes/${id} ships WITHOUT its passages in the HTML.`, e);
  }
  // On Cloudflare: the static files binding
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const assets = (getCloudflareContext().env as unknown as { ASSETS?: { fetch: (r: Request) => Promise<Response> } }).ASSETS;
    if (assets) {
      const res = await assets.fetch(new Request(`${SITE}/themes/${id}.json`));
      if (res.ok) return (await res.json()) as Theme;
    }
  } catch {
    /* not on Cloudflare */
  }
  return null;
}

/** One theme's file, read on the server (null when it can't be read: the page then loads it in the browser). */
export function loadThemeServer(id: string): Promise<Theme | null> {
  let p = cache.get(id);
  if (!p) {
    p = readTheme(id);
    cache.set(id, p);
    void p.then((t) => t || cache.delete(id)); // a miss isn't kept
  }
  return p;
}

const seedPassage = ({ ref, text, chosen, ai }: ThemePassage): SeedPassage => ({ ref, text, ...(chosen ? { chosen } : {}), ...(ai ? { ai } : {}) });

/** The theme trimmed to what the page shows at first (search engines read this; the reader sees it at once). */
export function themeSeed(t: Theme): ThemeSeed {
  // only what the view uses (no scores, no shelf)
  return {
    id: t.id,
    name: t.name,
    group: t.group,
    text: t.text,
    side: t.side,
    traditions: t.traditions.map((tr) => ({
      id: tr.id,
      name: tr.name,
      passages: tr.passages.slice(0, SHOWN_PER_TRADITION).map(seedPassage),
      more: Math.max(0, tr.passages.length - SHOWN_PER_TRADITION),
    })),
    books: t.books.map((b) => ({
      work: b.work,
      title: b.title,
      passages: b.passages.slice(0, SHOWN_PER_BOOK).map(seedPassage),
      more: Math.max(0, b.passages.length - SHOWN_PER_BOOK),
    })),
    ...(t.hidden?.length ? { hidden: t.hidden } : {}),
  };
}

/**
 * The meta description: the theme's own one-line description, then what the page holds (src/lib/theme-titles.ts).
 * "Forgiving those who wrong us, pardon of sins, … being forgiven. Passages from 15 traditions, side by side."
 */
export function themeDescription(s: ThemeSummary, t: Theme | null): string {
  return themeMetaDescription(s, t);
}

/** This site's other themes most like this one (shared passages, chapters, traditions), read from the theme files. */
export async function relatedThemesServer(s: ThemeSummary, all: readonly ThemeSummary[], k = 5): Promise<ThemeSummary[]> {
  const side = s.side ?? "scriptures";
  const mine = all.filter((x) => (x.side ?? "scriptures") === side);
  const full = await Promise.all(mine.map((x) => loadThemeServer(x.id)));
  const shapes = full.filter((t): t is Theme => !!t).map(themeShape);
  return relatedThemes(shapes, s.id, k)
    .map((id) => mine.find((x) => x.id === id))
    .filter((x): x is ThemeSummary => !!x);
}

/** Structured data: breadcrumbs (Verses Across › Themes › Forgiveness) and the page as a collection. */
export function themeJsonLd(s: ThemeSummary) {
  const url = `${SITE}/themes/${s.id}`;
  const crumbs = [
    { name: SITE_NAME, item: `${SITE}/` },
    { name: "Themes", item: `${SITE}/themes` },
    { name: s.name, item: url },
  ];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })),
      },
      {
        "@type": "CollectionPage",
        "@id": url,
        url,
        name: s.name,
        description: s.text,
        isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${SITE}/` },
        isAccessibleForFree: true,
      },
    ],
  };
}

/**
 * Whether a theme has tradition pages (/themes/<id>/<tradition>): scripture themes only. Library themes echo a few
 * traditions with 2 passages each (build.py LIB_PER_TRADITION), and are about books, not faiths: none, said here
 * rather than left to the counts.
 */
export const deepDiveSide = (s: Pick<ThemeSummary, "side">) => (s.side ?? "scriptures") === "scriptures";

/**
 * Every tradition page of this site (both segments: src/app/themes/[id]/[tradition]/page.tsx generateStaticParams):
 * each scripture theme's traditions with DEEP_MIN passages or more.
 */
export async function deepDiveParams(side: Side, all: readonly ThemeSummary[]): Promise<{ id: string; tradition: string }[]> {
  const mine = all.filter((s) => (s.side ?? "scriptures") === side && deepDiveSide(s));
  const full = await Promise.all(mine.map((s) => loadThemeServer(s.id)));
  const out: { id: string; tradition: string }[] = [];
  mine.forEach((s, i) => {
    for (const tr of full[i]?.traditions ?? []) if (hasDeepDive(tr.passages.length)) out.push({ id: s.id, tradition: tr.id });
  });
  return out;
}
