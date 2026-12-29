# Ethiopic Clement (Qalēmentos): second pass of the AI translation (Dec 2026)

Source: Sylvain Grébaut's French, "Littérature éthiopienne pseudo-clémentine. III. Traduction du Qalêmentos", Revue de
l'Orient Chrétien 16-22 (1911-1921) and 26 (1927-1928, with Alcide Roman), from Paris, ms. d'Abbadie 78. Eight volumes of
the archive.org OCR text (git-ignored, `data/raw/ethiopian-b2/roc-*`). 16 instalments were found, from fol. 1 r° a to
fol. 104 v° b of the 206-folio manuscript: books 1 and 2 complete and book 3 as far as the last instalment, which ends
"(À suivre)". No later instalment is on disk, so the rest of book 3 and books 4-7 are not in this release.

How it was made: 13 workers each rebuilt the French of one or two instalments (footnotes, folio references, section
numbers and subtitles, page heads and Ethiopic OCR dropped; OCR slips mended) and translated it into English under the
policy below, keeping the same paragraphs as verses. The parts were merged by the coordinator into
`data/ai-translations/ethiopian-b2/qalementos/qalementos-{fr,en}.txt`, the source of truth for `scripts/import-qalementos.ts`.

Policy: translate what the French says; Grébaut's own parentheses stay parentheses; words the English adds go in
[square brackets]; "[?]" after a word read from damaged OCR and "[…]" for an unreadable place, at the same places in
both languages; emendations only in chapter notes (`scripts/lib/qalementos-notes.ts`).

## Gaps and damage (held back: nothing; marked in the text)

| Where | What |
|---|---|
| 2.1 (1912, p. 244) | The first page of book 2 (fol. 42 r° a - 42 v° a: book header, chapter 1 title, opening paragraphs) is missing from the scan. Verse 1 is the book's incipit as Grébaut quotes it in his 1911 introduction; verse 2 starts "[…]" where the scan resumes. |
| 1.4 (fol. 7 v°) | About two OCR lines garbled: several "[?]" and "[…]" in verses 1, 2 and 4. |
| 1.21, 1.22, 1.24, 2.9 | Many names of places, kings and sects read from damaged OCR are marked "[?]"; one of Nimrod's cities is "[…]". Numbers unreadable in 1.23:9 and 1.24:3 are "[…]". |
| 3.6:7, 3.8:31, 3.10:2, 3.10:53 | Single unreadable words "[…]"; in 3.10:53 an OCR line dropped mid-page ("[…]cien, et Ananie aussi"). |
| 3.10 end | Grébaut's translation stops at fol. 104 v° b, "(À suivre)". |

Totals: 552 verses in 43 chapters (book 1: 24, book 2: 9, book 3: 10); 51 "[?]" and 15 "[…]" (in 11 verses) in each language.
Chapter 3.7 is printed "CHAPITRE VI" a second time in the 1918-1919 volume; it is a new chapter (new title, sections from 1)
and is numbered 7 here, before Grébaut's "CHAPITRE VIII".

## Second pass

Nine fresh reviewers checked every verse, English against French, and the French against the OCR where in doubt.

| Reviewer | Range (verses) | Changes | Notes |
|---|---|---|---|
| R1 | 1.1-1.9 (65) | 4 | 3 |
| R2 | 1.10-1.17 (60) | 3 | 3 |
| R3 | 1.18-1.23 (76) | 4 | 3 |
| R4 | 1.24-2.2 (59) | 5 | 6 |
| R5 | 2.3-2.8 (55) | 1 | 1 |
| R6 | 2.9-3.4 (65) | 3 | 5 |
| R7 | 3.5-3.8 (86) | 3 | 4 |
| R8 | 3.9-3.10:30 (44) | 4 | 1 |
| R9 | 3.10:31-72 (42) | 0 | 4 |
| coordinator | whole text | 4 | 3 |

