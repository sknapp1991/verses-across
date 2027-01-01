# Joined cells over variant verses, shown-as-published texts (pilot to wave 10), 2026-12-31

Wave 11's 15 texts were done in its own commit (errata wave 11, item 16); this covers the other 145 `asPublished` texts.

## What was looked for

Every cell whose verse key spans two or more verses (`"to"` in data/texts/bible/<id>/<book>/<ch>.json) and covers one of
Matthew 17:21, 18:11, 23:14; Mark 7:16, 9:44, 9:46, 11:26, 15:28; Luke 17:36, 23:17; John 5:4; Acts 8:37, 15:34, 24:7,
28:29; Romans 16:24 (wider ranges such as Mark 9:43-48, Acts 24:6-8 and 28:25-29 included). `audit.mjs` here lists them
(`node workbench/variant-joins-audit/audit.mjs . [--full]`; `--full` prints each cell with its USFM footnotes from
data/raw/<eBible id>_usfm.zip, the same text's parallel passages and the KJV). No source was downloaded: every zip was
cached. Found: **343 cells in 68 texts**; the other 77 texts number no such verse together with a neighbour.

## How they were read

By their words, without a fluent reader: each cell against the same text's parallels (Mark 9:48 for the worm, Matthew
6:15 and 6:14 for Mark 11:26, Luke 19:10 for Matthew 18:11, Mark 12:40 / Luke 20:47 for Matthew 23:14, Mark 4:23 for
Mark 7:16, Matthew 24:40 for Luke 17:36, Matthew 27:15 / Mark 15:6 for Luke 23:17, Luke 22:37 for Mark 15:28, John 5:7
for John 5:4, Acts 15:40 for Silas, Acts 23:26 for Lysias, Romans 16:20 for the grace), names and loanwords (Silas,
Lysias, Jews, angel), the shape of the cell against the KJV's two verses, and the publisher's own footnotes (left out
of the reader): in 22 texts a footnote stands at such a cell, most giving the missing verse's words as what other
copies add. Where the Mark 9 refrain had
no worm-word to compare (the text's 9:48 is itself joined), the cells were read against the text's 9:47-48.

## Counts

| | cells | one verse's words | real joins | unsettled |
|---|---|---|---|---|
| all 68 texts | 343 | 305 | 33 | 5 |

Per wave (one / real / unsettled): pilot 19/0/0; wave 2 31/3/1; wave 3 80/4/0; wave 4 53/1/0; wave 5 0/10/0;
wave 6 34/1/2; wave 7 19/4/0; wave 8 9/4/0; wave 9 57/2/0; wave 10 3/4/2.

"First verse only" is the usual case; a few hold the second verse's words only (the source numbers the variant verse
with the verse after it): azb Acts 24:7-8 (24:8), gubBl Mark 15:28-29 (15:29), bvr John 5:4-5 (5:5), cbuNT Acts 8:37-38
(8:38) and Luke 23:17-19 (23:18-19), xsi Luke 17:36-37 (17:37) and 23:17-18 (23:18), pjt Luke 23:17-18 (23:18), cac
Romans 16:24-25 (16:25), chdNT Mark 9:44-46 (9:45). Acts 24:6-8 cells (iou, tfrNTpo, cbiNTpo, pjt, amp, eri, geb) hold
24:6 and the end of 24:8 (examining him), nothing of Lysias.

## Per text

