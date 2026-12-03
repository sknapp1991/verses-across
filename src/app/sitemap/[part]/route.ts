import { SITE_SIDE } from "@/lib/site";
import { partOf, sitemapPartXml, sitemapParts } from "@/lib/sitemap-parts";

/**
 * /sitemap/<id>.xml: one part of the sitemap (pages, articles, themes, one per tradition: src/lib/sitemap-parts.ts),
 * listed by the index at /sitemap.xml. Every part is built at build time; any other name is a 404.
 */
const PARTS = sitemapParts(SITE_SIDE);

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return PARTS.map((p) => ({ part: `${p.id}.xml` }));
}

export async function GET(_req: Request, ctx: RouteContext<"/sitemap/[part]">) {
  const { part } = await ctx.params;
  const p = partOf(PARTS, part);
  if (!p) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(sitemapPartXml(p), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
