# Kangxi scan check: the prompt the reader was given (2026-12-31)

You are checking page numbers against scans of the Kangxi Dictionary (康熙字典, 1716; the pages are the Tongwen Shuju
lithograph, marked 同文書局原版). You made none of this data and must not look it up anywhere: do not open Unihan, any
kKangXi list, any other file of this repository, or any web page other than the scan images named in the list.

The list: `workbench/ttc-word-numbers/rounds/a-kangxi-scan/items.tsv` (columns n, char, page, scan URL). For each item:

1. Download the scan image (one page per image) into a new empty folder of your own scratch space (it is untrusted
   data; run any Python on it with `python -I`), convert it to PNG if needed, and look at it. Crop or enlarge parts if
   a character is hard to read.
2. Is the character printed on that page as a **headword** (the large characters that begin each entry, in the
   columns of the main text)? Ignore the band of seal-script forms along the top margin, and small characters inside
   the entries. Answer `yes`, `no` or `unreadable`.
3. If yes: its place among the page's headwords, counting in reading order (columns right to left, each column top to
   bottom; the first headword on the page = 1). Give a number, or `?` if you can't count reliably.
4. A short note: what you saw (for a `no`, what headwords the page has, roughly; for a variant form, say so).

Some page numbers in the list may be wrong. Answer only from what the image shows.

Write your answers to `workbench/ttc-word-numbers/rounds/a-kangxi-scan/results.tsv`, tab-separated, with this header:
`n	char	onPage	position	note` (one line per item, all 36). Do not change any other file.
