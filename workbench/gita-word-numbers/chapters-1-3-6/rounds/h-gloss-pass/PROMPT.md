# Round h, step 1: a short-meaning pass over every entry used in chapters 1 and 3-6

Chapter 2's review found many short meanings ("gloss") that were DCS's first dictionary senses, not the sense the Gita
uses (adhikāra "topic; paragraph", yoga "the act of yoking", rāga "colouring or dyeing", nandana "a frog"). You are
the proposer. You made none of this data.

## Read

- `workbench/gita-word-numbers/chapters-1-3-6/rounds/h-gloss-pass/packet-<P>.txt` (your part is named in your task):
  every entry in your part: id, lemma (IAST, Devanagari), source, whether it is SHARED with chapter 2 or new, the
  gloss now, the longer meanings ("def 1", "def 2"...), and its places (ch:verse:word, the printed word). A SHARED
  entry also lists its chapter 2 places: one gloss serves every place, so a new gloss must fit those too (chapter 2's
  glosses were already checked against Monier-Williams: change a shared one only when it is plainly wrong or
  misleading for the new places).
- The verses: `workbench/gita-word-numbers/chapters-1-3-6/rounds/b-claude/packet-<ch>.txt` (Devanagari, IAST,
  Besant's English); for chapter 2: `data/texts/gita/sanskrit/gita/2.json` and `data/texts/gita/besant/gita/2.json`.

No web, no other files.

## For every entry, decide

1. **Gloss.** Is the gloss a sense this lemma has AND the sense (or senses) used at its places? If yes, `keep`. If not
   (wrong word, a rare or technical sense, a sense not used here, misleading, too narrow), write a new gloss: 1 to 6
   plain English words, a real dictionary sense of the lemma (prefer Monier-Williams's own wording where you know it),
   the one used at its places (if they use two, give both, "; " between). Not a translation of the verse. For a name:
   "name of Arjuna", "Bhīṣma (the Kuru elder)". For a pronoun: what it is ("this", "you"). Keep it short.
2. **Longer meanings.** List the numbers of any "def" items to drop: German or other non-English words, a note that is
   not a meaning, a garbled item. Do not drop an English sense just because these chapters do not use it.

## Output

`workbench/gita-word-numbers/chapters-1-3-6/rounds/h-gloss-pass/proposals-<P>.tsv`, UTF-8, tab-separated, header:

```
id	translit	action	new_gloss	drop_def	reason
```

One line for EVERY entry of your packet, in packet order. `action` = keep | gloss | drop | gloss+drop. `drop_def` =
numbers like `3,4` or empty. `reason` short (empty for keep). Last line `#DONE <entries> keep=<n> gloss=<n> drop=<n>`.
Reply with only that line.
