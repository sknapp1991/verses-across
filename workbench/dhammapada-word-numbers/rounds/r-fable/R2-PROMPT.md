# Round r2: the here meaning at every place of every several-sense lemma, on the PED page images

Read `ROUND.md` here, `../q-repair/ROUND.md` (the meaning rules) and `../../FORMAT.md` ("Meanings"). Your packet
(`packet-2N.txt` here) lists each lemma whose short meaning has two or more senses, and **every** place of it: the
printed word, the here meaning shown now (`(none)` = missing), and the verse. Many of these here meanings were written
for an older short meaning and may no longer fit.

For **each place**, decide the here meaning: **one** sense, the one used in this verse, and it must be one of the
senses of the lemma's short meaning as it is now (or, if none of them fits, a PED sense of the word that does; say so).
No extra parts ("bright, white" -> one of them). Where the PED cites this verse ("Dh 87") under a sense, use that sense.
For `ca`: "and" (copulative) or "but" (adversative: contrast, esp. after a negation), as the PED's Ca 2(a)/2(b).
Use the PED page images (archive.org `palitextsocietys00pali`, `https://archive.org/download/palitextsocietys00pali/page/n<leaf>.jpg`,
curl to your own temp folder, look with the Read tool; `npx tsx scripts/pali-numbers/ped-find.mts` from the repo root).
Never the Digital Pāḷi Dictionary, an online PED, or any translation.

Output (UTF-8, tab-separated, header first, in this folder):
- `checked-2N.tsv`: `at	k	lemma	pos	now	verdict	ped` - one line for **every** place of the packet (`verdict` =
  `keep` or `change`; `ped` = the leaf you read the lemma on, and the Dh citation if the PED cites this verse).
- `here-fixes-2N.tsv`: `at	k	lemma	pos	old	here	ped	reason` - one line per place you change or fill.
Reply with only `#DONE places=<n> keep=<n> change=<n> pages_seen=<n>`.
