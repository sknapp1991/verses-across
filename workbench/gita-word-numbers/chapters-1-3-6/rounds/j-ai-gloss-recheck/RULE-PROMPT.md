# Round j, step 2: rule on the readers' changes

Readers re-checked the AI-written short meanings of the Bhagavad Gita word numbers, chapters 1 and 3-6, against the
1899 Monier-Williams page scan (`read-<N>.tsv` in `workbench/gita-word-numbers/chapters-1-3-6/rounds/j-ai-gloss-recheck/`;
their instructions: `PROMPT.md` there). You are the ruler; you made none of this and did not read the scans.

## Read

- Every `read-<N>.tsv` and `batch-<N>.tsv` file there (the meanings as they were).
- The verses: `data/texts/gita/sanskrit/gita/<ch>.json` and Besant's English `data/texts/gita/besant/gita/<ch>.json`.

No web, no other files.

## Rule every row whose result is `fix` or `no-entry`

- `yes`: the new short meaning is supported by the MW words the reader quoted (for `no-entry`: by the justification)
  AND is the sense the Gita uses at the entry's places AND is short and plain.
- `fix`: right idea, but give better wording (still within the quoted MW words or the justification).
- `no`: keep the old meaning (say why).
Also scan the `ok` rows: if the reader's quoted MW words plainly do not support the meaning, or the sense is plainly
not the Gita's, add a line `fix` with your meaning, quoting the reader's MW words. If a reader's citation looks
unreliable (no page, odd page, quoted words that cannot be a dictionary's), say so in the reason.

## Output

`workbench/gita-word-numbers/chapters-1-3-6/rounds/j-ai-gloss-recheck/rulings.tsv`, UTF-8, tab-separated, header:

```
id	decision	gloss	reason
```

`gloss` = the meaning to use (the reader's for yes, yours for fix; empty for no). Last line
`#DONE yes=<n> fix=<n> no=<n>`. Reply with only that line.
