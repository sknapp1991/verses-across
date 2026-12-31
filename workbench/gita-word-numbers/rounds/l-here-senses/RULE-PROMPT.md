# Round l, step 2: rule on the "here" meanings

A proposer read every entry of the Gita word numbers (chapters 1-6) whose short meaning has two or more parts, and
said for each whether the parts are one sense in other words (`one-sense`), or several senses, in which case it gave
each place a short "here" meaning: the sense used at that place, which the card will show first, above the general
short meaning. You are the ruler. You made none of this. Read `PROMPT.md` in the same folder for the proposer's rules.

## Read

- `workbench/gita-word-numbers/rounds/l-here-senses/proposals-<P>.tsv` and `packet-<P>.txt` (your part is in your task).
- The verses, as `PROMPT.md` says (Devanagari, Besant's English, the numbered pass-B packets).

No web, no other files.

## The standard: a strict reader, place by place

These meanings will be sampled by a reader who checks, at one place, that **every part** of the meaning the card shows
is the sense used **at that place**. That reader counted these as wrong (one part not the sense there): api "even;
also" (at a place meaning "also", "even" is wrong, and the other way round), vac "say; call" ("call" = to name),
cala "moving; trembling" (at 6:35 the mind is "restless"; "trembling" is not the sense), brahman "Brahman; the Veda",
lip "to stain; smear" (at 5:7 "is not stained" is figurative; the literal "smear" is not the sense). So: literal vs
figurative, physical vs mental, a name vs a common noun, a pronoun's "that" vs "he, she, it", are **several** senses.
Call an entry `one-sense` only if a strict reader would accept every part as the sense used at EVERY one of its places
("kill; destroy" for han; "act; action"). When in doubt: several, and give each place its here meaning.

## Rule

- Each `one-sense` line: `agree` if the parts really are one sense in other words at every place; otherwise
  `several`, and then ADD a line for every place of that entry (decision `add`, with your here meaning and source).
- Each `here` line: `yes` if the here meaning is the sense used at that place, is a real sense of the word, is short
  and plain, and its source is right (`part` = copied exactly from the short meaning's parts; `def` = copied exactly from
  the longer meaning; else `new`); `fix` with your wording (and its source) if the idea is right but the wording or
  source is off, or the sense is wrong. Never leave a place of a several-sense entry without a here meaning.

## Output

`workbench/gita-word-numbers/rounds/l-here-senses/rulings-<P>.tsv`, UTF-8, tab-separated, header:

```
id	at	decision	here	source	reason
```

One line for every line of the proposals (copy `id` and `at`; for `yes`, copy the here meaning and source too), plus
any `add` lines. `reason` short (may be empty for yes/agree). Last line
`#DONE agree=<n> several=<n> yes=<n> fix=<n> add=<n>`. Reply with only that line.
