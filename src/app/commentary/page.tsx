import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { FounderGate } from "@/components/founder-gate";

/**
 * Classic commentary (study lab, my brother's ticket 7a62bb28, Nov 26): a KJV chapter with Matthew Henry's Concise
 * Commentary (public domain) beside the verses each note covers.
 * In the private lab since Dec 2 (my brother): founder-gated at this same address until it graduates (private-lab.ts
 * GRADUATING_PAGES); still noindex and not in the sitemap.
 */
export const metadata: Metadata = {
  title: "Classic commentary",
  description: "Classic commentary notes beside the text, chapter by chapter.",
  robots: { index: false, follow: false },
};

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <FounderGate page="commentary" />;
}
