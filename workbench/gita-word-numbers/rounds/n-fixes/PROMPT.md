# Round n fixes, step 1: pronoun forms and loaded words (Bhagavad Gita chapters 1-6)

The word card shows, for a tapped word, a short **here** meaning (what the word means at this place; when there is one)
first, and the word's general meaning under it. A strict reader samples the card place by place: every part of the
meaning shown for a place must be a sense Monier-Williams (1899) gives AND be the sense used at that place. A reader
counted "he, she, it" for तं (him) and for तौ (those two) as passes; that was too kind, and from now on a pronoun's
case or number mismatch counts as wrong. You are the proposer. You made none of this.

## Read

- `workbench/gita-word-numbers/rounds/n-fixes/packet-<P>.tsv` (your part is in your task): one line per place
  (`chapter:verse:word`, word index from 0 in the verse, not counting dandas and verse numbers), the printed word,
  `kind` (pronoun or loaded), id, lemma, the general meaning, and the here meaning now (empty = none: the general
  meaning is what the card shows).
- The verses: `data/texts/gita/sanskrit/gita/<ch>.json`, Besant's English `data/texts/gita/besant/gita/<ch>.json`.

No web, no other files.

## For each line

- **pronoun**: give a here meaning for this form, in plain English, matching its case, number and use here: "I",
  "me", "my", "by me", "to me"; "you", "your", "you two"; "we", "us", "our"; "he", "him", "his", "she", "her", "it",
  "they", "them", "their", "those two", "that", "this", "these", "who", "whom", "which", "what", "why", "oneself".
  A pronoun used as an adjective ("that man", tasmin "in that") gets "that"/"in that" etc. Keep the case sense when
  it matters ("of that", "by this"). 1-4 words. Every pronoun place gets one, even if the here meaning now is fine
  (then copy it).
- **loaded** (dharma, yoga, ātman, brahman, bhaj, karman, īśvara, prakṛti...): the meaning shown must not pick a
  school's reading where the plain sense does. Prefer neutral, Monier-Williams wording; when the place is genuinely
  contested, prefer the general term itself ("Brahman", "yoga") over an interpretation. Known asks: brahman at 3:15
  ("the Veda" twice) -> "Brahman"; bhaj at 4:11 "love" -> "favour" (MW "favour"), and look at "adore"; dharma: its
  general meaning becomes "duty; law; custom" (MW: "law, usage, practice, … duty"), so any here meaning "right way"
  must become an MW sense fitting the place ("duty", "law", "custom", "virtue", "nature"). If the line is fine, keep it.

## Output

`workbench/gita-word-numbers/rounds/n-fixes/proposals-<P>.tsv`, UTF-8, tab-separated, header:

```
at	id	action	here	reason
```

One line per packet line, `at` and `id` copied. `action` = here (set this here meaning), keep (the here meaning now
stays; only for loaded lines), or none (loaded lines only: no here meaning, the general meaning shows). Last line
`#DONE lines=<n> here=<n> keep=<n> none=<n>`. Reply with only that line.
