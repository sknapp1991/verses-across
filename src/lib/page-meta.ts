/**
 * Metadata for the site's own pages (docs/seo-plan.md, plan #5 / 1.9): each page names itself in link previews and
 * search, instead of inheriting the home page's. Next.js merges metadata shallowly, so a page that sets `openGraph`
 * loses the layout's (and the site picture with it): every page here sets its title, description, main address
 * (canonical), og:url and a picture together.
 */
import type { Metadata } from "next";
import { SITE_NAME, SITE_ORIGIN, SITE_TAGLINE } from "./site";

/** The site's own share picture (src/app/opengraph-image.png, 1200×630). */
export const SITE_IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630, alt: SITE_NAME };

export type PageImage = { url: string; width: number; height: number; alt: string };

/**
 * `title`: the page's own title (the layout adds " · Verses Across" in the tab; link previews get it with the site's
 * name too, unless it already says it). `path`: the page's main address ("/themes").
 */
export function pageMetadata(o: { title: string; description: string; path: string; image?: PageImage; type?: "website" | "article"; ogTitle?: string }): Metadata {
  const image = o.image ?? SITE_IMAGE;
  const ogTitle = o.ogTitle ?? (o.title.includes(SITE_NAME) ? o.title : `${o.title} · ${SITE_NAME}`);
  return {
    title: o.title,
    description: o.description,
    alternates: { canonical: o.path },
    openGraph: { type: o.type ?? "website", siteName: SITE_NAME, title: ogTitle, description: o.description, url: o.path, images: [image] },
    twitter: { card: "summary_large_image", title: ogTitle, description: o.description, images: [image] },
  };
}

/**
 * The home page's structured data: the site (its name, so results can show "Verses Across" rather than the domain)
 * and who makes it. No SearchAction: search has no address of its own, and Google retired the sitelinks search box.
 */
export function siteJsonLd() {
  const url = `${SITE_ORIGIN}/`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${url}#website`,
        name: SITE_NAME,
        alternateName: SITE_NAME.replace(/\s+/g, ""),
        url,
        description: SITE_TAGLINE,
        inLanguage: "en",
        publisher: { "@id": `${url}#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${url}#organization`,
        name: SITE_NAME,
        url,
        logo: { "@type": "ImageObject", url: `${SITE_ORIGIN}/icon-512.png`, width: 512, height: 512 },
      },
    ],
  };
}

/** JSON for a <script type="application/ld+json"> (no "</script>" can close it early). */
export const jsonLdHtml = (ld: unknown) => JSON.stringify(ld).replace(/</g, "\\u003c");
