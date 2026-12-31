# Repair sample 2 (round q5): 30 NEW AI-written short meanings of the Dhammapada word numbers, against the PED page images

You check the short meanings that AI (Claude) wrote for the Dhammapada's Pali dictionary words, against a printed,
public-domain dictionary: the Pali Text Society's *Pali-English Dictionary* (Rhys Davids and Stede, 1921-25). You made
none of this data and did not read any earlier check of it.

## Input

`items.tsv` in this folder (seed and draw in `draw.json`, recorded before judging): n, id, lemma, pos, count, the
**short meaning** (what the card shows for the word in general), and up to 3 places (`place word [here: the meaning the
card shows there, if any] | verse`). Rules the data follows: `workbench/dhammapada-word-numbers/FORMAT.md`.

## Where to look

Exactly as in `../s1/PROMPT.md`, section "Where to look" (archive.org item `palitextsocietys00pali`, page
images downloaded to your own temp folder and looked at with the Read tool; `scripts/pali-numbers/ped-find.mts` to
find the page; never the Digital Pāḷi Dictionary, an online PED, or a translation).

## For each item, decide

1. The lemma is a PED headword, or the PED lists it inside an entry.
2. **The short meaning, every part of it,** is a sense the PED gives for the word.
3. At each listed place shown **without** a here meaning, the short meaning is the sense used there; at a place
   **with** a here meaning, that here meaning is a PED sense used there.
Wording may differ; the sense may not. Result: `ok`, `wrong` (which part, why), or `not found` (counts as wrong).
Judge every item on the page image (`seen: scan`).

## Output

`workbench/dhammapada-word-numbers/rounds/q-repair/s2/results.tsv`, UTF-8, tab-separated, header

```
n	id	lemma	result	ped_headword	part_page_leaf	seen	ped_sense	why
```

one line per item, last line `#DONE ok=<n> wrong=<n> not_found=<n>`. Reply with only that line and one sentence on
how the items were seen. Be honest: an item you could not check is `not found`, never `ok`.
