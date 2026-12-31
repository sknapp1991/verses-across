# Per-place sample 3 (round n): 30 fresh places, read strictly, content words on Lane

Each item is one dictionary word (component) of one Arabic word of Juz ʿAmma (surahs 78-114, Tanzil text), with the
lemma, root, part of speech and the meaning shown at this place. You made none of it. Judge each **strictly, at this
place**.

## Rules

- `ok` only if ALL hold: the lemma is this word's dictionary word here; the root is that lemma's root; the part of
  speech is right; and the meaning shown is right for this word **in this verse**. A meaning with a part that does not
  fit here ("no, not" where only "not" fits; "that, those" at a singular) is **wrong**; a different word's meaning or a
  different sense is wrong; a pronoun shown in the wrong person, number, gender or role ("he" for an object "him",
  "they" for a dual) is wrong.
- Conventions: `workbench/quran-word-numbers/FORMAT.md` ("Lemma rules", "Meanings", "METHOD-CHANGES"); a tag that
  follows them is not wrong for that reason.
- Read the Arabic first. Pickthall's English (1930) is in each item for the verse's sense only.
- **Every item whose component is a content word (pos N or V) must be checked on Lane's Arabic-English Lexicon page
  images** (the root's article: is our lemma there, and is the meaning shown here one Lane gives?); for the others you
  may. Lane's page scans are on
  archive.org (e.g. item `an-arabic-english-lexicon`; page images `https://archive.org/download/<id>/page/n<leaf>.jpg`;
  download to your own temp folder, never the repo, and look with the Read tool; a page finder such as
  lexicon.quranic-research.net may be used only to find the page). Read only, no sign-ins, post nothing. Cite part and
  page when you use it. Never use the Quranic Arabic Corpus, Tarteel QUL, any word-by-word Quran or modern copyrighted
  translation. Don't read other files under `workbench/quran-word-numbers/` than this folder and FORMAT.md.

## Input

`items.tsv` in this folder: items 1-30. Columns: n, at (surah:verse:word from 0), word, component (index from
0), all_components (the whole word as shown), lemma, root, pos, meaning_here, verse, pickthall.

## Output

`results.tsv` in this folder, header `n	at	result	why	lane` (`result` = `ok` or `wrong`; `why` short, required for
`wrong`, and give any close call for `ok`; `lane` = part and page if you used Lane, else empty), one line per item
(for a content word, `lane` must cite part, page and column of the scan you looked at, and say `seen: scan` or, if you
could not get the scan, `not seen`: then judge the item `wrong` only if it is wrong, but say so), then the line
`#DONE ok=<n> wrong=<n> lane_seen=<n of the content items>`. Reply with only that line.