Coordinator decisions: in the English, the usual forms for the patriarchs (Enosh, Kenan, Mahalalel, Jared, Methuselah,
Ehud, Othniel, Raphael) where workers had kept Grébaut's transliterations; "incense" for "encens" throughout; the "[?]"
after "remarquera" in 3.3:5 removed (the OCR reads the word clearly); Grébaut's spellings kept for non-biblical names
(Fâlêk, Souryâl, 'Ouryâl, Nawê, Te'mrân, Loud, 'Aqlâmyâ). Not changed: 18 verses where the count of parentheses differs
between the languages because Grébaut's "(ne) ... (pas)" or "tous (deux)" became one English word (listed by
`scripts/check-qalementos.ts`).

## Changes

| By | Lang | Verse | Old | New | Reason |
|---|---|---|---|---|---|
| R1 | en | 1.5:2 | gold (about a hundred didrachms), myrrh | gold — about a hundred didrachms — myrrh | French uses dashes "de l'or — environ cent didrachmes, —", not parentheses; parentheses are reserved for Grébaut's supplied words |
| R1 | en | 1.7:1 | command your son Enosh (then let Enosh (command) Kenan; then let Kenan (command) Mahalalel) that | command your son Enosh — then let Enosh (command) Kenan; then let Kenan (command) Mahalalel — that | French uses dashes "ordonne à ton fils Hênos — ensuite, que Hênos (ordonne) à Qâynân; puis, que Qâynân (ordonne) à Malâl'êl — que"; the added parentheses look like Grébaut's supplied words |
| R1 | en | 1.7:1 | (their posterity) | (posterity) | French "(la postérité)": "their" is added inside Grébaut's parenthesis |
| R1 | en | 1.9:2 | For behold, (indeed,) I will | Behold, (indeed,) I will | French "Voici, (en effet), que je t'enseignerai": "For" duplicates Grébaut's "(en effet)" and is an unbracketed addition |
| R2 | fr | 1.15:7 | Qâynân et à Malâlêl, qui | Qâynân et à Malâl'êl, qui | OCR slip: the name is spelled "Malâl'êl" everywhere else (1.10:2-5); the 1912 OCR is garbled here ("Malàr(U") |
| R2 | en | 1.12:5 | the myrrh and the frankincense, and let him | the myrrh and the incense, and let him | same offering "l'or, la myrrhe et l'encens" is "incense" in 1.5:3, 1.14:6, 1.14:10, 1.15:5; keep one rendering |
| R2 | en | 1.17:3 | For it was through the deed of Canaan | For it was following the deed of Canaan | "c'est d'après l'action de Canaan": "d'après" is "after/following", not "through"; English asserted cause the French does not state |
| R3 | en | 1.21:1 | without having a master, (or) a lawgiver, or a leader | without having (either) a master, or a lawgiver, or a leader | French "sans avoir (ni) maître, ni législateur, ni chef": Grébaut's parenthesis is on the first "ni", not on the second |
| R3 | en | 1.21:10 | went to visit an (other) prince | went to an (other) prince | French "alla chez un (autre) prince": "visit" is an unbracketed addition |
| R3 | en | 1.21:11 | (Bonitor), seeing Nimrod | (He), seeing Nimrod | French "(Celui-ci), voyant Nâmroud": the English changed the wording inside Grébaut's parenthesis to a name |
| R3 | fr | 1.22:13 | fils de Fâléq, fils | fils de Fâlêq, fils | OCR slip: the name is "Fâlêq" everywhere else (18:2, 19:6, 20:3-4); OCR 1912 l.7951 "Fàléq" is a misread accent |
| R4 | en | 2.1:7 | when our Lord Jesus Christ was about to go up to heaven | when our Lord Jesus Christ wanted to go up to heaven | meaning: "lorsque Notre-Seigneur Jésus-Christ a voulu monter au ciel" = wanted, not "was about to" |
| R4 | en | 2.1:9 | Then (Jesus) said to me (blessed be his name!): 'I am | Then (Jesus) said to me — blessed be his name! —: 'I am | policy: French "— que son nom soit béni ! —" uses dashes, not Grébaut's parentheses; parentheses in the English mark his supplied words |
| R4 | en | 2.1:12 | for we are above all types | for we are above types | addition: "car nous sommes au-dessus des types" has no "all" |
| R4 | en | 2.2:5 | what has not been conceived in the heart of man | what is not conceived in the heart of man | tense: "ce qui n'est pas conçu dans le cœur de l'homme" (present) |
| R4 | en | 2.2:11 | and (these winds) destroy many cities | and (these) destroy many cities | policy: Grébaut's parenthesis is "(ceux-ci)"; "winds" added inside his parentheses |
| R5 | en | 2.8:15 | what has not been conceived in the heart | what is not conceived in the heart | tense: French present "ce qui n'est pas conçu dans le cœur de l'homme" |
| R6 | en | 3.1:5 | he himself will bring (all things) back to your memory and will teach you; | he himself will remind you and will teach you (all things); | policy: Grébaut's parenthesis follows "enseignera": "lui-même vous remémorera et vous enseignera (toutes choses)" |
| R6 | en | 3.3:2 | with the cords of his own bolts | with the cords of his bolts | addition: "own" not in French "avec les cordes de ses verrous" |
| R6 | en | 2.9:37 | he will punish it forty times over | he will punish it forty times | addition: "over" not in French "qu'il le punira quarante fois" |
| R7 | en | 3.6:17 | Neither should you bring quarreling into the Church, | Do not bring quarreling into the Church either, | mood: French is an imperative, "Vous non plus, n'apportez pas de querelle dans l'Église" |
| R7 | en | 3.7:10 | saying: “O Lord, have mercy on us; O Lord, be gracious to us.” | saying: "O Lord, have mercy on us; O Lord, be gracious to us." | policy/consistency: the only curly quotes in the English file; everywhere else uses straight quotes (French « ») |
| R7 | en | 3.8:31 | Indeed, […] brings man down | Indeed, the […] brings man down | omission: the article stands before the gap in the French, "En effet, la […] fait descendre l'homme" |
| R8 | en | 3.9:1 | as the prophets preached. | as the prophets preached (it). | policy: Grébaut's parenthesis dropped: "comme (l')ont prêché les prophètes" |
| R8 | en | 3.9:7 | the one who would have him seized for them | the one who would have (him) seized for them | policy: Grébaut's parenthesis dropped: "à celui qui (le) leur ferait appréhender" |
| R8 | en | 3.10:1 | unmarried [women] | celibates | addition: bracket imposes a gender the French lacks: "vierges, célibataires, veuves" |
| R8 | en | 3.10:28 | all the trials that come upon him | all the trials that will come upon him | tense: "toutes les épreuves qui viendront sur lui" |
| coord | en | 2.2:8 | Roufâêl | Raphael | biblical name in its usual English form (Grébaut writes Raphaël in 2.5) |
| coord | en | 1.8:2 | frankincense | incense | same French word "encens" rendered "incense" everywhere else |
| coord | fr, en | 3.3:5 | remarquera [?] / noticed [?] | remarquera / noticed | the OCR reads "re-marquera" clearly (R6) |
| coord | en | titles 1.10, 1.12 | Hênos, Qâynân, Malâl'êl / Yârêd | Enosh, Kenan, Mahalalel / Jared | usual English forms of biblical names |

