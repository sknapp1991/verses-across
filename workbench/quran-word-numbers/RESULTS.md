# Results: Quran word numbers, Juz ʿAmma (surahs 78-114), 2026-12-31

**Every line of the frozen bar passed, then two more samples (rounds l and n) passed after later changes, so the numbers
are wired on the site: beta, behind the "Original-word numbers" switch (off by default), labelled "AI-built, beta: not
checked by a fluent reader".** Machine-readable: `RESULTS.json`.

| Check (passbar.json) | Bar | Result | |
|---|---|---|---|
| Every word has a number | 100%, no skips | 2,308 / 2,308 words, 846 lemmas | pass |
| Pass A = pass B, lemma (`lemmaKey`) | >= 85% | 3,215 / 3,245 components = 99.08% | pass |
| ... root, where both give the lemma | >= 90% | 1,480 / 1,512 = 97.88% | pass |
| Planted errors caught by the full check | >= 18 of 20 | 19 of 20 (missed: 79:28:2, a dropped attached pronoun) | pass |
| Lane sample, 30 words | <= 2 wrong | 29 ok, 1 wrong, 0 not found | pass |
| Per-place sample 1, 30 places, strict | <= 2 wrong | 28 ok, 2 wrong | pass, at the ceiling |
| Round l: per-place sample 2, 30 never-drawn places (`rounds/k-split-senses/ROUND.md`) | <= 2 wrong | 30 ok, 0 wrong | pass, but see below |
| Round n: per-place sample 3, 30 never-drawn places, 29 content words checked on Lane (`rounds/n-place-sample-3/ROUND.md`) | <= 2 wrong | 29 ok, 1 wrong | pass |

Not barred, reported: the strict agreement by `idKey` (vowels and verb/name marks counted) was 3,205 / 3,245 = 98.77%
(METHOD-CHANGES 1c); 71 words went to rulers (pass A chosen 55, pass B 7, own 9).

## The rounds after the first result

- **Round k** (METHOD-CHANGES 2, frozen first): every short meaning that joins senses (`; ` or `, `) and every pronoun
  got a per-place meaning at every place: 840 more places, proposed by two fresh helpers and ruled by two others (15
  changed). The whole round took under four minutes (problems.md 9).
- **Round l**: a fresh strict sample, 30/30. **It says little about content words**: 14 of its items were pronouns or
  particles and 1 a name, and its reader judged all of them from the Arabic without opening Lane (problems.md 10).
- **The review's wording fixes** (`rounds/m-wording/`, each checked on Lane's scans by a fresh helper): 93:7 ضَالّ
  "lost"; صَمَد "lord turned to in need" (Lane: "a lord; because one ... has recourse to him in exigencies"), not
  "eternal refuge"; كَاعِب "young maiden"; مُشْرِك "one who associates partners (with Allah)"; قَرَأَ at 96:1 and 96:3,
  قَدْر at 97:1-3 and دِين at 107:1 and 95:7 show both common readings, marked "(both common readings)".
- **Round n** (frozen first, after all those fixes): 30 never-drawn places, drawn so that at least 20 are content words
  (it drew 29), each content word checked on Lane's page images (29 of 29 seen on the scan, part, page and column
  cited): **29 ok, 1 wrong**. The miss: 78:36 حِسَابًا "account", where Lane (part 2, p. 567, col. 1) cites the verse for
  "a sufficing gift" (and "according to one's works"); fixed after the sample ("sufficient, or by account (both
  readings)"), which does not change its score. The reader also flagged three close calls it judged ok (84:4 تَخَلَّى,
  and يَمِين / مَيْمَنَة, where Lane's Supplement words them differently).

## What the numbers mean, and don't

- **Both passes are Claude** (pass A Opus, pass B Sonnet), so 99% agreement says two runs of one model family agree,
  not that they are right. They can share blind spots. That is why the full check, the planted errors and the samples
  follow, and why the label says no fluent reader has checked it.
- **The weakest part is the meaning at a place**: the full check found 6 meanings right in general but wrong at the
  place, the first per-place sample 2 (two senses joined by a comma), round n 1 (a sense Lane gives for this very
  verse). Rounds k and m addressed the first two kinds everywhere; the third kind can only be found place by place.
- **The Lane readers are AI.** The first Lane sample read 30 page images in archive.org item `an-arabic-english-lexicon`
  (a full Lane in one PDF, uploaded 2022, no printing date in its metadata); its continuous page numbers (to 3064, with
  Lane-Poole's Supplement in part 8) are the original's, but a photographic reprint of the same pages can't be ruled
  out. Lane's text is public domain either way.
- **Fixes made after a sample** (they don't change its score, and were not re-sampled): after sample 1, ذَٰلِكَ "that;
  those" and لَا "not; no" split into senses (55 places); after the Lane sample, تَقْوِيم "making upright,
  proportioning"; after round n, 78:36 حِسَاب.
- **Rulings not made by a fresh helper**: 111:1:3 (لَهَب in أَبِى لَهَبٍ, `rounds/d-rulings/rulings-3.tsv`), the
  تَقْوِيم meaning, and the application of the review's wording (checked on Lane by a fresh helper, applied by the
  coordinating helper).

## Respect for the text

- The Tanzil text is untouched: the reader's tags are checked to sit on the text's own words, in order, and to join
  back to the verse (only the pause, sajda and section signs, which are not words, carry no number)
  (`scripts/test-quran-numbers.mts`). Tanzil's own copyright notice, word for word from the copy we imported, travels
  in the tags file (`data/strongs/tanzil/quran.json`, field `notice`), and the card links tanzil.net.
- ٱللَّه is one entry, meaning "Allah", root left empty (its derivation is disputed); no meaning or per-place meaning
  says "God" (tested). Pronouns are lowercase. Key terms keep the wording of `docs/quran-word-by-word-plan.md` 4.8.
  Where a word is commonly read two ways at a place, both are shown and marked so.
- No lemma, root or meaning came from the Quranic Arabic Corpus or QUL (`SOURCES.md`): every helper prompt forbids
  them, and the helpers worked without browsing (the Lane readers browsed archive.org and page finders only).
- The card says where the numbers are so far: "In surahs 78–114 (numbered so far), ...", not the whole Quran.

## Where things are

- Tags: `current/juz-amma.tsv` (record), `data/strongs/tanzil/quran.json` (site, with Tanzil's notice).
- Lemmas: `current/lexicon.tsv` (record), `data/lexicon/arabic-va.json` (site: lemma, transliteration by rule, root,
  meaning, `src: "VA"`, count).
- Per-place meanings: `current/here.tsv` (record), `data/strongs/tanzil/quran.here.json` (site), **2,141 places**.
- Root and part-of-speech normalisations: `current/variants.tsv` (12 places, all مَا P -> PRON).
- Screenshots (a harness with the reader's own pieces, `scripts/preview-quran-numbers.mts`):
  `docs/quran-numbers-shots/`.
