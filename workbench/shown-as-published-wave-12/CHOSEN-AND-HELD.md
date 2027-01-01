# Wave 12, phase A: chosen, held, and where everything is

Done 2026-12-31 by a helper. No shared file was edited. New, helper-owned outputs only:
- data/texts/bible/<id>/ for the 15 new ids (imported with the maps below; every check passed);
- data/raw/ (eBible zips cached as usual; data/raw/ebible-survey/spot/<id>.txt spot files);
- this folder.

The importer and check-ebible-import read data/catalog.json and data/versification/ at fixed paths, so they were run
from a shadow root in the helper's scratchpad (copies of the scripts and src/lib/schema.ts, the real catalog plus the 15
draft entries, the draft maps; data/raw, data/texts and node_modules joined to the real folders). Phase B: copy the maps
to data/versification/ and the entries into data/catalog.json, then re-run the importer for each id (the output should
be byte-identical) and check-ebible-import.

## Chosen (15)

| # | catalog id | eBible id | language | licence | why / note |
|---|---|---|---|---|---|
| 1 | mks-wbt | mksNT | Silacayoapan Mixtec | CC BY-NC-ND 4.0 | wave 11 clean list; no joins at all; cleanest of the fifteen |
| 2 | mpm-wbt | mpmNT | Yosondúa Mixtec | CC BY-NC-ND 4.0 | wave 11 clean list; Gospels' closing lines; Mark 7:15-16, John 5:3-4 one verse's words; two possible slips |
| 3 | msb-wbt | msb | Masbatenyo | CC BY-NC-ND 4.0 | wave 11 clean list; Acts 8:37 in round brackets (no note); 3 joins over variant verses; 3 John 14-15, Rev 12:17-18 joined |
| 4 | msk-wbt | msk | Mansaka | CC BY-NC-ND 4.0 | wave 11 clean list; John 7:53 not numbered (its words open 8:1); 3 John 13-14 + row 15 |
| 5 | mto-wbt | mtoNT | Totontepec Mixe | CC BY-NC-ND 4.0 | wave 11 clean list; slips named (lone "j" ending Rom 7:9; 4 small letters after a full stop) |
| 6 | mxp-wbt | mxpNT | Tlahuitoltepec Mixe | CC BY-NC-ND 4.0 | wave 11 clean list; possible closing words in 4 letters |
| 7 | mxq-wbt | mxqNT | Juquila Mixe | CC BY-NC-ND 4.0 | wave 11 clean list; John 5:4 not in the text (missing) |
| 8 | myy-wbt | myy | Macuna | CC BY-NC-ND 4.0 | wave 11 clean list; "Itocõ ña." closing line in every book |
| 9 | ncj-wbt | ncjNT | Northern Puebla Nahuatl | CC BY-NC-ND 4.0 | wave 11 clean list; possible closing line after Luke |
| 10 | ngp-twftw | ngp | Nguu | CC BY-ND 4.0 (`nd`) | wave 11 clean list; slips named (Rom 16:24 comma, Acts 28:31 small letters, Luke 9:30 words twice) |
| 11 | ngu-wbt | nguNT | Guerrero Nahuatl | CC BY-NC-ND 4.0 | wave 11 clean list; typing slips named |
| 12 | not-wbt | notNT | Nomatsiguenga | CC BY-NC-ND 4.0 | new screen, first clean after nii; closing lines + writer's name in every book; Rom 16:24 = Erastus/Quartus; Bible League line |
| 13 | npl-wbt | nplNT | Southeastern Puebla Nahuatl | CC BY-NC-ND 4.0 | new screen; six verses empty (footnotes only), shown missing; figures in parentheses |
| 14 | ntp-wbt | ntpNT | Northern Tepehuan | CC BY-NC-ND 4.0 | new screen; "Mosʌcaasi." closing line in every book; Mark 9:43-48 one verse |
| 15 | nvm-wbt | nvm | Namiae | CC BY-NC-ND 4.0 | new screen; 625 joins; "Fun ijin." closing words; Mark 9:43-44, 9:45-46, Acts 15:33-34 one verse's words; figures in parentheses |

Taken in the order wave 11 used: all of wave 11's eleven (each passed the re-screen and the reading), then the new
screen's texts in id order after nii with no flag, or only flags that proved to be the text's own: nkoNT (held),
notNT (taken), nou (passed over), nplNT (taken: figures only), nrz (held), nsn (held: "(-)"), ntpNT (taken), nvm
(taken: figures only). Next in line if one is dropped: nwi (Southwest Tanna; clean at the screen, parentheses around
four explanations across two verses), then otmNT.

