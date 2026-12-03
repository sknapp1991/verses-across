import { SITE_SIDE } from "@/lib/site";
import { SITE } from "@/lib/seo-shared";
import { sitemapParts } from "@/lib/sitemap-parts";

/**
 * /sitemap.xml: the sitemap index (the address robots.txt and Search Console already know), listing the parts at
 * /sitemap/<id>.xml (src/app/sitemap.ts). A part's date is its newest known date (articles), else none.
 */
export const dynamic = "force-static";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function GET() {
  const parts = sitemapParts(SITE_SIDE).map((p) => {
    const newest = p.entries
      .map((e) => e.lastModified)
      .filter((d): d is string => !!d)
      .sort()
      .pop();
    return `<sitemap><loc>${esc(`${SITE}/sitemap/${p.id}.xml`)}</loc>${newest ? `<lastmod>${esc(newest)}</lastmod>` : ""}</sitemap>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${parts.join("\n")}\n</sitemapindex>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
