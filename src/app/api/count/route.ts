/**
 * Anonymous counts: one chapter view, read-along play or offline download, added to that day's total
 * for the work and version, or an article opened (kind "article": work "articles", version = its slug; Nov 24) (D1 database versesacross-stats, binding STATS_DB; table in
 * data/stats/schema.sql). Nothing about the visitor is stored: no IP, no ID, no time of day. The IP is
 * used only for the rate limit and never stored. Only the site's own pages can send counts (a naive
 * script is refused; counts are approximate by nature). Sent by src/lib/count.ts.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { catalog } from "@/lib/catalog";
import articleIndex from "../../../../public/articles/index.json";

/** Articles that can be counted: the published ones (a preview in review isn't). Skylar's OK, Nov 24 (hub e555be87). */
const ARTICLES = new Set((articleIndex as { slug: string; status: string }[]).filter((a) => a.status === "published").map((a) => a.slug));

type D1 = { prepare(q: string): { bind(...v: unknown[]): unknown }; batch(s: unknown[]): Promise<unknown> };
type Limiter = { limit(o: { key: string }): Promise<{ success: boolean }> };

const KINDS = new Set(["view", "play", "download"]);

/** Crawlers and headless browsers run the page's scripts too (Meta's AI crawler sent ~4,500 counts a week, Nov 27):
 *  they get a quiet 204 and are not counted, so "Most read" and the reading totals reflect people. */
const BOT = /bot|crawl|spider|slurp|externalagent|externalfetcher|facebookexternalhit|headless|phantom|puppeteer|playwright|selenium|python|curl|wget|node-fetch|axios|go-http|java\/|okhttp|preview|scrapy|lighthouse|chrome-lighthouse|pagespeed|gtmetrix/i;
/** Meta's crawler also comes dressed as an ordinary Chrome (Dec 12: ~37,000 requests a day, half of all traffic, from
 *  Meta's own addresses 2a03:2880::/32 and 57.141.0.0/16 with a plain "Chrome/145" user agent): known by address. */
const META_NET = /^(2a03:2880:|57\.141\.)/i;
const isBot = (r: Request) => {
  const ua = r.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return true;
  if (META_NET.test(r.headers.get("cf-connecting-ip") ?? "")) return true;
  const cf = (r as Request & { cf?: { verifiedBotCategory?: string; botManagement?: { verifiedBot?: boolean } } }).cf;
  return !!(cf?.verifiedBotCategory || cf?.botManagement?.verifiedBot);
};

export async function POST(request: Request) {
  let env: { STATS_DB?: D1; STATS_LIMIT?: Limiter } = {};
  try {
    env = getCloudflareContext().env as unknown as typeof env;
  } catch {
    /* not on Cloudflare */
  }
  if (!env.STATS_DB) return new Response(null, { status: 204 });
  if (isBot(request)) return new Response(null, { status: 204 });
  // From the site's own pages only (browsers set this header; a plain script usually doesn't).
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return new Response(null, { status: 403 });
  if (!site && request.headers.get("origin") !== new URL(request.url).origin) return new Response(null, { status: 403 });
  const ip = request.headers.get("cf-connecting-ip") ?? "local";
  if (env.STATS_LIMIT && !(await env.STATS_LIMIT.limit({ key: ip }).catch(() => ({ success: true }))).success) return new Response(null, { status: 429 });

  const raw = await request.text();
  if (raw.length > 1000) return new Response(null, { status: 413 });
  let body: { kind?: unknown; work?: unknown; versions?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  // a visitor: one per browser per day (the browser keeps only today's date so it sends once), per site (Dec 12)
  if (body.kind === "visit") {
    const side = (body as { side?: unknown }).side;
    if (side !== "scriptures" && side !== "library") return new Response(null, { status: 400 });
    const day = new Date().toISOString().slice(0, 10);
    await env.STATS_DB.batch([
      env.STATS_DB.prepare("INSERT INTO daily (day, kind, work, version, lang, n) VALUES (?, 'visit', 'site', ?, '*', 1) ON CONFLICT (day, kind, work, version) DO UPDATE SET n = n + 1").bind(day, side),
    ]);
    return new Response(null, { status: 204 });
  }
  // an article read: one more for that article today (same table; version = the article's slug)
  if (body.kind === "article") {
    const slug = typeof (body as { slug?: unknown }).slug === "string" ? (body as { slug: string }).slug : "";
    if (!ARTICLES.has(slug)) return new Response(null, { status: 400 });
    const day = new Date().toISOString().slice(0, 10);
    await env.STATS_DB.batch([
      env.STATS_DB.prepare("INSERT INTO daily (day, kind, work, version, lang, n) VALUES (?, 'article', 'articles', ?, '*', 1) ON CONFLICT (day, kind, work, version) DO UPDATE SET n = n + 1").bind(day, slug),
    ]);
    return new Response(null, { status: 204 });
  }
  const kind = typeof body.kind === "string" && KINDS.has(body.kind) ? body.kind : null;
  const work = typeof body.work === "string" ? body.work : "";
  const ids = Array.isArray(body.versions) ? [...new Set(body.versions.filter((v): v is string => typeof v === "string"))].slice(0, 6) : []; // the reader shows at most 6 versions
  // Only real works and versions from the catalog are counted.
  const versions = catalog.versions.filter((v) => v.work === work && ids.includes(v.id));
  if (!kind || !versions.length) return new Response(null, { status: 400 });

  const day = new Date().toISOString().slice(0, 10);
  const db = env.STATS_DB;
  const upsert = (version: string, lang: string) =>
    db.prepare("INSERT INTO daily (day, kind, work, version, lang, n) VALUES (?, ?, ?, ?, ?, 1) ON CONFLICT (day, kind, work, version) DO UPDATE SET n = n + 1").bind(day, kind, work, version, lang);
  // One row per version (for the breakdown) plus one "*" row: the event itself, however many versions were open.
  await db.batch([upsert("*", "*"), ...versions.map((v) => upsert(v.id, v.language))]);
  return new Response(null, { status: 204 });
}
