# Round n fixes, step 2: rule on the proposals

Read `PROMPT.md` in this folder (the proposer's task and the strict standard: a pronoun's case or number mismatch is
wrong; loaded words get neutral, Monier-Williams wording). You are the ruler; you made none of this.

Read `proposals-<P>.tsv` and `packet-<P>.tsv` (your part is in your task) and the verses
(`data/texts/gita/sanskrit/gita/<ch>.json`, `data/texts/gita/besant/gita/<ch>.json`). No web, no other files.

For every line: `yes` (right for this form and place, plain, a real sense), or `fix` with your here meaning (or
`none` for a loaded line where the general meaning should show). Check each pronoun's case and number against the
printed word yourself.

**`none` is allowed only if the general meaning is a single sense that fits this place.** If the general meaning has
several parts ("yoga; concentration of thought", "self; soul; mind", "Brahman; the Veda"), removing the here meaning
would show all the parts at this place, which a strict reader counts wrong: then a here meaning is required (`fix`
with a neutral one, often a single part of the general meaning, e.g. "yoga", "self", "Brahman").

Output `workbench/gita-word-numbers/rounds/n-fixes/rulings-<P>.tsv`, UTF-8, tab-separated, header
`at	id	decision	here	reason`. `here` = the here meaning to use: the proposer's for yes on a `here` line; the
current one (from the packet) for yes on a `keep` line; `-` for no here meaning (general meaning shows); yours for
fix. One line per proposal line; last line `#DONE yes=<n> fix=<n>`. Reply with only that line.
