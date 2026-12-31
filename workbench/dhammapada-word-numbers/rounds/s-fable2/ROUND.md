# Round s: fixes from Fable's second review (GO as beta, on conditions), 2026-12-31

Planned before any round s change; hashed with a timestamp in `ROUND.sha256`. METHOD-CHANGES 11.

0. The three current/ files were checked against `rounds/r-fable/FROZEN.sha256` before any round s edit (all three
   OK, 2026-12-31T20:19Z) and copied to `rounds/r-fable/s3/frozen/current/`, the snapshot the common-word sample drew
   from. `scripts/test-pali-numbers.mts` checks those copies against the hashes, and checks that no sampled place's
   tags or shown meaning differ from the snapshot. Ids are kept from the snapshot (`run.mts` lemmas()): new entries
   take new numbers after the highest; no existing id moves.
1. **No place of the common-word sample is touched** (`rounds/r-fable/s3/items.tsv`), 10:130:9 `karoti` included:
   the packet leaves them out.
2. Revert 26:389:12#0 `ya` to "who" (round q's ruling; `yassa` = yo + assa, the ima part carries "on him"; round r's
   full re-check h8.21 had changed it to "of him who").
3. A fresh proposer reads, on the PED page images only (`palitextsocietys00pali`): A. the three `attha` places shown
   "disappearance" (17:226:6, 21:293:13, 26:384:10): a second headword `attha#2`? B. 26:406:3 `attadaṇḍesu`: retag
   from `attan` to the PED headword the first member stands under. C. `karoti` at its other 46 places: a here
   meaning per place if any place clearly needs another PED sense ("to make", "to use as" ...). D. optional, only if
   the PED clearly supports better: 26:386:4 (`uttamattha`), `manta`, `bhadra`.
4. A second fresh checker rules every proposed change strictly on the cited page images (yes / fix / no). Only
   `yes` and `fix` are applied. A change that fails is listed in `problems.md`.
5. If `karoti`'s short meaning gains a sense, every place then needs a here meaning; 10:130:9 gets "to do", exactly
   what its card showed when sampled (disclosed; its shown meaning does not change).
6. Then finalize, build, the test, validate and tsc.
