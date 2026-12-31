# Record format and rules (frozen 2026-12-31, before any tagging)

This file says what every file in this folder holds, and the rules the taggers and checkers follow. It is not edited
after tagging starts; a later change goes in `METHOD-CHANGES.md`, dated, never in place.

## The text is never changed

- Our text: the Dhammapada in Pali, Mahāsaṅgīti edition, from SuttaCentral's bilara-data (CC0), as imported into
  `data/texts/dhammapada/pli/dhp/1.json` ... `26.json` (catalog version `pli`, work `dhammapada`). The 26 files are the
  26 vaggas (chapters); the verse numbers run 1-423 through the book, so a verse is addressed `chapter:verse` (`1:5`).
  The numbers are an **overlay**: they point at the words as they are. Nothing here re-spells, splits, joins or
  re-orders a character of it, on the site or in anything we release.
- A **surface word** is one space-separated token of a verse, with its leading and trailing punctuation (`, ; . “ ” —`)
  left out; a token with no letter is not a word. Inner punctuation stays in the word (`katan”ti`). Words are counted
  per verse from 0: `1:5:3` is the fourth word of verse 5, in chapter 1.
- Some verses begin with the title of the story the commentary tells about them, printed in the edition as one word
  (`Maṭṭhakuṇḍalīvatthu`, "the story of Maṭṭhakuṇḍalī"). It is a word of the text on the site, so it is tagged like any
  other word.
- One surface word often holds several dictionary words, joined in a compound or by sandhi (`cakkaṁva` = cakka + iva;
  `dukkhamanveti` = dukkha + anveti; `manopubbaṅgamā` = mano + pubbaṅgama). Each is a **component**, in reading order.

## Lemma rules (the same for every pass)

Every component is written `lemma~pos`.

- `lemma`: the dictionary form, in the roman letters of our text (ā ī ū ṅ ñ ṭ ḍ ṇ ḷ ṁ), lower case (a name with a
  capital), as the standard Pali-English dictionaries list headwords:
  - **nouns and adjectives** under their stem: a-stems in -a (`dhamma`, `citta`), ā-stems in -ā (`saddhā`), i/ī-, u/ū-
    stems as such (`aggi`, `nadī`, `bhikkhu`); n-stems in -an (`attan`, `rājan`, `brahman`; but `kamma`, not `kamman`); mano-stems as `mano` (`mana` and `mano` are one word); -ant/-mant/-vant adjectives in -ant/-mant/-vant
    (`satimant`, `guṇavant`); -ar/-tar agent nouns in -ar (`satthar`, `kattar`). Feminine forms of adjectives go under
    the masculine stem. Plurals and every case under the stem.
  - **verbs**: every finite form (any person, number, tense, mood) under the 3rd person singular present indicative
    active (`karoti`, `bhāsati`, `anveti`, `sammati`); passives and causatives as their own verbs, in their own 3rd
    singular present (`vuccati`, `kārāpeti`). Prefixes (upasagga) stay with the verb (`anveti`, `upanayhati`). The
    present participle, the gerund/absolutive (-tvā, -ya), the infinitive (-tuṁ) go under the verb (pos `V`). The past
    participle (-ta, -na: `paduṭṭha`, `pasanna`) and the future passive participle (-tabba, -anīya, -ya) are their own
    lemmas, in their stem, pos `N`.
  - **compounds** are split into their members, each its own component, at the joins a dictionary would show between
    words. A member that a dictionary lists as one word (`pubbaṅgama`, `brahmacariya`, `dhammapada`) stays whole; a
    word with an upasagga prefix stays whole (`pamāda`, `appamāda` = a + pamāda).
  - **the negative prefix** a-/an- is its own component, lemma `a`, pos `P` (`asubha` = a + subha; `anicca` = a +
    nicca; `appamāda` = a + pamāda). `na` as a word is `na`.
  - **sandhi**: a word joined to the next by sandhi is two components (`sammantīdha` = sammati + idha;
    `tesūpasammati` = ta + upasammati), each under its own lemma.
  - **enclitics** as their own components: `ca`, `ce`, `pi` (lemma `api`), `va`/`'va` meaning "like" (lemma `iva`),
    `va`/`'va` meaning "only, just" (lemma `eva`), `ti`/`”ti` (lemma `iti`), `hi`, `nu`, `su`.
- **pronouns** (pos `PRON`) under one lemma each: `ta` (so, sā, taṁ, te as "they", tassa, tesaṁ; also the enclitic
  `naṁ` "him/it"), `eta` (esa, etaṁ), `ima` (ayaṁ, idaṁ), `ya` (yo, yā, yaṁ, ye), `ka` (ko, kiṁ, kassa), `ahaṁ`
  (ahaṁ, maṁ, me, mayaṁ, amhe, no), `tvaṁ` (tvaṁ, taṁ as "you", te as "to you", tumhe, vo), `amu`. `attan` "self" is a
  noun (`N`); `sabba`, `añña`, `para` are adjectives (`N`).
- **particles, adverbs and other indeclinables** (pos `P`) as themselves: `na`, `ca`, `vā`, `hi`, `ce`, `eva`, `api`,
  `iti`, `iva`, `idha`, `tato`, `yato`, `tattha`, `yattha`, `kudācanaṁ`, `sadā`, `ve`, `have`, `mā`, `atha`, `yathā`,
  `tathā`, `yadā`, `tadā`, `puna`, `sace`. Numerals are `N` (`eka`, `dvi`, `sata`).
- **names** (pos `NAME`) whole, under their stem, with a capital (`Devadatta`, `Māra` as the name of Māra, `Tissa`,
  `Maṭṭhakuṇḍalī`); a title word in a name is its own component (`Tissattheravatthu` = Tissa + thera + vatthu).
