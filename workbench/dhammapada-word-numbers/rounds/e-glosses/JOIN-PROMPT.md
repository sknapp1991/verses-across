# Look-alike lemmas: one word written two ways, or two words?

`workbench/dhammapada-word-numbers/rounds/e-glosses/lookalikes.txt` lists groups of lemmas from the Dhammapada's Pali
tags that have the same letters once diacritics and doubled letters are set aside (`lemma~pos (count; one place word)`).
Some are one dictionary word written two ways or with two parts of speech by mistake (`mano~N` / `mana~N`; `attan~N` /
`atta~N`; a pronoun tagged `PRON` here and `N` there is not a problem, the script already merges N/P/PRON spellings
that are identical); some are really different words (`kāma` desire / `kama` step; `pada` / `pāda`).

Read `workbench/dhammapada-word-numbers/FORMAT.md` ("Lemma rules"). Work from your own knowledge of Pali; no browsing,
no dictionaries, no translations.

For each group, decide. Where two (or more) entries are **the same dictionary word**, join them into the spelling and
part of speech FORMAT.md asks for. Where they are different words, leave them.

Output: `workbench/dhammapada-word-numbers/rounds/e-glosses/joins.tsv`, UTF-8, tab-separated, header
`from	to	reason`, one line per entry to be joined INTO another (`from` = `lemma~pos` exactly as listed, `to` =
`lemma~pos`, the kept one; never a chain), and `workbench/dhammapada-word-numbers/rounds/e-glosses/joins-kept.tsv`,
header `group	reason`, one line per group left apart (group = its entries joined by ` / `). Reply with only
`#DONE groups=<n> joins=<n> kept=<n>`.
