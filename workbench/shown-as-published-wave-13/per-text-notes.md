# Wave 13: per-text reading notes and maps

Read by their words (names, loanwords, words each text uses elsewhere, verse shape against the KJV); no fluent reader.
Sources: USFM and VPL downloaded again 2026-12-31 (after eBible.org's 2026-12-25 rebuild); the 15 already cached were
byte-identical. Maps are in data/versification/<id>.json (copies in maps/). The errata section (docs/errata/ebible.md,
"Shown as published, wave 13") has the full wording; these are the reading notes behind it.

## How the closing lines were told from each text's "Amen"
endings.py lists each book's last sentence, how often it stands elsewhere, and what the text gives at the KJV's inner
"Amen" places (Matt 6:13, Rom 1:25, 9:5, 11:36, 15:33, Gal 1:5, Eph 3:21, 1 Tim 1:17, Rev 1:6, 5:14, 7:12, and 1 Cor
14:16's "Amen" said). Only book endings are counted.
- Own "Amen", no closing lines: mcr ("Ii naqä-qakui", "Ii naqä-qakuä eä, qäyä äpmetänä"), nsn ("O mana tun"), nwi
  ("Amen"), otnNT ("Da̱ ngu̱t'a̱tho"), ppo ("Mo kée, téyó̧póló yae"), nclNT ("Yoje ma ye"), pioNT ("Báisíta, amén"),
  qulNT ("Ajina cachun").
- Closing lines: padNT (21 named, 1-2 Tim with the name alone; 2 Thess, Phm, Heb "may be", as "Hari ida vani oamani"
  also ends the Lord's Prayer), poiNT ("Jemum cuyaj.", all 27; also Acts 5:36 in the story), poeNT ("Ó tjen.", 21;
  also ends the letter in Acts 23:30), qxhNT ("Chayllana.", 16, nowhere else), sabNT ("... Che kle meni.", 21 letters,
  17 naming the writer; also ends the letters in Acts 15:29, 23:30).
- May be closing lines: mizNT (16; "... é kāꞌán u ni ntō", the writer's words; "Sáꞌa tsī é kāꞌán u ni ntō" also ends
  the letter in Acts 23:30 and the angel's words in Matt 28:7), otmNT (24; the same words end the Lord's Prayer in
  Matt 6:13, where the KJV has "Amen").

## Per text: 2 Cor 13, 3 John, Rev 12-13, variant verses
- mcr: 2 Cor 13 as KJV. 3 John 15 -> 14. Rev 12:17-18 one verse (war; then "Itaŋi qämakä iqu, eqä-huäŋä-täŋä hikä weä
  iqi, pämä ätqäukqe", the dragon at the seashore) -> under 12:17, label "17–18". 15 joins over variant verses read
  (errata 17). Acts 28:29 own ("Poli iqu iiŋä tquaŋgi äwipiyi, iqua iqueŋi ävämakuwi.").
- mizNT: as KJV; 3 John 15 -> 14; no 12:18 (13:1 "Ntītsí u ...", the writer, "u" = I as in "kāꞌán u"). All 16
  variant verses own (Lisiá in Acts 24:7, Sílā in 15:34).
- nsn: 13:12 = greeting; 13:13 = saints' greeting + grace ("Na hamhamas nagi Tamata Nomaneig Iesu Kristo ...") ->
  map 2co 13:13 -> 13:13-14. 3 John 15 -> 14. Rev 12:18 own -> 13:1. "(-)": Luke 17:36 (17:34 bed, 17:35 women; no
  field), John 5:4 (5:3 ends with the waiting), Acts 28:29, 1 Cor 9:14 (9:13 temple/altar questions, 9:15 "But I have
  used none"): not in its text. Six one-verse joins (errata 17); its 9:47-48 is a join too (eye, the worm and fire).
- nwi: as KJV; 3 John 15 -> 14; Rev 12:18 own ("Algita ...") -> 13:1. Matt 17:20-21 holds both (fasting and prayer
  in its words "to nakpəh nəvɨgɨnien məhuak"); Acts 15:34-35 holds 15:35 only. 14 own variant verses (Lusias in
  24:7).
- otmNT: as KJV (13:14 ends "Nɛ hønt'a dí xi ahʉ ya."); 3 John 15 -> 14; no 12:18: 13:1 opens with the dragon ("ra
  jąrga zįthu", as 12:17 "ra jąrga") standing at the sea's edge, then "nugä dra Xuuagä dá nu". 16 own (Lisias, Silas).
- otnNT: as KJV; 3 John 15 -> 14; no 12:18 (13:1 "Dá̱ m'mäcä ...", first person). 16 own.
- padNT: as KJV; 3 John 15 -> 14; Rev 12:18 own -> 13:1. Luke 17:35-36 both (women "ida", men "ada"). 15 own.
- pioNT: as KJV; 3 John 13-14 one verse + 15 (peace, greetings) -> map 3jn 1:13 -> 13-14, 15 -> 14 (row, "15"); no
  12:18: 13:1 "Néeseté nuicáca màanu ..." (I saw the dragon stand at the great water's edge). Mark 7:15-16 = 7:15.
- poiNT: as KJV; 3 John 15 -> 14; no 12:18 (13:1 "Ɨch ate̱ñ jém lamar aŋna̱ca", I). 16 own.
- ppo: as KJV; 3 John ends at 14 (hope to see, peace, greetings: the KJV's 14); Rev 12:18 own ("... disó ... wȩi
  fókumó daalepó") -> 13:1. No variant verse numbered (the chapter-end scan shows each as "no verse number").
- nclNT: as KJV; 3 John 15 -> 14; no 12:18 (its 12:17 ends with the dragon on the sand of the sea). 16 own.
- poeNT: as KJV (13:14 "... Amén. Ó tjen."); 3 John 15 -> 14 (3 John 13 runs into 14 without a full stop); no 12:18;
  13:1 "Tí kjuakꞌé chrínta nta̱yaon ntá ntaha kꞌuíkua̱n ..." — "kjuakꞌé" lacks the -a̱n ending of the first person
  ("kꞌuíkua̱n", I saw; "tsꞌíkua̱n" in 3 John 14), so it seems the dragon stands at the sea's edge; unsure. 16 own.
- qulNT: as KJV; 3 John 15 -> 14; Rev 12:18 own -> 13:1. 16 own. One join only (James 2:2-3).
- qxhNT: as KJV (13:14 ends "Chayllana."); 3 John 15 -> 14; Rev 12:18 own -> 13:1. 7 one-verse joins; Luke 17:36 =
  "Chaura purïshijnincuna Jesústa tapucuran: «¿Maymantaj cutimuj aywanqui?» nir." (the disciples' question), 17:37 the
  answer. Figures: 174 in 137 verses read against the number words (digits.py, and a table of words + figure): all
  agree but Matt 26:53 "ćhunca ishcaywan (20)". Rev 21:16 "ćhuscu paćhac ćhuscu ćhunca ćhuscuwan (444) lïwa" agrees.
- sabNT: 2 Cor as KJV (13:14 closing line naming Paul); 3 John 15 -> 14 (closing line naming Gayo); Rev 12:18 own,
  13:1-2 one verse -> map rev 12:18 and rev 13:1 both -> rev 13:1-2, label rev 13:1 "1–2" (shown "12:18, 1–2"). 16 own.

## Slips and other finds (all named in errata and notes)
- otmNT Luke 2:21 "0ją" (digit zero). poeNT John 1:1 "12A̱ ntá", Rev 1:1 "18 Kaín", Heb 1:5 "ijie. la ko".
  nclNT Matt 21:46, 22:23 small letters after a full stop. mizNT 1 Thess 3:6 "ntɨ́, e dóo ntio nto" twice.
  qxhNT Matt 26:53 "(20)". nsn 1 Cor 9:14 "(-)".
- Invisible characters (new scan): pioNT U+200D after "—" in 1,400 verses (kept by the import: 2,477); poeNT U+FEFF at
  the end of 108 verses (dropped by the import's white-space trim; the compare ignores it too).
- mizNT: U+02BC in 350 verses where the rest of the text has U+A78C.
- Clock times: nsn "nar 9 kilok", ppo "3- kilok": the languages' own loanword, not English (unlike Wala, Ewage-Notu).
- Foreign number words: padNT Rev 21:16 (Portuguese), sabNT Rev 13:18, 15:2 (Spanish), poiNT Matt 25:15 (Spanish).

## In-verse repeats read (screen "inverse_repeat")
nwi 5, otmNT 1, otnNT 7, padNT 14, poiNT 3, ppo 9, pioNT 3, mizNT 3, nsn 1, poeNT 3, nclNT 6, qxhNT 3, sabNT 24: tail-head
linking of sentences (padNT, sabNT, nwi), lists and refrains, doubled cries (otnNT John 19:15, ppo Mark 14:56, 59),
a genealogy's "descendant of a descendant" (nclNT Jude 14), "by fifties" (mizNT Luke 9:14). One possible slip: mizNT 1
Thess 3:6.

## Repeated-verse check: the 35 single repeats (all allowed)
Parallels and retellings: Acts 10:4~10:31 (miz, nwi), Luke 22:34~22:61 (qxh, sab), 1 Cor 11:23~Matt 26:26 / Mark 14:22
(sab), John 18:17~18:25 (sab), 2 Cor 11:33~Acts 9:25 (pio), Col 3:19~Eph 5:33 (otm), Matt 18:8~5:29, 5:30 (mcr), Matt
12:33~7:17 (miz), John 12:4~18:2, Acts 23:13~23:21 (qxh). Quotations: Acts 2:35~Matt 22:43 (Ps 110:1, qxh's Matt
22:43-44 one verse), Rom 3:10~3:12 (qul), 2 Tim 3:4~Rom 3:11 (qxh, shared phrases), Rev 1:17~22:13 (otn). Refrains and
like verses: Rev 6:1~6:3, Luke 14:19~14:20 (nwi), John 18:5~18:7, Luke 19:17~19:19 (otm), Heb 7:11~7:15, 2 Cor
10:9~10:11, 1 Cor 3:14~3:15, Acts 21:3~27:4 (otn), Acts 21:1~21:6, 8:17~8:18 (nsn), 2 Cor 11:30~12:5 (miz), 1 Cor
12:12~12:20 (pio), Luke 1:13~1:31 (poi), Rev 17:8~20:15, Luke 14:13~14:21 (poe), Heb 9:21~9:23 (qxh), Luke 10:31~10:32
(sab).
