# Sample 1: 30 words of the Bhagavad Gita word numbers, chapters 13-18, against Monier-Williams (1899)

You check word numbers against a printed, public-domain dictionary: Monier-Williams, *A Sanskrit-English Dictionary*
(Oxford, 1899). You made none of this data and did not read any earlier check of it.

## Input

`workbench/gita-word-numbers/chapters-13-18/rounds/g-mw-sample/items.tsv`: 30 surface words drawn at random (seed and
draw in `draw.json`, recorded before judging), one member of each: item number, place (`chapter:verse:word`, word
index from 0 in the verse, not counting dandas and verse numbers), the printed word, which member, id, lemma (IAST,
Devanagari), the **here meaning** (what the card shows first for this place; empty for many words), the **short
meaning** (the word's general meaning, shown at every place; shown under the here meaning when there is one), and its
source. Verses: `data/texts/gita/sanskrit/gita/<ch>.json`, Besant's English in `data/texts/gita/besant/gita/<ch>.json`.

## Where to look

- The scan: https://archive.org/details/ASanskritEnglishDictionary (1899, Public Domain Mark); if a page is hard to
  read, https://archive.org/details/sanskritenglishd00moniuoft. Earlier readers found the page images at leaf =
  printed page + 41 (`https://archive.org/download/ASanskritEnglishDictionary/page/n<leaf>.jpg`); check this
  yourself. archive.org's OCR text of the book may help you find a page. Download page images to your own new temp
  folder and look at them (the Read tool shows images). Never run anything you download. Read only; no sign-ins.
- To find which page to open you may use Cologne's digital Monier-Williams (https://www.sanskrit-lexicon.uni-koeln.de/;
  "[Page 123,2]" = printed page, column). It is CC BY-NC-SA: copy nothing from it except page and column numbers.

## For each item, decide (strict, per place)

1. The lemma is an MW headword (or MW lists it under a root or prefix entry).
2. **The meaning the card shows for this place** (the here meaning if there is one, else the short meaning) is a sense
   MW gives for that headword AND it is the sense used at this place. If it has several parts ("supreme; intent on"),
   every part must be a sense MW gives AND be the sense used here.
3. Where a here meaning is shown, the short (general) meaning under it must also be a sense MW gives for the headword
   (it need not be this place's sense).
4. **Pronouns and number:** a pronoun's meaning must match its form here: case and number ("he, she, it" for तं
   "him" or for तौ "those two" is wrong; "I" for मम "my" is wrong). A noun or adjective meaning given in the wrong
   number is wrong too. A general meaning in words that are not MW's sense is wrong (wording may differ, the sense not).
Wording need not be MW's, but the sense must be. Item result: `ok`, `wrong` (say which part and why), or `not found`
(counts as wrong). Cite printed page and column.
**Judge every item on the page image** (the OCR text may help you find the page): tag `seen: scan`. An item you could
not see on the image is `not found`.

## Output

`workbench/gita-word-numbers/chapters-13-18/rounds/g-mw-sample/results.tsv`, UTF-8, tab-separated, header:

```
n	id	lemma	result	mw_headword	page_col	seen	mw_sense_supporting	why
```

One line per item, last line `#DONE ok=<n> wrong=<n> not_found=<n>`. Reply with only that line and one sentence on
how the items were seen. Be honest: an item you could not check is `not found`, never `ok`.
