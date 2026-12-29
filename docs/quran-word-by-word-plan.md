# Quran word by word: plan and pilot

My brother said yes. Like the Hebrew and Greek interlinear, each Arabic word of the Quran
gets its own short English gloss under it. No free-licensed word-by-word Quran exists that we can use (the main one,
the Quranic Arabic Corpus, is GPL with strict conditions). So we write the glosses ourselves with AI help, label them
AI, and check them against the public-domain translations already on the site.

Status (Dec 24): **the pilot is done**: Al-Fatiha (1) and surahs 112, 113 and 114, 87 words in all. It is hidden
behind a flag. Nothing is committed or deployed.

## 1. What we start from

- **Arabic**: the Tanzil Quran Text (Uthmani), CC BY 3.0, "shown verbatim" (`data/texts/quran/tanzil/quran/<n>.json`,
  catalog version `tanzil`). It has 6,236 verses and **77,433 words** (split at spaces), in 18,993 distinct written
  forms. 12,005 of those forms occur only once.
- **English to check against** (all public domain, all on the site):
  - Pickthall 1930 (`pickthall`), the main witness. About 2% of its verses are gaps from the scan.
  - Rodwell 1861 and Sale 1734. Both were matched to the Hafs verse numbers by computer and "can be off by a verse
    in places".
- **Never used, as a source or as a reference**: the Quranic Arabic Corpus (corpus.quran.com, GPL), any other
  word-by-word Quran, and any modern copyrighted translation (Sahih International and the like). The glosses come
  from the Arabic. Every brief for a gloss-writing helper says this, and those helpers work without browsing.

**How the Bible interlinear works, for comparison.** `scripts/build-interlinear.mts` turns STEP Bible's tagged texts
(CC BY 4.0) into `.cache-interlinear/<book>/<chapter>.json`, in the shape
`{verse: [[word, translit, gloss, strong, grammar#]]}`, plus grammar and lexicon shards. Those ~1,200 files are
uploaded to R2 and served by `/api/interlinear/[...path]`.

- `src/components/interlinear-panel.tsx` shows a verse as a wrap of word chips (original, transliteration, gloss).
- A tapped word opens a card with its grammar, lexicon entry, concordance and Word journey.
- The verse menu opens the panel ("Original words").
- The Study Lab drawer (`study-drawer-body.tsx`) shows the same words as small chips.

**What the Quran needs from that.** None of the R2 parts: there are no Strong's numbers, grammar codes, lexicon or
concordance (yet). The whole Quran is about 5 MB as JSON (about 1 MB gzipped). So it ships as **static files in
`public/quran-words/`**, like the site's other small data. That means no R2 upload and no new API route.

## 2. Word splitting

1. **A word is what Tanzil separates with a space.** Prefixes (وَ, فَ, بِ, لِ, كَ, the article) and attached pronouns
   stay in the word, and the gloss covers all of it ("and from", "in (the) Lord (of)", "on them").
2. **Pause signs are not words.** Tanzil writes the Quranic pause signs (ۖ ۗ ۘ ۙ ۚ ۛ ۜ) and the sajda sign ۩ as separate
   tokens, 4,578 of them. Each one stays attached to the word before it (`"رَيْبَ ۛ"`). The section sign ۞, which
   opens some verses, stays with the word after it.
3. **Every character is kept.** Joining a verse's words with single spaces gives the Tanzil verse back exactly. That
   is how we keep Tanzil's "verbatim" condition, and the build stops if any verse doesn't join back.
4. **The sources carry Tanzil's exact characters.** AI-typed Arabic often puts the marks in another order (shadda
   then fatha, or fatha then shadda), which is the same text in Unicode NFC. The build accepts NFC-equal words, and
   `build.mts --sync` rewrites the sources with Tanzil's exact bytes. The pilot needed this in 21 of its 22 verses,
   so it is a real step, not a corner case.

## 3. Data shape

**Sources** (in git; these are the files people edit) are `data/quran-words/<sss>.json`, one per surah, one word per
line:

```json
{ "surah": 1, "by": "AI glosses (Claude), checked against Pickthall, Rodwell and Sale", "written": "2026-12-24",
  "verses": { "4": [ ["مَـٰلِكِ", "Owner (of)", "māliki: owner, master; another well-known reading has maliki, \"King (of)\""], … ] } }
```

