# Rulings: where pass A (DCS) and pass B (Claude) disagree, Bhagavad Gita chapters 13-18

You are the ruler. You did not tag any of this. Two independent passes gave dictionary forms (lemmas) to every surface
word of Bhagavad Gita chapters 13, 14, 15, 16, 17 and 18:
- **Pass A**: the Digital Corpus of Sanskrit's human annotation (one annotator), mapped onto our words by a script.
- **Pass B**: a Claude helper, from our Devanagari only.

## Read

- `workbench/gita-word-numbers/FORMAT.md` (the lemma rules) and `workbench/gita-word-numbers/METHOD-CHANGES.md`
  (item 2 changes one rule: keep DCS's whole lemma for a negated word where DCS has one).
- `workbench/gita-word-numbers/chapters-13-18/rounds/c-compare/disagreements.tsv` (your part of it is named in your
  task): every word where the two differ. Columns: place (chapter:verse:word index from 0), the word, pass A's lemmas,
  pass B's lemmas (both joined by `|`, in reading order), pass A's lemmas missing from B, pass B's note. Rows marked
  "(step-0 difference)" are words where our text differs from DCS's edition or DCS has no analysis (13:1, our print's extra verse; 13:12:3
  and 13:18:1; readings and slips): see `workbench/gita-word-numbers/chapters-13-18/step0/variants.tsv`; rule them too (where pass A is
  empty, give the lemmas yourself; pass B's are a starting point, not an answer).
- `workbench/gita-word-numbers/chapters-13-18/rounds/b-claude/packet-<ch>.txt`: each verse in Devanagari, IAST and
  Besant's English.

No web, no other files.

## How to rule

For each row, give the final component list for that word, in reading order, under these rules:
1. The lemma must be right for **our** word in **this** verse (our Devanagari, even where it differs from DCS; where
   step 0 found a likely typing slip in our text, give the lemma of the intended word).
2. Where both passes describe the same analysis in two ways, choose the FORMAT.md rule (with METHOD-CHANGES item 2).
   Where FORMAT.md is silent, keep pass A (DCS), because its lemmas have DCS dictionary ids.
   Examples you will meet: tasmāt vs tad; ka vs kim; ubhaya vs ubha; saṃmuh vs sammuh (same lemma: spell it as DCS
   does); yāvat vs yāvant; a compound kept whole by DCS vs cut by pass B; kaścit vs ka|cit; a causative stem vs the
   root.
3. Where one pass is simply wrong (wrong word, wrong root, a member missing or extra, a DCS token the script put on
   the neighbouring word), choose the right one, or write your own list.
4. Keep the number of components honest: every member that is in the word, and nothing that is not.

Decision codes: `A` = pass A's list as it is; `B` = pass B's list as it is; `C` = your own list (write it in full).

## Output

Write the file named in your task (`workbench/gita-word-numbers/chapters-13-18/rounds/d-rulings/rulings-<part>.tsv`),
UTF-8, tab-separated, header:

```
at	decision	components	reason
```

One line for every row of your part of disagreements.tsv, components joined by `|` in IAST, and a one-line reason in
plain English (why this list, and what was wrong or merely different in the other). Last line:
`#DONE <number of rulings>`. Reply with only the counts of A, B and C decisions.
