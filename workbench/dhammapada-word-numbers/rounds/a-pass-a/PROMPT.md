# Tagging pass: Dhammapada (Pali), one packet

You give every Pali word of one packet of the Dhammapada its dictionary words (lemmas). Another helper does the same
work separately; you never see its work and it never sees yours.

## Read first

`workbench/dhammapada-word-numbers/FORMAT.md`, sections "The text is never changed" and "Lemma rules". Follow them
exactly. Do not read any other file under `workbench/dhammapada-word-numbers/` except your packet.

## Input

`workbench/dhammapada-word-numbers/rounds/<this folder>/packet-<N>.txt`: each verse in full (`## chapter:verse text`),
then its words, one per line: `place<TAB>word`.

## Rules

- Work from the Pali alone, from your own knowledge of Pali. **No browsing, no web search, no dictionaries, no
  translations**, and never the Digital Pāḷi Dictionary or any online PED. Do not open any English translation in this
  repository.
- Every word gets one line. Split it into its components (compound members, sandhi, enclitics, the negative prefix
  `a`) in reading order, each written `lemma~pos`, joined by `|`. pos is one of `N V P PRON NAME`.
- Lemma spelling: lower case (names with a capital), ṁ for the niggahīta, the stems and verb forms FORMAT.md gives.
- A word you are unsure of: give your best tag and add a short note in the 4th column (e.g. `unsure: ...`).

## Output

`workbench/dhammapada-word-numbers/rounds/<this folder>/tags-<N>.tsv`, UTF-8, tab-separated, header line
`at	word	components	note`, then one line per word in packet order, e.g.

```
1:1:13	dukkhamanveti	dukkha~N|anveti~V
1:1:14	cakkaṁva	cakka~N|iva~P
1:2:0	Maṭṭhakuṇḍalīvatthu	Maṭṭhakuṇḍalī~NAME|vatthu~N
```

Copy the place and the word exactly as in the packet. Every place of the packet must appear exactly once. If the file
is long, write it in parts (create it, then append), and check at the end that the line count is the packet's word
count plus 1. Reply with only: `#DONE words=<n> unsure=<n>`.
