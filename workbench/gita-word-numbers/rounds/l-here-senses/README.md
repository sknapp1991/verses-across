# Round l: what a word means HERE (chapters 1-6)

Why: the batch's strict word sample failed because a short meaning in several parts ("even; also") is right only in
part at any one place (`../../chapters-1-3-6/RESULTS.md`). Fix (option a, coordinator's decision; frozen first in
`../../METHOD-CHANGES.md` 13 and `../../chapters-1-3-6/METHOD-CHANGES.md` 4, hashes in `FROZEN-NOTES.sha256`): where the
parts are different senses, each place gets a short "here" meaning. The card shows "here: …" first, labelled
"chosen by AI for this verse", and the general short meaning under it ("in general: …"). General meanings unchanged.

Steps (all Claude Opus, each fresh):
1. `packet-<P>.txt` (`scripts/gita-words/here.mts packets 5`): every entry in use in chapters 1-6 whose short meaning
   has two or more parts: 615 entries, 2,233 places.
2. Five proposers (`PROMPT.md`, `proposals-<P>.tsv`): one sense in other words, or several; for several, a here meaning
   at every place, preferring the entry's own wording.
3. Five rulers (`RULE-PROMPT.md`, `rulings-<P>.tsv`). Before they started, the rule prompt was given the strict
   standard with the 7 failed sample items as calibration (a proposer had called lip "to stain; smear" one sense).
   The rulers overturned 137 one-sense calls to several. Final: 332 entries one sense, 283 several; 1,511 here
   meanings; no place of a several-sense entry left without one (`gaps.tsv` is empty).
4. Here meanings not in the entry's own wording (38 distinct) read on the 1899 Monier-Williams page images by two
   readers (`SCAN-PROMPT.md`, `scan-<N>.tsv`, `scan-read-<N>.tsv`): 32 ok, 6 reworded from MW, 0 dropped
   (`scan-rulings.tsv`).
5. `here.tsv`: the final here meanings by place and id. `here.mts build` writes the site's
   `data/strongs/sanskrit/gita.here.json` for the chapters wired at the time only.
