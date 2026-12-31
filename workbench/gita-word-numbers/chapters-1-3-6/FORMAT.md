# Record format and rules, chapters 1 and 3-6 (frozen 2026-12-31, before any tagging)

Everything in `../FORMAT.md` holds here (surface words, lemma rules, lemmaKey, tag lines, ids), with
`../METHOD-CHANGES.md` items 1 (DCS's broken letters) and 2 (negated words DCS lists whole stay whole). This file
says only what differs for this batch. It is not edited after tagging starts; a later change goes in
`METHOD-CHANGES.md` in this folder, dated, never in place.

## Places

`ch:v:i`: chapter, verse, word index from 0 (`1:4:0`). The speaker lines ("सञ्जय उवाच", "अर्जुन उवाच") are words like
any other. Our text: `data/texts/gita/sanskrit/gita/<ch>.json`.

## Files

| File | What it is |
|---|---|
| `README.md`, `FORMAT.md`, `passbar.json`, `SOURCES.md` | Frozen before tagging (hashes in `freeze.sha256`) |
| `plants/key.sha256` | SHA-256 of the planted-error answer key (kept outside the repo until scoring, then `plants/key.json`) |
| `step0/differences-<ch>.tsv`, `step0/variants.tsv` | Where our Devanagari and the DCS edition differ; the hand-read list of real differences |
| `rounds/a-dcs/tags.tsv` | Pass A: DCS's annotation on our words (`lemma#DCSLemmaId`) |
| `rounds/b-claude/` | Pass B: prompt, packets (one per chapter), tags (one per chapter) |
| `rounds/c-compare/` | Agreement and disagreements |
| `rounds/d-rulings/` | Rulings on the disagreements |
| `rounds/e-check/` | The full check: packets with plants, prompt, findings, plant score |
| `rounds/f-check-rulings/` | Rulings on the check's real findings; `applied.tsv` (member fixes, by place), `gloss-fixes.tsv` (by id) |
| `rounds/h-gloss-pass/` | Short-meaning pass over every entry in use in this batch: packet, proposals, rulings, fixes (by id) |
| `rounds/j-ai-gloss-recheck/` | Every AI-written short meaning re-checked on the 1899 Monier-Williams scan; rulings; fixes (by id) |
| `rounds/g-mw-sample/` | Sample 1: 30 surface words (one member each), strict rule |
| `rounds/k-mw-sample-ai/` | Sample 2: 30 AI-written short meanings, strict rule |
| `current/gita-<ch>.tsv` | Final tags, one surface word per line, `lemma=VA-SAN....|...` |
| `lexicon.json` | Every dictionary entry this batch uses (shared ones copied from `data/lexicon/sanskrit-va.json`, with any change this batch made) and every id this batch gave |
| `RESULTS.json`, `RESULTS.md` | Bar against results, per check; `readyToShip` for this batch |
| `problems.md`, `METHOD-CHANGES.md` | What went wrong; any rule changed after the freeze |

## Ids and entries

- `lexicon.json` keeps every id this batch has given, even if a later ruling stops using it (ids are never reused).
- An entry's `src`: `DCS` (short and longer meaning from DCS), `DCSVA` (lemma and longer meaning from DCS, short meaning
  written by AI), `VA` (short meaning written by AI, no DCS English meaning). Same as chapter 2.
- Gloss fixes name the id (`id<TAB>gloss<TAB>reason`), never a spelling.
- On shipping, `scripts/gita-words/batch.mts ship` writes this batch's entries into `data/lexicon/sanskrit-va.json` and
  its chapters into `data/strongs/sanskrit/gita.json`. Before that, neither file holds anything of this batch.
