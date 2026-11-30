import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { PopCultureBible } from "@/components/pop-culture-bible";
import articleIndex from "../../../public/articles/index.json";
import type { ArticleSummary } from "@/lib/articles";

/** Deep dives that are also published articles (pop-<id>, scripts/build-deepdive-articles.mts): a preview in review stays unlinked. */
const ARTICLE_DIVES = (articleIndex as ArticleSummary[]).filter((a) => a.status === "published" && a.slug.startsWith("pop-")).map((a) => a.slug.slice(4));

/**
 * Pop culture Bible (study lab, asked for by my brother, Nov 28): sayings, film themes, books, films and songs that
 * come from the Bible, with deep dives into single films. First version. Noindex and not in the sitemap.
 */
export const metadata: Metadata = {
  title: "Pop culture Bible",
  description: "Everyday sayings, books, films and songs that come from the Bible, each linked to its verse.",
  robots: { index: false, follow: false },
};

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <PopCultureBible articleDives={ARTICLE_DIVES} />;
}
