# Results: Bhagavad Gita chapters 7-12 word numbers (2026-12-31)

**PASSED every line of its frozen bar, so this batch is wired**: chapters 7-12 carry numbers, here meanings and the
beta label, behind the numbers switch (they deploy with the commit). No fluent reader of Sanskrit has checked any of
it. Numbers: `RESULTS.json`. Chapters 1-6's records (`../`, `../chapters-1-3-6/`) are unchanged: this batch rewords
no entry they use (FORMAT.md, "Shared entries"), so their samples still hold.

| Check (bar from `passbar.json`) | Bar | Result |
|---|---|---|
| Every word has a number or an allowed skip | 100%, skips at most 3% | **2,105 of 2,105** words have ids; 0 skipped |
| Pass A (DCS) and pass B (Claude, blind) give the same lemma | at least 85% of components | **89.4%** (2,969 of 3,322); per chapter 90.6% (7), 90.1% (8), 90.8% (9), 90.0% (10), 87.9% (11), 88.0% (12). Whole words 84.6% (1,773 of 2,096). 9 words left out (step 0) |
| Planted errors caught by the full check | at least 18 of 20 | **18 of 20: pass, at the bar itself.** Both misses are "drop" plants (a member removed: 7:2:1, 11:16:0). Of the 4 drop plants in the key, 3 were realised as drops (8:20:8 fell back to a lemma plant) and **only 1 of those 3 was caught**: the full check is weak on missing members |
| Here meanings (round l): no place of a several-sense entry or pronoun without one | 0 gaps | **0 gaps**; 1,713 here meanings (1,708 ruled in round l, 5 set by the review round p); 74 new wordings read on the page images |
| Sample 1: 30 words, strict per place, pronoun case/number, page images only | at most 2 wrong | **0 wrong: pass** (all 30 seen on the scan images). Close call: prādhānya "predominance; prevalence" at 10:19 |
| Sample 2: 30 AI-written short meanings, strict, page images only | at most 2 wrong | **1 wrong: pass** (29 ok, 1 not found: tā, the abstract suffix DCS cuts out of samatā, has no MW headword) |

## What each round did

- **Freeze** (2026-12-31T07:53Z): README, FORMAT, passbar (the same thresholds; both samples strict per place on page
  images from the start, with the pronoun rule), SOURCES (DCS chapters 7-12 fetched by git blob id, hashes) and the
  plants key's hash, before any tagging.
- **Step 0** (`step0/`): 7 rows of real differences (`step0/variants.tsv`, 9 words): readings (7:11 balavatām asmi /
  balavatāṃ cāhaṃ, 8:7 asaṃśayam/-ḥ, 11:20 word order, 12:14 yo me bhaktaḥ / madbhaktaḥ), one spacing (12:7 na
  cirāt), and two likely typing slips in our text (11:34 युद्ध्यस्व, 12:18 मानपमानयोः), logged in
  `docs/errata/gita-sanskrit-besant.md`. Our text is not changed.
- **Pass A**: 3,343 DCS tokens mapped onto our 2,105 words; 1 word got no token (12:7 na).
- **Pass B**: three Claude Opus helpers, blind, from our Devanagari only (chapters 7+8+12, 9+10, 11); 32 words marked
  unsure.
- **Compare and rule**: 330 words differed; two fresh Claude Opus rulers kept DCS in 309, pass B in 17 and wrote their
  own list in 4. One ruler kept DCS in 176 of 180 rows; the coordinator read every non-DCS row and every row where pass
  B lacked two or more of DCS's lemmas: the differences are conventions the rules settle for DCS (problems.md).
