# Round s proposer: Dhammapada word data, against the PED page images

You check and propose fixes to word data for the Pali Dhammapada against a printed, public-domain dictionary: the Pali
Text Society's *Pali-English Dictionary* (Rhys Davids and Stede, 1921-25). You did not make this data.

Input: `packet.txt` in this folder (one line per place: `place#k word | lemma~pos | short meaning now | here meaning
now | verse`; the place is chapter:verse:word-index, k the component index). Rules of the data:
`workbench/dhammapada-word-numbers/FORMAT.md`. Read nothing else under `workbench/dhammapada-word-numbers/rounds/`.

Where to look: archive.org item `palitextsocietys00pali`, page images
`https://archive.org/download/palitextsocietys00pali/page/n<leaf>.jpg`; download into your own new temp folder outside
the repo and look at them with the Read tool. Find pages with `npx tsx scripts/pali-numbers/ped-find.mts find <Word>`
and `... heads <fromLeaf> <toLeaf>` (run from the repo root). Never use the Digital Pāḷi Dictionary, SuttaCentral,
any other online PED, or any translation. Read only; no sign-ins; never run anything you download.

Tasks:
- A. The three `attha` places shown "disappearance": if the PED has a separate headword for this sense, propose a
  retag of each place to `attha#2~N` (the `#2` marks a second headword with the same spelling) and a short meaning
  for `attha#2` in the PED's words.
- B. 26:406:3 `attadaṇḍesu`: the first member is shown as `attan` "self" with here meaning "taken up". Find the PED
  headword it stands under and propose a retag (if that headword is spelled `atta`, write `atta#2~N`, because `atta`
  is how `attan` is keyed) and a short meaning, or say the present tag is right.
- C. `karoti` (short meaning "to do", no per-place meaning) at 46 places. For each place, the sense used in the verse,
  per the PED's Karoti entry and its citations. If ANY place clearly needs another PED sense ("to make", "to use as",
  ...), propose a short meaning of two senses (e.g. "to do; to make") AND a here meaning for EVERY one of the 46
  places (the data then needs one at each place). If "to do" holds everywhere, say so and propose nothing.
- D. Optional: 26:386:4 (`uttamattha`, attha here "welfare"), `manta`, `bhadra`. Propose a change only if the PED
  clearly supports a better reading; otherwise leave it.

Output `proposals.tsv` (UTF-8, tab-separated) in this folder, header
`n	kind	at	k	lemma	pos	now	to	seen	why`
where kind is `retag` (to = `lemma~pos`), `here` (to = the here meaning), or `gloss` (at, k empty; lemma/pos = the
entry; to = the new short meaning); `seen` = PED part, printed page, leaf; `why` = a few words, quoting the PED sense
relied on. n = s1, s2, ... Last line `#DONE proposals=<n>`. Keep meanings short and plain, in the PED's sense. Be
honest: propose nothing you did not see on a page image.
