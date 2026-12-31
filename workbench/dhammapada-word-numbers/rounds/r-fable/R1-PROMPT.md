# Round r1: fix the entries a reviewer flagged, on the PED page images

Read `ROUND.md` here, `../q-repair/ROUND.md` (the meaning rules: one short sense by default; every part a PED sense;
a second sense, separated by `; `, only where the Dhammapada uses the word in two PED senses) and `../../FORMAT.md`.
Your packet: `r1-packet.txt` here (each entry with its short meaning and every place, with the here meaning shown now
and the verse). The verses: `data/texts/dhammapada/pli/dhp/<chapter>.json`.

Use the PED page images only (archive.org `palitextsocietys00pali`,
`https://archive.org/download/palitextsocietys00pali/page/n<leaf>.jpg`, curl to your own temp folder, look with the
Read tool; `npx tsx scripts/pali-numbers/ped-find.mts find <word>` / `heads <from> <to>` from the repo root). Never the
Digital Pāḷi Dictionary, an online PED, or any translation.

## The jobs

1. **ca**: at 15:207 (`Dhīro ca sukhasaṁvāso`) the PED's sense is the adversative "but" (Ca 2b). Make the short meaning
   `and; but` (if the PED supports it). Do not write here meanings for ca's places: round r2 writes one for every place.
2. **opunāti** (18:252:10): the PED cites Dh 252 under the figurative "lay bare, expose". Make the short meaning carry
   both PED senses only if right (`to winnow; to expose`) and set the here meaning at 18:252:10#0 to the cited sense.
3. **gutta**: the PED reads Dh 257 (`dhammassa gutto`) as the agent noun "guardian". Set the here meaning at
   19:257:6#0, and check the other three places against the PED.
4. **saṁvegin** (10:144:5): not a PED headword. Find what the PED lists (e.g. `saṁvega`, or a form under Saṁvejeti /
   Saṁvijjati) and retag the place to a form the PED lists, with a short meaning and, if needed, a here meaning.
5. **citta**: two PED headwords (Citta¹ "variegated, bright" and Citta² "mind, heart"). Keep `citta~N` for "mind" with
   the one sense "mind", and retag every "variegated / bright / painted" place to `citta#2~N` with its own short meaning.
6. **dosa**: two PED headwords (Dosa¹ "corruption, fault, blemish" and Dosa² "hatred, anger"). Keep `dosa~N` for
   "hatred" with one sense, and retag every "fault" place to `dosa#2~N` with its own short meaning.
7. **nippāpa**: short meaning "free from evil" if the PED supports it. **thera**: "elder". **pasanna**: check its
   places (Dh 2 `manasā ce pasannena`) on the PED and give the PED sense used there (e.g. "clear, bright, pleased").
8. **Check the other failed-sample entries** in the packet (`dhammapada`, `sukka`, `piheti`) at the places listed:
   fix any short or here meaning that is not the PED's sense there.
9. **9:127:0 `Tayojanavatthu`**: it is tagged `ti + jana + vatthu`. Decide on the PED whether it is `tayo` (ti, "three")
   + `jana` "persons" ("the story of the three persons") or `ti` + `yojana` "league". Change it only if it is wrong.

## Output (UTF-8, tab-separated, header line first, in this folder; write a header even when a file is empty)

- `review-1.tsv`: `id	lemma	pos	old_gloss	new_gloss	ped	reason` - one line per entry whose short meaning you change,
  and one line per NEW lemma (`id` = `new`, e.g. `citta#2`) with its short meaning.
- `here-fixes-1.tsv`: `at	k	lemma	pos	old	here	ped	reason` (`at`, `k` from `place#k`; lemma and pos as the
  place will have them AFTER your retags).
- `retag-1.tsv`: `at	k	from	to	ped	reason` (`from`/`to` = `lemma~pos`).
- `joins-1.tsv`: `from	to	ped	reason`.
- `words-1.tsv`: `at	old	components	ped	reason` - only for a word whose whole component list must change (e.g. two
  members become one, or a member is added).
Cite headword, part, printed page and leaf in `ped`. Reply with only
`#DONE glosses=<n> here=<n> retags=<n> joins=<n> words=<n> pages_seen=<n>`.
