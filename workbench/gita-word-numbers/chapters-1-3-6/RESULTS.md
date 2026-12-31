# Results: Bhagavad Gita chapters 1, 3, 4, 5, 6 word numbers (2026-12-31)

**Update, after the repair round (METHOD-CHANGES 4, frozen before any new draw): PASSED, wired.** The first word
sample failed (7 of 30; below, kept as it was). The rule was not changed. Instead, round l gave every word whose short
meaning has several senses a per-place "here" meaning (`../rounds/l-here-senses/`), and a new sample of 30 words never
drawn before, with a new seed and the same strict per-place rule, found **0 wrong of 30** (bar: at most 2), all seen on
the 1899 page images. Chapter 2 was put to the same new sample: 1 wrong of 30, pass (`../RESULTS.md`). Shipped with
`scripts/gita-words/batch.mts ship` and `here.mts build`: chapters 1-6 are wired (they deploy with the commit), behind
the numbers switch, with the beta label. **The rule is unchanged; what is judged at a place is now the meaning the card
shows there: the here meaning when there is one.**

**Disclosed after the Fable review:** api and vac were two of the 7 failed items given to round l's rulers as
calibration, and both appear in sample 1b (api at 5:4:5, vac at 5:1:1; both ok). Without them sample 1b is **0 wrong of
28**. Round n (`../rounds/n-fixes/`) then gave every pronoun place a here meaning for its form and number, gave dharma
MW wording, made loaded readings neutral (brahman at 3:15, bhaj at 4:11...), and fixed api at 2:16 ("both") and 4:6
("even"); those changes came after sample 1b and are not sampled in this record. No fluent reader of Sanskrit has checked any of it.

