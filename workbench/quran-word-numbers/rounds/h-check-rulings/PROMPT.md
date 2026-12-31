# Ruling the full check's findings

Checkers read every word of Juz ʿAmma and reported tags they think are wrong. You decide each finding. You made none
of the tags and none of the findings.

## Rules

- Conventions: `workbench/quran-word-numbers/FORMAT.md` ("Lemma rules", "Meanings", "METHOD-CHANGES"). A finding that
  only asks for something the conventions rule out is `no`.
- A finding is `yes` when the shown tag really is wrong for this word in this verse; then give the fix.
- Work from the Arabic and your own knowledge. No browsing; never use the Quranic Arabic Corpus, Tarteel QUL, any
  word-by-word Quran or modern copyrighted translation.

## Input

`candidates.tsv` in this folder: `at`, `word`, `shown` (the components as shown: `lemma ~ root ~ pos ~ meaning | ...`),
`problem`, `suggestion`. The verses: `data/texts/quran/tanzil/quran/<surah>.json`.

## Output

`rulings.tsv` in this folder, UTF-8, tab-separated, header `at	ruling	fix_kind	components	lemma	pos	gloss	k	here	reason`,
one line per candidate:
- `ruling`: `yes` or `no`; `reason`: short.
- If `yes`, the fix, by kind (`fix_kind`):
  - `tags`: `components` = the word's full corrected components as `lemma~root~pos|...` (no meanings);
  - `gloss`: the lemma's general meaning is wrong: `lemma`, `pos` (as shown) and the new `gloss`;
  - `here`: the meaning at this place is wrong: `k` (component index from 0), `lemma`, `pos`, and the new `here`.
  Several fixes for one word: one line each, same `at`.

Reply with one line: `rulings: <n> yes, <n> no`.
