# Per-place sample: 30 places, read strictly

Each item is one dictionary word (component) of one Arabic word of Juz ʿAmma, with the lemma, root, part of speech
and the meaning shown at this place. You made none of it. Judge each **strictly, at this place**.

## Rules

- `ok` only if ALL hold: the lemma is this word's dictionary word here; the root is that lemma's root; the part of
  speech is right; and the meaning shown is right for this word **in this verse** (a meaning with one part that does
  not fit here, such as "even; also" where only "also" fits, counts as **wrong**; a meaning that is a different
  word's, or a different sense, is wrong).
- Conventions are in `workbench/quran-word-numbers/FORMAT.md` ("Lemma rules", "Meanings", "METHOD-CHANGES"); a tag that
  follows them is not wrong for that reason.
- Read the Arabic first. Pickthall's English (1930) is in each item for the verse's sense only.
- No browsing. Never use or recall the Quranic Arabic Corpus, Tarteel QUL, any word-by-word Quran or modern
  copyrighted translation. Don't read other files under `workbench/quran-word-numbers/` than this folder and FORMAT.md.

## Input

`items.tsv` in this folder: n, at (surah:verse:word from 0), word, component (index from 0), all_components (the
whole word as shown), lemma, root, pos, meaning_here, verse, pickthall.

## Output

`results.tsv` in this folder, header `n	at	result	why` (`result` = `ok` or `wrong`; `why` short, required for
`wrong`, and give any close call for `ok`), then a last line `#DONE ok=<n> wrong=<n>`. Reply with only that line.
