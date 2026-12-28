# Soncino Zohar, volume 1: can we add it on 1 January 2027? (research, 2026-12-28)

Web research only; nothing saved into the project except this file (a few short Sefaria sections were read through its
API to see what exists). Not legal advice. Sureness: **high** = seen at the source; **medium** = source plus my
reasoning; **low** = second-hand or a guess. Follows `zohar-sources.md`.

## Short answer
- **Yes, on the evidence: vol 1 is US public domain from 1 January 2027.** (high on the law, medium-high on the year)
- One thing to confirm with the eyes: the year on vol 1's title page and verso (1931).
- Get the text from Sefaria and proofread it against a 1931 scan. Sefaria's copy is not verified as 1931 wording and has gaps.
- Vols 2-5 stay out (2028, 2029, 2029, 2030).

## 1. First publication years
| Vol | Year | Contents (per the set's catalogue note) | US PD from |
|---|---|---|---|
| 1 | 1931 | Genesis, first part | 2027-01-01 |
| 2 | 1932 | Genesis, rest | 2028-01-01 |
| 3 | 1933 | Exodus / into Leviticus (vols 3-4) | 2029-01-01 |
| 4 | 1933 | | 2029-01-01 |
| 5 | 1934 | Leviticus XII to Deuteronomy | 2030-01-01 |

- Set: London, Soncino Press, 1931-34 ([HathiTrust](https://catalog.hathitrust.org/Record/001399153), [Penn State](https://catalog.libraries.psu.edu/catalog/882426)). (high)
- Vol 1 = 1931: two archive.org copies are catalogued 1931 ([zohar0001harr](https://archive.org/details/zohar0001harr), [zohar0000unse](https://archive.org/details/zohar0000unse), a numbered copy, no. 47 of 1250); [Curwen list](https://sinenomine.co.uk/curwen/?id0%5B%5D=250&id1=1428&ix0=NAME&ix1=NAME) gives I 1931, II 1932, III-IV 1933, V 1934. (medium-high; I saw no title page and no month)
- Other archive.org copies say 1933 or 1934, some "London and New York". My guess: later impressions. (low)
- **US edition:** none found with its own earlier or later date. A New York student reprint (Rebecca Bennet) is mentioned, undated. (low)
- **Renewals:** no Zohar, Soncino, Sperling, Levertoff or "Simon, Maurice" line in the [NYPL book renewal data](https://github.com/NYPL/cce-renewals) for 1958-1962. (medium; it does not change vol 1's answer)

## 2. Why it is public domain on 2027-01-01
- The longest US term for anything published in 1931 is 95 years, running to the end of the calendar year: 31 December 2026 ([17 USC 304](https://www.law.cornell.edu/uscode/text/17/304), [305](https://www.law.cornell.edu/uscode/text/17/305)).
- A foreign book may have had its US copyright restored (URAA), but only for the **rest of that same term** ([17 USC 104A](https://www.law.cornell.edu/uscode/text/17/104A)). Nothing is added. (high)
- So every path ends by then: London first and restored; also published in the US and renewed; or not renewed / no notice (already free, or free earlier).
- **A later US printing does not restart the clock.** It can protect only material that was new in it. (high)
- What would break this: vol 1 having actually first appeared in 1932. Then it is 2028. No evidence of that.
- Outside the US (the site is worldwide): Levertoff died 1954 and Simon 1955, so life+70 has run; Abelson (introduction) died 1940; **Sperling's death date is not found.** (medium-low)

## 3. What vol 1 contains
- Front matter: Abelson's introduction, translators' preface. Then the Zohar's Introduction/Prologue (I 1a-14b), Bereshith, Noah, Lekh Lekha, Vayera, ending about folio I 120b-121a. Vol 2 starts at Hayye Sarah. (medium-low: from an [unofficial copy's contents list](https://survivorbb.rapeutation.com/viewtopic.php?t=1703) as a search summarised it, page itself refused my fetch; check the scan)
- The translators left out most of the inserted tracts (Idrot, Sifra di-Tzeniuta, Hekhalot and more) and some hard passages, e.g. at I 51b-52a ([Karr](https://www.academia.edu/22865064/Notes_on_the_Zohar_in_English), via search summary). (medium)
- Scholem liked its style but faulted its grasp; Tishby said good faith, errors in kabbalistic doctrine ([Huss 2016](https://correspondencesjournal.com/ojs/ojs/index.php/home/article/download/40/40)). (high that Huss reports it)

**Against what the site has**
- Mathers (Sifra di-Tzeniuta, two Idras): **no overlap**; Soncino omits these.
- de Manhar (only Lekh Lekha is shipped): **overlaps** that portion. Soncino adds the Introduction, Bereshith, Noah and Vayera, and is a far closer translation. Keep both.
- Both use chapter numbering unlike Sefaria's, so plan how `zohar` versions line up (portion, then folio).

## 4. Where to get a clean copy
| Source | State today | Use |
|---|---|---|
| [Sefaria, "The Zohar; London, Soncino Press, 1933"](https://www.sefaria.org/api/texts/versions/Zohar) | labelled Public Domain; source given as an [NLI record](https://www.nli.org.il/he/books/NNL_ALEPH997012945475805171/NLI) (blocked my fetch) | base text |
| [zohar0001harr](https://archive.org/details/zohar0001harr) (vol 1, 1931, 430 images) | lending / print-disabled only | check copy |
| [zohar0000unse](https://archive.org/details/zohar0000unse) (1931 limited set) | lending / print-disabled only | best check copy |
| [HathiTrust record 001399153](https://catalog.hathitrust.org/Record/001399153), v.1 = `mdp.39015004082957` | in copyright, search-only | should open for US readers in January (my expectation, not confirmed) |
| [archive.org "Soncino Zohar - Volumes 1-5 PDFs"](https://archive.org/details/soncino-zohar-volumes-1-5.-pdf) | a private upload, 2026, open; printing unknown; includes protected vols | **do not use** |
| sacred-texts, Wikisource | no Soncino seen ([English Wikisource's Zohar page](https://en.wikisource.org/wiki/Zohar) is another translation) | none |

**Sefaria's text, spot checks (not a full audit)**
- Present: Introduction, Bereshit, Noah, Lekh Lekha samples; Vayera chapters 1, 10, 20, 30, 35.
- **Missing** in samples: Vayera 2, 3, 4. My guess: passages Soncino skipped (Midrash ha-Neelam), but confirm on the scan.
- Carries footnotes inline. Check each is the 1931 translators' note, not an editor's.
- Titled 1933 and matched to Sefaria's own chapters, so wording and completeness against 1931 are **unverified**.

**Plan**
1. On or after Jan 1: open vol 1 on HathiTrust or archive.org; record title page, verso (year, notice, any "reprinted" line) and contents. If the scan is still locked, borrow it on archive.org to check (Skylar's account, his click).
2. Fetch Sefaria's Soncino text for the portions vol 1 covers, only up to vol 1's last page (Vayera is where to watch the cut).
3. Compare with an OCR of the 1931 scan, portion by portion; list every gap, added passage and differing word; read those against page images.
4. Ship labelled "Soncino Press, 1931, vol. 1 (Genesis, part)", saying that passages were omitted by the translators.
5. If no open scan appears, wait: do not ship Sefaria's text unchecked.

## 5. Leave out
- Anything from vols 2-5, including the end of Genesis.
- New matter from later printings: the 1984 "second edition" ([Google Books record](https://books.google.com/books?id=mBQmAQAAIAAJ), 406 pp.; what it added is **not checked**), any new forewords in post-war or New York reprints.
- Sefaria's own additions: its essay sheets, links, chapter headings not in print, any note not on the 1931 page.
- Text filling Soncino's omissions from another translation (Sefaria Community, Pritzker).
- Optional: Abelson's introduction and the translators' preface are vol 1 matter, but we left introductions out of Mathers and de Manhar.

## Still open
- Title page and verso of vol 1; its exact last folio; Sperling's death date; a month of publication; Sefaria's full coverage.
