/**
 * Server-only search-engine metadata for chapter pages: title, description, main address (canonical),
 * link-preview image and structured data (breadcrumbs).
 */
import type { Metadata } from "next";
import { headers } from "next/headers";
import { catalog, DEFAULT_VERSIONS, getVersion, parseVersionParam, sideOfWork, sortVersions, versionsForWork } from "./catalog";
import { ORIGINS, SITE_NAME, SITE_NAMES, SITE_SIDE } from "./site";
import { landingCrumbs } from "./landing";
import { stubTarget } from "./stub-chapters";
import type { Chapter, Verse, Version } from "./schema";
import { chapterPath, joinAbbrs, ogImagePath, parseChapter, seoChapterName, seoVersions, SITE, snippet } from "./seo-shared";

type BookFile = { chapters: Record<string, { verses: Verse[]; title?: string; note?: string }> };

// Books recently read on this server instance (a book file holds every chapter; Psalms is the largest).
const cache = new Map<string, Promise<BookFile | null>>();

async function fetchBook(work: string, version: string, book: string): Promise<BookFile | null> {
  const rel = `/texts/${work}/${version}/${book}.json`;
  // On Cloudflare: the static files binding (no trip out to the internet).
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const assets = (getCloudflareContext().env as unknown as { ASSETS?: { fetch: (r: Request) => Promise<Response> } }).ASSETS;
    if (assets) {
      const res = await assets.fetch(new Request(`${SITE}${rel}`));
      if (res.ok) return (await res.json()) as BookFile;
    }
  } catch {
    /* not on Cloudflare */
  }
  // `next start` / `next dev` on this computer: ask the same server for the static file.
  try {
    const h = await headers();
    const host = h.get("host");
    if (!host) return null;
    const res = await fetch(`${h.get("x-forwarded-proto") ?? "http"}://${host}${rel}`);
    return res.ok ? ((await res.json()) as BookFile) : null;
  } catch {
    return null;
  }
}

/** One chapter of one version, read on the server (null when missing). */
export async function loadChapterServer(work: string, version: string, book: string, chapter: number) {
  const key = `${work}/${version}/${book}`;
  let p = cache.get(key);
  if (!p) {
    p = fetchBook(work, version, book);
    cache.set(key, p);
    if (cache.size > 24) cache.delete(cache.keys().next().value!);
    p.then((b) => b || cache.delete(key));
  }
  return (await p)?.chapters[String(chapter)] ?? null;
}

/** ?v=kjv,rvr1909 → those versions (for link previews of shared links); otherwise the defaults. */
function versionsFor(work: string, v: string | undefined): Version[] {
  const picked = (v ?? "")
    .split(",")
    .map((id) => getVersion(id.trim()))
    .filter((x): x is Version => !!x && x.work === work);
  return picked.length ? picked.slice(0, 4) : seoVersions(work);
}

/**
 * seoChapterName's "<chapter> · <work>" back into its parts: the work's name only when it was added after the last
 * " · " (a Library label has its own: "Emma, Volume 1 · Chapter 1" stays whole).
 */
export function seoNameParts(name: string): [string, string] {
  const cut = name.lastIndexOf(" · ");
  return cut > 0 && catalog.works.some((x) => x.name === name.slice(cut + 3)) ? [name.slice(0, cut), name.slice(cut + 3)] : [name, ""];
}

export async function chapterMetadata(work: string, book: string, chapter: string, v?: string): Promise<Metadata> {
  const ref = parseChapter(work, book, chapter);
  if (!ref) return { robots: { index: false } };
  // A book of the other site: its address there is the one to index (the page forwards readers, MovedAway).
  const side = sideOfWork(work);
  if (side !== SITE_SIDE)
    return {
      title: `${seoChapterName(ref.entry, ref.chapter)} · ${SITE_NAMES[side]}`,
      alternates: { canonical: ORIGINS[side] + chapterPath(ref) },
    };
  const versions = versionsFor(work, v);
  const name = seoChapterName(ref.entry, ref.chapter);
  const title = `${name} – ${joinAbbrs(versions)}`;
  const [t, w] = seoNameParts(name);
  const named = w ? `${t} (${w.replace(/\s*\((.*?)\)/, ", $1")})` : t; // "John 3 (Holy Bible)", "SN 12.2 (Pali Canon, Tipiṭaka)"
  // A first verse makes the search result read like the text itself.
  const lead = versions.find((x) => x.language === "en") ?? versions[0];
  const text = lead ? await loadChapterServer(work, lead.id, book, ref.chapter) : null;
  const first = text?.verses.find((x) => x.t)?.t;
  const names = versions.map((x) => x.name).join(", ");
  const tail = `${named} in ${names.length < 90 ? names : joinAbbrs(versions)}${versions.length > 1 ? ", side by side" : ""}. Free, no ads, no sign-up.`;
  const description = first ? `“${snippet(first)}” ${tail}` : `Read ${tail}`;
  const url = chapterPath(ref);
  const image = { url: ogImagePath(ref), width: 1200, height: 630, alt: `${ref.entry.name} on ${SITE_NAME}` };
  // A note-only chapter ("Part of AN 4.304–783: see chapter 304"): readers can still open it; search engines are told
  // not to index it but to follow its link to the chapter that holds the text. Canonical, og:url and JSON-LD stay its
  // own address (one signal: noindex), and it is not in the sitemap (sitemap-parts.ts). SEO test Dec 23, E1.
  const stub = stubTarget(work, book, ref.chapter) !== undefined;
  return {
    title,
    description,
    alternates: { canonical: url },
    ...(stub ? { robots: { index: false, follow: true } } : {}),
    openGraph: { type: "article", siteName: SITE_NAME, title, description, url, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/**
 * Structured data: breadcrumbs shown under the result in Google: the site › the work's page › the book's page › the
 * chapter (src/lib/landing.ts: a work of one book has one page; a work that is one chapter has none).
 */
export function chapterJsonLd(work: string, book: string, chapter: string) {
  const ref = parseChapter(work, book, chapter);
  if (!ref) return null;
  const name = seoChapterName(ref.entry, ref.chapter);
  const url = `${SITE}${chapterPath(ref)}`;
  const crumbs = landingCrumbs({ work, book, chapterName: name, chapterUrl: url }, SITE_NAME, SITE);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })),
      },
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name,
        isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${SITE}/` },
        about: { "@type": "Book", name: ref.entry.name, genre: `${ref.entry.religion.name} · ${ref.entry.collection.name}` },
        inLanguage: [...new Set(seoVersions(work).map((x) => x.language))], // KJV and WEB are both "en": once
        isAccessibleForFree: true,
      },
    ],
  };
}

/**
 * The chapter text the reader shows first (the ?v= versions, else the defaults), loaded on the server so
 * the page's HTML already has the verses. Mirrors useReaderState: no saved choices exist on the server.
 */
export async function initialChapters(work: string, book: string, chapter: string, v?: string): Promise<Chapter[]> {
  const ref = parseChapter(work, book, chapter);
  if (!ref) return [];
  const fromUrl = parseVersionParam(work, v);
  const ids = fromUrl.length ? fromUrl : sortVersions(DEFAULT_VERSIONS[work] ?? versionsForWork(work).slice(0, 1).map((x) => x.id));
  const loaded = await Promise.all(
    ids.map(async (id) => {
      const c = await loadChapterServer(work, id, book, ref.chapter);
      return c ? ({ work, version: id, book, chapter: ref.chapter, ...c } as Chapter) : null;
    }),
  );
  return loaded.filter((c): c is Chapter => !!c);
}