| wave | text | one | real | unsettled | one verse's words | real joins | unsettled |
|---|---|---|---|---|---|---|---|
| pilot | cac | 15 | 0 | 0 | Mat 17:20-21; Mat 18:10-11; Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Luk 23:16-17; Jhn 5:3-4; Act 8:36-37; Act 15:33-34; Act 28:28-29; Rom 16:24-25 (holds 16:25) | - | - |
| pilot | agr | 1 | 0 | 0 | Jhn 5:3-4 | - | - |
| pilot | azb | 1 | 0 | 0 | Act 24:7-8 (holds 24:8) | - | - |
| pilot | gubBl | 2 | 0 | 0 | Mrk 11:25-26; Mrk 15:28-29 (holds 15:29) | - | - |
| 2 | bvr | 16 | 0 | 0 | Mat 17:20-21; Mat 18:10-11; Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Luk 23:16-17; Jhn 5:4-5 (holds 5:5); Act 8:36-37; Act 15:33-34; Act 24:6-7; Act 28:28-29; Rom 16:23-24 | - | - |
| 2 | cbuNT | 11 | 1 | 1 | Mat 17:20-21; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Luk 23:17-19 (holds 23:18-19); Jhn 5:3-4; Act 8:37-38 (holds 8:38); Act 24:6-7; Rom 16:23-24 | Act 15:32-34 | Act 28:28-29 |
| 2 | empNTpo | 2 | 0 | 0 | Mrk 9:43-44; Mrk 9:45-46 | - | - |
| 2 | shpNTpo | 1 | 0 | 0 | Mrk 9:45-46 | - | - |
| 2 | tgo | 1 | 0 | 0 | Act 15:33-34 | - | - |
| 2 | kyg | 0 | 1 | 0 | - | Act 28:28-29 | - |
| 2 | lex | 0 | 1 | 0 | - | Mrk 9:43-44 (9:44 in square brackets) | - |
| 3 | bzdNTpo | 15 | 0 | 0 | Mat 18:10-11; Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Luk 23:16-17; Jhn 5:3-4; Act 8:36-37; Act 15:33-34; Act 24:6-7; Act 28:28-29; Rom 16:23-24 | - | - |
| 3 | tfrNTpo | 16 | 0 | 0 | Mat 17:20-21; Mat 18:10-11; Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Luk 23:16-17; Jhn 5:3-4; Act 8:36-37; Act 15:33-34; Act 24:6-8 (24:6 + end of 24:8); Act 28:28-29; Rom 16:23-24 | - | - |
| 3 | yut | 15 | 0 | 0 | Mat 17:20-21; Mat 18:10-11; Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Luk 17:35-36; Luk 23:16-17; Jhn 5:3-4; Act 8:36-37; Act 15:33-34; Act 24:6-7; Act 28:28-29; Rom 16:23-24 | - | - |
| 3 | kwf | 15 | 0 | 0 | Mat 17:20-21; Mat 18:10-11; Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Jhn 5:3-4; Act 8:36-37; Act 15:33-34; Act 24:6-7; Act 28:28-29; Rom 16:23-24 | - | - |
| 3 | iou | 7 | 0 | 0 | Mat 17:20-21; Mat 18:10-11; Luk 23:16-17; Act 8:36-37; Act 15:33-34; Act 24:6-8 (24:6 + end of 24:8); Act 28:28-29 | - | - |
| 3 | cbiNTpo | 2 | 0 | 0 | Jhn 5:3-4; Act 24:6-8 (24:6 + end of 24:8) | - | - |
| 3 | mna | 4 | 0 | 0 | Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 15:27-28 | - | - |
| 3 | bgs | 2 | 0 | 0 | Mrk 9:43-44; Mrk 9:45-46 | - | - |
| 3 | xsi | 4 | 0 | 0 | Mat 23:13-14; Luk 17:36-37 (holds 17:37); Luk 23:17-18 (holds 23:18); Rom 16:23-24 | - | - |
| 3 | wal | 0 | 2 | 0 | - | Mrk 9:43-44; Mrk 9:45-46 | - |
| 3 | ded | 0 | 2 | 0 | - | Mrk 15:27-28; Jhn 5:3-4 | - |
| 4 | pjt | 16 | 0 | 0 | Mat 17:20-21; Mat 18:10-11; Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Luk 23:17-18 (holds 23:18); Jhn 5:3-4; Act 8:36-37; Act 15:33-34; Act 24:6-8 (24:6 + end of 24:8); Act 28:28-29; Rom 16:23-24 | - | - |
| 4 | emi | 16 | 0 | 0 | Mat 17:20-21; Mat 18:10-11; Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Luk 23:16-17; Jhn 5:3-4; Act 8:36-37; Act 15:33-34; Act 24:6-7; Act 28:28-29; Rom 16:23-24 | - | - |
| 4 | ata | 9 | 0 | 0 | Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Luk 23:16-17; Jhn 5:3-4 | - | - |
| 4 | wos | 7 | 0 | 0 | Mat 17:20-21; Mat 18:10-11; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Act 8:36-37; Rom 16:23-24 | - | - |
| 4 | mbs | 2 | 0 | 0 | Mrk 9:43-44; Mrk 9:45-46 | - | - |
| 4 | qvsNT | 2 | 0 | 0 | Mrk 9:43-44; Mrk 9:45-46 | - | - |
| 4 | usa | 1 | 1 | 0 | Mrk 9:45-46 | Mat 18:10-14 | - |
| 5 | aaz | 0 | 2 | 0 | - | Mat 18:11-13 (18:11 in square brackets); Luk 23:17-18 (23:17 in square brackets) | - |
| 5 | hegNTpo | 0 | 2 | 0 | - | Mat 18:11-13 (18:11 in square brackets); Luk 23:17-18 (23:17 in square brackets) | - |
| 5 | llg | 0 | 2 | 0 | - | Mat 18:11-13 (18:11 in square brackets); Luk 23:17-18 (23:17 in square brackets) | - |
| 5 | nfa | 0 | 2 | 0 | - | Mat 18:11-13 (18:11 in square brackets); Luk 23:17-18 (23:17 in square brackets) | - |
| 5 | txq | 0 | 2 | 0 | - | Mat 18:11-13 (18:11 in square brackets); Luk 23:17-18 (23:17 in square brackets) | - |
| 6 | apr | 15 | 0 | 0 | Mat 17:20-21; Mat 18:10-11; Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Luk 23:16-17; Jhn 5:3-4; Act 8:36-37; Act 15:33-34; Act 24:6-7; Act 28:28-29 | - | - |
| 6 | bvd | 15 | 0 | 0 | Mat 17:20-21; Mat 18:10-11; Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Jhn 5:3-4; Act 8:36-37; Act 15:33-34; Act 24:6-7; Act 28:28-29; Rom 16:23-24 | - | - |
| 6 | arlNT | 2 | 0 | 0 | Mrk 9:43-44; Mrk 9:45-46 | - | - |
| 6 | bef | 2 | 0 | 0 | Mrk 9:43-44; Mrk 9:45-46 | - | - |
| 6 | boaNT | 0 | 0 | 2 | - | - | Mrk 9:43-44; Mrk 9:45-46 |
| 6 | amrNT | 0 | 1 | 0 | - | Mrk 9:43-48 | - |
| 7 | amp | 12 | 1 | 0 | Mat 17:20-21; Mat 18:10-11; Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 23:16-17; Jhn 5:3-4; Act 24:6-8 (24:6 + end of 24:8); Rom 16:23-24 | Act 8:36-37 | - |
| 7 | aau | 2 | 1 | 0 | Jhn 5:3-4; Act 8:36-37 | Act 28:28-29 | - |
| 7 | apb | 1 | 0 | 0 | Rom 16:23-24 | - | - |
| 7 | atdNT | 2 | 0 | 0 | Mrk 9:43-44; Mrk 9:45-46 | - | - |
| 7 | baoNT | 1 | 0 | 0 | Mat 17:20-21 | - | - |
| 7 | bsnNT | 1 | 1 | 0 | Mrk 7:14-16 (holds 7:14-15) | Act 24:6-7 | - |
| 7 | bzj | 0 | 1 | 0 | - | Jhn 5:3-4 (5:4 in square brackets) | - |
| 8 | caoNT | 5 | 0 | 0 | Mat 17:20-21; Mrk 11:25-26; Luk 17:35-36; Jhn 5:3-4; Act 15:33-34 | - | - |
| 8 | chdNT | 1 | 0 | 0 | Mrk 9:44-46 (holds 9:45) | - | - |
| 8 | clu | 3 | 0 | 0 | Mrk 7:14-16 (holds 7:14-15); Mrk 9:43-44; Mrk 9:45-46 | - | - |
| 8 | cbv | 0 | 2 | 0 | - | Mrk 9:43-44; Mrk 9:45-46 | - |
| 8 | ccoNT | 0 | 1 | 0 | - | Act 15:34-35 | - |
| 8 | cofNT | 0 | 1 | 0 | - | Mat 18:11-12 | - |
| 9 | far | 16 | 0 | 0 | Mat 17:20-21; Mat 18:10-11; Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Luk 23:16-17; Jhn 5:3-4; Act 8:36-37; Act 15:33-34; Act 24:6-7; Act 28:28-29; Rom 16:23-24 | - | - |
| 9 | geb | 16 | 0 | 0 | Mat 17:20-21; Mat 18:10-11; Mat 23:13-14; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Luk 23:16-17; Jhn 5:3-4; Act 8:36-37; Act 15:33-34; Act 24:6-8 (24:6 + end of 24:8); Act 28:28-29; Rom 16:23-24 | - | - |
| 9 | eri | 14 | 0 | 0 | Mat 18:10-11; Mat 23:13-14; Mrk 9:43-44; Mrk 9:45-46; Mrk 11:25-26; Mrk 15:27-28; Luk 17:35-36; Luk 23:16-17; Jhn 5:3-4; Act 8:36-37; Act 15:33-34; Act 24:6-8 (24:6 + end of 24:8); Act 28:28-29; Rom 16:23-24 | - | - |
| 9 | dgz | 4 | 0 | 0 | Mat 17:20-21; Mrk 7:15-16; Mrk 9:43-44; Mrk 9:45-46 | - | - |
| 9 | hixNT | 4 | 0 | 0 | Mrk 9:43-44; Mrk 9:45-46; Act 15:33-34; Rom 16:23-24 | - | - |
| 9 | for | 2 | 0 | 0 | Mrk 7:15-16; Mrk 15:27-28 | - | - |
| 9 | fai | 1 | 0 | 0 | Mrk 11:25-26 | - | - |
| 9 | cutNT | 0 | 1 | 0 | - | Mrk 11:25-26 | - |
| 9 | eseNT | 0 | 1 | 0 | - | Rom 16:22-24 | - |
| 10 | kmo | 1 | 0 | 0 | Mat 17:20-21 | - | - |
| 10 | cubNT | 2 | 1 | 0 | Mrk 9:43-44; Mrk 9:45-46 | Jhn 5:3-4 | - |
| 10 | kpx | 0 | 0 | 2 | - | - | Mrk 9:43-44; Mrk 9:45-46 |
| 10 | huuNT | 0 | 1 | 0 | - | Mrk 9:43-48 | - |
| 10 | imo | 0 | 1 | 0 | - | Act 28:25-29 | - |
| 10 | jivNT | 0 | 1 | 0 | - | Luk 23:16-17 | - |

