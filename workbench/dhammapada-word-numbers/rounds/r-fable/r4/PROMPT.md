# Round r4: are the 7 items of the failed samples right now? (and one story title)

`items.tsv` here: F1-F4 are the places of the first sample 1 that were judged wrong or not found; F5-F7 the entries of
the first sample 2 that were judged wrong; T1 a story title a reviewer asked about. Each shows what the card shows now
(lemma~pos, the meaning shown at that place, the general meaning). You made none of this data and read no earlier
check. Rules: `../ROUND.md`, `../../q-repair/ROUND.md` and `../../../FORMAT.md`.

Judge each **strictly on the PED page images** (archive.org `palitextsocietys00pali`,
`https://archive.org/download/palitextsocietys00pali/page/n<leaf>.jpg`, curl to your own temp folder, look with the
Read tool; `npx tsx scripts/pali-numbers/ped-find.mts` from the repo root):
- F1-F4: the lemma is a PED headword (or listed inside one) AND the meaning shown at the place (every part) is the PED
  sense used there (where the PED cites the verse, that sense) AND the general meaning is a PED sense.
- F5-F7: the general meaning (every part) is a PED sense, AND at every place listed, the meaning shown is the sense
  used there.
- T1: is `Tayojanavatthu` tayo (= ti, "three") + jana ("person") + vatthu, or ti + yojana ("league") + vatthu? Say which
  the PED supports (and the page) and whether the tags shown are right.
Never the Digital Pāḷi Dictionary, an online PED, or any translation.

Output `results.tsv` here: header `n	result	ped	why` (`result` = ok or wrong), last line
`#DONE ok=<n> wrong=<n>`. Reply with only that line.
