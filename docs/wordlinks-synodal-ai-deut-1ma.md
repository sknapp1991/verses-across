# Word links: 1ma in synodal-ai-deut

The record of how the word links (word numbers) for this book were made and checked. Plan: docs/word-numbers-plan.md.

**Status: held** (Dec 30). Round 1 passed, but a check added after it, on a new sample with a stricter reader, found
4 wrong links in 100 verses (see "The added check's result"). Not shown on the site and not in the data release.

<!-- wordlinks:bar -->
## The frozen pass bar

Pass bar, frozen 2026-12-30 03:35 UTC, after the alignment packets were written and before any aligner or checker ran. The Greek words' lemmas and numbers are reused from the Spanish links of this book (rvr1909-ai-deut, checked there); the Russian alignment is new and is checked here to the same bar as the Spanish, lemmas included:

1. Planted-error control: 40 known wrong links of mixed kinds (wrong pair, link moved to the next word, wrong lemma/number, content link dropped, grammar word linked to a content word) are hidden in the copy the full-check reviewers read. They must catch at least 90% (36 of 40). If fewer, the batches with a missed plant are read again by new reviewers, and the shortfall is reported.
2. Full check: every verse is read by a checker that did not align it (Claude Sonnet, fresh), from the Greek and Russian only. Every finding is ruled yes/no by a Claude Opus ruler; yes rulings are applied.
3. Final sample: 100 verses drawn at random (fixed seed, after the fixes) are read by another fresh reviewer (Claude Opus), whose findings are ruled by a fresh Opus ruler. PASS if at most 2 confirmed wrong links in the 100 verses. FAIL means another full pass over every verse by new checkers, then a new sample (new seed) against this same bar; each round is reported. A second FAIL holds this language: it is not shipped.

A "wrong link" is one of: (a) a Russian word linked to a Greek word it does not render (wrong pair, including a link
to the neighbouring word); (b) a Greek word's lemma or number that is not the dictionary form of that word in this verse
(wrong lemma); (c) a content word (noun, verb, adjective, adverb, name, number, pronoun) left unlinked on either side when
its counterpart is clearly there (missing link). Not counted as wrong: grammar-word choices the rules allow either way
(whether an untranslated Greek article is left unlinked, whether "был" / "было" is grouped with its verb, an untranslated article, καί or particle left unlinked, an auxiliary verb or reflexive word grouped
or not), and readings where a reviewer and the ruler agree the Russian itself is unclear. Each one counts once however
many words it touches.

The answer key for the plants is kept outside the repository (~/.wordlinks-plants/). This bar is not moved after results are seen. All reviewers are Claude (one model family): their blind spots can line up, and no person has checked these links.
<!-- /wordlinks:bar -->

<!-- wordlinks:sensitivity -->
## Declared before the result: a second reading of each sample (not part of the bar)

Written 2026-12-30 03:53 UTC, before any reviewer had read the round-1 sample. As for the German and Italian, a second
fresh Claude Opus reviewer reads the same 100 verses as the bar's reviewer, and a fresh Opus ruler rules its findings.
This does not change the bar or its result; it is reported either way, as a measure of how much the result depends on
who reads.
<!-- /wordlinks:sensitivity -->

<!-- wordlinks:made -->
## How the links were made (Dec 30 2026)

- Source: Brenton's Greek Septuagint as on the site (`data/texts/bible/greek/1ma`), 924 verses, 18,378 Greek words.
  Target: our Russian AI translation (`data/texts/bible/synodal-ai-deut/1ma`), 17,206 Russian words.
- The Greek side is not new: every Greek word's lemma and number come from the Spanish links of this book
  (`docs/wordlinks-rvr1909-ai-deut-1ma.md`), where they were made and checked; the Russian checkers read them again.
- Alignment: 11 batches (about 85 verses each; the last is 1 verse), each by a fresh Claude Opus helper working only
  from the numbered Greek words (with their lemmas) and Russian words of its packet, under the written rules in
  `scripts/wordlinks/run.mts` (ALIGN_PROMPT_REUSE, with the Russian notes in LANGS and the kinds of fault the French
  and German checks found). The ingest checked every line against the packet: 0 problems. First result: 84.5% of the
  Greek words linked and 96.2% of the Russian words carry a link. The Greek figure is lower than for the other
  languages because Russian has no articles: 2,549 of the 2,846 Greek words left unlinked are the article ὁ.
<!-- /wordlinks:made -->

<!-- wordlinks:round1 -->
## Round 1: planted errors, full check, final sample: PASS (then an added check failed: see below)

- Plants: 40 wrong links hidden in the checkers' copy (12 swapped pairs, 8 moved to the next word, 10 wrong lemmas,
  6 content links dropped, 4 article/καί linked to a content word); the answer key stayed outside the repo. **Caught:
  40 of 40** (bar: 36). Planted errors are easier to see than real ones.
- Full check: 12 batches of 77 verses, each read by a fresh Claude Sonnet checker: 20 findings. The script sweep
  (`run.mts sweep`) added 7 places. One fresh Claude Opus ruler: 9 yes, 18 no (9 + 18 = 27); all 7 script items were
  rejected (καί rendered as "то" or "или", a crossed order that follows the Russian word order, a "не" Russian adds
  after "доколе"), and so were four findings about a preposition the Russian verb needs ("с", "против", "над", kept
  with the verb as elsewhere in this book) and the misprint and headword lemmas already ruled for the Spanish (8:22,
  10:82, 11:24, 11:31, 11:37, 12:45, 15:16). The 9 yes rulings changed 11 Greek-word lines; no lemma changed.
