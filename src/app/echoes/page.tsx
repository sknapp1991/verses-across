import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { LAB_SEO } from "@/lib/study-lab";
import { Echoes } from "@/components/echoes";

/**
 * Echoes (study lab, my brother's ticket 7a62bb28, Nov 26): where later texts quote or retell earlier ones, as a map
 * of the Bible's cross references, Old Testament quotations in the New, and stories told across traditions. Linked
 * from the top bar's Study lab tab (Nov 28); open to search and in the sitemap since Dec 23 (docs/recs-study-lab-dec23.md #1).
 */
export const metadata: Metadata = pageMetadata({ ...LAB_SEO["/echoes"], path: "/echoes" });

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <Echoes />;
}