| Repair round | Bar | Result |
|---|---|---|
| Round l: per-place meanings | every place of a several-sense entry has one, ruled | 615 entries read, 283 several-sense, **1,511 here meanings** (1,399 the entry's own wording, 26 its longer meaning, 86 places in new wording: 38 distinct, read on the scan, 32 ok, 6 reworded); 0 places left without one |
| Sample 1b: 30 new words, strict per place, images only | at most 2 wrong | **0 wrong: pass** (close calls: para "other" at 4:40, chid "cut" of doubt, kula, dvijottama) |

---

The first report, as written before the repair round:

**FAILED one line of its frozen bar: the first Monier-Williams sample (30 words, strict rule) found 7 wrong, and the
bar allows at most 2. So this batch is NOT wired: the site shows numbers on chapter 2 only.** Every other line passed,
including the sample of AI-written short meanings (1 wrong of 30). No fluent reader of Sanskrit has checked any of
it. Numbers: `RESULTS.json`. Chapter 2's own record and results (`../`) are unchanged.

| Check (bar from `passbar.json`) | Bar | Result |
|---|---|---|
| Every word has a number or an allowed skip | 100%, skips at most 3% | **1,849 of 1,849** words have ids; 0 skipped |
| Pass A (DCS) and pass B (Claude, blind) give the same lemma | at least 85% of components | **90.3%** (2,671 of 2,957); per chapter 89.7% (1), 89.4% (3), 90.9% (4), 92.3% (5), 90.0% (6). Whole words 85.3% (1,553 of 1,821). 28 words left out (step 0) |
| Planted errors caught by the full check | at least 18 of 20 | **20 of 20** |
| Sample 1: 30 words, strict (the sense used at that place) | at most 2 wrong | **7 wrong: FAIL** (23 ok; all 30 seen on the scan images) |
| Sample 2: 30 AI-written short meanings, strict | at most 2 wrong | **1 wrong: pass** (29 ok; all 30 seen on the scan images) |

## Why sample 1 failed (read this before deciding what next)

All 7 misses are of one kind: a two-part short meaning where one part is a real Monier-Williams sense but not the one
used at the drawn place: api "even; also" (drawn three times: 4:17 is "also", 5:7 and 4:20 are "even"), vac "say;
call" (1:1 is "said"), cala "moving; trembling" (6:35 is "restless"), brahman "Brahman; the Veda" (6:38 is "Brahman"),
lip "to stain; smear" (5:7 is "is not stained"). One short meaning serves every place a lemma appears, so a two-part
meaning can never be "the sense used at that place" in both parts. **The rule frozen for this sample is stricter than
the data's design**, and I wrote it that way; it is reported as a fail anyway, because the bar is not moved after
results are seen.

Two things this shows:
- **api "even; also" and vac "say; call" are chapter 2's shipped short meanings**, unchanged by this batch. Under this
  rule chapter 2's live data would fail the same way; chapter 2's own samples used other rules (any MW sense; then the
  sense used at the item's places, plural).
- Under chapter 2's first-sample rule (any sense MW gives) all 30 would pass. Under sample 2's rule (the sense used at
  the item's places, all of them) most or all of the 7 would likely pass, but that was not judged and is not claimed.

What a repair round could be (the owner's or coordinator's call; `passbar.json` "afterAFail"): either (a) give the 7
lemmas place-fitting meanings where one sense can serve all places ("also; even" cannot; such lemmas would keep a
two-part meaning), then draw a new sample of 30 words not drawn before with a new seed, same strict rule; or (b)
decide, in `METHOD-CHANGES.md` and before any new draw, that sample 1 judges a meaning against all the lemma's places
(as sample 2 and chapter 2's round k did), and draw a new sample with a new seed. Either way the failed result stays
here. Nothing was changed after the fail.

## What each round did

- **Step 0** (`step0/`): our 208 verses against DCS's 431 sentences. 56 places cut into words differently (same
  letters), and 20 rows of real differences (`step0/variants.tsv`, 28 words): DCS has no tokens for four speaker
  lines in chapter 1 or for our opening ॐ; readings (1:28 singular dṛṣṭvemaṃ svajanaṃ … samupasthitam; 1:34 śyāla;
  1:37 svabāndhavān; 3:2 iva/eva; 5:8 word order; 6:7 apamāna/avamāna; 6:11 cela/caila; 6:31 varttamāna); one spacing
  (5:6 na cireṇa); and five likely typing slips in our text (3:43 बुध्वा, 4:6 अधिष्टाय, 4:14 बद्ध्यते, 4:29 रुध्वा,
  6:24 प्रभावान्), logged in `docs/errata/gita-sanskrit-besant.md` with chapter 2's three. Our text is not changed.
- **Pass A** (`rounds/a-dcs/`): 2,997 DCS tokens mapped onto our 1,849 words; 10 words got no token (the speaker lines,
  ॐ, 5:6 na).
- **Pass B** (`rounds/b-claude/`): three Claude Opus helpers, blind, from our Devanagari only (chapters 1+5, 3+4, 6);
  25 words marked unsure.
- **Compare and rule** (`rounds/c-compare/`, `rounds/d-rulings/`): 287 words differed; two fresh Claude Opus rulers
  kept DCS in 237, pass B in 46, and wrote their own in 4.
- **Merge**: 972 entries, then 971 in use after the check rulings: 248 shared with chapter 2 (same ids), 723 new
  (VA-SAN0472 to VA-SAN1194). 18 spellings have two ids because DCS splits them into homographs (guru "venerable" /
  "heavy"), as chapter 2's vid and yat do. Three lemmas had no English meaning in DCS (yuṣmad, saṃśo, ekāntam): short
  meanings written by AI (`va-glosses.tsv`).
- **Full check** (`rounds/e-check/`): three fresh Claude Sonnet checkers read all 1,849 words with 20 planted errors
  hidden (key hashed at the freeze, published after scoring: `plants/key.json`, `plants/realised.json`). Caught
  **20 of 20**; 229 real findings.
- **Check rulings** (`rounds/f-check-rulings/`): two fresh Claude Opus rulers: 215 yes, 14 no. One member fix (5:24
  antarārāmas: antar "within", not antara "other"); 214 gloss rulings, which set 142 ids' short meanings (DCS's first
  senses again, as in chapter 2). Two rulings had to be read with care (METHOD-CHANGES 1, 2).
- **Round h** (`rounds/h-gloss-pass/`): three fresh Claude Opus proposers read all 971 entries (keep 790, new short
  meaning 170, drop longer-meaning items 14); three fresh rulers: yes 177, own wording 4, no 0. 170 short meanings
  rewritten, 16 longer-meaning items dropped. Shared entries could change only if the new meaning also fit chapter 2's
  places: 16 shared entries now differ from chapter 2's (they would change chapter 2's card too if the batch shipped).
- **Round j** (`rounds/j-ai-gloss-recheck/`): every AI-written short meaning not already scan-checked for chapter 2
  (315: new entries, and shared ones this batch changed) read against the 1899 scan by six fresh Claude Opus readers:
  278 ok, 35 fix, 2 no entry. **Seen: 122 on the page image, 193 on the page's OCR text only** (weaker than chapter
  2's round j, where 217 of 220 were seen on the image). A fresh ruler (who did not open the scans): 32 yes, 5 own
  wording, 0 no; 37 changed.
- **Sample 2** (`rounds/k-mw-sample-ai/`): seed frozen in `passbar.json`, draw in `draw.json` before judging; 30 of
  the 315; a fresh Claude Opus reader on the page images: 29 ok, 1 wrong (anātman "one whose self is unsubdued": MW
  gives no such sense for an-ātman; the nearest is an-ātma-vat). **Pass.**
- **Sample 1** (`rounds/g-mw-sample/`): seed frozen in `passbar.json`, draw in `draw.json` before judging; 30
  surface words of the final tags; a fresh Claude Opus reader on the page images: 23 ok, 7 wrong. **Fail** (above).

## Honest limits

- **One model family.** Pass B, all rulers, the checkers and the readers are Claude. Pass A (DCS, one annotator) is
  the only independent side.
- **Planted errors are easier than real ones.** 20 of 20 shows the checkers were awake, not that they found
  everything.
- **Round j read most items on OCR text, not the image.** The samples were read on images.
- **Easy and repeated items in sample 1**: sarva is drawn 4 times, api 3, yogin 2. The draw is by surface word, as
  chapter 2's was.
- **Sample 2 passed with 1 wrong of 30**: consistent with a true error rate up to about 17% (95%).
- **This helper could not commit**, so git history can't prove the freeze came first; `freeze.sha256` records the
  hashes taken at 2026-12-31T03:54:16Z, before any tagging.
