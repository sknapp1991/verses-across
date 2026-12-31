# Per-place meanings ("here"): propose

Each line of your packet is one place in the Dhammapada's Pali where a word's short meaning has several senses (split
by `; ` or `, `), or the word is a pronoun. You propose the **here** meaning: what this word means in this verse.

Read `workbench/dhammapada-word-numbers/FORMAT.md`, section "Meanings". Work from the Pali (the verse is above each
group) and your own knowledge; no browsing, no dictionaries, no translations.

## Rules

- Choose the one sense of the short meaning that fits here, word for word if it fits; or write a short plain sense
  (1-5 words) that is one of the word's dictionary senses and fits this verse. Never a sense the word does not have.
- **Pronouns:** give the form here in English, by its case and number in this verse: `ta` as `naṁ` (accusative) =
  "him" or "it"; `tesaṁ` = "their" or "of them"; `te` = "they" (nominative plural) or "to you" (`tvaṁ`); `me` = "me",
  "to me" or "my"; `yo` = "who" / "he who"; `ye` = "those who". Never "he, she, it" for one place.
- A particle: its use here ("like" for iva; "only" for eva; "if" for ce; "thus (end of quote)" for iti).
- Key terms (FORMAT.md): keep the fixed wording; for `dhamma` pick its sense here ("the Dhamma (teaching)", "things,
  phenomena", "nature, quality", "duty, right conduct").

## Output

`workbench/dhammapada-word-numbers/rounds/f-here/proposals-<N>.tsv`, UTF-8, tab-separated, header
`at	k	lemma	pos	here`, one line per line of the packet (at, k = component index, lemma and pos copied exactly).
Reply with only `#DONE places=<n>`.
