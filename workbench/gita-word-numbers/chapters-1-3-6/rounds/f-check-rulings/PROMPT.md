# Rulings on the full check's findings, Bhagavad Gita chapters 1 and 3-6

You are the ruler. You did not tag or check any of this. Checkers read every word of the five chapters and listed
problems. The ones planted on purpose are already scored and removed; what is left are their real findings:
`workbench/gita-word-numbers/chapters-1-3-6/rounds/f-check-rulings/candidates.tsv` (place ch:verse:word, problem,
suggested analysis).

## Read

- `workbench/gita-word-numbers/FORMAT.md` ("Lemma rules") and `workbench/gita-word-numbers/METHOD-CHANGES.md`.
- `workbench/gita-word-numbers/chapters-1-3-6/current/gita-<ch>.tsv`: the analysis now (place, word, `lemma=id|...`).
- `workbench/gita-word-numbers/chapters-1-3-6/lexicon.json`: each id's entry (gloss = the short meaning shown first;
  def = longer meanings, from the Digital Corpus of Sanskrit).
- `workbench/gita-word-numbers/chapters-1-3-6/rounds/b-claude/packet-<ch>.txt` for the verses (Devanagari, IAST,
  Besant's English).

No web, no other files.

## Rule each finding

`yes` = the finding is right and should be fixed; `no` = keep as is (say why). Two kinds of fix:
- **lemma**: the members of the word change. Give the full new list `lemma|lemma|...` (IAST, as FORMAT.md spells).
- **gloss**: the lemma is right but its short meaning is wrong or badly misleading for how it is used. Give a new
  short meaning (1 to 6 plain English words, a real sense of that lemma as a dictionary gives it; not a translation of
  the verse). One gloss per lemma serves every place it appears in chapters 1-6 (and chapter 2 for an id under
  VA-SAN0472), so pick the sense that fits them; if places ask different senses, give both ("supreme; far"). Gloss
  fixes are written by you (AI) and will be labelled so.
A finding about FORMAT conventions (a vs an, yad vs yat): follow FORMAT.md and METHOD-CHANGES; if the only change is a
spelling of the same lemma that has its own DCS entry, say `no` and why.

## Output

`workbench/gita-word-numbers/chapters-1-3-6/rounds/f-check-rulings/rulings.tsv`, UTF-8, tab-separated, header:

```
at	decision	kind	fix	reason
```

`kind` = lemma | gloss | none. `fix` = the new member list (lemma) or `lemma = new gloss` (gloss, with the lemma
spelled exactly as in current/) or empty. One line per candidate, last line `#DONE <yes count> yes, <no count> no`.
Reply with only that line.
