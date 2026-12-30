# Word links: 1ma in rvr1909-ai-deut

The record of how the word links (word numbers) for this book were made and checked. Plan: docs/word-numbers-plan.md.

<!-- wordlinks:bar -->
## The frozen pass bar

Pass bar, frozen 2026-12-29 23:12 UTC, before any check ran (the alignment itself was drafted before this, by Claude Sonnet aligners, and was not looked at verse by verse before freezing):

1. Planted-error control: 40 known wrong links of mixed kinds (wrong pair, link moved to the next word, wrong lemma/number, content link dropped, grammar word linked to a content word) are hidden in the copy the full-check reviewers read. They must catch at least 90% (36 of 40). If fewer, the batches with a missed plant are read again by new reviewers, and the shortfall is reported.
2. Full check: every verse is read by a checker that did not align it (Claude Sonnet, fresh), from the Greek and Spanish only. Every finding is ruled yes/no by a Claude Opus ruler; yes rulings are applied.
3. Final sample: 100 verses drawn at random (fixed seed, after the fixes) are read by another fresh reviewer (Claude Opus), whose findings are ruled by a fresh Opus ruler. PASS if at most 2 confirmed wrong links in the 100 verses. FAIL means another full pass over every verse by new checkers, then a new sample (new seed) against this same bar; each round is reported.

A "wrong link" is one of: (a) a Spanish word linked to a Greek word it does not render (wrong pair, including a link
to the neighbouring word); (b) a Greek word's lemma or number that is not the dictionary form of that word in this verse
(wrong lemma); (c) a content word (noun, verb, adjective, adverb, name, number, pronoun) left unlinked on either side when
its counterpart is clearly there (missing link). Not counted as wrong: grammar-word choices the rules allow either way
(whether "de" / "á" goes with a genitive or dative noun, whether a Spanish article with no Greek article is linked, an
untranslated article, καί or particle left unlinked, an auxiliary verb or reflexive "se" grouped or not), and readings
where a reviewer and the ruler agree the Spanish itself is unclear. Each one counts once however many words it touches.

The answer key for the plants is kept outside the repository (~/.wordlinks-plants/). This bar is not moved after results are seen. All reviewers are Claude (one model family): their blind spots can line up, and no person has checked these links.
<!-- /wordlinks:bar -->

<!-- wordlinks:made -->
## How the links were made (Dec 29 2026)

- Source: Brenton's Greek Septuagint as on the site (`data/texts/bible/greek/1ma`), 924 verses, 18,378 Greek words.
  Target: our Spanish AI translation (`data/texts/bible/rvr1909-ai-deut/1ma`), 21,066 Spanish words.
- Alignment: 14 batches (about 66 verses each), each by a fresh Claude Sonnet helper working only from the numbered
  Greek and Spanish words of its packet, under the written rules in `scripts/wordlinks/run.mts` (ALIGN_PROMPT). Each
  helper wrote its own compact notes (lemma + Spanish word numbers per Greek word) and expanded them into the batch
  file with a small script that copied the words from the packet; the script made no linking choices. The ingest
  checked every line against the packet (Greek word at that place, Spanish numbers in range): 0 problems.
- Numbers: each lemma looked up exactly in Strong's Greek (`data/lexicon/strongs.json`), then STEPBible's TBESG
  (`data/raw/stepbible-lex/TBESG.txt`, CC BY 4.0); 256 lemmas found in neither went to a Claude Opus lemma ruler.
  Of the 256 (recounted from the aligners' files and the ruler's FIXES.tsv / MINT.tsv): 32 were matched to an
  existing headword under another spelling (Δαυίδ = Δαβίδ, χρυσοῦς = χρύσεος, μιμνῄσκομαι = μιμνήσκω...), 11 were
  respelled into another minted form (spelling variants merged, e.g. Γάζηρα and Γαζηρών into Γάζαρα), and 213 were
  minted as written. The ruler also minted 1 corrected spelling that was not itself on the list (ἀβουλεύτως) and
  overturned 4 accent-blind matches by minting the right word (Ἐλεύθερος the river, not "free"; Δῆλος the island;
  Ἀφαίρεμα the district; τύραννος "tyrant", not the man Tyrannus): 213 + 1 + 4 = 218 minted then. Two more (εὔκοπος,
  ἔνθα) were minted after the check changed their lemmas: 220 VA-G ids in all (`data/lexicon/greek-va.json`), about 55
  of them with the Hebrew Strong's number of the same name (checked in strongs.json).
