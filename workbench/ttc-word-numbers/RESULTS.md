# Results (2026-12-31)

**Passed the frozen bar on every line; wired into the site behind the numbers switch, labelled beta.**
Numbers: `RESULTS.json`, `rounds/*/score.json`. The planted-error key, kept outside the repo until both checks were
scored, is now `plants/key.json` (its SHA-256 matches `plants/key.sha256`, taken at the freeze).

| Check | Bar | Result |
|---|---|---|
| Coverage | every Han character an id or an allowed skip; skips at most 0.5%; no shared ids | 5,318 characters: 5,304 numbered, 14 skipped (0.26%: the chapter 37 heading), 804 ids (16 virtual), 0 shared. **Pass** |
| Kangxi scan sample | at most 1 of 30 wrong | 30 of 30 found on the page the id names. **Pass** |
| Planted wrong pages | at least 5 of 6 caught | 6 of 6. **Pass** |
| Recheck of round a's 13 thin answers (round c, METHOD-CHANGES 1) | bar unchanged: at most 1 of the 30 wrong | 13 of 13 confirmed on their pages with full notes; 3 controls on wrong pages, 3 caught; 0 of 30 wrong after the recheck. **Pass** |
| Fit sample: no listed meaning fits | at most 6 of 60 | 1 (則 in chapter 3, used as "then"; Unihan gives "rule, law"). 47 yes, 12 partly. **Pass** |
| Fit sample: reading not among those shown | at most 3 of 60 | 0. **Pass** |
| Planted wrong meanings caught | at least 7 of 8 | 8 of 8. **Pass** |

## What the numbers do and don't show

- **The ids.** 30 of 30 sampled characters are printed on the Kangxi page their id names, and the reader rejected all
  6 wrong pages (plants that test gross errors only: pages 5-40 off, never a neighbouring page or a wrong position), so a page error rate much above ~10% would very likely have shown (0 of 30: the 95% upper bound is
  about 10%). The position on the page was reported for 8 items, with no bar: 5 match Unihan's, 3 are off by 1 or 2
  (根, 繟, 恐), on dense pages the reader itself marked least firm. We read that as counting error, not id error, but it
  is not proven. Virtual positions (16 ids) were not sampled: those characters are not printed in the dictionary.
- **The reader's own caveat.** For 13 of its 30 yes answers (items 15, 17, 18, 21-28 and the positions of 19-20) the
  reader's view of the early images was dropped during its run, and it kept only short notes ("seen as a headword"). It
  did not recheck them. Every one of the 6 plants was still caught, so it was not answering yes by default; a fresh
  reader rechecking those 13 would make the result firmer. **Done in round c** (`rounds/c-kangxi-recheck/`): a fresh reader, one page at a time with full notes, confirmed all 13 and rejected all 3 control pages Positions, still unbarred: 9 of 13 match Unihan's; 4 do not: 御 20 (Unihan 23), 早 7 (12), 吹 11 (13), 加 12 (13).
  The reader counted by eye on dense pages and said its counts may be off by 1-2, but 早 is off by 5 and the reader
  noted its column count may include the three title columns. **Position counting is unverified**: neither round
  establishes that Unihan's position digits are right, only that the page is.
- **What the plants prove.** In both checks the planted errors were gross (a page 5-40 away; another character's
  meaning sharing no word with the true one). Catching them shows the readers were looking, not that they would catch
  a subtle error (a neighbouring page, a meaning that is close but wrong).
- **The meanings.** In 59 of 60 sampled places at least one of Unihan's meanings was the sense or close to it; 12 of
  those were only "partly" (mostly grammar words and adjectives used as verbs: 故, 莫, 已, 以, 夫, 甘, 強, 善 ...). So the
  card is a fair guide, not a gloss of the line, which is what it says. 1 of 60 missed (95% upper bound on misses about
  8%; "partly" about 20% of places).
- **The readings.** In all 60 places the reading used was among those shown; the card lists every Unihan reading and
  does not say which one a place uses (為 shows "wèi, wéi").
- **Who checked.** Both readers were AI (Claude helpers that made none of the data). No fluent reader of Classical
  Chinese has checked anything. No meaning on the card is AI-written; every number, reading and meaning is Unihan's.
- **Step 0.** Our text matches Wang Bi's text on Wikisource at 5,254 of 5,304 characters; 38 differences, nearly all
  known variant readings. One likely typing error (ch. 30 好遠 for 好還) and our own import's heading glitch (ch. 37):
  `docs/errata/ttc-zh.md`. The text is unchanged.

## Review

Fable reviewed the record and the wiring on 2026-12-31: GO once its medium findings were fixed (licence notice text
shipped beside the data, the Kangxi edition named as Unihan names it, the round-c position misses printed here, the
gate run by `npm run validate`, the label "sample-checked"; FORMAT.md METHOD-CHANGES 2). Fixed; not re-reviewed.
