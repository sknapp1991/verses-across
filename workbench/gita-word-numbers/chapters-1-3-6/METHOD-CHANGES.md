# Method changes after the freeze (chapters 1 and 3-6)

The frozen files (README, FORMAT, passbar, SOURCES, plants/key.sha256; hashes in `freeze.sha256`) are not edited.
Anything changed after the freeze is written here, dated, with the reason. The pass bar itself was never changed.

1. **2026-12-31, applying the check rulings: one ruling's place corrected.** The ruling for bherī ("kettledrum") was
   written at 1:13:1 (शङ्खाश्च, which has no bherī); the ruler's own note says "bherī is at 1:13:2". The place was
   corrected to 1:13:2 in `rounds/f-check-rulings/rulings.tsv` and `rulings-1.tsv`; nothing else in the ruling changed.
2. **2026-12-31, applying the check rulings: a fix naming several members.** 13 gloss rulings gave two or three
   members in one fix ("yam = restrain; control|citta = mind; thought"). `batch.mts apply-check` now applies each part
   to its own member's id (it first read them as one long gloss). Where two rulings gave one id different wording,
   the first ruling's is applied (as chapter 2 did) and the other is logged in
   `rounds/f-check-rulings/gloss-conflicts.tsv` (12 lines, all the same sense in other words); round h then read every
   entry again.
3. **2026-12-31, before either sample was drawn: images, not OCR.** Round j's readers saw 193 of 315 items only on
   the page's OCR text, which the round j prompt allowed. Both sample prompts (`rounds/g-mw-sample/PROMPT.md`,
   `rounds/k-mw-sample-ai/PROMPT.md`) were then told to open the page image for every item. This is stricter than the
   passbar (which only asks that what was seen be tagged); the passbar was not changed. All 60 sample items were seen
   on images.
