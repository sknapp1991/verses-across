# Record format and rules, chapters 13-18 (frozen 2026-12-31, before any tagging)

Everything in `../chapters-7-12/FORMAT.md` holds here (places `ch:v:i`, files, shared entries, round l), and through
it `../FORMAT.md` (surface words, lemma rules, lemmaKey, tag lines, ids) with `../METHOD-CHANGES.md` items 1 and 2.
This file says only what differs. It is not edited after tagging starts; a later change goes in `METHOD-CHANGES.md`
in this folder, dated, never in place.

## Steps

`GITA_BATCH=13-18 npx tsx scripts/gita-words/batch.mts <step>`. Our text: `data/texts/gita/sanskrit/gita/<ch>.json`.

## Shared entries

Every id up to VA-SAN1767 (the site's dictionary at the freeze: chapters 1-12) is shared. Its general short meaning and
longer meaning are not changed by this batch; the check is against `freeze/site-lexicon-at-freeze.json`.

## Round l: here meanings

As chapters 7-12, plus: an entry that chapters 1-6 or chapters 7-12 treated as several senses (a several-part short
meaning their rulers did not agree was one sense, or ruled several) stays several. The packets show the here meanings
an entry already has in chapters 1-12, so wording stays consistent.

## Round m: homographs (before the samples)

`batch.mts homographs` writes `rounds/m-homographs/homographs.tsv`: every spelling with two or more entries (site plus
this batch) that share one wording, and every such spelling in use here. The coordinator rules each (`rulings.tsv`):
- one word in one construction split by DCS into two lemma ids: retag this batch's places to one id
  (`retag.tsv`: at, from, to, reason); a shared id is preferred, so no new wording is needed;
- a real homograph pair (two words, as MW has two headwords or a noun beside an adjective): a gloss fix for the NEW id
  only, in Monier-Williams wording, read on the page image (`gloss-fixes.tsv` in that folder is applied by merge as a
  later round, logged here);
- never a cosmetic rewording to make two wordings differ.
Round m is done before either sample is drawn, and the merge after it is the one the samples draw from.

## Sample 1: content words

`passbar.json` dictionarySample.minContent (20) and functionWords: the draw keeps at most 10 items whose drawn member is
a function word (a pronoun stem or a particle on that list); a further one is set aside (recorded in `draw.json`) and
the seed stream draws again.
