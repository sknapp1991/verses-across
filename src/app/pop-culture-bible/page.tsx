import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { LAB_SEO } from "@/lib/study-lab";
import { PopCultureBible } from "@/components/pop-culture-bible";
import articleIndex from "../../../public/articles/index.json";
import type { ArticleSummary } from "@/lib/articles";
import { releasedDives } from "@/lib/deep-dives";

/** Deep dives that are also published articles (pop-<id>, scripts/build-deepdive-articles.mts): a preview in review stays unlinked. */
const ARTICLE_DIVES = (articleIndex as ArticleSummary[]).filter((a) => a.status === "published" && a.slug.startsWith("pop-")).map((a) => a.slug.slice(4));
/** The published articles an item links to (PopItem.article): one in review stays unlinked. */
const ARTICLES = (articleIndex as ArticleSummary[]).filter((a) => a.status === "published").map((a) => a.slug);

/**
 * Pop culture Bible (study lab, asked for by my brother, Nov 28): sayings, film themes, books, films and songs that
 * come from the Bible, with deep dives into single films. First version. Open to search and in the sitemap since Dec 23 (docs/recs-study-lab-dec23.md #1).
 */
export const metadata: Metadata = pageMetadata({ ...LAB_SEO["/pop-culture-bible"], path: "/pop-culture-bible" });

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  // deep dives with a release date stay off until 7 AM ET that day (the page re-checks in the browser, and shows a
  // founder's device the rest as previews)
  return <PopCultureBible articleDives={ARTICLE_DIVES} articles={ARTICLES} released={releasedDives().map((d) => d.id)} />;
}
