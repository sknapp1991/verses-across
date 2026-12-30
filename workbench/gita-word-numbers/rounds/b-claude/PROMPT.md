# Pass B: tag every word of Bhagavad Gita chapter 2 (blind pass)

You are one of two independent taggers. You work from the Sanskrit only. Do not look up, open or fetch any other
tagged or lemmatised edition of the Gita (no Digital Corpus of Sanskrit, no samskritam, no Gita word-by-word sites,
no web at all), and do not read anything else in this repository's `workbench/gita-word-numbers/` folder or
`data/raw/`. Use your own knowledge of Sanskrit.

## Input

`workbench/gita-word-numbers/rounds/b-claude/packet.txt`: for each verse, the Devanagari, a mechanical IAST
transliteration and Besant's English (for sense only), then one line per surface word: `verse:index`, the word in
Devanagari, its IAST.

## The task

For every surface word, undo the sandhi and cut compounds into their members, and give the **dictionary form
(lemma)** of each member, in reading order. Follow `workbench/gita-word-numbers/FORMAT.md`, section "Lemma rules",
exactly. In short:
- nouns and adjectives under their stem (bhagavant, mahat, ātman, karman), not the nominative;
- pronouns under the stems mad, tvad, asmad, yuṣmad, tad, etad, idam, adas, yad, kim, sarva;
- every verb form under its root with its preverbs joined: samupasthā, āviś, pratiyudh; past participles used as
  adjectives still under their root (pūrṇa -> pṛ);
- the negative prefix a-/an- is its own member, lemma "a";
- indeclinables as themselves (ca, eva, hi, na, api, iti, tu, iva, vā);
- IAST, lower case, no accents.

Example: `1:4  कृपयाऽऽविष्टमश्रुपूर्णाकुलेक्षणम्` -> `kṛpā|āviś|aśru|pṛ|ākula|īkṣaṇa`.

## Output

Write `workbench/gita-word-numbers/rounds/b-claude/tags.tsv`, UTF-8, tab-separated, with this header line:

```
at	word	components	note
```

One line per surface word of the packet, in the packet's order, every word included (680 lines after the header).
`word` is copied exactly from the packet. `components` are the lemmas joined by `|`. `note` is empty, or a few words
when you are unsure or the text looks misprinted (say what you think it should be). Work verse by verse; write the
file in a few appends if that is easier, but end with all lines present. Last line of the file: `#DONE <number of
word lines>`.

When done, reply with only: the number of lines written, and how many words you marked unsure.
