# Wave 14: chosen, held, and where everything is

Done 2026-12-31 by a helper that owned the shared files for this wave (no other helper was touching them), so the
entries, maps and docs were written straight into the repo. Tools: wave 13's scripts, copied into tools/ and adapted
(screen.py now also counts invisible characters and the replacement character; coprparse.py reads "Copyright ©" in any
case; mkmaps.py and mkcat.py carry this wave's ids), plus new ones: brief.sh and dump.sh (reading views of the packets
and scans), grid.py (KJV verses with no cell), renote.py (rewrites this wave's licenseNotes from drafts/notes.json).

## Chosen (15)

| # | catalog id | eBible id | language | licence | why / note |
|---|---|---|---|---|---|
| 1 | sey-wbt | seyNT | Secoya (Ecuador) | CC BY-NC-ND 4.0 | wave 13 clean list; "Ca tëjihuë." closing line in 4 books (Matthew's "Deꞌoji." may be); Rev 12:17-18 one verse, 12:17's words only; stray "2" ending Mark 9:19 |
| 2 | snn-wbt | snnNT | Siona (Colombia) | CC BY-NC-ND 4.0 | Acts 15:34-35 = 15:35; Rev 12:17-18 one verse, both; stray "12" in Acts 15:11; Matt 1:13 sentence twice |
| 3 | sri-wbt | sri | Siriano (Colombia) | CC BY-NC-ND 4.0 | "Iropãta ããrã." closing lines in 24 books (21 with the writer's name) + "Lucas" after Luke |
| 4 | srn-wbt | srnNT | Sranan (Suriname) | CC BY-NC-ND 4.0 | 2 Cor 13:12 = kiss + saints, 13:13-14 = grace (Daga precedent); 31 figures read against words, all agree |
| 5 | stp-wbt | stpNT | Southeastern Tepehuan (Mexico) | CC BY-NC-ND 4.0 | figures "(430)" Acts 13:20 and "(700)" Rom 11:4 disagree with their words (by pattern) and the KJV; 1 John closing words may be |
| 6 | taj-wbt | taj | Eastern Tamang (Nepal) | CC BY-NC-ND 4.0 | Devanagari (font + no letter spacing in CSS); ZWJ in 7,873 verses; 2 Cor 13:13-14 one verse; 1 Cor 12:31b under a heading, shown in 12:31; holder Eastern Tamang Language Team |
| 7 | tav-wbt | tav | Tatuyo (Colombia) | CC BY-NC-ND 4.0 | "To cõona ã." closing lines in 26 books; Mark 9:45-48 one verse; Rev 12:17-18 one verse, 12:17's words only |
| 8 | tca-wbt | tcaNT | Ticuna | CC BY-NC-ND 4.0 | "Rü nuãma pexna, Pauru" closing lines in 21 books; square brackets (explanations) in 12 verses; Mark 9:43-44, 9:45-46 one verse's words |
| 9 | tee-wbt | teeNT | Huehuetla Tepehua (Mexico) | CC BY-NC-ND 4.0 | "Ca va yuchach." after 2 and 3 John; otherwise clean |
| 10 | tim-wbt | tim | Timbe (PNG) | CC BY-NC-ND 4.0 | Matt 17:20-21 = 17:20; Rev 12:17-18 both; "Bâin."/"Areâk." may be closing words; translator "Wycliffe Bible Translators" (no Inc.) |
| 11 | tiy-wbt | tiy | Tiruray (Philippines) | CC BY-NC-ND 4.0 | writer's name alone after 17 books; John 7:53 not numbered (missing); 2 Cor ends at 13:13 (Ogea precedent); Mark 9:46 = end of 9:45; John 19:17 words twice |
| 12 | tku-wbt | tkuNT | Upper Necaxa Totonac (Mexico) | CC BY-NC-ND 4.0 | clean |
| 13 | toj-wbt | tojNT | Tojolabal (Mexico) | CC BY-NC-ND 4.0 | "Ti ch'aca." closing line in every book; "Spetzani1" Acts 13:41; 2 Cor 10:15 words twice |
| 14 | too-wbt | tooNT | Xicotepec de Juárez Totonac (Mexico) | CC BY-NC-ND 4.0 | clean |
| 15 | top-wbt | topNT | Papantla Totonac (Mexico) | CC BY-NC-ND 4.0 | Mark 9:44, 9:46, 9:48 short phrases about the fire, none naming the worm (may be its own rendering); Matt 19:19 words twice |

Order: Secoya (wave 13's clean list), then the new screen in id order with no flag or only flags that proved on
reading to be the text's own: snnNT, sri, srnNT, [srqNT held], [ssg held], stpNT, taj, tav, tcaNT, teeNT, tim, tiy, tkuNT,
[tnaNT held], [tnk held], tojNT, tooNT, topNT ([sll held] comes before snnNT). Next in line: tue (clean at the screen).

## Checks run (exact outputs in checks/)
- check-ebible-import, each of the 15: "all checks passed"; 27/27 books identical to the USFM; 200/200 spot checks;
  moved/joined/labelled cells 1,120/1,120 (sey 39, snn 56, sri 119, srn 21, stp 36, taj 39, tav 261, tca 205, tee 10,
  tim 135, tiy 50, tku 4, toj 80, too 4, top 61); leftover scan: figures only (srn 25, stp 11, taj 1, tca 2).
- check-ebible-import over every shown-as-published text (205): 205/205 "all checks passed", 200/200 spot checks in
  each, 20,743/20,743 moved/joined/labelled cells (checks/all-shown-as-published.txt).
- check-verse-repeats on the 15: 0 runs; 61 single repeats read (parallels, quotations, refrains, retellings) and
  allowed in data/verse-repeats-allow.json; after that, exit 0 (checks/repeats.txt before, repeats-after.txt after).
- KJV grid (tools/grid.py, checks/kjv-grid.txt): every KJV verse has a cell in 14 of 15; tiy lacks John 7:53.
- Longest verses against the KJV (checks/longest.txt): fuller renderings of their own verse, or joined verses (tim Luke
  3:23-38, tav 1 Pet 2:4-8).
- test-reuse 16,291 passed, 0 failed; validate-data OK; test-verse-cuts 371 passed; test-languages-pages 77 passed;
  build-language-scopes --check current; tsc --noEmit exit 0, filtered output empty (checks/tsc-*.txt).

## Held (with reasons; wording in docs/errata/ebible.md, "Shown as published, wave 14")
- After reading: sll (verse numbers out of step with their words at the ends of Matt 21, John 7, Acts 16, Rom 7, not
  marked; round brackets across verses), srqNT (1 Tim 6:21 "ũuuuuu uuuquɨ̃" and "mén.": typing damage, it seems),
  ssg ("(Gen 2:24)" typed into 1 Cor 6:16), tnaNT ("8uana", "su0", "ejude000netia"), tnk (a round bracket from John 1:42
  to 2:6; not read further).
- Plain-text file differs from the USFM: smkNT, spl, srmNT, sny, sua, tacNT, tbc, tbf, tbo, tgp, tif, tlf, tmd, tnn,
  tnp, tosNT, tpz.
- Square brackets unbalanced or across verses (by count): sjaNT, snc, soy, sue.
- Marks inside words: spyNT, sxbNT (sxbNT also "draft" in ten `\id` lines). Invisible characters: tocNT (soft hyphens
  in 7,910 verses). Not read far enough: trcNT (1,017 small letters after a full stop), tuf (126 in-verse repeats).
- Clean at the screen for a later wave: tue.
- No candidate passed over for licence terms; no Bible Society page among them.

## Files in this folder
- CHOSEN-AND-HELD.md (this file); per-text-notes.md: the reading notes
- maps/<id>.json: copies of data/versification/<id>.json as written
- drafts/notes.json (per-text part of each licenseNote), drafts/catalog-entries.json (the 15 entries as they stand),
  drafts/errata-wave-14.md (the errata section as drafted; the docs copy is the one that counts)
- copr/: each copyright page (web and zip copies) for the 21 read, parsed fields in pages.json
- screen/: the screen's per-text reports (46 texts), the copr.htm from each download, summary.tsv + summary2.tsv
- read/: reading packets (2 Cor 13, 3 John, Rev 12-13, variant verses, book endings, joins, chapter ends) and the scans
  (endings, parens, digits, brackets, English runs)
- checks/: check-ebible-import output per text, all-shown-as-published.txt, repeats, grid, longest, test outputs, tsc
- tools/: the scripts used, for the next wave
- src/translations.csv: eBible.org's list as fetched 2026-12-31 (wave 12's copy)