- Each word is `[arabic, gloss]` or `[arabic, gloss, note]`.
- The note is optional and short: the word's range of sense, its root where that helps, or a reading difference.
- `data/quran-words/review.json` records the flags a reader looked at and kept, with the reason for each.

**Built files** come from `npx tsx scripts/quran-words/build.mts`:

- `public/quran-words/<surah>.json`, in the shape
  `{ "credit": "…", "verses": { "<verse>": [[arabic, transliteration, gloss, note?], …] } }`. The short credit
  (Tanzil, its link, CC BY 3.0 with its link, verbatim; the AI by-line) travels inside every file, so copies carry it.
- `public/quran-words/index.json`, in the shape `{surahs, by, written, source, license, credit}`: `source` is
  Tanzil with its link, `license` is CC BY 3.0 with its link and "verbatim text".
- The by-line is "AI glosses (Claude), checked against Pickthall, Rodwell and Sale", with no model name.

**Transliteration** is made by rule from the vowelled Arabic (`translit()` in `scripts/quran-words/lib.mts`), not by
AI and not from any source.

- Each word is read on its own, with the vowels as written: `bismi`, `allāhi`, `ar-raḥmāni`, `lillāhi`, `alladhīna`,
  `lahū`, `aṣ-ṣalāta`, `hudan`, `bil-ghaybi`, `yaʾūduhū`.
- The rules cover:
  - the article and the sun letters
  - hamzat al-wasl
  - long vowels, the dagger alif, and the small waw and ya
  - silent letters (۟ ۠) and tanween
  - a shadda that only joins the word to the one before it (`لَّهُۥ` → `lahū`)
  - و or ى carrying a small alif (`ṣalāh`)
  - a hamza written on a tatweel
- It is right on all 87 pilot words and on the spot checks from 2:2-5 and 2:255. A rule-based reader **will** still
  be wrong on some rare spellings, so before the full run we sample about 300 random words for a check by eye.

**Root (later).** A root per word (r-ḥ-m, for example) would allow "every verse with this root", like the
concordance. It is not in the pilot. The roots must also be ours: made by rule from the word plus a hand-checked list,
not taken from the Corpus.

## 4. How the glosses are written (the style guide)

Claude writes the glosses from the Arabic in batches: one surah per batch, or about 300-500 words of a long one. Each
batch gets this guide and the running glossary (every form already glossed), so that repeated words come out the
same.

1. **Plain, literal, short.** Give the word's plain sense in 1-4 words (6 at most, and the check enforces 6). Don't
   interpret and don't explain: that is what the translations and tafsir are for.
2. **Brackets** mark words English needs that the Arabic doesn't have: `in (the) name (of)`, `he (is)`. Every gloss
   has at least one word outside brackets (checked).
3. **Construct nouns** are `X (of)`, with no added "(the)": `Lord (of)`, `King (of)`, `evil (of)`, `day (of)`. A
   preposition prefix may add "(the)": `in (the) Lord (of)`.
4. **Prefixes and suffixes** are glossed inside the word, in English order:
   - وَ "and", فَ "so/then", بِ "in/by/with" (by sense), لِ "for/to", the article "the".
   - Attached pronouns: "them", "his", "us" (`guide us`, `on them`).
5. **Verbs** take the person and tense of the form, said plainly: `he created`, `we worship`, `he begot`, `he was
   begotten` (a passive stays passive). لَمْ is "not", and the verb after it is glossed in the past, as in 112:3-4:
   `he begot`, `was`. (Fable asked for this rule to be written down.)
6. **Pronouns are lowercase**, also for God (`you (alone)`, `he (is)`). Capitals would be our interpretation in the
   places where the referent is ambiguous. (See open question 1.)
7. **Divine names and titles are capitalised** and glossed the same way everywhere: `Allah`, `Lord`, `the
   All-Merciful` (raḥmān), `the Merciful` (raḥīm), `King`, `Owner`, `the Everlasting Refuge` (ṣamad).
