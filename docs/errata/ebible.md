# Errata log: eBible.org sources

Problems found in eBible.org texts and catalogue data while importing or surveying them, with the evidence, so they can
be reported back to eBible.org (or the publisher) later. Nothing here has been sent. One section per text; the last
section is about eBible.org's catalogue (translations.csv) rather than any one text.

How to read the evidence: "USFM" is the publisher's USFM download (`<id>_usfm.zip`), "VPL" the plain-text download
(`<id>_vpl.zip`), both from https://ebible.org/Scriptures/, downloaded 2026-12-29. Book codes are USFM codes; the VPL
uses a few of its own (EZE for Ezekiel, JOH for John, and so on).

## dhn: Dhanki (परमेश्वरन सत्य वचन)

Source files dated 12 Jul 2025 (copr.htm). Found by `scripts/check-ebible-import.mts dhn-twftw` (leftover scan and full
compare). Verses Across leaves these out; the words of the translation are unchanged.

1. **Cross-references typed into the verse text.** 90 places (88 in Genesis, 2 in Esther; 89 chapter:verse lists and one
   chapter-only reference) where a parenthesised list
   of references is typed as part of the verse, not marked as `\x` or `\f`, so every reader app shows it as Scripture.
   Examples:
   - GEN 1:9 `… आरु ओसोत होय गोयो ( 2 पत 3:5)`
   - GEN 4:10 `… विनता कोरने बाज रोयो (इब्रा 12:24)`
   - GEN 2:24 `… (मत्ती 19:5, 1 कुरि. 6:16, इफि. 5:31)`
   - GEN 1:29 ends `(14 : 2)` (spaces around the colon)
   - GEN 7:2 ends `(लेव्यव्यवस्ता 11)` (a chapter only)
   The same pattern is in the Hindi IRV (hin2017). Suggested fix: mark them as `\x … \x*` or remove them.
2. **Verse numbers typed into the words.**
   - ACT 1:12: USFM `\v 12 12 जव त्या जैतुन नावन बोयड़ा सी…` (the number appears twice).
   - LUK 15:32: USFM `\v 32 1 पुन हिमी खुश करने आरू मगन हुयने जुवे…` (a stray "1" before the first word).
