import type { MetadataRoute } from "next";
import { SITE_SIDE } from "@/lib/site";
import { sitemapParts } from "@/lib/sitemap-parts";

/**
 * The sitemap's parts, at /sitemap/<id>.xml (pages, articles, themes, one per tradition: src/lib/sitemap-parts.ts),
 * each address once, with no ?v=. /sitemap.xml lists them (src/app/sitemap.xml/route.ts), and robots.txt points
 * there. Built once at build time.
 */
const PARTS = sitemapParts(SITE_SIDE);

export async function generateSitemaps() {
  return PARTS.map((p) => ({ id: p.id }));
}

export default async function sitemap(props: { id: Promise<string> }): Promise<MetadataRoute.Sitemap> {
  const id = await props.id;
  return PARTS.find((p) => p.id === id)?.entries ?? [];
}
