# Sources, chapters 7-12 (frozen 2026-12-31, before any tagging)

As `../SOURCES.md` (DCS dictionary, word senses and readme from the same commit, with the same SHA-256; Monier-Williams
1899 scan; the same "not used" list), plus the files below. Downloads are kept in `data/raw/dcs-gita/` (git-ignored),
saved as `bhagi-<ch>.conllu`. DCS commit: `8aeed5a1343d0e48b64eb32af8c00e8c6eb29359` of
https://github.com/OliverHellwig/sanskrit (CC BY 4.0, per `dcs/data/conllu/readme.md`). Each CoNLL-U file was fetched
by its git blob id from that commit's tree (`dcs/data/conllu/files/Mahābhārata`, tree
`af71bca7009df82b01f78db404f9b9dab4beb3c0`), and its `git hash-object` matches the blob id below.

| What | File (in `dcs/data/conllu/files/Mahābhārata/`) | Git blob | SHA-256 |
|---|---|---|---|
| DCS, Bhagavadgītā ch 7 (DCS chapter id 7693) | `Mahābhārata-0889-MBh, 6, BhaGī 7-7693.conllu` | `62647b70e894ad2936c8d4cd2cebc63b07181ced` | `f7cf1df95f3253f1afcdf8d57c853b8c53476b7b762d5bd69c22e4c36066135e` |
| DCS, ch 8 (7695) | `Mahābhārata-0890-MBh, 6, BhaGī 8-7695.conllu` | `c6152e821a3edae0b6c66350e64fd6dfa5c21e9f` | `a03d56995c5470e6d7984ded48418c780371911d0131e435e26668b525ed9248` |
| DCS, ch 9 (7697) | `Mahābhārata-0891-MBh, 6, BhaGī 9-7697.conllu` | `e44bb0cc4db5dc8ab6dace94271fc04412974cec` | `36405607ba0082a79bff831c3bd2109790a64147f7817a8610a2dcf8bef9ee3e` |
| DCS, ch 10 (7699) | `Mahābhārata-0892-MBh, 6, BhaGī 10-7699.conllu` | `22074fd29fb49b51f42ae1e4abdfd3b69349ce01` | `9f5338b9b16555312a269495842d88986a20258350ed95778b52b2776beb1f3f` |
| DCS, ch 11 (7700) | `Mahābhārata-0893-MBh, 6, BhaGī 11-7700.conllu` | `5123e86684c253a58c378cab38c5261f103fdfb3` | `d9cb2e7079a75a14ccdf4027ebb49f2801a9cd0bf30fbabbc0160acee84c3895` |
| DCS, ch 12 (7701) | `Mahābhārata-0894-MBh, 6, BhaGī 12-7701.conllu` | `cb405e7e4ad9cf4706ca537ec9c5ca249188e140` | `8919da8720a50565edda67adff1392673688af52acb97413996be10d4b13ffd1` |

Our text and Besant's English (for the checkers' sense only), as in this repo at the freeze:

| File | SHA-256 |
|---|---|
| `data/texts/gita/sanskrit/gita/7.json` | `f4c3f4f42ee8f37a912dd1fb1f6444559e799c987dc7b5ab4d49794dba87217a` |
| `data/texts/gita/sanskrit/gita/8.json` | `fef7f96abc1032ede42d915bf15998db4a541475d420e820c322f3e2f082c1c2` |
| `data/texts/gita/sanskrit/gita/9.json` | `a4f8fd4e8b3ec8e41fe0ac25eec7c1528e60fce2dd7b24d4bbbd78210a8eec35` |
| `data/texts/gita/sanskrit/gita/10.json` | `c18c525c0051f7019c463f3eab133103d09f28afc167744aac236c2ecf146e27` |
| `data/texts/gita/sanskrit/gita/11.json` | `dbf3a4300fe91aa25d67e153fa0d176a41213bfbfc0a2f6830fbf8662a335392` |
| `data/texts/gita/sanskrit/gita/12.json` | `ca3ef27cff5e0b40e0db93cf37687fc8be2e466840fd6db470c639a806680a0d` |
| `data/texts/gita/besant/gita/7.json` | `a96fc02087f073842adba222b57c529405cb6eb123804ad2e9fdc0b85bd321d0` |
| `data/texts/gita/besant/gita/8.json` | `285705680f3f7a113e68de2e539704151e2ff230826f9bd8580ff4442a19b147` |
| `data/texts/gita/besant/gita/9.json` | `49887d47f78765f22b504039e47691db013eff662d0e5797055f23e39e011043` |
| `data/texts/gita/besant/gita/10.json` | `6a7c07bb97624a3e871fdfeda0de4c593b77d7659b6bd2485b46b2d35ced64d7` |
| `data/texts/gita/besant/gita/11.json` | `6f0073866a1901f5a07e48db54df8e034a26d883d044375ace159a236d970542` |
| `data/texts/gita/besant/gita/12.json` | `6f861b94f19ada2e94fdea8fca4ca9e1105f7da53012f57c8e32d56ccf08ce7f` |

The site's dictionary at the freeze (`data/lexicon/sanskrit-va.json`, 1,194 entries, VA-SAN0001..VA-SAN1194, SHA-256 `a8cb0d080b61f49cdda415f9d3821c433fc14ba158b79bf8f5c63436a07310e9`): its
entries are this batch's shared entries and are not reworded by it (FORMAT.md, "Shared entries").

Credit wherever the data shows or is downloaded: as `../SOURCES.md` ("The credit DCS asks for"). DCS's meanings are
largely Monier-Williams's own wording, so a Monier-Williams sample of DCS-worded meanings is partly circular; the strict
per-place rule (the sense must be the Gita's at that place) is what makes it a real check.
