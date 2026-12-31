# Word numbers for the Bhagavad Gita, chapters 1 and 3 to 6 (second batch)

**Start here.** This folder is the open record of the second batch of Gita word numbers: every Sanskrit word of
chapters 1, 3, 4, 5 and 6 given a number, a dictionary form and a short meaning, by the same method, the same bar and
the same kind of record as chapter 2 (the folder above this one, `../`). Chapter 2's files are not changed by this
batch; everything new is in this folder.

## What is the same as chapter 2

- The lemma rules (`../FORMAT.md`, "Lemma rules", with `../METHOD-CHANGES.md` items 1 and 2: DCS's two broken letters
  read as ḷ and ṝ; a negated word DCS lists whole stays whole).
- The steps: step 0 (our Devanagari against the DCS edition), pass A (the Digital Corpus of Sanskrit's annotation
  mapped onto our words), pass B (Claude, blind, from our Devanagari only), compare, rulings, a full check of every word
  with planted errors hidden in it, rulings on the check's findings, a short-meaning pass over every entry, a re-check
  of every AI-written short meaning against the 1899 Monier-Williams scan, and dictionary samples with seeds recorded
  before judging.
- The thresholds (`passbar.json`): coverage 100% with at most 3% skipped; pass A / pass B agreement at least 85%;
  at least 18 of 20 planted errors caught; at most 2 wrong in a 30-item Monier-Williams sample.
- The label: "AI-built, beta: not checked by a fluent reader; report a word". Never on by default.

## What is different (and why)

- **Places carry the chapter**: `3:16:4` is chapter 3, verse 16, word index 4 (from 0).
- **Ids**: a lemma that already has a VA-SAN id from chapter 2 keeps it (same DCS lemma id, or for an entry with no DCS
  id, the same lemma). New lemmas get new ids after chapter 2's last (VA-SAN0471), in order of first appearance
  (chapter 1, 3, 4, 5, 6; verse, word, member), and are never reused or renumbered.
- **Lessons from chapter 2 built in from the start**, not added after a failure:
  - gloss fixes are keyed by id, never by spelling (`../METHOD-CHANGES.md` 5);
  - every AI-written short meaning is re-checked against the scan before any sample is drawn (chapter 2's round j);
  - both Monier-Williams samples use the strict rule (MW must give the sense AND it must be the sense the Gita uses
    at that place); chapter 2's first sample accepted any MW sense;
  - a second sample is drawn only from the AI-written short meanings (chapter 2's rounds i and k).
- **Nothing of this batch is in the site's data until it passes.** Until then its dictionary entries live in this
  folder (`lexicon.json`), and the reader's tags file (`data/strongs/sanskrit/gita.json`) holds chapter 2 only.
  `RESULTS.json` here says `readyToShip` for this batch alone; chapter 2's own `RESULTS.json` is not touched.
- **Shared entries**: a lemma used in chapter 2 and in this batch has one short meaning. This batch may change a
  shared entry's short meaning only if the new one also fits every chapter 2 place (the ruler is shown both); such
  changes are listed in `RESULTS.md`, join the AI-written sample's pool, and reach the site only if the batch ships.

## Status

AI-built, beta. No fluent reader of Sanskrit has checked any of it. Results: `RESULTS.md` (written after the checks).

## Freeze

Written 2026-12-31 (UTC) before any tagging, alignment or check of chapters 1 and 3-6. `freeze.sha256` records the
hashes of this README, `FORMAT.md`, `passbar.json`, `SOURCES.md` and `plants/key.sha256`, taken at the freeze. This
helper is not allowed to commit, so git history alone cannot prove the order.