## Unsettled (5 cells in 3 texts)

- **cbuNT Acts 28:28-29**: holds 28:28 and ends "Táyaru, kasaranganaya.", which may be a going away; its footnote gives
  the Jews' reasoning among themselves ("... kasambeerandsin, naataranganaya.") as what other copies add.
- **boaNT, kpx Mark 9:43-44, 9:45-46**: each cell ends with a sentence about the fire that is repeated word for word
  in all three cells (9:43-44, 9:45-46, 9:47-48), as the KJV repeats its refrain; it may be the refrain (then real
  joins) or each verse's own "fire that never shall be quenched". No worm word was found to check it by.

Settled in a second pass (first listed as unsettled): **wal** Mark 9:43-44 and 9:45-46 are real joins: "guxunee mule
haiqqennasaanne qassi mulekka to77enna" (worm not dying, fire never quenched) stands inside each comparison, "guxunee"
being the worms of its Acts 12:23 and Isaiah 66:24 and "haiqqenna" "not die" as in its John 11:26; its 9:47-48 gives
them too, so it does hold 9:48's words. **cbv** Mark 9:43-44 and 9:45-46 are real joins: the repeated sentence names
"coyíwã", the worms that eat Herod in its Acts 12:23.

## Real joins (33 cells in 23 texts), by the words read

