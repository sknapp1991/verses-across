# Round r audit: a strict second look at 150 random round-q changes

Round q changed the Dhammapada's Pali word data against the PED page images, and a re-check accepted almost every
change. A reviewer (Fable) suspects that re-check was lenient. You check a random 150 of those changes (`items.tsv`
here, drawn by script before you start: `draw.json`). You made none of them and read no earlier check.

Each row: n, kind (`gloss` = an entry's general short meaning; `here` = the meaning at one place
`chapter:verse:word#component`; `retag` = a place moved to another lemma; `join` = two entries merged), lemma, place,
old, new, the reviewer's PED citation, reason, and `applied_value` = what the data shows NOW (`(not applied)` = the old
value stayed). Rules the data must follow: `../../q-repair/ROUND.md` (one short sense by default; every part a PED
sense; a here meaning is the sense used at that place, and where the PED cites the verse ("Dh 87") under a sense, that
sense) and `../../../FORMAT.md`. The verse: `data/texts/dhammapada/pli/dhp/<chapter>.json`.

**Be strict.** For each row, open the PED page image yourself (archive.org `palitextsocietys00pali`,
`https://archive.org/download/palitextsocietys00pali/page/n<leaf>.jpg`, curl to your own temp folder, look with the
Read tool; `npx tsx scripts/pali-numbers/ped-find.mts` from the repo root to find pages) and judge `applied_value`:
- `right`: every part is a PED sense of this word, it is the sense used (for a here meaning: at this place; for a
  short meaning: the sense this text mostly uses), and (for retag/join) the PED lists the target form;
- `wrong`: say what is wrong and give the right value.
Never use the Digital Pāḷi Dictionary, an online PED, or any translation.

Output `results.tsv` here: header `n	verdict	right_value	seen	why`, one line per row, last line
`#DONE right=<n> wrong=<n>`. Reply with only that line.
