import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { LAB_SEO } from "@/lib/study-lab";
import { LayersView } from "@/components/layers-view";

/**
 * Letters as numbers, the Study lab's first layer (my brother's ticket c74b9402, Nov 25): letters as numbers in
 * Hebrew, Greek and Arabic, a verse's "DNA" drawn and played, and (since Dec 24) "Did you know" cards in place of the puzzles. Linked from the
 * top bar's Study lab tab (Nov 28); open to search and in the sitemap since Dec 23 (docs/recs-study-lab-dec23.md #1).
 */
export const metadata: Metadata = pageMetadata({ ...LAB_SEO["/aleph-alpha-alif"], path: "/aleph-alpha-alif" });

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <LayersView />;
}
