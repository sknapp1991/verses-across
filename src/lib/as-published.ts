/** Safe for client and server (no data imports): the reader, the work pages and src/lib/reuse.ts use it. */
import type { Version } from "./schema";

/**
 * Shown as published (catalog "asPublished"; docs/shown-as-published.md, the owner, Dec 30: "using some stuff that we
 * cant share and pointing to the people where we got it from"): a text whose licence allows no changes and/or no
 * commercial use, shown here word for word as its publisher released it. Never offered for download: the reader is
 * sent to the source, under the source's own terms.
 */
export const AS_PUBLISHED_TERMS: Record<NonNullable<Version["asPublished"]>, string> = {
  "nc-nd": "allows sharing it only unchanged and not for profit",
  nd: "allows sharing it only unchanged",
  nc: "allows sharing it only not for profit",
};
/** The source site's name for a sentence ("eBible.org"). */
export const sourceSite = (v: Pick<Version, "sourceUrl">) => new URL(v.sourceUrl).host.replace(/^www\./, "");

export const AS_PUBLISHED_LABEL = "Shown as published";

/** The reader's note under the label, or null: one plain sentence and a short one. */
export function asPublishedNote(v: Pick<Version, "asPublished" | "license" | "sourceUrl">): string | null {
  if (!v.asPublished) return null;
  return `Its licence (${v.license}) ${AS_PUBLISHED_TERMS[v.asPublished]}, so its words and punctuation are as ${sourceSite(v)} has them, without our usual fixes. As with every Bible here, footnotes, headings and speaker labels are left out, and its verses are lined up on our verse grid with its own numbers shown. Faults we notice are listed, not changed.`;
}
