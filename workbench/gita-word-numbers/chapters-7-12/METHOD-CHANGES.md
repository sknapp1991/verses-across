# Method changes after the freeze (chapters 7-12)

The frozen files (README, FORMAT, passbar, SOURCES, plants/key.sha256; hashes in `freeze.sha256`) are not edited.
Anything changed after the freeze is written here, dated, with the reason. The pass bar itself was never changed.

1. **2026-12-31, after both samples were judged and the batch was first shipped: two homographs kept apart (round o).**
   `test-gita-words` (homographs keep their own short meanings, a check from chapter 2's yat mix-up) failed on two
   pairs. DCS splits avyakta and gadin into two lemma ids each, and round f's rulers had given both ids of each pair
   the same short meaning. The coordinating helper (not a fresh ruler) changed the two NEW entries' wording, keeping
   each a Monier-Williams sense, in `rounds/o-homograph-fixes/gloss-fixes.tsv` (by id):
   - VA-SAN1253 (DCS 59730, the noun; MW avyakta n. "the unevolved"): "unmanifest" -> "the unmanifest". The shared
     VA-SAN0230 (the adjective, on the site for chapters 1-6) keeps "unmanifest".
   - VA-SAN1597 (DCS 129399; MW gadin "m. N. of Kṛṣṇa"): "armed with a mace" -> "mace-bearer (Kṛṣṇa)". VA-SAN1716
     keeps "armed with a mace". **Corrected by item 3:** the Fable review found that gadinaṃ at 11:17 and 11:46 is one
     word in one construction (MW 344,3, "armed with a club (said of Kṛṣṇa)"), so rewording one of two ids was the
     wrong fix: 11:17:1 was retagged to VA-SAN1716, and VA-SAN1597 (now used nowhere; ids are never reused) keeps its
     own sense, "name of Kṛṣṇa". avyakta is a real noun/adjective pair (DCS 59730 / 59728) and stays two ids.
   None of the four ids was drawn in either sample (checked before the change), so no judged item changed. The
   samples' `draw.json` record the dictionary's hash at the draw, which no longer matches `lexicon.json` because of
   these two entries. Then `merge` and `ship` were run again.
2. **2026-12-31, same time: what "shared" means in the scripts.** After the first `ship`, the site's dictionary holds
   this batch's own ids, and `batch.mts` was treating them as shared (it refused round o). "Shared" is now an id up to
   the last one at the freeze (VA-SAN1194), as `FORMAT.md` and `SOURCES.md` already define it. Nothing in the data
   changed through this; the merge gives the same 1,038 entries.
3. **2026-12-31, after the Fable review (GO after fixes): review round p** (`rounds/p-review-fixes/`, applied by
   `merge` and `apply-here-scan`; coordinator edits on the reviewer's findings, not fresh rulings):
   - `retag.tsv`: 11:17:1 gadin VA-SAN1597 -> VA-SAN1716 (see item 1).
   - `gloss-fixes.tsv`: VA-SAN1263 adhibhūta "the perishable, material nature" (8:4's own definition, not an MW
     sense; round j's ruler had overruled the reader) -> the reader's MW wording, "substratum of material objects"
     (21,2, seen on the page image).
   - `here-fixes.tsv`: 9:3:1 puruṣāḥ "man" -> "men" (number); māyā (shared VA-SAN0867, general "supernatural power",
     which MW marks "only in the earlier language") gets the here meaning "illusion" (MW's current sense) at its four
     chapter 7-12 places (7:14 twice, 7:15, 7:25); the shared entry is unchanged.
   None of these places or ids was drawn in either sample. Here meanings now 1,713.
   - `scripts/test-gita-words.mts`: the shared-entries check compared the batch's lexicon with the site file `ship`
     had just overwritten (circular). It now compares every id the site had at the freeze with
     `freeze/site-lexicon-at-freeze.json` (git HEAD at the freeze; its SHA-256 is the one in `SOURCES.md`): 0 changed,
     and a planted change is caught.
