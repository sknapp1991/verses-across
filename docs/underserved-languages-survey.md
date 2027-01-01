# Underserved languages: what Verses Across can carry

Survey of every language on eBible.org (plus unfoldingWord's Door43 catalogue), the licence of every text, a ranking by
how little Scripture each language has online, and a pilot import of five. Done 2026-12-29.

## The honest ceiling, first

| | Languages |
|---|---|
| Carried by Verses Across before this work | 41 Bible languages (40 eBible language codes, plus Hebrew via the WLC) |
| Added by the pilot (not committed) | 5: Vidunda, Ahirani, Dhanki, Holiya, Lodhi |
| **Still missing, with a CLEAN text on eBible** (public domain, CC BY, CC BY-SA) | **235** (4 of them only as self-declared drafts) |
| Blocked on eBible but CLEAN on Door43 (released) | 6 (Amharic whole Bible; Banjar and Sentani New Testaments; three thin ones) |
| Not on eBible at all, CLEAN on Door43 (released) | 41 (Plateau Malagasy and Baltic Romani whole Bibles; 32 Indonesian languages from one publisher: 30 trial-edition New Testaments, a trial Old Testament in Sawi, the Pendau New Testament; 7 small portions) |
| **CLEAN total we could carry** | **about 328** |
| More, only as verbatim copies (CC BY-ND, commercial use allowed) | 78 |
| More, only if non-commercial terms are accepted (CC BY-NC-ND and other NC) | 668 |
| Nothing usable without the publisher's permission ("all rights reserved", mostly Wycliffe) | 219 |

So: about **328 languages** can be carried cleanly today, against eBible's 1,246. Another 78 open up if we show texts
exactly as published. The big block (668 languages) is the non-commercial question below; 219 more need a permission
letter. Bible Brain and YouVersion were not checked (Bible Brain needs an API key, YouVersion publishes no counts), so the
"how few options" ranking is eBible + Door43 only, and some languages ranked "only one text" will have more elsewhere.

## How this was done

- **List:** eBible.org's `translations.csv` (1,568 texts, 1,246 language codes), fetched 2026-12-29.
- **Licence per text:** each text's own copyright page, `https://ebible.org/<id>/copr.htm`, all 1,568 fetched (1 missing:
  ropk, audio only). The licence was read from the page's licence sentence ("made available to you under the terms of the
  …"), not from the CSV. 45 pages that don't follow eBible's template were read by hand (World Bible Translation Center
  pages that say "Are not public domain", Myanmar-only copyright, self-contradicting pages, custom terms). For the five
  pilot texts the licence was also read from the `copr.htm` inside the USFM download. Every disagreement with the CSV is
  in docs/ebible-texts-licences.csv (`csv_class_vs_page_class`) and the notable ones in docs/errata/ebible.md.
- **Classes:** CLEAN = public domain, CC0, CC BY, CC BY-SA. ND = CC BY-ND or BY-NC-ND (shown only verbatim). NC = CC BY-NC
  or custom non-commercial terms. NO LICENCE = all rights reserved or a copyright line with no grant (includes the 237
  texts the CSV calls "WBT Verbatim": their pages say only "All rights reserved"). UNCLEAR = contradictory or doubtful.
- **Script:** read from the book names on each text's own index page (the CSV's script column is wrong for many Indian
  texts, e.g. Ahirani and Haryanvi are Devanagari, not Latin).
- **Drafts:** texts whose copyright page calls them a draft ("Freedom Bible" files, "DRAFT VERSION", "not completed or
  consultant checked") are flagged; a language's best text is a non-draft one when it has one.
- **Door43:** the catalogue API (`git.door43.org/api/v1/catalog`), subjects "Bible" and "Aligned Bible". "Released" =
  stage prod (177 repos, 86 language tags); each one's licence was read from its manifest or `license.md`: 169 CC BY-SA
  4.0, 5 public domain, 1 CC BY 3.0, 1 Free Translate 2.0, 1 more CC BY-SA. "Draft only" = stage latest (1,133 language
  tags, including test repos and private-use dialect tags; licences not checked).
- **Ranking:** fewest eBible texts first (any licence) plus released Door43 Bibles; then languages with no whole Bible on
  eBible; then the size of the best CLEAN text, largest first. Inside the "one text, no whole Bible" tier (164 of the 235
  languages; 194 have only one eBible text) the order is only a tie-break by size; no source here says which of those has fewer speakers served.
- Raw data (git-ignored): data/raw/ebible-survey/ (survey.json, langs.json, copr/, index/, door43-*.json).

## Totals

| | Count |
|---|---|
| eBible texts | 1,568 |
| eBible languages | 1,246 |
| Texts CLEAN | 453 |
| Texts ND: CC BY-ND | 87 |
| Texts ND: CC BY-NC-ND (748) and one custom no-changes, no-profit licence | 749 |
| Texts NC (CC BY-NC 4.0: Wolof MBS; custom non-commercial: Amharic NT, Ukrainian 1996, Spanish RVG) | 4 |
| Texts NO LICENCE (all rights reserved / copyright only) | 268 |
| Texts UNCLEAR (5 contradictory pages, the doubtful Dutch NBG 1951 GFDL grant, ropk with no page) | 7 |
| CSV licence class differs from the copyright page's | 249 texts: 237 "WBT Verbatim" (the page says only "All rights reserved"), 12 others. Counted by class (CLEAN, BY-ND, BY-NC-ND, NC, no licence, unclear), so differences of wording or capitals alone don't count. 20 more where the CSV says only "Other License" are not counted |
| Languages we carry (eBible codes, after the pilot) | 46 |
| Languages CLEAN and missing (before the pilot / after) | 240 / 235 |
| Languages with no CLEAN eBible text | 965 |
| of which the best option is CC BY-ND | 78 |
| of which the best option is CC BY-NC-ND | 664 |
| of which the best option is NC (Amharic, Wolof) or UNCLEAR (Belarusian, Māori) | 4 |
| of which nothing is licensed (all rights reserved) | 219 |
| of the 965: an open, released text on Door43 | 6 |
| of the 965: only an unreleased Door43 draft | 50 |
| Languages not on eBible with a released open Door43 Bible | 41 |
| Languages not on eBible with only Door43 drafts | about 516 (many are private-use dialect tags) |

CLEAN-and-missing, by what the best text has: 45 whole Bibles, 107 New Testaments (11 of them with part of the Old), 83
portions (16 under 1,000 verses). By script: 214 Latin, 6 Devanagari, 5 Ethiopic, 2 Arabic (Sorani Kurdish, Uyghur), and
one each of Hebrew (Yiddish), Gujarati (Gamit), Hangul (Korean), Thai (a draft), Coptic, Gurmukhi (Eastern Panjabi),
Bengali (Assamese) and Cyrillic (a Cyrillic Romanian 1924). Together about 2.58 million verses.

## Non-commercial texts

Decided 2026-12-30 by the owner: texts under CC BY-NC-ND or CC BY-ND may be carried, shown exactly as published,
credited, and never offered for reuse (docs/shown-as-published.md, which also lists which copyright-page variants are
acceptable). Pilot: 11 shown, 7 held (docs/errata/ebible.md, "Shown as published, the pilot"). Wave 2: 15 shown,
Toma held after import, more held at the screen (docs/errata/ebible.md, "Shown as published, wave 2"). Wave 3: 15
shown, Ipili and others held at the screen (docs/errata/ebible.md, "Shown as published, wave 3"). Wave 4: 14
shown, Yabem held after import, Natügu and others at the screen (docs/errata/ebible.md, "Shown as published, wave 4"). Wave 5: 15
shown (among them the six whose verses are divided into a and b), Ngindo and Ayautla Mazatec held after import, others at
the screen (docs/errata/ebible.md, "Shown as published, wave 5"). Wave 6: 15 shown (all New Testaments), Garifuna held after import, others at the screen (docs/errata/ebible.md, "Shown as published, wave 6"). Wave 7: 15 shown (all New Testaments), Muinane and Balangao held after import (docs/errata/ebible.md, "Shown as published, wave 7"). Wave 8: 15 shown (all New Testaments), Kashinawa held after import (docs/errata/ebible.md, "Shown as published, wave 8"). Wave 9: 15 shown (all New Testaments) from a new screen of 90, El Nayar Cora held after reading, others at the screen (docs/errata/ebible.md, "Shown as published, wave 9"). Wave 10: 15 shown (all New Testaments) from wave 9's clean list, Iatmul held after reading (docs/errata/ebible.md, "Shown as published, wave 10"). Wave 11: 15 shown (all New Testaments), Kwaio from wave 9's clean list and the rest from a new screen of 90, Chayuco Mixtec held after reading, others at the screen (docs/errata/ebible.md, "Shown as published, wave 11"). Wave 12: 15 shown (all New Testaments), eleven from wave 11's clean list and four from a new screen, others held at the screen (docs/errata/ebible.md, "Shown as published, wave 12"). Wave 13: 15 shown (all New Testaments), nine from wave 12's clean list, Nehan held in wave 12 and five from a new screen, others held at the screen (docs/errata/ebible.md, "Shown as published, wave 13"). Wave 14: 15 shown (all New Testaments), Secoya from wave 13's clean list and fourteen from a new screen of 46, Salt-Yui, Sirionó, Seimat, Tacana and Nafe held after reading, others at the screen (docs/errata/ebible.md, "Shown as published, wave 14").

## Pilot: five imported, every check from the 382eaf623 batch

Picked as the top of the ranking at the time (ranks 1 and 5-8 in the final order; ranks 2-4, Cishingini, Mbula-Bwazza
and Ekajuk, are large partial texts that moved up when the tie-break by size was applied, and lead wave 1). All five are
CC BY-SA 4.0, read on the copyright page and again inside the USFM download.

| Version | Language | Books | Verses | Full compare with the USFM | 200-verse spot check | Leftovers | Joined verses (map) | Cut verses |
|---|---|---|---|---|---|---|---|---|
| vid-pbt | Vidunda (Tanzania) | NT + 26 OT | 22,631 | 53/53 books identical | 200/200 | 7 listed, all numbers the text writes as figures ("(675)", "(36,000)"); none removed | 7, plus 3 Jn 1:15 and Rev 12:18 | none |
| ahr-twftw | Ahirani (India) | NT + 13 OT | 16,786 | 40/40 identical | 200/200 | 0 | 1, plus the two | none |
| dhn-twftw | Dhanki (India) | NT + 11 OT | 14,540 | 33/38 identical; the other 5 differ only by the 93 intended removals below, each listed and read | 198/200 (the 2 are cross-reference removals) | 1, legitimate ("300 ग्राम") | the two | none |
| hoy-twftw | Holiya (India) | NT + 11 OT | 14,538 | 37/38 identical; Romans differs only by the one intended removal, "(२४)" | 200/200 | 1 found, a verse number typed into Romans 16:23 ("(२४)"), removed | 2 (1 Co 5:3-4, Rom 16:23-24), plus the two | none |
| lbm-twftw | Lodhi (India) | NT + 10 OT | 14,434 | 37/37 identical | 200/200 | 0 | 1, plus the two | none |

- **Full compare:** new `scripts/check-ebible-import.mts` reads the USFM with its own parser (not the importer's) and
  compares every book's text in order, ignoring whitespace, pilcrows, zero-width spaces and direction marks (ZWJ and
  ZWNJ are kept: they change how Indic letters join). Differences are listed one by one as "removed"/"added", each at the
  verse that holds it. It also fails when a USFM book is missing from the import, or when the number of cells differs
  from what the USFM and the versification map give. Its leftover scan looks for digits of every script, and for any
  number alone in parentheses or opening a verse. Controls: the shipped Gujarati passes (66/66, 31,102 cells as expected);
  the Burmese Judson fails on the stray digits we remove; the Kralice Bible fails the cell count by exactly its two
  restored verse breaks; the Danish 1907 notes its Old Testament books as outside its New-Testament-only part.
- **An earlier version of the leftover scan missed one:** it looked only for ASCII digits, so Holiya's "(२४)" (Devanagari
  digits) passed. Fable found it; the scan now covers every script, and a sweep of all five texts found no other typed
  verse number.
