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
import { catalog } from "./catalog";
import { SITE } from "./seo-shared";
import { SITE_NAME } from "./site";
import { parseRef, SHOWN_PER_BOOK, SHOWN_PER_TRADITION, type SeedPassage, type Theme, type ThemePassage, type ThemeSeed, type ThemeSummary } from "./themes";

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

const seedPassage = ({ ref, text }: ThemePassage): SeedPassage => ({ ref, text });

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
  };
}

// The traditions most searchers know lead the description's list, by the names they search for.
const LEAD = ["christianity", "islam", "judaism", "buddhism", "hinduism"];
const KNOWN: Record<string, string> = { bible: "the Bible", quran: "the Quran", tanakh: "the Tanakh", tipitaka: "the Pali Canon" };
const workName = (work: string) =>
  KNOWN[work] ??
  (catalog.works.find((w) => w.id === work)?.name ?? "")
    .replace(/\s*\(.*?\)\s*/g, " ")
    .trim()
    .replace(/^The /, "the ");
/** Search results show about 155 characters. */
const MAX_DESCRIPTION = 155;

/** "<head>: a, b, c and more<tail>" with as many names as fit (none, if even one doesn't). */
function fitted(head: string, names: string[], total: number, tail: string) {
  for (let k = Math.min(4, names.length); k > 0; k--) {
    const shown = names.slice(0, k);
    const list = total > k ? `${shown.join(", ")} and more` : k > 1 ? `${shown.slice(0, -1).join(", ")} and ${shown[k - 1]}` : shown[0];
    const d = `${head}: ${list}${tail}`;
    if (d.length <= MAX_DESCRIPTION) return d;
  }
  return `${head}${tail}`;
}

/** "Forgiveness in the scriptures of 15 traditions: the Bible, the Quran, the Tanakh, the Pali Canon and more, side by side. Free, no ads." */
export function themeDescription(s: ThemeSummary, t: Theme | null): string {
  if (s.side === "library") {
    const n = t?.books.length ?? s.books;
    return fitted(`${s.name} in ${n} classic ${n === 1 ? "book" : "books"}`, (t?.books ?? []).map((b) => b.title), n, ", a passage from each, side by side. Free, no ads.");
  }
  const trs = t?.traditions ?? [];
  const rank = (id: string) => (LEAD.includes(id) ? LEAD.indexOf(id) : LEAD.length);
  const works = [...trs]
    .sort((a, b) => rank(a.id) - rank(b.id))
    .map((tr) => parseRef(tr.passages[0]?.ref ?? "")?.work)
    .filter((w): w is string => !!w)
    .map(workName)
    .filter((w, i, all) => w && all.indexOf(w) === i);
  const n = trs.length || s.traditions;
  return fitted(`${s.name} in the scriptures of ${n} ${n === 1 ? "tradition" : "traditions"}`, works, works.length, ", side by side. Free, no ads.");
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
