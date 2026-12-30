# Record format and rules (frozen 2026-12-30, before any tagging)

This file says what every file in this folder holds, and the rules the taggers and checkers follow. It is not edited
after tagging starts; a later change goes in `METHOD-CHANGES` at the bottom, dated, never in place.

## Surface words

- Our text: `data/texts/gita/sanskrit/gita/2.json` (Devanagari, as printed in Besant's 4th edition, from Wikisource).
- A **surface word** is a run of characters between spaces, with the dandas (। ॥) and verse numbers left out. The
  avagraha (ऽ) stays inside its word. Speaker lines ("सञ्जय उवाच") are words like any other.
- Words are counted per verse from 0: `13:2` is the third word of verse 13.
- One surface word often holds several dictionary words, joined by sandhi or in a compound
  (कृपयाऽऽविष्टमश्रुपूर्णाकुलेक्षणम् = kṛpayā + āviṣṭam + aśru + pūrṇa + ākula + īkṣaṇam). Each of those is a
  **component**, in reading order.

## Lemma rules (the same for every pass; they are the Digital Corpus of Sanskrit's conventions)

- Nouns and adjectives: under their stem (bhagavant, mahat, ātman, karman, dhīmat), not the nominative.
- Pronouns: under DCS's stems: mad (aham, mām, me, mayā...), tvad (tvam, tvām, te, tvayā...), asmad (vayam, naḥ...),
  yuṣmad, tad (saḥ, tam, te, tasmāt...), etad, idam (ayam, imam, ime, asya...), adas, yad, kim, sarva, ka.
- Verbs: every verb form (finite, participle, absolutive, infinitive, gerundive) under its root with its preverbs
  joined to it as one lemma: sam-upa-sthā -> samupasthā, ā-viś -> āviś, prati-yudh -> pratiyudh. Past participles
  used as adjectives (pūrṇa, mūḍha) still go under their root (pṛ, muh).
- The negative prefix a-/an- in a compound or adjective is its own component, lemma "a" (avyaya, an-ārya ->
  a + ārya).
- Indeclinables as themselves: ca, eva, hi, na, api, iti, tu, iva, vā, atha, tathā, yathā, iha.
- Names under their stem (arjuna, kṛṣṇa, pārtha, saṃjaya, madhusūdana).
- Lemmas are written in IAST, lower case, without accents.

## Comparing lemmas between passes

`lemmaKey` in `scripts/gita-words/lib.mts`: NFC, lower case, ṁ = ṃ, no hyphens, spaces or apostrophes, trailing
homograph digits dropped, "an" counted as "a". Nothing else is merged: kṛ and kṛt are different lemmas.

## Files

| File | What it is |
|---|---|
| `README.md` | Plain-English start here |
| `FORMAT.md` | This file |
| `passbar.json` | The pass bar, frozen before tagging |
| `SOURCES.md` | Every source: URL, upstream commit, licence, SHA-256 |
| `freeze.sha256` | SHA-256 of the four files above and the plants hash, taken at the freeze |
| `plants/key.sha256` | SHA-256 of the planted-error answer key; `plants/key.json` is added after scoring |
| `step0/differences.tsv` | Step 0: where our Devanagari and the DCS edition differ |
| `rounds/a-dcs/tags.tsv` | Pass A: the DCS annotation mapped onto our surface words |
| `rounds/b-claude/` | Pass B: the prompt (`PROMPT.md`), the model, and its tags (`tags.tsv`) |
| `rounds/c-compare/` | Agreement numbers and the list of disagreements |
| `rounds/d-rulings/` | The ruler's prompt and every ruling with its reason |
| `rounds/e-check/` | The full check: the packet the checker read (with plants), its prompt, its findings, the plant score |
| `rounds/f-check-rulings/` | Rulings on the checker's real findings, and what was applied |
| `rounds/g-mw-sample/` | The Monier-Williams sample: the 30 items, page citations, what was seen, the score |
| `current/gita-2.tsv` | The final tags, one surface word per line |
| `problems.md` | Problems log: what went wrong, who found it, what we did |
| `METHOD-CHANGES` | (bottom of this file) any rule changed after the freeze, dated, with the reason |

### Tag lines (`tags.tsv`, `current/gita-2.tsv`)

Tab-separated, one surface word per line, with a header:

```
at      word                          components                               note
1:3     कृपयाऽऽविष्टमश्रुपूर्णाकुलेक्षणम्   kṛpā|āviś|aśru|pṛ|ākula|īkṣaṇa
```

- `at`: verse:word index. `word`: the surface word as printed in our text.
- `components`: lemmas in reading order, joined by `|`. In `current/` each lemma is followed by its id:
  `kṛpā=VA-SAN0005|āviś=VA-SAN0006|...`.
- `note`: empty, or a skip reason, or a short remark (a variant, a ruling number).

### Ids and the dictionary entries

- An id is `VA-SAN` + four digits (`docs/word-numbers-every-tradition-plan.md` section 2, rule
  `^VA-([A-Z]{1}|[A-Z]{3})(\d{4,})$`). One id per lemma. Ids are given in order of first appearance in chapter 2
  (verse order, then component order) and are **never reused or renumbered**; later chapters only add new ids.
- Each id has an entry in `data/lexicon/sanskrit-va.json`:
  `{ "lemma": "<Devanagari>", "translit": "<IAST>", "gloss": "<short meaning>", "def": "<longer meaning>", "src": "DCS" | "VA", "dcs": <DCS LemmaId> }`.
  `src: "DCS"`: the gloss and def are DCS's (CC BY 4.0), shortened: the senses DCS's annotators gave this lemma in
  chapter 2 (WordSem) first, then up to four English meanings from DCS's dictionary. `src: "VA"`: no DCS entry fits
  (a ruling changed the lemma); a short meaning written by AI and labelled so.
- The reader's tags (`data/strongs/sanskrit/gita.json`) are built from `current/gita-2.tsv`:
  `"2:13": [["<surface word>", "VA-SAN0001", ...], ...]`, the same shape as the Bible's Strong's tags.

## METHOD-CHANGES

(none yet)