- **Dhanki cleanup** (in `scripts/import-ebible.ts`): 93 removals in all. 90 cross-references typed into verses (88 in
  Genesis, 2 in Esther): 89 chapter:verse lists by the Hindi-IRV rule and 1 chapter-only reference ("(लेव्यव्यवस्ता 11)")
  by an exact fix; 2 verse numbers typed into the words (Acts 1:12, Luke 15:32); 1 run of six backticks (Ezekiel 15:4).
  The compare shows 0 additions and 0 unaligned spots, so nothing else changed.
- **Holiya cleanup:** the verse number "(२४)" typed into Romans 16:23 (the source leaves 16:24 empty) is removed, and
  16:23 is mapped to 16:23-24, shown joined.
- **Cut verses:** none; every book matches the USFM, so none of the five goes in `VPL_CUTS_VERSES`.
- **Versification:** `data/versification/<id>.json` for each, from the USFM's `\v N-M` markers, plus 3 John 1:15 → 1:14
  and Revelation 12:18 → 13:1, as for the IRV texts. Every other chapter ends where the KJV's does.
- **Debris test:** `scripts/test-verse-cuts.mts` now fails if Dhanki's cross-references, typed verse numbers or backticks
  or Holiya's "(२४)" (any number alone in parentheses) come back, or if any of the five has a "=" gloss.
- **Fonts:** the four Devanagari languages join the existing Devanagari rule (system font stack, as Hindi/Marathi/Nepali)
  and the no-letter-spacing list; Vidunda joins the Latin letter-spacing list.
