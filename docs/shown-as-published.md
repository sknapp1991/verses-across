# Shown as published: texts we may show but not change or pass on

Decided by the owner on 2026-12-30 (his words: "I have already promised the site stays free and ad-free... I understand
using some stuff that we cant share and pointing to the people where we got it from"). Until then, texts under a
non-commercial (NC) or no-derivatives (ND) licence stayed out of Verses Across. From now on they may come in on these
terms:

1. **Shown as published.** Their words and punctuation are never cleaned up. Not a typo, not a stray mark, not a
   bracket in the wrong verse. (Footnotes, headings and speaker labels are left out, and verses are lined up on our
   grid with their own numbers shown, as for every Bible here; see below.)
2. **Credited, with a link to the source** (the copyright line, the licence with a link to it, and the source's own
   copyright page).
3. **Not offered as packaged downloads on the site.** Their /reuse page says why and sends people to the source, under
   the source's own terms. The public repository does carry their files (in data/texts, as it carries other restricted
   texts) under their own licences, not the code's AGPL; the licence allows that kind of unchanged, credited,
   non-commercial sharing. Anyone who takes them from the repository must follow each text's licence (non-commercial, no
   changes, credit), and is better off getting them from the source. /reuse names them, from the catalog.
4. **Faults are listed, not fixed** (docs/errata/ebible.md), and readers see a "Shown as published" note.

This is not legal advice. It is how we read the licences and Creative Commons' own explanations of them. Where we are
unsure, it says so.

## What "non-commercial" means

Creative Commons' licence text (CC BY-NC-ND 4.0, section 1) defines it:

> "NonCommercial means not primarily intended for or directed towards commercial advantage or monetary compensation."

Creative Commons' FAQ adds, in its own words: whether a use is commercial depends on the use and its purpose, not on
who is using it ("If you are a nonprofit or charitable organization", your use can still be commercial, and a company's
use can be non-commercial); "Charging for access may not be permitted with NC-licensed material"; and "CC cannot advise
you on what is and is not commercial use."

**Why Verses Across fits.** It is free, has no ads, no purchases, no paid tier, no account and no paywall, in the browser
and in the Play app. Nothing is sold, and no one is charged to read. That the site's operator is a small company does not
by itself make the use commercial, by the FAQ's reasoning above.

**What would break it** (any of these means NC texts must come down first, or be licensed):

- ads of any kind, sponsored placements or affiliate links on pages that show them;
- charging for access: a paid app, a subscription, in-app purchases, "premium" features;
- selling copies: print editions, PDFs, data, an API;
- using them in the site's social posts if those accounts earn money (monetised video, paid promotion);
- using the site to sell something else (for example, a page with NC texts that advertises the operator's paid apps).

**Asking for support, honestly.** A "support us" button is not a sale, and CC's FAQ doesn't address donations. But money
coming in "in connection with" the site can be argued to make it "directed towards monetary compensation", and the
site's code already says so (src/lib/support.ts: SUPPORT_URL is empty by the owner's decision of 2026-12-29, partly for
this reason, and a company asking for gifts may need to register as a charity solicitor). Keep it off while NC texts are
carried, or ask a lawyer first. We are not lawyers.

## What "no derivatives" forbids us

eBible.org's copyright pages put it in plain words: "You do not change any of the words or punctuation of the
Scriptures." For us that means **no cleanups at all** for these texts:

- no fixing of typos or stray characters (the importer's FIXES and SOURCE_CLEAN);
- no moving a bracket to the verse it opens;
- no removing a verse number typed into the words;
- no splitting, renumbering or patching verses (SPLITS, RENUMBER, data/source-patches);
- no stripping of brackets (stripBrackets);
- no AI gap filler shown in their column, and no AI translation made from them.

`scripts/import-ebible.ts` refuses to import a version marked `asPublished` if any of these exists for it, and
`scripts/test-reuse.mts` checks that again for every such version.

**What we think is format, not a change.** CC BY-NC-ND 4.0 section 2(a)(4) lets anyone use the work "in all media and
formats" and make the technical changes needed for that, and says "simply making modifications authorized by this
Section 2(a)(4) never produces Adapted Material." CC's FAQ: "CC licenses grant permission to use the licensed material
in any media or format regardless of the format... This is true even if you have applied a NoDerivatives license to your
work." The Wycliffe and SIM pages go further: "you have permission to port the text to different file formats, as long
as you do not change any of the text or punctuation of the Bible." On that ground we treat these as format:

- reading the publisher's file into one verse per row, and collapsing line breaks and spaces;
- lining verses up on the KJV verse grid: verses the publisher gives together are shown together, and words it numbers
  differently (3 John 15, Revelation 12:18) are shown under the English number, **with its own number beside them**;
- where a source numbers two verses together but gives only one verse's words (often a verse most modern translations
  leave out, such as Mark 9:44 or Romans 16:24), the joined cell is shown as the source numbers it, and the text's note
  names it;
