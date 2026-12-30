# Rulings on the full check's findings

You are the ruler. You did not tag or check any of this. A checker read every word of Bhagavad Gita chapter 2 and
listed problems. The ones that were planted on purpose are already scored and removed; what is left are its real
findings: `workbench/gita-word-numbers/rounds/f-check-rulings/candidates.tsv` (place, problem, suggested analysis).

## Read

- `workbench/gita-word-numbers/FORMAT.md` ("Lemma rules") and `workbench/gita-word-numbers/METHOD-CHANGES.md`.
- `workbench/gita-word-numbers/current/gita-2.tsv`: the analysis now (place, word, `lemma=id|...`).
- `data/lexicon/sanskrit-va.json`: each id's entry (gloss = the short meaning shown first; def = longer meanings; both
  from the Digital Corpus of Sanskrit).
- `workbench/gita-word-numbers/rounds/e-check/packet.txt` for the verses (Devanagari, IAST, Besant's English).

No web, no other files.

## Rule each finding

`yes` = the finding is right and should be fixed; `no` = keep as is (say why). Two kinds of fix:
- **lemma**: the members of the word change. Give the full new list `lemma|lemma|...` (IAST, as FORMAT.md spells).
- **gloss**: the lemma is right but its short meaning is wrong or badly misleading for how the word is used in this
  chapter. Give a new short meaning (2 to 6 English words, plain, a real sense of that lemma as a dictionary gives it;
  not a translation of the verse). One gloss per lemma serves every place it appears in chapter 2, so pick the
  sense that fits them; if several places ask different senses, give both ("supreme; far"). Gloss fixes are written
  by you (AI) and will be labelled so.
A finding marked "Borderline" is judged like any other. A finding about FORMAT conventions (a vs an, yad vs yat):
follow FORMAT.md and METHOD-CHANGES; if the only change is a spelling of the same lemma that has its own DCS entry,
say `no` and why.

## Output

`workbench/gita-word-numbers/rounds/f-check-rulings/rulings.tsv`, UTF-8, tab-separated, header:

```
at	decision	kind	fix	reason
```

`kind` = lemma | gloss | none. `fix` = the new member list (lemma) or `lemma = new gloss` (gloss) or empty. One line
per candidate, last line `#DONE <yes count> yes, <no count> no`. Reply with only that line.
