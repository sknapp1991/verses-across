import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { TranslationLab } from "@/components/translation-lab";

/**
 * Translation lab (a Study lab page): one Bible verse in many translations side by side, with the differences marked,
 * the original words beneath. Linked from the top bar's Study lab tab (Nov 28); still noindex and not in the sitemap.
 */
export const metadata: Metadata = {
  title: "Translation lab",
  description: "One verse in many translations, with the differences made visible.",
  robots: { index: false, follow: false },
};

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <TranslationLab />;
}