- reading a verse or a book from the publisher's own USFM where eBible.org's plain-text file cuts a verse short or types
  a heading into it (the Song of Songs' speaker labels). That brings the text closer to what was published, not further.

**What we leave out**, as for every Bible here: footnotes, cross-references, section headings, book introductions, and
pictures. eBible's pages allow sharing "this Bible translation or extracts from it", so we read this as an extract, not a
change. **Where we're unsure:**

- whether leaving out a footnote marked inside a verse counts as a change under the licence (we think not: it is the
  same as quoting the verse without its footnote, which every Bible quotation does);
- whether lining verses up on the KJV grid counts as a change: joined verses shown as one cell, and words the source
  numbers differently (3 John 15, Revelation 12:18, Psalm 47:10) shown under the English number, with the source's own
  number beside them. We think it is layout, the words and their order unchanged, but CC's definition of Adapted
  Material includes "arranged", so we're not certain;
- whether showing verses in number order counts as rearranging when the publisher prints some out of order (Isaiah
  38:21-22 after 38:6 in two SIM Bibles). We don't know, so those texts are **held** until the owner decides;
- whether read-aloud audio we render ahead of time (rather than the reader's own device voice) is format or a
  performance. Don't make pre-rendered audio for these texts until that's settled;
- headings that carry Scripture punctuation: a heading (left out, as headings are) can hold the "[" that opens a
  bracketed passage, or stand over words the publisher gives without a verse number, so leaving it out strands a "]" or
  runs those words into the verse before. We don't know a way to show such a passage unchanged on our grid, so the
  chapter is left out with a note sending readers to the source (wave 5: Mark 16 in Helong, Lole and Tii);
- whether Ask AI's explanations or rewordings of a verse could count as an adaptation. Made for one reader on request,
  we think not; saved, shared or published as a text, they would be. (Not checked in the helper's code for this rule.)

## Known faults

A text shown as published keeps its faults. When the checks find one (a verse that runs into its neighbour, a garbled
verse, a stray mark), it is:

- written in docs/errata/ebible.md, under the text's eBible id, with the verse and what is wrong;
- named in the version's licence note in data/catalog.json ("Known faults, left as published: ...");
- linked from its /reuse page ("Faults we found in this text (left as published)");
- allowed in data/verse-repeats-allow.json under "known" if the repeated-verse check flags it, so the check passes but
  the fault stays on record.

Best next step for a real fault: tell the publisher (the copyright page names them), and re-import when they fix it.

## What a reader sees

Under Sources & credits in the reader, on the work's page and on /reuse: the copyright line, the licence (linked to
Creative Commons), a link to the copyright page and source, and:

> **Shown as published.** Its licence (CC BY-NC-ND 4.0) allows sharing it only unchanged and not for profit, so its words
> and punctuation are as eBible.org has them, without our usual fixes. As with every Bible here, footnotes, headings and
> speaker labels are left out, and its verses are lined up on our verse grid with its own numbers shown. Faults we
> notice are listed, not changed.

The /reuse page for the version says it is not offered and why, and links to the source.

## Which licences are acceptable

From the survey of all 1,568 eBible.org copyright pages (docs/ebible-texts-licences.csv), re-read for this rule on
2026-12-30:

| Copyright page | Texts | OK to show as published? |
|---|---|---|
| CC BY-NC-ND 4.0, eBible.org's standard wording | 356 | **Yes** |
| CC BY-NC-ND 4.0 plus an older Wycliffe or SIM statement of CC BY-NC-ND 3.0 that also allows porting "to different file formats" | 385 | **Yes** (the extra statement only helps) |
| CC BY-ND 4.0 (commercial use allowed, no changes) | 87 | **Yes**, flagged `nd` (we use it non-commercially anyway) |
| Both CC BY-NC-ND 3.0 and CC BY-ND 4.0 on one page (acrNNT, acrTNT, apwNT, tbzsim) | 4 | Probably: we'd meet both. Held until read one by one |
| CC BY-NC-ND 4.0 plus Bible Society terms: "for personal use only", up to 500 verses, "Prior written permission must be obtained for any other use" (alqALGNT, dgrDOGNT, micMIQNT, Canadian Bible Society) | 3 | **No**: those terms conflict with showing the whole text |
| Custom non-commercial terms: amh (Bible Society of Ethiopia), ukr1996 (allowed only "for the exclusive purpose of propagating the gospel"), sparvg, spav1602p (Spanish; their own conditions) | 4 | **No**, not without permission: the terms add conditions we can't promise (a purpose test; print-price limits) |
| Pages that contradict themselves (bel, beln, mri, mri2012, indayt; wolmbs: "No Derivatives" in the title, "adapt" and "non-commercial" in the list) | 6 | **No** until the publisher says which licence it means |
| "All rights reserved" with no licence (including 237 "WBT Verbatim") | 268 | **No**: no permission to show at all. A request to Wycliffe could cover most of them |
| Any text its own page or `\id` line calls a draft | | **No**: a draft is still held, whatever the licence |

Before importing one: read its copyright page and the copr.htm inside its USFM download, quote the licence exactly in
the catalog, and skip it if the page adds any condition we can't meet.

## In the code

- `data/catalog.json`: `"asPublished": "nc-nd" | "nd" | "nc"` (the licence kind). `scripts/validate-data.ts` fails if a
  no-derivatives licence lacks it, if it doesn't match the licence, or if an AI gap filler points at such a version.
- `scripts/import-ebible.ts`: `cleanupsOf(id)` lists any cleanup for a version; the import stops if a version shown as
  published has one.
- `src/lib/reuse.ts`: no site download (the flag, or NC/ND words in the licence, deny it), with the reason and the source.
  `src/app/reuse/page.tsx` lists them by name, from the catalog, in its note on the repository zip.
- `src/lib/as-published.ts`: the reader's note. Shown in `reader.tsx` (Sources & credits), `landing-page.tsx` (the
  work's version list) and `reuse-box.tsx` (with the licence link and credit).
- `scripts/test-reuse.mts`: every NC/ND version denied; every shown-as-published version has no cleanup, a reader note,
  the copyright line, the licence link and the copyright page in its credit; controls that make each gate fail.

## The pilot (2026-12-30)

Eleven texts in languages Verses Across didn't have, each the only text in its language on eBible.org: whole Bibles in
Somali, Azerbaijani, Chuj, Guajajára, Hiri Motu, Central and Western Huasteca Nahuatl, Motu and Kuanua; the New
Testament in Mbyá Guaraní (its copyright page names only the New Testament, so the Old Testament books in eBible.org's
download are left out); and the New Testament with 30 Old Testament books, some in selected chapters, in Awajún. Every book of each is identical to the publisher's USFM (whitespace ignored); 200 random verses each
match.
Cells that join a verse most modern translations leave out to its neighbour but give one verse's words are shown as the
source numbers them (fifteen in Chuj, one each in Awajún and Azerbaijani, two in Guajajára).
Seven more were held (Baatonum, Boko, Kilivila, Sunwar, Huli, Kankanaey, Huallaga Quechua): docs/errata/ebible.md
says why. No fluent reader has checked any of them.

## Wave 2 (2026-12-30)

Fifteen more, each the only text in its language on eBible.org, twelve under CC BY-NC-ND 4.0 and three under CC BY-ND
4.0 (Roviana, Sudest, Tetun Dili; flagged `nd`): the whole Bible in Roviana; the New Testament with parts of the Old in
Kyaka Enga ("The Shorter Bible"), Aguacateco (26 Old Testament books), Shipibo-Conibo, Sudest, Burarra, Keyagana, Chortí,
West Kewa, Luang and Uduk; and the New Testament alone in Candoshi-Shapra, Northern Emberá, Sarangani Blaan and Tetun Dili,
whose copyright pages name only the New Testament (eBible.org's downloads also hold Old Testament books, left out). The
Luang page names Job where the download has Jonah, so Jonah is left out until that is clear. Every book of each is
identical to the publisher's USFM (whitespace ignored); 200 random verses each match. Toma (a whole Bible) was imported
and held: its Old Testament uses French and Hebrew numbering and needs a reviewed verse map. At the first screen, texts
whose plain-text file drops or adds words, types references into verses, prints verses out of order or gives an Old
Testament summary were held.
Cells that join a verse most modern translations leave out to its neighbour but give one verse's words are shown as the
source numbers them (sixteen in Burarra, eleven in Candoshi-Shapra, four in three others; one more in Candoshi-Shapra
can't be settled without a fluent reader).
docs/errata/ebible.md ("Shown as published, wave 2") lists each, with the faults left as
published. No fluent reader has checked any of them.

## Wave 3 (2026-12-30)

Fifteen more, each the only text in its language on eBible.org, thirteen under CC BY-NC-ND 4.0 and two under CC BY-ND 4.0
(Tuma-Irumu, Kwara'ae; flagged `nd`): the New Testament with parts of the Old in Tagabawa, Burum-Mindik, Bribri,
Tuma-Irumu, Borong, Teribe, Mbula, Chachi, Madak, Sio, Yopno, Dedua and Kwara'ae; portions of 58 books of both testaments
in Wolaytta; and the New Testament alone in Guambiano, whose copyright page names only the New Testament (eBible.org's
download also holds Genesis, left out). Mbula's Exodus 25-31 and 35-39 are given there only as summaries without verse
numbers, which are not shown (those chapters carry a note saying so). Each was screened first (every book of
eBible.org's plain-text file against the publisher's USFM, before import); after import every book of each is identical
to the USFM (whitespace ignored) and 200 random verses each match. Ipili was held at the screen (chapter ranges typed into
verse 1, verses divided in two).
Cells that join a verse most modern translations leave out to its neighbour but give one verse's words are shown as the
source numbers them (fifteen or sixteen each in Bribri, Teribe, Yopno and Kwara'ae, nineteen in five others).
docs/errata/ebible.md ("Shown as published, wave 3") lists each, with the faults left as
published. No fluent reader has checked any of them.

## Wave 4 (2026-12-31)

Fourteen more, each the only text in its language on eBible.org, all under CC BY-NC-ND 4.0: the New Testament with parts
of the Old in Pitjantjatjara ("Portions of the Holy Bible", 17 Old Testament books), Pele-Ata, Mussau-Emira, Wik-Mungkan,
Usarufa (Genesis 12-22), Hanga Hundi and Cofán; the New Testament and Psalms in Kube; and the New Testament alone in
Supyire Sénoufo, Cashibo-Cacataibo, Central Bontok, Sarangani Manobo, San Martín Quechua and Rincón Zapotec, whose
copyright pages name only the New Testament (eBible.org's downloads also hold Genesis, Ruth or Psalms, left out). Kube's
publisher prints verse numbers of its own in 29 places (56 label entries: parts of verses in another order, as Luke
1:46's 46a, 48a and 46b): each group is shown as one cell spanning the English verses it touches (Luke 1:46-48), the
words in its files' order, with the printed numbers beside them, so no verse slot holds another verse's words.
Pitjantjatjara's and Kube's Mark 16:21-22 (the shorter ending, and "(Ménda hezac)" with a footnote) are shown after 16:20
as rows of their own, with a note in the reader saying what they are (Usarufa's 2 Corinthians 13, whose last row
opens with an editor's query, "missing?", has one too). 2 Corinthians 13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were read by their words in every
one before the maps were written. Every book of each is identical to the publisher's USFM (whitespace ignored); 200
random verses each match, and every cell the map moves, joins or labels holds exactly the USFM verses sent to it. Yabem was
imported and held: about 90 verses carry footnote words outside the footnote marks. Natügu and others were held at the
screen (references typed into verses, or a plain-text file that differs from the USFM).
Cells that join a verse most modern translations leave out to its neighbour but give one verse's words are shown as the
source numbers them (sixteen each in Pitjantjatjara and Mussau-Emira, twenty-one in five others).
docs/errata/ebible.md ("Shown as
published, wave 4") lists each, with the faults left as published. No fluent reader has checked any of them.

## Wave 5 (2026-12-31)

Fifteen more, each the only text in its language on eBible.org, nine under CC BY-NC-ND 4.0 and six under CC BY-ND 4.0
(Amarasi, Helong, Lole, Dhao, Tii and Zigua; flagged `nd`): the New Testament with Genesis in Amarasi, Helong, Lole, Dhao
and Tii (Unit Bahasa dan Budaya, Kupang); and the New Testament in Yawa, Pamplona Atta, Lealao Chinantec, Ikwere,
Zacatlán Nahuatl, Sepik Iwam, Tektiteko, San Mateo del Mar Huave, Mwani and Zigua. Yawa's copyright page also names its
Psalms, which number their verses the Hebrew way: they are left out until a verse map for them has been reviewed. The
five Kupang texts and Yawa number parts of verses with a and b (Genesis 2:4a and 2:4b in the Kupang texts, Matthew 1:6a
and 6b-11 in Amarasi, Mark 6:6a and 6b in Yawa): each
group is shown as one cell spanning the English verses it touches, the words in the files' order, with the printed
numbers beside them, and check-ebible-import now counts such a part by its own number with the letter, as it already
checked its words. Helong's, Lole's and Tii's Mark 16 is left out (an extract; the reader's note on the chapter sends
readers to the source): the publisher prints the shorter ending after verse 20 under a heading, without a verse number,
and the heading holds its opening bracket, so it can only be shown inside verse 20, where it would read as the verse. 2 Corinthians 13:11-14, 3 John 13-15 and
Revelation 12:17-13:1 were read by their words in every one before the maps were written. Every book of each is identical
to the publisher's USFM (whitespace ignored); 200 random verses each match, and every cell the map moves, joins or labels
holds exactly the USFM verses sent to it. Ngindo was imported and held (its 2 Corinthians 13:13 repeats the grace of 13:14
in place of the saints' greeting), and Ayautla Mazatec too ("=" and "_" inside words in about 3,900 verses, not
confirmed as its spelling).
The five Kupang texts give the words of Matthew 18:11 and Luke 23:17 in square brackets, inside the cells they number
together with a neighbour.
docs/errata/ebible.md ("Shown as published, wave 5") lists each, with the faults left as
published. No fluent reader has checked any of them.

## Wave 6 (2026-12-31)

Fifteen more, each the only text in its language on eBible.org and each the New Testament only, fourteen under CC
BY-NC-ND 4.0 and one under CC BY-ND 4.0 (Baeggu; flagged `nd`): Angaataha, Amarakaeri, Arop-Lokep, Arabela, Zaiwa,
Benabena, Binukid, Bora, Baeggu, Chipaya, Chavacano, Kagayanen, Waorani, Chiquitano and Cavineña. Ninety candidates
were screened first (every book of eBible.org's plain-text file against the publisher's USFM, before import, with counts
of divided verses, printed numbers, typed references, unusual marks, unbalanced brackets, brackets in headings and words
under a heading after a verse); the fifteen taken have none of these. Kagayanen's title names Genesis too, but its
download holds only the New Testament. 2 Corinthians 13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were read by their
words in every one before the maps were written (Bora's 2 Corinthians 13:13 holds the greeting and the grace, shown as
13:13-14; Benabena and Baeggu give the kiss and the greeting in 13:12, shown as 13:12-13). Every book of each is
identical to the publisher's USFM (whitespace ignored); 200 random verses each match, and every cell the map moves, joins
or labels holds exactly the USFM verses sent to it. Garifuna was imported and held (its 1 Timothy 5:22 holds a copy of
most of 5:19 pasted inside its first word).
Cells that join a verse most modern translations leave out to its neighbour but give one verse's words are shown as the
source numbers them (fifteen each in Arop-Lokep and Baeggu, four in Arabela and Benabena; two in Bora can't be settled
without a fluent reader).
docs/errata/ebible.md ("Shown as published, wave 6") lists each, with what
was found. No fluent reader has checked any of them.

## Wave 7 (2026-12-31)

Fifteen more, each the only text in its language on eBible.org and each the New Testament only, fourteen under CC
BY-NC-ND 4.0 and one under CC BY-ND 4.0 (Sa'a; flagged `nd`): Abau, Ama, Alamblak, Guerrero Amuzgo, Omie, Sa'a, Ata
Manobo, Au, San Pedro Amuzgos Amuzgo, Highland Puebla Nahuatl, Waimaha, Bine, Koronadal Blaan, Barasana-Eduria and
Belize Kriol, taken from the top of wave 6's list of texts clean at its screen. 2 Corinthians 13:11-14, 3 John 13-15 and
Revelation 12:17-13:1 were read by their words in every one before the maps were written (Abau, Ama, Omie, Alamblak and
Koronadal Blaan give the kiss and the greeting in 2 Corinthians 13:12, shown as 13:12-13, and the grace under 13:14).
Every book of each is identical to the publisher's USFM (whitespace ignored); 200 random verses each match, and every
cell the map moves, joins or labels holds exactly the USFM verses sent to it. Muinane was imported and held (its Acts
10:28 holds a copy of most of 10:25 pasted inside one of its words), and so was Balangao (its 3 John is a second copy of
its 2 John).
Cells that join a verse most modern translations leave out to its neighbour but give one verse's words are shown as the
source numbers them (twelve in Alamblak, seven in five others).
docs/errata/ebible.md ("Shown as published, wave 7") lists each, with what was found. No fluent reader has
checked any of them.

## Wave 8 (2026-12-31)

Fifteen more, each the only text in its language on eBible.org, each the New Testament only and each under CC BY-NC-ND
4.0: Chácobo, Carapana, Cacua, Comaltepec Chinantec, Highland Oaxaca Chontal, Tabasco Chontal, Quiotepec Chinantec,
Ozumacín Chinantec, Ashéninka Pajonal, Caluyanun, Lalana Chinantec, Colorado, Caquinte, Ucayali-Yurúa Ashéninka and
Ajyíninka Apurucayali, taken from wave 7's list of texts clean at wave 6's screen (Chácobo first). 2 Corinthians
13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were read by their words in every one before the maps were written
(Caluyanun gives the greeting of one another and the greeting of the saints in 2 Corinthians 13:12, shown as 13:12-13,
and the grace under 13:14). Four carry closing lines after a book's last verse (Carapana, Cacua, Comaltepec Chinantec
and Ashéninka Pajonal), shown with that verse as the source gives them and said so in their notes; Caluyanun keeps square brackets around Mark 16:9-20 and John 7:53-8:11, with no note to explain
them. Every book of each is identical to the publisher's USFM (whitespace ignored); 200 random verses each match, and
every cell the map moves, joins or labels holds exactly the USFM verses sent to it. Kashinawa was imported and held (its
Philippians 1:19 gives nearly all of 1:20's words, and 1:20 gives them again).
Cells that join a verse most modern translations leave out to its neighbour but give one verse's words are shown as the
source numbers them (nine, in Chácobo, Highland Oaxaca Chontal and Caluyanun).
docs/errata/ebible.md ("Shown as
published, wave 8") lists each, with what was found. No fluent reader has checked any of them.

## Wave 9 (2026-12-31)

Fifteen more, each the only text in its language on eBible.org, each the New Testament only, thirteen under CC BY-NC-ND
4.0 and two under CC BY-ND 4.0 (Ogea and Fataleka; flagged `nd`): Pichis Ashéninka, Tataltepec Chatino, Usila Chinantec,
Teutila Cuicatec, Tepeuxila Cuicatec, Daga, Ogea, Ese Ejja, Faiwol, Fataleka, Fore, Kire, Guahibo, Eastern Bolivian
Guaraní and Hixkaryána. Wave 6's list of texts clean at its screen was used up, so ninety new candidates were screened
first, the way wave 6's were (every book of eBible.org's plain-text file against the publisher's USFM, before import,
with counts of divided verses, printed numbers, typed references, unusual marks, unbalanced brackets, brackets in
headings, words under a heading after a verse, open note marks, and now English words inside verses); the fifteen taken
have none of these. 2 Corinthians 13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were read by their words in every one
before the maps were written (Daga gives the greetings in 2 Corinthians 13:12, shown as 13:12-13, and the grace in the
verse it numbers 13:13-14; Ogea, Fataleka and Kire end 2 Corinthians at 13:13). Four carry closing lines in a book's last
verse (Ese Ejja in every book, Fore in twenty letters, Tataltepec Chatino and Tepeuxila Cuicatec), and Teutila Cuicatec
and Eastern Bolivian Guaraní one each that may be one: all are shown with that verse as the source gives them and said
so in their notes; Fore keeps round brackets around Mark 16:9-20, John 8:1-11 and other verses most modern
translations leave out, with no note to explain them, and its reader note says so. Every book of each is identical to the
publisher's USFM (whitespace ignored); 200 random verses each match, and every cell the map moves, joins or labels holds
exactly the USFM verses sent to it. El Nayar Cora, left over from wave 8, was held after reading (the words "Single Line
Composer", a typesetting leftover, stand inside twelve of its verses), and others at the screen.
Cells that join a verse most modern translations leave out to its neighbour but give one verse's words are shown as the
source numbers them (sixteen each in Fataleka and Kire, fourteen in Ogea, eleven in four others).
docs/errata/ebible.md
("Shown as published, wave 9") lists each, with what was found, and seventeen more clean at the screen for a later wave.
No fluent reader has checked any of them.

## Wave 10 (2026-12-31)

Fifteen more, each the only text in its language on eBible.org, each the New Testament only and each under CC BY-NC-ND
4.0: Cubeo, Hopi, Minica Huitoto, Murui Huitoto, Imbo Ungu, Jakalteko, Shuar, Capanahua, Camsá, Iwal, Kaiwá, East Kewa,
Kwoma, Mountain Koiali and Uare, taken from wave 9's list of texts clean at its screen (Cubeo first, its English-word
flags having been read as its own words). 2 Corinthians 13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were read by
their words in every one before the maps were written (Iwal, East Kewa, Kwoma and Uare end 2 Corinthians at 13:13, and
Kaiwá gives the greetings in 13:12 and the grace in the verse it numbers 13:13-14). Seven carry closing lines in a book's
last verse (Cubeo and Minica Huitoto in every book, Murui Huitoto in every book naming the writer in most, Imbo Ungu,
Kaiwá, East Kewa and Mountain Koiali in some), shown with that verse as the source gives them and said so in their notes;
Iwal, Kwoma and Camsá keep round brackets around verses most modern translations leave out, with no note to explain
them, and their reader notes say so; Kaiwá, Kwoma and Mountain Koiali print "(-)" in place of a verse whose words they
give with a verse nearby, shown as published. Iwal's 2 Corinthians 11:15-33 and sixteen verses of Uare are not in their
texts (given only in footnotes) and are shown as missing, with a note. Every book of each is identical to the publisher's
USFM (whitespace ignored); 200 random verses each match, and every cell the map moves, joins or labels holds exactly the
USFM verses sent to it. Iatmul was held after reading (stretches of words typed twice or three times inside many verses,
as in Matthew 25:16 and Acts 13:43).
Cells that join a verse most modern translations leave out to its neighbour but give one verse's words are shown as the
source numbers them (three, in Kwoma and Cubeo; two in Mountain Koiali can't be settled without a fluent reader).
docs/errata/ebible.md ("Shown as published, wave 10") lists each, with what was
found. No fluent reader has checked any of them.

## Wave 11 (2026-12-31)

Fifteen more, each the only text in its language on eBible.org, each the New Testament only and each under CC BY-NC-ND
4.0: Kwaio, Kayabí, Lacandon, Jalapa de Díaz Mazatec, Chiquihuitlán Mazatec, Huautla Mazatec, Central Mazahua,
Machiguenga, Sharanahua, Matsés, Atatláhuca Mixtec, Ocotepec Mixtec, San Miguel el Grande Mixtec, Peñoles Mixtec and
Isthmus Mixe. Kwaio was the last of wave 9's list of texts clean at its screen; the rest come from a new screen of ninety
candidates, done the way wave 9's was, with wave 10's scan for words typed twice inside a verse. 2 Corinthians 13:11-14,
3 John 13-15 and Revelation 12:17-13:1 were read by their words in every one before the maps were written (Kayabí gives
the greetings in 2 Corinthians 13:12 and the grace in the verse it numbers 13:13-14; San Miguel el Grande Mixtec ends 2
Corinthians at 13:13). Six carry closing lines in a book's last verse (Kayabí, Lacandon, Machiguenga, Sharanahua, Matsés
and Peñoles Mixtec), and Atatláhuca and Ocotepec Mixtec one after each Gospel that may be one, shown with that verse as
the source gives them and said so in their notes; Sharanahua keeps square brackets around words explaining the
Passover. Kwaio's Matthew 18:11 is not in its text (given only in a footnote) and is shown as missing, with a note; cells
where the source numbers two verses together but gives one verse's words (fourteen in Kwaio, nine in Kayabí, a few in
others) are shown as it numbers them and named in their notes; three small slips are shown as published and named in their notes (a stray "21" opening John 15:1 in Jalapa de Díaz Mazatec,
a mark after a space in Central Mazahua's Romans 9:18, two words said again at the end of Lacandon's Acts 26:15). Every
book of each is identical to the publisher's USFM (whitespace ignored); 200 random verses each match, and every cell
the map moves, joins or labels holds exactly the USFM verses sent to it. Chayuco Mixtec was held after reading (the last
words of its 2 Peter 3:12 stand again after the closing "Amen" of 3:18). docs/errata/ebible.md ("Shown as published,
wave 11") lists each, with what was found, and eleven more clean at the screen for a later wave. No fluent reader has
checked any of them.

## Wave 12 (2026-12-31)

Fifteen more, each the only text in its language on eBible.org and each the New Testament only, fourteen under CC
BY-NC-ND 4.0 and one under CC BY-ND 4.0 (Nguu; flagged `nd`): Silacayoapan Mixtec, Yosondúa Mixtec, Masbatenyo,
Mansaka, Totontepec Mixe, Tlahuitoltepec Mixe, Juquila Mixe, Macuna, Northern Puebla Nahuatl, Nguu, Guerrero Nahuatl,
Nomatsiguenga, Southeastern Puebla Nahuatl, Northern Tepehuan and Namiae. The first eleven are wave 11's list of texts
clean at its screen, now used up; the last four come from a new screen, done the way wave 11's was, of the next
thirty-two candidates after it. 2 Corinthians 13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were read by their words
in every one before the maps were written (Nomatsiguenga and Southeastern Puebla Nahuatl give the greetings in 2
Corinthians 13:12, shown as 13:12-13, and the grace under 13:14; Masbatenyo and Nomatsiguenga number Revelation 12:17-18
as one verse, with the dragon at the sea opening their 13:1). Two carry closing lines in a book's last verse
(Yosondúa Mixtec after each Gospel; Nomatsiguenga in twenty-two books with the writer's name, and the name alone or
words that may be its "Amen" in the rest), and five words that may be one (Macuna and Northern Tepehuan in every book,
Namiae in seven, Tlahuitoltepec Mixe in four, Northern Puebla Nahuatl after Luke), shown with that verse as the source
gives them and said so in their notes; Masbatenyo keeps round brackets around Acts 8:37, with no note to explain them, and its reader
note says so. Juquila Mixe's John 5:4 and six verses of Southeastern Puebla Nahuatl are not in their texts (given only
in footnotes, or not at all) and are shown as missing, with a note, and so is Mansaka's John 7:53, whose words open its
8:1; Nomatsiguenga's Romans 16:24 holds the greetings of Erastus and Quartus, not the grace, and its note says so. Cells
where the source numbers two verses together but gives one verse's words (in Yosondúa Mixtec, Masbatenyo and Namiae) are
shown as it numbers them and named in their notes, and Northern Tepehuan's Mark 9:43-48, one verse, is shown as one
cell; small slips are shown as published and named in their notes (a lone "j" ending Totontepec Mixe's Romans 7:9, "110"
for "1/10" in Nomatsiguenga's Hebrews 7:9-10, words
said twice running in Yosondúa Mixtec's 1 Corinthians 13:13 and Nguu's Luke 9:30, small letters after a full stop in
Totontepec Mixe and Guerrero Nahuatl). Every book of each is identical to the publisher's USFM (whitespace ignored); 200
random verses each match, and every cell the map moves, joins or labels holds exactly the USFM verses sent to it. Lala
(a reference typed into John 19:36), Ewage-Notu (English clock times inside verses), Obo Manobo (books its files call a
draft) and others were held at the screen. docs/errata/ebible.md ("Shown as published, wave 12") lists each, with what
was found, and nine more clean at the screen for a later wave. No fluent reader has checked any of them.

## Wave 13 (2026-12-31)

Fifteen more, each the only text in its language on eBible.org and each the New Testament only, fourteen under CC
BY-NC-ND 4.0 and one under CC BY-ND 4.0 (Folopa; flagged `nd`): Menya, Coatzospan Mixtec, Nehan, Southwest Tanna,
Eastern Highland Otomi, Tenango Otomi, Paumarí, Piapoco, Highland Popoluca, Folopa, Michoacán Nahuatl, San Juan Atzingo
Popoloca, North Bolivian Quechua, Panao Huánuco Quechua and Buglere. The first nine are wave 12's list of texts clean at
its screen, now used up; Nehan was held at wave 12's screen for its "(-)" and comes in with a note, as wave 10's Kaiwá
did; the last five come from a new screen, done the way wave 12's was (with a scan for invisible characters and a
reading of every figure against its words added), of the next twenty-three candidates after it and two that sort earlier
but had been missed. 2 Corinthians 13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were read by their words in every one
before the maps were written (Nehan gives the greeting of God's people and the grace in its 2 Corinthians 13:13, shown as
13:13-14; Piapoco joins 3 John 13-14, its 15 following as a row of its own; Menya numbers Revelation 12:17-18 as one
verse; Buglere's Revelation 12:18 is shown with its 13:1-2, one verse; Folopa's 3 John ends at 14, as the KJV's does).
Five carry closing lines in a book's last verse (Paumarí and Buglere naming the writer, Highland Popoluca in every book,
San Juan Atzingo Popoloca, Panao Huánuco Quechua, and three in Paumarí that may be), and two words that may be one
(Coatzospan Mixtec in sixteen books, Eastern Highland Otomi in twenty-four, whose words also end the Lord's Prayer),
shown with that verse as the source gives them and said so in their notes, each told apart from the text's own "Amen";
Panao Huánuco Quechua keeps round brackets around Matthew 17:21, Acts 8:37 and readings in Luke 22-24, with no note to
explain them, and its reader note says so. Folopa numbers none of the sixteen verses most modern translations leave out,
and they are shown as missing, with a note; Nehan prints "(-)" for four verses whose words are not in its text, one of
them 1 Corinthians 9:14, a verse most modern translations keep (a fault, named). Cells where the source numbers two verses
together but gives one verse's words (fifteen in Menya, six in Nehan, seven in Panao Huánuco Quechua, one each in
Southwest Tanna and Piapoco) are shown as it numbers them and named in their notes, and so is Panao Huánuco Quechua's
Luke 17:36, which holds the disciples' question of 17:37; small slips are shown as published and named in their notes
(the figure 0 for the letter O in Eastern Highland Otomi's Luke 2:21, stray figures opening San Juan Atzingo Popoloca's
John 1:1 and Revelation 1:1, "(20)" after the words for twelve in Panao Huánuco Quechua's Matthew 26:53, small letters
after a full stop, and, as possible slips, words said twice running in Coatzospan Mixtec's 1 Thessalonians 3:6, Tenango Otomi's "Da" for
"Da̱" in 1 John 5:21 and Michoacán Nahuatl's "Yoque" in Hebrews 13:25; Panao Huánuco Quechua's "Chayllata ..." opening
Philemon 25 and Revelation 22:21 may be closing words). Every book of each is
identical to the publisher's USFM (whitespace ignored); 200 random verses each match, and every cell the map moves, joins
or labels holds exactly the USFM verses sent to it. Huaylas Ancash Quechua (corner brackets across verses and around
ordinary words), Rikbaktsa (words under a heading after a book's last verse) and others were held at the screen.
docs/errata/ebible.md ("Shown as published, wave 13") lists each, with what was found, and one more clean at the screen
for a later wave. No fluent reader has checked any of them.

## Wave 14 (2026-12-31)

Fifteen more, each the only text in its language on eBible.org, each the New Testament only and each under CC BY-NC-ND
4.0: Secoya, Siona, Siriano, Sranan, Southeastern Tepehuan, Eastern Tamang, Tatuyo, Ticuna, Huehuetla Tepehua, Timbe,
Tiruray, Upper Necaxa Totonac, Tojolabal, Xicotepec de Juárez Totonac and Papantla Totonac. Secoya was wave 13's one text
clean at its screen; the other fourteen come from a new screen, done the way wave 13's was (with a scan for the
replacement character "�" added, and every chapter whose last verse number differs from the KJV's read), of the next
forty-six candidates after it. Eastern Tamang is the first of these texts in Devanagari letters; it gets the reader's Devanagari font and, like Hindi, no letter spacing.
In Eastern Tamang and Ticuna the end of 1 Corinthians 12:31 ("and I will show you a better way") stands under the
heading over chapter 13, without a verse number; headings are left out, so those words are shown at the end of 12:31,
where the KJV has them (unlike Rikbaktsa, held in wave 13, whose words under a heading follow a book's last verse and
belong to no verse). 2 Corinthians 13:11-14, 3 John 13-15 and Revelation 12:17-13:1 were
read by their words in every one before the maps were written (Sranan and Tiruray give the two greetings in 2
Corinthians 13:12, shown as 13:12-13, and the grace under 13:14; Siona and Timbe number Revelation 12:17-18 as one verse
with the dragon at the sea at its end, and Secoya and Tatuyo as one verse with only 12:17's words; Ticuna's 12:17 ends
with the dragon at the sea). Seven carry closing lines in a book's last verse (Secoya in four books, Siriano in
twenty-five, Tatuyo in twenty-six, Ticuna in twenty-one, Huehuetla Tepehua in two, Tiruray in seventeen with the
writer's name alone, Tojolabal in every book), and Secoya's Matthew, Southeastern Tepehuan's 1 John and Timbe's 3 John
and Revelation words that may be one, shown with that verse as the source gives them and said so in their notes, each
told apart from the text's own "Amen"; Ticuna keeps square brackets around explanations of sayings in twelve verses,
with no note to explain them, and its reader note says so. Tiruray's John 7:53 is not numbered (its words open its 8:1)
and is shown as missing, with a note. Cells where the source numbers two verses together but gives one verse's words
(Siona's Acts 15:34-35, Timbe's Matthew 17:20-21, Ticuna's Mark 9:43-44 and 9:45-46) are shown as it numbers them and
named in their notes, and so is Tiruray's Mark 9:46, numbered on its own but holding the end of the foot's saying
(Papantla Totonac's Mark 9:44, 9:46 and 9:48 are short phrases about the fire, none naming the worm, which may be its
own rendering); small slips are shown as published and named in their notes (a stray "2"
ending Secoya's Mark 9:19 and a stray "12" inside Siona's Acts 15:11, "Spetzani1" in Tojolabal's Acts 13:41, figures that seem to disagree with their words in Southeastern Tepehuan's Acts 13:20 and Romans 11:4 (possible slips), words said twice running in
Siona's Matthew 1:13, Tiruray's John 19:17, Tojolabal's 2 Corinthians 10:15 and Papantla Totonac's Matthew 19:19, small
letters after a full stop in several). Every book of each is identical to the publisher's USFM (whitespace ignored); 200
random verses each match, and every cell the map moves, joins or labels holds exactly the USFM verses sent to it.
Salt-Yui (verse numbers out of step with their words at four chapter ends), Sirionó (what looks like typing damage at the
end of 1 Timothy), Seimat (a reference typed into 1 Corinthians 6:16), Tacana (figures inside words) and Nafe (a bracket
that runs from John 1 into John 2) were held after reading, and others at the screen. docs/errata/ebible.md ("Shown as
published, wave 14") lists each, with what was found, and one more clean at the screen for a later wave. No fluent reader
has checked any of them.
