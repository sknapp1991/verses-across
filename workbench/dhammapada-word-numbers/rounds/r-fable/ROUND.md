# Round r: after Fable's NO-GO on the repair (written and hashed before any round r work)

Fable (review of round q) returned NO-GO. Until step 6 below passes, the data is **not** wired (`readyToShip` false;
`BETA_LINKED` and the site data removed). Nothing of rounds a-q is rewritten; round r adds files here.

## Fable's findings and what this round does

1. **Four failed-sample items still wrong, hidden by the exclusions** (RESULTS.md overclaimed): `ca` at 15:207:10
   still "and"; `opunāti` at 18:252:10 still "to winnow"; `gutta` at 19:257:6 still "guarded" though the re-check said
   "guardian"; `saṁvegin` still not a PED headword. Fixed in r1 on the page images; then a fresh helper checks all 7
   failed-sample items (r4).
2. **Lenient re-check.** A fresh, strict checker re-reads a random sample of about 150 round-q changes from packets
   2-12 (seed `dhammapada-pli-recheck-audit-2026-12-31`, drawn by script before the checker starts). The disagreement
   rate is reported. If it is above 3% (5 of 150), every change of packets 2-12 is re-checked in full.
3. **Stale here meanings.** Where round q left a short meaning with two or more senses, the here meanings at its places
   were written for the old meaning. Every place of every such lemma gets its here meaning written again on the page
   images (r2), then ruled by a fresh checker (r3).
4. **Tayojanavatthu** (9:127:0): confirm tayo + jana or ti + yojana on the PED (r1).
5. **citta and dosa** each hold two PED headwords: split with `#2` (r1).
6. **Third sample (r5), only after 1-5:** freeze and hash the data (`FROZEN.sha256` here); then 30 places drawn with
   the seed `dhammapada-pli-common-words-2026-12-31` from the places of the **100 most frequent lemmas** (names left
   out; the failed samples' lemmas INCLUDED; places drawn in any earlier sample left out), one component per place
   among its top-100 components; strict per place, page images only; bar: at most 2 wrong. If it passes, `readyToShip`
   becomes true; if it fails, the data stays unwired.
7. Also: rewording of `nippāpa`, `thera`, `pasanna` at Dh 2 (r1); LICENSES.md wording; a timestamp for
   `../q-repair/ROUND.sha256` (the time that file was written was not recorded; the line added says so).
