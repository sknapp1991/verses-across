# Rulings on the full check's findings

Fresh checkers read every word of the Dhammapada's Pali word data and reported problems. `candidates.tsv` here lists
every finding (at, word, what is shown now: `lemma ~ pos ~ meaning` per component split by ` | `, the problem, the
checker's suggestion). You made none of the data and none of the findings. Rule each.

Read `workbench/dhammapada-word-numbers/FORMAT.md` (the rules the data follows). The verse of a place is in
`data/texts/dhammapada/pli/dhp/<chapter>.json` (place = chapter:verse:word index from 0). Work from the Pali and your own
knowledge; no browsing, no dictionaries, no translations. Do not read other round folders.

For each finding: `yes` (the data is wrong) or `no` (the data is right, or only a preference), with a reason. For
`yes`, give exactly one fix:
- `tags`: the full right component list for the word in `components` (`lemma~pos|...`, FORMAT.md rules);
- `gloss`: the lemma's general short meaning is wrong: `lemma`, `pos` (as shown) and the new `gloss` (it then applies
  at every place of that lemma, so only when the general meaning itself is wrong);
- `here`: only the meaning at this place is wrong: `k` (component index from 0), `lemma`, `pos`, and the new `here`.
If a finding needs two fixes (e.g. tags and a here meaning), write two lines with the same `at`.

Output: `workbench/dhammapada-word-numbers/rounds/h-check-rulings/rulings.tsv`, UTF-8, tab-separated, header
`at	ruling	fix_kind	components	k	lemma	pos	gloss	here	reason` (leave unused columns empty). Every finding
once (or twice for two fixes). Reply with only `#DONE findings=<n> yes=<n> no=<n>`.
