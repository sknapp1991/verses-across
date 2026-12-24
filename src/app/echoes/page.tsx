import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_SIDE } from "@/lib/site";
import { pageMetadata } from "@/lib/page-meta";
import { LAB_SEO } from "@/lib/study-lab";
import { Echoes } from "@/components/echoes";
import type { QuoteRow, StoryRow } from "@/lib/echoes";
// the list and the gallery without their texts (scripts/build-echoes-v2.mts, ~45 KB): the first HTML has every
// quotation's and story's name and link; the texts load in the browser (Study lab v3, docs/study-lab-design-v3.md 5.5)
import rows from "../../../public/echoes/v2/rows.json";

const { quotes: QUOTES, stories: STORIES } = rows as { quotes: QuoteRow[]; stories: StoryRow[] };

/**
 * Echoes (study lab, my brother's ticket 7a62bb28, Nov 26): where later texts quote or retell earlier ones, as a map
 * of the Bible's cross references, Old Testament quotations in the New, and stories told across traditions. Linked
 * from the top bar's Study lab tab (Nov 28); open to search and in the sitemap since Dec 23 (docs/recs-study-lab-dec23.md #1).
 */
export const metadata: Metadata = pageMetadata({ ...LAB_SEO["/echoes"], path: "/echoes" });

export default function Page() {
  if (SITE_SIDE !== "scriptures") notFound();
  return <Echoes quotes={QUOTES} stories={STORIES} />;
}
