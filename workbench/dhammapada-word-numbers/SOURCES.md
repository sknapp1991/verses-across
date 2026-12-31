# Sources (frozen 2026-12-31, before any tagging)

Every file this work reads, and what we may do with it.

| What | Where from | Licence (as read 2026-12-31) | SHA-256 |
|---|---|---|---|
| Our Pali text, the Dhammapada, 26 vaggas, verses 1-423 | `data/texts/dhammapada/pli/dhp/1.json` ... `26.json` (catalog version `pli`, work `dhammapada`; imported by `scripts/import-dhammapada.ts` in commit a4112b974b), from SuttaCentral's bilara-data, root text `root/pli/ms/sutta/kn/dhp/` (Mahāsaṅgīti edition) | CC0, as our catalog records it ("Pāli text (Mahāsaṅgīti edition) via SuttaCentral, CC0"); the text itself is the ancient canon. We never change it: the numbers sit on its words as they are (FORMAT.md). | whole text: `0d524ab3d891d36e5464bbec817347748007625af0f60111f153a759f188ec05` (the SHA-256 of the 26 files' own SHA-256s, one per line, chapter order: `scripts/pali-numbers/lib.mts` textHash) |
| The raw SuttaCentral files the text was imported from | `data/raw/suttacentral-dhp/root_pli_ms_sutta_kn_dhp_dhp<range>_root-pli-ms.json` (26 files) | as above | `a62f71ef5bf9104706f8cbabae466f6383262939856e7c0a94c15158d747501c` (same method); every verse of our text equals its raw segments joined (`step0/raw-check.json`: 0 differ) |
| The Pali Text Society's *Pali-English Dictionary*, T. W. Rhys Davids and William Stede (London: PTS, 1921-1925, in eight parts), **page images, read only**, for samples 1 and 2 | archive.org item **`palitextsocietys00pali`** (University of California Libraries copy, scanned 2009, 808 images; all eight parts, A to H). Title page of part I: "First published 1921, Reprinted 1949, Reprinted 1952": a photographic reprint of the 1921-25 text. Page images: `https://archive.org/download/palitextsocietys00pali/page/n<leaf>.jpg`; the item's own page-number file maps leaves to printed pages (n100 = printed page 79). Parts VII-VIII restart their page numbers in this copy, so a citation gives part, printed page and leaf. | archive.org marks the item `possible-copyright-status: NOT_IN_COPYRIGHT`. Public domain in the US (published 1921-1925, before 1931; a 1952 reprint of the same pages adds nothing new) (our reading). In the UK and other life+70 countries it may stay protected until about 2029 (Stede died 1958) (guess, as `docs/word-numbers-every-tradition-plan.md` says). **We only read pages to check our own work; we copy no definition from it**, only page numbers and the short words a reader needs to cite a sense. | not downloaded into the repo; each page read is cited |
| archive.org's OCR text of the same item (`_hocr_searchtext.txt.gz`, `_hocr_pageindex.json.gz`, `_page_numbers.json`) | same item | as above | used only to find which page image to open (`scripts/pali-numbers/ped-find.mts`, cache outside the repo) |

## Not used, as a source or as a reference, by any pass, ruler or checker

- **The Digital Pāḷi Dictionary** (DPD; https://github.com/digitalpalidictionary/dpd-db). Its README, read
  2026-12-31: "Digital Pāḷi Dictionary is made available under a CC BY-NC-SA 4.0 license." Non-commercial and
  share-alike: **not mergeable** into our data. Not used to make or check anything. The word card may **link** to it
  as a place to read more; that is all.
- **SuttaCentral's and other online copies of the PED** (and the digital PED on dsal and in apps). They carry "free
  distribution / non-profit" notices (`docs/word-numbers-every-tradition-plan.md`, sourced:
  https://github.com/suttacentral/sc-data/issues/460). Not used, not even to find a page.
- **Bhikkhu Sujato's English** (*Sayings of the Dhamma*, on the site as version `sujato`). It is CC0 and the plan named
  it as a witness, but its own licence record says (bilara-data `_publication.json`, entry `dhp`, `license_statement`,
  read 2026-12-31): "It is dedicated to the public domain via Creative Commons Zero (CC0). ... The translator
  respectfully requests that any use be in accordance with the values and principles of the Buddhist community. In
  particular, please do not use this work in AI training datasets, for the development of any AI model or algorithm,
  or in any AI-derived technologies." CC0 does not make that a condition, but it is the translator's plain request,
  and AI-built word data is close to what he asks us not to do. **So no helper is shown his English** (a decision
  for the owner to confirm or reverse: `problems.md`). The helpers work from the Pali alone.
- Any other modern copyrighted translation or dictionary (Norman, Buddharakkhita, Cone's *Dictionary of Pāli*,
  Buddhadatta's concise dictionary, the DPPN). The helpers work from the Pali, without browsing (the sample readers
  browse only the PED page images and archive.org's OCR of the same item).

## Step 0: findings (read 2026-12-31)

- The text: 26 chapters, 423 verses, **5,510 surface words**; every word joins back to its verse, only punctuation
  between them (`step0/text.json`). 278 of the words are story titles (`...vatthu`) that the Mahāsaṅgīti edition
  prints before a verse; they are words of the text on the site, so they are tagged.
- The text equals SuttaCentral's raw root files, re-joined the way the importer joins them (`step0/raw-check.json`).
- Licences: SuttaCentral's bilara-data `LICENSE.md`: "All translations created in Bilara and supported by
  SuttaCentral are dedicated to the Public Domain by means of the ... (CC0) license"; our catalog gives the Pali root
  text as CC0. DPD: CC BY-NC-SA 4.0 (above). PED scan: above.
- No open lemma data for the Dhammapada's Pali was found that we may merge (DPD is the only full lemmatisation we
  know of, and it is NC-SA). So the lemmas are built here, by AI, by the method of
  `docs/word-numbers-every-tradition-plan.md` section 2, as the Quran's were.
