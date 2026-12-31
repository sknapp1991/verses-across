# Sources, chapters 1 and 3-6 (frozen 2026-12-31, before any tagging)

As `../SOURCES.md` (DCS dictionary, word senses and readme from the same commit, with the same SHA-256; Monier-Williams
1899 scan; the same "not used" list), plus the files below. Downloads are kept in `data/raw/dcs-gita/` (git-ignored).
DCS commit: `8aeed5a1343d0e48b64eb32af8c00e8c6eb29359` of https://github.com/OliverHellwig/sanskrit (CC BY 4.0, per
`dcs/data/conllu/readme.md`). Each CoNLL-U file was fetched by its git blob id from that commit's tree, and its
`git hash-object` matches the blob id below.

| What | File (in `dcs/data/conllu/files/Mahābhārata/`) | Git blob | SHA-256 |
|---|---|---|---|
| DCS, Bhagavadgītā ch 1 (DCS chapter id 7242) | `Mahābhārata-0883-MBh, 6, BhaGī 1-7242.conllu` | `11a31eef33dcfeb7a96e855996be8f8fff614edc` | `e1aa36a417c488e9fa6a11523e02232d4d1374c810992e570d3c8272eee4bb04` |
| DCS, ch 3 (7244) | `Mahābhārata-0885-MBh, 6, BhaGī 3-7244.conllu` | `ba9aa7bb774c9a51e18c6097590fe0f64f6cd277` | `4ac98c2d97e0934cae601807e0d213897e573ba77c40c3f691671c766a4c78a4` |
| DCS, ch 4 (7245) | `Mahābhārata-0886-MBh, 6, BhaGī 4-7245.conllu` | `ada5dea02090a3b8757b19227d25946de6754e96` | `8007dfe9d60a860eb1714fddabaf48dbebd6059bbe748ccbd441fb990969514c` |
| DCS, ch 5 (7248) | `Mahābhārata-0887-MBh, 6, BhaGī 5-7248.conllu` | `1068cd4b2e3d033e79e2f39f4f6920245f334f1f` | `38fa810a10858d9aacda1d7d5af6b9c51ce38606af3db714de77baa3deecf0af` |
| DCS, ch 6 (7624) | `Mahābhārata-0888-MBh, 6, BhaGī 6-7624.conllu` | `fd33de02cfe997a6d05323eb82b6b37346ea3c17` | `69cb4331f8ce2568792e7c46777fea77d512dbfb8d7c1bfa3e9f4a35e468daa1` |

Our text and Besant's English (for the checkers' sense only), as in this repo at the freeze:

| File | SHA-256 |
|---|---|
| `data/texts/gita/sanskrit/gita/1.json` | `97f19a3dcf1aaa1fa102369409b6808acc19b7e6cc275e303d67b2682b65c30e` |
| `data/texts/gita/sanskrit/gita/3.json` | `4096161833414df60ed581f5795c13a33c311b41c36ee46fb25f307d5f1f1afc` |
| `data/texts/gita/sanskrit/gita/4.json` | `6c2d3d069f695a920d0997db6d46222e841ccdbedafa078e943c91a1bb563649` |
| `data/texts/gita/sanskrit/gita/5.json` | `0dad36006c785de05051f75d30ee55b65fcf4d8c3ed293ced1eca5b78a3c3c1f` |
| `data/texts/gita/sanskrit/gita/6.json` | `904dfae4867658923bde2477403f92e1e0c31973bdf1bd200838467b74d6c602` |
| `data/texts/gita/besant/gita/1.json` | `1c5deb100577d882eeafa99a686062c822dbc469b7575d77a64c0cd92482a392` |
| `data/texts/gita/besant/gita/3.json` | `2cc5b7e00a97739e009c57a6149b8ab9059d0884834ed1571465d77b33f4cb60` |
| `data/texts/gita/besant/gita/4.json` | `542eac817189392f78a7cbd41f677edb63bf2b85cf03ed3bf4e275441c2eaa0e` |
| `data/texts/gita/besant/gita/5.json` | `e91276cbee2e70df25b6cbfaa7721d2a7e95f8c2e2636efb8be030046fffd8d2` |
| `data/texts/gita/besant/gita/6.json` | `43eed141daa364d08d15d06666610744f5fe1fe92a8413f169811b0fe50bf204` |

Credit wherever the data shows or is downloaded: as `../SOURCES.md` ("The credit DCS asks for"). DCS's meanings are
largely Monier-Williams's own wording (`../SOURCES.md`), so a Monier-Williams sample of DCS-worded meanings is partly
circular; the strict rule (the sense must be the Gita's at that place) is what makes it a real check.
