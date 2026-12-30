# Word links: 1ma in diodati-ai-deut

The record of how the word links (word numbers) for this book were made and checked. Plan: docs/word-numbers-plan.md.

<!-- wordlinks:bar -->
## The frozen pass bar

Pass bar, frozen 2026-12-30 03:10 UTC, after the alignment packets were written and before any aligner or checker ran. The Greek words' lemmas and numbers are reused from the Spanish links of this book (rvr1909-ai-deut, checked there); the Italian alignment is new and is checked here to the same bar as the Spanish, lemmas included:

1. Planted-error control: 40 known wrong links of mixed kinds (wrong pair, link moved to the next word, wrong lemma/number, content link dropped, grammar word linked to a content word) are hidden in the copy the full-check reviewers read. They must catch at least 90% (36 of 40). If fewer, the batches with a missed plant are read again by new reviewers, and the shortfall is reported.
2. Full check: every verse is read by a checker that did not align it (Claude Sonnet, fresh), from the Greek and Italian only. Every finding is ruled yes/no by a Claude Opus ruler; yes rulings are applied.
3. Final sample: 100 verses drawn at random (fixed seed, after the fixes) are read by another fresh reviewer (Claude Opus), whose findings are ruled by a fresh Opus ruler. PASS if at most 2 confirmed wrong links in the 100 verses. FAIL means another full pass over every verse by new checkers, then a new sample (new seed) against this same bar; each round is reported. A second FAIL holds this language: it is not shipped.

A "wrong link" is one of: (a) a Italian word linked to a Greek word it does not render (wrong pair, including a link
to the neighbouring word); (b) a Greek word's lemma or number that is not the dictionary form of that word in this verse
(wrong lemma); (c) a content word (noun, verb, adjective, adverb, name, number, pronoun) left unlinked on either side when
its counterpart is clearly there (missing link). Not counted as wrong: grammar-word choices the rules allow either way
(whether "di" / "a" (or an articulated preposition: del, al, nel, de') goes with a genitive or dative noun or its article, whether an Italian article with no Greek article is linked, an untranslated article, καί or particle left unlinked, an auxiliary verb or reflexive word grouped
or not), and readings where a reviewer and the ruler agree the Italian itself is unclear. Each one counts once however
many words it touches.

The answer key for the plants is kept outside the repository (~/.wordlinks-plants/). This bar is not moved after results are seen. All reviewers are Claude (one model family): their blind spots can line up, and no person has checked these links.
<!-- /wordlinks:bar -->

<!-- wordlinks:made -->
## How the links were made (Dec 30 2026)

- Source: Brenton's Greek Septuagint as on the site (`data/texts/bible/greek/1ma`), 924 verses, 18,378 Greek words.
  Target: our Italian AI translation (`data/texts/bible/diodati-ai-deut/1ma`), 21,621 Italian words.
- The Greek side is not new: every Greek word's lemma and number come from the Spanish links of this book
  (`docs/wordlinks-rvr1909-ai-deut-1ma.md`), where they were made and checked; the Italian checkers read them again.
- Alignment: 11 batches (about 85 verses each; the last is 1 verse), each by a fresh Claude Opus helper working only
  from the numbered Greek words (with their lemmas) and Italian words of its packet, under the written rules in
  `scripts/wordlinks/run.mts` (ALIGN_PROMPT_REUSE, with the Italian notes in LANGS and the kinds of fault the French
  and German checks found). The ingest checked every line against the packet: 0 problems. First result: 17,575 Greek
  words (95.6%) linked.
<!-- /wordlinks:made -->

<!-- wordlinks:round1 -->
## Round 1: planted errors, full check, final sample: PASS

- Plants: 40 wrong links hidden in the checkers' copy (12 swapped pairs, 8 moved to the next word, 10 wrong lemmas,
  6 content links dropped, 4 article/καί linked to a content word); the answer key stayed outside the repo. **Caught:
  39 of 40** (bar: 36); missed: one link moved to the next word (6:59). Planted errors are easier to see than real ones.
