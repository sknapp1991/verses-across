# Round l, step 1: what the word means HERE (Bhagavad Gita chapters 1-6)

Every dictionary entry of the Gita word numbers has one short meaning that the word card shows at every place the
word appears. Some short meanings have several parts that are **different senses** ("even; also"; "say; call";
"that; he, she, it"): at any one place only one of them is the sense used, so the card is half wrong there. The card
will now show, for such words, a short **"here:"** meaning for this place first, and the general short meaning under
it. You are the proposer. You made none of this data.

## Read

- `workbench/gita-word-numbers/rounds/l-here-senses/packet-<P>.txt` (your part is named in your task): every entry in
  your part whose short meaning has two or more parts: id, lemma, short meaning (its parts numbered), the longer
  meaning (from the Digital Corpus of Sanskrit, largely Monier-Williams's wording), and every place it is used:
  `chapter:verse:word` (word index from 0 in the verse, not counting dandas and verse numbers), the printed word, its
  IAST.
- The verses: `data/texts/gita/sanskrit/gita/<ch>.json` (Devanagari) and Besant's English
  `data/texts/gita/besant/gita/<ch>.json`, chapters 1-6. The pass-B packets show each verse with its words numbered:
  `workbench/gita-word-numbers/rounds/b-claude/packet.txt` (chapter 2; its places are written `verse:word` there, so
  `2:13:2` is `13:2`) and `workbench/gita-word-numbers/chapters-1-3-6/rounds/b-claude/packet-<ch>.txt` (chapters 1, 3-6).

No web, no other files.

## For every entry

1. **One sense or several?** If the parts say one sense in other words ("kill; destroy", "act; action", "joy;
   pleasure", "exist; be"), write ONE line: `<id>	*	one-sense		<blank>	<why, a few words>`. Nothing else for it.
   If a part is a different sense that some place does not use ("even" vs "also"; "say" vs "call (name)"; "Brahman"
   vs "the Veda"; "that" vs "he, she, it"; "moving" vs "trembling"), it is **several**.
2. **For a several-sense entry, one line for EVERY place** listed: the sense used at that place, as a short "here"
   meaning (1 to 4 plain English words). In order of preference:
   - one of the short meaning's own parts, copied exactly (`source` = `part`);
   - else one item of the longer meaning, copied exactly (`source` = `def`);
   - else your own wording (`source` = `new`): a sense Monier-Williams gives for this word, plainly the one used here.
     Every `new` wording will be read on the Monier-Williams page scan, so keep to senses you are sure MW gives.
   A pronoun: what it refers to grammatically here ("he, she, it" or "that"; for tad at तस्य: "he, she, it" if it is
   "his", "that" if it is "of that"). A particle: its use here ("also", "even", "only"). Not a translation of the verse.

## Output

`workbench/gita-word-numbers/rounds/l-here-senses/proposals-<P>.tsv`, UTF-8, tab-separated, header:

```
id	at	kind	here	source	note
```

`kind` = one-sense (with `at` = `*`) or here. One block per entry, in packet order; for a several-sense entry, every
place. Last line `#DONE entries=<n> one_sense=<n> several=<n> here_lines=<n>`. Reply with only that line.
