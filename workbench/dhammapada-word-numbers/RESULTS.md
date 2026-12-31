# Results: Dhammapada (Pali) word numbers, 2026-12-31

**Now: wired, beta** (`RESULTS.json`: `passed: true`, `readyToShip: true`). The first record FAILED its frozen bar on
both dictionary samples (4 and 3 wrong; kept below as it was). Repair round q fixed the meanings and two new samples
passed 30/30 and 30/30, **but only on pools that left out every word of the failed samples**. Fable's review (NO-GO)
found that four of the seven failed items were still wrong in the data, hidden by those exclusions; an earlier summary
here ("both new samples passed") overclaimed by not saying so. Round r (`rounds/r-fable/ROUND.md`, METHOD-CHANGES 8-10)
fixed them and ended with a common-word sample, failed words included: **28/30, 2 wrong, exactly at the bar**.

## Round r (after Fable's NO-GO)

| Step | What happened |
|---|---|
| Plan | `rounds/r-fable/ROUND.md`, hashed with a timestamp (`ROUND.sha256`) before any round r work; data unwired meanwhile |
| r1 | The four still-wrong items fixed on the page images: `ca` 15:207:10 "but" (short "and; but"), `opunāti` "to expose", `gutta` 19:257:6 "guardian", `saṁvegin` retagged to the PED headword `saṁvega` "religious emotion"; `citta` and `dosa` split into two headwords (`citta#2` "variegated", `dosa#2` "fault"). Strict re-check: 21 yes, 1 fixed, 3 no (the rewordings in `problems.md` 12) |
| Audit | 150 random round-q changes (packets 2-12) re-checked strictly: 5 wrong = 3.3%, above the 3% line, so the other 1,334 were re-checked in full: 23 wrong (1.7%); together 28 of 1,484 (1.9%). Right values applied (METHOD-CHANGES 9-10) |
| r2 | Here meanings rewritten at every place (1,333) of the 119 lemmas whose short meaning keeps several senses, plus 23 places of meanings the audit changed (packet 25); each packet re-checked strictly |
| r4 | A fresh checker confirmed all 7 failed-sample items, and 9:127:0 `Tayojanavatthu` (tayo + jana + vatthu; PED "tayo janā", leaf n312): 8/8 ok |
| Freeze | `rounds/r-fable/FROZEN.sha256` (lexicon, here meanings, tags), 2026-12-31T20:07Z, before the draw |
| Common-word sample | 30 places from the 100 most frequent non-name lemmas (failed lemmas included; earlier sampled places left out), new seed, strict per place, page images only (`rounds/r-fable/s3/`): **28 ok, 2 wrong** (bar: at most 2) |

The 2 wrong (`problems.md` 13, not changed after the sample): 20:284:1 `hi` "indeed" where the reader reads "for" (a
judgment call), and 10:130:9 `karoti` "to do" where `attānaṁ upamaṁ katvā` wants the PED's "to use as".

What this still does not show: 2 of 30 on the commonest words is at the bar, not well under it; the audit's 1.9% error
rate in round q's changes was found and fixed, but round r's own changes were checked only by its strict re-checkers
and this one sample. Every helper is a Claude model; no fluent reader of Pali has checked any of it.

## Round s (after Fable's second review: GO as beta, on conditions)

`rounds/s-fable2/` (METHOD-CHANGES 11). Before any edit the data matched the hashes taken at the common-word draw; a
copy of that snapshot is kept and the test checks that no sampled place changed. A fresh proposer and a fresh strict
re-checker (54 rows: 52 yes, 2 fixed, 0 no) made these changes, no sampled place touched: `yassa` 26:389:12 back to
"who"; `attha#2` "disappearance" at its 3 places; 26:406:3 `atta#2` "taken up"; `karoti` "to do; to make" with a
here meaning at its 46 other places (22 not "to do"); 26:386:4 "gain". The two sample misses ship as sampled
(`problems.md` 13-14). Now 1,869 entries; ids of existing entries unchanged.

## The repair round (q)

