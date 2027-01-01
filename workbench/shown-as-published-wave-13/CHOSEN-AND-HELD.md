# Wave 13: chosen, held, and where everything is

Done 2026-12-31 by a helper that owned the shared files for this wave (no other helper was touching them), so the
entries, maps and docs were written straight into the repo (no shadow root, unlike wave 12's phase A). Tools (the wave
12 screen, packet, map and catalog scripts, adapted; plus endings.py, parens.py, digits.py, vgrep.py) ran from the
helper's scratchpad; their outputs are kept here.

## Chosen (15)

| # | catalog id | eBible id | language | licence | why / note |
|---|---|---|---|---|---|
| 1 | mcr-wbt | mcr | Menya (PNG) | CC BY-NC-ND 4.0 | wave 12 clean list; 15 joins over variant verses, all one verse's words (Acts 24:6-8: 24:6 + end of 24:8); Rev 12:17-18 one verse (label "17–18"); no translator named, holder credited |
| 2 | miz-wbt | mizNT | Coatzospan Mixtec | CC BY-NC-ND 4.0 | wave 12 clean list; possible closing lines in 16 books; 1 Thess 3:6 words twice running; ꞌ and ʼ both used |
| 3 | nsn-wbt | nsn | Nehan (PNG) | CC BY-NC-ND 4.0 | held in wave 12 for "(-)", taken with a note (wave 10 precedent); "(-)" for Luke 17:36, John 5:4, Acts 28:29 and 1 Cor 9:14 (a kept verse: fault); 6 one-verse joins; 2 Cor 13:13 = 13:13-14 |
| 4 | nwi-wbt | nwi | Southwest Tanna (Vanuatu) | CC BY-NC-ND 4.0 | wave 12 clean list; square brackets in 55 verses; Acts 15:34-35 = 15:35 only; Matt 17:20-21 both |
| 5 | otm-wbt | otmNT | Eastern Highland Otomi | CC BY-NC-ND 4.0 | wave 12 clean list; possible closing lines in 24 books (also at Matt 6:13); "0ją" slip in Luke 2:21 |
| 6 | otn-wbt | otnNT | Tenango Otomi | CC BY-NC-ND 4.0 | wave 12 clean list; cleanest; "Da̱ ngu̱t'a̱tho." is its Amen |
| 7 | pad-wbt | padNT | Paumarí (Brazil) | CC BY-NC-ND 4.0 | wave 12 clean list; closing lines naming the writer in 21 books, 3 more may be |
| 8 | pio-wbt | pioNT | Piapoco (Colombia) | CC BY-NC-ND 4.0 | wave 12 clean list; ZWJ after speech dash in 1,400 verses; 3 John 13-14 + row 15; Mark 7:15-16 one verse |
| 9 | poi-wbt | poiNT | Highland Popoluca | CC BY-NC-ND 4.0 | wave 12 clean list; "Jemum cuyaj." closing line in every book |
| 10 | ppo-wbt | ppo | Folopa (PNG) | CC BY-ND 4.0 (`nd`) | wave 12 clean list; none of the 16 variant verses numbered (shown missing); 3 John as KJV; no translator named; native "Falopa" |
| 11 | ncl-wbt | nclNT | Michoacán Nahuatl | CC BY-NC-ND 4.0 | missed by every earlier screen (sorts before nii); glosses in parentheses in 531 verses; 2 small-letter slips |
| 12 | poe-wbt | poeNT | San Juan Atzingo Popoloca | CC BY-NC-ND 4.0 | screened in wave 12, never named; "Ó tjen." closing lines in 21 books; stray "12"/"18" opening John 1:1 / Rev 1:1; Heb 1:5 slip; U+FEFF dropped by import |
| 13 | qul-wbt | qulNT | North Bolivian Quechua | CC BY-NC-ND 4.0 | new screen; clean |
| 14 | qxh-wbt | qxhNT | Panao Huánuco Quechua | CC BY-NC-ND 4.0 | new screen; "Chayllana." closing lines (16); round brackets around variant readings (Fore precedent); Luke 17:36 = disciples' question; 7 one-verse joins; "(20)" for twelve in Matt 26:53 |
| 15 | sab-wbt | sabNT | Buglere (Panama) | CC BY-NC-ND 4.0 | new screen; closing lines in 21 letters; Rev 12:18 + its 13:1-2 one cell (label) |