- Full check: 12 batches of 77 verses, each read by a fresh Claude Sonnet checker: 12 findings. The script sweep
  (`run.mts sweep`) added 16 places (its Italian list of words for "and" was widened before the checkers started, to
  "nè", "or", "ora", "o", "od", "altresì", which Diodati uses for καί). One fresh Claude Opus ruler: 9 yes, 19 no
  (9 + 19 = 28); all 16 script items and 3 checker findings (the misprint lemmas at 12:40 and 12:45, and 12:9) were
  rejected. 9 changes applied.
- Final sample (seed `diodati-ai-deut|1ma|final`): a fresh Opus reviewer, told to be strict about small words, wrote 1
  clear (12:45, the known misprint lemma) and 11 borderline cases; a fresh Opus ruler rejected all 12. **0 confirmed
  wrong in 100 verses: PASS** (bar: at most 2), on the first round.
- How sure that is: rulers differ at the edges. This ruler called these allowed: "figliuolo" (son) linked to the Greek
  article of "ὁ τοῦ Σελεύκου" ("the [son] of Seleucus") in 7:1, 10:1, 13:11; "sopra" linked to a genitive after "reign"
  (1:16, 12:39); "con le trombe" and "la notte" as part of the verbs σαλπίζω and κοιμάομαι (4:13, 16:4). A stricter
  ruler could count some of these. With 100 verses, 0 found is consistent with a true rate of up to about 3 per 100.
- All of this is AI work checked by AI (Claude Sonnet and Opus, one model family). No person has checked these links.
<!-- /wordlinks:round1 -->

<!-- wordlinks:sensitivity -->
## Declared before the result: a second reading of each sample (not part of the bar)

Written 2026-12-30 03:32 UTC, before any reviewer had read the round-1 sample. As for the German, a second fresh Claude Opus
reviewer reads the same 100 verses as the bar's reviewer, and a fresh Opus ruler rules its findings. This does not change
the bar or its result; it is reported either way, as a measure of how much the result depends on who reads.
<!-- /wordlinks:sensitivity -->

<!-- wordlinks:sensitivity-result -->
## The second reading's result

The second reader wrote 1 clear (the same 12:45 lemma) and 7 borderline cases; 5 of the two readers' places were the
same. Its fresh ruler rejected all 8: 0 confirmed. Both readings of this sample confirmed 0. (For the German, the two
readings of one sample confirmed 3 and 1, with no overlap; here they agree.)
<!-- /wordlinks:sensitivity-result -->

### Totals
- Aligned by 11 Opus helpers. Round 1: plants 39/40; 28 items (12 checkers + 16 script), 9 confirmed and fixed;
  sample 0 wrong in 100: PASS; a second reading of the same sample: 0.
- Final counts: 17,576 Greek words (95.6%) linked; 20,251 Italian words (93.7%) carry a link; 1,709 numbers (1,225
  Strong's, 264 STEP extended, 220 ours), the same Greek analysis as the Spanish.
- The link file's "check" line is written from `data/wordlinks/diodati-ai-deut/1ma.check.json` (no answer keys).

<!-- wordlinks:timeline -->
## Timeline (from the files' own times, UTC, December 30)

| UTC | Step |
|---|---|
| 03:10 | alignment packets written; **pass bar frozen** (03:10:49) |
| 03:13 - 03:25 | the 11 aligners' files |
| 03:25 - 03:26 | plants set; full-check packets; script sweep (its word list widened, then rerun) |
| 03:27 - 03:31 | the 12 full-check files |
| 03:32 | ruling; applied; sample packet; second reading declared (before either reader started) |
| 03:34 - 03:35 | the two readings and their rulings (PASS; second reading 0) |
<!-- /wordlinks:timeline -->
