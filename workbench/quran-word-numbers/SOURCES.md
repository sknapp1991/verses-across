# Sources (frozen 2026-12-31, before any tagging)

Every file this work reads, and what we may do with it.

| What | Where from | Licence (as read 2026-12-31) | SHA-256 |
|---|---|---|---|
| Our Arabic text, surahs 78-114 | `data/texts/quran/tanzil/quran/78.json` ... `114.json` in this repo (imported in commit 739901ece9; last changed in 1259f16a47, which moved the basmala to its own line and left the verses' wording unchanged), from the Tanzil Quran Text (Uthmani), https://tanzil.net/ | CC BY 3.0, **verbatim**: Tanzil's terms let the text be copied and used with its source named, and do not let it be changed. We never change it: the numbers sit on its words as they are (FORMAT.md). | whole text: `b03afe0b6cb67180053f7f49b787bbabf6179c8bb16715cfc4318f726e5f561c` (the SHA-256 of the 37 files' own SHA-256s, one per line, surah order: `scripts/quran-numbers/lib.mts` textHash) |
| Pickthall, *The Meaning of the Glorious Koran* (1930), for the verse's sense only in the per-place sample; never a source of lemmas, roots or meanings | `data/texts/quran/pickthall/quran/78.json` ... `114.json` (catalog `pickthall`, from Wikisource's proofread text) | public domain in the US since 2026-01-01 | whole text, same method: `2d083d5436f21b35116254a710d546644cd752a7e4b9ea212ef7b1acef23d660` |
| Lane, *An Arabic-English Lexicon* (London: Williams and Norgate, 1863-1893; Book I in eight parts, parts 6-8 completed by Stanley Lane-Poole), page scans of the original printing, **read only**, for the Lane sample | archive.org scans of the original printing, e.g. `arabicenglishlex0001edwa` (part 1, 1863), `india.history.resource.90882` (part 1), `in.ernet.dli.2015.76952` (1867), `india.history.resource.94259` (part 7, 1885). Some archive.org copies of later reprints carry an uploader's CC BY-NC-ND tag; we read only scans of the 1863-1893 printing and copy nothing from any of them but part, page and column numbers. | public domain by age: Lane died 1876, Lane-Poole 1931, the last part printed 1893 (sure for the US; life+70 countries also free, Lane-Poole's parts since 2002) | not downloaded into the repo; each page read is cited |
| Online Lane transcriptions (lexicon.quranic-research.net; the Perseus Lane) | only to find which page to open | their own terms; **nothing is copied** from them | not used as data |

**Never used, as a source or as a reference, by any pass, ruler or checker:** the Quranic Arabic Corpus
(corpus.quran.com) and every dataset built on it, including Tarteel QUL's morphology resources (see the licence
findings below), any other word-by-word Quran, Hans Wehr's dictionary (1961; in copyright), and any modern copyrighted
translation. The helpers work from the Arabic, without browsing (the Lane sample reader browses only the scans and
page finders above). Every prompt says so.

## Step 0: licence findings (read 2026-12-31)

- **Quranic Arabic Corpus** (https://corpus.quran.com/download/): GNU GPL, and its file header says "Permission is
  granted to copy and distribute verbatim copies of this file, but CHANGING IT IS NOT ALLOWED." Not usable for our
  data (we would have to change it: re-key, merge, re-spell). Link only.
- **Tarteel QUL** (https://qul.tarteel.ai/resources/morphology): six resources (ayah lemma, ayah root, ayah stem,
  word lemma, word root, word stem). We read the licence block embedded in each of the six resource pages (word
  lemma, word root, word stem, ayah lemma, ayah root, ayah stem; signed out; the separate "Licence" tab shows nothing
  when signed out). **All six** say: licence "GNU GPL + Corpus terms",
  "Quranic Arabic Corpus licence (GNU General Public License)", "Work built on it must be shared under the same
  licence", ask first before "Distributing a changed version of the original file", the CHANGING IT IS NOT ALLOWED
  notice, and "Based on the Quranic Arabic Corpus by Kais Dukes, with corrections and additions by Mustafa Jibaly and
  QUL"; attribution line "Word root by Kais Dukes, Quranic Arabic Corpus" (and the same for lemma and stem). So QUL's
  roots, lemmas and stems **are** the Corpus's data, under its terms, not CC BY 4.0. The maintainer's Dec 21 note
  that "most" QUL resources are CC BY 4.0 does not cover these. **Not usable; not used, not even to check against.**
  The six licence objects as fetched, untruncated: `step0/qul-licence-excerpts.txt` (replaced after the review with the
  full objects of all six pages; the first copy held four pages' blocks cut at 1,600 characters).

*This file was changed after the freeze (METHOD-CHANGES 3); the frozen copy, which matches `freeze.sha256`, is
`freeze/SOURCES.md`.*
- **No other open lemma or root data for the Quran was found.** So the lemmas and roots are built here, by the
  method in `docs/word-numbers-every-tradition-plan.md` section 2.
- **Hans Wehr**, *A Dictionary of Modern Written Arabic* (1961; 4th ed. 1979): in copyright. Not used.
- **Lane's Lexicon** (1863-1893): public domain by age (above). The printed check.

## The credit Tanzil asks for

Wherever the numbers show, the Arabic keeps its existing credit: "Tanzil Quran Text (Uthmani), © Tanzil Project,
CC BY 3.0, https://tanzil.net/, shown verbatim". The lemmas, roots and meanings are ours (AI-built), not Tanzil's.
