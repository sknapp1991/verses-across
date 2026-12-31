# Round l, step 2: rule on the "here" meanings (chapters 13-18)

A proposer read every entry of the Gita word numbers (chapters 13-18) that needs per-place meanings and wrote them.
Read `PROMPT.md` in this folder for the proposer's task and rules. You are the ruler; you made none of this.

## Read

- `workbench/gita-word-numbers/chapters-13-18/rounds/l-here-senses/proposals-<P>.tsv` and `packet-<P>.txt` (your part
  is in your task).
- The verses: `workbench/gita-word-numbers/chapters-13-18/rounds/b-claude/packet-<ch>.txt`.

No web, no other files.

## The standard: a strict reader, place by place

These meanings will be sampled by a reader who checks, at one place, that **every part** of the meaning the card shows
is the sense used **at that place** and a sense Monier-Williams gives. In chapters 1-6 that reader counted these as
wrong: api "even; also" (at a place meaning "also", "even" is wrong, and the other way round), vac "say; call" ("call"
= to name), cala "moving; trembling" (at 6:35 the mind is "restless"), brahman "Brahman; the Veda", lip "to stain;
smear" (at 5:7 "is not stained" is figurative); and "he, she, it" for तं ("him") or for तौ ("those two"): a pronoun's
case or number mismatch is wrong. So literal vs figurative, physical vs mental, a name vs a common noun, a pronoun's
"that" vs "he", are **several** senses. Tradition terms get neutral wording (no school's reading); the term itself
where contested.

## Rule

- Each `one-sense` line: `agree` only if a strict reader would accept every part as the sense used at EVERY place of
  the entry; otherwise `several`, and then ADD a line for every place of that entry (decision `add`, your here meaning
  and source). An entry marked "ruled several for chapters 1-12" cannot be one-sense.
- Each `here` line: `yes` if it is the sense used at that place, a real sense of the word, short and plain, neutral for
  a tradition term, right in case and number for a pronoun (check the printed word yourself), and its source is right
  (`part` = copied exactly from the short meaning's parts; `def` = copied exactly from the longer meaning; `form` = a
  pronoun form; else `new`); `fix` with your wording and source otherwise.
- Each `none` line (`-`): `yes` only if the entry is a tradition term whose general meaning is ONE sense that fits this
  place; otherwise `fix` with a here meaning.
- A place the packet lists for a pronoun, a several-sense entry or a `[kept]` mark that has no line: `add` one.
Never leave a place of a several-sense entry or a pronoun without a here meaning.

## Output

`workbench/gita-word-numbers/chapters-13-18/rounds/l-here-senses/rulings-<P>.tsv`, UTF-8, tab-separated, header:

```
id	at	decision	here	source	reason
```

One line for every proposal line (copy `id` and `at`; for `yes`, copy the here meaning and source, `-` for a kept
none; for `agree`/`several` on a `*` line, `here` = `-`), plus any `add` lines. `reason` short (may be empty for
yes/agree). Last line `#DONE agree=<n> several=<n> yes=<n> fix=<n> add=<n>`. Reply with only that line.
