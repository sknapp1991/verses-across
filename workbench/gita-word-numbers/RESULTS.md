# Results: Bhagavad Gita chapter 2 word numbers (2026-12-30)

**Passed its frozen bar on every line. The first strict check of the AI-written short meanings (round i) FAILED (4 wrong
in 30, bar at most 2); after a full re-check of all 220 against the scan (round j), a new sample (round k) PASSED, at
the ceiling: 2 of 30 counted wrong. Ready to ship as a beta, behind the numbers switch only. No fluent reader of
Sanskrit has checked any of it.** Numbers: `RESULTS.json`.

| Check (bar from `passbar.json`) | Bar | Result |
|---|---|---|
| Every word has a number or an allowed skip | 100%, skips at most 3% | 680 of 680 words have ids; 0 skipped |
| Pass A (DCS) and pass B (Claude, blind) give the same lemma | at least 85% of components | **90.3%** (977 of 1,082); 90.2% before DCS's two broken letters were read right (METHOD-CHANGES 1). Whole words with identical analyses: 86.0% (576 of 670; 575 before the fix). 10 words left out because our text differs from DCS (step 0) |
| Planted errors caught by the full check | at least 18 of 20 | **20 of 20** |
| Monier-Williams 1899 sample, 30 words | at most 2 wrong | **0 wrong** of 30, all 30 seen on the scan with page and column (scored before round h; see limits) |

## What each round did

- **Step 0** (`step0/`): 145 DCS sentences against our 72 verses. 24 places cut into words differently (same
  letters: avagraha and spacing), and 7 real differences (`step0/variants.tsv`): three likely typing errors in our
  text (3:8 उत्तिष्ट for उत्तिष्ठ, 41:0 व्ययसाय for व्यवसाय, 64:0 a stray anusvara on तु), three readings (klaivya / klaibya,
  bhaikṣya / bhaikṣa, jijīviṣāma / jijīviṣāmas), and the first half of 2:21, which has no DCS sentence.
- **Pass A** (`rounds/a-dcs/`): 1,095 DCS tokens mapped onto our 680 words by a sound alignment that allows for sandhi.
- **Pass B** (`rounds/b-claude/`): Claude Opus, from our Devanagari only (prompt and packet kept). It flagged the same
  three typing errors on its own.
- **Compare and rule** (`rounds/c-compare/`, `rounds/d-rulings/`): 101 words differed; a fresh Claude Opus ruler kept
  DCS in 86, pass B in 13, and wrote its own in 2 (the 2:21 words DCS lacks). Most differences were conventions
  (tasmāt / tad, ka / kim, negated words whole or split), not errors.
- **Full check** (`rounds/e-check/`): a fresh Claude Sonnet read all 680 words with 20 planted errors hidden (key
  hashed before tagging: `plants/key.sha256`; key and what each plant became: `plants/key.json`,
  `plants/realised.json`). It caught all 20 and made 28 real findings.
- **Check rulings** (`rounds/f-check-rulings/`): a fresh Claude Opus ruled 26 yes, 2 no. 2 changed members (67:3 and
  67:4: the preverb anu belongs with विधीयते, anuvidhā "follow"), 18 lemmas got a rewritten short meaning, because
  DCS's first dictionary meaning was not the main sense (muni "impulse; eagerness (?)" -> "sage; ascetic",
  dhanaṃjaya "fire" -> "name of Arjuna", raṇa "delight" -> "battle"). Those 18 entries (first counted as 19: the
  fixes were applied by spelling, so a homograph, yat at 6:4, was changed by mistake; fixed by id after the Fable
  review, METHOD-CHANGES 5) are labelled on the card as having a short meaning written by AI.
