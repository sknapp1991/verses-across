# Word links: 1ma in luther1912-ai-deut

The record of how the word links (word numbers) for this book were made and checked. Plan: docs/word-numbers-plan.md.

<!-- wordlinks:bar -->
## The frozen pass bar

Pass bar, frozen 2026-12-30 02:31 UTC, after the alignment packets were written and before any aligner or checker ran. The Greek words' lemmas and numbers are reused from the Spanish links of this book (rvr1909-ai-deut, checked there); the German alignment is new and is checked here to the same bar as the Spanish, lemmas included:

1. Planted-error control: 40 known wrong links of mixed kinds (wrong pair, link moved to the next word, wrong lemma/number, content link dropped, grammar word linked to a content word) are hidden in the copy the full-check reviewers read. They must catch at least 90% (36 of 40). If fewer, the batches with a missed plant are read again by new reviewers, and the shortfall is reported.
2. Full check: every verse is read by a checker that did not align it (Claude Sonnet, fresh), from the Greek and German only. Every finding is ruled yes/no by a Claude Opus ruler; yes rulings are applied.
3. Final sample: 100 verses drawn at random (fixed seed, after the fixes) are read by another fresh reviewer (Claude Opus), whose findings are ruled by a fresh Opus ruler. PASS if at most 2 confirmed wrong links in the 100 verses. FAIL means another full pass over every verse by new checkers, then a new sample (new seed) against this same bar; each round is reported. A second FAIL holds this language: it is not shipped.

A "wrong link" is one of: (a) a German word linked to a Greek word it does not render (wrong pair, including a link
to the neighbouring word); (b) a Greek word's lemma or number that is not the dictionary form of that word in this verse
(wrong lemma); (c) a content word (noun, verb, adjective, adverb, name, number, pronoun) left unlinked on either side when
its counterpart is clearly there (missing link). Not counted as wrong: grammar-word choices the rules allow either way
(whether a German article that only marks case (no Greek article) goes with its noun, whether a German article with no Greek article is linked, whether "es" in "es begab sich" or a separable prefix is grouped with its verb, an untranslated article, καί or particle left unlinked, an auxiliary verb or reflexive word grouped
or not), and readings where a reviewer and the ruler agree the German itself is unclear. Each one counts once however
many words it touches.

The answer key for the plants is kept outside the repository (~/.wordlinks-plants/). This bar is not moved after results are seen. All reviewers are Claude (one model family): their blind spots can line up, and no person has checked these links.
<!-- /wordlinks:bar -->

<!-- wordlinks:made -->
## How the links were made (Dec 30 2026)

- Source: Brenton's Greek Septuagint as on the site (`data/texts/bible/greek/1ma`), 924 verses, 18,378 Greek words.
  Target: our German AI translation (`data/texts/bible/luther1912-ai-deut/1ma`), 21,236 German words.
- The Greek side is not new: every Greek word's lemma and number come from the Spanish links of this book
  (`docs/wordlinks-rvr1909-ai-deut-1ma.md`), where they were made and checked; the German checkers read them again.
- Alignment: 11 batches (about 85 verses each; the last is 1 verse), each by a fresh Claude Opus helper (the French
  aligners were Sonnet and French failed, so the German used a stronger model) working only from the numbered Greek
  words (with their lemmas) and German words of its packet, under the written rules in `scripts/wordlinks/run.mts`
  (ALIGN_PROMPT_REUSE, with the German notes in LANGS and the kinds of fault the French check found). The ingest
  checked every line against the packet: 0 problems. First result: 16,885 Greek words (91.9%) linked; 19,087 German
  words (89.9%) carry a link.
<!-- /wordlinks:made -->

<!-- wordlinks:round1 -->
## Round 1: planted errors, full check, final sample: FAIL

- Plants: 40 wrong links hidden in the checkers' copy (12 swapped pairs, 8 moved to the next word, 10 wrong lemmas,
  6 content links dropped, 4 article/καί linked to a content word); the answer key stayed outside the repo. **Caught:
  39 of 40** (bar: 36); missed: one link moved to the next word (14:5). Planted errors are easier to see than real ones.
- Full check: 12 batches of 77 verses, each read by a fresh Claude Sonnet checker: 32 findings. A script added 38 more
  (`run.mts sweep`: καί linked to a word that is not "und", καί links in crossed order, an "und" left unlinked beside
  an unlinked καί, a negation word left unlinked; German numbers written as one word, "hundertundfünfzig", were left
  out of it as not faults). Two fresh Claude Opus rulers (half each): 24 yes, 46 no (24 + 46 = 70); all 38 script items
  were rejected. 33 changes applied (9 of them a second word a fix touched).
- Final sample (seed `luther1912-ai-deut|1ma|final`): a fresh Opus reviewer wrote 0 clear and 7 borderline cases; a
  fresh Opus ruler confirmed **3 wrong: FAIL** (bar: at most 2): 6:5, a second "ihm" for one αὐτῷ left unlinked; 9:9
  and 9:10, "uns" of "laßt uns" (a Greek first-person plural) not grouped with its verb. All 3 fixed.
