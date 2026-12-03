import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { FounderGate } from "@/components/founder-gate";

/**
 * Learn the alphabets (a Study lab page): a short course in the Hebrew, Greek and Arabic alphabets that ends with
 * reading Genesis 1:1, John 1:1 and the Quran's first verse.
 * In the private lab since Dec 2 (my brother): founder-gated at this same address until it graduates (private-lab.ts
 * GRADUATING_PAGES); still noindex and not in the sitemap.
 */
export const metadata: Metadata = {
  title: "Learn the alphabets",
  description: "A short course in the Hebrew, Greek and Arabic alphabets, ending with a first verse you read yourself.",
  robots: { index: false, follow: false },
};

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <FounderGate page="learn-alphabets" />;
}
