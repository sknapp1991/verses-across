# Sources (frozen 2026-12-31, before any tags were built)

Every file this work reads. Downloads are kept in `data/raw/` (git-ignored, not republished as files here); anyone can
fetch the same bytes from the URLs below and check them against these SHA-256 hashes.

| What | Where from | Licence (as read 2026-12-31) | SHA-256 |
|---|---|---|---|
| Our Chinese text, chapters 1-81 (one verse each) | `data/texts/tao-te-ching/ttc-zh/ttc/1.json` ... `81.json` in this repo (last changed in commit 8f2c013f49, 2026-11-06), imported by `scripts/import-world.ts` from Project Gutenberg #24039, 老子, "Produced by Yu Hsiu Hung", released 2007-12-26: https://www.gutenberg.org/ebooks/24039. Project Gutenberg does not name the edition it was typed from; step 0 compares it with the Wang Bi text. | public domain (catalog `ttc-zh`) | whole text: `741e825a624b26c09b272c28cd6e672aea05a00c26cdf7877332d31f4de09f73` (the SHA-256 of the 81 files' own SHA-256s, one per line, chapter order: `scripts/ttc-words/lib.mts` textHash) |
| The Gutenberg file the import read | `data/raw/ttc/pg24039.txt`, https://www.gutenberg.org/cache/epub/24039/pg24039.txt | public domain in the US (Project Gutenberg licence for the file) | `6c6de23a7f815384669a4080555f7b1a2a078300650b257a93484f7af74122a4` |
| Legge's English (1891), for the fit checker's sense only; never a source of numbers or meanings | `data/texts/tao-te-ching/legge-ttc/ttc/1-81.json`, from Project Gutenberg #216 | public domain (catalog `legge-ttc`) | whole text, same method: `e36c5b3a77568b49793f8cad2dfffd78a6d26d9b6908b11a5de98447a2f90ecd` |
| Unicode Han Database (Unihan), version 18.0.0 (file date 2026-07-31): `kKangXi` (ids), `kMandarin`, `kHanyuPinlu`, `kXHC1983`, `kHanyuPinyin` (readings), `kDefinition` (meanings) | https://www.unicode.org/Public/18.0.0/ucd/Unihan.zip (pinned after the freeze, METHOD-CHANGES 2; fetched as `.../UCD/latest/ucd/Unihan.zip`, which was 18.0.0 then), kept as `data/raw/unihan/Unihan.zip` (downloaded 2026-12-29) and unzipped beside it | Unicode License V3 (https://www.unicode.org/license.txt): use, copy, modify, publish, distribute "without restriction", provided the copyright and permission notice appear with the copies or in their documentation | zip `4c93ea9c1f636451729a840978f1667a53886af37ba854fdcce109721c63d43e`; `Unihan_DictionaryIndices.txt` `b41c7c5ca3a01d833ed4fe0c7b9cdf41c4ec08cb11a0fd1df6e92ed666ce00e1`; `Unihan_Readings.txt` `9d39995b5de714e8ce93716ed5d15eaa0792d68e407cdf8a0add2893b8f4150b` |
| What the Unihan fields mean | UAX #38, https://www.unicode.org/reports/tr38/ (read 2026-12-31). `kKangXi`: "The position of this ideograph in the《康熙字典》 Kangxi Dictionary ... in the form 'page.position' with the final digit in the position being '0' for ideographs actually in the dictionary and '1' for ideographs not found in the dictionary but assigned a 'virtual' position ... The edition of the Kangxi Dictionary used is the 7th edition published by Zhonghua Bookstore in Beijing, 1989." `kDefinition`: "Definitions are for modern written Chinese". `kMandarin`: "The most customary pīnyīn reading for this ideograph." | Unicode terms of use | not hashed (a web page) |
| The Kangxi Dictionary, page scans, read only for the scan check | https://www.kangxizidian.com/kangxi/NNNN.gif (one image per page, NNNN = the kKangXi page). The pages are marked 同文書局原版 (the Tongwen Shuju lithograph of 1887, a photographic reprint of the 1716 dictionary; the Zhonghua edition Unihan cites is a reprint of it). Checked before the freeze: page 1262 shows 道 as the 6th headword, as `kKangXi` 1262.060 says. | the dictionary (1716) and the 1887 lithograph are public domain by age (sure); a flat scan adds no new copyright in the US (fairly sure). The site's own terms were not found; we only read pages and cite page numbers, and copy no image. | not downloaded into the repo; each page read is cited by number |
| Wang Bi's text on Wikisource, for step 0 only (a comparison, nothing copied into our text or data) | https://zh.wikisource.org/wiki/道德經_(王弼本) ("老子道德經注", 華亭張氏原本), raw wikitext fetched 2026-12-31 into `data/raw/ttc/wangbi-wikisource.txt`; Wang Bi's commentary lines (starting ":") are left out | CC BY-SA 4.0 (Wikisource); the text itself is public domain by age | recorded in `step0/summary.json` when step 0 runs |

## The credit Unihan asks for

The Unicode License V3 asks that its copyright and permission notice go with copies of the data or in their
documentation. The notice's full text goes with the data as `data/lexicon/UNICODE-LICENSE.txt` (copied from
https://www.unicode.org/license.txt on 2026-12-31; added after the freeze, METHOD-CHANGES 2). Our credit line wherever
the data shows, and the entry in `LICENSES.md`:

> Numbers, readings and meanings: the Unicode Han Database (Unihan) 18.0.0, © 1991-2026 Unicode, Inc., under the
> Unicode License V3 (https://www.unicode.org/license.txt). Numbers are pages and places in the standard Zhonghua
> edition of the Kangxi Dictionary (`kKangXi`); meanings are `kDefinition`, word for word. Chosen and placed on the Tao Te Ching's characters by
> Verses Across.

*This file was changed after the freeze (METHOD-CHANGES 2); the frozen copy is `freeze/SOURCES.md`.*

## Printed dictionaries considered for a meaning sample (not used in this pilot)

No AI-written meaning ships (passbar.json `aiSenses`), so no meaning sample is needed now. For the next round:

- **Giles, A Chinese-English Dictionary, 2nd edition (Shanghai, 1912)**: public domain in the US by date (published
  before 1931) (sure); Giles died 1935, so also public domain in life+70 countries (sure). Scans on archive.org.
- **Mathews, A Chinese-English Dictionary (Shanghai: China Inland Mission, 1931)**: not yet public domain in the US.
  A 1931 work published abroad whose copyright was restored by the URAA runs 95 years, to the end of 2026, so it
  enters the US public domain on 2027-01-01 (fairly sure; depends on its restoration status, not checked). Mathews
  died 1970, so in China (life+50) it has been free since 2021 (fairly sure). Unihan's `kMatthews` gives its entry
  numbers in the 1975 Harvard printing of the 1943 revision, which is still in copyright: read, never copy.