cbuNT Acts 15:32-34 (Silas stays in Antioch); kyg Acts 28:28-29 (the Jews, "Yu"); lex Mark 9:43-44 (9:44 in square
brackets, the words of its 9:48); ded Mark 15:27-28 (the scripture, "mitikibiu oho ohoya") and John 5:3-4 ("Kebuac
angero"); usa Matthew 18:10-14 (Son of Man saving the lost); aaz, hegNTpo, llg, nfa, txq Matthew 18:11-13 and Luke
23:17-18 (the variant verse in square brackets, with a footnote); amrNT and huuNT Mark 9:43-48 (one passage); amp Acts
8:36-37; aau Acts 28:28-29; bsnNT Acts 24:6-7 (Lysias); bzj John 5:3-4 (5:4 in square brackets); ccoNT Acts 15:34-35
(Silas with Paul and Barnabas); cofNT Matthew 18:11-12; cutNT Mark 11:25-26; eseNT Romans 16:22-24 (the grace);
cubNT John 5:3-4 ("ángele"); imo Acts 28:25-29; jivNT Luke 23:16-17 (the custom first); wal Mark 9:43-44 and 9:45-46
("guxunee"); cbv Mark 9:43-44 and 9:45-46 ("coyíwã").

## What changed

- docs/errata/ebible.md: one item per section, "Joined cells that give one verse's words", numbered after the last item:
  pilot 10, wave 2 13, wave 3 14, wave 4 13, wave 5 14, wave 6 12, wave 7 14, wave 8 15, wave 9 15, wave 10 14. Every
  quoted fragment was checked to occur in that text's data (a script, 0 misses).
- docs/shown-as-published.md: one sentence in each wave summary (pilot to wave 10).
- data/catalog.json: the licenseNote of each of the 68 texts gets a clause in wave 11's wording (one-verse cells;
  the unsettled ones "can't be settled without a fluent reader"; real joins briefly), placed before "Lined up on the
  English verse grid". No other field or entry changed (checked against HEAD: 68 licenseNote changes, 0 others).
