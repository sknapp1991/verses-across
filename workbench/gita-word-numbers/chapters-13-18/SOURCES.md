# Sources, chapters 13-18 (frozen 2026-12-31, before any tagging)

As `../SOURCES.md` (DCS dictionary, word senses and readme from the same commit, with the same SHA-256; Monier-Williams
1899 scan; the same "not used" list), plus the files below. Downloads are kept in `data/raw/dcs-gita/` (git-ignored),
saved as `bhagi-<ch>.conllu`. DCS commit: `8aeed5a1343d0e48b64eb32af8c00e8c6eb29359` of
https://github.com/OliverHellwig/sanskrit (CC BY 4.0, per `dcs/data/conllu/readme.md`). Each CoNLL-U file was fetched
by its git blob id from that commit's tree (`dcs/data/conllu/files/Mahābhārata`, tree
`af71bca7009df82b01f78db404f9b9dab4beb3c0`), and its `git hash-object` matches the blob id below.

| What | File (in `dcs/data/conllu/files/Mahābhārata/`) | Git blob | SHA-256 |
|---|---|---|---|
| DCS, Bhagavadgītā ch 13 (DCS chapter id 7702) | `Mahābhārata-0895-MBh, 6, BhaGī 13-7702.conllu` | `55ad280f5ad7f9c1612f0be2bb38c952e62b27f2` | `d2735e7dcd5a3655775471193dcf34217a899579c725d09e1efce2afeef99c37` |
| DCS, ch 14 (7703) | `Mahābhārata-0896-MBh, 6, BhaGī 14-7703.conllu` | `65947fa7aac008223e8a2298f96984fab7d2f0a3` | `4b483e65d18a0cf42bdb6c0e40efb6aacdb1e3f12e203af19b4152754507eaa1` |
| DCS, ch 15 (7704) | `Mahābhārata-0897-MBh, 6, BhaGī 15-7704.conllu` | `7fd478a339ce8128909c187b55e33a92e5ff3141` | `4d37f7c3716b9f6bd1bb38b72d884d7aee7c30bc84754fa3489c5c47960b04a2` |
| DCS, ch 16 (7705) | `Mahābhārata-0898-MBh, 6, BhaGī 16-7705.conllu` | `d0f145a91e46cff2b794422a37b9b45124cb9942` | `b52e968123ac6645936c934b13f3f421c461d14244880287af9a9dd311dfd571` |
| DCS, ch 17 (7706) | `Mahābhārata-0899-MBh, 6, BhaGī 17-7706.conllu` | `366af81b56413437ae6b4d103eb1832a45f85658` | `009197499525d6897fd4bdc8665332e7a831fa00ceda8c3f2b713037d5a9a4ea` |
| DCS, ch 18 (7707) | `Mahābhārata-0900-MBh, 6, BhaGī 18-7707.conllu` | `1c0d8e5cffb1ce340bce7a9249d6fe84449966c0` | `e66f78d0cd19ac5831442bfd2bef0e0b169f3aa97e29a9362c25e5daf1234922` |

Our text and Besant's English (for the checkers' sense only), as in this repo at the freeze:

| File | SHA-256 |
|---|---|
| `data/texts/gita/sanskrit/gita/13.json` | `b3121c82d14eeb180520e83c412cc7e8a258287c1e5509a6b204def0fa5ee877` |
| `data/texts/gita/sanskrit/gita/14.json` | `6f2e43de2ce472efd019192bcb8eac675caf599a246854e371dd7e66821c8410` |
| `data/texts/gita/sanskrit/gita/15.json` | `eac4be9e464d5fcc936e1a2a1d262f5582ca1ba9eea0c9833271402180515c88` |
| `data/texts/gita/sanskrit/gita/16.json` | `759f4d6a149d7553d5a932cd542f174bb5ff0d5a51a0428698dde642c00d78fc` |
| `data/texts/gita/sanskrit/gita/17.json` | `7ffb3178a4f06306433c2f625f00144ca360d2767df0e4c118818767b8bd2efd` |
| `data/texts/gita/sanskrit/gita/18.json` | `3135f5938b06156601475c4dcb2e2a25472eab5f8b46f50ac002091b6fe496af` |
| `data/texts/gita/besant/gita/13.json` | `fac36f22cd3d4ced0712be460dd604ebf0bb08c981e89bd1eb677cc6845942c9` |
| `data/texts/gita/besant/gita/14.json` | `8e47e6a5ea046dd2a85054ff5e7dd553cbf5096ecf75f81f0c0d4557f1beed1e` |
| `data/texts/gita/besant/gita/15.json` | `ae1a9af4a9badd63cec8f4fd3a9d9fac250d086ea5741cdf463a74086f278cfd` |
| `data/texts/gita/besant/gita/16.json` | `0ae78f9e5e40637f59edbdbafa5d0daabc24972fcd59efb2a79d1e858b717e8e` |
| `data/texts/gita/besant/gita/17.json` | `fd40e03b2877ea4541e62baff8fb7098a0fdc1b0aa278c227c6e8a3b1e610e45` |
| `data/texts/gita/besant/gita/18.json` | `2b7784422b35b29f1c0bfe63a5f26851c46ce29013a38fc657cf8fda3fd33cf6` |

The site's dictionary at the freeze (`data/lexicon/sanskrit-va.json`, 1,767 entries, VA-SAN0001..VA-SAN1767, SHA-256 `14672d29f836d44159594825266e0349208d2aed77c90df70c5fb0399bddbadb`): its
entries are this batch's shared entries and are not reworded by it (FORMAT.md, "Shared entries"). A copy taken at the
freeze is `freeze/site-lexicon-at-freeze.json` (same SHA-256).

Credit wherever the data shows or is downloaded: as `../SOURCES.md` ("The credit DCS asks for"). DCS's meanings are
largely Monier-Williams's own wording, so a Monier-Williams sample of DCS-worded meanings is partly circular; the strict
per-place rule (the sense must be the Gita's at that place) is what makes it a real check.
