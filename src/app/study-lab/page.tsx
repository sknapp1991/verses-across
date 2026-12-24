import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { LAB_SEO } from "@/lib/study-lab";
import { StudyLabLanding, type ListedArticle } from "@/components/study-lab-landing";
import index from "../../../public/articles/index.json";
import type { ArticleSummary } from "@/lib/articles";

/**
 * The study lab (my brother's ticket 7a62bb28, Nov 26): the study layers in one place. Linked from the top bar's Study
 * lab tab since Nov 28 (Verses Across, Advanced mode); open to search and in the sitemap since Dec 23 (docs/recs-study-lab-dec23.md #1).
 */
export const metadata: Metadata = pageMetadata({ ...LAB_SEO["/study-lab"], path: "/study-lab" });

/**
 * The published articles, cut to what the Article badges in the top bar's badges button count (slug, volume, which
 * depths it has, and the title and series that tell a series), so the page doesn't carry the summaries.
 */
const ARTICLES: ListedArticle[] = (index as ArticleSummary[])
  .filter((a) => a.status === "published")
  .map((a) => ({
    slug: a.slug,
    volume: a.volume,
    title: a.title,
    ...(a.series ? { series: a.series } : {}),
    depths: Object.fromEntries(Object.keys(a.depths).map((d) => [d, 1])),
  }));

/**
 * The index (redesigned on hub 3f0f602e): the public lab's seven tools (src/lib/study-lab.ts PUBLIC_LAB_PAGES) in
 * LAB_GROUPS, rendered on the server (src/components/study-lab-landing.tsx).
 */
export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <StudyLabLanding articles={ARTICLES} />;
}