8. **Theologically loaded words.** Gloss the plain sense the context gives, keep the range of meaning in the word's
   note, and never pick one school's reading.
   - ٱللَّه is always **Allah**, never "God" (a script checks this).
   - إِلَـٰه is "god". It gets a capital, `God (of)`, only in a construct that names Allah, as in 114:3. (See open
     question 2.)
   - رَبّ is **Lord**.
   - دِين goes by context: `the judgment` in 1:4, `religion` or `way` elsewhere. Its note says "also religion, way of
     life, or what is owed".
   - كُفْر / كَافِر are **disbelief / disbeliever**, not "infidel". The note gives the root k-f-r, "to cover, to be
     ungrateful".
   - إِسْلَام / مُسْلِم take their plain sense, **submission / one who submits**, with a note that they are also the
     names Islam and Muslim.
   - جِهَاد is **striving**.
   - تَقْوَى is **mindfulness (of Allah)** and مُتَّقِين is **the mindful**, with the note "fear, guarding oneself".
   - صَلَاة is **prayer**, زَكَاة is **alms**, آيَة is **sign** or **verse** by context, and جِنّ is **jinn**.
   - All of these go in a fixed list in every batch brief, so that every batch uses the same words.
9. **Readings.** Tanzil is Hafs. Where another well-known reading changes the sense (1:4, māliki or maliki), the note
   says so, without ranking the readings.
10. **Modern English**, with no thee, thou or hath (checked).

## 5. How they're checked

There are four independent checks, and then a person.

**(a) Meaning: `scripts/quran-words/check-meaning.mts`.** For each verse it reads the glosses in order and compares
them with Pickthall, Rodwell and Sale. It uses stems, archaic forms and a general synonym table, applied to both
sides. A verse is **flagged** for a reader when any of these is true:

- a gloss word outside brackets appears in none of the three translations (wrong or added meaning)
- a word that at least two of the translations carry appears in no gloss (dropped meaning)
- the number of negatives (not, no, nor, none, never…) matches no translation's count (a dropped or added "not")
- a pronoun's person (I, we, you, he/she/it, they) appears in no translation
- a word carrying the name ٱللَّه isn't glossed "Allah", or is glossed "God"
- the glosses carry under half of Pickthall's content words

A flag is closed only by an entry in `review.json` that names the exact flagged word and says why it stays. A new
flag in the same verse still shows. The script exits with code 1 while any flag is open.

**(b) Consistency: `scripts/quran-words/check-consistency.mts`.**

- The same written form with two different glosses is a CONFLICT. Fix it, or record why it stays under `forms` in
  review.json.
- The same letters with other vowels or endings, glossed differently, are listed as info. That is often right: أَحَدٌ
  "one" vs أَحَدٌۢ "anyone".
- It also checks the style rules a script can see: length, brackets, and archaic English.

**(c) Planted errors: `scripts/quran-words/test-planted.mts`.** This is the control that proves checks (a) and (b)
can fail.

- It plants one error at a time into a copy of the glosses. The kinds: a dropped or added negation, an antonym, a
  gloss from another surah, "God" for Allah, two glosses swapped, and a gloss emptied to "(it)".
- An error counts as caught when it makes a new open flag.
- The 90% bar for the first four kinds was frozen before the first run.
- Swaps and fillers are reported without a bar. A check that compares words, not word order, can't be expected to see
  a swap.

**(d) Second reader (Fable)** on samples. Fable gets a copy of a batch with errors planted by hand. These are chosen
to be subtle: the same root, the wrong voice, the wrong person, an interpretation. It isn't told how many there are.
It reports what it finds; we score its catch rate and fix any real problems it finds in the clean glosses.

**(e) A person.** My brother or Skylar reads the pilot in the panel before the work goes on, and spot-checks each
later batch with the Arabic beside Pickthall.

## 6. Label and display

**Where it shows.** In the **Interlinear panel**: the verse menu's "Original words (Arabic)" button opens it (a sheet
on a phone). It uses the same word chips as Hebrew and Greek, read right to left: the Arabic (in the Naskh web font),
the transliteration and the gloss. A tapped word opens a card with the word, its transliteration, the gloss, an "AI
gloss" tag and the word's note.

**The AI label** shows in three places:

- An **AI** badge line at the top of every verse: "The English under each word was written by AI from the Arabic. It
  may contain errors."
- An **AI gloss** tag on the word card.
- The credit line at the foot: "Arabic: Tanzil, CC BY 3.0 · English: AI glosses". Tapping it shows the details:
  written by AI (Claude, Anthropic) for Verses Across, checked against Pickthall, Rodwell and Sale, plain sense and
  not an interpretation, may contain errors.

