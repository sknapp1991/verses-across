# Hadith (book 1 of nine collections): AI translation (hadith-en-ai), second pass (Dec 2026)

The record of the checks run on our AI translation of the Hadith (book 1 of nine collections) from the Arabic (scripts/translate/run.mts; standard: docs/ai-translation-standard.md). Brief: thin (the rules are recorded only in brief, in the commit that added it).

## What was done (Dec 29)

Run with `npx tsx scripts/translate/run.mts hadith-en-ai` (docs/ai-translation-standard.md). This pass ran only the
two checks below. **A correction to the frozen bar's wording:** it first said the text was "already read in full"; that
was wrong, and the wording below now says so (the bar's criteria are unchanged). The record (the commit that added it) shows about 190 of the 413 reports reviewed against the Arabic, so a full
verse-by-verse check, with planted errors and a final sample, was still to do at that point. It was run the same
evening (US Eastern): see "Full check" below.

- **Cross-family check.** All 413 reports read beside the Arabic by a local model of a different family (gemma4:12b,
  Google's Gemma; not Claude), which listed possible mismatches: 102 flagged, each ruled by a Claude reviewer (told
  that the shortened chains of narrators are this translation's stated policy): 100 false alarms, **2 fixed**: Ibn
  Majah 1:38 "while he thinks that it is a lie" (يُرى, not "is aware"), and Nasa'i 1:33 "So to whom did he make a
  bequest?" (the "when" was added).
- **Slant check.** The 91 reports with the most sensitive words (God, the Prophet, paradise and hell, unbelief, Jews
  and Christians, jihad, women...) read by one fresh reviewer, ruled by a second (Opus): 12 findings, 11 applied, and
  6 more by the coordinator where the ruler named the same saying or term elsewhere: **17 changes**. Qadar is "the
  decree" (not "predestination", a theological gloss; Muslim 1:17, 1:18, 1:22); the formula "establish the prayer,
  give the zakat" one way (Nawawi 1:8, 1:29); no added "truly" in "None of you believes" (Nawawi 1:13, 1:41) or
  "playfully" in the boy's well-water story (Bukhari 1:29, 1:47); "nabidh [a steeped drink]" (Muslim 1:39) and
  "give the call to prayer" (Bukhari 1:27, 1:22). Kept: "be mindful of Allah" for taqwa (Nawawi's Forty uses it
  throughout; a policy across all nine collections, not one verse).

## Full check (Dec 29 evening US Eastern; Dec 30 01:48-02:35 UTC)

Its own bar was frozen first (the section "Full check ... the frozen pass bar" below, 01:48 UTC). Times are the files'
own times in the pipeline's working folder (.cache-translate/hadith-en-ai, not committed), UTC. Every prompt the
reviewers and rulers were given, with the coordinator's additions word for word, is in
docs/translation-logs/hadith-en-ai/prompts.md; each reviewer's run time is in timing.tsv beside it. All reviewers and
rulers were Claude (Opus); none had drafted the translation, and each sample reviewer and ruler was new to the text.

- **Planted errors.** 40 errors were planted (01:48:54) in the copy the reviewers read, with the answer key kept
  outside the repository: 12 dropped negations, 8 changed numbers, 8 changed names, 8 cut clauses, 4 changed persons.
  **39 of 40 caught** (bar: 36). Missed: one cut clause (Abu Dawud 1:21). Planted errors are easier to see than real
  ones; this shows the reviewers read every report, not that they miss nothing.
- **Every report read.** All 413 reports, in 5 packets (77, 69, 77, 102, 88), each read against the Arabic by a fresh
  Claude reviewer (Opus) that had not drafted it; each packet ends "#DONE" with its full count. These were fast AI
  reads: each reviewer's whole run took 61 to 95 seconds (timing.tsv), and their outputs were written between 01:50
  and 01:53 UTC. The
  coordinator's note to the reviewers of packets 4 and 5 also asked them to look for small added words (such as
  "squatting"), after the first three named such words in their reports without filing them.
- **Rulings.** 13 proposals: 9 from the reviewers and 4 added by the coordinator from things the reviewers named but
  did not file (Nasa'i 1:31, the same Arabic as Abu Dawud 1:20, which the slant check had ruled on; Abu Dawud 1:12
  "squatting"; Bukhari 1:27 "[briefly]"; Qudsi 1:7 "keeps up the prayer"). One Claude ruler (Opus) decided all 13:
  **11 yes** (one marked MINOR: Nawawi 1:3, the agreed wording "establish the prayer, give the zakat"), 2 no (the
  bracketed "[with doubts]" in Tirmidhi 1:44 and "[briefly]" in Bukhari 1:27: brackets mark the translator's words).
  The real errors found: a wrong implication in Heraclius's words about lying (the English read as if the Prophet had lied to people; Bukhari 1:7); "her master" for ba'l, which
  hid the difference the report points to (Muslim 1:21, then "her ba'l (another word for master)", put in square brackets in full pass 2); a habitual made a
  single event (Muslim 1:25); "he said", not "He said", where the Prophet narrates from his Lord (Qudsi 1:16, 1:33);
  unbracketed added words "squatting" (Abu Dawud 1:12, Nasa'i 1:23) and "riding" (Nawawi 1:19); "for something hard
  to avoid" (Nasa'i 1:31); the iqama read as "keeps up the prayer" (Qudsi 1:7). By kind: meaning 5, addition 3,
  person 2, style 1. All applied with `--stage apply` (the English JSON is the source of truth for this text).
- **Final sample, round 1: FAILED.** A random 200 of the 413 (the pipeline's fixed seed), after the fixes, read by
  two fresh reviewers (131 and 69 reports), ruled by a fresh Opus ruler: 6 findings, all ruled yes. The ruler marked
  5 of them "MINOR". Under the bar's own definition (MINOR is only "a particle or nuance that does not change what is
  said"), two of those are not MINOR: a left-out adjective (Ibn Majah 1:42, "upright and rightly guided") and words
  added without brackets (Malik 1:8, "before sunset", now in brackets). With Qudsi 1:36 ("His word and a spirit
  from Him" is the Qur'an's wording; this report's Arabic says "His word and His spirit"), that is **3 meaning errors,
  more than the 2 allowed: FAIL.** The other three are counted apart as MINOR: a missing "for" (Tirmidhi 1:19) and
  two "give the call to prayer" wording fixes (Qudsi 1:7). This report first said PASS (1 error), counting the
  ruler's labels as given; a review (Fable) found the miscount, and the ruling notes for those two rows now say they
  were re-counted (docs/translation-logs/hadith-en-ai/final-findings.tsv). The round-1 rule prompts did not contain
  the MINOR definition; the rulers got a shorter wording from the coordinator's notes (published, see "Prompts").
  As the bar says, every report was then read again (full pass 2) and a new sample drawn.
- **Full pass 2 (the bar's remedy).** Every report read again by 15 new reviewers, in packets of 7 to 35 reports
  (the pipeline made 11 packets of up to 57; the coordinator re-split them to at most 35 before any was read), with
  a longer prompt asking for small things too (left-out particles, unbracketed added words). Each reviewer's whole run
  took 33 to 135 seconds. The START/END lines the reviewers wrote do not measure the reading: several said they wrote
  one of them after reading. 149 proposals, ruled by three new Opus rulers (about 50 each), with the MINOR definition
  in the rule prompt itself: **96 yes**, 53 no. Of the 96: 79 counted as fixes (55 words added without brackets,
  16 meaning, 2 person, 2 grammar, 2 style, 1 omission, 1 name) and 17 MINOR (left-out particles such as "for" or
  "then"). The rulers drew the particle line differently: the first ruled no on left-out "for"/"then" particles
  that the other two accepted as MINOR. Among the meaning fixes: an added negation in Nawawi 1:25 ("would he not
  bear a sin"), "into the Fire" added in Nawawi 1:29, "may do" for an oath-strengthened "does" in Nawawi 1:4,
  "swears by Me" for "swears about Me" in Qudsi 1:31, and "bears it patiently" for ihtisab (seeking the reward with
  Allah) in Qudsi 1:29 ("Pride is My cloak" in Qudsi 1:19 was proposed as "Grandeur" and kept). Muslim 1:21's gloss is now in square brackets ("her ba'l [another
  word for master]"); Qudsi 1:7 keeps "gives the iqama for the prayer" (ruled: after the call to prayer it means
  the second call, not the duty "establish the prayer"), with a translator's note saying why.
- **Final sample, round 2: not treated as a pass (counted consistently, FAILED).** A new random 200 (another
  seed), read by 7 new reviewers (7 to 35 reports each; 33 to 76 seconds each) and ruled by a new Opus ruler: 31
  findings, 4 yes, 27 no. **1 meaning error as ruled** (Tirmidhi 1:49: "When he finished" for a habitual, now
  "Whenever he finished"), 3 MINOR (left-out "for" twice, "only" once). But the ruler did not apply the bracket rule
  the full pass used: it ruled no on English words the Arabic only implies ("the next morning", "his flock", "this
  grave", "walled with stone", "your partner in that", "run water between" the fingers, and 7 more of the same
  kind), where the pass-2 rulers had counted 55 such words as errors. One house rule cannot be applied two ways and
  the result called a pass. The coordinator applied the bracket rule to those 13 as coordinator rows (the implied
  words put in [ ] or, for "facing", dropped), and counted that way the sample has **14 meaning errors: FAIL**.
  The same rule was applied, as coordinator rows in the pass-2 log, to 22 more places: the same phrases in parallel
  reports (Nawawi 1:24, Bukhari 1:29, Tirmidhi 1:38, Abu Dawud 1:20, Muslim 1:16) and pass-2 proposals of the same
  kind that two pass-2 rulers had ruled no as "implied" ("now", "even", "still", "for it", "to it", "the same",
  "all", "more", "some water", "His servant"). Connectives ("but"/"and" for wa or fa) were left as renderings of a
  particle. By the frozen bar a failed sample means another full pass; on the coordinator's call, because the
  failure came from the rule being applied two ways rather than from new errors found, round 3 is a new sample
  only, with the bracket rule given to reviewers and ruler word for word.
- **Final sample, round 3 (a new sample only): FAILED, 52 meaning errors.** A new random 200 (a third seed), read
  by 7 new reviewers (11 to 35 reports each; 55 to 127 seconds each) and ruled by a new Opus ruler, with the MINOR
  rule and the bracket rule in the rule prompt word for word (two examples given): 82 findings, 56 yes (4 MINOR),
  26 no. The 52 counted errors by the reviewers' kinds (as in the checks JSON): 46 additions, 3 meaning, 2 omission,
  1 person. The ruler's own split was 47 bracket-rule cases and 5 other meaning fixes: it counted Malik 1:13 ("led"
  the Friday prayer, where the Arabic says only "prayed"), filed as meaning, among the bracket cases. The additions
  are English words the Arabic only implies, left without brackets (such as "to see", "home", "several", "each";
  "He is" before an adjective was exempted as grammar). Among the other fixes: Nasa'i 1:4, where the vowelled Arabic
  on disk makes Mu'adh the subject ("then Mu'adh followed him"); the earlier English read it the other way (the
  ruler was unsure: common translations read it as the earlier English did); and Qudsi 1:35 ("He continues so", the
  Lord, not "it continues"). All 56 were applied, but only in the 200 reports of that sample: the other 213 were
  not read again with the bracket rule given word for word, and likely hold more such words. **No final sample has passed; the methods page keeps "Sample".** Our reading
  of the three rounds: the meaning is mostly sound (few wrong names, numbers, negations or persons were found after
  round 1), but the draft supplies many small implied words without brackets, and its bracket convention was not
  applied consistently until round 3. A further full pass for unbracketed words, and then a new sample, would be the
  next step; it was not run here.
- **After a review of this final state (Fable), two more coordinator rows** (logged in the pass-2 findings, not
  part of any sample count): Qudsi 1:17 "repay you in full for them", as Nawawi 1:24 has for the same Arabic
  (thumma uwaffikum iyyaha); and Malik 1:12's gloss for bi-'ashiyy, now "late in the day [bi-'ashiyy: once the sun
  has passed its height]" for the vague "late, [after midday]". 229 changes in all (rows in applied.tsv).
- **Translator's notes.** Regenerated from the logs (docs/translation-logs/hadith-en-ai/): 292 notes (212
  corrections, 80 rulings: every proposal ruled "no" becomes a note saying what was proposed and why it was kept).
  The notes stage now carries a later fix in the same report into an earlier note's quoted words (so Muslim 1:21 and
  Qudsi 1:7 keep their notes); 29 earlier rulings that later fixes reversed are left out.
- **Timeline, from the files' own times (UTC, Dec 30), checked after the review:** bar frozen 01:48:44; plants
  01:48:54; full-check outputs 01:50:14-01:52:48; ruling 01:55:01; round-1 sample outputs 01:56:32-01:56:47, ruling
  01:58:21; round-1 recount 02:04:48 (the PASS first reported came before it); pass-2 packets 02:05:03, reviewers'
  START lines from 02:05:28; pass-2 rulings 02:15:20-02:15:41; round-2 packets 02:16:53, ruling 02:20:56;
  bracket-rule rows 02:28:01; round-3 packets 02:28:26, ruling 02:35:15. Two things here are not file times: each
  reviewer's run_seconds in timing.tsv was copied by hand from the agent harness's notices in the coordinator's
  session, and the coordinator's notes to round-1 reviewers and rulers in prompts.md were copied from that session
  after the fact (word for word from the prompts it sent; round 2 and 3 additions are in the prompt files themselves).
- **Policy question waiting on the owner:** whether the bracket rule means every implied word (as applied in round 3)
  or only words that carry content. No further bracket pass is run until he answers.
- **Seen, not changed:** Bukhari 1:8 and 1:9 have the same Arabic (the same report twice in the source) and the same
  English.

**Open policy question, not decided in this check: taqwa and its root (w-q-y).** Where it occurs and how it reads now:
"be mindful of Allah" (Nawawi 1:18, 1:28); "Mindfulness of Allah is here" (Nawawi 1:35, where the Arabic al-taqwa
has no "of Allah"); "the fear of Allah" (Ibn Majah 1:42, the same report as Nawawi 1:28); "fear the prayer of the
wronged" (Muslim 1:44); "Beware" (Abu Dawud 1:25, 1:26); "guards against" (Nawawi 1:6); "guard against" (Muslim
1:46); "guard himself against the Fire" (Qudsi 1:13); "devout" / "most devout" (Ibn Majah 1:19, 1:20; Nawawi 1:24;
Qudsi 1:17). (Qudsi 1:7's "fearing Me" is yakhafu, another root.) The list comes from a search of the Arabic and the reviewers' reports; it may not be complete.

<!-- translate:bar hadith-en-ai -->
### Second pass (Dec 29): the frozen pass bar

Pass bar, frozen 2026-12-29 18:36 UTC, before any check of this pass ran (this pass: the cross-family and slant checks only; read against the source before this pass: about 190 of the 413 reports, a sample) [wording corrected Dec 29: it first said "on a text already read in full", which was wrong; the criteria below are unchanged]: every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted; if the confirmed errors exceed 1% of the verses, the text gets another full verse-by-verse pass. The bar is not moved after results are seen.
<!-- /translate:bar hadith-en-ai -->

<!-- translate:bar-full hadith-en-ai -->
### Full check (Dec 29 evening US Eastern; Dec 30 UTC): the frozen pass bar

Written into this record before the planted errors were made and before any reviewer read a report of the full check.

Pass bar, frozen 2026-12-30 01:48 UTC, before any check of this pass ran: (1) the full-check reviewers catch at least 90% of ~40 planted errors (if fewer, the batches with a missed plant are read again by new reviewers); (2) a fresh reviewer's random sample of 200 verses finds at most 2 meaning errors (1%) (if more, another full pass); (3) every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted. The bar is not moved after results are seen.

How it is applied here: a "verse" is one report (413 in all), so the final sample is a random 200 of the 413. Every
report is read against the Arabic by a reviewer that did not draft it; every proposed change is ruled yes or no by a
second Claude reviewer (Opus). A "meaning error" in (2) is a confirmed fix of any kind except grammar and style; a
ruler may mark a confirmed fix "MINOR" (a particle or nuance that does not change what is said): MINOR fixes are
applied and counted, but separately, and do not count against (2). If the final sample fails, every report is read
again and a new sample (another seed) is scored against the same bar; if it fails twice, the methods page stays
"Sample". Part (3) was met by the cross-family and slant checks above (Dec 29). Open policy questions (taqwa as "be
mindful of" or "fear"; see below) are listed, not decided, in this check.
<!-- /translate:bar-full hadith-en-ai -->

<!-- translate:report hadith-en-ai -->
### Second pass (Dec 29): results (written by scripts/translate/run.mts)

```json
{
 "version": "hadith-en-ai",
 "updated": "2026-12-30",
 "brief": "thin",
 "verses": 413,
 "bar": "Pass bar, frozen 2026-12-30 01:48 UTC, before any check of this pass ran: (1) the full-check reviewers catch at least 90% of ~40 planted errors (if fewer, the batches with a missed plant are read again by new reviewers); (2) a fresh reviewer's random sample of 200 verses finds at most 2 meaning errors (1%) (if more, another full pass); (3) every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted. The bar is not moved after results are seen.",
 "priorChecked": 0,
 "fullCheck": {
  "verses": 413,
  "batches": 5,
  "plants": 40,
  "caught": 39,
  "caughtByKind": {
   "omission": "7/8",
   "name": "8/8",
   "number": "8/8",
   "negation": "12/12",
   "person": "4/4"
  },
  "fixes": {
   "meaning": 5,
   "addition": 3,
   "person": 2
  },
  "minor": 1,
  "coord": 3
 },
 "xfam": {
  "model": "gemma4:12b",
  "mode": "check",
  "verses": 413,
  "flags": 102,
  "falseAlarms": 100,
  "fixes": {
   "meaning": 1,
   "addition": 1
  },
  "status": "done"
 },
 "slant": {
  "verses": 91,
  "findings": 12,
  "fixes": {
   "meaning": 3,
   "grammar": 2,
   "addition": 4,
   "name": 1,
   "slant": 4,
   "style": 3
  }
 },
 "final": {
  "n": 200,
  "errors": 3,
  "pass": false,
  "fixes": {
   "omission": 1,
   "addition": 1,
   "meaning": 1
  },
  "minor": 3
 },
 "rounds": [
  {
   "round": 2,
   "verses": 413,
   "batches": 15,
   "fixes": {
    "grammar": 2,
    "meaning": 17,
    "addition": 77,
    "style": 2,
    "person": 2,
    "omission": 2,
    "name": 1
   },
   "minor": 17,
   "coord": 24,
   "final": {
    "n": 200,
    "errors": 14,
    "pass": false,
    "fixes": {
     "meaning": 1,
     "addition": 13
    },
    "minor": 3,
    "coord": 13
   }
  },
  {
   "round": 3,
   "sampleOnly": true,
   "fixes": {},
   "final": {
    "n": 200,
    "errors": 52,
    "pass": false,
    "fixes": {
     "addition": 46,
     "meaning": 3,
     "omission": 2,
     "person": 1
    },
    "minor": 4
   }
  }
 ]
}
```

| Stage | Verse | Kind | Old | New | Reason |
|---|---|---|---|---|---|
| slant | abudawud/1 20 | meaning | for something hard to avoid | for anything great | AR fi kabir: in a great/major matter; 'hard to avoid' reads one commentary's explanation into the words |
| slant | bukhari/1 16 | grammar | or Ibn Amr reported | or Ibn Amr, reported | missing closing comma around the AR alternative aw Ibn Amr |
| slant | bukhari/1 27 | grammar | let one of you call the call to prayer | let one of you give the call to prayer | AR fal-yu'adhdhin ahadukum; 'call the call' is garbled |
| slant | bukhari/1 29 | addition | he spat [playfully on him] from | he spat [on him] from | AR majjatan majjaha min dalwin states neither playfulness nor a target; the gloss adds a favourable reading of the act |
| slant | bukhari/1 29 | meaning | after the day had grown bright | after the sun had risen high | AR ba'da ma shtadda al-nahar: after the day had advanced and grown hot, not merely bright |
| slant | bukhari/1 32 | name | the Sudanese | the black men | AR al-Sudan here means black people (the Abyssinians of bukhari/1 15, Banu Arfida), not the modern nationality |
| slant | bukhari/1 43 | addition | two men came to me | two came to me | AR ithnayn atayani: 'two', not stated to be men |
| slant | muslim/1 22 | slant | believe in predestination, all of it | believe in the decree, all of it | AR al-qadar kullih; same term is 'the decree' in muslim/1 16, 'predestination' imports a theological school's term |
| slant | muslim/1 39 | meaning | date wine made in earthenware jars | nabidh [a steeped drink] made in earthenware jars | AR nabidh al-jarr: a steeped drink, not stated to be of dates or to be wine (intoxicating), which is the legal question |
| slant | nawawi/1 8 | style | keep up the prayer, and pay the zakat | establish the prayer, and give the zakat | same AR formula is 'establish the prayer and give the zakat' in muslim/1 51 and elsewhere |
| slant | nawawi/1 41 | slant | None of you truly believes | None of you believes | AR la yu'minu ahadukum; 'truly' reads in the commentators' view that only complete faith is denied |
| slant | bukhari/1 47 | addition | spat [playfully] into his face | spat into his face | the Arabic has no playfully; same trim as the ruling for bukhari/1 29 |
| slant | muslim/1 17 | slant | about predestination | about the decree | qadar = the decree, as ruled for muslim/1 22 |
| slant | muslim/1 18 | slant | mentioned predestination | mentioned the decree | qadar = the decree, as ruled for muslim/1 22 |
| slant | nawawi/1 13 | addition | None of you truly believes | None of you believes | the Arabic has no truly; as ruled for nawawi/1 41 |
| slant | nawawi/1 29 | style | keep up the prayer, pay the zakat | establish the prayer, give the zakat | same formula as ruled for nawawi/1 8 |
| xfam | ibnmajah/1 38 | meaning | while he is aware that it is a lie | while he thinks that it is a lie | Arabic is wa-huwa yura (passive) annahu kadhib: he thinks or suspects it is a lie; 'is aware' turns suspicion into knowledge and narrows the warning |
| xfam | nasai/1 33 | addition | So when did he make a bequest, and to whom? | So to whom did he make a bequest? | Source has only fa-ila man awsa (to whom did he bequeath); there is no 'when' |
| slant | bukhari/1 22 | style | Bilal calls the call to prayer | Bilal gives the call to prayer | same wording as the ruling for bukhari/1 27 ("give the call to prayer"); the slant ruler named this verse |
| check | bukhari/1 7 | meaning | he would not stop lying to people only to lie about Allah | he would not refrain from lying to people and then lie about Allah | AR lam yakun li-yadhara al-kadhib ala al-nas wa-yakdhiba ala Allah: having kept from lying to people he would not lie about Allah; "stop lying to people" reads as if he lied to people |
| check | muslim/1 21 | meaning | gives birth to her master," | gives birth to her ba'l (another word for master)," | Arabic إِذَا وَلَدَتِ الأَمَةُ بَعْلَهَا: the variant word is ba'l (husband/lord), not rabb as in 1:20; rendering it 'her master' like 1:20 hides the very difference 'except that' points to. |
| check | muslim/1 25 | meaning | so we were delighted when a sensible man from the desert people came and asked him while we listened. | so it used to please us when a sensible man from the desert people would come and ask him while we listened. | Arabic فَكَانَ يُعْجِبُنَا أَنْ يَجِيءَ الرَّجُلُ: habitual (kana + imperfect), what used to please them; as a single past event it doubles the next sentence's 'A man ... came'. |
| check | nasai/1 23 | addition | squatting on two bricks | on two bricks | Arabic عَلَى لَبِنَتَيْنِ: 'on two bricks'; 'squatting' is not in the Arabic. |
| check | nawawi/1 3 | style | keeping up the prayer, paying the zakat | establishing the prayer, giving the zakat | Arabic إِقَامِ الصَّلَاةِ وَإِيتَاءِ الزَّكَاةِ: the agreed rendering of this formula is 'establish the prayer, give the zakat' (as in nawawi/1 2 and 8). |
| check | nawawi/1 19 | addition | One day I was riding behind | One day I was behind | Arabic كُنْت خَلْفَ رَسُولِ اللَّهِ: 'I was behind'; 'riding' is not in this text (it reads a detail from other versions/commentary into it). |
| check | qudsi/1 16 | person | the Mighty and Majestic, that He said: | the Mighty and Majestic, that he said: | AR fima yarwi an rabbihi azza wa jalla qala: inna Allah kataba: the Prophet is the one speaking (Allah is named in the third person), so "he", not "He" |
| check | qudsi/1 33 | person | the Mighty and Majestic, that He said: | the Mighty and Majestic, that he said: | AR fima yahki an rabbihi azza wa jalla qala: adhnaba abd...: the Prophet is narrating (Allah then speaks as "fa-qala tabaraka wa ta'ala"), so "he", not "He" |
| check | nasai/1 31 | meaning | for something hard to avoid | for anything great | coordinator: same Arabic (wa-ma yu'adhdhabani fi kabir) as abudawud/1 20, where the Dec 29 slant ruling replaced 'something hard to avoid' with 'anything great'; a B04 reviewer named this verse but did not file it |
| check | abudawud/1 12 | addition | squatting on two bricks | on two bricks | coordinator: the Arabic has only 'ala labinatayn (on two bricks); parallel to B04's proposal for nasai/1 23; a B01 reviewer named it but did not file it |
| check | qudsi/1 7 | meaning | He calls the adhan and keeps up the prayer | He calls the adhan and gives the iqama for the prayer | coordinator: a B05 reviewer noted yu'adhdhinu wa-yuqimu al-salat, right after the adhan, more likely means he gives the iqama (the second call); decide whether the current rendering misstates the Arabic |
| final | ibnmajah/1 42 | omission | the caliphs who are rightly guided | the caliphs who are upright and rightly guided | Arabic al-khulafa' al-rashidin al-mahdiyyin has two adjectives (rashidin, mahdiyyin); the TR renders only one |
| final | malik/1 8 | addition | as long before sunset as it takes | as long [before sunset] as it takes | Arabic qadra ma yasiru al-rakibu thalathata farasikh has no word for sunset; the explanatory words should be bracketed per the convention |
| final | qudsi/1 7 | style | who calls the adhan for the prayer | who gives the call to prayer | AR yu'adhdhinu bi-l-salat; stated convention adhdhana = 'give the call to prayer' |
| final | qudsi/1 7 | style | He calls the adhan and gives | He gives the call to prayer and gives | AR yu'adhdhinu wa-yuqim al-salat; stated convention adhdhana = 'give the call to prayer' (iqama here is the call after the adhan, kept) |
| final | qudsi/1 36 | meaning | His word and a spirit from Him | His word and His spirit | AR kalimat Allah wa-ruhuhu = the word of Allah and His spirit; 'a spirit from Him' is the Quranic ruh minhu, not this text |
| final | tirmidhi/1 19 | omission | them; the Messenger | them; for the Messenger | AR fa-inna rasul Allah kana yaf'aluhu: the reason clause (fa-inna) is dropped |
| pass2 | abudawud/1 19 | grammar | It is known only as Ibn Jurayj from | It is known only through Ibn Jurayj, from | AR innama yu'rafu 'an Ibn Jurayj 'an Ziyad...: "known only as Ibn Jurayj" is garbled; it is known through that chain |
| pass2 | abudawud/1 20 | meaning | went about spreading slander | went about carrying tales | AR yamshi bil-namima: namima is tale-bearing (passing on talk to cause trouble), not slander (false statements) |
| pass2 | abudawud/1 28 | addition | as long as Abu Hurayra had | as Abu Hurayra had | AR sahiba al-Nabi kama sahibahu Abu Hurayra: "just as Abu Hurayra kept company with him"; "as long as" adds a length of time the source does not state |
| pass2 | abudawud/1 36 | addition | governor of Lower Egypt | governor of the lower land [Lower Egypt] | AR asfal al-ard "the lowest part of the land"; "Egypt" is not in the Arabic and should be bracketed |
| pass2 | abudawud/1 43 | addition | The Prophet relieved himself | [The Prophet] relieved himself | AR fa-qada hajatahu has only "he"; the name is supplied by the translator, not bracketed |
| pass2 | abudawud/1 48 | addition | he was commanded instead to use | he was commanded to use | AR umira bil-siwak li-kulli salat has no "instead" |
| pass2 | abudawud/1 49 | meaning | as if retching | that is, he was retching | AR ya'ni yatahawwa' "meaning he was retching": a gloss stating it, not a comparison |
| pass2 | bukhari/1 3 | meaning | But soon afterwards Waraqa died | Then, before long, Waraqa died | AR thumma lam yanshab: "then" (sequence), not a contrast "but" |
| pass2 | bukhari/1 4 | addition | said in his account that the Prophet said: | said in his account [that the Prophet said]: | AR fa-qala fi hadithihi: the Prophet is not named; the supplied words should be bracketed |
| pass2 | bukhari/1 7 | addition | from the noble lineage of their people | from the [noble] lineage of their people | AR fi nasabi qawmiha: no 'noble' |
| pass2 | bukhari/1 7 | addition | whether anyone among you had said this before, and | whether anyone among you had said this, and | AR hal qala ahadun minkum hadha al-qawl: no 'before' in this clause |
| pass2 | bukhari/1 7 | addition | I said to myself: if someone | I said: if someone | AR fa-qultu 'I said': 'to myself' added, unbracketed |
| pass2 | bukhari/1 7 | addition | brought Islam into my heart | brought Islam upon me | AR adkhala Allahu 'alayya al-Islam 'upon me': 'heart' added |
| pass2 | bukhari/1 8 | addition | in retreat (i'tikaf) in the mosque | in retreat (i'tikaf) | AR wa-huwa mu'takif: 'in the mosque' added, unbracketed |
| pass2 | bukhari/1 9 | addition | in retreat (i'tikaf) in the mosque | in retreat (i'tikaf) | AR wa-huwa mu'takif: 'in the mosque' added, unbracketed |
| pass2 | bukhari/1 21 | meaning | delay the prayer until it has risen | delay the prayer until it has risen high | AR hatta tartafi' = until it rises up (high), not merely 'has risen' |
| pass2 | bukhari/1 22 | style | until Ibn Umm Maktum calls it | until Ibn Umm Maktum gives the call to prayer | AR yu'adhdhina; decided rendering adhdhana = 'give the call to prayer' |
| pass2 | bukhari/1 25 | addition | leave parts of Medina empty | leave [parts of] Medina empty | AR an yu'ru al-Madina: 'parts of' added, unbracketed |
| pass2 | bukhari/1 27 | meaning | Shall I show you how the Messenger | Shall I tell you how the Messenger | AR ala unabbi'ukum = 'shall I tell/inform you', not 'show' |
| pass2 | bukhari/1 36 | addition | was lying covered with his garment | was covered with his garment | AR mutaghashshin bi-thawbihi = covered/wrapped in his garment; 'lying' not in the source |
| pass2 | bukhari/1 38 | addition | came to ask her for something | came asking her [for something] | AR ja'at tas'aluha = came asking her; 'for something' not in the source, unbracketed |
| pass2 | bukhari/1 39 | addition | came to ask her for something | came asking her [for something] | AR ja'at tas'aluha = came asking her; 'for something' not in the source, unbracketed |
| pass2 | bukhari/1 41 | addition | do this when he was in a hurry on a journey | do this when he was in a hurry [on a journey] | AR (Salim) idha a'jalahu al-sayr has no fi al-safar; 'on a journey' unbracketed |
| pass2 | bukhari/1 41 | addition | pray when he was in a hurry on a journey | pray when he was in a hurry [on a journey] | AR (Ibn Umar's words) idha a'jalahu al-sayr has no fi al-safar; 'on a journey' unbracketed |
| pass2 | bukhari/1 41 | addition | in a hurry on a journey, delay the sunset prayer and | in a hurry [on a journey], delay the sunset prayer and | AR (wa qala Abdullah) idha a'jalahu al-sayr has no fi al-safar; 'on a journey' unbracketed |
| pass2 | bukhari/1 44 | addition | two men came to me | two came to me | AR ithnayn atayani = two came to me; 'men' not in the source (43, same Arabic, has 'two') |
| pass2 | bukhari/1 47 | person | the place where I would like [him] to pray | the place where I would like to pray | AR أُحِبُّ أَنْ أُصَلِّيَ فِيهِ is first person (I would like to pray in it); the bracketed [him] changes who prays |
| pass2 | bukhari/1 50 | meaning | So he taught them | So he exhorted them | AR فَوَعَظَهُنَّ = admonished/exhorted them, not taught |
| pass2 | ibnmajah/1 5 | addition | I have left you on something like a clear white path | I have left you on something like the white [path] | AR عَلَى مِثْلِ الْبَيْضَاءِ: 'the white one'; 'clear' and 'path' are not in the Arabic (bracket the supplied noun) |
| pass2 | ibnmajah/1 5 | addition | He left us, by Allah, on something like a clear white path | He left us, by Allah, on something like the white [path] | AR عَلَى مِثْلِ الْبَيْضَاءِ (second time): 'clear' and 'path' not in the Arabic |
| pass2 | ibnmajah/1 8 | addition | to plant new plants in this religion | to plant plantings in this religion | AR يَغْرِسُ ... غَرْسًا: 'new' is not in the Arabic |
| pass2 | ibnmajah/1 15 | addition | "Water your land, Zubayr, | "Water [your land], Zubayr, | AR اسْقِ يَا زُبَيْرُ: 'your land' is not in the Arabic; bracket it |
| pass2 | ibnmajah/1 15 | addition | "Zubayr, water your land, | "Zubayr, water [your land], | AR يَا زُبَيْرُ اسْقِ: 'your land' is not in the Arabic; bracket it |
| pass2 | ibnmajah/1 18 | omission | I will not live in a land where | I will not live with you in a land where | AR لاَ أُسَاكِنْكَ بِأَرْضٍ: 'live with you'; the 'you' is left out |
| pass2 | ibnmajah/1 18 | addition | If Allah brings me out of here, | If Allah brings me out [of here], | AR لَئِنْ أَخْرَجَنِي اللَّهُ: 'of here' is not in the Arabic |
| pass2 | ibnmajah/1 35 | omission | Whoever speaks about me, let him | So whoever speaks about me, let him | AR فَمَنْ قَالَ عَلَىَّ: the fa (so) is left out |
| pass2 | ibnmajah/1 42 | meaning | gave us a moving exhortation | gave us an eloquent exhortation | AR مَوْعِظَةً بَلِيغَةً: balīgha = eloquent/far-reaching, not "moving" (the moving effect is the next clause) |
| pass2 | ibnmajah/1 43 | addition | I have left you on a clear white path | I have left you on the white [way] | AR تَرَكْتُكُمْ عَلَى الْبَيْضَاءِ = on the white (one); "clear" and "path" are not in the Arabic and are unbracketed |
| pass2 | ibnmajah/1 43 | omission | the caliphs who are rightly guided | the caliphs who are upright and rightly guided | AR الْخُلَفَاءِ الرَّاشِدِينَ الْمَهْدِيِّينَ has two adjectives (rāshidīn and mahdiyyīn); one is left out (42 renders both) |
| pass2 | ibnmajah/1 43 | omission | The believer is like a camel | For the believer is only like a camel | AR فَإِنَّمَا الْمُؤْمِنُ كَالْجَمَلِ: fa-innamā (for ... only) is left out |
| pass2 | ibnmajah/1 44 | meaning | gave us a moving exhortation | gave us an eloquent exhortation | AR مَوْعِظَةً بَلِيغَةً: balīgha = eloquent/far-reaching, not "moving" |
| pass2 | ibnmajah/1 46 | addition | for more than three days | for more than three [days] | AR فَوْقَ ثَلاَثٍ has no word for days; the added word is unbracketed |
| pass2 | ibnmajah/1 46 | omission | Lying leads to wickedness | For lying leads to wickedness | AR فَإِنَّ الْكَذِبَ يَهْدِي: fa-inna (for) is left out |
| pass2 | malik/1 6 | omission | Whoever guards it and keeps to it | So whoever guards it and keeps to it | AR فَمَنْ حَفِظَهَا: the fa (so) is left out |
| pass2 | muslim/1 16 | addition | that everything happens anew, without being decreed beforehand | that the matter starts afresh [and is not decreed beforehand] | AR وَأَنَّ الأَمْرَ أُنُفٌ (the matter is new/fresh): "everything" and the unbracketed gloss "without being decreed beforehand" are not in the source |
| pass2 | muslim/1 16 | addition | gold as much as Mount Uhud | gold as much as [Mount] Uhud | AR مِثْلَ أُحُدٍ ذَهَبًا names only Uhud; "Mount" is an unbracketed addition |
| pass2 | muslim/1 16 | addition | while we were sitting with the Messenger | while we were with the Messenger | AR بَيْنَمَا نَحْنُ عِنْدَ رَسُولِ اللَّهِ (while we were with): "sitting" is not in the source |
| pass2 | muslim/1 20 | addition | was sitting out among the people | was out among the people | AR بَارِزًا لِلنَّاسِ (out in view of the people): "sitting" is not in the source |
| pass2 | muslim/1 20 | addition | for even if you do not see Him | for if you do not see Him | AR فَإِنَّكَ إِنْ لاَ تَرَاهُ فَإِنَّهُ يَرَاكَ: plain "if"; "even" is added |
| pass2 | muslim/1 21 | style | (another word for master) | [another word for master] | translator's gloss, not in the AR (بَعْلَهَا); added words go in square brackets per the convention |
| pass2 | muslim/1 22 | addition | for even if you do not see Him | for if you do not see Him | AR فَإِنَّكَ إِنْ لاَ تَكُنْ تَرَاهُ فَإِنَّهُ يَرَاكَ: plain "if"; "even" is added |
| pass2 | muslim/1 38 | omission | and we cannot reach you except | so we cannot reach you except | AR fa-la nakhlusu ilayka: the fa marks the consequence of Mudar standing between them (so); rendered as plain and |
| pass2 | muslim/1 38 | addition | those we left behind us | those behind us | AR man wara'ana: those behind us; left is not in the source |
| pass2 | muslim/1 38 | meaning | the hollowed-out stump and the pitch-coated vessel | the hollowed-out stump and the tar-coated vessel | AR al-muqayyar; in 39 the same word is the tar-coated vessel and pitch-coated renders al-muzaffat (39, 40, 41); keep the two words apart |
| pass2 | muslim/1 39 | addition | tell those we left behind us | tell those behind us | AR nukhbir bihi man wara'ana: those behind us; left is not in the source |
| pass2 | muslim/1 41 | grammar | which we can command to those behind us | which we can enjoin on those behind us | AR na'muru bihi man wara'ana: command to someone is not English; enjoin on (or: command those behind us to do) |
| pass2 | muslim/1 43 | addition | Keep to the skins that are tied at the mouth | Keep to [the skins] that are tied at the mouth | AR wa-'alaykum bil-muka: the tied (vessel); skins is the translator's word, unbracketed |
| pass2 | muslim/1 60 | meaning | some of their riding camels | some of their pack camels | AR بَعْضِ حَمَائِلِهِمْ: hama'il are load-carrying camels (plural of hamula), not riding camels |
| pass2 | nasai/1 7 | meaning | the tooth-stick before every prayer | the tooth-stick at every prayer | AR عِنْدَ كُلِّ صَلاَةٍ is "at every prayer"; "before" narrows the sense |
| pass2 | nasai/1 30 | meaning | what befell a man of the Children of Israel | what befell the companion of the Children of Israel | AR مَا أَصَابَ صَاحِبُ بَنِي إِسْرَائِيلَ is definite (the companion/man of the Israelites), the same one later called صَاحِبُهُمْ "their companion" |
| pass2 | nasai/1 31 | addition | Perhaps their punishment will be lightened | Perhaps [the punishment] will be lightened for them | AR لَعَلَّهُ يُخَفَّفُ عَنْهُمَا: 'punishment' is not in the Arabic; unbracketed added word |
| pass2 | nasai/1 34 | addition | urinate into a hole in the ground | urinate into a hole | AR فِي جُحْرٍ (a hole/burrow): 'in the ground' not in the source |
| pass2 | nasai/1 40 | omission | I am to you like a father | I am to you only like a father | AR إِنَّمَا أَنَا لَكُمْ مِثْلُ الْوَالِدِ: the restrictive innama (only) is left out |
| pass2 | nasai/1 41 | addition | teaches you everything, even how | teaches you even how | AR لَيُعَلِّمُكُمْ حَتَّى الْخِرَاءَةَ: 'everything' is not in the source |
| pass2 | nasai/1 46 | meaning | for I am too shy to tell them myself | for I feel shy before them about it | AR فَإِنِّي أَسْتَحْيِيهِمْ مِنْهُ: she is shy of them about it; 'to tell them myself' is an added interpretation |
| pass2 | nasai/1 49 | addition | teaches you even how to relieve yourselves | teaches you how to relieve yourselves | AR يُعَلِّمُكُمُ الْخِرَاءَةَ has no حَتَّى here (unlike 41); 'even' is added |
| pass2 | nawawi/1 1 | addition | the soundest books ever compiled | the soundest of the compiled books | AR أَصَحُّ الْكُتُبِ الْمُصَنَّفَةِ: 'ever' is not in the source |
| pass2 | nawawi/1 4 | omission | By Allah, other than whom | So by Allah, other than whom | AR فَوَاَللَّهِ: the fa (so) is left out |
| pass2 | nawawi/1 4 | meaning | one of you may do the deeds of the people of Paradise | one of you does the deeds of the people of Paradise | AR إنَّ أَحَدَكُمْ لَيَعْمَلُ: emphatic indicative (indeed one of you does), not 'may' |
| pass2 | nawawi/1 4 | meaning | one of you may do the deeds of the people of the Fire | one of you does the deeds of the people of the Fire | AR وَإِنَّ أَحَدَكُمْ لَيَعْمَلُ: emphatic indicative (indeed one of you does), not 'may' |
| pass2 | nawawi/1 9 | omission | What destroyed those before you | For what destroyed those before you | AR فَإِنَّمَا أَهْلَكَ: the fa (for) is left out |
| pass2 | nawawi/1 21 | addition | that I will not need to ask anyone | that I will not ask anyone | AR la as'alu 'anhu ahadan ghayrak: 'I will not ask'; 'need to' added (minor) |
| pass2 | nawawi/1 25 | addition | the intimacy of each of you with his wife | the intimacy of each of you [with his wife] | AR wa-fi bud'i ahadikum sadaqa: 'with his wife' not in the source; bracket it as an explanation |
| pass2 | nawawi/1 25 | meaning | would he not bear a sin for it? | would he bear a sin for it? | AR a-kana 'alayhi wizrun: a plain question with no negation; 'not' added |
| pass2 | nawawi/1 28 | omission | Whoever of you lives on will see | For whoever of you lives on will see | AR fa-innahu man ya'ish minkum fa-sa-yara: fa-inna 'for' left out |
| pass2 | nawawi/1 29 | addition | on their noses) into the Fire other than | on their noses) other than | AR wa-hal yakubbu al-nasa 'ala wujuhihim -aw qala 'ala manakhirihim- illa hasa'idu alsinatihim: 'into the Fire' is not in this text |
| pass2 | nawawi/1 35 | meaning | Be servants of Allah, brothers. | Servants of Allah, be brothers. | AR wa-kunu 'ibada Allahi ikhwanan: 'ibad Allah is the vocative and ikhwanan the predicate; the English reads as 'be servants of Allah' |
| pass2 | nawawi/1 36 | addition | covers a Muslim's faults, Allah will cover his faults | covers a Muslim's [faults], Allah will cover his [faults] | AR man satara musliman satarahu Allah: 'faults' added twice without brackets (or bracket: [faults]) (minor) |
| pass2 | qudsi/1 6 | addition | martyr. He will be brought, and Allah will make | martyr. He will be brought, and [Allah] will make | AR fa-'arrafahu ni'amahu: subject not named; 'Allah' added without brackets (minor) |
| pass2 | qudsi/1 6 | addition | recited the Quran. He will be brought, and Allah will make | recited the Quran. He will be brought, and [Allah] will make | AR fa-'arrafahu ni'amahu: 'Allah' added without brackets (minor) |
| pass2 | qudsi/1 6 | addition | every kind of wealth. He will be brought, and Allah will make | every kind of wealth. He will be brought, and [Allah] will make | AR fa-'arrafahu ni'amahu: 'Allah' added without brackets (minor) |
| pass2 | qudsi/1 7 | addition | , out of fear of Me. | , fearing Me. | AR يَخَافُ مِنِّي is a separate clause "he fears Me"; "out of" makes it a cause of the adhan/iqama, which the source does not state |
| pass2 | qudsi/1 8 | addition | We are sometimes behind the imam | We are [sometimes] behind the imam | AR إِنَّا نَكُونُ وَرَاءَ الْإِمَامِ has no "sometimes" |
| pass2 | qudsi/1 9 | addition | any voluntary prayers | any voluntary [prayers] | AR مِنْ تَطَوُّعٍ "any voluntary [act]"; "prayers" not in the source and not bracketed |
| pass2 | qudsi/1 9 | person | from his obligatory prayers | from his obligatory [prayers] | AR مِنْ فَرِيضَتِهِ is singular "his obligatory [duty]"; plural "prayers" unbracketed |
| pass2 | qudsi/1 13 | omission | and look to his left | then look to his left | AR ثُمَّ يَنْظُرُ عَنْ شِمَالِهِ: the "then" (thumma) left out |
| pass2 | qudsi/1 14 | addition | When the people disperse | When they depart | AR فَإِذَا انْصَرَفُوا "when they depart"; "the people" is an unbracketed interpretation of the subject |
| pass2 | qudsi/1 29 | meaning | and he bears it patiently for My sake | and then he seeks [his reward] with Me for it | AR ثُمَّ احْتَسَبَهُ = he reckons it [for reward] with Allah; "bears it patiently" is a different verb (sabara), and ثُمَّ "then" is lost |
| pass2 | qudsi/1 31 | meaning | swears by Me | swears about Me | AR يَتَأَلَّى عَلَيَّ = swears an oath concerning/presuming upon Me, not "by Me" |
| pass2 | qudsi/1 31 | omission | ? I have forgiven | ? For I have forgiven | AR فَإِنِّي قَدْ غَفَرْتُ: the "for" (fa-inni) left out |
| pass2 | tirmidhi/1 11 | addition | climbed up onto the roof of Hafsa's house | climbed up onto [the roof of] Hafsa's house | AR "رقيت يوما على بيت حفصة": "on Hafsa's house"; "roof" is not in the Arabic and not in brackets (or write "onto [the roof of] Hafsa's house") |
| pass2 | tirmidhi/1 12 | omission | "It is coarse to urinate while standing." | "It is part of coarseness to urinate while standing." | AR "إن من الجفاء أن تبول وأنت قائم": partitive "من" (part of / a kind of coarseness) and the second-person "تبول وأنت قائم" (you urinate while you are standing) left out |
| pass2 | tirmidhi/1 19 | addition | for I feel too shy to tell them | for I feel shy before them | AR fa-inni astahyihim = 'I feel shy of them'; 'to tell them' is not in the source and not bracketed |
| pass2 | tirmidhi/1 19 | omission | is enough in their view; they considered | is enough in their view, for they considered | AR fa-innahum istahabbu: the 'for' (fa-inna) giving the reason is left out |
| pass2 | tirmidhi/1 40 | addition | he rubbed between his toes | he rubbed his toes | AR dalaka asabi' rijlayhi bi-khinsirihi = 'rubbed the toes of his feet with his little finger'; 'between' not in the source |
| pass2 | tirmidhi/1 41 | name | Ibn Jaz al-Zubaydi | Ibn Jaz' al-Zubaydi | AR ibn Jaz' (final hamza); the translation marks ayn/hamza elsewhere (Ma'dikarib, Abu Rafi') |
| final2 | bukhari/1 47 | omission | said: "Allah has forbidden the Fire | said: "For Allah has forbidden the Fire | AR فإن الله قد حرم على النار: the particle fa-inna ('for') is left out |
| final2 | ibnmajah/1 2 | omission | Those before you were destroyed only | For those before you were destroyed only | AR فإنما هلك من كان قبلكم: fa-innama ('for ... only') gives the reason for 'leave me be'; 'for' is left out |
| final2 | ibnmajah/1 27 | omission | We used to memorize hadith, when | We used to memorize hadith only when | AR إنما كنا نحفظ الحديث والحديث يحفظ: innama ('only') restricts it to the time when hadith was memorized from the Prophet; 'only' is left out |
| final2 | tirmidhi/1 49 | meaning | When he finished purifying himself | Whenever he finished purifying himself | kana idha faragha: habitual "used to, whenever", not a single occasion |
| pass2 | nawawi/1 24 | addition | were all as devout | were [all] as devout | same Arabic as qudsi/1 17 (kanu 'ala atqa); 'all' is implied |
| pass2 | nawawi/1 24 | addition | were all as wicked | were [all] as wicked | same Arabic as qudsi/1 17; 'all' is implied |
| pass2 | bukhari/1 29 | addition | came to me the next morning | came to me [the next] morning | same Arabic as bukhari/1 47 (ghada); 'the next' is implied |
| pass2 | tirmidhi/1 38 | addition | run water between | run [water] between | khallilu bayna: 'pass between'; 'water' is implied, as in tirmidhi/1 39 |
| pass2 | abudawud/1 20 | addition | one on this grave and one on that | one on this [grave] and one on that | same Arabic as nasai/1 31; 'grave' is implied |
| pass2 | muslim/1 16 | addition | He sat down facing the Prophet | He sat down by the Prophet | same Arabic as nawawi/1 2 (jalasa ila al-nabi) |
| pass2 | bukhari/1 3 | addition | This is the same keeper of secrets | This is the [same] keeper of secrets | hadha al-namus: 'this is the keeper of secrets'; 'same' is implied (pass-2 ruler said no as implied) |
| pass2 | bukhari/1 7 | addition | We are now in a truce | We are [now] in a truce | wa-nahnu minhu fi mudda: 'now' is implied (pass-2 ruler said no as implied) |
| pass2 | bukhari/1 7 | addition | even the king of the Banu al-Asfar | [even] the king of the Banu al-Asfar | 'even' is implied by the emphasis (pass-2 ruler said no as implied) |
| pass2 | bukhari/1 17 | addition | was still in her room | was [still] in her room | wa-l-shamsu fi hujratiha: 'still' is implied (pass-2 ruler said no as implied) |
| pass2 | malik/1 2 | addition | was still in her room | was [still] in her room | same Arabic as bukhari/1 17; 'still' is implied |
| pass2 | bukhari/1 26 | addition | they would draw lots for it. | they would draw lots [for it]. | la-stahamu: 'for it' is implied (pass-2 ruler said no as implied) |
| pass2 | bukhari/1 23 | addition | to draw lots for it, | to draw lots [for it], | yastahimu: 'for it' is implied, as ruled for bukhari/1 26 |
| pass2 | bukhari/1 23 | addition | they would draw lots for it. | they would draw lots [for it]. | la-stahamu: 'for it' is implied |
| pass2 | bukhari/1 24 | addition | to draw lots for it, | to draw lots [for it], | same report as bukhari/1 23 |
| pass2 | bukhari/1 24 | addition | they would draw lots for it. | they would draw lots [for it]. | same report as bukhari/1 23 |
| pass2 | bukhari/1 31 | addition | Allah guided us to it | Allah guided us [to it] | fa-hadana Allah: 'to it' is implied (pass-2 ruler said no as implied) |
| pass2 | nawawi/1 25 | addition | have taken all the rewards | have taken [all] the rewards | bi-l-ujur: 'all' is implied (pass-2 ruler said no as implied) |
| pass2 | nawawi/1 36 | addition | Allah helps His servant | Allah helps the servant | al-'abd: 'the servant'; 'His' is implied (pass-2 ruler said no as implied) |
| pass2 | qudsi/1 27 | addition | What more could we desire | What [more] could we desire | ayya shay'in nashtahi: 'more' is implied (pass-2 ruler said no as implied) |
| pass2 | qudsi/1 40 | addition | and all good is in Your hands | and [all] good is in Your hands | wa-l-khayru: 'all' is implied (pass-2 ruler said no as implied) |
| pass2 | tirmidhi/1 50 | addition | sprinkle some water | sprinkle [some water] | intadaha: 'sprinkle'; 'some water' is implied (pass-2 ruler said no as implied) |
| final2 | abudawud/1 23 | addition | but he called me back until | but he called me [back] until | fa-da'ani: 'called me'; 'back' is implied, not in the Arabic |
| final2 | bukhari/1 42 | addition | walled with stone like | walled [with stone] like | matwiyya ka-tayy al-bi'r: 'cased like the casing of a well'; 'with stone' is implied |
| final2 | bukhari/1 47 | addition | came to me the next morning | came to me [the next] morning | fa-ghada 'alayya: 'came to me in the morning'; 'the next' is implied |
| final2 | ibnmajah/1 28 | addition | your partner in that. | your partner [in that]. | thumma ana sharikukum: 'I am your partner'; 'in that' is implied |
| final2 | muslim/1 38 | addition | counted one on his fingers. | counted one [on his fingers]. | 'aqada wahidatan: 'counted one'; 'on his fingers' is implied |
| final2 | nasai/1 31 | addition | one on this grave and one on that | one on this [grave] and one on that | 'ala hadha wahidan: 'one on this'; 'grave' is implied |
| final2 | nawawi/1 2 | addition | He sat down facing the Prophet | He sat down by the Prophet | jalasa ila al-nabi: 'sat down by/at the Prophet'; 'facing' is implied by the knees, not said |
| final2 | nawawi/1 6 | addition | grazes his flock around | grazes [his flock] around | ka-l-ra'i yar'a: 'grazes'; 'his flock' is implied |
| final2 | nawawi/1 19 | addition | if the whole community gathered | if the [whole] community gathered | law ijtama'at al-umma: 'the community'; 'whole' is implied |
| final2 | qudsi/1 17 | addition | were all as devout | were [all] as devout | kanu 'ala atqa: 'were as devout'; 'all' is implied |
| final2 | qudsi/1 17 | addition | were all as wicked | were [all] as wicked | kanu 'ala afjar: 'were as wicked'; 'all' is implied |
| final2 | muslim/1 47 | addition | withheld from me even a camel's | withheld from me [even] a camel's | law mana'uni 'iqalan: 'withheld a hobbling-cord'; 'even' is implied |
| final2 | tirmidhi/1 39 | addition | run water between | run [water] between | khallil bayna: 'pass between'; 'water' is implied |
| final3 | abudawud/1 15 | addition | go out together to relieve | go out [together] to relieve | Arabic la yakhruju al-rajulan yadribani al-gha'it has no word for 'together' (implied by the dual only): bracket it |
| final3 | abudawud/1 15 | addition | a connected chain to the Prophet | a connected chain [to the Prophet] | lam yusnidhu illa Ikrima: 'to the Prophet' is not in the Arabic: bracket it |
| final3 | abudawud/1 20 | addition | Perhaps their punishment will be lightened | Perhaps it [the punishment] will be lightened for them | la'allahu yukhaffafu 'anhuma: 'punishment' is not said (implicit subject 'it'), 'anhuma = 'for them' |
| final3 | bukhari/1 20 | omission | was kept busy and delayed it [the night prayer] | was kept busy from it [the night prayer] and delayed it | shughila 'anha: 'from it' left out |
| final3 | bukhari/1 20 | omission | Ata spread his fingers apart a little | Ata spread his fingers apart a little for me | fa-baddada li 'Ata': 'li' (for me) left out |
| final3 | bukhari/1 32 | addition | turned his face away | turned his face [away] | wa-hawwala wajhahu "and turned his face": "away" is not in the Arabic (bracket rule) |
| final3 | bukhari/1 41 | addition | Ibn Umar once delayed | Ibn Umar [once] delayed | wa-akhkhara Ibn Umar al-maghrib has no word for "once" (bracket rule) |
| final3 | bukhari/1 45 | addition | I did not go in to see the Prophet | I did not go in to the Prophet | la adkhulu 'ala al-nabi "I would not go in to the Prophet": "to see" not in the Arabic (or bracket it) |
| final3 | bukhari/1 47 | addition | asked permission to enter and I gave it | asked permission [to enter] and I gave it | fa-sta'dhana ... fa-adhintu lahu: "to enter" is implied, not said (bracket rule) |
| final3 | bukhari/1 49 | addition | May my father be your ransom | May my father [be your ransom] | bi-abi anta "with my father, you": "be your ransom" is implied by the idiom, not said (bracket rule) |
| final3 | ibnmajah/1 11 | addition | do not follow other paths | do not follow [other] paths | wa-la tattabi'u al-subula "do not follow the paths": "other" not in the Arabic (bracket rule) |
| final3 | ibnmajah/1 25 | addition | "Tell us something from | "Tell us [something] from | Arabic haddithna 'an rasul Allah has no word for "something"; added words go in brackets. |
| final3 | ibnmajah/1 27 | addition | both the wild camel and the tame one | both the wild [camel] and the tame one | al-sa'b wa-l-dhalul = "the unruly and the docile"; "camel" is not in the Arabic and must be bracketed. |
| final3 | ibnmajah/1 46 | meaning | Do not let the time seem long to you | Do not let the time grow long for you | la yatulanna 'alaykum al-amad = "let not the time grow long for you"; "seem" is not in the Arabic; ala also dropped. |
| final3 | ibnmajah/1 46 | addition | promise his child something and then | promise his child [something] and then | la ya'id al-rajul sabiyyahu: no object in the Arabic; "something" must be bracketed. |
| final3 | malik/1 2 | addition | before it had climbed out of it | before it had climbed [out of it] | qabla an tazhara = "before it rose/appeared [up the wall]"; "out of it" is not in the Arabic and must be bracketed. |
| final3 | malik/1 4 | addition | the women would go home wrapped | the women would leave wrapped | fa-yansarifu al-nisa' = "the women would depart"; "home" is not in the Arabic. |
| final3 | malik/1 12 | addition | late, well after midday | late, [after midday] | bi-'ashiyy = "in the late part of the day"; "well after midday" is gloss, and "well" adds emphasis the Arabic lacks. |
| final3 | malik/1 13 | meaning | came out and led the Friday prayer | came out and prayed the Friday prayer | wa-salla al-jumu'a = "and prayed the Jumu'a"; "led" is not said (if kept, bracket it: "[led]"). |
| final3 | malik/1 13 | addition | this is the father of Abu Suhayl speaking | [this is] the father of Abu Suhayl [speaking] | qala Malik walid Abi Suhayl = "Malik said: the father of Abu Suhayl"; "this is ... speaking" is added unbracketed. |
| final3 | malik/1 13 | addition | Then we would go home after | Then we would return after | thumma narji'u = "then we would return"; "home" is not in the Arabic. |
| final3 | malik/1 13 | omission | take the midday rest | take the forenoon rest | fa-naqilu qa'ilat al-daha' = "take the nap of the forenoon (duha)"; "midday" loses al-daha' (the point: the nap usually taken in the forenoon, taken after Friday prayer). |
| final3 | malik/1 25 | addition | woke with a start | was startled | fa-fazi'a = "was alarmed/startled"; "woke" is not in the Arabic (if kept, "[woke] with a start"). |
| final3 | muslim/1 16 | addition | and then confirming what he said | and confirming what he said | yas'aluhu wa-yusaddiquhu = "he asks him and confirms him"; "then" is added. |
| final3 | muslim/1 23 | addition | Five prayers in each day and night | Five prayers in the day and night | AR fi l-yawm wa-l-layla 'in the day and the night': no word for 'each' |
| final3 | muslim/1 25 | omission | claimed that you say Allah has sent you | claimed to us that you say Allah has sent you | AR fa-za'ama lana 'claimed to us': 'to us' (lana) left out |
| final3 | muslim/1 39 | addition | tell it to those behind you | tell it to [those] behind you | AR akhbiru bihi min wara'ikum 'of/from behind you' has no relative 'those' (Abu Bakr's variant man wara'akum is the one with 'whoever'); the added word should be bracketed so the noted variant stays distinct |
| final3 | nasai/1 4 | meaning | and then sent Mu'adh ibn Jabal after him | and then Mu'adh ibn Jabal followed him | AR thumma ardafahu Mu'adhu bnu Jabal: Mu'adh is the subject (nominative), 'then Mu'adh followed him'; the English makes the Prophet the one who sends |
| final3 | nasai/1 7 | addition | ordered them to use the tooth-stick | ordered them [to use] the tooth-stick | AR la-amartuhum bi-l-siwak 'ordered them with the tooth-stick': 'to use' is implied, not said |
| final3 | nasai/1 30 | addition | Their companion forbade them from doing so | Their companion forbade them [from doing so] | fa-nahahum sahibuhum: 'their companion forbade them'; 'from doing so' is not in the Arabic (bracket rule) |
| final3 | nasai/1 40 | addition | command the use of three stones | command [the use of] three stones | ya'muru bi-thalathati ahjar: 'commanded three stones'; 'the use of' is not in the Arabic; bracket it if kept: 'command [the use of] three stones' |
| final3 | nawawi/1 3 | addition | built on five things | built on five [things] | buniya al-islam 'ala khams: 'on five'; 'things' not in the Arabic (bracket rule) |
| final3 | nawawi/1 24 | addition | stood together on one plain | stood on one plain | qamu fi sa'id wahid: 'stood on one plain'; 'together' is not in the Arabic (bracket it if kept) |
| final3 | nawawi/1 24 | omission | and then repay you in full | and then repay you in full for them | thumma uwaffikum iyyaha: 'then repay you them in full'; the object iyyaha (the deeds) is left out |
| final3 | nawawi/1 32 | addition | It has several routes | It has routes | wa lahu turuq: 'it has routes'; 'several' not in the Arabic (bracket rule) |
| final3 | nawawi/1 33 | addition | the burden of proof is on the claimant | the proof is on the claimant | al-bayyina 'ala al-mudda'i: 'the proof/evidence is on the claimant'; 'burden of' not in the Arabic (or '[the burden of] proof') |
| final3 | qudsi/1 6 | addition | Then he will be ordered away and dragged on his face until he is thrown into the Fire. Then a man who acquired | Then he will be ordered [away] and dragged on his face until he is thrown into the Fire. Then a man who acquired | thumma umira bihi fa-suhiba: 'orders were given about him and he was dragged'; 'away' not in the Arabic (1st of 3) |
| final3 | qudsi/1 6 | addition | Then he will be ordered away and dragged on his face until he is thrown into the Fire. Then a man to whom | Then he will be ordered [away] and dragged on his face until he is thrown into the Fire. Then a man to whom | thumma umira bihi fa-suhiba: 'away' not in the Arabic (2nd of 3) |
| final3 | qudsi/1 6 | addition | in which You love money to be spent | in which You love [money] to be spent | tuhibbu an yunfaqa fiha: 'You love [that] it be spent on'; 'money' not in the Arabic (bracket rule) |
| final3 | qudsi/1 6 | addition | Then he will be ordered away and dragged on his face, and then | Then he will be ordered [away] and dragged on his face, and then | thumma umira bihi fa-suhiba: 'away' not in the Arabic (3rd of 3) |
| final3 | qudsi/1 7 | omission | on a mountain peak | on the top of a mountain crag | fi ra's shaziyyat al-jabal: 'on the head (top) of a crag of the mountain'; shaziyya (jutting rock/crag) not rendered |
| final3 | qudsi/1 13 | addition | only a little time will pass before | only a little [time] will pass over you before | la ya'ti 'alayka illa qalil: 'only a little will come upon you'; 'time' not in the Arabic (bracket rule) and 'alayka ('upon you') left out |
| final3 | qudsi/1 17 | addition | stood together on one plain | stood on one plain | qamu fi sa'idin wahid = "stood on one plain"; "together" is not in the Arabic (one plain already says it) and is not bracketed |
| final3 | qudsi/1 21 | addition | gave his word in My name | gave [his word] in My name | a'ta bi = "gave by Me"; "his word" is implied, not said, so it needs brackets |
| final3 | qudsi/1 21 | addition | got the full work from him | got [the work] in full from him | fa-stawfa minhu = "took full [due] from him"; "work" is not in the Arabic |
| final3 | qudsi/1 35 | person | And so it continues until the dawn shines | And He continues so until the dawn shines | fa-la yazalu kadhalika: masculine 3rd singular, its subject is the Lord of the hadith ("He remains so"), not an impersonal "it" |
| final3 | qudsi/1 36 | addition | If only we could find someone to intercede for us with our Lord | If only we sought intercession with our Lord | law istashfa'na ila rabbina = "if only we sought intercession with our Lord"; "find someone" is added, not bracketed |
| final3 | tirmidhi/1 23 | addition | until a third of the night had passed | until a third of the night [had passed] | ila thuluthi al-layl = "until a third of the night"; "had passed" is implied, not said |
| final3 | tirmidhi/1 24 | addition | poured water over it | poured [water] over it | hatta yufrigha 'alayha = "until he pours over it"; "water" is not in the Arabic |
| final3 | tirmidhi/1 27 | addition | blow the water out of your nose | blow [the water] out of your nose | fa-ntathir alone; "the water" is implied, not said: bracket it |
| final3 | tirmidhi/1 27 | addition | the bath after major impurity (janaba) | [the bath after] major impurity (janaba) | al-wudu' wa-l-janaba: the source says only "janaba"; "the bath after" is the translator's |
| final3 | tirmidhi/1 38 | addition | one runs water between one's toes | one runs [water] between one's toes | annahu yukhallilu asabi' rijlayhi: no word for water; bracket it as in the saying above |
| final3 | tirmidhi/1 38 | addition | He runs water between the fingers | He runs [water] between the fingers | yukhallilu asabi' yadayhi wa-rijlayhi: no word for water; bracket it |
| final3 | tirmidhi/1 44 | addition | performed ablution washing each part three times | performed ablution [washing each part] three times | tawadda'a thalathan thalathan: "washing each part" is implied, not said: bracket it |
| final3 | tirmidhi/1 44 | addition | ablution is valid washing each part once | ablution is valid [washing each part] once | yujzi' marratan marratan: "washing each part" is not in the Arabic: bracket it |
| final3 | tirmidhi/1 46 | addition | performed ablution washing each part once | performed ablution [washing each part] once | tawadda'a marratan marratan: "washing each part" is not in the Arabic: bracket it |
| pass2 | qudsi/1 17 | omission | then repay you in full. So | then repay you in full for them. So | thumma uwaffikum iyyaha: 'repay you in full for them', as in nawawi/1 24, which has the same Arabic |
| pass2 | malik/1 12 | meaning | late, [after midday]. | late in the day [bi-'ashiyy: once the sun has passed its height]. | yusalluna al-zuhr bi-'ashiyy: 'ashiyy is the part of the day after the sun passes its height; '[after midday]' was a vague gloss for it |
<!-- /translate:report hadith-en-ai -->
