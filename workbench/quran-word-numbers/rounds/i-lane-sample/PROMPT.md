# Lane sample: 30 words against Lane's Arabic-English Lexicon (1863-1893)

You check our word data against a printed, public-domain dictionary: Edward William Lane, *An Arabic-English Lexicon*
(London, 1863-1893; Book I in eight parts, parts 6-8 completed by Stanley Lane-Poole). You made none of this data.

## Input

`items.tsv` in this folder: 30 items drawn at random with a fixed seed. Each: item number, place (surah:verse:word
from 0), the printed word, which component of it (from 0), our lemma, root, part of speech, the meaning we show at
this place, and the verse (Arabic). The conventions: `workbench/quran-word-numbers/FORMAT.md`.

## Where to look

- Lane is arranged by root, in the order of the Arabic alphabet (part 1: ا to ث, 2: ج to خ, 3: د to ز, 4: س to ص,
  5: ض to ع, 6: غ to ف, 7: ق to ك, 8: ل to ي; check the part's title page).
- The scans: archive.org copies of the original printing, e.g. `arabicenglishlex0001edwa` (part 1, 1863),
  `india.history.resource.90882` (part 1), `india.history.resource.94260` (part 3), `in.ernet.dli.2015.76950` and
  `india.history.resource.90597` (part 5), `india.history.resource.94259` and `in.ernet.dli.2015.85363` (part 7); find
  others with `https://archive.org/advancedsearch.php?q=title%3A(arabic-english+lexicon)+AND+creator%3A(lane)&fl[]=identifier&fl[]=title&fl[]=year&rows=50&output=json`.
  Use only printings dated 1863-1893 (not the 1955+ reprints). Page images:
  `https://archive.org/download/<identifier>/page/n<leaf>.jpg` (leaf from 0), or the item's `_jp2.zip`/BookReader;
  `https://archive.org/metadata/<identifier>` lists its files. Download a page image to your own temp folder (your
  scratch directory, never the repo) and look at it (the Read tool shows images). Read only; post nothing; no
  sign-ins.
- To find WHICH page to open you may use an online Lane page finder (lexicon.quranic-research.net, the Perseus Lane,
  ejtaal.net): use it only to find the part and page; copy nothing from it into our files but the part and page
  number, and say which items you only saw there.

## For each item, decide (strict)

1. **Root**: is our root the root under which Lane treats this word?
2. **Lemma**: does Lane's article for that root have our lemma (or this word's form: a verb's form, a noun's
   singular or plural)?
3. **Meaning**: is the meaning we show at this place one Lane gives for that lemma (in other words is fine: "great"
   for Lane's "great, big, large")?

Item result: `ok` (all three right), `wrong` (say which and why), or `not found` (you could not find the root or word
on the page). Cite part, printed page and column (e.g. `part 5, p. 2085, col. 3`). Tag what you saw:
`seen: scan` (you looked at the page image of an 1863-1893 printing and found the word), `seen: scan text`
(archive.org's OCR text of that page), or `seen: finder only` (you could not get the scan; you read only a page
finder). Be honest: an item you could not check is `not found`, never `ok`.

## Output

`results.tsv` in this folder, UTF-8, tab-separated, header

```
n	at	lemma	root	result	lane_word	part_page_col	seen	why
```

one line per item, then a last line `#DONE ok=<n> wrong=<n> not_found=<n>`. Reply with only that last line.
