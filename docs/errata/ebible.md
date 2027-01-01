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

1. **Exodus 4:4 carries 4:5 too.** 4:4 ends "…कि आ लॉकुर विश्‍वास माळुल कि नीम पुर्वजगोळ परमेश्वर मतलब अब्राहम उन परमेश्वर,
   इसहाक उन परमेश्वर, अदिक याकूब उन परमेश्वर, यहोवा नीनी दर्शन कोटान.”", and 4:5 is a near-duplicate of that sentence ("ताकी आ
   लॉकुर विश्वास माळुल कि …"). Same place as the Dhanki slip above; the two texts may share a base. Verses Across leaves the copy at the
   end of 4:4 out (see "Repeated and misplaced verses" below).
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

## Underserved languages, wave 3 (25 texts imported 2026-12-29; 18 shown, 7 held)

Found by the full compare, the leftover scans, the repeated-verse check and a search for typed numbers. "Left out" means
Verses Across removes it. Everything else is published as the source has it.

1. **ztp (Loxicha Zapotec).** MRK 1:1 starts with a typed "14" (left out). In USFM and plain text.
2. **bfz (Mahasu Pahari).** JHN 16:1 starts with a typed "28" (left out).
3. **bhi (Bhilali).** 1CO 12:2 ends with a typed cross-reference "गलाती 4:8" (left out). USFM only: an introduction to Luke
   stands after `\c 1`, before `\v 1`.
4. **bkw (Bekwel).** USFM only: an introduction to Philemon stands after `\c 1`, before `\v 1`.
5. **hwo (Hwana).** 1PE 2:24-25 have poetry markers typed without the backslash ("q1", "q2"); cross-references are typed
   after LUK 1:33 and MAT 21:32 (all left out).
6. **tvn (Tavoyan).** The plain-text file prints the `\ms1` headings of the two endings of Mark inside MRK 16:8 and 16:20
   (left out, each "[" moved back to the verse it opens) and cuts 22 verses at the openings of the letters and of
   Revelation (restored from the USFM). MAT 18:11 has only its `\vp [11]` number.
7. **ydd (Yiddish).** 357 references are typed into verses in parentheses without `\x` (left out); LUK 2:24 has a stray
   "*" (left out). MRK 9:43 and 9:45 give the words of 9:44 and 9:46.
8. **ikz (Ikizu), lag (Rangi).** The plain-text file loses the "[" before JHN 8:1 (ikz), the poetry lines of REV 17:5 (ikz)
   and of REV 4:8 (lag); all restored.
9. **yns (Yansi).** ɛ is often typed as the Cyrillic ԑ (U+0511, about 420 times), so a search for the Latin letter misses
   those words. JHN 8:59 has a stray "1" ("ba b 1 bür"). Both published as is.
10. **bhu (Bhunjia).** The copyright line gives no year.
11. **sle (Sholaga), held: verses overwritten by other verses.** 2CO 8, 11 and 12 repeat the same few sentences across many
    verses (for example 11:6, 11:17 and 12:8 are one text; 11:21, 11:23 and 8:3 another).
12. **amo (Amo), held: verses in the wrong place.** MRK 7:28 carries MRK 13:11-13. Digits are typed for letters ("ukule3e",
    "U4shalima") and "|" stands before some words.
13. **dov (Dombe), held: verses out of place and notes typed into verses.** JHN 3:16 gives 3:14 again and 3:17 carries 3:16.
    Textual and study notes run inside many verses (ACT 15:34, LUK 2:14, 11:11, MRK 15:40, 1CO 10:29, PHP 4:23 and more).
14. **sbk (Safwa), held: verses overwritten by other verses.** EPH 2:3 also carries 2:4; JHN 14:29 gives 14:30's words;
    2CO 3:9 gives 3:10's.
15. **isn (Isanzu), held: a verse overwritten.** JHN 5:21 is a copy of 5:20. "|" is typed for "!", digits inside words
    ("kulungan3e"), and notes inside MRK 16:9-17.
16. **jid (Bu), held: translators' notes typed into the verses** in about 100 verses, not marked in the USFM and not safely
    separable (ACT 15:34, 28:29, 2TI 2:14, 1CO 10:28 and more).
17. **gyl (Gayil), held: a foreign letter stands for one of the language's own.** The Cherokee letter Ꮊ (U+13BA) is typed
    inside Ethiopic words 6,355 times, in USFM and plain text; a reader would see a Cherokee shape.

## Underserved languages, wave 4 (30 texts imported 2026-12-29; 20 shown, 10 held; 2 more not imported)

Found by the full compare, the leftover scans, the repeated-verse check, a search for a long passage typed twice and a
search for typed numbers. "Left out" means Verses Across removes it. Everything else is published as the source has it.

1. **sbs (Kuhane).** MRK 2:3 and LUK 7:16 start with their own verse numbers (left out). LUK 6:17 types a zero for "o"
   ("chakav0la") and 1PE 2:7 ends with "_" (both published as is).
2. **dao (Daai Chin), bgg (Bugun).** The shorter ending of Mark, printed in 16:20, carries "{9}" and "{10}" (left out).
3. **dao.** The plain-text file cuts the end of ROM 1:7 (restored).
4. **mni (Meitei), tgj (Tagin).** 2,671 and 161 stray control characters (U+0092, U+0093, U+0094, U+009B) stand beside
   properly typed quotation marks in the plain-text file, and in the USFM too (left out).
5. **dnv (Danu), rki (Rakhine).** The plain-text file prints the headings of the two endings of Mark inside MRK 16:8 and
   16:20 (left out, each "[" moved back to the verse it opens) and cuts 24 and 22 verses, mostly at the openings of the
   letters and of Revelation (restored from the USFM). MAT 18:11 has only its printed number.
6. **zin, zak, ldb.** The plain-text file loses poetry lines (REV 17:5 and 19:16; ldb REV 2:27 and 4:8); restored.
7. **zin, zak, tvt, sch.** The plain-text file loses the "[" before JHN 7:53 (restored).
8. **iyx (Yaka).** The "]" at JHN 8:11 has no "[" in the source. Published as is.
9. **gok (Gowli), vaa (Vaagri Booli).** Both texts are in Kannada script, though the copyright page says Devanagari for
    Gowli.
10. **klg (Tagakaulo), held: some books labelled draft in the source.** The \id lines of six USFM books (JHN, EPH, PHP,
    COL, 1TI, 2TI) say "draft"; the copyright page does not. Drafts are skipped.
11. **jni (Janji), held: a passage pasted over another.** 1PE 4:1-4 repeats ACT 4:1-4; HEB 11:4 opens with 11:3.
12. **reg (Kara), held: verses copied.** JHN 2:12 carries 2:13 and 2:14 as well as their own places.
13. **wbi (Vwanji), held: verses copied.** MAT 15:6 ends with the whole of 15:7, MRK 12:26 with 12:27.
14. **kiz (Kisi), held: verses overwritten.** REV 20:10 is 21:4; 1JN 5:9 is 5:16; ROM 2:8 repeats 2:7.
15. **gbl (Gamit), held: a verse copied.** MAT 22:16 also carries the whole of 22:17.
16. **ndg (Ndengereko), held: verses copied.** GAL 6:8 carries 6:3 (and words of 6:4).
17. **nit (Southeastern Kolami), held: verses in the wrong place.** JHN 10:22 carries 11:22.
18. **zgam (Mahanji), held: a verse overwritten.** MRK 14:36 gives 14:37's words in place of its own.
19. **gok (Gowli), held: a verse copied.** 1PE 1:9 repeats the end of 1:8.
20. **vgr (Vaghri), not imported: conflicting copyright.** The copyright page gives The Word for the World International,
    CC BY-SA 4.0; the \id line of every USFM book says "Copyright World Bible Translation Center". Ask the publisher.
21. **sce (Dongxiang), not imported: draft.** The \id line of every USFM book says "DongXiang Bible draft 2".

## Underserved languages, wave 5 (17 texts shown, 7 held; 2 not imported)

Found by the full compare, the leftover scans, the repeated-verse check and a search for typed numbers. "Left out" means
Verses Across removes it. Everything else is published as the source has it.

1. **The Biblica Bibles (lug, nya, ckb, hne, ibo, luo, nde, sna, kik, hil, gaz, ewe).** The plain-text file cuts the ends of verses
   (poetry and paragraph breaks: from 3 verses in hil to 107 in kik; restored from the USFM) and types the speaker labels
   of the Song of Songs into verses (the book is read from the USFM).
2. **ckb (Central Kurdish), kik (Gikuyu).** The plain-text file loses words the USFM has between a chapter heading and verse 1:
   the "Hallelujah" of PSA 136 (ckb), and the openings of 1SA 4, PRO 10 and JER 39 (kik; all restored). kik 1SA 4:1 also
   starts with a typed "20" (left out).
3. **gaz (Oromo).** ISA 63:7 and JER 12:12 keep USFM's line-break mark "//" (left out).
4. **nya, ewe, gaz: numbers typed into the words**, in the publisher's USFM as well as the plain text (all left out):
   nya LEV 1:1 starts "26"; ewe 2SA 23:14 starts "16" and OBA 1:1 has "1" before its second paragraph; gaz ISA 48:3
   has "1" and 60:3 "2" in mid-sentence. Every bare number that opens a verse or a sentence in the other wave 5 texts
   was read and belongs to the text.
5. **hil (Hiligaynon).** USFM only: footnote callers "\fm ,\fm*" in PSA 4:2, 24:6, 83:8 and HAB 3:3.
6. **haw (Hawaiian).** Digits are typed for letters: a zero for "O" at 1CH 8:16, JHN 9:40 and REV 17:15, a "1" for
   a one-letter word at 1CO 10:21, JHN 7:8 and 8:10, and a "2" at DEU 17:1. Corrected on our copy where the word is
   clear: "O" (the particle) for the zeros and "i" (the preposition) for the ones. DEU 17:1's "2" is left as published:
   which word it stands for isn't clear from the text alone. 1CO 10:21 also has "hiki la oukou" for "hiki ia oukou" (as in
   the same verse's first sentence), an l typed for an i: corrected.
7. **epo (Esperanto).** The date 1910 is the source's.
8. **peg (Pengo), held: verses out of place.** 2PE 3:11 has the words of 3:12, and 3:12 has both.
9. **twi (Asante Twi), held: a verse copied.** LUK 11:42 also carries what 11:43 says.
10. **kbq (Kamano), held: a verse copied and references typed into verses.** ACT 23:23 ends with the whole of 23:24; 375
    verses carry chapter:verse references inside the words.
11. **ilo (Ilocano), held: 24 verses given only as "-"**, several of them in places where the neighbouring verses do not
    seem to carry their words (e.g. 1CH 8:19-20, 8:22-24). Psalm titles are also missing from the plain-text file.
12. **bsj (Bangwinji), not imported: broken plain-text file.** Mark is run together into 41 blocks (the USFM has its
    verses).
13. **yal (Yalunka), not imported: contradictory copyright.** The copyright page gives both Creative Commons BY-NC-ND 3.0
    and BY-SA 4.0.
14. **ceb (Cebuano), held.** 14 verses are only "-", "_" or "."; MAT 18:10 and ROM 16:23 are misnumbered, their words
    given under the next verse; 1CH 8:27 opens with a stray "_", and MAT 23:37 with a typed "7".
