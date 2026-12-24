# Echoes V2: plan, sources and what shipped (Dec 23 2026)

My brother asked (hub 522af5d0): "complete V2 update and refresh for echoes inside study lab". Earlier asks folded in:
hub 67b9b000's long-term list ("echoes across traditions", "a network view for echoes", "chord / network diagrams in
Echoes ... filter by direct quotation, shared metaphor, or cross-tradition parallel"), docs/recs-study-lab-dec23.md #2
and #6 (verse menu link; motifs across traditions first), and the Dec 23 user tests (fairness.md: "the Study lab is
mostly Bible ... Echoes ... map of the Bible's books").

## 1. Audit of V1 (before this change)

| Part | What it had | Problems |
|---|---|---|
| Map | Arc diagram of the 66 books, linked by our own embedding cross references (bge-base, Dec 23 xref build), tap a book, then a partner, to read the 8 closest verse pairs | The default tab, but on a phone 66 books share ~350 px: a 5 px tap target per book; arcs are machine similarity, not quotations, and the page led with them. Loaded whole KJV books (two book files) to show 8 pairs. |
| Quotations | 40 hand-picked OT→NT quotations, paged by 8 | 40 of roughly 300 explicit quotations (~13%); no quote vs allusion label; no way to browse by book; each page of 8 fetched every KJV book involved (often 6-10 whole books, several hundred KB on a phone). |
| Across traditions | 9 stories (flood with Gilgamesh; 8 Bible-Quran) | Only three works (Bible, Quran, Gilgamesh) of the ~230 on the shelves; Quran shown only after fetching the whole Quran file ("can take a moment"); no "how alike / how different", so a reader couldn't tell similarity from identity. |
| Reader links | Verse menu "Echoes" for the ~100 verses in those lists | `src/lib/echoes.ts` (the whole list) imported into the verse menu. |
| Simple mode | Everything shown | The arc map is the least useful thing on a phone, and it was the first thing shown. |

## 2. The V2 plan, ranked (size: S < 1 day, M 1-3 days, L more)

