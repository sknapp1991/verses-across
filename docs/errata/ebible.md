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

## Underserved languages, wave 2 (20 texts imported 2026-12-29; 17 shown, 3 held)

Found by the full compare, the leftover scans and a search for typed numbers. "Left out" means Verses Across removes it;
"USFM only" means the plain-text file (which Verses Across reads) does not have it, so nothing was removed by us.
Everything else is published as the source has it.

1. **dif (Dieri).** The USFM has 169 church-day notes marked `\lit`; the plain-text file leaves out 166 and types three into the words: ROM 10:8
   "(Dakani jaura Andreas ditjini.)", JHN 16:23 "(Ngantjani‐jaura Rogate ditjini.)", 1JN 4:16 "(Dakani jaura G. D. 1
   Trinitatis.)" (left out).
2. **dne (Ndendeule).** MAT 18:6: after the `\fig` the picture's caption is typed twice with "jpgcol" and "18:6
   Millstone." (left out). MRK 15:12 starts with a typed "14" (left out).
3. **mwe (Mwera).** JHN 2:14 starts "v 14"; LUK 5:18 ends "5:18" after its `\fig` (both left out).
4. **poy (Pogolo).** JHN 2:14 ends "14" before its `\fig`; MRK 8:34 ends with a typed cross-reference "Luka 14.27.";
   REV 22:21 starts "7" (all left out). USFM only: "Mtuwa Teufili," before `\v 1` of Acts 1 repeats the greeting.
5. **goj (Gowlan), held: not shown until the source is fixed.** Cross-references typed into the words without `\x`: HEB 2:7 "भजन 8.6", HEB 12:27 "हाग्गै 2.6",
   JHN 18:37 "1 यूह. 4:6" (left out).
6. **juy (Juray).** Acts 8:1a (Saul's consent) is typed before `\v 1` of chapter 8, so the plain-text file has it nowhere
   (restored at the start of 8:1).
7. **hlb (Halbi).** USFM only: a second rendering of Acts 8:1a stands before `\v 1` of chapter 8 ("साऊल ओके अधिन म
   सहमत हतो।"); 8:1 already has the sentence.
8. **sby (Soli).** USFM only: an older draft of HEB 4:1 stands before `\v 1` of chapter 4, and one of REV 2:1 (with a
   heading and a typed "1") before `\v 1` of chapter 2.
9. **utr (Etulo).** The plain-text file loses the "[" that opens JHN 8:1 (the USFM has it before `\v 1`) and the poetry
   lines of REV 4:8 (both restored). Quotation marks are typed as "<<", ">>", "<", ">" and never converted.
10. **lyn (Luyana).** ACT 19:19 writes the number as "(50; 000)"; left as it is.
11. **bdv, gaq, juy, kff.** translations.csv gives the script as Latin; the texts are in Odia script.
12. **bdv, kff, mgv, mpa, nlx, nww, xnj, yao.** No source problems found by these checks (beyond item 11).
13. **poy (Pogolo): explanations inside verses.** 1CO 1:12 ("Kwa litawu lya Shigiriki wamshema Kefa"), MRK 8:30 (what
   "Kristu" means in Greek, and "Masiya" in Hebrew) and MRK 16:2 (what Sunday is called in Greek) explain words inside the
   verse. Published as the source has them. A scan of the other 19 wave 2 texts for mentions of Greek, Hebrew, Aramaic
   and Latin found no similar asides.
14. **gaq (Gata'), held: not shown until the source is fixed. Verses overwritten by other verses.** 1PE 3:4, 7, 8, 13, 17 repeat 2PE 3 (same verse numbers); 1PE 4:1,
   4, 7, 9, 10, 12 repeat 1PE 5; 2PE 1:5, 6, 12, 13, 15 and 2PE 2:2, 3, 10, 12, 13, 14, 17 repeat 2PE 3. There may be
   more. The verses' own words are not in the download. In USFM and plain text.
15. **goj (Gowlan), held: not shown until the source is fixed. Verses overwritten by other verses.** LUK 12:25-34 repeats LUK 13:25-34, and most of MRK 13:6-37
   repeats MRK 14 (same verse numbers).
16. **thr (Rana Tharu), held: not shown until the source is fixed.** LUK 17:1 holds three renderings of the verse one
   after another; MAT 16:15 gives the words of 16:17 (16:17 has them too); LUK 6:49 ends with a copy of 6:44's words;
   MAT 13:16 also carries what 13:17 says.
17. **dne (Ndendeule).** MAT 15:7 holds the whole quotation from Isaiah, which 15:8 then gives again. Published as is,
   and said in the catalog.

## Repeated and misplaced verses in versions added earlier (scan of 2026-12-29)

`scripts/check-verse-repeats.mts` run on the pilot (vid, ahr, dhn, hoy, lbm), wave 1 and the 14 Bibles of commit
382eaf623. These faults are in the publisher's files too. The versions are live and have not been changed. Only repeats
within a few verses of each other, and runs, were read; repeats between distant passages are mostly parallels and have
not all been read.

- **mya-judson (Burmese): Isaiah 43 is a word-for-word copy of Isaiah 44** (all 28 verses), in eBible's plain-text and
  USFM files. Isaiah 43's own text is not there. The most serious hit.
- **mya-judson**: DEU 2:2 also carries 2:3's words.
- **dhn (Dhanki)**: COL 2:21 repeats 2:22 instead of "do not handle, taste, touch"; JON 1:11 gives the sailors' question
  from 1:8 instead of 1:11's.
- **hoy (Holiya)**: EXO 4:4 also carries 4:5; EZK 26:12 also carries 26:13; EZK 36:28 and 36:29 repeat each other.
- **eka (Ekajuk)**: 1KI 1:30 also carries 1:31.
- **bsp (Baga Sitemu)**: EXO 27:4 also carries 27:5's words.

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
