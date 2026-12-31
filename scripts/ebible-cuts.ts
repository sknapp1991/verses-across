/**
 * Versions whose eBible VPL export drops the end of a verse after a paragraph or poetry break (2 Chronicles 6:41-42,
 * Revelation 4:8, the "Amen" closing a book of Psalms). scripts/import-ebible.ts reads the publisher's USFM for these
 * too; scripts/test-verse-cuts.mts holds known verses for each, so a re-import that loses them again fails.
 */
export const VPL_CUTS_VERSES: ReadonlySet<string> = new Set([
  "yor-ycb", "hau-hcb", "swh-onen", "urd-oucv",
  "nob-levende", "pol-slowo", "hun-nyitott", "tur-temel", "ory-irv", "npi-samakalin",
  // Wave 1 of the underserved languages: poetry lines (mbu, yom), the people's "Amen" (lth, mfo) and a paragraph after
  // the greeting (wlo) are cut; asg is also read from the USFM for its Song of Songs (see import-ebible.ts).
  "asg-ldti", "mbu-seed", "wlo-wbt", "yom-biblica", "lth-wbt", "mfo-seed",
  // Wave 2: poetry lines inside Revelation 4:8.
  "utr-itdal",
  // Wave 3: the first verse of an epistle after its greeting (tvn) and poetry lines in Revelation (ikz, lag).
  "tvn-twftw", "ikz-wbt", "lag-wbt",
  // Wave 4: poetry lines (zin, ldb, zak), Romans 1:7 (dao) and the openings of the letters (dnv, rki).
  "zin-wbt", "ldb-wbt", "zak-wbt", "dao-twftw", "dnv-twftw", "rki-twftw",
  // Wave 5: whole Bibles with cut poetry and paragraph endings (the Biblica texts), and the speaker labels of the Song
  // of Songs, which the VPL types into the verses (see import-ebible.ts).
  "lug-biblica", "nya-biblica", "ckb-biblica", "hne-biblica", "ibo-biblica", "luo-biblica",
  "nde-biblica", "sna-biblica", "kik-biblica", "gaz-biblica", "ewe-biblica", "hil-biblica",
  // Wave 6: poetry lines in Revelation (ekk, rhg), the openings of two letters (rhg), the title on the cross in John
  // 19:19 (row), and the speaker labels of the Song of Songs (hat, gax, mdy; see import-ebible.ts).
  "ekk-biblica", "rhg-twftw", "row-ubb", "hat-smith", "gax-twftw", "mdy-twftw",
  // Wave 7: the ends of verses (lin), and the speaker labels of the Song of Songs
  // (mkw, dwr, gmv; see import-ebible.ts).
  "lin-biblica", "mkw-wbt", "dwr-twftw", "gmv-twftw",
  // Wave 8: speech and sayings at the ends of verses (Luke, James).
  "puu-seed",
  // Wave 11: poetry lines and the openings of the letters (ceb), and the speaker labels of the Song of Songs (ceb, cek;
  // see import-ebible.ts).
  "ceb-biblica", "cek-2019",
  // Vietnamese (Biblica): poetry lines and the ends of verses (Deuteronomy 28, 2 Chronicles 6:41-42, Daniel 4:3), and the
  // speaker labels of the Song of Songs (see import-ebible.ts).
  "vie-biblica",
  // Shown as published (docs/shown-as-published.md), the pilot: read from the USFM only for the speaker labels the VPL
  // types into the Song of Songs (see import-ebible.ts), never to change words.
  "som-sim", "aze-ibt", "cac-sbg", "gub-wbt",
  // Wave 2, the same.
  "rug-wbt",
  // Shown as published, wave 5: the plain-text file cuts the words on the cross in John 19:19 (all six) and the
  // writing in Revelation 17:5 (txq, yva) and 19:16 (txq); read whole from the publisher's USFM, never to change words.
  "aaz-ubb", "heg-ubb", "llg-ubb", "nfa-ubb", "txq-ubb", "yva-wbt",
]);

/**
 * Sources whose VPL eBible has since mended: a zip cached before this date still has the cut verses, so the importer
 * downloads it again.
 */
export const VPL_MENDED: Readonly<Record<string, string>> = { "arb-vd": "2026-12-28" };
