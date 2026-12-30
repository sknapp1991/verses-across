# Word links: 1ma in lsg1910-ai-deut

The record of how the word links (word numbers) for this book were made and checked. Plan: docs/word-numbers-plan.md.

<!-- wordlinks:bar -->
## The frozen pass bar

Pass bar, frozen 2026-12-30 01:52 UTC, after the alignment packets were written and before any aligner or checker ran. The Greek words' lemmas and numbers are reused from the Spanish links of this book (rvr1909-ai-deut, checked there); the French alignment is new and is checked here to the same bar as the Spanish, lemmas included:

1. Planted-error control: 40 known wrong links of mixed kinds (wrong pair, link moved to the next word, wrong lemma/number, content link dropped, grammar word linked to a content word) are hidden in the copy the full-check reviewers read. They must catch at least 90% (36 of 40). If fewer, the batches with a missed plant are read again by new reviewers, and the shortfall is reported.
2. Full check: every verse is read by a checker that did not align it (Claude Sonnet, fresh), from the Greek and French only. Every finding is ruled yes/no by a Claude Opus ruler; yes rulings are applied.
3. Final sample: 100 verses drawn at random (fixed seed, after the fixes) are read by another fresh reviewer (Claude Opus), whose findings are ruled by a fresh Opus ruler. PASS if at most 2 confirmed wrong links in the 100 verses. FAIL means another full pass over every verse by new checkers, then a new sample (new seed) against this same bar; each round is reported. A second FAIL holds this language: it is not shipped.

A "wrong link" is one of: (a) a French word linked to a Greek word it does not render (wrong pair, including a link
to the neighbouring word); (b) a Greek word's lemma or number that is not the dictionary form of that word in this verse
(wrong lemma); (c) a content word (noun, verb, adjective, adverb, name, number, pronoun) left unlinked on either side when
its counterpart is clearly there (missing link). Not counted as wrong: grammar-word choices the rules allow either way
(whether "de" / "à" (or "du", "des", "au", "aux") goes with a genitive or dative noun or its article, whether a French article with no Greek article is linked, whether an impersonal "il" is grouped with its verb, an untranslated article, καί or particle left unlinked, an auxiliary verb or reflexive word grouped
or not), and readings where a reviewer and the ruler agree the French itself is unclear. Each one counts once however
many words it touches.

The answer key for the plants is kept outside the repository (~/.wordlinks-plants/). This bar is not moved after results are seen. All reviewers are Claude (one model family): their blind spots can line up, and no person has checked these links.
<!-- /wordlinks:bar -->

<!-- wordlinks:made -->
## How the links were made (Dec 30 2026)

- Source: Brenton's Greek Septuagint as on the site (`data/texts/bible/greek/1ma`), 924 verses, 18,378 Greek words.
  Target: our French AI translation (`data/texts/bible/lsg1910-ai-deut/1ma`), 22,750 French words.
- The Greek side is not new: every Greek word's lemma and number come from the Spanish links of this book
  (`docs/wordlinks-rvr1909-ai-deut-1ma.md`), where they were made and checked. The French checkers read the lemmas again.
- Alignment: 11 batches (about 85 verses each; the last is 1 verse), each by a fresh Claude Sonnet helper working only
  from the numbered Greek words (with their lemmas) and French words of its packet, under the written rules in
  `scripts/wordlinks/run.mts` (ALIGN_PROMPT_REUSE, with the French notes in LANGS). The ingest checked every line against
  the packet (Greek word at that place, French words at the numbers given): 0 problems.
- First result: 15,768 Greek words (85.8%) linked; 19,032 French words (83.7%) carry a link. The French drops most of
  the Greek's opening καί ("Il appela" for Καὶ ἐκάλεσε): 1,135 καί were unlinked, against 72 unlinked "et".
<!-- /wordlinks:made -->

<!-- wordlinks:round1 -->
## Round 1: planted errors, full check, final sample: FAIL

- Plants: 40 wrong links hidden in the checkers' copy (12 swapped pairs, 8 links moved to the next word, 10 wrong
  lemmas, 6 content links dropped, 4 article/καί linked to a content word). The answer key stayed outside the repo.
  **Caught: 40 of 40** (bar: 36). Planted errors are easier to see than real ones.
- Full check: 12 batches of 77 verses, each read by a fresh Claude Sonnet checker: 166 real findings (95 missing
  links, 60 wrong pairs, 11 lemmas). Three fresh Claude Opus rulers (a third each): 154 yes, 12 no (154 + 12 = 166).
  All 11 lemma findings were ruled "no": they repeat calls made for the Spanish (ἀντίγραφος as TBESG's headword, 7; the
  misprints at 10:82, 12:40, 12:45, 3; one more ἀντίγραφον, 1); the rulers were told those calls and their reasons and
  were free to overturn them. 184 changes applied (30 of them the second word of a swapped pair).
