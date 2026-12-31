# Record format and rules (frozen 2026-12-31, before any tagging)

This file says what every file in this folder holds, and the rules the taggers and checkers follow. It is not edited
after tagging starts; a later change goes in `METHOD-CHANGES` at the bottom, dated, never in place.

## The text is never changed

- Our text: the Tanzil Quran Text (Uthmani), `data/texts/quran/tanzil/quran/78.json` ... `114.json` (catalog
  `tanzil`, CC BY 3.0, to be shown verbatim). The numbers are an **overlay**: they point at Tanzil's words as they are.
  Nothing here re-spells, splits, joins or re-orders a single character of it, on the site or in anything we release.
- A **surface word** is one space-separated token of a verse that holds an Arabic letter. Tokens with none (the
  pause signs ۖ ۗ ۘ ۙ ۚ ۛ ۜ, the sajda sign ۩, the section sign ۞) are not words and get no number. Words are counted
  per verse from 0: `78:6:2` is the third word of 78:6. The basmala above a surah (the file's `head`) is not a verse
  and is not tagged here.
- One surface word often holds several dictionary words: وَٱلْجِبَالَ = wa ("and") + jabal ("mountain"). Each is a
  **component**, in reading order.

## Lemma rules (the same for every pass)

Every component is written `lemma~root~pos`:

- `lemma`: the dictionary form, in standard (not Uthmani) spelling, fully vowelled, no case ending on nouns.
- `root`: its root letters separated by spaces (`ر ح م`, `ق و ل`, hollow and weak roots with و or ي as Lane lists
  them, hamza as ء), or `-` for a particle, a pronoun or a proper name.
- `pos`: `N` (noun, adjective, participle, verbal noun, number, elative), `V` (verb), `P` (particle, preposition,
  conjunction, the prefixed letters), `PRON` (pronoun, demonstrative, relative), `NAME` (proper name).

The rules:

1. **Prefixed letters are their own components**, each its own lemma: وَ wa, فَ fa, بِ bi, لِ li (also the lām
   before a verb, "so that"/"let"), لَ la (emphasis or oath), كَ ka, سَ sa (future), أَ a (question). The article
   ال is **not** a component: it stays with its noun.
2. **Attached pronouns are their own components**, under the independent pronoun of the same person, number and
   gender: -hu/-hū → هُوَ; -hā → هِيَ; -humā → هُمَا; -hum → هُمْ; -hunna → هُنَّ; -ka → أَنْتَ; -ki → أَنْتِ;
   -kum → أَنْتُمْ; -kunna → أَنْتُنَّ; -ī/-ya/-nī → أَنَا; -nā (object or possessive) → نَحْنُ. The subject
   endings of a verb (-ū, -na, -tu, -nā as subject) are part of the verb, not components.
3. **Verbs**: every verb form (any person, tense, mood, active or passive) under the 3rd person masculine singular
   perfect active of its own form: يَتَسَآءَلُونَ → تَسَاءَلَ, سَيَعْلَمُونَ → سَ + عَلِمَ, كُوِّرَتْ → كَوَّرَ.
   كَانَ, لَيْسَ and the like are verbs.
4. **Nouns and adjectives**: masculine singular for adjectives, singular for nouns; broken, sound and dual plurals under
   the singular (جِبَال → جَبَل); feminine nouns that are their own word keep their own lemma (جَنَّة); feminine
   adjectives go under the masculine. A final weak letter is written as ي (رَاضِي, not رَاضٍ).
5. **Participles, verbal nouns (maṣdar) and elatives** are their own lemmas (مُخْتَلِف, عِلْم, أَكْبَر), with the
   verb's root.
6. **Pronouns and their kin**: demonstratives under هَٰذَا (all near forms: هَٰذِهِ, هَٰٓؤُلَآءِ) and ذَٰلِكَ (all far
   forms: تِلْكَ, أُولَٰٓئِكَ), with the -ka inside them; relatives under ٱلَّذِي (ٱلَّتِي, ٱلَّذِينَ). مَا, مَن, أَيّ
   as themselves, one lemma each whatever their use (the use goes into the meaning at that place).
7. **Particles** as themselves: فِي, عَلَى, مِن, عَن, إِلَى, حَتَّى, إِنَّ, أَنَّ, إِن, أَن, لَا, لَم, لَن, قَد,
   ثُمَّ, كَلَّا, بَلَى, بَل, هَل, إِذَا, إِذ, يَا, أَيُّهَا, لَوْ, أَمْ, أَوْ, إِلَّا, ...
8. **Names** are `NAME` with root `-`: ٱللَّه (Allah), فِرْعَوْن, ثَمُود, عَاد, قُرَيْش, ... The name ٱللَّه is always
   the lemma `ٱللَّه`, root `-` (its derivation is disputed; we give none), meaning **Allah**, never "God".
   رَبّ is a noun (`ر ب ب`), meaning **Lord**. إِلَٰه is a noun (`ء ل ه`), meaning **god**.

## Comparing passes

`lemmaKey` in `scripts/quran-numbers/lib.mts`: NFC; every vowel and Quranic mark dropped, except that the dagger alif
counts as alif; tatweel dropped; أ إ آ ٱ as ا; ؤ ئ as ء; ى as ي; ة as ه. Nothing else is merged: مَالِك and مَلِك
are different lemmas. `rootKey`: the root's letters by the same rule, `-` for none.

## Meanings

- Each lemma gets one **short meaning** (1-6 words, several senses separated by `; `), written by AI (Claude) from the
  Arabic in plain modern English, after the lemmas are ruled (`rounds/e-glosses/`). They are the word's sense in
  general, as a dictionary gives it, never a school's reading. The key terms keep the wording in
  `docs/quran-word-by-word-plan.md` section 4.8: ٱللَّه Allah; رَبّ Lord; إِلَٰه god; دِين judgment / religion, way
  of life (by context); كُفْر disbelief; تَقْوَى mindfulness (of Allah); صَلَاة prayer; زَكَاة alms; آيَة sign /
  verse; جِنّ jinn; إِسْلَام submission; جِهَاد striving. Pronouns lowercase, also for God.
- Where the short meaning has several senses (it holds `; `), **every place** of that lemma gets a **here** meaning:
  the one sense that fits this verse (or a short plain sense written for it), proposed by one AI helper and ruled by
  another (`rounds/f-here/`). The card shows "here: ..." first, labelled as chosen by AI for this verse, and the general
  meaning under it.
- The transliteration of a lemma is made by rule from the vowelled lemma (`translit()` in
  `scripts/quran-words/lib.mts`), not by AI.

## Files

| File | What it is |
|---|---|
| `README.md` | Plain-English start here |
| `FORMAT.md` | This file |
| `passbar.json` | The pass bar, frozen before tagging |
| `SOURCES.md` | Every source: where from, licence, SHA-256; the licence findings of step 0 |
| `freeze.sha256` | SHA-256 of the four files above and the plants hash, taken at the freeze |
| `plants/key.sha256` | SHA-256 of the planted-error answer key; `plants/key.json` is added after scoring |
| `step0/` | Step 0: the licence evidence (`qul-licence-excerpts.txt`) and the text check (`text.json`) |
| `rounds/a-pass-a/`, `rounds/b-pass-b/` | The two passes: prompt, packets, tags |
| `rounds/c-compare/` | Agreement numbers and the list of disagreements |
| `rounds/d-rulings/` | The ruler's prompt and every ruling with its reason |
| `rounds/e-glosses/` | The short meanings: prompt, proposals, review |
| `rounds/f-here/` | The per-place meanings: prompt, proposals, rulings |
| `rounds/g-check/` | The full check: the packets the checkers read (with plants), prompt, findings, plant score |
| `rounds/h-check-rulings/` | Rulings on the checkers' real findings, and what was applied |
| `rounds/i-lane-sample/` | The Lane sample: draw, items, page citations, what was seen, the score |
| `rounds/j-place-sample/` | The per-place sample: draw, items, results |
| `current/juz-amma.tsv` | The final tags, one surface word per line |
| `current/lexicon.tsv` | The final lemmas: id, lemma, root, pos, short meaning |
| `current/here.tsv` | The final per-place meanings |
| `problems.md` | Problems log: what went wrong, who found it, what we did |
| `RESULTS.md`, `RESULTS.json` | The result against the bar; `readyToShip` decides whether the site shows it |

### Tag lines (`tags-*.tsv`, `current/juz-amma.tsv`)

Tab-separated, one surface word per line, with a header `at	word	components	note`:

```
78:7:0	وَٱلْجِبَالَ	وَ~-~P|جَبَل~ج ب ل~N
```

In `current/` each component is followed by its id: `وَ~-~P=VA-ARA0012|جَبَل~ج ب ل~N=VA-ARA0013`.

### Ids and the dictionary entries

- An id is `VA-ARA` + four digits (`docs/word-numbers-every-tradition-plan.md` section 2, rule
  `^VA-([A-Z]{1}|[A-Z]{3})(\d{4,})$`). **One id per lemma** (as Strong's numbers are per word, not per root); the
  root is kept in the entry, so "every word of this root" can be added later without renumbering. Ids are given in
  order of first appearance (surah, verse, word, component) and are **never reused or renumbered**; later surahs only
  add new ids.
- Each id has an entry in `data/lexicon/arabic-va.json`:
  `{ "lemma": "<vowelled Arabic>", "translit": "<by rule>", "root": "<letters>", "gloss": "<short meaning>", "src": "VA", "count": <places> }`.
- The reader's tags (`data/strongs/tanzil/quran.json`) are built from `current/juz-amma.tsv`:
  `"78:7": [["<surface word>", "VA-ARA0012", "VA-ARA0013"], ...]`, the same shape as the Bible's Strong's tags. The
  per-place meanings go in `data/strongs/tanzil/quran.here.json`, keyed "surah:verse" -> tag index -> id -> meaning.

## METHOD-CHANGES

(none yet)
