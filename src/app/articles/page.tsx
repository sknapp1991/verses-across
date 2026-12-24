import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { ORIGINS, SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { ArticlesLanding } from "@/components/articles-landing";
import index from "../../../public/articles/index.json";
import type { ArticleSummary } from "@/lib/articles";
import { startHere } from "@/lib/article-reading";
import { START_HERE, START_HERE_NOTE } from "@/lib/articles-start-here";
import { FEED_PATH, FEED_TITLE } from "@/lib/article-feed";
import { articlesDescription } from "@/lib/articles-browse";

/** Only published articles are listed (previews in review: /articles?preview=1 loads them in the browser). */
const PUBLISHED = (index as ArticleSummary[]).filter((a) => a.status === "published");
/** "New here? Start with these" (src/lib/articles-start-here.ts, chosen by hand): the published ones, in order. */
const START = startHere(START_HERE, index as ArticleSummary[]).list;

const PAGE = pageMetadata({
  title: "Articles",
  ogTitle: "Articles on the world's scriptures",
  description:
    articlesDescription(PUBLISHED), // built from the published list, as the page's lede is (hub e81cf735)
  path: "/articles",
});
export const metadata: Metadata = {
  ...PAGE,
  // the feed of new articles (recs-articles-dec23 #3), for feed readers to find from this page
  alternates: { ...PAGE.alternates, types: { "application/rss+xml": [{ url: FEED_PATH, title: FEED_TITLE }] } },
  ...(PUBLISHED.length ? {} : { robots: { index: false, follow: true } }), // indexed once the first article is up
};

/**
 * Articles (ROADMAP AR, my brother's design, hub 5e5cf67c; redesigned on hub 3f0f602e): published articles with
 * search and filters, and the ten volumes in a left rail. Rendered on the server, so every published article's title
 * and link is in the HTML (src/components/articles-landing.tsx; this device's reading fills in after hydration).
 * Articles: data/articles/<slug>/ → scripts/build-articles.mts → public/articles/.
 */
export default function ArticlesPage() {
  if (SITE_SIDE !== "scriptures") permanentRedirect(`${ORIGINS.scriptures}/articles`); // a Verses Across page
  const start = START.map((a) => ({ slug: a.slug, note: START_HERE_NOTE[a.slug] }));
  return <ArticlesLanding articles={PUBLISHED} startHere={start} />;
}