- Final sample (seed `lsg1910-ai-deut|1ma|final`): 100 random verses read by a fresh Claude Opus reviewer told to write
  down borderline cases too: 4 clear and 10 borderline, all 14 sent to a fresh Opus ruler. **8 confirmed wrong: FAIL**
  (bar: at most 2): καί linked to the wrong "et" (3 places), κατὰ πρόσωπον and πλήν left unlinked, τινές and ἐξ αὐτῶν
  on each other's words (6:21), a cognate object left unlinked (9:42), and "en" of a dative of time put on the article
  (9:49). Rejected 6 (two the rules allow, two earlier lemma calls, an idiom, a preposition). All 8 fixed (12 changes).
<!-- /wordlinks:round1 -->

<!-- wordlinks:pass2 -->
## Round 2: a second full pass, then a new sample: FAIL, so French is held

- Every verse read again by 12 new Claude Sonnet checkers (no plants this time), with the kinds the sample found named
  in their instructions (`pass2-notes.md`): 146 findings. A script added 16 more (every καί linked to a word that is not
  an "and", or καί links in crossed order): 162 items, ruled by three fresh Opus rulers: 133 yes, 29 no (133 + 29 =
  162; all 16 script items were rejected: there the French renders καί as "avec", "car", "ou" and the like). 140 changes
  applied (7 second words).
- One of them changed the shared Greek analysis: Ἰούδα in "the land of Judah" (12:52, 13:1, 13:12) now has the lemma
  Ἰούδας (G2455), not Ἰουδά (G2448, a town). The coordinator then changed the 8 other places where Ἰούδα means the land
  or people of Judah to match (1:29, 1:44, 1:51, 1:54, 2:6, 2:18, 3:8, 14:4); no ruler ruled those 8. These 11 apply to every language of the
  book, the Spanish included (its record says so).
- Round 2 sample (seed `lsg1910-ai-deut|1ma|final2`; 7 verses overlap round 1's): a fresh Opus reviewer wrote 2 clear
  and 32 borderline; a fresh Opus ruler confirmed **13 wrong: FAIL** (bar: at most 2): καί on the wrong "et" (2), a
  possessive on the wrong word, an added object pronoun grouped with its verb, the "ne" or second word of a French
  negation left unlinked (5), a relative "qui" / "qu'" left out of its participle (3), a repeated verb left unlinked.
  21 rejected. This ruler counted the parts of a negation as content words; the round-1 ruler and some round-2 rulers
  treated similar grammar-word cases as allowed either way, so rulers differ at the edges, as for the Spanish. Even
  counting only the clearest kinds (wrong pairs and unlinked content words), the sample is above the bar.
- **HELD.** As the bar says, a second FAIL holds the language: the French links are not shown on the site, not in the
  data release, and not in `data/wordlinks/` (the file is kept outside the repository, with the round-2 sample's fixes
  applied, for a later attempt under a new bar). The check results stay committed in
  `data/wordlinks/lsg1910-ai-deut/1ma.check.json`.
- What it shows: the faults left after two full AI checks were mostly small-word choices (which "et" goes with which
  καί, the parts of "ne ... personne"), which AI checkers keep missing at about 1 in 10 verses. A machine sweep for
  those kinds (`run.mts sweep`) still lists 71 places in the held file. A later attempt should start from that sweep
  and stronger aligners, under a new bar frozen before it starts.
- All of this is AI work checked by AI (Claude Sonnet and Opus, one model family). No person has checked these links.
<!-- /wordlinks:pass2 -->

<!-- wordlinks:timeline -->
## Timeline (from the files' own times, UTC, December 30)

| UTC | Step |
|---|---|
| 01:52 | alignment packets written; **pass bar frozen** (01:52:30) |
| 01:54 - 02:01 | the 11 aligners' files |
| 02:02 | plants set; full-check packets |
| 02:03 - 02:08 | the 12 full-check files |
| 02:10 - 02:11 | rulings; applied |
| 02:11 - 02:14 | round 1 sample: packet, reviewer, ruling (FAIL) |
| 02:15 - 02:24 | round 2: script sweep, 12 checkers, rulings, applied |
| 02:25 | coordinator's Judah lemmas; round 2 sample packet |
| 02:27 - 02:29 | round 2 sample: reviewer, ruling (FAIL): held |
<!-- /wordlinks:timeline -->
