# Compare (round c)

`npx tsx scripts/pali-numbers/run.mts compare`, run once on 2026-12-31 after all 16 packet files of the two passes
were in (pass A: Claude Opus, 8 packets; pass B: Claude Sonnet, 8 packets).

- Barred figure (frozen `lemmaKey`): 7,454 of 7,749 pass-A components have the same lemma in pass B's word:
  **96.19%** (bar 85%). Passed.
- Strict figure (`idKey`, METHOD-CHANGES 1: -in/-ī joined): 96.79%. Whole words with the same lemmas in the same
  order: 95.34%. Per chapter: `agreement.json` (lowest: chapter 7, 90.7%; chapter 2, 90.7%).
- Words sent to the ruler (their ids would differ): 213 (`disagreements.tsv`), all ruled in `../d-rulings/`.
- Both passes are Claude models (one family): where they agree they can share a blind spot. That is what the full check
  (round g), the homograph round (i) and the two dictionary samples (j, k) are for.
