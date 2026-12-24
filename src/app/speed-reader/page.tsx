import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { LAB_SEO } from "@/lib/study-lab";
import { SpeedReader } from "@/components/speed-reader";

/**
 * Speed reader (study lab, my brother's ticket 7a62bb28, Nov 26): any chapter on the site shown one word at a time,
 * from slow to very fast. Linked from the top bar's Study lab tab (Nov 28); open to search and in the sitemap since Dec 23 (docs/recs-study-lab-dec23.md #1).
 */
export const metadata: Metadata = pageMetadata({ ...LAB_SEO["/speed-reader"], path: "/speed-reader" });

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <SpeedReader />;
}
