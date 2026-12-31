# Character numbers for the Tao Te Ching (pilot)

**Start here.** This folder is the open record of how we gave every character of the Tao Te Ching (Daodejing), in our
Chinese text, a number, its readings and its dictionary meanings, and how we checked them. Everything we started from,
every check, every problem found and what we did about it is here, so anyone can check our work or redo it.

## What it is

On the site, with the "Original-word numbers" switch on, a reader can tap a character in the Chinese Tao Te Ching and
see:
- its number: its page in the standard Zhonghua edition of the **Kangxi Dictionary**, as Unicode's Unihan database
  gives it, with its position on the page (`KX1262.060` = page 1262, the 6th character: 道). The same number everywhere
  the character appears;
- its Mandarin readings (pinyin);
- its dictionary meanings in English;
- how often it appears, and in which chapters.

Classical Chinese is mostly one word per character, so in this pilot each character is one unit. Words of two
characters (天下 "all under heaven", 自然 "so of itself") are not joined yet.

## Status: beta, checked by AI

- **No AI made any of the data.** The numbers, readings and meanings are Unicode's Unihan database's own (`kKangXi`,
  `kMandarin` and other reading fields, `kDefinition`), placed on our characters by a script. The meanings are given
  word for word, as Unihan has them.
- **Unihan's meanings are for modern Chinese** (Unihan says so), and they list the character's meanings in general, not
  its sense in this line. So we checked how often they fit the Tao Te Ching (the fit check below).
- **The checks were samples, made by AI** (Claude helpers that made none of the data): 30 numbers looked up on the scanned pages
  of the Kangxi Dictionary, with 6 wrong page numbers hidden among them; and 60 places read against the chapter and
  Legge's English, with 8 wrong meanings hidden among them.
- **No fluent reader of Classical Chinese has checked any of it yet.** It says so wherever it shows: "Beta: character
  numbers and meanings from Unicode's Unihan, sample-checked by AI, not by a fluent reader; report a word". It is never on by
  default.

## How it was done (in order)

0. **Freeze** (this README, `FORMAT.md`, `passbar.json`, `SOURCES.md`, `plants/key.sha256`, hashed in `freeze.sha256`):
   written before any tags were built. The pass bar is never moved after results are seen.
1. **Step 0, text comparison**: our text against Wang Bi's text on Wikisource, chapter by chapter
   (`step0/differences.tsv`). Differences are logged, likely typing errors go to `docs/errata/ttc-zh.md`; our text is
   not changed.
2. **Build**: every Han character gets its id, readings and meaning from Unihan (`scripts/ttc-words/run.mts build`),
   giving `current/ttc.tsv` and the site's two data files.
3. **Kangxi scan check** (`rounds/a-kangxi-scan/`).
4. **Fit check** (`rounds/b-fit/`).
5. **Result**: `RESULTS.md`, `RESULTS.json`.

## The bar (from `passbar.json`)

| Check | Must reach |
|---|---|
| Every Han character has an id or an allowed skip reason; no two characters share an id | 100%, skips at most 0.5% |
| Kangxi scan sample of 30 numbers | at most 1 wrong (not found or unreadable counts as wrong) |
| Planted wrong page numbers caught by the scan reader | at least 5 of 6 |
| Fit sample of 60 places: no listed meaning fits | at most 6 |
| Fit sample: the reading used there is not among those shown | at most 3 |
| Planted wrong meanings caught by the fit reader | at least 7 of 8 |

If any line fails, the data is **not** shown on the site, and the result is reported here as it is.

## Results

(Written after the checks ran; see `RESULTS.md`.)

## Reusing this

- The numbers are the Kangxi Dictionary's own places, as Unihan records them; our record of which character of the
  text carries which number is free to reuse with credit. Whether our own records are later released as CC0 is the
  owner's call. We ask, as a request and not a condition, that the "beta" label travel with them.
- The readings, meanings and Kangxi positions are Unihan's: © 1991-2026 Unicode, Inc., Unicode License V3
  (https://www.unicode.org/license.txt). Keep that notice with any copy: its text is in
  `data/lexicon/UNICODE-LICENSE.txt`, beside the data (`SOURCES.md` has the credit line).
- Found a wrong character? Use "report a word" on the card, or open an issue on the repository, with the chapter and
  the character.

*This README was changed after the freeze (FORMAT.md METHOD-CHANGES 2); the frozen copy, which matches
`freeze.sha256`, is `freeze/README.md`.*

## Freeze

Written 2026-12-31 (UTC) before any tags were built. This helper was not allowed to commit, so git history alone cannot
prove the order; `freeze.sha256` records the hashes taken at the freeze, and the frozen files must match them.
