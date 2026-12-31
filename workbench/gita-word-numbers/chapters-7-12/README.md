# Word numbers for the Bhagavad Gita, chapters 7 to 12 (third batch)

**Start here.** This folder is the open record of the third batch of Gita word numbers: every Sanskrit word of
chapters 7, 8, 9, 10, 11 and 12 given a number, a dictionary form, a short meaning and, where the short meaning has
several senses (and at every pronoun), a short "here" meaning for its place. Same method, same thresholds and same kind
of record as chapters 1-6 (`../` for chapter 2, `../chapters-1-3-6/` for chapters 1 and 3-6). Those records' files are
not changed by this batch; everything new is in this folder.

## What is the same

- The lemma rules (`../FORMAT.md`, "Lemma rules", with `../METHOD-CHANGES.md` items 1 and 2).
- The steps: step 0 (our Devanagari against the DCS edition), pass A (the Digital Corpus of Sanskrit's annotation mapped
  onto our words), pass B (Claude, blind, from our Devanagari only), compare, rulings, a full check of every word with
  20 planted errors hidden in it, rulings on its findings, a short-meaning pass over every new entry, a re-check of every
  AI-written short meaning against the 1899 Monier-Williams scan, per-place "here" meanings, two samples.
- The thresholds (`passbar.json`): coverage 100% with at most 3% skipped; pass A / pass B agreement at least 85%; at
  least 18 of 20 planted errors caught; at most 2 wrong in each 30-item Monier-Williams sample.
- The label: "AI-built, beta: not checked by a fluent reader; report a word". Never on by default.

## What is different (lessons of chapters 1-6 built in from the start, not added after a failure)

- **Places carry the chapter**: `11:32:4` is chapter 11, verse 32, word index 4 (from 0).
- **Ids**: a lemma that already has a VA-SAN id (chapters 1-6) keeps it; new lemmas get new ids after the last one
  given (VA-SAN1194), in order of first appearance (chapter, verse, word, member), never reused or renumbered.
- **Shared entries keep their general short meaning.** An entry already on the site (chapters 1-6) is not reworded by
  this batch, so chapters 1-6's checks and samples still hold. Where a ruling finds its general meaning does not fit a
  place of this batch, the fix is logged (`rounds/*/shared-kept.tsv`) and that place gets a here meaning in round l.
- **Here meanings are part of the batch from the start** (round l, in this folder): every place of an entry whose short
  meaning has parts that are different senses; every pronoun place (for its form: case and number); every place of a
  tradition term (brahman, dharma, yoga, ātman, bhakti, karman, īśvara, bhaj, prakṛti, puruṣa...) with neutral,
  Monier-Williams wording; every place where a shared entry's general meaning was ruled not to fit. A several-sense
  entry is never left without a here meaning at any of its places. Here meanings not in the entry's own wording are
  read on the 1899 page images before use.
- **Both samples are strict per place from the start, read on page images only**, with a pronoun's case or number
  mismatch counted wrong (the rule chapters 1-6 reached in their repair rounds).
- **Nothing of this batch is in the site's data until it passes.** Its entries live in `lexicon.json` here and its here
  meanings in `rounds/l-here-senses/here.tsv`; `RESULTS.json` here says `readyToShip` for this batch alone;
  `GITA_BATCH=7-12 npx tsx scripts/gita-words/batch.mts ship` refuses otherwise.

## Status

AI-built, beta. No fluent reader of Sanskrit has checked any of it. Results: `RESULTS.md` (written after the checks).

## Freeze

Written 2026-12-31 (UTC) before any tagging, alignment or check of chapters 7-12. `freeze.sha256` records the hashes
of this README, `FORMAT.md`, `passbar.json`, `SOURCES.md` and `plants/key.sha256`, taken at the freeze. This helper is
not allowed to commit, so git history alone cannot prove the order.
