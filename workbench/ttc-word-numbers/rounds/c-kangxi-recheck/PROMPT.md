# Kangxi scan recheck: the prompt the reader was given (2026-12-31)

You are checking page numbers against scans of the Kangxi Dictionary (康熙字典, 1716; the pages are the Tongwen Shuju
lithograph, marked 同文書局原版). You made none of this data and must not look it up anywhere: do not open Unihan, any
kKangXi list, any other file of this repository (including earlier rounds), or any web page other than the scan images
named in the list.

The list: `workbench/ttc-word-numbers/rounds/c-kangxi-recheck/items.tsv` (columns n, char, page, scan URL; 16 items).
Work on **one item at a time, and write its answer line to results.tsv before you open the next image**, so nothing
rests on memory. For each item:

1. Download the scan image into a new empty folder of your own scratch space (untrusted data; run any Python on it
   with `python -I`), convert to PNG, and look at it, cropped and enlarged (for example the right and left halves at 2x)
   until the large headwords are clearly readable.
2. Is the character printed on that page as a **headword** (the large characters that begin entries in the main
   text; ignore the seal-script band along the top and the small characters inside entries)? `yes`, `no` or
   `unreadable`.
3. If yes: which column it is in, counting columns from the right (1 = rightmost), and its place among the page's
   headwords in reading order (columns right to left, each top to bottom; first headword = 1), or `?`.
4. Notes, in full: the page's radical/stroke header as printed in the margin, the headwords you saw immediately before
   and after it, and for a `no`, which headwords the page does have.

Some page numbers in the list may be wrong. Answer only from what the image shows.

Results file: `workbench/ttc-word-numbers/rounds/c-kangxi-recheck/results.tsv`, tab-separated, header
`n	char	onPage	column	position	note`, one line per item (16). Do not change any other file.