## Chapter notes added

| Chapter | Note | By |
|---|---|---|
| 1.6 | 7: Seth marries Loud, who in 1-3 is Cain's twin sister (6 has Cain sent away "with his wife", unnamed); and Adam lives 950 years, where Genesis 5:5 has 930. Both are in the source. | R1 |
| 1.8 | 1: Adam dies at 950 years; Genesis 5:5 has 930. This is in the source. | R1 |
| 1.9 | 3: The meaning given for Seth's name, "We have acquired him through the Lord," echoes Eve's words at Cain's birth (Genesis 4:1); Genesis 4:25 links Seth's name to God "appointing" another child. 7: Seth lives 911 years; Genesis 5:8 has 912. Both are in the source. | R1 |
| 1.15 | 3: Psalm 82:7 reads "and fall like one of the princes" (as this book quotes it in 1.11:4); here the text has "angels". | R2 |
| 1.16 | 2: Genesis 7:2 has seven pairs of every clean animal but only one pair (a male and its female) of the unclean; this text says two pairs. 10: Genesis 8:13 puts the drying of the earth in Noah's 601st year, not his 700th. | R2 |
| 1.17 | 2-3: In Genesis 9:24-27 Noah himself learns what Ham did, and the curse on Canaan is servitude to his brothers only; the wife's report, the list of peoples and the line about dark skin are this book's own tradition, not Genesis. | R2 |
| 1.18 | 1: Noah lives 750 years after leaving the ark, yet his whole life is 950 years in 5; Genesis 9:28-29 has 350 years after the flood and 950 in all. The 750 is in the source. | R3 |
| 1.22 | 16: Isaac is 170 when Eliezer goes to find Rebekah, but in 23:1 Rebekah conceives when Isaac is sixty; Genesis 25:20 has Isaac 40 at the marriage. The 170 is in the source. | R3 |
| 1.23 | 12: The Ethiopic text has 2,000 here; Grébaut reads 200 as a copyist's error. Even so it clashes with 18, where Jacob dies at 140 (Genesis 35:28 has Isaac die at 180; Genesis 47:28 has Jacob die at 147). 15: Genesis 38:3-5 gives Judah three sons by his Canaanite wife; this text says he had none. | R3 |
| 1.24 | 1: The Bible has Aaron marrying Amminadab's daughter Elisheba (Exodus 6:23); here it is the reverse, and the priesthood is traced to Amminadab. | R4 |
| 1.24 | 3: 1 Kings 11:3 gives Solomon 700 wives and 300 concubines; the text has 80 here (the OCR confirms "80"), though 13 speaks of a thousand wives. | R4 |
| 1.24 | 4: In Exodus 2:21 Moses marries a daughter of Reuel (Zipporah), not his sister. Te'mrân is probably Amram; Sâfir is the source's name for Pharaoh's daughter. | R4 |
| 1.24 | 6-8: Kuesâ is probably Cushan-rishathaim (Judges 3:8), Lâbon probably Abdon (Judges 12:13). Judges 3:11 gives Othniel 40 years, not 50. | R4 |
| 1.24 | 14: Hiram of Solomon's time could not have been killed by Nebuchadnezzar, who lived about four centuries later; the boast "I dwell in the heart of the seas" is from the oracle against the ruler of Tyre in Ezekiel 28:2. | R4 |
| 2.2 | 3: The text first speaks of three heavens made from the clear waters, then of "the seven heavens"; both are in the source. | R4 |
| 2.7 | 2-3: The source lists "two wings" twice in the list of angel forms (Grébaut's printed text has it so), and gives the Seraphim seven wings; Isaiah 6:2 gives them six. | R5 |
| 2.9 | 22: The list of sects breaks off at the 33rd in verse 7 and resumes here at the 35th (no 34th survives); Grébaut notes an abrupt break in the text after verse 7, the continuation of the heresies having been displaced to this point. | R6 |
| 2.9 | 30: Grébaut identifies the "other rule (of faith)" that appears under Heraclius as Monothelitism. | R6 |
| 2.9 | 23: The James killed by the first king is called both "my disciple" and "my brother": the text merges James son of Zebedee, killed by Herod (Acts 12:1-2), with James the Lord's brother (Galatians 1:19). | R6 |
| 3.1 | 7: "behind you": Grébaut notes the Ethiopic actually reads "behind them". | R6 |
| 3.4 | 3: "a chaste man": Grébaut notes the Ethiopic word is literally "virgin". | R6 |
| 3.5 | 5: The text calls the man who kept back half the price "Simon"; in Acts 5:1-11 the couple who did this are Ananias and Sapphira. The text merges them with Simon the magician of Acts 8:18-24, who tried to buy the Spirit with money (Grébaut's section heading names "Simon le magicien"). Grébaut also thinks "trafficked with" should probably read "sold". | R7 |
| 3.6 | 17: In Numbers 16:1 Dathan and Abiram are sons of Eliab, not of Korah; they rebelled together with Korah. The "other fire" in the same verse recalls Nadab and Abihu (Leviticus 10:1-2). | R7 |
| 3.7 | 2: The words given here to John are Paul's (1 Corinthians 6:15-16), as Grébaut notes. | R7 |
| 3.8 | 8: The seventh day is missing from the list in the manuscript (the text goes from the sixth day to the eighth), as Grébaut notes. 12: The lips that moved without being heard belong to Hannah in 1 Samuel 1:13; the text joins her to the prophetess Anna, daughter of Phanuel (Luke 2:36-37). | R7 |
| 3.9 | 6: "the first of the days": Grébaut's footnote explains this as the sabbath; the source thus calls the day God rested the first of the days. | R8 |
| 3.10 | 39: The story that Isaiah failed to rebuke King Uzziah and that the Lord hid his face from him for a year is not in the Bible; 2 Chronicles 26:16-21 tells of Uzziah's pride and leprosy, and Isaiah 6:1-2 of the vision "in the year that King Uzziah died." | R9 |
| 3.10 | 41: "Inspectors" renders the Ethiopic form of the Greek word episkopos ("overseer," later "bishop"); Grébaut notes that it has its original sense here. | R9 |
| 3.10 | 53: In Acts 5:1-10 Ananias sold "a possession" (a piece of land), not a vineyard, and no angel strikes him: he and Sapphira fall dead at Peter's words. | R9 |
| 3.10 | 57: The words given to David are from Psalm 50:13 and 50:12, a psalm the Bible heads "of Asaph," where God is the speaker; "I am sated with the blood" echoes Isaiah 1:11. | R9 |

## Fixes from the review of the branch (Dec 3)

| Verse | Change | Reason |
|---|---|---|
| 3.10:35 | "That is why you must admonish them" → "Therefore admonish them" | the French is a plain imperative, "C'est pourquoi admoneste-les" |
| 3.10:37 | "at the ninth hour" kept, with a chapter note | Grébaut's "à neuf heures"; the note gives the literal "nine o'clock" and the sense |
| 3.10 (end note) | reworded | says exactly what we know: the last instalment we have (ROC 26, 1927-1928) ends "(À suivre)" at fol. 104 v° b; the 206 folios, the seven books and the titles of books 4-7 are from Grébaut's 1911 introduction |
| 1.1, 2.1 (notes), catalog, about page, LICENSES.md | "books 1-3 of 7 (book 3 stops at chapter 10)" | completeness stated the same way everywhere |

## Dec 29: cross-family and slant checks

Run with `npx tsx scripts/translate/run.mts ai-qal` (the ai-translation-standard skill). The text had already been read
in full (above), so this pass added the two checks the standard asks for that had not been run.

- **Cross-family check.** All 552 verses read beside Grébaut's French by a local model of a different family
  (gemma4:12b, Google's Gemma; not Claude), which listed possible mismatches: 27 flagged, each ruled by a Claude
  reviewer: 24 false alarms, **3 fixed**: two sentences that were not English (2.2:1 "Neither the intelligence of
  men nor that of angels can know us"; 3.10:20 "Nor will sinners stand in the council of the righteous") and 3.8:7
  "the Virtues" for "les Vertus" (the angelic order, as 1.2:3, 2.7:3 and 2.9:10 have it; "Powers" is "Puissances").
- **Slant check.** The 101 verses with the most doctrine-sensitive words, read by one fresh reviewer, ruled by a
  second (Opus): 7 findings, **5 applied**: "signed" for "signée" three times (the same verb as "me signa du signe
  de la croix"; "sealed" is kept for "sceller"), "from" for "de la part de" as everywhere else, and "give penance"
  for the construction at 3.5:10. Kept: the pronoun for the Spirit ("it", as in the verse before; a decision for the
  whole text, not one verse) and "penitence" at 3.1:7.

<!-- translate:bar ai-qal -->
### Second pass (Dec 29): the frozen pass bar

Pass bar, frozen 2026-12-29 18:36 UTC, before any check of this pass ran (this pass: the cross-family and slant checks only, on a text already read in full): every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted; if the confirmed errors exceed 1% of the verses, the text gets another full verse-by-verse pass. The bar is not moved after results are seen.
<!-- /translate:bar ai-qal -->

<!-- translate:report ai-qal -->
### Second pass (Dec 29): results (written by scripts/translate/run.mts)

```json
{
 "version": "ai-qal",
 "updated": "2026-12-29",
 "brief": "not kept",
 "verses": 552,
 "bar": "Pass bar, frozen 2026-12-29 18:36 UTC, before any check of this pass ran (this pass: the cross-family and slant checks only, on a text already read in full): every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted; if the confirmed errors exceed 1% of the verses, the text gets another full verse-by-verse pass. The bar is not moved after results are seen.",
 "priorChecked": 0,
 "xfam": {
  "model": "gemma4:12b",
  "mode": "check",
  "verses": 552,
  "flags": 27,
  "falseAlarms": 24,
  "fixes": {
   "grammar": 2,
   "name": 1
  },
  "status": "done"
 },
 "slant": {
  "verses": 101,
  "findings": 7,
  "fixes": {
   "slant": 4,
   "meaning": 1
  }
 },
 "rounds": []
}
```

| Stage | Verse | Kind | Old | New | Reason |
|---|---|---|---|---|---|
| slant | qal-3/5 7 | slant | (that he) sealed with | (that he) signed with | French "signée" (marked with the sign), "signed" in 2.1:4; "sealed" brings in a seal theology |
| slant | qal-3/7 8 | meaning | on behalf of our Lord | from our Lord | French "de la part de Notre-Seigneur" = from our Lord (as in 1.1:4), not on his behalf |
| slant | qal-3/8 15 | slant | he sealed by the wood | he signed by the wood | French "qu'il a signée par le bois de sa croix"; "signed" as in 2.1:4 |
| slant | qal-3/9 8 | slant | give penitence to | give penance to | French "donnez la pénitence"; "Give (to sinners) penance" in 3.5:10 |
| slant | qal-3/9 10 | slant | He sealed it by | He signed it by | French "Il l'a signée par le bois de sa croix"; "signed" as in 2.1:4 |
| xfam | qal-2/2 1 | grammar | The intelligence of men, nor that of angels, cannot know us | Neither the intelligence of men nor that of angels can know us | French 'L'intelligence des hommes, ni celle des anges ne peuvent pas nous connaître'; the English lacks 'Neither' and is ungrammatical |
| xfam | qal-3/8 7 | name | the Powers | the Virtues | French 'les Vertus', the angelic order of the Virtues; 'Powers' is a different order (Puissances) |
| xfam | qal-3/10 20 | grammar | Sinners, either, will not stand in the council of the righteous. | Nor will sinners stand in the council of the righteous. | French 'Les pécheurs, non plus, ne se tiendront pas'; 'Sinners, either, will not' is not English |
<!-- /translate:report ai-qal -->