15. **cth (Thaiphum Chin), held: words copied.** 2SA 17:7 (Hushai's answer to Absalom) opens with the opening of 17:6,
    "Hushai ni Absalom koe a pha toteh, Absalom ni", which makes Absalom the speaker. Also has a stray control
    character (U+0081) after PSA 11:7.
16. **ach (Acholi), held: licence not confirmed.** The only statement found is "Public Domain" on eBible.org's own
    pages (copyright page and details page), which name the Bible Society of Uganda as contributor; no statement from
    the Society was found for this 2022 revision. Its USFM also numbers ZEC 4 with verses 10a and 10b out of order, and
    PRO 12:17 and 14:5 are word for word the same (for a fluent reader, if it is taken up again).

Not yet imported, needing more work: lin (Lingala), mkw (Kituba) and shr (Shi) number their verses the Hebrew or French
way and need versification maps; kos (Kosraean) needs its own brackets told apart from the plain-text file's.

## Underserved languages, wave 6 (17 texts shown, 14 held)

Found by the full compare, the leftover scans, the repeated-verse check and a search for typed numbers. "Left out" means
Verses Across removes it. Everything else is published as the source has it. No fluent reader has checked any of these.

1. **hat (Haitian Creole), gax (Guji Oromo), mdy (Maale).** The plain-text file types the speaker labels of the Song of
   Songs into verses (the book is read from the USFM).
2. **ekk (Estonian), rhg (Rohingya), row (Dela-Oenale).** The plain-text file cuts off the ends of a few verses (ekk 3,
   rhg 4, row 1: JHN 19:19); restored from the publisher's USFM.
3. **hat.** PSA 31:17 has a stray "*" (left out). NUM 3:43 has "trèz22,273", a space missing before the number (left as
   published).
4. **msy (Aruamu).** The plain-text file types the section heading after MAR 6:6, with its passage range, into the verse
   (left out). It does not carry the letter labels the publisher prints in alphabetical psalms and Lamentations.
5. **isl (Icelandic).** In 18 letters the writer's signature ("Páll", "Pétur", "Jóhannes", "Jakob", "Júdas") is run into
   the last verse (e.g. 1TH 5:28). Shown as published.
6. **The repeated verses** in gax, msy, mdy, isl, quc, rhg, yaf, row, kxv, mgh, kdc, rmy and rmn were each read
   (genealogies, parallel accounts, quotations and refrains) and allowed.
7. **pan (Punjabi IRV), held: a verse pasted into another.** JOS 21:27 contains all of DEU 4:43.
8. **asm (Assamese IRV), held: verses copied into their neighbours.** JER 23:39 ends with the words of 23:40; JER 22:29,
   1KI 8:60 and EZK 16:62 likewise carry words of the neighbouring verse.
9. **tsn (Setswana New Testament), held: verses copied.** MAT 23:38 has the words of 23:39, and LUK 23:49 those of 22:49.
10. **srp1865 (Serbian), held: verses doubled and out of step.** NUM 13:1 repeats 12:16, 30:1 repeats 29:40 and 1SA 24:1
    repeats 23:29; JOB 38:39-41 repeats 39:1-3 in wording unlike the rest of the translation; 17 chapters are numbered
    differently.
11. **hre (Hre), held.** Scripture references are typed inside verses (e.g. ROM 8:37), and verses are given only as "-"
    (LEV 24:11, ACT 15:34).
12. **dwr, gmv, gof, mfx, oyd, jnj (Dawro, Gamo, Gofa, Melo, Oyda, Yemsa), held: private-use characters** left in the
    plain text (U+E230, U+E2F8, U+E318 and others), which most fonts show as empty boxes.
13. **uig (Uyghur), held.** PSA 96:12 carries 96:13 behind a typed "13", PSA 77:2 is empty, and acrostic letter labels
    are typed inside verses.
14. **beo (Beami), held.** 201 verses are given only as "-", and verse numbers are typed into others (screened only).
15. **bsw (Baiso), held: fonts.** The USFM has the private-use code points U+E2F9 and U+E2FB where eBible's plain text
    has the Ethiopic letters U+AB09 and U+AB0B (Ethiopic Extended-A; 22 and 97 times in the verses). The site uses the
    system's Ethiopic fonts, which may show those two letters as empty boxes. It can come back with a webfont.

## Underserved languages, wave 7 (16 texts shown, 11 held)

Found by the full compare, the leftover scans, the repeated-verse check, a comparison of neighbouring verses and a
search for typed numbers. "Left out" means Verses Across removes it. Everything else is published as the source has it.
No fluent reader has checked any of these. The Dawro, Gamo, Melo, Oyda and Yemsa texts here are the publisher's
Latin-script editions (wave 6 held the Ethiopic-script ones for private-use characters).

1. **lin (Lingala), mkw (Kituba).** The Old Testament uses Hebrew chapter and verse numbering; it is moved to the
   English (KJV) numbering, with psalm titles joined to verse 1.
2. **mkw, dwr (Dawro), gmv (Gamo).** The plain-text file types the speaker labels of the Song of Songs into verses (the
   book is read from the USFM).
3. **lin.** The plain-text file cuts off the ends of 25 verses; restored from the publisher's USFM.
4. **mkw.** "*" after glossary words (left out; the glossary is not in the download). Speaker labels typed into JER 3:22,
   6:11, 8:19 and 9:16 (left out).
5. **dwr.** Footnotes typed into 2CH 3:4, ISA 37:38, ISA 66:19 and HOS 1:6, and a cross-reference typed into the title
   of PSA 39 (left out).
6. **gmv.** The plain-text file loses the title of PSA 60 (restored from the USFM). JER 30:19 has "ilili1sa" (left as
   published).
7. **sur (Mwaghavul).** JAS 3:15 has "44" typed into a sentence (left out).
8. **Left as published:** oyd REV 14:3 "Attide144, 000" (a space missing); gqa (Ga'anda) 1CO 1:8 a backtick inside
   "Chinm`ǝn"; slashed alternatives in plj (Polci, e.g. PHP 4:18, COL 2:23), mgj (Abureni, HEB 13:5, 13:7), mfm (Marghi
   South, 2PE 2:22) and sur (JAS 2:5); quotation marks typed as "<<" and ">>" in plj, gyz (Geji) and sur; LUK 23:17 is
   not in the plj or dwr text, nor MAT 18:11 in rei (Reli).
9. **The repeated verses** in zaj, kfc, lin, mkw, dwr, gmv, mfx, oyd, jnj, plj, mfm, gyz, gqa, sur and rei were each
   read (genealogies, parallel accounts and laws, quotations and refrains) and allowed.
10. **gofl (Gofa), held: a verse copied over another.** NUM 15:29 repeats 15:28, in both the plain text and the USFM, so
    the words of 15:29 (one law for the native and the stranger) are missing.
11. **gux, guxg (two Gourmanchéma texts), held.** In gux MAT 23:16 also carries all of 23:17; in guxg LUK 2:1 carries the
    sentence of 2:2 and a sentence of MRK 12:41 is typed twice. Both have digits or stray marks typed into words.
12. **srponspc, srponstl (Open New Serbian, two editions), held.** 1CH 28:14 also carries words of 28:16, and ISA 36:13
    words of 36:14.
13. **pwr (Powari), gel (ut-Ma'in), wbq (Waddar), held: words of neighbouring verses.** pwr JHN 19:8 and LUK 21:2, and
    wbq ACT 17:19, carry words of the next verse; gel PHP 4:8 and 4:9 carry each other's words.
14. **cha (Chamorro), pon (Pohnpeian), held: no year.** The source states public domain but gives no year; pon also has
    "BEGIN MISSING SOURCE" inside 2CO 1:17.
15. **hrv (Croatian, Šarić), held.** The public-domain label of this edition is not confirmed; it also has "#" and "$"
    marks.
16. **dwr: a straight double quote inside words** (e.g. MAT 1:24 `gem"ishuwaappe`; 6,347 times in 5,175 verses). The
    publisher's USFM has the same character, and also writes single apostrophes and, a few times, two apostrophes; some
    words appear both with the double quote and with two apostrophes. Our reading, not confirmed by a Dawro reader, is
    that it stands for a doubled apostrophe in the spelling. Left as published. Search splits words at it, as at an
    apostrophe, in the text and in the query alike; it is not a search operator.
17. **Credit lines.** The gqa and mgj copyright pages print "Translationand" without a space (shown as "Translation
    and"), and gqa prints the year as "2r025" (shown as 2025).

## Underserved languages, wave 8 (14 texts shown, 5 held)

Found by the full compare, the leftover scans, the repeated-verse check, a comparison with the KJV verse grid and each
file's `\id` lines. "Left out" means Verses Across removes it. Everything else is published as the source has it. No
fluent reader has checked any of these.

1. **six (Somau Garia).** The plain-text file types section headings into 1TH 4:1, 2TH 1:1 and 3:1, PHM 1, 1JO 1:1
   and 3:11, 2JO 1 and 3JO 1 (left out). 3JO 15 is shown with 3JO 14, as in English numbering (rup too).
2. **ulk (Meriam Mir).** The printer's line is typed onto the end of JHN 21:25 (left out).
3. **puu (Punu).** The plain-text file cuts off the ends of 11 verses; restored from the publisher's USFM. ACT 19:40
   holds 19:40-41 and is shown joined.
4. **nce (Yale).** Genesis has chapters 37 and 39 to 50 only (the source skips 38); the other chapters say so.
   MRK 6:6, LUK 9:43, ACT 8:1 and 9:19 are each divided in two by the source and shown together. The square brackets
   at MRK 2:14 are how eBible's plain text marks words the USFM tags as added by the translators (kept). The translation often expands a verse at length.
5. **jum (Jumjum).** MAT 17:21, 18:11 and 23:14 are not in the source.
6. **Left as published:** numbers in parentheses that explain number words or amounts in nce, puu and bvw (e.g. nce
   LUK 19:13, ACT 23:13); in glw (Glavda) the brackets around some passages
   open at the end of the verse before (e.g. MRK 7:15-16 and Mark 16); the bvw copyright line spells "Developecs"
   (kept in the credit).
7. **The repeated verses** flagged in these texts were each read against the KJV (genealogies, parallel accounts,
   quotations, and wording or formulas the Bible itself repeats) and allowed.
8. **tbx (Kapin), held: draft.** The `\id` lines of Mark, Luke and John say "draft"; cross-references are also typed
   into MAT 5:21, 5:27, 19:4, 19:5, 22:37 and 22:39.
9. **tap (Taabwa), held: draft.** The `\id` lines of Ezra, Nehemiah, Proverbs, Joel, Amos and Obadiah say "FIRST
    DRAFT"; the plain text also cuts off JOL 3:20.
10. **cdz (Koda, Bengali script), held.** About 70 scripture references are typed inside verses, many of them
    malformed or unclosed.
11. **tcn (Tichurong), held: words of neighbouring verses.** ACT 21:21 ends in the middle of a word and 21:22 begins
    with the rest of it; 21:20 already has the same sentence in other words, and what belongs in 21:22 appears to be
    missing.
12. **br (Breton, the Gospels of 1827), held: the label is not confirmed.** The file is in modern spelling (e.g.
    "reizhder", "C'hoazh"; the "zh" spelling dates from the 20th century), and the source's public-domain label gives no
    reason, so we cannot confirm that the respelling is public domain.

## Underserved languages, wave 9 (14 texts shown, 4 held)

Found by the full compare, the leftover scans, the repeated-verse check, a comparison with the KJV verse grid and each
file's `\id` lines. "Left out" means Verses Across removes it. Everything else is published as the source has it. No
fluent reader has checked any of these.

1. **wja (Waja).** A number is typed onto the start of MAT 1:1 ("21"), and a section heading, typed with "/s", onto the
   end of PHM 1:22 (both left out). 3JN 15 is shown with 3JN 14, as in English numbering.
2. **gdf (Guduf-Gava).** A number ("13") is typed onto the start of MRK 5:1 (left out).
3. **cfm (Falam).** The plain-text file types the headings of the two endings of Mark into 16:8 and 16:20 (left out;
   the publisher's "[" then opens its own verse). The shorter ending is shown as 16:21-22.
4. **wro (Worrorra).** MRK 12:43 holds 12:43-44 and is shown joined. The source divides LUK 23:56 in two (its 57),
   shown as one.
5. **bla (Blackfoot).** A Cyrillic "Ӑ" is typed for the Latin "Ă" in MAT 26:63 (corrected).
6. **mzq and pdo (Mori Atas, Padoe).** LUK 9:43 is divided into 43a and 43b by the source, shown as one verse.
7. **Left as published:** quotation marks typed as "<<" and ">>" in wja; in gdf the brackets around MRK 9:44, 9:46 and 9:48 do not all pair; abc (Ambala Ayta)
   has many verses joined and often expanded: the `\id` lines of its USFM files for Mark, Ephesians, Philippians, Titus
   and Philemon (line 1 of each, e.g. `\id EPH - Ayta Ambala Retelling Version`) call it a Retelling Version; its
   copyright page does not.
8. **The repeated verses** flagged in these texts were each read (genealogies, parallel accounts and wording or formulas
   the Bible itself repeats) and allowed.
9. **hru (Hruso), held: words of another verse.** LUK 21:9 ends with the words of 21:6, three times over.
10. **zbu (Bu), held: a sentence typed twice.** ACT 2:24 gives the same sentence twice over.
11. **arp (Arapaho), awk (Awabakal), held: no year and no reason.** Each licence page says "Public Domain" and gives
    neither a year of publication nor why the text is free.

## Underserved languages, wave 10 (12 texts shown, 6 held)

Found by the full compare, the leftover scans, the repeated-verse check, a comparison with the KJV verse grid and each
file's `\id` lines. "Left out" means Verses Across removes it. Everything else is published as the source has it. No
fluent reader has checked any of these.

1. **anh (Nend).** A footnote's closing marker, "|f*", is typed a second time into MRK 8:15 and 12:1 (left out).
2. **buj (Basa-Gurmana).** A verse number ("13") is typed into the middle of MAT 1:12 (left out; the words after it
   belong to 1:12 as in English).
3. **omb (Ambae, East).** A section heading is typed, after a "/", onto the end of 1SA 22:5 (left out), and a stray "/"
   sits inside 22:12 and 22:17 (left out). Invisible direction marks in a few verses are left as they are.
4. **dji (Djinang).** Some verses of Genesis are numbered differently in the source and are shown under the English
   numbers: its 5:30 as 5:30-31 and its 5:31 as 5:32; its 7:24 (the end of English 7:23) in the joined cell 7:21-23 and
   its 7:25 as 7:24; its 25:13 (which also holds the names of 25:14) as 25:13-14 and its 25:14 as 25:15. Several
   genealogies and other passages of Genesis are long joined verses, much shorter than in English (for example 5:6-20
   in a few sentences).
5. **bsw (Baiso, Latin script; eBible id bswl).** REV 12:18 is shown with 13:1. The Ethiopic-script edition (bswe) stays
   held (wave 6).
6. **pll, pub, bsw (Shwe Palaung, Purum, Baiso).** A "[" stands at the end of the verse before the one it opens
   (pll MRK 16:8 and 16:20, pub MRK 16:8, bsw MAT 17:20, 18:10, 23:13 and ACT 15:33): each is moved to the start of the
   verse it opens. Left as published: in pll and pub the shorter ending of Mark stands as 16:21-22 after the longer one,
   in the publisher's brackets.
7. **The repeated verses** flagged in these texts were each read (parallel accounts, refrains and wording or formulas the
   Bible itself repeats) and allowed. The very long verses flagged were read too: joined verses or fuller renderings.
8. **copcnt, copbhc (Coptic), held: no year and no reason.** Both pages say "Public Domain". copcnt names an internet
   forum as its source; copbhc is a 2006 standardized edition of Horner's text.
9. **nay (Narrinyeri), kky (Guugu Yimidhirr), held: no year and no reason** for the "Public Domain" label.
10. **thd (Kuuk Thayorre), afr (Afrikaans Freedom Bible), held: unfinished.** The pages say the translation "has not been
    completed or consultant checked" and "is a draft translation".
11. **buj (Basa-Gurmana), left as published:** quotation marks typed as "<<" and ">>" (for example in MAT 1:20 and
    1:23).

## Underserved languages, wave 11 (6 texts shown, 15 held)

Found by the full compare, the leftover scans, the repeated-verse check, a comparison with the KJV verse grid, a scan for
words mixing two scripts, each file's `\id` lines and front matter, and a check of the reading font's characters. "Left
out" means Verses Across removes it. Everything else is published as the source has it. No fluent reader has checked any
of these.

1. **cek (Eastern Khumi Chin; eBible id cekak).** A verse number is typed at the start of NUM 3:14 ("14") and of NUM
   11:1, 2KI 11:1, 2CH 14:1, JER 14:1, EZK 1:1 and 47:1 ("1") (left out).
2. **ceb (Cebuano; eBible id cebocb).** A "[" stands at the end of the verse before the one it opens, in 20 places
   (MAT 17:20, 18:10, 21:43, 23:13; MRK 7:15, 9:43, 9:45, 11:25, 15:27, 16:8; LUK 17:35, 22:42, 23:16, 23:33; JHN 5:3,
   7:52; ACT 8:36, 15:33, 28:28; ROM 16:23): each is moved to the start of the verse it opens. The plain-text file puts
   square brackets around the opening words of LUK 1:76, which the publisher's USFM marks as supplied (`\add`); the
   brackets are left out, as in the USFM. The plain-text file cuts off the ends of 68 verses (poetry lines, the
   openings of the letters, "Amen"); they are read whole from the USFM.
3. **gof (Gofa, Latin script; eBible id gofwftw).** A "[" stands at the end of ROM 16:23 and 1CO 1:15; each is moved to
   the verse it opens. Left as published: JHN 7:53 is given inside 8:1 (shown as 7:53-8:1); the figure 7 is used as a
   letter (the glottal stop) throughout.
4. **ceb, cek (Cebuano, Eastern Khumi Chin).** The plain-text file types the speaker labels of the Song
   of Songs (a heading, not Scripture) into the verses; that book is read from the publisher's USFM, which marks them
   apart.
5. **krh (Kurama).** Left as published: the marks ˂ (U+02C2), ˃ (U+02C3), ꞊ (U+A78A) and a raised plus written with the
   Canadian-syllabics character ᐩ (U+1429), used throughout at the start of words (599 times), and quotations typed as
   "<<" and ">>". The site's reading fonts lack these four characters; the Kurama text names fonts that have them
   (globals.css), so they don't show as empty boxes.
6. **Numbering moved to the English verse:** 3 John 15 to 14 (krh, hrv, gof, ceb, cek), Revelation 12:18 to 13:1
   (gof, ceb), and 2 Corinthians 13:12-13 to 13:12-14 (hrv, ceb: the source's 13:12 holds English 13:12-13 and its
   13:13 is English 13:14). Each was read against the KJV verse by verse.
7. **The repeated verses** flagged in these texts were each read (parallel accounts, quotations and wording the Bible
   itself repeats) and allowed. The very long verses flagged were read too: joined verses or fuller renderings.
8. **twi (Akuapem Twi), held: a verse copied.** LUK 11:42 also carries what 11:43 says, as in the Asante Twi held
    earlier.
9. **shr (Shi), held.** Editors' notes are typed as verses (GEN 44:35, "I did not find verse 35 here…"; 2CH 14:15-23,
    nine lines saying nothing is there; EZK 21:1a); HOS 8:8-14 and PSA 116:10-19 are missing; EZK 20:45-49 is given and
    then again as 21:1-5. It also numbers the Old Testament the Hebrew way and carries the deuterocanon.
10. **sandev (Sanskrit New Testament, Devanagari), held: a verse carries the next.** JHN 19:10 opens with a typed "१॰"
    and ends with a damaged copy of 19:11 ("ईश्वरेणादŸां…"); 19:11 follows whole. MAT 6:6 and 7:25 end with a Latin "l" for
    the danda "।".
11. **kos (Kosraean), held: licence not credible.** The page says public domain "because the copyright has expired",
    but the front matter says this edition was made from the NRSV, the Good News Bible, Biblia Hebraica Stuttgartensia
    (1977) and the UBS Greek New Testament (third corrected edition, 1983): too recent for an expired copyright.
12. **lit (Lithuanian, Believers' Heritage Translation), held: a draft.** Its front matter calls it a preliminary
    version, often corrected and awaiting thorough editing; it has selected verses of most books.
13. **ronbl (Romanian, Biblia Liberă), jpnm (Japanese Freedom Bible), thafb (Thai Freedom Bible), tdx (Tandroy
    Malagasy), held: drafts** by their own pages.
14. **srp1868 (Serbian, Daničić-Karadžić, Cyrillic), pon-pdn (Pohnpeian, old translation in the new alphabet), held: no
    year and no reason** for the "Public Domain" label (and pon-pdn's spelling is modernised).
15. **bbd (Bau), kld (Gamilaraay), held: not Bible text.** Both are story books; kld's "Public Domain" also gives no year
    or reason.
16. **jpn1965 (Japanese New Testament, 1965), held: status in the United States unclear.** Public domain in Japan by
    eBible.org's account (copyright expired on 31 December 2015, and a statement abandoning it is cited); nothing found
    settles its status elsewhere, as LICENSES.md already said when it was first left out.
17. **hltmcsb (Matu Chin Standard Bible), held: licence not traceable to a rights holder.** eBible.org's page says public
    domain outside Myanmar and CC BY-SA 4.0 inside it, but names no publisher, translator or year. Its foreword
    (FRT01) is by Global Bible Initiative, which supplied the translators' software; Global Bible Initiative's own site
    says nothing of this Bible or its licence. Also to fix if taken up: the USFM tags words with Strong's numbers
    (`|strong="H7892"`), which the importer's USFM reader would need to drop (the plain-text file is clean), and the
    deuterocanon (2 Esdras 7:35 has the verse numbers "[36}", "[37]"… typed into it) is unchecked.

## Door43, first batch (1 text shown, 5 held)

The first texts read from Door43 (git.door43.org) instead of eBible.org, by `scripts/door43.ts`: each from one release
tag's archive, whose zip names the commit it was made from (checked against the catalog by the importer and the import
check). Found by the full compare against the same archive (`scripts/check-ebible-import.mts`, which now reads Door43
archives and drops alignment markup), the leftover scan, the repeated-verse check, a scan for characters outside each
text's script, a comparison of verse lengths with the WEB chapter by chapter, and each repository's manifest,
LICENSE.md and release notes. "Left out" means Verses Across removes it. No fluent reader has checked any of these.

1. **rml (Baltic Romani, RusskaRoma Holy Bible; rm_ol/rml_rbs, tag v11, commit
   c83365b5fa15fc9aa1ad5adf355ae06324540f0c).** An aligned Bible: every word is wrapped in `\zaln-s`/`\zaln-e` and `\w`
   markup with Strong's numbers and Greek or Hebrew lemmas, all left out. A Latin "C" in 2JN 1:7 ("Cаво́") and a Latin
   "c" in RUT 2:19 ("Манушэ́c") are made Cyrillic. Left as published: a space before the ";" ending EZR 8:19 and no
   space after the "–" before "дуйдэша́" (both so in the USFM: `\zaln-e\* ; ` and `–\zaln-s`); some Russian words (for
   example "Приве́тствуют", 3JN 1:15). The 11 books are whole (57 chapters, every verse). The dialect is the one its
   publisher calls Халадытка Рома ("Kaladytka Roma" in the README, "Khaladytka Roma" in the v11 release notes).
2. **Numbering moved to the English verse:** 3 John 15 to 14 (rml), read against the KJV.
3. **plt (Plateau Malagasy ULB; Door43-Catalog/plt_ulb, tag v7.2, commit 20cdd75b388e256fe4b018fc4f31c15fa87e2383),
   held: whole sentences stand in the neighbouring verse.** The English ULB it was made from (Door43-Catalog/en_ulb)
   keeps 2KI 10:25's "So they killed them with the edge of the sword… went into the inner room of the house of Baal" in
   10:25, where plt has them in 10:26; and LUK 8:52's "Do not weep; she is not dead but asleep" in 8:52, where plt has
   them in 8:53. Similar whole-sentence shifts are in GEN 35:28-29, 2CO 4:13-14, DEU 12:3-4, HEB 3:10-11, EZR 7:21-22
   and 1CH 2:48-49 (found by verse length; there may be more, e.g. 1CH 8:21-22, NUM 14:36-37, NUM 31:42-46). A verse
   carrying its neighbour's words is held. **A return would need** a full verse-by-verse compare against en_ulb (not
   only the verse-length scan), and every shifted pair joined in the versification map (as "2ki 10:25-26"). Also to
   apply then (prepared in import-ebible.ts and the held map in data/raw/held/): the source types "_" or "__" where the
   English ULB has a dash, 193 places (227 underscore characters; 1PE 3:20 "olona vitsy _ fanahy valo _ tamin'ny rano",
   "a few people—eight souls—were saved through water"), to show as "—"; verse numbers typed into PSA 11:1 and 23:1
   ("Davida. 1Yaveh") and 18:1 ("hoe: 1\""); "x=" inside a word in PSA 36:12 ("nolavoan'ix=zy"); a "^" in JER 32:16;
   two zero-width spaces (1JN 3:17, ACT 13:11). Psalm titles: 86 psalms write the title as a paragraph before verse 1,
   others inside verse 1; PSA 61, 70 and 76 number the title as verse 1 (verse 1 in slot 2, with verse 2 in 70 and 76;
   61's slot 3 holds verses 2-3), mapped to 61:1, 61:2-3, 70:1-2 and 76:1-2. Its own joins (1CH 6:78-79, PSA 68:12-13,
   DAN 4:28-29), 3 John 15 and Revelation 12:18 (to 14 and 13:1), and the 16 verses many manuscripts lack, left empty
   (MAT 17:21, 18:11, 23:14; MRK 7:16, 9:44, 9:46, 11:26, 15:28; LUK 17:36, 23:17; JHN 5:4; ACT 8:37, 15:34, 24:7,
   28:29; ROM 16:24), were already handled. Licence CC BY-SA 4.0 (LICENSE.md asks for the credit "Original work
   available at https://door43.org/."); credit Door43 World Missions Community.
4. **am (Amharic ULB; Door43-Catalog/am_ulb, tag v7.2, commit ed66a69a5a0ef5ae70a0962cfc1f351fd9b8a733), held: verses
   copied over others.** PSA 11:3 and 11:4 hold 11:1-2 again (11:3-4's own words are not in the file); EXO 32:17 opens
   with the end of 32:16, LEV 9:7 ends with all of 9:8 (after a typed "8"), and LUK 1:46 opens with all of 1:45 (then
   "46."). LEV 16 is garbled throughout: letters of the ወ-series are typed as Latin-1 signs (¨ ¬ ª « and a soft hyphen,
   as in "¨ደ" for "ወደ" and "መስªዕት" for "መስዋዕት"), the debris of a font conversion. To fix if taken up: also footnotes
   typed into JHN 7:53 and MAT 18:10; verse numbers typed at the start of 1CH 26:1, LUK 11:21, 11:32, 11:52, MAT 19:15
   and 25:38; stray "|", "`", "r", "l", "a" and full-width ？！）、 in single verses; a private-use quotation mark
   (U+F0B2) in MRK 7:37 and 15:2-4; "/" giving two alternative words in 2CH and MRK 10:34.
5. **bjn (Banjar; bahtraku/PB-Banjar-Edisi-Percobaan, tag v1.1, commit b788fc48b9d354a162739fab069da0df0929910d), held:
   not the language its name says.** Every verse of its 27 books is word for word the same as the same publisher's Kubu trial New
   Testament (bahtraku/PB-Kubu-Edisi-Percobaan, commit 57d0dbc3586ab0027778dcdd6b92e0b4fc7b4633); the text reads as a
   Malay variety of Sumatra ("Ake", "hopi"), not Banjar. Also a trial edition ("Edisi Percobaan") by its own title.
6. **set (Central Sentani, Nolobhu; bahtraku/PB-Sentani-Tengah-Nolobhu-Edisi-Percobaan, tag v0.1, commit
   204ab2d0f35f7af53d83f1bac155b0b333c53811), held: a pre-release.** Its only release is titled "Pre Test Release", and
   it is a trial edition by its own title; MRK 1:2 has a cross-reference ("Maleakhi 3:1") typed into the verse.
7. **rml, older repository (DevleskoDrom/rml_rhb, tag v3.2), not used.** Its manifest lists 67 books, but most are empty
   verse numbers (Genesis has words in 49 of 1,533 verses); only Ruth, 1 Timothy, Titus and 3 John are whole. The newer
   rm_ol/rml_rbs (above) is the same translation, from the same church, with eleven whole books.

## Vietnamese, Biblica's Open Vietnamese Contemporary Bible (1 text shown)

Found by the full compare with the publisher's USFM, the leftover scan, the repeated-verse check, a comparison with the
KJV verse grid, a scan for characters outside the Latin script, and each file's `\id` lines and copyright page. "Left
out" means Verses Across removes it. Everything else is published as the source has it. No fluent reader has checked it.

1. **vieovcb (Vietnamese, Thiên Ban Kinh Thánh Hiện Đại; Biblica's Open Vietnamese Contemporary Bible).** The
   plain-text file cuts off the ends of 8 verses (poetry lines in DEU 28:3-6 and 28:18, 2CH 6:41-42 and DAN 4:3); they
   are read whole from the USFM. It also types the speaker labels of the Song of Songs (a heading, not Scripture) into
   SNG 1:4, 5:1, 6:13 and 8:5; that book is read from the USFM, which marks them apart. Numbering moved to the English
   verse: 3 John 15 to 14 and Revelation 12:18 to 13:1, each read against the KJV. MRK 7:16, 9:44, 9:46, 11:26, LUK
   23:17 and JHN 5:4 are given only in footnotes (as found in some manuscripts) and ACT 8:37 and 28:29 not at all; they
   show as missing. The 17 repeated verses flagged were each read (parallel accounts, quotations, greetings and laws
   worded alike, as in Exodus 21:28-29 and Leviticus 11:26-27) and allowed; none runs into its neighbour. The four very
   long verses flagged (ROM 8:3, EPH 3:6, 2PE 1:19, JUD 1:25) are fuller renderings, published as they are. The numbers
   in the leftover scan (GEN 32:15, NUM 31:33-45, EZR 2:67 and others) are the translation's own figures. Every `\id`
   line names the 2015 edition; none calls it a draft.

## Shown as published, the pilot (11 texts shown, 7 held)

These texts are under CC BY-NC-ND 4.0, which allows no changes, so nothing below was fixed: every fault is listed and
left as published (docs/shown-as-published.md). Found by the full compare with the publisher's USFM (every book of all
11 identical, whitespace ignored), a spot check of 200 verses each, the leftover scan, the repeated-verse check (no runs
of repeats in any of them; every single repeat in a verse next to its neighbour was read) and a comparison with the KJV
verse grid. "Left out" means Verses Across leaves it out (footnotes, cross-references, headings); no words are. No
fluent reader has checked any of these.

1. **som, azb, cac, gubBl (Somali, Azerbaijani, Chuj, Guajajára).** The plain-text file types the speaker labels of
   the Song of Songs (a heading, not Scripture) into the verses; that book is read from the publisher's USFM, which marks
   them apart (left out, as headings are). No other source problems found. azb: eBible.org files this text under South
   Azerbaijani (azb), but it is written in the Latin alphabet of the Republic of Azerbaijan; shown under Azerbaijani (az).
2. **gubBl (Guajajára).** JHN 2:24 also carries the words of 2:25, after a typed "25", so they appear twice (left as
   published). The figures at the start of verses in Genesis 5, 11 and elsewhere are the translation's own numbers.
3. **hmo (Hiri Motu).** 1CO 13:13 is garbled after its first words: "Vadaeni, inai gau toi idia noho haniaa: bddm, bn
   iaaeang aoanranh aa oa aoa. onm ee ooaiguab aoa. ***** ⌞%???⌟" (left as published; the USFM has it too). Braces
   around words in NEH 11:4, 11:7, 11:10, 11:15, 11:19 and DAN 5:25-28 are the source's own marks.
4. **meu (Motu).** A "=" inside or before a word in 15 verses (GEN 16:13 "ha=eregumu", GEN 41:26 and 47:18 "l=agani",
   EXO 24:4, 26:25, 28:3, 40:23, DEU 13:17 and 15:5 at the start, 2SA 6:17, ISA 3:21-22, 28:22, ACT 17:5, REV 8:4); a
   figure 0 where the letter O seems meant at the start of DEU 30:15 and MRK 12:37; "*****" at the end of 29 verses of
   the Song of Songs (perhaps marking a change of speaker). All left as published.
5. **ksd (Kuanua).** A lone "*" in EXO 20:18, NUM 7:13, 7:89, ISA 38:12, MAT 19:27, MRK 10:40 and 1TI 6:9, and a "`" in
   1CO 3:10 ("pal`i"). Left as published.
6. **agr (Awajún).** ACT 13:2 opens with the figure "28", whose meaning is unclear (left as published).
7. **nchBl, nhwBl, gun (Central and Western Huasteca Nahuatl, Mbyá Guaraní).** No source problems found. The two
   Nahuatl texts divide Psalm 47:9 into two verses (shown together with 47:9). gun: eBible.org's download also holds
   Old Testament books (its files call it "Guaraní Mbyá Bible"), but the copyright page names only the "New Testament
   in Guaraní, Mbyá" (© 2004), so only the New Testament is shown until that is clear.
8. **Every one:** 3 John 15 (where the source has it) is shown with 14 and Revelation 12:18 with 13:1, as in English
   numbering; verses the source gives together are shown together. The source's own numbers are shown beside them.
9. **azb, gubBl, gun, agr (Azerbaijani, Guajajára, Mbyá Guaraní, Awajún): 2 Corinthians 13 (map corrected 2026-12-30).**
   2 Corinthians 13 ends at verse 13, as in many modern Bibles. In azb, gubBl and gun its 13:12 holds the KJV's
   13:12-13 (the kiss and the greeting of the saints) and its last verse the KJV's 13:14 (the grace): 13:12 is shown as
   13:12-13 and the last verse under 13:14, with their own numbers (gubBl's USFM numbers the grace "13-14", shown as
   "13–14"; azb's own footnote says the same). Before, the grace stood under 13:13 (13:13-14 in gubBl), because the
   maps came only from the USFM's joins. In agr, 13:12 is the kiss alone and 13:13 holds the greeting of the saints and
   the grace; it stood under 13:13 alone and is now shown as 13:13-14. Not a fault of the source. Read again in all 11
   at 2 Corinthians 13:11-14, 3 John 13-15 and Revelation 12:17-13:1: the rest give 2 Corinthians 13:12, 13 and 14
   apart, as the KJV does, except cac, which numbers the greeting of the saints and the grace "13-14" (shown as
   13:13-14). meu: its Revelation 12:17 ends with the dragon standing on the shore ("Bena kone ai e gini"), words the
   KJV counts in 13:1; left in 12:17, as published.
10. **Joined cells that give one verse's words.** Where a source numbers a verse most modern translations leave out
    (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26, 15:28, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34,
    24:7, 28:29, Romans 16:24) together with its neighbour but, by its words, gives only one of the two, the cell is
    shown as the source numbers it (its own numbers beside it) and is named here (docs/shown-as-published.md; wave 11's
    item 16 below). Every such cell in these texts was read by its words on 2026-12-31, against the text's own parallels
    (Mark 9:48 for the worm, Matthew 6:15 for Mark 11:26, Luke 19:10 for Matthew 18:11, Matthew 27:15 for Luke 23:17,
    Acts 15:40 for Silas, Romans 16:20 for the grace) and the KJV, without a fluent reader:
    - cac: Matthew 17:20-21 (nothing of prayer and fasting), 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46 (nothing
      of the worm), 11:25-26, 15:27-28, Luke 17:35-36 (the two women only), 23:16-17, John 5:3-4 (no angel), Acts
      8:36-37, 15:33-34 (no Silas) and 28:28-29 hold the first verse's words only; Romans 16:24-25 holds 16:25's (the
      start of the closing praise), with no grace.
    - agr: John 5:3-4 holds 5:3's words only (the sick lying there; no angel).
    - azb: Acts 24:7-8 holds 24:8's words only ("Onu istintaq etsən, ...", examining him), nothing of Lysias ("Lisiya",
      as in its 23:26); its footnote (left out) gives the longer reading.
    - gubBl: Mark 11:25-26 holds 11:25's words only (forgive, and the Father will forgive; not the "naheharaz kwaw" of
      its Matthew 6:15); Mark 15:28-29 holds 15:29's (those passing by mocking), nothing of the scripture fulfilled.
    The other texts number no such verse together with a neighbour.

**Held, not imported** (each is CC BY-NC-ND 4.0 and could be shown, but not yet without a change or a doubt):

- **bba, bqcsim (Baatonum, Boko; SIM)** and **kij (Kilivila).** The publisher prints some verses out of number order
  (ISA 38:21-22 after 38:6 in both SIM texts; ZEC 4:10b before 4:6 in Kilivila, with a note saying so; Baatonum also
  numbers part of ZEC 4:10 as "10b"). The reader shows verses
  in number order, which would rearrange them; whether that counts as a change under a no-changes licence is not
  settled, so they wait. Kilivila also types a speaker label ("Eliu") into JOB 32:6.
- **suzBl (Sunwar).** About 12,000 verses carry cross-references typed into the words ("… भजन संग्रह ३३:९; हिब्रू ११:३" in
  GEN 1:3), as published in the USFM too. They can't be taken out under this licence, and shown as they are they read
  as part of the text.
- **hui (Huli, with the Deuterocanon).** Its Sirach and Baruch number some chapters past the English grid (SIR 33, 35,
  36, 41; BAR 3), and Greek Esther, the Letter of Jeremiah and the Prayer of Azariah have no place in the catalog yet:
  it needs a reviewed verse map first.
- **kne (Kankanaey).** Its Old Testament is partial chapter by chapter (13,152 empty verse slots), with summaries in
  brackets ("(27:1-22)"); the plain-text file also drops words the USFM has at JER 27:1 and EZK 2:1.
- **qub (Huallaga Quechua).** The plain-text file drops words the publisher prints before verse 1 (PRO 7, ISA 29 "Tayta
  Dios niran:") and types the acrostic letter names (Álef, Bet…) into Psalms 25, 34, 111, 112 and 119 and the speaker
  labels into the Song of Songs; it needs those books read from the USFM, with the lines before verse 1 kept.

## Shown as published, wave 2 (15 texts shown, 1 held after import, more held at the screen)

These texts are under CC BY-NC-ND 4.0 or CC BY-ND 4.0, which allow no changes, so nothing below was fixed: every fault is
listed and left as published (docs/shown-as-published.md). Each is the only text in its language on eBible.org. Found by
the full compare with the publisher's USFM (every book of all 15 identical, whitespace ignored), a spot check of 200
verses each (200/200 in every one), the leftover scan, the repeated-verse check (no runs of repeats in any of them;
every single repeat was read: quotations, parallels, refrains and a short verse inside a longer one, and allowed), a
look at the longest verses against the KJV, and a comparison with the KJV verse grid. No "//" (USFM's optional line break, which the importer and the checker drop) stands in the verses of any of
them (only in front matter, headings and web addresses). Source files downloaded
2026-12-30; each copyright page read on eBible.org and again in the copr.htm inside the USFM download (the same text).
"Left out" means Verses Across leaves it out (footnotes, cross-references, headings); no words are. No fluent reader
has checked any of these.

1. **rug (Roviana).** The plain-text file types the speaker labels of the Song of Songs into the verses (1:4, 2:10, 5:1,
   6:13, 7:9, 8:5); that book is read from the publisher's USFM, which marks them apart (left out, as headings are).
   No other source problems found.
2. **lex (Luang).** The copyright page names "The New Testament, Genesis, Ruth, Esther, and Job", but the download has
   Jonah and no Job. Jonah is left out until that is clear (the reader shows a note in its place). Probably a slip on the
   page; worth asking the publisher.
3. **shpNTpo (Shipibo-Conibo).** A "*" stands before 847 words (MAT 1:16 "*Cristo", 1CO 12:28 "*profetaboribi"), in the
   USFM too: the publisher's mark for words explained in a glossary, which is not in eBible.org's download. Left as
   published.
4. **tgo (Sudest).** Some words in Amos are given as two alternatives with a slash (AMO 2:4 "kwanɨkwan/vatavatadɨ",
   2:6, 2:9, 3:4; 32 in all). Left as published. Zephaniah and Malachi are partial (89 empty verse slots in the
   plain-text file).
5. **udu (Uduk).** A "/" stands inside or at the end of many words, about 41,000 times (GEN 3:1 "tasha/", "dhalku/";
   "A/Arumgimis"), in the USFM too. It may be the letter for the glottal stop in the spelling the translation uses
   (not confirmed). Left as published and shown as the source has it. Exodus has chapters 1-20 only.
6. **tdt (Tetun Dili).** The USFM divides six verses in two (JHN 18:38a/b, 19:16a/b, ACT 8:1a/b, 9:19a/b, 1CO 3:9a/b,
   1TI 6:2a/b), each shown whole under its English number with both halves' numbers beside it ("38a, 38b"); MRK 6:5-6a
   and 6:6b are shown as 6:5 and 6:6, each with its own number. The copyright page names only "The New Testament in the Tetun Dili language of East Timor"; the download also has
   Genesis, Joshua, Ruth, Psalms, Proverbs, Joel and Jonah, which are left out until that is clear.
7. **cbuNT, empNTpo, bps (Candoshi-Shapra, Northern Emberá, Sarangani Blaan).** The copyright page names only the New
   Testament; the download also has Old Testament books (25, 17 and 6), left out until that is clear. cbuNT: its
   Deuteronomy 10 prints verses 10-11 before 6-9 (not shown here, as the Old Testament isn't).
8. **kyc, kew, lex (Kyaka Enga, West Kewa, Luang).** 2 Corinthians 13 ends at verse 13, as in many modern Bibles: 13:12
   holds the KJV's 13:12-13 and 13:13 the KJV's 13:14; shown on the English grid with their own numbers. Not a fault.
9. **caa (Chortí).** REV 12:17-18 is one verse (shown under 12:17, its number "17–18" beside it). cbuNT: 3JN 1:14-15
   is one verse (shown under 14, "14–15" beside it).
10. **kyc (Kyaka Enga).** "The Shorter Bible": 29 of its 38 Old Testament books are given only in selected chapters or
    verses, by design.
11. **Every one:** 3 John 15 (where the source has it) is shown with 14 and Revelation 12:18 with 13:1, as in English
    numbering; verses the source gives together are shown together. The source's own numbers are shown beside them.
12. **aguBl, kyg, bvr (Aguacateco, Keyagana, Burarra).** Nothing to report beyond the joined verses and numbering
    above: listed so that their /reuse pages point here like the others'.
13. **Joined cells that give one verse's words.** Where a source numbers a verse most modern translations leave out
    (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26, 15:28, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34,
    24:7, 28:29, Romans 16:24) together with its neighbour but, by its words, gives only one of the two, the cell is
    shown as the source numbers it (its own numbers beside it) and is named here (docs/shown-as-published.md; wave 11's
    item 16 below). Every such cell in these texts was read by its words on 2026-12-31, against the text's own parallels
    (Mark 9:48 for the worm, Matthew 6:15 for Mark 11:26, Luke 19:10 for Matthew 18:11, Matthew 27:15 for Luke 23:17,
    Acts 15:40 for Silas, Romans 16:20 for the grace) and the KJV, without a fluent reader:
    - bvr: Matthew 17:20-21, 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46 (nothing of the worm, "bonga" in its
      9:48), 11:25-26, 15:27-28, Luke 17:35-36 (the two women only), 23:16-17, Acts 8:36-37, 15:33-34, 24:6-7 (nothing
      of Lysias), 28:28-29 and Romans 16:23-24 (no grace) hold the first verse's words only; John 5:4-5 holds 5:5's (the
      man ill for "38" years), nothing of the angel.
    - cbuNT: Matthew 17:20-21, Mark 9:43-44, 9:45-46, 11:25-26, 15:27-28, Luke 17:35-36, John 5:3-4, Acts 24:6-7 and
      Romans 16:23-24 hold the first verse's words only (footnotes, left out, give several of the missing verses); Luke
      23:17-19 holds 23:18-19's (the crowd's cry for Barabbas, "Parápsaatssha tshitungangcha"), nothing of the release
      at the feast; Acts 8:37-38 holds 8:38's (into the water), its footnote giving 8:37. Its Acts 15:32-34 is a real
      join: it ends with Silas staying in Antioch ("Itaru, Silas anshuri Ántiyukash taarangiya."). Its Acts 28:28-29
      holds 28:28 and ends "Táyaru, kasaranganaya.", which may be a going away but not the Jews' reasoning among
      themselves that its footnote (left out) gives: that can't be settled without a fluent reader.
    - empNTpo: Mark 9:43-44 and 9:45-46 hold 9:43's and 9:45's words only (its footnotes, left out, give its 9:48's
      words as what some Greek copies add).
    - shpNTpo: Mark 9:45-46 holds 9:45's words only (nothing of "mawáyosma xenabo" in its 9:48).
    - tgo: Acts 15:33-34 holds 15:33's words only (sent back to Jerusalem; no Silas, "Sailas" in its 15:40).
    - kyg: Acts 28:28-29 is a real join: after Paul's words its last sentence names the Jews ("Yu vayaꞌmogi") and what
      they did.
    - lex: Mark 9:43-44 is a real join: 9:44's words stand inside it in square brackets ("[maka ta'eni rwarum nana me
      oranni mak kden hande mana edonna nmati]", the words of its 9:48), as published.
    The other texts number no such verse together with a neighbour.

**Held after import:**

- **tod (Toma, the whole Bible, CC BY-NC-ND 4.0).** Its Old Testament is numbered as in French and Hebrew Bibles (Psalm
  titles as verse 1, Exodus 7:26-29, Leviticus 5:20-26, Malachi 3:19-24, and so on: 96 chapters run past the English
  grid). Every book is identical to the USFM once the Song of Songs is read from it (the plain-text file types its
  speaker labels in), but it needs a reviewed verse map before it can be lined up. Next wave.

**Held at the screen, not imported** (each the only text in its language, under an acceptable licence):

- **chk (Chuukese, CC BY-ND).** The plain-text file types section references into verses (GEN 2:4 "2.4-25", 2SA 19:8,
  MRK 6:6, LUK 9:43, ACT 9:19) and drops words the USFM has (PRO 10:1, ZEC 12:1).
- **kpg (Kapingamarangi, CC BY-ND).** The plain-text file types the speaker label "Elihu" into JOB 32:6 and loses the
  "[" before JHN 8:1 (and types the Song of Songs' speaker labels in).
- **mps (Dadibi, CC BY-ND).** The plain-text file types "(Dąi 9:1-34)" into 1CH 9:1 and drops the numbers "(6)" and
  "(19)" at PRO 23:1 and 24:1.
- **dop (Lukpa), zul (Zulu), pma (Paama), soq (Kanasi), yml (Iamalele).** The plain-text file drops words the USFM has:
  dop 2KI 25:1, 2CH 14:1, HOS 7:1; zul 2CH 15:1, ISA 5:1; pma GEN 8:15, EXO 21:12, 32:7, 40:17, 1SA 13:13, 2KI 2:7;
  soq 1CO 13:1; yml REV 17:5.
- **bus, bqp (Bokobaru, Busa; SIM).** The plain-text file drops the inscription lines at MAT 27:37, MRK 15:26, LUK 23:38,
  JHN 19:19, REV 17:5 and 19:16 (bqp also types the Song of Songs' speaker labels in).
- **cpy (South Ucayali Ashéninka).** Parallel passages are marked inside verses with typed references in braces (MRK 9:1
  "{Mt 16.28 …}"; 53 places, USFM too).
- **nuy (Nunggubuyu), bhl (Bimin).** References typed into verses: nuy MAT 2:15 "(Hosea 11:1)", MAT 4:10, 5:21 and more
  (54 places); bhl in Jonah 2 ("(Sim Fut 120:1)", 7 places).
- **gvn (Kuku-Yalanji).** Verses printed out of number order, with a summary in brackets (GEN 4: "\v 4 (4.25—5.26) …"
  after 4:9-16).
- **acuNT (Achuar-Shiwiar).** Its Old Testament is a summary ("Sumario del Antiguo Testamento").
- **cwe (Kwere).** The page gives two licences: the New Testament CC BY-SA, the Old Testament CC BY-NC-ND. The New
  Testament could come in as an open text instead; not done here.
- **Screened only: the plain-text file differs from the USFM** (words dropped or added; not read verse by verse): wsk,
  mpx, nlg, wbp, bnp, tuoNT, bbb, ssd, bjr, gvs, mkn, swp, aer, lcm, lid, tcs, wrs, xla.
- **Clean on the screen, left for the next wave** (every book identical to the USFM in a first pass): bgs, bmu, bzdNTpo,
  iou, ipi, ksr, tfrNTpo, mna. mna (Mbula) has summary paragraphs between passages in Exodus and 1 Peter, outside the
  verses (the plain text leaves them out).

## Shown as published, wave 3 (15 texts shown, more held at the screen)

These texts are under CC BY-NC-ND 4.0 or CC BY-ND 4.0, which allow no changes, so nothing below was fixed: every fault is
listed and left as published (docs/shown-as-published.md). Each is the only text in its language on eBible.org. Found by
a first screen (every book of the plain-text file against the USFM, before import), the full compare with the
publisher's USFM after import (every book of all 15 identical, whitespace ignored), a spot check of 200 verses each
(200/200 in every one), the leftover scan, the repeated-verse check (no runs of repeats in any of them; every single
repeat was read against the KJV references: quotations, parallels, refrains and a short verse inside a longer one, and
allowed), a look at the longest verses for a second rendering inside one verse (none found: the long ones are joined
verses, fuller wordings or repeated lists such as the tribes of Revelation 7), and a comparison with the KJV verse grid.
Source files downloaded 2026-12-30; each copyright page read on eBible.org and again in the copr.htm inside the USFM
download (the same text). "Left out" means Verses Across leaves it out (footnotes, cross-references, headings); no words
are. No fluent reader has checked any of these.

1. **bgs, bzdNTpo (Tagabawa, Bribri).** Exodus is given only up to 20:17 (Tagabawa) and 20:21 (Bribri), the rest of
   chapter 20 and chapters 21-40 are not in the download ("Shorter Old Testament"). bzdNTpo: the "[" that opens Mark 16:9-20
   stands at the end of 16:8; MAT 17:21 is an empty slot, as in many modern Bibles. Both write many numbers twice, in
   words and in figures in brackets ("(930)"); that is the translation's own style.
2. **iou, mna, xsi (Tuma-Irumu, Mbula, Sio).** A "[" that opens the bracketed words of the next verse stands at the end
   of the verse before, as the USFM has it (`… [\v 14 …]`): iou LUK 17:35, MAT 23:13, MRK 9:43, 9:45, 11:25, 15:27,
   16:8; mna ACT 8:35, 15:33, 28:28, LUK 17:34, 23:16, MAT 17:20, MRK 11:24, ROM 16:23; xsi ACT 8:36, 15:33, 28:28,
   JHN 5:3, LUK 24:11, MAT 17:20, 18:10, 21:43, MRK 7:15, 9:43, 9:45, 11:25, 15:27, 16:8. Left as published (moving a
   bracket would be a change).
3. **mna (Mbula).** Exodus 25-31 and 35-39 are given only as summary paragraphs (`\pi1`, no verse numbers) between
   chapters 24, 32-34 and 40, which are given verse by verse. The summaries are not verses and the plain-text file leaves
   them out; they are not shown, and those chapters show a note saying so. (Wave 2's screen also named 1 Peter: there
   the lines between passages are parallel-passage references, `\r`, left out as cross-references are.)
4. **ksr (Borong).** Name meanings are given in brackets inside 19 verses of Genesis ("(Dan = Gosiŋ nono sokonjeŋ.)" at
   GEN 30:6; also 2:23, 29:32-34 and others), in the USFM too: the translation's own explanations, shown as published.
5. **cbiNTpo (Chachi).** After MRK 16:8 the USFM has a line of dashes and a note in brackets, "[Kayu tinbu kiikatala
   griego palaachi manbiike' kayalanuya bersikulu 9-20bi putyuve.]" (apparently saying that some old Greek copies lack verses
   9-20; our reading, not confirmed), as ordinary paragraphs, not as a footnote; the plain-text file gives it as part of 16:8, and it is shown there,
   as published. 14 verses are empty slots, as in many modern Bibles (MAT 17:21, 18:11, 23:14, MRK 7:16, 9:44, 9:46,
   11:26, 15:28, LUK 17:36, 23:17, ACT 8:37, 15:34, 28:29, ROM 16:24). The copyright page's title names "New Testament
   + Genesis and Exodus", but its second copyright line names only "The New Testament in Chachi"; we read the title as
   covering Genesis and Exodus (worth asking the publisher).
6. **tfrNTpo (Teribe).** As with Chachi: the copyright page's title names the "New Testament and Shorter Old
   Testament", its second copyright line only "The New Testament in Teribe"; Genesis, Ruth and Jonah are shown. Numbers
   in words and figures, as in Tagabawa and Bribri.
7. **wal (Wolaytta).** MRK 16:8 also holds what appears to be the "shorter ending" of Mark (the women report to Peter;
   Jesus sends out the message of eternal salvation; our reading of names and a few words), in the USFM too; verses 9-20 follow. Shown as published. "Portions": the books it
   lacks (Ruth, the Psalms, the Song of Songs, Zephaniah, Zechariah, Romans, Titus, Revelation) are not in the download.
8. **xsi (Sio).** JHN 7:53 has no verse in the USFM (the bracketed account starts at 8:1).
9. **kwf (Kwara'ae).** GEN 2:9 gives a word as two alternatives with a slash, "leꞋa/kwanga". Left as published.
10. **gum (Guambiano).** The copyright page names only the "New Testament in Guambiano"; the download also has Genesis,
    left out until that is clear. 3JN 1:14-15 and REV 12:17-18 are each one verse (shown under 14 and 12:17, with
    their own numbers beside them). The title eBible.org gives it, "Nacom Pejume Diwesi po diwesi pena jume diwesi xua
    Jesucristo yabara tinatsi", is the same as the title of its Cuiba text (ebible.org/cui/copr.htm), so it looks like a
    mislabel; shown under the copyright page's own description, "New Testament in Guambiano". Worth telling eBible.org.
11. **ksr, yut, kwf, bmu, bzdNTpo, tfrNTpo, cbiNTpo, ded (Borong, Yopno, Kwara'ae, Burum-Mindik, Bribri, Teribe,
    Chachi, Dedua).** 2 Corinthians 13 ends at verse 13, as in many modern Bibles: its 13:12 holds the KJV's 13:12-13
    (the kiss and the greeting of the saints) and its 13:13 the KJV's 13:14 (the grace). 13:12 is shown as 13:12-13 and
    13:13 under 13:14, with their own numbers; in the last five the USFM numbers the grace "13-14" (shown as "13–14").
    Read in all 15 texts (2 Corinthians 13:11-14): the other seven give 13:12, 13 and 14 apart, as the KJV does.
12. **Every one:** 3 John 15 (where the source has it) is shown with 14 and Revelation 12:18 with 13:1, as in English
    numbering; verses the source gives together are shown together. The source's own numbers are shown beside them.
13. **bmu, mmx, ded (Burum-Mindik, Madak, Dedua).** Nothing to report beyond the joined verses and numbering above (a
    "(1/10)" in HEB 7:2 and REV 11:13 is the translation's own): listed so that their /reuse pages point here like
    the others'.
14. **Joined cells that give one verse's words.** Where a source numbers a verse most modern translations leave out
    (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26, 15:28, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34,
    24:7, 28:29, Romans 16:24) together with its neighbour but, by its words, gives only one of the two, the cell is
    shown as the source numbers it (its own numbers beside it) and is named here (docs/shown-as-published.md; wave 11's
    item 16 below). Every such cell in these texts was read by its words on 2026-12-31, against the text's own parallels
    (Mark 9:48 for the worm, Matthew 6:15 for Mark 11:26, Luke 19:10 for Matthew 18:11, Matthew 27:15 for Luke 23:17,
    Acts 15:40 for Silas, Romans 16:20 for the grace) and the KJV, without a fluent reader:
    - bzdNTpo: Matthew 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46, 11:25-26, 15:27-28, Luke 17:35-36, 23:16-17,
      John 5:3-4, Acts 8:36-37, 15:33-34, 24:6-7, 28:28-29 and Romans 16:23-24 hold the first verse's words only;
      footnotes (left out) give several of the missing verses.
    - tfrNTpo: Matthew 17:20-21, 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46, 11:25-26, 15:27-28, Luke 17:35-36,
      23:16-17, John 5:3-4, Acts 8:36-37, 15:33-34, 28:28-29 and Romans 16:23-24 hold the first verse's words only, and
      Acts 24:6-8 holds 24:6 and the end of 24:8 (examining him), nothing of Lysias; a footnote (left out) at each gives
      the missing words.
    - yut: Matthew 17:20-21, 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46 (nothing of "namat" in its 9:48),
      11:25-26, Luke 17:35-36, 23:16-17, John 5:3-4, Acts 8:36-37, 15:33-34, 24:6-7, 28:28-29 and Romans 16:23-24 hold
      the first verse's words only.
    - kwf: Matthew 17:20-21, 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46 (nothing of the worms, "ngwangwa", of
      its 9:48), 11:25-26, 15:27-28, Luke 17:35-36, John 5:3-4, Acts 8:36-37, 15:33-34, 24:6-7, 28:28-29 and Romans
      16:23-24 hold the first verse's words only; footnotes (left out) give several of the missing verses.
    - iou: Matthew 17:20-21, 18:10-11, Luke 23:16-17, Acts 8:36-37, 15:33-34 and 28:28-29 hold the first verse's words
      only; Acts 24:6-8 holds 24:6 and the end of 24:8, nothing of Lysias.
    - cbiNTpo: John 5:3-4 holds 5:3's words only, and Acts 24:6-8 holds 24:6 and the end of 24:8, nothing of Lysias; its
      footnotes (left out) give the missing words.
    - mna: Mark 7:15-16, 9:43-44, 9:45-46 (nothing of "motmooto" in its 9:48) and 15:27-28 hold the first verse's words
      only.
    - bgs: Mark 9:43-44 and 9:45-46 hold the first verse's words only (nothing of the worms, "ulád", of its 9:48).
    - xsi: Matthew 23:13-14 and Romans 16:23-24 hold the first verse's words only; Luke 17:36-37 holds 17:37's (the
      disciples asking where), nothing of the two in the field, and Luke 23:17-18 holds 23:18's (the crowd's cry for
      Barabbas), nothing of the release at the feast.
    - wal: Mark 9:43-44 and 9:45-46 are real joins: inside each comparison stand the worm that never dies and the fire
      never quenched ("guxunee mule haiqqennasaanne qassi mulekka to77enna" in 9:43-44; "guxunee", the worms of its Acts
      12:23 and Isaiah 66:24, "haiqqenna", not dying, as in its John 11:26). Its 9:47-48 gives them the same way, so it
      holds 9:48's words too.
    - ded: Mark 15:27-28 and John 5:3-4 are real joins: the scripture fulfilled ("mitikibiu oho ohoya", as in its Luke
      22:37) and God's angel ("Kebuac angero") stirring the water.
    The other texts number no such verse together with a neighbour.

**Held at the screen, not imported** (each the only text in its language, under an acceptable licence):

- **ipi (Ipili, CC BY-NC-ND).** Its Old Testament books open with a chapter range in a `\d` line before verse 1
  ("(Sapeta 1 - 4)" at EXO 1, "(Sapeta 5:1 - 15:21)" at EXO 5, "Sapeta 1-2" and "Sapeta 3-4" at JON 1 and 3, "Sapeta"
  = chapter), which the plain-text file types into verse 1; it also divides verses in two (MAT 1:6a/b, MRK 6:5-6a,
  LUK 9:43a/b, JHN 16:4a/b and others). Needs those verses read from the USFM without the range lines, and labels for
  the halves.
- **Screened only: the plain-text file differs from the USFM** (not read verse by verse): gnn, nop, yon, ntj, bch, wnc,
  kpr, pwg, nss, rai, ptu.
- **Clean on the screen, left for a later wave** (every book identical to the USFM in a first pass, each needing a
  little more than a plain import): jae (Yabem; portions of 57 books), pjt and kgf (Mark 16 runs to verse 22; kgf also
  carries alternate verse numbers), ntu (verses divided in two; braces around some words) and spp ("*" before glossary
  words in about 180 verses; Genesis 32 runs to verse 33).

## Shown as published, wave 4 (14 texts shown, more held)

These texts are under CC BY-NC-ND 4.0, which allows no changes, so nothing below was fixed: every fault is listed and
left as published (docs/shown-as-published.md). Each is the only text in its language on eBible.org. Found by a first
screen (every book of the plain-text file against the publisher's USFM, before import), the full compare after import
(every book of all 14 identical, whitespace ignored), a spot check of 200 verses each (200/200 in every one; and every
cell the map moves, joins or labels, 2,111 in all, holding exactly the USFM verses sent to it, as check-ebible-import now
checks for every one), the leftover scan, the
repeated-verse check (no runs of repeats in any of them; every single repeat was read: quotations, parallels, refrains
and a short verse inside a longer one, and allowed), a look at the longest verses against the KJV, a scan for footnote
words left outside the footnote marks, and a comparison with the KJV verse grid. Source files downloaded 2026-12-31 (pjt,
kgf, spp: 2026-12-30); each copyright page read on eBible.org and again in the copr.htm inside the USFM download (the
same text). "Left out" means Verses Across leaves it out (footnotes, cross-references, headings); no words are. No fluent
reader has checked any of these.

1. **pjt (Pitjantjatjara).** After Mark 16:9-20 the publisher gives the shorter ending of Mark as two more verses, printed
   with the numbers 9 and 10 (16:21-22 in its files); they are shown after 16:20, as rows of their own, with the printed
   numbers beside them. Not a fault. "$50,000" and the like in money amounts are the translation's own. Its Revelation
   12:17 ends with the dragon standing on the shore of the sea, words the KJV counts in 13:1; left in 12:17, as
   published.
2. **kgf (Kube).** Mark 16:21 and 16:22 each hold only the words "(Ménda hezac)"; a footnote at 16:21 (not shown, as
   footnotes aren't) gives what appears to be the shorter ending (our reading of the names Peter and Jesus). Shown after
   16:20 as rows of their own, numbered 21 and 22. The publisher prints numbers of its own (`\vp`, 56 label entries) in 29
   places, dividing verses or giving parts of them in another order: Luke 1:46 holds its 46a, 48a and 46b, Ephesians
   5:28-30 its 30, 29 and 28, Psalm 31:8 the words of 8 and then 7b. Each such group is shown as one cell spanning the
   English verses it touches (Luke 1:46-48, James 1:6-8, Ephesians 5:12-14, and pairs such as Psalm 31:7-8), the words
   in the files' order, with the printed numbers and the files' own numbers beside them ("46a, 48a, 46b, 47, 48b"), so no
   verse slot holds another verse's words. Mark 16 carries a note in the reader saying what its rows 21 and 22 are, as
   Pitjantjatjara's Mark 16 and Usarufa's 2 Corinthians 13 do. Psalm 102:19-22 is printed with the numbers 21, 22,
   21 and 19 (21 twice, no 20): shown as printed.
3. **spp (Supyire Sénoufo).** The copyright page names only the New Testament ("New Testament in Senoufo, Supyire"); the
   download also has Genesis and Ruth, left out until that is clear (Genesis also marks glossary words with "*" and runs
   chapter 32 to verse 33). In 20 places a "[" that opens the next verse's bracketed words stands at the end of the verse
   before (ACT 8:36, 15:33, 28:28, JHN 7:52, LUK 17:35, 22:42, 23:16, MAT 12:46, 16:1, 17:20, 18:10, 21:43, 23:13, MRK
   7:15, 9:43, 9:45, 11:25, 15:27, 16:8, ROM 16:23). Left as published.
4. **mbs (Sarangani Manobo).** The same "[" at the end of the verse before, in 16 places (ACT 8:36, 15:33, 28:28, JHN
   7:52, LUK 17:35, 22:42, 23:16, MAT 17:20, 18:10, 21:43, 23:13, MRK 7:15, 11:25, 15:27, 16:8, ROM 16:23). The copyright
   page names only the New Testament; Genesis, in the download, is left out.
5. **usa (Usarufa).** 2 Corinthians 13:14 is "missing? kemá Póroma Tímotigarare": the English word "missing?" (an
   editor's query, it seems) stands in the verse, in the USFM too. Left as published; it is shown as a row of its own
   after 13:14 (see 11 below). A "*" stands in place of a letter or inside a word in 10 verses (ACT 21:13, 21:16, 21:31,
   JAS 2:23-26, 3:2, LUK 18:22, MAT 26:64 "mi***"), and a "/" inside a word in LUK 22:48 and MAT 18:30 (REV 11:11 "3 1/2"
   is a fraction). Its 1 Timothy 3:17 holds the last lines of the hymn of 3:16 and is shown with 3:16 ("16–17").
6. **wim (Wik-Mungkan).** A "/" stands inside 157 verses of Genesis and Ruth (276 in all, as GEN 1:3 "… nganthana park. /
   Nil anan …"), apparently where one verse ends inside the verses the translation gives together (Genesis 1:3-4 is one
   verse); shown as published. Some passages of Genesis are not in the translation (GEN 1:5, 4:17-26, chapter 38 and others), and
   it gives many verses together (414 places).
7. **cbrNT, lbk, qvsNT, zarNT (Cashibo-Cacataibo, Central Bontok, San Martín Quechua, Rincón Zapotec).** The copyright
   page names only the New Testament; the download also has Genesis (cbrNT, lbk) or Psalms (qvsNT 27, zarNT all 150),
   left out until that is clear. cbrNT: Revelation 12:17-18 is one verse, shown under 12:17 with "17–18" beside it; its
   words are those of the KJV's 12:17 (its 13:1 begins with standing on the sand of the sea).
8. **conNTpo (Cofán).** The page's title names the New Testament and Genesis; its second copyright line names only "The
   New Testament in Cofán". We read the title as covering Genesis (as for Teribe and Chachi in wave 3).
9. **ata (Pele-Ata).** Its 2 Corinthians 13:12 holds the kiss and the greeting of the saints, and the verse it numbers
   13:13-14 the grace: shown as 13:12-13 and under 13:14 ("13–14"). Revelation 12:17-18 is one verse, shown under 12:17
   ("17–18"), ending with the dragon standing on the shore. MRK 16:9-20, LUK 23:19 and REV 19:8's last words are in
   brackets, as published.
10. **emi, wos (Mussau-Emira, Hanga Hundi).** Nothing to report beyond the joined verses and numbering here: listed so
    that their /reuse pages point here like the others'. Numbers in figures in brackets after numbers in words ("(40+)")
    are the translation's own.
11. **spp, wim, usa (Supyire Sénoufo, Wik-Mungkan, Usarufa): 2 Corinthians 13.** 2 Corinthians 13 ends at verse 13 (in
    usa, at 13 with the note of 13:14 after it): its 13:12 holds the KJV's 13:12-13 (the kiss and the greeting of the
    saints) and its 13:13 the KJV's 13:14 (the grace); shown as 13:12-13 and under 13:14, with their own numbers. Read in
    all 14 texts (2 Corinthians 13:11-14): pjt, kgf, emi, wos, cbrNT, lbk, mbs, qvsNT, zarNT and conNTpo give 13:12, 13
    and 14 apart, as the KJV does; ata is under 9 above.
12. **Every one: 3 John and Revelation 12-13, read in all 14.** 3 John 15 (where the source has it: all but wos and lbk,
    whose 3 John 14 holds the peace and the greetings) is shown with 14, as in English numbering; Revelation 12:18 (all
    but pjt, ata, cbrNT and zarNT), the dragon standing on the shore, is shown with 13:1, as the KJV counts it; pjt ends
    12:17 with those words (1 above), ata and cbrNT join 12:17-18 (7 and 9 above), and zarNT has no 12:18 (its 13:1 opens
    with standing on the sand of the sea). Verses the source gives together are shown together, with the source's own
    numbers beside them.
13. **Joined cells that give one verse's words.** Where a source numbers a verse most modern translations leave out
    (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26, 15:28, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34,
    24:7, 28:29, Romans 16:24) together with its neighbour but, by its words, gives only one of the two, the cell is
    shown as the source numbers it (its own numbers beside it) and is named here (docs/shown-as-published.md; wave 11's
    item 16 below). Every such cell in these texts was read by its words on 2026-12-31, against the text's own parallels
    (Mark 9:48 for the worm, Matthew 6:15 for Mark 11:26, Luke 19:10 for Matthew 18:11, Matthew 27:15 for Luke 23:17,
    Acts 15:40 for Silas, Romans 16:20 for the grace) and the KJV, without a fluent reader:
    - pjt: Matthew 17:20-21, 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46, 11:25-26, 15:27-28, Luke 17:35-36, John
      5:3-4, Acts 8:36-37, 15:33-34, 28:28-29 and Romans 16:23-24 hold the first verse's words only; Luke 23:17-18 holds
      23:18's (the crowd's cry for Barabbas, "Paṟapatjanya walatjura"), and Acts 24:6-8 holds 24:6 and the end of 24:8,
      nothing of Lysias. A footnote (left out) at each gives the missing words.
    - emi: Matthew 17:20-21, 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46, 11:25-26, 15:27-28, Luke 17:35-36,
      23:16-17, John 5:3-4, Acts 8:36-37, 15:33-34, 24:6-7, 28:28-29 and Romans 16:23-24 hold the first verse's words
      only; a footnote (left out) at each gives the missing words.
    - ata: Matthew 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46 (nothing of "polikokasiꞌa" in its 9:48), 11:25-26, 15:27-28,
      Luke 17:35-36, 23:16-17 and John 5:3-4 hold the first verse's words only.
    - wos: Matthew 17:20-21, 18:10-11, Mark 7:15-16, 9:43-44, 9:45-46, Acts 8:36-37 and Romans 16:23-24 hold the first
      verse's words only.
    - mbs, qvsNT: Mark 9:43-44 and 9:45-46 hold 9:43's and 9:45's words only (nothing of "sapat" or "kurukuna" in their
      9:48).
    - usa: Mark 9:45-46 holds 9:45's words only. Its Matthew 18:10-14 is a real join: between the angels and the sheep
      it gives the Son of Man come to save the lost ("Waayúkagon-Araakoma ... yauwéqma yiwiránéna", as its Luke 19:10).
    The other texts number no such verse together with a neighbour.

**Held after import:**

- **jae (Yabem, CC BY-NC-ND 4.0).** Every book matched the USFM, but in about 90 verses the footnote marks are broken:
  footnote words stand in the verse, outside `\f ... \f*` (GEN 6:22, 7:24, 14:12, EZK 33:33, MAT 16:28, REV 5:14 and many
  Psalms, whose closing verses carry the next psalm's title note), and REV 5:14 ends with an OCR-garbled copy of a
  footnote ("… Kat kwl to atalô tau Jam gebe pe ac taŋ papla …"). Shown as they are, they would read as Scripture, and
  they can't be taken out under this licence. GEN 14:12 also ends with a near-copy of 14:16. Worth telling the
  publisher.

**Held at the screen, not imported:**

- **ntu (Natügu, CC BY-ND).** References typed into verses in brackets (HEB 11:19 "[Nou 22:1-18]", and in the Psalms),
  as wave 2's Nunggubuyu and Bimin were held for; verses divided in two (LUK 9:43a/b, JHN 12:36a/b and five more) could
  be labelled, but the references can't be taken out.
- **ssx (Sembeleke).** Clean at the screen; left for the owner: its page credits the translation to one named person, and
  our catalog would have to name him as translator.
- **sps, tvk, aey, nas (Saposa, Southeast Ambrym, Amele, Naasioi).** References typed into verses in brackets ("(Aisaia
  7.14)" in Matthew; 180-320 places each). **mpp (Migabac)** too, and its files call its books a "1st draft".
- **tof (Gizrra).** References and chapter summaries typed into verses.
- **kde (Makonde).** Its page gives two licences (CC BY-NC-ND 3.0 for the New Testament text, CC BY-SA 4.0 above it).
- **Screened only: the plain-text file differs from the USFM** (words dropped; not read verse by verse): bco, kvg, yka,
  kqc, met, knf, byx, ubr, piu2006, myk, cbtNTpo, crxNTpo, djr.
- **Verses divided in two (`a`/`b`), not yet screened further:** aaz, hegNTpo, llg, nfa, txq, yvaNT (all six taken up in
  wave 5, below).

## Shown as published, wave 5 (15 texts shown, 2 held)

These texts are under CC BY-NC-ND 4.0 or CC BY-ND 4.0, which allow no changes, so nothing below was fixed: every fault
is listed and left as published (docs/shown-as-published.md). Each is the only text in its language on eBible.org. Found
by a first screen (every book of the plain-text file against the publisher's USFM, before import, for 110 candidates),
the full compare after import (every book of all 15 identical, whitespace ignored), a spot check of 200 verses each
(200/200 in every one; and every cell the map moves, joins or labels, 1,792 in all, holding exactly the USFM verses sent
to it), the leftover scan, a scan of every verse for unusual marks and unbalanced brackets, a count of footnote and
cross-reference marks (every `\f` and `\x` closed in all 15), the repeated-verse check (no runs of repeats in any of
them; every single repeat was read: parallels, quotations, refrains and retellings, and allowed) and a comparison with
the KJV verse grid. Source files downloaded 2026-12-31; each copyright page read on eBible.org and again in the copr.htm inside the USFM download (the same text). "Left
out" means Verses Across leaves it out (footnotes, cross-references, headings); no words are. No fluent reader has
checked any of these.

1. **aaz, hegNTpo, llg, nfa, txq (Amarasi, Helong, Lole, Dhao, Tii; Unit Bahasa dan Budaya, Kupang): verses divided
   into parts.** The publisher numbers parts of verses with a and b in 12 places in each (15 in aaz): Genesis 2:4a/4b,
   29:14a/14b, 37:1-2a/2b, Mark 6:5-6a/6b, 12:37a/37b, Luke 9:43a/43b, John 18:38a/38b, 19:16a/16b, Acts 9:19a/19b,
   1 Corinthians 3:9a/9b, 1 Timothy 6:2a/2b and 2 Peter 3:15a/15b; aaz also Matthew 1:6a/6b-11, Acts 8:1a/1b-2 and
   28:10a/10b-11. Each group is shown as one cell spanning the English verses it touches (Genesis 2:4; Genesis 37:1-2;
   Matthew 1:6-11), the words in the files' order, with the printed numbers beside them ("4a, 4b", "1–2a, 2b",
   "6a, 6b–11"), so no verse slot holds another verse's words. eBible.org's plain-text file lists the parts under their
   own numbers ("GEN 2:4a"), and lists a range under its first number. Not a fault.
2. **The same five, and yvaNT: John 19:19** (the writing on the cross) is cut short in the plain-text file; txq's
   Revelation 17:5 and 19:16 and yvaNT's Revelation 17:5 (the writing on the woman's forehead, on the rider's robe) too.
   Read whole from the publisher's USFM, as for other Bibles here (VPL_CUTS_VERSES); no word changed.
3. **hegNTpo, llg, txq: Mark 16 left out.** After Mark 16:20 the publisher prints the shorter ending under a heading
   of its own, without a verse number, so in eBible.org's files it stands in verse 20; the heading holds the "[" that
   opens the shorter ending's brackets (in llg and txq the heading before 16:9 holds the "[" of verses 9-20 too).
   Headings are left out here, so shown in verse 20 the shorter ending would read as part of the verse and close with a
   "]" that has no "[", and a note on the chapter would not travel with the verse to compare, share, search or Ask AI.
   Splitting the verse would change the text, so the whole of Mark 16 is left out (an extract, no words changed), with
   a note in the reader that sends readers to the source to read it.
4. **aaz, hegNTpo: 2 Corinthians 13.** Its 13:12 holds the kiss and the greeting of the saints (the KJV's 13:12-13),
   and the verse it numbers 13:13-14 the grace: shown as 13:12-13 and under 13:14 ("13–14"). **llg, nfa, txq:** the
   chapter ends at 13: its 13:12 holds the KJV's 13:12-13 and its 13:13 the grace; shown as 13:12-13 and under 13:14,
   with their own numbers.
5. **yvaNT (Yawa).** The copyright page names the New Testament (2011) and the Psalms (2019). The Psalms number their
   verses the Hebrew way (a psalm's title is its verse 1: 62 psalms run past the KJV's count, 51, 52, 54 and 60 by two
   verses), so they are left out until a verse map for them has been reviewed; each Psalm chapter carries a note saying so.
   The New Testament divides six verses into a and b (Mark 6:6, Luke 9:43, John 16:4, Acts 9:19, 1 Timothy 6:2 and
   6:15), each shown as one cell, as in 1 above.
6. **ikwNT (Ikwere).** In 17 places a "[" that opens the next verse's bracketed words stands at the end of the verse
   before (ACT 8:36, 15:33, 28:28, JHN 7:52, LUK 17:35, 23:16, MAT 17:20, 18:10, 21:43, 23:13, MRK 7:15, 9:43, 9:45,
   11:25, 15:27, 16:8, ROM 16:23). Left as published.
7. **cleNT (Lealao Chinantec).** The title on eBible.org adds "; Salmos" (Psalms), but the download holds only the New
   Testament. Tone numbers (³, ⁴²) are written as superscript digits, the translation's own spelling.
8. **iws (Sepik Iwam).** John 7 ends at verse 52 (no verse 53); John 8:1-11 is there, in brackets. Acts 10:21-22 is one
   verse. Not faults.
9. **wmw (Mwani).** 17 verses most modern translations leave out are empty in the source (MAT 17:21, 18:11, 23:14, MRK
   7:16, 9:44, 9:46, 11:26, 15:28, LUK 17:36, 23:17, 24:12, JHN 5:4, ACT 8:37, 15:34, 24:7, 28:29, ROM 16:24) and are
   shown as gaps. John 7:53-8:11, John 9:38-39 and Mark 16:9-20 are in brackets, as published.
10. **huvNT (San Mateo del Mar Huave).** Revelation 12 ends at verse 17; its 13:1 opens with standing on the sand of the
    sea, the words the KJV gives in 13:1. The page's own second copyright line names the language "Ikoots (Huave)".
    "1/10" and "1/3" in five verses are fractions.
11. **ttcNT, nhiNT, iws (Tektiteko, Zacatlán Nahuatl, Sepik Iwam): brackets as published.** ttcNT marks words it supplies with "[ ]" (1,318 verses), nhiNT 198 verses (and 1 John
    5:7-8, Acts 9:5-6 and others across two verses), iws a few glosses in John 1. Numbers written in figures are the
    translations' own: in brackets after the number in words (aaz "(130)", and txq, yvaNT, att, nhiNT, iws, ttcNT), in
    figures alone (hegNTpo "23.000", llg), or in figures with the words in brackets (nfa "500 (lèmi ngasu)").
12. **att, ziw (Pamplona Atta, Zigua).** Nothing to report beyond the numbering here: listed so that their /reuse pages
    point here like the others'.
13. **Every one: 2 Corinthians 13, 3 John and Revelation 12-13, read in all 15.** 2 Corinthians 13:12-14 give the kiss,
    the greeting of the saints and the grace apart, as the KJV does, in yvaNT, att, cleNT, ikwNT, nhiNT, iws, ttcNT,
    huvNT, wmw and ziw (the five UBB texts are under 4 above). 3 John 15 (all 15), the peace and the greetings, is shown
    with 14, as in English numbering. Revelation 12:18 (all but huvNT, under 10), the dragon standing on the shore, is
    shown with 13:1, as the KJV counts it.
14. **Joined cells over verses most modern translations leave out: both verses' words.** Every cell where one of these
    texts numbers a verse most modern translations leave out (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26,
    15:28, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34, 24:7, 28:29, Romans 16:24) together with its neighbour was
    read by its words on 2026-12-31, against the text's own parallels (Luke 19:10 for Matthew 18:11, Matthew 27:15 for
    Luke 23:17) and the KJV, without a fluent reader. None gives only one verse's words (the rule for those is in
    docs/shown-as-published.md and wave 11's item 16 below); the joins found hold the words of all their verses:
    - aaz, hegNTpo, llg, nfa, txq: Matthew 18:11-13 and Luke 23:17-18 are real joins. Each gives the sheep of 18:12-13
      and then, in square brackets, the words of 18:11 (the Son of Man come to save the lost; aaz "[Au, Mansian
      Batuur-batuur reꞌ ia, ...]"), and the crowd's cry of 23:18 and then, in square brackets, the words of 23:17 (the
      governor releasing a prisoner at the Passover). A footnote (left out) at each says the bracketed words are not in
      the oldest Greek copies: shown as published, and a reader sees the brackets without their reason.
    The other texts number no such verse together with a neighbour.

**Held after import:**

- **nnq (Ngindo, CC BY-ND 4.0).** Every book matched the USFM, but 2 Corinthians 13:13 holds a second rendering of the
  grace of 13:14 ("Gwambone gwa Angwana bito ana Yesu Kilisto na mapalano ga Nnoongo...") where the greeting of the
  saints should be, so the greeting is missing. A verse in place of another, as other texts were held for. Worth telling
  the publisher.
- **vmyNT (Ayautla Mazatec, CC BY-NC-ND 4.0).** Every book matched the USFM, but "=" and "_" stand inside words in
  about 3,900 of its 7,957 verses ("Kui= xujunbi", "kꞌuin_ri"). They may be the orthography's own marks; we could not
  confirm it, and shown as they are they may read as faults. For a fluent reader or the publisher.

**Held at the screen, not imported:**

- **cya (Nopala Chatino).** Clean at the screen; its copyright information names one person as the holder (as
  Sembeleke in wave 4), so it is left for the owner.
- **cpaNT (Palantla Chinantec).** The copr.htm in its USFM download gives the copyright line but no licence text; not
  taken until the licence is read in full.
- **Screened only, the plain-text file differs from the USFM in at least one book:** tet (also verses in a and b, as
  aaz), aly, kue, pabNT, terNT, tptNT, blzNT (its files also call five books a draft), ninNT, aai, apuNT, gulNT, rro,
  yreNT, mva, pibNT, hrw, kfw, cafNT, qxnNT, bzh. **References typed into verses** (by the screen's count, not yet read):
  qveNT, kekNT, mca, mva.

## Shown as published, wave 6 (15 texts shown, 1 held after import, more held at the screen)

These texts are under CC BY-NC-ND 4.0 or CC BY-ND 4.0 (bvd), which allow no changes, so nothing below was fixed: every
fault is listed and left as published (docs/shown-as-published.md). Each is the only text in its language on eBible.org,
and each is the New Testament only. Found by a first screen (every book of the plain-text file against the publisher's
USFM, before import, for 90 candidates, with counts of verses divided into a and b, `\vp` numbers, references typed into
verses, unusual marks, unbalanced brackets, brackets in headings, words standing under a heading after a verse, open
footnote and cross-reference marks, and books the copyright page doesn't name), the full compare after import (every
book of all 15 identical, whitespace ignored), a spot check of 200 verses each (200/200 in every one; and every cell the
map moves, joins or labels, 1,226 in all, holding exactly the USFM verses sent to it), the leftover scan, a scan of
every verse for combining marks (for the reader's letter spacing), a look at the longest verses against the KJV
(explanatory renderings; no pasted text found), the repeated-verse check (no runs of repeats in any of them; every single
repeat was read: parallels, quotations, refrains and retellings, and allowed) and a comparison with the KJV verse grid.
None of the 15 has a verse divided into a and b, a `\vp` number, an unbalanced bracket, a heading holding a bracket, or
words standing under a heading after the last verse of Mark 16. Source files downloaded 2026-12-31; each copyright page
read on eBible.org and again in the copr.htm inside the USFM download (the same text). "Left out" means Verses Across
leaves it out (footnotes, cross-references, headings); no words are. No fluent reader has checked any of these.

1. **agm (Angaataha).** Mark 9:46 is empty in the source (as in most modern translations) and is shown as a gap. The
   copyright page credits the translation to the PNG Bible Translation Association; the copyright is Wycliffe's.
2. **amrNT, capNT (Amarakaeri, Chipaya): Revelation 12:17-18.** Each gives Revelation 12:17-18 as one verse, shown under
   12:17 with "17–18" beside it. amrNT's holds the words of the KJV's 12:17 (its 13:1 opens with John at the shore of
   the sea); capNT's ends with the dragon standing at the shore.
3. **boaNT (Bora).** 2 Corinthians 13 ends at verse 13, which holds the greeting of the saints and the grace (the
   KJV's 13:13-14): shown as 13:13-14 with its own number, 13. Revelation 12:17-18 is one verse, shown under 12:17
   ("17–18"), holding the words of the KJV's 12:17.
4. **bef (Benabena).** Its 2 Corinthians 13:12 holds the kiss and the greeting of the saints (the KJV's 13:12-13), and
   the verse it numbers 13:13-14 the grace: shown as 13:12-13 and under 13:14 ("13–14").
5. **bvd (Baeggu, CC BY-ND 4.0).** 2 Corinthians 13 ends at 13: its 13:12 holds the KJV's 13:12-13 and its 13:13 the
   grace; shown as 13:12-13 and under 13:14, with their own numbers. The copyright page credits the translation to
   SITAG; the copyright is Wycliffe's.
6. **aucNT (Waorani).** Revelation 12 ends at verse 17; its 13:1 opens with the dragon standing at the shore of the sea,
   the words the KJV gives in 13:1.
7. **cavNT (Cavineña).** 3 John ends at verse 14, which holds the peace and the greetings, and Revelation 12 at verse 17
   (its 13:1 opens with standing on the sand of the sea), as in the KJV. 2 Corinthians 13:14 ends with "Pablo" and 3
   John 14 with "Juan", the writers' names, as published. Numbers in figures ("12.000" in Revelation 7) are the
   translation's own.
8. **cgc (Kagayanen).** The title on its copyright page reads "Genesis daw bag-o na kasugtanan" (Genesis and the New
   Testament), but its download holds only the New Testament, which is what is shown.
9. **apr (Arop-Lokep).** The translation is in the Arop dialect, as its copyright page says.
10. **arlNT, atbNT, bkd, cbk, caxNT (Arabela, Zaiwa, Binukid, Chavacano, Chiquitano).** Nothing to report beyond the
    joined verses and numbering here: listed so that their /reuse pages point here like the others'.
11. **Every one: 2 Corinthians 13, 3 John and Revelation 12-13, read in all 15.** 2 Corinthians 13:12-14 give the kiss
    (or the greeting of one another), the greeting of the saints and the grace apart, as the KJV does, in agm, amrNT,
    apr, arlNT, atbNT, bkd, capNT, cbk, cgc, aucNT, caxNT and cavNT (boaNT, bef and bvd are under 3 to 5 above). 3 John
    15, the peace and the greetings, is shown with 14, as in English numbering, in all but cavNT (7 above). Revelation
    12:18, the dragon standing on the shore, is shown with 13:1, as the KJV counts it, in agm, apr, arlNT, atbNT, bef,
    bkd, bvd, cbk, cgc and caxNT; amrNT, capNT and boaNT join 12:17-18 (2 and 3 above); aucNT and cavNT have no 12:18 (6
    and 7 above). Verses the source gives together are shown together, with the source's own numbers beside them.
12. **Joined cells that give one verse's words.** Where a source numbers a verse most modern translations leave out
    (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26, 15:28, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34,
    24:7, 28:29, Romans 16:24) together with its neighbour but, by its words, gives only one of the two, the cell is
    shown as the source numbers it (its own numbers beside it) and is named here (docs/shown-as-published.md; wave 11's
    item 16 below). Every such cell in these texts was read by its words on 2026-12-31, against the text's own parallels
    (Mark 9:48 for the worm, Matthew 6:15 for Mark 11:26, Luke 19:10 for Matthew 18:11, Matthew 27:15 for Luke 23:17,
    Acts 15:40 for Silas, Romans 16:20 for the grace) and the KJV, without a fluent reader:
    - apr: Matthew 17:20-21, 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46 (nothing of "motomoto" in its 9:48),
      11:25-26, 15:27-28, Luke 17:35-36, 23:16-17, John 5:3-4, Acts 8:36-37, 15:33-34, 24:6-7 and 28:28-29 hold the
      first verse's words only; footnotes (left out) give the missing words at all but Mark 7:15-16, 9:43-44 and
      9:45-46, which have none.
    - bvd: Matthew 17:20-21, 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46 (nothing of the worms, "wawaa", of its
      9:48), 11:25-26, 15:27-28, Luke 17:35-36, John 5:3-4, Acts 8:36-37, 15:33-34, 24:6-7, 28:28-29 and Romans 16:23-24
      hold the first verse's words only; footnotes (left out) give the missing words at Matthew 17:20-21, 23:13-14, John
      5:3-4, Acts 8:36-37, 15:33-34, 24:6-7 and Romans 16:23-24, and the others have none.
    - arlNT: Mark 9:43-44 and 9:45-46 hold 9:43's and 9:45's words only: 9:43-44 ends its hand with the fire that never
      goes out ("Cuno mani quiquiojiniani, majaari mani maquesanu."), but not the worms its 9:47-48 gives ("majaari
      porohua cusonuunu").
    - bef: Mark 9:43-44 and 9:45-46 hold 9:43's and 9:45's words only (nothing of "enugufa" in its 9:48).
    - boaNT: Mark 9:43-44 and 9:45-46 can't be settled without a fluent reader: each ends with the same sentence
      ("Árónáa ihdyu tééwá pañe íjcyame tsá muhdú íjcyáityúne.", "tééwá" the fire of its 9:49), which ends its 9:47-48
      too, as the KJV repeats its refrain; whether it is the refrain or each verse's own fire can't be told.
    - amrNT: Mark 9:43-48 is one cell and a real join: one passage giving the hand, the foot and the eye together, and
      the punishment at its end.
    The other texts number no such verse together with a neighbour.

**Held after import:**

- **cabNT (Garifuna, CC BY-NC-ND 4.0).** Every book matched the USFM, but 1 Timothy 5:22 holds a copy of most of 5:19
  pasted inside its first word ("Míchigabádǘgabá gásu luágu líchugún lidúnrun ában fádiri ánjein úa jabeí biáma o ǘrüwa
  lun jíchugun fe luágu lidá ni ..."; 5:19 reads "Madǘgabá gásu luágu líchugún lidúnrun ..."), in the USFM too. Shown
  as it is, the verse would read as Scripture with another verse's words inside it, and it can't be mended under this
  licence. Worth telling the publisher.

**Held at the screen, not imported:**

- **abx (Inabaknon).** After Mark 16:20 the shorter ending stands under a heading without a verse number, opening
  "[(9) ...", so in eBible.org's files it would read as part of verse 20 (as wave 5's Helong, Lole and Tii); for a later
  wave, with Mark 16 left out, if wanted.
- **amf (Hamer-Banna).** Its files call 2 John and Revelation a draft.
- **akeNT (Akawaio).** Brackets in headings (not read further).
- **Screened only, the plain-text file differs from the USFM in at least one book:** aak, acfNT, agd, agg, agn, agt,
  aia, alpNT, ameNT, amk, aon, apnNT, arnNT, aso, auy, awb, bgt, bjk, bjp, bmh, bssNT, cjv.
- **References typed into verses** (by the screen's count, not yet read): aby, apz, atgNT, bki, bwd (and a few in
  anvNT, bjvNT, cniNT).
- **Unusual marks in many verses, not yet read** (glossary "*" and the like): bjz, boxNT, cmeNT, bdd, bkqNT, and tone
  numbers in cntNT.
- **Clean at the screen, not yet taken** (for a later wave; each still needs the full checks): aau, amm, amp, amuNT,
  aom, apb, atdNT, avt, azgNT, azzNT, baoNT, blw, bmrNT, bon, bpr, bsnNT, bzj, caoNT, cbcNT, cbsNT, cbv, ccoNT, chdNT,
  chfNT, chqNT, chzNTps, cjoNT, clu, cnlNT, cofNT, cotNT, cpbNT, cpcNT, cpuNT, crnNT.

## Shown as published, wave 7 (15 texts shown, 2 held after import)

These texts are under CC BY-NC-ND 4.0 or CC BY-ND 4.0 (apb), which allow no changes, so nothing below was fixed: every
fault is listed and left as published (docs/shown-as-published.md). Each is the only text in its language on eBible.org
(re-checked in eBible.org's translations list on 2026-12-31), and each is the New Testament only. They were taken from the
top of wave 6's "clean at the screen, not yet taken" list, skipping the two that failed. Found by the full compare after
import (every book of all 15 identical to the publisher's USFM, whitespace ignored), a spot check of 200 verses each
(200/200 in every one; and every cell the map moves, joins or labels, 1,111 in all, holding exactly the USFM verses sent
to it), the leftover scan, a scan of every verse for combining marks (for the reader's letter spacing), a look at the
longest verses against the KJV (fuller renderings of their own verse; no pasted text found), the repeated-verse check (no
runs of repeats in any of them; every single repeat was read: parallels, quotations, refrains and retellings, and
allowed) and a comparison with the KJV verse grid. None of the 15 has a verse divided into a and b, a `\vp` number, or
words standing under a heading after the last verse of Mark 16. Source files downloaded 2026-12-31; each copyright page
read on eBible.org and again in the copr.htm inside the USFM download (the same text). "Left out" means Verses Across
leaves it out (footnotes, cross-references, headings); no words are. No fluent reader has checked any of these.

1. **aau, amm, aom (Abau, Ama, Omie): 2 Corinthians 13.** Each gives the kiss (or the greeting of one another) and the
   greeting of the saints in 13:12 (the KJV's 13:12-13), and the grace in the verse it numbers 13:13-14: shown as
   13:12-13 and under 13:14 ("13–14"), with their own numbers. Ama's copyright page says the language "is also known as
   the Sawiyanu language" ("Language: Sawiyanu (Ama)"); it is listed as Ama, the name the page itself uses for it.
2. **amp, bpr (Alamblak, Koronadal Blaan): 2 Corinthians 13.** Each ends at 13: its 13:12 holds the KJV's 13:12-13 and
   its 13:13 the grace; shown as 13:12-13 and under 13:14, with their own numbers. Alamblak's copyright page names no
   translator, so its copyright holder, Wycliffe Bible Translators, Inc., is credited in that place, as for the earlier
   texts whose pages name none (bvr, xsi, wim, meu).
3. **aau (Abau).** Seven verses are empty in the source (Matthew 23:14, Mark 7:16, 15:28, Luke 17:36, 23:17, Acts 15:34,
   24:7) and four more are not numbered at all (Matthew 17:21, 18:11, Mark 11:26, Romans 16:24), as in most modern
   translations; all eleven are shown as gaps.
4. **apb (Sa'a, CC BY-ND 4.0).** Thirteen verses most modern translations leave out are not numbered (Matthew 17:21,
   18:11, Mark 7:16, 9:44, 9:46, 11:26, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34, 24:7, 28:29) and are shown as
   gaps. The copyright page credits the translation to SITAG; the copyright is Wycliffe's.
5. **atdNT, bpr (Ata Manobo, Koronadal Blaan): John 7:53.** Neither numbers 7:53: its words (everyone went home) open
   John 8:1, so the 7:53 cell is empty and no words are missing. atdNT's Mark 15:28 and Luke 17:36 are empty in the
   source and shown as gaps.
6. **bsnNT (Barasana-Eduria).** It joins 3 John 13-14, shown as one cell, and the words it numbers 3 John 15 (the peace
   and the greetings) follow as a row of their own with "15" beside them. Its Matthew 1:17 names the generations again
   (Abraham, Isaac, Jacob ... Salatiel, Zorobabel) as it counts them, the translation's own way of putting the verse; the
   repeated-verse check found 1:12's words inside it, and they belong there.
7. **amuNT, azgNT, azzNT (Guerrero Amuzgo, San Pedro Amuzgos Amuzgo, Highland Puebla Nahuatl).** Revelation 12 ends at
   verse 17, as in the KJV; each one's 13:1 opens at the shore of the sea.
8. **Closing lines in the last verse.** baoNT ends each book with "To biro to biijato." and the writer's name ("Mateo",
   "Pablo", "Juan"), bsnNT with "To cõro ñaja." (or "To cõrone ñaja."), aom 25 books with "Ahia minoꞌe." (2 Corinthians
   13:14, Philemon 25 and 3 John 15 among them), and bon's letters with "Cane ngii Paulo" and a closing line; atdNT's 2
   Corinthians 13:14 ends "Kanak no si Pablo." and its Galatians 6:18 "Kai ro ian taman. Kanak no si Pablo.". The
   source sets them after the last verse, and both its plain-text file and its USFM give them with that verse, so they
   are shown there, as published.
9. **avt (Au).** Its own short notes in brackets stand inside many verses: other words for the same thing ("(o
   neiyɨp)"), a sentence explaining a custom, and numbers in figures after the number words ("hiswiyen wik (12)", 259
   places). They are the translation's, not leftovers. A heading "Mepɨr keremem" stands with no text under it after
   Mark 16:20 and after 1 Timothy 6:21; headings are left out, so nothing of it is shown. Its brackets around Mark
   16:9-20 and John 8:1-11 are under 13 below.
10. **amp, aom, atdNT (Alamblak, Omie, Ata Manobo).** Numbers in figures ("40", "2 hours", "30 metre", "(666)" after
    the number in words) are the translations' own.
11. **amuNT, azgNT, baoNT, bon, bzj (Guerrero Amuzgo, San Pedro Amuzgos Amuzgo, Waimaha, Bine, Belize Kriol).** Nothing
    to report beyond the numbering here: listed so that their /reuse pages point here like the others'. baoNT's page
    calls its language Waimaha of Colombia, and also lists it under Brazil. bzj's brackets around Mark 16:9-20 and John
    7:53-8:11 are under 13 below.
12. **Every one: 2 Corinthians 13, 3 John and Revelation 12-13, read in all 15.** 2 Corinthians 13:12-14 give the kiss
    (or the greeting of one another), the greeting of the saints and the grace apart, as the KJV does, in amuNT, apb,
    atdNT, avt, azgNT, azzNT, baoNT, bon, bsnNT and bzj (aau, amm, aom, amp and bpr are under 1 and 2 above). 3 John 15,
    the peace and the greetings, is shown with 14, as in English numbering, in all but bsnNT (6 above). Revelation
    12:18, the dragon standing on the shore, is shown with 13:1, as the KJV counts it, in aau, amm, amp, aom, apb, atdNT,
    avt, baoNT, bon, bpr, bsnNT and bzj; amuNT, azgNT and azzNT have no 12:18 (7 above). Verses the source gives together
    are shown together, with the source's own numbers beside them.
13. **aau, amm, aom, avt, bzj: brackets around Mark 16:9-20 and John 7:53-8:11.** Each sets these two passages in square
    brackets, kept as published: "[" opens Mark 16:9 and "]" closes 16:20, and "[" opens John 8:1 (bzj: 7:53) and "]"
    closes 8:11. In aau each "[" stands at the end of the verse before (Mark 16:8, John 7:52), where its USFM has it. Only
    bzj explains them, in footnotes (at John 8:11, that the bracketed words are not in some of the earliest copies; at
    Mark 16:20, the same, quoting the shorter ending), and footnotes are left out; the others give no note. A reader sees
    the brackets without their reason.
14. **Joined cells that give one verse's words.** Where a source numbers a verse most modern translations leave out
    (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26, 15:28, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34,
    24:7, 28:29, Romans 16:24) together with its neighbour but, by its words, gives only one of the two, the cell is
    shown as the source numbers it (its own numbers beside it) and is named here (docs/shown-as-published.md; wave 11's
    item 16 below). Every such cell in these texts was read by its words on 2026-12-31, against the text's own parallels
    (Mark 9:48 for the worm, Matthew 6:15 for Mark 11:26, Luke 19:10 for Matthew 18:11, Matthew 27:15 for Luke 23:17,
    Acts 15:40 for Silas, Romans 16:20 for the grace) and the KJV, without a fluent reader:
    - amp: Matthew 17:20-21, 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46, 11:25-26, 15:27-28, Luke 23:16-17, John
      5:3-4 and Romans 16:23-24 hold the first verse's words only, and Acts 24:6-8 holds 24:6 and the end of 24:8,
      nothing of Lysias; footnotes (left out) give several of the missing verses. Its Acts 8:36-37 is a real join:
      Philip's answer and the eunuch's "Jisas Kraisr Bro Nkifrarhu Yon mifer."
    - aau: John 5:3-4 and Acts 8:36-37 hold the first verse's words only (its other such verses are empty or not
      numbered, 3 above); its Acts 28:28-29 is a real join, ending with the Jews ("Juda") among themselves after Paul's
      words.
    - apb: Romans 16:23-24 holds 16:23's words only (Gaius, Erastus and Quartus; no grace).
    - atdNT: Mark 9:43-44 and 9:45-46 hold 9:43's and 9:45's words only: 9:43-44 ends with the fire not put out ("Kono
      ogkaparongan ka sika hapuy dut imperno."), not the worms ("ias") of its 9:48; its footnote (left out) says verses
      44 and 46 are the same as 48.
    - baoNT: Matthew 17:20-21 holds 17:20's words only.
    - bsnNT: Mark 7:14-16 holds 7:14-15's words only. Its Acts 24:6-7 is a real join: Lysias ("surara ʉjʉ Lisias")
      taking him away and sending them to Felix.
    - bzj: John 5:3-4 is a real join: 5:4's words stand in square brackets after 5:3's ("[Dehn mi dehdeh di wayt fi wen
      di waata ster op. ...]"), its footnote (left out) saying they are not in the first copies.
    The other texts number no such verse together with a neighbour.

**Held after import:**

- **bmrNT (Muinane, CC BY-NC-ND 4.0).** Every book matched the USFM, but Acts 10:28 holds a copy of most of 10:25 pasted
  inside one of its words ("... judiomɨoobo siicuuornelio iijavɨ ɨɨfutuuhi. Jaaboco Cornelio idilluuboro iguiino
  memuɨɨvuubo miooboma ..."; 10:25 reads "Jaanaa Pedro Cornelio iijavɨ ɨɨfutuuhi. Jaaboco Cornelio idilluuboro iguiino
  memuɨɨvuubo Pedroco iimequi."), in the USFM too, as Garifuna's 1 Timothy 5:22 in wave 6. Shown as it is, the verse
  would read as Scripture with another verse's words inside it, and it can't be mended under this licence. Worth telling
  the publisher.
- **blw (Balangao, CC BY-NC-ND 4.0).** Every book matched the USFM, but its 3 John is a second copy of its 2 John (all 13
  verses the same, ending "Haén ah Juan."), in the USFM too, so the letter of 3 John is missing. Shown as it is, 3 John
  would read as Scripture it is not. It could come in later with 3 John left out, if wanted. Worth telling the
  publisher.

**Read, not yet taken:** caoNT (Chácobo) was imported and passed every check (its Revelation 12:17-18 is one verse,
holding the words of the KJV's 12:17); it is left for a later wave only to keep this one at fifteen.

**Clean at the screen, not yet taken** (for a later wave; each still needs the full checks): caoNT, cbcNT, cbsNT, cbv,
ccoNT, chdNT, chfNT, chqNT, chzNTps, cjoNT, clu, cnlNT, cofNT, cotNT, cpbNT, cpcNT, cpuNT, crnNT. To look at when they
come up: chzNTps's title names Psalms ("Salmos") but eBible.org lists it as the New Testament only; cnlNT's copyright
page names Bible League International in its New Testament line and Wycliffe above it; chqNT and cnlNT write tone with
superscript numbers ("Juu³").

## Shown as published, wave 8 (15 texts shown, 1 held after import)

These texts are under CC BY-NC-ND 4.0, which allows no changes, so nothing below was fixed: every fault is listed and
left as published (docs/shown-as-published.md). Each is the only text in its language on eBible.org (re-checked in
eBible.org's translations list on 2026-12-31), and each is the New Testament only. They were taken from wave 7's "clean
at the screen, not yet taken" list, Chácobo first, then from the top, skipping the one that failed (Kashinawa, held
below) and taking the next, Ajyíninka Apurucayali, in its place. Found by the full compare after import (every book of
all 15 identical to the publisher's USFM, whitespace ignored), a spot check of 200 verses each (200/200 in every one; and
every cell the map moves, joins or labels, 1,266 in all, holding exactly the USFM verses sent to it), the leftover scan,
a scan of every verse for combining marks (for the reader's letter spacing), a look at the longest verses against the
KJV (fuller renderings of their own verse; the longest stretch any of them shares with a nearby verse is a phrase or a
refrain, so no pasted text found), the repeated-verse check (no runs of repeats in any of them; every single repeat was
read: parallels, quotations, refrains and retellings, and allowed) and a comparison with the KJV verse grid (every KJV
verse has a cell in all 15). None of the 15 has a verse divided into a and b, a `\vp` or `\va` number, or words standing
under a heading after the last verse of Mark 16. Source files downloaded 2026-12-31; each copyright page read on
eBible.org and again in the copr.htm inside the USFM download (the same text). 2 Corinthians 13:11-14, 3 John 13-15 and
Revelation 12:17-13:1 were read by their words in all 15 before the maps were written; no fluent reader was available,
so they were read by their names, loanwords and the shape of each verse against the KJV's. "Left out" means Verses Across
leaves it out (footnotes, cross-references, headings); no words are. No fluent reader has checked any of these.

1. **clu (Caluyanun): 2 Corinthians 13.** It ends at 13: its 13:12 holds the showing of love to one another and the
   greeting of all the believers (the KJV's 13:12-13), and its 13:13 the grace; shown as 13:12-13 and under 13:14, with
   their own numbers.
2. **caoNT, cofNT, cotNT (Chácobo, Colorado, Caquinte): Revelation 12:17-18.** Each gives Revelation 12:17-18 as one
   verse, shown under 12:17 with "17–18" beside it. Each holds the war on the rest of her offspring and ends with those
   who keep God's word and hold to Jesus (both named), the words of the KJV's 12:17; each one's 13:1 opens with the
   writer standing at the sea (cotNT's "nocatiaca impanequiqui", as in the two Ashéninka texts under 3), then the beast.
3. **cpbNT, cpcNT (Ucayali-Yurúa Ashéninka, Ajyíninka Apurucayali): 3 John 14-15 and Revelation 12:17-18.** Each numbers
   the last verse of 3 John 14-15 (the visit, the peace and the greetings), shown under 14 with "14–15" beside it, and
   gives Revelation 12:17-18 as one verse, shown under 12:17 ("17–18"); each one's 13:1 opens with the writer standing at
   the sea's edge ("nokatziyapaaka inkaarecheraaki", "inkaarithapiyaaki"). These are the only verses either gives together. The two are close kin, as their languages are, but each is
   its own text, with its own spelling throughout.
4. **chfNT (Tabasco Chontal): Revelation 12:17.** Revelation 12 ends at verse 17, which ends with the dragon going to
   stand on the shore of the sea (the opening of the KJV's 13:1, 12:18 in other numberings), as the source numbers it;
   its 13:1 opens with the beast coming out of the sea.
5. **chqNT, chzNTps (Quiotepec Chinantec, Ozumacín Chinantec): Revelation 12.** Revelation 12 ends at verse 17, as in the
   KJV; each one's 13:1 opens at the shore of the sea. chqNT writes tone with superscript numbers ("Juu³"), the
   translation's own.
6. **chzNTps (Ozumacín Chinantec).** The title on its copyright page ("Hmooh hmëë he- ga-jmee Jesucristo; Salmos") and
   the page itself ("New Testament and Psalms") name the Psalms too, but eBible.org's download holds only the New
   Testament (its translations list counts no Old Testament books), which is what is shown, as for Kagayanen in wave 6.
   Luke 11:44 and Matthew 23:27 each end with a cross-reference in Spanish, "(Véase: Nu. 19:16)", typed into the verse,
   in the USFM too; shown as published.
7. **cnlNT (Lalana Chinantec).** Its copyright page names Wycliffe Bible Translators, Inc. at the top ("copyright © 2012
   Wycliffe Bible Translators, Inc.", "Translation by: Wycliffe Bible Translators, Inc.") and Bible League International
   in its copyright lines ("© 2012, Bible League International"); the credit gives both, as the page does. It writes tone
   with superscript numbers ("Júu²"), the translation's own.
8. **cbcNT, cbv, ccoNT, cjoNT (Carapana, Cacua, Comaltepec Chinantec, Ashéninka Pajonal): closing lines in the last
   verse.** cbcNT ends every book but Revelation with "Tocãrõã ñiña." (the Gospels) or "Tocãrõã
   niña atie queti yʉ cawoaturije." and the like; cbv each book with "Páant bóojeh tigaá wã naáwát." or the like, with the
   writer's name ("Pablo", "Juan") after most books from Acts on; ccoNT every book but Hebrews with a line naming the
   book and its writer ("Jo̱ lanab jí̱i̱ꞌ˜ féꞌˋ jiˋ quiáꞌˉ Judas."), in some with an "Amen" line ("Jo̱ lajo̱b nilíˋ.") set
   apart beside it; and cjoNT 13 of its 27 books with "Ari okaatzi." (without the full stop in 2 Corinthians 13:14 and
   Titus 3:15; 1 and 2 Thessalonians open their line "Ari okaatzi iroka ...") and all but Hebrews with "Naaka
   jankinatzirori:" or the like and the writer's name ("Paaworo", "Jowa"). The source sets them after the last verse, and
   both its plain-text file and its USFM give them with that verse, so they are shown there, as published, and each
   text's note says so. Several set a last verse's grace, greeting or "Amen" in a paragraph of its own (chdNT, chfNT, chqNT, chzNTps, clu, cnlNT, cofNT, cotNT, cbcNT's 1 Timothy and 1 Peter, cbv's 1 Timothy): those are
   the verse's own words.
9. **cbcNT (Carapana).** Sixteen verses hold the translation's own explanatory notes in parentheses, half of them opening "(Mai,
   ..." (John 1:42 "(Mai, Cefas pʉame, “Pedro” ĩgaro ĩña.)"); the one in 2 Corinthians 12:3 points to "versículos 2-4"
   (Spanish for verses 2-4). They are the translation's, not leftovers.
10. **clu (Caluyanun): brackets.** It sets in square brackets Mark 16:9-20 ("[" opens 16:9, "]" closes 16:20) and John
    7:53-8:11 ("[" opens 7:53, "]" closes 8:11), and also Matthew 6:13's doxology, 17:21, 18:11, a clause of 19:9, 21:44,
    23:14, Mark 11:26, 15:28, Luke 8:43's clause on the physicians, 17:36, 22:43-44, 23:17, Jesus' prayer in 23:34, 24:40,
    the end of John 5:3 and 5:4, Acts 8:37, 15:34, 24:6-8 (from the end of 24:6 to the start of 24:8), 28:29, Romans
    16:24 and a clause of Colossians 3:6, all kept as published. Where the brackets begin with a verse, the "[" often
    stands at the end of the verse before, where its USFM has it (Matthew 17:20, Luke 23:16 and the like). Its USFM has no footnotes,
    so nothing explains them: a reader sees the brackets without their reason. Its reader note says the brackets are
    the source's own and that it gives no note on them. Acts 10:12 has a saltillo letter "Ꞌ"
    between two words ("sapatꞋang"), in the USFM too; shown as published.
11. **cotNT (Caquinte): brackets.** John 5:3-4 (from the end of 5:3) and Luke 9:55-56 (Jesus' rebuke) stand in square
    brackets, kept as published; its footnote at Luke 9:56 explains them, and footnotes are left out. Its other brackets
    set off words inside a verse, also kept: some that most modern translations leave out (Matthew 19:16's "good", the
    end of Mark 6:11, John 8:10's "and saw none but the woman", Acts 18:21, 20:15, 1 Corinthians 6:20's "and in your
    spirit"), and some that name a speaker or a place (Acts 10:21, 13:35, 18:17, Hebrews 3:9, Revelation 16:15, 22:6). It
    has no brackets around Mark 16:9-20 or John 7:53-8:11, and neither have the other thirteen.
12. **chdNT (Highland Oaxaca Chontal).** Matthew 22:43 already asks, in its own words, the question of 22:45 ("if David
    calls him Lord ..."), and 22:45 asks it again: the translation's way of putting the passage (the repeated-verse check
    found them alike; they are worded differently). It gives Mark 9:44-46 and 9:47-48 as verses together. After Luke
    24:53 it sets "Amén. Toƚta'a li'ipa." in a paragraph of its own: the verse's own "Amen", as the KJV's Luke ends,
    not a closing line ("Amén." stands with "Toƚta'a ti'iƚa'." 18 times elsewhere, at the ends of books among them, and
    "Toƚta'a li'ipa" comes 13 more times inside the narrative); shown with that verse, as the source gives it.
13. **caoNT, cbv, cjoNT, cofNT, cotNT, cpbNT, cpcNT: numbers and notes of their own.** Numbers in figures ("144 mil" in
    cbv, "23.000" in cjoNT, "23,000" in cotNT, cpbNT, cpcNT and clu, "666" in chdNT) and explanations in parentheses (in
    cofNT about half open "(Aman ...", giving a word's meaning) are the translations' own. caoNT ends many verses with "Iquë."
    and cofNT with "Tsanqueri joe.", their own words.
14. **Every one: 2 Corinthians 13, 3 John and Revelation 12-13, read in all 15.** 2 Corinthians 13:12-14 give the
    greeting of one another (or the kiss), the greeting of the saints and the grace apart, as the KJV does, in caoNT,
    cbcNT, cbv, ccoNT, chdNT, chfNT, chqNT, chzNTps, cjoNT, cnlNT, cofNT, cotNT, cpbNT and cpcNT (clu is under 1 above).
    3 John 15, the peace and the greetings, is shown with 14, as in English numbering, in all but cpbNT and cpcNT (3
    above). Revelation 12:18, the dragon standing on the shore, is shown with 13:1, as the KJV counts it, in cbcNT, cbv,
    ccoNT, chdNT, cjoNT, clu and cnlNT; caoNT, cofNT, cotNT, cpbNT and cpcNT join 12:17-18 (2 and 3 above); chfNT holds
    it in 12:17 (4 above); chqNT and chzNTps have no 12:18 (5 above). Verses the source gives together are shown together,
    with the source's own numbers beside them.
15. **Joined cells that give one verse's words.** Where a source numbers a verse most modern translations leave out
    (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26, 15:28, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34,
    24:7, 28:29, Romans 16:24) together with its neighbour but, by its words, gives only one of the two, the cell is
    shown as the source numbers it (its own numbers beside it) and is named here (docs/shown-as-published.md; wave 11's
    item 16 below). Every such cell in these texts was read by its words on 2026-12-31, against the text's own parallels
    (Mark 9:48 for the worm, Matthew 6:15 for Mark 11:26, Luke 19:10 for Matthew 18:11, Matthew 27:15 for Luke 23:17,
    Acts 15:40 for Silas, Romans 16:20 for the grace) and the KJV, without a fluent reader:
    - caoNT: Matthew 17:20-21, Mark 11:25-26, Luke 17:35-36 (the two women only), John 5:3-4 and Acts 15:33-34 hold the
      first verse's words only.
    - chdNT: Mark 9:44-46 (12 above) holds 9:45's words (the foot), as its 9:43 holds the hand and its 9:47-48 the eye,
      each ending "xonca al c'a toyaicota": nothing of 9:44 or 9:46 of its own.
    - clu: Mark 7:14-16 holds 7:14-15's words only; Mark 9:43-44 and 9:45-46 hold 9:43's and 9:45's (9:43-44 ends "Doto
      ang kalayo indi gid mapatay.", the fire, not the "oolodon" of its 9:48).
    - cbv: Mark 9:43-44 and 9:45-46 are real joins: each holds the sentence "Caanná iigát dʉbcan, coyíwãbʉt wʉncannit ĩ
      jʉmbipna caá.", which its 9:47-48 holds too, "coyíwã" the worms that eat Herod in its Acts 12:23.
    - ccoNT: Acts 15:34-35 is a real join: Silas staying in Antioch with Paul and Barnabas ("Dsʉꞌ Silas có̱o̱ꞌ˜ Paaˉ
      có̱o̱ꞌ˜ Bernabé dobɨ caje̱rˊ fɨˊ Antioquía").
    - cofNT: Matthew 18:11-12 is a real join: inside the sheep it gives the saving of the lost ("se laribi jaca joyoe",
      the words its Luke 19:9-10 uses).
    The other texts number no such verse together with a neighbour.

**Held after import:**

- **cbsNT (Kashinawa, CC BY-NC-ND 4.0).** Every book matched the USFM and every other check passed, but Philippians 1:19
  gives, inside its own words, nearly all of 1:20 ("... tsuki en dakeamaki, jatun ea mekeawen taeadan. Jaskaken
  tsuabunda bedubi jawa jakidi dakeama natian en jiweawen inun en mawaxunxanaiwen Cristo kushipajaida ewen dasibibu en
  jatu uinmayukatsis ikaii."), and 1:20 then gives the same long sentence again (the repeated-verse check: 0.92), in the
  USFM too. It may be a reworking of the two verses left half done, or the translation's own way; shown as it is, the
  reader would meet one long sentence twice in a row as Scripture, and it can't be mended under this licence. Held until
  a fluent reader or the publisher can say. Worth telling the publisher.

**Read, not yet taken:** cpuNT (Pichis Ashéninka) and crnNT (El Nayar Cora) were imported and passed the automatic checks
(full compare, 200/200 spot checks, moved cells, no runs of repeats), but were not read through as these 15 were; left
for a later wave to keep this one at fifteen. To look at when they come up: cpuNT's copyright page cuts one of its
copyright lines short ("All rights rese") and names the translator without "Inc."; crnNT ends 2 Corinthians 13:14 with
"Antipuáꞌarecaꞌa." and 3 John 15 with "Ayee puꞌu xaa, nuꞌuri raꞌantipuáꞌajte.", and sets "Ayee puꞌu xaa.
Antipuáꞌarecaꞌa." apart after James 5:20 (possible closing lines). With these two, wave 6's "clean at the screen" list
is used up; the next wave needs a new screen of eBible.org candidates, done the way wave 6's was.

## Shown as published, wave 9 (15 texts shown, 1 held after reading, more held at the screen)

These texts are under CC BY-NC-ND 4.0 or CC BY-ND 4.0 (eri, far), which allow no changes, so nothing below was fixed:
every fault is listed and left as published (docs/shown-as-published.md). Each is the only text in its language on
eBible.org (in a fresh copy of eBible.org's translations list, 2026-12-31), in a language Verses Across didn't have, and
each is the New Testament only. Wave 6's list of texts clean at its screen was used up in wave 8, so this wave began with
a new screen, done the way wave 6's was: from the fresh list, every text under CC BY-NC-ND, CC BY-ND or NC that is the
only one in its language, in a language not on the site, the New Testament only and not called a draft, leaving out
every text an earlier wave names (held, screened or not yet taken), taken in id order from where wave 6's screen stopped
(after crnNT), with Pichis Ashéninka (cpuNT) and El Nayar Cora (crnNT) first and Western Arrarnta (are), which the
earlier screens passed over, added: 90 in all. The fifteen taken are the first, in that order, with no flag, or only a few that
proved on reading to be figures in brackets (dgz, fai, for) or a name ("Areópago" in ctaNT); Cubeo (cubNT), which sorts
before Usila Chinantec, was passed over because the English-word count flagged it 26 times, and only afterwards were
those words read as its own ("are", "be"), so it is listed clean for a later wave. The screen compared every book of eBible.org's plain-text file against
the publisher's USFM, before import, and counted or flagged verses divided into a and b, `\vp` and `\va` numbers,
references typed into verses, unusual marks, unbalanced square brackets, brackets in headings, words standing under a
heading after a verse, open footnote and cross-reference marks, books the copyright page doesn't name, and (new this
wave) English words inside verses, which found the typesetting leftover in El Nayar Cora below. Then, for the fifteen
taken: the full compare after import (every book of all 15 identical to the publisher's USFM, whitespace ignored), a spot
check of 200 verses each (200/200 in every one; and every cell the map moves, joins or labels, 890 in all, holding
exactly the USFM verses sent to it), the leftover scan (figures only), a scan of every verse for combining marks (for the
reader's letter spacing), a look at the longest verses against the KJV (fuller renderings of their own verse; the longest
stretch any of them shares with a nearby verse is a phrase or a sentence said again in the translation's own words, so no
pasted text found), the repeated-verse check (no runs of repeats in any of them; all 14 single repeats were read:
parallels, quotations, refrains and retellings, and allowed) and a comparison with the KJV verse grid (every KJV verse
has a cell in all 15). None of the 15 has a verse divided into a and b, a `\vp` or `\va` number, a square bracket, a
reference typed into a verse, an unnumbered shorter ending of Mark, or words standing under a heading after Mark 16:20.
Where a heading stands inside a verse (Luke 9:43, John 16:4, John 18:38, Acts 8:1 and the like, in most of them), the
heading is left out and the verse's words on both sides of it are shown together, as eBible.org's plain-text file has
them. Source files downloaded 2026-12-31; each copyright page read on eBible.org and again in the copr.htm inside the USFM
download (the same text). 2 Corinthians 13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were read by their words in all
15 before the maps were written; no fluent reader was available, so they were read by their names, loanwords and the
shape of each verse against the KJV's. "Left out" means Verses Across leaves it out (footnotes, cross-references,
headings); no words are. No fluent reader has checked any of these.

1. **dgz (Daga): 2 Corinthians 13.** Its 13:12 holds the greeting of one another and the greeting of God's people (the
   KJV's 13:12-13), and the verse it numbers 13:13-14 the grace: shown as 13:12-13 and under 13:14 ("13–14"), with their
   own numbers.
2. **eri, far, geb (Ogea, Fataleka, Kire): 2 Corinthians 13.** Each ends at 13: its 13:12 holds the greeting (with the
   kiss) and the greeting of God's people (the KJV's 13:12-13), and its 13:13 the grace; shown as 13:12-13 and under
   13:14, with their own numbers.
3. **cpuNT, fai (Pichis Ashéninka, Faiwol): 3 John 14-15 and Revelation 12:17-18.** Each numbers the last verse of 3 John
   14-15 (the visit, the peace and the greetings), shown under 14 with "14–15" beside it, and gives Revelation 12:17-18 as
   one verse, shown under 12:17 ("17–18"), holding the war on the rest of her offspring and those who keep God's word
   and hold to Jesus (both named), the words of the KJV's 12:17. cpuNT's 13:1 opens with the writer at the sea's edge
   ("nokatziyapaaka inkaarethapyaaki", as in wave 8's two Ashéninka texts); fai's opens "Kale mátuw ayo matam yol wok
   badang kal todsa", with the word its 12:17 uses for the dragon ("mátuw"), and then, by its words, the beast.
4. **eseNT, guiNT (Ese Ejja, Eastern Bolivian Guaraní): Revelation 12:17-18.** Each gives Revelation 12:17-18 as one verse,
   shown under 12:17 with "17–18" beside it, holding the war on the rest of her offspring and those who keep God's word
   and hold to Jesus. eseNT's ends "Jamaya eyaya, Huaniya banaje.", naming the writer (Huani, John), and its 13:1 opens
   "Majoya eya jjacahuibaquinaje bae aiꞌai sahuajo nequi." before the beast; guiNT's 13:1 opens "Jare jocuae maemɨmba guasu
   oñemboɨ oi ɨ guasu jembeɨ pe.", with the word its 12:16-17 use for the dragon ("maemɨmba guasu"), and then the writer
   sees another beast come out of the sea.
5. **cutNT (Teutila Cuicatec): 3 John.** It joins 3 John 13-14, shown as one cell, and the words it numbers 3 John 15
   (the peace and the greetings) follow as a row of their own with "15" beside them, as wave 7's Barasana-Eduria.
6. **ctaNT, cucNT, cutNT, cuxNT, guh (Tataltepec Chatino, Usila Chinantec, Teutila Cuicatec, Tepeuxila Cuicatec,
   Guahibo): Revelation 12.** Revelation 12 ends at verse 17, as in the KJV; each one's 13:1 opens, before the beast, with
   a sentence that by its words is the writer by the sea ("toꞌ tyujoꞌo" in ctaNT, "o¹sag² quien¹ jm³ñih¹" in cucNT,
   "yáⁿ'āa ndúútīi yeⁿ'e nuūⁿnīⁿ'yáⁿ'ā" in cuxNT, "manuamene" in guh, the words each uses for the sea later in the verse;
   cutNT's "Va̱n ya̱hnde yáhn ne, anduhneca̱ ndete che chandí chihto nuniya̱hn.", whose last words are "stood" and "sea"
   by its 12:4 and 12:12, the clause before them being the one that opens its 12:1).
7. **Closing lines.** eseNT ends every book with a closing line, naming its writer in all but 2 Thessalonians, most
   ending "Apoa." ("Mahuiso. Eyaya, Pabohua jiquio esohui tehueꞌyonaje. Apoa." after 2 Corinthians 13:14; "Eyaya Mateo
   bajjaniya tehuejeyonaje. Apoa." after Matthew; Luke's ends "Eyaya, Nocaa tehuejeyonaje. Mahuisoya.", Philemon's
   "Mahuisoya Pinemo, apoa. Eyaya Pabohua esohui tehuejeyonaje." and 1 Timothy's "... Apoa. Eya, Pabo esohui
   tehuejji."), set apart after the last verse in all but 1
   Corinthians and Philemon; for ends twenty letters with "Poro piya isa kaentiye." (thirteen of Paul's), "Yemisi ...",
   "Pita ...", "Yoni ..." or "Yuta piya isa kaentiye." (James, 1 and 2 Peter, 1-3 John, Jude) (its John 21:25 ends
   "..., Yoniba piyama kaentine.", after a comma inside the last sentence, so more likely the verse's own words); ctaNT sets "Tsa lo cua ti chaꞌ nacui̱ Jesús." apart after Matthew
   28:20 and "Tsa lo cua ti chaꞌ." after Mark 16:20, and the same words end Luke 24:53, John 21:25 ("... nscua naꞌ
   re.") and Revelation 22:21 ("... chcuiꞌ na.") inside the verse (they come elsewhere too, at the end of the letters in
   Acts 15:29 and 23:30, so they may be the translation's own wording); cuxNT sets "Chuū carta chi 'úú Pablo dinguúⁿ
   yeⁿ'e nī.", naming Paul, near the end of 2 Corinthians 13:14, before its closing "'Tíícā chii."; cutNT opens the last paragraph of 1 Timothy 6:21, before the grace,
   with "Chu che dirún yehn.", which may be one; and guiNT ends Mark 16:20 with "Jaeño ma." (the words that open 2
   Corinthians 13:11), which may be a closing line or may stand for the "Amen" with which the KJV ends all four
   Gospels. Both the plain-text file and the USFM give them with the verse, so they are shown
   there, as published, and each text's note says so. Several set a last verse's grace, peace or "Amen" in a paragraph of
   its own (1 Timothy in ctaNT, cucNT, cutNT, dgz, eri, fai, far, for, geb, guh, guiNT and hixNT, and a few other letters):
   those are the verse's own words.
   Endings like "Ari onkantyaari." (cpuNT), "La⁴ne³pa²" (cucNT), "Tihca̱ co." (cutNT), "'Tíícā cuuvi." (cuxNT), "Ame
   umap." (dgz), "Ngalenga." (eri), "Kale afan ko." (fai), "Iu, nia 'urinai." (far), "Tagane." (for), "Guigi guarara."
   (geb), "Bajara itsi tsane." (guh), "Amén." (guiNT) and ctaNT's letter endings ("Juaꞌa̱ caca chaꞌ lacua.", "Juaꞌa̱ caca
   tuꞌni.") stand where the KJV has "Amen" and are the verse's own.
8. **for (Fore): round brackets.** It sets in round brackets Mark 16:9-20 (in four parts: 16:9-11, 16:12-13, 16:14-18 and
   16:19-20), John 8:1-11 (its 7:53 is given with 7:52, outside them), Luke 22:19-20 (from "Naeka napima pipa nama
   miyiyo" in 22:19), 22:43-44, Acts 24:6-8 (from the end of 24:6 to the start of 24:8), and Matthew 17:21, 18:11,
   21:44, Mark 9:44, 9:46, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34, 28:29 and Romans 16:24, all kept as
   published: the verses most modern translations leave out or mark, in the main. Its USFM has no footnotes, so nothing
   explains them: a reader sees the brackets without their reason. Its reader note says the brackets are the source's
   own and that it gives no note on them. Matthew 25:15 gives the talents in dollars in brackets ("($5,000)",
   "($2,000)", "($1,000)"), the translation's own.
9. **geb (Kire): Mark 16.** A footnote at Mark 16:8 (left out, as footnotes are) gives what appears to be the shorter
   ending and says something about verses 9-20 in its own words; the words of 16:9-20 are numbered and shown as usual.
   The copyright page says the translation was produced by Pioneer Bible Translators and published in 2001 by the Bible
   Society of Papua New Guinea; the credit gives the copyright line as the page does ("copyright © 2001-2004 Pioneer
   Bible Translators").
10. **Parentheses, figures and marks of their own.** Many set an explanation in parentheses inside a verse (ctaNT and
    cucNT keep Mark 7:3-4 in one pair, far Acts 1:18-19, 2 Corinthians 12:3-4 and John 7:22-23),
    and several give figures after the number in words ("(100)", "(84)" in dgz and fai; "12 komo", "4000" in hixNT, whose
    Revelation 21:16 writes "2. 200 kerometrus"): the translations' own. cucNT writes tone with superscript numbers
    ("Jau²³"), cuxNT nasal vowels with a raised n ("yeⁿ'e"), ctaNT and eseNT the saltillo "ꞌ", and eri uses a
    non-breaking hyphen inside words ("le‑lede"), all as published.
11. **cpuNT (Pichis Ashéninka).** Its copyright page cuts one of its copyright lines short ("© 2008, Wycliffe Bible
    Translators, Inc. All rights rese") and names the translator as "Wycliffe Bible Translators", without "Inc."; the
    credit copies both as they stand, the cut line marked "(cut short on the page)".
12. **far (Fataleka, CC BY-ND 4.0).** The copyright page credits the translation to SITAG; the copyright is Wycliffe's.
    **fai, for (Faiwol, Fore).** The copyright is the Bible Society of Papua New Guinea's (fai) and Biblica's (for); each
    page credits the translation to Wycliffe Bible Translators.
13. **hixNT (Hixkaryána).** Nothing to report beyond the joined verses and numbering here: listed so that its /reuse
    page points here like the others'.
14. **Every one: 2 Corinthians 13, 3 John and Revelation 12-13, read in all 15.** 2 Corinthians 13:12-14 give the
    greeting of one another (or the kiss), the greeting of the saints and the grace apart, as the KJV does, in cpuNT,
    ctaNT, cucNT, cutNT, cuxNT, eseNT, fai, for, guh, guiNT and hixNT (dgz, eri, far and geb are under 1 and 2 above). 3
    John 15, the peace and the greetings, is shown with 14, as in English numbering, in all but cpuNT and fai (3 above) and
    cutNT (5 above). Revelation 12:18, the dragon standing on the shore, is shown with 13:1, as the KJV counts it, in dgz,
    eri, far, for, geb and hixNT; cpuNT, fai, eseNT and guiNT join 12:17-18 (3 and 4 above); ctaNT, cucNT, cutNT, cuxNT and
    guh have no 12:18 (6 above). Verses the source gives together are shown together, with the source's own numbers
    beside them.
15. **Joined cells that give one verse's words.** Where a source numbers a verse most modern translations leave out
    (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26, 15:28, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34,
    24:7, 28:29, Romans 16:24) together with its neighbour but, by its words, gives only one of the two, the cell is
    shown as the source numbers it (its own numbers beside it) and is named here (docs/shown-as-published.md; wave 11's
    item 16 below). Every such cell in these texts was read by its words on 2026-12-31, against the text's own parallels
    (Mark 9:48 for the worm, Matthew 6:15 for Mark 11:26, Luke 19:10 for Matthew 18:11, Matthew 27:15 for Luke 23:17,
    Acts 15:40 for Silas, Romans 16:20 for the grace) and the KJV, without a fluent reader:
    - far: Matthew 17:20-21, 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46 (nothing of the worms, "ngwongwa", of
      its 9:48), 11:25-26, 15:27-28, Luke 17:35-36, 23:16-17, John 5:3-4, Acts 8:36-37, 15:33-34, 24:6-7, 28:28-29 and
      Romans 16:23-24 hold the first verse's words only; footnotes (left out) give most of the missing verses.
    - geb: Matthew 17:20-21, 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46, 11:25-26, 15:27-28, Luke 17:35-36,
      23:16-17, John 5:3-4, Acts 8:36-37, 15:33-34, 28:28-29 and Romans 16:23-24 hold the first verse's words only, and
      Acts 24:6-8 holds 24:6 and the end of 24:8, nothing of Lysias; footnotes (left out) give most of the missing
      verses.
    - eri: Matthew 18:10-11, 23:13-14, Mark 9:43-44, 9:45-46 (nothing of "maruma" in its 9:48), 11:25-26, 15:27-28, Luke
      17:35-36, 23:16-17, John 5:3-4, Acts 8:36-37, 15:33-34, 28:28-29 and Romans 16:23-24 hold the first verse's words
      only, and Acts 24:6-8 holds 24:6 and the end of 24:8, nothing of Lysias.
    - dgz: Matthew 17:20-21, Mark 7:15-16, 9:43-44 and 9:45-46 hold the first verse's words only.
    - hixNT: Mark 9:43-44, 9:45-46, Acts 15:33-34 and Romans 16:23-24 hold the first verse's words only.
    - for: Mark 7:15-16 and 15:27-28 hold the first verse's words only (its bracketed verses are under 8).
    - fai: Mark 11:25-26 holds 11:25's words only (forgive, and God will forgive: "kudáyamawo", "keikamokaba", as its
      Matthew 6:14, not the "kudákamoma" of 6:15).
    - cutNT: Mark 11:25-26 is a real join: its last sentence ("Ate ndete che hua nchahco nchuhn yahn ihyan ne, Dendiohs
      hua nchahco ye yahn ne.") is 11:26's, as its Matthew 6:15.
    - eseNT: Romans 16:22-24 is a real join: it ends with the grace ("Jesosa Quitoja epeejji, esejaya Emeshi Mese", as
      in its 16:20).
    The other texts number no such verse together with a neighbour.

**Held after reading, not imported:**

- **crnNT (El Nayar Cora, CC BY-NC-ND 4.0).** It passed wave 8's automatic checks, but the words "Single Line Composer"
  (or "Single line Composer", "single line composer", "Single Line Comp"), a leftover from the typesetting program, stand
  in a paragraph after the words of twelve verses (2 Corinthians 11:7, 11:12, 11:24, Galatians 3:12, 6:15, 1 Peter 4:2,
  5:4, 2 Peter 2:3, 2:9, 3:9, Revelation 6:3) or inside one (Revelation 14:8, before the angel's words), in the USFM
  and in the plain-text file alike, so they would be shown as part of those verses. Shown as it is, a reader would meet
  English printer's words as Scripture, and they can't be taken out under this licence. Worth telling the publisher.

**Held at the screen, not imported:**

- **Read at the screen and held:** dob (Dobu: "(1,4)" and "(1,14)" typed at the start of John 6:1 and 21:1), kgpNT
  (Kaingang: after the grace, Revelation 22:21 runs on into a note of the translators about the New Testament, "Novo
  Testamento"), dgc (Casiguran Dumagat Agta: the second half of a section title, set on a line of its own, stands as text
  at the end of the verse before, as "... Bébe a Minangkébil Ni Jesus" at the end of Matthew 9:17, in 58 places by the
  screen's count), gdn (Umanakaina: verse labels such as "(v14)" and "(v30)" typed into verses), gnwNT (Western
  Bolivian Guaraní: a heading's references, "(Mt 26.14-16; Lc 22.3-6)", stand as text at the end of Mark 14:9), jvnNT
  (Caribbean Javanese: an opening "(" stands under a heading after Mark 16:8, so it would be shown at the end of that
  verse; it could come in later with Mark 16 left out, as wave 5 did for Helong, Lole and Tii), enq2 (Enga: Romans 14 runs to verse 26, the doxology given there, past the KJV's 23).
- **Its files call its books a draft:** ebk (Eastern Bontok).
- **Brackets in headings:** are (Western Arrarnta: in Mark 16 and before John 8; also English words such as "booking" and
  "$50" inside verses, not read further), klv (Maskelynes: before Mark 16:9 and John 7:53).
- **Screened only, the plain-text file differs from the USFM in at least one book** (in most, words the publisher sets
  apart at a verse's start, such as the inscription on the cross or the song of Revelation 4:8, are missing from the
  plain-text file: Matthew 27:37, Mark 15:26, Revelation 4:8, 17:5, 19:16; in others more differs; not read further): dad, dah, djkNT, dww, eskNT, gai, gam, gdr, ghs, gwiNT, gyrNT, hla, hot, hubNT, jicNT, kbcNT, kjeNT, kms, kpf,
  kpw, kup, kvnNT.
- **References typed into verses** (by the screen's count, not yet read): faa, khs, khz (and a few in gam and kms, above).
- **Square brackets that don't close in the same verse** (by the screen's count, not yet read; often around Mark 16:9-20
  or John 7:53-8:11): ctpNT, dikNT, ffm, gah, gaw, gvc, gvf, guoNT, gymNT, hnsNT, ikkNT, inb, kmk, knjNT, kpjNT, kto.
- **Unusual marks in many verses, not yet read** (glossary "*", soft hyphens and the like): csoNT, daaNT, fuf, gngNT,
  kenNT, ignNT.
- **Clean at the screen, not yet taken** (for a later wave; each still needs the full checks): cubNT, hopNT, hto, huuNT,
  ian, imo, jacNT, jivNT, kaqNT, kbh, kbm, kgkNT, kjs, kmo, kpx, ksj, kwd. To look at when they come up: the screen's
  English-word count flagged cubNT, hto, huuNT, kbm and kjs, but the samples read are the languages' own words ("are",
  "be", "were", and "note" inside a longer word); ian's copyright page names the language "Ngepma Kwundi (Iatmul)";
  hopNT's headings are in English (left out, as headings are); jivNT, kpx and kwd give figures in brackets ("(5,000)").

## Shown as published, wave 10 (15 texts shown, 1 held after reading)

These texts are under CC BY-NC-ND 4.0, which allows no changes, so nothing below was fixed: every fault is listed and
left as published (docs/shown-as-published.md). Each is the only text in its language on eBible.org (in a fresh copy of
eBible.org's translations list, 2026-12-31), in a language Verses Across didn't have, and each is the New Testament only.
They were taken from wave 9's list of texts clean at its screen, in its order, with Cubeo (cubNT) first, since wave 9
read its English-word flags as its own words: cubNT, hopNT, hto, huuNT, ian, imo, jacNT, jivNT, kaqNT, kbh, kbm, kgkNT,
kjs, kmo and kpx; Iatmul (ian) was held after reading (below), so Uare (ksj), the next on that list, was taken in its
place. Every copyright page was read again on eBible.org and in the copr.htm inside the USFM download (the same text in
all 17 read), and the screen was run again on all 17 (wave 9's checks, now also listing the last verse of every book):
every book of eBible.org's plain-text file is identical to the publisher's USFM, and none has a verse divided into a and
b, a `\vp` or `\va` number, a square bracket, an open note mark, or words standing under a heading after a verse, and
only Kaiwá has references typed into verses (two, under 9 below; a scan of all fifteen for verse numbers in parentheses
found no others, only figures such as "(5.000)"); where a heading stands inside a verse (Luke 9:43, John 16:4, John 18:38 and the like, in most
of them), it is left out and the verse's words on both sides of it are shown together, as eBible.org's plain-text file
has them. Then, for the fifteen taken: the full compare after import (every book of all 15 identical to the publisher's
USFM, whitespace ignored), a spot check of 200 verses each (200/200 in every one; and every cell the map moves, joins or
labels, 1,390 in all, holding exactly the USFM verses sent to it), the leftover scan (figures only), a scan of every verse
for combining marks (for the reader's letter spacing), a look at the longest verses against the KJV (fuller renderings of
their own verse), the repeated-verse check (no runs of repeats in any of them; all 46 single repeats were read:
parallels, quotations, refrains and retellings, and allowed), a new scan for a stretch of words typed twice inside one
verse (which found the faults in Iatmul below; elsewhere the repeats read as the translations' own lists, refrains and
linking of sentences, with one possible slip in Kwoma), the English-word flag (counts in every one, but every sample read
is the language's own word, "me", "are" and "be" in cubNT, "page" in kjs, "my" in kgkNT, as in "tetã-my", "it" in hopNT,
"note" inside longer words in hto; the only English is Hopi's headings, left out as headings are) and a comparison with
the KJV verse grid (every KJV verse has a cell in 13 of the 15; kbm and ksj under 7 and 8 below). Source files
downloaded 2026-12-31. 2 Corinthians 13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were read by their words in all 15
(and in Iatmul) before the maps were written; no fluent reader was available, so they were read by their names,
loanwords, the words each uses elsewhere in the chapter and the shape of each verse against the KJV's. "Left out" means
Verses Across leaves it out (footnotes, cross-references, headings); no words are. No fluent reader has checked any of
these.

1. **kbm, kjs, kmo, ksj (Iwal, East Kewa, Kwoma, Uare): 2 Corinthians 13.** Each ends at 13: its 13:12 holds the
   greeting of one another and the greeting of God's people (the KJV's 13:12-13), and its 13:13 the grace; shown as
   13:12-13 and under 13:14, with their own numbers. kjs's 13:12 names God's people ("Gote-na ruru pimi enaali raayo")
   with the kiss, but has none of the words its letters use elsewhere for sending greetings ("epe-rupa piralepape lo
   rapaateme", as in Philippians 4:22), so it may hold only the kiss; read this way for want of a fluent reader.
2. **kgkNT (Kaiwá): 2 Corinthians 13.** Its 13:12 holds the greeting of one another and the believers' greeting (the
   KJV's 13:12-13), and the verse it numbers 13:13-14 the grace: shown as 13:12-13 and under 13:14 ("13–14"), with their
   own numbers.
3. **3 John.** imo (Imbo Ungu) numbers its last verse 3 John 13-15, shown as 13-14 with "13–15" beside it; hopNT and kbm
   number 14-15, shown under 14 with "14–15"; in the other twelve the words they number 15 (the peace and the greetings)
   are shown with 14, as in English numbering.
4. **Revelation 12:17-13:1.** cubNT, kaqNT, kbh, kbm, kgkNT, kjs, kmo and ksj number a verse 12:18 which by its words is
   the dragon standing at the sea's edge (named with the word each uses for the dragon in 12:17 or earlier: "ãijuacʉ",
   "dragón", "Muat bamo nok", "tejujagwagwasu" as in its 12:3, "kero", "harapa hopo", "isona horeḡa"; kaqNT's names no
   subject, "Cahax, quebíjistima hian quexa sca nihreneni.", with the word for the sea its 13:1 uses): shown with 13:1,
   as the KJV counts it, each 13:1 then opening with the writer seeing the beast come out of the sea. hopNT, hto, huuNT,
   imo, jacNT and jivNT give 12:17-18 as one verse, shown under 12:17 with "17–18" beside it, holding the war on the rest
   of her offspring and those who keep God's word and hold to Jesus (both named), the words of the KJV's 12:17; read
   one by one, their 13:1 opens with the writer by the sea in hopNT ("Noqw nu pātuwaqatsit qalave wunuk̇aṅw yorikq"),
   hto ("Monáillai fuédamo cue naidáillano"), huuNT ("Naie facaise monaillai fuemo cue naidaillanona") and jivNT ("Nuyá
   nayaantsa káanmatkari̱i̱n wajasan"), and with the dragon at the sea's edge in imo ("Waimbemu nomu kuta kulendona
   angilerimuna", with the word its 12:17 uses for the dragon) and jacNT ("Lahwi tuꞌ isto noꞌ dragón islin̈banocan̈ isba
   xol arena istiꞌ haꞌ mar."). kpx (Mountain Koiali) has no 12:18: its Revelation 12 ends at verse 17, and that verse ends
   with the dragon ("Ute keu") standing by the sea ("davalae", the word its 13:1 uses), the words the other texts here
   number 12:18 and show with 13:1; they are shown in 12:17, as its file numbers them. Its 13:1 opens with the writer
   seeing the beast.
5. **Closing lines.** cubNT ends the last verse of every book with "Quénoramu." (set apart after Matthew 28:20; "Quédecabu."
   just before it in Romans, Galatians, Hebrews, 2 Peter, Jude and Revelation), the word that stands near the start of 2
   Corinthians 13:11, where the KJV has "Finally", and that renders "It is finished" in John 19:30: a closing word. hto has "jae nɨɨe" ("ja
   nɨɨe" in Matthew) at or near the end of the last verse of every book, after "Daɨítadeza" or "Mai" in most; in
   Ephesians, 1 and 2 Thessalonians and 1 Timothy other words follow it ("Daɨí íteza.", "Mai, daɨítadeza.", "Ja
   daɨítadeza.", "Mai daɨítadeza."), and in Hebrews "Daɨítadeza. Jae nɨɨe." stands in a paragraph of its own. huuNT ends every
   book with a closing line naming the writer ("Mai. Macaɨbaite. Mateodɨcue." after Matthew, "Macaɨbaite. Cue cuega
   rafue jai fuite. Marcodɨcue." after Mark, "Mai. Pablodɨcue." after most of Paul's letters, "Mai. Juandɨcue." after
   John and 1-3 John), except 1 Corinthians, 2 Thessalonians and Hebrews ("Mai. Macaɨbaite."); Acts ends "Teofilo, jaca
   dɨgacɨno omo jai llotɨcue. Mai. Lucadɨcue." and 1 Timothy "Jaca dɨnori omo rafuena llotɨcue. Mai. Pablodɨcue.". imo
   ends ten books with "Aku peya." (Matthew, after the closing quotation mark, and Acts), "I peya nio." (2 Corinthians, 2
   Timothy, Titus) or "Aku peya nio." (Ephesians, 1 Timothy, James, 1 Peter, Jude); these lines come nowhere else in the
   text. kgkNT adds "Opa xe nhe'ẽ." after the "Amém." of 1 Corinthians 16:24 and at the end of Colossians 4:18, and sets
   "Ijapy-ma xe nhe'ẽ." in 1 Timothy 6:20-21 before the grace ("Opa-tama xe nhe'ẽ" opens its 2 Corinthians 13:11). kjs
   ends thirteen books with a short line, nine of them set apart after the last verse: "Go mada. Ni Pol yaade." (1
   Corinthians, Ephesians, Philemon), "Go yaade. Ni Pol-me lalo." (2 Corinthians), "Apo mada lawade. Ni Pol." after its
   "Go ora." (Galatians), "Apo mada. Ni yaade Pol." (Philippians), "Ni Pol go yaade." (1 Thessalonians), "Go mada ni Pol
   yaade." (2 Thessalonians), "Ni Jon go buk lisuade. Go yaade." (John), "Go yaade. Jon." (Revelation), "Go yade."
   (Mark), "Go mada." (Colossians) and "Go yaade." (Hebrews). Its "Go ora." and "Go ora yaade." are its "Amen" (Galatians
   1:5, Romans 9:5, 11:36, 16:24, 1 Peter 4:11, 5:11, Revelation 1:6), so Romans, 2 Peter and Jude end on the verse's own
   Amen. kpx ends fourteen
   books with "Di hotou kemo kateai ua." (2 Corinthians, Philippians, 1 and 2 Thessalonians, 2 Timothy, Titus, Philemon,
   1 Peter, 2 and 3 John, Revelation), "Di hotou kemo kateai gabianu." (Galatians), "Hotou kemo kateai ua." (Hebrews) or
   "Di hotoe gabiu kemo kateanu." (Romans), and has the like before the last sentence of 1 Corinthians 16:24 ("Di hotoe
   gabilike ko.") and before the grace in 1 Timothy 6:20-21 ("Di hotou kemo kateai ua."), and opens the last verses of
   three letters, before Paul's own last lines and the grace: Galatians 6:17 ("Di hotou kemo kateai ua."), Ephesians
   6:23 ("Di hotou gabianu.") and Colossians 4:18 ("Hotou kemo kateai ua."); the same words stand in speech and letters
   inside the story (Acts 15, John 14), the translation's own. Its 2 Corinthians 13:11 opens
   "Di haokuvuia, di hotoe gabi ko louge evive.". Both the plain-text file and the USFM give all of these inside the
   verse, so they are shown there, as published, and each text's note says so. In the others, the last words where the
   KJV has "Amen" are the verse's own: "Nam antaa.", "Pas antsaa.", "Okiw antani." and "Yantani." (hopNT), "¡Hacojab
   tuꞌ!" (jacNT), "Nuke atí.", "Nu atí.", "Áukete." and "Núkete." (jivNT, often in a paragraph of its own), "Jascari
   rahan." (kaqNT), "Chca chaotsemna." (kbh), "Yaun Ano." and "Bingano." (kbm; "Bingano" is the word its 2 Corinthians
   1:20 gives for "Amen"), "Amém" (kgkNT), "Amen." and "Eeta omutiik." (kmo), "Amen." (ksj) and "Hoto seleveike." (kpx, 2
   Peter and Jude).
6. **Round brackets.** kbm sets in round brackets Matthew 17:21, 18:11, 21:44, 23:14, Mark 7:16, 9:44, 9:46, 11:26, 15:28,
   Luke 24:40, John 5:3-4 (from inside 5:3), Acts 8:37, 15:34, 24:6-8 (from inside 24:6 to inside 24:8), 28:29 and Romans
   16:24; kmo Matthew 18:11, 21:44, 23:14, Mark 7:16, 9:44, Luke 22:19-20 (from "(Ada kwona hato." in 22:19), 22:43-44, the
   opening of 23:18 (the Passover release, the words of the KJV's 23:17), Acts 15:34, 24:6-8, 28:29 and Romans 16:24; kbh John 5:4 and Acts 28:29: in the main the verses most modern
   translations leave out or mark. None of the three has a footnote on them (kbm's only footnote is the one in 2
   Corinthians 11), so a reader sees the brackets without their reason; each reader note says the brackets are the
   source's own and that it gives no note on them. Other parentheses are explanations inside a verse, the translations'
   own: Mark 7:3-4 in one pair in imo, jivNT and kmo, Acts 1:18-19 in imo and kmo, Luke 7:29-30 in ksj, Acts 5:12-14 and
   Hebrews 7:2-3 in hopNT, and whole verses such as Mark 5:8, John 4:2 and Acts 17:21 in several.
7. **kbm (Iwal): 2 Corinthians 11:15-33 and John 7:53.** Its 2 Corinthians 11 numbers 15-33 as one verse with no words,
   only a footnote in Tok Pisin ("Lain v15 i go inap v33 no i stap long dispela buk long tok ples", lines 15 to 33 are
   not in this book in the language) that gives them in Tok Pisin. Footnotes are left out, so those verses are shown as
   missing, and the chapter carries a note saying why. Its John 7 ends at 52, and its 8:1 holds the words of the KJV's
   7:53 (the people going home) and 8:1: shown as 7:53-8:1, with its own number.
8. **ksj (Uare).** Sixteen verses that most modern translations leave out (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44,
   9:46, 11:26, 15:28, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34, 24:7, 28:29, Romans 16:24) are not in its text; a
   footnote at the verse before gives each (left out, as footnotes are), so they are shown as missing, and its note says
   so. Its copyright page also names Global Bible Translators as a contributor; its files are dated 30 Dec 2026, the day
   before this wave.
9. **kgkNT, kmo, kpx (Kaiwá, Kwoma, Mountain Koiali): "(-)".** Where they give a verse's words with a verse nearby, these print "(-)" in that verse's
   place: John 12:17-18 (numbered so) and Romans 1:7 in kgkNT, whose words it gives in 12:12 and 1:1, each opening
   with a reference typed into the verse ("(y 17-18)" and "(v1,7)"), shown as the source has them; Mark 3:35, Luke 9:56, John 7:53 and John 18:40 in kmo (each one's words
   are in the verse before, and John 7:53's in 8:1); Matthew 20:34 in kpx (in 20:33). Shown as published, under its own
   number, and named in each note (Kuanua, Burum-Mindik and Borong, shown earlier, print it too).
10. **kmo (Kwoma).** Its Revelation 22:21 opens with "Harapa eeta omutiik. Na ya Harapa Jisas, na ya!", by its words the
    "Amen. Even so, come, Lord Jesus." that ends the KJV's 22:20, before the grace; shown under 22:21, as its file numbers
    it. Its Mark 11:15 gives "Ju ma yechi lotu aka wok iyarechi" twice in a row, which may be a slip. Left as published.
11. **Figures and marks of their own.** Several give figures after the number in words, in parentheses ("(12)", "(40)" and
    the like in jivNT, kbm and kpx; "(276)" in hopNT), and kmo opens some verses with a figure ("40 ma ye", Acts 23:13;
    "276 ma ye", Acts 27:37; "7 winyumay", Revelation 1:20): the translations' own. Combining marks: cubNT writes ʉ̃ with
    a combining tilde and d̶ with a combining stroke, hopNT k̇ with a combining dot above, hto ɨ́ with a combining acute,
    jacNT n̈ with a combining diaeresis, jivNT a̱ with a combining macron below and kbh s̈ with a combining diaeresis
    (all as published; the reader's letter spacing is left off for these six).
12. **Credits.** The Murui Huitoto (huuNT) and Capanahua (kaqNT) pages name Bible League International in their older
    statement ("© 2008, Bible League International. All rights reserved.") and Wycliffe Bible Translators, Inc. in the
    newer one; the credits copy both as they stand. Imbo Ungu's copyright is The Bible League's; the pages of imo, kbm,
    kjs, kmo, kpx and ksj name the translator as "Wycliffe Bible Translators", without "Inc.", and so do their credits.
    kmo's page names the language "Washkuk (Kwoma)" and hto's "Minica Huitoto (Huitoto, Minica)"; the site uses Kwoma and
    Minica Huitoto. hopNT's section headings are in English (left out, as headings are).
13. **cubNT, hopNT, hto, huuNT, imo, jacNT, jivNT, kaqNT, kbh (Cubeo, Hopi, Minica Huitoto, Murui Huitoto, Imbo Ungu,
    Jakalteko, Shuar, Capanahua, Camsá).** Their numbering, endings, brackets and marks are under 3 to 6, 11 and 12
    above; named here so that their /reuse pages point to this section like the others'.
14. **Joined cells that give one verse's words.** Where a source numbers a verse most modern translations leave out
    (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26, 15:28, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34,
    24:7, 28:29, Romans 16:24) together with its neighbour but, by its words, gives only one of the two, the cell is
    shown as the source numbers it (its own numbers beside it) and is named here (docs/shown-as-published.md; wave 11's
    item 16 below). Every such cell in these texts was read by its words on 2026-12-31, against the text's own parallels
    (Mark 9:48 for the worm, Matthew 6:15 for Mark 11:26, Luke 19:10 for Matthew 18:11, Matthew 27:15 for Luke 23:17,
    Acts 15:40 for Silas, Romans 16:20 for the grace) and the KJV, without a fluent reader:
    - kmo: Matthew 17:20-21 holds 17:20's words only.
    - cubNT: Mark 9:43-44 and 9:45-46 hold the first verse's words only (nothing of "júva yaibévʉ" in its 9:48). Its
      John 5:3-4 is a real join: the angel ("ángele") stirring the water.
    - kpx: Mark 9:43-44 and 9:45-46 can't be settled without a fluent reader: each ends "Veneu hodovavesite keu
      hatihatie matama.", as its 9:47-48 does; whether that is the refrain or each verse's own fire can't be told.
    - huuNT: Mark 9:43-48 is one cell and a real join: one passage giving the hand, the foot and the eye together.
    - imo: Acts 28:25-29 is a real join: it ends with the Jews ("Juda imboma") going away after Paul's words.
    - jivNT: Luke 23:16-17 is a real join: it gives the release of one prisoner at the feast first, then Pilate's words.
    The other texts number no such verse together with a neighbour.

**Held after reading, not imported:**

- **ian (Iatmul, CC BY-NC-ND 4.0).** It passed the full compare (its USFM and plain-text file agree), but in many verses a
  stretch of words is typed twice or three times in a row, in ways that read as keyboarding slips rather than the
  translation's own repetition: Matthew 25:16 ("5,000 dola kla nyan wungi monimba bisnis kwuka nat 5,000 kdola kla nyan
  wungi monimba bisnis kwuka nat 5,000 dola klandɨ. klandɨ, ...", against its own 25:17), Acts 13:43 (a sentence three
  times, the third run into "ndinat"), Acts 5:36, John 6:22, Revelation 5:5 and Hebrews 13:4, among others; and Romans
  16:25-27 runs on after its closing "Ngiyambak." with "kavle vat yelavɨtɨgandi.". Shown as it is, a reader would meet
  these as Scripture, they can't be mended under this licence, and with no fluent reader we can't tell every slip from the
  translation's own repetition. Worth telling the publisher.

**Clean at the screen, not yet taken** (for a later wave; each still needs the full checks): kwd (Kwaio; figures in
brackets such as "(5,000)" in its headings and verses; its copyright page also names the Bible Society of the South
Pacific as a contributor). With it, wave 9's list is used up; the next wave needs a new screen of eBible.org candidates,
done the way wave 9's was.

## Shown as published, wave 11 (15 texts shown, 1 held after reading, more held at the screen)

These texts are under CC BY-NC-ND 4.0, which allows no changes, so nothing below was fixed: every fault is listed and
left as published (docs/shown-as-published.md). Each is the only text in its language on eBible.org (in a fresh copy of
eBible.org's translations list, 2026-12-31), in a language Verses Across didn't have, and each is the New Testament only.
Wave 9's list of texts clean at its screen was used up with Kwaio (kwd), which comes first; the rest come from a new
screen, done the way wave 9's was: from the fresh list, every text under CC BY-NC-ND, CC BY-ND or NC that is the only one
in its language, in a language not on the site, a whole New Testament with no Old Testament or deuterocanonical books,
not called a draft and not named in any earlier wave, taken in id order from where wave 9's screen stopped (after kwd):
90 in all, kwi to nii. The screen compared every book of eBible.org's plain-text file against the publisher's USFM,
before import, and counted or flagged verses divided into a and b, `\vp` and `\va` numbers, references typed into
verses, unusual marks, unbalanced brackets, brackets in headings, words standing under a heading, open footnote and
cross-reference marks, English words inside verses, the last verse of every book (for closing lines), combining marks,
and (as in wave 10) a stretch of words typed twice inside one verse. The fifteen taken are Kwaio and then the new
screen's texts in id order with no flag, or only flags that proved on reading to be figures in brackets (kwd),
English-looking words that are the language's own ("are", "we" and "me" in kyzNT, "he", "to" and "be" in majNT, "me" in
maqNT and mazNT, "to" in mauNT, "note" inside longer words in mcfNT, "had" and "my" inside longer words in mirNT),
explanations in one pair of parentheses across two verses (Mark 7:3-4 in mauNT, mcbNT and migNT), bracketed
explanations (the square brackets in mcdNT, under 9 below) or a stray figure (majNT, under 4): Chayuco Mixtec (mihNT),
the thirteenth of the new screen's, was held after reading (below), so Isthmus Mixe (mirNT), the fifteenth, was taken in
its place, and Wala (lgl), which comes between Lacandon and Jalapa de Díaz Mazatec, was passed over for the English clock
times inside its verses (below). Every copyright page was read on eBible.org and again in the copr.htm inside the USFM
download (the same text in every one read). Then, for the fifteen taken: the full compare after import (every book of all 15 identical to the
publisher's USFM, whitespace ignored), a spot check of 200 verses each (200/200 in every one; and every cell the map
moves, joins or labels, 1,556 in all, holding exactly the USFM verses sent to it), the leftover scan (figures, and the
"21" under 4 below), a scan of every verse for combining marks (for the reader's letter spacing), a scan of every verse
for references typed into it in brackets (such as "(v1,7)") and for "(-)" in place of a verse (none in any of them), a
list of every bracket that opens in one verse and closes in another or holds a whole verse (under 13 below; none
encloses a verse most modern translations leave out), a look at the longest verses against the KJV (fuller renderings of
their own verse; the longest stretch any of them shares with a nearby verse is a phrase or a sentence said again), the
in-verse repeat scan (the repeats read as the translations' own lists, refrains and linking of sentences), a scan for a
small letter after a full stop (which found the fault in Chayuco Mixtec below and the slip in Lacandon, under 3), the
repeated-verse check (no runs of repeats in any of them; all 63 single repeats were read: parallels, quotations,
refrains and retellings, and allowed) and a comparison with the KJV verse grid (every KJV verse has a cell in 14 of the
15; kwd under 1), and a reading by their words of every cell where the source numbers one of the verses most modern
translations leave out (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26, 15:28, Luke 17:36, 23:17, John 5:4,
Acts 8:37, 15:34, 24:7, 28:29, Romans 16:24) together with its neighbour, 38 cells in all: where such a cell gives only one
verse's words, the join is shown as the source numbers it (its own numbers are the source's), and the text's note names
it (under 16 below). Source files downloaded 2026-12-31; eBible.org rebuilt every one of them on 2026-12-25 (from source
files dated 2022 to 2025), so all fifteen were downloaded again on 2026-12-31 and compared with what was imported: every
book identical. 2 Corinthians 13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were read by their words in all 15 (and
in Chayuco Mixtec) before the maps were written; no fluent reader was available, so they were read by their names,
loanwords, the words each uses elsewhere in the chapter and the shape of each verse against the KJV's. "Left out" means
Verses Across leaves it out (footnotes, cross-references, headings); no words are. No fluent reader has checked any of
these.

1. **kwd (Kwaio): Matthew 18:11.** Its Matthew 18 has no verse 11: a footnote at 18:10 (left out, as footnotes are)
   says some writings add verse 11 and gives it, so it is shown as missing, and its note says so. Fourteen more of the
   verses most modern translations leave out it numbers together with the verse before ("\v 20-21" and the like), and by
   their words those cells hold one verse's words only (under 16 below); footnotes (left out) give the missing verse at
   seven of them (Matthew 17:20-21, 23:13-14, John 5:3-4, Acts 8:36-37, 15:33-34, 24:6-8, 28:28-29), and the others have
   none. Shown as the source numbers them, and its note names each. Its "Kiu." ("yes"),
   the word its Romans 1:25, Galatians 1:5 and Revelation 1:6 use where the KJV has "Amen", ends Romans, Galatians, 2
   Peter, Jude and Revelation: the verse's own. It gives figures after the number in words, in parentheses ("(5,000)",
   "(200)" in Luke 16:6), and sets five whole verses in parentheses as explanations (John 3:24, 4:2, Acts 17:21, 21:29,
   1 Corinthians 1:16). The copyright page names the translator as "Wycliffe Bible Translators", without "Inc.", and
   also names the Bible Society of the South Pacific as a contributor; it gives the New Testament's title in Pijin too
   ("Niu Testament long langguis Kwiao"), where the language's name is spelt "Kwiao".
2. **kyzNT (Kayabí): closing lines, 2 Corinthians 13, 3 John, Revelation 12.** Twenty-two books, Romans to Revelation,
   end with a closing line in a paragraph of its own after the verse's last sentence: "Kweramũ etee jeremimome'ua." (2
   Corinthians, 1 and 2 Thessalonians, 1 and 2 Timothy, Titus, Philemon, James, 1 and 2 John, 3 John), "Kweramũ ete
   jeremimome'ua." (Galatians, Ephesians), "Kweramũ jeje'ega." (Romans), "Kweramũ etee jeje'ega." (Hebrews), "Kweramũ
   etee jeje'ega pẽ nupe." (1 Corinthians, 2 Peter), "Kweramũ etee futat jeje'ega pẽ nupe." (Philippians), "Kweramũ
   jeje'ega pẽ nupe." (Colossians, 1 Peter), "A'ea je anug ikwasiaa." (Jude) and "Kweramũ tejemiesagera mome'ua."
   (Revelation); these lines stand nowhere else, and it has no word for "Amen" (its doxologies end in praise, "'ga
   muorypa").
   Its 13:12 holds the kiss and the greeting of God's people (the KJV's 13:12-13), and the verse it numbers 13:13-14 the
   grace: shown as 13:12-13 and under 13:14 ("13–14"). It numbers the last verse of 3 John 14-15, shown under 14
   ("14–15"), and gives Revelation 12:17-18 as one verse, shown under 12:17 ("17–18"), holding the war on the rest of
   her offspring and, at its end, the dragon ("tejuuranũũa", as in its 12:3) going to stand at "'yisiga", the word its
   Acts 27:39-41 uses for the shore where the ship runs aground; its 13:1 opens with the writer seeing the beast come
   out of the sea ("'Yẽ'ẽ"). John 4:2 stands in parentheses, an explanation.
3. **lacNT (Lacandon): closing lines.** Twenty-one books end their last verse with "Jeroj ts'oquij" or the like: Matthew
   ("Jeroj ts'oquij quij."), Mark ("Jeroj Ts'oquij, quij."), Romans ("Jeroj, ts'oquij."), Hebrews ("jeroj ts'oquij."), 1
   Peter ("Jeroj ts'oquij, quij."), and, with the writer named as the speaker, Galatians, 1 Thessalonians, 1 Timothy
   ("Jeroj ts'oquij, quij Pablo."), Colossians ("jeroj ts'oquij, quij Pablo."), Ephesians ("Jeroj ts'oqui, quij Pablo."), Philippians ("Jeroj ts'oc in
   ts'ibtic techex, quij Pablo."), 2 Thessalonians ("Jeroj, quij Pablo, ts'oquij."), 2 Timothy ("Jeroj, ts'oquij, quij
   Pablo."), Titus ("Jeroj ts'oquij Tito, quij Pablo."), Philemon ("jeroj ts'oqui Filemón, quij Pablo."), 1-3 John and
   Revelation ("Jeroj ts'oquij, quij Juan."), Jude ("Jeroj ts'oquij, quij Judas.") and 2 Peter ("Jeroj, ts'oc u tsicbar
   Pedro."). The same "Jeroj ts'oquij" stands where the KJV has "Amen" inside the text (1 Peter 5:11, Revelation 7:12;
   Romans 9:5 and 11:36 end "Jeroj."), and "quij Pablo" ("says Paul") marks Paul's words throughout his letters and
   Acts, so these may be the translation's own way of closing; shown in that verse, as published, and its note says so.
   Luke, John, Acts, 1 and 2 Corinthians and James end without one. Its Revelation has no 12:18: its 13:1 opens "A
   teno', quij Juan, caj ch'icrajen ich u chi' c'ac'nab", the writer (named, "Juan") at the edge of the sea, the word for
   the sea later in the verse. Acts 26:15 ends "..., quij Jesús. in pach.", the verse's last two words said again after
   the speaker's name, after a full stop: a slip, left as published and named in its note. It has no brackets. The
   copyright page also names Bible League International as a contributor.
4. **majNT (Jalapa de Díaz Mazatec): John 15:1.** Its John 15:1 opens with the figure "21" ("21 ’An tuts'in yá
   tuntsja̱jé xi nda, ..."), in the USFM and in the plain-text file alike: a reader sees "21" before the verse's first
   word. Left as published, and named in its note. Its "B'a̱ katuma." (the words its Romans 9:5 and Revelation 5:14 use
   where the KJV has "Amen") ends Romans, Galatians, 2 Peter, Jude and Revelation: the verse's own. Its 12:18 is the
   dragon ("chu̱yatuku̱", as in its 12:17) by the sea ("ntáchak'uu̱n", the word its 13:1 uses): shown with 13:1. Its
   Luke 23:16-17 is one verse, shown as one cell, holding by its words only the words of 23:16 (under 16 below).
5. **maqNT (Chiquihuitlán Mazatec).** Its title on the copyright page, copied as it stands, names a Spanish text too
   ("(El Nuevo Testamento en el mazateco de Chiquihuitlán de Juárez ... y en español)", the "..." the page's own); the
   files eBible.org offers hold the Mazatec only, and its note says so. Its "Cuatjin jain." (the words its 1 Corinthians
   14:16 gives for the "Amen" said after a prayer) ends Romans, Galatians, Ephesians, Titus, Philemon, Hebrews, 2 Peter
   and Jude, and "Cuatjin jain cumá." Revelation: the verse's own. Its Revelation has no 12:18: its 13:1 opens "Hya xi
   camá ne, cavejña chu yë jan tjehen ndachacun," the dragon ("yë jan", as in its 12:17) standing at the sea's edge, and
   then the writer sees the beast. A zero-width joiner follows the dash that opens speech in about 1,650 verses
   ("―‍"), invisible on screen; kept, as published.
6. **mauNT (Huautla Mazatec).** Its "Cˀoa⁴ ca²ta³ma³." (the words its Romans 1:25, 1 Corinthians 14:16 and Revelation
   5:14 use where the KJV has "Amen") ends every book but Acts, James and 3 John: the verse's own. Its Revelation has no
   12:18: its 13:1 opens "An³ tsa³ca²sen⁴jna³jian³ ya⁴son² tso⁴mi¹ xi³ tsˀe⁴ nta¹chi³con³.", the writer ("An³", I) on
   the sand of the sea, the word for the sea later in the verse. It writes tone with superscript figures ("Ni³na¹") and
   the glottal stop with "ˀ"; the title on its copyright page, copied as it stands, writes it with "ʔ" ("Xon⁴-le⁴
   ni³na¹ xi³ tʔa³tsʔe⁴ Jesucristo"), where its verses have "tˀa³tsˀe⁴". It sets Mark 7:3-4 in one pair of parentheses
   and twelve whole verses as explanations (John 4:2, 4:8, 11:2, Acts 8:16, 17:21, Romans 9:11, 16:4, Galatians 2:8,
   Ephesians 5:9, 1 Timothy 3:5, 2 Peter 2:8, 1 John 1:2). Its Acts 18:1-2 is one verse, shown as one cell.
7. **mazNT (Central Mazahua): Romans 9:18.** Its Romans 9:18 has a combining macron below standing after a space
   ("o ̱mü'bü"), where the same words earlier in the verse have it on the "o" ("o̱ mü'bü"): a keyboarding slip, left
   as published and named in its note. Its "amén", often after "Je rga cjanu" ("Je rga cjanu." alone in 1 Peter), is the
   verse's own. Its Revelation has no 12:18: its 13:1 opens "Nutscö e Juan ró böbü cja o 'ñöxijõmü a ñünü c'ü e mar.",
   the writer (named) at the edge of the sea.
8. **mcbNT (Machiguenga): closing lines, Revelation 12.** Twenty letters, Romans to Jude except Hebrews, end their last
   verse with "Maika intagati," and the writer's name, with no full stop after it: "Pavoro" (Paul's thirteen letters),
   "Santiago" (James), "Perero" (1 Peter), "Sumo Perero" (2 Peter), "Joan" (1-3 John) and "Jorashi" (Jude); "Maika
   intagati" stands inside the story too (Luke 21:24, 22:38, at the end of the letter in Acts 15:29, Acts 24:25, Hebrews
   9:5), so it is the
   translation's own wording, and the names make these closing lines; shown in that verse, as published, and its note
   says so. Romans has no full stop between its "Amen" and the closing line ("Ario onkañotakempa. Amen Maika intagati,
   Pavoro"), as published. Its "Ario onkañotakempa. Amen." is the verse's own (Romans 1:25, 9:5). It gives Revelation 12:17-18 as one
   verse, shown under 12:17 ("17–18"), holding the war on the rest of her offspring and those who keep God's word and
   hold to Jesus; its 13:1 opens "Impo iatake kempanaroniro yaratinkakera otsapiaku omaraani nia.", the dragon
   ("kempanaroniro", as in its 12:3-15) going to stand at the edge of the great water, and then the writer sees the
   beast. It sets Mark 7:3-4 in one pair of parentheses and its Acts 1:18-19, one verse, wholly in parentheses. The
   copyright page's "Copyright Information" line names Bible League International ("© 2008, Bible League International.
   All rights reserved."), its copyright line Wycliffe Bible Translators, Inc.; the credit copies both.
9. **mcdNT (Sharanahua): closing lines, brackets, 3 John, Revelation 12.** Every book ends its last verse with "Nanti."
   (Romans with "Nanti uhuun tsain unutaqui un mato yoi. Pablo"), the word standing nowhere else in the text, and in
   twenty-one it is followed by the writer's name with no full stop: "Pablo" (Paul's thirteen letters), "Santiago",
   "Pedro" (1 and 2 Peter), "Juan" (1-3 John, Revelation) and "Judas". John 21:25 has "Unquian Juan un mato cunushoni."
   and Ephesians 6:24 "Unquian Pablo un mato cunushoni." before it, naming the writer. Shown in that verse, as published,
   and its note says so. Its "Amen" (Romans 9:5, 11:36), at the books' ends after "Nanscasi ipanon.", is the verse's
   own. Matthew 26:2 and Mark 14:1-2 each hold a sentence or more in square brackets that, by its words ("Egipciofoan",
   "Egipto", "Israelifo"), explains the Passover; the
   brackets open and close in the same verse, and are the translation's own. It joins 3 John 13-14, shown as one cell,
   and the words it numbers 3 John 15 (the peace and the greetings) follow as a row of their own with "15" beside them,
   as wave 9's Teutila Cuicatec. Its 12:18 is Satan ("Satanás", the name its 12:9-17 use for the dragon) standing at the
   sea's edge ("unuhuan cusumun", the words its 13:1 uses): shown with 13:1.
10. **mcfNT (Matsés): closing lines, Revelation 12.** Twenty-five books, all but Matthew and Ephesians, end their last
    verse with a closing line: "Padi. Aidtedi dada uaombi." or "Padi. Aidtedi chuiquin dada uaombi." in most ("Padi.
    Aidted dada uaombi, Teyopido." after Luke and "Padi. Esuquidistun, ..., aidtedi dada uaombi, Teyopido." after Acts,
    naming Theophilus; "Padi aidted dada uaombique. Isec onquecuededta." 1 Corinthians, "Padi. Aidtedi dada uaimbi." 2
    Corinthians, "Padi. Aidted dada uaombi." 3 John, "Padi. Aidted chiombi, Tito." Titus, "Padi. Aidted dada uaombique. Isec onqueta." Philemon, "Padi. Mibi
    tantiaquin aidted dada uaombi." James, "Nëbi padi. Aidted chiombi." 1 John, "..., mado." 2 Timothy), set in a
    paragraph of its own in ten (Luke, Acts, 1 and 2 Corinthians, Colossians, Philemon, James, 1-3 John). "Padi" is also
    the translation's own word for agreeing, said in the story (Matthew 4:4, Mark 3:12), and "dada uaombi" ("I have
    written") ends John 20:31 and 21:24 too. Shown in that verse, as published, and its note says so. It gives
    Revelation 12:17-18 as one verse, shown under 12:17 ("17–18"), ending with Satan (the name its 12:3-17 use for the
    dragon) at the sea's edge ("cuesun secatiadquio"); its 13:1 opens with the writer ("Esus tantiaquido") at the sea's
    edge ("cuesun secate"), seeing the beast. It has no brackets.
11. **mibNT, mieNT (Atatláhuca Mixtec, Ocotepec Mixtec): the Gospels' endings.** Each ends the four Gospels "Te ni cuu.
    Amén." (mibNT) or "De nī ncuu. Amén." (mieNT), the first words standing nowhere else in the text: they may be a
    closing line, or part of the Gospels' "Amen", and are shown in that verse, as published; each note says so. Most of
    their letters end "Súcuan na cóo. Amén." (mibNT) or "Súcuán ná cóo. Amén." (mieNT), the words their Revelation 5:14 gives
    for the four beasts' "Amen": the verse's own. Their Revelation has no 12:18: each 13:1 opens with the writer at the
    sea's edge ("Te ni indichi rī yumár.", "De nī īñi nī yuhú mar.").
12. **migNT (San Miguel el Grande Mixtec): 2 Corinthians 13.** It ends at 13: its 13:12 holds the kiss and the greeting
    of God's people (the KJV's 13:12-13), and its 13:13 the grace; shown as 13:12-13 and under 13:14, with their own
    numbers. Its "Amén", often after "Súan ná kóo", is the verse's own (Romans 1:25, 9:5). Its Revelation has no 12:18:
    its 13:1 opens "Te ni̱ kandii̱‑ri̱ nuu̱ ñítɨ́ yú'u mar.", the writer on the sand at the sea's edge. It sets Mark 7:3-4
    in one pair of parentheses. The copyright page also names Bible League International as a contributor.
13. **milNT (Peñoles Mixtec): closing lines.** Twenty-one books end their last verse with "Te ío chí cádá ndèe iní‑nǎ
    vitna." (John, Romans to Jude except James and 2 John, and Revelation; 1 Timothy and 3 John "Te ío cada ndee
    ìní‑nǎ vitna."), in all but 3 John after "Te ducaⁿ na cùnduu." (or "te ducaⁿ na cùnduu,"), the words that stand where
    the KJV has "Amen" (Romans 9:5, Revelation 1:6; "Ducaⁿ na cùnduu" in 5:14); Mark and Luke end "Duha ní cuu dàvá‑áⁿ.", words standing nowhere else. They may be closing
    lines (the first a greeting: its 2 Corinthians 13:12 gives "chí cádá ndèe iní tnáhá" for greeting one another, and
    its 3 John 15 opens "Te ío cada ndee ìní," for the KJV's "Peace be to thee"), and are shown in that verse, as
    published; its note says so. Its Revelation has no 12:18: its 13:1 opens "Te yúhú ní ngúnu tnɨ́ɨ‑í yuhu làmár", the
    writer ("yúhú", I) at the sea's edge. It writes a non-breaking hyphen (U+2011) inside words ("iní‑nǎ"), as does
    migNT, as published. It has no brackets.
14. **mirNT (Isthmus Mixe).** Its "Amén" is the verse's own. Its Revelation has no 12:18: its 13:1 opens "Jím̱høch
    hänajty ndänaꞌay mejypiaꞌa.", the writer at the sea's edge (the word for the sea later in the verse is "mejjiooty").
    Its 1 Corinthians 1:16 stands in parentheses, an explanation, and it gives 360 places as joined verses (Hebrews
    7:20-21 and the like), shown together; its Mark 9:43-44 and 9:45-46 are under 16 below.
15. **Every one: 2 Corinthians 13, 3 John and Revelation 12-13, read in all 15.** 2 Corinthians 13:12-14 give the
    greeting of one another (or the kiss), the greeting of the saints and the grace apart, as the KJV does, in all but
    kyzNT and migNT (2 and 12 above). 3 John 15, the peace and the greetings, is shown with 14, as in English numbering,
    in all but kyzNT (2) and mcdNT (9). Revelation 12:18, the dragon at the sea, is shown with 13:1, as the KJV counts it,
    in kwd (its 12:18: "Ma nga waa ba'ita lo'oori te'e nigi, ma ka ula no'o 'i suria asi.", the great snake of its 12:17
    standing by the sea, "asi" as in its 13:1), majNT and mcdNT; kyzNT, mcbNT and mcfNT join 12:17-18 (2, 8 and 10
    above), and lacNT, maqNT, mauNT, mazNT, mibNT, mieNT, migNT, milNT and mirNT have no 12:18: the dragon at the sea
    opens maqNT's and mcbNT's 13:1 (5 and 8), and in the other eight 13:1 opens with the writer by the sea. Verses the
    source gives together are shown together, with the source's own numbers beside them.

16. **Joined cells that give one verse's words.** Where a source numbers a verse most modern translations leave out
    together with its neighbour but, by its words, gives only one of the two, the cell is shown as the source numbers it
    (its own numbers beside it), and the text's note names it. Read by their words, without a fluent reader:
    - kwd: Matthew 17:20-21 (no prayer and fasting), 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46 (nothing of the worm),
      11:25-26, 15:27-28, Luke 17:35-36 (the two women only), John 5:3-4 (no angel), Acts 8:36-37, 15:33-34, 28:28-29
      and Romans 16:23-24 (no grace) hold the first verse's words only; Acts 24:6-8 holds 24:6 and the end of 24:8
      ("Lauta 'i'oo orisia nga wane lo'oo, ..."), nothing of Lysias.
    - kyzNT: Matthew 17:20-21, 18:10-11, 23:13-14, Mark 7:15-16, 9:43-44, 9:45-46, 11:25-26 and Romans 16:23-24 hold the
      first verse's words only; Acts 15:34-35 holds 15:35's (Paul and Barnabas staying on to teach).
    - majNT: Luke 23:16-17 holds 23:16 only. mazNT: Acts 15:34-35 holds 15:35 only. mcbNT: Acts 28:28-29 holds 28:28 only.
      mcfNT and mirNT: Mark 9:43-44 and 9:45-46 hold 9:43 and 9:45 only (nothing of the worm).
    - mcdNT: Mark 7:15-16, 9:43-44, 9:45-46, 11:25-26 and Acts 15:33-34 may hold only the first verse's words, but that
      can't be settled without a fluent reader; they are named in its note as such. Its Luke 23:17-18 (the release at the
      feast) and John 5:3-4 (God's messenger stirring the water, "Diospan oinmati") hold both verses' words.
    - lacNT's Mark 9:43-46 is a real join: one sentence gives the hand and the foot, and the worm that doesn't die ("u
      noq'uer bʌc' mʌ' u quimin") once.
    The other texts number no such verse together with a neighbour.

**Held after reading, not imported:**

- **mihNT (Chayuco Mixtec, CC BY-NC-ND 4.0).** It passed the full compare (its USFM and plain-text file agree), but its 2
  Peter 3:18 runs on after its closing "Ta nacuu si tacuan ta nacuu si sa ndisa." (the words its Romans 1:25 uses where
  the KJV has "Amen") with ". ta ñicandyi ta yoo ta tiñoo, ta cua naa si.", after a full stop and with a small letter:
  the last words of its 3:12 ("... cua cayu andɨvɨ ta ñicandyi ta yoo ta tiñoo, ta cua naa si.", the heavens burning,
  with the sun, moon and stars, and passing away). Shown as it is, a reader would meet them as the last words of 2 Peter,
  and they can't be taken out under this licence. Worth telling the publisher. (It also ends Mark, Luke, John, 2
  Thessalonians, 1 and 2 Timothy and Titus with "Ndɨhɨ si vityi.", which looks like a closing line.)

**Held at the screen, not imported:**

- **Passed over after reading at the screen:** lgl (Wala, CC BY-ND 4.0: clock times in English inside its verses, in
  parentheses, such as "(9 o' clock AM)" and "(9'o clock)"; its other English-looking words, "line" and "me", are its
  own).
- **Screened only, the plain-text file differs from the USFM in at least one book** (not read further; in leu, mopNT and
  nca words standing before 1 Corinthians 13:1, in nhgNT a "[" before John 8:1): kwi, kyf, lbb, leu, mbcNT, mbh, mee,
  mek, mlp, mopNT, mox, mux, mvn, mxm, naf, nal, nca, ncf, ncuNT, nhgNT, nhr.
- **Verses divided into a and b:** mhl, mlh.
- **Brackets in headings:** kze, lww, maaNT, msmNT, mti.
- **Square brackets that don't close in the same verse** (by the screen's count, not yet read; often around Mark
  16:9-20 or John 7:53-8:11): kwj, kyq, mbjNT, mbtNT, med, meq, mkl, mle, mpt, mqbNT, mqjNT, muy, myw, nak, nho, nhuNT.
- **Square brackets around words most modern translations leave out or mark, read at the screen:** mxbNT (1 John 5:7),
  mxtNT (Matthew 19:17, Acts 16:34, 22:29). They could come in with a note, as Fore's round brackets did in wave 9.
- **Round brackets around John 8:1-11 and Luke 22:19-20, read at the screen:** nii (the same).
- **Unusual marks in many verses, not yet read:** mavNT, mcp, mmo.
- **References typed into verses:** ndj (Mark 14:32 opens "14:32Getisemani"); by the screen's count, not yet read
  (some may be figures): mblNT, nabNT, mcq, myu.
- **Clean at the screen, not yet taken** (for a later wave; each still needs the full checks): mksNT, mpmNT, msb, msk,
  mtoNT, mxpNT, mxqNT, myy, ncjNT, ngp, nguNT. To look at when they come up: msb, mtoNT and mxpNT set an explanation
  across two verses in one pair of parentheses (Luke 7:29-30, Acts 1:18-19, Mark 7:3-4); the in-verse repeat scan
  found more back-to-back repeats in mpmNT (22) than in the others (none above 4), to be read; mcoNT (two soft hyphens
  inside words, Mark 13:33 and 14:31), nhyNT (Spanish glosses in parentheses in about 590 verses and headings) and mitNT
  (parentheses in about 1,550 verses, figures among them) were not read far enough to list as clean.

## Shown as published, wave 12 (15 texts shown, more held at the screen)

These texts are under CC BY-NC-ND 4.0 (fourteen) or CC BY-ND 4.0 (Nguu, ngp), which allow no changes, so nothing below
was fixed: every fault is listed and left as published (docs/shown-as-published.md). Each is the only text in its
language on eBible.org (in a fresh copy of eBible.org's translations list, 2026-12-31), in a language Verses Across
didn't have, and each is the New Testament only. The first eleven are wave 11's list of texts clean at its screen (mksNT,
mpmNT, msb, msk, mtoNT, mxpNT, mxqNT, myy, ncjNT, ngp, nguNT), screened again with the same checks; the other four come
from a new screen, done the way wave 11's was, of the next thirty-two candidates in id order after nii (nkoNT to priNT),
taken in id order with no flag or only flags that proved on reading to be the text's own: Nomatsiguenga (notNT),
Southeastern Puebla Nahuatl (nplNT, figures in parentheses after number words, as Kwaio's), Northern Tepehuan (ntpNT)
and Namiae (nvm, the same). The screen compared every book of eBible.org's plain-text file against the publisher's
USFM, before import, and counted or flagged verses divided into a and b, `\vp` and `\va` numbers, references typed into
verses, "(-)" in place of a verse, unusual marks, unbalanced brackets and brackets that open in one verse and close in
another, brackets in headings, words standing under a heading after a chapter's last verse, open footnote and
cross-reference marks, English words inside verses (single words and runs of three), the last verse of every book (for
closing lines), combining marks, a stretch of words typed twice inside one verse, a small letter after a full stop, and
`\id` lines that call a book a draft. Four texts before nii in id order (mcr, mioNT, mizNT, mjcNT) are in the fresh list
but were in no earlier screen; they were screened too and are listed below, not taken.

Every copyright page was read on eBible.org and again in the copr.htm inside the USFM download (the same text in all
fifteen). Then, for the fifteen taken: the full compare after import (every book of all 15 identical to the publisher's
USFM, whitespace ignored), a spot check of 200 verses each (200/200 in every one; and every cell the map moves, joins or
labels, 1,290 in all, holding exactly the USFM verses sent to it), the leftover scan (figures in parentheses only, in
nplNT and nvm), a scan of every verse for combining marks (for the reader's letter spacing), a list of every bracket
that opens in one verse and closes in another or holds a whole verse (under 16 below), the in-verse repeat scan (read:
the translations' own linking of sentences, lists and refrains, with two possible slips named below), the small-letter
scan (read: the slips named under 5 and 11), the repeated-verse check (no runs of repeats in any of them; all 24 single
repeats were read: parallels, quotations, refrains and retellings, and allowed), a comparison with the KJV verse grid
(every KJV verse has a cell in 12 of the 15; msk, mxqNT and nplNT under 4, 7 and 13), and a reading by their words of
every cell where the source numbers one of the verses most modern translations leave out (Matthew 17:21, 18:11, 23:14,
Mark 7:16, 9:44, 9:46, 11:26, 15:28, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34, 24:7, 28:29, Romans 16:24) together
with its neighbour (10 cells), of each such verse the source numbers on its own (by its opening words, which found
notNT's Romans 16:24, under 12), and of each the source leaves out (7). Source files were downloaded on 2026-12-31, after
eBible.org's rebuild of 2026-12-25; the eleven from wave 11's list were downloaded again that day and are byte-identical
to the copies screened in wave 11. 2 Corinthians 13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were read by their
words in all 15 before the maps were written; no fluent reader was available, so they were read by their names,
loanwords, the words each uses elsewhere in the chapter and the shape of each verse against the KJV's. "Left out" means
Verses Across leaves it out (footnotes, cross-references, headings); no words are. No fluent reader has checked any of
these.

1. **mksNT (Silacayoapan Mixtec).** It gives every verse under its own number (no joined verses at all), all sixteen
   verses most modern translations leave out among them. Its "Já ná coo." (the words its Revelation 5:14 gives for the
   beasts' "Amen") ends most books, inside Jesus' words at Matthew 28:20: the verse's own.
2. **mpmNT (Yosondúa Mixtec): closing lines, two slips.** The four Gospels end their last verse with "Jaꞌa kuu jnuꞌun
   Yandios ni chaa Mateo." ("... Marcos.", "... Lucas.", "... Juan."), after the verse's last sentence (in Matthew and
   John after "Ti siaꞌan na koo", its "Amen", as Revelation 5:14 "¡Siaꞌan na koo!"): a closing line naming the writer;
   shown in that verse, as published, and its note says so. "Ti siaꞌan na koo." ends every letter and Revelation: the
   verse's own. Ephesians 6:24 ends "Ti siaꞌan na koo. Ti siukan na koo." (its "Amen" twice, the second with the
   "siukan" of Hebrews 13:25's "Siukan na koo."), and 1 Corinthians 13:13 reads "... iyo uni jnuꞌun kendo kutu ja kuu
   saa ni ja kuu saa ni: ...", the words "ja kuu saa ni" twice running: possible slips, left as published and named in
   its note. Its Revelation has no 12:18: its 12:17 ends "... Yukan ti ni kendo tɨ kandichi tɨ nuu ñɨtɨ yuꞌu mar un."
   (the dragon stayed standing on the sand at the sea's edge), and its 13:1 opens with the writer, named ("Yukan ti
   ruꞌu Juan, ni jini ri ..."). Its Mark 7:15-16 and John 5:3-4 are under 17 below. 195 of its section headings stand
   before the chapter number, not inside a verse. It sets short explanations in parentheses in 21 verses, the
   translation's own (as Matthew 2:11 "(ja nani mirra)", Matthew 12:24 "(ja suni nani Beelzebú)").
3. **msb (Masbatenyo): brackets, 3 John, Revelation 12.** Acts 8:37 stands wholly in round brackets (a verse most modern
   translations leave out), with no note to explain them; its reader note says so, as Fore's in wave 9. It sets Luke
   7:29-30 in one pair of parentheses, an explanation. It numbers the last verse of 3 John 14-15 (the hope to come soon,
   the peace, the friends' greetings), shown under 14 ("14–15"), and Revelation 12:17-18 as one verse, shown under 12:17
   ("17–18"), holding the war on the rest of her offspring only: its 13:1 opens "Niyan, nagtindog an dragon sa baybayon
   sa higad san dagat." (the dragon stood on the shore), then the writer sees the beast. Its "Amen" is the verse's own.
   Its Luke 17:35-36, 23:16-17 and John 5:3-4 are under 17 below. Parentheses stand in 24 verses,
   Acts 8:37 among them; the others hold short explanations, the translation's own (as John 1:38 "(na an gusto
   sabihon, Maestro)"). Its copyright page names
   the translator as "Wycliffe Bible Translators", without "Inc." (with Wycliffe Bible Translators, Inc. as contributor),
   and so do its credit and its row in LICENSES.md.
4. **msk (Mansaka): John 7:53, 3 John.** Its John 7 has no verse 53: its 8:1 opens "Kayan yagsipagori yang manga otaw
   sang kanaan kanaan baray." (then the people went each to his own house: the words of the KJV's 7:53), and then Jesus
   goes to the Mount of Olives. So 7:53 is shown as missing, and its note says why. It joins 3 John 13-14 (both verses'
   words), shown as one cell, and the words it numbers 3 John 15 (the peace and the greetings) follow as a row of their
   own with "15" beside them, as Sharanahua's in wave 11. Its Revelation has no 12:18: its 12:17 ends "... Yakadto yang
   pangoro nang mangkaraat sang dorog nang dagat aw pagindug disaan." (the dragon went to the seashore and stood there).
   "said" in Matthew 26:38 ("asang said naan") is its own word. It sets three asides in parentheses, the translation's
   own (to the reader in Matthew 24:15 and Mark 13:14; the meaning of Peter's name in John 1:42). Its copyright page names
   the translator as "Wycliffe Bible Translators", without "Inc." (with Wycliffe Bible Translators, Inc. as contributor),
   and so do its credit and its row in LICENSES.md.
5. **mtoNT (Totontepec Mixe): slips.** Romans 7:9 ends "... a̱tseꞌe ku̱nꞌa̱a̱ꞌk joꞌn. j", a lone "j" after the full
   stop, in the USFM and the plain-text file alike; and four sentences open with a small letter after a full stop
   (Matthew 14:24 "... vyeꞌna. o̱o̱y tseꞌe ...", Luke 16:22 "e̱o̱ꞌknuva", John 8:52 "e̱o̱ꞌk xa", Revelation 6:8
   "e̱o̱ꞌku̱nts"; each word opens with a vowel carrying a macron below). Left as published, and named in its note. Its
   "Amén" is the verse's own. It sets Acts 1:18-19 in one pair of parentheses, and explanations in parentheses in 28
   other verses (as Matthew 1:23, the meaning of "Emanuel"), the translation's own. Its Revelation has no 12:18: its 13:1
   opens "Ku a̱tseꞌe nteni je̱m poꞌo jo̱o̱tm je̱ja maaxy na̱paꞌayi, ..." (as I stood in the sand by the sea), the writer.
6. **mxpNT (Tlahuitoltepec Mixe): closing words.** "Jadeꞌen ɨdøꞌøn (ja) yꞌejxɨ (tyɨyɨ)." (the words its Romans 11:36 and
   Revelation 7:12 give where the KJV has "Amen") and "Jadeꞌen ɨdøꞌøn (ja) yja̱tt." end most books: the verse's own. Four
   letters, 2 Corinthians, Galatians, Ephesians and Philippians, put "Tɨɨgyajpxy ɨdøꞌøn," before that ending, words
   found nowhere else in the text: they may be a closing line, and are shown in that verse, as published; its note says
   so. It sets Mark 7:3-4 in one pair of parentheses, and explanations in parentheses in 11 other verses (12 in all, as
   Acts 6:14 "(ja Nazaretɨt ja̱a̱ꞌy)"), the translation's own. Its Revelation has no 12:18: its 13:1 opens "Jam ø mejyꞌagøꞌøm
   nwa̱ꞌkꞌøyɨyɨɨꞌñ ..." (there at the seashore I stood), the writer.
7. **mxqNT (Juquila Mixe): John 5:4.** Its John 5 has no verse 4: its 5:3 ends with the sick waiting for the water to move
   ("... es ja nʉʉ yuꞌxʉt"), and 5:5 follows; nothing of the angel. Shown as missing, and its note says so. It gives every
   other verse under its own number (no joined verses). "Waꞌan dʉꞌʉnʉty." (its Romans 1:25 and Revelation 5:14
   "Amen") is the verse's own. It sets explanations in parentheses in 16 verses (18 in all, as Matthew 16:18 "(diꞌibʉ
   ꞌyandijpy tsa̱a̱)", John 1:42 "(diꞌibʉ yajꞌandijp Peedrʉ)"), the translation's own. Its Revelation has no 12:18: its
   12:17 ends "Es ja sarpyentʉ tyʉna̱a̱y puꞌujótm
   jikymyejyñbyʉꞌa̱a̱y." (the serpent stood in the sand at the seashore).
8. **myy (Macuna): possible closing lines.** Every book ends its last verse with "Itocõ ña." (Mark "Itocõti ña."), the words its
   John 19:30 gives for "It is finished" and its Matthew 6:13 and Revelation 7:12 put before "Amén" at the end of a
   prayer ("... Itocõ ña. Amén."), so not its "Amen": "that is all", it may be a closing line; shown in that verse, as published, and its
   note says so. Its Revelation 12:18 is the dragon ("jino robo bajigʉ", as in its 12:17) standing on the sand of the
   sea: shown with 13:1. It joins James 5:19-20 and Jude 24-25.
9. **ncjNT (Northern Puebla Nahuatl): Luke 24:53.** Luke ends "... Ijcon tlami." ("so it ends"), words found nowhere else
   in the text: it may be a closing line, and is shown in that verse, as published; its note says so. "Huan ijcon
   mayeto." (its Revelation 5:14 "¡Ijcon mayeto!") is the verse's own. Its Revelation has no 12:18: its 13:1 opens
   "Huan oc sepa onimoquetz itentla in mar ..." (and I stood at the sea's edge), the writer. John 21:7 has one
   explanation in parentheses ("(tleca oquiquixtihtoya ic tequiti)"), the translation's own.
10. **ngp (Nguu, CC BY-ND 4.0): slips.** Romans 16:24 ends "Taile," with a comma, where its other "Taile" (its "Amen")
    end with a full stop; Acts 28:31 has "zumbe yesu Kilisito" in small letters, where the text elsewhere has "Zumbe
    Yesu Kilisito"; Luke 9:30 reads "Ahadya want'hu waidi wandaga want'hu waidi wandaga wakasimuila hamwenga na yehe.",
    the words "want'hu waidi wandaga" twice running. Left as published, and named in its note. Its Revelation 12:18
    ("Naho dizoka diya niyo dyakimala mnk'handa ye bahali.", the serpent at the sea, "bahali" as in its 13:1) is shown
    with 13:1. The copyright page names the translator ("Translation by: Pioneer Bible Translators") and a contributor
    (The Word For The World); the credit names the translator as the page does.
11. **nguNT (Guerrero Nahuatl): slips.** Three sentences open with a small letter after a full stop (Mark 11:11 "... ipan
    ojtli. ye tiotlac catca, ...", Ephesians 6:20 "... nicchihuas. nenmelajcanemisquej.", Colossians 3:16 "...
    tlamatquilistli . xtlacuicatican ..."), and a space stands before a full stop in 2 Corinthians 13:12
    ("tetlajsojtlalistli .") and 2 Timothy 4:22 ("nemochimej ."). Left as published, and named in its note. "Ma ijqui
    nochihua." is its "Amen": the verse's own. Its Revelation has no 12:18: its 13:1 opens "Niman on dragón onotelquetz
    ne itempan on mar." (the dragon stood at the sea's edge), and then the writer sees the beast. It sets explanations in
    parentheses in six verses (as Mark 7:11, the meaning of "Corbán"; Mark 13:14, to the reader), the translation's own.
12. **notNT (Nomatsiguenga): closing lines, Hebrews 7:9-10, Romans 16:24, 2 Corinthians 13, Revelation 12.** "Aro
    ocarati" ("that is all") is also the translation's own wording where the KJV has "Amen" (Matthew 6:13 "Aro ocarati,
    amen", Romans 15:33 "Aro ocarati, amen.", Ephesians 3:20-21 "Aro ocarati"), so it is not a closing line by itself.
    Twenty-two books end their last verse with a line that reads as closing: "Aro ocarati ora nasanguenaque." ("that is
    all I write", or the like) and the writer's name without a full stop: Matthew ("Mateo"), Mark ("Maricos"), Luke
    ("Irocas"), the twelve letters 1 Corinthians to Philemon ("Paboro"), James ("Santiago"), 1 and 2 Peter ("Peroro"),
    1, 2 and 3 John and Revelation ("Joan"). John ("... sanguenatënguichaneme. Joan") and Acts ("... Te irine ira
    pëgatsatimarine. Irocas") end with the writer's name alone. Three are unsure: Romans ends "Aro ocarati, amen.
    Paboro" and Jude "Yamai aro ocarati. Joras", where the words before the name may be the verse's own "Amen" (as at
    Romans 15:33) and only the name a closing line; Hebrews ends "Aro ocarati." with no name, which may be the verse's
    own "Amen". Its "Aro negaca" (Revelation 5:14, 22:21) is another word for "Amen". All are shown in that verse, as
    published, and its note says so. Hebrews 7:9-10, one verse, gives the tenth as "arosata (110: aitica 10, ipëri
    patiro)", where its 7:4, 7:6 and 7:8 give "1/10 (aitica 10, ipëri patiro)" or the like, in the USFM and the
    plain-text file alike: "110" is very likely "1/10" with its slash dropped, a known fault left as published and named
    in its note. It sets short explanations in parentheses in 19 verses, the translation's own: names ("(iriati Siras)"
    three times, "(Satanás)" twice, as after "sogoroniro" in Revelation 13:2, "(Simón)", "(Sésar)" and the like), a gloss
    ("(elefante)", Revelation 18:12), the tenth in Hebrews 7:4, 7:6, 7:8 and 7:9-10, and one whole sentence (2
    Corinthians 11:28). Its Romans 16:24, numbered on its own, holds by its words the greetings of Erastus and Quartus
    ("Ibetsataiguëmi aisati Erásito ... jitacha Coarato.", the words of the KJV's 16:23b; its 16:23 holds Gaius and
    the church only), not the grace: kept as the source numbers it, and named in its note. Its 13:12 holds greeting
    one another and the greeting of all the believers there (the KJV's 13:12-13), and the verse it numbers 13:13-14 the
    grace: shown as 13:12-13 and under 13:14 ("13–14"). It numbers Revelation 12:17-18 as one verse, shown under 12:17
    ("17–18"), holding the war on the rest of her offspring only: its 13:1 opens "Aique yaratianque sogoroniro cara
    onamijaquë angaare." (then the serpent went and stood at the sea's edge). The copyright page's "Copyright
    Information" line names Bible League International ("© 2008, Bible League International. All rights reserved."),
    its copyright line Wycliffe Bible Translators, Inc.; the credit copies both, as Machiguenga's in wave 11.
13. **nplNT (Southeastern Puebla Nahuatl): six verses, 2 Corinthians 13.** Its Matthew 17:21, 18:11, 23:14, Mark 9:44,
    9:46 and 15:28 are numbered but hold no words: a footnote at each (left out, as footnotes are) says the oldest
    writings lack the verse (at Matthew 17:21 it also gives it). Shown as missing, and its note says so, as Uare's in
    wave 10. 2 Corinthians ends at 13: its 13:12 holds greeting one another and the greeting of all the believers (the
    KJV's 13:12-13), and its 13:13 the grace: shown as 13:12-13 and under 13:14, with its own numbers. Its Revelation
    12:18 ("N dragón omoketsato ipan xali itempa n weyi atl.", the dragon on the sand at the edge of the sea) is shown
    with 13:1. It gives figures after the number in words, in parentheses ("(14)", "(99)"), in 45 verses, and short
    explanations in parentheses in 8 other verses, the translation's own, some in Spanish ("(diez mandamientos)",
    Matthew 23:5; "(mil años)", Revelation 20:7), some names ("(noiwa itoka Leví)", "(Kananista)", "(Adán)", "(Jesús)")
    and one longer ("(... ijkó kemi abesedario pewa ika A iwa tlami ika Z,)", Revelation 1:8). "Ijkó
    mamochiwa." is its "Amen": the verse's own. It has no joined verses.
14. **ntpNT (Northern Tepehuan): possible closing lines, Mark 9.** Every book ends its last verse with "Mosʌcaasi."
    (Mark "Dai mosʌcaasi."), a word its John 6:46 uses inside a sentence ("only"), while its "Amen" is "Poduucai ʌʌpʌ
    duuna" or "Poduuquiava" (Revelation 5:14, 7:12; "poduuquiavʌr" in Matthew 6:13), and its doxologies inside the
    letters (Romans 9:5, 11:36, Ephesians 3:21, 1 Timothy 1:17) end without it: it may be a closing line ("that is
    all"), and is shown in that verse, as published; its note says so. Two explanations stand in parentheses (Mark
    13:14, to the reader; John 14:22, which Judas), the translation's own. Its Mark 9:43-48 is one verse, giving the hand, the foot and the eye in one sentence
    and the unending burning once ("tomastuigaco soimaasi gʌtaatacana dai tomastuigaco mʌʌcana"), nothing of the worm:
    a real join over the wider range, shown as one cell as the source numbers it, as Lacandon's Mark 9:43-46 in wave 11.
    Its Revelation has no 12:18: its 13:1 opens "Antai aanʌ ʌgʌʌ suudagi ugidana cʌquiva." (I stood at the edge of the
    great water), the writer.
15. **nvm (Namiae): possible closing words, parentheses.** "Mare." or "Mare!" (its Revelation 5:14 "Maremano kumen") is its "Amen": the
    verse's own. Seven books, Romans (before "Mare."), 1 and 2 Thessalonians, 2 Timothy, Philemon and 2 and 3 John, end
    their last verse with "Fun ijin.", the words that close the letters inside Acts (15:29, 23:30): they may be a
    closing line, and are shown in that verse, as published; its note says so. It gives figures after the number in
    words, in parentheses ("(2)", "(7)", "(40)"), in 527 verses, and joins more verses than any other text here (625
    places, among them Matthew 1:4-6, 1:7-10, 1:11-14 and 1:15-17). Its 2 Corinthians 13:12-13 is one verse (the
    greeting of one another and of God's people), as the KJV's words. Its Revelation 12:18 ("Fu e ijiena bijaikafa fu
    va do saof irif jier azan ijia samuagdiame manin.", the serpent on the shore; "saof", the sea of its 13:1) is shown
    with 13:1. It glosses the Sabbath as "(Satade)" 40 times in 37 verses, and sets other short explanations in
    parentheses in 51 verses (meanings of names and words, as Mark 15:22 Golgotha; measures, as "(30kg)" in John 19:39,
    "(300 kiromitas)" in Revelation 14:20), the translation's own. Its copyright page names the translator as "Wycliffe
    Bible Translators", without "Inc.", and calls the
    language "Namiai" in its own titles ("The New Testament in the Namiai Language of Papua New Guinea", "Nupela
    Testamen long tokples Namiai (Barai) long Niugini").
16. **Every one: 2 Corinthians 13, 3 John and Revelation 12-13, read in all 15; brackets.** 2 Corinthians 13:12-14 give
    the greeting of one another (or the kiss), the greeting of the saints and the grace apart, as the KJV does, in all
    but notNT and nplNT (12 and 13 above) and nvm, which joins 13:12-13 as the KJV's words run. 3 John 15, the peace and
    the greetings, is shown with 14, as in English numbering, in all but msb (3) and msk (4). Revelation 12:18, the
    dragon at the sea, is shown with 13:1, as the KJV counts it, in myy, ngp, nplNT and nvm; msb and notNT join 12:17-18
    (3 and 12), the dragon at the sea opening their 13:1, as it opens nguNT's (11); mpmNT, msk and mxqNT give it at
    the end of their 12:17 (2, 4 and 7); and mksNT, mtoNT, mxpNT, ncjNT and ntpNT have no 12:18, their 13:1 opening with
    the writer by the sea. Verses the source gives together are shown together, with the source's own numbers beside
    them. Brackets that open in one verse and close in another: Luke 7:29-30 (msb), Acts 1:18-19 (mtoNT) and Mark 7:3-4
    (mxpNT), each one pair of parentheses around an explanation; a whole verse in brackets: only msb's Acts 8:37 (3
    above). Short explanations in parentheses inside a verse, the translations' own, are named under each text (mpmNT,
    msb, msk, mtoNT, mxpNT, mxqNT, ncjNT, nguNT, notNT, nplNT, ntpNT, nvm); mksNT, myy and ngp have none. None has square
    brackets.

17. **Joined cells that give one verse's words, and verses not in the text.** Where a source numbers a verse most modern
    translations leave out together with its neighbour but, by its words, gives only one of the two, the cell is shown as
    the source numbers it (its own numbers beside it), and the text's note names it. Read by their words, without a
    fluent reader:
    - mpmNT: Mark 7:15-16 holds 7:15 only (ends "―kachi ya.", no "ears to hear"); John 5:3-4 holds 5:3 only (the sick
      lying there; no waiting, no angel).
    - msb: Luke 17:35-36 holds 17:35 only (the two women grinding); Luke 23:16-17 holds 23:16 only; John 5:3-4 holds 5:3
      only (no angel).
    - nvm: Mark 9:43-44 and 9:45-46 hold 9:43 and 9:45 only (the hand, the foot, the fire; the worm is in its 9:48,
      "ire nifun iji buba aoik"); Acts 15:33-34 holds 15:33 only (nothing of Silas staying). Its Acts 24:5-8, one verse,
      holds all four verses' words, Lysias ("e bomana Raisias") among them.
    - ntpNT's Mark 9:43-48 is a real join (14 above).
    - Not in the text, shown as missing: mxqNT's John 5:4 (7), nplNT's six (13), and msk's John 7:53 (its words opening
      its 8:1; 4). notNT's Romans 16:24 holds other words (12).
    The other texts number every such verse on its own, with its own words.

**Held at the screen, not imported** (from the new screen of nkoNT to priNT, and the four found before nii):

- **Typed references, or English clock times:** nrz (Lala: "Ex 12: 46, Num 9: 12," typed at the end of John 19:36; and
  parentheses across John 5:3-4, Acts 1:18-19 and 24:6-8), nou (Ewage-Notu, passed over as Wala was in wave 11: clock
  times in English inside verses, "9 A.M." and "3 P.M." in Mark 15:25, 15:34, Luke 23:44, Acts 2:15 and 3:1; also "(-)"
  for James 4:16 and a clause typed twice in Romans 1:32).
- **"(-)" in place of a verse:** nsn (Nehan: Luke 17:36, John 5:4, Acts 28:29 and 1 Corinthians 9:14); otherwise clean
  at the screen. It could come in with a note, as wave 10's Kaiwá, Kwoma and Mountain Koiali did.
- **Its files call books a draft:** oboNT (Obo Manobo: the `\id` lines of 2 Corinthians, "initial draft", and
  Revelation, "Revised Draft").
- **`\vp`/`\va` numbers, or words under a heading after Mark 16:20** (the shorter ending, opening "[" or "[(9)"): ons
  (Ono), oodNT (Tohono O'odham), prfNT (Paranan).
- **Square brackets that don't close in the same verse** (by the screen's count, not yet read; often around Mark 16:9-20
  or John 7:53-8:11): nkoNT, ong, pahNT, pirNT, otsNT, priNT (which also has 1,975 verses with unusual marks).
- **Not read far enough to list as clean:** opm, oteNT, otqNT, plsNT, mjcNT (small letters after a full stop: 93, 115,
  61, 32 and 9 verses, to read), paoNT, plu, pohNT (figures in parentheses in 135, 131 and 63 verses, to read; plu also
  has words under a heading at the end of 1 Corinthians 12), mioNT (35 stretches typed twice in a verse, to read).
- **Clean at the screen, not yet taken** (for a later wave; each still needs the full checks): nwi, otmNT, otnNT,
  padNT, poiNT, ppo (CC BY-ND 4.0 by eBible's list), pioNT, mizNT, mcr. To look at when they come up: nwi, pioNT,
  mizNT and mcr set explanations across two verses in one pair of parentheses (nwi: Mark 7:3-4, John 2:21-22,
  11:51-52, Ephesians 4:9-10); padNT has 14 in-verse repeats and ppo 9, to read.
- **Could come in with Mark 16 left out** (the wave 5 rule), not imported: abx (Inabaknon) and jvnNT (Caribbean
  Javanese), each with a heading after Mark 16:8 or 16:20 that holds a bracket.

## Shown as published, wave 13 (15 texts shown, more held at the screen)

These texts are under CC BY-NC-ND 4.0 (fourteen) or CC BY-ND 4.0 (Folopa, ppo), which allow no changes, so nothing below
was fixed: every fault is listed and left as published (docs/shown-as-published.md). Each is the only text in its
language on eBible.org (in the copy of eBible.org's translations list fetched for wave 12 on 2026-12-31), in a language
Verses Across didn't have, and each is the New Testament only. The first nine are wave 12's list of texts clean at its
screen (mcr, mizNT, nwi, otmNT, otnNT, padNT, pioNT, poiNT, ppo), now used up, and the tenth is Nehan (nsn), held at
wave 12's screen for its "(-)" and taken here with a note, as wave 10's Kaiwá, Kwoma and Mountain Koiali were; all ten
were screened again with the same checks. The other five come from a new screen, done the way wave 12's was, of the
next twenty-three candidates in id order after priNT (ptp to sim) and two texts that sort earlier but were in no earlier
wave's list (nclNT, between ncjNT and nii, in no screen; poeNT, screened in wave 12 but not named), taken in id order
with no flag or only flags that proved on reading to be the text's own: Michoacán Nahuatl (nclNT, glosses in
parentheses), San Juan Atzingo Popoloca (poeNT), North Bolivian Quechua (qulNT), Panao Huánuco Quechua (qxhNT, figures
in parentheses after number words, and round brackets around readings most modern translations leave out, as Fore's in
wave 9) and Buglere (sabNT). Huaylas Ancash Quechua (qwhNT), which comes between qulNT and qxhNT, and Rikbaktsa (rkbNT),
between qxhNT and sabNT, were held (below). alqALGNT and micMIQNT, which sort earlier and are in no earlier wave's list,
were passed over for the Bible Society terms on their pages (docs/shown-as-published.md, the licence table). The screen compared every book of
eBible.org's plain-text file against the publisher's USFM, before import, and counted or flagged verses divided into a
and b, `\vp` and `\va` numbers, references typed into verses, "(-)" in place of a verse, unusual marks, unbalanced
brackets and brackets that open in one verse and close in another, brackets in headings, words standing under a heading
after a chapter's last verse, open footnote and cross-reference marks, English words inside verses (single words, runs
of three and clock times), the last verse of every book (for closing lines), combining marks, a stretch of words typed
twice inside one verse, a small letter after a full stop, `\id` lines that call a book a draft, and (new here) invisible
characters (zero-width joiners and spaces, soft hyphens) and every figure inside a verse, read against the number words
beside it.

Every copyright page was read on eBible.org and again in the copr.htm inside the USFM download (the same text in all
fifteen). All 35 screened downloads were fetched again on 2026-12-31, after eBible.org's rebuild of 2026-12-25; the
fifteen already cached were byte-identical. Then, for the fifteen taken: the full compare after import (every book of all
15 identical to the publisher's USFM, whitespace ignored), a spot check of 200 verses each (200/200 in every one; and
every cell the map moves, joins or labels, 1,568 in all, holding exactly the USFM verses sent to it), the leftover scan
(figures only: nsn 2 Corinthians 11:24, ppo Hebrews 3:17, poeNT Revelation 1:1, qxhNT's figures and sabNT's "(666)"), a
scan of every verse for combining marks (for the reader's letter spacing), a list of every bracket that opens in one
verse and closes in another or holds a whole verse (under 16 below), the in-verse repeat scan (read: the translations'
own linking of sentences, lists and refrains, with one possible slip named under 2), the small-letter scan (read: the
slips named under 11 and 12), the repeated-verse check (no runs of repeats in any of them; all 35 single repeats were
read: parallels, quotations, refrains and retellings, and allowed), a look at the longest verses against the KJV
(fuller renderings of their own verse), a comparison with the KJV verse grid (every KJV verse has a cell in 14 of the
15; ppo under 10), and a reading by their words of every cell where the source numbers one of the verses most modern
translations leave out (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26, 15:28, Luke 17:36, 23:17, John 5:4,
Acts 8:37, 15:34, 24:7, 28:29, Romans 16:24) together with its neighbour (32 cells), of each such verse the source
numbers on its own (by its opening words, which found qxhNT's Luke 17:36, under 14), and of each the source leaves out
or prints as "(-)" (19). Closing lines were told apart from each text's "Amen" by reading the words each gives where the
KJV has "Amen" inside a book (Matthew 6:13, Romans 1:25, 9:5, 11:36, 15:33, Galatians 1:5, Ephesians 3:21, 1 Timothy
1:17, Revelation 1:6, 5:14, 7:12, and the "Amen" of 1 Corinthians 14:16), and only book endings are counted. 2
Corinthians 13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were read by their words in all 15 before the maps were
written; no fluent reader was available, so they were read by their names, loanwords, the words each uses elsewhere in
the chapter and the shape of each verse against the KJV's. "Left out" means Verses Across leaves it out (footnotes,
cross-references, headings); no words are. No fluent reader has checked any of these.

1. **mcr (Menya): joined cells, Revelation 12.** Fifteen cells where it numbers a verse most modern translations leave
   out together with its neighbour are named under 17. It gives Revelation 12:17-18 as one verse, shown under 12:17
   ("17–18"), holding the war on the rest of her offspring and, at its end, the dragon ("qämakä iqu", as in its 12:17)
   standing by the sea ("eqä-huäŋä", the word its 13:1 uses); its 13:1 opens with the writer seeing the beast while the
   dragon stands there. Its "Ii naqä-qakui." and "Ii naqä-qakuä eä, qäyä äpmetänä." (the words its Romans 1:25,
   Galatians 1:5, Ephesians 3:21 and Revelation 1:6 give where the KJV has "Amen") end several books: the verse's own.
   It sets asides and explanations in round brackets in 32 verses, the translation's own: four whole verses (John
   19:35, 20:9, Ephesians 5:12, Revelation 16:15), three pairs across two verses (Mark 7:3-4, Acts 1:18-19, 1 Corinthians
   15:9-10), the rest inside a verse (as Mark 13:14, to the reader; "(11 kilomita)" in Luke 24:13). It writes many
   numbers as figures ("12", "5,000"), as its own. The copyright page names no translator, so the credit names the
   copyright holder, Wycliffe Bible Translators, Inc.; the page gives the New Testament's title in Tok Pisin too
   ("Nupela Testamen long tokples Menya long Niugini").
2. **mizNT (Coatzospan Mixtec): possible closing lines, a possible slip.** Sixteen books end their last verse with words
   of the writer that stand apart from its "Amen" ("Kuan tsi koo na kōo", as Romans 1:25 and Galatians 1:5 give it): "Kuan tsī koo é kāꞌán u ni ntō." (2 Corinthians, Galatians, Ephesians, Philippians, Colossians, 2 Peter,
   2 and 3 John, Jude), the same with "xuꞌu é Pablú u" naming Paul (1 Corinthians), "Kuan tsī kaa é kāꞌán u ni ntō."
   (Mark), and "Sáꞌa tsī é kāꞌán u ni ntō." or the like (1 Thessalonians, 2 Timothy, Philemon, Hebrews, 1 John; the same
   words end the letter in Acts 23:30 and the angel's words in Matthew 28:7). They may be closing lines, and are shown in
   that verse, as published; its note says so. 1 Thessalonians 3:6 reads "... ntánakaʼan ntō ntɨ́, e dóo ntio nto ntɨ́, e
   dóo ntio nto é nākiní taʼan o ...", the words "ntɨ́, e dóo ntio nto" twice running: a possible slip, left as published
   and named in its note. It writes the glottal stop with "ꞌ" (U+A78C) in most verses and with "ʼ" (U+02BC) in 350
   (most of 1 Thessalonians, and some in Matthew, Mark, Luke, John, Acts and Revelation), as published; they look alike.
   It sets short explanations in round brackets in 24 verses (as Matthew 1:3 "(dɨꞌɨ ñā ne, Tamaa nani ña)", naming
   Tamar), one whole verse (John 4:8) and one pair across Mark 7:3-4, the translation's own. Its Revelation has no
   12:18: its 13:1 opens "Ntītsí u nú ñutɨ diñɨ ntute ñúꞌu san, ..." (I stood at the edge of the sea), the writer.
3. **nsn (Nehan): "(-)", 2 Corinthians 13.** It prints "(-)" in place of four verses, and their words are nowhere in
   its text: Luke 17:36 (its 17:34-35 give the two in one bed and the two women grinding, nothing of the field), John
   5:4 (its 5:3 ends with the sick waiting, nothing of the angel), Acts 28:29, and 1 Corinthians 9:14, a verse most
   modern translations keep (that those who preach the gospel should live by it), whose words are in neither its 9:13
   (the temple workers and the altar) nor its 9:15. All four are shown as published, "(-)" under their own number, and
   its note names them; the "(-)" in 1 Corinthians 9:14 is a known fault, worth telling the publisher. Six joined cells
   are named under 17. 2 Corinthians ends at 13:13: its 13:12 is the greeting of one another, and its 13:13 holds the
   greeting of God's people and the grace (the KJV's 13:13-14), shown as 13:13-14 with its own number. Its Revelation
   12:18 ("Inggonor soi e tur i tektekener laur.", the dragon, "soi" as in its 12:17, at the edge of the sea, "laur" as
   in its 13:1) is shown with 13:1. "O mana tun." (its Romans 11:36, Galatians 1:5 and 1 Corinthians 14:16 "Amen") is
   the verse's own. It gives clock times with its own word "kilok" ("nar 9 kilok", Matthew 20:3; Mark 15:25) and money
   in "kina", the translation's own words, not English. It sets explanations in round brackets in 34 verses (four of
   them the "(-)"; one figure, "(39)" in 2 Corinthians 11:24; one whole verse, Luke 23:19; the rest meanings of words,
   as Mark 5:41). The copyright page names the translator as "Wycliffe Bible Translators", without "Inc.", and so do its
   credit and its row in LICENSES.md.
4. **nwi (Southwest Tanna): brackets, Acts 15:34.** It sets words in square brackets in 55 verses (56 pairs, each
   opening and closing in the same verse), words that explain (as "[in e nɨsiaiyen kape narmamə]" in Matthew 6:2, 6:5,
   6:16), and round brackets in 70 verses: twelve whole verses (Mark 9:6, Luke 2:2, 23:19, John 4:2, 4:44, 6:71, 18:32,
   19:35, 20:9, Acts 7:25, 8:16, 21:29), four pairs across two verses (Mark 7:3-4, John 2:21-22, 11:51-52, Ephesians
   4:9-10), the rest meanings and asides inside a verse (as Matthew 1:23, the meaning of Emmanuel). All are the
   translation's own; none encloses a verse most modern translations leave out, and its note names the square brackets.
   Its Matthew 17:20-21 holds both verses' words (the fasting and prayer stand inside it), and its Acts 15:34-35 holds
   the words of 15:35 only (under 17). Its Revelation 12:18 ("Algita a rɨmavən marer apa ye nɨpakɨr apa ye tahik.", the
   dragon, "Algita" as in its 12:17, at the shore of the sea, "tahik" as in its 13:1) is shown with 13:1. Its "Amen" is
   the verse's own. The copyright page's copyright line gives 2011 and its "Copyright Information" line 2012; the credit
   copies both.
5. **otmNT (Eastern Highland Otomi): possible closing lines, Luke 2:21.** Twenty-four books (Mark, Luke, John, Romans to
   Hebrews, and 1 Peter to Revelation) end their last verse with "Nɛ hønt'a dí xi ahʉ ya." or the like ("...
   dá xi ahʉ ya.", "... dí xi'a ya."; Philippians and Titus add "nɛ hønt'a gam bɛ̨mhbʉ a ya"). The same words close
   the Lord's Prayer in Matthew 6:13 ("Nɛ hønt'a dí xi'ahe ya."), where the KJV has "Amen", while the "Amen" of its
   letters is "Nɛ hønt'a gam bɛ̨mhbʉ a ya." (Romans 9:5, 11:36, 15:33, Ephesians 3:21, 1 Timothy 1:17, Revelation 1:6),
   its 2 Corinthians 13:11 opens "Nuya hønt'a dí xi'ahʉ ya" for the KJV's "Finally", and the same words end the
   letters inside Acts (15:29 "Nɛ hønt'a dí xi ahe ya,", 23:30 "Nɛ hønt'a dá xi'a ya,"): they may be closing lines, and
   are shown in that verse, as published; its note says so. Matthew, Acts and James end without them. Its Luke 2:21
   writes its word for God "0ją", with the figure 0 for the letter O ("... rám 'bɛhni 0ją a ra María ..."), in the USFM
   and the plain-text file alike: a slip, left as published and named in its note. Its Revelation has no 12:18: its
   13:1 opens "Nɛ bi mba bim 'bäpʉ ja ndenthe a ra jąrga zįthu." (the dragon went and stood at the sea's edge), and then
   the writer, named ("nugä dra Xuuagä"), sees the beast. It has no brackets.
6. **otnNT (Tenango Otomi).** "Da̱ ngu̱t'a̱tho." (the words its Matthew 6:13, Romans 1:25 and Galatians 1:5 give where
   the KJV has "Amen", and its 1 Corinthians 14:16 for the "Amen" said) ends most books: the verse's own. 1 John 5:21 ends
   "Da ngu̱t'a̱tho.", without the line under the first "a" that every other ending has: a possible slip, left as published
   and named in its note. Its Revelation has no 12:18: its 13:1 opens "Dá̱ m'mäcä p'ʉ ja ra̱ nenga̱ ja̱the p'ʉya." (I stood at the edge of the sea), the
   writer. It sets two asides to the reader in round brackets (Matthew 24:15, Mark 13:14), the translation's own.
7. **padNT (Paumarí): closing lines.** Twenty-one books end their last verse with a closing line naming the writer:
   "Hari ida vani oamani Mateus kavarani anokhomi'ini." and the like after Matthew, Mark and Luke, "... Lucas athi
   anokhomini." after Acts, "... Paulo athi anokhomi'ini." or "... kodivarani anokhomi'ini. Paulo athi hida." after 1
   and 2 Corinthians, Galatians, Ephesians, Philippians, Colossians, 1 Thessalonians and Titus, "... Tiago
   ...", "... Pedro ..." (1 and 2 Peter), "... kodivarani, João athi hida." (2 and 3 John), "... Judas ..." and, after
   Revelation, "Hari ida vani oamani. Nimania ida Joãoa binokijora'iki ...". 1 and 2 Timothy end with the writer's
   name alone: "Paulo athi hida." and "Paulo athi anokhomi'ini hida." 2 Thessalonians, Philemon and Hebrews end with "Hari ida vani oamani kodivarani." or "...
   athi anokhomini." without a name; "Hari ida vani oamani" ("that is all", it seems) also closes the Lord's Prayer in
   Matthew 6:13 and the doxology of Hebrews 13:20-21, where the KJV has "Amen" (its own "Amen" is "Nimania hida
   binofiki", Romans 1:25, 9:5), ends the letters inside Acts (15:29, 23:30) and opens Hebrews 10:19 ("Hari ida vani
   oamani, oigamina."), so those three may be closing lines. John,
   Romans and 1 John end without one. All are shown in that verse, as published; its note says so. Its Revelation 12:18
   (the dragon, "mabidiri fori hiki" as in its 12:17, standing on the shore of the sea, "'dako karaho" as in its 13:1) is
   shown with 13:1. Its Luke 17:35-36, one verse, holds both verses' words (the women grinding, then the men, "ida" and "ada"),
   and its note says so. It
   sets explanations in round brackets in 14 verses (meanings of names and words, as Matthew 1:22 Emanuel and Mark 5:41),
   one with a figure: Revelation 21:16 gives the measure in Portuguese words and a figure, "dois mil e duzentos (2.200)
   quilômetros", the translation's own. It writes many numbers as figures ("12", "5 mil").
8. **pioNT (Piapoco): 3 John, invisible marks.** It numbers 3 John 13-14 as one verse (much to write, not with ink,
   hoping to see him and talk: both verses' words), shown as one cell, and the words it numbers 3 John 15 (the peace and
   the greetings) follow as a row of their own with "15" beside them, as Mansaka's in wave 12. A zero-width joiner
   (U+200D), invisible on screen, follows the dash that opens speech ("—‍") in 1,400 verses (2,477 times); kept, as
   published, as Chiquihuitlán Mazatec's in wave 11, and named in its note. "Báisíta, amén." is its "Amen": the verse's
   own. Its Revelation has no 12:18: its 13:1 opens "Néeseté nuicáca màanu ibàlùacawa manuíri úni icàinalená íinata, ..."
   (then I saw the dragon, "màanu" as in its 12:17, standing at the edge of the great water), and then the beast. It
   sets meanings of words in round brackets in 23 verses (as Matthew 1:23, 27:46), one pair across Mark 7:3-4, the
   translation's own. Its Mark 7:15-16 is under 17.
9. **poiNT (Highland Popoluca): closing lines.** Every book ends its last verse with "Jemum cuyaj.", after "Amén." (its
   "Amen", Matthew 6:13, Romans 1:25, 9:5) where a book has one; the words stand once more, in the story (Acts 5:36, at
   the end of Theudas' followers), and nowhere the KJV has "Amen": a closing line, shown in that verse, as published; its
   note says so. Its Revelation has no 12:18: its 13:1 opens "Ɨch ate̱ñ jém lamar aŋna̱ca ..." (I stood at the edge of
   the sea), the writer. It sets asides in round brackets in 10 verses (as Matthew 9:6, Mark 2:10, and the value of a
   talent, "(tu̱m talento ivale seis mil tumiñ de plata)" in Matthew 25:15, partly in Spanish), the translation's own.
10. **ppo (Folopa, CC BY-ND 4.0): sixteen verses not in the text.** None of the sixteen verses most modern translations
    leave out is numbered in its text (no verse number at all: Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26,
    15:28, Luke 17:36, 23:17, John 5:4, Acts 8:37, 15:34, 24:7, 28:29, Romans 16:24), so each is shown as missing, and its
    note says so, as Southeastern Puebla Nahuatl's in wave 12. Its 3 John ends at 14, as the KJV's does (the hope to see
    him, the peace and the greetings in its 14). Its Revelation 12:18 ("Téró, kale disó kaae wuli a̧ fóló, wȩi fókumó
    daalepó.", the dragon, "disó" as in its 12:17, at the sea, "wȩi" as in its 13:1) is shown with 13:1. "Mo kée,
    téyó̧póló yae." (its Romans 9:5 and 1 Corinthians 14:16 "Amen") is the verse's own. It writes many numbers as
    figures, and clock times with its own word "kilok" ("3- kilok", Matthew 27:46), not English. It sets meanings of
    names in round brackets in four verses (John 1:42, 9:7, 1 Corinthians 1:12, 3:22) and figures after the words in two
    ("(100,000,000)" in Revelation 5:11, "(200,000,000)" in 9:16), the translation's own. The copyright page names no
    translator, so the credit names the copyright holder, Wycliffe Bible Translators, Inc.; the page calls the language
    "(Folopa)" and its title "the Falopa Language", so the native-name column reads "Falopa".
11. **nclNT (Michoacán Nahuatl): glosses in parentheses, slips.** It sets words in round brackets in 531 verses (590
    pairs): 528 single words, most glossing the word before them in Nahuatl or Spanish ("pin cielo (ilhuicac)", "majlacli
    (diez)", "(ilhuil)", "(tepel)"), and longer explanations in the rest (as Matthew 1:20, 2:4), with one pair across
    Mark 7:3-4. All are the translation's own, and its note says so. Two sentences open with a small letter after a full
    stop (Matthew 21:46 "... nepa cataloaya. yehuanten quineltocaloaya ...", 22:23 "... sequin saduceos. yehuanten
    quijtulo ..."), in the USFM and the plain-text file alike: left as published, and named in its note. Its "Amen" is "Yoje
    ma ye" or "Yojque ma ye" (Romans 1:25 "yoje ma ye"; Matthew 6:13 "Yojque ma ye", Galatians 1:5 "yojque ma ye"), and one of them
    ends most books: the verse's own. Hebrews 13:25 ends "Yoque ma ye.", the only such spelling: a possible slip, left as
    published and named in its note. Its Revelation has no 12:18: its
    12:17 ends "Huan in cuhual moquetzac pani ixalipan in al huejcalan." (and the dragon stood on the sand of the sea).
    Its Revelation 21:16 gives "2.200 kilómetros".
12. **poeNT (San Juan Atzingo Popoloca): closing lines, stray figures, a slip.** Twenty-one books (John, Acts, Romans to
    James, 2 Peter, 1 and 2 John, Jude) end their last verse with "Ó tjen.", in all but Acts and James after "Amén.", its
    "Amen" (Matthew 6:13, Romans 1:25 and the rest); the same words close the letter in Acts 23:30: a closing line, shown
    in that verse, as published; its note says so. Its John 1:1 opens with the figure "12" joined to the first word
    ("12A̱ ntá tí xrankíxixín ...") and its Revelation 1:1 with "18" ("18 Kaín tí nkehe ..."), in the USFM and the
    plain-text file alike: a reader sees them before the verse's first word, as Jalapa de Díaz Mazatec's "21" in wave 11.
    Its Hebrews 1:5 has a small letter after a full stop ("... tí jaha ijie. la ko kja̱xin ntáchrohya Dios ..."). All
    three are left as published and named in its note. A zero-width no-break space (U+FEFF, invisible) ends 108 verses in
    its files (the last verse of many chapters); the import, which trims white space at the ends
    of verses, doesn't keep it, and nothing visible changes. It sets explanations in round brackets in 12 verses (as John
    4:9, 9:7; one pair across Mark 7:3-4) and in square brackets in two (Acts 16:10 "[Janhan tí chꞌín Lucas ikjinni tí
    xroon i ...]", naming Luke as the writer of the book; Revelation 12:3, on the dragon), the translation's own. 3 John
    13 ends without a full stop and 14 goes on from it, as published. Its Revelation has no 12:18: its 13:1 opens "Tí
    kjuakꞌé chrínta nta̱yaon ..." (standing at the edge of the sea; by the verb's form, it seems, the dragon, not the
    writer, who then sees the beast, "kꞌuíkua̱n"), which can't be settled without a fluent reader.
13. **qulNT (North Bolivian Quechua).** "Ajina cachun." (its Matthew 6:13, Romans 1:25 and the rest "Amen") ends every
    book but 2 and 3 John: the verse's own. Its Revelation 12:18 ("Supay dragontaj kocha cantopi sayaycorkan.", the
    devil dragon standing at the sea's edge) is shown with 13:1. It sets meanings of words and asides in round brackets
    in 31 verses (as Matthew 1:23; John 4:2, a whole verse; one pair across Mark 7:3-4), the translation's own. It joins
    one place only, James 2:2-3.
14. **qxhNT (Panao Huánuco Quechua): closing lines, brackets, Luke 17:36, a figure.** Sixteen books (1 and 2
    Corinthians, Ephesians to 2 Timothy, Titus, Hebrews, James, 1 Peter, 1, 2 and 3 John) end their last verse with
    "Chayllana." ("that is all"), which stands nowhere else, apart from its "Amen", "Chaynuy caycullächun" (Romans 1:25,
    9:5, 11:36, Galatians 1:5, and 1 Corinthians 14:16 for the "Amen" said): a closing line, shown in that verse, as
    published; its note says so. Philemon 25 opens "Chayllata cartacallämü." and Revelation 22:21 "Chayllata
    willapärij." (the letter inside Acts, 15:29, ends "Chayllata cartacamü."): they may be closing words, set before the
    grace, and are shown as published; its note says so. Round brackets stand around readings most modern translations leave out or mark:
    Matthew 17:21 and Acts 8:37 (whole verses), Luke 22:43-44 (from 22:43 to the end of 22:44), the opening of 23:34
    ("Father, forgive them"), the end of 24:36 ("Peace to you"), 24:40 (a whole verse), the end of 24:42 (the
    honeycomb) and 24:51-52 (from inside 24:51 to inside 24:52), with no note to explain them; its note says so, as
    Fore's in wave 9 and Masbatenyo's in wave 12. Three more pairs hold explanations (Matthew 16:18, the meaning of
    Peter's name; John 3:24, a whole verse; John 4:25). Its Luke 17:36, numbered on its own, holds by its words the
    disciples' question "¿Maymantaj cutimuj aywanqui?" (the opening of the KJV's 17:37), and its 17:37 Jesus' answer;
    nothing of the two in the field: kept as the source numbers it, and named in its note, as Nomatsiguenga's Romans 16:24
    in wave 12. It gives figures after number words in parentheses in 137 verses (174 figures), each read against its
    words: all agree but Matthew 26:53, "ćhunca ishcaywan (20)" ("ten and two", as its "(12)" everywhere else), where the
    KJV has "twelve legions"; a slip, left as published and named in its note. (Revelation 21:16's "(444)" agrees with its
    words, "four hundred and forty-four" leagues.) Its Revelation 12:18 ("Pugush curu jatun lamar yacu cantunćhüna
    ićhicuycuran.", the serpent of its 12:17 standing at the edge of the great sea, "lamar yacu" as in its 13:1) is shown
    with 13:1. It marks speech with «» and ‹›, as published.
15. **sabNT (Buglere): closing lines, Revelation 12-13.** Twenty-one letters (Romans to Jude) end their last verse with a
    closing line, "Geru ai ene ulita cha Pablo chada degangu ba ulita kwian Chubenu una Romage alin. Che kle meni." and
    the like, naming the writer in seventeen (Pablo in Paul's thirteen, Santiago, Pedro, Simón-Pedro, Judas) and "cha"
    (I) without a name in Hebrews and 1, 2 and 3 John; "Che kle meni." also closes the letters in Acts 15:29 and 23:30, and
    its "Amen" is "Ene nobi" (Romans 15:33, Ephesians 3:21, 1 Timothy 1:17, Revelation 1:6). Shown in that verse, as
    published; its note says so. Its Revelation 12:18 ("Boidu ene ulita gire lle jorisi kare jo jimo ble kagda giti
    manade.", the dragon, "lle jorisi kare" as in its 12:17, going to the seashore) stands on its own, and it numbers its
    13:1-2 as one verse; the two are shown together, under 13:1-2, with its own numbers "12:18, 1–2" beside them. It gives
    the number of the beast in Spanish words and a figure, "seiscientos sesenta y seis (666)" (Revelation 13:18, 15:2),
    and sets round brackets in 32 verses (52 pairs): most name people (as "(ama Zebedeo kirolla)" in Matthew 10:2),
    others hold asides and meanings (as Matthew 1:23, Mark 7:11, John 4:2, Revelation 11:2-3) or the "(666)", all the
    translation's own. It gives every one of the sixteen verses most modern translations leave out under its own number.
16. **Every one: 2 Corinthians 13, 3 John and Revelation 12-13, read in all 15; brackets.** 2 Corinthians 13:12-14 give
    the greeting of one another (or the kiss), the greeting of the saints and the grace apart, as the KJV does, in all
    but nsn (3 above). 3 John 15, the peace and the greetings, is shown with 14, as in English numbering, in all but
    pioNT (8), whose 15 follows as a row of its own, and ppo (10), which ends at 14 as the KJV does. Revelation 12:18,
    the dragon at the sea, is shown with 13:1, as the KJV counts it, in nsn, nwi, padNT, ppo, qulNT and qxhNT, and with
    sabNT's joined 13:1-2 (15); mcr joins 12:17-18 (1); nclNT gives it at the end of its 12:17 (11); it opens otmNT's and
    pioNT's 13:1 (5 and 8), and may open poeNT's (12); and mizNT, otnNT and poiNT have no 12:18, their 13:1 opening with
    the writer by the sea. Verses the source gives together are shown together, with the source's own numbers beside
    them. Brackets that open in one verse and close in another: Mark 7:3-4 (mcr, mizNT, nwi, pioNT, nclNT, poeNT, qulNT),
    Acts 1:18-19 and 1 Corinthians 15:9-10 (mcr), John 2:21-22, 11:51-52 and Ephesians 4:9-10 (nwi), each one pair of
    round brackets around an explanation, and qxhNT's Luke 22:43-44 and 24:51-52 (14); whole verses in round brackets:
    mcr's four, mizNT's John 4:8, nwi's twelve, qulNT's John 4:2, qxhNT's four (Matthew 17:21, Luke 24:40, John 3:24,
    Acts 8:37). Square brackets only in nwi (4) and poeNT (12). Short explanations in parentheses inside a verse, the
    translations' own, are named under each text; otmNT has none.

17. **Joined cells that give one verse's words, and verses not in the text.** Where a source numbers a verse most modern
    translations leave out together with its neighbour but, by its words, gives only one of the two, the cell is shown as
    the source numbers it (its own numbers beside it), and the text's note names it. Read by their words, without a
    fluent reader:
    - mcr: Matthew 17:20-21 (faith like a mustard seed; no prayer and fasting), 18:10-11 (the angels who see the
      Father's face; nothing of the Son of Man saving the lost), 23:13-14 (one "woe", shutting the kingdom; nothing of
      widows' houses), Mark 7:15-16 (ends "ätukqe", "he said"; no ears to hear), 9:43-44 and 9:45-46 (the hand and the
      foot, each as its 9:47 gives the eye; nothing of the worm), 11:25-26 (forgiving when you pray; nothing of the
      Father not forgiving), 15:27-28 (the two robbers; nothing of the Scripture fulfilled), Luke 17:35-36 (the two women
      grinding only), 23:16-17 (chastise and release him), John 5:3-4 (the sick lying there; no angel), Acts 8:36-37
      (the water and the question only), 15:33-34 (sent back in peace; nothing of Silas staying) and Romans 16:23-24
      (Gaius, Erastus and Quartus; no grace) hold the first verse's words only; Acts 24:6-8 holds 24:6 and the end of
      24:8 ("si tqä-täuä ique yatŋqä ävätnä ...", examine him yourself), nothing of Lysias. Its Acts 28:29 is its own
      verse.
    - nsn: Matthew 18:10-11, Mark 7:15-16, 9:43-44 (the hand and the fire that never goes out; the worm only in its
      9:47-48), 9:45-46, Luke 23:16-17 and Acts 15:33-34 (Judas and Silas sent back in peace) hold the first verse's words
      only. Its Luke 17:36, John 5:4 and Acts 28:29 are "(-)" (3 above).
    - nwi: Acts 15:34-35 holds 15:35's words only (Paul and Barnabas staying on in Antioch, teaching), as Kayabí's in
      wave 11. Its Matthew 17:20-21 holds both verses' words.
    - padNT: Luke 17:35-36 holds both verses' words (7 above). pioNT: Mark 7:15-16 holds 7:15 only (ends "—‍íimaca yái
      Jesúsca.", said Jesus).
    - qxhNT: Matthew 18:10-11, Mark 9:43-44 (the fire that never goes out, nothing of the worm), 9:45-46, Luke 23:16-17,
      John 5:3-4 (no angel), Acts 28:28-29 (nothing of the Jews departing) and Romans 16:23-24 (Gaius, Erastus and
      Quartus; no grace) hold the first verse's words only. Its Luke 17:36 holds other words (14).
    - Not in the text, shown as missing: ppo's sixteen (10). Shown as "(-)": nsn's four (3).
    The other texts number every such verse on its own, with its own words.

**Held at the screen, not imported** (from the new screen of ptp to sim, and the re-screen):

- **Brackets that open in one verse and close in another, or unusual bracket marks:** qwhNT (Huaylas Ancash Quechua:
  corner brackets "˻ ˼" in 86 verses, around Mark 16:9-20, John 5:3-4 and 7:53-8:11 across verses, around the variant
  verses, and around words that are not variants, such as all of 2 Corinthians 13:14 and "˻riquecurqä˼" in Revelation
  12:18, with no note to say what they mark; its copyright page also names Bible League International). By the screen's
  count of square brackets, not yet read: ptp, quhNT, qvhNT, qvmNT, qvnNT, sgb (Mark 16:9-20, Acts 24:6-8), sgz, sim
  (which also has replacement characters, "�", where its quotation marks should be).
- **Words under a heading after a book's last verse:** rkbNT (Rikbaktsa: Colossians, 1 Timothy, Titus and 1 Peter end
  with a heading, "Deus pahasapywyky.", and words under it with no verse number), which could only be shown inside the
  last verse, where they would read as the verse (the wave 5 rule).
- **The plain-text file differs from the USFM in at least one book** (not read further; in qupNT, qvcNT, roo and sbe a
  bracket doubled or added): qufNT, qupNT, qvcNT, qvwNT, qvzNT, qxoNT (whose 2 Corinthians `\id` line also says "1st
  draft"), roo, sbe (also verses divided into a and b, and `\vp`/`\va`).
- **Not read far enough to list as clean:** ruf (Luguru, CC BY-NC-ND 4.0 by eBible's list: eleven sentences with a small
  letter after a full stop, as Mark 4:12 and Luke 1:50, and a copyright holder written "PBT_TWFTW").
- **Clean at the screen, not yet taken** (for a later wave; each still needs the full checks): seyNT (Secoya: one small
  letter after a full stop, Matthew 21:21 "Nuñerepa cayë. mësarute.", to name; three in-verse repeats, read as linking).
- **Passed over for their licence terms:** alqALGNT, micMIQNT (Bible Society terms: "for personal use only", up to 500
  verses).

## Shown as published, wave 14 (15 texts shown, 5 held after reading, more held at the screen)

These texts are under CC BY-NC-ND 4.0 (all fifteen), which allows no changes, so nothing below was fixed: every fault
is listed and left as published (docs/shown-as-published.md). Each is the only text in its language on eBible.org (in the
copy of eBible.org's translations list fetched for wave 12 on 2026-12-31), in a language Verses Across didn't have, and
each is the New Testament only. The first is Secoya (seyNT), wave 13's one text clean at its screen, screened again with
the same checks; the other fourteen come from a new screen, done the way wave 13's was, of the next forty-six candidates
in id order after sim (sjaNT to tuf), taken in id order with no flag or only flags that proved on reading to be the
text's own: Siona (snnNT), Siriano (sri), Sranan (srnNT), Southeastern Tepehuan (stpNT), Eastern Tamang (taj), Tatuyo
(tav), Ticuna (tcaNT), Huehuetla Tepehua (teeNT), Timbe (tim), Tiruray (tiy), Upper Necaxa Totonac (tkuNT), Tojolabal
(tojNT), Xicotepec de Juárez Totonac (tooNT) and Papantla Totonac (topNT). Salt-Yui (sll), Sirionó (srqNT), Seimat
(ssg), Tacana (tnaNT) and Nafe (tnk), which sort among them, were held after reading (below). No candidate that sorts
earlier was missed: every one before sjaNT is named in this file (taken, held or listed). The screen compared every book
of eBible.org's plain-text file against the publisher's USFM, before import, and counted or flagged verses divided into a
and b, `\vp` and `\va` numbers, references typed into verses, "(-)" in place of a verse, unusual marks, unbalanced
brackets and brackets that open in one verse and close in another, brackets in headings, words standing under a heading
after a chapter's last verse, open footnote and cross-reference marks, English words inside verses (single words, runs
of three and clock times), the last verse of every book (for closing lines), combining marks, a stretch of words typed
twice inside one verse, a small letter after a full stop, `\id` lines that call a book a draft, invisible characters
(zero-width joiners and spaces, soft hyphens) and (new here) the replacement character "�"; every figure inside a verse
was read against the number words beside it, and every chapter whose last verse number differs from the KJV's was read. In two of the fifteen (taj and tcaNT) words
stand under a heading after a chapter's last verse: the end of 1 Corinthians 12:31, under 6 and 8.

Every copyright page was read on eBible.org and again in the copr.htm inside the USFM download (the same text in all
fifteen). The forty-six new candidates were downloaded on 2026-12-31, after eBible.org's rebuild of 2026-12-25 (three,
snc, teeNT and tkuNT, were already in the cache from that day, and so was seyNT). Then, for the fifteen taken: the full compare
after import (every book of all 15 identical to the publisher's USFM, whitespace ignored), a spot check of 200 verses
each (200/200 in every one; and every cell the map moves, joins or labels, 1,120 in all, holding exactly the USFM verses
sent to it), the leftover scan (figures only: srnNT's and stpNT's figures in parentheses, taj's "६६६" in Revelation
13:18 and tcaNT's numbered lists under 8), a scan of every verse for combining marks (for the reader's letter spacing), a
list of every bracket that opens in one verse and closes in another or holds a whole verse (under 16 below), the in-verse
repeat scan (read: the translations' own linking of sentences, lists and refrains, with the possible slips named under
2, 11, 13 and 15), the small-letter scan (read: the slips named under 1, 2, 7, 8, 10, 13 and 15), the repeated-verse check (no runs
of repeats in any of them; all 61 single repeats were read: parallels, quotations, refrains and retellings, and
allowed), a look at the longest verses against the KJV (fuller renderings of their own verse, or verses the source gives
together, as Timbe's Luke 3:23-38 and Tatuyo's 1 Peter 2:4-8), a comparison with the KJV verse grid (every KJV verse has a
cell in 14 of the 15; tiy's John 7:53 under 11), and a reading by their words of every cell where the source numbers one
of the verses most modern translations leave out (Matthew 17:21, 18:11, 23:14, Mark 7:16, 9:44, 9:46, 11:26, 15:28, Luke
17:36, 23:17, John 5:4, Acts 8:37, 15:34, 24:7, 28:29, Romans 16:24) together with its neighbour (11 cells, under 17), and
of each such verse the source numbers on its own (by its opening words; tiy's Mark 9:46 and topNT's Mark 9:44 and 9:46 under 11 and 15). Closing lines were told apart from each text's "Amen" by reading the words each gives where the KJV has
"Amen" inside a book (Matthew 6:13, Romans 1:25, 9:5, 11:36, 15:33, Galatians 1:5, Ephesians 3:21, 1 Timothy 1:17,
Revelation 1:6, 5:14, 7:12, and the "Amen" of 1 Corinthians 14:16), and only book endings are counted. 2 Corinthians
13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were read by their words in all 15 before the maps were written; no
fluent reader was available, so they were read by their names, loanwords, the words each uses elsewhere in the chapter and
the shape of each verse against the KJV's. "Left out" means Verses Across leaves it out (footnotes, cross-references,
headings); no words are. No fluent reader has checked any of these.

1. **seyNT (Secoya): closing lines, Revelation 12, slips.** Mark, Luke, John and 1 Corinthians end their last verse with
   "Ca tëjihuë." ("I have finished speaking", it seems: its 2 Corinthians 13:11 opens "Deꞌoji, yure ca tëjihuë." for the
   KJV's "Finally", and the same words end the letters in Acts 15:29 and 23:30), apart from its "Amen", "Ja̱je paꞌija̱quë"
   (Matthew 6:13, Romans 1:25, 9:5, 11:36 and the rest), which ends most books: a closing line, shown in that verse, as
   published; its note says so. Matthew ends "... Deꞌoji. Ja̱je paꞌija̱quë." (and Luke "... Deꞌoji. Ca tëjihuë."), and "Deꞌoji." (it opens Luke 10:36 and Acts
   4:10 as a word that leads into speech) may be a closing word there; its note says so. It numbers Revelation 12:17-18
   as one verse, which holds by its words the dragon's anger and the war on the woman's offspring, nothing of the dragon
   standing at the sea; its 13:1 opens "Jai tsiaya mejahuëre nëcaquë ñahuë, ..." (I saw, standing on the sand of the
   great water, "-huë" the ending of "tëjihuë"), the writer. Shown under 12:17, with "17–18" beside it. Its Mark 9:19
   ends with a stray figure "2" after the closing quotation mark ("... Dajë̱ꞌë, tsihuaꞌëre.” 2"), and its Matthew 21:21
   has a small letter after a full stop ("Nuñerepa cayë. mësarute."), in the USFM and the plain-text file alike: left as
   published, and named in its note. Its Acts 10:7-8 says "Ja̱je paꞌini Cornelioje̱ deꞌoye cuasaquë" twice, the first time
   ending "pajiꞌi", the second going on "jëjo saopi" (sent): read as its linking of sentences. It sets asides in round brackets in three verses (John 1:42, 4:9, Acts 13:1), the translation's own. Its 3 John 15
   ends "... pa̱i ñapere yëquë cajeohuaꞌire yëquë cajeohuaꞌire ja̱ro paꞌicohuaꞌire pëpacaijë̱ꞌë caquë." (greet the friends
   by name), the words "yëquë cajeohuaꞌire" twice running: a possible slip, or its way of saying "each one"; named in its
   note.
2. **snnNT (Siona): Acts 15:34, Revelation 12, slips.** Its "Amen" is "Ja'nca raë'ë" (Matthew 6:13, Romans 1:25, 11:36,
   1 Timothy 1:17), and "Ja'nca raë'ë. Amén." ends most books: the verse's own; no closing lines. Its Acts 15:34-35 holds
   the words of 15:35 only (Paul and Barnabas staying in Antioch, teaching; nothing of Silas), under 17. It numbers
   Revelation 12:17-18 as one verse, which holds both verses' words: the war on the offspring and, at its end, the
   dragon going to the shore of the great water and standing there ("jai ziaya yëruhuana sani ëjoguë unji'i"; "ziaya"
   as in its 13:1); shown under 12:17, with "17–18" beside it. Its Acts 15:11 holds a stray figure "12" inside the
   verse ("... banica, 12 ai yo'o güeseye ..."), and its Matthew 1:13 gives the sentence "Abiud yua Eliaquim pë'caguë
   baquëña." twice running (Abiud begat Eliakim, twice), in the USFM and the plain-text file alike: left as published,
   and named in its note. Three sentences open with a small letter after a full stop (Luke 10:37 "baji'i. sehuobi.",
   12:56 "ruinja'ñe. ja'anre", Acts 13:1 "Zijequë. yequë"), named in its note. It writes 144,000 with a comma in
   Revelation 14:1 and with a point ("144.000") in 14:3, as published. It has no brackets.
3. **sri (Siriano): closing lines.** Twenty-four books end their last verse with "Iropãta ããrã." or "Iropata ããrã." (both
   spellings stand; "that is all", it seems: its 2 Corinthians 13:11 opens "Yaarã, iropãta ããrã yʉ mʉsãrẽ gojari." for
   the KJV's "Finally", and the same words end the letters in Acts 15:29 and 23:30), in twenty-one followed by the
   writer's name (Juan after John and 1, 2 and 3 John, Lucas after Acts, Pablo after Romans to Philemon, Pedro, Judas);
   Matthew, Mark and Hebrews without a name. Luke ends "Ãsũ ããrã. Irasũta ããrĩburo. Lucas", with the name alone. Its
   "Amen" is "Irasũta irirã!" or "Irasũta ããrĩburo" (Romans 1:25, 9:5, 11:36, 15:33, Galatians 1:5, Revelation 1:6).
   All are shown in that verse, as published; its note says so. James and Revelation end without one. Its John 5:3-4,
   one verse, holds both verses' words (the sick waiting, and the angel troubling the water), under 17. Its Revelation
   12:18 ("Pĩrũ dia wádiya tʉro eja, irogue yúmi.", the serpent, "pĩrũ" as in its 12:17, reaching the shore of the
   great water, "dia wádiya" as in its 13:1, and waiting there) is shown with 13:1. It sets asides in round brackets in
   six verses (as Matthew 24:15, Galatians 3:18), one of them naming Luke as the writer of Acts (Acts 16:10, "(Yʉ Lucas
   i pũrẽ gojabude ...)"), the translation's own.
4. **srnNT (Sranan): 2 Corinthians 13, figures.** Its 2 Corinthians 13:12 holds the holy kiss and the greeting of God's
   people ("Ala den sma fu Gado dya seni taki un odi.", the KJV's 13:12-13), and the verse it numbers 13:13-14 the
   grace; shown as 13:12-13 and under 13:14 ("13–14"), with their own numbers, as Daga's in wave 9. Its Revelation 12:18
   ("Dan a bigi kaiman go tnapu na a syoro fu a se.", the great dragon standing on the shore of the sea) is shown with
   13:1. Its "Amen" is "Amen". It gives figures after number words in parentheses in 31 verses, each read against its
   words ("aititenti-na-fo (84)" in Luke 2:37, "tu hondro nanga seibitenti-na-siksi (276)" in Acts 27:37, "tu dusun
   nanga fo hondro (2.400) kilometer" in Revelation 21:16): all agree. It sets meanings of words and asides in round
   brackets in ten more pairs (as Matthew 1:23, Emanuel; Mark 13:14, to the reader), the translation's own. It is an
   English-based creole: words such as "go", "a man" and "no" are its own, not English.
5. **stpNT (Southeastern Tepehuan): figures, 1 John.** It gives figures in parentheses after number words in 14 verses.
   Read against the pattern of its number words elsewhere ("mambhɨɨx jix chaꞌtmam ooꞌm (1000)" in Revelation 20:2,
   "chamaam mambhɨɨx jix chaꞌtmam ooꞌm (5000)", "gook jix chaꞌtmam ooꞌm daman baik ooꞌm damdɨr mambhɨɨx xijum maaꞌn (276)"
   in Acts 27:37), two disagree: Acts 13:20 "maakob jix chaꞌtmam ooꞌm daman jix chamaam mambhɨɨx (430)", whose words
   read as 450, as the KJV has, and Romans 11:4 "Baik ooꞌm daman mambhɨɨx jix chaꞌtmam ooꞌm (700)", whose words read as
   7,000, as the KJV has. Both are left as published and named in its note as possible slips in the figures (no fluent
   reader has checked the words). Revelation 14:1's words for 144,000 ("xijum gook jix chaꞌtmam ooꞌm daman maakob miil")
   differ in form from Revelation 7:4's ("xijum gook ooꞌm daman maakob miil"), and Revelation 21:16's "mambhɨɨx gook jix
   chaꞌtmam ooꞌm miil (12,000)" can't be read with certainty; neither is named as a fault. Its "Amen" is "Jaꞌpni daipuꞌ"
   (Matthew 6:13) or "Jaꞌpni tu tuiꞌkaꞌ" (Romans 15:33, Revelation 7:12), and one of them, or the like, ends many books:
   the verse's own. 1 John ends with words the KJV's 1 John 5:21 doesn't have, "Jaꞌpniñ baꞌ pɨx jam guguuxiꞌñ.", which
   may be a closing line ("Jaꞌpniñ ... pɨx" also opens its 3 John 15, "Jaꞌpniñ dho baꞌ pɨx mu tum uaꞌñxiꞌñ jiñ jaduuñ",
   where the writer stops writing, it seems); shown in that verse, as published; its note says so. Its Revelation 12:18
   ("Baꞌ gu jaꞌook ... miꞌ pɨx ji kɨkbu juꞌñdharam gu gɇꞌ suudaiꞌ.", the dragon, "jaꞌook" as in its 12:17, standing at
   the great water, "suudaiꞌ" as in its 13:1) is shown with 13:1. It has no brackets but the figures'.
6. **taj (Eastern Tamang): Devanagari, 2 Corinthians 13, 1 Corinthians 12:31.** It is written in Devanagari letters. A
   zero-width joiner (U+200D) follows the virama inside conjunct letters in 7,873 verses (and a zero-width non-joiner,
   U+200C, in some), invisible marks that choose the shape of the letters, kept as published. Its 2 Corinthians
   13:13-14, one verse, holds the greeting of God's people and the grace; its 13:12 the greeting of one another with
   love. Its Revelation 12:18 ("ओच्‍छे थे अजिङ्‍गर समुन्‍द्रला कुनीरी निसी राप्‍जी।", and the dragon, "अजिङ्‍गर" as in its 12:17,
   went and stood at the edge of the sea, "समुन्‍द्र" as in its 13:1) is shown with 13:1. The words "ओच्‍छे एनीगदेदा ङाइ
   झन जम्‍मान भन्‍दा ज्‍यबा ग्‍याम उन्‍ना।" (and I will show you a better way than all, the end of the KJV's 12:31) stand
   under its heading over 1 Corinthians 13, after 12:31 and without a verse number; headings are left out, so they are
   shown at the end of 12:31, where the KJV has them; its note says so. Its "Amen" is "आमेन" (Revelation 5:14, Romans 16:24 and
   others): the verse's own; no closing lines. It writes 666 in Devanagari figures ("६६६", Revelation 13:18) and sets one
   meaning in round brackets (Acts 4:36, Barnabas). Devanagari is not letter-spaced in the reader, as Hindi's isn't.
7. **tav (Tatuyo): closing lines, joins, Revelation 12.** Twenty-six books (all but Galatians) end their last verse with
   "To cõona ã." ("that is all", it seems: its 2 Corinthians 13:11 opens "Yʉ yarã, to cõona mʉjaare yʉ caĩ uca joorije
   ã." for the KJV's "Finally", and the same words end the letters in Acts 15:29 and 23:30) or "To cõona yʉ ... yʉ uca"
   naming the writer (Lucas after Acts, Pablo after 2 Corinthians and 1 Timothy, Juan after Revelation; 3 John "To
   cõona yʉ uca." without a name), in several after its "Amen", "Amén" (Matthew 6:13, Romans 9:5, 11:36) or "To bairona
   to baiato" (Revelation 1:6): a closing line, shown in that verse, as published; its note says so. Its Mark 9:45-48,
   one verse, holds the foot, the eye and, once, the worm and the fire, and is shown as one cell; its John 5:3-4 and
   Acts 24:7-8 hold both verses' words (the angel; Lysias and 24:8), under 17. It numbers Revelation 12:17-18 as one
   verse, which holds by its words the dragon's anger and the war on the offspring only; its 13:1 opens "Cabero mar
   capairi ya petapʉ yʉ caejawʉ paputiropʉ." (then I came to the shore of the great sea), the writer. Shown under 12:17,
   with "17–18" beside it. It sets names and an aside in round brackets in six verses (as Matthew 10:3, Mark 13:14),
   the translation's own. Its Matthew 23:35 says "aperãre na jĩa," twice running (they killed others, others), read as
   its own. Its Matthew 22:14 has a small letter after a full stop ("cʉ cãnie. capãarã"), in the USFM and the
   plain-text file alike: left as published, and named in its note.
8. **tcaNT (Ticuna): closing lines, square brackets, Mark 9, Revelation 12.** Twenty-one books (Romans to Jude) end their
   last verse with "Rü nuãma pexna" or "Rü nuãma cuxna" and, in all but Hebrews, the writer's name (Pauru, Chaü̃tiágu,
   Pedru, Cuáü̃, Yuda); the same words end the letter in Acts 15:28-29, and its "Amen" is "Rü ngẽmaãcü yiĩ" (Matthew 6:13,
   Romans 9:5, 11:36 and the rest), which ends Luke and Revelation: a closing line, shown in that verse, as published;
   its note says so. Square brackets stand around a sentence that explains a saying in twelve verses (Matthew 7:5, 9:17,
   15:26, 18:9, Mark 2:20, 2:22, 7:27, Luke 12:59, 18:25, John 4:37, 12:24, Acts 18:18), each opening and closing in the
   same verse, with no note to say what they mark; its note names them. Its Mark 9:43-44 holds the hand and the fire that never goes out (as the KJV's 9:43
   names it) and its 9:45-46 the foot and the fire, nothing of the worm in either, and its 9:47-48 both verses' words (the
   eye, and "where the worms never die"), under 17. Its Revelation 12:17 ends with the
   serpent standing on the shore of the great sea ("Rü ñu̱xũchi ga yema coya rü norü numaã taxtü ga taxü̃ãnacügu
   nayarüñu."), the words that open the KJV's 13:1; its 13:1 opens "Rü nüxü̃ chadau ..." (and I saw), the writer. It numbers the four
   things of the letter in Acts 15:20 and 15:28 "(1)" to "(4)", the translation's own, and writes many numbers as
   figures ("12", "7"). Two full stops end a sentence in 24 verses (as "... icúxü̃.. Rü yema" in Revelation 12:14,
   1 Corinthians 3:21, Luke 21:25), as published, and named in its note. As in taj (6), the end of 1 Corinthians 12:31 ("Natürü i ñu̱xma rü tá pexü̃ changúexẽẽ ...", but
   now I will teach you ...) stands under its heading over chapter 13 without a verse number, and is shown at the end
   of 12:31; its note says so. Its Matthew 20:19 has a small letter after a full stop ("c̱uaixgüxü̃. rü"), left as published and named in
   its note.
9. **teeNT (Huehuetla Tepehua): closing line.** 2 and 3 John end their last verse with "Ca va yuchach." ("that is all",
   it seems; the letter in Acts 23:30 ends with it too), apart from its "Amen", "Vasalh chunch ..." (Romans 1:25, 9:5,
   1 Timothy 1:17, Revelation 1:6), which ends most books: a closing line, shown in that verse, as published; its note
   says so. Its Revelation has no 12:18: its 13:1 opens "Pus ju quit'in ictach'antalh lacacucu la'ixquilhtu' alama." (and
   I stood on the sand at the edge of the sea), the writer. It has no brackets and no figures.
10. **tim (Timbe): Matthew 17:21, Revelation 12, possible closing words.** Its Matthew 17:20-21, one verse, holds the
    words of 17:20 only (faith like a mustard seed; nothing of prayer and fasting), under 17. It numbers Revelation
    12:17-18 as one verse, which holds both verses' words: the war and, at its end, the dragon going to the sea shore and
    standing there ("Arim haru dâtŋân teŋgâ kilep.", the words its 13:1 opens with); shown under 12:17, with "17–18"
    beside it. Revelation ends "... damunnenŋe agâk. Bâin." and 3 John "... heroŋe akbei. Areâk.", after the verse's last
    sentence; "Bâin." also opens speech elsewhere (as Matthew 20:18, Luke 22:38) and "Areâk." stands nowhere else, and its
    "Amen" is "A bundâk" (Matthew 6:13, Romans 1:25 and the rest, and after several books): they may be closing words,
    shown in that verse, as published; its note says so. John ends "... Hain." ("so", a word that ends many of its
    verses): the verse's own. It writes clock times, money and large numbers with Tok Pisin words ("9 kilok", "13
    milion kina", "5 tausen"), the translation's own, not English, and many numbers as figures. Its Acts 13:43 says
    "bikŋe akto Yuda luâk" twice, the second time going on "bo manmai" (not Jews, it seems): read as its own. It has no
    brackets. Its Luke 19:31 reads "... Humoŋe iregât maktâp. dâwerat.”" ("the Lord needs it." you will say, it seems),
    a small letter after a full stop inside the quotation: it may be a slip, and is named in its note.
11. **tiy (Tiruray): closing lines, John 7:53, 2 Corinthians 13, Mark 9, a possible slip.** Seventeen books end their
    last verse with the writer's name alone (Pablo after Romans to Philemon, Santiago, Pedro after 1 and 2 Peter, Judas),
    in Romans, Galatians, 2 Peter and Jude after its "Amen": a closing line, shown in that verse, as published; its note
    says so. Its John 7 ends at 52 and its 8:1 opens "Tidéw béno, i kéluhana ruwe ménule." (then they all went home, the
    KJV's 7:53), so 7:53 is shown as missing, with a note, as Mansaka's in wave 12. Its 2 Corinthians 13:12 holds the
    greeting of one another with the kiss and the greeting of God's people (the KJV's 13:12-13), and its 13:13 the grace
    and "Pablo": shown as 13:12-13 and under 13:14, with their own numbers, as Ogea's in wave 9. Its Mark 9:43-44 holds
    both verses' words (the hand, and the worms that don't die and the fire), under 17; its 9:45 ("if your foot makes
    you sin, cut it off") and 9:46 (better to go in with one foot) together hold the words of the KJV's 9:45, nothing of
    the worm and the fire, which stand in its 9:48 as in its 9:43: numbered so, and named in its note. Its John 19:17
    reads "... ménangéy ro dob gonone féndawét Golgota dob gonone féndawét Golgota dob késébéréh i Hebreowe ...", the words
    "dob gonone féndawét Golgota" twice running: a possible slip, left as published and named in its note. Its Revelation
    12:18 ("Atin i diwat-wate ni téménindég dob dénsaane.", the dragon, "diwat-wate" as in its 12:17, standing on the
    shore) is shown with 13:1. It sets asides and meanings of words in round brackets in 72 verses (75 pairs), ten of them
    whole verses (Luke 23:19, 24:10, John 6:6, 7:5, 11:30, 12:33, Acts 17:21, 21:29, 23:8, 1 Corinthians 1:16), the
    translation's own.
12. **tkuNT (Upper Necaxa Totonac).** "Amén." ends most books, as its Matthew 6:13, Romans 1:25 and the rest give it:
    the verse's own; no closing lines. Its Revelation has no 12:18: its 13:1 opens "Ā'līstān ictāyalh na ixquilhtūn mar
    ē iclaktzī'lh ..." (then I stood at the edge of the sea and I saw), the writer. It sets asides and meanings in round
    brackets in 26 verses (as Matthew 1:23, 9:15), the translation's own. It joins only three places.
13. **tojNT (Tojolabal): closing line, slips.** Every book ends its last verse with "Ti ch'aca." ("Ti ni ch'aca." after 1
    Corinthians; "it is finished", it seems: its 2 Corinthians 13:11 opens "Ti ch'ac ja jau huax c'ana cala huabyex ajyi," for the KJV's "Finally"), in
    most before or after its "Amen", "Amén" (Matthew 6:13, Romans 11:36, 15:33, Galatians 1:5) or "¡Aleluya!" (Romans
    1:25, 9:5): a closing line, shown in that verse, as published; its note says so. Its Acts 13:41 writes "Spetzani1"
    with the figure 1 for the letter l (its "spetzanil", all, as elsewhere), and its Hebrews 11:7 has a small letter
    after a full stop ("sc'uanona. jach ni yala"), in the USFM and the plain-text file alike: left as published, and named
    in its note. Its 2 Corinthians 10:15 says "jc'ulan ja iti," twice running ("... que quen jc'ulan ja iti, jc'ulan ja
    iti, iday, ..."): a possible slip, named in its note. Its 1 Thessalonians 3:1 says "ec' ja tiempo," twice (time
    passed, time passed), read as its own. Its Revelation has no 12:18: its 13:1 opens "Ja queni Juanon nia. ... Ja queni
    ti bi ayon ba jun sti ja'." (I am John ... I was at the edge of the water), the writer. It sets meanings in round
    brackets in five verses (John 1:41, 4:9, 4:25, 9:7, 21:20), the translation's own. 3 John 13 ends without a full stop.
14. **tooNT (Xicotepec de Juárez Totonac).** "Amén." ends most books, as its Matthew 6:13, Romans 1:25 and the rest give
    it: the verse's own; no closing lines. Its Revelation has no 12:18: its 13:1 opens "Lā' ā'calīstān ictāyalh na
    ixquilhtūn huan mar lā' iclaktzī'lh ..." (then I stood at the edge of the sea and I saw), the writer. It sets asides
    and meanings in round brackets in seven verses (as Matthew 27:9, Luke 7:41), the translation's own. It joins only
    three places.
15. **topNT (Papantla Totonac): Mark 9, slips.** Its "Amen" is "Chuná calalh, amén" (Galatians 1:5, 1 Timothy 1:17,
    Revelation 1:6; "Chú calalh, amén" in Matthew 6:13), which ends most books: the verse's own; no closing lines. Its
    John 5:3-4, one verse, holds both verses' words (the angel troubling the water), under 17. Its Mark 9:44, 9:46 and 9:48, each numbered on its own, are
    short phrases that end the sentences before them, each beginning "nac lhcúya̱t" (into the fire, it seems: 9:44 "nac
    lhcúya̱t ni̱ma̱ siempre pasama y ta̱kxtakajni ni̱cxni laksputa.", 9:46 "nac lhcúya̱t y cani̱cxnihuá akxtakajnámpa̱t nahuán.",
    9:48 "nac lhcúya̱t ana ní ni̱cxni catilako̱lh minta̱kxtakajni."); none names the worm. They may be its own rendering of
    the KJV's 9:44, 9:46 and 9:48, worded for each sentence; no fluent reader has checked them, and its note says so. Its Matthew 19:19 reads "caca̱lakalhámanti minati̱cún; y caca̱lakalhámanti minati̱cún; y caca̱lakalhámanti
    minta̱cristiano ...", the words "caca̱lakalhámanti minati̱cún;" (love your parents) twice running: a possible slip, left
    as published and named in its note. Romans 15:11 and Hebrews 7:2 have a small letter after a full stop ("Dios.
    cali̱chihui̱nántit", "pu̱la̱nicni. porque"), named in its note. Its Revelation has no 12:18: its 13:1 opens "Astá̱n tunu
    tú quili̱ma̱lacahua̱ni̱paraca y acxni ccátzi̱lh stucaj cta̱yachá ixquilhtú̱n pupunú y cácxilhli ..." (I found myself
    standing at the edge of the sea and saw), the writer. It sets meanings and names in round brackets in 19 verses (as
    Matthew 1:2-6, 1:23), the translation's own.
16. **Every one: 2 Corinthians 13, 3 John and Revelation 12-13, read in all 15; brackets; number words.** 2 Corinthians
    13:12-14 give the greeting of one another (or the kiss), the greeting of the saints and the grace apart, as the KJV
    does, in all but srnNT (4) and tiy (11), which give the two greetings in 13:12, and taj (6), which numbers 13:13-14 as
    one verse. 3 John 15, the peace and the greetings, is shown with 14, as in English numbering, in all 15. Revelation
    12:18, the dragon at the sea, is shown with 13:1, as the KJV counts it, in sri, srnNT, stpNT, taj and tiy; snnNT and
    tim join 12:17-18 and give it at the end of the joined verse (2 and 10); tcaNT gives it at the end of its 12:17 (8);
    seyNT and tav join 12:17-18 but give only 12:17's words (1 and 7); and teeNT, tkuNT, tojNT, tooNT and topNT have no
    12:18, their 13:1 opening with the writer by the sea. Verses the source gives together are shown together, with the
    source's own numbers beside them. No bracket opens in one verse and closes in another in any of the
    fifteen. Whole verses in round brackets: tiy's ten (11). Square brackets only in tcaNT (8). Short explanations in
    parentheses inside a verse, the translations' own, are named under each text; snnNT, stpNT (but for its figures),
    teeNT and tim have none. Nine texts give some numbers in Spanish words (as "catorce" in Matthew 1:17, "treinta y ocho"
    in John 5:5): seyNT, snnNT, sri, tav, teeNT, tkuNT, tojNT, tooNT and topNT, the translations' own.

17. **Joined cells that give one verse's words.** Where a source numbers a verse most modern translations leave out
    together with its neighbour but, by its words, gives only one of the two, the cell is shown as the source numbers it
    (its own numbers beside it), and the text's note names it. Read by their words, without a fluent reader:
    - snnNT: Acts 15:34-35 holds 15:35's words only (Paul and Barnabas staying on in Antioch, teaching), as Kayabí's in
      wave 11.
    - tcaNT: Mark 9:43-44 holds the hand and the fire that never goes out (words the KJV's 9:43 also has), and 9:45-46
      the foot and the fire, nothing of the worm in either; its 9:47-48 holds both verses' words.
    - tim: Matthew 17:20-21 holds 17:20's words only (nothing of prayer and fasting).
    - Both verses' words: sri's and topNT's John 5:3-4, tav's John 5:3-4 and Acts 24:7-8, tiy's Mark 9:43-44; tav's
      Mark 9:45-48, one verse, holds the foot, the eye and, once, the worm and the fire.
    The other cells where these texts number such a verse are its own verse, with its own words, except tiy's Mark 9:46 (11), numbered on its own but holding
    the end of the foot's saying; topNT's Mark 9:44 and 9:46 (15) may be its own short rendering of them.

**Held after reading, not imported** (from the new screen of sjaNT to tuf):

- **sll (Salt-Yui): verse numbers out of step with their words at four chapter ends, not marked.** (tiy's John 7:53,
  taken, is one verse whose words open the next chapter, as Mansaka's in wave 12; sll has three more, where a chapter's
  last verse number is missing and its words sit in the verse before.) Its Matthew 21 ends at
  45, whose words take in the KJV's 21:46 (the leaders afraid of the people, who held Jesus a prophet); its John 7 ends
  at 51, which holds the question "Are you from Galilee?" (the KJV's 7:52), and its 8:1 opens with the people going home
  (the KJV's 7:53); its Acts 16 ends at 39, which takes in the visit to Lydia's house (16:40); its Romans 7 ends at 24,
  which takes in the thanks through Jesus Christ (7:25). On our grid those KJV verses would show as missing while their
  words stand under another number. It also sets round brackets across Luke 22:19-20, 22:43-44, John 5:3-4 and
  7:53-8:11 (from its 8:1 to 8:11).
- **srqNT (Sirionó): damage at the end of 1 Timothy.** Its 1 Timothy 6:21 reads "... eriqui nguiã ũquɨ̃ naa naa ũuuuuu
  uuuquɨ̃. ... Sã Dios turã ndiqui beɨ ndeje. mén.", with "ũuuuuu uuuquɨ̃" (no such spelling anywhere else in it) and
  "mén." where every other book ends "Amén."; they look like typing damage, not confirmed. Its Copyright Information
  line names the Liga Bíblica Mundial del Hogar (Bible League).
- **ssg (Seimat): a reference typed into a verse.** Its 1 Corinthians 6:16 holds "(Gen 2:24)", as Lala's John 19:36 in
  wave 12. It also writes the letter l for the capital I at the start of two sentences (Acts 7:26, 1 Corinthians 1:5).
- **tnaNT (Tacana): figures inside words.** "8uana" (Matthew 12:41), "su0" (Matthew 26:67) and "ejude000netia" (Mark
  3:8), and words said twice running in Mark 9:31 ("cuana peje su") and 10:40 ("puji aimue quema").
- **tnk (Nafe): a round bracket that opens in John 1:42 and closes in John 2:6**, not read further; its seven verses
  most modern translations leave out are numbered with no words, and its Mark 9:44-45 and 9:46-47 hold the foot and the
  eye.

**Held at the screen, not imported:**

- **The plain-text file differs from the USFM in at least one book** (not read further): smkNT, spl, srmNT, sny, sua,
  tacNT, tbc, tbf, tbo, tgp, tif, tlf, tmd, tnn, tnp, tosNT, tpz.
- **Square brackets that don't close in the verse, or across verses** (by the screen's count, not read): sjaNT, snc,
  soy, sue (soy and sue also "*" inside verses).
- **Marks inside words:** spyNT (Sabaot: "*", "/", "+" and "꞉" inside words in 1,679 verses, not confirmed as its
  spelling); sxbNT (Suba: such marks in 1,466 verses, and `\id` lines that call ten books a draft, as "First draft
  by ...").
- **Invisible characters:** tocNT (Coyutla Totonac: soft hyphens, U+00AD, in 7,910 verses).
- **Not read far enough:** trcNT (Copala Triqui: a small letter after a full stop in 1,017 verses), tuf (Central Tunebo:
  126 stretches of words typed twice inside a verse, by the screen's count).
- **Clean at the screen, not yet taken** (for a later wave; each still needs the full checks): tue (Tuyuca: one pair of
  round brackets across Mark 7:3-4, an explanation; one in-verse repeat, John 8:9, to read).

## Repeated and misplaced verses in versions added earlier (scan of 2026-12-29)

`scripts/check-verse-repeats.mts` run on the pilot (vid, ahr, dhn, hoy, lbm), wave 1 and the 14 Bibles of commit
382eaf623. These faults are in the publisher's files too (checked again against the live downloads the same day, which
are identical to ours). Only repeats
within a few verses of each other, and runs, were read; repeats between distant passages are mostly parallels and have
not all been read.

- **mya-judson (Burmese): Isaiah 43 is a word-for-word copy of Isaiah 44** (all 28 verses), in eBible's plain-text,
  USFM and web files. Isaiah 43's own text is not there. The most serious hit. *Done:* Isaiah 43 taken from getBible's
  "judson" (public domain, the same translation: 24,749 of 31,088 verses compared are identical apart from spacing and
  punctuation, and 96.6% are at least 95% alike); data/source-patches/mya-judson.json. getBible labels that text
  "Judson (1835)", eBible's is the Judson version of 1840: the same translation, not shown to be the same edition. It puts a
  space between phrases (one per 13-15 letters), eBible's text about twice as often. The patch was checked character for
  character against a fresh download (2026-12-29): all 28 verses identical, including getBible's own spelling "အရာတီု့ကို"
  in 43:18.
- **mya-judson**: DEU 2:2 also carries 2:3's words, and 2:3 carries 2:2's. *Done:* each trimmed to its own, divided as
  getBible divides them.
- **dhn (Dhanki)**: COL 2:18 holds 2:19's words ("not holding the Head…"), and 2:19 holds another rendering of 3:19
  ("husbands, love your wives…"; 3:19 has its own). The USFM has the same. *Done:* the words shown at 2:19; the 3:19
  rendering left out; 2:18, whose own words the file has nowhere, shown as missing.
- **dhn (Dhanki)**: COL 2:21 repeats 2:22 instead of "do not handle, taste, touch" (2:22 itself stops two words short of
  the copy in 2:21; left as it is); JON 1:11 gives the sailors' question from 1:8 instead of 1:11's. *Done:* 2:21 and
  1:11 left out, shown as missing. No other source for the text was found.
- **hoy (Holiya)**: EXO 4:4 also carries 4:5; EZK 26:12 also carries 26:13 (and has lost its own ending); EZK 36:28 and
  36:29 each hold both verses. The extra text is a near-duplicate, not word for word (e.g. अन्न in 36:28, अनाज in 36:29).
  *Done:* the near-duplicates trimmed. EXO 4:4 is left with an opening quotation mark unclosed.
- **eka (Ekajuk)**: 1KI 1:30 also carries 1:31. *Done:* trimmed.
- **bsp (Baga Sitemu)**: EXO 27:4 also carries 27:5's words. *Done:* trimmed.

## mya-judson: verse numbers out of step (found and fixed 2026-12-29)

In eBible's Judson (VPL and USFM alike) a verse sometimes holds the next verse's words too, often with that verse's
number typed into the words, and every verse after it then sits one number off until the file catches up, where a later
verse is left empty ("-") or holds two verses. Found by comparing every verse with getBible's "judson"; fixed in
scripts/import-ebible.ts (RENUMBER: shift, split at the typed number, glue a verse cut in two), each step checking that
the slots it fills are empty. The words are not changed. Verses the file gives together are shown together
(data/versification/mya-judson.json).

- EXO 27:4 also holds 27:5 (typed "5"); 27:5-28:20 one early; 28:21-22 and 28:23-25 are each given together.
- LEV 4:9 holds 4:9-10, 4:11 sat at 4:10. LEV 10:7 also holds 10:8 (typed "8"), 10:9-11 sat at 10:8. LEV 11:45 holds
  11:45-46, 11:47 sat at 11:46. LEV 23:36 holds 23:36-37, 23:38 sat at 23:37.
- LEV 15:1-2 both in 15:2 (typed "2"). LEV 15:21 holds 15:21-22; 15:23-18:26 (87 verses) one late; 18:26-28 together.
- DEU 2:17 sat at 2:18, and 2:19 holds 2:18-19.
- 1KI 8:35 also holds 8:36 (typed "36"); 8:37-58 one early; 8:59-60 (given together) spread over three slots.
- PSA 63:5 holds 63:5-6 and 63:8 holds 63:9-10, so 63:7-9 sat one early; 63:11 spread over three slots.
- MAT 14:10 also holds 14:11 (typed "11"); 14:12-15:7 one early, 15:7 shown as "-". MAT 15:8 holds 15:8-9;
  15:10-15:34 one early, 15:34 in two slots.
- REV 12:17 is "-"; 12:17-18:17 (103 verses) each sit one number late; 18:18 also holds 18:17 (typed "18").
- 43 more places (1 Kings to 2 Corinthians, e.g. 1KI 11:9, 1CH 6:33-37, PSA 132:2-4) give a verse as "-" and its words with
  the next verse; JOB 28:24 and REV 10:10 are empty and given with the verse before. Now shown as joined, not as "-".
- The other typed numbers (36 lines in all) are a verse's own number at its start or end (e.g. EZR 8:30-36, JHN 13:38,
  LUK 9:6 "...7"), or Psalm 7's title before "1"; removed, as before.

After the fix, every verse of the 59 changed chapters is at least 90% alike to getBible's (verses given together compared
with getBible's verses joined), except 27 verses in 13 chapters that were already so and are not numbering faults: the
two e-texts divide a long Burmese sentence or a list at a slightly different word (LEV 4:1-4, 11:16-19, 15:17-18, 15:32,
23:1-2, 23:23-24, 1KI 8:15-16, 1CH 6:4-6), getBible repeats a verse (1KI 8:41-42) or the wording differs (EXO 28:34,
DEU 2:21-22, NUM/NEH/PRO/1CH single verses). Over the whole Bible, verses below 90% fell from 872 to 431; the rest are of
the same kinds, or places where getBible's own text is out of step (e.g. LUK 1:68-75, DEU 29:10-13, 1CH 9:35-44, which
getBible lacks).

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
