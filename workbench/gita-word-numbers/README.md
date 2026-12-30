# Word numbers for the Bhagavad Gita, chapter 2 (pilot)

**Start here.** This folder is the open record of how we gave every Sanskrit word in chapter 2 of the Bhagavad Gita
a number, a dictionary form and a short meaning, and how we checked it. Everything we started from, every round, every
mistake found and what we did about it is here, so anyone can check our work or redo it.

## What it is

On the site, with the "Original-word numbers" switch on, a reader can tap a word in the Sanskrit Gita and see:
- its number (an id like `VA-SAN0012`, the same everywhere that word appears),
- its dictionary form (lemma) in Devanagari and in Roman letters,
- a short meaning,
- the other places in chapter 2 where it appears.

One printed Sanskrit "word" is often several words joined together (sandhi and compounds), so one tap can show two,
three or more numbers.

## Status: AI-built, beta

- The dictionary forms and meanings come from the **Digital Corpus of Sanskrit** (DCS, Oliver Hellwig, CC BY 4.0), a
  scholarly corpus whose analyses were checked by one annotator. We mapped them onto our text by script.
- A **separate AI pass** (Claude) tagged the same words without seeing DCS. Where the two disagreed, another AI helper
  ruled, with a reason for each ruling.
- A **full check** of every word was made by a fresh AI helper, with 20 deliberately wrong tags hidden in its copy to
  prove it can catch errors.
- **30 words** were checked against the printed **Monier-Williams dictionary of 1899** (page scan) by an AI reader
  (Claude) that looked at the page images; no person read them. DCS's meanings are themselves largely Monier-Williams's
  wording, so this check is partly circular (see `RESULTS.md`).
- **No fluent reader of Sanskrit has checked any of it yet.** It says so wherever it shows: "AI-built, beta: not
  checked by a fluent reader; report a word". It is never on by default.

## How it was done (in order)

0. **Freeze** (this README, `FORMAT.md`, `passbar.json`, `SOURCES.md`, `plants/key.sha256`, hashed in
   `freeze.sha256`): written before any tagging. The pass bar is never moved after results are seen.
1. **Step 0, text comparison**: our Devanagari (from Besant's 1922 edition) against the DCS edition. Differences
   (sandhi spelling, variant readings, typing errors) are listed in `step0/differences.tsv`.
2. **Pass A**: the DCS annotation mapped onto our words (`rounds/a-dcs/`).
3. **Pass B**: Claude tags the same words from our Devanagari only (`rounds/b-claude/`).
4. **Compare and rule** (`rounds/c-compare/`, `rounds/d-rulings/`).
5. **Full check with planted errors** (`rounds/e-check/`, `rounds/f-check-rulings/`).
6. **Monier-Williams sample** (`rounds/g-mw-sample/`).
7. **Result**: `current/gita-2.tsv` and the numbers below.

## The bar (from `passbar.json`)

| Check | Must reach |
|---|---|
| Every word has a number or an allowed skip reason | 100%, skips at most 3% |
| Pass A and pass B give the same lemma | at least 85% of components |
| Planted errors caught by the full check | at least 18 of 20 |
| Monier-Williams sample of 30 words | at most 2 wrong (a word not found counts as wrong) |

If any line fails, the data is **not** shown on the site, and the result is reported here as it is.

## Results

(Written after the checks ran; see `RESULTS.md`.)

*This README was changed after the freeze (METHOD-CHANGES 6); the frozen copy, which matches `freeze.sha256`, is
`freeze/README.md`.*

## Reusing this

- Ids and links (our `VA-SAN....` numbers and which words carry them): free to reuse with credit. Lemmas and meanings
  come from the Digital Corpus of Sanskrit and stay under CC BY 4.0 (below); nothing derived from DCS is offered as
  CC0. Whether our own ids, links and rulings are later released as CC0 is the owner's call. We ask, as a request and
  not a condition, that the "AI-built, beta" label travel with them.
- The lemmas, grammar and meanings from DCS stay under CC BY 4.0: credit "the Digital Corpus of Sanskrit (DCS), Oliver
  Hellwig, 2010-2024, https://github.com/OliverHellwig/sanskrit, CC BY 4.0", and say what you changed. Our changes are
  listed in `SOURCES.md`.
- Found a wrong word? Use "report a word" on the card, or open an issue on the repository, with the verse and the word.

## Freeze

Written 2026-12-30 (UTC) before any tagging. This helper was not allowed to commit, so git history alone cannot prove
the order; `freeze.sha256` records the hashes taken at the freeze, and the frozen files must match them.
