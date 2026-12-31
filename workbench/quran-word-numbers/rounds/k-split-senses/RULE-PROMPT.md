# Ruling the per-place meanings

Another helper proposed, at each place of a lemma whose short meaning has several senses, the one sense that fits
the verse ("here" meaning). You check every proposal. You proposed none of them.

## Rules

- A here meaning is right when it is the sense of this word that fits this verse, plain and literal, with no
  interpretation or school's reading, and the key terms of `workbench/quran-word-numbers/FORMAT.md` ("Meanings") kept
  (Allah, Lord, god, ...; pronouns lowercase). It should normally be one of the senses in the lemma's meaning; an own
  sense is fine when none fits.
- Read the Arabic. Pickthall is beside each verse for the sense only.
- No browsing; never use the Quranic Arabic Corpus, Tarteel QUL, any word-by-word Quran or modern copyrighted
  translation. Don't read other folders under `workbench/quran-word-numbers/rounds/`.

## Input

`packet-N.txt` (the verses and places) and `proposals-N.tsv` (the proposals) in this folder.

## Output

`here-ruled-N.tsv`, header `at	k	lemma	pos	here	ruling	reason`, one line per proposal: `ruling` = `ok` (here =
the proposal) or `changed` (here = your meaning, with a short reason). Every place must have a here meaning.

Reply with one line per packet: `packet N: <n> ok, <n> changed`.

## Round k notes

- This round covers every place whose lemma's meaning joins senses (`; ` or `, `) and every pronoun
  (`rounds/k-split-senses/ROUND.md`). For a pronoun, the here meaning must give the right person, number, gender and
  role for this place ("him" not "he" for an object; "them two" for a dual; "these" for a plural near demonstrative).
- A here meaning with two senses in it ("no, not") is wrong: it must be the one that fits here.
- Packets `packet-N.txt` and proposals `proposals-N.tsv` are in this folder; write `here-ruled-N.tsv` here.
