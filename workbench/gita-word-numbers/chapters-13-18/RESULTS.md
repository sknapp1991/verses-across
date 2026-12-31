# Results: Bhagavad Gita chapters 13-18 word numbers (2026-12-31)

**PASSED every line of its frozen bar, so this batch is wired**: chapters 13-18 carry numbers, here meanings and the
beta label, behind the numbers switch (they deploy with the commit). With it, all 18 chapters are numbered. No fluent
reader of Sanskrit has checked any of it. Numbers: `RESULTS.json`. The earlier records (`../`, `../chapters-1-3-6/`,
`../chapters-7-12/`) are unchanged: this batch rewords no entry they use (checked against
`freeze/site-lexicon-at-freeze.json`).

| Check (bar from `passbar.json`) | Bar | Result |
|---|---|---|
| Every word has a number or an allowed skip | 100%, skips at most 3% | **1,920 of 1,920** words have ids; 0 skipped |
| Pass A (DCS) and pass B (Claude, blind) give the same lemma | at least 85% of components | **91.1%** (2,804 of 3,077); per chapter 85.3% (13), 92.0% (14), 91.9% (15), 89.5% (16), 93.0% (17), 93.0% (18). Whole words 87.7% (1,656 of 1,889). 31 words left out (step 0) |
| Planted errors caught by the full check | at least 18 of 20 | **20 of 20: pass (19 of 20 without plant 17,** the only plant the checkers' added line about missing members could affect: METHOD-CHANGES 1). Only 1 of the 4 drop plants in the key was realised as a drop (3 fell on one-member words and became lemma plants); that 1 (plant 17, 18:40:9) was caught. Better evidence that missing members were looked for: two real member fixes (16:8 aparaspara, 17:23 sat) |
| Here meanings (round l): no place of a several-sense entry or pronoun without one | 0 gaps | **0 gaps**; 1,629 here meanings (6 set by review round p); 91 new wordings read on the page images in round l, 3 more in round p |
| Homographs (round m, before the samples): no two entries with one spelling share one wording | 0 | **0** at the draw (1 found and resolved by a retag: dhṛti). Round m compared identical wordings only and missed two splits with slightly different wordings (kartṛ, brāhmaṇa): retagged after the review (round p) |
| Sample 1: 30 words, strict per place, pronoun case/number, page images only, at least 20 content words | at most 2 wrong | **2 wrong, strictly: pass at the bar** (21 content, 9 function words; all 30 seen on the scan images). Not found: tva "state" at 13:21 (the abstract suffix, a shared entry since chapters 1-6; MW has no headword for it). The reader marked anye (plural) shown as "other" at 13:26 "ok, borderline"; the bar counts an adjective's number mismatch as wrong, so it is counted wrong here (the Fable review) |
| Sample 2: 30 AI-written short meanings, strict, page images only | at most 2 wrong | **0 wrong: pass** (all 30 seen on the scan images) |

## What each round did

- **Freeze** (2026-12-31T11:51Z): README, FORMAT, passbar (the same thresholds; the sample 1 content-word rule;
  round m), SOURCES (DCS chapters 13-18 fetched by git blob id, hashes; the site's dictionary hash) and the plants key's
  hash, and a frozen copy of the site's dictionary (`freeze/site-lexicon-at-freeze.json`), before any tagging.
- **Step 0** (`step0/`): our print's extra verse 13:1 (13 words, not in DCS's critical text), 2 words DCS has no
  tokens for, 10 reading differences, and 6 likely typing slips in our text (13:33, 15:8, 15:20, 16:9, 18:51, 18:73);
  pass B found a seventh (17:11, a missing space). All logged in `docs/errata/gita-sanskrit-besant.md`; our text is not
  changed.
- **Pass A**: 3,112 DCS tokens mapped onto our 1,920 words; 15 words got no token (13:1 and two DCS gaps).
- **Pass B**: three Claude Opus helpers, blind, from our Devanagari only (chapters 13+14, 15+16+17, 18).
- **Compare and rule**: 256 words differed; two fresh Claude Opus rulers kept DCS in 210, pass B in 42 and wrote their
  own list in 4. The coordinator read every non-DCS row: step-0 words ruled from our text; participles under their roots
  (anvita -> anvi) and tasmāt/yasmāt under tad/yad by FORMAT.md (problems.md notes that chapters 7-12 mixed tasmāt).
- **Merge**: 956 entries: 601 shared with chapters 1-12 (same ids, wording unchanged), 355 new (VA-SAN1768 to
  VA-SAN2122). One lemma had no English meaning in DCS (naiṣkṛtika, our reading at 18:28): `va-glosses.tsv`, read on
  the scan in round j.
- **Full check**: three fresh Claude Sonnet checkers read all 1,920 words with 20 planted errors hidden (key hashed at
  the freeze, published after scoring: `plants/key.json`, `plants/realised.json`; the hash matches). Caught 20 of 20; 208
  real findings. Their task line also asked them to look for missing members (METHOD-CHANGES 1).
- **Check rulings**: two fresh Claude Opus rulers: 205 yes, 3 no. Two member fixes (16:8 aparaspara, 17:23 sat); 99
  new entries' short meanings set; 87 rulings on shared entries kept for round l, not applied; 8 later rulings giving an
  id other wording logged, not applied.
- **Round h**: three fresh proposers read all 956 entries (keep 856, new meaning 90, drop 10); three fresh rulers: yes
  91, own wording 6, added 3, no 3. 65 new entries' short meanings rewritten, 10 longer-meaning items dropped, 26
  rulings on shared entries kept for round l.
- **Round j**: every AI-written short meaning of a new entry (163) read on the 1899 Monier-Williams page images by three
  fresh Claude Opus readers: 143 ok, 17 fix, 3 no entry. A fresh ruler: 15 yes, 5 own wording; 20 changed.
- **Round m** (homographs, before the samples): one clash, dhṛti: a check ruling had given DCS's name homograph
  (VA-SAN2072) the wording of dhṛti "firmness" at 18:34:7. Retagged to VA-SAN1137 (one word, one id); VA-SAN2072,
  now used nowhere, keeps its own DCS sense. No cosmetic rewording. 0 clashes at the draw.
- **Round l** (here meanings): 622 entries, 1,996 places, five fresh proposers and five fresh rulers. 218 entries ruled
  one sense (rulers overturned 23 one-sense calls); 1,629 here meanings (1,077 a part of the entry's own short meaning,
  59 its longer meaning, 325 pronoun forms for case and number, 168 new wording); 35 tradition-term places ruled "none";
  0 places left without one. Tradition terms read neutrally (brahman "Brahman", yoga "yoga", ātman "self", prakṛti
  "nature", puruṣa "spirit"/"man", karman "action"/"duty", dharma "law"/"right"/"virtue"/"duty"). The 91 distinct new
  wordings were read on the page images by two readers: 86 ok, 5 reworded from MW (10 places).
- **Samples**: seeds frozen in `passbar.json`; draws in `draw.json` before judging; one fresh Claude Opus reader each,
  page images only. Sample 1: 1 not found of 30 (tva). Sample 2: 0 wrong of 30.
- **After the results** (METHOD-CHANGES 3): the Fable review, GO after fixes. Before any edit, `lexicon.json` and
  `here.tsv` were hashed and match both samples' `draw.json`. Review round p (coordinator edits on the reviewer's
  findings, none on a sampled place or id): retags 14:19:2 kartṛ -> VA-SAN0795, 17:23:5 brāhmaṇa -> VA-SAN0350,
  13:23:3 bhoktṛ -> VA-SAN1059 "enjoyer" (VA-SAN1856 and VA-SAN2007 are now used nowhere); here meanings "doer" and
  "brahmin" at those places; 16:5:2 nibandha "bondage"; yad "when"/"since" at 15:8 and 15:18 (unchanged) read on the
  scan. The three wordings were read on the page images by a fresh reader: all ok.

