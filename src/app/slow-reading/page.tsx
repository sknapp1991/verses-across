import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { FounderGate } from "@/components/founder-gate";

/**
 * Slow reading (study lab, my brother's ticket 7a62bb28, Nov 26): one short passage read slowly several times, with
 * quiet prompts and a private journal, in the spirit of lectio divina and other contemplative reading.
 * In the private lab since Dec 2 (my brother): founder-gated at this same address until it graduates (private-lab.ts
 * GRADUATING_PAGES); still noindex and not in the sitemap.
 */
export const metadata: Metadata = {
  title: "Slow reading",
  description: "One short passage, read slowly several times, with quiet prompts and a private journal.",
  robots: { index: false, follow: false },
};

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <FounderGate page="slow-reading" />;
}
