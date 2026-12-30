# How our AI translations are made and checked

This is for anyone who doubts AI translation and wants to check the work rather than take our word for it.
The short public version is at <https://versesacross.com/about/ai-translations>.

## Start here: the notes and logs are public

An AI-translated verse can carry a translator's note: what we chose, why, and, where the logs have them, the source
words, the earlier draft and other renderings. Notes exist only where there was a real choice or correction, not on
every verse. There are 1,597 notes, covering 1,633 verse references, across the 13 texts. (The message of the
commit that added them says "1,353 notes"; 1,353 is the count of verse references, not of notes.)
They were written by AI from the working logs, and no human translator has checked them.

In the reader a noted verse has a small "tn" mark. It is on in Advanced mode and off in Simple mode (Settings has the
switch). The notes are in [data/translation-notes/](data/translation-notes/).

Separately, on 14 Bibles that are **not** AI translations (66-book canon), you can see the Hebrew or
Greek word behind a translated word, with its Strong's dictionary definition: KJV, ASV, WEB, BSB, BBE, Louis Segond
1910, Luther 1912, Reina-Valera 1909, Diodati, the Russian Synodal, Bíblia Livre, Chinese Union (simplified), and the
Hebrew and Greek texts themselves. Our AI translations mostly do not have this yet (one pilot, below). Some of those word tags come from
publishers or earlier projects. Those for WEB, ASV, BBE, Segond, Diodati, Synodal, Bíblia Livre and the Chinese Union
are our own machine alignment. It can be off by a word. It was scored against
[answer keys](scripts/strongs-answer-key.json) that were written by AI or copied from the KJV's own tags, and not
reviewed by a person. See "Word study data" in
[LICENSES.md](LICENSES.md).