- Result (after both rounds of fixes below): every Greek word has a lemma and a number: 1,717 lemmas on 1,710
  numbers (1,226 Strong's, 264 STEP extended, 220 ours); by occurrences 17,108 Strong's, 675 STEP, 595 ours. 17,284
  Greek words (94.0%) are linked to Spanish; 20,041 Spanish words (95.1%) carry a link. Unlinked Greek words are
  mostly articles, καί and particles the Spanish doesn't render; unlinked Spanish words are mostly words added for
  sense and the "personal á"; the rules leave both unlinked.
- Greek text problems the aligners noticed (left as printed; the lemma is the intended word): 9:69 ὠργίσθηθυμῷ (two
  words run together), 12:40 ἀπολυσαι (for ἀπολέσαι), 12:45 χειρῶν (for χρειῶν), 12:52 τᾶς (for πᾶς), 13:1 ἐκ ρίψαι
  (one word split), 15:10 τσὺς, 16:17 κατὰ (for κακὰ), 8:8 Αυδίαν (for Λυδίαν), 10:82 φάραγγα "ravine" (for
  φάλαγγα "phalanx": the Spanish "escuadrón" and the translator's note on 10:82 follow φάλαγγα, so its lemma is φάλαγξ,
  VA-G0034; set by the coordinator after Fable's review, Dec 29). Worth an errata check of the Greek.
<!-- /wordlinks:made -->

<!-- wordlinks:round1 -->
## Round 1: planted errors, full check, final sample

- Plants: 40 wrong links hidden in the checkers' copy (12 swapped pairs, 8 links moved to the next word, 10 wrong
  lemmas, 6 content links dropped, 4 article/καί linked to a content word). The answer key stayed outside the repo.
  **Caught: 40 of 40** (bar: 36). Planted errors are easier to see than real ones (a swap or a dropped link stands
  out), so this shows the checkers were reading, not that they miss nothing.
- Full check: 12 batches of 77 verses, each read by a fresh Claude Sonnet checker. 34 real findings (10 wrong pairs,
  16 missing links, 8 lemmas). A Claude Opus ruler: 31 yes, 3 no (two of the "no" are Greek typos where the lemma
  follows the intended word: 12:40, 12:45). 37 changes applied (6 swapped pairs touch two words).
- Final sample (seed `rvr1909-ai-deut|1ma|final`): 100 random verses read by a fresh Claude Opus reviewer. It wrote 1
  error (14:29, Ἐπεί linked to the "Que" that continues the previous verse) and described 9 borderline items it did not
  count; one of them covered two places (10:73 and 14:29), so they were 10 places. To be strict, the coordinator sent
  all 11 findings (1 + 10) to a fresh Opus ruler (`final/F01.tsv`, 11 lines): 7 confirmed wrong (14:29 Ἐπεί; "á"
  marking a Spanish direct object linked to a Greek article in 10:73 and in 14:29; an added Spanish pronoun grouped with
  a verb in 2:25; a comparison's "que" on the wrong word in 6:43; ἀπέχων in 8:4 and υἱοί in 4:2 left unlinked) and 4
  rejected (lemma spelling conventions: 2:20, 6:27, 6:43 Σαυαράν, 14:29 Ἰαρίβ). 7 + 4 = 11. **7 wrong links in 100
  verses: FAIL** (bar: at most 2). Counting only what the reviewer itself reported, it would have been 1; we count what
  the ruler confirmed. All 7 were fixed (8 changes: the 6:43 fix touched a second word).
- As the bar says, a failed sample means another full pass over every verse, then a new sample.
<!-- /wordlinks:round1 -->

<!-- wordlinks:pass2 -->
## Round 2: a second full pass

- Every verse read again by 12 new Claude Sonnet checkers (no plants this time; the plants measured round 1), with
  the kinds of wrong link the sample found named in their instructions: 213 findings, almost all the "personal á"
  (a Spanish "á" that only marks a direct object, linked by the aligners to a Greek accusative article or noun). The
  aligners' rule 2 ("á" for a dative) had been applied to it too, book-wide.
- The coordinator added a machine sweep: every "á" linked to an accusative-looking Greek word (765 "á" links, 299
  flagged by a crude ending test), 118 of them not already flagged by a checker. Not a reviewer finding; each was
  ruled like the others.
- 4 fresh Claude Opus rulers (61 verses each) ruled all 331: 221 yes, 110 no (most "no" were the sweep's false alarms:
  "de á caballo", "á una", an "á" that renders a dative, εἰς or πρός). 224 changes applied (3 rulings touch a second
  word). The rulers split on one headword (ἀντίγραφον / ἀντίγραφος, "copy"); the coordinator made 8:22 match the
  other three places (TBESG's headword).
- After the pass: 567 "á" links remain; the sweep flags 102 of them again, all ruled "no" (real renderings) except 12:49 πεδίον, whose "á" a ruler judged as motion "to" under the next word (εἰς); the crude test also cannot see accusatives in -ιν or -α, so some personal "á" may remain.
<!-- /wordlinks:pass2 -->

<!-- wordlinks:final2 -->
## Round 2 sample: PASS

- A new random 100 verses (seed `rvr1909-ai-deut|1ma|final2`; 5 overlap with round 1's sample), read by a fresh
  Claude Opus reviewer told beforehand to write down every borderline case too. It wrote 1 finding it called clear
  and 26 borderline ones; all 27 went to a fresh Opus ruler.
- The ruler confirmed **1 wrong link** (11:39, the article τό of "the one of Alexander" rendered by "hijo", left
  unlinked) and rejected 26, including the reviewer's "clear" one (12:45 χειρῶν: the printed Greek looks like a
  misprint for χρειῶν, which the Spanish "cargo" translates; the lemma follows the Spanish). **1 in 100: PASS** (bar: at
  most 2). The one was fixed.
- How sure that is: rulers differ at the edges. This ruler called a few cases grammar-word choices that a stricter
  reading could count (4:60 an added "con" linked to τείχη; 4:31 a repeated "en" on ἵππῳ; 10:75 "las puertas" grouped
  with ἀπέκλεισαν; 1:31 "fuego" linked to both the verb and πυρί). Round 1's ruler was stricter about added words
  grouped with a verb. Counted strictly, round 2 could have reached 3 to 5 and failed. We report the ruled number, 1,
  and this caveat with it. With 100 verses, 1 found is consistent with a true rate of up to about 5 per 100.
- All of this is AI work checked by AI (Claude Sonnet and Opus, one model family). No person who reads Greek has
  checked these links.

### Totals
- Aligned by 14 Sonnet helpers; lemmas ruled by 1 Opus helper (256 lemmas: 43 respellings, 218 + 2 minted).
- Round 1: plants 40/40; full check 34 findings, 31 confirmed and fixed; sample 7 wrong in 100: FAIL; fixed.
- Round 2: full pass 213 findings + 118 machine-sweep items, 221 confirmed and fixed (mostly the "personal á");
  sample 1 wrong in 100: PASS; fixed.
- Changes made by checking, in all: 37 + 8 + 224 + 1, plus 2 by the coordinator (8:22: one headword made consistent;
  10:82: lemma φάλαγξ after Fable's review) = 272.
- The link file's "check" line is written by the pipeline from the committed results file
  `data/wordlinks/rvr1909-ai-deut/1ma.check.json` (the bar's numbers, the plant score and each sample's result; no
  answer keys), so a rebuild, on any machine, writes the same line.
<!-- /wordlinks:final2 -->

<!-- wordlinks:review -->
## After Fable's review (Dec 29, NO-GO until fixed)

- The link file's "check" field said "not checked yet"; it is now written by the pipeline from
  `data/wordlinks/rvr1909-ai-deut/1ma.check.json`.
- STEP splits some numbers into senses with a letter (G6202G "Akra", G6202H "tip"). We use one number per word, so
  the entry now lists each sense with its own gloss and definition instead of joining the glosses over the first
  sense's definition (one entry in this book is affected: G6202 ἄκρα).
- 10:82: lemma φάλαγξ (see the Greek text list above).
- Wording: the card names the translation as "AI Spanish" (not the RVR 1909); the card and the hover tip both say
  "AI-made, AI-checked; no person has checked them yet"; extended numbers are not called Septuagint-only; the methods
  page gives the round-1 ruling counts (31 confirmed, 3 rejected), says round 2 had no planted errors and that 118 of
  its 331 items came from the "á" script, and says plainly a stricter count of 3 to 5 would have failed the bar.
<!-- /wordlinks:review -->

<!-- wordlinks:timeline -->
## Timeline (from the files' own times, UTC)

The work ran on the evening of December 29 US Eastern time, which is 23:11 to 23:59 UTC on December 29 for the work and its checks; fixes after review from 00:07 UTC on December 30. From the modified times of the pipeline's files (and the bar's own timestamp):

| UTC | Step |
|---|---|
| Dec 29 23:11 | alignment packets written |
| Dec 29 23:12 | **pass bar frozen** (written into this record) |
| Dec 29 23:13 - 23:23 | the 14 aligners' files written |
| Dec 29 23:31 | plants set; first full-check packet written |
| Dec 29 23:33 - 23:37 | the 12 full-check files |
| Dec 29 23:38 | plants scored (40/40) |
| Dec 29 23:39 | full-check rulings |
| Dec 29 23:40 - 23:43 | round 1 sample: packet, reviewer, ruling (FAIL) |
| Dec 29 23:44 - 23:54 | round 2: second full pass, the "á" sweep (23:50), four rulings |
| Dec 29 23:55 - 23:59 | round 2 sample: packet, reviewer, ruling (PASS) |
| Dec 30 00:07 onward | fixes after Fable's review (10:82 lemma; 8:22 headword; wording) |

Two corrections to what the bar section says about itself. Its text (frozen, so left as it was) says the alignment
was drafted before the bar; in fact the bar was frozen at 23:12, after the alignment packets but while the aligners
were still running (their first file is 23:13, the last 23:23). It was frozen before any aligner's file was written and
before any check ran (the first check packet is 23:31). And the two samples' results were scored again later (to fix
how a ruling that touches a second word is counted); the results file keeps each ruling's own time (23:43 and 23:59).
<!-- /wordlinks:timeline -->

<!-- wordlinks:later -->
## Later changes to the shared Greek analysis (Dec 30)

The French, German, Italian and Russian links of this book reuse this file's Greek words, lemmas and numbers, and their
checks read the lemmas again. A lemma changed there is changed here too (`run.mts apply` writes it to every link file of
the book), so the Spanish links changed after their own check:
- 11 places: Ἰούδα in "the land / cities / men of Judah" now has the lemma Ἰούδας (G2455, Judah), not Ἰουδά (G2448,
  Strong's town of the Levites). 3 by the French pass-2 rulers (12:52, 13:1, 13:12, matching 12:4 and 12:46), 8 by the
  coordinator to match them (1:29, 1:44, 1:51, 1:54, 2:6, 2:18, 3:8, 14:4), which no ruler ruled. Record:
  `docs/wordlinks-lsg1910-ai-deut-1ma.md`. No Spanish link moved; only the number on those 11 Greek words. These
  changes came after the Spanish final sample, and the Spanish was not sampled again.
- So the counts above are now 1,716 lemmas on 1,709 numbers (1,225 Strong's, 264 STEP extended, 220 ours).
- The Greek column's own 1 Maccabees now shows these numbers on its Greek words (`data/strongs/greek/1ma.json` and
  `1ma.links.json`, built by `run.mts build` from this file); its card says the dictionary forms and numbers are
  AI-given and AI-checked.
<!-- /wordlinks:later -->
