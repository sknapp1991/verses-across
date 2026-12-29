/**
 * Versions whose eBible VPL export drops the end of a verse after a paragraph or poetry break (2 Chronicles 6:41-42,
 * Revelation 4:8, the "Amen" closing a book of Psalms). scripts/import-ebible.ts reads the publisher's USFM for these
 * too; scripts/test-verse-cuts.mts holds known verses for each, so a re-import that loses them again fails.
 */
export const VPL_CUTS_VERSES: ReadonlySet<string> = new Set([
  "yor-ycb", "hau-hcb", "swh-onen", "urd-oucv",
  "nob-levende", "pol-slowo", "hun-nyitott", "tur-temel", "ory-irv", "npi-samakalin",
]);

/**
 * Sources whose VPL eBible has since mended: a zip cached before this date still has the cut verses, so the importer
 * downloads it again.
 */
export const VPL_MENDED: Readonly<Record<string, string>> = { "arb-vd": "2026-12-28" };
