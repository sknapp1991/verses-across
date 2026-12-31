# Round l, step 1: what the word means HERE (Bhagavad Gita chapters 13-18)

Every dictionary entry of the Gita word numbers has one short meaning that the word card shows at every place. The
card also shows, where it is given, a short **"here:"** meaning for this place first (labelled "chosen by AI for this
verse"), with the general short meaning under it. A strict reader will sample the card place by place: **every part**
of the meaning shown at a place must be a sense Monier-Williams (1899) gives AND the sense used at that place; a
pronoun's meaning must match its case and number there. You are the proposer. You made none of this data.

## Read

- `workbench/gita-word-numbers/chapters-13-18/rounds/l-here-senses/packet-<P>.txt` (your part is named in your task):
  for each entry: id, lemma, whether it is shared with chapters 1-12, what it **needs** (below), its short meaning (parts
  numbered), its longer meaning (from the Digital Corpus of Sanskrit, largely Monier-Williams's wording), any here
  meanings it already has in chapters 1-12 (keep to the same style), and every place in this batch:
  `chapter:verse:word` (word index from 0 in the verse, not counting dandas and verse numbers), the printed word, IAST.
- The verses with their words numbered: `workbench/gita-word-numbers/chapters-13-18/rounds/b-claude/packet-<ch>.txt`
  (Devanagari, IAST, Besant's English).

No web, no other files.

## What each entry needs

- **parts** (the short meaning has two or more parts): first, one sense or several? If the parts say one sense in other
  words at EVERY place ("kill; destroy", "act; action"), write ONE line `<id>	*	one-sense	-		<why>` and nothing
  else for it (unless it also needs something below). If any part is a different sense that some place does not use
  ("even" vs "also"; "say" vs "call (name)"; "Brahman" vs "the Veda"; "moving" vs "trembling"; literal vs figurative;
  physical vs mental; a name vs a common noun), it is **several**: give a here line for EVERY place. When in doubt:
  several.
- **several (ruled several for chapters 1-12)**: already several; a here line for EVERY place.
- **pronoun**: a here line for EVERY place, for this form in plain English matching its case, number and use here: "I",
  "me", "my", "by me", "to me", "in me"; "you", "your", "you two"; "we", "us", "our"; "he", "him", "his", "she", "her",
  "it", "they", "them", "their", "those two", "that", "this", "these", "of these", "who", "whom", "which", "what",
  "oneself". Used as an adjective ("that man", tasmin "in that"): "that", "in that"... 1-4 words.
- **loaded** (a tradition term: brahman, dharma, yoga, ātman, bhakti, karman, īśvara, bhaj, prakṛti, puruṣa, guṇa,
  yajña, saṃnyāsa, mokṣa, nirvāṇa): the meaning shown must not pick one school's reading where the plain sense does.
  Neutral, Monier-Williams wording; where the place is genuinely contested, the term itself ("Brahman", "yoga",
  "self"). A here line, or `-` (none: the general meaning shows) ONLY if the general meaning is a single sense that
  fits this place. Never `-` for an entry whose short meaning has several parts.
- **kept** (a shared entry whose general meaning a ruling found not to fit some places, marked `[kept: ...]`): a here
  line at each marked place with the fitting sense.
An entry may need several of these; satisfy all (one here line per place covers them all).

## The here meaning

1 to 4 plain English words, the sense used at that place, in order of preference:
- one of the short meaning's own parts, copied exactly (`source` = `part`);
- else one item of the longer meaning, copied exactly (`source` = `def`);
- else your own wording (`source` = `new`): a sense Monier-Williams gives for this word, plainly the one used here.
  Every `new` wording (except pronoun forms) will be read on the Monier-Williams page scan, so keep to senses you are
  sure MW gives.
Pronoun forms use `source` = `form`. Not a translation of the verse: the word's own sense.

## Output

`workbench/gita-word-numbers/chapters-13-18/rounds/l-here-senses/proposals-<P>.tsv`, UTF-8, tab-separated, header:

```
id	at	kind	here	source	note
```

`kind` = one-sense (with `at` = `*`, `here` = `-`), here, or none (`here` = `-`; loaded entries only). One block per
entry, in packet order. Last line `#DONE entries=<n> one_sense=<n> here_lines=<n> none=<n>`. Reply with only that line.
