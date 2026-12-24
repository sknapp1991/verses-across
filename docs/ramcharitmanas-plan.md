# Ramcharitmanas (Growse): plan for Books II to VII

Book I (Bal Kand) is in. The edition is F. S. Growse, *The Ramayana of Tulsi Das*, 6th ed. (Allahabad, 1914),
public domain, archive.org `rmyanaoftuls00tulauoft`. Importer: `scripts/import-ramcharitmanas.ts`.

## Where the books are (PDF pages from 0, approximate: check each first and last page on the image)

| Book | Kanda | PDF pages |
|---|---|---|
| II | Ayodhya | 256-443 |
| III | Forest | 444-485 |
| IV | Kishkindha | 486-509 |
| V | Sundara | 510-549 |
| VI | Lanka | 550-643 |
| VII | Sequel | 644 to about 740 |

Suggested batches: III, IV and V together (about 110 pages), then II, VI and VII on their own.

## Files the scripts need (all under `data/raw/ramcharitmanas/`, not in git)

- `scans/growse1914.pdf`: the scan.
- `scans/<archive id>.txt`: the witnesses, the plain OCR text of other printings.
- The OCR step also uses `scripts/windows-ocr.ps1`, which must be in git with these scripts.

## Steps for each book (`bookN`)

1. `python -I scripts/ramcharitmanas/render.py FROM TO`
2. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/ramcharitmanas/ocr.ps1 -Book bookN -From FROM -To TO`
3. `python -I scripts/ramcharitmanas/footnote-rules.py bookN FROM TO`, then check some pages with and without a rule.
4. Add the `bookN` entry to `BOOKS`: `id` (rcmN), pages, `oddNumbers` (empty at first), and witnesses with the
   patterns that find where the book starts and ends in each. `in.ernet.dli.2015.103982` is volume 1 of the
   5th ed. only. Other volumes may be `...103980` and `...103981` (not checked). Watch the "aligned on" share.
5. Start empty `bookN.read`, `bookN.quotes`, `bookN.slips` in `scripts/data/ramcharitmanas/`.
6. `npx tsx scripts/import-ramcharitmanas.ts prep bookN` writes the page texts.
7. Read every page (below).
8. `npx tsx scripts/import-ramcharitmanas.ts bookN`. Work through the faults: head numbering and quote balance.
   Each entry in `oddNumbers` or `bookN.quotes` must be checked on the image. The figures allow-list in `check()`
   is Book I's, so a new book may need more.
9. Add the book to the work in `data/catalog.json` (chapter count), extend the about text and `LICENSES.md`.
10. `validate`, `test-layers`, `test-seo`, `test-simple-mode`, and the typecheck filter.

## Reading rules (learned on Book I)

- Read the **uncropped** page. The cropped images clipped the left edge.
- Half pages give enough resolution. No more than 3 images open at a time.
- A page counts as read only if its image was actually seen. Some helpers reported images as removed.
- **Two full reads** of every page. After one read, a check of pdf 35-84 still found 5 clear errors in 70 verses.
- Look hard at `;` against `:` and `,`, at the accent on í, and at line-end hyphens. A broken semicolon can look
  like a colon; zoom in and compare the witnesses.
- Other printings are a hint, not the authority: the 1914 image decides.
- The quote check skips a mark that opens a paragraph while the same mark is already open (the print's way of
  carrying a speech on). That can hide one unclosed quote, as at Book I 49:1, so look at each such place.
- Finish with a review by someone who did not do the reading.
