# Word numbers for our other texts (a Strong's-style system beyond the KJV canon)

The owner's ask, Dec 29 2026: "equivalent of numbers system in similar structure to strongs concordance for all the other texts
as best as it possibly be", shown the way the Strong's Bibles already are: "click the number next to it or either or".

So in any text we carry, a reader can tap a word, or the small number after it, and see the original-language word
behind it, its dictionary form (lemma), a number that is the same everywhere that word appears, and a definition from a
named, openly licensed dictionary. The pilot is 1 Maccabees in our Spanish AI Deuterocanon (`rvr1909-ai-deut`),
linked to Brenton's Greek Septuagint. Its record, with the frozen pass bar and the real results:
`docs/wordlinks-rvr1909-ai-deut-1ma.md`.

## What the reader sees (pilot)

- The "#" switch (column header, Aa panel, Settings: "Original-word numbers") that already shows Strong's numbers in
  the KJV, RVR 1909 and the rest now also shows them in the RVR 1909 column's 1 Maccabees, which is our AI Spanish
  translation (the column shows it in place of the book the RVR 1909 lacks).
- Tap a number (any mode), or tap a word in Words mode (Advanced): the word card shows "In this verse's Greek:
  ἐπάταξε (from πατάσσω)", then the dictionary entry: lemma, transliteration, the number ("Strong's G3960",
  "Extended Strong's G20013", or "Verses Across VA-G0004"), the definition and where it comes from, how this
  translation renders the word in the book (named as "AI Spanish", not the RVR 1909), and the line "AI-made,
  AI-checked word links; no person has checked them yet (see methods)". The hover tip on a desktop says the same.
- The same word lights up across the versions on screen that carry numbers, as for the Strong's Bibles.

## The data format (language-agnostic)

Source of truth, one file per translation and book: `data/wordlinks/<version>/<book>.json`.

```
{ "schema": 1, "version": "rvr1909-ai-deut", "book": "1ma",
  "source": { "version": "greek", "lang": "grc", "edition": "Brenton's Septuagint Greek (public domain)" },
  "target": { "version": "rvr1909-ai-deut", "lang": "es" },
  "ids": "...which numbering namespaces are used...", "made": "...", "check": "...",
  "verses": {
    "1:1": { "h": "<hash of the translation's verse>", "sh": "<hash of the source verse>",
             "src": [["ΚΑΙ","καί","G2532"], ["ἐγένετο","γίνομαι","G1096"], ...],   // every source word: as printed, lemma, id
             "l":   [[0, 0, 1], [1, 2, 11], [4, 117, 121, 122, 128], ...] }    // [source word #, then character spans in the translation]
  } }
```

- Source words are cut by a per-language rule (`scripts/wordlinks/lib.mts tokens`); each carries its lemma and id, so
  the source side is analysed once per book and reused for every translation of that book (the French, German,
  Italian and Russian Deuterocanon need only their own alignment, not a new Greek analysis).
- Links point at character spans of the translation's verse text, not at "words": that works the same for Spanish,
  for Chinese (no spaces), for Ge'ez. A word can render two source words; a source word can be unlinked.
- The hashes say which text was aligned. If either text changes later, that verse's links are left out of the reader
  (build) and the test fails until it is re-aligned.

