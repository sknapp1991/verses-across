import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/page-meta";
import { SITE_SIDE } from "@/lib/site";
import { HARD_DAYS, resolvedCalmPath } from "@/lib/study-paths";
import { HardDays } from "@/components/hard-days";

/**
 * Hard days (docs/psychology-for-people-and-ai.md, rec. 9): passages for grief, fear, loneliness, anger, guilt and
 * exhaustion across the traditions, in parts by feeling. Companionship, not therapy: no marks, no progress, no badges,
 * no questions. The data is data/study-paths/hard-days.json, resolved here on the server like the study paths
 * (study-paths.ts resolvedCalmPath). Not indexed yet, like the study paths (same rule as /study-paths).
 */
export const metadata: Metadata = {
  ...pageMetadata({
    title: "Hard days",
    description: "Passages for grief, fear, loneliness, anger, guilt and exhaustion, each tradition in its own words.",
    path: "/hard-days",
  }),
  robots: { index: false, follow: false },
};

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <HardDays path={resolvedCalmPath(HARD_DAYS)} />;
}
