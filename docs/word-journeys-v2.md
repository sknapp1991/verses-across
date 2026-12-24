# Word journeys V2 (Dec 23, my brother's hub be41a263: "complete update and refresh on word journeys")

Ties into hub 67b9b000's long-term list, where my brother's priority order puts "word journeys / echoes across
traditions (Arabic roots, Sanskrit, Greek, Hebrew)" first, and into docs/recs-study-lab-dec23.md #6 ("start with motifs,
not Arabic roots") and #9 (pronunciation).

## 1. Audit of V1 (what was there on Dec 23)

**What it showed.** /word-journeys (src/components/word-journeys.tsx, src/lib/word-journeys.ts) followed one Hebrew or
Greek word (a Strong's number) through the OT or NT using STEP Bible's TAHOT/TAGNT concordance (CC BY 4.0). It had a
word card (lemma, transliteration, STEP gloss, the longer entry, the lexicon's lettered senses as on/off chips,
gematria), a bar per book, the interlinear glosses, an on-demand count of the KJV's words (from the KJV's own Strong's
tags), and every verse folded by section and book, each opening to the KJV and the original with the word lit.
The search (sound, spelling, English, Greek/Hebrew letters, Strong's number) was solid.

**Data quality.** Good. The concordance is STEP's tagged Leningrad Codex and TR, KJV versification, counted once per
verse. The lettered senses (H2617A kindness / H2617B shame) are handled honestly. Strong's public-domain dictionary was
already loaded for the KJV renderings, but its pronunciation respelling and derivation ("from H2616") were unused.

**What was confusing or thin.**
- The empty page offered ten starting words in one row, with no grouping and no sense of what else to try.
- A journey opened straight into a dense card and a bar chart. There was no "first appearance" verse to read, nothing
  pointing to related words, and the most interesting verse (the first one) took four taps to reach.
- No way to hear or say the word.
- It was Bible-only, though the site's promise is the world's scriptures (fairness.md: "Word journeys... through the
  whole Bible"; hub 67b9b000's point A2).
- Phone: usable, but long. The bar chart's 39 bars are thin on a 360 px screen (tap-once tooltips cope); the
  sections had no jump links, so reaching "Every place" meant scrolling past everything.
- Gematria in the main card added clutter for most readers.

## 2. What V2 changes, and why (ranked; status)

| # | Change | Why | Size | Status |
|---|---|---|---|---|
| 1 | **Across traditions tab**: seven ideas (mercy, love, peace, spirit and breath, word, light, the way), 41 words from 8 scriptures (Hebrew Bible, New Testament, Qur'an, Bhagavad Gita, Dhammapada, Analects, Tao Te Ching, Guru Granth Sahib) in 7 languages (Hebrew, Greek, Arabic, Sanskrit, Pali, Classical Chinese, Gurmukhi), each verse with "In this verse" (the word as that verse writes it), each with 1-2 verses quoted original + English, a "Follow through all N verses" button for Hebrew/Greek, and a labelled "Comparing them, carefully" box | 67b9b000's first ask; motifs need no new licences (recs #6) | M | **Built** |
| 2 | Septuagint bridge, counted from our own Greek OT: "in 213 of 233 verses with chesed, the Septuagint has a word of the eleos family" | Shows how Greek translators carried Hebrew words over (a real, checkable link between the two halves), with no claimed etymology | S | **Built** (7 pairs) |
| 3 | Starting words by theme: 8 themes, 49 words (was 10 in one row) | A first choice for newcomers; the themes match the site's themes | S | **Built** |
| 4 | Key places: first and last appearance (first one open, with the KJV and the original lit), and "most often in Psalms (127) → show only Psalms" | The verse is the point; it now shows without hunting | S | **Built** |
| 5 | Word family from Strong's derivations: "where it comes from" (numbers are links) and "words built from it" (a reverse index, 13,244 links) | Related words were the biggest gap; Strong's is public domain; labelled "Strong's (1890), modern dictionaries sometimes differ" | S-M | **Built** |
| 6 | "Say it": Strong's own pronunciation respelling (kheh'-sed) | Recs #9 asks for pronunciation; this is free, honest, and already loaded | XS | **Built** |
| 7 | Phone: two big tabs, a jump row (Key places · Where it goes · In English · Family · Every place), 40-44 px targets; gematria Advanced only (Simple stays clean) | Long page on phones; Simple mode rule | S | **Built** |
| 8 | Deep links: `?m=mercy`, `?view=across` (plus `?w=` as before); Study lab note, group note, search description and a "Try this" example now mention the cross-tradition side | Findable; the lab's front page no longer says "whole Bible" only | XS | **Built** |
| 9 | Pronunciation audio, computer voice, labelled (Kokoro from the transliteration, built offline, one small mp3 per starting word and motif word) | Recs #9; hearing a word removes the fear of it. Never for Qur'anic recitation | M | Later |
| 10 | More ideas (the golden rule, forgiveness, truth, holiness, the heart, the soul, water, the shepherd) and more traditions per idea (Zoroastrian Gathas, Taoist, Jain, Bahá'í) | Same checked pipeline; mostly curation and a review | S per idea | Later; my brother picks |
| 11 | **Arabic root journeys** (all verses of a root like r-ḥ-m or s-l-m in the Qur'an, like the Hebrew/Greek ones) | 67b9b000's "Arabic roots" | L | Later, **licence decision first** (below) |
| 12 | Sanskrit and Pali concept journeys (dharma, karma, ātman, mettā across the Gita, Upanishads, Dhammapada) | 67b9b000's "Sanskrit" | L | Later, licence decision first |
| 13 | A lemmatised Septuagint for real Hebrew-to-Greek alignments (not stem counts) | Replaces the rough count in #2 with exact words | M | Later, licence check |
| 14 | A verse-level "Words" row in the reader's drawer (67b9b000's B1) reusing Key places and Family | Use without leaving the chapter | M | With the drawer work |

## 3. Data sources and licences

Used now:
- **STEP Bible** TAHOT, TAGNT, TBESH, TBESG (Tyndale House, Cambridge): CC BY 4.0. Concordance, lemmas, glosses
  (credited on the page; LICENSES.md line added Dec 23 after Fable's review).
- **Strong's Hebrew and Greek dictionaries** (Open Scriptures, public domain): pronunciation respelling, derivations
  (public/lexicon, already on the site and credited in the page footer).
- **Our own texts** (data/catalog.json licences, credited at the foot of the Across traditions tab, built from the
  catalog's own attribution lines): WLC Hebrew, TR Greek, Brenton's Septuagint Greek (public domain), KJV, Tanzil
  Qur'an (CC BY 3.0, **shown verbatim**: we quote whole verses and never mark or trim them), Pickthall, Gita Sanskrit
  and Besant (public domain), Dhammapada Pāli and Sujato (CC0), Analects and Tao Te Ching Chinese + Legge (public
  domain), Guru Granth Sahib Gurmukhi + Sant Singh Khalsa (as on the site). No new data source, so no new LICENSES
  line was needed.

Checked for later (Dec 23; check again before any import):
- **Quranic Arabic Corpus** morphology (roots and lemmas for every word): GNU GPL, with "verbatim copies... changing it
  is not allowed", the source "clearly indicated" and a link to corpus.quran.com. Usable for a root journey if we serve
  the file unchanged (or derive our own index from it and credit it), and accept GPL terms for that data. Decision for
  Skylar and my brother. Source: https://corpus.quran.com/download/
- **Digital Corpus of Sanskrit** (Oliver Hellwig, lemmatised Sanskrit incl. the Gita and Upanishads): CC BY 4.0 for the
  data on GitHub (the website still says CC BY 3.0). Good fit. Source: https://github.com/OliverHellwig/sanskrit/tree/master/dcs/data
- **Digital Pāḷi Dictionary**: CC BY-NC-SA 4.0. Non-commercial + share-alike: not usable if the site ever sells
  anything; avoid or ask. Source: https://github.com/digitalpalidictionary/dpd-db
- Lemmatised Septuagint (CATSS and derivatives) has user-agreement terms; not checked in detail. Look for a CC BY
  alternative first.

## 4. Accuracy rules this build follows

- No invented etymologies. A "Related by origin" note appears only for links standard dictionaries state
  (Hebrew/Arabic r-ḥ-m, š-l-m, r-w-ḥ; Sanskrit dayā → Punjabi daiā, preman → prem, jyotis → jot, śabda → shabad;
  Pāli mettā = Sanskrit maitrī; pneuma from pneō). Everything else says "Not related by origin" or "Through translation".
- Each tradition's word stands on its own card ("its own way"); the comparison is a separate, labelled box.
- The meanings and notes are labelled "written with AI help". The verses are quoted exactly from the texts on disk, and
  a script checks that each word is really in its verse.
- The Septuagint figure is labelled "a rough count" and says how it was made; the test has controls that must score
  low (chesed vs pneuma: under 10%) and a planted positive (ruach vs pneuma: over 60%).

## 5. Files

- Source: data/word-journeys/motifs.json (hand-written). Build: `npx tsx scripts/build-word-motifs.mts` →
  public/word-journeys/motifs.json (46 KB, ~18 KB gzipped, loaded only when the tab opens).
- `npx tsx scripts/build-word-family.mts` → public/word-journeys/family/<H|G><n/200>.json (73 shards, 626 KB total,
  ~9 KB each; a journey loads one).
- UI: src/components/word-journeys.tsx (themes, key places, family, jump row, tabs), src/components/word-motifs.tsx
  (Across traditions). Data helpers: src/lib/word-journeys.ts (THEMES, MOTIF_OF, childrenOf, derivParts, loadMotifs).
- Tests: `npx tsx scripts/test-word-journeys.mts` (data integrity, verbatim texts, counts, family, controls, Safari,
  labels, Try-this links).

## 6. Fable review fixes (Dec 23)

- The divine name (H3068, H3069, H3050) shows no "Say it" respelling; it says how it is traditionally read (Adonai,
  Elohim; Yah's practice varies) (`DIVINE_NAME` in src/lib/word-journeys.ts).
- STEP Bible and Strong's added to LICENSES.md (one bullet under "Notes and flags").
- Septuagint sentence: "In 213 of the 233 chesed verses (in the sense "kindness") we could line up ... (of 239; 241 in
  all senses), the same Greek verse also has a word of the ἔλεος family ... That puts the two words in the same verse;
  it doesn't show that one translates the other word for word." Stems tightened: hodos needs its rough breathing
  (ὀδούς "tooth" is out), Eleazar and other ελε- look-alikes are excluded, λόγχη "spear" too. The counts barely moved
  (mercy 213/233, way 520/597), and the test's controls still pass.
- Every quote shows "In this verse:" with the word exactly as that verse writes it (Gita 12:13 has करुण, the adjective;
  the Qur'an's love card now names the verb yuḥibbu, the form both verses use). The footer says exactly what the
  script checks and that it doesn't check grammar or meaning.
- Tao Te Ching quotes are now the part of the Chinese chapter that matches Legge's paragraph, marked "part of the
  verse"; the Analects 12:22 quote is the matching opening lines in both languages. The Qur'an is never cut.
- Pali Dhammapada quotes leave out the story headings the import fused into the verses ("Sambahulabhikkhuvatthu").
  The data itself is unchanged: 275 of the 423 verses in data/texts/dhammapada/pli start with such a heading, and 26
  end with a chapter-closing line ("Buddhavaggo cuddasamo"). That's for the import's owner to fix.
- Smaller fixes: "the same root gives rechem (womb)", the basmala opens every sura but one (9), "a word from him"
  (Pickthall's own wording), Tanzil credit links to tanzil.net, the Family jump hides when a word has no family.
- ruach and pneuma both have 348 verses in STEP's concordance (checked against the separate counts: Strong's lexicon
  says 347 and 349 verses), so the match is a coincidence, not a bug.