Order: wave 12's nine clean-at-screen texts (id order as listed there), Nehan (wave 12 held it only for "(-)"), then
the new screen in id order with no flag or only flags that proved on reading to be the text's own: nclNT, poeNT, qulNT,
[qwhNT held], qxhNT, [rkbNT held, ruf not read far enough], sabNT. Next in line: seyNT (Secoya; clean at the screen).

## Checks run (exact outputs in checks/)
- check-ebible-import, each of the 15: "all checks passed"; 27/27 books identical to the USFM; 200/200 spot checks;
  moved/joined/labelled cells 1,568/1,568 (mcr 279, miz 3, nsn 65, nwi 85, otm 75, otn 16, pad 163, pio 81, poi 3,
  ppo 237, ncl 23, poe 4, qul 3, qxh 150, sab 381); leftover scan: figures only (nsn 1, ppo 1, poe 1, qxh 101, sab 2).
- check-ebible-import over every shown-as-published text (190): 190/190 "all checks passed", 200/200 spot checks in
  each, 19,623/19,623 moved/joined/labelled cells (checks/all-shown-as-published.txt).
- check-verse-repeats on the 15: 0 runs; 35 single repeats read (parallels, quotations, retellings) and allowed in
  data/verse-repeats-allow.json; after that, exit 0.
- KJV grid: every KJV verse has a cell in 14 of 15; ppo lacks the 16 variant verses (not numbered in its text).
- Longest verses against the KJV: fuller renderings of their own verse (Matt 23:24, Gal 5:9, 1 Cor 3:6 and the like).
- test-verse-cuts 371 passed; test-reuse 16,171 passed; test-languages-pages 77 passed; validate-data OK;
  build-language-scopes --check current; tsc --noEmit exit 0 (filtered output empty).

## Held (with reasons; wording in docs/errata/ebible.md, "Shown as published, wave 13")
- qwhNT (Huaylas Ancash Quechua): corner brackets ˻ ˼ in 86 verses, across verses (Mark 16:9-20, John 5:3-4,
  7:53-8:11) and around ordinary words (all of 2 Cor 13:14; "˻riquecurqä˼" in Rev 12:18); no note. Bible League line.
- rkbNT (Rikbaktsa): words under a heading ("Deus pahasapywyky.") after the last verse of Col, 1 Tim, Titus, 1 Pet.
- Square brackets across verses, by count (not read): ptp, quhNT, qvhNT, qvmNT, qvnNT, sgb, sgz, sim (sim also "�").
- Plain-text file differs from the USFM: qufNT, qupNT, qvcNT, qvwNT, qvzNT, qxoNT (2 Cor `\id` "1st draft"), roo, sbe.
- Not read far enough: ruf (11 small letters after a full stop; holder "PBT_TWFTW").
- Clean at the screen for a later wave: seyNT.
- Passed over for licence terms: alqALGNT, micMIQNT.

## Files in this folder
- CHOSEN-AND-HELD.md (this file); per-text-notes.md: the reading notes
- maps/<id>.json: copies of data/versification/<id>.json as written
- drafts/notes.json (per-text part of each licenseNote), drafts/catalog-entries.json (the 15 entries as inserted),
  drafts/errata-wave-13.md (the errata section as first drafted; the docs copy is the one that counts)
- copr/: each copyright page (web and zip copies, text, parsed fields in pages.json) for the 18 read
- screen/: the screen's per-text reports (35 texts), the copr.htm from each download, summary.tsv
- read/: reading packets (2 Cor 13, 3 John, Rev 12-13, variant verses, book endings, joins) for 18 texts
- checks/: check-ebible-import output per text, all-shown-as-published.txt, repeats.txt (before the allow lines)
- tools/: the scripts used (screen, packets, maps, catalog, endings, parens, digits, vgrep), for the next wave
- src/translations.csv: eBible.org's list as fetched 2026-12-31 (wave 12's copy)
