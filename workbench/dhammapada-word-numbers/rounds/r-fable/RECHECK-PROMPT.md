# Round r3: re-check every round r change on the PED page images (strict)

Reviewers (round r1, r2) changed the Dhammapada's Pali word data against the PED page images. You made none of the changes.
`changes.tsv` here lists every change: n, kind (`gloss` = an entry's short meaning; `here` = the meaning at one place
`chapter:verse:word#component`; `retag` = one place moved to another lemma; `join` = one entry merged into another),
the lemma, the place, old, new, the PED citation the reviewer gives (headword, part, page, leaf), the reason.
Your packet is `changes-P.tsv` (P = your packet number; the same columns; `n` is a stable label like `g3.12`). Read `ROUND.md` here, `../q-repair/ROUND.md` and `../q-repair/PROMPT.md` (the rules the reviewers followed)
and `workbench/dhammapada-word-numbers/FORMAT.md`. The verse of a place is in `data/texts/dhammapada/pli/dhp/<ch>.json`.

For each change, open the cited page image (`https://archive.org/download/palitextsocietys00pali/page/n<leaf>.jpg`,
curl into your own temp folder, look with the Read tool; `npx tsx scripts/pali-numbers/ped-find.mts` from the repo root
helps find a page) and rule:
- `yes`: the new value is right: every part is a PED sense, one short sense unless the text uses two, right for the
  place (a pronoun: its case and number there; where the PED cites the verse, that sense);
- `fix`: the change is needed but the new value is not right: give the right value in `fixed_new`;
- `no`: the old value was right (or the change is not needed).
Never use the Digital Pāḷi Dictionary, an online PED, or any translation.

Output: `recheck-P.tsv` here, UTF-8, tab-separated, header `n	ruling	fixed_new	seen	reason`
(`seen` = the leaf you looked at, or `not seen`), one line per change of your packet. Reply with only
`#DONE changes=<n> yes=<n> fix=<n> no=<n>`.

**Be strict.** A review found that the last re-check accepted almost everything. Judge each change yourself on the page image; do not assume the reviewer is right. A value with any part that is not the PED sense used there is `fix` or `no`.
