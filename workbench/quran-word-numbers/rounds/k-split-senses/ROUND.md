# Round k-l: every joined meaning gets per-place meanings, then a fresh strict sample (frozen 2026-12-31, before any of it ran)

Asked for after the first result (the coordinator, Dec 31), the same loop as the Gita's: the first per-place sample
passed at its ceiling (2 wrong of 30), and both misses were meanings with two senses joined by a comma.

## What changes (METHOD-CHANGES 2)

1. **Which entries get a per-place meaning.** Before: only a short meaning holding `; `. Now: every short meaning that
   joins senses with `; ` **or** `, ` (outside or inside brackets alike), and **every pronoun** (pos PRON: personal
   pronouns, demonstratives, relatives, مَا, مَن), whatever its meaning, so each place shows the form that fits there
   (number, gender, person: "him", "its", "them two", "these", "those who").
2. Every such place without a per-place meaning gets one: proposed by one fresh Claude helper and ruled by another
   (`rounds/k-split-senses/`: packets, proposals, rulings), from the Arabic, Pickthall beside it for sense only, no
   browsing, never the Quranic Arabic Corpus or QUL. Places that already have a ruled per-place meaning keep it.
3. `run.mts` (`needsHere`), `build` and `scripts/test-quran-numbers.mts` change with it: the test fails if any such place
   lacks a per-place meaning.

## The fresh sample (round l)

- Seed `quran-juz-amma-places-2-2026-12-31`, written here before the draw.
- 30 places (surface word, then one component with the same seed stream), drawn from words **never drawn before**
  (neither in the Lane sample nor in the first per-place sample).
- Strict, per place, exactly as `passbar.json` placeSample says. The reader (a fresh Claude helper) may also look up
  Lane's page scans for a meaning where the item turns on a sense (read only; archive.org scans).
- **Bar: at most 2 wrong** (the frozen placeSample bar).
- Apart, not counted: the three places fixed after the first samples (79:12:1 ذَٰلِكَ, 84:20:2 لَا, 95:4:5 تَقْوِيم)
  are shown to the same reader as extra items E1-E3, to confirm the fixes read right.
- **If it fails, RESULTS.json readyToShip goes false and the Quran is unwired**, and the failure is reported as it is.
  Nothing is changed after the draw and before the reading.