- **Catalog, LICENSES.md, languages.ts, package.json `import:all`:** entries added in the existing format. The licence
  notes say "so far, only N Old Testament books" (validate-data reads "only" as a declared partial text). Native language
  names only where the sources give one (Ahirani in Devanagari; Holiya's own name, Gohllaru); none was guessed. Dhanki,
  Lodhi and Vidunda repeat their English name, as Hausa and Tagalog do, so the language list shows no separate native
  name for them.
- `scripts/validate-data.ts` OK; typecheck filter empty. Not done: Fable review, a look in the reader (no next dev/build),
  commit.
- **Source problems** (both Dhanki and Holiya have a verse-content slip at Exodus 4:4-5, left as published; Holiya's
  Romans 16:23-24): in docs/errata/ebible.md.

## Wave plan for all the CLEAN ones

**Before wave 1 (small engineering, recommended):**
1. *Fonts by script, not by language.* Today each language code is listed in globals.css `:lang()` rules. That won't scale
   to 280 more codes. Add a `script` field to `languages.ts` (Latn, Deva, Ethi, Arab…) and one rule per script.
2. *A language picker that scales.* `controls.tsx` lists every `LANGUAGES` entry; with ~330 languages it needs search and
   grouping (by region or script).
3. *Batch tooling.* Have `check-ebible-import.mts --propose-map` write the map file directly for review, and a small
   generator for catalog/LICENSES rows from the copyright page (wording still read by a person).
4. *A Door43 provider* in `import-ebible.ts` (USFM from the repo; aligned Bibles carry `\zaln`/`\w` markup to strip).

**Waves** (in ranking order; batches grouped by publisher where possible, since a publisher's leftovers repeat: the Word
for the World's India texts carry inline cross-references like Dhanki's):

| Wave | What | Languages | Batch size | Fonts |
|---|---|---|---|---|
| 0 | Pilot (done, uncommitted) | 5 | 5 | Devanagari codes added to the existing rule |
| 1 | Ranks 2-40: the largest one-text languages (Cishingini, Mbula-Bwazza, Ekajuk, Wolio, Baga Sitemu…) | ~35 | 2 × ~18 | Devanagari (Gowlan, Halbi, Rana Tharu): existing rule |
| 2 | Door43 releases: Amharic ULB, Plateau Malagasy ULB, Baltic Romani, Banjar, Sentani | 5 | 5 | Ethiopic: existing Ge'ez rule |
| 3 | Rest of the one-text languages (NTs, portions, and 30 whose one text is a whole Bible) | ~135 | 8 × ~17 | Ethiopic (Alaba-K'abeena), Gujarati (Gamit): existing rules |
| 4 | Languages with 2 or more eBible texts (41) | ~41 | 3 × ~14 | Arabic (Sorani, Uyghur), Gurmukhi (Panjabi), Bengali (Assamese), Hangul (Korean), Yiddish (Hebrew script): existing rules, new codes |
| 5 | The Indonesian publisher's 32 Door43 releases (31 of them trial editions), if the owner accepts trial editions; the 7 small Door43 portions | 39 | 2 × ~20 | Latin; Mazandarani is Arabic script (existing rule) |
| 6 | Small portions under 1,000 verses (16) and the 4 drafts (Thai Freedom Bible, Tandroy Malagasy, Thayore, a 13-verse Afrikaans) | ~20 | 1 | **Coptic: new** (Noto Sans Coptic); **Thai: new** |
| later | CC BY-ND verbatim (78 languages); NC (668) after the NC decision | | | |

Per batch: import, `check-ebible-import.mts` (full compare, spot file read by a person, leftover scan, map), cleanup
rules only for debris the compare proves, test-verse-cuts entries, catalog + LICENSES + languages.ts, validate, typecheck,
Fable review, then commit.

**Size:** the 235 CLEAN-missing texts are about 2.58 million verses, roughly 400-500 MB of chapter JSON and about 110,000
more files in `data/texts` (today: 64,186 files in data/texts/bible). Worth a decision on whether these live in git or are
packed straight to R2.

## Sources beyond eBible, for languages eBible lacks or blocks

- **unfoldingWord / Door43** (checked): 47 languages gain a CLEAN text (tables below). 516 more language tags have only
  unreleased drafts on Door43 (Bible Translation Tools / Writer projects); quality and licence would need checking repo
  by repo, and many tags are dialect or test repos.
- **Biblica open.bible:** the "Biblica® Open" texts are already on eBible under CC BY-SA and counted above (as with the
  Finnish, Norwegian and Turkish we carry).
- **Old public-domain printings on archive.org and Google Books:** 19th- and early-20th-century Bible Society
  translations exist for many African, Asian and Pacific languages that have nothing open today. These need OCR and
  proofreading (the digitise-and-proofread route); worth a separate survey per language.
- **Permission route:** the 219 "all rights reserved" languages are mostly Wycliffe texts eBible shows under its own
  "WBT Verbatim" arrangement. A request to Wycliffe for the same verbatim permission would cover most of them in one go.
- **Bible Brain (Digital Bible Platform):** useful to rank (its language list is the largest), not as a source (its
  licences are mostly restrictive); needs an API key. Not checked.
- **YouVersion:** no open texts and no public per-language counts. Not checked.

## Ranked table: languages with a CLEAN eBible text that Verses Across didn't carry

Fewest options first (see "How this was done"). "What it has" is the best CLEAN text's book count as eBible's catalogue
gives it; "DRAFT" marks a text its own page calls a draft. For the five pilot rows the counts are from the import; eBible's catalogue still lists Ahirani with 11 Old Testament books and 14,539 verses (its files have 13 books and 16,786), and counts Holiya's empty Romans 16:24. Every language, including the blocked ones, with all its
texts and classes, is in docs/underserved-languages-survey.csv; every text's licence is in docs/ebible-texts-licences.csv.

| # | Code | Language | eBible texts | Whole Bible anywhere on eBible | Best CLEAN text | What it has | Verses | Licence | Script | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | vid | Vidunda | 1 | no | [vid](https://ebible.org/Scriptures/details.php?id=vid) | NT+OT part (OT 26 bk, NT 27 bk) | 22631 | CC BY-SA | Latin | imported (pilot) |
| 2 | asg | Cishingini | 1 | no | [asg](https://ebible.org/Scriptures/details.php?id=asg) | portions (OT 31 bk, NT 0 bk) | 19187 | CC BY-SA | Latin | missing |
| 3 | mbu | Mbula-Bwazza | 1 | no | [mbu](https://ebible.org/Scriptures/details.php?id=mbu) | portions (OT 10 bk, NT 26 bk) | 16540 | CC BY-SA | Latin | missing |
| 4 | eka | Ekajuk | 1 | no | [eka](https://ebible.org/Scriptures/details.php?id=eka) | portions (OT 13 bk, NT 26 bk) | 15890 | CC BY-SA | Latin | missing |
| 5 | dhn | Dhanki | 1 | no | [dhn](https://ebible.org/Scriptures/details.php?id=dhn) | NT+OT part (OT 11 bk, NT 27 bk) | 14540 | CC BY-SA | Devanagari | imported (pilot) |
| 6 | ahr | Ahirani | 1 | no | [ahr](https://ebible.org/Scriptures/details.php?id=ahr) | NT+OT part (OT 13 bk, NT 27 bk) | 16786 | CC BY-SA | Devanagari | imported (pilot) |
| 7 | hoy | Holiya | 1 | no | [hoy](https://ebible.org/Scriptures/details.php?id=hoy) | NT+OT part (OT 11 bk, NT 27 bk) | 14538 | CC BY-SA | Devanagari | imported (pilot) |
| 8 | lbm | Lodhi | 1 | no | [lbm](https://ebible.org/Scriptures/details.php?id=lbm) | NT+OT part (OT 10 bk, NT 27 bk) | 14434 | CC BY-SA | Devanagari | imported (pilot) |
| 9 | wlo | Wolio | 1 | no | [wlo](https://ebible.org/Scriptures/details.php?id=wlo) | portions (OT 5 bk, NT 23 bk) | 12473 | CC BY-SA | Latin | missing |
| 10 | bsp | Baga Sitemu | 1 | no | [bsp](https://ebible.org/Scriptures/details.php?id=bsp) | portions (OT 7 bk, NT 8 bk) | 10717 | CC BY-SA | Latin | missing |
| 11 | sav | Saafi-Saafi | 1 | no | [sav](https://ebible.org/Scriptures/details.php?id=sav) | NT+OT part (OT 3 bk, NT 27 bk) | 10672 | CC BY-SA | Latin | missing |
| 12 | yer | Tarok | 1 | no | [yer](https://ebible.org/Scriptures/details.php?id=yer) | portions (OT 12 bk, NT 20 bk) | 10499 | CC BY-SA | Latin | missing |
| 13 | yom | Kiyombi | 1 | no | [yom](https://ebible.org/Scriptures/details.php?id=yom) | NT+OT part (OT 1 bk, NT 27 bk) | 10415 | CC BY-SA | Latin | missing |
| 14 | ada | Dangme | 1 | no | [ada](https://ebible.org/Scriptures/details.php?id=ada) | NT+OT part (OT 1 bk, NT 27 bk) | 10339 | CC BY-SA | Latin | missing |
| 15 | ena | Apal | 1 | no | [ena](https://ebible.org/Scriptures/details.php?id=ena) | NT+OT part (OT 2 bk, NT 27 bk) | 10218 | CC BY-SA | Latin | missing |
| 16 | lga | Lungga | 1 | no | [lga](https://ebible.org/Scriptures/details.php?id=lga) | NT+OT part (OT 3 bk, NT 27 bk) | 9614 | CC BY-SA | Latin | missing |
| 17 | msc | Sankaran Maninka | 1 | no | [msc](https://ebible.org/Scriptures/details.php?id=msc) | portions (OT 5 bk, NT 15 bk) | 8522 | CC BY-SA | Latin | missing |
| 18 | lth | Thur | 1 | no | [lth](https://ebible.org/Scriptures/details.php?id=lth) | portions (OT 2 bk, NT 18 bk) | 8410 | CC BY-SA | Latin | missing |
| 19 | mfo | Mbe | 1 | no | [mfo](https://ebible.org/Scriptures/details.php?id=mfo) | portions (OT 10 bk, NT 0 bk) | 8106 | CC BY-SA | Latin | missing |
| 20 | aab | Alumu-Tesu | 1 | no | [aab](https://ebible.org/Scriptures/details.php?id=aab) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 21 | bdv | Bodo Parja | 1 | no | [bdv](https://ebible.org/Scriptures/details.php?id=bdv) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY | Latin | missing |
| 22 | csy | Chin, Siyin | 1 | no | [csy](https://ebible.org/Scriptures/details.php?id=csy) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 23 | dif | Dieri | 1 | no | [dif](https://ebible.org/Scriptures/details.php?id=dif) | NT (OT 0 bk, NT 27 bk) | 7959 | Public Domain | Latin | missing |
| 24 | dne | Ndendeule | 1 | no | [dne](https://ebible.org/Scriptures/details.php?id=dne) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 25 | gaq | Gata' | 1 | no | [gaq](https://ebible.org/Scriptures/details.php?id=gaq) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY | Latin | missing |
| 26 | goj | Gowlan | 1 | no | [goj](https://ebible.org/Scriptures/details.php?id=goj) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Devanagari | missing |
| 27 | hlb | Halbi | 1 | no | [hlb](https://ebible.org/Scriptures/details.php?id=hlb) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Devanagari | missing |
| 28 | juy | Juray | 1 | no | [juy](https://ebible.org/Scriptures/details.php?id=juy) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY | Latin | missing |
| 29 | kff | Koya | 1 | no | [kff](https://ebible.org/Scriptures/details.php?id=kff) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 30 | lyn | Luyana | 1 | no | [lyn](https://ebible.org/Scriptures/details.php?id=lyn) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 31 | mgv | Matengo | 1 | no | [mgv](https://ebible.org/Scriptures/details.php?id=mgv) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 32 | mpa | Mpoto | 1 | no | [mpa](https://ebible.org/Scriptures/details.php?id=mpa) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 33 | mwe | Mwera | 1 | no | [mwe](https://ebible.org/Scriptures/details.php?id=mwe) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 34 | nlx | Nahali | 1 | no | [nlx](https://ebible.org/Scriptures/details.php?id=nlx) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 35 | nww | Ndwewe | 1 | no | [nww](https://ebible.org/Scriptures/details.php?id=nww) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 36 | poy | Pogolo | 1 | no | [poy](https://ebible.org/Scriptures/details.php?id=poy) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 37 | sby | Soli | 1 | no | [sby](https://ebible.org/Scriptures/details.php?id=sby) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY | Latin | missing |
| 38 | thr | Tharu, Rana | 1 | no | [thr](https://ebible.org/Scriptures/details.php?id=thr) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Devanagari | missing |
| 39 | utr | Etulo | 1 | no | [utr](https://ebible.org/Scriptures/details.php?id=utr) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 40 | xnj | Ngoni | 1 | no | [xnj](https://ebible.org/Scriptures/details.php?id=xnj) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY | Latin | missing |
| 41 | yao | Chiyawo | 1 | no | [yao](https://ebible.org/Scriptures/details.php?id=yao) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY | Latin | missing |
| 42 | ztp | Zapotec, Loxicha | 1 | no | [ztp](https://ebible.org/Scriptures/details.php?id=ztp) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 43 | dso | Desiya | 1 | no | [dso](https://ebible.org/Scriptures/details.php?id=dso) | NT (OT 0 bk, NT 27 bk) | 7958 | CC BY | Latin | missing |
| 44 | sle | Sholaga | 1 | no | [sle](https://ebible.org/Scriptures/details.php?id=sle) | NT (OT 0 bk, NT 27 bk) | 7958 | CC BY-SA | Latin | missing |
| 45 | tvn | Tavoyan | 1 | no | [tvn](https://ebible.org/Scriptures/details.php?id=tvn) | NT (OT 0 bk, NT 27 bk) | 7958 | CC BY-SA | Latin | missing |
| 46 | unx | Munda | 1 | no | [unx](https://ebible.org/Scriptures/details.php?id=unx) | NT (OT 0 bk, NT 27 bk) | 7958 | CC BY | Latin | missing |
| 47 | yns | Yansi | 1 | no | [yns](https://ebible.org/Scriptures/details.php?id=yns) | NT (OT 0 bk, NT 27 bk) | 7958 | CC BY-SA | Latin | missing |
| 48 | bhi | Bhilali | 1 | no | [bhi](https://ebible.org/Scriptures/details.php?id=bhi) | NT (OT 0 bk, NT 27 bk) | 7957 | CC BY-SA | Latin | missing |
| 49 | dov | Dombe | 1 | no | [dov](https://ebible.org/Scriptures/details.php?id=dov) | NT (OT 0 bk, NT 27 bk) | 7957 | CC BY-SA | Latin | missing |
| 50 | ikz | Ikizu | 1 | no | [ikz](https://ebible.org/Scriptures/details.php?id=ikz) | NT (OT 0 bk, NT 27 bk) | 7957 | CC BY-SA | Latin | missing |
| 51 | lag | Rangi | 1 | no | [lag](https://ebible.org/Scriptures/details.php?id=lag) | NT (OT 0 bk, NT 27 bk) | 7957 | CC BY-SA | Latin | missing |
| 52 | tyx | Teke-Tyee | 1 | no | [tyx](https://ebible.org/Scriptures/details.php?id=tyx) | NT (OT 0 bk, NT 27 bk) | 7957 | CC BY-SA | Latin | missing |
| 53 | ydd | Yiddish, Eastern | 1 | no | [ydd](https://ebible.org/Scriptures/details.php?id=ydd) | NT (OT 0 bk, NT 27 bk) | 7957 | CC BY | Hebrew | missing |
| 54 | amo | Amo | 1 | no | [amo](https://ebible.org/Scriptures/details.php?id=amo) | NT (OT 0 bk, NT 27 bk) | 7956 | CC BY-SA | Latin | missing |
| 55 | bhu | Bhunjia | 1 | no | [bhu](https://ebible.org/Scriptures/details.php?id=bhu) | NT (OT 0 bk, NT 27 bk) | 7956 | CC BY-SA | Latin | missing |
| 56 | sbk | Safwa | 1 | no | [sbk](https://ebible.org/Scriptures/details.php?id=sbk) | NT (OT 0 bk, NT 27 bk) | 7956 | CC BY | Latin | missing |
| 57 | hwo | Hwana | 1 | no | [hwo](https://ebible.org/Scriptures/details.php?id=hwo) | NT (OT 0 bk, NT 27 bk) | 7955 | CC BY-SA | Latin | missing |
| 58 | isn | Isanzu | 1 | no | [isn](https://ebible.org/Scriptures/details.php?id=isn) | NT (OT 0 bk, NT 27 bk) | 7955 | CC BY-SA | Latin | missing |
| 59 | slk | Slovak | 1 | no | [slk](https://ebible.org/Scriptures/details.php?id=slk) | NT (OT 0 bk, NT 27 bk) | 7955 | CC BY-SA | Latin | missing |
| 60 | bfz | Pahari, Mahasu | 1 | no | [bfz](https://ebible.org/Scriptures/details.php?id=bfz) | NT (OT 0 bk, NT 27 bk) | 7954 | CC BY-SA | Devanagari | missing |
| 61 | jid | Bu | 1 | no | [jid](https://ebible.org/Scriptures/details.php?id=jid) | NT (OT 0 bk, NT 27 bk) | 7954 | CC BY-SA | Latin | missing |
| 62 | reg | Kara | 1 | no | [reg](https://ebible.org/Scriptures/details.php?id=reg) | NT (OT 0 bk, NT 27 bk) | 7954 | CC BY-SA | Latin | missing |
| 63 | gyl | Gayil | 1 | no | [gyl](https://ebible.org/Scriptures/details.php?id=gyl) | NT (OT 0 bk, NT 27 bk) | 7953 | CC BY-SA | Latin | missing |
| 64 | wbi | Vwanji | 1 | no | [wbi](https://ebible.org/Scriptures/details.php?id=wbi) | NT (OT 0 bk, NT 27 bk) | 7953 | CC BY-SA | Latin | missing |
| 65 | jni | Janji | 1 | no | [jni](https://ebible.org/Scriptures/details.php?id=jni) | NT (OT 0 bk, NT 27 bk) | 7952 | CC BY-SA | Latin | missing |
| 66 | asj | Sari | 1 | no | [asj](https://ebible.org/Scriptures/details.php?id=asj) | NT (OT 0 bk, NT 27 bk) | 7951 | CC BY-SA | Latin | missing |
| 67 | cug | Cung | 1 | no | [cug](https://ebible.org/Scriptures/details.php?id=cug) | NT (OT 0 bk, NT 27 bk) | 7951 | CC BY-SA | Latin | missing |
| 68 | ncr | Ncane | 1 | no | [ncr](https://ebible.org/Scriptures/details.php?id=ncr) | NT (OT 0 bk, NT 27 bk) | 7951 | CC BY-SA | Latin | missing |
| 69 | bkw | Bekwel | 1 | no | [bkw](https://ebible.org/Scriptures/details.php?id=bkw) | NT (OT 0 bk, NT 27 bk) | 7950 | CC BY-SA | Latin | missing |
| 70 | vgr | Vaghri | 1 | no | [vgr](https://ebible.org/Scriptures/details.php?id=vgr) | NT (OT 0 bk, NT 27 bk) | 7950 | CC BY-SA | Latin | missing |
| 71 | bwo | Borna | 1 | no | [bwo](https://ebible.org/Scriptures/details.php?id=bwo) | NT (OT 0 bk, NT 27 bk) | 7948 | CC BY | Latin | missing |
| 72 | ghn | Ghanongga | 1 | no | [ghn](https://ebible.org/Scriptures/details.php?id=ghn) | NT (OT 0 bk, NT 27 bk) | 7948 | CC BY-SA | Latin | missing |
| 73 | iyx | Yaka | 1 | no | [iyx](https://ebible.org/Scriptures/details.php?id=iyx) | NT (OT 0 bk, NT 27 bk) | 7947 | CC BY-SA | Latin | missing |
| 74 | gok | Gowli | 1 | no | [gok](https://ebible.org/Scriptures/details.php?id=gok) | NT (OT 0 bk, NT 27 bk) | 7946 | CC BY-SA | Latin | missing |
| 75 | zin | Zinza | 1 | no | [zin](https://ebible.org/Scriptures/details.php?id=zin) | NT (OT 0 bk, NT 27 bk) | 7945 | CC BY-SA | Latin | missing |
| 76 | ndg | Ndengereko | 1 | no | [ndg](https://ebible.org/Scriptures/details.php?id=ndg) | NT (OT 0 bk, NT 27 bk) | 7944 | CC BY | Latin | missing |
| 77 | kiz | Kisi | 1 | no | [kiz](https://ebible.org/Scriptures/details.php?id=kiz) | NT (OT 0 bk, NT 27 bk) | 7943 | CC BY-SA | Latin | missing |
| 78 | dnv | Danu | 1 | no | [dnv](https://ebible.org/Scriptures/details.php?id=dnv) | NT (OT 0 bk, NT 27 bk) | 7941 | CC BY-SA | Latin | missing |
| 79 | ldb | Duya | 1 | no | [ldb](https://ebible.org/Scriptures/details.php?id=ldb) | NT (OT 0 bk, NT 27 bk) | 7940 | CC BY-SA | Latin | missing |
| 80 | rki | Rakhine | 1 | no | [rki](https://ebible.org/Scriptures/details.php?id=rki) | NT (OT 0 bk, NT 27 bk) | 7940 | CC BY-SA | Latin | missing |
| 81 | bhd | Bhadrawahi | 1 | no | [bhd](https://ebible.org/Scriptures/details.php?id=bhd) | NT (OT 0 bk, NT 27 bk) | 7938 | CC BY-SA | Latin | missing |
| 82 | klg | Tagakaulo | 1 | no | [klg](https://ebible.org/Scriptures/details.php?id=klg) | NT (OT 0 bk, NT 27 bk) | 7937 | CC BY-SA | Latin | missing |
| 83 | zak | Zanaki | 1 | no | [zak](https://ebible.org/Scriptures/details.php?id=zak) | NT (OT 0 bk, NT 27 bk) | 7937 | CC BY-SA | Latin | missing |
| 84 | vaa | Vaagri Booli | 1 | no | [vaa](https://ebible.org/Scriptures/details.php?id=vaa) | NT (OT 0 bk, NT 27 bk) | 7936 | CC BY-SA | Latin | missing |
| 85 | nit | Kolami, Southeastern | 1 | no | [nit](https://ebible.org/Scriptures/details.php?id=nit) | NT (OT 0 bk, NT 27 bk) | 7934 | CC BY-SA | Latin | missing |
| 86 | sbs | Kuhane | 1 | no | [sbs](https://ebible.org/Scriptures/details.php?id=sbs) | NT (OT 0 bk, NT 27 bk) | 7931 | CC BY | Latin | missing |
| 87 | mni | Meitei | 1 | no | [mni](https://ebible.org/Scriptures/details.php?id=mni) | NT (OT 0 bk, NT 27 bk) | 7929 | CC BY | Latin | missing |
| 88 | dao | Chin, Daai | 1 | no | [dao](https://ebible.org/Scriptures/details.php?id=dao) | NT (OT 0 bk, NT 27 bk) | 7926 | CC BY | Latin | missing |
| 89 | gbl | Gamit | 1 | no | [gbl](https://ebible.org/Scriptures/details.php?id=gbl) | NT (OT 0 bk, NT 27 bk) | 7923 | CC BY-SA | Gujarati | missing |
| 90 | tgj | Tagin | 1 | no | [tgj](https://ebible.org/Scriptures/details.php?id=tgj) | NT (OT 0 bk, NT 27 bk) | 7922 | CC BY | Latin | missing |
| 91 | sce | Dongxiang | 1 | no | [sce](https://ebible.org/Scriptures/details.php?id=sce) | NT (OT 0 bk, NT 27 bk) | 7920 | CC BY-SA | Latin | missing |
| 92 | bgc | Haryanvi | 1 | no | [bgc](https://ebible.org/Scriptures/details.php?id=bgc) | NT (OT 0 bk, NT 27 bk) | 7918 | CC BY-SA | Devanagari | missing |
| 93 | alw | Alaba-K'abeena | 1 | no | [alw](https://ebible.org/Scriptures/details.php?id=alw) | NT (OT 0 bk, NT 27 bk) | 7917 | CC BY-SA | Ethiopic | missing |
| 94 | tvt | Naga, Tutsa | 1 | no | [tvt](https://ebible.org/Scriptures/details.php?id=tvt) | NT (OT 0 bk, NT 27 bk) | 7916 | CC BY | Latin | missing |
| 95 | sch | Sakachep | 1 | no | [sch](https://ebible.org/Scriptures/details.php?id=sch) | NT (OT 0 bk, NT 27 bk) | 7912 | CC BY | Latin | missing |
| 96 | bgg | Bugun | 1 | no | [bgg](https://ebible.org/Scriptures/details.php?id=bgg) | NT (OT 0 bk, NT 27 bk) | 7911 | CC BY | Latin | missing |
| 97 | zga | Kinga | 1 | no | [zgam](https://ebible.org/Scriptures/details.php?id=zgam) | portions (OT 0 bk, NT 26 bk) | 7908 | CC BY | Latin | missing |
| 98 | bht | Bhattiyali | 1 | no | [bht](https://ebible.org/Scriptures/details.php?id=bht) | NT (OT 0 bk, NT 27 bk) | 7888 | CC BY-SA | Latin | missing |
| 99 | peg | Pengo | 1 | no | [peg](https://ebible.org/Scriptures/details.php?id=peg) | portions (OT 0 bk, NT 25 bk) | 7829 | CC BY-SA | Latin | missing |
| 100 | bsj | Bangwinji | 1 | no | [bsj](https://ebible.org/Scriptures/details.php?id=bsj) | portions (OT 0 bk, NT 26 bk) | 7825 | CC BY-SA | Latin | missing |
| 101 | taw | Tai | 1 | no | [taw](https://ebible.org/Scriptures/details.php?id=taw) | NT (OT 0 bk, NT 27 bk) | 7734 | CC BY-SA | Latin | missing |
| 102 | cha | Chamorro | 1 | no | [cha](https://ebible.org/Scriptures/details.php?id=cha) | portions (OT 1 bk, NT 5 bk) | 7245 | Public Domain | Latin | missing |
| 103 | yaf | Yaka | 1 | no | [yaf](https://ebible.org/Scriptures/details.php?id=yaf) | portions (OT 0 bk, NT 22 bk) | 7106 | CC BY-SA | Latin | missing |
| 104 | nkn | Nkangala | 1 | no | [nkn](https://ebible.org/Scriptures/details.php?id=nkn) | portions (OT 0 bk, NT 17 bk) | 6794 | CC BY-SA | Latin | missing |
| 105 | plj | Polci | 1 | no | [plj](https://ebible.org/Scriptures/details.php?id=plj) | portions (OT 0 bk, NT 13 bk) | 6194 | CC BY-SA | Latin | missing |
| 106 | mfm | Marghi South | 1 | no | [mfm](https://ebible.org/Scriptures/details.php?id=mfm) | portions (OT 0 bk, NT 24 bk) | 5840 | CC BY-SA | Latin | missing |
| 107 | gyz | Geji | 1 | no | [gyz](https://ebible.org/Scriptures/details.php?id=gyz) | portions (OT 0 bk, NT 11 bk) | 5742 | CC BY-SA | Latin | missing |
| 108 | pwr | Powari | 1 | no | [pwr](https://ebible.org/Scriptures/details.php?id=pwr) | portions (OT 0 bk, NT 7 bk) | 5656 | CC BY-SA | Latin | missing |
| 109 | gel | ut-Ma'in | 1 | no | [gel](https://ebible.org/Scriptures/details.php?id=gel) | portions (OT 3 bk, NT 9 bk) | 5255 | CC BY-SA | Latin | missing |
| 110 | tbx | Kapin | 1 | no | [tbx](https://ebible.org/Scriptures/details.php?id=tbx) | portions (OT 0 bk, NT 6 bk) | 5185 | CC BY-SA | Latin | missing |
| 111 | tap | Taabwa | 1 | no | [tap](https://ebible.org/Scriptures/details.php?id=tap) | portions (OT 12 bk, NT 0 bk) | 5061 | CC BY-SA | Latin | missing |
| 112 | gqa | Ga'anda | 1 | no | [gqa](https://ebible.org/Scriptures/details.php?id=gqa) | portions (OT 0 bk, NT 11 bk) | 4192 | CC BY-SA | Latin | missing |
| 113 | glw | Glavda | 1 | no | [glwl](https://ebible.org/Scriptures/details.php?id=glwl) | portions (OT 0 bk, NT 8 bk) | 3997 | CC BY-SA | Latin | missing |
| 114 | mgj | Abureni | 1 | no | [mgj](https://ebible.org/Scriptures/details.php?id=mgj) | portions (OT 0 bk, NT 13 bk) | 3892 | CC BY-SA | Latin | missing |
| 115 | cdz | Koda | 1 | no | [cdz](https://ebible.org/Scriptures/details.php?id=cdz) | portions (OT 0 bk, NT 10 bk) | 3799 | CC BY-SA | Latin | missing |
| 116 | sur | Mwaghavul | 1 | no | [sur](https://ebible.org/Scriptures/details.php?id=sur) | portions (OT 0 bk, NT 18 bk) | 3796 | CC BY-SA | Latin | missing |
| 117 | wbq | Waddar | 1 | no | [wbq](https://ebible.org/Scriptures/details.php?id=wbq) | portions (OT 0 bk, NT 10 bk) | 3793 | CC BY-SA | Latin | missing |
| 118 | bou | Bondei | 1 | no | [bou](https://ebible.org/Scriptures/details.php?id=bou) | portions (OT 0 bk, NT 4 bk) | 3779 | CC BY-SA | Latin | missing |
| 119 | bre | Breton | 1 | no | [breBRG](https://ebible.org/Scriptures/details.php?id=breBRG) | portions (OT 0 bk, NT 4 bk) | 3779 | Public Domain | Latin | missing |
| 120 | idc | Ajiya | 1 | no | [idc](https://ebible.org/Scriptures/details.php?id=idc) | portions (OT 0 bk, NT 4 bk) | 3778 | CC BY-SA | Latin | missing |
| 121 | stw | Satawalese | 1 | no | [stw](https://ebible.org/Scriptures/details.php?id=stw) | portions (OT 0 bk, NT 4 bk) | 3770 | CC BY-SA | Latin | missing |
| 122 | rei | Reli | 1 | no | [rei](https://ebible.org/Scriptures/details.php?id=rei) | portions (OT 0 bk, NT 19 bk) | 3535 | CC BY-SA | Latin | missing |
| 123 | nce | Yale | 1 | no | [nce](https://ebible.org/Scriptures/details.php?id=nce) | portions (OT 1 bk, NT 6 bk) | 3513 | CC BY-SA | Latin | missing |
| 124 | six | Somau Karia | 1 | no | [six](https://ebible.org/Scriptures/details.php?id=six) | portions (OT 0 bk, NT 12 bk) | 2932 | CC BY-SA | Latin | missing |
| 125 | ymp | Yamap | 1 | no | [ymp](https://ebible.org/Scriptures/details.php?id=ymp) | portions (OT 0 bk, NT 3 bk) | 2856 | CC BY-SA | Latin | missing |
| 126 | jum | Jumjum | 1 | no | [jum](https://ebible.org/Scriptures/details.php?id=jum) | portions (OT 1 bk, NT 1 bk) | 2601 | CC BY-SA | Latin | missing |
| 127 | puu | Yipunu | 1 | no | [puu](https://ebible.org/Scriptures/details.php?id=puu) | portions (OT 0 bk, NT 3 bk) | 2263 | CC BY-SA | Latin | missing |
| 128 | xsn | Sanga | 1 | no | [xsn](https://ebible.org/Scriptures/details.php?id=xsn) | portions (OT 0 bk, NT 2 bk) | 2222 | CC BY-SA | Latin | missing |
| 129 | rup | Armãneashti/Arumanisht | 1 | no | [rup](https://ebible.org/Scriptures/details.php?id=rup) | portions (OT 0 bk, NT 10 bk) | 2174 | CC BY-SA | Latin | missing |
| 130 | hav | Havu | 1 | no | [hav](https://ebible.org/Scriptures/details.php?id=hav) | portions (OT 0 bk, NT 2 bk) | 2155 | CC BY-SA | Latin | missing |
| 131 | bvw | Boga | 1 | no | [bvw](https://ebible.org/Scriptures/details.php?id=bvw) | portions (OT 0 bk, NT 3 bk) | 2122 | CC BY-SA | Latin | missing |
| 132 | tcn | Tichurong | 1 | no | [tcn](https://ebible.org/Scriptures/details.php?id=tcn) | portions (OT 0 bk, NT 2 bk) | 1886 | CC BY-SA | Latin | missing |
| 133 | wro | Worrorra | 1 | no | [wro](https://ebible.org/Scriptures/details.php?id=wro) | portions (OT 0 bk, NT 2 bk) | 1829 | Public Domain | Latin | missing |
| 134 | zbu | Bu (Bauchi State) | 1 | no | [zbu](https://ebible.org/Scriptures/details.php?id=zbu) | portions (OT 0 bk, NT 3 bk) | 1793 | CC BY-SA | Latin | missing |
| 135 | wja | Waja | 1 | no | [wja](https://ebible.org/Scriptures/details.php?id=wja) | portions (OT 0 bk, NT 11 bk) | 1764 | CC BY-SA | Latin | missing |
| 136 | gdf | Guduf-Gava | 1 | no | [gdf](https://ebible.org/Scriptures/details.php?id=gdf) | portions (OT 0 bk, NT 2 bk) | 1749 | CC BY-SA | Latin | missing |
| 137 | bwc | Bwile | 1 | no | [bwc](https://ebible.org/Scriptures/details.php?id=bwc) | portions (OT 0 bk, NT 3 bk) | 1226 | CC BY-SA | Latin | missing |
| 138 | omb | Ambae, East | 1 | no | [omb](https://ebible.org/Scriptures/details.php?id=omb) | portions (OT 15 bk, NT 0 bk) | 1226 | CC BY-SA | Latin | missing |
| 139 | hru | Hruso | 1 | no | [hru](https://ebible.org/Scriptures/details.php?id=hru) | portions (OT 0 bk, NT 2 bk) | 1176 | CC BY-SA | Latin | missing |
| 140 | mzq | Mori Atas | 1 | no | [mzq](https://ebible.org/Scriptures/details.php?id=mzq) | portions (OT 0 bk, NT 1 bk) | 1152 | CC BY-SA | Latin | missing |
| 141 | aqk | Aninka | 1 | no | [aqk](https://ebible.org/Scriptures/details.php?id=aqk) | portions (OT 0 bk, NT 1 bk) | 1151 | CC BY-SA | Latin | missing |
| 142 | arp | Arapaho | 1 | no | [arp](https://ebible.org/Scriptures/details.php?id=arp) | portions (OT 0 bk, NT 1 bk) | 1151 | Public Domain | Latin | missing |
| 143 | khj | Kuturmi | 1 | no | [khj](https://ebible.org/Scriptures/details.php?id=khj) | portions (OT 0 bk, NT 1 bk) | 1151 | CC BY-SA | Latin | missing |
| 144 | pdo | Padoe | 1 | no | [pdo](https://ebible.org/Scriptures/details.php?id=pdo) | portions (OT 0 bk, NT 1 bk) | 1150 | CC BY-SA | Latin | missing |
| 145 | awk | Awabakal | 1 | no | [awk](https://ebible.org/Scriptures/details.php?id=awk) | portions (OT 0 bk, NT 1 bk) | 1136 | Public Domain | Latin | missing |
| 146 | abc | Ayta, Ambala | 1 | no | [abc](https://ebible.org/Scriptures/details.php?id=abc) | portions (OT 0 bk, NT 6 bk) | 1084 | CC BY-SA | Latin | missing |
| 147 | bla | Blackfoot | 1 | no | [bla](https://ebible.org/Scriptures/details.php?id=bla) | portions (OT 0 bk, NT 1 bk) | 1071 | Public Domain | Latin | missing |
| 148 | bpx | Bareli, Palya | 1 | no | [bpx](https://ebible.org/Scriptures/details.php?id=bpx) | portions (OT 0 bk, NT 1 bk) | 1071 | CC BY | Latin | missing |
| 149 | buj | Basa-Gurmana | 1 | no | [buj](https://ebible.org/Scriptures/details.php?id=buj) | portions (OT 0 bk, NT 1 bk) | 1071 | CC BY-SA | Latin | missing |
| 150 | njd | Ndonde Hamba | 1 | no | [njd](https://ebible.org/Scriptures/details.php?id=njd) | portions (OT 0 bk, NT 1 bk) | 1071 | CC BY-SA | Latin | missing |
| 151 | kqa | Mum | 1 | no | [kqa](https://ebible.org/Scriptures/details.php?id=kqa) | portions (OT 0 bk, NT 1 bk) | 1046 | CC BY-SA | Latin | missing |
| 152 | dji | Djinang | 1 | no | [dji](https://ebible.org/Scriptures/details.php?id=dji) | portions (OT 1 bk, NT 2 bk) | 911 | CC BY-SA | Latin | missing |
| 153 | krh | Kurama | 1 | no | [krh](https://ebible.org/Scriptures/details.php?id=krh) | portions (OT 0 bk, NT 7 bk) | 710 | CC BY-SA | Latin | missing |
| 154 | mey | Hassaniyya | 1 | no | [mey](https://ebible.org/Scriptures/details.php?id=mey) | portions (OT 1 bk, NT 0 bk) | 693 | CC BY-SA | Latin | missing |
| 155 | cfm | Falam | 1 | no | [cfm](https://ebible.org/Scriptures/details.php?id=cfm) | portions (OT 0 bk, NT 1 bk) | 680 | CC BY-SA | Latin | missing |
| 156 | pll | Palaung, Shwe | 1 | no | [pll](https://ebible.org/Scriptures/details.php?id=pll) | portions (OT 0 bk, NT 1 bk) | 680 | CC BY-SA | Latin | missing |
| 157 | bea | Beaver | 1 | no | [bea](https://ebible.org/Scriptures/details.php?id=bea) | portions (OT 0 bk, NT 1 bk) | 678 | Public Domain | Latin | missing |
| 158 | pub | Purum | 1 | no | [pub](https://ebible.org/Scriptures/details.php?id=pub) | portions (OT 0 bk, NT 1 bk) | 672 | CC BY-SA | Latin | missing |
| 159 | anh | Nend | 1 | no | [anh](https://ebible.org/Scriptures/details.php?id=anh) | portions (OT 0 bk, NT 1 bk) | 635 | CC BY-SA | Latin | missing |
| 160 | nay | Narrinyeri | 1 | no | [nay](https://ebible.org/Scriptures/details.php?id=nay) | portions (OT 2 bk, NT 2 bk) | 390 | Public Domain | Latin | missing |
| 161 | pga | Arabic, Sudanese Creole | 1 | no | [pga](https://ebible.org/Scriptures/details.php?id=pga) | portions (OT 0 bk, NT 5 bk) | 375 | CC BY-SA | Latin | missing |
| 162 | thd | Thayore | 1 | no | [thd](https://ebible.org/Scriptures/details.php?id=thd) | portions (OT 1 bk, NT 3 bk) | 170 | CC BY | Latin | missing · DRAFT |
| 163 | yij | Yindjibarndi | 1 | no | [yij](https://ebible.org/Scriptures/details.php?id=yij) | portions (OT 0 bk, NT 1 bk) | 16 | CC BY | Latin | missing |
| 164 | afr | Afrikaans | 1 | no | [afr](https://ebible.org/Scriptures/details.php?id=afr) | portions (OT 0 bk, NT 1 bk) | 13 | CC BY-SA | Latin | missing · DRAFT |
| 165 | kky | Guugu Yimidhirr | 1 | no | [kky](https://ebible.org/Scriptures/details.php?id=kky) | portions (OT 0 bk, NT 1 bk) | 9 | Public Domain | Latin | missing |
| 166 | bbd | Bau | 1 | no | [bbd](https://ebible.org/Scriptures/details.php?id=bbd) | portions (OT 0 bk, NT 0 bk) |  | CC BY-SA | Latin | missing |
| 167 | kld | Gamilaraay | 1 | no | [kld](https://ebible.org/Scriptures/details.php?id=kld) | portions (OT 0 bk, NT 0 bk) |  | Public Domain | Latin | missing |
| 168 | shr | Shi | 1 | yes | [shr](https://ebible.org/Scriptures/details.php?id=shr) | Bible (OT 39 bk, NT 27 bk) | 31343 | CC BY | Latin | missing |
| 169 | lin | Lingála | 1 | yes | [lin](https://ebible.org/Scriptures/details.php?id=lin) | Bible (OT 39 bk, NT 27 bk) | 31169 | CC BY-SA | Latin | missing |
| 170 | yal | Yalunka | 1 | yes | [yal](https://ebible.org/Scriptures/details.php?id=yal) | Bible (OT 39 bk, NT 27 bk) | 31168 | CC BY-SA | Latin | missing |
| 171 | mkw | Kituba | 1 | yes | [mkw](https://ebible.org/Scriptures/details.php?id=mkw) | Bible (OT 39 bk, NT 27 bk) | 31165 | CC BY-SA | Latin | missing |
| 172 | cth | Chin, Thaiphum | 1 | yes | [cth](https://ebible.org/Scriptures/details.php?id=cth) | Bible (OT 39 bk, NT 27 bk) | 31104 | CC BY-SA | Latin | missing |
| 173 | lug | Luganda | 1 | yes | [lug](https://ebible.org/Scriptures/details.php?id=lug) | Bible (OT 39 bk, NT 27 bk) | 31104 | CC BY-SA | Latin | missing |
| 174 | nya | Chichewa | 1 | yes | [nya](https://ebible.org/Scriptures/details.php?id=nya) | Bible (OT 39 bk, NT 27 bk) | 31104 | CC BY-SA | Latin | missing |
| 175 | ckb | Central Kurdish | 1 | yes | [ckb](https://ebible.org/Scriptures/details.php?id=ckb) | Bible (OT 39 bk, NT 27 bk) | 31103 | CC BY-SA | Arabic | missing |
| 176 | hne | Chhattisgarhi | 1 | yes | [hne](https://ebible.org/Scriptures/details.php?id=hne) | Bible (OT 39 bk, NT 27 bk) | 31103 | CC BY-SA | Devanagari | missing |
| 177 | ibo | Igbo | 1 | yes | [ibo](https://ebible.org/Scriptures/details.php?id=ibo) | Bible (OT 39 bk, NT 27 bk) | 31103 | CC BY-SA | Latin | missing |
| 178 | luo | Dholuo | 1 | yes | [luo](https://ebible.org/Scriptures/details.php?id=luo) | Bible (OT 39 bk, NT 27 bk) | 31103 | CC BY-SA | Latin | missing |
| 179 | nde | Ndebele | 1 | yes | [nde](https://ebible.org/Scriptures/details.php?id=nde) | Bible (OT 39 bk, NT 27 bk) | 31103 | CC BY-SA | Latin | missing |
| 180 | sna | chiShona | 1 | yes | [sna](https://ebible.org/Scriptures/details.php?id=sna) | Bible (OT 39 bk, NT 27 bk) | 31103 | CC BY-SA | Latin | missing |
| 181 | epo | Esperanto | 1 | yes | [epo](https://ebible.org/Scriptures/details.php?id=epo) | Bible (OT 39 bk, NT 27 bk) | 31102 | Public Domain | Latin | missing |
| 182 | haw | Hawaiian | 1 | yes | [haw1868](https://ebible.org/Scriptures/details.php?id=haw1868) | Bible (OT 39 bk, NT 27 bk) | 31102 | Public Domain | Latin | missing |
| 183 | ton | Tongan | 1 | yes | [ton](https://ebible.org/Scriptures/details.php?id=ton) | Bible (OT 39 bk, NT 27 bk) | 31102 | Public Domain | Latin | missing |
| 184 | kik | Gikuyu | 1 | yes | [kik](https://ebible.org/Scriptures/details.php?id=kik) | Bible (OT 39 bk, NT 27 bk) | 31101 | CC BY-SA | Latin | missing |
| 185 | ach | Acholi | 1 | yes | [ach](https://ebible.org/Scriptures/details.php?id=ach) | Bible (OT 39 bk, NT 27 bk) | 31093 | Public Domain | Latin | missing |
| 186 | kbq | Kamano | 1 | yes | [kbq](https://ebible.org/Scriptures/details.php?id=kbq) | Bible (OT 39 bk, NT 27 bk) | 31092 | CC BY-SA | Latin | missing |
| 187 | tdx | Malagasy, Tandroy-Mahafaly | 1 | yes | [tdx](https://ebible.org/Scriptures/details.php?id=tdx) | Bible (OT 39 bk, NT 27 bk) | 31081 | CC BY-SA | Latin | missing · DRAFT |
| 188 | cek | Chin, Eastern Khumi | 1 | yes | [cekak](https://ebible.org/Scriptures/details.php?id=cekak) | Bible (OT 39 bk, NT 27 bk) | 31075 | Public Domain (outside Myanmar) | Latin | missing |
| 189 | gax | gujii | 1 | yes | [gax](https://ebible.org/Scriptures/details.php?id=gax) | Bible (OT 39 bk, NT 27 bk) | 31068 | CC BY-SA | Latin | missing |
| 190 | kor | Korean | 1 | yes | [kor](https://ebible.org/Scriptures/details.php?id=kor) | Bible (OT 39 bk, NT 27 bk) | 30991 | Public Domain | Hangul | missing |
| 191 | kos | Kosraean | 1 | yes | [kos](https://ebible.org/Scriptures/details.php?id=kos) | Bible (OT 39 bk, NT 27 bk) | 30946 | Public Domain | Latin | missing |
| 192 | hil | Ilonggo | 1 | yes | [hil](https://ebible.org/Scriptures/details.php?id=hil) | Bible (OT 39 bk, NT 27 bk) | 30334 | CC BY-SA | Latin | missing |
| 193 | beo | Beami | 1 | yes | [beo](https://ebible.org/Scriptures/details.php?id=beo) | Bible (OT 39 bk, NT 27 bk) | 30059 | CC BY-SA | Latin | missing |
| 194 | zaj | Zaramo | 2 | no | [zajp](https://ebible.org/Scriptures/details.php?id=zajp) | NT+OT part (OT 2 bk, NT 27 bk) | 10700 | CC BY-SA | Latin | missing |
| 195 | isl | Icelandic | 2 | no | [isl](https://ebible.org/Scriptures/details.php?id=isl) | NT+OT part (OT 1 bk, NT 27 bk) | 9906 | CC BY-SA | Latin | missing |
| 196 | row | Dela-Oenale | 1 | no | [row](https://ebible.org/Scriptures/details.php?id=row) | NT+OT part (OT 1 bk, NT 27 bk) | 9084 | CC BY-SA | Latin | missing |
| 197 | kdc | Kutu | 2 | no | [kdc2014](https://ebible.org/Scriptures/details.php?id=kdc2014) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 198 | rhg | Rohingya | 2 | no | [rhgc](https://ebible.org/Scriptures/details.php?id=rhgc) | NT (OT 0 bk, NT 27 bk) | 7958 | CC BY-SA | Latin | missing |
| 199 | ekk | Estonian, Standard | 2 | no | [ekk](https://ebible.org/Scriptures/details.php?id=ekk) | NT (OT 0 bk, NT 27 bk) | 7957 | CC BY-SA | Latin | missing |
| 200 | mgh | Makhuwa-Meetto | 2 | no | [mgh2016](https://ebible.org/Scriptures/details.php?id=mgh2016) | NT (OT 0 bk, NT 27 bk) | 7957 | CC BY-SA | Latin | missing |
| 201 | rmn | Romani, Balkan | 2 | no | [rmna](https://ebible.org/Scriptures/details.php?id=rmna) | NT (OT 0 bk, NT 27 bk) | 7956 | CC BY-SA | Latin | missing |
| 202 | gux | Gourmanchéma | 2 | no | [gux](https://ebible.org/Scriptures/details.php?id=gux) | NT (OT 0 bk, NT 27 bk) | 7955 | CC BY | Latin | missing |
| 203 | bsw | Baiso | 2 | no | [bswe](https://ebible.org/Scriptures/details.php?id=bswe) | NT (OT 0 bk, NT 27 bk) | 7950 | CC BY-SA | Latin | missing |
| 204 | mfx | Melo | 2 | no | [mfxe](https://ebible.org/Scriptures/details.php?id=mfxe) | NT (OT 0 bk, NT 27 bk) | 7938 | CC BY-SA | Latin | missing |
| 205 | oyd | Oyda | 2 | no | [oyde](https://ebible.org/Scriptures/details.php?id=oyde) | NT (OT 0 bk, NT 27 bk) | 7931 | CC BY-SA | Latin | missing |
| 206 | jnj | Yemsa | 2 | no | [jnje](https://ebible.org/Scriptures/details.php?id=jnje) | NT (OT 0 bk, NT 27 bk) | 7924 | CC BY-SA | Latin | missing |
| 207 | kfc | Konda-Dora | 2 | no | [kfcp](https://ebible.org/Scriptures/details.php?id=kfcp) | portions (OT 0 bk, NT 26 bk) | 7897 | CC BY-SA | Latin | missing |
| 208 | kxv | Kuvi | 2 | no | [kxv](https://ebible.org/Scriptures/details.php?id=kxv) | portions (OT 0 bk, NT 26 bk) | 7870 | CC BY-SA | Latin | missing |
| 209 | ulk | Meriam | 2 | no | [ulk1902](https://ebible.org/Scriptures/details.php?id=ulk1902) | portions (OT 0 bk, NT 4 bk) | 3779 | Public Domain | Latin | missing |
| 210 | tsw | Tsishingini | 2 | no | [tsw](https://ebible.org/Scriptures/details.php?id=tsw) | portions (OT 6 bk, NT 0 bk) | 1929 | CC BY-SA | Latin | missing |
| 211 | kdl | Tsikimba | 2 | no | [kdl](https://ebible.org/Scriptures/details.php?id=kdl) | portions (OT 5 bk, NT 0 bk) | 1149 | CC BY-SA | Latin | missing |
| 212 | ewe | eʋegbe | 1 | yes | [ewe](https://ebible.org/Scriptures/details.php?id=ewe) | Bible (OT 39 bk, NT 27 bk) | 31103 | CC BY-SA | Latin | missing |
| 213 | hat | Haitian | 2 | yes | [hatbsa](https://ebible.org/Scriptures/details.php?id=hatbsa) | Bible (OT 39 bk, NT 27 bk) | 31103 | CC BY-SA | Latin | missing |
| 214 | tha | Thai | 2 | yes | [thafb](https://ebible.org/Scriptures/details.php?id=thafb) | Bible (OT 39 bk, NT 27 bk) | 31103 | Public Domain | Thai | missing · DRAFT |
| 215 | gaz | Oromo, West Central | 2 | yes | [gaz](https://ebible.org/Scriptures/details.php?id=gaz) | Bible (OT 39 bk, NT 27 bk) | 31102 | CC BY-SA | Latin | missing |
| 216 | ilo | Ilocano | 1 | yes | [iloulb](https://ebible.org/Scriptures/details.php?id=iloulb) | Bible (OT 39 bk, NT 27 bk) | 31102 | CC BY-SA | Latin | missing |
| 217 | twi | Twi | 2 | yes | [twi](https://ebible.org/Scriptures/details.php?id=twi) | Bible (OT 39 bk, NT 27 bk) | 31100 | CC BY-SA | Latin | missing |
| 218 | mdy | Male | 2 | yes | [mdyeth](https://ebible.org/Scriptures/details.php?id=mdyeth) | Bible (OT 39 bk, NT 27 bk) | 30506 | CC BY-SA | Ethiopic | missing |
| 219 | msy | Aruamu | 2 | yes | [msy2020](https://ebible.org/Scriptures/details.php?id=msy2020) | Bible (OT 39 bk, NT 27 bk) | 29926 | CC BY-SA | Latin | missing |
| 220 | hre | Hre | 2 | yes | [hrebt](https://ebible.org/Scriptures/details.php?id=hrebt) | NT+OT part (OT 4 bk, NT 27 bk) | 12848 | CC BY-SA | Latin | missing |
| 221 | jpn | Japanese | 2 | yes | [jpn1965](https://ebible.org/Scriptures/details.php?id=jpn1965) | NT (OT 0 bk, NT 27 bk) | 7939 | Public Domain | Latin | missing |
| 222 | lit | Lithuanian | 2 | yes | [lit](https://ebible.org/Scriptures/details.php?id=lit) | Bible (OT 39 bk, NT 27 bk) | 7136 | CC BY-SA | Latin | missing |
| 223 | hrv | Croatian | 2 | no | [hrv](https://ebible.org/Scriptures/details.php?id=hrv) | NT+OT part (OT 38 bk, NT 27 bk) | 31169 | Public Domain | Latin | missing |
| 224 | nag | Naga Pidgin | 1 | no | [nag](https://ebible.org/Scriptures/details.php?id=nag) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 225 | cop | Coptic | 3 | no | [copcnt](https://ebible.org/Scriptures/details.php?id=copcnt) | NT (OT 0 bk, NT 27 bk) | 7957 | Public Domain | Coptic | missing |
| 226 | quc | K'iche' | 3 | no | [quctt](https://ebible.org/Scriptures/details.php?id=quctt) | NT (OT 0 bk, NT 27 bk) | 7957 | CC BY | Latin | missing |
| 227 | tsn | Setswana | 3 | no | [tsn](https://ebible.org/Scriptures/details.php?id=tsn) | NT (OT 0 bk, NT 27 bk) | 7586 | CC BY-SA | Latin | missing |
| 228 | hlt | Chin, Matu | 3 | yes | [hlt](https://ebible.org/Scriptures/details.php?id=hlt) | Bible (OT 39 bk, NT 27 bk) | 31104 | Public Domain (outside Myanmar) | Latin | missing |
| 229 | pan | Panjabi, Eastern | 1 | yes | [pan](https://ebible.org/Scriptures/details.php?id=pan) | Bible (OT 39 bk, NT 27 bk) | 31104 | CC BY-SA | Gurmukhi | missing |
| 230 | asm | Assamese | 1 | yes | [asmfb](https://ebible.org/Scriptures/details.php?id=asmfb) | Bible (OT 39 bk, NT 27 bk) | 31092 | CC BY-SA | Bengali | missing |
| 231 | dwr | Dawro | 3 | yes | [dwrENT](https://ebible.org/Scriptures/details.php?id=dwrENT) | Bible (OT 39 bk, NT 27 bk) | 30815 | CC BY-SA | Ethiopic | missing |
| 232 | srp | Serbian | 4 | yes | [srp1865](https://ebible.org/Scriptures/details.php?id=srp1865) | Bible (OT 39 bk, NT 27 bk) | 31111 | Public Domain | Latin | missing |
| 233 | ceb | Cebuano | 2 | yes | [cebulb](https://ebible.org/Scriptures/details.php?id=cebulb) | Bible (OT 39 bk, NT 27 bk) | 31103 | CC BY-SA | Latin | missing |
| 234 | ron | Romanian | 4 | yes | [ron1924](https://ebible.org/Scriptures/details.php?id=ron1924) | Bible (OT 39 bk, NT 27 bk) | 31102 | Public Domain | Cyrillic | missing |
| 235 | gmv | Gamo | 4 | yes | [gmve](https://ebible.org/Scriptures/details.php?id=gmve) | Bible (OT 39 bk, NT 27 bk) | 30906 | CC BY-SA | Ethiopic | missing |
| 236 | uig | Uyghur | 4 | yes | [uigara](https://ebible.org/Scriptures/details.php?id=uigara) | Bible (OT 39 bk, NT 27 bk) | 30826 | CC BY-SA | Arabic | missing |
| 237 | pon | Pohnpeian | 4 | yes | [pon](https://ebible.org/Scriptures/details.php?id=pon) | NT+OT part (OT 1 bk, NT 27 bk) | 10415 | Public Domain | Latin | missing |
| 238 | gof | Goofa | 5 | yes | [gofe](https://ebible.org/Scriptures/details.php?id=gofe) | Bible (OT 39 bk, NT 27 bk) | 30977 | CC BY-SA | Ethiopic | missing |
| 239 | rmy | Romani, Vlax | 6 | no | [rmyChergash](https://ebible.org/Scriptures/details.php?id=rmyChergash) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |
| 240 | san | Sanskrit | 22 | no | [sanasm](https://ebible.org/Scriptures/details.php?id=sanasm) | NT (OT 0 bk, NT 27 bk) | 7959 | CC BY-SA | Latin | missing |

## Blocked on eBible, open on Door43 (released)

| Code | Language | Best on eBible | Open source elsewhere |
|---|---|---|---|
| amh | Amharic | NC | yes: Door43 Door43-Catalog/am_ulb (66 books, CC BY-SA 4.0) |
| bjn | Banjar | no licence / all rights reserved | yes: Door43 bahtraku/PB-Banjar-Edisi-Percobaan (27 books, CC BY-SA 4.0) |
| set | Sentani | no licence / all rights reserved | yes: Door43 bahtraku/PB-Sentani-Tengah-Nolobhu-Edisi-Percobaan (27 books, CC BY-SA 4.0) |
| tgk | Tajik | ND (BY-NC-ND) | yes: Door43 Door43-Catalog/tg_ult (1 books, CC BY-SA 4.0) |
| zlm | Malay | ND (BY-ND) | yes: Door43 bahtraku/PB-Akit-Edisi-Percobaan (27 books, CC BY-SA 4.0) |
| pmy | Malay, Papuan | no licence / all rights reserved | yes: Door43 saripurnomo/pmy_phm_text_ulb_L2 (1 books, CC BY-SA 4.0); saripurnomo/pmy_1ti_text_ulb_L2 (1 books, CC BY-SA 4.0); saripurnomo/pmy_col_text_ulb_L2 (1 books, CC BY-SA 4.0) … |

Notes: Amharic's Door43 ULB is a whole Bible (66 books) under CC BY-SA 4.0, where eBible's only Amharic text is
non-commercial. The Akit repo is a Malay variety (tag zlm-x-akit), not standard Malay. Tajik and Papuan Malay have single
books only.

## Not on eBible at all, open on Door43 (released)

The ULB repos are unfoldingWord's own; "Edisi Percobaan" means trial edition (31 repos from one Indonesian publisher,
bahtraku, which also released the Pendau New Testament). Plateau Malagasy, the national language of Madagascar, has no text on eBible at all.

| Code | Language (Door43 name) | Door43 release(s) |
|---|---|---|
| adn | Adang | [bahtraku/PB-Adang-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Adang-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| aqm | Atohwaim | [bahtraku/PB-Atohwaim-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Atohwaim-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| bkr | Dusun Kalahien | [bahtraku/PB-Dusun-Kalahien-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Dusun-Kalahien-Edisi-Percobaan) (27 books, CC BY-SA 4.0); [bahtraku/PB-Paju-Epat-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Paju-Epat-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| btm | Batak Mandailing | [bahtraku/PB-Batak-Mandailing-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Batak-Mandailing-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| dun | Dusun Deyah | [bahtraku/PB-Dusun-Deyah-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Dusun-Deyah-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| hna | Mina (Cameroon) | [Door43-Catalog/hna_ulb](https://git.door43.org/Door43-Catalog/hna_ulb) (3 books, CC BY-SA 4.0) |
| iba | Dayak Salako | [bahtraku/PB-Dayak-Salako-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Dayak-Salako-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| kbp | Kabiyè | [Door43-Catalog/kbp_ulb](https://git.door43.org/Door43-Catalog/kbp_ulb) (3 books, CC BY-SA 4.0) |
| kdy | Keder | [bahtraku/PB-Keijer-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Keijer-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| knl | Dayak Kebahatn Ulak | [bahtraku/PB-Dayak-Kebahatn-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Dayak-Kebahatn-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| knx | Dayak Bajare | [bahtraku/PB-Dayak-Bajare-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Dayak-Bajare-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| kod | Kodi | [bahtraku/PB-Kodi-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Kodi-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| kpo | Ikposo | [Door43-Catalog/kpo_ulb](https://git.door43.org/Door43-Catalog/kpo_ulb) (2 books, CC BY-SA 4.0) |
| kps | Kaigar | [bahtraku/PB-Kaigar-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Kaigar-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| kvb | Kubu | [bahtraku/PB-Kubu-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Kubu-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| las | Lama (Togo) | [Door43-Catalog/las_ulb](https://git.door43.org/Door43-Catalog/las_ulb) (4 books, CC BY-SA 4.0) |
| lbx | Lawangan | [bahtraku/PB-Lawangan-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Lawangan-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| lio | Liki | [bahtraku/PB-Liki-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Liki-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| lmy | Lamboya | [bahtraku/PB-Lamboya-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Lamboya-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| lpx | Lopit | [Door43-Catalog/lpx_ulb](https://git.door43.org/Door43-Catalog/lpx_ulb) (1 books, CC BY-SA 4.0) |
| lra | Rara Bakati' | [bahtraku/PB-Bakati-Rara-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Bakati-Rara-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| lur | Laura | [bahtraku/PB-Laura-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Laura-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| mhy | Dayak Ma'anyan Banua Lima | [bahtraku/PB-Benua-Lima-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Benua-Lima-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| mvd | Mamboru | [bahtraku/PB-Mamboru-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Mamboru-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| mzn | زبان مازندرانی | [Door43-Catalog/mzn_ulb](https://git.door43.org/Door43-Catalog/mzn_ulb) (3 books, CC BY-SA 4.0) |
| orz | Raran'kwa | [bahtraku/PB-Rarankwa-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Rarankwa-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| pku | Paku | [bahtraku/PB-Paku-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Paku-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| plt | Plateau Malagasy | [Door43-Catalog/plt_ulb](https://git.door43.org/Door43-Catalog/plt_ulb) (66 books, CC BY-SA 4.0) |
| ret | Retta | [bahtraku/PB-Reta-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Reta-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| rml | Baltic Romani | [DevleskoDrom/rml_rhb](https://git.door43.org/DevleskoDrom/rml_rhb) (67 books, CC BY-SA 4.0); [rm_ol/rml_rbs](https://git.door43.org/rm_ol/rml_rbs) (11 books, CC BY-SA 4.0) |
| saw | Sawi | [bahtraku/PL-Sawi-Edisi-Percobaan](https://git.door43.org/bahtraku/PL-Sawi-Edisi-Percobaan) (39 books, CC BY-SA 4.0) |
| skv | Skou | [bahtraku/PB-Skou-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Skou-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| sob | Sobei | [bahtraku/PB-Sobei-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Sobei-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| swr | Saweru | [bahtraku/PB-Saweru-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Saweru-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| tnm | Tabla | [bahtraku/PB-Tabla-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Tabla-Edisi-Percobaan) (27 books, CC BY-SA 4.0); [bahtraku/PB-Yokari-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Yokari-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| tpf | Tarpia | [bahtraku/PB-Tarpia-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Tarpia-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| ums | Pendau | [bahtraku/Perjanjian-Baru-Pendau](https://git.door43.org/bahtraku/Perjanjian-Baru-Pendau) (27 books, CC BY-SA 4.0) |
| wnk | Wanukaka | [bahtraku/PB-Wanukaka-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Wanukaka-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| xdy | Dayak Tamuan | [bahtraku/PB-Dayak-Tamuan-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Dayak-Tamuan-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| xem | Hibun | [bahtraku/PB-Dayak-Hibun-Edisi-Percobaan](https://git.door43.org/bahtraku/PB-Dayak-Hibun-Edisi-Percobaan) (27 books, CC BY-SA 4.0) |
| xsu | Sanumá | [idiomasPuentes/xsu_tji](https://git.door43.org/idiomasPuentes/xsu_tji) (4 books, CC BY-SA 4.0) |

## Files

- docs/underserved-languages-survey.md (this; the owner's open questions are kept apart, not in the repo), docs/underserved-languages-survey.csv (per language, ranked; Door43-only
  languages at the end), docs/ebible-texts-licences.csv (per text), docs/errata/ebible.md.
- scripts/check-ebible-import.mts (new checker), scripts/import-ebible.ts (Dhanki and Holiya cleanup), scripts/test-verse-cuts.mts.
- Pilot: data/catalog.json, data/versification/{vid-pbt,ahr-twftw,dhn-twftw,hoy-twftw,lbm-twftw}.json,
  data/texts/bible/<same five>/, LICENSES.md, src/lib/languages.ts, src/app/globals.css, package.json.
