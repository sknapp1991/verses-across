# Record format and rules (frozen 2026-12-31, before any tags were built)

This file says what every file in this folder holds and the rules the build and the checkers follow. It is not edited
after the build starts; a later change goes in `METHOD-CHANGES` at the bottom, dated, never in place.

## Units

- Our text: `data/texts/tao-te-ching/ttc-zh/ttc/1.json` to `81.json` (catalog `ttc-zh`, from Project Gutenberg #24039),
  used exactly as it is. Each chapter is one verse (`"v": "1"`).
- A **unit** is one Han character (Unicode `Script=Han`) of a verse. Punctuation (，。；﹖﹕﹗（）「」〔〕､？~) is never
  numbered.
- Units are counted per verse from 0, Han characters only: `1:1:0` is the first character of chapter 1 (道),
  `1:1:2` the third (道 again).
- Classical Chinese is mostly one word per character, so the character is the unit. Words of two or more characters
  (天下, 自然, 聖人) are not joined in this pilot; each character keeps its own number. Compounds are a later round
  (CC-CEDICT is CC BY-SA, so they would sit in their own file).

## Ids

- An id is `KX` + the character's **first `kKangXi` value** in Unihan: the character's place in the Kangxi Dictionary
  (1716) as "page.position" (`docs/word-numbers-plan.md`, Classical Chinese: "ids `KX0091.070`"). 道 = `KX1262.060`:
  page 1262, the 6th character.
- The final digit is `0` when the character is printed in the dictionary there, and `1` for a **virtual** position:
  the character is not printed in the dictionary and Unihan places it where it would stand (為 = `KX0669.101`, between
  the 10th and 11th characters of page 669; the dictionary prints the form 爲, `KX0689.130`). Virtual ids are kept and labelled; the card says so.
- The plan's fallback (the code point, for a character Kangxi lacks) is not needed: every character of our text has a
  `kKangXi` value (checked before the freeze, Unihan 18.0.0). If a later text needs it, the fallback is `U+` + the hex
  code point, added under a METHOD-CHANGES line.
- One id per character; no two characters of the text may share an id (checked). Ids come from the Kangxi page, so they
  are never "reused or renumbered": they are the dictionary's own places.
- **The small number printed after a character** (the switch on): page without leading zeros, a dot, the two-digit
  position: `KX1262.060` → `1262.06`; a virtual position gets a `v`: `KX0669.101` → `669.10v`.

## Readings

`kMandarin`'s value(s) first (Unihan's "most customary pīnyīn reading"), then any other reading from `kHanyuPinlu` (in
its order), `kXHC1983` and `kHanyuPinyin`, each once. All are Unihan's; none is chosen by us for a place. Where a
character has several readings the card shows them all and does not say which one this place uses.

## Meanings

`kDefinition`, word for word. Unihan's own description: "Definitions are for modern written Chinese", so the card
calls them the character's dictionary meanings, not its sense in this line. A character with no `kDefinition` shows
none and says so. **No AI-written meaning ships in this pilot** (passbar.json `aiSenses`).

## Skips

Only the reasons in `passbar.json` `coverage.allowedSkips`. Step 0 names the characters they cover.

## Files

| File | What it is |
|---|---|
| `README.md` | Plain-English start here |
| `FORMAT.md` | This file |
| `passbar.json` | The pass bar, frozen before the build |
| `SOURCES.md` | Every source: URL, version, licence, SHA-256 |
| `freeze.sha256` | SHA-256 of the four files above and of the plants key, taken at the freeze |
| `plants/key.sha256` | SHA-256 of the planted-error answer key; `plants/key.json` is added after scoring |
| `step0/differences.tsv` | Step 0: where our text and the Wikisource Wang Bi text differ, chapter by chapter |
| `current/ttc.tsv` | The final record: one line per Han character |
| `rounds/a-kangxi-scan/` | The scan check: prompt, the items the reader saw (plants inside), its answers, the score |
| `rounds/b-fit/` | The fit check: prompt, packet (plants inside), answers, score |
| `problems.md` | Problems log: what went wrong, who found it, what we did |
| `RESULTS.md`, `RESULTS.json` | The numbers against the bar, and `readyToShip` |
| `METHOD-CHANGES` | (bottom of this file) any rule changed after the freeze, dated, with the reason |

### Record lines (`current/ttc.tsv`)

Tab-separated, one Han character per line, with a header:

```
at      char    id              note
1:1:0   道      KX1262.060
37:1:50 老                      skip: heading
```

### What the site reads

- `data/strongs/ttc-zh/ttc.json`: the reader's tags, `"1:1": [["道", "KX1262.060"], ["可", "KX0172.120"], ...]`, one tag
  per numbered character in reading order (skips left out): the same shape as the Bible's Strong's tags.
- `data/lexicon/kangxi-ttc.json`: one entry per id:
  `{ "lemma": "道", "translit": "dào, dao, dǎo", "gloss": "<kDefinition>", "src": "UNIHAN", "count": <times in the text> }`.
  `translit` holds the readings (above), comma-separated, the first being kMandarin's.

## METHOD-CHANGES

1. 2026-12-31, after the first scoring (asked by the coordinating session): round a's reader said that for 13 of its yes
   answers (items 15, 17-28) its view of the images had dropped and it kept only short notes. Round c
   (`rounds/c-kangxi-recheck/`): a fresh reader rechecks those 13 pages one item at a time with full notes, with 3
   controls mixed in (other sampled characters shown on a wrong page; key kept outside the repo until scored,
   `rounds/c-kangxi-recheck/key.sha256`). The bar is unchanged: at most 1 of the 30 sampled ids wrong, counting
   round c's answer in place of round a's for the 13 items. Controls are reported, with no bar of their own. This file
   was changed after the freeze; the frozen copy is `freeze/FORMAT.md`.
2. 2026-12-31, after Fable's review (no thresholds or data changed):
   - the label becomes "Beta: character numbers and meanings from Unicode's Unihan, **sample-checked** by AI, not by a
     fluent reader" (passbar.json `label` said "checked by AI"; the checks were samples, so the label says so);
   - the Kangxi pages are named as Unihan's source names them: UAX #38 says kKangXi follows the 7th edition published
     by Zhonghua (Beijing, 1989), a reprint of the Tongwen Shuju lithograph, so the card, README and LICENSES say "its
     page in the standard Zhonghua edition of the Kangxi Dictionary", not "the Kangxi Dictionary (1716)"; README no
     longer claims the numbers are "the same as any other work" (frozen copy: `freeze/README.md`);
   - the Unicode License V3 notice text is shipped beside the data (`data/lexicon/UNICODE-LICENSE.txt`), and SOURCES.md
     pins the Unihan 18.0.0 URL (frozen copy: `freeze/SOURCES.md`);
   - this file's example readings for 道 corrected to what the build gives ("dào, dao, dǎo": kHanyuPinlu's neutral-tone
     reading is kept, by the Readings rule above);
   - `npm run validate` now runs test-gita-words and test-ttc-words, so the readyToShip gate is checked every time.
