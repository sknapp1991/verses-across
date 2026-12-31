# Rulings on the full check's findings, Bhagavad Gita chapters 13-18

You are the ruler. You did not tag or check any of this. Checkers read every word of the six chapters and listed
problems. The ones planted on purpose are already scored and removed; what is left are their real findings:
`workbench/gita-word-numbers/chapters-13-18/rounds/f-check-rulings/candidates.tsv` (place ch:verse:word, problem,
suggested analysis). Your part is named in your task.

## Read

- `workbench/gita-word-numbers/FORMAT.md` ("Lemma rules") and `workbench/gita-word-numbers/METHOD-CHANGES.md`.
- `workbench/gita-word-numbers/chapters-13-18/current/gita-<ch>.tsv`: the analysis now (place, word, `lemma=id|...`).
- `workbench/gita-word-numbers/chapters-13-18/lexicon.json`: each id's entry (gloss = the short meaning shown first;
  def = longer meanings, from the Digital Corpus of Sanskrit).
- `workbench/gita-word-numbers/chapters-13-18/rounds/b-claude/packet-<ch>.txt` for the verses (Devanagari, IAST,
  Besant's English).

No web, no other files.

## Rule each finding

`yes` = the finding is right and should be fixed; `no` = keep as is (say why). Two kinds of fix:
- **lemma**: the members of the word change. Give the full new list `lemma|lemma|...` (IAST, as FORMAT.md spells).
- **gloss**: the lemma is right but its short meaning is wrong or badly misleading for how it is used. Give a new
  short meaning (1 to 6 plain English words, a real sense of that lemma as a dictionary gives it; not a translation of
  the verse). One gloss per lemma serves every place it appears; if places ask different senses, give both
  ("supreme; far"): a later round gives each place its own "here" meaning. Gloss fixes are written by you (AI) and
  will be labelled so.
  - **Shared ids (VA-SAN1767 and below)** are already on the site for chapters 1-12 and their short meaning is NOT
    changed by this batch. Still rule the finding: a `yes` gloss for a shared id gives the sense that fits THIS place;
    it is not applied to the entry but becomes this place's "here" meaning in a later round.
A finding about FORMAT conventions (a vs an, yad vs yat): follow FORMAT.md and METHOD-CHANGES; if the only change is a
spelling of the same lemma that has its own DCS entry, say `no` and why.

## Output

The file named in your task (`workbench/gita-word-numbers/chapters-13-18/rounds/f-check-rulings/rulings-<part>.tsv`),
UTF-8, tab-separated, header:

```
at	decision	kind	fix	reason
```

`kind` = lemma | gloss | none. `fix` = the new member list (lemma) or `lemma = new gloss` (gloss, with the lemma
spelled exactly as in current/; for several members of one word, `lemma = gloss|lemma = gloss`) or empty. One line per
candidate of your part, last line `#DONE <yes count> yes, <no count> no`. Reply with only that line.