- **Monier-Williams sample** (`rounds/g-mw-sample/`): 30 words drawn with the frozen seed after the fixes, checked on
  the 1899 scan by a fresh Claude Opus (page images read; Cologne's digital MW used only to find 7 page numbers).

- **Round h, after the Fable review** (`rounds/h-gloss-pass/`): the review found many more short meanings that were
  DCS's first senses, not the Gita's (adhikāra "topic; paragraph", yoga "the act of yoking", rāga "colouring or
  dyeing", nandana "a frog"). A fresh Claude Opus proposer read all 470 entries (keep 267, new short meaning 201,
  drop items 3); a fresh Claude Opus ruler ruled every change (yes 195, no 1, own wording 7, added 2). 203 short meanings
  were rewritten and 1 longer-meaning item dropped. Now 250 entries are DCS's own wording, 218 have a short meaning
  written by AI over a DCS lemma and longer meaning, 3 are AI only. Examples: adhikāra "right; authority", yoga "yoga;
  discipline", rāga "passion; attachment", bhagavant "blessed one; lord".

- **Round i, a second Monier-Williams sample of the AI-written meanings** (`rounds/i-mw-sample-2/`): seed and draw
  recorded in `draw.json` before judging; 30 entries drawn from the 220 whose short meaning was written by AI;
  judged by a fresh Claude Opus on the 1899 page images (all 30 seen on the scan, page and column cited), counting a
  meaning right only if Monier-Williams supports the sense the Gita uses. **26 ok, 4 wrong: FAIL** (bar: at most 2).
  Wrong: śrī (in śrībhagavān it is the honorific "holy", not "glory; splendour"); bhāṣā ("speech" is not the sense at
  2:54); avyavasāyin (MW glosses this very verse "inactive, negligent", not "irresolute"); nirveda (MW has no
  "weariness"; the reader's least sure call). Two ok calls were judgment calls (vipratipad "distracted", prasāda
  "clarity"). At this rate roughly 1 in 8 of the 220 AI-written meanings may be wrong or partly wrong (a rough
  figure: 4 of 30 is between about 4% and 31%).

- **Round j, the AI-written meanings re-checked against the scan** (`rounds/j-ai-gloss-recheck/`): the 4 round-i
  misses fixed from the MW wording quoted there (śrī "holy (honorific prefix)", bhāṣā "description; mark",
  avyavasāyin "inactive; negligent", nirveda "indifference; disregard"). Then three fresh Claude Opus readers checked
  all 220 AI-written meanings on the 1899 page images under the strict rule (217 seen on the image, 3 on the page's
  OCR text only), page and column cited: 190 ok, 29 needed new wording, 1 had no fitting MW entry. A fresh Claude Opus
  ruler ruled every change from the quoted MW words (it did not open the scans): 24 yes, 6 reworded, 0 no; 30 meanings
  changed.
- **Round k, a third sample** (`rounds/k-mw-sample-3/`): new seed, recorded with the draw in `draw.json` before
  judging; 30 AI-written meanings not drawn in round i (pool 190); a fresh Claude Opus reader on the page images, the
  strict rule. **28 ok, 1 wrong, 1 not found: PASS at the ceiling** (bar: at most 2, a not-found counts as wrong).
  The two: ṛch (VA-SAN0470), whose meaning "attain; reach" fits 2:72 but which MW files under 4. ṛ (ṛcchati), so the
  lemma is the problem, not the meaning; abhāvayat (VA-SAN0442), which MW does not list. Three ok calls were close
  (tatas "than that", nandana "son", praṇaś "perish"). Both misses are left as they are and listed below; changing
  them now would be unsampled.

## Round l and round m (2026-12-31, METHOD-CHANGES 13)

The batch for chapters 1 and 3-6 failed a strict per-place word sample (7 of 30), and two of its misses (api "even;
also", vac "say; call") were chapter 2's own meanings. So chapter 2 was put to the same rule:
- **Round l** (`rounds/l-here-senses/`, one round for chapters 1-6): every entry whose short meaning has several
  senses got a short "here" meaning at each place: 362 in chapter 2, 1,511 in chapters 1-6. The card shows "here: …"
  first (labelled "chosen by AI for this verse") and the general short meaning under it. Chapter 2's general
  meanings are unchanged by it (16 shared entries now carry the batch's wording, since the batch shipped).
- **Round m** (`rounds/m-mw-sample-4/`): seed `gita2-mw-words-strict-2026-12-31` (frozen in METHOD-CHANGES 13 before
  the draw), 30 words of chapter 2 never drawn before, strict per-place rule, page images only. **29 ok, 1 wrong: pass**
  (bar: at most 2). The miss: ghātay "kill" at 2:21, where the causative "cause to be slain" is set against hanti.
  Had it failed, readyToShip would have become false.
- **Round m was thinner than "1 wrong" (the Fable review).** Close calls the reader passed: item 14 tad at 2:1 (तं
  "him") and item 23 tad at 2:19 (तौ "those two"), both shown as "he, she, it"; item 21 dharma at 2:7, whose general
  meaning "right way" is not MW's wording. Counted strictly that is 3 or 4 wrong, over the bar. Also disclosed: api was
  one of the failed items given to round l's rulers as calibration, and api is item 22 (2:40:4, ok); without it round m
  is 1 wrong of 29. So round n followed (METHOD-CHANGES 14).
- **Round n** (frozen first, METHOD-CHANGES 14): fixes in `rounds/n-fixes/` (two fresh proposers, two fresh rulers):
  every pronoun place of chapters 1-6 got a here meaning for its form and number (तं "him", तौ "those two", मम "my"),
  loaded words got neutral wording (brahman at 3:15 "Brahman", bhaj at 4:11 "favour"), dharma's general meaning is now
  MW's "duty; law; custom", and api at 2:16 "both", 4:6 "even": 759 places ruled (756 yes, 3 reworded), 634 here
  meanings set. Then a new sample (`rounds/n-mw-sample-5/`, seed `gita2-mw-words-round-n-2026-12-31`, 30 words never
  drawn, strict per place, pronoun case or number mismatch counted wrong, page images only): **28 ok, 2 wrong: PASS at
  the ceiling** (bar: at most 2). Wrong: kaścit "any" at 2:29 (MW gives the pronoun "any one"); mātrā's general meaning
  "matter; sense element" ("sense element" is not an MW sense; MW "an element (5 in number)", "matter"). Both are left
  as they are and listed (a change now would be unsampled). 2 of 30 is consistent with a true rate up to about 22%.

## Honest limits

- **Passing at the ceiling is a narrow pass.** 2 of 30 is consistent with a true error rate anywhere from under 1% to
  about 22% (95%). Known open items: the lemma of 2:72's ṛcchati (DCS says ṛch, MW says ṛ) and abhāvayat at 2:66.

- **The Monier-Williams sample is partly circular, and predates round h.** DCS's meanings are largely
  Monier-Williams's own wording (the DCS readme does not name its source), so finding them in Monier-Williams shows
  they are real senses, not that they are the Gita's sense. The sample was scored before round h; 12 of its 30 items
  have since had their short meaning rewritten by AI, and round h's 203 new short meanings have not been sampled
  against a printed dictionary. A fresh sample (new seed) should be drawn before the beta label is relaxed.

- **One model family.** Pass B, both rulers, the checker and the sample reader are all Claude. Pass A is a human
  annotation (DCS, one annotator), which is the only independent side.
- **Planted errors are easier than real ones.** 20 of 20 shows the checker was awake, not that it found everything.
  With 20 plants, the true catch rate could be as low as about 86%.
- **The sample's bar counts a meaning as right when it is one MW gives**, even if not the one this verse uses. The
  sample reader noted four such items (bhārata, sāmarthya, sattva, hāni); round h has since rewritten all four. Short
  meanings remain the weakest part of the data: 221 are now written by AI and checked only by another AI.
- **Easy items.** 4 of the 30 sample items are न (na) and 2 are bhagavant.
- **The lemma bhagavant** is DCS's stem spelling; MW's headword is bhagavat.
- **Ids given and not used.** 471 ids, 470 in use; VA-SAN0445 (anu) is kept unused, because ids are never reused.
- **The three likely typing errors in our Devanagari are not corrected here.** That needs a check against a scan of the
  1922 print. If the text changes, `scripts/test-gita-words.mts` fails until the tags are redone.
- **This helper could not commit.** So git history can't prove that the freeze came first; `freeze.sha256` records
  the hashes taken at 20:16:39Z, before any tagging.
