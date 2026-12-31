# Word numbers for the Bhagavad Gita, chapters 13 to 18 (fourth batch)

**Start here.** This folder is the open record of the fourth and last batch of Gita word numbers: every Sanskrit word
of chapters 13, 14, 15, 16, 17 and 18 given a number, a dictionary form, a short meaning and, where the short meaning
has several senses (and at every pronoun and tradition term), a short "here" meaning for its place. Same method, same
thresholds and same kind of record as chapters 7-12 (`../chapters-7-12/`, which follows `../` for chapter 2 and
`../chapters-1-3-6/`). Those records' files are not changed by this batch; everything new is in this folder.

## What is the same

- The lemma rules (`../FORMAT.md`, "Lemma rules", with `../METHOD-CHANGES.md` items 1 and 2).
- The steps: step 0 (our Devanagari against the DCS edition), pass A (the Digital Corpus of Sanskrit's annotation mapped
  onto our words), pass B (Claude, blind, from our Devanagari only), compare, rulings, a full check of every word with
  20 planted errors hidden in it, rulings on its findings, a short-meaning pass over every new entry, a re-check of every
  AI-written short meaning against the 1899 Monier-Williams page images, per-place "here" meanings (round l), two
  samples.
- The thresholds (`passbar.json`): coverage 100% with at most 3% skipped; pass A / pass B agreement at least 85%; at
  least 18 of 20 planted errors caught; at most 2 wrong in each 30-item Monier-Williams sample.
- The label: "AI-built, beta: not checked by a fluent reader; report a word". Never on by default.
- Places carry the chapter (`18:66:4` is chapter 18, verse 66, word index 4 from 0). A lemma that already has a VA-SAN id
  (chapters 1-12) keeps it; new lemmas get new ids after the last one given (VA-SAN1767), in order of first appearance,
  never reused or renumbered.
- Shared entries (every id the site had at the freeze, VA-SAN0001..VA-SAN1767) keep their general short meaning and
  longer meaning. A ruling that would change one is logged in `shared-kept.tsv` and becomes a here meaning at the places
  it names (round l).
- Here meanings are part of the batch from the start: every place of a several-sense entry, every pronoun place (for
  its case and number), every tradition-term place (neutral, Monier-Williams wording; the term itself when contested),
  every place where a shared entry's meaning was ruled not to fit. New wordings are read on the 1899 page images.
- Both samples are strict per place, read on the page images only, a pronoun's case or number mismatch counted wrong.

## What is different (chapters 7-12's lessons, built in before tagging)

- **The frozen copy of the site's dictionary is taken at the freeze** (`freeze/site-lexicon-at-freeze.json`, its
  SHA-256 in `SOURCES.md`), so the shared-entries test compares with it from the start, never with the file `ship`
  rewrites.
- **One word, one id: homographs are ruled before the samples** (round m, `rounds/m-homographs/`): after the last
  merge, every spelling with two or more dictionary entries and one wording is listed (`batch.mts homographs`). Where
  DCS splits one word in one construction into two lemma ids, its places are retagged to one id (`retag.tsv`); only a
  real homograph pair (two words) may get a gloss fix by id, in Monier-Williams wording. Never a cosmetic rewording.
- **Sample 1 has at least 20 content words of 30** (`passbar.json` dictionarySample.minContent and functionWords):
  chapters 7-12's draw took tad five times. A pronoun or particle drawn after 10 are in is set aside (logged in
  `draw.json`) and the same seed stream draws again.
- **Drop plants are reported as realised against keyed**: how many drop plants the key holds, how many were realised
  as drops (a one-member word falls back to a lemma plant), and how many of those were caught.
- **No edit after the results** except one disclosed in `METHOD-CHANGES.md`, and only on items no sample drew.

## Gate

**Nothing of this batch is in the site's data until it passes.** Its entries live in `lexicon.json` here and its here
meanings in `rounds/l-here-senses/here.tsv`; `RESULTS.json` here says `readyToShip` for this batch alone;
`GITA_BATCH=13-18 npx tsx scripts/gita-words/batch.mts ship` refuses otherwise. If any line of the bar fails, the
batch stays unwired and the failure is reported as it is.

## Status

AI-built, beta. No fluent reader of Sanskrit has checked any of it. Results: `RESULTS.md` (written after the checks).

## Freeze

Written 2026-12-31 (UTC) before any tagging, alignment or check of chapters 13-18. `freeze.sha256` records the hashes
of this README, `FORMAT.md`, `passbar.json`, `SOURCES.md` and `plants/key.sha256`, taken at the freeze. This helper is
not allowed to commit, so git history alone cannot prove the order.