3. **Six backticks.** EZK 15:4: `… आदरीतो धोपलो रोय जाय``````। देखाड़, …` (in the USFM and the VPL).
4. **Verse boundary at Exodus 4:4-5.** 4:4 ends with words that belong to 4:5 ("…काहकी त्या लोगहन विश्वास करे कि तुमरा
   आड़ाबुड़ा क परमेश्वर … तुखे दर्शन आपलो छे"), and 4:5 starts with the end of 4:4 ("ओस कोरीन चे भुरसु कोरसे जव हाथ
   बढ़ावीन उको धर लीदो तव त्यो उना हाथ मा पछी लाकड़ी बन गय।") and then gives 4:5 again in other words. Left as it is
   in Verses Across (we don't move words between verses); worth the translators' look.

## hoy: Holiya (परमेश्‍वर उन वचन)

Source files dated 11 Jul 2025.

1. **Exodus 4:4 repeats 4:5.** 4:4 ends "…कि आ लॉकुर विश्‍वास माळुल कि नीम पुर्वजगोळ परमेश्वर मतलब अब्राहम उन परमेश्वर,
   इसहाक उन परमेश्वर, अदिक याकूब उन परमेश्वर, यहोवा नीनी दर्शन कोटान.”", and 4:5 is the same sentence again ("ताकी आ
   लॉकुर विश्वास माळुल कि …"). Same place as the Dhanki slip above; the two texts may share a base. Left as it is.
2. **Verse number typed into Romans 16:23; verse 24 left empty.** USFM: `\v 23 (२४) \x + \xo १६:२३ \xt …\x*गयुस जो नान
   अदिक मंडली अन पाहुनचार माळावाळा आन…`; VPL: `ROM 16:23 (२४) गयुस जो नान…` and `ROM 16:24` with no text. The translation
   gives 16:23-24 as one verse and writes the second number, in Devanagari digits, into the words. Suggested fix: `\v 23-24`
   (or move "(२४)" out of the text). Verses Across leaves "(२४)" out and shows 16:23-24 joined.

## ahr: Ahirani (प्रेम संदेश)

1. **Catalogue counts are stale.** translations.csv (fetched 2026-12-29) gives UpdateDate 2025-07-11 and 11 Old
   Testament books; the copr.htm and the download say "2026-12-28" / "source files dated 29 Dec 2026", and the USFM has
   13 Old Testament books (Numbers and Deuteronomy are new). Not a text error; the CSV lags the files.

## vid, lbm: Vidunda, Lodhi

No source problems found: every book is identical to the USFM, no leftovers, no cut verses. Joined verses (`\v N-M`)
are all marked in the USFM.

## Underserved languages, wave 1 (15 texts, imported 2026-12-29)

Found by the full compare and leftover scans. "Left out" means Verses Across removes it; everything else is published as
the source has it.

1. **asg (Cishingini).** The VPL types the Song of Songs' speaker labels (`\sp`) into the verse before them (5:1, 5:2,
   6:13, 7:9, 8:5); Verses Across reads that book from the USFM. JER 8:2 starts with seven "@" (USFM and VPL; left out).
2. **mbu (Mbula-Bwazza).** The VPL drops the `\qc` lines of LUK 23:38 and REV 5:2 (restored from the USFM). Twenty-two
   backticks inside words (e.g. MAT 9:18 "kū`ndǝó") look like a mistyped accent; left as they are.
3. **eka (Ekajuk).** 1SA 25:1: a mistyped section marker "/s" left in the verse; 1SA 30:13: a lone "/" (both left out).
   1KI 18:24 "agun__ye" has two underscores inside a word; left as it is. Some numbers are glued to words
   ("awubu,(57kilogram)", 1SA 17:5).
4. **wlo (Wolio).** GEN 35:22: the VPL types the `\sr 35:22-29` line into the verse (left out). The VPL drops the text
   after a `\po` paragraph in COL 1:2 and 2TH 1:1, and two other verses (restored). LUK 17:36 and 23:17 are empty.
5. **bsp (Baga Sitemu).** MAT 21:41 ends "***" (left out). The USFM has a stray "1" after `\p` before JAS 4:1; the
   plain-text file, which Verses Across reads for this text, does not have it.
   MRK 9:44 and 9:46 are empty.
6. **yer (Tarok).** 46 "*" before glossary words, with no glossary in the download (left out). 2CO 8:14 "0o" has a zero
   typed in a word; left as it is.
7. **yom (Yombe).** The VPL drops `\qm1` poetry lines at the ends of verses (ACT 7:6, ROM 9:33, 10:21, 1CO 1:31,
   2CO 6:18, REV 4:11; restored). ACT 28:29 is absent.
8. **ena (Apal).** Footnote callers "\fm *\fm*" in MAT 12:47, 16:2, 21:44 and LUK 23:34 are in the USFM, not the VPL.
9. **lth (Thur), mfo (Mbe).** The VPL drops the `\pmr` line "all the people shall say Amen" in DEU 27:15-26, twelve
   verses in each (restored).
10. **Quotation marks typed as "<<", ">>", "<", ">"** and never converted: asg, mbu, eka, yer, lga, aab.
11. **ada, lga, msc, sav, aab.** No source problems found by these checks.

## translations.csv against the copyright pages

eBible.org's translations.csv (https://ebible.org/Scriptures/translations.csv, 1,568 rows, fetched 2026-12-29) was
compared with each text's own copyright page (`https://ebible.org/<id>/copr.htm`). Where they disagree the copyright
page is taken as the licence. Counted by licence class (public domain/CC BY/CC BY-SA, BY-ND, BY-NC-ND, NC, no licence,
unclear), not by wording: 249 texts change class, 237 of them "WBT Verbatim" (item 4) and the 12 in items 1-3. Rows that
differ only in capitals or wording ("All Rights Reserved" / "All rights reserved") are not counted, nor are the 20 where
the CSV says only "Other License" (item 6 names the notable ones). The per-text list is docs/ebible-texts-licences.csv
(column `csv_class_vs_page_class`).

1. **CSV says "Attribution No Derivatives", page says Attribution-Noncommercial-No Derivative Works** (the page links
   https://creativecommons.org/licenses/by-nc-nd/3.0/): acrNNT, acrTNT (Achi), apwNT (Western Apache), tbzsim
   (Ditammari).
2. **CSV says "Attribution Share Alike", page says otherwise:**
   - kde (Makonde): page states "Attribution-Noncommercial-No Derivative Works" (by-nc-nd/3.0), with a Wycliffe 2013
     "All rights reserved" line beside a Pioneer Bible Translators 2020 copyright.
   - mgw (Matumbi): page states "Creative Commons Attribution-No Derivatives license 4.0".
   - ropk (Kimberly Kriol): no copr.htm (404) and no USFM; the details page lists audio only, "Copyright © 2026 YWAM
     Perth". A text licence can't be confirmed.
3. **The page contradicts itself.** bel, beln (Belarusian), mri, mri2012 (Māori), indayt (Indonesian AYT): the page
   names "Creative Commons Attribution-No Derivatives license 4.0", but its own bullet list says "You may share,
   redistribute, or adapt…" and "You do not use this work for commercial purposes" (non-commercial terms, adaptation
   allowed). The CSV says "Attribution Non-Commercial". Which licence the publisher means is unclear.
4. **"WBT Verbatim" (237 texts).** The CSV licence "WBT Verbatim" is not on the copyright pages, which say only
   "Wycliffe Bible Translators, Inc. All rights reserved." (example: abp, Ayta Abellen). If there is a verbatim-sharing
   permission, the pages don't state it.
5. **Public domain with a local exception.** cekak, hlt (Chin), mya (Burmese Common Language Bible): CSV "Public
   Domain"; the pages say public domain outside Myanmar, with copyright that "may apply locally in Myanmar". hltmcsb
   adds CC BY-SA 4.0 inside Myanmar. Not an error, but the CSV loses the condition.
6. **Other mismatches:** dan1931 (CSV "Other License"; page: New Testament public domain, Old Testament © 1931 Danish
   Bible Society); nldnbg (CSV "Other License"; page: GNU Free Documentation License from a 2024 uploader for the NBG
   1951 text, whose rights belong to the Dutch Bible Society, so the grant is doubtful); the World Bible Translation
   Center "Easy Reading Version" pages (cmn2006, guj2009, hin2010, kan2010, npi2010, tam2008, tel2010) contain the words
   "public domain" only in "Are not public domain".