All of this wording lives in one place, `src/lib/quran-words.ts` (`QURAN_WORDS_LINE`, `QURAN_WORDS_TAG`,
`QURAN_WORDS_LABEL`, `QURAN_WORDS_MENU_TITLE`, `QURAN_WORDS_NOTE`, `QURAN_WORDS_BY`, `QURAN_WORDS_CREDIT`), and the
view, the verse menu and the build import it. The note says the glosses "aim to give each word's plain sense rather
than an interpretation". The credit links both Tanzil and the CC BY 3.0 licence, and shows only where the Quran's
words show. The panel's icon is ع for the Quran.

**The gate.**

- `features.quranWords` (in `src/lib/features.ts`) is **false**. While it is false, the button doesn't appear for
  anyone.
- The one exception is a browser where `localStorage["va-quran-words"] = "1"`. Set that in the browser console to
  try the feature on the live site after a deploy.
- Even then it shows only for the glossed surahs (`QURAN_WORDS_SURAHS`; the test checks this list against
  `index.json`).
- It is not in the Study Lab drawer yet: the drawer is Bible-only, and other helpers are working there.

**Licence line for the data.**

- Arabic: Tanzil Project, CC BY 3.0, verbatim.
- Glosses and notes: "Verses Across (on this site only; not offered for reuse elsewhere)", like the AI hadith translation (Dec 29).
- Transliteration: made by rule.
- The data files are public (the repo is public). That is fine: they are ours.

## 7. How big a job

- **77,433 words** in 114 surahs. There are 18,993 distinct forms, but the gloss is per word in its context, so every
  word gets written. The glossary keeps repeats the same and saves effort: the top 1,000 forms are 59% of all words.
- The pilot took about 1.5 hours for 87 words, but most of that was building the tools: the build, the
  transliteration, two checks, the control, the UI and the test. The writing itself took about a minute per verse.
- **Estimate for the full run**: about 200 batches of about 400 words. Each batch needs:
  - writing (about 15 minutes of helper time)
  - the build and the checks (about 1 minute)
  - reviewing the flags (about 10 minutes; the pilot flagged 7 of 22 verses, mostly where a translation interprets
    or a reading differs)
- That comes to **about 80-100 hours of helper time** and about 2.5M output tokens, plus a Fable sample about every 10
  batches. With one or two helpers a day it takes **4-6 weeks**.
- **Order**:
  1. The pilot (done): 1, 112, 113, 114.
  2. Juz ʿAmma, surahs 78-111 (2,308 words counting the pilot): short, and the most read and memorised.
  3. Much-read surahs: 36 Ya-Sin (725 words), 67 Al-Mulk (333), 18 Al-Kahf (1,579), 55 Ar-Rahman (351), 56 Al-Waqi'a
     (379).
  4. 2 Al-Baqarah (6,117 words), then 3-9.
  5. The rest, in order.
- Each step goes live only when its checks are clean and a person has looked at it.

## 8. Risks

- **Respect for the text.** Muslims hold it to be God's word. A careless or slanted gloss would be an insult, and it
  would hurt trust in the whole site. What guards against that:
  - plain sense only, with no commentary in the glosses
  - the fixed word list for loaded terms
  - the name kept as "Allah"
  - Tanzil's text never altered
  - the AI label everywhere
- **Loaded words** (Allah, rabb, din, kufr, islam, jihad, taqwa): see 4.8. The real risk is drift between batches,
  and the glossary plus check (b) catch that.
- **Overclaiming accuracy.** The label says AI and "may contain errors", and we don't call it a translation.
- **The checks are word-level.** They can't see word order: swaps were caught only 40-70% of the time. They also miss
  a subtle wrong sense that happens to share words with a translation. That is why there is a second reader and a
  person.
- **Pickthall's gaps** (about 2% of verses are unreadable in the scan). For those, check (a) relies on Rodwell and
  Sale, which may be a verse off. The check should report the verses that have no Pickthall so that a person looks at
  them.
- **Copying.** The glosses must never come from the Corpus or from a copyrighted translation. The briefs say so, the
  helpers write from the Arabic without browsing, and the checks' only witnesses are the three public-domain
  translations.