- data/reuse-errata.json rebuilt: unchanged (every one of the 68 texts was already named in a numbered item).
- No text, LICENSES.md or language-scopes touched.

Checks (after the catalog notes and the credit fix below): build-reuse-errata "reuse-errata: 256 versions named in a
log, 73 by source site" (no diff); test-reuse "15931 passed, 0 failed"; test-languages-pages "77 passed, 0 failed";
check-ebible-import 160/160 "all checks passed"; tsc clean (the filtered command printed nothing).

Also fixed in the same round (a separate item): 13 of wave 11's catalog attributions read "Wycliffe Bible Translators,
Inc.." where each copyright page (copr.htm in the USFM zip) has one full stop: kyzNT, mcdNT and mcfNT ("Inc.. All
rights reserved." → "Inc. All rights reserved."), lacNT, majNT, maqNT, mauNT, mazNT, mibNT, mieNT, migNT, milNT and
mirNT ("Inc..)" → "Inc.)"). LICENSES.md had no "Inc.." (its rows give "Wycliffe Bible Translators, Inc."), so it is
unchanged; no other catalog field or LICENSES.md line, in any wave, has a doubled full stop.

Footnote coverage at these cells (from the cached USFM), as the errata and notes now say: every cell in tfrNTpo,
pjt and emi; apr all but Mark 7:15-16, 9:43-44 and 9:45-46; bvd 7 of 15 (Matthew 17:20-21, 23:13-14, John 5:3-4, Acts
8:36-37, 15:33-34, 24:6-7, Romans 16:23-24); "some" elsewhere where fewer than all have one (bzdNTpo 6/15, kwf 7/15,
cbuNT 7/13, amp 10/13, far 10/16, geb 14/16).

## Odd things seen, not fixed

- The five Kupang (UBB) texts put the bracketed 18:11 after 18:13 and the bracketed 23:17 after 23:18, inside the joined
  cells; earlier wave 5 errata did not mention these brackets (now item 14 there).
- amp's and geb's footnotes at Matthew 18:10-11 talk about verses 6-14 and Matthew 10:42 rather than 18:11 (left out, as
  footnotes are).
- cofNT also joins Luke 19:9-10 (both verses' words; not one of the sixteen).
- cbuNT's Mark 11:25-26 ends "Ashiri yuwaa Isus Irusarinush kusarangu anoo kamaneena.", a section-closing line of its own
  like its Luke 23:25 and Acts 28:31 ("... anoo kamaneena.").
- nchBl and nhwBl are not in data/reuse-errata.json: the pilot's item 7 names them with "No source problems found", which
  the builder skips on purpose, so their /reuse pages don't point to the log. Not new, and neither has such a join.
