# Jyotisha batch: where it stands (Dec 8 2026, paused for a PC restart; nothing committed yet)

Importer: `scripts/import-jyotisha.ts` (`npx tsx scripts/import-jyotisha.ts <bj|ss|ps|bs> [--dump --as=name] [--write]`).
Tables per book: `scripts/jyotisha/*.ts`. Raw OCR, page images, figures and saved helpers: `data/raw/` (git-ignored).
Helper files saved from the scratchpad: `data/raw/vedic-astro/resume/` (proofreading brief, leaf.js = OCR line → page
image URL, backups of catalog/LICENSES/docs/catalog.ts WITH the Brihat Samhita entries, BS Part II agent tools).

## Done (data written to data/texts/, ready to commit)
- **Surya Siddhanta (Burgess 1860)** `ss`: 14 ch, 500 verses, 532 FIXES; diacritics restored throughout; written.
- **Brihat Jataka (Iyer 1885)** `bj`: 28 ch, 405 verses, 791 FIXES; ch 1–2 fully image-checked, ~1 in 4 elsewhere; written.
- **Panchasiddhantika (Thibaut 1889)** `ps`: 18 ch, 400 verses, 575 FIXES, ADDED 4:13, RANGES 14:29–30; ~2/3 of pages
  image-checked (not viewed: leaves 264, 267, 269, 276, 278-280, 297, 298, 313, 324, 325, 329, 330); written.
- Figures: data/raw/{brihat-jataka,surya-siddhanta,panchasiddhantika,brihat-samhita}/figures/manifest.json
  (BJ 10, SS 37, PS 17, BS 2); all BJ/SS/PS anchors checked against the written verses.
- catalog.json, src/lib/catalog.ts, LICENSES.md, docs/texts-to-add.md currently hold the THREE finished works only
  (Brihat Samhita taken out for now; the full versions are in data/raw/vedic-astro/resume/*-with-bs.*).

## Left
1. Tests: validate-data passed OK with the three works; still run test-layers, test-seo, eslint
   (scripts/import-jyotisha.ts scripts/jyotisha src/lib/catalog.ts). Then commit by path (not git add -A):
   scripts/import-jyotisha.ts, scripts/jyotisha/, data/texts/{brihat-jataka,surya-siddhanta,panchasiddhantika}/,
   data/catalog.json, src/lib/catalog.ts, LICENSES.md, docs/texts-to-add.md. Don't push.
2. **Brihat Samhita (Iyer 1884)** `bs`: runs clean (106 ch, 2742 verses, 1797 FIXES) with the parser changes for
   NOTES/FOOT/prose (done in the importer).
   - Part I (ch 1–47, bs-part1.ts): well proofread (most chapters every verse). Small items left: 17:3/17:4 split
     ("Asavya … Rishis. 4" sits at the start of 17:4), 2:33 stray "«".
   - Part II (ch 48–106, bs-part2.ts): structure done, but only ~3% image-checked, ~1 OCR error per verse left;
     TITLES typed from memory (check against the headings); leaked notes in 53:42, 55:10, 55:19, 75:2, 89:1, 96:9.
     Needs a full proofreading pass (split into ~5 chunks like Part I) before it goes on the site.
   - Then restore the BS entries (catalog.json, catalog.ts default "brihat-samhita": ["iyer-bs"], LICENSES bullet,
     docs row) from the resume/ backups, `--write`, test, commit.
3. Optional second versions skipped (reasons in LICENSES.md): Vijnanananda BJ, Suryanarain Rao BJ, Bapu Deva Sastri SS.