Built from it by `npx tsx scripts/wordlinks/run.mts build` (committed, like the Strong's tags):
- `data/strongs/<version>/<book>.json`: the reader's existing tag shape (`[surface, ...ids]` in reading order),
  so the numbers, the card, the highlights and the renderings list work unchanged.
- `data/strongs/<version>/<book>.links.json`: per verse, the source words and which of them stand behind each tag
  (the card's "In this verse's Greek").
- `data/lexicon/greek-extended.json`: the dictionary entries for ids Strong's lacks (STEP's and ours).
`npm run pack` (`scripts/build-strongs.ts`) copies these to `public/strongs` and shards the lexicon into
`public/lexicon` (ours as `VA-G0.json`). The reader finds a column's links through `AI_LINKED` in `src/lib/strongs.ts`
(column version + book → folder). Test: `npx tsx scripts/test-wordlinks.mts` (validates every link file against
today's texts and lexicons, that the built files are current, and that ten kinds of planted bad files are caught).

## Numbering namespaces

| Namespace | Example | What | Licence |
|---|---|---|---|
| Strong's Greek | G3960 | Strong's own numbers (1890), for every word Strong's has | public domain |
| Strong's Hebrew | H7225 | the same for Hebrew | public domain |
| STEP extended Greek | G6000-G6099, G6100-G9979, G20000+ | STEPBible's Extended Strong's (TBESG): G6000-G6090 the NASB's extra numbers (mostly variants, New Testament words included), G6100-G9979 from the Apostolic Bible Polyglot (mostly Septuagint words), G20000+ words found only outside the Protestant canon or other manuscripts. STEP's sense letters (G6202G, G6202H) are folded into the base number; the entry lists each sense | CC BY 4.0, Tyndale House / STEPBible.org |
| STEP extended Hebrew | H1234G (letter suffixes) | not used yet; our id pattern would need the letter suffix added first | CC BY 4.0 |
| Ours | VA-G0001 | Greek words neither list has (mostly names in 1-2 Maccabees: Antiochus, Jonathan, Bacchides) | CC0 |
| Ours, later | VA-H, VA-Z, VA-E, VA-L | Hebrew, Chinese, Ge'ez (Ethiopic), Latin words with no number elsewhere | CC0 |

Ids are never reused or renumbered once shipped. A word gets our id only after a check of both other lists; if STEP
later numbers it, ours stays and the entry notes STEP's number.

## Sources and licences, per language

- **Greek (Septuagint: Deuterocanon, and later 3-4 Maccabees, 1 Esdras, Odes)**: text = Brenton's Greek (public
  domain). Lemmas: no openly licensed lemmatised Septuagint exists (CATSS/CCAT morphology and Rahlfs are restricted;
  we don't use them), so lemmas are given by the Claude aligners and checked. Numbers: Strong's, then STEPBible's TBESG
  (`data/raw/stepbible-lex/TBESG.txt`, downloaded Dec 29 from github.com/STEPBible/STEPBible-Data, CC BY 4.0), then
  ours. Definitions: Strong's dictionary (public domain) for Strong's numbers; for STEP's numbers, TBESG's text, which
  is Abbott-Smith (1922, public domain) or the Middle Liddell (1889, public domain) as edited by STEPBible (CC BY 4.0,
  credited in the card, LICENSES.md and here; STEP asks that changes be noted: we only strip HTML and verse-link
  markup); for ours, a one-line note written by AI and labelled so.
- **Classical Chinese (Mencius, Huainanzi; target English)**: classical texts are mostly one word per character, so
  the natural "number" is the character's place in the Kangxi Dictionary (1716, public domain), which the Unicode
  Unihan database records (`kKangXi`, e.g. 仁 = 0091.070, 天 = 0248.040; checked in Unihan Dec 29) under the permissive Unicode licence, with English glosses
  (`kDefinition`). Proposal: ids `KX0091.070` (with the code point as a fallback for characters Kangxi lacks), glosses
  from Unihan, longer meanings from Wiktionary (CC BY-SA 4.0, already used for our Chinese character panel, so the
  share-alike entries stay in their own file). Compounds (人民, 天下) as their own entries from CC-CEDICT (CC BY-SA 4.0)
  only where needed. Effort: Mencius about 260 verses, Huainanzi much more; one Sonnet batch per ~60 verses plus the
  same check.
- **Ge'ez (Meqabyan, Sinodos and the other Ethiopian texts; target English)**: the dictionary would be Dillmann's
  Lexicon Linguae Aethiopicae (1865, public domain, in Latin); the Hamburg TraCES project's online edition and its
  annotated corpus (Beta maṣāḥǝft) are the best open sources, but their licence (believed CC BY-SA 4.0) must be
  confirmed before use. Leslau's dictionaries (1987, 1989) are in copyright: not used. **Can't be done honestly yet:**
  no local model reads Ge'ez, and Claude's own Ge'ez is not strong enough to lemmatise it to this bar without either
  TraCES's lemmatised corpus as a base or a human reader. Plan: only once a licensed lemmatised source is confirmed.
- **Spanish (Popol Vuh, translated into English from Ximénez's Spanish)**: Ximénez's Spanish is itself a translation
  of the K'iche'; a Strong's-style link to his Spanish words would mostly show common Spanish, of little use. Better:
  link only the K'iche' names and key terms he kept (Xibalba, Tepeu, Gucumatz...) with our VA ids and AI-written notes,
  labelled so. No open K'iche' lexicon of the period is known to us; say so on the card.
- **Hebrew sources (if we add AI translations from Hebrew)**: Strong's H numbers + STEP's TBESH (CC BY 4.0), the same
  way as Greek; OSHB morphology (CC BY 4.0) already gives lemmas for the Hebrew Bible.
- **Arabic (the hadith sample)**: Lane's Lexicon (1863-93, public domain) has no number system; roots would be the
  natural key (VA-A ids by root). The Quranic Arabic Corpus is GPL and Quran-only: not used. Low priority.
- **Latin, Pali, others**: Lewis & Short (public domain; Perseus's digital edition CC BY-SA), Whitaker's Words
  (permissive); the PTS Pali-English Dictionary (1921-25, public domain). Only if we add AI translations from them.

## Effort (from the pilot)

- 1 Maccabees: 924 verses, 18,378 Greek words: 14 aligner batches (Claude Sonnet, 1.5 to 3 minutes each, 3 at a
  time), one Opus lemma ruling, 12 full-check batches (Sonnet), one Opus ruling, a 100-verse sample (Opus) and its
  ruling; the first sample failed, so 12 more check batches, 4 Opus rulings and a second sample with its ruling.
  About 60 helper runs, a few hours. Lesson for the next book: tell the aligners from the start that a Spanish "á"
  that only marks a direct object renders nothing (it was the main fault, about 200 places), and the first sample
  should pass.
- The rest of the Spanish Deuterocanon (Tobit, Judith, Wisdom, Sirach, Baruch, 2 Maccabees): about 3,150 more verses,
  so about 3.5 times the pilot, Greek analysis included.
- The French, German, Italian and Russian Deuterocanon: reuse the Greek side; only alignment and checking, about two
  thirds of the Spanish effort each.
- Classical Chinese: Mencius is small (a quarter of 1 Maccabees); the Huainanzi is large.

## The other Deuterocanon languages, 1 Maccabees (Dec 30)

Each language reuses the Spanish links' Greek analysis (one Greek analysis per book: `run.mts apply` writes a changed
lemma to every language's file, and `test-wordlinks` fails if they differ) and adds only its own alignment, checked
to its own bar, frozen before its aligners ran, with the same numbers as the Spanish. Records:
`docs/wordlinks-<version>-1ma.md`.

- French (`lsg1910-ai-deut`): Sonnet aligners; samples failed twice (8, then 13 wrong in 100): **held**, not shown, not
  released. What remained was mostly small words (which "et" goes with which καί, the parts of "ne ... personne").
- German (`luther1912-ai-deut`): Opus aligners; round 1 sample 3 wrong (FAIL), round 2 sample 0: shown.
- Italian (`diodati-ai-deut`): Opus aligners; round 1 sample 0: shown.
- Russian (`synodal-ai-deut`): Opus aligners; round 1 sample 0 (a second reader of the same sample also 0), but both
  readers took about a minute and listed nothing; a check added after a review (a new sample, a reader told to be
  strict and list borderline cases) confirmed 4: **held**, not shown, not released.
- What we learned: stronger aligners (Opus) left far fewer faults than Sonnet aligners (the French full check found 166
  problems, the German 32 plus script items, the Italian 12, the Russian 20); a script sweep for small-word kinds (`run.mts sweep`)
  costs nothing, but its items were almost all rejected; and one reviewer sees well under all of what is there: two
  readers of the same German sample confirmed 3 and 1, with no overlap. The bar's single-reader sample is a floor, not
  a measurement of the real rate. Readers also differ in how much they write down: for the Russian, two fast readers not asked
  to list borderline cases found nothing in one sample, and a reader asked to list them found 4 confirmed faults in a
  new sample.
- The Greek column's own 1 Maccabees now carries these numbers too (`data/strongs/greek/1ma.json`, built by
  `run.mts build`; `build-strongs --extract` deletes that folder, so rerun the wordlinks build after it).

## What can't be done honestly (now)

- Ge'ez, as above, until a licensed lemmatised source or a human reader is found.
- Human review: every link here is AI-made and AI-checked (one model family). The label says so until a person who
  reads Greek has checked them; the bar's numbers say how good the AI check found them, not that they are right.
- Lemmas for the Septuagint are AI-given, not from a scholarly morphology (the open ones are restricted). The check
  reads them, but a careful human edition (CATSS) would be better; we can compare against it privately only if its
  licence allows, and never ship it.
- Words that STEP numbers with a letter suffix (disambiguated senses, H1234G) are mapped to the base number: one number
  per word, not per sense.
- Our Spanish is a translation of the Greek, so where the Spanish paraphrases, a word may render a phrase; those are
  linked as a whole or left unlinked, never forced.
