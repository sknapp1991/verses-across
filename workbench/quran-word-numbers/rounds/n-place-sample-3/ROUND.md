# Round n: a fresh strict sample after the review's wording fixes (frozen 2026-12-31, before the draw)

Asked for by the review (Fable, NO-GO, Dec 31): round l's 30/30 was mostly pronouns and particles and was judged
without Lane, and the review's wording fixes (`rounds/m-wording/`) change meanings again. So, after **all** those fixes
are applied:

- Seed `quran-juz-amma-places-3-2026-12-31`, written here before the draw.
- 30 places from words **never drawn before** (not in the Lane sample, nor per-place samples 1 and 2).
- **Stratified**: 20 drawn among words with a content word (pos N or V), the component drawn among its content words;
  10 drawn from any of the remaining words, any component. So at most 10 items are pronouns or particles.
- Strict per place, as `passbar.json` placeSample says. The reader (a fresh Claude helper) **must** check every
  content-word item's meaning on Lane's page images (archive.org scans; part, page and column cited), and may for the
  others.
- **Bar: at most 2 wrong.** If it fails, RESULTS.json readyToShip goes false and the Quran is unwired, and the failure
  is reported as it is. Nothing is changed between the draw and the reading.
