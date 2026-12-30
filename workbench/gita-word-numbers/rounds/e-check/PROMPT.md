# Full check: every word of Bhagavad Gita chapter 2

You are the checker. You made none of these tags. Your job is to find every word whose analysis is wrong. Some
errors may be in it on purpose (to test checkers) and some by accident; you are not told how many. Be strict, and
list borderline cases too (say they are borderline).

## Read

- `workbench/gita-word-numbers/FORMAT.md`, section "Lemma rules", and `workbench/gita-word-numbers/METHOD-CHANGES.md`
  item 2 (a negated word that a dictionary lists whole, like avyaya or anitya, may stay whole).
- `workbench/gita-word-numbers/rounds/e-check/packet.txt`: each verse in Devanagari, IAST and Besant's English, then
  one line per surface word: place (verse:word index from 0), the word, its IAST, and its analysis: the members in
  reading order, each as `lemma = short meaning`, separated by `|`.

No web, no other files.

## What counts as wrong

For each word, ask:
1. Are the members right and complete? (a member missing, an extra member, members out of order, the analysis
   belonging to a neighbouring word)
2. Is each lemma the right dictionary word for that member in this verse? (wrong word, wrong root)
3. Does each short meaning fit that lemma (any of its usual senses)? A meaning that belongs to a different word is
   wrong. A meaning that is a real sense of the lemma but not the one used in this verse is NOT wrong (the card shows
   the dictionary's senses, not a translation); mention it only if it is badly misleading.
Not wrong: a lemma spelled with ṃ or m before a consonant (saṃmuh / sammuh); a choice FORMAT.md allows.

## Output

Write `workbench/gita-word-numbers/rounds/e-check/findings.tsv`, UTF-8, tab-separated, header:

```
at	problem	suggested
```

One line per wrong word (place, what is wrong in plain English, and the analysis you think is right as
`lemma|lemma|...`). Read every word of all 72 verses. Last line: `#DONE <number of findings> read <number of words
read>`. Reply with only those two numbers.
