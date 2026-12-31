# Round l, step 3: "here" meanings in new wording, on the Monier-Williams (1899) scan (chapters 13-18)

Some "here" meanings (the sense of a word at one place of the Bhagavad Gita, shown on the word card first) use wording
that is not in the entry's own short or longer meaning. Before they are used, each is read on the printed dictionary.
You are a reader; you made none of this.

## Input

`workbench/gita-word-numbers/chapters-13-18/rounds/l-here-senses/scan-<N>.tsv` (your batch is in your task): id, lemma
(IAST), the here meaning, the entry's short meaning, and the places (`chapter:verse:word`, word index from 0 in the
verse, not counting dandas and verse numbers). Verses: `data/texts/gita/sanskrit/gita/<ch>.json`, Besant's English
`data/texts/gita/besant/gita/<ch>.json`.

## Where to look

The scan: https://archive.org/details/ASanskritEnglishDictionary; page images at
`https://archive.org/download/ASanskritEnglishDictionary/page/n<leaf>.jpg`, leaf = printed page + 41 (check it).
The book's OCR text may help find the page. Cologne's digital MW (https://www.sanskrit-lexicon.uni-koeln.de/) only for
page and column (CC BY-NC-SA: copy nothing else). Save downloads in your own new folder (named in your task); never run
anything you download. Read only; no sign-ins. **Judge on the page image.**

## For each line

`ok`: MW gives this sense for the headword (or under the root/prefix entry) AND it is the sense used at every place
listed. `fix`: give MW-supported wording (1-4 plain words) that is the sense at those places. `no`: MW has no such sense
and none fits (say why, and still give the nearest MW wording in `new_here`). Cite page and column, quote MW's words.

## Output

`workbench/gita-word-numbers/chapters-13-18/rounds/l-here-senses/scan-read-<N>.tsv`, UTF-8, tab-separated, header:

```
id	here	result	new_here	page_col	seen	mw_words	why
```

`here` copied exactly from the input. One line per input line; last line `#DONE ok=<n> fix=<n> no=<n>`. Reply with
only that line.
