# Common-word sample (round r, step 4): 30 NEW places from the 100 most frequent lemmas, strict, against the PED page images

You check word data against a printed, public-domain dictionary: the Pali Text Society's *Pali-English Dictionary*
(T. W. Rhys Davids and W. Stede, 1921-25). You made none of this data and did not read any earlier check of it.

## Input

`items.tsv` in this folder (seed and draw in `draw.json`, recorded before judging): n, place (`chapter:verse:word`,
word index from 0), the printed word, which component (index from 0), all its components as the card shows them
(`lemma ~ pos ~ meaning here`), the drawn component's lemma and pos, **the meaning the card shows at this place**
(`meaning_here`), the lemma's **general short meaning** (`short_meaning`; the card shows it under a here meaning), and
the verse. Rules the data follows: `workbench/dhammapada-word-numbers/FORMAT.md` (a tag that follows them is not wrong
for that reason; e.g. the negative prefix is its own component `a`, enclitics are split, in-stems are written -in or -ī).

## Where to look

- The scan: archive.org item `palitextsocietys00pali` (the PED, all eight parts, a 1952 photographic reprint of the
  1921-25 printing). Page images: `https://archive.org/download/palitextsocietys00pali/page/n<leaf>.jpg`. Download
  each page image you need into your own new temp folder (never the repo) and LOOK at it with the Read tool. Never run
  anything you download. Read only; no sign-ins.
- To find the page: `npx tsx scripts/pali-numbers/ped-find.mts find <word>` (leaves where archive.org's OCR has the
  word capitalised, i.e. likely as a headword) and `npx tsx scripts/pali-numbers/ped-find.mts heads <fromLeaf> <toLeaf>`
  (each leaf's printed page and running heads, to find a page by alphabetical order; the Pali order is a ā i ī u ū e o
  k kh g gh ṅ c ch j jh ñ ṭ ṭh ḍ ḍh ṇ t th d dh n p ph b bh m y r l v s h ḷ, and ṁ sorts as m in many entries). Run
  them from the repo root. Parts VII-VIII restart their page numbers in this copy: cite part, printed page and leaf.
- Never use the Digital Pāḷi Dictionary, SuttaCentral's or any other online PED, or any translation.

## For each item, decide (strict, per place)

1. The lemma is a PED headword, or the PED lists it inside an entry (a compound, a derived form, a verb under its root
   or present form). A past participle may be found under its own headword or under its verb.
2. **The meaning the card shows at this place** is a sense the PED gives for that word AND it is the sense used in
   this verse. If it has several parts, every part must hold.
3. Where a here meaning is shown, the general short meaning must also be a PED sense of the word (it need not fit
   this place).
4. **Pronouns:** the here meaning must match the form here in case and number ("him" for naṁ; "their" for tesaṁ;
   "he, she, it" for one place is wrong). For a particle, its use here.
Wording may differ from the PED; the sense may not. The negative prefix `a` and particles: the PED has entries for
`a-`, `na`, `ca`, `iva`, `eva`, `iti`, etc.
Result: `ok`, `wrong` (say which part and why), or `not found` (counts as wrong). Judge every item on the page image
(`seen: scan`); an item you could not see on an image is `not found`.

## Output

`workbench/dhammapada-word-numbers/rounds/r-fable/s3/results.tsv`, UTF-8, tab-separated, header

```
n	at	lemma	result	ped_headword	part_page_leaf	seen	ped_sense	why
```

one line per item (ped_sense: a few words of the PED's sense you relied on, not more), last line
`#DONE ok=<n> wrong=<n> not_found=<n>`. Reply with only that line and one sentence on how the items were seen. Be
honest: an item you could not check is `not found`, never `ok`.
