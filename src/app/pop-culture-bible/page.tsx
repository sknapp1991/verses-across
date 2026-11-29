import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { PopCultureBible } from "@/components/pop-culture-bible";

/**
 * Pop culture Bible (study lab, asked for by my brother, Nov 28): sayings, film themes, books, films and songs that
 * come from the Bible, with deep dives into single films. First version. Noindex and not in the sitemap.
 */
export const metadata: Metadata = {
  title: "Pop culture Bible",
  description: "Everyday sayings, books, films and songs that come from the Bible, each linked to its verse.",
  robots: { index: false, follow: false },
};

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <PopCultureBible />;
}
