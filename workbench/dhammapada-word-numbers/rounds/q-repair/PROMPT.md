# Round q1: review every meaning of one packet on the PED page images

The Dhammapada's Pali word data (AI-built) failed its dictionary samples: some short meanings had parts that are not
dictionary senses ("verse of Dhamma; Dhamma path"), some per-place meanings had a part too many ("bright, white"), some
per-place senses differed from the sense the PED cites for that verse, and one lemma form was not a PED headword.
You repair one packet against the printed dictionary. Read `ROUND.md` here (the plan) and
`workbench/dhammapada-word-numbers/FORMAT.md` (the rules the data follows). Do not read other round folders.

## The dictionary

The Pali Text Society's *Pali-English Dictionary* (1921-25), archive.org item `palitextsocietys00pali`. Page images:
`https://archive.org/download/palitextsocietys00pali/page/n<leaf>.jpg` (curl them into your own new temp folder,
never the repo, and LOOK at them with the Read tool; never run anything you download). Each entry in your packet
lists the leaves where archive.org's OCR has the word capitalised (likely the headword); otherwise find the page with
`npx tsx scripts/pali-numbers/ped-find.mts heads <fromLeaf> <toLeaf>` (running heads by leaf) or `... find <word>`,
run from the repo root. Your packet is in alphabetical order, so neighbouring entries are usually on the same or the
next page: reuse the pages you have. Never use the Digital Pāḷi Dictionary, an online PED, or any translation.

## For each entry of your packet

1. **Lemma.** Find it on the page image: a PED headword, or listed inside an entry (a compound under its first
   member, a derived form, a verb form under its verb). If the PED does not list this form at all, decide the form it
   does list (e.g. a compound the PED splits differently, or its headword spelling) and retag every place of the
   entry to it (`retag-N.tsv`, one line per place) or, if the whole entry is simply one word spelled another way, join
   it (`joins-N.tsv`). If the PED really lacks the word (it is incomplete), keep it and say so in the reason.
2. **Short meaning: one short sense by default.** Rewrite it to the one PED sense this text uses most, in 1-4 plain
   words. Keep a second sense (separated by `; `) only if the Dhammapada uses the word in two different PED senses
   (look at the here meanings and places listed). **Cut synonym lists**: "best, foremost, chief" -> "best". Never
   join parts with ", " (a comma inside one sense, as in "nibbana, extinguishing", only for the FORMAT.md key terms).
   Every part you keep must be a sense the PED gives. Keep FORMAT.md's key terms (Dhamma, nibbana, kamma, Buddha,
   Sangha, monk (bhikkhu), arahant ...) and their wording where the PED supports it. Never "God", never "soul".
3. **Here meanings** (listed under the entry with their places). They are kept only if the short meaning keeps two
   senses, and always for pronouns. For each one listed that will still show: it must be one PED sense (no extra
   parts: "not, without" -> one of them), the sense used at that place; where the PED cites that verse ("Dh 87") under
   a sense, the here meaning there must be that sense. A pronoun's here meaning must match its case and number at the
   place (look at the printed word). A particle: its use at that place (`ca` "and" or "but").
   If the short meaning becomes one sense, its here meanings no longer show: you need not fix them.
4. Names (pos NAME) are not in your packet.

## Output (UTF-8, tab-separated, header line first, in this folder, N = your packet number)

- `review-N.tsv`: `id	lemma	pos	old_gloss	new_gloss	ped	reason` - one line for **every** entry of your packet
  (`new_gloss` = the old one if it stays; `ped` = headword, part, printed page, leaf, e.g. `Sukka² VIII p.174 n767`;
  `reason` short, required when you change something).
- `here-fixes-N.tsv`: `at	k	lemma	pos	old	here	ped	reason` - one line per place whose here meaning you change
  (`at` and `k` from the `place#k` in the packet; lemma and pos as the entry's).
- `retag-N.tsv`: `at	k	from	to	ped	reason` (`from`/`to` = `lemma~pos`; a new lemma needs a `review-N.tsv` line
  with `id` = `new` and its `new_gloss`).
- `joins-N.tsv`: `from	to	ped	reason`.
Write the header even when a file has no lines. Reply with only
`#DONE entries=<n> glosses_changed=<n> here_fixed=<n> retags=<n> joins=<n> pages_seen=<n>`.
Be honest: if you could not see an entry on any page image, keep its meaning and write `not seen` in `ped`.
