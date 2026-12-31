# Round j, step 1: check AI-written short meanings against Monier-Williams (1899)

The short meanings ("gloss") in your batch were written by AI for the Bhagavad Gita word numbers, chapters 13-18.
In chapters 1-6, strict samples of such meanings found errors of two kinds (a sense MW gives that the Gita does not
use there, or a sense the Gita uses that MW does not give). You are a reader; you made none of this. Check EVERY entry
in your batch on the 1899 page scan.

## Input

`workbench/gita-word-numbers/chapters-13-18/rounds/j-ai-gloss-recheck/batch-<N>.tsv` (your batch number is in your
task): id, lemma (IAST, Devanagari), the short meaning, DCS's longer meaning, and the places (ch:verse:word index from
0, printed word). Verses: `data/texts/gita/sanskrit/gita/<ch>.json`; Besant's
English: `data/texts/gita/besant/gita/<ch>.json`.

## Where to look

- The scan: https://archive.org/details/ASanskritEnglishDictionary (1899, Public Domain Mark). Page images:
  `https://archive.org/download/ASanskritEnglishDictionary/page/n<leaf>.jpg` with leaf = printed page + 41 (held on
  every page earlier readers opened; check it). archive.org's OCR text of the book (the `_djvu.txt` file named in
  https://archive.org/metadata/ASanskritEnglishDictionary) helps find the page. Save downloads in your own new folder
  (named in your task); never run anything you download. Read the page image (crop to the column if that helps; the
  Read tool shows images). Read only; no sign-ins.
- Cologne's digital MW (https://www.sanskrit-lexicon.uni-koeln.de/) only to find page and column; it is CC BY-NC-SA,
  copy nothing from it but those numbers. It may refuse requests after a while.

## For each entry

The short meaning passes only if every part of it ("a; b") is (1) a sense MW gives for that headword (or for the
word under the root/prefix entry where MW lists it) AND (2) the sense used at the entry's places.
- `ok`: passes. Cite page and column and quote MW's supporting words.
- `fix`: does not pass; give a new short meaning (1-6 plain English words) that MW supports AND that the Gita uses
  there, preferring MW's own wording; quote MW's words and cite page and column.
- `no-entry`: MW has no sense that fits the Gita's use (or no headword); give the best short meaning for the verse's
  sense, preferring DCS's or MW's nearest wording, and justify it in one line.
**Judge every entry on the page IMAGE** (in chapters 1-6 most items of this round were read on OCR text only; not
here). Tag `seen: scan` (page image). If an image truly cannot be read, tag `seen: scan text` and say why.

## Output

`workbench/gita-word-numbers/chapters-13-18/rounds/j-ai-gloss-recheck/read-<N>.tsv`, UTF-8, tab-separated, header:

```
id	lemma	result	new_gloss	mw_headword	page_col	seen	mw_words	why
```

One line per entry in your batch, last line `#DONE ok=<n> fix=<n> no_entry=<n>`. Reply with only that line. Never
mark `ok` without having seen the headword and the supporting sense.