- Final sample (seed `synodal-ai-deut|1ma|final`): a fresh Opus reviewer read the 100 verses and wrote no findings,
  in about a minute (launched about 03:53:20 UTC, file written 03:54:16), and unlike the Italian readers it was not
  told to write down borderline cases.
  **0 confirmed wrong in 100 verses: PASS** (bar: at most 2), on the first round. With no findings there was nothing
  to rule.
- How sure that is: the reviewer named, outside its findings file, three places it judged allowed and chose not to
  report: "удобное" left unlinked beside "время" for καιρόν in 15:34 (a stricter reader could call that a missing
  link: one, still within the bar); the lemmas ἀντίγραφος (12:19) and ξένιος (11:24); and "с" grouped with the verb in
  4:18 but with the pronoun in 4:28. With 100 verses, 0 found is consistent with a true rate of up to about 3 per 100,
  and the German showed that one reader sees well under all of what is there.
- All of this is AI work checked by AI (Claude Sonnet and Opus, one model family). No person has checked these links.
<!-- /wordlinks:round1 -->

<!-- wordlinks:sensitivity-result -->
## The second reading's result

The second reader also wrote no findings, also in about a minute (file written 03:54:25): 0 confirmed. Outside its file it named three places it judged allowed:
"мы" grouped with Ἑστάκαμεν in 11:34 (other added subject pronouns are left unlinked), "ни" linked to οὐχ rather than
παντός in 10:35, and ἐκ left unlinked beside "в" in 11:41 (prepositions are not content words under the bar). None of
its places is one of the first reader's. Both readings of this sample confirmed 0.
<!-- /wordlinks:sensitivity-result -->

<!-- wordlinks:added-check -->
## Added check, declared before it ran: a strict re-read of a new sample

Written 2026-12-30 04:00 UTC, after the PASS above and before this reader started. Both readers of the round-1 sample
finished in about a minute and wrote no findings, while every other language's sample readers wrote 7 to 34 lines.
Their instructions also differed from the Italian readers': the Italian readers were told to check small words too
and to write down every borderline case for the ruler; these two were not. So, on a review's advice, a fresh Claude
Opus reader with the Italian-style strict instructions reads a NEW random 100 verses (seed
`synodal-ai-deut|1ma|final-strict`; 11 of them are also in the round-1 sample), and a fresh Opus ruler rules what it
writes. This is added to the round-1 result, not put in its place. If more than 2 wrong links are confirmed, the
Russian is held, as the French was.
<!-- /wordlinks:added-check -->

<!-- wordlinks:added-check-result -->
## The added check's result: FAIL, so the Russian is held

- The reader started about 04:01:05 UTC and wrote its file at 04:02:46 (about 1 minute 45 seconds for 100 verses; the
  two round-1 readers took about a minute each). It wrote 0 clear findings and 18 borderline cases.
- A fresh Opus ruler (file written 04:04:07) ruled 4 of the 18 wrong and 14 allowed (4 + 14 = 18):
  9:49 ("бывших", a participle added for sense, linked to παρά); 13:5 (εἰμι left unlinked, though "я" is its only
  trace in Russian, as 12:7 links ἐστέ to "вы"); 14:26 (the Russian swaps noun and pronoun, "от Израиля врагов его",
  and the links did not follow); 14:47 (εἶναι left unlinked beside "быть"). **4 confirmed wrong in 100 verses: more
  than 2, so, as declared above, the Russian is held**: not shown on the site and not in our data release. The 4 were
  fixed in the held file all the same (5 Greek-word lines), for any later attempt.
- What this says: the round-1 PASS was not reliable. Its two readers were fast and were not told to write down
  borderline cases; a stricter reader of a different 100 verses found cases a ruler counted. Some of the 4 sit at the
  edge (whether a Russian subject pronoun stands for a dropped "to be"), and the round-1 ruler had allowed similar
  groupings, so rulers differ here too. We hold on the result as declared rather than argue the edges after it.
- The link file is kept outside the repository (`.cache-translate/wordlinks/held/synodal-ai-deut/1ma.json`, not
  committed); `data/wordlinks/synodal-ai-deut/1ma.check.json` keeps the results.
<!-- /wordlinks:added-check-result -->

### Totals
- Aligned by 11 Opus helpers. Round 1: plants 40/40; 27 items (20 checkers + 7 script), 9 confirmed and fixed;
  sample 0 wrong in 100: PASS; a second reading of the same sample: 0. Added check (a new sample, a strict reader):
  4 wrong in 100: FAIL. **Held.**
- Counts before the added check's fixes: 15,532 Greek words (84.5%) linked; 16,546 Russian words (96.2%) carry a
  link; 1,709 numbers (1,225 Strong's, 264 STEP extended, 220 ours), the same Greek analysis as the Spanish.
- The link file's "check" line is written from `data/wordlinks/synodal-ai-deut/1ma.check.json` (no answer keys).

<!-- wordlinks:timeline -->
## Timeline (from the files' own times, UTC, December 30)

| UTC | Step |
|---|---|
| 03:35 | alignment packets written; **pass bar frozen** (03:35:44) |
| 03:38 - 03:45 | the 11 aligners' files |
| 03:46 | ingest; plants set; script sweep; full-check packets |
| 03:46 - 03:50 | the 12 full-check files |
| 03:52 - 03:53 | ruling; applied; sample packet; second reading declared (before either reader started) |
| 03:54 | the two readings (no findings in either); PASS |
| 04:00 - 04:01 | after a review: a new sample drawn; the added check declared; its reader started (about 04:01:05) |
| 04:02 - 04:04 | the reader's file (04:02:46, 18 borderline); the ruling (04:04:07, 4 wrong): FAIL, **held** |
<!-- /wordlinks:timeline -->
