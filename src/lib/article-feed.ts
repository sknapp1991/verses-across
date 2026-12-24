/**
 * The articles' RSS feed (recs-articles-dec23 #3): /articles/feed.xml (src/app/articles/feed.xml/route.ts), linked
 * from the Articles pages with <link rel="alternate" type="application/rss+xml">. Published articles only, newest first,
 * with absolute links; built once, at build time. RSS 2.0 with an atom:link to itself (what feed validators ask for).
 */
import type { ArticleSummary } from "./articles";
import { ORIGINS, type Side } from "./site";

export const FEED_PATH = "/articles/feed.xml";
export const FEED_TITLE = "Verses Across: Articles";
/** At most this many items (all of them for now; a feed reader only needs the recent ones). */
export const FEED_MAX = 50;

/** Text for XML: the five special characters escaped, characters XML 1.0 forbids dropped. */
export function xmlText(s: string): string {
  return s
    .replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\ud800-\udbff\udc00-\udfff]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** "2026-12-23" -> "Wed, 23 Dec 2026 00:00:00 GMT" (RFC 822, as RSS asks: the day's start, GMT). */
export const rssDate = (day: string) => new Date(`${day}T00:00:00Z`).toUTCString();

/** The feed's XML for these articles: only the published ones with a date, newest first. `origin`: "https://versesacross.com". */
export function articleFeedXml(articles: ArticleSummary[], origin: string): string {
  const list = articles
    .filter((a) => a.status === "published" && /^\d{4}-\d{2}-\d{2}$/.test(a.date))
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
    .slice(0, FEED_MAX);
  const page = `${origin}/articles`;
  const items = list.map((a) => {
    const url = `${origin}/articles/${encodeURIComponent(a.slug)}`;
    return [
      "<item>",
      `<title>${xmlText(a.title)}</title>`,
      `<link>${xmlText(url)}</link>`,
      `<guid isPermaLink="true">${xmlText(url)}</guid>`,
      `<pubDate>${rssDate(a.date)}</pubDate>`,
      `<description>${xmlText(a.summary)}</description>`,
      ...a.traditions.map((t) => `<category>${xmlText(t)}</category>`),
      "</item>",
    ].join("");
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "<channel>",
    `<title>${xmlText(FEED_TITLE)}</title>`,
    `<link>${xmlText(page)}</link>`,
    `<description>${xmlText("New articles on the world's scriptures, symbols and ideas, from Verses Across.")}</description>`,
    "<language>en</language>",
    // the newest article's day, not the build's: the feed only changes when an article does
    ...(list.length ? [`<lastBuildDate>${rssDate(list[0].date)}</lastBuildDate>`] : []),
    `<atom:link href="${xmlText(origin + FEED_PATH)}" rel="self" type="application/rss+xml"/>`,
    ...items,
    "</channel>",
    "</rss>",
    "",
  ].join("\n");
}

/**
 * The route's answer (src/app/articles/feed.xml/route.ts) for one site: Verses Across gets the feed; Library Across a
 * 404 (articles are Verses Across's). Next.js prerenders a force-static route's 404 as a 404 (it keeps the status).
 */
export function articleFeedResponse(side: Side, articles: ArticleSummary[]): Response {
  if (side !== "scriptures") return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(articleFeedXml(articles, ORIGINS.scriptures), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
