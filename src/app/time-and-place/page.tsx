import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { LAB_SEO } from "@/lib/study-lab";
import { TimeAndPlace } from "@/components/time-and-place";

/**
 * Time and place (study lab, my brother's ticket 7a62bb28, Nov 26): the places a Bible chapter names on a map, and
 * when the scriptures were written. Linked from the top bar's Study lab tab (Nov 28); open to search and in the sitemap since Dec 23 (docs/recs-study-lab-dec23.md #1).
 */
export const metadata: Metadata = pageMetadata({ ...LAB_SEO["/time-and-place"], path: "/time-and-place" });

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <TimeAndPlace />;
}