## Honest limits

- **One model family.** Pass B, all rulers, the checkers and the readers are Claude. Pass A (DCS, one annotator) is
  the only independent side.
- **The plant line is weaker than 20 of 20 looks**: only 1 drop plant was realised, and the checkers' task named missing
  members though the bar says checkers are not told the kinds (METHOD-CHANGES 1): 19 of 20 without that plant. Planted
  errors are easier than real ones.
- **Sample 1 found 2 wrong of 30, strictly** (the reader marked one; the review counted anya's number mismatch):
  consistent with a true error rate up to about 22% (95%), at the bar itself. One wrong item is a shared entry from
  chapters 1-6 (tva, the abstract suffix), the same kind of gap as tā in chapters 7-12. 9 of its 30 items are function
  words (the cap is 10).
- **Sample 2 found 0 wrong of 30**: consistent with up to about 10% (95%).
- **Round l's one-sense calls**: rulers agreed with 218 and overturned 23; close calls listed in problems.md before any
  draw (ābhāsa at 13:15, svapna at 18:35, pratipad).
- **Coordinator edits**: round m (one retag and the unused id's own DCS wording), before the draws, and review round p,
  after them (not re-reviewed), are the coordinating helper's, logged in `rounds/m-homographs/rulings.tsv`. Turning the scan reads into `scan-rulings.tsv`
  copied the readers' results unchanged.
- **This helper could not commit**, so git history can't prove the freeze came first; `freeze.sha256` records the
  hashes taken at 2026-12-31T11:51Z, before any tagging.
- **Fable review: GO after fixes**; fixed in round p, not re-reviewed. tasmāt/yasmāt are filed under tad/yad here and
  partly under tasmāt in chapters 7-12: logged to harmonise later (problems.md).
