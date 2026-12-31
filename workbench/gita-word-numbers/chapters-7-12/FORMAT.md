# Record format and rules, chapters 7-12 (frozen 2026-12-31, before any tagging)

Everything in `../FORMAT.md` holds here (surface words, lemma rules, lemmaKey, tag lines, ids), with
`../METHOD-CHANGES.md` items 1 (DCS's broken letters) and 2 (negated words DCS lists whole stay whole), and the places
and file layout of `../chapters-1-3-6/FORMAT.md`. This file says only what differs. It is not edited after tagging
starts; a later change goes in `METHOD-CHANGES.md` in this folder, dated, never in place.

## Places

`ch:v:i`: chapter, verse, word index from 0 (`7:4:0`). Speaker lines are words like any other. Our text:
`data/texts/gita/sanskrit/gita/<ch>.json`. Steps run with `GITA_BATCH=7-12 npx tsx scripts/gita-words/batch.mts <step>`.

## Files (beyond `../chapters-1-3-6/FORMAT.md`'s list)

| File | What it is |
|---|---|
| `rounds/f-check-rulings/shared-kept.tsv`, `rounds/h-gloss-pass/shared-kept.tsv` | Ruled fixes to a shared entry's general meaning, NOT applied (see "Shared entries"); their places go to round l |
| `rounds/l-here-senses/` | Round l: packets, proposals, rulings, scan reads, `here.tsv` (final here meanings by place and id) |
| `rounds/g-mw-sample/` | Sample 1: 30 surface words, one member each, strict per place, page images only |
| `rounds/k-mw-sample-ai/` | Sample 2: 30 AI-written short meanings (new entries), strict, page images only |

## Shared entries

An entry already on the site (in `data/lexicon/sanskrit-va.json` at the freeze: chapters 1-6) keeps its general short
meaning and longer meaning unchanged. A check, gloss-pass or scan ruling that would change one is written to
`shared-kept.tsv` and not applied (`batch.mts` refuses to apply it); every place of this batch named by such a ruling
(for a gloss-pass ruling: every place of the entry in this batch) gets a here meaning in round l. So chapters 1-6's
cards and samples are untouched by this batch, except that their entries gain places.

## Round l: here meanings

Packet lines, one per place of this batch, for: (a) entries whose short meaning has two or more parts; (b) pronouns
(tad, etad, idam, adas, yad, kim, ka, mad, tvad, asmad, yuṣmad, enad, bhavat, svayam and any other the ruler marks);
(c) tradition terms (brahman, dharma, yoga, ātman, bhakti, karman, īśvara, bhaj, prakṛti, puruṣa, guṇa, yajña,
saṃnyāsa, mokṣa, nirvāṇa); (d) shared entries from `shared-kept.tsv`. Fresh proposers, then fresh rulers:
- (a) one sense in other words (then nothing is added) or several (then a here meaning at EVERY place; an entry round l
  of chapters 1-6 ruled several stays several). "None" is never allowed for a several-sense entry.
- (b) a here meaning at every place for its form: case and number ("him", "those two", "my", "by me").
- (c) neutral wording that does not pick a school's reading; when contested, the term itself ("Brahman", "yoga").
  "None" only if the general meaning is one sense that fits the place.
- (d) the fitting sense at the place.
Here meanings are 1-4 plain words, preferring the entry's own short or longer meaning; any other wording is read on the
1899 Monier-Williams page image by a fresh reader before use. A script check fails if a place of a several-sense entry
has none.

## Ids and entries

As `../chapters-1-3-6/FORMAT.md`. On shipping, `GITA_BATCH=7-12 npx tsx scripts/gita-words/batch.mts ship` writes this
batch's new entries into `data/lexicon/sanskrit-va.json` and its chapters into `data/strongs/sanskrit/gita.json`, and
`here.mts build` adds this record's `here.tsv` to `data/strongs/sanskrit/gita.here.json`. Before that, none of those
files holds anything of this batch.
