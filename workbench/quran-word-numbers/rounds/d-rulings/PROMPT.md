# Rulings: where the two tagging passes disagree

Two helpers tagged every Arabic word of Juz ʿAmma (surahs 78-114, Tanzil text) separately with lemma, root and part
of speech. You tagged none of it. For each word where they differ, you decide the right tags.

## Rules

- Read and follow `workbench/quran-word-numbers/FORMAT.md`, sections "The text is never changed", "Lemma rules" and
  "METHOD-CHANGES". Those rules decide conventions (prefixes and attached pronouns as components, verbs under the 3rd
  masc. sing. perfect of their own form, nouns singular without case ending, feminine adjectives under the masculine,
  participles and verbal nouns their own lemmas, names root `-`, standard spelling fully vowelled, hamzat al-wasl
  written as plain alif ا with its vowel, e.g. اِتَّخَذَ, final weak nouns with ى as dictionaries print them: ضُحًى).
- Work from the Arabic and your own knowledge. No browsing. Never use or recall the Quranic Arabic Corpus, Tarteel QUL
  or any other word-by-word Quran or morphology dataset.
- Do not read other files under `workbench/quran-word-numbers/rounds/` than this folder's packets.
- You may choose pass A, pass B, or neither (write your own). Spelling differences only (same word, different vowel
  marks): pick the standard dictionary spelling.

## Input

`packet-1.txt` and `packet-2.txt` in this folder: each verse (`## surah:verse text`), then
`place<TAB>word<TAB>A: components<TAB>B: components`. Components are `lemma~root~pos` joined by `|`.

## Output

`rulings-1.tsv` and `rulings-2.tsv` in this folder (one per packet), UTF-8, tab-separated, header
`at	word	components	chose	reason`, one line per word of the packet:
- `components`: the final tags, same format (`lemma~root~pos|...`), every component of the word in reading order.
- `chose`: `A`, `B` or `own`.
- `reason`: short, plain (e.g. "feminine adjective under the masculine (rule 4)", "spelling only", "root is d-n-w").

Reply with one line: `rulings: <n> words, A=<n> B=<n> own=<n>`.