| Step | What happened |
|---|---|
| Plan | `rounds/q-repair/ROUND.md`, hashed (`ROUND.sha256`) before any repair work; seeds and exclusions fixed there |
| q1 review | Every non-name entry (1,731) read on the PED page images by 11 Claude reviewers, plus a 12th for the 64 entries the first ones had not seen: meanings cut to one short sense by default, per-place senses and lemma forms set to what the PED gives |
| Changes | 1,593: 1,293 short meanings, 262 here meanings, 25 place retags, 10 joins, 1 whole-word fix (25:367:2 `nāmarūpa`) |
| q2 re-check | Every change ruled on the cited page image by a fresh helper per packet: 1,560 yes, 30 fixed, 3 no (not applied) |
| After | 1,865 lemmas; 114 short meanings keep two senses (with `; `), 12 keep a comma (key terms and two others); 1,709 here meanings shown (was 5,518) |
| q3 freeze | `rounds/q-repair/FROZEN.sha256`: lexicon, here meanings and tags hashed before either draw |
| q4 sample 1 | 30 places, strict, page images only, 25 content words: **30 ok, 0 wrong** (pool 4,819 words: the failed sample's places and every lemma of both failed samples left out) |
| q5 sample 2 | 30 AI-written meanings, page images only: **30 ok, 0 wrong** (pool 1,585 entries, same exclusions) |

Unchanged lines of the bar: coverage 5,510/5,510; agreement 96.19%; plants 20/20; every several-sense and pronoun place
has a here meaning (0 missing).

What the repair's samples do not show:
- The exclusions take the most common words of the first samples (`ca`, `ta`, `ya`, `ima`, `api`, `karoti` ...) out of
  both new pools, so the new samples lean toward rarer words. Common words were reviewed and re-checked in q1/q2 but
  not sampled again.
- The full check with planted errors (round g) ran before the repair; the repair's own changes were checked only by
  the q2 re-check and the new samples.
- A sample reader suggested, outside its scored item, that 9:127:0 `Tayojanavatthu` should be ti + yojana; round r
  confirmed on the PED that the tags (tayo + jana, "three persons") are right (`problems.md` 8).
- Every helper is a Claude model. No fluent reader of Pali has checked any of it.

## First record (FAILED, kept as it was)

**The frozen bar FAILED on both dictionary samples. Nothing was wired into the site then** (`RESULTS.json` then:
`passed: false`, `readyToShip: false`; the site's data files `data/strongs/pli/*` and `data/lexicon/pali-va.json`
were built for a test run and then removed). The record below is kept as it is.

| Check (`passbar.json`) | Bar | Result | |
|---|---|---|---|
| Coverage | 100%, no skips | 5,510 / 5,510 words (7,731 components, 1,869 lemmas) | pass |
| Pass A (Opus) vs pass B (Sonnet), same lemma | ≥ 85% | **96.19%** (7,454 / 7,749); strict id figure 96.79%; whole words 95.34%; lowest chapters 2 and 7, 90.7% | pass |
| Planted errors caught by the full check | ≥ 18 / 20 | **20 / 20** (lemma 6/6, meaning 5/5, drop 5/5, swap 4/4; all 5 drops realised as real drops, 2 moved to the nearest multi-component word as frozen) | pass |
| Every several-sense and pronoun place has a here meaning | all | 5,518 places, 0 missing | pass |
| Sample 1: 30 places, strict, PED page images (≥ 20 content words) | ≤ 2 wrong | **26 ok, 3 wrong, 1 not found = 4 wrong** | **FAIL** |
| Sample 2: 30 AI-written short meanings, PED page images | ≤ 2 wrong | **27 ok, 3 wrong = 3 wrong** | **FAIL** |

All 60 items were judged on the page images of archive.org item `palitextsocietys00pali` (results cite part, page
and leaf). Both readers were Claude (Opus), fresh, and saw no earlier round.

## What the samples found

Sample 1 (`rounds/j-sample-1/results.tsv`):
- 15:207:10 `ca` shown as "and"; here it contrasts the fool with the wise: "but" (PED 2b). A per-place call.
- 4:45:7 `dhammapada`: the here meaning "verse of Dhamma" holds, but the general meaning's second part "Dhamma
  path" is not a PED sense.
- 6:87:4 `sukka`: the here meaning "bright, white" has a part ("white", the colour) that is not the sense here; the
  PED cites Dh 87 under "bright, pure, good".
- 10:144:5 `saṁvegin`: not found as a headword or under `saṁvega` on the page where it would stand (counts as
  wrong). The word is real in the text; our lemma form is not in the PED.

Sample 2 (`rounds/k-sample-2/results.tsv`):
- `opunāti`: the PED cites Dh 252 under the figurative "lay bare, expose"; our here meaning there is "winnow".
- `gutta`: the PED reads Dh 257 (`dhammassa gutto`) as the agent noun "guardian"; we show "guarded" there.
- `piheti`: the PED cites Dh 94 under "to envy" (with the genitive); we show "to long for" there.

## What it says about the data

- The tagging itself held up: no sample item was wrong for its lemma, except the lemma form `saṁvegin`.
- The errors are in the **meanings**: a general meaning with one part that is not a dictionary sense ("Dhamma path"),
  a here meaning with one part too many ("bright, white"), and four per-place senses where the PED's reading of the
  verse differs from ours (ca, opunāti, gutta, piheti). Several of these are close calls a fluent reader might accept;
  under the frozen strict rule they count.
- The meaning style is the weak point: many short meanings join synonyms with ", " (5,518 places needed a here
  meaning because of it), and every extra part is one more thing that can be wrong.

## What a repair round would be (not run; `passbar.json` afterAFail)

1. Re-read every short meaning against the PED page images, part by part (or cut each to its first, plain sense
   and rely on here meanings), and re-rule the here meanings of the words whose PED entry splits senses by
   construction (ca, piheti with gen./acc., gutta pp./agent, figurative verbs).
2. Rule lemma forms not in the PED (`saṁvegin` -> `saṁvega` + the -in suffix, or keep and note).
3. Then two NEW samples with new seeds, recorded in `METHOD-CHANGES.md` and `draw.json` before judging, of items
   not drawn before. This failed result stays in the record.

## Other numbers

- Rulings: 213 words where the passes' ids differed (A 129, B 82, C 2).
- Look-alikes (round e): 90 groups, 3 joins. Full check: 53 real findings + 1 added (METHOD-CHANGES 3), 51 yes
  (38 tag fixes, 2 meaning fixes, 18 here fixes). Round i: 166 groups (88 A, 74 B and 4 C, as listed in
  `rounds/i-homographs/ruled.tsv`), 3 joins, 12 place retags to 4 homograph entries
  (`sa#2`, `vata#2`, `sata#2`, `gaha#2`), 6 meaning fixes.
- Method changes after the freeze: `METHOD-CHANGES.md` 1-5 (all before the samples; none moves the bar).
  Problems: `problems.md`.
- Both passes and every checker are Claude models (one family): agreement and the planted-error score show the
  checkers can catch errors, not that the data is right. No fluent reader of Pali has checked any of it.
