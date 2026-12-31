# Rulings: where pass A and pass B disagree (Dhammapada, Pali)

Two helpers tagged every Pali word separately (FORMAT.md "Lemma rules"). For the words in your packet they disagree
(different lemma, part of speech or split). You made neither tagging. Decide each word.

## Read first

`workbench/dhammapada-word-numbers/FORMAT.md` ("The text is never changed", "Lemma rules", "Comparing passes").
Do not read other files under `workbench/dhammapada-word-numbers/` except your packet.

## Rules

- Work from the Pali alone and your own knowledge of Pali grammar. No browsing, no dictionaries, no translations
  (never the Digital Pāḷi Dictionary or an online PED).
- For each word, give the right components (`lemma~pos|...`), following FORMAT.md exactly: pass A's, pass B's, or
  your own (C) if both are wrong. A difference that is only a convention FORMAT.md settles (e.g. the stem form, the
  negative prefix `a` as its own component, enclitics split) is decided by FORMAT.md.
- In-stem adjectives and nouns are written in -in (`medhāvin`, `kārin`, `dassin`), as the standard dictionaries
  list them (`../METHOD-CHANGES.md` 1); a word that differs between A and B only in that spelling takes -in.
- Give a short reason for each.

## Output

`workbench/dhammapada-word-numbers/rounds/d-rulings/rulings-<N>.tsv` (N = your packet number), UTF-8, tab-separated,
header `at	word	pick	components	reason`, one line per word of the packet (`pick` = A, B or C; `components` = the full
chosen list even when it is A's or B's). Every word of the packet must appear exactly once. Reply with only
`#DONE words=<n> A=<n> B=<n> C=<n>`.