- **pos**: `N` (noun, adjective, past or future passive participle, numeral), `V` (verb and its non-finite forms above),
  `P` (particle, adverb, prefix `a`, conjunction), `PRON`, `NAME`.

## Comparing passes

`lemmaKey` in `scripts/pali-numbers/lib.mts`: NFC, lower case, ṃ and ŋ as ṁ, a final ṁ dropped, a final -an as -a,
`an` (the prefix) as `a`. Diacritics are kept (`kāma` and `kama` differ). The agreement figure: for each pass-A
component, does pass B give the same lemmaKey somewhere in the same surface word? `idKey` = lemmaKey plus `|V` for a
verb and `|NAME` for a name; one id per idKey.

## Meanings

- Each lemma gets one **short meaning** (1-6 words; several senses separated by `; `), written by AI (Claude) from the
  Pali in plain modern English after the lemmas are ruled (`rounds/e-glosses/`): the word's sense in general, as a
  dictionary gives it, never one school's reading.
- **Key terms** keep one wording, with the Pali word itself where English has no fair equivalent: `dhamma` "Dhamma
  (the teaching); thing, phenomenon; nature, quality" (the sense picked per place); `nibbāna` "nibbana, extinguishing
  (of greed, hatred, delusion)"; `kamma` "action, deed (kamma)"; `buddha` "Buddha, awakened one"; `saṅgha` "Sangha,
  community (of monks)"; `bhikkhu` "monk (bhikkhu)"; `arahant` "perfected one (arahant)"; `dukkha` "suffering, pain";
  `taṇhā` "craving"; `brāhmaṇa` "brahmin"; `deva` "god, deity"; `Māra` (NAME) "Māra (the tempter)"; `tathāgata`
  "Tathagata (the Buddha)"; `magga` "path"; `sīla` "ethical conduct". Never "God", never "soul" for `attan` (write
  "self, oneself").
- Where the short meaning has several senses (it holds `; ` or `, `), and at **every pronoun place**, each place gets
  a **here** meaning: the one sense that fits this verse (for a pronoun: its case and number here, "him", "their"),
  proposed by one AI helper and ruled by another (`rounds/f-here/`). The card shows "here: ..." first, labelled as
  chosen by AI, and the general meaning under it.
- No English translation is shown to any helper (SOURCES.md: the translator of the site's English asks that it not be
  used for AI work). The helpers work from the Pali.

## Files

| File | What it is |
|---|---|
| `README.md` | Plain-English start here |
| `FORMAT.md` | This file |
| `passbar.json` | The pass bar, frozen before tagging |
| `SOURCES.md` | Every source: where from, licence, SHA-256; the licence findings of step 0 |
| `freeze.sha256` | SHA-256 of the four files above and the plants hash, taken at the freeze |
| `plants/key.sha256` | SHA-256 of the planted-error answer key; `plants/key.json` is added after scoring |
| `step0/` | Step 0: the text check (`text.json`) and the licence evidence |
| `rounds/a-pass-a/`, `rounds/b-pass-b/` | The two passes: prompt, packets, tags |
| `rounds/c-compare/` | Agreement numbers and the list of disagreements |
| `rounds/d-rulings/` | The ruler's prompt and every ruling with its reason |
| `rounds/e-glosses/` | The short meanings and the joins of look-alike lemmas |
| `rounds/f-here/` | The per-place meanings: proposals and rulings |
| `rounds/g-check/` | The full check: the packets the checkers read (with plants), findings, plant score |
| `rounds/h-check-rulings/` | Rulings on the checkers' real findings, and what was applied |
| `rounds/i-homographs/` | One word, one id: look-alike entries ruled before the samples |
| `rounds/j-sample-1/` | Sample 1: 30 places, strict, on the PED page images |
| `rounds/k-sample-2/` | Sample 2: 30 AI-written short meanings, on the PED page images |
| `current/dhp.tsv` | The final tags, one surface word per line |
| `current/lexicon.tsv` | The final lemmas: id, lemma, pos, count, short meaning |
| `current/here.tsv` | The final per-place meanings |
| `METHOD-CHANGES.md` | Every change of method after the freeze, dated |
| `problems.md` | Problems log: what went wrong, who found it, what we did |
| `RESULTS.md`, `RESULTS.json` | The result against the bar; `readyToShip` decides whether the site shows it |

### Tag lines (`tags-*.tsv`, `current/dhp.tsv`)

Tab-separated, one surface word per line, with a header `at	word	components	note`:

```
1:1:6	cakkaṁva	cakka~N|iva~P
```

In `current/` each component is followed by its id: `cakka~N=VA-PLI0031|iva~P=VA-PLI0032`.

### Ids and the dictionary entries

- An id is `VA-PLI` + four digits (`docs/word-numbers-every-tradition-plan.md` section 2). **One id per lemma**
  (idKey). Ids are given in order of first appearance (chapter, verse, word, component) and are **never reused or
  renumbered** once shipped.
- Each id has an entry in `data/lexicon/pali-va.json`: `{ "lemma": "<lemma>", "gloss": "<short meaning>", "src": "VA",
  "count": <places> }`.
- The reader's tags (`data/strongs/pli/dhp.json`) are built from `current/dhp.tsv`: `"1:1": [["<surface word>",
  "VA-PLI0001", ...], ...]`, the same shape as the Bible's Strong's tags; the per-place meanings go in
  `data/strongs/pli/dhp.here.json`, keyed "chapter:verse" -> tag index -> id -> meaning.
