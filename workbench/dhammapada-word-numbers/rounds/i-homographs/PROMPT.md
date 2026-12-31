# Round i: one word, one id

Before any dictionary sample is drawn, every dictionary entry of the Dhammapada's Pali word data must be one word, and
one word must be one entry. `packet.txt` here lists two kinds of group, each entry with its id, `lemma~pos`, its short
meaning, its count and up to two places (place, printed word | verse):

- **A groups**: entries whose lemmas are the same once diacritics and doubled letters are set aside (`pada` / `pāda`).
- **B groups**: entries with the same short meaning (`ta` and `eta` both "that"?).
- **C groups**: single entries that a ruling of the full check says hold two different words; every place is
  listed. Decide per place which word it is; retag the places of the second word to a homograph-marked lemma
  (`sa#2~P`) or to an existing entry, and give a new lemma its `gloss-fixes.tsv` line.

Compare by **lemma**, not by wording only: two entries can be one word spelled two ways, one word given two parts of
speech by mistake, or a compound member split at one place and whole at another; or they can be two real words.

Read `workbench/dhammapada-word-numbers/FORMAT.md` ("Lemma rules", "Meanings"). Work from the Pali and your own
knowledge; no browsing, no dictionaries, no translations. You may open the verse texts in
`data/texts/dhammapada/pli/dhp/<chapter>.json`. Do not read other round folders.

For each group decide:
- **join**: the entries are one dictionary word. Write a line in `joins.tsv`: `from` = the `lemma~pos` to be joined
  INTO `to` (the kept `lemma~pos`, as FORMAT.md spells it), with a reason. Every place of `from` moves to `to`.
- **retag**: only some places are wrong (a place tagged with the wrong one of two real words). Write `retag.tsv`
  lines: `at`, `k` (component index from 0 in that word), `to` (`lemma~pos`), reason. You must name each place. Where two real words are spelled alike with one part of speech
  (`gaha` "house" / `gaha` "seizing"), the second is written with a homograph mark, `gaha#2~N`
  (`../METHOD-CHANGES.md` 2): retag its places to it and give it a `gloss-fixes.tsv` line.
- **keep**: two real words. If their short meanings are the same wording but the words differ in sense, and one
  wording is wrong or misleading, write a `gloss-fixes.tsv` line (lemma, pos, gloss, reason) with a plain dictionary
  sense; never a cosmetic rewording.
- Every group also gets one line in `ruled.tsv`: `group` (A3, B12), `decision` (join / retag / keep / keep+gloss),
  `reason`.

Output files (UTF-8, tab-separated, with these headers), in `workbench/dhammapada-word-numbers/rounds/i-homographs/`:
`ruled.tsv` (`group	decision	reason`), `joins.tsv` (`from	to	reason`), `retag.tsv` (`at	k	to	reason`),
`gloss-fixes.tsv` (`lemma	pos	gloss	reason`). Write the header even if a file has no lines. Reply with only
`#DONE groups=<n> join=<n> retag=<n> keep=<n> glossfix=<n>`.
