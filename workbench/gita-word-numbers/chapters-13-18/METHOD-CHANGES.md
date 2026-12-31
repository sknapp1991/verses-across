# Method changes after the freeze (chapters 13-18)

The frozen files (README, FORMAT, passbar, SOURCES, plants/key.sha256; hashes in `freeze.sha256`) are not edited.
Anything changed after the freeze is written here, dated, with the reason. The pass bar itself was never changed.

1. **2026-12-31, before the full check: the checkers' task line.** Besides `rounds/e-check/PROMPT.md` (copied from
   chapters 7-12), each checker's task said: "pay attention to members that are MISSING from a word (compare the
   members against every piece of the printed word), not only wrong ones" (chapters 7-12 caught 1 of 3 realised drop
   plants). This was written before the plants were scored and says nothing about the plants. It makes this batch's
   plant line not strictly the same test as chapters 7-12's.
2. **2026-12-31, round m (homographs, before the samples): merge accepts a gloss fix on an id this batch gave and a
   retag left unused** (`scripts/gita-words/batch.mts`, `m-` files only), so VA-SAN2072 (dhṛti, DCS 43020, the name)
   could keep its own DCS wording after 18:34:7 was retagged to VA-SAN1137. No data of a shared entry is touched.
3. **2026-12-31, after both samples were judged: the Fable review (GO after fixes), review round p**
   (`rounds/p-review-fixes/`, applied by `merge` and `apply-here-scan`; coordinator edits on the reviewer's findings, not
   fresh rulings). Before any edit, `lexicon.json` and `rounds/l-here-senses/here.tsv` were hashed: both match the hashes
   recorded in both samples' `draw.json` (lexicon `0473e68e…`, here `52ba200d…`), so nothing changed between the draws
   and the review. None of the places or ids below was drawn in either sample (checked before the change).
   - `retag.tsv` (one word, one id; round m had missed these because their wordings differed only slightly):
     14:19:2 kartṛ VA-SAN1856 -> VA-SAN0795; 17:23:5 brāhmaṇa VA-SAN2007 -> VA-SAN0350; 13:23:3 bhoktṛ VA-SAN1393
     ("enjoying; eating") -> VA-SAN1059 ("enjoyer"). VA-SAN1856 and VA-SAN2007 are now used nowhere (ids are never
     reused). The here meanings on the old ids at those places were dropped.
   - `here-fixes.tsv`: 14:19:2 VA-SAN0795 "doer" and 17:23:5 VA-SAN0350 "brahmin" (each a part of the entry's own short
     meaning, as at its other places); 16:5:2 nibandha "binding on" -> "bondage"; and the three "new" pronoun wordings
     round l had not sent to the scan (yad "when" at 15:8 twice, "since" at 15:18), unchanged. The four new or unread
     wordings were read on the page images by a fresh reader (`scan-read.tsv`: 3 distinct wordings, all ok, MW 844,2 and
     550,1). Here meanings: still 1,629.
