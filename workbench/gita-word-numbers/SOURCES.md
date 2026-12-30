# Sources (frozen 2026-12-30, before any tagging)

Every file this work reads. Downloads are kept in `data/raw/dcs-gita/` (git-ignored, not republished as files here);
anyone can fetch the same bytes from the URLs below and check them against these SHA-256 hashes.

| What | Where from | Licence (as read 2026-12-30) | SHA-256 |
|---|---|---|---|
| Our Sanskrit text, chapter 2 (Devanagari, 72 verses) | `data/texts/gita/sanskrit/gita/2.json` in this repo (last changed in commit 559f1f866e3e); transcribed on Wikisource from Annie Besant's 4th edition (1922): https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th) | public domain (the 1922 print; catalog `sanskrit`) | `216439ae2e9ea05b6a3d46bc6232781ef0c86a3c850d882b45c8c2ab7f870650` |
| Besant's English, chapter 2 (for the checkers' sense only; never a source of lemmas) | `data/texts/gita/besant/gita/2.json`, same Wikisource page | public domain in the US (catalog `besant`) | `6f6aa0758eab71b96c70a152cfeeb2d8f90c782f66b32092a525695e7a8722c3` |
| Digital Corpus of Sanskrit (DCS), Bhagavadgītā chapter 2 (= Mahābhārata 6, BhaGī 2, DCS chapter id 7243), CoNLL-U | https://github.com/OliverHellwig/sanskrit, commit `8aeed5a1343d0e48b64eb32af8c00e8c6eb29359` (2026-08-24), file `dcs/data/conllu/files/Mahābhārata/Mahābhārata-0884-MBh, 6, BhaGī 2-7243.conllu` (git blob `9d2d81fca7b2190a6d0a3a365ab9ee736ee254f6`) | CC BY 4.0: "The data in this directory are licensed under the Creative Commons BY 4.0 (CC BY 4.0) license." (`dcs/data/conllu/readme.md`) | `3e285626795083c73f403b7577c3aca6595201c670e141ae8a1c9584a756b83a` |
| DCS dictionary (lemma ids, grammar, meanings) | same commit, `dcs/data/conllu/lookup/dictionary.csv` | CC BY 4.0 (same readme) | `95172e5a626ada6322ec67173657b834b7f2bbe1db71250b8b2551c07feb60cd` |
| DCS word senses (the sense its annotators gave each word in context) | same commit, `dcs/data/conllu/lookup/word-senses.csv` | CC BY 4.0 (same readme) | `6359f0b0c76b85b96d25d4b7405193a2810bf071ba1471687d5a4cf0fcec15fd` |
| DCS readme (the licence and citation text) | same commit, `dcs/data/conllu/readme.md` | CC BY 4.0 | `ad68b0d7f740eb9161df9eef694563da4fb7f4621489af74b68fec4096b72cc8` |
| Monier-Williams, A Sanskrit-English Dictionary (Oxford: Clarendon Press, 1899), page scan, read only for the 30-word sample | https://archive.org/details/ASanskritEnglishDictionary (dated 1899, marked Public Domain Mark 1.0); if a page is unreadable there, https://archive.org/details/sanskritenglishd00moniuoft (University of Toronto copy of the same edition, catalogued "[1960]") | public domain (1899 print) | not downloaded; each page read is cited by its printed page and column |

**Where DCS's meanings come from (added after the freeze, METHOD-CHANGES 6):** the DCS readme does not name the
dictionary its `dictionary.csv` meanings were taken from. Read against the 1899 scan, they are largely Monier-Williams's
own wording, abridged (with some German items, removed by us). So our Monier-Williams sample checks DCS's meanings
partly against their own source: it shows the lemma and meaning are real Monier-Williams senses, not that they are
the sense the Gita uses. This file was changed after the freeze; the frozen copy is `freeze/SOURCES.md`.

## The credit DCS asks for

The DCS readme asks users to cite: Hellwig, Oliver. *The Digital Corpus of Sanskrit (DCS)*. 2010-2024. Our credit
line, wherever the data shows or is downloaded:

> Lemmas, grammar and meanings: the Digital Corpus of Sanskrit (DCS), Oliver Hellwig, 2010-2024,
> https://github.com/OliverHellwig/sanskrit, CC BY 4.0. Changed by Verses Across: mapped onto the Besant (1922)
> Devanagari text, numbered with our own VA-SAN ids, meanings shortened, and corrected where our rulings say so.

## Not used

- Cologne's digital Monier-Williams (CC BY-NC-SA 3.0): only, if needed, to find which printed page to open; nothing
  copied from it.
- `samskritam` (github.com/ssriramhere/samskritam, CC BY 4.0): its DCS files for the Gita (`data/sources/dcs-gita/`)
  are the same size as DCS's own; we read DCS's own instead. Its AI translations and Vidyut checks: not used.
- No non-commercial or no-derivatives Sanskrit data (the Digital Pāḷi Dictionary is Pali, not relevant; Cologne as
  above).