**Word links for an AI translation (pilot, December 29).** In our Spanish AI translation of 1 Maccabees, about 95% of
the words (95.1% of the Spanish words; 94.0% of the 18,378 Greek words) are linked to the Greek word they translate,
from Brenton's Septuagint, with a dictionary form, a number and a definition: Strong's numbers where the word has one
(1,226), STEPBible's extended numbers (264; CC BY 4.0), and our own VA-G numbers (220, mostly names; their short
definitions are written by AI). With the # switch on, a number follows each linked word; a tap on it opens the card.
These links are AI-made and AI-checked, one model family; no person has checked them. Against a bar frozen before any
check, the checkers caught 40 of 40 planted wrong links; the first 100-verse sample failed (7 wrong links), every verse
was read again, and the second sample passed (1 wrong). Rulers differ at the edges, and a stricter count (3 to 5) would
have failed the bar. Record: [docs/wordlinks-rvr1909-ai-deut-1ma.md](docs/wordlinks-rvr1909-ai-deut-1ma.md); data:
[data/wordlinks/](data/wordlinks/); plan for the other texts: [docs/word-numbers-plan.md](docs/word-numbers-plan.md);
on the site: [versesacross.com/about/ai-translations#word-links](https://versesacross.com/about/ai-translations#word-links).

## What is AI-made

Thirteen texts. Claude (Anthropic's AI model) translated all of them. Each is a separate version, labelled
"AI translation", and never mixed into a human translation.

| Id | Text | Into | Translated from |
|---|---|---|---|
| `rvr1909-ai-deut` | Deuterocanon, in the style of the Reina-Valera 1909 | Spanish | Greek Septuagint, Brenton's edition |
| `lsg1910-ai-deut` | Deuterocanon, in the style of Louis Segond 1910 | French | same |
| `luther1912-ai-deut` | Deuterocanon, in the style of Luther 1912 | German | same |
| `diodati-ai-deut` | Deuterocanon, in the style of Diodati (1885) | Italian | same |
| `synodal-ai-deut` | Deuterocanon, in the style of the Synodal Bible | Russian | same |
| `ai-meq` | 1-3 Meqabyan (Ethiopian canon) | English | Ge'ez, Beta maṣāḥǝft |
| `ai-sin` | Sinodos, three parts (Ethiopian canon) | English | Ge'ez, Beta maṣāḥǝft |
| `ai-gal` | The Testament in Galilee, ch. 1-11 | English | L. Guerrier's French (1913), itself from Ethiopic |
| `ai-qal` | Qalēmentos (Ethiopic Clement), books 1-3 | English | S. Grébaut's French (1911-1928), itself from Ethiopic |
| `ai-men` | Mencius | English | Classical Chinese, Project Gutenberg #24178 |
| `ai-popol` | Popol Vuh | English | Ximénez's Spanish, ed. Scherzer (Vienna 1857) |
| `ai-hnz` | Huainanzi | English | Classical Chinese, zh.wikisource.org |
| `hadith-en-ai` | Hadith, book 1 of nine collections (a trial) | English | Arabic, the open hadith-api project |

"Deuterocanon" here means Tobit, Judith, Wisdom, Sirach, Baruch (with the Letter of Jeremiah) and 1-2 Maccabees,
4,082 verses. The Greek additions to Esther and Daniel are not included.

Our bar for calling any of these final is approval by at least two fluent speakers, or by a qualified consultant.
**None has had that.** Treat every one as a draft. No human translator has checked any of them.

## The method

Our [written standard](docs/ai-translation-standard.md) (the records call it `ai-translation-standard`) is modelled on
the Basic Principles and Procedures of the Forum of Bible Agencies International.
We do not meet all of those principles: there are no mother-tongue translators, no community testing and no consultant
review. The standard was written on December 29, 2026, **after** these texts had been drafted. The checks below could be
applied afterwards. The advance brief could not.

1. **Brief.** A written brief should be kept before translating: audience, style, source edition, key terms. For these
   texts the record is uneven:
   - **Kept:** the Huainanzi's [glossary and style guide](docs/huainanzi-glossary.md). It was committed together with
     the translation, so git does not show that it came first.
   - **Kept privately (not in the repository):** Italian and Russian. Their conventions are written into the records.
   - **Not kept:** Spanish, French and German (a brief was used; the records keep the conventions). Meqabyan, Sinodos
     and Galilee (a first brief was used; what is on record is the policy written for the second pass). Qalēmentos
     (the policy is written down; there is no separate brief). The website calls the last four "Thin": only a short
     policy is on record. Its "Written brief: Yes" means a brief was written and its rules are on record, kept or not.
   - **Thin:** hadith (the rules are recorded only briefly, in the commit that added it).
   - **None recorded:** Mencius and Popol Vuh.
2. **Translation** from the source listed above. Where that source is itself a translation (French or Spanish), the
   result is a translation of a translation.
3. **Full review.** A fresh Claude reviewer, not the translator, reads each verse against the source.
   The hadith had it last, twice (evening of December 29, US Eastern; December 30 UTC), but its final samples
   failed the bar, so it is still listed as a sample.
4. **Planted errors.** To test the reviewers, about 40 errors (dropped negations, changed numbers and names, cut
   clauses, changed persons) are hidden in the copy they read. The pass mark is 90%. Planted errors are easier to find
   than real ones, so a high score shows the reviewers read the text, not that they miss nothing. Not every text had
   this.
5. **A second model family.** A local model that is not Claude looks for mismatches: translategemma (Google's Gemma
   family) translates non-English texts back to English without seeing the source, and a script compares that with
   Brenton's English Septuagint; gemma4 or qwen3.5 (Alibaba's Qwen family) reads source and English side by side. A
   Claude reviewer rules on each flag. For Ge'ez we found no local model that reads it reliably, so **Meqabyan and the
   Sinodos have no cross-family check.**
6. **Slant check.** One reviewer reads disputed or doctrine-sensitive verses only, looking for theological, political
   or cultural tilt.
7. **Rulings.** For the full review and slant check, a second Claude reviewer rules yes or no on proposed changes. The
   coordinating Claude session added some changes of its own.
8. **Final random sample.** A new Claude reviewer reads 200 random verses (or the whole text if smaller). The bar: at
   most 2 meaning errors. More means every verse is read again. Not every text had this step (see the table).
9. **Notes and records.** Changes are logged, and real choices become translator's notes.

**Not done for the 13 texts**, although the standard asks for them:

- **Memory-echo check:** testing whether the AI was repeating a published translation from memory. Some translators
  were told not to; nobody tested it.
- **Key-terms table:** each term with its one rendering and the reason. Only the Huainanzi has a glossary. Some other
  records list conventions for terms and names, not a full table.
- **Genre and feeling check:** no separate check that poetry stays poetry and the tone matches.
- **Strong's drift check:** matching key words to the Hebrew and Greek numbers to flag drift. It is not built.

So: the translator, the reviewers, the rulers and the final reader are all the same model family. Their blind spots
may line up. Step 5 helps, but it is a small local model and does not replace a human.

## Results

### Reading against the source

| Text | Units | Every one read? | Planted errors caught | Before the Dec 29 pass |
|---|---|---|---|---|
| Spanish | 4,082 | Yes | 39/40 | 665 verses read in whole chapters (see below) |
| French | 4,082 | Yes | 40/40 | 791 read in the first pass |
| German | 4,082 | Yes | 39/40 | 790 read in the first pass |
| Italian | 4,082 | Yes (Dec 28) | not tested | a sample found 2.8% errors, so the rest was read |
| Russian | 4,082 | Yes (Dec 28) | 77/77 | 39 errors fixed |
| Meqabyan | 1,385 | Yes | not tested | 70 verses changed; a spot-check of 40 then found 2 errors and 7 minor slips |
| Sinodos | 212 | Yes | not tested | 20 changed |
| Galilee | 16 | Yes (a lighter pass) | not tested | 5 changes |
| Qalēmentos | 552 | Yes | not tested | 31 changes |
| Mencius | 259 | Yes | 39/40 | no second reading recorded |
| Popol Vuh | 160 | Yes, three times | 39/40 (first reading) | no second reading recorded |
| Huainanzi | 819 | Yes | **33/40: below the bar** | no verse-by-verse check recorded |
| Hadith | 413 | Yes, twice (Dec 29-30), but no final sample passed: **still "Sample"** | 39/40 | about 190 of 413 reports read |

The first Spanish record gives 791 verses. That total includes a check of names across the Maccabees; only 665 were
read in full, so the December 29 pass read the other 3,417.

### The December 29 pass

"Changes" counts every edit, large and small. It matches the rows in each text's `applied.tsv`. Changes are not all
errors. "Final sample" counts confirmed meaning errors.

| Text | Cross-family: read / flagged / changes | Changes, all steps | Final sample |
|---|---|---|---|
| Spanish | all / 355 / 4 | 57 | 1 in 200 (passed) |
| French | all / 375 / 6 | 72 | 2 in 200 (passed) |
| German | all / 390 / 4 | 79 | 1 in 200 (passed) |
| Italian | random 1,200 / 111 / 1 | 2 | 0 in 200 (Dec 28) |
| Russian | random 1,200 / 103 / 2 | 4 | 0 in 200 (Dec 28) |
| Meqabyan | **none possible** | 5 | not run |
| Sinodos | **none possible** | 26 | not run |
| Galilee | all / 0 / 0 | 1 | not run |
| Qalēmentos | all / 27 / 3 | 8 | not run |
| Mencius | all / 73 / 1 | 47 | 2 in 200 (passed) |
| Popol Vuh | all / 54 / 1 | 367 | **8 (failed), 8 (failed), 1 (passed)** |
| Huainanzi | random 300 / 147 / 2 | 54 | 2 in 200 (passed) |
| Hadith | all / 102 / 2 | 229 | **3, 14 and 52 (all failed)**; 3, 3 and 4 more ruled MINOR |

### What went wrong, and what is still open

- **Huainanzi** missed the planted-error bar (33 of 40), even after the batches with a missed error were read again.
  Subtle errors may remain, mostly dropped negations, cut clauses and changed persons. Two of its reviewers also opened
  the translation files instead of reading only their packet, so those batches were not blind.
- **Popol Vuh** failed the final sample twice. It passed after every paragraph had been read a third time. Its first
  draft needed many corrections. In that last round the coordinator gave the ruler its own wording of "meaning error",
  then withdrew it before the ruler started.
- **Hadith** had its full check last, with its own bar frozen first, and **has not passed it**; the methods page
  keeps "Sample". Round 1: every report read against the Arabic by 5 reviewers (69-102 reports each; 39 of 40
  planted errors caught); the final sample had **3 meaning errors** (we first scored it 1 and a pass, by taking the
  ruler's MINOR labels as given; a review found two were not "a particle or nuance"). Round 2: every report read
  again by 15 reviewers (7-35 each); the new sample was ruled 1 error, but its ruler let pass English words the
  Arabic only implies, which the full pass had counted as errors; counted the same way it had **14**. Round 3, a new
  sample only, with that bracket rule given to reviewers and ruler word for word: **52**, nearly all such
  unbracketed words. Those were fixed (229 changes in all), but only in the reports each sample held: the other
  213 reports were not read again with the bracket rule given word for word, and likely hold more such words. No
  sample has met the bar. These were fast AI reads:
  each reviewer's whole run took between about half a minute and two and a quarter minutes. Taqwa is still rendered
  several ways ("be mindful of", "fear", "beware", "guard against"); that is an open question, listed in the record,
  not decided. The chains of narrators are shortened and repeated reports summarised.
- **Meqabyan and Sinodos** rest on Claude reading Ge'ez, with no outside check.
- **The final-sample bar** counts meaning errors. Grammar, style, and fixes a ruler marked "MINOR" are not counted
  (they are still fixed). That judgment is Claude's. For the texts checked on December 29 the exact rule is in the
  pipeline code, not in the bar's wording; the hadith's full-check bar states it ("a particle or nuance that does not
  change what is said"), and its rule prompts, published beside its findings, give the rulers those words. You can
  re-judge every ruling from the findings files.
- **Zero errors in a sample of 200** puts the remaining rate at about 1.5% or less (95% confidence), for errors that
  reviewer can see. It does not mean there are none.

## Source texts and textual criticism

We translate from named editions held as files. We are not making a critical edition, and we do not claim expert
textual criticism. Where we noticed a problem in a source, this is what we did:

- 1 Maccabees 10:82: the Greek we use has φάραγγα ("ravine") where φάλαγγα ("phalanx") is evidently meant. All five
  translations follow the sense, with a chapter note. At 6:38 the same word appears; the French reads "phalanx" and the
  others keep "ravines".
- Elsewhere in the Deuterocanon the policy is to translate the Greek on disk, give other readings in chapter notes, and
  where there is an evident slip, keep the sense and say what the Greek has. Judith 2:5 has 120,000 horsemen, as this
  Greek does; Brenton's English has 12,000.
- The Mencius file from Project Gutenberg is damaged in places. There the English follows the received text, **not the
  file**. The [record](docs/mencius-second-pass.md) lists places.
- The Huainanzi transcription names no base edition. We corrected a few characters; it was not re-checked against a
  printed edition in this pass.
- The Ge'ez is translated as it stands (an obvious one-letter slip may be read as meant). Suggested corrections go in
  chapter notes.

A scholar or publisher should expect to find things here that we missed. Fluent human review is the gate, and it has
not happened yet.

## How to check us

| What | Where |
|---|---|
| Per-verse translator's notes | `data/translation-notes/<id>.json` |
| Every change in the Dec 29 pass | `docs/translation-logs/<id>/applied.tsv` |
| Proposals and rulings, including rejected ones | `docs/translation-logs/<id>/*-findings.tsv` |
| The records: pass bar, results, earlier passes | `docs/gap-fill-deut-{es,fr,de,it,ru}.md`, `docs/*-second-pass.md` |
| Numbers shown on the website | [src/lib/ai-translation-checks.json](src/lib/ai-translation-checks.json) |
| Pipeline code, including reviewer prompts and the sampling seed | [scripts/translate/](scripts/translate/) |
| The translations | `data/texts/`, and `data/ai-translations/` for the Deuterocanon, Ethiopian texts and Huainanzi |

Records for Meqabyan, Sinodos and Galilee are in `docs/ethiopian-b2-second-pass.md`; Qalēmentos is in
`docs/ethiopian-clement-second-pass.md`.

What you **cannot** check from this repo:

- The planted-error answer keys, review packets and working state are not committed. The caught counts are our report.
- The wording of the hadith's bar was corrected after it was frozen: it first said the text had been "read in full",
  which was wrong. The criteria did not change.
- Each record says its pass bar was frozen before any check ran. The bars, logs and results were committed together,
  so git history does not prove the order.
- You cannot replay a run from a clone: the pipeline needs local files and local models.

The most direct test needs none of our records: pick verses at random and compare them with the source.

### Report an error

Open a verse on the site and choose "Report it" in its menu, use the feedback button on the
[methods page](https://versesacross.com/about/ai-translations), or open an issue in this repository. Say which verse,
what the source says and what you think it should say.

## Licences

- **AI translations from public-domain sources: CC0 1.0** (Spanish, French, German, Italian and Russian
  Deuterocanon, Galilee, Qalēmentos, Mencius, Popol Vuh). We ask, but do not require, that you keep the
  "AI translation" label and credit Verses Across.
- **From share-alike sources: CC BY-SA 4.0** (Meqabyan, Sinodos, Huainanzi).
- **The hadith translation** is not offered for reuse outside the site.
- **Our corrections to public-domain texts, our word alignments and our verse maps: CC0 1.0.** This covers our work
  only, not the underlying texts. Corrections to share-alike texts stay share-alike. Old Testament numbers in the
  alignments come from the Open Scriptures Hebrew Bible (CC BY 4.0, credit required), and tag files carrying the
  Bíblia Livre's words keep its CC BY 4.0.

[LICENSES.md](LICENSES.md) has the exact terms.
