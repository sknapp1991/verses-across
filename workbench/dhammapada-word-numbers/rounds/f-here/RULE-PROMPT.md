# Per-place meanings ("here"): rule

Another helper proposed a **here** meaning for each place in your packet: what one word means in one verse of the
Dhammapada's Pali. You proposed none of them. Rule each.

Read `workbench/dhammapada-word-numbers/FORMAT.md`, section "Meanings", and the proposal rules in
`workbench/dhammapada-word-numbers/rounds/f-here/PROMPT.md`. Inputs: `packet-<N>.txt` (the places, with their verses
and the word's short meaning) and `proposals-<N>.tsv`. Work from the Pali and your own knowledge; no browsing, no
dictionaries, no translations.

For each place: keep the proposal if it is a real sense of the word AND right for this verse (a pronoun: right case and
number here); else write the right one.

Output: `workbench/dhammapada-word-numbers/rounds/f-here/here-ruled-<N>.tsv`, UTF-8, tab-separated, header
`at	k	lemma	pos	here	ruling	reason` (`ruling` = keep or fix; reason required for fix), one line per place,
every place of the packet once. Reply with only `#DONE places=<n> keep=<n> fix=<n>`.
