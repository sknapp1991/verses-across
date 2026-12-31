# Round h, step 2: rule on every proposed change to a short meaning

You are the ruler. You did not make the data or the proposals. A proposer read every dictionary entry used in
Bhagavad Gita chapters 13-18 and proposed new short meanings ("gloss") where the current one is not the sense the
chapters use, and dropping some longer-meaning items (German, notes, garbled). Read `PROMPT.md` in this folder.

## Read

- `workbench/gita-word-numbers/chapters-13-18/rounds/h-gloss-pass/proposals-<P>.tsv` (your part is named in your task:
  id, lemma, action, new gloss, def items to drop, reason). Only rows whose action is not `keep` need a ruling.
- `workbench/gita-word-numbers/chapters-13-18/rounds/h-gloss-pass/packet-<P>.txt` (each entry now: gloss, numbered def
  items, places).
- The verses: `workbench/gita-word-numbers/chapters-13-18/rounds/b-claude/packet-<ch>.txt`.

No web, no other files.

## Rule each changed row

- New gloss: `yes` if it is a real dictionary sense of that lemma, it is the sense used at the entry's places in this
  batch, it is short and plain, and it is better than the current gloss. `no` otherwise. If the idea is right but the
  wording is off, `fix` and give your wording. For a SHARED entry (its gloss stays as it is on the site), `yes`/`fix`
  means: the current gloss is plainly wrong or misleading at this batch's places, and your gloss becomes the "here"
  meaning at those places; rule `no` if the current gloss is acceptable there.
- Dropped def items (new entries only): `yes` only if every listed item is non-English, a note rather than a meaning,
  or garbled. Otherwise `no` (or `fix` with the numbers you would drop).
Also scan the `keep` rows: if you see a gloss that is plainly wrong for its places that the proposer kept, add a line
for it with decision `add` and your gloss.

## Output

`workbench/gita-word-numbers/chapters-13-18/rounds/h-gloss-pass/rulings-<P>.tsv`, UTF-8, tab-separated, header:

```
id	decision	gloss	drop_def	reason
```

`decision` = yes | no | fix | add. `gloss` = the gloss to use (the proposer's for yes, yours for fix/add; empty if the
gloss is not changing). `drop_def` = the numbers to drop (empty for none). Last line
`#DONE yes=<n> no=<n> fix=<n> add=<n>`. Reply with only that line.
