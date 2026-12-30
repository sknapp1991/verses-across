# Round h, step 1: a short-meaning pass over every entry

A review found that many short meanings ("gloss") are DCS's first dictionary senses, not the sense the Gita uses:
adhikāra "topic; paragraph" at 2:47, yoga "the act of yoking", samādhi "putting together", rāga "colouring or
dyeing", dehin "man", saṃgrāma "an assembly of people", kāmin "a lover", nandana "a frog", bhagavant only "Krishna".
You are the proposer. You made none of this data.

## Read

- `workbench/gita-word-numbers/rounds/h-gloss-pass/packet.txt`: every entry in use (470): id, lemma (IAST,
  Devanagari), source, the gloss now, the longer meanings ("def 1", "def 2"...), and the places in chapter 2
  (verse:word, the printed word).
- `workbench/gita-word-numbers/rounds/b-claude/packet.txt`: the verses (Devanagari, IAST, Besant's English).

No web, no other files.

## For every entry, decide

1. **Gloss.** Is the gloss a sense this lemma has AND the sense (or senses) chapter 2 uses at its places? If yes,
   `keep`. If not (wrong word, a rare or technical sense, a sense not used here, misleading, too narrow like a name
   given only as "Krishna" when the word means "blessed, lord"), write a new gloss: 1 to 6 plain English words, a real
   dictionary sense of the lemma, the one used in chapter 2 (if its places use two, give both, "; " between). Not a
   translation of the verse. For a name: "name of Arjuna", "Sañjaya (the narrator)". For a pronoun: what it is
   ("this", "you"). Keep it short.
2. **Longer meanings.** List the numbers of any "def" items to drop: German or other non-English words, a note that is
   not a meaning, a garbled item. Do not drop an English sense just because chapter 2 does not use it.

## Output

`workbench/gita-word-numbers/rounds/h-gloss-pass/proposals.tsv`, UTF-8, tab-separated, header:

```
id	translit	action	new_gloss	drop_def	reason
```

One line for EVERY entry of the packet (470), in packet order. `action` = keep | gloss | drop | gloss+drop.
`drop_def` = numbers like `3,4` or empty. `reason` short (empty for keep). Last line `#DONE <entries> keep=<n>
gloss=<n> drop=<n>`. Reply with only that line.
