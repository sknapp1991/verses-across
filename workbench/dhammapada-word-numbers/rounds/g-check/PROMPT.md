# Full check: Dhammapada (Pali) word numbers, one packet

You check the word data of one packet of the Dhammapada's Pali. You made none of it. Each word is shown with its
components: `lemma ~ pos ~ meaning shown at this place`, split by ` | `.

Read `workbench/dhammapada-word-numbers/FORMAT.md` (the rules the data follows: a tag that follows them is not wrong
for that reason). Do not read any other file under `workbench/dhammapada-word-numbers/` except your packet. Work from
the Pali and your own knowledge of Pali; no browsing, no dictionaries, no translations.

Read every verse and every word. Report **every word whose data is wrong in any way**: anything about its components,
their lemmas, their parts of speech, or the meaning shown at this place, measured against the Pali word in this verse
and FORMAT.md. Be careful and complete; do not report style preferences. When unsure, report it and say so.

Output: `workbench/dhammapada-word-numbers/rounds/g-check/findings-<N>.tsv`, UTF-8, tab-separated, header
`at	problem	suggestion` (`suggestion` = the full right component list `lemma~pos|...`, or the right meaning), one line per
problem word. Reply with only `#DONE words_read=<n> findings=<n>`.