| # | What | Why | Size | Status |
|---|---|---|---|---|
| 1 | **All NT quotations of the OT + clearest allusions, each labelled** (quote = cited as scripture/spoken or near-verbatim; allusion = clear verbal echo). Filter by NT book, by OT book quoted, by kind; "most quoted" shortcuts. | The heart of "echoes"; 40 → 501 | M | **Shipped**: 501 pairs (320 quotations, 181 allusions), 61 with short AI-labelled notes |
| 2 | **Across traditions, with honest notes**: each story/saying side by side with *Alike* / *Different*, and *What scholars say* only where a relationship is discussed, phrased as views. Five groups: Bible and Quran; Across traditions (flood, creation, golden rule, enemies, weighing of deeds, law codes, Mesha); Other books quoted (Jude/1 Enoch, Acts/Aratus, Wisdom, Sirach, 2 Maccabees); Thomas and the Gospels; The Bible repeats itself. Filter by group and by "Told in" (work). | My brother's 67b9b000 #2 and the fairness test; recs #6 (motifs first) | M | **Shipped**: 75 entries over 20+ works |
| 3 | **Texts shipped with the data** (static JSON per part, each verse's own text in the version the page shows) | Phone speed: no whole-book fetches; the Quran no longer loads whole | S | **Shipped**: quotations 190 KB (55 KB gzip), stories 189 KB (62 KB gzip), loaded per tab |
| 4 | **Verse-menu link from every echoed verse** via a 30 KB (5 KB gzip) verse index; `?v=` shows *everything* that verse is part of (both quotations and stories) above the tabs | Links both ways from the reader | S | **Shipped**: 1,539 verses get "Echoes" |
| 5 | **Maps (Advanced)**: arc diagram switchable between the checked quotations (new default) and closeness of meaning (V1's); **Traditions constellation** (network view: works as dots, lines for shared stories, tap for the list) | 67b9b000 "network view"; keeps desktop richness out of Simple | S-M | **Shipped**; Map tab hidden in Simple mode (ADV class) |
| 6 | Badge counting for stories opened (`story:<id>` in the echoes set) | small | S | Shipped (the pair badges still count) |
| 7 | **Tanakh and other Bible versions in the menu**: the index is keyed by KJV numbering; the Tanakh (JPS 1917) numbers Psalm titles as verse 1 and Joel/Malachi differently, so its verse menu gets no "Echoes" yet. Needs a versification map (data/versification exists). | Jewish readers | S | Next |
| 8 | **Chapter-level entry**: "Go deeper" under a chapter could say "Quoted 12 times in the New Testament" (needs the go-deeper owner) | discovery | S | Next (other builder's file) |
| 9 | **OpenBible.info cross references as a third map layer** (344,800 links with reader votes, CC BY 4.0, TSK-based): "most-voted links for this verse" | breadth for students | M | Later; licence fine (CC BY, credit needed if shipped) |
| 10 | **More traditions**: Mishnah Sanhedrin 4:5 / Quran 5:32 ("whoever saves one life") once that tractate is on the site; Instruction of Amenemope / Proverbs 22-24 (needs the text); Buddhist and Hindu parallels to parables (Lotus Sutra's lost son / Luke 15) with careful notes; Gathas and the bridge of judgement; Book of Mormon quoting Isaiah (2 Nephi 12-24) as "the Bible repeats itself"-style echo within its own tradition | fairness | M | Next wave |
| 11 | **Septuagint view for quotations**: show Brenton's LXX beside the KJV where the NT follows the Greek (Heb 1:6 / Deu 32:43 is the clearest case where the KJV hides the quotation) | accuracy | M | Later |
| 12 | Study-sheet export of an echo (67b9b000 C) | teachers | M | Later |

## 3. Data sources and licences

| Source | Used for | Licence | Shipped? |
|---|---|---|---|
| Our own list, compiled with AI help from the standard indexes' knowledge (Swete, Westcott-Hort, Toy and Turpie are the public-domain models), then checked pair by pair against the KJV text with `scripts/echoes/show.py` | data/echoes/quotations.json | ours (facts of which verse quotes which are not copyrightable) | yes |
| **OpenBible.info cross references** (cross_references.txt, Dec 21 2026 export, ~344,800 links) | validation only: 500 of the 501 pairs are in it | CC BY 4.0 | no (credited on the page as a check) |
| **Luke Plant's Bible Quotation Database** (github.com/spookylukey/bible-quotation-database; built from bible-researcher.com and kalvesmaki.com) | private cross-check only: 412 of 501 pairs are in it; the "obvious quotes" half (kalvesmaki) used to question "quote" labels | **no licence stated**: never shipped or copied, only compared | no |
| Our embedding cross references (scripts/xref/build.py, bge-base-en-v1.5 on the WEB) | the closeness-of-meaning arc map (public/echoes/<book>.json, V1) | ours; model MIT | yes (unchanged) |
| Treasury of Scripture Knowledge (1830s, public domain) | not used directly (OpenBible's set is largely TSK); a candidate for #9 | PD | no |
| Verse texts: KJV, Pickthall, Thompson's Gilgamesh, Budge's Enuma Elish, Johns' Hammurabi, Ginsburg's Mesha, Renouf's Book of the Dead, Legge's Analects and Tao Te Ching, Ganguli's Mahabharata, Riley's Ovid, Spence's Popol Vuh, Evelyn-White's Hesiod, Mair's Aratus, Charles (1 Enoch), M. R. James (NT apocrypha), Mattison's Thomas, Sujato's Dhammapada, our AI hadith English (labelled) | quoted in the built files | as the site's LICENSES.md already lists each | yes (copies of site texts) |

Checks run on the quotations (`python -I scripts/echoes/check-quotes.py --openbible <file> --lp <file>`): overlap of
content words in the KJV, plus the two outside lists. 3 pairs were in neither list; 2 flagged as doubtful and kept after
reading (Mat 27:9-10 / Jer 32:6-9, a known debated source; 1 Pet 2:24 / Isa 53:12, "bare the sin"). 35 "quote" labels
not in the obvious-quotes list were read: two changed to allusion (Heb 7:1-2, 2 Pet 3:8) and one widened (Mat 24:15 now
names Dan 9:27, 11:31 and 12:11).

## 4. Rules the data follows

- Accuracy first: every reference is a real verse in the version the page shows (scripts/test-echoes.mts), ranges short
  and within one chapter.
- Similarity is not identity: every story has "Different". No tradition is said to have copied another; a relationship
  between texts appears only under "What scholars say" and reads as a view (the test rejects borrowing words outside it
  and a "scholars" line without a hedge). Muslims' understanding of the Quran as revelation is stated where a scholarly
  view is given.
- AI-written notes are labelled on the page ("AI-written"); our AI hadith translation is labelled on its verses.
- Safari 15.6: no lookbehind, Array.at, structuredClone, :has() (tested).

## 5. Files

- data/echoes/quotations.json, stories-quran.json, stories-world.json: the hand-made lists (edit these)
- scripts/build-echoes-v2.mts → public/echoes/v2/{quotations,stories,verses}.json
- scripts/echoes/show.py (print refs / grep a work), scripts/echoes/check-quotes.py (second look at the quotations)
- scripts/test-echoes.mts (data, links, built files current); scripts/test-lab-deep-links.mts (menu links) updated
- src/lib/echoes.ts (types, loaders, ref helpers; no catalog import), src/components/echoes.tsx (the page)

## 6. Known gaps

- Metamorphoses book 1 sits in `metamorphoses/riley/metamorphoses/7.json` (with front matter, titled "Book 7"); the
  flood and creation entries point there and say so. Fixing the import means renumbering those refs.
- Popol Vuh (Spence) is a prose summary in very long paragraphs; Gilgamesh tablet 11 likewise: the side-by-side shows
  long passages there.
- The Tanakh's verse menu has no Echoes link yet (versification, plan #7).
