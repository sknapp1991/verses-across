# Dictionary sample: 30 words against Monier-Williams (1899)

You check our word data against a printed, public-domain dictionary: Monier-Williams, *A Sanskrit-English
Dictionary* (Oxford, 1899). You did not make any of this data.

## Input

`workbench/gita-word-numbers/rounds/g-mw-sample/items.tsv`: 30 items drawn at random (fixed seed). Each: item number,
place (Bhagavad Gita 2, verse:word index from 0), the printed word, which member of it (for a compound or sandhi
group, "2 of 4" = its second member), our lemma (IAST and Devanagari), our meaning (short gloss / longer
definition, from the Digital Corpus of Sanskrit), our id. The verse text: `data/texts/gita/sanskrit/gita/2.json`
(and Besant's English in `data/texts/gita/besant/gita/2.json`).

## Where to look

- The scan: https://archive.org/details/ASanskritEnglishDictionary (1899, Public Domain Mark). If a page is hard to
  read there, https://archive.org/details/sanskritenglishd00moniuoft (Toronto copy of the same 1899 edition).
  Page images: `https://archive.org/download/<identifier>/page/n<leaf>.jpg` or the BookReader; archive.org's
  full-text search inside the book (`https://archive.org/advancedsearch.php`, or
  `https://<server>/fulltext/inside.php?item_id=...&doc=...&path=...&q=...`, found from
  `https://archive.org/metadata/<identifier>`) can find the leaf. Download a page image to your own temp folder and
  look at it (the Read tool shows images). Read only; post nothing; no sign-ins.
- To find WHICH page to open you may use Cologne's digital Monier-Williams (https://www.sanskrit-lexicon.uni-koeln.de/,
  its entries give "[Page 123,2]" = printed page and column). Its data is CC BY-NC-SA: use it only to locate the
  page; copy nothing from it into our files except the page and column number, and say which items you only saw
  there.

## For each item, decide

1. **Lemma**: is our lemma a headword in MW (or does MW list this word's form under it), right for this member in
   this verse? Verbs are under their root, often with the preverb entry nearby (sam-upa-sthā under sthā or as
   samupa-√sthā).
2. **Meaning**: is our short gloss (or the first part of our definition) one of the senses MW gives for that
   headword?
Item result: `ok` (both right), `wrong` (say which and why), or `not found` (you could not find the headword on the
page or scan). Cite printed page and column (e.g. `p. 1028, col. 2`). Tag what you saw: `seen: scan` (you looked at
the page image and found the headword), `seen: scan text` (archive.org's OCR text of that page), or
`seen: Cologne only` (you could not get the scan page; you read Cologne's entry).

## Output

Write `workbench/gita-word-numbers/rounds/g-mw-sample/results.tsv`, UTF-8, tab-separated, header:

```
n	at	lemma	result	mw_headword	page_col	seen	why
```

One line per item, then a last line `#DONE ok=<n> wrong=<n> not_found=<n>`. Reply with only that last line. Be
honest: an item you could not check is `not found`, never `ok`.
