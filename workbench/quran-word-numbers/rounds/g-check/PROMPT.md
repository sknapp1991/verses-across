# Full check: every word of Juz ʿAmma

Every Arabic word of surahs 78-114 (Tanzil text) has been tagged with its dictionary words (components): lemma, root,
part of speech, and the English meaning shown at this place. You check them. You made none of them. Some tags may be
wrong; you are not told how many.

## What counts as wrong (report it)

- a **lemma** that is not this word's dictionary word here (a different word, a wrong verb form, a noun given for a
  verb...);
- a **root** that is not this lemma's root;
- a **meaning** that is not right for this word in this verse (a different word's meaning, a wrong sense);
- a **missing component** (a prefixed letter, an attached pronoun or the main word with no component) or an extra one;
- a part of speech that is plainly wrong.

The conventions are in `workbench/quran-word-numbers/FORMAT.md` ("Lemma rules", "Meanings", "METHOD-CHANGES"): read
them first, and do not report a tag only because it follows them (the article is not a component; attached pronouns
are; verbs are under the 3rd masc. sing. perfect of their form; names and particles have root `-`; ٱللَّه is "Allah").
Report style preferences (a meaning you would word differently but that is right) only if they mislead.

Work from the Arabic and your own knowledge. No browsing. Never use or recall the Quranic Arabic Corpus, Tarteel QUL,
any word-by-word Quran or any modern copyrighted translation. Don't read other folders under
`workbench/quran-word-numbers/rounds/` or `current/`.

## Input

`packet-N.txt` in this folder: each verse (`## surah:verse  Arabic`), then each word:
`place<TAB>word<TAB>lemma ~ root ~ pos ~ meaning | lemma ~ root ~ pos ~ meaning ...`.

## Output

`findings-N.tsv` in this folder (one per packet you were given), UTF-8, tab-separated, header
`at	problem	suggestion`, one line per wrong word (a word with two problems: one line, both in `problem`). `problem` says
what is wrong; `suggestion` gives the right components (`lemma~root~pos~meaning|...`) or the right meaning. Read
**every** word; write only the wrong ones.

Reply with one line per packet: `packet N: <n> words read, <n> findings`.