<!-- /wordlinks:round1 -->

<!-- wordlinks:sensitivity -->
## Declared before the result: a second reading of the same sample (not part of the bar)

Written 2026-12-30 02:55 UTC, while the round-1 sample's ruling was still running and before its result was
seen. The round-1 sample reviewer wrote down far fewer cases (0 clear, 7 borderline) than the French reviewers did (14
and 34), so reviewer strictness may differ. A second fresh Claude Opus reviewer will read the same 100 verses, told to be
as strict as possible, and a fresh Opus ruler will rule its findings. This does not change the bar or its result; it is
reported here either way, as a measure of how much the result depends on who reads.

(Added later, after a review: when this was written, the first reader's list of findings had already been seen; only
its ruling had not.)

Result: the second reader wrote 0 clear and 8 borderline cases; its ruler confirmed 1 (14:22: "Sohn" in "des Antiochus
Sohn", "des Jason Sohn" left unlinked; fixed). The first reading's ruler had confirmed 3 (6:5, 9:9, 9:10), none of
which the second reader wrote down; the two readers shared 3 of their 15 cases, none of them confirmed. So the two
readings found 4 different wrong links in the same 100 verses, 3 and 1: either count alone is near the bar of 2, and
together they show that one reader sees well under all of what is there. The bar's result stays the first reading's.
<!-- /wordlinks:sensitivity -->

<!-- wordlinks:pass2 -->
## Round 2: a second full pass, then a new sample: PASS

- Every verse read again by 12 new Claude Sonnet checkers (no plants), with the kinds the round-1 sample found named
  in their instructions (`pass2-notes.md`): 52 findings (46 missing links, 3 pairs, 3 lemmas). The script sweep listed
  the same 38 places the round-1 rulers had all rejected, so it was not sent again. Two fresh Opus rulers: 34 yes, 18
  no (34 + 18 = 52, counted from their files; their own summaries said 36 and 16). The 3 lemma findings (the misprints
  at 10:82, 12:40, 12:45) were rejected. 37 changes applied (3 second words), plus the 1 fix from the second reading of
  the round-1 sample (14:22, two Greek words).
- Round 2 sample (seed `luther1912-ai-deut|1ma|final2`; 17 verses overlap round 1's): a fresh Opus reviewer, told to be
  strict about small words, wrote 1 clear (12:45, the known misprint lemma) and 11 borderline cases; a fresh Opus
  ruler rejected all 12. **0 confirmed wrong in 100 verses: PASS** (bar: at most 2).
- How sure that is: rulers differ at the edges. This ruler called these allowed: 8:1 "allen" linked to both ὅσοι and
  the resumptive αὐτοῖς; 11:42 δόξῃ δοξάσω split as "hoch" / "zu Ehren bringen"; 12:36 "hohe Mauer" split as μέγα /
  ὕψος. The French round-2 ruler counted cases of this kind; counted that way, this sample could have had 3 and failed.
  And the second reading of the round-1 sample (above) shows how much one reader misses: two readers of the same 100
  verses confirmed 3 and 1, with no overlap. We report the ruled number, 0, with both caveats. With 100 verses, 0 found
  is consistent with a true rate of up to about 3 per 100; given what one reader misses, the real rate could be higher.
- Final counts: 16,903 Greek words (92.0%) linked; 19,130 German words (90.1%) carry a link; 1,709 numbers (1,225
  Strong's, 264 STEP extended, 220 ours), the same Greek analysis as the Spanish.
- All of this is AI work checked by AI (Claude Sonnet and Opus, one model family). No person has checked these links.

### Totals
- Aligned by 11 Opus helpers. Round 1: plants 39/40; 70 items (32 checkers + 38 script), 24 confirmed and fixed;
  sample 3 wrong in 100: FAIL; fixed. A second reading of that sample: 1 more, fixed. Round 2: 52 findings, 34
  confirmed and fixed; sample 0 wrong in 100: PASS.
- Changes made by checking: 33 + 3 + 2 + 37 = 75 changed Greek-word lines.
- The link file's "check" line is written from `data/wordlinks/luther1912-ai-deut/1ma.check.json` (no answer keys).
<!-- /wordlinks:pass2 -->

<!-- wordlinks:timeline -->
## Timeline (from the files' own times, UTC, December 30)

| UTC | Step |
|---|---|
| 02:31 | alignment packets written; **pass bar frozen** (02:31:31) |
| 02:35 - 02:46 | the 11 aligners' files |
| 02:47 | plants set; script sweep; full-check packets |
| 02:48 - 02:51 | the 12 full-check files |
| 02:53 | rulings; applied; round 1 sample packet |
| 02:55 - 02:56 | round 1 sample: reviewer, ruling (FAIL); the second reading declared at 02:55, before the ruling (02:56:01) |
| 02:56 - 03:05 | round 2: 12 checkers, rulings, applied; the second reading and its ruling (02:57 - 02:58) |
| 03:05 - 03:10 | round 2 sample: packet, reviewer, ruling (PASS) |
<!-- /wordlinks:timeline -->
