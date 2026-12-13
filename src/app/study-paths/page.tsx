import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { resolvedPaths } from "@/lib/study-paths";
import { StudyPaths } from "@/components/study-paths";

/**
 * Study paths (Study lab): courses of lessons reading across traditions, at your own pace (no schedule: my brother, hub
 * bcb361d0, Dec 13), with a question for each lesson and a group prompt for each part. Linked from the top bar's Study lab tab (Nov 28); still noindex and not in the sitemap. The readings are
 * resolved here on the server (labels and reader links from the catalog), so the page itself doesn't ship the catalog.
 */
export const metadata: Metadata = {
  title: "Study paths",
  description: "Guided lessons reading across traditions, at your own pace.",
  robots: { index: false, follow: false },
};

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <StudyPaths paths={resolvedPaths()} />;
}