## Checks run (all on the 15, in the shadow root or read-only in the repo)
- check-ebible-import 15/15 "all checks passed": 27/27 books identical to the USFM in each; 200/200 spot checks each;
  moved/joined/labelled cells 1,290/1,290 hold exactly their USFM verses; leftover scan: figures in parentheses only
  (npl 45, nvm 527), none other. Outputs: scratchpad checks/*.txt (summarised here).
- check-verse-repeats (read-only, real repo): 0 runs in all 15; 24 single repeats, all read (parallels, quotations,
  refrains, retellings) -> drafts/other-shared-files.md "allow" block. Without those allow lines the check fails (exit 1)
  until phase B adds them.
- KJV grid: every KJV verse has a cell in 12 of 15; missing cells: msk jhn 7:53, mxq jhn 5:4, npl mat 17:21, 18:11,
  23:14, mrk 9:44, 9:46, 15:28 (all explained in notes).
- The draft catalog entries parse with src/lib/schema.ts (shadow catalog).
- Not run (phase B, needs the shared files): validate-data, test-reuse, test-verse-cuts, test-languages-pages,
  build-language-scopes, tsc, check-ebible-import over every shown-as-published text.

## Held (with reasons)
See drafts/errata-wave-12.md "Held at the screen" for the wording. In short:
- nkoNT (Nkonya): square brackets open in one verse and close in another (Mark 16:9-20, John 7:53-8:11); 51 figures.
- nou (Ewage-Notu): passed over, as Wala: English clock times inside verses ("9 A.M.", "3 P.M."); "(-)" James 4:16;
  Romans 1:32 clause typed twice.
- nrz (Lala): "Ex 12: 46, Num 9: 12," typed into John 19:36; parentheses across verses.
- nsn (Nehan): "(-)" for Luke 17:36, John 5:4, Acts 28:29, 1 Cor 9:14 (could come in with a note, as wave 10 did).
- oboNT (Obo Manobo): `\id` lines call 2 Corinthians and Revelation drafts.
- ons, oodNT, prfNT: `\vp`/`\va` (ons) and words under a heading after Mark 16:20 (the shorter ending).
- nkoNT, ong, pahNT, pirNT, otsNT, priNT: square brackets not closing in the same verse (priNT also 1,975 verses with
  unusual marks).
- Not read far enough: opm, oteNT, otqNT, plsNT, mjcNT (small letters after a full stop), paoNT, plu, pohNT (figures),
  mioNT (35 in-verse repeats).
- Clean at the screen for a later wave: nwi, otmNT, otnNT, padNT, poiNT, ppo (CC BY-ND by eBible's list), pioNT, mizNT,
  mcr.
- Options, not imported (Mark 16 left out, wave 5 rule): abx (Inabaknon), jvnNT (Caribbean Javanese).

A finding on the candidate list: mcr, mioNT, mizNT and mjcNT sort between kwi and nii but were in no earlier screen
(wave 11's 90 skipped them, reason unknown; all four are the only text in their language in today's list). They were
screened here: mcr and mizNT clean-ish (parentheses across verses), mioNT and mjcNT to read further.

## Files in this folder
- CHOSEN-AND-HELD.md (this file)
- per-text-notes.md: per-text reading notes (2 Cor 13, 3 John, Rev 12-13, variant verses, closing lines, slips)
- maps/<id>.json: DRAFT data/versification/<id>.json for the 15 (used for the import)
- drafts/catalog-entries.json: DRAFT catalog entries (full licenseNote and attribution)
- drafts/notes.json: the per-text part of each licenseNote (input to the generator)
- drafts/errata-wave-12.md: DRAFT docs/errata/ebible.md section
- drafts/shown-as-published-wave-12.md: DRAFT docs/shown-as-published.md paragraph
- drafts/LICENSES-wave-12.md: DRAFT LICENSES.md rows and paragraph
- drafts/other-shared-files.md: DRAFT lines for languages.ts, language-scopes.json, reuse-errata.json,
  test-reuse.mts (DENIED), globals.css, verse-repeats-allow.json, underserved-languages-survey.md
- copr/: each copyright page (web and zip copies, text, parsed fields in pages.json)
- screen/: the screen's per-text reports (47 texts) and summary.tsv
- read/: reading packets (2 Cor 13, 3 John, Rev 12-13, variant verses, book endings, joins)
- src/translations.csv: eBible.org's list as fetched 2026-12-31
