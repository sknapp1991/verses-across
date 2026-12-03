import { SITE_SIDE } from "@/lib/site";
import { sitemapIndexXml, sitemapParts } from "@/lib/sitemap-parts";

/**
 * /sitemap.xml: the sitemap index (the address robots.txt and Search Console already know), listing the parts at
 * /sitemap/<id>.xml (src/app/sitemap/[part]/route.ts). Plain route handlers, not Next.js's sitemap.ts convention:
 * that one claims /sitemap.xml itself and clashes with this route at build time. Built once, at build time.
 */
export const dynamic = "force-static";

export function GET() {
  return new Response(sitemapIndexXml(sitemapParts(SITE_SIDE)), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
