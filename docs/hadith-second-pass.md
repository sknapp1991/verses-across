# Hadith (book 1 of nine collections): AI translation (hadith-en-ai), second pass (Dec 2026)

The record of the checks run on our AI translation of the Hadith (book 1 of nine collections) from the Arabic (scripts/translate/run.mts; standard: the ai-translation-standard skill). Brief: thin (the rules are recorded only in brief, in the commit that added it).

## What was done (Dec 29)

Run with `npx tsx scripts/translate/run.mts hadith-en-ai` (the ai-translation-standard skill). This pass ran only the
two checks below. **A correction to the frozen bar's wording:** it first said the text was "already read in full"; that
was wrong, and the wording below now says so (the bar's criteria are unchanged). The record (the commit that added it) shows about 190 of the 413 reports reviewed against the Arabic, so a full
verse-by-verse check, with planted errors and a final sample, is still to do. The methods page keeps "Sample".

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

<!-- translate:bar hadith-en-ai -->
### Second pass (Dec 29): the frozen pass bar

Pass bar, frozen 2026-12-29 18:36 UTC, before any check of this pass ran (this pass: the cross-family and slant checks only; read against the source before this pass: about 190 of the 413 reports, a sample) [wording corrected Dec 29: it first said "on a text already read in full", which was wrong; the criteria below are unchanged]: every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted; if the confirmed errors exceed 1% of the verses, the text gets another full verse-by-verse pass. The bar is not moved after results are seen.
<!-- /translate:bar hadith-en-ai -->

<!-- translate:report hadith-en-ai -->
### Second pass (Dec 29): results (written by scripts/translate/run.mts)

```json
{
 "version": "hadith-en-ai",
 "updated": "2026-12-29",
 "brief": "thin",
 "verses": 413,
 "bar": "Pass bar, frozen 2026-12-29 18:36 UTC, before any check of this pass ran (this pass: the cross-family and slant checks only; read against the source before this pass: about 190 of the 413 reports, a sample) [wording corrected Dec 29: it first said \"on a text already read in full\", which was wrong; the criteria below are unchanged]: every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted; if the confirmed errors exceed 1% of the verses, the text gets another full verse-by-verse pass. The bar is not moved after results are seen.",
 "priorChecked": 0,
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
 "rounds": []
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
<!-- /translate:report hadith-en-ai -->