- **Merge**: 1,038 entries: 465 shared with chapters 1-6 (same ids, wording unchanged, checked against a frozen copy),
  573 new (VA-SAN1195 to VA-SAN1767; 572 in use after round p's retag). One lemma had no English meaning in DCS (adhidaivata): short meaning written by AI (`va-glosses.tsv`).
- **Full check**: three fresh Claude Sonnet checkers read all 2,105 words with 20 planted errors hidden (key hashed at
  the freeze, published after scoring: `plants/key.json`, `plants/realised.json`). Caught 18 of 20; 258 real findings.
- **Check rulings**: two fresh Claude Opus rulers: 250 yes, 8 no. Two member fixes (bhūta, the noun "being", at 8:3:5
  and 10:39:8); 144 new entries' short meanings set; 59 rulings on shared entries kept for round l, not applied
  (`rounds/f-check-rulings/shared-kept.tsv`); 10 later rulings giving an id other wording logged, not applied.
- **Round h**: three fresh Claude Opus proposers read all 1,038 entries (keep 893, new meaning 131, drop 14); three
  fresh rulers: yes 138, own wording 7, added 4, no 0. 111 new entries' short meanings rewritten, 16 longer-meaning
  items dropped, 24 rulings on shared entries kept for round l.
- **Round j**: every AI-written short meaning of a new entry (252) read on the 1899 Monier-Williams **page images**
  (all 252; chapters 1 and 3-6 had read 193 of 315 on OCR text) by six fresh Claude Opus readers: 203 ok, 47 fix, 2
  no MW entry (asaṃmoha, tā). A fresh ruler: 42 yes, 7 own wording, 1 no; 49 changed.
- **Round l** (here meanings, built in from the start): 543 entries, 2,066 places, five fresh proposers and five fresh
  rulers. 166 entries ruled one sense (rulers overturned 18 proposers' one-sense calls); 1,709 here meanings (949 a
  part of the entry's own short meaning, 71 its longer meaning, 527 pronoun forms for case and number, 162 new
  wording); 14 tradition-term places ruled "none" (a single fitting general meaning); 0 places left without one.
  Tradition terms read neutrally (brahman "Brahman", masculine brahman "Brahmā (the creator)", yoga "yoga", ātman
  "self", dharma "law"/"virtue", bhaj "adore", puruṣa "spirit"). The 74 distinct new wordings were read on the page
  images by two readers: 67 ok, 7 reworded from MW; one fix ("law; religion" for dharma at 9:3) was narrowed by the
  coordinator to "law", one of the quoted MW senses, before any draw.
- **Samples**: seeds frozen in `passbar.json`; draws in `draw.json` before judging; one fresh Claude Opus reader each,
  page images only. Sample 1: 0 wrong of 30. Sample 2: 1 wrong (not found) of 30.
- **After the results** (METHOD-CHANGES 1-3): the homographs test found two DCS homograph pairs with one wording each.
  avyakta is a real noun/adjective pair: the noun entry now reads "the unmanifest". gadin is one word at 11:17 and 11:46:
  after the Fable review, 11:17:1 was retagged to VA-SAN1716 (VA-SAN1597 is now used nowhere; ids are never reused).
  The scripts count "shared" by the id number at the freeze.
- **Fable review: GO after fixes** (review round p, coordinator edits on its findings, not re-reviewed): adhibhūta
  "substratum of material objects" (the round j reader's MW wording; "the perishable, material nature" was 8:4's own
  definition); 9:3:1 puruṣāḥ "men" (plural); māyā "illusion" (MW's current sense) at its four chapter 7-12 places,
  the shared entry's "supernatural power" being MW's "earlier language" sense; LICENSES.md says chapters 1-12; the
  shared-entries test now compares with a frozen copy of the site's dictionary (it had been circular after `ship`):
  0 shared entries changed. None of these places or ids was in either sample.

## Honest limits

- **One model family.** Pass B, all rulers, the checkers and the readers are Claude. Pass A (DCS, one annotator) is
  the only independent side.
- **The plant line passed at the bar itself** (18 of 20), and the check is weak on missing members: 1 of the 3
  realised drop plants was caught. Real dropped members may have been missed the same way.
- **Planted errors are easier than real ones.** 18 of 20 shows the checkers were awake, not that they found everything.
- **Sample 1 found 0 wrong of 30**: consistent with a true error rate up to about 10% (95%). It drew tad five times,
  yad and vac twice: the draw is by surface word, as before.
- **Sample 2 found 1 wrong of 30**: consistent with up to about 17% (95%).
- **Round l's one-sense calls** were less often overturned than in chapters 1-6 (18 against 137); one close call
  (akhila "without a gap; complete" at 7:29) is listed in problems.md.
- **Coordinator edits**: the dharma narrowing (before the draws), round o and review round p (after) were made by the
  coordinating helper, not a fresh ruler; all are logged, and none touched a sampled item. The review's fixes were not
  re-reviewed.
- **This helper could not commit**, so git history can't prove the freeze came first; `freeze.sha256` records the
  hashes taken at 2026-12-31T07:53Z, before any tagging.
