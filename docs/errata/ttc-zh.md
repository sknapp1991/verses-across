# Errata: Tao Te Ching, Chinese text (catalog ttc-zh, Project Gutenberg #24039)

Found on 2026-12-31 while numbering the characters (workbench/ttc-word-numbers/, step 0: our text against Wang Bi's text
on Wikisource, `step0/differences.tsv`). **Our text is not changed**: the character numbers are made for the text as it
is. Nothing here has been sent to anyone (see README.md); a report to Project Gutenberg follows `gutenberg.md`'s "How to
report", and only with the owner's yes.

Project Gutenberg does not say which edition #24039 was typed from. It agrees with Wang Bi's text on Wikisource at 5,254
of its 5,304 characters (99.1%). Most of the 38 differences are known variant readings between editions (緜/綿, 遂/成,
王/全, 足/可, 名/明 ...), which are not errors and are not listed below.

## Our own import

| Location | We have | Should be | Note | Sure |
|---|---|---|---|---|
| Chapter 37, at the end | `...天下將自定。老子下篇德經（三十八章~八十一章）` | `...天下將自定。` | The heading of the book's second part ("Laozi, lower part: the Book of De, chapters 38-81"), printed on its own lines in Gutenberg's file, was joined to chapter 37 by `scripts/import-world.ts`. Not Laozi's words; the character numbers skip it. Fix in the importer, then re-run `scripts/ttc-words/run.mts build` (the text hash in the workbench changes, so the record must be redone). | High |

## Project Gutenberg #24039 (possible typing errors)

| Location | Upstream has | Should be | Note | Sure |
|---|---|---|---|---|
| Chapter 30 | `其事好遠` | `其事好還` | "Such deeds tend to recoil" (Legge: "A man's deeds are wont to bring their own return"); 還 in Wang Bi, Heshang Gong and the silk texts as commonly cited; 遠 and 還 look alike. | Medium (guess: no printed edition checked) |

Not errors, noted for the record:
- Chapter 29: `（不可執也。）` stands in round brackets, an editor's insertion (it is not in Wang Bi's text here). Numbered as it stands.
- Chapter 31: `夫〔佳〕兵者`, the editor's bracket around 佳, a much-discussed character. Numbered as it stands.
