import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { LAB_SEO } from "@/lib/study-lab";
import { WordJourneys } from "@/components/word-journeys";

/**
 * Word journeys (study lab, my brother's ticket 7a62bb28, Nov 26): follow one Hebrew or Greek word through the whole
 * Old or New Testament, every place it appears and how the KJV renders it there. Linked from the top bar's Study lab
 * tab (Nov 28); open to search and in the sitemap since Dec 23 (docs/recs-study-lab-dec23.md #1).
 */
export const metadata: Metadata = pageMetadata({ ...LAB_SEO["/word-journeys"], path: "/word-journeys" });

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <WordJourneys />;
}
