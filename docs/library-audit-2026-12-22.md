# Verses Across debris audit (read-only), 2026-12-22
Scope: 200 non-original-language versions, about 1.13M verses, lit-* excluded. Percentages are verses affected / verses in that version.
"Unpublished" = not in data/catalog.json (not live). Counts come from regex detectors, spot-checked by sample, not verse-by-verse.

## Ranked: likely real problems, published works (worst first)
1. odyssey/butler-od: footnote digits glued to words ("East.1", "feet,2"): 130/1051 verses (12%), all 24 books. odyssey 1:4, 1:11, 1:13
2. imitation/benham: footnote blocks imported as verses ("(1) John viii. 12. (2) ..."): 75/677 (11%), 75 chapters. imitation-1/1:7, 1/13:11, 1/19:8
3. varieties/james: footnote markers "(197)" left in text, no notes to match: 220/1249 (18%), 8 chapters. varieties/10:25, 10:35, 10:40
4. shu-king/legge-shu: stray "*" markers: 157/488 (32%), 44 chapters. shu-king/10:1, 10:2, 32:8
5. mahabharata/ganguli: section number imported as verse 1 ("1", "27"): 220 of 2107 chapters; website navigation text as verses ("Sacred Texts | Hinduism", "... Internet Sacred Text Archive ... Previous Next"): 17 chapters. mbh10/1:1, mbh1/236:8, mbh11/16:1, mbh11/26:4
6. metamorphoses/riley: publisher ads and transcriber's note appended after Book VII: verses 675-735 of metamorphoses/7 (about 60). 7:679, 7:680, 7:689
7. montaigne/cotton: Gutenberg "ETEXT EDITOR'S BOOKMARKS" + title page + volume contents appended to chapters: 15 chapters, 105 verses (2%). montaigne-1/12:9, 1/21:4, 2/11:732. Title typo "Philosopy": montaigne-1/19 (still present on disk)
8. bible/webster: space before punctuation ("of it ;", "were ,"): 1553/31102 (5%). 1ch/10:13, 1ch/11:4. bible/blivre same (" ."): 490 (1.6%). May be in the source files; check before fixing
9. dadestan-i-denig/west-dd: raw "&mdash;" shown in text: 57/944 verses (6%), 116 hits. 1:1
10. josephus/whiston: split hyphenation "burnt- offerings", "he- goat": 75/2145 (3.5%); 2 section numbers glued ("3against" antiquities-5/1:8, "24came" antiquities-7/13:4)
11. vedas/griffith: OCR junk (atIthe, stalCthat, yourGod, "2§", "4re", frec, seeond, upou, ofthe, "Arrow,."): about 53 glyph-junk verses, 54 hyphen breaks ("the- loftiest"), 111 punctuation; under 1% of 19855
12. ramayana/griffith-ry: OCR (wbose, qneen, powcr, Tbe), "1b"/"2b" markers (66 letter+digit hits), "[*half?}" brackets: under 1%. ry1/19:10, ry1/2:18, ry3/40:12
13. talmud/cohen: OCR in refs (Ivii for lvii, cvL, v. lO, amoug), " ;" spacing 227: a few %. berakhot/10:8, 44:9
14. jaina/jacobi: "______" separator lines as verses (13 punct-only), "(1o)" markers; gathas, upanishads, vendidad, yashts, rv1895 also carry "____" rules (1-4 verses each)
15. Small fixes: kojiki/chamberlain punct-only verses ('"', '?') at 51:7-10 and stray "303" at 143:12 (likely note number); summa/dominican trailing "\" (summa-1/41:6), replacement char (summa-2-2/61:2), "angels*" markers (about 60); star-names "&frasl;" (7, 20:97); markandeya see below; bible/luther1912 jdg/11:25 "518heeft"; bible/leeser psa/5:3 "1ook"; trent see below; mahabharata mbh12/198:19 "01 monarch"; didascalia "sO", "aMiction", title of didascalia/28 or 34 has "and. Give"; bible/tyndale a few (strauge, chauce, graut; may be original spelling, verify); second-treatise "of* nature" markers (22); leviathan refs glued "(Exod.32 1,2)" (source typography, minor)

## Over 1% of verses hit, needs a design call (may be intentional)
- fasti/riley-fasti (953 of 1107 verses are "Note." verses), diodorus/oldfather-diod (979 of 3787), jung-unconscious/hinkle (830 of 3129, "Footnote N:" verses), hippocrates (124 of 631), spinoza (106), argonautica (35): importers put notes in as verses ON PURPOSE (import-fasti/diodorus/hippocrates/argonautica document it). Jung also has bare "Footnote 14:" header verses that look odd (13:2).
- fasti "Note. The festivals.] ..." : the leftover "]" is in the note format (953 unbalanced-bracket hits)
- tipitaka/sc-en, summa, baltimore, metaphysics, art-of-war, upanishads "(1) (2)": enumerations, fine

## Unpublished / held (fix before they ship)
- diodorus/booth-diod (untracked): very bad OCR, about 700/1687 verses (41%) with obvious junk (tiie, tbe, aud, "tepectatioDs", "fear43f the", "ig8sans"); unusable without re-OCR or heavy proofreading. diodorus/11:5, 14:8, 45:1
- orphic-hymns/taylor-orphic (held per commit 51491b778): 54/79 verses OCR junk, long-s as f ("ftretch'd"), "10ugh 10ck". orphic-hymns/1:1, 2:1
- markandeya-purana/pargiter-mp (untracked): aud, liim, tliat, "nngs'ients": about 1% (12+ verses, probably more)
- trent-catechism (untracked): only 2 hits ("eS" part-3/10:35, "tHe" part-3/5:41); huainanzi ai-hnz: clean (bracketed glosses are intentional)

## Probably fine (noise from the detectors)
ggs/khalsa "||1||" and tetrabiblos tables (pipes); talmud/davidson "§", "12b" and Hebrew transliteration capitals; numbers in mishnah/talmud/nihongi/astronomy/Paine/James prose; "* * * * *" and "....." ellipsis separators (jataka, lucretius, ramayana, lotus, gilgamesh, enuma-elish); ALL CAPS headings (hidden-words, odyssey summaries, spinoza DEFINITIONS); ptolemy "*" and superscripts; epistle-apostles <editorial> brackets; quran "laEscritura" (check source); synodal Latin look-alike letters inside Cyrillic words (23, minor but real if search matters); empty bible verses (versification omissions, 220); unbalanced brackets in bibles (parentheses spanning verses); "See ..." / "Compare" verse starts in bibles; title "typo" candidates were plurals/proper nouns (only Montaigne's is real).

## Raw counts per version (versions with any detector hit; verses affected by stronger patterns >1%)
- fasti/riley-fasti: 953/1107 any (86.1%), strong 953 (86.1%) | 1 bare number mid-sentence=1; 2d Footnote/Note text=957; 3 page/print debris=1; 3b bare p./pp. ref=2; 4b editorial phrases=6; 5d bad punctuation=14; 5f hyphen break "wor- d"=1; 5h unbalanced bracket in verse=953
- orphic-hymns/taylor-orphic: 36/79 any (45.6%), strong 32 (40.5%) | 1 bare number mid-sentence=1; 1b number glued to word/punct=17; 2b footnote symbol/superscript=8; 2c asterisks=12; 2d Footnote/Note text=1; 3b bare p./pp. ref=1; 3c ALL-CAPS run (3+ words)=2; 5 letters+digits mixed=26; 5b OCR misread words=1; 5d bad punctuation=3; 5e odd chars/markup=6; 5g stray capital inside word=6; 5h unbalanced bracket in verse=31; 5i suspect OCR word (not in freq list, 1 swap from common word)=3
- ggs/khalsa: 18567/60555 any (30.7%), strong 18566 (30.7%) | 4 translator-voice verse start=16; 5d bad punctuation=3; 5e odd chars/markup=88952; 5f hyphen break "wor- d"=1
- jung-unconscious/hinkle: 985/3129 any (31.5%), strong 911 (29.1%) | 1 bare number mid-sentence=5; 1b number glued to word/punct=11; 2 bracketed number marker=69; 2c asterisks=3; 2d Footnote/Note text=835; 3 page/print debris=3; 3b bare p./pp. ref=289; 3c ALL-CAPS run (3+ words)=1; 3d all-caps verse (running head?)=5; 4 translator-voice verse start=128; 4b editorial phrases=78; 5c Greek/Cyrillic inside word=3; 5e odd chars/markup=156; 5f hyphen break "wor- d"=7
- diodorus/oldfather-diod: 981/3787 any (25.9%), strong 979 (25.9%) | 1 bare number mid-sentence=11; 2 bracketed number marker=11; 2b footnote symbol/superscript=11; 2d Footnote/Note text=980; 3b bare p./pp. ref=85; 4b editorial phrases=19; 5 letters+digits mixed=8; 5d bad punctuation=3; 5f hyphen break "wor- d"=1; 5h unbalanced bracket in verse=1
- hippocrates/jones-hipp: 126/631 any (20.0%), strong 125 (19.8%) | 2 bracketed number marker=9; 2b footnote symbol/superscript=2; 2d Footnote/Note text=130; 3b bare p./pp. ref=12; 3c ALL-CAPS run (3+ words)=1; 3d all-caps verse (running head?)=1; 4b editorial phrases=4; 5d bad punctuation=2; 5e odd chars/markup=1
- diodorus/booth-diod: 614/1687 any (36.4%), strong 243 (14.4%) | 1b number glued to word/punct=4; 3c ALL-CAPS run (3+ words)=2; 5 letters+digits mixed=94; 5b OCR misread words=165; 5d bad punctuation=101; 5e odd chars/markup=1; 5f hyphen break "wor- d"=65; 5g stray capital inside word=803; 5h unbalanced bracket in verse=216; 5i suspect OCR word (not in freq list, 1 swap from common word)=4
- ptolemy-catalogue/peters-knobel: 146/1028 any (14.2%), strong 146 (14.2%) | 1 bare number mid-sentence=19; 2b footnote symbol/superscript=151; 2c asterisks=139; 5e odd chars/markup=9
- odyssey/butler-od: 131/1051 any (12.5%), strong 120 (11.4%) | 1 bare number mid-sentence=1; 1b number glued to word/punct=132; 3c ALL-CAPS run (3+ words)=53; 3d all-caps verse (running head?)=11; 4 translator-voice verse start=2; 5 letters+digits mixed=27; 5h unbalanced bracket in verse=7
- talmud/davidson: 8401/81481 any (10.3%), strong 8376 (10.3%) | 1 bare number mid-sentence=26; 1b number glued to word/punct=3; 2 bracketed number marker=36; 2b footnote symbol/superscript=6341; 3 page/print debris=1; 4 translator-voice verse start=30; 4b editorial phrases=33; 5 letters+digits mixed=2380; 5d bad punctuation=1; 5g stray capital inside word=27; 5h unbalanced bracket in verse=1
- spinoza-ethics/elwes: 133/1085 any (12.3%), strong 110 (10.1%) | 1b number glued to word/punct=1; 2d Footnote/Note text=108; 3b bare p./pp. ref=2; 3c ALL-CAPS run (3+ words)=4; 3d all-caps verse (running head?)=23; 4 translator-voice verse start=1; 5e odd chars/markup=3
- epistle-apostles/james-epap: 7/83 any (8.4%), strong 7 (8.4%) | 3b bare p./pp. ref=1; 4b editorial phrases=2; 5e odd chars/markup=20; 5h unbalanced bracket in verse=2
- argonautica/seaton-arg: 35/464 any (7.5%), strong 35 (7.5%) | 2d Footnote/Note text=35; 3b bare p./pp. ref=1
- popol-vuh/spence: 2/29 any (6.9%), strong 2 (6.9%) | 1b number glued to word/punct=1; 3 page/print debris=1; 5 letters+digits mixed=1
- dadestan-i-denig/west-dd: 66/944 any (7.0%), strong 59 (6.2%) | 2 bracketed number marker=8; 2b footnote symbol/superscript=1; 3b bare p./pp. ref=1; 4 translator-voice verse start=2; 5 letters+digits mixed=1; 5d bad punctuation=1; 5e odd chars/markup=116; 5f hyphen break "wor- d"=1; 5h unbalanced bracket in verse=2
- panchasiddhantika/thibaut-ps: 22/400 any (5.5%), strong 19 (4.8%) | 1 bare number mid-sentence=10; 2 bracketed number marker=5; 4 translator-voice verse start=1; 5 letters+digits mixed=1; 5d bad punctuation=1; 5e odd chars/markup=12; 5f hyphen break "wor- d"=3
- kant-pure/meiklejohn: 58/1222 any (4.7%), strong 54 (4.4%) | 2 bracketed number marker=10; 2b footnote symbol/superscript=40; 3c ALL-CAPS run (3+ words)=1; 5e odd chars/markup=26
- age-of-reason/paine: 26/580 any (4.5%), strong 21 (3.6%) | 1 bare number mid-sentence=6; 2c asterisks=4; 2d Footnote/Note text=21; 3b bare p./pp. ref=3; 3c ALL-CAPS run (3+ words)=8; 3d all-caps verse (running head?)=3; 5 letters+digits mixed=1; 5d bad punctuation=2; 5h unbalanced bracket in verse=10; 5i suspect OCR word (not in freq list, 1 swap from common word)=1
- josephus/whiston: 80/2145 any (3.7%), strong 77 (3.6%) | 1b number glued to word/punct=3; 2 bracketed number marker=1; 5 letters+digits mixed=3; 5d bad punctuation=2; 5f hyphen break "wor- d"=76
- guide-perplexed/friedlander: 53/916 any (5.8%), strong 25 (2.7%) | 1 bare number mid-sentence=2; 2 bracketed number marker=64; 2d Footnote/Note text=3; 3 page/print debris=2; 3b bare p./pp. ref=12; 4 translator-voice verse start=5; 4b editorial phrases=204; 5 letters+digits mixed=23
- star-names/allen-sn: 125/4565 any (2.7%), strong 118 (2.6%) | 1 bare number mid-sentence=55; 1b number glued to word/punct=44; 2 bracketed number marker=1; 2b footnote symbol/superscript=1; 2c asterisks=3; 3 page/print debris=2; 4 translator-voice verse start=18; 4b editorial phrases=15; 5 letters+digits mixed=8; 5c Greek/Cyrillic inside word=14; 5d bad punctuation=6; 5e odd chars/markup=14
- yoga-sutras/vivekananda: 5/195 any (2.6%), strong 5 (2.6%) | 5f hyphen break "wor- d"=5
- beyond-good-evil/zimmern: 11/350 any (3.1%), strong 8 (2.3%) | 2d Footnote/Note text=7; 3 page/print debris=1; 3c ALL-CAPS run (3+ words)=114; 3d all-caps verse (running head?)=3; 4b editorial phrases=1; 5 letters+digits mixed=3
- alexandra/mair-lyc: 2/91 any (2.2%), strong 2 (2.2%) | 5f hyphen break "wor- d"=2; 5h unbalanced bracket in verse=1
- metamorphoses/riley: 284/1486 any (19.1%), strong 31 (2.1%) | 1b number glued to word/punct=3; 2 bracketed number marker=2; 2b footnote symbol/superscript=24; 2c asterisks=24; 2d Footnote/Note text=83; 3 page/print debris=8; 3b bare p./pp. ref=6; 3c ALL-CAPS run (3+ words)=21; 3d all-caps verse (running head?)=252; 4 translator-voice verse start=2; 4b editorial phrases=3; 5d bad punctuation=1; 5e odd chars/markup=8; 5h unbalanced bracket in verse=3
- second-treatise/locke: 16/310 any (5.2%), strong 6 (1.9%) | 2 bracketed number marker=7; 2b footnote symbol/superscript=4; 2c asterisks=22; 3c ALL-CAPS run (3+ words)=2; 3d all-caps verse (running head?)=3; 4b editorial phrases=3; 5 letters+digits mixed=3; 5e odd chars/markup=2; 5h unbalanced bracket in verse=4
- tetrabiblos/ashmand-tb: 28/1045 any (2.7%), strong 20 (1.9%) | 1 bare number mid-sentence=15; 1b number glued to word/punct=8; 2b footnote symbol/superscript=2; 2c asterisks=20; 3 page/print debris=1; 3b bare p./pp. ref=337; 3c ALL-CAPS run (3+ words)=5; 3d all-caps verse (running head?)=5; 4b editorial phrases=7; 5c Greek/Cyrillic inside word=1; 5d bad punctuation=3; 5e odd chars/markup=873; 5h unbalanced bracket in verse=1
- meditations/long: 9/487 any (1.8%), strong 9 (1.8%) | 3 page/print debris=3; 3c ALL-CAPS run (3+ words)=2; 4 translator-voice verse start=2; 5e odd chars/markup=12
- summa/dominican: 258/3117 any (8.3%), strong 57 (1.8%) | 1 bare number mid-sentence=11; 2 bracketed number marker=689; 2b footnote symbol/superscript=45; 2c asterisks=64; 3 page/print debris=1; 3c ALL-CAPS run (3+ words)=8; 4b editorial phrases=38; 5d bad punctuation=19; 5e odd chars/markup=21; 5g stray capital inside word=1; 5h unbalanced bracket in verse=3
- zadspram/west-zs: 5/323 any (1.5%), strong 5 (1.5%) | 1 bare number mid-sentence=3; 2b footnote symbol/superscript=3; 2c asterisks=3; 5e odd chars/markup=1; 5h unbalanced bracket in verse=2
- callimachus/mair-call: 2/132 any (1.5%), strong 2 (1.5%) | 5b OCR misread words=1; 5f hyphen break "wor- d"=1; 5h unbalanced bracket in verse=1
- didascalia/harden: 17/234 any (7.3%), strong 3 (1.3%) | 4 translator-voice verse start=2; 5b OCR misread words=1; 5d bad punctuation=9; 5e odd chars/markup=2; 5g stray capital inside word=7; 5h unbalanced bracket in verse=18
- yasna/mills-yasna: 9/554 any (1.6%), strong 7 (1.3%) | 2b footnote symbol/superscript=4; 2c asterisks=4; 3d all-caps verse (running head?)=4; 4 translator-voice verse start=11; 5e odd chars/markup=3; 5h unbalanced bracket in verse=1
- enoch3/odeberg: 7/322 any (2.2%), strong 4 (1.2%) | 1 bare number mid-sentence=2; 2 bracketed number marker=5; 3c ALL-CAPS run (3+ words)=28; 5d bad punctuation=2; 5e odd chars/markup=2; 5g stray capital inside word=4
- shu-king/legge-shu: 5/488 any (1.0%), strong 5 (1.0%) | 2b footnote symbol/superscript=2; 2c asterisks=237; 5e odd chars/markup=3
- leviathan/hobbes: 52/2033 any (2.6%), strong 20 (1.0%) | 1b number glued to word/punct=18; 3c ALL-CAPS run (3+ words)=29; 3d all-caps verse (running head?)=30; 4 translator-voice verse start=2; 5 letters+digits mixed=1; 5d bad punctuation=2; 5e odd chars/markup=2; 5h unbalanced bracket in verse=27
- liezi/giles-liezi: 2/216 any (0.9%), strong 2 (0.9%) | 3c ALL-CAPS run (3+ words)=1; 4 translator-voice verse start=8; 5e odd chars/markup=1; 5f hyphen break "wor- d"=1; 5h unbalanced bracket in verse=1
- mishnah/taylor: 1/108 any (0.9%), strong 1 (0.9%) | 2b footnote symbol/superscript=1; 3c ALL-CAPS run (3+ words)=1
- thomas/mattison: 1/114 any (0.9%), strong 1 (0.9%) | 5e odd chars/markup=1
- markandeya-purana/pargiter-mp: 39/1827 any (2.1%), strong 16 (0.9%) | 3c ALL-CAPS run (3+ words)=1; 4 translator-voice verse start=2; 5b OCR misread words=12; 5d bad punctuation=24; 5e odd chars/markup=1; 5f hyphen break "wor- d"=4; 5h unbalanced bracket in verse=18; 5i suspect OCR word (not in freq list, 1 swap from common word)=3
- ramayana/griffith-ry: 68/7573 any (0.9%), strong 64 (0.8%) | 1b number glued to word/punct=1; 2b footnote symbol/superscript=2; 2c asterisks=111; 4 translator-voice verse start=13; 5 letters+digits mixed=66; 5b OCR misread words=4; 5d bad punctuation=4; 5h unbalanced bracket in verse=3; 5i suspect OCR word (not in freq list, 1 swap from common word)=10
- gathas/mills: 2/237 any (0.8%), strong 2 (0.8%) | 5e odd chars/markup=50; 5h unbalanced bracket in verse=1
- hume-dialogues/hume: 4/245 any (1.6%), strong 2 (0.8%) | 1 bare number mid-sentence=3; 5d bad punctuation=2
- chinese-myths/werner: 17/1117 any (1.5%), strong 9 (0.8%) | 1 bare number mid-sentence=6; 2 bracketed number marker=19; 3 page/print debris=2; 3b bare p./pp. ref=2; 5e odd chars/markup=1; 5h unbalanced bracket in verse=1
- legends-jews/ginzberg: 29/3457 any (0.8%), strong 27 (0.8%) | 5d bad punctuation=2; 5f hyphen break "wor- d"=30
- sioux/mclaughlin: 10/654 any (1.5%), strong 5 (0.8%) | 2c asterisks=2; 3c ALL-CAPS run (3+ words)=4; 3d all-caps verse (running head?)=5; 5e odd chars/markup=12
- jaina/jacobi: 96/4811 any (2.0%), strong 36 (0.7%) | 1 bare number mid-sentence=2; 2 bracketed number marker=87; 3b bare p./pp. ref=2; 4 translator-voice verse start=3; 4b editorial phrases=4; 5 letters+digits mixed=8; 5d bad punctuation=7; 5e odd chars/markup=315; 5h unbalanced bracket in verse=57
- bible/riveduta: 229/31102 any (0.7%), strong 228 (0.7%) | 3c ALL-CAPS run (3+ words)=3; 5 letters+digits mixed=229; 5d bad punctuation=1; 5h unbalanced bracket in verse=18
- hesiod/evelyn-white: 14/552 any (2.5%), strong 4 (0.7%) | 2 bracketed number marker=1; 3b bare p./pp. ref=3; 3c ALL-CAPS run (3+ words)=4; 3d all-caps verse (running head?)=9; 5 letters+digits mixed=5; 5h unbalanced bracket in verse=2
- i-ching/legge-ic: 4/450 any (0.9%), strong 3 (0.7%) | 5d bad punctuation=1; 5e odd chars/markup=3; 5h unbalanced bracket in verse=1
- bundahishn/west-bd: 4/614 any (0.7%), strong 4 (0.7%) | 5e odd chars/markup=2; 5f hyphen break "wor- d"=2; 5h unbalanced bracket in verse=8
- varieties/james: 231/1249 any (18.5%), strong 7 (0.6%) | 1 bare number mid-sentence=3; 2 bracketed number marker=272; 2d Footnote/Note text=1; 3b bare p./pp. ref=4; 3c ALL-CAPS run (3+ words)=2; 3d all-caps verse (running head?)=1; 4 translator-voice verse start=8; 4b editorial phrases=1; 5d bad punctuation=2; 5e odd chars/markup=4
- contes-et-legendes/guerber: 5/934 any (0.5%), strong 5 (0.5%) | 5e odd chars/markup=5
- upanishads/muller: 51/2252 any (2.3%), strong 11 (0.5%) | 1 bare number mid-sentence=2; 2 bracketed number marker=81; 2b footnote symbol/superscript=2; 3b bare p./pp. ref=1; 4 translator-voice verse start=1; 4b editorial phrases=7; 5 letters+digits mixed=1; 5d bad punctuation=6; 5e odd chars/markup=76; 5h unbalanced bracket in verse=3
- gilgamesh/thompson: 65/221 any (29.4%), strong 1 (0.5%) | 1 bare number mid-sentence=1; 2 bracketed number marker=1; 5d bad punctuation=102; 5h unbalanced bracket in verse=37
- wisdom-of-life/saunders: 4/231 any (1.7%), strong 1 (0.4%) | 2 bracketed number marker=3; 2d Footnote/Note text=1; 4b editorial phrases=1; 5h unbalanced bracket in verse=1; 5i suspect OCR word (not in freq list, 1 swap from common word)=1
- mishnah/kulp: 42/4192 any (1.0%), strong 18 (0.4%) | 1 bare number mid-sentence=30; 1b number glued to word/punct=3; 2 bracketed number marker=24; 4b editorial phrases=24; 5 letters+digits mixed=17; 5d bad punctuation=20; 5e odd chars/markup=5; 5g stray capital inside word=5; 5h unbalanced bracket in verse=96
- gulistan/ross: 1/245 any (0.4%), strong 1 (0.4%) | 3 page/print debris=1
- hammurabi/johns: 3/253 any (1.2%), strong 1 (0.4%) | 2d Footnote/Note text=1; 3c ALL-CAPS run (3+ words)=1; 5d bad punctuation=6
- kojiki/chamberlain: 3/515 any (0.6%), strong 2 (0.4%) | 1 bare number mid-sentence=1; 5d bad punctuation=1; 5f hyphen break "wor- d"=1; 5h unbalanced bracket in verse=17
- book-of-the-dead/renouf: 20/2114 any (0.9%), strong 8 (0.4%) | 2 bracketed number marker=2; 2c asterisks=2; 3d all-caps verse (running head?)=8; 4 translator-voice verse start=4; 5 letters+digits mixed=8; 5d bad punctuation=2; 5h unbalanced bracket in verse=6
- vedas/griffith: 218/19855 any (1.1%), strong 74 (0.4%) | 1b number glued to word/punct=1; 2b footnote symbol/superscript=2; 3d all-caps verse (running head?)=1; 4 translator-voice verse start=12; 5 letters+digits mixed=4; 5b OCR misread words=3; 5d bad punctuation=111; 5e odd chars/markup=12; 5f hyphen break "wor- d"=54; 5g stray capital inside word=37; 5h unbalanced bracket in verse=6; 5i suspect OCR word (not in freq list, 1 swap from common word)=19
- russell-problems/russell: 19/277 any (6.9%), strong 1 (0.4%) | 2 bracketed number marker=25; 3d all-caps verse (running head?)=1; 4 translator-voice verse start=5; 4b editorial phrases=1; 5e odd chars/markup=1; 5h unbalanced bracket in verse=1
- prose-edda/anderson: 2/294 any (0.7%), strong 1 (0.3%) | 5d bad punctuation=1; 5e odd chars/markup=1
- freud-intro/hall: 11/886 any (1.2%), strong 3 (0.3%) | 2c asterisks=2; 3 page/print debris=1; 3b bare p./pp. ref=1; 3c ALL-CAPS run (3+ words)=1; 3d all-caps verse (running head?)=8; 4 translator-voice verse start=2; 5d bad punctuation=1; 5e odd chars/markup=6; 5h unbalanced bracket in verse=3
- metaphysics/ross-meta: 107/655 any (16.3%), strong 2 (0.3%) | 1 bare number mid-sentence=1; 2 bracketed number marker=231; 4 translator-voice verse start=1; 5 letters+digits mixed=4; 5h unbalanced bracket in verse=4
- kuzari/hirschfeld: 7/331 any (2.1%), strong 1 (0.3%) | 1 bare number mid-sentence=1; 3c ALL-CAPS run (3+ words)=1; 4b editorial phrases=19; 5d bad punctuation=9; 5h unbalanced bracket in verse=3; 5i suspect OCR word (not in freq list, 1 swap from common word)=1
- lucretius/leonard: 2/335 any (0.6%), strong 1 (0.3%) | 2c asterisks=44; 3 page/print debris=1; 3c ALL-CAPS run (3+ words)=1; 5g stray capital inside word=1; 5h unbalanced bracket in verse=2
- nihongi/aston: 15/3745 any (0.4%), strong 11 (0.3%) | 1 bare number mid-sentence=21; 2 bracketed number marker=4; 2c asterisks=8; 3c ALL-CAPS run (3+ words)=1
- talmud/cohen: 208/2749 any (7.6%), strong 8 (0.3%) | 1 bare number mid-sentence=1; 4b editorial phrases=218; 5 letters+digits mixed=7; 5d bad punctuation=227; 5g stray capital inside word=3; 5h unbalanced bracket in verse=13; 5i suspect OCR word (not in freq list, 1 swap from common word)=1
- art-of-war/giles-aow: 17/383 any (4.4%), strong 1 (0.3%) | 2 bracketed number marker=56; 5f hyphen break "wor- d"=1
- seneca-morals/lestrange: 10/431 any (2.3%), strong 1 (0.2%) | 3c ALL-CAPS run (3+ words)=10; 3d all-caps verse (running head?)=9; 5e odd chars/markup=2
- euripides/buckley: 8/3459 any (0.2%), strong 8 (0.2%) | 2b footnote symbol/superscript=21; 2c asterisks=10
- social-contract/cole: 23/881 any (2.6%), strong 2 (0.2%) | 3c ALL-CAPS run (3+ words)=15; 3d all-caps verse (running head?)=21; 4 translator-voice verse start=5; 5e odd chars/markup=2
- vendidad/darmesteter: 2/905 any (0.2%), strong 2 (0.2%) | 5e odd chars/markup=39; 5h unbalanced bracket in verse=8
- epictetus/long-epictetus: 3/467 any (0.6%), strong 1 (0.2%) | 4 translator-voice verse start=1; 5c Greek/Cyrillic inside word=1; 5d bad punctuation=2
- yashts/darmesteter-yt: 24/1008 any (2.4%), strong 2 (0.2%) | 2 bracketed number marker=1; 5d bad punctuation=28; 5e odd chars/markup=23; 5h unbalanced bracket in verse=3
- the-crowd/le-bon: 36/515 any (7.0%), strong 1 (0.2%) | 1 bare number mid-sentence=1; 3b bare p./pp. ref=2; 3c ALL-CAPS run (3+ words)=41; 3d all-caps verse (running head?)=29; 4 translator-voice verse start=3; 4b editorial phrases=2; 5d bad punctuation=12
- mahabharata/ganguli: 49/11870 any (0.4%), strong 21 (0.2%) | 1 bare number mid-sentence=2; 2 bracketed number marker=2; 2d Footnote/Note text=1; 3 page/print debris=1; 3c ALL-CAPS run (3+ words)=2; 3d all-caps verse (running head?)=1; 4 translator-voice verse start=1; 5d bad punctuation=26; 5e odd chars/markup=17; 5h unbalanced bracket in verse=122
- bible/dra: 62/35593 any (0.2%), strong 61 (0.2%) | 3c ALL-CAPS run (3+ words)=19; 3d all-caps verse (running head?)=1; 4 translator-voice verse start=22; 5h unbalanced bracket in verse=9; 6 empty verse=61
- bible/vulgate: 55/35482 any (0.2%), strong 55 (0.2%) | 5h unbalanced bracket in verse=12; 6 empty verse=55
- pensees/trotter: 6/2020 any (0.3%), strong 3 (0.1%) | 1 bare number mid-sentence=1; 2 bracketed number marker=6; 3 page/print debris=1; 3b bare p./pp. ref=3; 3c ALL-CAPS run (3+ words)=1; 4 translator-voice verse start=3; 4b editorial phrases=1; 5e odd chars/markup=2; 5h unbalanced bracket in verse=14
- montaigne/cotton: 83/5024 any (1.7%), strong 7 (0.1%) | 1 bare number mid-sentence=1; 1b number glued to word/punct=2; 2b footnote symbol/superscript=2; 2c asterisks=8; 3b bare p./pp. ref=14; 3c ALL-CAPS run (3+ words)=37; 3d all-caps verse (running head?)=51; 4 translator-voice verse start=6; 4b editorial phrases=14; 5 letters+digits mixed=1; 5d bad punctuation=25; 5e odd chars/markup=1; 5h unbalanced bracket in verse=2; 5i suspect OCR word (not in freq list, 1 swap from common word)=1
- bible/synodal: 38/31125 any (0.1%), strong 36 (0.1%) | 5c Greek/Cyrillic inside word=23; 5d bad punctuation=2; 5h unbalanced bracket in verse=2; 6 empty verse=13
- quran/cortes: 52/6236 any (0.8%), strong 7 (0.1%) | 5d bad punctuation=40; 5f hyphen break "wor- d"=7; 5g stray capital inside word=5
- bible/brenton: 28/27254 any (0.1%), strong 28 (0.1%) | 4 translator-voice verse start=7; 5h unbalanced bracket in verse=6; 6 empty verse=28
- zhuangzi/giles: 2/2132 any (0.1%), strong 2 (0.1%) | 1 bare number mid-sentence=2; 4 translator-voice verse start=8; 5e odd chars/markup=2
- bible/rvr1909: 29/31102 any (0.1%), strong 28 (0.1%) | 3c ALL-CAPS run (3+ words)=11; 5d bad punctuation=1; 5h unbalanced bracket in verse=36; 6 empty verse=28
- baltimore-catechism/baltimore: 122/2448 any (5.0%), strong 2 (0.1%) | 2 bracketed number marker=434; 3 page/print debris=1; 5 letters+digits mixed=1; 5h unbalanced bracket in verse=1
- jubilees/charles-jub: 3/1307 any (0.2%), strong 1 (0.1%) | 5d bad punctuation=2; 5f hyphen break "wor- d"=1; 5h unbalanced bracket in verse=5
- nicomachean/chase: 6/1311 any (0.5%), strong 1 (0.1%) | 2c asterisks=1; 3d all-caps verse (running head?)=2; 5d bad punctuation=6; 5e odd chars/markup=2; 5h unbalanced bracket in verse=4
- bible/luther1912-ai-deut: 3/4082 any (0.1%), strong 3 (0.1%) | 5f hyphen break "wor- d"=3
- bible/geneva: 25/31102 any (0.1%), strong 21 (0.1%) | 3c ALL-CAPS run (3+ words)=15; 4 translator-voice verse start=6; 5b OCR misread words=6; 5d bad punctuation=3; 5g stray capital inside word=1; 5h unbalanced bracket in verse=110; 5i suspect OCR word (not in freq list, 1 swap from common word)=3; 6 empty verse=15
- lotus-kern/kern: 2/1603 any (0.1%), strong 1 (0.1%) | 1 bare number mid-sentence=1; 5d bad punctuation=1; 5h unbalanced bracket in verse=1
- bible/diodati: 16/31105 any (0.1%), strong 15 (0.0%) | 3c ALL-CAPS run (3+ words)=6; 5d bad punctuation=1; 5h unbalanced bracket in verse=64; 6 empty verse=15
- quran/rodwell: 4/6071 any (0.1%), strong 2 (0.0%) | 4 translator-voice verse start=16; 5b OCR misread words=1; 5d bad punctuation=2; 5e odd chars/markup=1; 5h unbalanced bracket in verse=10
- republic/jowett-rep: 2/4308 any (0.0%), strong 1 (0.0%) | 1 bare number mid-sentence=1; 2 bracketed number marker=5; 4 translator-voice verse start=4; 5e odd chars/markup=13
- bible/blivre: 499/31102 any (1.6%), strong 7 (0.0%) | 3c ALL-CAPS run (3+ words)=9; 5d bad punctuation=501; 5f hyphen break "wor- d"=7; 5g stray capital inside word=1; 5h unbalanced bracket in verse=55
- tipitaka/sc-en: 188/34888 any (0.5%), strong 7 (0.0%) | 1 bare number mid-sentence=6; 2 bracketed number marker=1458; 4 translator-voice verse start=23; 5e odd chars/markup=1; 5h unbalanced bracket in verse=2
- bible/leeser: 4/23143 any (0.0%), strong 4 (0.0%) | 1b number glued to word/punct=1; 4 translator-voice verse start=7; 5 letters+digits mixed=4; 5h unbalanced bracket in verse=22; 5i suspect OCR word (not in freq list, 1 swap from common word)=1
- bible/lsg1910: 5/31112 any (0.0%), strong 5 (0.0%) | 5h unbalanced bracket in verse=6; 6 empty verse=5
- bible/luther1912: 4/31102 any (0.0%), strong 4 (0.0%) | 1b number glued to word/punct=1; 3c ALL-CAPS run (3+ words)=3; 5 letters+digits mixed=2; 5f hyphen break "wor- d"=2; 5h unbalanced bracket in verse=41
- bible/tyndale: 4/7954 any (0.1%), strong 1 (0.0%) | 5b OCR misread words=2; 5d bad punctuation=1; 5g stray capital inside word=2; 5h unbalanced bracket in verse=6; 5i suspect OCR word (not in freq list, 1 swap from common word)=3
- bible/rv1895: 4/36666 any (0.0%), strong 2 (0.0%) | 3c ALL-CAPS run (3+ words)=13; 5 letters+digits mixed=1; 5d bad punctuation=1; 5e odd chars/markup=20; 5g stray capital inside word=1; 5h unbalanced bracket in verse=52
- aeneid/dryden: 12/556 any (2.2%), strong 0 (0.0%) | 3d all-caps verse (running head?)=12
- aeschylus/morshead: 0/1547 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=2
- alchemy-happiness/field-aoh: 5/164 any (3.0%), strong 0 (0.0%) | 2 bracketed number marker=3; 4b editorial phrases=1; 5d bad punctuation=3
- analects/jennings: 3/807 any (0.4%), strong 0 (0.0%) | 2 bracketed number marker=9
- analects/legge-an: 0/496 any (0.0%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=2
- ante-nicene-fathers/anf: 1/1568 any (0.1%), strong 0 (0.0%) | 2 bracketed number marker=1; 4 translator-voice verse start=3; 5h unbalanced bracket in verse=13
- apostolic-fathers/ancl: 1/412 any (0.2%), strong 0 (0.0%) | 2 bracketed number marker=4; 3b bare p./pp. ref=1; 4 translator-voice verse start=2
- apostolic-fathers/ancl-longer: 0/106 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=1
- aqdas/bahai-aqdas: 9/190 any (4.7%), strong 0 (0.0%) | 2 bracketed number marker=11
- astronomica/creech-man: 0/538 any (0.0%), strong 0 (0.0%) | 5h unbalanced bracket in verse=1; 5i suspect OCR word (not in freq list, 1 swap from common word)=1
- australian/parker: 0/352 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=1
- bible/asv: 0/31086 any (0.0%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=11; 4 translator-voice verse start=9; 5h unbalanced bracket in verse=54
- bible/bbe: 2/31086 any (0.0%), strong 0 (0.0%) | 2c asterisks=7; 3c ALL-CAPS run (3+ words)=10; 4 translator-voice verse start=42; 5d bad punctuation=2; 5h unbalanced bracket in verse=50
- bible/darby: 0/31099 any (0.0%), strong 0 (0.0%) | 2c asterisks=19; 3c ALL-CAPS run (3+ words)=3; 4 translator-voice verse start=19; 5h unbalanced bracket in verse=80
- bible/elb1905: 3/31102 any (0.0%), strong 0 (0.0%) | 5d bad punctuation=3; 5h unbalanced bracket in verse=70
- bible/kjv: 0/35760 any (0.0%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=13; 4 translator-voice verse start=8; 5h unbalanced bracket in verse=50
- bible/web: 0/37287 any (0.0%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=13; 4 translator-voice verse start=48; 5h unbalanced bracket in verse=42
- bible/webster: 1764/31102 any (5.7%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=13; 4 translator-voice verse start=7; 5d bad punctuation=1902; 5h unbalanced bracket in verse=53
- bible/ylt: 0/31102 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=15; 5h unbalanced bracket in verse=27
- bird-parliament/fitzgerald-bp: 0/209 any (0.0%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=1
- bustan/edwards: 0/644 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=1
- cloud-of-unknowing/underhill: 0/245 any (0.0%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=1; 4 translator-voice verse start=2
- confessions/pusey: 1/462 any (0.2%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=2; 3d all-caps verse (running head?)=1; 4 translator-voice verse start=2
- dhammapada/sujato: 0/423 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=1
- discourse-method/veitch: 0/63 any (0.0%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=1
- edda/bellows: 1/1647 any (0.1%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=1; 3d all-caps verse (running head?)=1; 4 translator-voice verse start=1
- egypt-hittite-treaty/goodwin: 3/36 any (8.3%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=1; 5d bad punctuation=3
- emerson-essays/emerson: 1/418 any (0.2%), strong 0 (0.0%) | 3d all-caps verse (running head?)=1; 4 translator-voice verse start=1
- enoch/charles: 1/1039 any (0.1%), strong 0 (0.0%) | 5d bad punctuation=1; 5h unbalanced bracket in verse=7
- enoch2/platt: 0/322 any (0.0%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=1; 5h unbalanced bracket in verse=1
- enuma-elish/budge: 1/693 any (0.1%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=8; 5d bad punctuation=1; 5h unbalanced bracket in verse=1
- galilee/guerrier-gal: 10/16 any (62.5%), strong 0 (0.0%) | 5d bad punctuation=30; 5i suspect OCR word (not in freq list, 1 swap from common word)=1
- ghazali/field: 17/105 any (16.2%), strong 0 (0.0%) | 2 bracketed number marker=26
- gita/besant: 0/701 any (0.0%), strong 0 (0.0%) | 5h unbalanced bracket in verse=1
- hidden-words/bahai-hw: 0/153 any (0.0%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=129
- imitation/benham: 81/677 any (12.0%), strong 0 (0.0%) | 2 bracketed number marker=177; 3c ALL-CAPS run (3+ words)=5; 3d all-caps verse (running head?)=5
- jataka/rhys-davids: 0/1968 any (0.0%), strong 0 (0.0%) | 2c asterisks=76; 3c ALL-CAPS run (3+ words)=1; 4 translator-voice verse start=1
- kant-groundwork/abbott-gw: 0/172 any (0.0%), strong 0 (0.0%) | 5h unbalanced bracket in verse=1
- kant-practical/abbott-cpr: 0/250 any (0.0%), strong 0 (0.0%) | 5h unbalanced bracket in verse=2
- kebra-nagast/budge-kn: 2/452 any (0.4%), strong 0 (0.0%) | 2 bracketed number marker=1; 5d bad punctuation=1; 5h unbalanced bracket in verse=2
- lotus/soothill: 27/516 any (5.2%), strong 0 (0.0%) | 5d bad punctuation=48
- mabinogion/guest: 0/692 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=38
- manu/buhler: 4/2684 any (0.1%), strong 0 (0.0%) | 2 bracketed number marker=17; 4 translator-voice verse start=8; 5h unbalanced bracket in verse=21
- masnavi/redhouse: 0/4111 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=6; 5h unbalanced bracket in verse=2
- meditations/chrystal: 1/487 any (0.2%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=1; 4 translator-voice verse start=2; 5d bad punctuation=1
- mesha-stele/ginsburg: 0/34 any (0.0%), strong 0 (0.0%) | 5h unbalanced bracket in verse=2
- on-liberty/mill: 0/123 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=2
- pausanias/jones-paus: 0/1480 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=1
- perpetual-peace/campbell-smith: 1/89 any (1.1%), strong 0 (0.0%) | 2 bracketed number marker=3
- pindar/sandys-pin: 0/509 any (0.0%), strong 0 (0.0%) | 5h unbalanced bracket in verse=2
- plato-dialogues/jowett-dial: 0/1299 any (0.0%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=1; 4 translator-voice verse start=2; 5h unbalanced bracket in verse=2
- ptahhotep/gunn: 4/94 any (4.3%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=3; 3d all-caps verse (running head?)=3; 5d bad punctuation=1
- quran/pickthall: 0/6236 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=16
- quran/sale: 0/6068 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=1; 5h unbalanced bracket in verse=8
- rubaiyat/fitzgerald: 2/178 any (1.1%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=4; 3d all-caps verse (running head?)=2
- sepher-yetzirah/westcott: 0/54 any (0.0%), strong 0 (0.0%) | 5h unbalanced bracket in verse=1
- sinodos/ai-sin: 30/212 any (14.2%), strong 0 (0.0%) | 2 bracketed number marker=30
- sophocles/campbell: 0/2767 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=5
- surya-siddhanta/burgess-ss: 0/500 any (0.0%), strong 0 (0.0%) | 4 translator-voice verse start=1
- tanakh/jps1917: 5/23207 any (0.0%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=8; 3d all-caps verse (running head?)=1; 4 translator-voice verse start=4; 5d bad punctuation=4
- testament-of-our-lord/cooper-maclean: 2/377 any (0.5%), strong 0 (0.0%) | 4 translator-voice verse start=4; 5d bad punctuation=2; 5h unbalanced bracket in verse=12
- trent-catechism/mchugh-callan: 5/2134 any (0.2%), strong 0 (0.0%) | 5d bad punctuation=3; 5g stray capital inside word=2
- vishnu-purana/wilson-vp: 5/720 any (0.7%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=1; 5d bad punctuation=5; 5h unbalanced bracket in verse=4
- yoruba/ogumefu: 2/379 any (0.5%), strong 0 (0.0%) | 2c asterisks=1; 3d all-caps verse (running head?)=1; 4 translator-voice verse start=1; 5g stray capital inside word=1; 5h unbalanced bracket in verse=1; 5i suspect OCR word (not in freq list, 1 swap from common word)=1
- zarathustra/common: 15/3441 any (0.4%), strong 0 (0.0%) | 3c ALL-CAPS run (3+ words)=76; 3d all-caps verse (running head?)=14; 4 translator-voice verse start=6; 5g stray capital inside word=1; 5h unbalanced bracket in verse=2

## Examples per version and pattern (up to 5)

### fasti/riley-fasti
**1 bare number mid-sentence** (1)
- fasti/1.json v255:  the people at ] 000 tables, and gave to each man 300 sestertii. The poet may here allude to this, or m
**2d Footnote/Note text** (957)
- fasti/1.json v20: Note. The festivals.] — Ver. 1. Literally, 'The times' 
- fasti/1.json v21: Note. The Latian year.] — Ver. 1. The Latian year here 
- fasti/1.json v22: Note. Cæsar Germanicus.] — Ver. 3. He was the son of Dr
- fasti/1.json v23: Note. Timid bark.] — Ver. 4. Gower translates these lin
- fasti/1.json v24: Note. Ancient annals.] — 'Annalibus — priscis.' Ver. 7.
**3 page/print debris** (1)
- fasti/3.json v129: a longer story. Burmann supposes that the monkish transcribers omitted them on account of their indelicacy. Why
**3b bare p./pp. ref** (2)
- fasti/2.json v36:  Christ. According to Pliny the Elder, Nat. Hist. p. 59, Ticinius Mena first introduced a barber into Rom
- fasti/3.json v117: n ox. — Keightley's Mythology of Greece and Rome, p. 168. Neptune gave Minos a bull, which, on account of 
**4b editorial phrases** (6)
- fasti/3.json v105: on.] — Ver. 426. This passage has puzzled many of the commentators; hut it does not appear very clearly where the di
- fasti/6.json v45: te. In his embrace.] — Ver. 125. Neapolis, one of the commentators of the seventeenth century, thus expresses himsel
- fasti/6.json v75: . This and the next five lines are wanting in all the MSS. but seven, and are considered by Gierig to be spu
- fasti/6.json v122: statue wrapt up in a gown there? ' / In good truth, the translator was not a respecter even of rhyme on all occasion
- fasti/6.json v134: r lyre, was the national music of Greece. Most of the MSS. read 'grata?' which would, if adopted, alter the 
**5d bad punctuation** (14)
- fasti/1.json v218: ing, who was buried upon it. It was called Murcius,, from Murcia, the goddess of sleep, who had a temp
- fasti/1.json v246: Note. Boys and the girls,,] — Ver. 628. By way of expiation for the children
- fasti/2.json v61: Note. Alternating verse..] — Ver. 121. His lines are the heroic hexameter, 
- fasti/2.json v111: Note. Ruminal..] — Ver. 412. The author supposes this word to be 
- fasti/3.json v52: Note. Under the canopy..] — Ver. 106. 'Sub axe' Literally 'under the axis,
**5f hyphen break "wor- d"** (1)
- fasti/1.json v139: r. 303. 'Fucus' is, literally, a marine shrub, or sea- weed, red alkanet, which was used for the purposes of 
**5h unbalanced bracket in verse** (953)
- fasti/1.json v20: Note. The festivals.] — Ver. 1. Literally, 'The times' as set out for o
- fasti/1.json v21: Note. The Latian year.] — Ver. 1. The Latian year here spoken of was the 
- fasti/1.json v22: Note. Cæsar Germanicus.] — Ver. 3. He was the son of Drusus Claudius Nero,
- fasti/1.json v23: Note. Timid bark.] — Ver. 4. Gower translates these lines in the fol
- fasti/1.json v24: Note. Ancient annals.] — 'Annalibus — priscis.' Ver. 7. The Roman annals

### orphic-hymns/taylor-orphic
**1 bare number mid-sentence** (1)
- orphic-hymns/70.json v1: ble. Snail, % / When ast no more avail, ane @rength 13 vain; / When rofhing billows with tempestuous ire / O
**1b number glued to word/punct** (17)
- orphic-hymns/1.json v1: e world’s key-bearer never doom’d to fail; / On the 10ugh 10ck to wander thee delights, / Leader and nurse
- orphic-hymns/1.json v1: d’s key-bearer never doom’d to fail; / On the 10ugh 10ck to wander thee delights, / Leader and nurse be pr
- orphic-hymns/11.json v1: o, wherever found, $5 / From human kind, to eaith’s 1emoteft bound,
- orphic-hymns/14.json v1: , / With peace attended on our labuurs thine; / Bring 1ich abundance, and wherever found / Drive dire disea
- orphic-hymns/31.json v1: om winged dirts delight; / She in Ortygia’s honor’d 1egions bein, / In Delos he, which mountains high ado
**2b footnote symbol/superscript** (8)
- orphic-hymns/23.json v1: wn: / Matter to change with vatious forms is thine, § / Matter unform’d, capacious, and divine. / Ali-honor
- orphic-hymns/26.json v1: e s / *Tis thine in earth’s profundities to divell, § / Fast by the wide and dismal gates of hell: / Jove’s
- orphic-hymns/27.json v1: lers diead: / Propitious omens, guards of Proserpine*, / Preserving rites, mysterious and divine: / Come, a
- orphic-hymns/38.json v1: Call Thefmophorus*, spermatic God, / Of various names, who bears the l
- orphic-hymns/42.json v1: , / "T}~ fine mad footiteps with mad nymphs tobeat, § / Dapcing thre’ groves with lightly leaping feet: / F
**2c asterisks** (12)
- orphic-hymns/26.json v1: nor’d wife, / O venerable Goddess, source of life s / *Tis thine in earth’s profundities to divell, § / Fas
- orphic-hymns/27.json v1: lers diead: / Propitious omens, guards of Proserpine*, / Preserving rites, mysterious and divine: / Come, a
- orphic-hymns/30.json v1: ine, 2¢ / Thyself cf all the source and end divine: / *Tis thine all Nature’s mufig to inspire, / With vari
- orphic-hymns/38.json v1: Call Thefmophorus*, spermatic God, / Of various names, who bears the l
- orphic-hymns/40.json v1: lovely Aowing locks sre thine, / Mother of Bacchus, *jovtul and divine, / The mighty offspring, whom Jove
**2d Footnote/Note text** (1)
- orphic-hymns/34.json v1:  / Who guaid his arms the instruments of wars; / Whot / See note to Hymn xvxi. to Pallas. / XXXVIE + Che Curetes arc
**3b bare p./pp. ref** (1)
- orphic-hymns/61.json v1: wars: / This deity, according to Proclus, in Repub. p. 388. per / Fierce and untam’d, whose mighty pow’r- ean 
**3c ALL-CAPS run (3+ words)** (2)
- orphic-hymns/24.json v1: ording to Orphens, as related by Proclns, in Tim, / PATHE MOTHER OF THE GODS. / The FumicaTion trom a Vauiety of OnoriFERovs / SuB
- orphic-hymns/75.json v1: Sweet gales, who give to weary’d labour refl: / ‘NO THE SOUTH WIND. / The Fumication from FRaNKINCENSE,—
**5 letters+digits mixed** (26)
- orphic-hymns/1.json v1: nd Pan the god of ail. / To Juno sacred, and to Mem’1y sai, / And the chaste Mufes I addicis my pray’r; / Sh
- orphic-hymns/1.json v1: e world’s key-bearer never doom’d to fail; / On the 10ugh 10ck to wander thee delights, / Leader and nurse be
- orphic-hymns/1.json v1: d’s key-bearer never doom’d to fail; / On the 10ugh 10ck to wander thee delights, / Leader and nurse be pref
- orphic-hymns/11.json v1: o, wherever found, $5 / From human kind, to eaith’s 1emoteft bound,
- orphic-hymns/14.json v1: , / With peace attended on our labuurs thine; / Bring 1ich abundance, and wherever found / Drive dire disease,
**5b OCR misread words** (1)
- orphic-hymns/60.json v1: mina, / And of just actions the companion hind; / Foe tothe lawless, with avenging ire, / Their steps involving
**5d bad punctuation** (3)
- orphic-hymns/26.json v1: ght, / Sweet to the smell, and pleasing to the fight:: / Whose BOY form in budding fruits we" iw, / Earth’s 
- orphic-hymns/48.json v1: ous pow" ry / Triple, ineffable, Jove’s secret flow’:: / Ericapzus, first-begotten nam’d, / Of Gods the fath
- orphic-hymns/55.json v1: kling night, much-nam’d, / D draw near / Yfinite Fates,. and listen to my pray’r; / Whe in the heav’nly lake
**5e odd chars/markup** (6)
- orphic-hymns/16.json v1: sea, / Thy hoarse command the trembling waves obey. _ / Barth thaking, dark-hair’d God, the liquid plains
- orphic-hymns/30.json v1: low: / Hence, mix’d by thee in equal parts, advance = 3.5 / Summer and Winter in alternate dance; / This cl
- orphic-hymns/42.json v1: bright, / And of fair Venus, Goddess of delight, / "T}~ fine mad footiteps with mad nymphs tobeat, § / Dapc
- orphic-hymns/56.json v1: EAR me, illustrious Graces, mighty nam’d, / ~ L From Jove descended and Eunomia fani’d; / Thalia,
- orphic-hymns/59.json v1: degrees / Receive their proper bound alone in thee, / ~Goddess Equity, the deeds deftray
**5g stray capital inside word** (6)
- orphic-hymns/11.json v1: rious form’d, obey. / All nature’s change thro’ thy proteSing care, / Aad all mankind thy lib’ral bounties share:
- orphic-hymns/14.json v1: rive dire disease, to earth’s remoteft bound, / Tro jJ UPIT ER. / The Fumication from Srorax. / Jove much-ho
- orphic-hymns/36.json v1:  singing round thy throne to ride: / Only-begotten, mucM@producing queen, / All flowers are thine and fruits
- orphic-hymns/4.json v1: The Fumreation from Frianninch aS. / REAT Heav’n, whose mghty frame no respite / G know
- orphic-hymns/64.json v1:  GNtructiveg from our life retire; / And ev’ry Hefe igMfiouriflung and fair, § / If with rejoich LAfpXt thou art there
**5h unbalanced bracket in verse** (31)
- orphic-hymns/1.json v1: belong: / Justice and Piety auguit I call, / And much-{am’d nymphs, and Pan the god of ail. / To Juno sacre
- orphic-hymns/10.json v1: , and fupremly bright. / Tmmortal, first-born, ever {till the fame, / Nodturnal, flarry, shining, gloriou
- orphic-hymns/11.json v1: ears peculiar to the human kind. / Thee shepherds, f{treams of water, goats rejoice, / Thou low’ the chac
- orphic-hymns/12.json v1: o absolve is thine; / Supremely fiill’d, thou reign’{t in heav’n’s abodes, / Thyself a God amia’it th’ im
- orphic-hymns/14.json v1: d exalted thine. / Theearth is thine, and mountains {welling high, / The sea profound, and all within the
**5i suspect OCR word (not in freq list, 1 swap from common word)** (3)
- orphic-hymns/21.json v1: hght -> light? | cerulean bright,
Hid in a veil obscure from human hght;
Great Ocean’s empress, wand’ring thro’ the deep»
- orphic-hymns/50.json v1: cver -> ever? | ’r, whom vigilance delights;
With Sylvans dancing cver young and fair,
Head of the Bacchic Nymphs, who i
- orphic-hymns/76.json v1: cirele -> circle? | ose waves surround,
And earth’s concluding mighty cirele bound:
Hence every river, hence the spreading sea

### ggs/khalsa
**4 translator-voice verse start** (16)
- opening-banis-japji-so-dar-sohila/6.json v38: See the brotherhood of all mankind as the highest orde
- raag-aasaa/56.json v3: See with your eyes, that these things are only mirages
- raag-basant/26.json v19: See all the three worlds in bloom, and obtain the Frui
- raag-bilaaval/37.json v31: See that whoever has come, is subject to death.
- raag-bilaaval/57.json v30: See the glorious greatness of serving the Lord, O Sain
**5d bad punctuation** (3)
- raag-basant/26.json v21: er again be consigned to the womb of reincarnation.. ||1||
- raag-gond/4.json v1:  and follow the comforting advice of the True Guru.. ||3||
- raag-gujri/26.json v17: eautiful are those persons who chant Waaho! Waaho! ; people come to venerate them.
**5e odd chars/markup** (88952)
- closing-saloks-and-raagmala/1.json v6: own. O bride, do not be so proud of your nipples. ||1||
- closing-saloks-and-raagmala/1.json v6: wn. O bride, do not be so proud of your nipples. ||1||
- closing-saloks-and-raagmala/1.json v6: . O bride, do not be so proud of your nipples. ||1||
- closing-saloks-and-raagmala/1.json v6:  O bride, do not be so proud of your nipples. ||1||
- closing-saloks-and-raagmala/1.json v13: k, I am a sacrifice to those who understand this. ||2||
**5f hyphen break "wor- d"** (1)
- raag-gauree/38.json v26: They are relatives in name only- they are all false. ||1||

### jung-unconscious/hinkle
**1 bare number mid-sentence** (5)
- jung-unconscious/14.json v97: o to Bücher: “Die Aufstände der unfreien Arbeiter 143 bis 129 v. Chr.,” 1874.
- jung-unconscious/14.json v97: her: “Die Aufstände der unfreien Arbeiter 143 bis 129 v. Chr.,” 1874.
- jung-unconscious/18.json v110: ening. Zielinski: “Arch. f. Rel. Wissensch.,” IX, 43 ff., places him with Phoroneus, identical with th
- jung-unconscious/20.json v15: consecrated to the highest god in Thebes a vessel 280 els long. In the dialogue of Lucius (Apuleius: “M
- jung-unconscious/23.json v90: Tsau-kyun.” Archiv für Religionswissenschaft, XI, 23 ff.
**1b number glued to word/punct** (11)
- jung-unconscious/19.json v51: two sister whores, Ohola and Oholiba? Ezeck. xxiii:4.)
- jung-unconscious/20.json v43: Isaiah xlviii:1. “Hear ye this, O house of Jacob, which are calle
- jung-unconscious/21.json v55: Corresponding to the idea in Psalm xi:2, “For lo, the wicked bend their bow, they make re
- jung-unconscious/22.json v182: nt and the Antichrist seducing the people. Rev. xx:3. We come across the same motive of the guardian d
- jung-unconscious/22.json v307: Galatians iii:27 alludes to this primitive idea: “For as many of y
**2 bracketed number marker** (69)
- jung-unconscious/11.json v6: (35) “For I am come to set a man at variance against h
- jung-unconscious/11.json v7: (36) “And a man’s foes shall be they of his own househ
- jung-unconscious/11.json v8: (37) “He that loveth father or mother more than me is 
- jung-unconscious/11.json v11: (52) “For from henceforth there shall be five in one h
- jung-unconscious/11.json v12: (53) “The father shall be divided against the son, and
**2c asterisks** (3)
- jung-unconscious/18.json v51: ndo-Germanic roots, ṷen and ṷeneti. Indo-Germanic *uen Holz, ai. ist. van, vana. Agni is garbhas vanā
- jung-unconscious/18.json v52: Indo-Germanic *ṷeneti signifies “he ploughs”: by that is meant th
- jung-unconscious/18.json v53: ight have been the other way); also Indo-Germanic *ṷenos (enjoyment of love), Latin venus. Compare wi
**2d Footnote/Note text** (835)
- jung-unconscious/11.json v218: s qualities; for example, invulnerability. As the footnotes show, the similarity is carried still further (sp
- jung-unconscious/13.json v2: Footnote 14:
- jung-unconscious/13.json v4: Footnote 15:
- jung-unconscious/13.json v6: Footnote 16:
- jung-unconscious/13.json v8: Footnote 17:
**3 page/print debris** (3)
- jung-unconscious/16.json v59: e in all fools.—The Tusculan Disputation, Cicero, page 403.
- jung-unconscious/8.json v34: meaning thou comprehendest not?’”—Trans. Rodwell, page 188.
- jung-unconscious/9.json v178: (Dialogues of Plato. Jowett, Vol. II, page 528.)
**3b bare p./pp. ref** (289)
- jung-unconscious/11.json v221: half of which is used as a cover.”—Herzog, Ibid., p. 212.
- jung-unconscious/12.json v150: h the mother. (Compare Frazer “Golden Bough,” IV, p. 87.) This figurative expression is of the greatest t
- jung-unconscious/13.json v1:  Halle 1904; also Jung, “Diagnost. Assoc. Stud.,” p. 103: “Denken als Unterordnung unter eine herrschende 
- jung-unconscious/13.json v1: ung”; compare Ebbinghaus, “Kultur der Gegenwart,” p. 221. Külpe (“Gr. d. Psychologie,” p. 464) expresses h
- jung-unconscious/13.json v1:  Gegenwart,” p. 221. Külpe (“Gr. d. Psychologie,” p. 464) expresses himself in a similar manner: “In think
**3c ALL-CAPS run (3+ words)** (1)
- jung-unconscious/14.json v43: EPIROTIC LOVE SONG
**3d all-caps verse (running head?)** (5)
- jung-unconscious/14.json v43: EPIROTIC LOVE SONG
- jung-unconscious/15.json v78: GRIEF.
- jung-unconscious/15.json v225: PART II
- jung-unconscious/4.json v164: PART II
- jung-unconscious/7.json v1: DISCOVERIES
**4 translator-voice verse start** (128)
- jung-unconscious/10.json v47: (Compare with this the remarks previously made about “boys.
- jung-unconscious/12.json v112: This verse is very remarkable; if one wishes to stretch this 
- jung-unconscious/12.json v150: This passage is perfectly clear. A similar death overtakes the 
- jung-unconscious/13.json v1: Compare Liepmann, “Über Ideenflucht,” Halle 1904; also Jun
- jung-unconscious/13.json v9: Compare the remarks of Baldwin following in text. The ecce
**4b editorial phrases** (78)
- jung-unconscious/10.json v4:  will give the beginning of the drama as it is in the original text, up to the first attempt at sacrifice. At the beg
- jung-unconscious/11.json v221:  under half of which is used as a cover.”—Herzog, Ibid., p. 212.
- jung-unconscious/13.json v89: of writing the biography of an historical Jesus.” Ibid., p. 10: “To see behind these stories the life of 
- jung-unconscious/13.json v89: not for the influence of rationalistic theology.” Ibid., p. 9: “The divine in Christ, always considered a
- jung-unconscious/14.json v108: Augustine (ibid.): “But what do I love when I love Thee, Oh God? N
**5c Greek/Cyrillic inside word** (3)
- jung-unconscious/9.json v191: this sign as his most frequent surname, that is, ānχ or ānχi, which means “life” or “the living.” He i
- jung-unconscious/9.json v191: gn as his most frequent surname, that is, ānχ or ānχi, which means “life” or “the living.” He is chief
- jung-unconscious/9.json v192: always meaning “the sun-god”) comes from the verb χnum, which means “to bind together, to unite.” Chnu
**5e odd chars/markup** (156)
- jung-unconscious/11.json v205: aled.” Kluge adds to this the Greek κεύθω, έκυθον = “to hide, to conceal.” Also hut (hut, to guard; E
- jung-unconscious/11.json v205: lo-Saxon hydan, New High German Hütte, Latin cûdo = helmet; Sanskrit kuhara (cave?) to primitive Celt
- jung-unconscious/11.json v205: Sanskrit kuhara (cave?) to primitive Celtic koudo = concealment; Latin, occultatio.
- jung-unconscious/11.json v222: , “abdomen”; Church Slavonian čista, Vedic kostha = abdomen, from the Indo-Germanic root koustho -s =
- jung-unconscious/11.json v222: = abdomen, from the Indo-Germanic root koustho -s = viscera, lower abdomen, room, store-room. Prellwi
**5f hyphen break "wor- d"** (7)
- jung-unconscious/15.json v172: lifted up.” An old theologian, Hauff (“Biblische Real- und Verbalkonkordanz,” 1834), makes this careful obse
- jung-unconscious/15.json v180: Compare Aigremont: “Fuss- und Schuhsymbolik,” Leipzig 1909.
- jung-unconscious/18.json v55:  its fruitfulness. Compare with that Mannhardt: “Wald- und Feldkulte,” where there are abundant illustration
- jung-unconscious/18.json v82: tyli. Abundant examples are found in Aigremont: “Fuss- und Schuhsymbolik.”
- jung-unconscious/21.json v23: See further examples in Aigremont: “Fuss- und Schuhsymbolik.”

### diodorus/oldfather-diod
**1 bare number mid-sentence** (11)
- diodorus/130.json v12: Note. 2.32.4. According to Plutarch (Artaxerxes, 11 ff.), Ctesias was already in the king's retinue a
- diodorus/138.json v8: es in Strabo, 15.1.39 ff., and in Arrian, Indica, 11 ff., and the article "Caste" in the Encyclopaedia
- diodorus/206.json v9: ote his work entitled On the Red Sea, at latitude 15 north, which is the probable region of this state
- diodorus/25.json v9: of such an incubation is in Aristophanes, Plutus, 659 ff., where a description is given of how the god 
- diodorus/260.json v7: lopes of the Areopagus. Cp. Aeschylus, Eumenides, 685 ff.: "And this hill of Ares, whereon the Amazons 
**2 bracketed number marker** (11)
- diodorus/108.json v10: " Certain considerations speak strongly for this: (1) hewn stone, rarely found elsewhere in Babylon, wa
- diodorus/108.json v10: sewhere in Babylon, was used in its construction; (2) the walls, especially the central ones, are unusu
- diodorus/108.json v10: unusually thick, as if to bear some heavy burden; (3) the presence of a well, unique among the many fou
- diodorus/189.json v8:  that the dogs hunt the cattle; but Agatharchides (60) and Aelian (History of Animals, 16.31) add that t
- diodorus/197.json v12: .4.5) says these islands lie "off," Agatharchides (81), that they lie "in" the harbour.
**2b footnote symbol/superscript** (11)
- diodorus/164.json v6:  account is found in Strabo (17.2.1-3, especially § 3, tr. by Jones, in the L. C. L.).
- diodorus/170.json v9: Note. 3.12.1. i.e. a quartz-rock; cp. below, § 5.
- diodorus/196.json v8: ichte der wissenschaftlichen Erdkunde der Griechen², pp. 323, 377, 396.
- diodorus/294.json v8:  the Acropolis; cp. Judeich, Topographie von Athen², 324.
- diodorus/326.json v10: alen Frage und des Sozialismus in der antiken Welt³ sees no ground for questioning the historicity of
**2d Footnote/Note text** (980)
- diodorus/1.json v7: Note. 1.1.1. Here Diodorus markedly connects "universal
- diodorus/1.json v8: Note. 1.1.2. Odysseus. The quotation is from the Odysse
- diodorus/1.json v9: Note. 1.1.3. The reference is to the Stoic doctrine of 
- diodorus/10.json v9: Note. 1.10.1. These plants are more fully described in 
- diodorus/100.json v6: Note. 2.2.1. The Don.
**3b bare p./pp. ref** (85)
- diodorus/102.json v8: ity" (How and Wells, A Commentary on Herodotus, 1 p. 143), lies the historical Sammu-rmat, who was queen-r
- diodorus/102.json v8: yrian power (see The Cambridge Ancient History, 3 pp. 27 f., 183-4).
- diodorus/106.json v9: dewey, The Excavations at Babylon (Eng. transl.), pp. 197-99).
- diodorus/106.json v10: tumen have been found in Babylon (Koldewey, l.c., p. 177).
- diodorus/106.json v13: Note. 2.8.4. Koldewey (l.c., p. 130) holds that the Greek word may not be translated 
**4b editorial phrases** (19)
- diodorus/105.json v10: been generally taken by editors to be an error of the MSS. for 365, thus bringing him into agreement with Cl
- diodorus/138.json v9: Note. 2.40.3. Strabo (loc. cit.) says he must have erred "three times."
- diodorus/147.json v9: Note. 2.49.2. Ginger-grass; cp. ibid.
- diodorus/147.json v10: Note. 2.49.3. Saussurea Lappa; cp. ibid.
- diodorus/147.json v13: Note. 2.49.3. Turpentine tree; cp. Theophrastus, ibid. 3.15.3-4 and passim.
**5 letters+digits mixed** (8)
- diodorus/120.json v7: ast," probably meaning the Assyrians. Plato (Laws 685C) also mentions help sent to Priam by the Assyrian
- diodorus/173.json v12: scorpaena scrofa, which is described in Athenaeus 320D, where Gulick (in the L. C. L.) suggests "sculpin
- diodorus/2.json v10:  the striking figure cp. the passage in Athenaeus 104B, where Chrysippus calls the Gastrology of Archest
- diodorus/239.json v8: ans "to close" the eyes or mouth; Plato, Cratylus 406A, derives the word from μῶσθαι, which he explains 
- diodorus/349.json v13: with concubines of both sexes"; but Athenaeus (13.603A) states that the Celts were accustomed to sleep w
**5d bad punctuation** (3)
- diodorus/26.json v6: alled by the Greeks Giants, but by themselves . . ., these being the men who are represented on their 
- diodorus/28.json v6: tained citizenship at Athens and the kingship. . . .
- diodorus/98.json v15: ribent ist. Ich wage folge freie Übersetzung: ". . . Dieses Werkverfahren (nämlich Statuen aus einzeln
**5f hyphen break "wor- d"** (1)
- diodorus/220.json v19: s from the thigh of Zeus is partly etymological, Dio- from Dios, the genitive form of the nominative Zeus.
**5h unbalanced bracket in verse** (1)
- diodorus/196.json v8: e of water which surrounded the "inhabited world" (cp. H. Berger, Geschichte der wissenschaftlichen E

### hippocrates/jones-hipp
**2 bracketed number marker** (9)
- hippocrates/1.json v56: Note. XXIV. Because:— (1) Health is a crasis of all the humours, none being
- hippocrates/1.json v56:  crasis of all the humours, none being in excess; (2) Sweet humour passes readily into acid; (3) Theref
- hippocrates/1.json v56: xcess; (2) Sweet humour passes readily into acid; (3) Therefore, when sweet is the least suitable as a 
- hippocrates/2.json v35: of disadvantage. There can thus be two meanings:— (1) “for none are isolated to their advantage,” i. e.
- hippocrates/2.json v35: heir advantage,” i. e. they are exempt from none; (2) “for none are isolated to their disadvantage,” i.
**2b footnote symbol/superscript** (2)
- hippocrates/1.json v20: ble. For neither could either ferment or thicken. †For what shall we call it? Combinations of humours
- hippocrates/1.json v20: ibit a power that varies with the various factors.† Since the hot will give up its heat only when mix
**2d Footnote/Note text** (130)
- hippocrates/1.json v27: Note. I. Or, reading καινοῖσι κτλ., “of their novelties
- hippocrates/1.json v28: Note. I. Or “manual skill” and “intelligence.”
- hippocrates/1.json v29: Note. I. Or, reading καινῆς, “a novel postulate.” But t
- hippocrates/1.json v30: Note. II. Or, with the reading suggested, “both deceive
- hippocrates/1.json v31: Note. II. Or, reading ὅτι ἔστιν, “that the art really i
**3b bare p./pp. ref** (12)
- hippocrates/1.json v53: Note. XX. See Appendix on p. 64.
- hippocrates/2.json v46:  important of many μεταβολαι. See Chapter XI, and pp. 68, 69.
- hippocrates/3.json v149: is meaning in Airs Waters Places, VII, l. ii. See p. 85.
- hippocrates/3.json v158:  (see Littré on Epidemics III, Case II, Vol. III, p. 34) says that it means “without bulk,” or “without s
- hippocrates/3.json v162: Note. Case XII. See note, p. 188.
**3c ALL-CAPS run (3+ words)** (1)
- hippocrates/4.json v275: nusual when it simply means “feverishness” (Cases VIII, IX, XII, XIII). (2) καταβαίνω is used of evacuations (Cases VII
**3d all-caps verse (running head?)** (1)
- hippocrates/4.json v106: CONSTITUTION
**4b editorial phrases** (4)
- hippocrates/1.json v45: Note. XVIII. Or, with the MSS. reading, “And if you keep putting your hand to it
- hippocrates/3.json v158: the word is etymologically connected with λαπάζω. The translators are not very precise. Littré has “sans beaucoup 
- hippocrates/4.json v251: Note. V. The word so rendered has puzzled the commentators from very early times. See the full discussion of
- hippocrates/4.json v258: Note. IX. The emendation of Blass permits the translator of this passage to harmonize both sense and gramm
**5d bad punctuation** (2)
- hippocrates/1.json v27: Note. I. Or, reading καινοῖσι κτλ., “of their novelties.”
- hippocrates/2.json v49: eading ἡμεροῦσθαι τὴν ὀργὴν ὑπό τε ἀπολεμίων κ.τ.λ., “the temper of men like these must be gentle, bec
**5e odd chars/markup** (1)
- hippocrates/4.json v275: touch). (4) ἱδρύνομαι used of recovery of reason, = κατανοῶ (Case XV). The change is marked enough to

### diodorus/booth-diod
**1b number glued to word/punct** (4)
- diodorus/45.json v1: J)9triptian of Alexander sfimeral chariot. Ptolemy ho
- diodorus/45.json v20: nder married; and India, bordering upon Paropamlsu8,toPytliOQ, the son of Agenor Of the kingdoms next
- diodorus/50.json v34: hen Antigonus perceived that his left wing wns rou1;ed, and this whole phalanx put toflit, though he 
- diodorus/50.json v35: with a party yf horse fell pon 'die flank of udamu6!s regiments, which were in the left wing, tod by 
**3c ALL-CAPS run (3+ words)** (2)
- diodorus/72.json v4: THE FRAGMENTS OR to be burnt. And thus (they say) this poor creatu
- diodorus/82.json v71: THE FRAGMENT OF aye evident derootistnitions, that as h was a tem
**5 letters+digits mixed** (94)
- diodorus/11.json v5: rdiness of the Thebans, or their skill in martial a6its, (for in these the Athenians were inferior to non
- diodorus/14.json v4: hose that survived were in such consternation and fear43f the Illyrians, that they had no heart left for th
- diodorus/14.json v8: oming to the city, he endeavoured to persuade the ig8sans to allow of his return, and to appear the first f
- diodorus/2.json v5: ng's fleet passed by towards Citium, falling sud- II01ORUfl ICITLITS. JSook XK denly upon them, in an orderly
- diodorus/20.json v2: to fight with any enemy that appeared against the F1icians. Upon Al the Locrians made out against him, and f
**5b OCR misread words** (165)
- diodorus/14.json v20: p at length gave the signal to his men to retire, aud erected a trophy, and buried the dead.
- diodorus/15.json v2: and cowardice; and therefore, though the war with tiie Carthaginians descended upon him with the kingdom
- diodorus/15.json v12: me before nmch coveted. For in regard the city of tbe Oljatliians was both rich, potent, and populous, 
- diodorus/15.json v13: wise delivered up Pydna (which he had subdued) to tbe plynthiaus, and gave them all the grounds and ter
- diodorus/15.json v13: a particular account shall be given hereafter, in tbe course of tbe history. And now we shall bend our 
**5d bad punctuation** (101)
- diodorus/11.json v6: tness of the wound, he suddenly fell to the ground.. And now the contest grew very sharp and hot for t
- diodorus/17.json v6:  and Dion, joining head and hand together, tnan;ij;;d iUt: wiir against Dionysius.
- diodorus/21.json v19: . When lie was led to execution, he only said this..Thou, O king, doest what thou pleasest; but Mentor
- diodorus/26.json v4: em to.be courageous, for that all now lay at stake:: which was received with general acclamation, and 
- diodorus/27.json v3: t he resolved to fight with them both. To this end,. (after a stay for some time for those forces that
**5e odd chars/markup** (1)
- diodorus/19.json v16: sed the answer to be recorded, and exposed to be T&dd; that so it might be evident to all, that the god 
**5f hyphen break "wor- d"** (65)
- diodorus/11.json v6: ians, at length put their enemies to flight. The Boeotians- pursued them a little vuVLYi but presently returned, look
- diodorus/12.json v9:  his history of Dion with this year, comprised in twenty- three books. He continued likewise the history of Phili
- diodorus/18.json v5: y to engage, with a very small force, the Persian lord- lieutenants, who had IN their army seventy thousand men: Char
- diodorus/23.json v16: Archias was then lord- chancellor of Athens, and Marcus æmilius and Titus Quinctius
- diodorus/23.json v23: hunderbolt from heaven, and a great number of the soldiers- who endeavoured to save them, were consumed by fire f
**5g stray capital inside word** (803)
- diodorus/1.json v3: as their superiors), having now (beyond all men's tepectatioDs) conquered the Ijacedsemonians, were made chief c
- diodorus/10.json v4: ius Cornelius, and Servius Sulpitius. The hundred mhI fourth olympiad was now celebrated by the Pisatea
- diodorus/10.json v6:  them up to gain the dominion of the sea. In this oniUon (which he bad premeditated long before) he shewed
- diodorus/10.json v7: orces to the beforementioned cities, so terrified lAches the Athenian general, (who was sent with a strong
- diodorus/10.json v10: ssaly, he found that Alexander, with above twenty tluHisaal men, had possessed himself of the higher grounds 
**5h unbalanced bracket in verse** (216)
- diodorus/1.json v3: re were forced to stoop to them as their superiors), having now (beyond all men's tepectatioDs) conqu
- diodorus/1.json v4: by the Gauls, nhicb happened the year next before (the expedition of the Persians into Cyprus, agains
- diodorus/10.json v1: n Greece. The battle between the Elians and Arcadi(ais near Lassia. The quarrel between the Pisates a
- diodorus/10.json v6:  transactions of affairs, Epaminondas the Theban, (who was in great esteem among the people, made a s
- diodorus/10.json v10:  marching out of the army, the sun of the city s!i(uld be eclipsed, meaning nothing else but the deat
**5i suspect OCR word (not in freq list, 1 swap from common word)** (4)
- diodorus/20.json v6: liill -> hill? | d into Locris, and engaged with the Phocians at a liill called Argola, and were worsted. Afterwards the B
- diodorus/39.json v24: elub -> club? | being the stronger nan), in bis carrying of great elub and actWity io feats of arms, resembled Herenlesw
- diodorus/50.json v19: govemor -> governor? | d in question, in due form of law, Siburtius, the govemor of Arachosia, Peucestes's special friend: for Peu
- diodorus/77.json v67: eent -> cent? | ias, likewise a Syracusan, deserves as much to be eent ensured as the other, who being enriched and adva

### ptolemy-catalogue/peters-knobel
**1 bare number mid-sentence** (19)
- ptolemy-catalogue/29.json v11: rum — Long. ♏ 10° 40′, Lat. −6° 40′, Mag. 5 — XVI 31 d (Baily 556)
- ptolemy-catalogue/36.json v34: ng. ♈ 0° 10′, Lat. −53° 30′, Mag. 1 — II 238 / II 239 dup / θ Eridani (Baily 805)
- ptolemy-catalogue/40.json v6: ulo — Long. ♋ 6° 20′, Lat. −47° 15′, Mag. 3 — VII 175 dup. (Baily 854)
- ptolemy-catalogue/40.json v11: ong. ♋ 4° 0′, Lat. −53° 0′, Mag. 4 — VII 99 / VII 108 group (Baily 859)
- ptolemy-catalogue/40.json v13: s — Long. ♋ 10° 10′, Lat. −*55° 30′, Mag. 5 — VII 172 f Pup. (Baily 861)
**2b footnote symbol/superscript** (151)
- ptolemy-catalogue/11.json v29: — Long. ♈ 24° 40′, Lat. +20° 40′, Mag. obs. — 16 p¹ (Baily 219)
- ptolemy-catalogue/2.json v3: arum — Long. ♊ 26° 20′, Lat. +43° 0′, Mag. 5 — 4 π² (Baily 11)
- ptolemy-catalogue/2.json v5: um — Long. ♊ *27° 40′, Lat. +47° 0′, Mag. 5 — 13 σ² (Baily 13)
- ptolemy-catalogue/22.json v4: arum — Long. ♈ 11° 30′, Lat. +6° 0′, Mag. 5 — 22 θ¹ (Baily 365)
- ptolemy-catalogue/22.json v10: arum — Long. ♈ 27° 0′, Lat. +1° 50′, Mag. 4 — 63 τ² (Baily 371)
**2c asterisks** (139)
- ptolemy-catalogue/1.json v3: 3. Quæ post istam prope radicem caudæ — Long. ♊ *10° 10′, Lat. +74° 20′, Mag. 4 — 22 ε (Baily 3)
- ptolemy-catalogue/1.json v6: ralis earum quæ in sequenti latere sunt — Long. ♋ *17° 10′, Lat. +72° 50′, Mag. 2 — 7 β (Baily 6)
- ptolemy-catalogue/10.json v13: 13. Quæ in extremitate sedis — Long. ♈ *3° 40′, Lat. +51° 40′, Mag. 6 — 7 ρ (Baily 190)
- ptolemy-catalogue/11.json v16: 16. Quæ in genu dextro — Long. ♉ 14° 50′, Lat. +*28° 15′, Mag. 4 — 72 b (21 Hev.) (Baily 206)
- ptolemy-catalogue/12.json v14: 14. Parva quæ est supra sinistrum pedem — Long. ♉ *23° 0′, Lat. +*10° 20′, Mag. 6 — 14 (Baily 233)
**5e odd chars/markup** (9)
- ptolemy-catalogue/12.json v11: nu — Long. ♉ 25° 40′, Lat. +5° 0′, Mag. 3–2 — 23 γ=β Taur. (Baily 230)
- ptolemy-catalogue/19.json v1: medæ — Long. ♓ 17° 50′, Lat. +26° 0′, Mag. 2–3 — δ=21 α And. (Baily 315)
- ptolemy-catalogue/20.json v16: ro — Long. ♈ 17° 10′, Lat. +37° 20′, Mag. 4–3 — 54=φ Pers. (Baily 350)
- ptolemy-catalogue/20.json v17: ac — Long. ♈ 15° 10′, Lat. +35° 40′, Mag. 4–3 — 51=υ Pers. (Baily 351)
- ptolemy-catalogue/28.json v11: arum — Long. ♏ 4° 20′, Lat. +9° 15′, Mag. 4–5 — 51=ξ Scorp. (Baily 539)

### odyssey/butler-od
**1 bare number mid-sentence** (1)
- odyssey/17.json v16: ad come into the town from all the country round, 140 with their shepherds as usual, then Medon, who wa
**1b number glued to word/punct** (132)
- odyssey/1.json v4: wo halves, the one looking West and the other East.1 He had gone there to accept a hecatomb of sheep a
- odyssey/1.json v11: of damask. There was a footstool also for her feet,2 and he set another seat near her for himself, awa
- odyssey/1.json v13:  in and took their places on the benches and seats.3 Forthwith men servants poured water over their ha
- odyssey/1.json v15: arbour Rheithron under the wooded mountain Neritum.6 Our fathers were friends before us, as old Laerte
- odyssey/1.json v18: ll neither point blank say that she will not marry,7 nor yet bring matters to an end; so they are maki
**3c ALL-CAPS run (3+ words)** (53)
- odyssey/1.json v1: THE GODS IN COUNCIL—MINERVA’S VISIT TO ITHACA—THE CHALLENGE FROM TELE
- odyssey/1.json v1: THE GODS IN COUNCIL—MINERVA’S VISIT TO ITHACA—THE CHALLENGE FROM TELEMACHUS TO THE SUITORS.
- odyssey/1.json v1: THE GODS IN COUNCIL—MINERVA’S VISIT TO ITHACA—THE CHALLENGE FROM TELEMACHUS TO THE SUITORS.
- odyssey/10.json v1: AEOLUS, THE LAESTRYGONES, CIRCE.
- odyssey/11.json v1: THE VISIT TO THE DEAD.88
**3d all-caps verse (running head?)** (11)
- odyssey/10.json v1: AEOLUS, THE LAESTRYGONES, CIRCE.
- odyssey/11.json v1: THE VISIT TO THE DEAD.88
- odyssey/12.json v1: THE SIRENS, SCYLLA AND CHARYBDIS, THE CATTLE OF THE SUN.
- odyssey/13.json v1: ULYSSES LEAVES SCHERIA AND RETURNS TO ITHACA.
- odyssey/14.json v1: ULYSSES IN THE HUT WITH EUMAEUS.
**4 translator-voice verse start** (2)
- odyssey/1.json v5: “See now, how men lay blame upon us gods for what is af
- odyssey/8.json v42: “See to the lid yourself, and have the whole bound roun
**5 letters+digits mixed** (27)
- odyssey/12.json v7: you past these Sirens, I cannot give you coherent directions100 as to which of two courses you are to take; I wil
- odyssey/12.json v9:  bow-shot between them. [A large fig tree in full leaf101 grows upon it], and under it lies the sucking whi
- odyssey/12.json v21: sherman, seated, spear in hand, upon some jutting rock104 throws bait into the water to deceive the poor li
- odyssey/13.json v12: ve tree, away from the road, for fear some passer by116 might come and steal them before Ulysses awoke; a
- odyssey/13.json v20: eptune, standing round his altar; and at the same time118 Ulysses woke up once more upon his own soil. He h
**5h unbalanced bracket in verse** (7)
- odyssey/11.json v9: l return in bad plight after losing all your men, [in another man’s ship, and you will find trouble i
- odyssey/11.json v10: all bless you. All that I have said will come true].’
- odyssey/12.json v39: “[The gale from the West had now spent its force, an
- odyssey/13.json v29: e is the olive tree that grows at the head of it; [near it is the cave sacred to the Naiads;122 here 
- odyssey/4.json v2: here they drove straight to the abode of Menelaus [and found him in his own house, feasting with his 

### talmud/davidson
**1 bare number mid-sentence** (26)
- bava-batra/26.json v23: ed for each and every one of the ten trees? It is 250 square cubits. This is not the distance that Ulla
- bava-batra/27.json v4:  by one-quarter of the area of the circle. If so, 768 square cubits, three-quarters of 1,024, remain fo
- bava-metzia/106.json v12:  gives a sela and a pundeyon coin, which is worth 16 perutot, to the Temple treasury for each year rem
- bava-metzia/40.json v5:  rice, he deducts nine half-kav per kor, which is 180 kav; for barley and millet, he deducts nine kav p
- eruvin/83.json v9: h was added to the Jerusalem measure, the se’a is 207 egg-bulks. The se’a measured by Rabbi Yehuda HaNa
**1b number glued to word/punct** (3)
- avodah-zarah/51.json v24: , to sacrifice an offering to the Lord” (Leviticus:17:3–4). Until this point, the verse is speaking abo
- avodah-zarah/51.json v25: shall be cut off from among his people” (Leviticus:17:4). We have heard from that verse the punishment,
- sotah/11.json v17: n order to afflict him with their burdens” (Exodus1:11). The Gemara comments: It should have stated: 
**2 bracketed number marker** (36)
- beitzah/12.json v11: How so? (1) He is flogged due to the prohibition of cooking t
- beitzah/12.json v11: cause the sciatic nerve is unfit for consumption; (2) and he is flogged due to the prohibition of eatin
- beitzah/12.json v11: rve, which is explicitly prohibited by the Torah; (3) and he is flogged due to the prohibition of cooki
- beitzah/12.json v11: d due to the prohibition of cooking meat in milk; (4) and he is flogged due to the prohibition of eatin
- beitzah/12.json v11: to the prohibition of eating meat cooked in milk; (5) and lastly, he is flogged
**2b footnote symbol/superscript** (6341)
- arakhin/10.json v12: § The mishna teaches that there are twelve days dur
- arakhin/10.json v24: § The mishna teaches: And one would not play a copp
- arakhin/10.json v30: § Rabban Shimon ben Gamliel teaches in a baraita: T
- arakhin/11.json v2: § The mishna teaches that the Temple musicians were
- arakhin/11.json v6: § The Sages taught in a baraita: The song that the 
**3 page/print debris** (1)
- bava-batra/115.json v2:  of Rabbi Zekharya ben HaKatzav, who, as noted on page 111a, does not derive the halakha that sons precede d
**4 translator-voice verse start** (30)
- arakhin/16.json v1: i.e., Rabba bar Rav Huna says: Any matter that was sai
- bava-batra/7.json v15: i.e., Mar Yenuka and Mar Kashisha, sons of Rav Ḥisda, 
- bava-batra/74.json v9: i.e., a diver [bar amoraei] went into the water to bri
- bava-metzia/115.json v6: This passage in Proverbs is interpreted as follows: The phrase 
- bava-metzia/98.json v10: i.e., the borrower said to the owner: With regard to o
**4b editorial phrases** (33)
- bava-batra/164.json v5: If the holder of the document then tries to erase the original text and write new text in its place, the forgery will
- berakhot/45.json v7: imon ben Pazi said: From where is it derived that the translator who translated the public Torah reading into Aram
- berakhot/45.json v8: This was also taught in a baraita: The translator is not permitted to raise his voice louder than t
- berakhot/45.json v8: han the reader. The converse is also true; and if the translator cannot raise his voice to match that of the reade
- megillah/16.json v18: bbi Abbahu said: At first he spoke to her through the translator, who would interpret on his behalf, because he th
**5 letters+digits mixed** (2380)
- arakhin/13.json v5: self that is taught in the baraita cited earlier (12b): The Jewish people counted seventeen Jubilees fr
- arakhin/13.json v8: s smitten” (Ezekiel 40:1) was a Jubilee Year (see 12a) unless the Jewish people divided Eretz Yisrael f
- arakhin/13.json v30: opinion of Rabbi Meir, as we learned in a mishna (5b): With regard to a gentile, Rabbi Meir says: He i
- arakhin/14.json v3: ith two nations? But isn’t it taught in a mishna (14b): One who raped or seduced a young woman, whether
- arakhin/14.json v28: ands of the purchaser for at least two years (see 29b), as derived from the plural term “years of the c
**5d bad punctuation** (1)
- niddah/39.json v28:  the explanation of Rav Huna, son of Rav Yehoshua. .
**5g stray capital inside word** (27)
- berakhot/15.json v55:  will snow in Tzalmon, on his behalf. Do not read beTzalmon, in Tzalmon, but betzalmavet, in the shadow of de
- berakhot/38.json v10: shetita on Shabbat and drink Egyptian beer [zitom haMitzri], which contains a mixture of a pungent spice in 
- berakhot/4.json v39: Rather, the reason why tehilla leDavid is accorded preference is because it contains bot
- ketubot/106.json v2:  that would later be recorded in the volume Seder deEliyahu, the Order of Elijah. Once Rav Anan did this and 
- ketubot/106.json v3:  this is what the Sages mean when they say: Seder deEliyahu Rabba, the Major Order of Elijah, and Seder Eliya
**5h unbalanced bracket in verse** (1)
- sanhedrin/86.json v13: s that the term in the verse: “From his brethren” (Deuteronomy (24:7), serves to exclude from liabili

### spinoza-ethics/elwes
**1b number glued to word/punct** (1)
- spinoza-ethics/4.json v68: Ov. Met. vii.20, "Video meliora proboque, Deteriora sequor."
**2d Footnote/Note text** (108)
- spinoza-ethics/1.json v58: Note.--In this last proof, I have purposely shown God's
- spinoza-ethics/1.json v65: Note.--The indivisibility of substance may be more easi
- spinoza-ethics/1.json v72: Note.--Some assert that God, like a man, consists of bo
- spinoza-ethics/1.json v90: Note.--Others think that God is a free cause, because h
- spinoza-ethics/1.json v98: Note.--This proposition is also evident from the manner
**3b bare p./pp. ref** (2)
- spinoza-ethics/2.json v174: A Baconian phrase. Nov. Org. Aph. 100. [Pollock, p. 126, n.]
- spinoza-ethics/4.json v225: e Dutch translator into "majoris boni." (Pollock, p. 268, note.)
**3c ALL-CAPS run (3+ words)** (4)
- spinoza-ethics/2.json v1: ON THE NATURE AND ORIGIN OF THE MIND
- spinoza-ethics/3.json v1: ON THE ORIGIN AND NATURE OF THE EMOTIONS
- spinoza-ethics/3.json v212: DEFINITIONS OF THE EMOTIONS
- spinoza-ethics/3.json v294: GENERAL DEFINITION OF THE EMOTIONS
**3d all-caps verse (running head?)** (23)
- spinoza-ethics/1.json v1: DEFINITIONS.
- spinoza-ethics/1.json v13: AXIOMS.
- spinoza-ethics/1.json v21: PROPOSITIONS.
- spinoza-ethics/1.json v156: APPENDIX:
- spinoza-ethics/2.json v1: ON THE NATURE AND ORIGIN OF THE MIND
**4 translator-voice verse start** (1)
- spinoza-ethics/3.json v110: See previous endnote.
**5e odd chars/markup** (3)
- spinoza-ethics/3.json v109: on and Camerer read, "an internal cause." "Honor" = Gloria.
- spinoza-ethics/4.json v180: uggests as alternative readings to 'quod', 'quo' (= whereby) and 'quodque' (= and that).
- spinoza-ethics/4.json v180: dings to 'quod', 'quo' (= whereby) and 'quodque' (= and that).

### epistle-apostles/james-epap
**3b bare p./pp. ref** (1)
- epap/4.json v1:  quoted by Irenaeus (see above, Gospel of Thomas, p. 15). The story is in our texts of the Gospel of Thom
**4b editorial phrases** (2)
- epap/18.json v1: . It is an interpolation, in place of words which the translator did not understand, or found heretical.) But the 
- epap/31.json v1: cross shall they be protected (healed: other Eth. MSS. with spittle by your hands shall his eyes, &c.).
**5e odd chars/markup** (20)
- epap/1.json v1:  We commend you our sons and our daughters in joy <in the grace of God (?)> in the name of God the Fa
- epap/1.json v1:  and our daughters in joy <in the grace of God (?)> in the name of God the Father the Lord of the wor
- epap/21.json v1: nd, who am without flesh and yet have borne flesh <and have grown up like unto you that were born in 
- epap/21.json v1: wn up like unto you that were born in flesh, Eth. >: for to that end am I come, that ye might rise fr
- epap/28.json v1:  given unto us the rest of life and hast given us <joy?> by wonders, unto the confirmation of faith: 
**5h unbalanced bracket in verse** (2)
- epap/17.json v2: ly in the Father and the Father in me, because of (in regard of) the likeness of the form and the pow
- epap/18.json v1: translator did not understand, or found heretical.) But the whole fulfilment of the fulfilment shall 

### argonautica/seaton-arg
**2d Footnote/Note text** (35)
- argonautica/1.json v129: Note. i.e. God of embarcation.
- argonautica/1.json v130: Note. Or, reading ektothen, "they strongly girded the s
- argonautica/1.json v131: Note. i.e. God of the shore.
- argonautica/1.json v132: Note. i.e. The Starting.
- argonautica/1.json v133: Note. Samothrace.
**3b bare p./pp. ref** (1)
- argonautica/4.json v114:  scrapings from skin, apostlengismata; see Strabo p. 224 for this adventure.

### popol-vuh/spence
**1b number glued to word/punct** (1)
- popol-vuh/1.json v4: the father-mother divinities, Xpiyacoc and Xmucane4, disguised for the nonce as sorcerers. These pers
**3 page/print debris** (1)
- popol-vuh/4.json v1: subject of most of this book, and by the time the transcriber reached the twelfth chapter he seems to have tire
**5 letters+digits mixed** (1)
- popol-vuh/1.json v4: ognise the father-mother divinities, Xpiyacoc and Xmucane4, disguised for the nonce as sorcerers. These pers

### dadestan-i-denig/west-dd
**2 bracketed number marker** (8)
- dadestan-i-denig/15.json v2: [1] The reply is this, that the decrease of sin and i
- dadestan-i-denig/90.json v1: ny are they who are without the religion (adinoih)[1], but are made immortal, and for what purpose is t
- dadestan-i-denig/90.json v3: shad [Ashem-yahmai-ushta], son of the same Friyan [1]; the name of one is Fradhakhshto, son of the Khum
- dadestan-i-denig/90.json v4: m occurs the complete perfection of primitive man [1].
- dadestan-i-denig/90.json v6: And through his powerful spirit [2] arose increase of cultivation and the ruler Kay K
**2b footnote symbol/superscript** (1)
- dadestan-i-denig/39.json v5:  ceremony and a particular formula of prayer (see § 27).
**3b bare p./pp. ref** (1)
- dadestan-i-denig/90.json v2: tan K. Anklesaria (PKA), Henning Memorial Volume, p. 12.
**4 translator-voice verse start** (2)
- dadestan-i-denig/49.json v7: Or, because of the teachings of the good and worthy, t
- dadestan-i-denig/50.json v4: Or, otherwise, the greater decision -- and great are t
**5 letters+digits mixed** (1)
- dadestan-i-denig/93.json v11: erpreted as 'the destruction of water' (ap-aosh). I2. He contends, moreover, with the uppermost and lo
**5d bad punctuation** (1)
- dadestan-i-denig/21.json v5: ch they carry is each separately three reeds&mdash;; and it becomes a narrow bridge for the wicked, ev
**5e odd chars/markup** (116)
- dadestan-i-denig/1.json v1: acter, the type of wisdom and standard of ability &mdash; and of whom, moreover, the questions, seeking wis
- dadestan-i-denig/1.json v1: eply of Manuschihar, son of Yudan-Yim, are these: &mdash;
- dadestan-i-denig/1.json v3: elves and our former disciple 2 (lanmanak kâdmôn) &mdash; who is a servant of the sacred beings (yazhdâno) 
- dadestan-i-denig/1.json v3:  reliance upon the good religion of Mazda-worship &mdash; I am equally desirous of that one path of righteo
- dadestan-i-denig/1.json v4:  and that also which he expounded of the religion &mdash; that of him who is intimate in interview and conv
**5f hyphen break "wor- d"** (1)
- dadestan-i-denig/35.json v1: t men, so that there is no bodily existence in it what- ever, and then shall they produce the resurrection, or
**5h unbalanced bracket in verse** (2)
- dadestan-i-denig/78.json v19: sposition, by eulogy and entreaty, or by distress (fangim) and fear and other representations, from t
- dadestan-i-denig/81.json v14:  days, one celebration of all the religious rites (hamak dino in honor of Srosh, and the consecration

### panchasiddhantika/thibaut-ps
**1 bare number mid-sentence** (10)
- panchasiddhantika/1.json v8: Deduct the S'aka-year 427 (i. e., deduct 427 from the number of that S'aka-year for which the 
- panchasiddhantika/1.json v14: o the Saura (Siddhânta) there are in 180000 years 66389 intercalary months and 1045095 omitted lunar days
- panchasiddhantika/13.json v22: There the sun is once seen for 60 nâḍikâs after his rising. The farther (we proceed
- panchasiddhantika/17.json v12:  true planets become visible are 12 for the moon, 19 for Mars, 17 for Mercury, 13 for Jupiter, 11 for 
- panchasiddhantika/17.json v12:  become visible are 12 for the moon, 19 for Mars, 17 for Mercury, 13 for Jupiter, 11 for Venus, 15 for
**2 bracketed number marker** (5)
- panchasiddhantika/10.json v7: Take (1) half the difference of (the diameters of) the ecl
- panchasiddhantika/10.json v7: rs of) the eclipsed and the eclipsing bodies, and (2) the latitude; multiply the square root of the dif
- panchasiddhantika/8.json v6: . e., seventy-two), lessened by eight times three (24); five times six (30); and sixty minus eight times
- panchasiddhantika/8.json v6: essened by eight times three (24); five times six (30); and sixty minus eight times six (12). The last t
- panchasiddhantika/8.json v6: e times six (30); and sixty minus eight times six (12). The last two quantities are to be lessened by on
**4 translator-voice verse start** (1)
- panchasiddhantika/12.json v4: [See the Sanskrit Commentary]. Multiply the ahargaṇa by
**5 letters+digits mixed** (1)
- panchasiddhantika/16.json v7:  the S'îghra of Mercury multiply the ahargaṇa by. J0.0, and divide by 8797. Add the product of the (ac
**5d bad punctuation** (1)
- panchasiddhantika/3.json v27:  rises touching the end of a tithi and another day,. the conjunction is the one, ‘ which touches three
**5e odd chars/markup** (12)
- panchasiddhantika/18.json v11:  of the second one there is half a circumference (= 6s); and in the case of the last one there are 13
- panchasiddhantika/18.json v18: ave sixteen degrees of Taurus minus nine minutes (= 1s 15° 51'); in the case of the second aggregate 
- panchasiddhantika/18.json v19:  thereupon in fifty-six days through 232 minutes (= 3° 52').
- panchasiddhantika/18.json v36:  of Mercury.—Mercury passes within six plus five (= eleven) of the (days forming the) remainder throu
- panchasiddhantika/18.json v70: y 3312; divide (the remainder) by the multiplier (= 29); you thus obtain the days of Mercury.
**5f hyphen break "wor- d"** (3)
- panchasiddhantika/11.json v3: eclination according to their direction. Thus the east- west direction is ascertained; the north and south poi
- panchasiddhantika/15.json v16: The succession of the Lords- of hours and days is not the same on Meru as with us
- panchasiddhantika/16.json v3: 6. The quotients are the entire revolutions; from the- remainders the mean places of the planets are ascertained in

### kant-pure/meiklejohn
**2 bracketed number marker** (10)
- kant-pure/18.json v16: s to be either () doubtful and indemonstrable, or (2) false and impossible. The first is the problemati
- kant-pure/18.json v30: ake, for example, the categories of relation. How (1) a thing can exist only as a subject, and not as a
- kant-pure/18.json v30: f other things, that is, can be substance; or how (2), because something exists, some other thing must 
- kant-pure/18.json v30: , consequently how a thing can be a cause; or how (3), when several things exist, from the fact that on
- kant-pure/18.json v31: ke the pure conceptions of relation, we find that (1) for the purpose of presenting to the conception o
**2b footnote symbol/superscript** (40)
- kant-pure/10.json v1: on of the manifold representations given by Sense § 11.
- kant-pure/10.json v3: ons of conjunction, is not the category of unity (§ 6); for all the categories are based upon logical
- kant-pure/10.json v3: look still higher for this unity (as qualitative, § 8), in that, namely, which contains the ground of
- kant-pure/10.json v4:  the Originally Synthetical Unity of Apperception § 12
- kant-pure/10.json v8: st Principle of all exercise of the Understanding § 13
**3c ALL-CAPS run (3+ words)** (1)
- kant-pure/8.json v48: o renowned among the schoolmen—‘Quodlibet ens est UNUM, VERUM, BONUM.’ Now, though the inferences from this principle 
**5e odd chars/markup** (26)
- kant-pure/12.json v23: ct, more or less, until it vanishes into nothing (= 0 = negatio). Thus there is a relation and connec
- kant-pure/12.json v23: more or less, until it vanishes into nothing (= 0 = negatio). Thus there is a relation and connection
- kant-pure/13.json v10:  condition of time, and as it were says: “A thing = A, which is something = B, cannot at the same tim
- kant-pure/13.json v10: as it were says: “A thing = A, which is something = B, cannot at the same time be non-B.” But both, B
- kant-pure/14.json v17: called axioms, but numerical formulae. That 7 + 5 = 12 is not an analytical proposition. For neither 

### age-of-reason/paine
**1 bare number mid-sentence** (6)
- aor2/1.json v32: ars before the 16th chapter, 266 before the 15th, 245 before the 13th, 195 before the 9th, 90 before th
- aor2/1.json v32: hapter, 266 before the 15th, 245 before the 13th, 195 before the 9th, 90 before the 4th, and 15 years b
- aor2/1.json v32: he 15th, 245 before the 13th, 195 before the 9th, 90 before the 4th, and 15 years before the 1st chapt
- aor2/2.json v11: ife-time of Christ is not included, there are but 27 full generations. To find therefore the average a
- aor2/2.json v11: irst son was born, it is only necessary to divide 1080 by 27, which gives 40 years for each person. As t
**2c asterisks** (4)
- aor2/1.json v115:  the Lord his God be with him, and let him go up. ***
- aor2/1.json v120: *** The last verse in Chronicles is broken abruptly, 
- aor2/2.json v10: 26 Roboam 26 Cosam 27 Solomon 27 Elmodam 28 David * 28 Er 29 Jose 30 Eliezer 31 Jorim 32 Matthat 33 L
- aor2/2.json v11: [NOTE: * From the birth of David to the birth of Christ is
**2d Footnote/Note text** (21)
- aor1/12.json v10: th of this is now too well known even to be told. [NOTE: I cannot discover the source of this statement c
- aor1/12.json v12:  was a corruption of an ancient system of theism. [NOTE by Paine: It is impossible for us now to know at 
- aor1/13.json v4: ndence was declared the fourth of July following. [NOTE: The pamphlet Common Sense was first advertised, 
- aor1/13.json v10: ster of the use of the globes, and of the orrery, [NOTE by Paine: As this book may fall into the bands of
- aor1/13.json v12: e sailed round in the space of about three years. [NOTE by Paine: Allowing a ship to sail, on an average,
**3b bare p./pp. ref** (3)
- aor2/1.json v134:  this slip (“Defence of the Old Testament,” 1797, p. 152). In the original the names are Ash (Arcturus), K
- aor2/1.json v210: nklin, is from Saadi. (See my “Sacred Anthology,” p. 61.) Paine has often been called a “mere scoffer,” b
- aor2/2.json v60: iestley (“Letters to a Philosophical Unbeliever,” p. 75), yet it seems to have been Priestley himself who
**3c ALL-CAPS run (3+ words)** (8)
- aor1/10.json v1: CONCERNING GOD, AND THE LIGHTS CAST ON HIS EXISTENCE AND ATTRIBUTES BY THE BIBLE.
- aor1/10.json v7:  a glorious voice, Forever singing as they shine, THE HAND THAT MADE US IS DIVINE.
- aor1/11.json v19: the arts. He can now provide for his own comfort, AND LEARN FROM MY MUNIFICENCE TO ALL, TO BE KIND TO EACH OTHER.”
- aor1/17.json v1: OF THE MEANS EMPLOYED IN ALL TIME, AND ALMOST UNIVERSALLY, TO DECEIVE THE PEOPLES
- aor1/17.json v37: THE AGE OF REASON - PART II
**3d all-caps verse (running head?)** (3)
- aor1/17.json v30: RECAPITULATION
- aor1/17.json v37: THE AGE OF REASON - PART II
- aor1/17.json v38: PREFACE
**5 letters+digits mixed** (1)
- aor2/1.json v153:  virgin shall conceive, and bear a son (Isa. vii. I4), has been interpreted to mean the person called 
**5d bad punctuation** (2)
- aor2/1.json v85: n of the Israelites into two nations, would, if it,. had been true, have been recorded in both histori
- aor2/1.json v199: as prophecies, they are false. In Ezekiel xxix. 11., speaking of Egypt, it is said, “No foot of man sh
**5h unbalanced bracket in verse** (10)
- aor1/12.json v12:  was a corruption of an ancient system of theism. [NOTE by Paine: It is impossible for us now to know
- aor1/12.json v14: d the word of God is fable and imposition.—Author.]
- aor1/7.json v14: e air and style of poetry, though in translation. [NOTE: As there are many readers who do not see tha
- aor1/7.json v20: ase And weep a deluge for the human race.”—Author.]
- aor2/1.json v93: (mentioned only in Jeremiah............. 629 41 the
**5i suspect OCR word (not in freq list, 1 swap from common word)** (1)
- aor2/2.json v26: retum -> return? | Strange indeed, that an army of saints should retum to life, and nobody know who they were, nor who i

### josephus/whiston
**1b number glued to word/punct** (3)
- antiquities-5/1.json v8:  it from the foundation; and he denounced a curse 3against its inhabitants, if any should desire to r
- antiquities-7/13.json v4: cious to them again. Now it happened that Abraham 24came and offered his son Isaac for a burnt- offeri
- wars-6/2.json v1: t on that very day, which was the seventeenth day 5of Panemus, [Tamuz,] the sacrifice called "the Dai
**2 bracketed number marker** (1)
- antiquities-1/3.json v3: red books, those who then lived having noted down,[15] with great accuracy, both the births and deaths o
**5 letters+digits mixed** (3)
- antiquities-5/1.json v8:  it from the foundation; and he denounced a curse 3against its inhabitants, if any should desire to rebuild 
- antiquities-7/13.json v4: cious to them again. Now it happened that Abraham 24came and offered his son Isaac for a burnt- offering a
- wars-6/2.json v1: t on that very day, which was the seventeenth day 5of Panemus, [Tamuz,] the sacrifice called "the Daily
**5d bad punctuation** (2)
- antiquities-18/5.json v1: the tetrarchy of Philip, joined with Aretas's army.. So Herod wrote about these affairs to Tiberius, w
- wars-4/7.json v2: e sedition and disorder that was in the metropolis,. had the wicked men that were in the country oppor
**5f hyphen break "wor- d"** (76)
- antiquities-1/19.json v7: so many years he had resolved to serve his father-in- law, that, having given a specimen of his virtue, it 
- antiquities-1/3.json v4: ho was born to Lamech when he was one hundred and eighty- two years old, and retained the government nine hundr
- antiquities-1/3.json v7:  should drown the earth every year; so he offered burnt- offerings, and besought God that nature might hereafter go 
- antiquities-1/7.json v1: arity, they make it plain, that in so far as they co- operate to our advantage, they do it not of their own abi
- antiquities-10/11.json v7:  a very great horn growing out of the head of the he- goat, and that when it was broken off, four horns grew

### guide-perplexed/friedlander
**1 bare number mid-sentence** (2)
- part-2/23.json v2: w be as good as their gossip?” (B. T. Baba batra, 115 b). When he supports his view by quoting Sabean s
- part-3/6.json v1: t is contained in the following passage (Ḥagigah, 13 b): “Isaiah saw all that has been seen by Ezekiel
**2 bracketed number marker** (64)
- part-1/30.json v1: wards observed that eating includes two processes—(1) the loss of the food, i.e., the destruction of it
- part-1/30.json v1: destruction of its form, which first takes place; (2) the growth of animals, the preservation of their 
- part-1/74.json v5: ject of which is well understood by philosophers. (1) An infinite series of things, of which the one su
- part-1/74.json v5: hen the other has ceased to exist, is impossible. (2) All accidents have a beginning.—Our opponent, who
- part-1/74.json v5: t by itself, and to prove that it is not eternal. (3) The next proposition which the author of this arg
**2d Footnote/Note text** (3)
- part-1/73.json v31: Note.—Mark, O reader, that if you know the nature of the
- part-2/2.json v3: Note.—It was not my intention when writing this treatise
- part-3/51.json v6: Note.—I have shown you that the intellect which emanates
**3 page/print debris** (2)
- part-1/17.json v1: he Creation in the presence of two” [vide Introd. page 2]. This principle was not peculiar to our Sages; a
- part-1/44.json v1: y” (1 Kings ix. 3), as we have already explained (page 140); “The eyes (ʻene), i.e., the Providence of the L
**3b bare p./pp. ref** (12)
- part-1/42.json v4: en in life are called dead.” (Talm. B. Berakhoth, p. 78). Note this well.
- part-1/54.json v2: thirteen middoth of God (Talm. B. Rosh ha-shanah, p. 17b); they used the term also in reference to man; c
- part-1/70.json v1: n in thy help.” Thus we read in Talm. B. Ḥagigah, p. 12, “The high and exalted dwelleth on ʻarabot, as it
- part-1/71.json v1: en to all men, as we have already stated (Introd. p. 2, and I. chap, xxxi.), only the subjects taught in
- part-2/19.json v9: d good in all cases, as I have already explained (p. 174). More forcible still is the following objection:
**4 translator-voice verse start** (5)
- introduction/2.json v14: See how beautifully the conditions of a good simile ar
- part-1/58.json v1: This chapter is even more recondite than the preceding. Know th
- part-2/30.json v8: This verse shows clearly that the stars, the sun, and the moo
- part-3/41.json v18: This section contains also the law concerning preparing “a plac
- part-3/53.json v1: This chapter treats of the meaning of three terms which we find
**4b editorial phrases** (204)
- part-1/2.json v1: (Isaiah xxxviii. 8). “Open ears, he heareth not” (ibid. xlii. 20), similar in sense to the verse, “Which 
- part-1/32.json v5: ep thy foot when thou goest to the house of God” (ibid. v. 1). The same subject is alluded to in the word
- part-1/37.json v4: ld, “And thou shalt see that which is behind me” (ibid.), i.e., beings, from which, as it were, I turn aw
- part-1/67.json v2: Our Sages, and some of the Commentators, took, however, nuaḥ in its primary sense “to res
- part-1/69.json v2: ntical with His essence,” as will be shown below (ibid.). In this sense God is called the End of all ends
**5 letters+digits mixed** (23)
- part-1/30.json v4: e.g., “Come, eat fat meat at Raba’s” (Baba Bathra 22a); comp. “All expressions of ‘eating’ and ‘drinkin
- part-1/34.json v3: d to a higher degree of perfection” (B. T. Succah 45a). There are many things which obstruct the path t
- part-1/36.json v5: e in the custom of their fathers.” (T. B. Hullin, 13a) You will perhaps say that the literal interpreta
- part-1/54.json v2: rteen middoth of God (Talm. B. Rosh ha-shanah, p. 17b); they used the term also in reference to man; co
- part-2/30.json v9:  in reality, for they say (Babyl. Talmud, Ḥagigah 14b) “Four entered the paradise,” etc. R. Akiba said 

### star-names/allen-sn
**1 bare number mid-sentence** (55)
- star-names/10.json v22: Argelander catalogued 82 naked-eye stars in Aquila, including those of Ant
- star-names/100.json v35: e fact that, according to Argelander, it contains 121 visible to the naked yes; 188, according to Heis.
- star-names/100.json v167:  the Hungarians, who, Grimm says, have originated 280 native names for stars, called the Pleiades Fiast
- star-names/100.json v268: ng seven diameters, shows 57; Hooke, in 1664, saw 78 with the best telescope of his day; Swift sees 30
- star-names/100.json v268: 78 with the best telescope of his day; Swift sees 300 with his 4½‑inch, and 600 with his 16‑inch; and W
**1b number glued to word/punct** (44)
- star-names/100.json v88: by Riccioli, with the Kīmāh of the Book of Job, ix.9.
- star-names/100.json v136: ng taken by the poet from the Book of Job, xxxviii.31, in the Authorized Version, that some have though
- star-names/100.json v157: at its word "Pleiades" in the Book of Job, xxxviii.31:
- star-names/100.json v171: aker's Commentary on the 2d Book of the Kings xvii.30, where the words are shown to be intended for the
- star-names/104.json v13:  cords, mentioned in the 1st Book of Samuel, xviii.6. This same figure, for the three bright stars of 
**2 bracketed number marker** (1)
- star-names/63.json v47: t marked the pole, — this was 12000 to 11000 B.C. (1), — and Lockyer, that it was the orientation point
**2b footnote symbol/superscript** (1)
- star-names/113.json v52: arre and therefore called the Bow of the battell, ¶ Zach. 9.10. (battle-bow) & 10.4 (id). The Bow tha
**2c asterisks** (3)
- star-names/22.json v28: Thence down amain / * * * / As deep as Capricorn.
- star-names/91.json v26: In the south is the Sieve / Idly showing its mouth / * * * * * / But it is of no use to sift;
- star-names/91.json v28: north is the Ladle / Raising its handle to the west / * * * * * / But it lades out no liquor;
**3 page/print debris** (2)
- star-names/20.json v121: l Furud, the Bright Single Ones, or, perhaps by a transcriber's error, from Al Ḳurūd, the Apes, referring to th
- star-names/51.json v57: ω, a 4th‑magnitude double, by some early transcriber's error, is now given as Cujam, from Caiam, the a
**4 translator-voice verse start** (18)
- star-names/1.json v45: Professor D'Arcy Wentworth Thompson's Glossary of Greek Bird
- star-names/1.json v48: Professor Richard J. H. Ottheil, of Columbia University, has
- star-names/109.json v149: Professor Whitney tells us that to these stars the ancient a
- star-names/113.json v53: It will be remembered that Minsheu's was a polyglot dictionar
- star-names/12.json v80: See discovered, in 1897, a 15th‑magnitude bluish compa
**4b editorial phrases** (15)
- star-names/100.json v180: like the word of ancient Greece. Miles Coverdale, the translator in 1535 of the first complete English Bible, had 
- star-names/109.json v63: rhythmical, from the interest that we all feel in the translator as an astronomer, although but little known as a 
- star-names/110.json v32: tles with Ezra, a blunder in some connection with the commentator Aben Ezra, whom he often cited as an authority; s
- star-names/111.json v96: ing in the ḣimār, or "skirt," of the garment; but the translator of the Latin edition of 1515, missing the point a
- star-names/15.json v73: sign at the times of his rising and setting, — as the original has it:
**5 letters+digits mixed** (8)
- star-names/109.json v99: ly treated under Ursa Minor; and Vespucci, in his 3a Lettera, wrote of the two Bears:
- star-names/110.json v29: then a common name, for it appeared in Vespucci's 3a Lettera as Elcorno, his editor erroneously explai
- star-names/18.json v43: ervation was made on September 3, B.C. 240, about 18h on the meridian of Alexandria.
- star-names/27.json v10: rent asterisms. Those in the head, α, γ, δ, λ, μ, ξ1and ξ2, were Al Kaff al Jidhmah, the Part of a Hand, 
- star-names/31.json v15: Thompson writes in his Glossary, p134, that
**5c Greek/Cyrillic inside word** (14)
- star-names/10.json v3:  of about 1200 B.C., and known on the tablets as Idχu Zamama, the Eagle, the Living Eye.
- star-names/10.json v29: at long antecedent to this it was the Euphratean Idχu, the Eagle, or Erigu, the Powerful Bird, inscrip
- star-names/109.json v143:  in the early astronomy and mythology of Egypt. Mesχet seems to have been their designation, and speci
- star-names/18.json v6: of the cuneiform title; others being Puluk‑ku and χas, Division, possibly referring to the solstitial 
- star-names/22.json v23:  without doubt identified it with the Assyrian Munaχa, the Goat-Fish; and we see other probable names 
**5d bad punctuation** (6)
- star-names/100.json v210: r, / Surging forth its silver flame / Through eternity,... Alcyone! / — Archibald Lampman's Alcyone.
- star-names/109.json v158:  them to stande ryght south, fygured in this maner,. We judged them to bee the chariotte or wayne of t
- star-names/109.json v176: The 11th‑magnitude companion,.97 of a second away, was discovered by Burnham in 
- star-names/13.json v73: of Œcumenius. The heathen Manilius similarly wrote,... nostrumque parentem Stirps sua, to prove the im
- star-names/15.json v92: Arthurus is a signe made of VII starres,... but properly Arthurus is a sterre sette behynde
**5e odd chars/markup** (14)
- star-names/100.json v25:  century, said that the Amazon Indians saw in the > of the Hyades the head of a bull; while Goguet mo
- star-names/113.json v7: d: 45. Akkadian Hid tsirra, Assyrian Nahru tsiri, = "River-of-the-Snake." Thus Hiddagal, "River" + "g
- star-names/113.json v7: r-of-the-Snake." Thus Hiddagal, "River" + "great" = Hiddekel (Genesis ii.14). 46. Ak. Hid turra An ga
- star-names/113.json v7: Ak. Hid turra An gal, As. Nahru markasi Ili rabi, = "River-of-the-cord-of-the‑God great." 47. Ak. Hid
- star-names/113.json v7: eat." 47. Ak. Hid zuab gal, As. Nahru Apshi rabi, = "River-of-the‑Abyss great."

### yoga-sutras/vivekananda
**5f hyphen break "wor- d"** (5)
- ys/1.json v12: Their control is by practice and non- attachment.
- ys/1.json v15: heard, and which wills to control the objects, is non- attachment.
- ys/1.json v19:  extreme non-attachment) becomes the cause of the re- manifestation of the gods and of those that become merged in na
- ys/2.json v25: ere is absence of junction, which is the thing-to-be- avoided; that is the independence of the seer.
- ys/3.json v43: een the Akasha and the body and becoming light as cotton- wool etc., through meditation on them, the Yogi goes t

### beyond-good-evil/zimmern
**2d Footnote/Note text** (7)
- beyond-good-evil/2.json v4: ecially when one thinks and lives gangasrotogati [Footnote: Like the river Ganges: presto.] among those only
- beyond-good-evil/2.json v4:  who think and live otherwise--namely, kurmagati [Footnote: Like the tortoise: lento.], or at best "froglike
- beyond-good-evil/2.json v4: se: lento.], or at best "froglike," mandeikagati [Footnote: Like the frog: staccato.] (I do everything to be
- beyond-good-evil/5.json v1:  says (page 136 of the Grundprobleme der Ethik), [Footnote: Pages 54-55 of Schopenhauer's Basis of Morality,
- beyond-good-evil/7.json v19: in and give it so much "milk of pious sentiment" [FOOTNOTE: An expression from Schiller's William Tell, Act 
**3 page/print debris** (1)
- beyond-good-evil/5.json v1: children and old wives: "The principle," he says (page 136 of the Grundprobleme der Ethik), [Footnote: Pages
**3c ALL-CAPS run (3+ words)** (114)
- beyond-good-evil/1.json v1: LUE of this Will. Granted that we want the truth: WHY NOT RATHER untruth? And uncertainty? Even ignorance? The pro
- beyond-good-evil/1.json v2: uth." The fundamental belief of metaphysicians is THE BELIEF IN ANTITHESES OF VALUES. It never occurred even to the wariest of them to
- beyond-good-evil/1.json v4: be a renunciation of life, a negation of life. TO RECOGNISE UNTRUTH AS A CONDITION OF LIFE; that is certainly to impugn 
- beyond-good-evil/1.json v4: fe, a negation of life. TO RECOGNISE UNTRUTH AS A CONDITION OF LIFE; that is certainly to impugn the traditional idea
- beyond-good-evil/1.json v6:  furnishes a decided and decisive testimony as to WHO HE IS,--that is to say, in what order the deepest impul
**3d all-caps verse (running head?)** (3)
- beyond-good-evil/7.json v18: SANS GENIE ET SANS ESPRIT!
- beyond-good-evil/7.json v28: SEVEN APOPHTHEGMS FOR WOMEN
- beyond-good-evil/9.json v41: FROM THE HEIGHTS
**4b editorial phrases** (1)
- beyond-good-evil/2.json v5: ch, and was versed in many things; he who was not the translator of Bayle to no purpose, who took refuge willingly
**5 letters+digits mixed** (3)
- beyond-good-evil/4.json v4: 65A. We are most dishonourable towards our God: he is
- beyond-good-evil/4.json v13: 73A. Many a peacock hides his tail from every eye--an
- beyond-good-evil/7.json v36: 237A. Woman has hitherto been treated by men like bird

### alexandra/mair-lyc
**5f hyphen break "wor- d"** (2)
- alexandra/1.json v2: l trace her paths of devious speech, striking the starting- point like winged runner.
- alexandra/8.json v1: e an ordinance for the women of the land to mourn the- nine-cubit hero, third in descent from Aeacus and Dori
**5h unbalanced bracket in verse** (1)
- alexandra/5.json v2: the ground. But against him the undaunted ram shal] butt a second blow, hurling the headstone of the 

### metamorphoses/riley
**1b number glued to word/punct** (3)
- metamorphoses/7.json v679: =12mo., well bound in Half Leather.=
- metamorphoses/7.json v700: y vary; the cited passage may also be found as iii.58 or iii.145 I.XIII: the wild beasts alone [beast] 
- metamorphoses/7.json v700: e cited passage may also be found as iii.58 or iii.145 I.XIII: the wild beasts alone [beast] I.XVI Exp: 
**2 bracketed number marker** (2)
- metamorphoses-2/8.json v105: : Notes 36-63: printed as 35*, 36-62 Note 51: tag (50) missing in text Bk. XII: Notes 49-55: 49 omitted,
- metamorphoses-2/8.json v105: es 9-11: 9 omitted, printed as 10-12 Note 10: tag (11) missing in text Notes 12-33: 13 omitted, printed 
**2b footnote symbol/superscript** (24)
- metamorphoses/7.json v729: 1); other pages were not affected. Bk. IV, note 17*. The footnote tag was numbered as a second 17; th
- metamorphoses/7.json v731: lications in the sequence, usually in the form “17*”. In this e-text, footnotes have been renumbered 
- metamorphoses/7.json v732: Interpolations: Bk. I: 51*, 67* Bk. II: 4*, 71* Bk. III: 72*, 88* Bk. IV: 17
- metamorphoses/7.json v732: Interpolations: Bk. I: 51*, 67* Bk. II: 4*, 71* Bk. III: 72*, 88* Bk. IV: 17*, 37
- metamorphoses/7.json v732: Interpolations: Bk. I: 51*, 67* Bk. II: 4*, 71* Bk. III: 72*, 88* Bk. IV: 17*, 37*, 77* Bk. 
**2c asterisks** (24)
- metamorphoses/7.json v729: 1); other pages were not affected. Bk. IV, note 17*. The footnote tag was numbered as a second 17; th
- metamorphoses/7.json v731: lications in the sequence, usually in the form “17*”. In this e-text, footnotes have been renumbered 
- metamorphoses/7.json v732: Interpolations: Bk. I: 51*, 67* Bk. II: 4*, 71* Bk. III: 72*, 88* Bk. IV: 17
- metamorphoses/7.json v732: Interpolations: Bk. I: 51*, 67* Bk. II: 4*, 71* Bk. III: 72*, 88* Bk. IV: 17*, 37
- metamorphoses/7.json v732: Interpolations: Bk. I: 51*, 67* Bk. II: 4*, 71* Bk. III: 72*, 88* Bk. IV: 17*, 37*, 77* Bk. 
**2d Footnote/Note text** (83)
- metamorphoses/7.json v696: ncluding name forms; Greek; punctuation; line and footnote numbering. Abbreviations in the form “II.XIV Exp”
- metamorphoses/7.json v698: eak and can easily be mistaken for an error I.XII Footnote 82, Pope quotation McKay reads “trembling dove” a
- metamorphoses/7.json v698:  both editions normally use “carcase(s)” II.I and Footnote 16: Hæmus [Hœmus] II.I Exp: Herse, the daughter o
- metamorphoses/7.json v698: xp: Herse, the daughter of Cecrops (Hersa) II.III Footnote 57: 2 Kings, xx. 11 [xx. 7] II.XIV Exp: which Hes
- metamorphoses/7.json v698:  Exp: which Hesychius calls ... [Hesychus] III.IV Footnote 62: ... Æneid (l. 620) [l. 260] IV.I Footnote 3: 
**3 page/print debris** (8)
- metamorphoses/7.json v689: Transcriber’s Note on the Text:
- metamorphoses/7.json v690: in 1851 as part of Bohn’s Classical Library. This e-text, covering Books I-VII, uses material from two rep
- metamorphoses/7.json v693: The McKay edition was the “base” of the e-text. The scanned, proofread text was computer-checked
- metamorphoses/7.json v695: Errors and Anomalies noted by transcriber
- metamorphoses/7.json v729: this page were printed as 66-69 instead of 76-79 (e-text note numbers 78-81); other pages were not affecte
**3b bare p./pp. ref** (6)
- metamorphoses/7.json v698: le too many) VII.IV Footnote 89: the Explanation, p. 242 / p. 270 final paragraph of the Explanation of Fa
- metamorphoses/7.json v698: ny) VII.IV Footnote 89: the Explanation, p. 242 / p. 270 final paragraph of the Explanation of Fable VII.I
- metamorphoses-2/2.json v49: rcules is given by Buttmann (Mythologus, vol. i., p. 246). Though acknowledging that Perseus, Theseus, and
- metamorphoses-2/3.json v108: . He says (Mythology of Ancient Greece and Italy, p. 109)-- “The tale of Adonis is apparently an Eastern m
- metamorphoses-2/3.json v109: e too readily acquiesced in. Lobeck (Aglaophamus, p. 691), for example, asks, with some appearance of reas
**3c ALL-CAPS run (3+ words)** (21)
- metamorphoses/7.json v11: BOOK THE FIRST.
- metamorphoses/7.json v157: BOOK THE SECOND.
- metamorphoses/7.json v197: FABLES VI AND VII. [II.466-550]
- metamorphoses/7.json v258: BOOK THE THIRD.
- metamorphoses/7.json v340: BOOK THE FOURTH.
**3d all-caps verse (running head?)** (252)
- metamorphoses/7.json v2: INTRODUCTION.
- metamorphoses/7.json v10: THE METAMORPHOSES.
- metamorphoses/7.json v11: BOOK THE FIRST.
- metamorphoses/7.json v12: THE ARGUMENT. [I.1-4]
- metamorphoses/7.json v14: FABLE I. [I.5-31]
**4 translator-voice verse start** (2)
- metamorphoses-2/8.json v48: Or, as when Romulus once saw his lance, fixed in the P
- metamorphoses-2/8.json v49: Or, {as} when Cippus beheld his horns in the water of 
**4b editorial phrases** (3)
- metamorphoses/7.json v694: ote that the title page of the Bell edition lists the translator as “Henry T. Riley, B.A.”, while the McKay editio
- metamorphoses/7.json v699: d non-trivial because they indicate text added by the translator, not present in the Latin original.
- metamorphoses/7.json v731: In the original text-- both editions-- footnote numbers began from 1 i
**5d bad punctuation** (1)
- metamorphoses/7.json v726: uotes for Biblical citation III.III: Thoüs, [Thoüs,,] IV.II: and he, no longer delaying [and, he,] --:
**5e odd chars/markup** (8)
- metamorphoses/7.json v679: =12mo., well bound in Half Leather.=
- metamorphoses/7.json v679: =12mo., well bound in Half Leather.=
- metamorphoses/7.json v680: =Price reduced to $1.50 each. Postpaid to any addre
- metamorphoses/7.json v680: ce reduced to $1.50 each. Postpaid to any address.=
- metamorphoses/7.json v685: =S. Austin Allibone, the distinguished author, writ
**5h unbalanced bracket in verse** (3)
- metamorphoses/7.json v59: rs, Mercurius, Jovis, Neptunus, Vulcanus, Apollo.’]
- metamorphoses/7.json v113: Martial, and Gratian in his Cynegeticon, ver. 203.]
- metamorphoses/7.json v524: ermes, Vesta, Diana, Ceres, Juno, Minerva, Venus.’]

### second-treatise/locke
**2 bracketed number marker** (7)
- second-treatise/1.json v3: (1). That Adam had not, either by natural right of fa
- second-treatise/1.json v4: (2). That if he had, his heirs, yet, had no right to 
- second-treatise/1.json v5: (3). That if his heirs had, there being no law of nat
- second-treatise/1.json v6: (4). That if even that had been determined, yet the k
- second-treatise/19.json v5: (1). A single hereditary person, having the constant,
**2b footnote symbol/superscript** (4)
- second-treatise/15.json v4: whom mankind can have neither society nor security*. And thus captives, taken in a just and lawful wa
- second-treatise/7.json v16: betwixt them, there they are still in the state of* nature, and under all the inconveniencies of it, 
- second-treatise/7.json v20: overnment has no other end but the preservation of* property) could never be safe nor at rest, nor th
- second-treatise/8.json v20: ment: yet, when ambition and luxury in future ages* would retain and increase the power, without doin
**2c asterisks** (22)
- second-treatise/11.json v1:  which is absolutely necessary to its being a law,* the consent of the society, over whom no body can
- second-treatise/11.json v2: (*The lawful power of making laws to command whole p
- second-treatise/11.json v5: enslave, or designedly to impoverish the subjects.* The obligations of the law of nature cease not in
- second-treatise/11.json v6: (*Two foundations there are which bear up public soc
- second-treatise/11.json v7: lgated standing laws, and known authorized judges:* for the law of nature being unwritten, and so no 
**3c ALL-CAPS run (3+ words)** (2)
- second-treatise/2.json v8:  mischief. And in the case, and upon this ground, EVERY MAN HATH A RIGHT TO PUNISH THE OFFENDER, AND BE EXECUTIONE
- second-treatise/2.json v8:  the case, and upon this ground, EVERY MAN HATH A RIGHT TO PUNISH THE OFFENDER, AND BE EXECUTIONER OF THE LAW OF NATURE.
**3d all-caps verse (running head?)** (3)
- second-treatise/1.json v1: GOVERNMENT
- second-treatise/12.json v1: COMMON-WEALTH.
- second-treatise/19.json v49: FINIS.
**4b editorial phrases** (3)
- second-treatise/11.json v3: , of what kind so ever, are available by consent. Ibid.)
- second-treatise/11.json v9: to any thing inconvenient doth seem unreasonable. Ibid. l. i. sect. 10.)
- second-treatise/7.json v22: -rule each several part of the same body. Hooker, ibid.)
**5 letters+digits mixed** (3)
- second-treatise/16.json v21:  a thousand acres for his life, under the rent of 50_l. or 500_l. per ann. has not the one of these a ri
- second-treatise/16.json v21: nd acres for his life, under the rent of 50_l. or 500_l. per ann. has not the one of these a right to his
- second-treatise/5.json v22: mankind receives from the one in a year, is worth 5l. and from the other possibly not worth a penny, i
**5e odd chars/markup** (2)
- second-treatise/16.json v21:  thousand acres for his life, under the rent of 50_l. or 500_l. per ann. has not the one of these a r
- second-treatise/16.json v21: acres for his life, under the rent of 50_l. or 500_l. per ann. has not the one of these a right to hi
**5h unbalanced bracket in verse** (4)
- second-treatise/11.json v2: (*The lawful power of making laws to command whole 
- second-treatise/11.json v3: what kind so ever, are available by consent. Ibid.)
- second-treatise/11.json v8: (*Human laws are measures in respect of men whose a
- second-treatise/11.json v9: ient doth seem unreasonable. Ibid. l. i. sect. 10.)

### tetrabiblos/ashmand-tb
**1 bare number mid-sentence** (15)
- tetrabiblos/1.json v34: Note (p. xxii). The French say 813, but 827 is the date given by English chronologists.
- tetrabiblos/1.json v37: re may have been an error of the press in stating 1654 instead of 1635, which seems probable, as the edi
- tetrabiblos/42.json v11: nely illustrated in Virgil's 1st Georgic, vide I, 433 et infra: "Sol quoque et exoriens et cum se condi
- tetrabiblos/57.json v2: int of Gemini be distant from the said mid-heaven 140 equatorial times. Now, since the first point of A
- tetrabiblos/57.json v2:  the earth, is 148 times; and as 148 times exceed 102 by 46, the succeeding place will consequently dev
**1b number glued to word/punct** (8)
- tetrabiblos/1.json v37:  et præcipuorum e reliquis locorum. Norimb. 1535, 4to.--Hinc cum versione Phil. Melancthonis, qui in 
- tetrabiblos/1.json v37:  Græci quam Latini textus emendasse. Basil, 1553, 8vo.--Latine pridem verterat Ægidius Tebaldinus, si
- tetrabiblos/1.json v37: confectâ. Vertit et Antonius Gogava, Lovan. 1548, 4to; Patavii, 1658, 12mo; Pragæ, 1610, 12mo. Commen
- tetrabiblos/1.json v37: Antonius Gogava, Lovan. 1548, 4to; Patavii, 1658, 12mo; Pragæ, 1610, 12mo. Commentario illustravit Hie
- tetrabiblos/1.json v37: van. 1548, 4to; Patavii, 1658, 12mo; Pragæ, 1610, 12mo. Commentario illustravit Hieron. Cardanus prior
**2b footnote symbol/superscript** (2)
- tetrabiblos/1.json v37: s will furnish information:-- "Lib. IV. Cap. XIV. §4. Τετραβιβλος, Συνταξις Μαθηματικη Quadripartitum
- tetrabiblos/31.json v31: Notes on Grotius de Verit. Relig. Christ. Lib. 2, §2.
**2c asterisks** (20)
- tetrabiblos/1.json v21:  of the men and women to whom they were dedicated *1; and in the beginning of the reign of Nabonassar
- tetrabiblos/1.json v21: r Zerdusht, reigned Gushtasp, the son of Lohrasp, *2 a very p. xiii powerful prince; and that in his 
- tetrabiblos/1.json v21: astrology at Bagdad, in the Caliphate of Almamoum *3) became wonderfully famous. He wrote expressly f
- tetrabiblos/1.json v21: ent Universal History, vol. 5, pp. 415 to 419. xi:*1 It is maintained by astrologers, that the planet
- tetrabiblos/1.json v21: personages whose names they respectively bear. xi:*2 This seems to be a mistake of the Arabian author
**3 page/print debris** (1)
- tetrabiblos/34.json v4: Note (p. 53). As shown in the Table at page 51.
**3b bare p./pp. ref** (337)
- tetrabiblos/1.json v21: rom the priests of Ægypt.'"--Newton's Chronology, pp. 251, 252. Again, in p. 327: "The practice of observin
- tetrabiblos/1.json v21: .'"--Newton's Chronology, pp. 251, 252. Again, in p. 327: "The practice of observing the stars began in Æg
- tetrabiblos/1.json v21: ; and it further appears, by Newton's Chronology, p. 347, that Zoroaster (although the æra of his life has
- tetrabiblos/1.json v21:  whom the said Hystaspes was Master. Newton adds, p. 352, that "about the same time with Hystaspes and Zor
- tetrabiblos/1.json v21:  Scripture.]"--Ancient Universal History, vol. 5, pp. 415 to 419. xi:*1 It is maintained by astrologers, th
**3c ALL-CAPS run (3+ words)** (5)
- tetrabiblos/17.json v2: s to say, into halves, AFC, CFB, and into thirds, AFD, DFE, EFB: there will then be provided for the third part (
- tetrabiblos/42.json v9: END OF BOOK II
- tetrabiblos/61.json v13: END OF THE THIRD BOOK
- tetrabiblos/73.json v9: TABLE OF LATITUDES, AS SHOWN BY THE DURATION OF THE LONGEST DAY
- tetrabiblos/74.json v101: END OF THE CENTILOQUY
**3d all-caps verse (running head?)** (5)
- tetrabiblos/42.json v9: END OF BOOK II
- tetrabiblos/61.json v13: END OF THE THIRD BOOK
- tetrabiblos/71.json v21: THE END
- tetrabiblos/73.json v9: TABLE OF LATITUDES, AS SHOWN BY THE DURATION OF THE LONGEST DAY
- tetrabiblos/74.json v101: END OF THE CENTILOQUY
**4b editorial phrases** (7)
- tetrabiblos/1.json v10: erences have been also had to various editions of the original text, in order to ascertain the proper acceptation of 
- tetrabiblos/1.json v10: in 1541; the other by itself at Perugio, in 1646. The Translator has devoted all this extreme care and attention t
- tetrabiblos/1.json v16: reat Construction" was translated into Latin from the original text; and this important service was rendered to scien
- tetrabiblos/1.json v27: liar merit. It professes to be a translation from the original text of Ptolemy; and so likewise does the translation 
- tetrabiblos/31.json v27: The following passage also occurs in this part of the original text:--προσ δε τασ συνουσιας των αψενικων ανακινουμενο
**5c Greek/Cyrillic inside word** (1)
- tetrabiblos/47.json v14: Note (p. 78). Δορυφορια·This word has been heretofore rendered "satellitium
**5d bad punctuation** (3)
- tetrabiblos/60.json v13: , faithless, injudicious, inconsiderate, senseless,. and officious; inculpators, prodigals, triflers, 
- tetrabiblos/64.json v2: t stars with the angles above the earth, be dexter,. But, when both luminaries may not be found in mas
- tetrabiblos/70.json v20: Note (p. 136). . Vide note 3 in p. 135.
**5e odd chars/markup** (873)
- tetrabiblos/1.json v19: ♈  |  Aries  |  ♎  |  Libra / ♉  |  Taurus  |  ♏  |  Sco
- tetrabiblos/1.json v19: ♈  |  Aries  |  ♎  |  Libra / ♉  |  Taurus  |  ♏  |  Scorpio / ♊  | 
- tetrabiblos/1.json v19: ♈  |  Aries  |  ♎  |  Libra / ♉  |  Taurus  |  ♏  |  Scorpio / ♊  |  Gemin
- tetrabiblos/1.json v19: ♈  |  Aries  |  ♎  |  Libra / ♉  |  Taurus  |  ♏  |  Scorpio / ♊  |  Gemini  |  ♐  |  
- tetrabiblos/1.json v19: ♈  |  Aries  |  ♎  |  Libra / ♉  |  Taurus  |  ♏  |  Scorpio / ♊  |  Gemini  |  ♐  |  Sagittarius
**5h unbalanced bracket in verse** (1)
- tetrabiblos/73.json v16: Note (p. 149). For example, / Diurnal horary times of the 

### meditations/long
**3 page/print debris** (3)
- med/4.json v20: urple, a lyre, a little knife, a flower, a shrub? [Illustration: INTERIOR OF THE PARTHENON]
- med/5.json v8: n a manner triest to put anything out of the way. [Illustration: THE CAPITOL AND TEMPLE OF JUPITER]
- med/9.json v21: change of thy whole life a thing to be afraid of. [Illustration: THE FORUM]
**3c ALL-CAPS run (3+ words)** (2)
- med/4.json v20: a little knife, a flower, a shrub? [Illustration: INTERIOR OF THE PARTHENON]
- med/5.json v8: st to put anything out of the way. [Illustration: THE CAPITOL AND TEMPLE OF JUPITER]
**4 translator-voice verse start** (2)
- med/12.json v10: See what things are in themselves, dividing them into 
- med/8.json v44: See that thou secure this present time to thyself: for
**5e odd chars/markup** (12)
- med/1.json v7: mnêmata emautô diaphylaxai tês ekeinou dianoias] (_Ep. ad. Gell_.)
- med/1.json v7: ô diaphylaxai tês ekeinou dianoias] (_Ep. ad. Gell_.)
- med/11.json v31: And my heart laughed within. _Odyssey_, ix. 413.
- med/11.json v31: And my heart laughed within. _Odyssey_, ix. 413.
- med/11.json v32: ue they will curse, speaking harsh words. HESIOD, _Works and Days_, 184.

### summa/dominican
**1 bare number mid-sentence** (11)
- summa-1-2/32.json v4: ejoice. Hence Augustine says in De Civ. Dei xxii, 31 that "oftentimes in joy we call to mind sad thing
- summa-1-2/37.json v1: sideration, wherefore it is stated in Ethic. vii, 11 that "in the moment of sexual pleasure, a man can
- summa-1-2/58.json v2: ctual. / On the contrary, It is stated in Ethic. i, 13 that "there are two kinds of virtue: some we call
- summa-2-2/44.json v5: , but "with thy whole mind" is added. Yet in Mark 12 we find all four, viz. "with thy whole heart," an
- summa-3/89.json v3: ; because as Gregory says (Hom. de centum Ovibus, 34 in Evang.), "those who acknowledge themselves to 
**2 bracketed number marker** (689)
- summa-1/108.json v5: "Archangels" in the canonical epistle of St. Jude (9), and the name "Angels" is found in many places of
- summa-1/113.json v3: y the lowest order. / On the contrary, In the Psalm (90) the guardianship of men is attributed to the ange
- summa-1/8.json v3: he contrary, A gloss on the Canticle of Canticles (5) says that, "God by a common mode is in all things
- summa-1-2/19.json v10: ne will, as to the thing willed. / On the contrary, (1) On Ps. 32:1, "Praise becometh the upright," a glo
- summa-1-2/19.json v10: erefore everyone is bound to will what God wills. / (2) Moreover, the will takes its form from the object
**2b footnote symbol/superscript** (45)
- summa-1/48.json v5: Whether Evil Is Adequately Divided into Pain* and Fault? / Objection 1: It would seem that evil i
- summa-1/5.json v6: ther Goodness Is Rightly Divided into the Virtuous*, the Useful and the Pleasant? / Objection 1: It see
- summa-1/57.json v5: at great mystery of godliness appeared unto angels*." Therefore the angels know the mysteries of grac
- summa-1-2/106.json v3: s own Son, in the likeness of sinful flesh, of sin* hath condemned sin in the flesh, that the justifi
- summa-1-2/61.json v5:  are fourfold: In the first place there are social* virtues; secondly, there are perfecting virtues; 
**2c asterisks** (64)
- summa-1/48.json v5: Whether Evil Is Adequately Divided into Pain* and Fault? / Objection 1: It would seem that evil i
- summa-1/5.json v6: ther Goodness Is Rightly Divided into the Virtuous*, the Useful and the Pleasant? / Objection 1: It see
- summa-1/57.json v5: at great mystery of godliness appeared unto angels*." Therefore the angels know the mysteries of grac
- summa-1-2/106.json v3: s own Son, in the likeness of sinful flesh, of sin* hath condemned sin in the flesh, that the justifi
- summa-1-2/61.json v5:  are fourfold: In the first place there are social* virtues; secondly, there are perfecting virtues; 
**3 page/print debris** (1)
- summa-3/46.json v9: t this discrepancy is due to the error of a Greek transcriber: since the characters employed by them to represe
**3c ALL-CAPS run (3+ words)** (8)
- summa-1/119.json v2: y Ghost. For "such a birth was becoming to Him,", WHO IS ABOVE ALL GOD FOR EVER BLESSED. Amen.
- summa-1-2/70.json v4:  clear from what has been said. / EVIL HABITS, i.e. VICES AND SINS (QQ. 71-89)
- summa-3/26.json v2: nse He is called the Mediator of God and men. / ST. THOMAS AND THE IMMACULATE CONCEPTION (EDITORIAL NOTE) / The privilege of the Virgin-Moth
- summa-3/26.json v2: f her Son may be seen from the following diagram: / THE LAW AND COURSE OF ORIGINAL SIN. / [The following content was presented in the form
- summa-3/26.json v2: a three-column table in the original.] / [COLUMN 1] UNDER THE LAW. / All descendants from Adam. / Spring from Adam mate
**4b editorial phrases** (38)
- summa-1/113.json v5: ime of birth. The latter opinion Jerome approves (loc. cit.), and with reason. For those benefits which are 
- summa-1/19.json v3: lined to one or the other by some other power, as the Commentator says in Phys. ii. If, then, the Will of God is in
- summa-1/24.json v2: the knowledge of predestination, as stated above (ibid.). But predestination does not regard the life of 
- summa-1/3.json v5: ber. But God is the measure of all substances, as the Commentator shows (Metaph. x). Therefore God is in the genus 
- summa-1/4.json v2: s universally perfect, because He lacks not (says the Commentator, Metaph. v) any excellence which may be found in 
**5d bad punctuation** (19)
- summa-1-2/107.json v2: lt be perfect, go, sell whatsoever thou hast," etc.. / Reply Obj. 1: The New Law does not void observanc
- summa-1-2/68.json v1: ity of the mind, whereby we lead a good life," etc.. Likewise the definition of a gift can apply to th
- summa-1-2/74.json v7: ternal law," as Augustine states (De Trin. xii, 7).. But sometimes consent is given to an act, without
- summa-2-2/118.json v1: y, under which all external goods may be comprised.. Now it is not a sin to desire external goods: sin
- summa-2-2/141.json v2: "city" is used antonomastically* to designate Rome.. Accordingly the word "temperance" has a twofold a
**5e odd chars/markup** (21)
- summa-1/41.json v6:  due to any lack of begetting power in the Father.\
- summa-2-2/61.json v2:  2, because in either case the proportion equals 1�; since the greater number is the sum of the lesse
- summa-supp/28.json v2: on is not becoming, for the reasons stated above. / ==== Art. 3 - Whether solemn penance should be impo
- summa-supp/28.json v2: n is not becoming, for the reasons stated above. / ==== Art. 3 - Whether solemn penance should be impos
- summa-supp/28.json v2:  is not becoming, for the reasons stated above. / ==== Art. 3 - Whether solemn penance should be impose
**5g stray capital inside word** (1)
- summa-supp/88.json v2: s (De Civ. Dei xx) that the book of life which is mentionedApoc. 20:12, 15 "is a kind of Divine energy enabling e
**5h unbalanced bracket in verse** (3)
- summa-1/36.json v1: rial substance. Thus, we read in the former sense (Hampole, Psalter x, 7), "The Gost of Storms" [spir
- summa-1/85.json v2: le species. / Obj. 3: Further, the Philosopher says (1 Peri Herm. i) that "words are signs of the passi
- summa-3/32.json v2: er It Should Be Said That Christ Was Conceived of (de) the Holy Ghost? / Objection 1: It would seem tha

### zadspram/west-zs
**1 bare number mid-sentence** (3)
- zadspram/25.json v6: Then the Gathas are apportioned into 1016 metrical lines (gas), and the Nasks into 1000 Has
- zadspram/6.json v8:  around them, will attain in forty days, which is 1900 long leagues (parasang-i akarik), each league bei
- zadspram/7.json v1:  which are amid the circuit of the earth, come up 2244 in number.
**2b footnote symbol/superscript** (3)
- zadspram/13.json v6: spo, of Chikhshnush, of Paitiraspo, of Arejadarshi*, of Kharedhar*, of Spitaman, of Vaedishto, of Aya
- zadspram/13.json v6: nush, of Paitiraspo, of Arejadarshi*, of Kharedhar*, of Spitaman, of Vaedishto, of Ayazem, of Frish, 
- zadspram/13.json v6: itaman, of Vaedishto, of Ayazem, of Frish, of Arij*, of Durasrobo, of Manuschihar, of Manus-khurnar, 
**2c asterisks** (3)
- zadspram/13.json v6: spo, of Chikhshnush, of Paitiraspo, of Arejadarshi*, of Kharedhar*, of Spitaman, of Vaedishto, of Aya
- zadspram/13.json v6: nush, of Paitiraspo, of Arejadarshi*, of Kharedhar*, of Spitaman, of Vaedishto, of Ayazem, of Frish, 
- zadspram/13.json v6: itaman, of Vaedishto, of Ayazem, of Frish, of Arij*, of Durasrobo, of Manuschihar, of Manus-khurnar, 
**5e odd chars/markup** (1)
- zadspram/22.json v10: , each station to an officiating priest (magopato = mobed) of just intentions, and each frontier to a
**5h unbalanced bracket in verse** (2)
- zadspram/24.json v5: The fourth is to [understand and consider the ceremonial as the cere
- zadspram/24.json v8: ble to keep proceeding with very little sinfulness].

### callimachus/mair-call
**5b OCR misread words** (1)
- callimachus/1.json v7: tsmen; to Phoebus they that know well the strains ofthe lyre. But from Zeus come kings; for nothing is di
**5f hyphen break "wor- d"** (1)
- callimachus/3.json v2: hild and she runs into her mother’s lap, with her hands- upon her eyes. But thou, Maiden, even earlier, while y
**5h unbalanced bracket in verse** (1)
- callimachus/4.json v8: hen they flock most thickly in the sky; forts too [and villages of the Locrians and Delphian heights 

### didascalia/harden
**4 translator-voice verse start** (2)
- didascalia/6.json v1: See then, my beloved brethren, the greatness of the me
- didascalia/7.json v5: See then the mercy of the Lord towards Matthew, who wa
**5b OCR misread words** (1)
- didascalia/33.json v18: Take no heed then of laws relating tothe flesh, for lawful marriage is not unclean; nor se
**5d bad punctuation** (9)
- didascalia/16.json v1: hat no layman execute the office of the priesthood,. (that he) neither offer incense, nor baptize, nor
- didascalia/21.json v2:  said, ‘Depart from iniquity in fear and trembling..;
- didascalia/29.json v4: t ye have been saved from ungodliness and idolatry.. And ye are a people of God, and to you have been 
- didascalia/29.json v5: knew not; and when they heard, they understood not.. But ye are Gentiles, and to you hath been given t
- didascalia/5.json v1: d, in it he shall die. But ye say, It is not right.. When the righteous man turneth from his righteous
**5e odd chars/markup** (2)
- didascalia/21.json v1:  is his salvation from sin. Wherefore it is said, \Voe unto them that mingle water with wine. Let us 
- didascalia/33.json v9: e land,” and He saith not, “Build for me,” except \(it be) thy pleasure, for God needeth not sacrific
**5g stray capital inside word** (7)
- didascalia/14.json v1: or prayer and supplication, though her years were sO many. Seven years she lived with her husband, and
- didascalia/3.json v1:  no hope, as when a wicked man falleth into great aMiction, and bringeth on himself disgrace, and dishonour,
- didascalia/33.json v2: d (and removed) from off us the heavy burden. And whentIt had said this, all the people kept silence. Then 
- didascalia/6.json v2: ." ee said, “If thou, O Lord, shouldest mark sin, oO ord, who should stand before thee? For forgivenes
- didascalia/6.json v4: him turn to repentance. Hear, O bishops, what the elLord saith unto you, ‘Despise not one of these little 
**5h unbalanced bracket in verse** (18)
- didascalia/10.json v15: et, cool your anger, and give not place to Satan. (For let him that stole, steal no more.] And again 
- didascalia/19.json v3: But he that receiveth alms while he hath (sufficient —with him God will reckon, for he hath 
- didascalia/21.json v4: aked, and entertain them from the offerings which (men) bring unto you, and do service unto them acco
- didascalia/25.json v7:  us up with those that have fallen asleep, and who) fulfilled His will perfectly without omission. An
- didascalia/30.json v1: . For day and night are equal on the twenty-fifth (day) of the month Magabit. Make your reckoning sur

### yasna/mills-yasna
**2b footnote symbol/superscript** (4)
- yasna/19.json v6: hich is corporeal shall mentally recall, O Spitâma* Zarathustra! a portion of the Ahuna-vairya, and h
- yasna/3.json v7:  approach Uzayêirina, and Frâdat-vîra and Dahvyuma* with my praise, with that lofty Ahura Napât-apãm,
- yasna/6.json v4:  worship Uzayêirina, and Frâdat-vîra, and Dahvyuma*, the holy lord of the ritual order, and that king
- yasna/7.json v7: ng to Uzayêirina, Frâdat-vîra, and to the Dahvyuma*, the holy lord of the ritual order, and to that l
**2c asterisks** (4)
- yasna/19.json v6: hich is corporeal shall mentally recall, O Spitâma* Zarathustra! a portion of the Ahuna-vairya, and h
- yasna/3.json v7:  approach Uzayêirina, and Frâdat-vîra and Dahvyuma* with my praise, with that lofty Ahura Napât-apãm,
- yasna/6.json v4:  worship Uzayêirina, and Frâdat-vîra, and Dahvyuma*, the holy lord of the ritual order, and that king
- yasna/7.json v7: ng to Uzayêirina, Frâdat-vîra, and to the Dahvyuma*, the holy lord of the ritual order, and to that l
**3d all-caps verse (running head?)** (4)
- yasna/60.json v8: (= Y. VIII, 5-7).
- yasna/62.json v12: (= Y. III, 24, 25.)
- yasna/66.json v2: Y. VII, 5-19.
- yasna/66.json v3: Y. XXII, XXVIII, 24-27.
**4 translator-voice verse start** (11)
- yasna/52.json v5: (See Y. VIII, 5-8.)
- yasna/59.json v1: (See Y. XVII, 1-17.)
- yasna/59.json v18: (See Y. XXVI, 1-10.)
- yasna/59.json v29: (See Y. XVII, 19.)
- yasna/65.json v16: (See Y. XV, 2; Y. LVI, 3-4.)
**5e odd chars/markup** (3)
- yasna/58.json v3: to such worship as is the praise of such as You. MÃTHRA.
- yasna/60.json v8: (= Y. VIII, 5-7).
- yasna/62.json v12: (= Y. III, 24, 25.)
**5h unbalanced bracket in verse** (1)
- yasna/56.json v1: Let Sraosha (the listening Obedience) be present here for the w

### enoch3/odeberg
**1 bare number mid-sentence** (2)
- 3en/17.json v6: over the constellations. And he is accompanied by 72 great and honoured angels. And why is he called R
- 3en/9.json v3: And He caused 72 wings to grow on me, 36 on each side. And each wing was as the whole worl
**2 bracketed number marker** (5)
- 3en/48.json v4:  (Is. xxiv. 19, 20): “The earth is utterly broken (1), the earth is clean dissolved (2), the earth is m
- 3en/48.json v4:  utterly broken (1), the earth is clean dissolved (2), the earth is moved exceedingly (3), the earth sh
- 3en/48.json v4: ean dissolved (2), the earth is moved exceedingly (3), the earth shall stagger like a drunken man (4) a
- 3en/48.json v4: y (3), the earth shall stagger like a drunken man (4) and shall be moved to and fro like a hut (5)”, fi
- 3en/48.json v4:  man (4) and shall be moved to and fro like a hut (5)”, five times corresponding to the fingers of his 
**3c ALL-CAPS run (3+ words)** (28)
- 3en/1.json v12: he Throne of Glory answered and said: “HOLY” and “BLESSED BE THE GLORY OF YHWH FROM HIS PLACE!” (i.e. chanted the Qĕdushsha).
- 3en/12.json v5: And He called me THE LESSER YHWH in the presence of all His heavenly household; as
- 3en/17.json v1: inted over the seven heavens. And these are they: MIKAEL, GABRIEL, SHATQIEL, SHACHAQIEL, BAKARIEL, BADARIEL, PACHRIEL.
- 3en/17.json v8: And over them are SEVENTY-TWO PRINCES OF KINGDOMS on high corresponding to the 72 tongues of the wo
- 3en/18.json v1: he Presence, the glory of all heaven, said to me: THE ANGELS OF THE FIRST HEAVEN, when(ever) they see their prince, they dismount 
**5d bad punctuation** (2)
- 3en/51.json v1: QINOTh, ChaTaTYaH, DeGaZYaH, PSPYaH, ’BSKNYH, MZRG.., BaRaD.., MKRKK, MSPRD, ChShG, ChShB, MNRTTT, BSY
- 3en/51.json v1: haTaTYaH, DeGaZYaH, PSPYaH, ’BSKNYH, MZRG.., BaRaD.., MKRKK, MSPRD, ChShG, ChShB, MNRTTT, BSYRYM, MITM
**5e odd chars/markup** (2)
- 3en/28.json v9: High. Others finish by going down and (confirming =) executing the sentences on earth below. Accordin
- 3en/6.json v1:  lift me up on high, He first sent ‘Anaphiel H (H = Tetragrammaton), the Prince, and he took me from 
**5g stray capital inside word** (4)
- 3en/46.json v3: . through, by the hands of) RAHATIEL to Raqia‘ ha-shShamayim to serve the world. And they go out in counted or
- 3en/51.json v1: d ’APHPHIEL and MaRGeZIEL, GIPpUYEL, Pa‘aZIEL, ‘A‘aH, PeRIEL, TaTRIEL, TaBKIEL, ’W, YHWH, DH, WHYH, ‘e
- 3en/51.json v1: , TaBKIEL, ’W, YHWH, DH, WHYH, ‘eBeD, DiBbURIEL, ‘aPh‘aPIEL, SPPIEL, PaSPaSIEL, SeNeGRON, MeTaTRON, SOG
- 3en/51.json v1: aH, TaPhTaPhYaH, TaMTaMYaH, SeHaSYaH, ‘IR‘URYaH, ‘aL‘aLYaH, BaZRIDYaH, SaTSaTKYaH, SaSDYaH, RaZRaZYAH,

### shu-king/legge-shu
**2b footnote symbol/superscript** (2)
- shu-king/32.json v8: e duties of government) in this centre of the land* Tan said, "Now that this great city has been buil
- shu-king/42.json v2:  and the great appointment (of Heaven) was secured*. After them, I, the stupid one, received with rev
**2c asterisks** (237)
- shu-king/10.json v1:  Hsiâ, Heaven has given the charge to destroy him.*
- shu-king/10.json v2: ty, and, as I fear God, I dare not but punish him.*
- shu-king/11.json v2: birth to the man of intelligence to regulate them.* The sovereign of Hsiâ had his virtue all-obscured
- shu-king/11.json v2: you) to enlighten the multitudes (of the people).'*
- shu-king/11.json v5:  to preserve the favouring appointment of Heaven.'*
**5e odd chars/markup** (3)
- shu-king/35.json v2: and five years. If we come to the time of Kâo Zung|, he toiled at first away from the court, and was 
- shu-king/5.json v3:  the mountain, the dragons, and the flowery fowl (=the pheasant), which are depicted (on the upper ga
- shu-king/6.json v19: confined to its proper limits, and the sun-birds (=the wild geese) had places to settle on. The three

### leviathan/hobbes
**1b number glued to word/punct** (18)
- leviathan/12.json v45: , recommended to them by him; and setting up (Exod.32 1,2) a Golden Calfe for their God, relapsed into 
- leviathan/12.json v46: Again, when the sons of Samuel, (1 Sam.8.3) being constituted by their father Judges in Be
- leviathan/21.json v17: fore Aristotle puts it down in his Politiques,(lib.6.cap.2) "In democracy, Liberty is to be supposed: 
- leviathan/26.json v18: Coke makes it (Sir Edward Coke, upon Littleton Lib.2. Ch.6 fol 97.b),) an Artificiall Perfection of Re
- leviathan/34.json v12: owards the men of Jabeth Gilead, it is said (1 Sam.11.6.) that "The Spirit of God came upon Saul, and h
**3c ALL-CAPS run (3+ words)** (29)
- leviathan/13.json v1: AS CONCERNING THEIR FELICITY, AND MISERY
- leviathan/14.json v2: The RIGHT OF NATURE, which Writers commonly call Jus Naturale, is the
- leviathan/14.json v6: A LAW OF NATURE, (Lex Naturalis,) is a Precept, or generall Rule,
- leviathan/14.json v25: pe of reward in heaven; This is not Contract, but GIFT, FREEGIFT, GRACE: which words signifie one and the same thing.
- leviathan/16.json v35: PART II. OF COMMON-WEALTH
**3d all-caps verse (running head?)** (30)
- leviathan/13.json v1: AS CONCERNING THEIR FELICITY, AND MISERY
- leviathan/16.json v35: PART II. OF COMMON-WEALTH
- leviathan/17.json v1: COMMON-WEALTH
- leviathan/19.json v1: AND OF SUCCESSION TO THE SOVERAIGNE POWER
- leviathan/29.json v1: A COMMON-WEALTH
**4 translator-voice verse start** (2)
- leviathan/19.json v28: Or, By Not Controlling A Custome;
- leviathan/19.json v30: Or, By Presumption Of Naturall Affection
**5 letters+digits mixed** (1)
- leviathan/41.json v18:  conscience sake." And St. Peter, (1 Epist. chap. 2e ver. 13, 14, 15.) "Submit your selves to every Or
**5d bad punctuation** (2)
- leviathan/36.json v26: it seemeth to be, that God discovered (Joshua 7.16., &c.) the crime of Achan. And these are the wayes 
- leviathan/40.json v12: ding to his works." The same we may read, Marke 13..26. and 14.26. and more expressely for the time, L
**5e odd chars/markup** (2)
- leviathan/4.json v21: or Being Moved, for Being So Long, for Being Hot, &c; and then, of the name of the thing it selfe, by a
- leviathan/6.json v3: Breathing, the Concoctions, Nutrition, Excretion, &c; to which Motions there needs no help of Imaginati
**5h unbalanced bracket in verse** (27)
- leviathan/9.json v10: 1) Consequences from Quantity, and Motion Determined
- leviathan/9.json v11: a) By Figure, By Number
- leviathan/9.json v12: 1] Mathematiques,
- leviathan/9.json v14: 2) Consequences from the Motion, and Quantity of Bod
- leviathan/9.json v15: a) Consequences from the Motion, and Quantity of the

### liezi/giles-liezi
**3c ALL-CAPS run (3+ words)** (1)
- liezi/6.json v9: DEATH NO CAUSE FOR: "CEIEF 101 Duke Ching of Ch'i was travelling Acr
**4 translator-voice verse start** (8)
- liezi/1.json v35: Mr. Kuo of the Ch'i State was very rich, while Mr. Hsi
- liezi/1.json v37: Mr. Hsiang, in a state of great perplexity, and fearin
- liezi/2.json v17: Mr. Fan had a son named Tzŭ Hua, who succeeded in achi
- liezi/2.json v20: Mr. Fan and his disciples now realised that he was in 
- liezi/3.json v11: Mr. Yin of Chou was the owner of a large estate who ha
**5e odd chars/markup** (1)
- liezi/5.json v38:  his sword. But it was like hitting the empty air.^ Hei Luan's son laughed and said: "Why are you mot
**5f hyphen break "wor- d"** (1)
- liezi/4.json v20: military experts and men learned in the ritual of ancestor- worship. All kinds of craftsmanship are there fully repre
**5h unbalanced bracket in verse** (1)
- liezi/6.json v11: ing over death. Again, how did you yourself come t(occupy this throne? By a series of successive reig

### mishnah/taylor
**2b footnote symbol/superscript** (1)
- pirkei-avot/3.json v6:  that feared the Lord spake often one to another (§ 2). And whence even one? Because it is said, In a
**3c ALL-CAPS run (3+ words)** (1)
- pirkei-avot/6.json v10: orld, and these are they: THORAH, one possession; HEAVEN AND EARTH, one possession; Abraham, one possession; ISRAEL,

### thomas/mattison
**5e odd chars/markup** (1)
- gth/1.json v61: sciple." "So I'm telling you, if someone is /equal\, they'll be full of light; but if they're divided

### markandeya-purana/pargiter-mp
**3c ALL-CAPS run (3+ words)** (1)
- mp/1.json v1: OM! REVERENCE TO THE ADORABLE VISHNU! May Vishnu's lotus-feet, which power have To dis
**4 translator-voice verse start** (2)
- mp/13.json v4: Or, Purusha. Purnsha.
- mp/14.json v33: "See also, O tiger-like man! these defilers of others' 
**5b OCR misread words** (12)
- mp/35.json v9: Moreover one should not disregard blood, spittle, aud nngs'ients for the body.
- mp/39.json v10: outh, the tip of the nose, in the eye, eye-brows, aud the middle of the head, and in what is there-beyo
- mp/47.json v3: gh the night. Tken with goodness predominating in liim he gazed on the empty world. And here men utter t
- mp/61.json v9: e saw him Variithini felt her heart drawn towards tliat litoble blraliiflan By love, in truth she was imm
- mp/64.json v2:  will not speak amiss. I now offer that knowledge aud myself in my true form to thee who hast given me 
**5d bad punctuation** (24)
- mp/108.json v2: , the two As'vins, who are the two best physicians,. namely Nasatya and Dasra, the sons who issued for
- mp/114.json v7: sregarding his command again I rule over the earth,, there is verily no final emancipation from existe
- mp/124.json v7: Markas'deya spoke: Then spoke Karandhamg,,,"O son, take thou this beauteous-browed daughter 
- mp/126.json v5: he slender maiden; I will find that out afterwards.. Kshatriyas bear arms for the sake of delivering t
- mp/130.json v7: Thereupon Avikshi, noblest of kshatriyas,, took up his;bow and accompanied by his wife went 
**5e odd chars/markup** (1)
- mp/14.json v5:  to the deteriorated state of protracted illness, &c; and they verily tend to the consequences produced
**5f hyphen break "wor- d"** (4)
- mp/108.json v1: d been pared away, the Sun's body was exceedingly beauti- ful and charming then. And with the splendour that wa
- mp/124.json v1:  daring deeds, pass thereinto Away then with weak-minded- ness! Praiseworthy in sooth is his captivity! Let ther
- mp/124.json v13: that messenger of the gods, stationed in the air, ad- adorned with heavenly garlands and unguents, the weakened
- mp/68.json v8: great mani! and when praised he entertains strong affec- tion and proffers it; and whatever object of desire he
**5h unbalanced bracket in verse** (18)
- mp/101.json v6: at muni; and then the Bhur, after that the Bhuvas,( and immediately thereafter the Svar. These three 
- mp/102.json v4: nd he, the eternal, who is the cause of creation, ( permanence and dissolution, on taking recourse to
- mp/128.json v5: oul has been delivered from delusion by thee, Bir,( who hast delivered me from bondage. How shall I, 
- mp/128.json v6: ther. Not delivered by any one else then wast thou) who wast delivered by thy father.
- mp/131.json v6: t skilled in weapons on the earth; and how great v)ill he thy manhood in my presence, O most ill-beha
**5i suspect OCR word (not in freq list, 1 swap from common word)** (3)
- mp/49.json v8: modem -> modern? |  of their business, is to be known as a vasati by modem men. The grama which springs up on the land of an
- mp/61.json v9: tliat -> that? | e saw him Variithini felt her heart drawn towards tliat litoble blraliiflan By love, in truth she was imm
- mp/65.json v3: wliile -> while? |  quit his life? He embraces some loved woman, the wliile he is in the thoughts of some other loving woman.

### ramayana/griffith-ry
**1b number glued to word/punct** (1)
- ry3/5.json v6: God, saint, and bard, a radiant ring, 5ang glory to their heavenly King: Forth into joyfu
**2b footnote symbol/superscript** (2)
- ry3/40.json v8: l guest. I asked thee not my strength to scan, Or [*} and profit in the plan. I only spoke to tell the
- ry3/40.json v12:  content. True servant, faithful to thy vow, With [*half?} my realm I thee endow. Go forth, may luck t
**2c asterisks** (111)
- ry1/16.json v16: * * * * *
- ry1/46.json v13: * * * * *
- ry2/107.json v5: 'Tis said, near Gayá's holy town Gayá, great *saint of high renown, This text recited when he pa
- ry2/118.json v28: * * * * *'
- ry2/2.json v22: * * * *
**4 translator-voice verse start** (13)
- ry2/20.json v28: Or, like a lion's weeping prey,
- ry2/26.json v19: See that thy conduct ne'er offend,
- ry2/94.json v12: See where the lovers in their play Have cast their flo
- ry3/16.json v9: See where the rice plants scarce uphold Their full ear
- ry3/58.json v26: Or, haply, she is dead.'
**5 letters+digits mixed** (66)
- ry1/19.json v10: s dear paragon. He best the elephant could guide. 1b Urge the fleet car, the charger ride;
- ry1/2.json v18: And all that Janak's child 1b befell Where all could see, where none could tell
- ry1/2.json v19: e world, be sure, The great Rámáyan shall endure. 2b While the Rámáyan's ancient strain Shall glorious
- ry1/20.json v14: st Who thus bespoke the honoured guest: 'As amrit 1b by a mortal found, As rain upon the thirsty groun
- ry1/39.json v11: east and north Whose fame is ever blazoned forth, 1b And by a storm of rage impelled, Digging through 
**5b OCR misread words** (4)
- ry2/12.json v10: d Like place with Bharat lofty-souled. As thou so ofthe, when the pair Were children yet, wouldst fain de
- ry2/6.json v2: ly spread, While still the prince's every thought Tbe God supreme, Náráyan, sought. One watch remained 
- ry4/16.json v23: thy soul has nursed, That very day had I restored Tbe Maithil lady to her lord;
- ry4/28.json v8: ptains send Prompt mandates to assist thy friend, Tbe cry for help thou wilt not spurn Although no grac
**5d bad punctuation** (4)
- ry3/53.json v7: e and end my woes, Nor live the captive of my foes,.
- ry4/26.json v18: ds he thus replied: 'Whate'er a hero firm and bold,, Devoted, true, and lofty-souled Should speak by d
- ry4/40.json v3: ll explore Whose sides are bright with richest ore,.
- ry5/34.json v5: ief again began: 'Yea, Ráma, when he hears my tale,. Will with our hosts these walls assail, Or I myse
**5h unbalanced bracket in verse** (3)
- ry1/53.json v4:  stock with particular tribes previously existing.} Or as in swift eclipse the Sun Dark with the doom
- ry3/40.json v8: l guest. I asked thee not my strength to scan, Or [*} and profit in the plan. I only spoke to tell th
- ry3/40.json v12:  content. True servant, faithful to thy vow, With [*half?} my realm I thee endow. Go forth, may luck 
**5i suspect OCR word (not in freq list, 1 swap from common word)** (10)
- ry1/70.json v6: wbose -> whose? | ratha, answering: 'Boundless your virtues, lords, wbose sway The realms of Mithilá obey.
- ry2/16.json v11: qneen -> queen? | d, To Sítá spake with joyful cheer: 'The king and qneen, my lady dear, Touching the throning, for my sake
- ry2/21.json v41: powcr -> power? | Or senseless love or causeless ire? I have no powcr, commanded thus,
- ry2/70.json v4: frieuds -> friends? | Loving his frieuds with heart and soul, The joyful prince received t
- ry2/85.json v5: wheu -> when? | But wheu King Guha, ill at ease, Declared his fear in word

### gathas/mills
**5e odd chars/markup** (50)
- gathas/13.json v4: h all) shall he in many ways be (versed) at last! _________________________
- gathas/13.json v4:  all) shall he in many ways be (versed) at last! _________________________
- gathas/13.json v4: all) shall he in many ways be (versed) at last! _________________________
- gathas/13.json v4: ll) shall he in many ways be (versed) at last! _________________________
- gathas/13.json v4: l) shall he in many ways be (versed) at last! _________________________
**5h unbalanced bracket in verse** (1)
- gathas/2.json v5: Therefore it is that we both, my soul and (the soul) of the mother Kine, (are) making our sup

### hume-dialogues/hume
**1 bare number mid-sentence** (3)
- dnr-hume/12.json v3: , says he [De formatione foetus], discovers above 600 different muscles; and whoever duly considers the
- dnr-hume/12.json v3: nd arteries: So that, in the muscles alone, above 6000 several views and intentions must have been forme
- dnr-hume/9.json v10: ou make 9 by adding 1 to 8, 2 to 7, 3 to 6. Thus, 369 is a product also of 9; and if you add 3, 6, and 
**5d bad punctuation** (2)
- dnr-hume/10.json v21: se complaints among the whole race of mankind. . . . And what is this delicacy, I ask, which you blame
- dnr-hume/10.json v22: ey are willing artificers of their own misery. . . . No! reply I: an anxious languor follows their rep

### chinese-myths/werner
**1 bare number mid-sentence** (6)
- mlc/1.json v15: was generally averse to foreign intercourse. From 1537 onward, as a sequel of war or treaty, concessions
- mlc/1.json v29: i--a stretch of territory about 600 miles long by 300 broad. The population, as already stated, was bet
- mlc/1.json v69: etc., were partly displaced by steam-vessels from 1861 onward.
- mlc/14.json v60: ned them that in the mountain, which extended for 600 li (200 miles), there was a Lotus Cave, inhabited
- mlc/14.json v94: he Iron-fan Princess in a cave on Ts'ui-yun Shan, 1500 li distant. On hearing this, Sun mounted a cloud,
**2 bracketed number marker** (19)
- mlc/1.json v2: earches of sinologists seem to indicate an origin (1) in early Akkadia; or (2) in Khotan, the Tarim val
- mlc/1.json v2: em to indicate an origin (1) in early Akkadia; or (2) in Khotan, the Tarim valley (generally what is no
- mlc/1.json v32: onies. The people were divided into four classes: (1) Shih, Officers (later Scholars), consisting of Ch
- mlc/1.json v32: ew of whom were ennobled), and Shen Shih, Gentry; (2) Nung, Agriculturists; (3) Kung, Artisans; and (4)
- mlc/1.json v32:  and Shen Shih, Gentry; (2) Nung, Agriculturists; (3) Kung, Artisans; and (4) Shang, Merchants.
**3 page/print debris** (2)
- mlc/11.json v11: s same science of immortality to Lu Tung-pin (see page 297), and took the pompous title of the Only Independ
- mlc/11.json v16:  of these occasions he met Lu Yen, as narrated on page 297.
**3b bare p./pp. ref** (2)
- mlc/16.json v38: ck in the East of Asia Magazine, vol. iii (1904), pp. 169-171. This legend is also related of several other
- mlc/6.json v7: de to the Lamaist Collection of Prince Uchtomsky, p. 161, states that the Chino-Japanese God of Thunder, L
**5e odd chars/markup** (1)
- mlc/5.json v57:  the twelve terrestrial branches or stems, ti chih> and the ten celestial trunks, t'ien kan, indicati
**5h unbalanced bracket in verse** (1)
- mlc/5.json v56: Wu Chi promptly cut it off with a spade. Chiang Tz[u)]-ya subsequently canonized Yin Chiao.

### legends-jews/ginzberg
**5d bad punctuation** (2)
- moses-in-the-wilderness/1.json v2:  two golden dogs at Joseph's coffin, to keep watch,. and they barked vehemently if anyone ventured clo
- moses-in-the-wilderness/52.json v2: t them wrongly, put not they hand into thy bosom,…..and he put his hand into his bosom: and when he to
**5f hyphen break "wor- d"** (30)
- job/2.json v1:  of oxen. All these possessions were not used for self- indulgent pleasures, but for the good of the poor and the n
- job/2.json v1: s that carried supplies to all the cities and the dwelling- places of the destitute. His house was furnished with do
- joseph/12.json v12: n the uppermost basket there was of all manner of bake- meats for Pharaoh; and the birds did eat them out of th
- joseph/13.json v3: en more came up out of the river, ill-favored and lean- fleshed, and each had her back turned to the others, for 
- joseph/25.json v2: oseph had other virtues, besides. The title "the God- fearing one," borne only by him, Abraham, Job, and Obadia

### sioux/mclaughlin
**2c asterisks** (2)
- sioux/22.json v9:  the trail, which guided the old man to the cache.*
- sioux/22.json v12: *Hiding place.
**3c ALL-CAPS run (3+ words)** (4)
- sioux/20.json v24: THE SIOUX WHO MARRIED THE CROW CHIEF’S DAUGHTER
- sioux/27.json v15: THE “WASNA” (PEMMICAN) MAN AND THE UNKTOMI (SPIDER)
- sioux/31.json v16: THE FOUR BROTHERS OR INYANHOKSILA (STONE BOY)
- sioux/31.json v73: THE UNKTOMI (SPIDER), TWO WIDOWS, AND THE RED PLUMS
**3d all-caps verse (running head?)** (5)
- sioux/12.json v18: THE SIMPLETON’S WISDOM
- sioux/20.json v24: THE SIOUX WHO MARRIED THE CROW CHIEF’S DAUGHTER
- sioux/27.json v15: THE “WASNA” (PEMMICAN) MAN AND THE UNKTOMI (SPIDER)
- sioux/31.json v16: THE FOUR BROTHERS OR INYANHOKSILA (STONE BOY)
- sioux/31.json v73: THE UNKTOMI (SPIDER), TWO WIDOWS, AND THE RED PLUMS
**5e odd chars/markup** (12)
- sioux/10.json v7:  with streamers and colors. The stone was thought _“wakan”_ (holy), and was given a place of honor in
- sioux/10.json v7: reamers and colors. The stone was thought _“wakan”_ (holy), and was given a place of honor in the cen
- sioux/12.json v13: “Yes, I am. If you don’t believe--come with me _now!_”
- sioux/12.json v13: es, I am. If you don’t believe--come with me _now!_”
- sioux/13.json v5:  something to do first. You go on around the hill _that_ way, and I will hasten around _this_ way, an

### jaina/jacobi
**1 bare number mid-sentence** (2)
- kalpa/2.json v181: e down the differences from the above list. After 18 is added Durgaya Krishna, a Kautika; Nakshatra is
- kalpa/2.json v181: Sanghapalita is Kasyapa instead of Gautama; after 30 are inserted Hasta of the Kasyapa gotra and Dharm
**2 bracketed number marker** (87)
- akaranga/1.json v20: stward, he sees colours, hearing he hears sounds; (2) longing upwards, down, aside, eastward, he become
- akaranga/1.json v25: n, gods, hell-beings). This is called the Samsara (1) for the slow, for the ignorant. Having well consi
- akaranga/11.json v56: erior's hand with their own, &c. (see section 4). (6).
- akaranga/12.json v1: omething for certain and something for uncertain: (1) (N. N.) having received food or not having receiv
- akaranga/2.json v1: ious doings (described in the preceding lecture). (1) (Doing so), the life of some mortals (which by de
**3b bare p./pp. ref** (2)
- sutrakritanga/21.json v38: rita and taigasa, Garbe, Die Samkhya-Philosophie, pp. 236, 249.
- sutrakritanga/23.json v4: d things without life, (&c., all as in II, 2, 76, p. 382, down to the end of the paragraph).
**4 translator-voice verse start** (3)
- sutrakritanga/3.json v38: 'It will be no sin, for you have wandered about long (enough).
- uttaradhyayana/7.json v30: See the folly of the sinner who practises unrighteousn
- uttaradhyayana/7.json v31: See the wisdom of the wise man who follows the true La
**4b editorial phrases** (4)
- kalpa/2.json v181: After the prose list all MSS. have eight gathas, in which the names 16-32, giv
- kalpa/2.json v182: athas follow five more, which are wanting in some MSS., and are not commented upon. The last (14th) gat
- kalpa/2.json v182: ented upon. The last (14th) gatha is found in all MSS. It brings the list down to the president of the 
- sutrakritanga/17.json v10:  three men respectively sticking in the mud. Some MSS. give the story at length, others abbreviate it.)
**5 letters+digits mixed** (8)
- akaranga/10.json v2:  by the giver himself, &c. (see II, I, I, section 1i).
- akaranga/18.json v9: will sow rice, beans, sesamum, pulse, or barley. (1o)
- akaranga/19.json v9: r four roads meet, nor to courtyards or squares; (1o)
- akaranga/9.json v11:  avoids all forbidden food, to one who does not. (1o)
- akaranga/9.json v15: od, &c., procured in the way described in section 1I for the sake of the persons mentioned in section 
**5d bad punctuation** (7)
- akaranga/23.json v32: s, birds, monkeys, elephants, antelopes, sarabhas, , tigers, lions, creeping plants, and a train of co
- akaranga/7.json v19: eration) after having cut off both (love and hate) .
- akaranga/9.json v39:  on a begging-tour should not accept such food, &c,, about the acceptability or unacceptability of whi
- kalpa/1.json v182: e possessed of the Avadhi-knowledge and superior a,, qualities; (139) seven hundred Kevalins who posse
- sutrakritanga/22.json v36: l of wickedness; and their gain of which you spoke,. will be the endless Circle of Births and pains ma
**5e odd chars/markup** (315)
- akaranga/1.json v20: led 'houseless.' Quality is the whirlpool (avatta = samsara), and the whirlpool is quality. Looking u
- kalpa/1.json v71: _______________________
- kalpa/1.json v71: _______________________
- kalpa/1.json v71: _______________________
- kalpa/1.json v71: _______________________
**5h unbalanced bracket in verse** (57)
- akaranga/1.json v2: ether they have descended in an eastern direction (when they were born in this world), or in a southe
- akaranga/1.json v3: cardinal points). Similarly, some do not know whether their soul i
- akaranga/10.json v18: This is (another) reason: While the mendicant lives togethe
- akaranga/10.json v19: tring or strings of pearls, golden beads or jewels) or a decked or ornamented girl or maiden. Thus th
- akaranga/12.json v12: swer, should not say: 'You hussy! you wench! &c.' (repeat the above list of

### bible/riveduta
**3c ALL-CAPS run (3+ words)** (3)
- dan/5.json v25: Questo e lo scritto ch’è stato tracciato: MENE, MENE, TEKEL, UFARSIN.
- jhn/19.json v19:  e la pose sulla croce. E v’era scritto: GESU’ IL NAZARENO, IL RE DE’ GIUDEI.
- rev/19.json v16: este e sulla coscia porta scritto questo nome: RE DEI RE, SIGNOR DEI SIGNORI.
**5 letters+digits mixed** (229)
- 1ch/8.json v40: (H8-39) I figliuoli di Ulam furono uomini forti e val
- 1ki/22.json v43:  facendo ciò ch’è giusto agli occhi dell’Eterno. (H22-44) Nondimeno gli alti luoghi non scomparvero; il
- 1ki/22.json v44: (H22-45) E Giosafat visse in pace col re d’Israele.
- 1ki/22.json v45: (H22-46) Or il resto delle azioni di Giosafat, le prod
- 1ki/22.json v46: (H22-47) Egli fece sparire dal paese gli avanzi degli 
**5d bad punctuation** (1)
- neh/12.json v17: di quella d’Abija, Zicri; di quella di Miniamin..; di quella di Moadia, Piltai;
**5h unbalanced bracket in verse** (18)
- 1ki/10.json v11: (La flotta di Hiram che portava oro da Ofir, portav
- 1ki/10.json v12:  portato, e non se n’è più visto fino al dì d’oggi).
- 2ch/9.json v10: (I servi di Huram e i servi di Salomone che portava
- 2ch/9.json v11: to non se n’era mai visto prima nel paese di Giuda).
- 2co/12.json v3: E so che quel tale (se fu col corpo o senza il corpo non so;

### hesiod/evelyn-white
**2 bracketed number marker** (1)
- epic-cycle/8.json v1:  Priam who had fled to the altar of Zeus Herceius (1); Menelaus finds Helen and takes her to the ships,
**3b bare p./pp. ref** (3)
- epic-cycle/7.json v15: Fragment #10—Plutarch, Moralia, p. 153 F: And Homer put forward the following verses as 
- works-days/1.json v88: Fragment #1—Athenaeus xi, p. 491 d: And the author of “The Astronomy”, which is at
- works-days/1.json v92: Comm. Supplem. on Aratus, p. 547 M. 8: Of Bootes, also called the Bear-warden. The
**3c ALL-CAPS run (3+ words)** (4)
- works-days/1.json v85: THE DIVINATION BY BIRDS
- works-days/1.json v95: THE PRECEPTS OF CHIRON
- works-days/1.json v100: THE GREAT WORKS
- works-days/1.json v103: THE IDAEAN DACTYLS
**3d all-caps verse (running head?)** (9)
- epic-cycle/5.json v17: ((LACUNA))
- homeric-hymns/2.json v17: ((LACUNA))
- homeric-hymns/3.json v15: TO PYTHIAN APOLLO—
- homers-epigrams/1.json v16: ((LACUNA))
- works-days/1.json v85: THE DIVINATION BY BIRDS
**5 letters+digits mixed** (5)
- homeric-hymns/4.json v48: (ll. 568a-573) So he spake. And from heaven father Zeus him
- theogony/1.json v74: (ll. 929a-929t) But Hera was very angry and quarrelled with
- theogony/1.json v74: (ll. 929a-929t) But Hera was very angry and quarrelled with her 
- works-days/1.json v15: (ll. 156-169b) But when earth had covered this generation also,
- works-days/1.json v16: (ll. 169c-169d) And again far-seeing Zeus made yet another 
**5h unbalanced bracket in verse** (2)
- works-days/1.json v91: eudo-Eratosthenes Catast. frag. 1: The Great Bear.]—Hesiod says she (Callisto) was the daughter of Ly
- works-days/1.json v93:  #4—Pseudo-Eratosthenes, Catast. fr. xxxii: Orion.]—Hesiod says that he was the son of Euryale, the d

### i-ching/legge-ic
**5d bad punctuation** (1)
- i-ching/24.json v1: es; friends come to him, and no error is committed . He will return and repeat his (proper) course. In
**5e odd chars/markup** (3)
- i-ching/29.json v4: ed, shows its subject, whether he comes or goes ( =descends or ascends), confronted by a defile. All 
- i-ching/40.json v3: , in hunting, three foxes, and obtain the yellow (= golden) arrows. With firm correctness there will 
- i-ching/40.json v6: , divided, shows (its subject), the superior man (= the ruler), executing his function of removing (w
**5h unbalanced bracket in verse** (1)
- i-ching/4.json v3: The second NINE, undivided, (shows its subject) exercising forbearance with the

### bundahishn/west-bd
**5e odd chars/markup** (2)
- bundahishn/14.json v23: ed and ten species of birds; flying creatures (vey=vai) such as the griffin bird, the Karshipt, the e
- bundahishn/9.json v6: And near to that tree of all germs, the Gokard [=Gokaren] tree was produced, for keeping away defor
**5f hyphen break "wor- d"** (2)
- bundahishn/20.json v30: ce of Tus, and they call it there the Kasp river; more- over, the river, which is there the Veh, they call the
- bundahishn/31.json v7: Aspiyan, son of Bortora the Aspiyan, son of Siyak-tora- the Aspiyan, son of Sped-tora the Aspiyan, son of Gef
**5h unbalanced bracket in verse** (8)
- bundahishn/28.json v13: This, too, it says, that] should one give [anything to] a man who says [tha
- bundahishn/28.json v20: [The demon Akatash is the fiend of perversion (niki
- bundahishn/28.json v48: And its connection (band) is with the seven planets, be it through muc
- bundahishn/31.json v2: [Tahmurasp was son of Vivangha, son of Yanghad, son
- bundahishn/31.json v3: Yim [Jamshed],] Tahmurasp, Spitur, and Narsih, whom the

### varieties/james
**1 bare number mid-sentence** (3)
- varieties/13.json v23: day was given me the sum of 2050 pounds, of which 2000 are for the building fund [of a certain house], a
- varieties/8.json v100: backsliding of some sort in nearly all the cases, 93 per cent. of the women, 77 per cent. of the men. 
- varieties/8.json v100:  nearly all the cases, 93 per cent. of the women, 77 per cent. of the men. Discussing the returns more
**2 bracketed number marker** (272)
- varieties/10.json v25: pon himself, and my care was cast upon him alone.”(197)
- varieties/10.json v35: d kind of professional specialty within the tribe.(198) The legends that gather round the lives of holy p
- varieties/10.json v35:  this impulse to celebrate and glorify. The Buddha(199) and Mohammed(200) and their companions and many C
- varieties/10.json v35: elebrate and glorify. The Buddha(199) and Mohammed(200) and their companions and many Christian saints ar
- varieties/10.json v40: r else enlarge my capacity for their reception.’ ”(201)
**2d Footnote/Note text** (1)
- varieties/4.json v114: (See note to p. 121.)
**3b bare p./pp. ref** (4)
- varieties/10.json v54: ly be excused from all visits to ladies.” (Ibid., p. 71.)
- varieties/14.json v80: rience clearly within its proper bounds. [Compare p. 132 above.]
- varieties/4.json v114: (See note to p. 121.)
- varieties/8.json v62:  us only through the subliminal door. (See below, p. 515 ff.)
**3c ALL-CAPS run (3+ words)** (2)
- varieties/11.json v94: ll remember. And then to the inner ear will speak THE VOICE OF THE SILENCE.... And now thy Self is lost in SELF, thyself unt
- varieties/11.json v94: ge, from sin exempt, the seven sounds in one, the VOICE OF THE SILENCE. Om tat Sat.”(275)
**3d all-caps verse (running head?)** (1)
- varieties/14.json v71: POSTSCRIPT.
**4 translator-voice verse start** (8)
- varieties/2.json v39: Compare now this mood with that of the old Christian autho
- varieties/3.json v24: Professor Flournoy of Geneva gives me the following testimon
- varieties/4.json v114: (See note to p. 121.)
- varieties/6.json v32: Mr. Horace Fletcher, in his little book called Menticu
- varieties/7.json v30: Professor Leuba, in a valuable article on the psychology of 
**4b editorial phrases** (1)
- varieties/10.json v54: ight only be excused from all visits to ladies.” (Ibid., p. 71.)
**5d bad punctuation** (2)
- varieties/4.json v9: t boyhood, when I went stumbling through the grass,... up to the gray‐bearded manhood of this time, th
- varieties/9.json v86: ly soul, “the divine moment was the present moment,... and when the present moment was estimated in it
**5e odd chars/markup** (4)
- varieties/2.json v17: ” very broadly, as denoting any object that is god_like, whether it be a concrete deity or not.
- varieties/4.json v32: l power, when we ought to rely on ourselves. I tee_totally disbelieve in a God. The God‐idea was bego
- varieties/4.json v116: bid one, springs from the plane of the normally un_conscious mind, so the strongest and most effectiv
- varieties/6.json v43: erminate equations in mathematics which end with 0=0. Yet this is as far as the reasoning intellect b

### contes-et-legendes/guerber
**5e odd chars/markup** (5)
- contes-et-legendes/18.json v1: uvre, qui avait deux fils Jozka et Janko. L'aîné (=le plus âgé) de ces deux fils était très intellige
- contes-et-legendes/18.json v13: rofit, retourna chez son père où son frère cadet (= plus jeune) lui fit des reproches, parce qu'il n'
- contes-et-legendes/18.json v27:  qu'elle allait mourir. Janko alla à une auberge (= petit hôtel), appela l'aubergiste et dit:
- contes-et-legendes/4.json v7: de la table et commencèrent à manger et à causer (=parler) ensemble. Le pauvre homme dit: "Ma femme, 
- contes-et-legendes/7.json v5: fin à une toute petite maison blanche. Il heurta (=frappa) à la porte, et une vieille dame, aux cheve

### upanishads/muller
**1 bare number mid-sentence** (2)
- aitareya/54.json v4: ight), and 360 on that side (the left). They make 720 together, and 720 are the days and nights of the 
- aitareya/55.json v7: ight), and 540 on that side (the left). They make 1080 together, and 1080 are the rays of the sun. They 
**2 bracketed number marker** (81)
- aitareya/38.json v2:  11, but, according to Sâyana, the stoma consists (1) of the first verses of the three Sûktas, upâsmai 
- aitareya/38.json v2: ya at the beginning of the Sâma-veda-Uttarârkika, (2) of the second, (3) Of the third verses of the sam
- aitareya/38.json v2:  of the Sâma-veda-Uttarârkika, (2) of the second, (3) Of the third verses of the same three hymns. Mahî
- aitareya/38.json v2:  VI, 16, 10-12), he shows the stoma to consist of (1) verse 1 × 3, 2, 3 (2) verse 1, 2 × 3, 3; (3) vers
- aitareya/38.json v2: ows the stoma to consist of (1) verse 1 × 3, 2, 3 (2) verse 1, 2 × 3, 3; (3) verse 1, 2, 3 × 3. The fiv
**2b footnote symbol/superscript** (2)
- brihadaranyaka/43.json v16: ffered again in the altar-fire, which is man (see § 11), and thence are born in the fire of woman. Th
- prashna/1.json v15: o observe this rule of Pragâpati (as laid down in § 13), produce a pair, and to them belongs this Bra
**3b bare p./pp. ref** (1)
- aitareya/23.json v1: ed in Saṅkara's own words (Âr. III, 1, I, Introd. p. 306): 'There are three classes of men who want to acq
**4 translator-voice verse start** (1)
- aitareya/9.json v4: Or, as he begins with the sound Him, surely like a woo
**4b editorial phrases** (7)
- aitareya/14.json v1: xact repetition of the third khanda. According to the commentator, the third khanda was intended for the glory of t
- aitareya/38.json v2:  Mahîdhâra (Yv. X, 9) takes the same view, though the MSS. seem to have left out the description of the seco
- aitareya/38.json v2: rse 1, 2, 3 × 3. The five Sâmans are explained by the commentator. The Gâyatra is formed out of the Rik (III, 62, 1
- aitareya/43.json v1: mythological, fanciful, and absurd, arthavâda, as the commentators call it, but as it might often be more truly call
- isha/1.json v18: d forms the foundation of the Vedânta philosophy. The commentators vary considerably in their interpretations. Saṅka
**5 letters+digits mixed** (1)
- kaushitaki/4.json v2:  Khâyâmayah purushah. mrityuh. x. Khâyâpurushah. (8b) khâyâyâm. Id. dvitîyo 'napagah. xii. Âtmani puru
**5d bad punctuation** (6)
- aitareya/23.json v1:  as are described in the first portion of the Veda,, the Samhitâs, Brâhmanas, and, to a certain extent
- aitareya/57.json v8: Then whatever he thinks he has to do,. let him do it, and let him recite the following h
- brihadaranyaka/43.json v16: ow neither of these two paths, become worms, birds,, and creeping things.'
- brihadaranyaka/9.json v7: en the drum is seized or the beater of the drum; 8., And as the sounds of a conch-shell, when blown, c
- chandogya/3.json v7: sun, gî the air, tha the fire. Ut is the Sâma-veda,, gî the Yagur-veda, tha the Rig-veda. Speech yield
**5e odd chars/markup** (76)
- aitareya/38.json v2: Taking the Sûkta agna â yâhi (Uttarârkika I, 1, 4 = Rv. VI, 16, 10-12), he shows the stoma to consist
- chandogya/59.json v4: ong the Devas, breath among the senses (prânâh).' ________________
- chandogya/59.json v4: ng the Devas, breath among the senses (prânâh).' ________________
- chandogya/59.json v4: g the Devas, breath among the senses (prânâh).' ________________
- chandogya/59.json v4:  the Devas, breath among the senses (prânâh).' ________________
**5h unbalanced bracket in verse** (3)
- aitareya/3.json v7: 'He who knows this, obtains all desires.' This (Gâyatrî pra-uga), according to the one-day (ekâha)
- brihadaranyaka/27.json v1: That (the invisible Brahman) is full, this (the visible 
- taittiriya/19.json v1: 'In the beginning this was non-existent (not yet defined by form and name). From it was bor

### gilgamesh/thompson
**1 bare number mid-sentence** (1)
- gilgamesh/10.json v20: o be supplied for ll. 2-31 from Columns I, 33-II, 14 with due bracketing for the last words, and then 
**2 bracketed number marker** (1)
- gilgamesh/11.json v22: ity, (and) one shar the gardens, and one shar the (2) / . . . . the Temple of Ishtar, amass’d I three sha
**5d bad punctuation** (102)
- gilgamesh/1.json v1:  . . to grant wayleave [to no one (?)] . . . . . . .
- gilgamesh/1.json v3:  him are divine, and [one-third of him human,] . . .
- gilgamesh/1.json v4:  . . . . . . . . . . . . . . . . . . . . . . . . . .
- gilgamesh/1.json v5:  . . . . . . . . . . . . . . . . . . . . . . . . . .
- gilgamesh/1.json v7: s, while cow’d are the heroes of Erech un- . . . . . / Gilgamish leaveth no son to [his] father, [his] a
**5h unbalanced bracket in verse** (37)
- gilgamesh/1.json v1: He who (the heart of) all matters hath proven let him [tea
- gilgamesh/1.json v7: (The Plaint of Erech(?) to the gods against the tyr
- gilgamesh/1.json v10: (The Encounter of Enkidu with the Hunter). / (Then) d
- gilgamesh/1.json v13: Take [with thee] . . . . . . . like a strong one; / [When 
- gilgamesh/1.json v22: On [him behind], (while) throng’d him [the heroes]; my

### wisdom-of-life/saunders
**2 bracketed number marker** (3)
- wisdom-of-life/1.json v2: (1) What a man is: that is to say, personality, in th
- wisdom-of-life/1.json v3: (2) What a man has: that is, property and possessions
- wisdom-of-life/1.json v4: (3) How a man stands in the estimation of others: by 
**2d Footnote/Note text** (1)
- wisdom-of-life/2.json v49: NOTE.--In these remarks on the personal qualities which
**4b editorial phrases** (1)
- wisdom-of-life/4.json v139: ce, such as physics, zoology, botany, anatomy, or corrupt passages in ancient authors, or undecipherable inscriptio
**5h unbalanced bracket in verse** (1)
- wisdom-of-life/4.json v98:  only a shadowy existence in the pages of history.]
**5i suspect OCR word (not in freq list, 1 swap from common word)** (1)
- wisdom-of-life/4.json v107: outo -> onto? | [Greek: Thaumaston ouden esti me tauth outo legein Kal andanein autoisin autous kal dokein Ka

### mishnah/kulp
**1 bare number mid-sentence** (30)
- bava-batra/5.json v1: is so? If one said to him, “Sell me your yoke for 200 zuz, it is known that no yoke costs 200 zuz.” But
- bava-batra/5.json v1:  yoke for 200 zuz, it is known that no yoke costs 200 zuz.” But the sages say: “The price is not proof.
- bava-batra/9.json v2: , “If my wife shall bear a male he shall be given 100 zuz”, and she had a male, he receives 100 zuz. [I
- bava-batra/9.json v2: e given 100 zuz”, and she had a male, he receives 100 zuz. [If he said, “If my wife shall bear a] femal
- bava-batra/9.json v2: f my wife shall bear a] female she shall be given 200 zuz”, and she had a female, she receives 200 zuz.
**1b number glued to word/punct** (3)
- niddah/10.json v8: ischarge: Bet Shammai say: they convey uncleanness5 to couch and seat6 and are exempt from the sacrif
- niddah/10.json v8: ai say: they convey uncleanness5 to couch and seat6 and are exempt from the sacrifice, But Bet Hillel
- zevachim/3.json v2: without, or what should be applied without, within1 and life-blood is [still] available, a fit [pries
**2 bracketed number marker** (24)
- pirkei-avot/5.json v5: ers were wrought for our ancestors in the Temple: [1] no woman miscarried from the odor of the sacred f
- pirkei-avot/5.json v5: man miscarried from the odor of the sacred flesh; [2] the sacred flesh never became putrid; [3] no fly 
- pirkei-avot/5.json v5:  flesh; [2] the sacred flesh never became putrid; [3] no fly was ever seen in the slaughterhouse; [4] n
- pirkei-avot/5.json v5: ; [3] no fly was ever seen in the slaughterhouse; [4] no emission occurred to the high priest on the Da
- pirkei-avot/5.json v5: urred to the high priest on the Day of Atonement; [5] the rains did not extinguish the fire of the wood
**4b editorial phrases** (24)
- avodah-zarah/3.json v5:  which are their gods; “their gods on the hills” (ibid.), not their hills which are their gods. And why i
- bava-metzia/5.json v11: 22:24), and “Nor shall you place upon him usury” (ibid.) and “You shall not put a stumbling block before 
- bava-metzia/9.json v13: that would be taking someone’s life as a pledge” (ibid.).
- eduyot/2.json v10:  “And from one Sabbath until its [next] Sabbath” (ibid.).
- megillah/4.json v4: less than three verses. And he should not read to the translator more than one verse [at a time], but [if reading 
**5 letters+digits mixed** (17)
- nedarim/11.json v10: There are nine young girls whose vows stand: [1a] a girl who reached majority age who is [like] an
- nedarim/11.json v10: ho reached majority age who is [like] an orphan; [1b] a young girl [who vowed] and [then] reached majo
- nedarim/11.json v10: n] reached majority age who is [like] an orphan; [1c] a young girl who has not yet reached majority ag
- nedarim/11.json v10: t reached majority age, who is [like] an orphan; [2a] a girl who reached majority age and whose father
- nedarim/11.json v10:  who reached majority age and whose father died; [2b] a young girl [who vowed] and [then] reached majo
**5d bad punctuation** (20)
- bikkurim/3.json v6: [he reaches] “My father was a fugitive Aramean” (v.. When he reaches, “My father was a fugitive Aramea
- eduyot/4.json v2: y dig with a pronged tool and cover up [the blood] , but Beth Hillel says: he may not slaughter unless
- eruvin/6.json v6: e companies [of men] who spent Shabbat in one hall:: Bet Shammai says: an eruv for each and every comp
- kelim/20.json v6: Shammai says: when the loops have been tied to it. . Bet Hillel says: when it has been attached. Rabbi
- makkot/1.json v9: ed him, as it says, “by the mouth of two witnesses..” (Deut. 17:6). Another interpretation: “By the mo
**5e odd chars/markup** (5)
- bava-batra/10.json v2: n in a debt document: “100 zuz which are 20 sela (=80”, he (the creditor) can claim only 20 sela; if 
- bava-batra/10.json v2: ; if [it was written] “100 zuz which are 30 sela (=120” he (the creditor) can claim only 100 zuz. [If
- bava-metzia/5.json v1: his so? [If] one bought wheat at a golden dinars [=25 silver dinars] for a kor when such was the mark
- ketubot/10.json v4:  three hundred [receive each] three gold denarii (=seventy-five). If the estate [was worth] three hun
- ketubot/10.json v4:  worth three hundred [receives] six gold denarii (=one hundred and fifty). Similarly, if three person
**5g stray capital inside word** (5)
- berakhot/2.json v2: d said” and between “And the Lord said” and “Emet veYatziv” (true and firm). Rabbi Judah says: between “And 
- berakhot/2.json v2: Judah says: between “And the Lord said” and “Emet veYatziv” one should not interrupt. Rabbi Joshua ben Korha
- horayot/1.json v4: congregation” mentioned here must be fit to issue rulingsIf the court issued a [wrong] decision unwittingly a
- menachot/1.json v4: the mattir was not offered in accordance with the lawBut the sages say: in both cases [the sacrifice] is i
- tamid/5.json v1: hey blessed the people with three blessings: Emet veYatziv, and Avodah, and the priestly benediction. On Sha
**5h unbalanced bracket in verse** (96)
- avodah-zarah/2.json v5: cause they curdle it with the rennet of a nevelah (an animal that was not properly slaughtered.” He (
- avodah-zarah/3.json v5: silver or the gold that is on them and take them” (Deut. 7:25). Rabbi Yose the Galilean says: [it say
- avodah-zarah/3.json v6: If [a Jew] has a house next to an idolatrous shrine an
- avodah-zarah/3.json v9: If one took pieces of wood from it [the asherah tree], they are forbidden to be used. 
- bava-batra/10.json v2: en in a debt document: “100 zuz which are 20 sela (=80”, he (the creditor) can claim only 20 sela; if

### gulistan/ross
**3 page/print debris** (1)
- gulistan/9.json v3: f God on the author of it: his forgiveness on the transcriber. Petition for whatever charitable gift thou mayst

### hammurabi/johns
**2d Footnote/Note text** (1)
- hammurabi/1.json v65a: NOTE.--Here five columns of the monument have been eras
**3c ALL-CAPS run (3+ words)** (1)
- hammurabi/1.json v187: The son of a NER-SE-GA, a palace warder, or the son of a vowed woman no 
**5d bad punctuation** (6)
- hammurabi/1.json v274: . five SE of silver / (d) the hire of a stone-cutter . SE of silver / (e) the hire of a . . . SE of silver
- hammurabi/1.json v274:  stone-cutter . SE of silver / (e) the hire of a . . . SE of silver / (f) the hire of a . . . SE of silver
- hammurabi/1.json v274: hire of a . . . SE of silver / (f) the hire of a . . . SE of silver / (g) the hire of a carpenter four SE 
- hammurabi/1.json v274: of a . . . four SE of silver / (i) the hire of a . . . SE of silver / (j) the hire of a builder. . . SE of
- hammurabi/1.json v274:  a . . . SE of silver / (j) the hire of a builder. . . SE of silver per diem he shall give.

### kojiki/chamberlain
**1 bare number mid-sentence** (1)
- kojiki/143.json v12:  of the river of secluded Hatsuse, and hanging on 303 the sacrificial piles a mirror, bunging on the tr
**5d bad punctuation** (1)
- kojiki/173.json v2: hime, younger sister of Katabu Duke of Miwo, were: ; next Prince Maroko; next Prince Mimi; next Aka-hi
**5f hyphen break "wor- d"** (1)
- kojiki/122.json v6: o the land of Kibi. Then Her Augustness Princess Kuro- made him grandly reside at a place among the mountain-
**5h unbalanced bracket in verse** (17)
- kojiki/121.json v1: verty-stricken. So I remit all people's taxes and [forced labour] from now till three years [hence.]"
- kojiki/132.json v5: aid: "A number of men bearing weapons are barring [the
- kojiki/132.json v6: way across] the mountain. Thou shouldst cross it going round 
- kojiki/38.json v1: illiantly-Like-the-Flowers-of-the-Trees waited on [His Augustness Prince Rice-ear-Ruddy-Plenty, and s
- kojiki/46.json v2: a." This is the ancestor of the Headmen of Yeshinu). On his forthwith entering the mountains, His Aug

### book-of-the-dead/renouf
**2 bracketed number marker** (2)
- book-of-the-dead/181.json v7: , she protects thee, she doubles her care for thee(4)... of the children. The two sisters Isis and Neph
- book-of-the-dead/72.json v5: eer in Tepu. And let me join my two hands together(6) in the divine dwelling which my father Tmu hath g
**2c asterisks** (2)
- book-of-the-dead/110.json v14: * * * * * * *
- book-of-the-dead/97.json v6: * * * * *
**3d all-caps verse (running head?)** (8)
- book-of-the-dead/125.json v1: PART I.
- book-of-the-dead/125.json v47: PART II.
- book-of-the-dead/125.json v90: PART III.
- book-of-the-dead/15.json v1: HYMN I.
- book-of-the-dead/15.json v38: [LITANY.]
**4 translator-voice verse start** (4)
- book-of-the-dead/125.json v163: This chapter is said by the person, when purified and clad in r
- book-of-the-dead/15.json v37: See thou Horus at the Look-out of the ship, and at his
- book-of-the-dead/19.json v7: This chapter is said over a consecrated crown placed upon the f
- book-of-the-dead/64.json v43: This chapter was discovered on a plinth of the god of the Hennu
**5 letters+digits mixed** (8)
- book-of-the-dead/136.json v7: [Chapter 136B]
- book-of-the-dead/137.json v5: [Chapter 137B]
- book-of-the-dead/151.json v22: [Chapter 151A bis]
- book-of-the-dead/153.json v26: [Chapter 153B]
- book-of-the-dead/29.json v3: [Chapter 29B]
**5d bad punctuation** (2)
- book-of-the-dead/172.json v21: tar, and thou washest thy feet upon the stone of..., the banks of the divine lake; thou comest forth a
- book-of-the-dead/63.json v11: rive at the lair of the Lion who defieth slaughter,... following the road by which I set out.
**5h unbalanced bracket in verse** (6)
- book-of-the-dead/175.json v6: [Decree this, Tmu, that if I see thy face I shall n
- book-of-the-dead/175.json v9: t he may feel reverential fear of the divine body (Osiris).]
- book-of-the-dead/30.json v17: Lo! how great art thou [as the Triumphant one.
- book-of-the-dead/75.json v3: [The Tet amulet layeth its two hands upon me and as
- book-of-the-dead/75.json v4: as a god, and let them set me upon that noble path] whereon Thoth travelleth when he appeaseth the tw

### vedas/griffith
**1b number glued to word/punct** (1)
- sv/22.json v68: nds us wealth, prompt with his liberal boons Good 4re the gifts that Indra gives. He is not wroth wit
**2b footnote symbol/superscript** (2)
- rv8/19.json v27: Like a son cherished in his father's houi§e, let our oblation rise unto the Gods.
- rv8/82.json v28: d and strength: For, Indra, thou art kind to us. 2§ O Śatakratu, bring to us all blessings, all felic
**3d all-caps verse (running head?)** (1)
- wyv/10.json v18: = IX. 40.
**4 translator-voice verse start** (12)
- av19/9.json v4: Or, made more keen by Prayer, this mind that standeth 
- av20/111.json v2: Or, Sakra, if thou gladden thee afar or in the sea of 
- av20/111.json v3: Or, Lord of Heroes, if thou aid the worshipper who she
- av20/120.json v2: Or, Indra, when with Ruma, Rusama, Syāvaka, and Kripa 
- rv1/103.json v5: See this abundant wealth that he possesses, and put yo
**5 letters+digits mixed** (4)
- rv3/29.json v2: 1n the two fire-sticks Jātavedas lieth, even as the 
- sv/22.json v68: nds us wealth, prompt with his liberal boons Good 4re the gifts that Indra gives. He is not wroth with 
- wyv/2.json v16: Thou art the eye's guard: guard mine eye, O Agni. I7 The stick which thou, God Agni, laidest round the
- wyv/20.json v84: e Sarasvatî desire with eager love our sacrifice. S5 She who awakens sounds of joy, inspires our hymns
**5b OCR misread words** (3)
- rv6/16.json v27: come the malice of the foe, fight down the malice ofthe foe.
- rv8/13.json v28:  assent to thee, And all the Marut companies come tothe feast.
- rv8/9.json v18:  Sun, And to this man-protecting home the chariot ofthe Aśvins comes.
**5d bad punctuation** (111)
- av1/13.json v4:  lauded thus, to our assembly. To thee, that Arrow,. be our homage, Goddess!
- av1/24.json v1: First, before all, the strong-winged Bird was born;; thou wast the gall thereof. Conquered in fight, t
- av1/9.json v4:  their sacrifice, O Agni, their hopes, their glory,. and their riches' fulness. Prostrate beneath our 
- av10/3.json v24: elleth in the Lord of Life and in this God Supreme,. So may the Charm, etc.
- av10/6.json v27: The Amulet, etc.. That Amulet here hath come to me with splendour a
**5e odd chars/markup** (12)
- av11/1.json v14: Dames have come in radiant beauty. Arise and seize= upon thy strength, O woman. To thee hath sacrific
- av18/2.json v38: ttle once for all, that it may ne'er be fixt again_ A hundred autumns; not before.
- av19/10.json v9: hrough holy works be gracious, and may the Maruts,_ loud in song, be friendly. May Vishnu give felici
- av19/40.json v2: t our intellect, O Waters, nor the power of prayer_ Glide on your way, strength-giving, invocated: ma
- av20/102.json v1: e lauded and adored, showing in beauty through the= dark, Agni the Bull is kindled well,
**5f hyphen break "wor- d"** (54)
- av1/29.json v2: thstand the man who menaces, and him who seeks to injure- us.
- av1/9.json v4: neath our feet his foes and rivals. Uplift him to the- loftiest cope of heaven.
- av10/1.json v21:  I will cut thy throat and hew thy feet off. Run, be- gone! Indra and Agni, Guardian Lords of living creatur
- av10/2.json v3:  and thighs, who was their generator, those props where- by the trunk grew firmly stablished? 43 Who and how 
- av10/7.json v27: deeply versed in Holy Lore, some know those three-and- thirty Gods.
**5g stray capital inside word** (37)
- av4/34.json v1: he Brāhman, which guards the worlds from breaking atIthe centre,—I with this Odana will conquer Mrityu.
- rv10/113.json v2: majesty of his Viṣṇu extols and lauds, making the stalCthat gives the meath flow forth with inight. When Indr
- rv10/115.json v3: Praise him, yourGod who, bird-like, rests upon a tree, scattering dro
- rv10/21.json v5: He was Vivasvān's envoy, at your glad carouse-the weIl-loved friend of Yama, Thou art waxing great.
- rv10/31.json v3: e have obtained the power of case and comfort, we haVe become acquainted, with Immortals.
**5h unbalanced bracket in verse** (6)
- av20/81.json v2: elp us to a stable full of kine, O Thunderer, with) wondrous aids.
- av20/82.json v2:  there better, Maghavan, than thine: a father even) is no more.
- av6/72.json v2: Velut penis (tayadarus quem ventus permagnum fecit, quantus. es
- av7/45.json v2: Kuhl), the Queen of Gods and immortality, called to ass
- rv9/33.json v4: Three several words are uttered: kine are ]owing, cows who give their milk: The Tawny-hued go
**5i suspect OCR word (not in freq list, 1 swap from common word)** (19)
- av12/1.json v62: frec -> free? | Let thy breasts, frec from sickness and Consumption, be. Prithivī, prod
- av12/4.json v47: seeond -> second? | hreefold are kine, Vilipti, cow, the mother of no seeond calf: These one should give to priests, and he wi
- av2/7.json v2: augry -> angry? | h curse of a female relative, Curse uttered by an augry priest, all these we tread beneath our feet.
- av6/70.json v1: upou -> upon? | , So let thy heart and soul, O Cow, be firmly set upou thy calf.
- av7/97.json v1: plaee -> place? | green and golden: these are gold necklets. in the plaee of him who worships.

### russell-problems/russell
**2 bracketed number marker** (25)
- russell-problems/1.json v9: o very difficult questions at once arise; namely, (1) Is there a real table at all? (2) If so, what sor
- russell-problems/1.json v9:  arise; namely, (1) Is there a real table at all? (2) If so, what sort of object can it be?
- russell-problems/1.json v11: us our two questions may be re-stated as follows: (1) Is there any such thing as matter? (2) If so, wha
- russell-problems/1.json v11: s follows: (1) Is there any such thing as matter? (2) If so, what is its nature?
- russell-problems/1.json v16: e remembered that we asked two questions; namely, (1) Is there a real table at all? (2) If so, what sor
**3d all-caps verse (running head?)** (1)
- russell-problems/15.json v14: BIBLIOGRAPHICAL NOTE
**4 translator-voice verse start** (5)
- russell-problems/12.json v22: It will be seen that minds do not create truth or falsehood. 
- russell-problems/13.json v11: It will be remembered that at the end of Chapter XI we sugges
- russell-problems/5.json v13: It will be seen that among the objects with which we are acqu
- russell-problems/5.json v22: It will be seen that there are various stages in the removal 
- russell-problems/9.json v7: It will be seen that no sentence can be made up without at le
**4b editorial phrases** (1)
- russell-problems/14.json v2: all adopt, which is that of many, if not most, of the commentators and has the merit of giving an interesting and im
**5e odd chars/markup** (1)
- russell-problems/8.json v3: ate. His stock instance was the proposition 7 + 5 = 12. He pointed out, quite truly, that 7 and 5 hav
**5h unbalanced bracket in verse** (1)
- russell-problems/6.json v20: b) Under the same circumstances, a sufficient number

### prose-edda/anderson
**5d bad punctuation** (1)
- gylfaginning/14.json v4: t wonder, which I never could have deemed possible.. One end of the horn stood in the sea, but that yo
**5e odd chars/markup** (1)
- gylfaginning/15.json v4: found a certain cave wherein sat a giantess (gygr = ogress) whose name was Thok. They requested her t

### freud-intro/hall
**2c asterisks** (2)
- freud-intro/2.json v50: ls me, (but it is not love) I would not lose you: * * * * * * I could teach you How to choose right, but then I
- freud-intro/2.json v53: "* * * but if mine, then yours, And so all yours."
**3 page/print debris** (1)
- freud-intro/8.json v22: ere ice-bound with him during the winter (Vol. 1, page 336). "Very significant in determining the trend of o
**3b bare p./pp. ref** (1)
- freud-intro/2.json v48:  Freud (Psychopathology of Everyday Life, 2d ed., p. 48), it shows that the poets well know the meaning o
**3c ALL-CAPS run (3+ words)** (1)
- freud-intro/15.json v23: GENERAL THEORY OF THE NEUROSES
**3d all-caps verse (running head?)** (8)
- freud-intro/15.json v23: GENERAL THEORY OF THE NEUROSES
- freud-intro/2.json v25: OCTAVIO.
- freud-intro/2.json v30: OCTAVIO.
- freud-intro/2.json v34: OCTAVIO.
- freud-intro/2.json v39: OCTAVIO.
**4 translator-voice verse start** (2)
- freud-intro/3.json v34: Mr. Y. obviously does not want to have his fortunate r
- freud-intro/8.json v20: See what an abundance of information we have gained, w
**5d bad punctuation** (1)
- freud-intro/8.json v22: onsisted of a menu following her name (Anna F......, strawberry, huckleberry, egg-dish, pap), as a rea
**5e odd chars/markup** (6)
- freud-intro/15.json v14: ncle, while they were sitting in the latter's auto_mobile, gave him a kiss. He very quickly supplies 
- freud-intro/23.json v9: l Cause of the determined by experiences neurosis == libido fixation + (traumatic element) | +-------
- freud-intro/23.json v9:  Cause of the determined by experiences neurosis == libido fixation + (traumatic element) | +--------
- freud-intro/23.json v9: neurosis == libido fixation + (traumatic element) | +-------------------------+----------------------
- freud-intro/23.json v9: -----------------------+------------------------+ | | Sexual constitution Infantile experience (pre-h
**5h unbalanced bracket in verse** (3)
- freud-intro/8.json v7: a). A boy of 22 months is to present a basket of che
- freud-intro/8.json v8: b). A little girl of three and a quarter years makes
- freud-intro/8.json v9: c). A boy of five and a quarter years is taken on an

### metaphysics/ross-meta
**1 bare number mid-sentence** (1)
- metaphysics/13.json v35: 's--or, for that matter, units--the units in this 10 must differ. For if they do not differ, neither w
**2 bracketed number marker** (231)
- metaphysics/1.json v11:  this science alone has both these qualities; for (1) God is thought to be among the causes of all thin
- metaphysics/1.json v11: es of all things and to be a first principle, and (2) such a science either God alone can have, or God 
- metaphysics/1.json v50: ifference to their priority and posteriority. For (1) in a way the property of being most elementary of
- metaphysics/1.json v50: t to be denser than air but rarer than water. But (2) if that which is later in generation is prior in 
- metaphysics/10.json v1: ur heads, though the word is used in more senses. (1) There is the continuous, either in general, or es
**4 translator-voice verse start** (1)
- metaphysics/12.json v9: Or, as we are wont to put it, in a sense they have and
**5 letters+digits mixed** (4)
- metaphysics/14.json v35: ultiplied must be the same; therefore the product 1X2X3 must be measurable by 1, and 4X5X6 by 4 and there
- metaphysics/14.json v35: re the product 1X2X3 must be measurable by 1, and 4X5X6 by 4 and therefore all products into which the sa
- metaphysics/14.json v35:  that factor. The number of fire, then, cannot be 2X5X3X6 and at the same time that of water 2X3.
- metaphysics/14.json v35: not be 2X5X3X6 and at the same time that of water 2X3.
**5h unbalanced bracket in verse** (4)
- metaphysics/13.json v5: al solid there must be others which are separate. (For incomposites are prior to compounds; and if th
- metaphysics/13.json v27:  just number, as some say, it follows that either (1) there is a first in it and a second, each being
- metaphysics/13.json v57:  of plurality involves many other objections; for (a) each of the parts must be indivisible (or it wi
- metaphysics/3.json v16: (7) Besides this, even if the genera are in the hig

### kuzari/hirschfeld
**1 bare number mid-sentence** (1)
- kuzari/1.json v73: The Rabbi: They know as much as we do. Aristotle 13 defined it as the beginning and primary cause thr
**3c ALL-CAPS run (3+ words)** (1)
- kuzari/4.json v25: , in its turn, is congruous to the tangible name, JHW, JWH, HWJ, HJW, WJH, WHJ. Each of these groups was responsible for one dir
**4b editorial phrases** (19)
- kuzari/2.json v4: d. xix. 20). Metaphorically He is called J H W H (ibid.) who descended on the mount Sinai. We shall discu
- kuzari/2.json v18: nd 'The land shall keep a Sabbath unto the Lord' (ibid. 2). It is forbidden to sell it for ever, as it is
- kuzari/2.json v34: . 10); 'Thou shalt return unto the Lord thy God' (ibid. 2), finally, the song: 'Give ear' (chap. xxxii. 1
- kuzari/4.json v15: e verse: 'Let my Lord, I pray Thee, go among us' (ibid. xxxiv. 9). The meaning of Elōhim can be grasped b
- kuzari/4.json v25: hing else; ten and not nine, ten and not eleven' (ibid. i. 4-5). A deep secret lies in the fact that the 
**5d bad punctuation** (9)
- kuzari/3.json v11: 'Thou knowest my downsitting and mine uprising . . . Thou searchest out my path and my lying down, and
- kuzari/3.json v23: y item it is said: 'And Bezaleel made the ark . . ., the lid . . ., the carpets . . .,' and concerning
- kuzari/3.json v23: id: 'And Bezaleel made the ark . . ., the lid . . ., the carpets . . .,' and concerning each of them i
- kuzari/3.json v23: ade the ark . . ., the lid . . ., the carpets . . .,' and concerning each of them is stated: 'Just as 
- kuzari/3.json v38: at this was the opinion of Anan, or Benjamin, Saul,, or others, then they admit the authority of tradi
**5h unbalanced bracket in verse** (3)
- kuzari/2.json v12: hich, as stated before, is the essence and kernel [of the nations]. In the second instance, it would 
- kuzari/2.json v28:  of the ark of the covenant of the Lord your God' (Deut. xx)d. 26). From there went forth a twofold k
- kuzari/5.json v20: g verse intelligible: 'And God did prove Abraham' (Gen. xxii. 1), in order to render his theoretical 
**5i suspect OCR word (not in freq list, 1 swap from common word)** (1)
- kuzari/5.json v20: exeept -> except? |  dwelt among them. Afterwards it became doubtful, exeept in the hearts of the faithful, whether these even

### lucretius/leonard
**2c asterisks** (44)
- dnr/1.json v7: *****
- dnr/1.json v17: *****
- dnr/1.json v22: *****
- dnr/1.json v40: *****
- dnr/1.json v43: *****
**3 page/print debris** (1)
- dnr/4.json v29:  Along the pores and intertwined paths Of the loose-textured tongue. And so, when smooth The bodies of the
**3c ALL-CAPS run (3+ words)** (1)
- dnr/1.json v13: NOTHING EXISTS per se EXCEPT ATOMS AND THE VOID
**5g stray capital inside word** (1)
- dnr/3.json v7:  Yet as a rule, almost upon the skin These motion aIl are stopped, and this is why We have the power to
**5h unbalanced bracket in verse** (2)
- dnr/2.json v53: . Oho, I'll follow thee until thou grant The seed (which here thou say'st speaks, laughs, and
- dnr/2.json v54: ***** thinks) Is yet derived out of other seeds Which in their 

### nihongi/aston
**1 bare number mid-sentence** (21)
- nihongi/18.json v14: ra and Lower Kuhabara, as well as land in Takefu, 40 chô in all. Ohotomo no Ohomuraji, by command of t
- nihongi/27.json v12: l Pok-sin, Minister of Pèkché, of 100,000 arrows, 500 kin of raw silk, 1000 kin of floss silk, 1000 tan
- nihongi/27.json v12: f Pèkché, of 100,000 arrows, 500 kin of raw silk, 1000 kin of floss silk, 1000 tan of cloth, 1000 hides 
- nihongi/27.json v12: ows, 500 kin of raw silk, 1000 kin of floss silk, 1000 tan of cloth, 1000 hides of leather, and 3000 kok
- nihongi/27.json v89: mpanions received presents of 14 hiki of brocade, 19 hiki of yuhada, 24 hiki of dark red stuff, 24 tan
**2 bracketed number marker** (4)
- nihongi/14.json v98: The Pèkché record says:—"King Kèro, year Kinoto U (475), Winter. A large army from Koryö came and besiege
- nihongi/26.json v73: on to Thang of Wu. In the year Tsuchinoto Hitsuji (659), the 7th month, and the 3rd day of the month, the
- nihongi/27.json v169:  in height, and was born in the year Hinoye Tatsu (656), so that he was in this year sixteen years of age
- nihongi/29.json v518: 0th day of the 12th month of the year Kinoto Tori (685) be absolved from payment."
**2c asterisks** (8)
- nihongi/10.json v50: uki / With thy double ranges— / Ye good islands / * * * * * * / Ye have seen face to face / My spouse of Kibi.
- nihongi/11.json v8: At the ferry of Uji / * * * * * / Among the pole-men / Those who are nimblest / W
- nihongi/11.json v10:  That growest by the ferry— / The ferry of Uji! / * * *In my heart I thought / To cut thee, / In my heart
- nihongi/11.json v69: The mulberry tree / * * * / Which Iha no hime / Will not listen to even abs
- nihongi/11.json v93: O Aso of Uchi! / * * * * * * / Thou, beyond all others, / A man distant of age
**3c ALL-CAPS run (3+ words)** (1)
- nihongi/13.json v46: articles sent as tribute and the number of ships. THE EMPEROR ANAHO (Ankō Tennō)

### talmud/cohen
**1 bare number mid-sentence** (1)
- berakhot/11.json v47: . xi. 13 ff.), "And the Lord said" etc. (Num. xv, 37 ff.). After that they uttered with the people thr
**4b editorial phrases** (218)
- berakhot/10.json v1: ith "Happy" as it is written, "Happy is the man" (ibid. i. 1 ) and concluded with "Happy" as it is writte
- berakhot/10.json v1: en, "Happy are all they that take refuge in Him" (ibid. ii. 12).
- berakhot/10.json v8: d, Michtam; when he fled from Saul, in the cave" (ibid. Ivii. 1). Which incident happened first? Surely t
- berakhot/10.json v10:  ever, they are done in truth and righteousness" (ibid. cxi. 8).
- berakhot/10.json v13: , and all that I am within, bless His holy name" (ibid. ciii. 1).
**5 letters+digits mixed** (7)
- berakhot/11.json v27: R. Jacob [[fol. 11b.]] said in the name of R. Osha'ya:
- berakhot/12.json v54: countries whither I had driven them" (Jer. xxiii. 7f.)?
- berakhot/13.json v66: R. Judah says: In the middle, he may greet [[fol. 14a.]] because of fear and return a salutation out of
- berakhot/4.json v46: une with your own heart upon your bed, and [[fol. 5a.]] be still. Selah " (Ps. iv. 5).
- berakhot/58.json v11: after the fire a still small voice' (I Kings xix. 11f.)."
**5d bad punctuation** (227)
- berakhot/10.json v27: zekiah and said to Isaiah, "Go and visit the sick" ; as it is said, "In those days was Hezekiah sick u
- berakhot/10.json v48: t was a verandah, since it is written kir "a wall" ; but for him who says it was an upper chamber, wha
- berakhot/10.json v50: mber, since it is written 'aliyyah "upper chamber" ; but for him who says it was a verandah, what mean
- berakhot/10.json v69: and in the morning he should stand up [to read it] ; as it is said, "When thou liest down and when tho
- berakhot/11.json v2: the text should read, "In the morning and at even" ; what means "When thou liest down and when thou ri
**5g stray capital inside word** (3)
- berakhot/15.json v55:  name of the Almighty] distinctly" ; and read not beZalmon "in Zalmon," but besalmawet "in the shadow of dea
- berakhot/44.json v9:  satisfied, and bless the Lord thy God" (ibid. v. lO).
- berakhot/6.json v33:  is said, "Then stood up Phineas and prayed" (Ps. cvL 30).
**5h unbalanced bracket in verse** (13)
- berakhot/13.json v23: No; for] what means If he directed his heart to read? Just
- berakhot/13.json v25: the words of Rabbi; but the Sages say: may be read] in any language.
- berakhot/14.json v3: Ahi [asked of him] a Tanna of the school of R. Hiyya, a
- berakhot/17.json v4: to add at the conclusion of his prayer: O my God! (Guard my tongue from evil and my lips from speakin
- berakhot/18.json v15: g man !' Are there, then, in the whole world sons [born of! dead men? But, 'son of a living man' [mea
**5i suspect OCR word (not in freq list, 1 swap from common word)** (1)
- berakhot/56.json v19: amoug -> among? | He went into exile amoug the Romans, and sat down at the door of the king'

### art-of-war/giles-aow
**2 bracketed number marker** (56)
- art-of-war/1.json v4: These are: (1) The Moral Law; (2) Heaven; (3) Earth; (4) The Com
- art-of-war/1.json v4: These are: (1) The Moral Law; (2) Heaven; (3) Earth; (4) The Commander; (5) Method 
- art-of-war/1.json v4: These are: (1) The Moral Law; (2) Heaven; (3) Earth; (4) The Commander; (5) Method and discipli
- art-of-war/1.json v4: se are: (1) The Moral Law; (2) Heaven; (3) Earth; (4) The Commander; (5) Method and discipline.
- art-of-war/1.json v4: al Law; (2) Heaven; (3) Earth; (4) The Commander; (5) Method and discipline.
**5f hyphen break "wor- d"** (1)
- art-of-war/13.json v20: inding out the names of the attendants, the aides-de- camp, the door-keepers and sentries of the general in 

### seneca-morals/lestrange
**3c ALL-CAPS run (3+ words)** (10)
- seneca-morals/10.json v1: BENEFIT TO HIMSELF?
- seneca-morals/13.json v1: IS VERY RARELY TO BE CHALLENGED, AND NEVER TO BE UPBRAIDED.
- seneca-morals/34.json v1: HAPPY OR MISERABLE.
- seneca-morals/36.json v1: DESPITE OF ALL MISFORTUNE.
- seneca-morals/45.json v8: SENECA OF ANGER.
**3d all-caps verse (running head?)** (9)
- seneca-morals/10.json v1: BENEFIT TO HIMSELF?
- seneca-morals/13.json v1: IS VERY RARELY TO BE CHALLENGED, AND NEVER TO BE UPBRAIDED.
- seneca-morals/20.json v5: SENECA OF A HAPPY LIFE.
- seneca-morals/28.json v1: MISFORTUNES.
- seneca-morals/34.json v1: HAPPY OR MISERABLE.
**5e odd chars/markup** (2)
- seneca-morals/9.json v1: ng maintains his station: for where fortune is par__tial, it is enough that the good-will is equal. T
- seneca-morals/9.json v1: g maintains his station: for where fortune is par__tial, it is enough that the good-will is equal. Th

### euripides/buckley
**2b footnote symbol/superscript** (21)
- iphigenia-in-aulis/1.json v25: And go out of the gates quickly,† for if you meet with the procession,† again go fo
- iphigenia-in-aulis/1.json v25: tes quickly,† for if you meet with the procession,† again go forth, shake the reins, going to the tem
- iphigenia-in-aulis/2.json v2: Thou earnest, O Paris, †where thou wast trained up a shepherd with the whi
- iphigenia-in-aulis/2.json v2: sses drove thee mad, which sends thee into Greece,† before the ivory-decked palaces, thou who didst s
- iphigenia-in-aulis/2.json v2: gainst the bulwarks of Troy with spears and ships.† Alas! alas! great are the fortunes of the great. 
**2c asterisks** (10)
- iphigenia-in-aulis/1.json v28: rytus had power. But the white-oared Taphian host * * * * led, which Meges ruled, the offspring of Phyleus,
- iphigenia-in-aulis/1.json v28: ple. To which if any one add the barbarian barks, * * * * it will not obtain a return. * * * * Where I behe
- iphigenia-in-aulis/1.json v28: arian barks, * * * * it will not obtain a return. * * * * Where I beheld the naval expedition, but hearing 
- iphigenia-in-tauris/1.json v16: nment of prosperous kings will there be in Argos? * * * * And labor upon labor comes on * * * * with his wi
- iphigenia-in-tauris/1.json v16: e in Argos? * * * * And labor upon labor comes on * * * * with his winged mares driven around. But the sun,

### social-contract/cole
**3c ALL-CAPS run (3+ words)** (15)
- social-contract/48.json v3: WHICH WON THE PRIZE AT THE ACADEMY OF DIJON IN 1750, ON THIS QUESTION PROPOSED BY THE ACADEMY:
- social-contract/48.json v3: WON THE PRIZE AT THE ACADEMY OF DIJON IN 1750, ON THIS QUESTION PROPOSED BY THE ACADEMY:
- social-contract/48.json v4: HAS THE RESTORATION OF THE ARTS AND SCIENCES HAD A PURIFYING EFFECT UPON MORALS?
- social-contract/48.json v4: AS THE RESTORATION OF THE ARTS AND SCIENCES HAD A PURIFYING EFFECT UPON MORALS?
- social-contract/48.json v12: OF THE ARTS AND SCIENCES
**3d all-caps verse (running head?)** (21)
- social-contract/21.json v7: BOOK III
- social-contract/39.json v11: BOOK IV
- social-contract/48.json v2: A DISCOURSE
- social-contract/48.json v7: PREFACE
- social-contract/48.json v11: MORAL EFFECTS
**4 translator-voice verse start** (5)
- social-contract/2.json v11: See a short treatise of Plutarch's entitled "That Anim
- social-contract/4.json v3: It will be said that the despot assures his subjects civil tr
- social-contract/48.json v212: See Appendix.
- social-contract/48.json v294: Compare without partiality the state of the citizen with t
- social-contract/48.json v306: See "the faculty of self-improvement".
**5e odd chars/markup** (2)
- social-contract/48.json v215:  gave the human race the softest hearts, who gave < them tears.
- social-contract/48.json v364: ular troops, in order to garrison their towns; but> however lawful their motives, it is to be feared 

### vendidad/darmesteter
**5e odd chars/markup** (39)
- vendidad/3.json v13: e Dakhmas on which corpses of men are deposited.' __________________________
- vendidad/3.json v13:  Dakhmas on which corpses of men are deposited.' __________________________
- vendidad/3.json v13: Dakhmas on which corpses of men are deposited.' __________________________
- vendidad/3.json v13: akhmas on which corpses of men are deposited.' __________________________
- vendidad/3.json v13: khmas on which corpses of men are deposited.' __________________________
**5h unbalanced bracket in verse** (8)
- vendidad/16.json v16:  the unclean thigh, but without sexual intercourse) what is the penalty that he shall pay? Ahura Mazd
- vendidad/19.json v42: [‘I invoke the Kara fish, who lives beneath waters 
- vendidad/19.json v43: , Paitisha the most Daêva-like amongst the Daêvas.]
- vendidad/21.json v18: [‘I drive away Ishirê, I drive away Aghûirê, I driv
- vendidad/21.json v23: e unto death the living world of the holy spirit!']

### epictetus/long-epictetus
**4 translator-voice verse start** (1)
- discourses-2/16.json v6: See how tragedy is made when common things happen to s
**5c Greek/Cyrillic inside word** (1)
- discourses-1/25.json v2: ders, you will say. Produce your praecognitions (poλnes), produce the proofs of philosophers, produce 
**5d bad punctuation** (2)
- discourses-2/23.json v6: about this, considering all other things of second.. ary value compared with this, but yet, as far as 
- discourses-3/13.json v4: are able, but conformably to nature: but not . . . . Practise, sometimes a way of living like a person

### yashts/darmesteter-yt
**2 bracketed number marker** (1)
- yashts/7.json v4: iness.; it has the same meaning in Vend. XVIII, 9 [23]; cf. Yt. XXII, 18.}
**5d bad punctuation** (28)
- yashts/10.json v59:  at his will; harmless to the tiller of the ground,...., beneficent; he, of the ten thousand spies, th
- yashts/10.json v59: his will; harmless to the tiller of the ground,...., beneficent; he, of the ten thousand spies, the po
- yashts/10.json v113: ostrils of the horses quiver, when the poniards...., when the strings of the bows whistle and shoot sh
- yashts/13.json v11: u, and I develop in it the bones, the hair, the...., the entrails, the feet, and the sexual organs.
- yashts/13.json v22: ôtu, and develop in it the bones, the hair, the...., the entrails, the feet, and the sexual organs;
**5e odd chars/markup** (23)
- yashts/13.json v122: p the Fravashi of the holy Vohu-ustra, the son of Ãkhnangha. We worship the Fravashi of the holy Vîvar
- yashts/22.json v40:  from goodness of spirit and excellence of mind.' ______________________
- yashts/22.json v40: from goodness of spirit and excellence of mind.' ______________________
- yashts/22.json v40: rom goodness of spirit and excellence of mind.' ______________________
- yashts/22.json v40: om goodness of spirit and excellence of mind.' ______________________
**5h unbalanced bracket in verse** (3)
- yashts/24.json v58: dom from sorrow, in which thou dost appear to me; [and so thou, O youth of good thoughts, good words,
- yashts/24.json v59: ' "When thou wouldst see a man ] making derision and deeds of idolatry, or rejecti
- yashts/7.json v4: iness.; it has the same meaning in Vend. XVIII, 9 [23]; cf. Yt. XXII, 18.}

### the-crowd/le-bon
**1 bare number mid-sentence** (1)
- the-crowd/3.json v30: r a whole week. Yet official statistics show that 850 sailing vessels and 203 steamers were lost in the
**3b bare p./pp. ref** (2)
- the-crowd/7.json v31: stave le Bon, "L'Homme et les Societes," vol. ii. p. 116. 1881.
- the-crowd/8.json v39:  of pontificate in the hands of a virtuous man!" (pp. 91 and 220.)
**3c ALL-CAPS run (3+ words)** (41)
- the-crowd/1.json v3:  It forms a single being, and is subjected to the LAW OF THE MENTAL UNITY OF CROWDS.
- the-crowd/1.json v9: umstances, too, that what I have called above the PSYCHOLOGICAL LAW OF THE MENTAL UNITY OF CROWDS comes into play.
- the-crowd/11.json v4: tuations, the spirit of the jury has not changed: ITS VERDICTS HAVE REMAINED THE SAME."
- the-crowd/13.json v43: with which we have been so reproached," he says, "WERE NOT DESIRED BY US TWO DAYS, A SINGLE DAY BEFORE THEY WERE TAKEN: IT WAS THE 
- the-crowd/13.json v43: ed," he says, "WERE NOT DESIRED BY US TWO DAYS, A SINGLE DAY BEFORE THEY WERE TAKEN: IT WAS THE CRISIS AND NOTHING ELSE THAT GAVE RIS
**3d all-caps verse (running head?)** (29)
- the-crowd/1.json v1: MENTAL UNITY.
- the-crowd/2.json v5: 1. IMPULSIVENESS, MOBILITY, AND IRRITABILITY OF CROWDS.
- the-crowd/2.json v13: 2. THE SUGGESTIBILITY AND CREDULITY OF CROWDS.
- the-crowd/2.json v44: 3. THE EXAGGERATION AND INGENUOUSNESS OF THE SENTIMENTS OF CROWDS.
- the-crowd/2.json v57: 4. THE INTOLERANCE, DICTATORIALNESS AND CONSERVATISM OF CROWDS.
**4 translator-voice verse start** (3)
- the-crowd/2.json v3: It will be remarked that among the special characteristics of
- the-crowd/2.json v37: It will be remarked that these recognitions are most often ma
- the-crowd/7.json v34: It will be noted that in cases analogous to those I have just
**4b editorial phrases** (2)
- the-crowd/13.json v21: M. Clemenceau.--Note of the Translator.
- the-crowd/8.json v33: rks refer to the French newspaper press.--Note of the Translator.
**5d bad punctuation** (12)
- the-crowd/11.json v4: al preoccupations inherent in their situation. . . . The majority of the jurors chosen are persons eng
- the-crowd/11.json v4: ing to certain branches of the administration. . . . Both opinions and professions counting for nothin
- the-crowd/12.json v11:  being spies in the pay of the Government, &c. . . . A citizen leaves the hall with a black eye.
- the-crowd/4.json v8: station should have lasted for five centuries. . . . It would be inexplicable that the thirty legions 
- the-crowd/4.json v8:  near the town of Lyons in honour of Augustus. . . . Its priests, elected by the united Gallic cities,

### mahabharata/ganguli
**1 bare number mid-sentence** (2)
- mbh11/25.json v4: "Yudhishthira answered, ‘One billion 660 million and 20,000 men have fallen in this battle
- mbh12/198.json v19: all by exerting my own might?' Just at that time, 01 monarch, (king) Ikshvaku, who had set out on a so
**2 bracketed number marker** (2)
- mbh12/236.json v3: with respect to these two doctrines that maintain (1) that things exist by their own nature and (2) tha
- mbh12/236.json v3: ain (1) that things exist by their own nature and (2) that they flow (in consequence of their own natur
**2d Footnote/Note text** (1)
- mbh12/363.json v1: NOTE: There was no section CCLXIV in the source edition
**3 page/print debris** (1)
- mbh7/185.json v1:  as CLXXXIX shows up in the running page heads on page 439. Hence the section numbering in our etext jumps f
**3c ALL-CAPS run (3+ words)** (2)
- mbh1/236.json v7: END OF ADI PARVA
- mbh12/173.json v2: "YUDHISHTHIRA SAID, 'THOU hast, O grandsire, discoursed upon the auspicious
**3d all-caps verse (running head?)** (1)
- mbh1/236.json v7: END OF ADI PARVA
**4 translator-voice verse start** (1)
- mbh3/56.json v2: Or, if thou couldst choose in thy heart Varuna amongst
**5d bad punctuation** (26)
- mbh12/105.json v1: their consequences, I desire to live in this world.. I am incapable of adopting these ways that thou p
- mbh12/119.json v5: nning even the smallest benefit. For these reasons.. the king should act with mildness in taking wealt
- mbh12/14.json v2: lates like chatakas but thou dost not gladden them.. O monarch, gladden these thy brothers, that resem
- mbh12/152.json v16: e the bird and the beast, both possessed of wisdom.. were thus disputing and while the kinsmen of the 
- mbh12/183.json v6: . Touch is of various kinds: warm, cold, agreeable.. disagreeable, indifferent, burning, mild, soft, l
**5e odd chars/markup** (17)
- mbh1/236.json v8: Sacred Texts | Hinduism
- mbh10/18.json v8: Sacred Texts | Hinduism
- mbh11/16.json v1: arata, Book 11: Stri Parva: Stri-vilapa-parva:... | Internet Sacred Text Archive Sacred Texts Hinduis
- mbh11/26.json v4: Sacred Texts | Hinduism
- mbh13/168.json v5: Sacred Texts | Hinduism
**5h unbalanced bracket in verse** (122)
- mbh1/118.json v2: aya said, 'O utterer of Brahma, thou hast recited (everything
- mbh1/118.json v3: about) the extraordinary birth among men, of the sons of
- mbh1/140.json v7: l. Then the king of the Panchalas, accompanied by (the generalissimo
- mbh1/140.json v8: of his forces) Satyajit, rushed with speed at Arjuna like the As
- mbh1/160.json v2: onest life? If the daughter of thine is solicited (in marriage) by persons dishonourable and vain and

### bible/dra
**3c ALL-CAPS run (3+ words)** (19)
- 1ma/8.json v23: GOOD SUCCESS BE TO THE ROMANS, and to the people of the Jews, by sea and by lan
- dan/5.json v25: And this is the writing that is written: MANE, THECEL, PHARES.
- ezk/34.json v23: AND I WILL SET UP ONE SHEPHERD OVER THEM, and he shall feed them, even my servant David: h
- gen/28.json v14:  IN THEE and thy seed all the tribes of the earth SHALL BE BLESSED.
- hab/3.json v1: A PRAYER OF HABACUC THE PROPHET FOR IGNORANCES.
**3d all-caps verse (running head?)** (1)
- hab/3.json v1: A PRAYER OF HABACUC THE PROPHET FOR IGNORANCES.
**4 translator-voice verse start** (22)
- 1th/5.json v15: See that none render evil for evil to any man; but eve
- 2co/10.json v7: See the things that are according to outward appearanc
- 2ki/10.json v10: See therefore now that there hath not fallen to the gr
- deu/1.json v21: See the land which the Lord thy God giveth thee: go up
- deu/11.json v32: See therefore that you fulfill the ceremonies and judg
**5h unbalanced bracket in verse** (9)
- 1ch/5.json v1: Now the sons of Ruben the firstborn of Israel, (for he was his firstborn: but forasmuch as he defi
- 1ch/5.json v2:  but the first birthright was accounted to Joseph.)
- 1ki/10.json v11: (The navy also of Hiram, which brought gold from Op
- 1ki/10.json v12: ne trees as these brought, nor seen unto this day.)
- 1ki/8.json v41: ll come out of a far country for thy name’s sake, (for they shall hear everywhere of thy great name a
**6 empty verse** (61)
- 1ch/11.json v33: 
- 1ch/11.json v47: 
- 1ch/20.json v8: 
- 1ki/22.json v5: 
- 1sa/20.json v22: 

### bible/vulgate
**5h unbalanced bracket in verse** (12)
- 1ch/5.json v1: Filii quoque Ruben primogeniti Israël. (Ipse quippe fuit primogenitus ejus: sed cum violas
- 1ch/5.json v2: nati sunt: primogenita autem reputata sunt Joseph.)
- 1ki/10.json v11: (Sed et classis Hiram, quæ portabat aurum de Ophir,
- 1ki/10.json v12:  ligna thyina, neque visa usque in præsentem diem.)
- 1ki/8.json v41: cum venerit de terra longinqua propter nomen tuum (audietur enim nomen tuum magnum, et manus tua fort
**6 empty verse** (55)
- 1ch/11.json v33: 
- 1ch/20.json v8: 
- 1ki/22.json v5: 
- 1sa/20.json v22: 
- 2co/1.json v24: 

### pensees/trotter
**1 bare number mid-sentence** (1)
- pensees/11.json v117:  the small first. Thus, 7 and 62 make 69. Of this 70 there will then remain the 70th, that is to say, 
**2 bracketed number marker** (6)
- pensees/1.json v32: oquence is an art of saying things in such a way--(1) that those to whom we speak may listen to them wi
- pensees/1.json v32: ay listen to them without pain and with pleasure; (2) that they feel themselves interested, so that sel
- pensees/10.json v97: Two great revelations are these. (1) All things happened to them in types: vere Israel
- pensees/10.json v97:  Israelitae, vere liberi, true bread from Heaven. (2) A God humbled to the Cross. It was necessary that
- pensees/3.json v108:  world, according to these different assumptions: (1) that we could always remain in it; (2) that it is
**3 page/print debris** (1)
- pensees/9.json v141: Page 27. R. Hakadosch (anno 200), author of the Mischna, 
**3b bare p./pp. ref** (3)
- pensees/11.json v135: Prophecies.--In Egypt.--Pugio Fidei, p. 659. Talmud.
- pensees/2.json v202: n hidden. When I see some of these in history (as p. 184), they please me greatly. But after all they have
- pensees/9.json v125:  point out that he read the book. Baronius, Ann., p. 180: Nullus penitus Hebraeorum antiquorum reperitur q
**3c ALL-CAPS run (3+ words)** (1)
- pensees/7.json v204:  "Si manseritis ... VERE mei discipuli eritis, et VERITAS LIBERABIT VOS." Responderunt: "Semen Abrahae sumus, et nemini s
**4 translator-voice verse start** (3)
- pensees/2.json v3: Or, First part: That nature is corrupt. Proved by natu
- pensees/7.json v303: "Compare not thyself with others, but with Me. If thou dost
- pensees/8.json v28: It will be one of the confusions of the damned to see that th
**4b editorial phrases** (1)
- pensees/9.json v67: That this priesthood should be eternal. Ibid.
**5e odd chars/markup** (2)
- pensees/9.json v3: J. C. Heathens | Mahomet \ / Ignorance of God.
- pensees/9.json v3: J. C. Heathens | Mahomet \ / Ignorance of God.
**5h unbalanced bracket in verse** (14)
- pensees/13.json v182: [We must judge soberly of divine ordinances, my fat
- pensees/13.json v183: Saint Paul in the isle of Malta.]
- pensees/2.json v42: [But perhaps this subject goes beyond the capacity 
- pensees/2.json v47: e and a grasp capable of laying hold of the truth.]
- pensees/2.json v164: [To bid a man live quietly is to bid him live happi

### montaigne/cotton
**1 bare number mid-sentence** (1)
- montaigne-1/19.json v22: year commenced at Easter, so that the 1st January 1563 became the first day of the year 1563.]--and it i
**1b number glued to word/punct** (2)
- montaigne-1/19.json v78: rants, but by the Athenians.-Diogenes Laertius, ii.35.]-- What a ridiculous thing it is to trouble ours
- montaigne-1/46.json v13: cholas Denisot--[Painter and poet, born at Le Mans,1515.]-- never concerned himself further than the lett
**2b footnote symbol/superscript** (2)
- montaigne-2/11.json v19: e precipitancy than after they have been cudgelled*--(The original has eschauldex--scalded)
- montaigne-2/11.json v292:  di consigli, et di letture: Per cui le faculta de* poverelli Non sono mai nelle città sicure; Hanno 
**2c asterisks** (8)
- montaigne-2/11.json v19: e precipitancy than after they have been cudgelled*--(The original has eschauldex--scalded)
- montaigne-2/11.json v292:  di consigli, et di letture: Per cui le faculta de* poverelli Non sono mai nelle città sicure; Hanno 
- montaigne-2/11.json v401: as the doubt of the meaning of this syllable, hoc,* created in the world? Let us take the clearest co
- montaigne-2/11.json v402: * Montaigne here refers to the controversies betwee
- montaigne-2/11.json v555: You,* for whom I have taken the pains, contrary to my c
**3b bare p./pp. ref** (14)
- montaigne-1/18.json v1: nd the succeeding chapter. See Nodier, Questions, p. 206.]
- montaigne-1/2.json v1: nce. Oh foolish and base ornament!” Florio, 1613, p. 3] --The Italians have more fitly baptized by this 
- montaigne-1/20.json v10:  were untied. See Louandre, La Sorcellerie, 1853, p. 73. The same superstition and appliance existed in E
- montaigne-1/22.json v29: -Excerpta ex Trag. Gyaecis, Grotio interp., 1626, p. 937.]
- montaigne-1/23.json v1: n.--[Imitated by Voltaire. See Nodier, Questions, p. 165.]--Get you gone; let me see you no more; and, if 
**3c ALL-CAPS run (3+ words)** (37)
- montaigne-1/12.json v11: ESSAYS OF MICHEL DE MONTAIGNE
- montaigne-1/12.json v14: CONTENTS OF VOLUME 3.
- montaigne-1/14.json v1: OF A FORT THAT IS NOT IN REASON TO BE DEFENDED
- montaigne-1/21.json v6: ESSAYS OF MICHEL DE MONTAIGNE
- montaigne-1/21.json v9: CONTENTS OF VOLUME 4.
**3d all-caps verse (running head?)** (51)
- montaigne-1/12.json v9: ETEXT EDITOR’S BOOKMARKS:
- montaigne-1/12.json v11: ESSAYS OF MICHEL DE MONTAIGNE
- montaigne-1/12.json v14: CONTENTS OF VOLUME 3.
- montaigne-1/14.json v1: OF A FORT THAT IS NOT IN REASON TO BE DEFENDED
- montaigne-1/21.json v4: ETEXT EDITOR’S BOOKMARKS:
**4 translator-voice verse start** (6)
- montaigne-1/42.json v18: Compare with such a one the common rabble of mankind, stup
- montaigne-1/50.json v4: Or, if he played at chess? what string of his soul was
- montaigne-1/50.json v8: [Or, as Voltaire: “Life is a comedy to those who think;
- montaigne-2/11.json v404: See what use they make of this irreverent way of speak
- montaigne-2/15.json v81: It will be much if, a hundred years hence, it be remembered i
**4b editorial phrases** (14)
- montaigne-1/11.json v21: ke good care not to think of what is beyond it.”--Ibid., ii. 25]
- montaigne-1/17.json v11: . 7]; and this is that they call panic terrors.--[Ibid. ; Plutarch on Isis and Osiris, c. 8.]
- montaigne-1/19.json v109: lament you dead, standing on your grave.”--Idem., ibid., 898.]
- montaigne-1/23.json v2:  of Augustus in this chapter is also from Seneca. Ibid., 164.]--that having taken thee prisoner in the en
- montaigne-1/40.json v83: n abundance; satiety declares abundance.” --Idem, ibid., vi. 2.]
**5 letters+digits mixed** (1)
- montaigne-2/8.json v33: s, this, as Caesar reports,--[De Bello Gall., vi. r8.]--was one, that the sons never presented themsel
**5d bad punctuation** (25)
- montaigne-1/17.json v11:  and this is that they call panic terrors.--[Ibid. ; Plutarch on Isis and Osiris, c. 8.]
- montaigne-1/23.json v21: rly read a story--[In Appian’s Civil Wars, book iv..]--of some Roman of great quality who, flying the 
- montaigne-1/29.json v8: so that he died with hunger, &c. (lib. xi. cap. 10., of Amyot’s translation). The name of Pausanias’ m
- montaigne-1/42.json v13: “Sapiens, . . . Pol! ipse fingit fortunam sibi;”
- montaigne-2/11.json v110: r sons, And one arm’d brother ‘gainst another runs.. This war’s not their’s, but fate’s, that spurs th
**5e odd chars/markup** (1)
- montaigne-2/11.json v301: ess more than our clearness of sight: ‘tis more by_ the mediation of our ignorance than of our knowle
**5h unbalanced bracket in verse** (2)
- montaigne-1/24.json v59: [Cotton’s version of this story commences different
- montaigne-1/24.json v60:  whipped him for giving a wrong sentence.”--W.C.H.]
**5i suspect OCR word (not in freq list, 1 swap from common word)** (1)
- montaigne-2/11.json v565: varions -> various? | d, tempered ‘twixt the finger and the thumb, Will varions forms, and several shapes admit, Till for the pre

### bible/synodal
**5c Greek/Cyrillic inside word** (23)
- 1co/6.json v19:  тела ваши суть храм живущего в вас Святаго Духа, kоторого имеете вы от Бога, и вы не свои?
- 1jn/2.json v16: Ибо всe, что в мире: похоть плоти, похоть очей и гордость
- 1jn/2.json v18: и теперь появилось много антихристов, то мы и познаeм из того, что последнее время.
- 1jn/3.json v19: И вот, по чему узнаeм, что мы от истины, и успокаиваем пред Ним сердца
- 2co/3.json v10: ается славным с сей стороны, по причине преимуществeнной славы последующего.
**5d bad punctuation** (2)
- 2ki/12.json v11: лотников и строителей, работавших в доме Господнем,.
- gen/47.json v30:  их гробнице. Иосиф сказал: сделаю по слову твоему.,
**5h unbalanced bracket in verse** (2)
- jdg/20.json v27: И вопрошали сыны Израилевы Господа (в то время ковчег завета Божия находился там,
- jdg/20.json v28: с, сын Елеазара, сына Ааронова, предстоял пред ним): выходить ли мне еще на сражение с сынами Вениами
**6 empty verse** (13)
- 1sa/10.json v1: 
- 1sa/4.json v1: 
- 2co/11.json v9: 
- 2co/13.json v13: 
- dan/3.json v31: 

### quran/cortes
**5d bad punctuation** (40)
- quran/10.json v37: nteriores y a explicar detalladamente la Escritura , exenta de dudas, que procede del Señor del univer
- quran/11.json v40:  cuya suerte ha sido ya echada- y a los creyentes»,. Pero no eran sino pocos los que con él creían.
- quran/13.json v18: Los que escuchen a su Señor tendrán , lo mejor. A los que no Le escuchen, aunque posean
- quran/14.json v7: decidos, os daré más. Pero, si sois desagradecidos,... Ciertamente, Mi castigo es severo».
- quran/14.json v27: a firme a quienes creen, en la vida de acá y en la , otra. Pero Alá extravía a los ímpios. Alá hace lo
**5f hyphen break "wor- d"** (7)
- quran/11.json v12: e de lo que se te ha revelado -y te angustias por ello- porque dicen: «¿Por qué no se le ha enviado abajo un tes
- quran/16.json v101: tituimos una aleya por otra -Alá sabe bien lo que revela- dicen: «¡Eres sólo un falsario!» Pero la mayoría no sab
- quran/20.json v15: La Hora llega -estoy por ocultarla- para que cada uno sea retribuido según su esfuerzo.
- quran/4.json v43:  decís. No vayáis impuros -a no ser que estéis de viaje- hasta que os hayáis lavado. Y si estáis enfermos o de v
- quran/5.json v69:  -quienes creen en Alá y en el último Día y obran bien- no tienen que temer y no estarán tristes.
**5g stray capital inside word** (5)
- quran/11.json v17:  recitada por un testigo de Éste...? Antes de él, laEscritura de Moisés servía de guía y de misericordia. Ésos 
- quran/3.json v48: le enseñara la Escritura, la Sabiduría, la Tora y elEvangelio».
- quran/3.json v71: ¡Gente de laEscritura ! ¿Por qué disfrazáis la Verdad de falsedad y ocu
- quran/3.json v75: Entre la gente de laEscritura hay quien, si le confías un quintal, te lo devuel
- quran/3.json v81: Enviado que confirme lo que de Mí hayáis recibido comoEscritura y como Sabiduría. habéis de creer en él y auxilia

### bible/brenton
**4 translator-voice verse start** (7)
- 1ch/28.json v10: See now, for the Lord has chosen thee to build him a h
- 2ki/10.json v10: See now that there shall not fall to the ground anythi
- 2ki/18.json v21: See now, art thou trusting for thyself on this broken 
- ezr/4.json v22: See that ye be careful of the decree, not to be remiss
- isa/56.json v10: See how they are all blinded: they have not known; the
**5h unbalanced bracket in verse** (6)
- 1ch/5.json v1: And the sons of Ruben the first-born of Israel (for he was the first-born; but because of his goin
- 1ch/5.json v2:  a ruler out of him: but the blessing was Joseph's).
- 1ma/14.json v30: (For after that Jonathan, having gathered his natio
- 1ma/14.json v34:  all things convenient for the reparation thereof.)
- job/31.json v31: id, Oh that we might be satisfied with his flesh; (whereas I was very kind:
**6 empty verse** (28)
- 1ki/12.json v2: 
- 1ki/12.json v33: 
- 1ki/13.json v9: 
- 1ki/13.json v30: 
- 1ki/22.json v5: 

### zhuangzi/giles
**1 bare number mid-sentence** (2)
- zhuangzi/1.json v27: tranger who had heard of it, came and offered him 100 oz. of silver for this recipe; whereupon he calle
- zhuangzi/1.json v27: made much money by silk-washing. Now, we can make 100 oz. in a single day. Let the stranger have the re
**4 translator-voice verse start** (8)
- zhuangzi/11.json v31: "See nothing; hear nothing; let your soul be wrapped in
- zhuangzi/14.json v1: [This chapter is supplementary to ch. v.] "The sky turns round; 
- zhuangzi/18.json v1: [This chapter is supplementary to chapter vi.] Is perfect happin
- zhuangzi/19.json v1: [This chapter is supplementary to chapter iii.] Those who unders
- zhuangzi/2.json v20: Or, like placing nowhere somewhere,--topography which 
**5e odd chars/markup** (2)
- zhuangzi/2.json v52: "If it does exist, we have ONE and Speech = two; and two and one = three. From which point on
- zhuangzi/2.json v52: st, we have ONE and Speech = two; and two and one = three. From which point onwards even the best mat

### bible/rvr1909
**3c ALL-CAPS run (3+ words)** (11)
- act/17.json v23: n un altar en el cual estaba esta inscripción: AL DIOS NO CONOCIDO. Aquél pues, que vosotros honráis sin conocerle, 
- dan/5.json v25: Y la escritura que esculpió es: MENE, MENE, TEKEL, UPHARSIN.
- exo/3.json v14: Y respondió Dios á Moisés: YO SOY EL QUE SOY. Y dijo: Así dirás á los hijos de Israel: YO SOY 
- jhn/19.json v19: lo, que puso encima de la cruz. Y el escrito era: JESUS NAZARENO, REY DE LOS JUDIOS.
- luk/23.json v38: crito con letras griegas, y latinas, y hebraicas: ESTE ES EL REY DE LOS JUDIOS.
**5d bad punctuation** (1)
- job/32.json v2: Entonces Eliú hijo de Barachêl, Bucita,, de la familia de Ram, se enojó con furor contra J
**5h unbalanced bracket in verse** (36)
- 1ch/5.json v1: Y LOS hijos de Rubén, primogénito de Israel, (porque él era el primogénito, mas como violó el le
- 1ch/5.json v2: llos: mas el derecho de primogenitura fué de José.)
- 1ch/7.json v14: s: Asriel, el cual le parió su concubina la Sira: (la cual también le parió á Machîr, padre de Galaad
- 1ch/7.json v15: pim y Suppim, cuya hermana tuvo por nombre Maachâ:) y el nombre del segundo fué Salphaad. Y Salphaad 
- 1ki/21.json v25: (A la verdad ninguno fué como Achâb, que se vendies
**6 empty verse** (28)
- 1ch/1.json v31: 
- 1ch/2.json v35: 
- 1ch/21.json v30: 
- 1ki/16.json v30: 
- 1ki/18.json v34: 

### baltimore-catechism/baltimore
**2 bracketed number marker** (434)
- no-3/11.json v503: successor has always been the head of the Church: (1) From the words of Holy Scripture, which tell how 
- no-3/11.json v503: ter Chief of the Apostles and head of the Church. (2) From the history of the Church, which shows that 
- no-3/11.json v510: urch to be the true Church, provided that person: (1) has been validly baptized; (2) firmly believes th
- no-3/11.json v510: vided that person: (1) has been validly baptized; (2) firmly believes the religion he professes and pra
- no-3/11.json v510: fesses and practices to be the true religion, and (3) dies without the guilt of mortal sin on his soul.
**3 page/print debris** (1)
- no-3/37.json v1400: tion. (5) That the human soul is immortal. / End of Project Gutenberg's Baltimore Catechism No. 3 (of 4), by Anonymous
**5 letters+digits mixed** (1)
- no-1/13.json v173: hily it is necessary to be in the state of grace. / 173a. Q. What is a state of grace? A. A state of grace
**5h unbalanced bracket in verse** (1)
- no-4/21.json v237: dulgence. A partial indulgence can be gained by: 1) raising one's heart to God amidst the duties and 

### jubilees/charles-jub
**5d bad punctuation** (2)
- jub/21.json v20: and that He may save thee from every kind of death..
- jub/43.json v10:  your brother be my servant, for ye have done evil.. Know ye not that a man delighteth in his cup as I
**5f hyphen break "wor- d"** (1)
- jub/32.json v21: itten therein which would befall him and his sons through- out all the ages.
**5h unbalanced bracket in verse** (5)
- jub/16.json v15: to the Well of the Oath, and we appeared unto him [as we had told Sarah that we should return to her,
- jub/16.json v16: eventh month, and found Sarah with child before us] and we blessed him, and we announced to him all t
- jub/5.json v16: And He is not one who will regard the person (of any), nor is He one who will receive gifts, if 
- jub/5.json v18:  all who turn from all their guilt once each year.]
- jub/50.json v4: d two years and there are yet forty years to come (lit. "distant for learning the commandments of the

### nicomachean/chase
**2c asterisks** (1)
- nicomachean/6.json v56: ly, idly numbered among the multitude of the army *** for them that are busy and meddlesome [Jove hates
**3d all-caps verse (running head?)** (2)
- nicomachean/6.json v106: APPENDIX
- nicomachean/6.json v110: CHAP. II
**5d bad punctuation** (6)
- nicomachean/5.json v38: mentions it twice; thus A:B:C may be expressed A:B::B:C. In the first, B is named twice; and so, if, a
- nicomachean/5.json v38: re divided similarly. It will stand then thus, A:B::C:D, and then permutando A:C::B:D, and then (suppo
- nicomachean/5.json v38: stand then thus, A:B::C:D, and then permutando A:C::B:D, and then (supposing C and D to represent the 
- nicomachean/5.json v38: supposing C and D to represent the things) A+C:B+D::A:B. The distribution in fact consisting in puttin
- nicomachean/5.json v60: with A’s. Then the proportion will be correct, A:B::C:D; now Reciprocation will be practicable, if it 
**5e odd chars/markup** (2)
- nicomachean/10.json v24: ause, according to notions generally held, not any_thing is generated from any_thing, but a thing res
- nicomachean/10.json v24: enerally held, not any_thing is generated from any_thing, but a thing resolves itself into that out o
**5h unbalanced bracket in verse** (4)
- nicomachean/5.json v51: ither to the Distributive Just, or the Corrective (and yet this is the interpretation they put on the
- nicomachean/5.json v52: one, then there would be straightforward justice;”)
- nicomachean/5.json v71: [Again, since a man may do unjust acts and not yet 
- nicomachean/5.json v72: nd so on in other cases which might be enumerated.]

### bible/luther1912-ai-deut
**5f hyphen break "wor- d"** (3)
- 1ma/8.json v3: s sie im Lande Spanien getan hatten, daß sie die Silber- und Goldbergwerke daselbst gewönnen;
- 1ma/8.json v30: diesen Worten diese oder jene sich beraten, etwas dazu- oder davonzutun, so sollen sie es tun nach ihrem Gefal
- sir/13.json v7:  er beschämt dich mit seinen Speisen, bis er dich zwei- oder dreimal ausgeleert hat, und zuletzt verspottet er

### bible/geneva
**3c ALL-CAPS run (3+ words)** (15)
- act/17.json v23: deuotions, I founde an altar wherein was written, VNTO THE VNKNOWEN GOD. Whom ye then ignorantly worship, him shewe I vnt
- dan/5.json v25: And this is the writing that he hath written, MENE, MENE, TEKEL UPHARSIN.
- exo/39.json v30: a superscription like to the grauing of a signet, HOLINES TO THE LORD.
- jhn/19.json v19: le, and put it on the crosse, and it was written, JESUS OF NAZARETH THE KING OF THE JEWES.
- luk/23.json v38:  in Greeke letters, and in Latin, and in Hebrewe, THIS IS THAT KING OF THE JEWES.
**4 translator-voice verse start** (6)
- 1sa/23.json v23: See therefore and know all the secret places where he 
- 1th/5.json v15: See that none recompense euil for euil vnto any man: b
- gen/19.json v20: See nowe this citie hereby to flee vnto, which is a li
- heb/12.json v25: See that ye despise not him that speaketh: for if they
- mat/18.json v10: See that ye despise not one of these litle ones: for I
**5b OCR misread words** (6)
- 1ch/17.json v13: I wil be his father, and he shalbe my sonne, aud I will not take my mercie away from him, as I too
- 1ch/23.json v12: The sonnes of Kohath were Amram, Izhar, Hebron aud Vzziel, foure.
- 2sa/15.json v19: ite, Wherefore commest thou also with vs? Returne aud abide with the King, for thou art a stranger: dep
- ezr/8.json v23: So we fasted, aud besought our God for this: and he was intreated o
- isa/37.json v2: And he sent Eliakim the stewarde of the house, aud Shebna the chanceller, with the Elders of the Pri
**5d bad punctuation** (3)
- dan/9.json v26: s, shall Messiah be slaine, and shall haue nothing,, and the people of the prince that shall come, sha
- exo/7.json v19: streames, ouer their riuers, and ouer their pondes,, and ouer all pooles of their waters, and they sha
- mat/6.json v15: But if ye do not forgiue men their trespasses,, no more will your father forgiue you your trespac
**5g stray capital inside word** (1)
- psa/75.json v1: xcelleth. Destroy not. A Psalme or song committed toAsaph. We will prayse thee, O God, we will prayse thee,
**5h unbalanced bracket in verse** (110)
- 1ch/17.json v9: (Also I will appoynt a place for my people Israel, 
- 1ch/17.json v10: time that I commanded iudges ouer my people Israel) And I wil subdue all thine enemies: therefore I s
- 1ch/21.json v29: (But the Tabernacle of the Lord which Moses had mad
- 1ch/21.json v30: as afraide of the sworde of the Angel of the Lord.)
- 1ch/5.json v1:  sonnes also of Reuben the eldest sonne of Israel (for he was the eldest, but had defiled his fathers
**5i suspect OCR word (not in freq list, 1 swap from common word)** (3)
- 2ch/7.json v2: euter -> enter? | So that the Priestes could not euter into the house of the Lord, because the glory of 
- rut/4.json v1: snch -> such? |  whome Boaz had spoken, came by: and he sayd, Ho, snch one, come, sit downe here. And he turned, and sat
- rut/4.json v5: mnst -> must? |  thou buyest the field of the hand of Naomi, thou mnst also buy it of Ruth the Moabitesse the wife of th
**6 empty verse** (15)
- 2co/13.json v13: 
- 2jn/1.json v12: 
- 2sa/1.json v27: 
- est/2.json v23: 
- ezk/20.json v49: 

### lotus-kern/kern
**1 bare number mid-sentence** (1)
- lotus-kern/7.json v99: rmed in respect to supreme, perfect enlightenment 60 x 60 hundred thousand myriads of kotis of living 
**5d bad punctuation** (1)
- lotus-kern/15.json v3: es may happen to see a Tathâgata or not to see him,. Therefore and upon that ground, young men of good
**5h unbalanced bracket in verse** (1)
- lotus-kern/23.json v5:  admonish the Bodhisattva Mahâsattva Gadgadasvara (and said): Come, young man of good family, to this

### bible/diodati
**3c ALL-CAPS run (3+ words)** (6)
- act/17.json v23: o eziandio un altare, sopra il quale era scritto: ALL'IDDIO SCONOSCIUTO. Quello adunque il qual voi servite, senza conosc
- dan/5.json v25: Or quest'è la scrittura ch'è stata disegnata: MENE, MENE, TECHEL, UPHARSIN.
- exo/3.json v14: E Iddio disse a Mosè: IO SON COLUI CHE SONO; poi disse: Così dirai ai figliuoli d'Israele: Co
- jer/23.json v6: sto sarà il suo Nome, del quale sarà chiamato: IL SIGNORE NOSTRA GIUSTIZIA.
- jhn/19.json v19:  lo pose sopra la croce; e v'era scritto: GESÙ IL NAZAREO, IL RE DE' GIUDEI.
**5d bad punctuation** (1)
- psa/9.json v16: iato per l'opera delle sue proprie mani. (Higgaion ; Sela.)
**5h unbalanced bracket in verse** (64)
- 1ch/23.json v25: (Perciocchè Davide disse: Il Signore Iddio d'Israel
- 1ch/23.json v26: nacolo, e tutti i suoi arredi per lo suo servigio.)
- 1ch/5.json v1: urono i figliuoli di Ruben, primogenito d'Israele (perciocchè egli era il primogenito; ma dopo ch'ebb
- 1ch/5.json v2:  il diritto della primogenitura fu dato a Giuseppe).
- 1ch/7.json v14: uolo Asriel, il quale la moglie di Galaad partorì (la concubina Sira di Manasse avea partorito Machir
**6 empty verse** (15)
- 1ch/20.json v8: 
- 1sa/30.json v31: 
- 2co/1.json v24: 
- 2co/13.json v13: 
- 2sa/20.json v26: 

### quran/rodwell
**4 translator-voice verse start** (16)
- quran/13.json v41: See they not that we come into their land and cut shor
- quran/17.json v21: See how we have caused some of them to excel others! b
- quran/17.json v48: See what likenesses they strike out for thee! But they
- quran/17.json v91: Or, till thou have a garden of palm-trees and grapes, 
- quran/25.json v9: See what likenesses they strike out for thee! But they
**5b OCR misread words** (1)
- quran/8.json v7: h of his words, and to cut off the uttermost part ofthe infidels;
**5d bad punctuation** (2)
- quran/7.json v171: en a shadow, and they thought it falling upon them,... "Receive, said we, with steadfastness what we h
- quran/8.json v49: d the Muslims: But whoso putteth his trust in God.,,, Yes, verily God is Mighty, Wise!
**5e odd chars/markup** (1)
- quran/60.json v8: homes: for God loveth those who act with fairness.>Only doth God forbid you to make friends of those 
**5h unbalanced bracket in verse** (10)
- quran/23.json v6: (Save with their wives, or the slaves whom their ri
- quran/23.json v7: desires reach further than this are transgressors:)
- quran/25.json v68:  for a just cause, and who commit not fornication (for he who doth this shall meet the reward of his 
- quran/25.json v71: ght, he verily will convert with a true conversion):
- quran/31.json v14: (We have commanded man concerning his parents. His 

### republic/jowett-rep
**1 bare number mid-sentence** (1)
- republic/8.json v27: t (400 = 4 x 100) (Or the first a square which is 100 x 100 = 10,000. The whole number will then be 17,
**2 bracketed number marker** (5)
- republic/7.json v165:  and if you divide, they multiply (Meaning either (1) that they integrate the number because they deny 
- republic/7.json v165: ecause they deny the possibility of fractions; or (2) that division is regarded by them as a process of
- republic/8.json v27: hich together = 6 cubed = 216.) The base of these (3) with a third added (4) when combined with five (2
- republic/8.json v27:  = 216.) The base of these (3) with a third added (4) when combined with five (20) and raised to the th
- republic/8.json v27: 3) with a third added (4) when combined with five (20) and raised to the third power furnishes two harmo
**4 translator-voice verse start** (4)
- republic/3.json v148: Or, if the poet everywhere appears and never conceals 
- republic/3.json v272: Or, as we recognise the reflection of letters in the w
- republic/8.json v163: It will be clear enough then that in his ordinary dealings wh
- republic/8.json v221: See too, I said, the forgiving spirit of democracy, an
**5e odd chars/markup** (13)
- republic/8.json v27: y the numbers 3, 4, 5, 6 of which the three first = the sides of the Pythagorean triangle. The terms 
- republic/8.json v27: then be 3 cubed, 4 cubed, 5 cubed, which together = 6 cubed = 216.) The base of these (3) with a thir
- republic/8.json v27: cubed, 4 cubed, 5 cubed, which together = 6 cubed = 216.) The base of these (3) with a third added (4
- republic/8.json v27: t a square which is a hundred times as great (400 = 4 x 100) (Or the first a square which is 100 x 10
- republic/8.json v27:  x 100) (Or the first a square which is 100 x 100 = 10,000. The whole number will then be 17,500 = a 

### bible/blivre
**3c ALL-CAPS run (3+ words)** (9)
- dan/5.json v25: E esta é a escritura que foi escrita: MENE, MENE, TEQUEL, PARSIM.
- deu/28.json v58: e livro, temendo este nome glorioso e terrível, O SENHOR TEU DEUS,
- exo/28.json v36: ha de ouro fino, e gravarás nela gravura de selo, SANTIDADE AO SENHOR.
- exo/39.json v30: , e escreveram nela de gravura de selo, o rótulo, SANTIDADE AO SENHOR.
- jhn/19.json v19: o, e o pôs encima da cruz, e estava nele escrito: JESUS NAZARENO, REI DOS JUDEUS.
**5d bad punctuation** (501)
- 1ch/11.json v21: i seu cabeça; porém não alcançou os três primeiros .
- 1ch/11.json v25: tre dos trinta, mas não alcançou os três primeiros . E Davi o pôs sobre sua guarda pessoal.
- 1ch/4.json v13:  e Seraías. Os filhos de Otniel: Hatate e Meonotai .
- 1co/12.json v24: po, dando muito mais honra ao que tinha falta dela .
- 1co/13.json v3: uísse todos os meus bens para alimentar aos pobres , e ainda que entregasse meu corpo para ser queimad
**5f hyphen break "wor- d"** (7)
- ezk/22.json v28: cam com cal solta, profetizando-lhes falsidade, e adivinhando- lhes mentira, dizendo: Assim diz o Senhor DEUS; sem qu
- jer/18.json v15: queceu de mim, queimando incenso à inutilidade, e fazem- lhes tropeçar em seus caminhos, nas veredas antigas, p
- jhn/20.json v17: o subi para o meu Pai; porém vai a meus irmãos, e dize- lhes: Subo para meu Pai, e para vosso Pai; para meu De
- job/38.json v4: Onde estavas tu quando eu fundava a terra? Declara- me ,se tens inteligência.
- jon/3.json v8:  se cubram de saco, e clamem fortemente a Deus; e convertam- se cada um de seu mau caminho, e da violência que es
**5g stray capital inside word** (1)
- mat/10.json v3:  o publicano; Tiago, filho de Alfeu; e Lebeu, por sobrenomeTadeu;
**5h unbalanced bracket in verse** (55)
- 1ch/5.json v1: Quanto aos filhos de Rúben, primogênito de Israel (porque ele era o primogênito, mas como profanou a 
- 1ch/5.json v2: e; mas o direito de primogenitura pertenceu a José).
- 1ki/21.json v25: (À verdade ninguém foi como Acabe, que se vendeu a 
- 1ki/21.json v26: quais lançou o SENHOR diante dos filhos de Israel.)
- 2ch/5.json v11: E quando os sacerdotes saíram do santuário, (porque todos os sacerdotes que se acharam haviam s

### tipitaka/sc-en
**1 bare number mid-sentence** (6)
- dn/2.json v25: hree; deeds and half-deeds; 62 paths of practice, 62 sub-eons, six classes of rebirth, and eight stage
- mn/76.json v16: hree; deeds and half-deeds; 62 paths of practice, 62 sub-eons, six classes of rebirth, and eight stage
- pvr/50.json v19: ng unity, they do a legal procedure; If a monk is 150 km away, How is that procedure reversible because
- sn24/46.json v1: (Tell in full as in discourses 20 through 43 of the second chapter.)
- sn24/8.json v1: hree; deeds and half-deeds; 62 paths of practice, 62 sub-eons, six classes of rebirth, and eight stage
**2 bracketed number marker** (1458)
- bi-vb/20.json v5: ollar bone but above the knees, both having lust: (1) If he, with his own body, makes physical contact 
- bi-vb/20.json v5: body, she commits an offense entailing expulsion. (2) If he, with his own body, makes physical contact 
- bi-vb/20.json v5: ected to her body, she commits a serious offense. (3) If he, with something connected to his own body, 
- bi-vb/20.json v5: act with her body, she commits a serious offense. (4) If he, with something connected to his own body, 
- bi-vb/20.json v5: er body, she commits an offense of wrong conduct. (5) If he, with something released by him, makes phys
**4 translator-voice verse start** (23)
- an7/62.json v3: See the result of good deeds, of skillful deeds, for o
- iti/39.json v3: “See the two approaches for explaining the Dhamma used 
- iti/41.json v3: “See the world with its gods, bereft of wisdom, habitua
- iti/92.json v6: See how close they are— the still to the still, the qu
- mn/82.json v25: “See this fancy puppet, a body built of sores, diseased
**5e odd chars/markup** (1)
- kd/7.json v24: ail as in the section on “with”, Kd 7:7.1.1–7.1.2 = Kd 7:6.1.1–6.4.23.) When he is outside the monast
**5h unbalanced bracket in verse** (2)
- bi-vb/11.json v4: ‘If a nun who is not sick asks for (oil …
- bi-vb/11.json v9: milk … )

### bible/leeser
**1b number glued to word/punct** (1)
- psa/5.json v3: ng will I set in order my prayer before thee, and 1ook up with hope.
**4 translator-voice verse start** (7)
- 1ch/28.json v10: See now that the Lord hath made choice of thee to buil
- 1sa/23.json v23: See therefore, and remark every one of all the lurking
- deu/32.json v39: See now that I, even I, am he, ard there is no god wit
- ezk/14.json v17: Or, if I should bring a sword over that land, and say,
- ezk/14.json v19: Or, if I should send out the pestilence against that l
**5 letters+digits mixed** (4)
- deu/5.json v18: (5:17A) Neither shalt thou commit adultery.
- deu/5.json v19: (5:17B) Neither shalt thou steal.
- deu/5.json v20: (5:17C) Neither shalt thou bear false witness against th
- psa/5.json v3: ng will I set in order my prayer before thee, and 1ook up with hope.
**5h unbalanced bracket in verse** (22)
- 1ki/12.json v2: ss, when Jerobo'am the son of Nebat, heard of it, (but he was yet in Egypt, whither he was fled from 
- 1ki/12.json v3: And they had sent and called him;) that Jerobo'am and all the congregation of Israel
- 1ki/18.json v3: Obadiah, who was the superintendent of the house;—(now 'Obadiah feared the Lord greatly;
- 1ki/18.json v4:  one cave, and provided them with bread and water;)
- 1ki/9.json v16: (Pharaoh king of Egypt had gone up, and captured Ge
**5i suspect OCR word (not in freq list, 1 swap from common word)** (1)
- jdg/7.json v19: bcginning -> beginning? | e with him, came unto the edge of the camp in the bcginning of the middle watch; when they had but newly set 

### bible/lsg1910
**5h unbalanced bracket in verse** (6)
- deu/2.json v10: (Les Émim y habitaient auparavant; c’était un peupl
- deu/2.json v12: e pays qu’il possède et que l’Éternel lui a donné.)
- deu/2.json v20: (Ce pays passait aussi pour un pays de Rephaïm; des
- deu/2.json v23:  sortis de Caphtor, qui s’établirent à leur place.)
- rom/1.json v3: et qui concerne son Fils (né de la postérité de David, selon la chair,
**6 empty verse** (5)
- 2co/13.json v13: 
- act/19.json v41: 
- isa/64.json v1: 
- job/34.json v37: 
- psa/54.json v4: 

### bible/luther1912
**1b number glued to word/punct** (1)
- jdg/11.json v25: er Moabiter König? Hat derselbe auch je gerechtet 518heeft oder gestritten wider Israel?
**3c ALL-CAPS run (3+ words)** (3)
- exo/3.json v14: Gott sprach zu Mose: ICH WERDE SEIN, DER ICH SEIN WERDE. Und sprach: Also sollst du den Kindern Israel sa
- exo/3.json v14:  sprach: Also sollst du den Kindern Israel sagen: ICH WERDE SEIN hat mich zu euch gesandt.
- exo/34.json v6:  HERR ging vor seinem Angesicht vorüber und rief: HERR, HERR, GOTT, barmherzig und gnädig und geduldig und von große
**5 letters+digits mixed** (2)
- isa/64.json v2: 1b daß dein Name kund würde unter deinen Feinden und
- jdg/11.json v25: er Moabiter König? Hat derselbe auch je gerechtet 518heeft oder gestritten wider Israel?
**5f hyphen break "wor- d"** (2)
- lev/7.json v13: fer tun auf Kuchen von gesäuerten Brot mit ihrem Lob- und Dankopfer,
- lev/7.json v15: Und das Fleisch ihres Lob- und Dankopfers soll desselben Tages gegessen werden, 
**5h unbalanced bracket in verse** (41)
- 1ch/5.json v1: Die Kinder Rubens, des ersten Sohnes Israels (denn er war der erste Sohn; aber damit, daß er sei
- 1ch/5.json v2: stentum vor ihm gegeben, und Joseph die Erstgeburt).
- 1ch/7.json v20: Die Kinder Ephraims waren diese: Suthela (des Sohn war Bered; des Sohn war Thahath; des Sohn
- 1ch/7.json v21: des Sohn war Sebad; des Sohn war Suthela) und Eser und Elead. Und die Männer zu Gath, die E
- 1ch/8.json v6: Dies sind die Kinder Ehuds (die da Häupter waren der Vaterhäuser unter den Bür

### bible/tyndale
**5b OCR misread words** (2)
- mat/5.json v38: e have hearde how it ys sayd an eye for an eye: a tothe for a tothe.
- mat/5.json v38: e how it ys sayd an eye for an eye: a tothe for a tothe.
**5d bad punctuation** (1)
- jas/1.json v21:  grafted in you which is able to save youre soules .
**5g stray capital inside word** (2)
- jhn/18.json v8: And he axed the agayne: whome seke ye? They saydeIesus of Nazareth.
- rev/9.json v16: d the nombre of horsme of warre were twenty tymes xM. And I herde the nobre of them.
**5h unbalanced bracket in verse** (6)
- 1co/13.json v8:  that prophesyinge fayle other tonges shall cease )or knowledge vanysshe awaye yet love falleth never
- 2co/12.json v1: It is not expediet for me (no dout to reioyce. Neverthelesse I will come to v
- act/10.json v36: ldren of Israel preachinge peace by Iesus Christe (which is Lorde over all thinges:
- heb/7.json v1: This Melchisedech kynge of Salem (which beinge prest of the most hye god met Abraham
- heb/7.json v2: to whom also Abraham gave tythes of all thynges) fyrst is by interpretacion kynge of rightewesnes:
**5i suspect OCR word (not in freq list, 1 swap from common word)** (3)
- 1pe/4.json v12: strauge -> strange? | now is come amonge you to trye you as though some strauge thinge had happened vnto you:
- gal/6.json v1: chauce -> chance? | Brethren yf eny man be fallen by chauce into eny faute: ye which are spirituall helpe to 
- mrk/10.json v37: graut -> grant? | They sayd to him: graut vnto vs that we maye sitte one on thy right honde

### bible/rv1895
**3c ALL-CAPS run (3+ words)** (13)
- 2ma/13.json v15: And given out to his men the watchword, VICTORY IS GOD’S, with a chosen body of the bravest young men he
- 2ma/8.json v23: d the sacred book, and having given as watchword, THE HELP OF GOD, leading the first band himself, he joined battle
- dan/5.json v25: And this is the writing that was inscribed, MENE, MENE, TEKEL, UPHARSIN.
- deu/28.json v58:  thou mayest fear this glorious and fearful name, THE LORD THY GOD;
- exo/28.json v36: d grave upon it, like the engravings of a signet, HOLY TO THE LORD.
**5 letters+digits mixed** (1)
- 2ch/25.json v24: And he took all the go1d and silver, and all the vessels that were found i
**5d bad punctuation** (1)
- wis/14.json v5:  men intrust their lives to a little piece of wood,, And passing through the surge on a raft are broug
**5e odd chars/markup** (20)
- 2ma/2.json v18: ed us out of great evils, and purified the place. ____________________
- 2ma/2.json v18: d us out of great evils, and purified the place. ____________________
- 2ma/2.json v18:  us out of great evils, and purified the place. ____________________
- 2ma/2.json v18: us out of great evils, and purified the place. ____________________
- 2ma/2.json v18: s out of great evils, and purified the place. ____________________
**5g stray capital inside word** (1)
- 1es/8.json v32: elus, and with him three hundred men: of the sons ofAdin, Obeth the son of Jonathan, and with him two hund
**5h unbalanced bracket in verse** (52)
- 1ch/5.json v1: And the sons of Reuben the firstborn of Israel, (for he was the firstborn; but, forasmuch as he def
- 1ch/5.json v2:  came the prince; but the birthright was Joseph’s:)
- 1ch/7.json v14: The sons of Manasseh; Asriel, whom his wife bare: (his concubine the Aramitess bare Machir the father
- 1ch/7.json v15: uppim and Shuppim, whose sister’s name was Maacah;) and the name of the second was Zelophehad: and Ze
- 1ki/12.json v2: pass, when Jeroboam the son of Nebat heard of it, (for he was yet in Egypt, wither he had fled from t

### aeneid/dryden
**3d all-caps verse (running head?)** (12)
- aeneid/1.json v1: THE ARGUMENT.
- aeneid/10.json v1: THE ARGUMENT.
- aeneid/11.json v1: THE ARGUMENT.
- aeneid/12.json v1: THE ARGUMENT.
- aeneid/2.json v1: THE ARGUMENT.

### aeschylus/morshead
**4 translator-voice verse start** (2)
- the-persians/3.json v27: See you this tattered rag of pride?
- the-persians/3.json v29: See you this quiver?

### alchemy-happiness/field-aoh
**2 bracketed number marker** (3)
- alchemy/1.json v9: hese souls differ from common folk in three ways: (1) What others only see in dreams they see in their 
- alchemy/1.json v9: y see in dreams they see in their waking moments. (2) While others’ wills only affect their own bodies,
- alchemy/1.json v10: (3) The knowledge which others acquire by laborious l
**4b editorial phrases** (1)
- alchemy/8.json v14: h of the matter is this, that, just as the Koran. Ibid. seed of man becomes a man, and a buried date-ston
**5d bad punctuation** (3)
- alchemy/2.json v6: is then conveyed to the brain by the vital spirits,.the form of the word “God” takes shape in the thou
- alchemy/8.json v21: s of the next life will be altogether alien to him,, and that which will cause joy to others will to h
- alchemy/8.json v22: acles such as the conversion of a rod into a snake,, the credit of which may be shaken by apparently e

### analects/jennings
**2 bracketed number marker** (9)
- analects/16.json v14: hich they who wait upon their superior may fall:--(1) to speak before the opportunity comes to them to 
- analects/16.json v14: es to them to speak, which I call heedless haste; (2) refraining from speaking when the opportunity has
- analects/16.json v14: portunity has come, which I call concealment; and (3) speaking, regardless of the mood he is in, which 
- analects/16.json v15: , "Three things a superior should guard against:--(1) against the lusts of the flesh in his earlier yea
- analects/16.json v15: e vital powers are not fully developed and fixed; (2) against the spirit of combativeness when he has c

### analects/legge-an
**3c ALL-CAPS run (3+ words)** (2)
- analects/16.json v14: elf HSIAO T'UNG. The people of the State call her CHUN FU ZAN, and, to the people of other States, they call he
- analects/16.json v14: AO CHUN. The people of other states also call her CHUN FU ZAN.

### ante-nicene-fathers/anf
**2 bracketed number marker** (1)
- irenaeus-1/15.json v2: his, when multiplied by ten, gives birth to Jesus (888). And Christ the Son, he says, is also spoken of, 
**4 translator-voice verse start** (3)
- didache/6.json v1: See that no one cause thee to err from this way of the
- tertullian-apology/8.json v1: See now, we set before you the reward of these enormit
- tertullian-praxeas/11.json v1: It will be your duty, however, to adduce your proofs out of t
**5h unbalanced bracket in verse** (13)
- justin-trypho/11.json v1: , nor was there from eternity any other existing” (I thus addressed him), “but He who made and dispos
- justin-trypho/11.json v2:  the hand, to bring them out of the land of Egypt’). If, therefore, God proclaimed a new covenant whi
- tertullian-marcion-1/24.json v1: ce which thwarts it. Since, however, this goodness) saves but few, and so rather leans to the alterna
- tertullian-marcion-4/14.json v1: oclamation as the Christ. “Blessed are the needy” (for no less than this is required for interpreting
- tertullian-marcion-4/16.json v1: “But I say unto you which hear” (displaying here that old injunction, of the Creato

### apostolic-fathers/ancl
**2 bracketed number marker** (4)
- papias/10.json v1: . James and Judas and Joseph were sons of an aunt (2) of the Lord’s. James also and John were sons of a
- papias/10.json v1: ’s. James also and John were sons of another aunt (3) of the Lord’s. Mary (2), mother of James the less
- papias/10.json v1: were sons of another aunt (3) of the Lord’s. Mary (2), mother of James the less and Joseph, wife of Alp
- papias/10.json v1: f the clan, or for some other reason. Mary Salome (3) is called Salome either from her husband or her v
**3b bare p./pp. ref** (1)
- martyrdom-ignatius/4.json v2: (See the epistle as formerly given, pp. 205-220.)
**4 translator-voice verse start** (2)
- ignatius-smyrnaeans/8.json v1: See that ye all follow the bishop, even as Jesus Chris
- martyrdom-ignatius/4.json v2: (See the epistle as formerly given, pp. 205-220.)

### apostolic-fathers/ancl-longer
**4 translator-voice verse start** (1)
- ignatius-smyrnaeans/8.json v1: See that ye all follow the bishop, even as Christ Jesu

### aqdas/bahai-aqdas
**2 bracketed number marker** (11)
- aqdas/1.json v86: cious, the All-Bountiful. Do thou remember the one(1) whose power transcended thy power, and whose stat
- aqdas/1.json v91: Let nothing grieve thee, O Land of Ta,(2) for God hath chosen thee to be the source of the 
- aqdas/1.json v94: O Land of Ḵẖa!(3) We hear from thee the voice of heroes, raised in 
- aqdas/1.json v139:  set your faces towards God, the Lord of being. He(4) hath said: "It is unlawful to enter into marriage
- aqdas/1.json v141: ay: By the righteousness of God! I, verily, am His(5) Best-Beloved; and at this moment He listeneth to 

### astronomica/creech-man
**5h unbalanced bracket in verse** (1)
- astronomica/2.json v67: es / In loving Taurus, for in vain he Loves; / Taurus (for Aries finds but cold returns / For all those Fir
**5i suspect OCR word (not in freq list, 1 swap from common word)** (1)
- astronomica/1.json v57: continned -> continued? | ose compose the Frames,
Or that the Signs are all continned Flames.
For then we soon should see the World exp

### australian/parker
**4 translator-voice verse start** (1)
- alt/22.json v20: "See those two logs on the bank, you jump in each from 

### bible/asv
**3c ALL-CAPS run (3+ words)** (11)
- dan/5.json v25: And this is the writing that was inscribed: MENE, MENE, TEKEL, UPHARSIN.
- deu/28.json v58:  thou mayest fear this glorious and fearful name, JEHOVAH THY GOD;
- exo/28.json v36: d grave upon it, like the engravings of a signet, HOLY TO JEHOVAH.
- exo/39.json v30: on it a writing, like the engravings of a signet, HOLY TO JEHOVAH.
- jhn/19.json v19: , and put it on the cross. And there was written, JESUS OF NAZARETH, THE KING OF THE JEWS.
**4 translator-voice verse start** (9)
- 1sa/23.json v23: See therefore, and take knowledge of all the lurking-p
- 1th/5.json v15: See that none render unto any one evil for evil; but a
- deu/32.json v39: See now that I, even I, am he, And there is no god wit
- gal/6.json v11: See with how large letters I write unto you with mine 
- heb/12.json v25: See that ye refuse not him that speaketh. For if they 
**5h unbalanced bracket in verse** (54)
- 1ch/5.json v1: And the sons of Reuben the first-born of Israel (for he was the first-born; but, forasmuch as he de
- 1ch/5.json v2: m came the prince; but the birthright was Joseph’s),
- 1ki/12.json v2:  pass, when Jeroboam the son of Nebat heard of it (for he was yet in Egypt, whither he had fled from 
- 1ki/12.json v3: and they sent and called him), that Jeroboam and all the assembly of Israel cam
- 1ki/18.json v3:  Ahab called Obadiah, who was over the household. (Now Obadiah feared Jehovah greatly:

### bible/bbe
**2c asterisks** (7)
- 1sa/13.json v1: ***
- 2ki/16.json v18: ***the house of the Lord, because of the king of Assy
- isa/8.json v8:  overflowing, till the waters are up to the neck; ***and his outstretched wings will be covering the la
- jdg/2.json v1:  Lord came up from Gilgal to Bochim. And he said, ***I took you out of Egypt, guiding you into the land
- jdg/5.json v7: Country towns were no more in Israel, ***were no more, till you, Deborah, came up, till you
**3c ALL-CAPS run (3+ words)** (10)
- act/17.json v23: p, and I saw an altar with this writing on it, TO THE GOD OF WHOM THERE IS NO KNOWLEDGE. Now, what you, without knowledge, give worship t
- deu/28.json v58: s book, honouring that name of glory and of fear, THE LORD YOUR GOD;
- exo/28.json v36:  gold, cutting on it, as on a stamp, these words: HOLY TO THE LORD.
- exo/39.json v30: of the best gold, and on it were cut these words, HOLY TO THE LORD.
- jhn/19.json v19: he cross a statement in writing. The writing was: JESUS THE NAZARENE, THE KING OF THE JEWS.
**4 translator-voice verse start** (42)
- 1co/10.json v18: See Israel after the flesh: do not those who take as f
- 1co/16.json v11: See then that he has the honour which is right. But se
- 1jn/3.json v1: See what great love the Father has given us in naming 
- 2ch/20.json v11: See now, how as our reward they have come to send us o
- deu/1.json v21: See now, the Lord your God has put the land into your 
**5d bad punctuation** (2)
- jer/33.json v4: h have been broken down to make earthworks and ... ;
- job/35.json v15: And now ... ;
**5h unbalanced bracket in verse** (50)
- 1ch/5.json v1: And the sons of Reuben, the oldest son of Israel, (for he was the oldest son, but, because he made hi
- 1ch/5.json v2: m him came the ruler, the birthright was Joseph's:)
- 1ki/18.json v3:  for Obadiah, the controller of the king's house. (Now Obadiah had the fear of the Lord before him gr
- 1ki/18.json v4: k, fifty at a time, and gave them bread and water.)
- 1ki/21.json v25: (There was no one like Ahab, who gave himself up to

### bible/darby
**2c asterisks** (19)
- psa/119.json v11: Thy *word have I hid in my heart, that I might not sin 
- psa/119.json v38: Establish thy *word unto thy servant, who is devoted to thy fear.
- psa/119.json v41: o me, O Jehovah, — thy salvation according to thy *word.
- psa/119.json v50: This is my comfort in mine affliction; for thy *word hath quickened me.
- psa/119.json v58: whole heart: be gracious unto me according to thy *word.
**3c ALL-CAPS run (3+ words)** (3)
- dan/5.json v25: And this is the writing that is written: MENE, MENE, TEKEL, UPHARSIN.
- deu/28.json v58: his book, to fear this glorious and fearful name, JEHOVAH THY GOD;
- zec/14.json v20:  day shall there be upon the bells of the horses, HOLINESS UNTO JEHOVAH; and the pots in Jehovah's house shall be like th
**4 translator-voice verse start** (19)
- 1co/10.json v18: See Israel according to flesh: are not they who eat th
- 1jn/3.json v1: See what love the Father has given to us, that we shou
- 1th/5.json v15: See that no one render to any evil for evil, but pursu
- 2jn/1.json v8: See to yourselves, that we may not lose what we have w
- act/13.json v40: See therefore that that which is spoken in the prophet
**5h unbalanced bracket in verse** (80)
- 1ch/5.json v1: And the sons of Reuben the firstborn of Israel (for he was the firstborn; but, inasmuch as he defi
- 1ch/5.json v2: im was the prince, but the birthright was Joseph's),
- 1ch/8.json v6: — And these are the sons of Ehud (these were the chief fathers of the inhabitants of
- 1ch/8.json v7: even Naaman, and Ahijah, and Gera; he removed them), and he begot Uzza and Ahihud.
- 1co/15.json v20: (But now Christ is raised from among the dead, firs

### bible/elb1905
**5d bad punctuation** (3)
- 2ch/5.json v3: n Israel versammelten sich zu dem König am Feste..., das ist der siebte Monat.
- 2ki/3.json v25:  alle Wasserquellen und fällten alle guten Bäume..., bis sie an Kir-Hareseth nur dessen Steine übrigli
- num/26.json v4: Von zwanzig Jahren und darüber..., so wie Jehova dem Mose geboten hatte. Und es ware
**5h unbalanced bracket in verse** (70)
- 1ch/8.json v6: Und dies sind die Söhne Echuds: (diese waren die Häupter der Väter der Bewohner von
- 1ch/8.json v7:  Naaman und Achija und Gera; dieser führte sie weg) er zeugte Ussa und Achichud. -
- 1co/15.json v20: (Nun aber ist Christus aus den Toten auferweckt, de
- 1co/15.json v28:  unterworfen hat, auf daß Gott alles in allem sei.)
- 1co/8.json v1: Was aber die Götzenopfer betrifft, so wissen wir (denn wir alle haben Erkenntnis; die Erkenntnis blä

### bible/kjv
**3c ALL-CAPS run (3+ words)** (13)
- act/17.json v23: tions, I found an altar with this inscription, TO THE UNKNOWN GOD. Whom therefore ye ignorantly worship, him declar
- dan/5.json v25: And this is the writing that was written, MENE, MENE, TEKEL, UPHARSIN.
- deu/28.json v58:  thou mayest fear this glorious and fearful name, THE LORD THY GOD;
- exo/28.json v36: d grave upon it, like the engravings of a signet, HOLINESS TO THE LORD.
- exo/39.json v30: it a writing, like to the engravings of a signet, HOLINESS TO THE LORD.
**4 translator-voice verse start** (8)
- 1sa/23.json v23: See therefore, and take knowledge of all the lurking p
- 1th/5.json v15: See that none render evil for evil unto any man; but e
- deu/32.json v39: See now that I, even I, am he, and there is no god wit
- eph/5.json v15: See then that ye walk circumspectly, not as fools, but
- heb/12.json v25: See that ye refuse not him that speaketh. For if they 
**5h unbalanced bracket in verse** (50)
- 1ch/5.json v1: Now the sons of Reuben the firstborn of Israel, (for he was the firstborn; but, forasmuch as he def
- 1ch/5.json v2:  the chief ruler; but the birthright was Joseph’s:)
- 1ch/7.json v14: The sons of Manasseh; Ashriel, whom she bare: (but his concubine the Aramitess bare Machir the fa
- 1ch/7.json v15: ppim and Shuppim, whose sister’s name was Maachah;) and the name of the second was Zelophehad: and Ze
- 1ki/18.json v3: led Obadiah, which was the governor of his house. (Now Obadiah feared the LORD greatly:

### bible/web
**3c ALL-CAPS run (3+ words)** (13)
- 2ma/13.json v15: He gave out to his men the watchword, “VICTORY IS GOD’S”, with a chosen force of the bravest young men 
- 2ma/8.json v23:  the sacred book, and having given as watchword, “THE HELP OF GOD”, leading the first band himself, joined battle w
- dan/5.json v25: “This is the writing that was inscribed: ‘MENE, MENE, TEKEL, UPHARSIN.’
- exo/28.json v36:  engrave on it, like the engravings of a signet, ‘HOLY TO THE LORD.’
- exo/39.json v30: an inscription, like the engravings of a signet: “HOLY TO THE LORD”.
**4 translator-voice verse start** (48)
- 1jn/3.json v1: See how great a love the Father has given to us, that 
- 1ki/21.json v29: “See how Ahab humbles himself before me? Because he hum
- 1sa/23.json v23: See therefore, and take knowledge of all the lurking p
- 1th/5.json v15: See that no one returns evil for evil to anyone, but a
- 2es/13.json v49: It will be therefore when he will destroy the multitude of th
**5h unbalanced bracket in verse** (42)
- 1ch/5.json v1: The sons of Reuben the firstborn of Israel (for he was the firstborn, but because he defiled h
- 1ch/5.json v2: m came the prince; but the birthright was Joseph’s)—
- 1ki/12.json v2: When Jeroboam the son of Nebat heard of it (for he was yet in Egypt, where he had fled from th
- 1ki/12.json v3: and they sent and called him), Jeroboam and all the assembly of Israel came, an
- 1ki/18.json v3: Ahab called Obadiah, who was over the household. (Now Obadiah feared the LORD greatly;

### bible/webster
**3c ALL-CAPS run (3+ words)** (13)
- act/17.json v23: tions, I found an altar with this inscription, TO THE UNKNOWN GOD. Whom therefore ye ignorantly worship, him declar
- dan/5.json v25: And this is the writing that was written, MENE, MENE, TEKEL, UPHARSIN.
- deu/28.json v58:  thou mayest fear this glorious and fearful name, THE LORD THY GOD;
- exo/28.json v36: engrave upon it, like the engravings of a signet, HOLINESS TO THE LORD.
- exo/39.json v30: it a writing, like to the engravings of a signet, HOLINESS TO THE LORD.
**4 translator-voice verse start** (7)
- 1sa/23.json v23: See therefore, and take knowledge of all the lurking-p
- 1th/5.json v15: See that none render evil for evil to any man ; but ev
- deu/32.json v39: See now that I, even I am he, and there is no god with
- eph/5.json v15: See then that ye walk circumspectly, not as fools, but
- heb/12.json v25: See that ye refuse not him that speaketh. For if they 
**5d bad punctuation** (1902)
- 1ch/10.json v13: f one that had a familiar spirit, to inquire of it ;
- 1ch/11.json v4: erusalem, which is Jebus; where the Jebusites were , the inhabitants of the land.
- 1ch/11.json v18: l of Beth-lehem, that was by the gate, and took it , and brought it to David: but David would not drin
- 1ch/11.json v20: ting his spear against three hundred, he slew them , and had a name among the three.
- 1ch/11.json v26: Also the valiant men of the armies were , Asahel the brother of Joab, Elhanan the son of Do
**5h unbalanced bracket in verse** (53)
- 1ch/5.json v1: Now the sons of Reuben the first-born of Israel, (for he was the first-born; but, forasmuch as he de
- 1ch/5.json v2: the chief ruler; but the birth-right was Joseph's:)
- 1ch/7.json v14: The sons of Manasseh; Ashriel, whom she bore: (but his concubine the Aramitess bore Machir the fa
- 1ch/7.json v15: ppim and Shuppim, whose sister's name was Maachah;) and the name of the second was Zelophehad: and Ze
- 1ki/18.json v3: called Obadiah who was the governor of his house. (Now Obadiah feared the LORD greatly:

### bible/ylt
**4 translator-voice verse start** (15)
- 1co/10.json v18: See Israel according to the flesh! are not those eatin
- 1jn/3.json v1: See ye what love the Father hath given to us, that chi
- 2jn/1.json v8: See to yourselves that ye may not lose the things that
- col/2.json v8: See that no one shall be carrying you away as spoil th
- deu/32.json v39: See ye, now, that I — I am He, And there is no god wit
**5h unbalanced bracket in verse** (27)
- 2ki/9.json v14: haphat, son of Nimshi, conspireth against Joram — (and Joram was keeping in Ramoth-Gilead, he and all
- 2ki/9.json v15: mite him, in his fighting with Hazael king of Aram) — and Jehu saith, 'If it is your mind, let not an
- deu/13.json v6:  secret, saying, Let us go and serve other gods — (which thou hast not known, thou and thy fathers,
- deu/13.json v7: he end of the earth even unto the end of the earth) —
- deu/17.json v10:  the tenor of the word which they declare to thee (they of that place which Jehovah doth choose; and 

### bird-parliament/fitzgerald-bp
**3c ALL-CAPS run (3+ words)** (1)
- bird-parliament/1.json v177: And first the VALE OF SEARCH: an endless Maze, / Branching into innumerable Ways

### bustan/edwards
**4 translator-voice verse start** (1)
- bustan/8.json v3: See how from childhood to old age he has endowed thee 

### cloud-of-unknowing/underhill
**3c ALL-CAPS run (3+ words)** (1)
- prologue/1.json v1:  a book of contemplation, the which is called the CLOUD OF UNKNOWING, in the which a soul is oned with GOD.
**4 translator-voice verse start** (2)
- cloud/35.json v2: See by the proof. In this same course, God's word eith
- cloud/38.json v3: See by ensample. He that is thy deadly enemy, an thou 

### confessions/pusey
**3c ALL-CAPS run (3+ words)** (2)
- confessions/13.json v53: GRATIAS TIBI DOMINE
- confessions/7.json v23: h the flash of one trembling glance it arrived at THAT WHICH IS. And then I saw Thy invisible things understood b
**3d all-caps verse (running head?)** (1)
- confessions/13.json v53: GRATIAS TIBI DOMINE
**4 translator-voice verse start** (2)
- confessions/10.json v35: See what a space I have gone over in my memory seeking
- confessions/11.json v20: See how the present time, which alone we found could b

### dhammapada/sujato
**4 translator-voice verse start** (1)
- dhp/11.json v147: See this fancy puppet, a body built of sores, diseased

### discourse-method/veitch
**3c ALL-CAPS run (3+ words)** (1)
- discourse-method/4.json v1: bserved that this truth, I think, therefore I am (COGITO ERGO SUM), was so certain and of such evidence that no gro

### edda/bellows
**3c ALL-CAPS run (3+ words)** (1)
- poetic-edda/13.json v29a: FRAGMENT OF “THE SHORT VOLUSPO”
**3d all-caps verse (running head?)** (1)
- poetic-edda/13.json v29a: FRAGMENT OF “THE SHORT VOLUSPO”
**4 translator-voice verse start** (1)
- poetic-edda/7.json v12: “See where under the gable they sit! / Behind the beam do

### egypt-hittite-treaty/goodwin
**3c ALL-CAPS run (3+ words)** (1)
- egypt-hittite-treaty/1.json v1:  endowed with life eternal and for ever; lover of AMEN-RA, HARMACHU, PTAH of Memphis, MAUT Lady of Asheru, and CHENSU-NEFER
**5d bad punctuation** (3)
- egypt-hittite-treaty/1.json v22: .. from the lands of RAMESSU-MERIAMEN the great rule
- egypt-hittite-treaty/1.json v27: ... SUTECH of Kheta, SUTECH of the city of A..., SUTECH of the city of Taaranta, SUTECH of the cit
- egypt-hittite-treaty/1.json v29: he goddess of the city of... the goddess of Tain..., the god of...

### emerson-essays/emerson
**3d all-caps verse (running head?)** (1)
- emerson-essays/6.json v8: DEAR FRIEND,
**4 translator-voice verse start** (1)
- emerson-essays/1.json v39: See in Goethe’s Helena the same desire that every word

### enoch/charles
**5d bad punctuation** (1)
- 1en/71.json v11: it was transfigured; And I cried with a loud voice,...with the spirit of power, And blessed and glorif
**5h unbalanced bracket in verse** (7)
- 1en/39.json v1: [ And it shall come to pass in those days that elec
- 1en/39.json v2: l and wrath, and books of disquiet and expulsion. ] And mercy shall not be accorded to them, saith th
- 1en/59.json v3: and they lighten for blessing and for satisfying. ]
- 1en/69.json v2: And behold the names of those angels [ and these are their names: the first of them is S
- 1en/69.json v3: ones over hundreds and over fifties and over tens ].

### enoch2/platt
**3c ALL-CAPS run (3+ words)** (1)
- 2en/8.json v6:  go round with quiet course, and go down into the PARADISE OF EDEN, between corruptibility and in corruptibility.
**5h unbalanced bracket in verse** (1)
- 2en/14.json v2: s shining is in heaven with the Lord, and guarded [by four hundred angels, while the sun goes round o

### enuma-elish/budge
**3c ALL-CAPS run (3+ words)** (8)
- enuma-elish/1.json v137: She gave him the TABLET OF DESTINIES, she fastened it on his breast, [saying],
- enuma-elish/2.json v43: She gave him the TABLET OF DESTINIES, she fastened it on his breast, [saying]--
- enuma-elish/3.json v47: "She gave him the TABLET OF DESTINIES, she fastened it on his head [saying]:
- enuma-elish/3.json v105: "She gave him the TABLET OF DESTINIES, she fastened it on his head [saying]:
- enuma-elish/4.json v121: Marduk took from him the TABLET OF DESTINIES, which should never have been his,
**5d bad punctuation** (1)
- enuma-elish/1.json v28: Their way was not good,...
**5h unbalanced bracket in verse** (1)
- enuma-elish/4.json v81: "[Thou hast exalted Kingu to be [thy] husband,

### galilee/guerrier-gal
**5d bad punctuation** (30)
- gal/10.json v1: ns ce monde, vous ne pourrez rien prendre non plus ; vous êtes entrés nus dans ce monde, et il vous fa
- gal/10.json v1: ce monde, et il vous faudra sortir nus de ce monde ; c'est pourquoi gardez [?] la seule justice et l'a
- gal/2.json v1: llis), ce sont la perdition des enfants des hommes ; car leur impiété (les a menés) à la perdition. Le
- gal/4.json v3: e grandes étoiles qui apparaîtront pendant le jour ; une étoile qui apparaîtra à l'Orient, ressemblera
- gal/4.json v3: le qui apparaîtra à l'Orient, ressemblera à du feu ; le soleil et la lune seront en train de lutter ; 
**5i suspect OCR word (not in freq list, 1 swap from common word)** (1)
- gal/9.json v1: donc -> done? | fice) le Seigneur ne le méprise pas. Tournez-vous donc vers moi, vous tous, et moi aussi, je me tournera

### ghazali/field
**2 bracketed number marker** (26)
- confessions/5.json v1: heir number and variety, may be reduced to three: (1) The Materialists; (2) The Naturalists; (3) The Th
- confessions/5.json v1: y, may be reduced to three: (1) The Materialists; (2) The Naturalists; (3) The Theists.
- confessions/5.json v1: three: (1) The Materialists; (2) The Naturalists; (3) The Theists.
- confessions/5.json v2: (1) The Materialists. They reject an intelligent and 
- confessions/5.json v3: (2) The Naturalists. These devote themselves to the s

### gita/besant
**5h unbalanced bracket in verse** (1)
- gita/18.json v32: bverted, that Reason, O Pârtha, is of darkness. 32)

### hidden-words/bahai-hw
**3c ALL-CAPS run (3+ words)** (129)
- hw/1.json v1: O SON OF SPIRIT! My first counsel is this: Possess a pure, kindly
- hw/1.json v2: O SON OF SPIRIT! The best beloved of all things in My sight is Ju
- hw/1.json v3: O SON OF MAN! Veiled in My immemorial being and in the ancient
- hw/1.json v4: O SON OF MAN! I loved thy creation, hence I created thee. Wher
- hw/1.json v5: O SON OF BEING! Love Me, that I may love thee. If thou lovest Me

### imitation/benham
**2 bracketed number marker** (177)
- imitation-1/1.json v7: (1) John viii. 12. (2) Revelations ii. 17. (3) Eccles
- imitation-1/1.json v7: (1) John viii. 12. (2) Revelations ii. 17. (3) Ecclesiastes i. 8.
- imitation-1/1.json v7: (1) John viii. 12. (2) Revelations ii. 17. (3) Ecclesiastes i. 8.
- imitation-1/13.json v11: (1) Job vii. 1 (Vulg.). (2) 1 Corinthians x. 13.
- imitation-1/13.json v11: (1) Job vii. 1 (Vulg.). (2) 1 Corinthians x. 13.
**3c ALL-CAPS run (3+ words)** (5)
- imitation-3/15.json v3: A PRAYER TO BE ENABLED TO DO GOD’S WILL PERFECTLY
- imitation-3/23.json v5: A PRAYER AGAINST EVIL THOUGHTS
- imitation-3/23.json v9: A PRAYER FOR ENLIGHTENMENT OF THE MIND
- imitation-3/27.json v4: A PRAYER FOR CLEANSING OF THE HEART AND FOR HEAVENLY WISDOM
- imitation-3/3.json v9: A PRAYER FOR THE SPIRIT OF DEVOTION
**3d all-caps verse (running head?)** (5)
- imitation-3/15.json v3: A PRAYER TO BE ENABLED TO DO GOD’S WILL PERFECTLY
- imitation-3/23.json v5: A PRAYER AGAINST EVIL THOUGHTS
- imitation-3/23.json v9: A PRAYER FOR ENLIGHTENMENT OF THE MIND
- imitation-3/27.json v4: A PRAYER FOR CLEANSING OF THE HEART AND FOR HEAVENLY WISDOM
- imitation-3/3.json v9: A PRAYER FOR THE SPIRIT OF DEVOTION

### jataka/rhys-davids
**2c asterisks** (76)
- jataka/1.json v23: * * * * *
- jataka/1.json v70: * * * * *
- jataka/10.json v6: * * * * *
- jataka/10.json v19: * * * * *
- jataka/11.json v6: * * * * *
**3c ALL-CAPS run (3+ words)** (1)
- nidana/1.json v4: To make this matter clear the STORY OF SUMEDHA must here be related. This story, though given in
**4 translator-voice verse start** (1)
- nidana/1.json v77: See ye this austere hermit with his matted hair, / Count

### kant-groundwork/abbott-gw
**5h unbalanced bracket in verse** (1)
- kant-groundwork/3.json v90: the moral sense and that of perfection in general (two systems which at least do not weaken morality,

### kant-practical/abbott-cpr
**5h unbalanced bracket in verse** (2)
- kant-practical/14.json v2: stence and personality of the same rational being (which is called the immortality of the soul). The 
- kant-practical/6.json v9:  notion of causality all objective reality in its [theoretic] use, not merely with regard to things i

### kebra-nagast/budge-kn
**2 bracketed number marker** (1)
- kebra-nagast/14.json v1: essed him exceedingly, and at length he possessed [3]18 stalwart servants, who were trained in war, and
**5d bad punctuation** (1)
- kebra-nagast/117.json v1: om they were to choose each in his own country . . .
**5h unbalanced bracket in verse** (2)
- kebra-nagast/78.json v1:  from his father's country into the land of Kirin (Harran), He made Lot to pass over into the land of
- kebra-nagast/96.json v2: d they heard the sound of the horn and pipes, and (they felt] the darkness and the winds. And Moses w

### lotus/soothill
**5d bad punctuation** (48)
- lotus/1.json v9:  Vehicle, / The supreme in the Triple World. / . . . . . / Also I see bodhisattvas / Give their flesh, hands a
- lotus/1.json v15: n the Buddhas / And apprehend all they hear. / . . . . . / I see, too, Buddha-sons / Expounding the Truth to t
- lotus/10.json v16: alpas, / Preach this Law for all the living. / . . . . . / Dwells he alone in secluded place, / In solitude wi
- lotus/10.json v16: d place, / In solitude with no voice of man, / . . . . . / Then I unto him will appear / With a pure and shini
- lotus/14.json v6: d rulers, / Brutal and dangerous performers. / . . . . . / Let him also not consort / With men of arrogance / De

### mabinogion/guest
**4 translator-voice verse start** (38)
- mabinogion/4.json v31: “It will be easy for me to compass this, although thou mayest 
- mabinogion/4.json v33: “It will be easy for me to compass this, although thou mayest 
- mabinogion/4.json v35: “It will be easy for me to compass this.”
- mabinogion/4.json v37: “It will be easy for me to compass this.”
- mabinogion/4.json v39: “It will be easy for me to compass this.”

### manu/buhler
**2 bracketed number marker** (17)
- manu/8.json v4: first is the non-payment of debts, (then follow), (2) deposit and pledge, (3) sale without ownership, (
- manu/8.json v4:  of debts, (then follow), (2) deposit and pledge, (3) sale without ownership, (4) concerns among partne
- manu/8.json v4: ) deposit and pledge, (3) sale without ownership, (4) concerns among partners, and (5) resumption of gi
- manu/8.json v4: thout ownership, (4) concerns among partners, and (5) resumption of gifts,
- manu/8.json v5: (6) Non-payment of wages, (7) non-performance of agre
**4 translator-voice verse start** (8)
- manu/11.json v76: Or, in order to remove (the guilt of) slaying a Brahma
- manu/11.json v78: Or, subsisting on sacrificial food, he may walk agains
- manu/11.json v93: Or, in order to remove (the guilt of) drinking Sura, h
- manu/11.json v105: Or, having himself cut off his organ and his testicles
- manu/11.json v106: Or, carrying the foot of a bedstead, dressed in (garme
**5h unbalanced bracket in verse** (21)
- manu/10.json v12:  lowest of men, by Vaisya, Kshatriya, and Brahmana) females, (sons who owe their origin to) a confusi
- manu/10.json v114: (The acceptance on an untilled field is less blamab
- manu/10.json v117: Neither a Brahmana, nor a Kshatriya must lend (money at) interest; but at his pleasure (either of
- manu/11.json v18: (On such occasions) a Kshatriya must never take the
- manu/11.json v233: ed a reprehensible deed, desires to be freed from (the guilt on it, must not commit it a second time.

### masnavi/redhouse
**4 translator-voice verse start** (6)
- masnavi-1/10.json v131: See other thousands, also, drinking dregs of grief: / It
- masnavi-1/10.json v485: Or, having heard thereof as tales from men of old, / Kno
- masnavi-1/10.json v660: Or, rather, it’s like water;—every drop, so rich, / Comm
- masnavi-1/13.json v26: Or, was it that you’d no belief in this return? / Our pr
- masnavi-1/6.json v63: See how mankind do shun the garb of poverty. / Hence the
**5h unbalanced bracket in verse** (2)
- masnavi-1/9.json v132: [“In regions of the soul so many skies are there! / T
- masnavi-1/9.json v133: ss; / So many hills to climb; so many seas to pass.”]—Sanā’ī.

### meditations/chrystal
**3c ALL-CAPS run (3+ words)** (1)
- med/1.json v17: e help of fortune and for the aid of the Gods. IN THE COUNTRY OF THE QUADI, BY THE GRANUA.
**4 translator-voice verse start** (2)
- med/6.json v30: See to it that you fall not into Caesarism: avoid that
- med/8.json v44: See that you secure the benefit of the present time. T
**5d bad punctuation** (1)
- med/7.json v51: se they would divert, and thus escape. . . . . . . . The gale that blows from God we must endure, Toil

### mesha-stele/ginsburg
**5h unbalanced bracket in verse** (2)
- mesha-stele/1.json v12: nd Moab; and I removed from it all the spoil, and (of-
- mesha-stele/1.json v13: ferred) it before Chemosh in Kirjath; and I placed therei

### on-liberty/mill
**4 translator-voice verse start** (2)
- on-liberty/1.json v16: It will be convenient for the argument, if, instead of at onc
- on-liberty/2.json v18: It will be said, that we do not now put to death the introduc

### pausanias/jones-paus
**4 translator-voice verse start** (1)
- pausanias/89.json v10: Or, being brought to trial in Lacedaemon he voluntaril

### perpetual-peace/campbell-smith
**2 bracketed number marker** (3)
- perpetual-peace/5.json v3: The provisions she has made are as follow: (1) she has taken care that men can live in all parts
- perpetual-peace/5.json v3: care that men can live in all parts of the world; (2) she has scattered them by means of war in all dir
- perpetual-peace/5.json v3: le regions, so that these too might be populated; (3) by this very means she has forced them to enter i

### pindar/sandys-pin
**5h unbalanced bracket in verse** (2)
- pindar/23.json v8: w themes among many is what wise men love to hear.) And all things alike have for their crown the fit
- pindar/28.json v1: t it is that Orion should not move far behind the (seven, mountain Pleiads. And, verily, Salamis migh

### plato-dialogues/jowett-dial
**3c ALL-CAPS run (3+ words)** (1)
- phaedo/1.json v3: PLACE OF THE NARRATION: Phlius.
**4 translator-voice verse start** (2)
- apology/1.json v39: It will be very clear to you, Athenians, as I was saying, tha
- phaedo/1.json v340: (Compare Milton, Comus:--
**5h unbalanced bracket in verse** (2)
- phaedo/1.json v340: (Compare Milton, Comus:--
- phaedo/1.json v341: al sensuality To a degenerate and degraded state.')

### ptahhotep/gunn
**3c ALL-CAPS run (3+ words)** (3)
- ptahhotep/1.json v66: IT IS FINISHED / FROM ITS BEGINNING TO ITS END / EVEN AS FOUND IN WRITING.
- ptahhotep/1.json v66: IT IS FINISHED / FROM ITS BEGINNING TO ITS END / EVEN AS FOUND IN WRITING.
- ptahhotep/3.json v1:  the Majesty of the King of Upper and Lower Egypt SEHOTEP-'EB-RE', Son of the Sun AMENEMHE'ET, the Justified. He s
**3d all-caps verse (running head?)** (3)
- ptahhotep/1.json v66: IT IS FINISHED / FROM ITS BEGINNING TO ITS END / EVEN AS FOUND IN WRITING.
- ptahhotep/2.json v11: IT IS FINISHED.
- ptahhotep/3.json v17: IT IS FINISHED.
**5d bad punctuation** (1)
- ptahhotep/1.json v37: iesthood, and an envoy to conciliate the multitude,.... speak thou without favouring one side. Let it 

### quran/pickthall
**4 translator-voice verse start** (16)
- quran/13.json v41: See they not how We visit the land, reducing it of its
- quran/17.json v21: See how We prefer one above another, and verily the He
- quran/17.json v48: See what similitudes they coin for thee, and thus are 
- quran/19.json v38: See and hear them on the Day they come unto Us! Yet th
- quran/20.json v89: See they not, then, that it returneth no saying unto t

### quran/sale
**4 translator-voice verse start** (1)
- quran/24.json v40: Or, as the darkness in a deep sea, covered by waves ri
**5h unbalanced bracket in verse** (8)
- quran/23.json v6: , or the captives which their right hands possess (for as to them they shall be blameless:
- quran/23.json v7: eth any woman beyond these, they are transgressors):
- quran/37.json v8: ot listen to the discourse of the exalted princes (for they are darted at from every side,
- quran/37.json v9: l them, and a lasting torment is prepared for them);
- quran/56.json v13: (There shall be many of the former religions;

### rubaiyat/fitzgerald
**3c ALL-CAPS run (3+ words)** (4)
- fifth-edition/1.json v4: he thoughtful Soul to Solitude retires, / Where the WHITE HAND OF MOSES on the Bough / Puts out, and Jesus from the Ground 
- fifth-edition/1.json v34: Then of the THEE IN ME who works behind / The Veil, I lifted up my hands t
- fifth-edition/1.json v34:  amid the Darkness; and I heard, / As from Without—"THE ME WITHIN THEE BLIND!"
- first-edition/1.json v4: he thoughtful Soul to Solitude retires, / Where the WHITE HAND OF MOSES on the Bough / Puts out, and Jesus from the Ground 
**3d all-caps verse (running head?)** (2)
- fifth-edition/1.json v101a: TAMAM.
- first-edition/1.json v75a: TAMAM SHUD.

### sepher-yetzirah/westcott
**5h unbalanced bracket in verse** (1)
- sepher-yetzirah/3.json v5:  sealed it, as Air in the World, as the temperate (climate) of the Year, and as the chest the lungs f

### sinodos/ai-sin
**2 bracketed number marker** (30)
- sin-asc/1.json v23: [1] The first commandment. That their prayer be towar
- sin-asc/1.json v24: [2] The second commandment. Concerning the Christian 
- sin-asc/1.json v25: [3] The third commandment. Concerning Wednesday. That
- sin-asc/1.json v26: [4] The fourth commandment. Concerning Friday. That t
- sin-asc/1.json v27: [5] The fifth commandment. Concerning the leaders. Th

### sophocles/campbell
**4 translator-voice verse start** (5)
- aias/9.json v7: See where our Aias lies, but newly slain, / Fallen on hi
- electra/5.json v12: See now, your anger bears you off, and ne'er / Will let 
- electra/5.json v30: See thou to thine own case! (To Old Man) Now, stranger
- king-oedipus/5.json v85: See where thine honest zeal hath landed thee, / Bating m
- the-trachinian-maidens/10.json v1: See where falls the doom, of old / By the unerring Voice

### surya-siddhanta/burgess-ss
**4 translator-voice verse start** (1)
- surya-siddhanta/5.json v11: Or, the parallax in latitude is the quotient arising f

### tanakh/jps1917
**3c ALL-CAPS run (3+ words)** (8)
- dan/5.json v25: And this is the writing that was inscribed: MENE MENE, TEKEL UPHARSIN.
- deu/6.json v4: HEAR, O ISRAEL: THE LORD OUR GOD, THE LORD IS ONE.
- ecc/1.json v1: THE WORDS OF the Koheleth, the son of David, king in Jerusalem
- exo/28.json v36: engrave upon it, like the engravings of a signet: HOLY TO THE LORD.
- exo/39.json v30: on it a writing, like the engravings of a signet: HOLY TO THE LORD.
**3d all-caps verse (running head?)** (1)
- deu/6.json v4: HEAR, O ISRAEL: THE LORD OUR GOD, THE LORD IS ONE.
**4 translator-voice verse start** (4)
- 1sa/23.json v23: See therefore, and take knowledge of all the lurking-p
- deu/32.json v39: See now that I, even I, am He, and there is no god wit
- exo/16.json v29: See that the LORD hath given you the sabbath; therefor
- psa/25.json v18: See mine affliction and my travail; and forgive all my
**5d bad punctuation** (4)
- 1sa/12.json v14: gneth over you be followers of the LORD your God — ;
- exo/32.json v32: Yet now, if Thou wilt forgive their sin — ; and if not, blot me, I pray Thee, out of Thy book
- num/16.json v11: pany that are gathered together against the LORD — ; and as to Aaron, what is he that ye murmur agains
- psa/84.json v4: ine altars, O LORD of hosts, my King, and my God — .

### testament-of-our-lord/cooper-maclean
**4 translator-voice verse start** (4)
- tdom-1/18.json v4: See that ye give not My holy things to the dogs, and c
- tdom-1/23.json v19: See to yourselves that ye be not in anger against your
- tdom-1/23.json v20: See that no man be in wrath: God seeth.
- tdom-1/35.json v5: See [that] no one polluted, no one slothful [remain].
**5d bad punctuation** (2)
- tdom-1/40.json v1: of the bishop. But in the church let her be silent.. In prayer let her be persistent. Let her visit th
- tdom-2/5.json v3:  having received the laver, let him not be anxious.. For, having been baptized in his own blood, [he i
**5h unbalanced bracket in verse** (12)
- tdom-1/23.json v46: arly if a woman or a layman or any of the company [of the clergy be polluted), let him not approach, 
- tdom-1/23.json v48: able, grant me to receive unto life this Body, and] not unto condemnation. And grant me to bring fort
- tdom-1/26.json v9: ise as a figure of Thy kingdom, O Son of God, who [art] by eternity; who [art] above all, with the Fa
- tdom-1/28.json v9:  being the Christ, who was crucified, by whom the [things] that were on the left hand were [placed] o
- tdom-1/30.json v2: ho hast ordered all things, and set bounds to them], and by reason hast defined the order of all thin

### trent-catechism/mchugh-callan
**5d bad punctuation** (3)
- part-1/6.json v28: rm our faith, which is necessary for justification;; for the Resurrection of Christ from the dead by H
- part-4/1.json v22: Prayer is a Protection Against the Devil . / The weapons which prayer supplies are most powerf
- part-4/4.json v19: rimes, begged of Christ in the words related by St..Luke: Lord, remember me, when thou comest into thy
**5g stray capital inside word** (2)
- part-3/10.json v35: ost efficacious to place before our eyes the evil eS of its indulgence.
- part-3/5.json v41: may be well with thee, words afterwards quoted by tHe Apostle.

### vishnu-purana/wilson-vp
**3c ALL-CAPS run (3+ words)** (1)
- vp1/1.json v1: OM! GLORY TO VASUDEVA.--Victory be to thee, Pundarikaksha; adoration be
**5d bad punctuation** (5)
- vp2/13.json v8: ol." The Brahman answered and said, "Hear me, Raja,. Who I am it is not possible to say: arrival at an
- vp3/1.json v5: e orders of whom were the Sudhamas, Satyas, S'ivas,, and Vasavertis; each of the five orders consistin
- vp4/13.json v5: returned along with his bride Jambavati to Dwaraka..
- vp5/3.json v3: e waters were stilled, and rose not above his knee.. On the bank he saw Nanda and the rest, who had co
- vp5/35.json v3: ana, Bhurisravas, Somadatta, S'alya, Bhima, Arjuna,, the twins, and all the other vile descendants of 
**5h unbalanced bracket in verse** (4)
- vp1/1.json v7: rough my favour, shall be perfect, and exempt from). doubts. Then my grandsire Vas'ishtha added; What
- vp1/9.json v3: d other tender-hearted saints, whose loud praises (lave made thee so arrogant, that thou hast insulte
- vp3/6.json v5: The four Vedas, the six Angas (or subsidiary portions of the Vedas, viz. S'iksha,
- vp4/4.json v15: s son was Maru, who through the power of devotion (Yoga) is still living in the village called Kalapa

### yoruba/ogumefu
**2c asterisks** (1)
- yl/40.json v16: ***************
**3d all-caps verse (running head?)** (1)
- yl/40.json v15: THE END
**4 translator-voice verse start** (1)
- yl/33.json v5: Mr. Fly laid his sack on the ground, and Tortoise saw 
**5g stray capital inside word** (1)
- yl/40.json v14: using a great flood in which Tortoise and all his famiIy were drowned.
**5h unbalanced bracket in verse** (1)
- yl/40.json v21: arly so you'll always find something of interest :)
**5i suspect OCR word (not in freq list, 1 swap from common word)** (1)
- yl/36.json v7: moming -> morning? | Very early in the moming Tortoise went creeping among the fowls and stole 

### zarathustra/common
**3c ALL-CAPS run (3+ words)** (76)
- zarathustra/22.json v57: “DEAD ARE ALL THE GODS: NOW DO WE DESIRE THE SUPERMAN TO LIVE.”—Let this
- zarathustra/22.json v57: “DEAD ARE ALL THE GODS: NOW DO WE DESIRE THE SUPERMAN TO LIVE.”—Let this be our final will at the great noontid
- zarathustra/22.json v59: THUS SPAKE ZARATHUSTRA. SECOND PART.
- zarathustra/23.json v28: and my freedom! But mine enemies shall think that THE EVIL ONE roareth over their heads.
- zarathustra/25.json v40: “Myself do I offer unto my love, AND MY NEIGHBOUR AS MYSELF”—such is the language of all creators.
**3d all-caps verse (running head?)** (14)
- zarathustra/22.json v59: THUS SPAKE ZARATHUSTRA. SECOND PART.
- zarathustra/44.json v44: THIRD PART.
- zarathustra/60.json v1: (OR THE YE-A AND AMEN LAY.)
- zarathustra/60.json v9: FOR I LOVE THEE, O ETERNITY!
- zarathustra/60.json v17: FOR I LOVE THEE, O ETERNITY!
**4 translator-voice verse start** (6)
- zarathustra/11.json v12: See just how it enticeth them to it, the many-too-many
- zarathustra/11.json v24: See them clamber, these nimble apes! They clamber over
- zarathustra/37.json v33: See there! Surprised and pale doth it stand—before the
- zarathustra/37.json v35: See there, how she cometh impatiently over the sea! Do
- zarathustra/56.json v153: See this languishing one! Only a span-breadth is he fr
**5g stray capital inside word** (1)
- zarathustra/52.json v45: That took place when the unGodliest utterance came from a God himself—the utterance: 
**5h unbalanced bracket in verse** (2)
- zarathustra/71.json v35: (“‘Plain language and plainly?’ Good God!” said her
- zarathustra/71.json v36: —well! That is not the worst taste in these days!”)
