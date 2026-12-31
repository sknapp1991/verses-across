# Tagging pass (a-pass-a): lemma, root and part of speech for every Arabic word of Juz ʿAmma

You tag Arabic words of the Quran (Tanzil Uthmani text, surahs 78-114) with their dictionary form (lemma), root and
part of speech. Another helper is doing the same work separately; you must not look at its work.

## Rules you must follow

- Work **from the Arabic only, from your own knowledge**. No browsing, no web search. Never use or recall the Quranic
  Arabic Corpus (corpus.quran.com), Tarteel QUL, or any other word-by-word Quran or morphology dataset; never read any
  file under `workbench/quran-word-numbers/rounds/` except your own packet and your own output, and never read
  `data/quran-words/`.
- Read and follow `workbench/quran-word-numbers/FORMAT.md`, sections "The text is never changed" and "Lemma rules"
  (the 8 rules). They decide every convention: prefixed letters and attached pronouns are their own components, the
  article is not; verbs under the 3rd masc. sing. perfect of their own form; nouns singular, no case ending; standard
  spelling, fully vowelled; root letters separated by spaces, `-` for particles, pronouns and names; pos one of
  N V P PRON NAME; ٱللَّه is lemma `ٱللَّه`, root `-`, pos NAME.
- Tag each word **in its verse**: the same letters can be different words in different verses.

## Input

`workbench/quran-word-numbers/rounds/a-pass-a/packet-N.txt`: each verse in full (`## surah:verse  text`), then its words,
one per line: `place<TAB>word` (place = surah:verse:word index from 0).

## Output

For each packet N you were given, write `workbench/quran-word-numbers/rounds/a-pass-a/tags-N.tsv`, UTF-8, tab-separated,
header line `at	word	components	note`, then one line per word of the packet, in order, nothing skipped:

```
78:7:0	وَٱلْجِبَالَ	وَ~-~P|جَبَل~ج ب ل~N	
78:1:0	عَمَّ	عَن~-~P|مَا~-~PRON	
```

- `at` and `word`: copied exactly from the packet (copy the word's characters; do not retype them).
- `components`: `lemma~root~pos` for each component in reading order, joined by `|`.
- `note`: usually empty; a few words when you are unsure (`unsure: ...`).

Write long packets in several appends if needed, but each file must end up complete. When done, reply with one line
per packet: `packet N: <lines> words, <unsure> unsure`.
