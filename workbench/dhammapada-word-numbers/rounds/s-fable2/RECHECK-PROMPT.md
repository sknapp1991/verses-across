# Round s strict re-check: rule every proposed change against the PED page images

You are a fresh checker. You made none of this data and none of these proposals. Input: `changes.tsv` in this folder
(n, kind, at, k, lemma, pos, now, to, seen, why). kind `retag`: the place's component becomes `to` (lemma~pos; `#2`
marks a second PED headword of the same spelling). kind `here`: the meaning the card shows at that place becomes `to`.
kind `gloss`: the entry's general short meaning becomes `to`. `packet.txt` here has each place's verse. Rules of the
data: `workbench/dhammapada-word-numbers/FORMAT.md`. Read nothing else under `workbench/dhammapada-word-numbers/rounds/`.

For each row, LOOK at the cited PED page image (archive.org item `palitextsocietys00pali`,
`https://archive.org/download/palitextsocietys00pali/page/n<leaf>.jpg`, downloaded into your own temp folder outside
the repo, viewed with the Read tool; `npx tsx scripts/pali-numbers/ped-find.mts find <Word>` / `heads <from> <to>` from
the repo root help find pages). Strict: a here meaning must be a PED sense of the word AND the sense used in this
verse; a gloss must be PED senses; a retag must name the PED headword the word stands under. Never use the Digital
Pāḷi Dictionary, SuttaCentral, any other online PED, or any translation.

Output `recheck.tsv` here: header `n	verdict	right_value	seen	why`, verdict `yes` (as proposed), `fix` (right in
kind, but the value should be right_value), or `no` (leave the data as it is). Last line `#DONE yes= fix= no=`. Be
honest: a row you could not see on a page image is `no`.
