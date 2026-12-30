# Dictionary sample 3 (round k): 30 AI-written short meanings against Monier-Williams (1899)

You check short meanings written by AI against a printed, public-domain dictionary: Monier-Williams, *A
Sanskrit-English Dictionary* (Oxford, 1899). You made none of this data and did not read the earlier samples or round j's re-check.

## Input

`workbench/gita-word-numbers/rounds/k-mw-sample-3/items.tsv`: 30 dictionary entries drawn at random (seed and draw
in `draw.json`, recorded before judging) from the AI-written short meanings that the earlier sample (round i) did not draw, after round j re-checked them all. Each: item number, id,
lemma (IAST, Devanagari), the short meaning, and the places in Bhagavad Gita chapter 2 where the lemma is used
(verse:word index from 0, the printed word). Verses: `data/texts/gita/sanskrit/gita/2.json`, Besant's English in
`data/texts/gita/besant/gita/2.json`.

## Where to look

- The scan: https://archive.org/details/ASanskritEnglishDictionary (1899, Public Domain Mark); if a page is hard to
  read, https://archive.org/details/sanskritenglishd00moniuoft. An earlier reader found that in the first item the
  page images are at leaf = printed page + 41 (`https://archive.org/download/ASanskritEnglishDictionary/page/n<leaf>.jpg`
  or the BookReader); check this yourself. archive.org's full-text search inside the book can find a page. Download
  page images to your own temp folder and look at them (the Read tool shows images). Read only; no sign-ins, no posting.
- To find which page to open you may use Cologne's digital Monier-Williams (https://www.sanskrit-lexicon.uni-koeln.de/;
  "[Page 123,2]" = printed page, column). It is CC BY-NC-SA: copy nothing from it except page and column numbers.

## For each item, decide (strict)

1. The lemma is an MW headword (or MW lists it under a root or prefix entry).
2. **The short meaning is a sense MW gives for that headword, AND it is the sense used at the item's places in
   chapter 2.** A meaning MW gives but that the Gita does not use here is `wrong`. A meaning the Gita uses but MW does
   not support is `wrong`. If the short meaning has two parts ("supreme; intent on"), every part must pass. Wording
   need not be MW's, but the sense must be.
Item result: `ok`, `wrong` (say which part and why), or `not found` (counts as wrong). Cite printed page and column.
Tag what you saw: `seen: scan` (page image), `seen: scan text` (archive.org OCR of that page), or `seen: Cologne only`.

## Output

`workbench/gita-word-numbers/rounds/k-mw-sample-3/results.tsv`, UTF-8, tab-separated, header:

```
n	id	lemma	result	mw_headword	page_col	seen	mw_sense_supporting	why
```

One line per item, last line `#DONE ok=<n> wrong=<n> not_found=<n>`. Reply with only that line and one sentence on
how the items were seen. Be honest: an item you could not check is `not found`, never `ok`.
