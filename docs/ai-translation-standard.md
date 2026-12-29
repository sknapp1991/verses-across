# Our standard for AI translations

Written December 29, 2026. It applies to every Verses Across AI translation, of scripture or of a classic text, before
and after it goes live.

It was written after our first 13 AI translations had been drafted, so not every text meets every rule. What was
actually done for each is in [METHODS.md](../METHODS.md).

## The standard for human teams

The Forum of Bible Agencies International (FOBAI) publishes "Basic Principles and Procedures for Bible Translation"
(1999, updated 2006 and April 2017): <https://forum-intl.org/resources/translation-standards/>. In short, and in our
words:

1. Be accurate: no loss, change, distortion or embellishment of meaning.
2. Carry feelings and attitudes, not just information.
3. Keep the variety of forms: poetry as poetry, narrative as narrative.
4. Keep the historical and cultural setting; add background notes where readers need them.
5. Let no political, ideological or theological agenda distort the text.
6. Change the form where accuracy needs it (idioms, grammar).
7. Translate from the original languages. Reliable other translations may serve as go-betweens.
8. Know who the translation is for and what kind fits them (formal or common language).
9. Translators work into their own mother tongue, or mother-tongue speakers stay involved as much as possible.
10. Train mother-tongue speakers.
11. Test it in the community: does it read accurately, clearly and naturally?
12. Assess it through a qualified consultant review "or equivalent process".
13. Pick the right medium.
14. Review it periodically and revise when needed.
15. Involve the local churches and the wider community.
16. Partner with others who share the goals.

We found no agreed standard for AI-drafted translations. SIL's AQuA tool uses AI only to flag problems of accuracy,
naturalness and clarity for people to decide. So we take the human standard above, let AI do the labour, and say plainly
which steps AI did. We are not members of FOBAI, and it has not reviewed or endorsed our work.

## Our rules

The numbers in brackets are the principles each rule stands in for.

### Before translating

- **A brief, written and kept before any verse is drafted (1-8).** It covers the audience and register, the
  public-domain style model if there is one, the source text and edition, the key terms, genre rules and the note
  policy. It is saved in the repository next to the output. A brief written afterwards is a reconstruction, not a
  record. Its status is recorded as one of: kept; kept privately (not in the repository), which falls short of this
  rule; not kept; thin; none recorded.
- **Translate from the original language (7).** If we go through another language, we name it on the page. (For the
  Deuterocanon the Greek Septuagint counts as the source. The Qalēmentos and the Galilee discourse are translations of
  French translations, and our Popol Vuh is a translation of Ximénez's Spanish. The page says so.)
- **A key-terms table (1, 5):** divine names, covenant words and so on, each with one chosen rendering, used the same
  way everywhere, with the choice explained. (Not yet run on the first 13 texts; only the Huainanzi has a glossary.)

### Checking

- **Full check (1, 12):** every verse is read against the source by a reviewer that did not draft it. A sample is only
  used to decide whether a full pass is needed. It never replaces one.
- **Freeze the pass bar first.** The pass mark is written into the record before any check runs, and is not moved after
  results are seen. The bars in use: reviewers catch at least 90% of about 40 planted errors (if not, the batches with a
  missed error are read again by new reviewers); a final random sample of 200 verses has at most 2 meaning errors (1%)
  (if more, every verse is read again); every flag from the second-model and slant checks is ruled on, and every
  confirmed error is fixed and counted. For a text already read in full, only those last two checks are run, and more
  than 1% confirmed errors means another full pass.
- **Planted errors:** known errors are hidden to test the reviewers before their "nothing found" is trusted. Planted
  errors are easier than real ones, so even a perfect score shows the reviewers were reading, not that they miss
  nothing. We say so wherever we quote the number.
- **Final sample:** a new reviewer reads a random 200 verses, and we publish the count.
- **A different model family.** The drafter and reviewers are usually the same model, so their blind spots can line up.
  Where possible one checker is a different model family. Where it is not possible, we say so.
- **Back-translation (11, 12):** a separate model translates the draft back into English without seeing the source, and
  a comparison flags drift.
- **Memory-echo check:** look for verses copied from a well-known existing translation instead of translated.
  (Not yet run on the first 13 texts.)
- **Genre, feeling and notes (2-4):** poetry stays poetry, tone matches, and background notes stay in notes, not in the
  text. (Not yet run as a check on the first 13 texts.)
- **Slant check (5):** one reviewer looks only for theological, political or cultural tilt in the disputed verses.
- **Copyright:** never translate from, or check from memory against, a text that is all rights reserved or licensed
  NC-ND. Such texts may only be used to measure overlap, and only numbers are printed, never their words.
- **Planned, not yet built (not yet run on the first 13 texts):** for scripture, align the draft's key words to the
  Hebrew and Greek Strong's numbers and flag terms that drift.

### After

- **Label:** "AI translation, checked by AI reviewers against the source; no human translator has checked it", until a
  fluent human has. The methods page lists for each text: whether a brief was kept, how much was checked, the
  planted-error result and the final-sample result.
- **It stays a draft (9, 11, 12, 15)** until at least two fluent speakers (native ideally, a community or church group
  best) have read and approved it, or a qualified consultant has. Then the label says who reviewed it.
- **Planned:** languages we have no other Bible to compare against are to go in a separate "Unreviewed AI draft" area,
  not in the main reader or its counts, until the two-speaker rule is met. That area is not built.
- **Corrections (14):** there is an open way to flag a bad verse. Every report gets an answer, and fixes are logged.
- **Periodic review (14), planned:** once a year, or when a better source or reviewer turns up. None has happened yet.

### Public claims

Claim only what the records show, with numbers. Never say "every" unless every one passed the same step.

## Translator's notes

Only real choices get a note, never every verse. A note can hold the source words, the rendering chosen, the earlier
draft, other renderings and a one-line reason. Notes are built only from logs that exist, never reconstructed from
memory. They are written by AI and shown as such. The files are in `data/translation-notes/`.

## The tools

`scripts/translate/run.mts` runs the steps in order: brief status, frozen bar, draft, planted errors, full check,
second-model pass, slant check, rulings, applying fixes, final sample (and further full passes if it fails), notes and
report. The planted-error answer key is kept outside the repository.
