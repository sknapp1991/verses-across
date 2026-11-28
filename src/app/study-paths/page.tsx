import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { resolvedPaths } from "@/lib/study-paths";
import { StudyPaths } from "@/components/study-paths";

/**
 * Study paths (Study lab): four-week courses reading across traditions, with a daily question and a weekly group
 * prompt. Linked from the top bar's Study lab tab (Nov 28); still noindex and not in the sitemap. The readings are
 * resolved here on the server (labels and reader links from the catalog), so the page itself doesn't ship the catalog.
 */
export const metadata: Metadata = {
  title: "Study paths",
  description: "Guided four-week readings across traditions.",
  robots: { index: false, follow: false },
};

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <StudyPaths paths={resolvedPaths()} />;
}
