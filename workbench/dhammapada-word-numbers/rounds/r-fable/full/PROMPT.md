# Round r: strict full re-check of round q's changes, packets 2-12

A strict audit of 150 random round-q changes found 5 wrong (3.3%, above the 3% line in `../ROUND.md`), so every
other round-q change of packets 2-12 is re-checked here. Your packet: `items-P.tsv` in this folder. You made none of
these changes and read no earlier check of them.

Each row: n, kind (`gloss` = an entry's general short meaning; `here` = the meaning at one place
`chapter:verse:word#component`; `retag` = a place moved to another lemma; `join` = two entries merged), lemma, place,
old, q_new (what round q changed it to), the q reviewer's PED citation and reason, and **`now_shown`** = what the data
shows NOW (later rounds may have changed it again). **Judge `now_shown`.** Rules: `../../q-repair/ROUND.md` (one short
sense by default; a second sense, separated by `; `, only where the Dhammapada uses the word in two PED senses; every
part a PED sense; a here meaning is the sense used at that place, and where the PED cites the verse ("Dh 87") under a
sense, that sense) and `../../../FORMAT.md`. A general meaning must also cover the senses the here meanings use at
its places. The verse: `data/texts/dhammapada/pli/dhp/<chapter>.json`.

**Be strict.** Open the PED page image yourself for each row (archive.org `palitextsocietys00pali`,
`https://archive.org/download/palitextsocietys00pali/page/n<leaf>.jpg`, curl to your own temp folder, look with the
Read tool; `npx tsx scripts/pali-numbers/ped-find.mts` from the repo root to find pages) and judge:
- `right`: every part is a PED sense of this word and is the sense used (a here meaning: at this place; a general
  meaning: covers what the text uses); a retag/join target is a form the PED lists;
- `wrong`: give the right value in `right_value` (a meaning; or for a wrong lemma, `lemma~pos` and its meaning).
Never use the Digital Pāḷi Dictionary, an online PED, or any translation.

Output `results-P.tsv` here: header `n	verdict	right_value	seen	why`, one line per row, last line
`#DONE right=<n> wrong=<n>`. Reply with only that line.
