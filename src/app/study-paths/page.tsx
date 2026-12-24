import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { LAB_SEO } from "@/lib/study-lab";
import { resolvedPaths } from "@/lib/study-paths";
import { StudyPaths } from "@/components/study-paths";

/**
 * Study paths (Study lab): courses of lessons reading across traditions, at your own pace (no schedule: my brother, hub
 * bcb361d0, Dec 13), with a question for each lesson and a group prompt for each part. Linked from the top bar's Study lab tab (Nov 28); open to search and in the sitemap since Dec 23 (docs/recs-study-lab-dec23.md #1). The readings are
 * resolved here on the server (labels and reader links from the catalog), so the page itself doesn't ship the catalog.
 */
export const metadata: Metadata = pageMetadata({ ...LAB_SEO["/study-paths"], path: "/study-paths" });

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <StudyPaths paths={resolvedPaths()} />;
}
