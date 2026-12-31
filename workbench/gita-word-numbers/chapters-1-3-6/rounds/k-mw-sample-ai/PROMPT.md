# Sample 2: 30 AI-written short meanings of chapters 1 and 3-6 against Monier-Williams (1899)

You check word numbers against a printed, public-domain dictionary: Monier-Williams, *A Sanskrit-English Dictionary*
(Oxford, 1899). You made none of this data and did not read any earlier check of it.

## Input

`workbench/gita-word-numbers/chapters-1-3-6/rounds/k-mw-sample-ai/items.tsv`: 30 dictionary entries drawn at random (seed and draw in `draw.json`, recorded before judging) from the short meanings written by AI that were not already scan-checked for chapter 2: item number, id, lemma (IAST, Devanagari), the short meaning, its source, and its places (ch:verse:word index from 0, printed word). Verses: `data/texts/gita/sanskrit/gita/<ch>.json`,
Besant's English in `data/texts/gita/besant/gita/<ch>.json`.

## Where to look

- The scan: https://archive.org/details/ASanskritEnglishDictionary (1899, Public Domain Mark); if a page is hard to
  read, https://archive.org/details/sanskritenglishd00moniuoft. Earlier readers found the page images at leaf =
  printed page + 41 (`https://archive.org/download/ASanskritEnglishDictionary/page/n<leaf>.jpg`); check this
  yourself. archive.org's OCR text of the book can find a page. Download page images to your own new temp folder and
  look at them (the Read tool shows images). Never run anything you download. Read only; no sign-ins, no posting.
- To find which page to open you may use Cologne's digital Monier-Williams (https://www.sanskrit-lexicon.uni-koeln.de/;
  "[Page 123,2]" = printed page, column). It is CC BY-NC-SA: copy nothing from it except page and column numbers.

## For each item, decide (strict)

1. The lemma is an MW headword (or MW lists it under a root or prefix entry).
2. **The short meaning is a sense MW gives for that headword, AND it is the sense used at the item's place(s).** A
   meaning MW gives but that the Gita does not use there is `wrong`. A meaning the Gita uses but MW does not support is
   `wrong`. If the short meaning has two parts ("supreme; intent on"), every part must pass. Wording need not be MW's,
   but the sense must be.
Item result: `ok`, `wrong` (say which part and why), or `not found` (counts as wrong). Cite printed page and column.
Tag what you saw: `seen: scan` (page image), `seen: scan text` (archive.org OCR of that page), or `seen: Cologne only`.
**Open the page image for every item** (the OCR text may help you find the page, but the judgement is made on the
image); use `seen: scan text` only if the image of that page cannot be read, and say why in `why`.

## Output

`workbench/gita-word-numbers/chapters-1-3-6/rounds/k-mw-sample-ai/results.tsv`, UTF-8, tab-separated, header:

```
n	id	lemma	result	mw_headword	page_col	seen	mw_sense_supporting	why
```

One line per item, last line `#DONE ok=<n> wrong=<n> not_found=<n>`. Reply with only that line and one sentence on
how the items were seen. Be honest: an item you could not check is `not found`, never `ok`.
