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
4. **2026-12-31, after sample 1 failed (7 of 30), before any new draw: the repair round (frozen here first).**
   Decided by the coordinator: option (a), the rule is NOT changed. What happens, in order:
   - **Round l, per-place senses** (`../rounds/l-here-senses/`, one round for chapters 1-6, because shared entries'
     places span both records): every entry in use in chapters 1-6 whose short meaning has two or more parts is read
     against all its places. If the parts are one sense in other words ("kill; destroy"), nothing is added. If they
     are different senses, each place gets a short "here" meaning (AI-written, labelled), keyed by place and id. A
     fresh ruler rules every one. A here meaning not taken from the entry's own short or longer meaning is read on the
     1899 Monier-Williams page image before it is used. The card shows "here: …" first and the general short meaning
     under it. The general short meanings are not changed by this round.
   - **Sample 1b** (`rounds/m-mw-sample-words-2/`): seed **`gita-ch1-3-6-mw-words-repair-2026-12-31`**, 30 surface words
     of the final tags never drawn before (not among sample 1's 30 places), one member each (the same seed stream), as
     sample 1 drew. **The same strict rule**: the meaning the card shows for that place (the here meaning when there is
     one, else the short meaning; every part) must be a sense Monier-Williams gives AND the sense used at that place;
     where a here meaning is shown, the general short meaning must also be a sense MW gives for the headword. Page
     images only (an item not seen on the image counts as wrong); not found counts as wrong. **Bar: at most 2 wrong.**
     Draw and seed written to `draw.json` before any item is judged.
   - Sample 1's failed result stays in RESULTS. The batch is wired only if sample 1b passes (and every other line still
     holds); chapter 2 gets the same new sample under the same rule (`../METHOD-CHANGES.md` 13).
