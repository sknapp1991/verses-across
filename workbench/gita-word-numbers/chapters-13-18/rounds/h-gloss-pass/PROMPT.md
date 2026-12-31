# Round h, step 1: a short-meaning pass over every entry used in chapters 13-18

Earlier reviews found many short meanings ("gloss") that were DCS's first dictionary senses, not the sense the Gita
uses (adhikāra "topic; paragraph", yoga "the act of yoking", rāga "colouring or dyeing", nandana "a frog"). You are
the proposer. You made none of this data.

## Read

- `workbench/gita-word-numbers/chapters-13-18/rounds/h-gloss-pass/packet-<P>.txt` (your part is named in your task):
  every entry in your part: id, lemma (IAST, Devanagari), source, whether it is SHARED with chapters 1-12 or new, the
  gloss now, the longer meanings ("def 1", "def 2"...), and its places in this batch (ch:verse:word, the printed word).
- The verses: `workbench/gita-word-numbers/chapters-13-18/rounds/b-claude/packet-<ch>.txt` (Devanagari, IAST,
  Besant's English).

No web, no other files.

## For every entry, decide

1. **Gloss.** Is the gloss a sense this lemma has AND the sense (or senses) used at its places? If yes, `keep`. If not
   (wrong word, a rare or technical sense, a sense not used here, misleading, too narrow), write a new gloss: 1 to 6
   plain English words, a real dictionary sense of the lemma (prefer Monier-Williams's own wording where you know it),
   the one used at its places (if they use two, give both, "; " between: a later round gives each place its own
   "here" meaning). Not a translation of the verse. For a name: "name of Arjuna", "Bhīṣma (the Kuru elder)". For a
   pronoun: what it is ("this", "you"). Keep it short.
   **SHARED entries** are already on the site for chapters 1-12 (checked there) and their gloss is NOT changed by this
   batch. Propose a gloss for one only when it is plainly wrong or misleading at this batch's places: give the sense
   that fits these places; it will become a "here" meaning at each of them, not the entry's gloss.
2. **Longer meanings** (new entries only). List the numbers of any "def" items to drop: German or other non-English
   words, a note that is not a meaning, a garbled item. Do not drop an English sense just because these chapters do
   not use it.

## Output

`workbench/gita-word-numbers/chapters-13-18/rounds/h-gloss-pass/proposals-<P>.tsv`, UTF-8, tab-separated, header:

```
id	translit	action	new_gloss	drop_def	reason
```

One line for EVERY entry of your packet, in packet order. `action` = keep | gloss | drop | gloss+drop. `drop_def` =
numbers like `3,4` or empty. `reason` short (empty for keep). Last line `#DONE <entries> keep=<n> gloss=<n> drop=<n>`.
Reply with only that line.
