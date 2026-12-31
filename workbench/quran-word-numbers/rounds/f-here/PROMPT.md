# Per-place meanings: the one sense that fits this verse

Some lemmas' short meanings hold several senses separated by `; ` (وَ "and; by (in oaths)", هُوَ "he; him; his;
it"). At every place of such a lemma, the card will show "here: ..." first. You propose that here meaning.

## Rules

- The here meaning is **one sense of the lemma's meaning that fits this place**, copied from it, or, if none fits
  exactly, a short plain sense (1-5 words) written for this place. Never a different word's meaning.
- Plain sense only: no interpretation, no commentary, no school's reading. Keep the key terms of FORMAT.md
  ("Meanings"): Allah, Lord, god, ... Pronouns lowercase, also where God may be meant ("he", "his", "you").
- For pronouns, give the English form that fits here ("him", "its", "them", "her", "it"); for particles their use
  here ("and", "by (oath)", "so", "then").
- Read the Arabic first. Pickthall's English (1930, public domain) is beside each verse for the verse's sense only;
  never copy his interpretation into a meaning.
- No browsing. Never use or recall the Quranic Arabic Corpus, Tarteel QUL, any word-by-word Quran or any modern
  copyrighted translation. Don't read other folders under `workbench/quran-word-numbers/rounds/`.

## Input

`packet-N.txt` in this folder: each verse (`## surah:verse  Arabic`, then Pickthall), then
`place<TAB>component index<TAB>word<TAB>lemma~root~pos<TAB>the lemma's meaning`.

## Output

`proposals-N.tsv` in this folder (one per packet you were given), UTF-8, tab-separated, header
`at	k	lemma	pos	here	note`, one line per line of the packet: `at`, `k` copied; `lemma` and `pos` copied from
the packet's `lemma~root~pos`; `here` your meaning; `note` empty unless you wrote your own sense (then say why).

Reply with one line per packet: `packet N: <n> places, <n> own`.
