import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { FounderGate } from "@/components/founder-gate";

/**
 * Memorize (study lab, my brother's ticket 7a62bb28, Nov 26): learn verses by heart with gentle repetition.
 * In the private lab since Dec 2 (my brother): founder-gated at this same address until it graduates (private-lab.ts
 * GRADUATING_PAGES); still noindex and not in the sitemap.
 */
export const metadata: Metadata = {
  title: "Memorize",
  description: "Learn verses by heart with gentle repetition and first-letter hints.",
  robots: { index: false, follow: false },
};

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <FounderGate page="memorize" />;
}
