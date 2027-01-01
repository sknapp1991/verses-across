# Wave 14: per-text reading notes and maps

Read by their words (names, loanwords, words each text uses elsewhere, verse shape against the KJV); no fluent reader.
Sources: USFM and VPL downloaded 2026-12-31 (after eBible.org's 2026-12-25 rebuild). Maps are in
data/versification/<id>.json (copies in maps/). The errata section (docs/errata/ebible.md, "Shown as published, wave
14") has the full wording; these are the reading notes behind it.

## How the closing lines were told from each text's "Amen"
endings.py lists each book's last sentence, how often it stands elsewhere, and what the text gives at the KJV's inner
"Amen" places (Matt 6:13, Rom 1:25, 9:5, 11:36, 15:33, Gal 1:5, Eph 3:21, 1 Tim 1:17, Rev 1:6, 5:14, 7:12, 1 Cor
14:16). Only book endings are counted. A candidate was checked against 2 Cor 13:11 (the KJV's "Finally") and the letters
inside Acts (15:23-29, 23:26-30).
- Own "Amen", no closing lines: snnNT ("Ja'nca raë'ë", and Spanish "Amén" after it at book ends), srnNT ("Amen"), taj
  ("आमेन"), tkuNT, tooNT ("Amén"), topNT ("Chuná calalh, amén").
- Closing lines: seyNT ("Ca tëjihuë.", 4; 2 Cor 13:11, Acts 15:29, 23:30), sri ("Iropãta/Iropata ããrã.", 24, 21 with a
  name; Luke "Lucas" alone; Acts 15:29, 23:30, 2 Cor 13:11), tav ("To cõona ã." / "To cõona yʉ ... yʉ uca", 26; Acts
  15:29, 23:30, 2 Cor 13:11), tcaNT ("Rü nuãma pexna, <name>", 21; Acts 15:28-29), teeNT ("Ca va yuchach.", 2-3 John;
  Acts 23:30), tiy (name alone, 17), tojNT ("Ti ch'aca.", 27; 2 Cor 13:11 "Ti ch'ac ...").
- May be: seyNT Matthew "Deꞌoji." (a discourse word, Luke 10:36, Acts 4:10); stpNT 1 John "Jaꞌpniñ baꞌ pɨx jam
  guguuxiꞌñ." ("guguuxiꞌñ" is a common verb, not a greeting word: checked, 109 verses); tim Rev "Bâin." (also opens
  speech), 3 John "Areâk." (once).
- stpNT's "Amen": "Jaꞌpni daipuꞌ" (Matt 6:13), "Jaꞌpni tu tuiꞌkaꞌ" (Rom 15:33, Rev 7:12), "Iam gɨt ... duiñchuꞌndaꞌ"
  (Rom 1:25, 9:5).

## Per text: 2 Cor 13, 3 John, Rev 12-13, variant verses, maps
- seyNT: 2 Cor as KJV; 3 John 15 (peace, greetings) -> 14; Rev 12:17-18 one verse (anger, war; no sea) -> under 12:17,
  label "17–18"; 13:1 "... nëcaquë ñahuë" (I saw, standing), writer. 16 variant verses own.
- snnNT: 2 Cor as KJV; 3 John 15 -> 14; Rev 12:17-18 one verse, ends "jai ziaya yëruhuana sani ëjoguë unji'i" (dragon at
  the shore) -> under 12:17, label; Acts 15:34-35 = 15:35 only.
- sri: 2 Cor as KJV (13:14 + "Iropãta ããrã. Pablo"); 3 John 15 -> 14; Rev 12:18 own ("Pĩrũ dia wádiya tʉro eja") ->
  13:1; John 5:3-4 both (angel "Marĩpʉre wereboegʉ").
- srnNT: 13:12 kiss + "Ala den sma fu Gado dya seni taki un odi"; 13:13-14 grace -> map 2co 13:12 -> 13:12-13, 13:13 ->
  13:14, label "13–14" (Daga, dgz-wbt); 3 John 15 -> 14; Rev 12:18 own -> 13:1.
- stpNT: as KJV; 3 John 15 -> 14; Rev 12:18 own ("jaꞌook ... gɇꞌ suudaiꞌ") -> 13:1. 16 own.
- taj: 13:12 greeting with love; 13:13-14 one verse (saints + grace) (auto join); 3 John 15 -> 14; Rev 12:18 own
  ("अजिङ्‍गर समुन्‍द्रला कुनीरी निसी राप्‍जी") -> 13:1. 16 own.
- tav: as KJV (13:14 + "To cõona yʉ Pablo ..."); 3 John 15 -> 14; Rev 12:17-18 one verse, anger/war only -> under
  12:17, label; 13:1 "yʉ caejawʉ" (I came), writer. Mark 9:45-48 one verse (foot, eye, worm/fire once); John 5:3-4,
  Acts 24:7-8 both.
- tcaNT: as KJV; 3 John 15 -> 14; Rev 12 ends at 17, whose last sentence is the serpent standing at the shore of the
  great sea; 13:1 "Rü nüxü̃ chadau" (I saw). Mark 9:43-44 and 9:45-46: hand/foot + unquenchable fire, no worm; 9:47-48
  eye + "õxmigü taguma íyuexü̃wa" (worms never die).
- teeNT: as KJV; 3 John 15 -> 14; Rev 12 ends at 17; 13:1 "quit'in ictach'antalh" (I stood). 16 own.
- tim: as KJV; 3 John 15 -> 14 ("Areâk."); Rev 12:17-18 one verse, ends "Arim haru dâtŋân teŋgâ kilep." (went and
  stood at the shore) -> under 12:17, label; Matt 17:20-21 = 17:20 only.
- tiy: 13:12 kiss + saints, 13:13 grace + "Pablo" -> map 2co 13:12 -> 13:12-13, 13:13 -> 13:14 (Ogea, eri-wbt; no
  label); 3 John 15 -> 14; Rev 12:18 own ("diwat-wate ni téménindég dob dénsaane") -> 13:1. John 7 ends at 52; 8:1
  opens "Tidéw béno, i kéluhana ruwe ménule." (7:53's words): no map entry, 7:53 missing. Mark 9:43-44 both; 9:45 "if
  your foot ... cut it off", 9:46 "better ... one foot ... than hell", 9:48 worm and fire (as in 9:43).
- tkuNT, tooNT: as KJV; 3 John 15 -> 14; Rev 12 ends at 17; 13:1 writer ("ictāyalh ... iclaktzī'lh"). 16 own.
- tojNT: as KJV; 3 John 15 -> 14; Rev 12 ends at 17; 13:1 "Ja queni Juanon nia ... ti bi ayon ba jun sti ja'". 16 own.
- topNT: as KJV; 3 John 15 -> 14; Rev 12 ends at 17; 13:1 "cta̱yachá ixquilhtú̱n pupunú ... cácxilhli". John 5:3-4
  both. Mark 9:44, 9:46, 9:48 = "nac lhcúya̱t ..." phrases ending the sentences before them (fire; none names the worm; may be its own rendering).

## Slips and other finds (all named in errata and notes)
- seyNT Mark 9:19 ends "... tsihuaꞌëre.” 2" (USFM too); Matt 21:21 "cayë. mësarute".
- snnNT Acts 15:11 "banica, 12 ai"; Matt 1:13 "Abiud yua Eliaquim pë'caguë baquëña." twice; Luke 10:37, 12:56, Acts 13:1
  small letters; Rev 14:1 "144,000" vs 14:3 "144.000".
- stpNT number words (vigesimal, read by pattern): ooꞌm 20, baik 3, gook 2, maakob 4, chamaam 5, xijum maaꞌn 6, xijum
  gook 7, mambhɨɨx 10, chaꞌtmam ooꞌm 100 ("jix chaꞌtmam ooꞌm" after a count = hundreds), miil thousand. Acts 13:20 words
  450 / figure 430; Rom 11:4 words 7,000 / figure 700; Rev 14:1 and 21:16 forms unclear.
- tav Matt 22:14 small letter. tcaNT Matt 20:19 small letter. tim Luke 19:31 small letter in a quotation (may be).
- tiy John 19:17 "dob gonone féndawét Golgota" twice. tojNT Acts 13:41 "Spetzani1"; Heb 11:7 small letter; 2 Cor 10:15
  "jc'ulan ja iti," twice. topNT Matt 19:19 "caca̱lakalhámanti minati̱cún;" twice (minati̱cún = your parents, as Eph 6:1);
  Rom 15:11, Heb 7:2 small letters.
- taj: ZWJ after virama (U+200D) in 7,873 verses, some ZWNJ: the script's typing, kept. 1 Cor 12:31b ("and I will show
  you a better way") under the chapter 13 heading, shown at the end of 12:31 (tcaNT has the same, 12:31b after a heading).
- Spanish number words: seyNT 334 verses, tav 222, snnNT 129, tojNT 115, sri 98, tooNT 80, tkuNT 75, topNT 59, teeNT 26.
- Tok Pisin in tim: "kilok", "kina", "tausen", "milion".

## In-verse repeats read (screen "inverse_repeat")
seyNT 3 (Acts 10:7 clause repeated as tail-head linking), snnNT 8 (Matt 1:13 slip; Rev 18:2 "fallen, fallen"; Eph 5:4
list), sri 1 (John 19:6 cry), srnNT 7 (John 1:1 and the like: linking), stpNT 1, tav 8 (linking; Matt 23:35 "others"),
tcaNT 3, teeNT 1, tim 3 (Acts 13:43 "bikŋe akto Yuda luâk" twice, the second with "bo", not Jews), tiy 4 (John 19:17
slip), tkuNT 4, tojNT 8 (2 Cor 10:15 possible slip; 1 Thess 3:1 emphasis), tooNT 8, topNT 3 (Matt 19:19 possible slip).

## Repeated-verse check: the 61 single repeats (all allowed)
Parallels and retellings (Mark 6:44 ~ 8:9, Matt 10:38 ~ 16:24, Acts 22:10 ~ 9:6, Luke 22:34 ~ 22:61, Acts 23:15 ~ 23:20),
quotations (Matt 19:7 ~ 5:31, Acts 13:25 ~ John 1:27, Acts 2:34 ~ Heb 1:13, Heb 10:16 ~ Rom 11:27, Rev 1:17 ~ 22:13),
refrains and like verses (1 Cor 12:12 ~ 12:20, Matt 6:25 ~ 6:31, Luke 14:19 ~ 14:20, Mark 9:43 ~ 9:48 in tiy, the same
sentence about the worm and the fire, Rom 16 greetings). The closest (above 0.9) were read in full: taj 1 Cor 12:12/20,
tav 1 Cor 12:12/14, sri and taj Matt 6:25/31, tca Matt 13:42/49, srn Acts 13:25/John 1:27, tiy Mark 9:43/48.