- **Transliteration errors** on rare spellings (see section 3).
- **Data size.** Al-Baqarah is about 370 KB raw (about 75 KB gzipped). That is fine, but long surahs could be split
  later.

## 9. Pilot results (Dec 24)

**The words.** 87 words in 22 verses, and every verse joins back to Tanzil exactly.

**Check (a), meaning.** It flagged 7 of the 22 verses. Each one was looked at and recorded in review.json with its
reason:

- 112:2: aṣ-ṣamad has no settled English.
- 113:4: Pickthall and Rodwell interpret "the (women) who blow on the knots".
- 1:4: Rodwell and Sale follow the other reading.
- 1:7: the translations rephrase "on them".
- 113:3: waqaba.
- 114:4: al-khannās.
- 112:4: Sale's "any one".

Two of the flags led to real fixes. "the blowers" became "the (women) who blow", because the Arabic is feminine. And
the synonym table had wrongly mapped "gracious" to "merciful".

**Check (b), consistency.** 0 conflicts and 0 style problems. There are 3 info notes, all expected:

- ملك: "Owner" in 1:4 vs "King" in 114:2 (different vowels, different words).
- أحد: "one" vs "anyone".
- مِن vs مِنَ: "from" vs "from (among)".

**The control (planted errors).** The **first run failed its own bar**: 83% caught overall, with dropped negations at
40%, added negations at 70% and wrong words at 87%. Catching that is what a control is for. I fixed the checker on
principle, not verse by verse:

- count the negatives against each witness
- flag meaning that two translations carry and the glosses don't
- add the person check
- skip bracketed words in the "not in any translation" rule
- add a style rule for glosses that are only brackets

After the fix, on the original seed and on five fresh seeds never used while fixing it: **94-96% caught overall**.

| Kind | Caught |
| --- | --- |
| Wrong word | 93-100% |
| Negation, antonym, the name | 100% |
| Filler | 100% |
| Swap (no bar) | 40-70% |

One fresh seed I had looked at earlier (31337) dropped wrong words to 87%. That led to the person check, so that
seed now counts as tuned-on, not fresh.

**Second reader (Fable).** I planted 10 errors by hand and didn't tell Fable how many there were. **It caught all 10:**

| Kind | Planted error |
| --- | --- |
| Same root | ʿālamīn "the scholars" |
| Wrong meaning | "we ask forgiveness", "the narrow", "the evening", "a liar" |
| Wrong voice | يُولَدْ "he begot" |
| Wrong number | "they created" |
| malik/mālik swapped | 114:2 "Owner" |
| Interpretation | صُدُور "minds" |
| The name | "God" |

Caveat: Fable said the errors looked planted, so a real batch could be harder for it. It also found real issues in
the clean glosses, which are now fixed:

- 1:7 ٱلْمَغْضُوبِ "(those who earned) anger" lost the passive. It is now "the (ones) angered".
- 112:4 يَكُن "is" became "was", to match the past sense of لَمْ in 112:3.
- 1:4 مَـٰلِكِ "Master" became "Owner", which is more literal.
- 114:6 مِنَ became "from (among)".

A later review asked for 114:5 صُدُور to be "chests (of)" rather than "breasts (of)"; that is done.

Its other suggestions are open questions below: ṣamad as "the Eternal"; غَاسِق as "a darkening (night)"; "the people"
for an-nās; and ilāh as "god" or "God".

## 10. Open questions (for my brother and Skylar)

1. **Pronouns for God: lowercase ("you (alone)", "he (is)") or capitalised ("You", "He")?** Capitals are common and
   respectful, but in some verses who is meant is itself the question. The pilot uses lowercase.
2. **ilāh: always "god", or "God" when it means Allah?** (114:3 now says `God (of)`.)
3. **aṣ-ṣamad (112:2): "the Everlasting Refuge"** (both senses, with a note) **or "the Eternal"** (shorter, and what
   Rodwell and Sale use)?
4. **an-nās: "mankind"** (what the three translations say) **or "the people"** (more literal)?
5. **Open it in the Study Lab drawer too,** once the Study Lab work settles?
6. **Turning it on:** after a person has read the pilot (open the live site with the localStorage switch after the
   next deploy), go on with Juz ʿAmma, and switch it on for everyone at what point? After Juz ʿAmma, or only when the
   whole Quran is done?
