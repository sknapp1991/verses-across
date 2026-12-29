# Fill the gaps (row AX): the Deuterocanon in German, Luther 1912 style (Dec 2026)

Version `luther1912-ai-deut`, "AI translation into German of the Deuterocanon, from the Greek Septuagint, in the style
of the Luther Bible 1912" ("KI-Übersetzung der Apokryphen aus der griechischen Septuaginta, im Stil der Lutherbibel
1912"): Tobit, Judith, Wisdom, Sirach, Baruch (chapter 6 = the Letter of Jeremiah) and 1-2 Maccabees, 4,082 verses,
translated by Claude from the same Greek as the Spanish and French, one line per Greek verse with the Greek's verse ids.
It is **not Luther's own translation** of these books (the workers were told not to reproduce it from memory); the
Luther 1912 text we carry (eBible.org deu1912) has no Apocrypha at all. 13 workers, brief in
`data/raw/deut-de/BRIEF.txt` (git-ignored). Source of truth: `data/ai-translations/deut-de/*.txt` →
`scripts/import-gap-fill.ts`; check: `scripts/check-gap-fill.ts`. Shown exactly as the Spanish one, in the Luther 1912
column, after "Show our AI translation into German", under "Not part of the Lutherbibel 1912".

## Conventions (from the Luther 1912 on disk)

- **Divine name: "der HERR"** (des HERRN, dem HERRN, den HERRN; κύριε = "HERR") for κύριος meaning God. Our Luther 1912
  has no Apocrypha to take the usage from, so the rule follows how the same edition renders the **Greek** κύριος in its
  New Testament: "HERR" in capitals where it means God (Luke 1:6, 1:9 "des HERRN"; Acts 2:20-21, 2:25; on disk 85
  "HERR(N)" in Luke and 109 in Acts, against 20 and 1 "Herr(n)"), as its Old Testament does for the LORD. κύριος of a
  man (Holofernes, the king, Joseph "Herr über Ägypten") and δεσπότης = "Herr" in normal case (all 34 such verses
  checked). "κύριος ὁ θεός" = "Gott der HERR" or "der HERR, unser Gott", as Luther writes. ὕψιστος = "der Höchste",
  παντοκράτωρ = "der Allmächtige". Never "Jahwe"/"Jehova".
- **Spelling and register of 1912:** daß, muß, läßt, Tür, tun (no "th"), "ward" for the singular past of werden
  ("wurden" in the plural, as Luther), "darnach" (Luther 1912 has it in 155 files, "danach" in 3; 40 places unified),
  "zu Schanden", "Juda's", "männlich", "golden"; colon and capital before speech, no quotation marks; normal case at
  chapter openings.
- **Terms:** ἄκρα = "die Burg"; τάλαντον = "Zentner", μνᾶ = "Pfund"; ᾅδης = "Hölle"; τὰ ἔθνη = "die Heiden"; σάλπιγξ =
  "Posaune" / "Drommete" (Luther 1912 never writes "Trompete").
- **Names:** Luther's form wherever Luther has the name (Nebukadnezar, Babel, Asdod, Askalon, Joppe, Geser, Beth-Zur, Hiskia,
  Sanherib, "der Erzschenke" for Rabshakeh, Chislev, Jojarib, Kedes, Genezareth), otherwise the traditional German form
  (Tobit / Tobias, Holofernes, Bethulia, Achikar, Judas Makkabäus, Bakchides, Alkimus, Asidäer; Lakedämonier where the Greek says Λακεδαιμόνιοι, Spartaner where it says Σπαρτιᾶται).
  Greek gods by their Latin names, as Luther's Acts 14 (Jupiter, Bacchus).

## Second pass on a sample (4 fresh reviewers, every verse against the Greek)

| Reviewer | Sample | Verses |
|---|---|---|
| D1 | Tobit 2, 7, 11; Judith 2, 7, 12; Wisdom 3, 10, 18 | 196 |
| D2 | Sirach 1 (with the Prologue), 9, 24, 33, 38, 45; Baruch 1, 6:31-73; Sirach terms across its four files | 222 |
| D3 | 1 Maccabees 2, 6, 11; names and terms across all the Maccabees files | 207 |
| D4 | 1 Maccabees 15; 2 Maccabees 3, 10, 14 | 165 |

790 of 4,082 verses (19.4%). **Translation errors in the sample: 6 (0.8%)**: 3 meaning (Tobit 7:2 a dative read as a
name, Sirach 1:30, 1 Macc 6:24), 1 person (Judith 7:16 singular for the Greek plural), 1 omission (1 Macc 2:51
"unsrer"), 1 grammar (Sirach 38:25 genitive); **0 numbers, 0 additions**. Outside the sample the reviewers also fixed
2 Macc 7:33 (the Lord named twice) and forms that never occur in Luther 1912 ("zuschanden", "mannlich", "gülden",
"Trompeten"). All four reviewers judged the German a convincing Luther 1912 register.

**Numbers:** every verse with a myriad (28 in these books; `GAPFILL_MYRIADS=1 npx tsx scripts/check-gap-fill.ts` prints
them) was checked against the Greek: all right. Judith 2:5 has 120,000 horsemen as the Greek says (Brenton's English has
12,000), with the same chapter note as the Spanish; 2:15 has 120,000 men and 12,000 mounted archers.

**Decisions after the review (Dec 3; policy: translate what the Greek on disk says, other readings go in notes), the
same in all three languages:** Wisdom 2:7 is "die Blume der Luft" (ἄνθος ἀέρος), with a chapter note that many
translations read "spring" (ἔαρος); 2 Macc 10:32 is transliterated "Gazara", with a note "often identified with Gezer;
some suggest Jazer" (the Gazara of 1 Maccabees stays Luther's "Geser"); where the Greek on disk has an evident slip the
translation keeps the sense and a chapter note says what the Greek has: Wisdom 18:1 (οὖν for οὐ), Sirach 43:23
("Ἰησοῦς" for νήσους), 48:17 ("Gog" for water), 50:3 (ἠλαττώθη, "was made less"), 51:19 (ἐν ποιήσει λιμοῦ); place names
take Luther's own form where Luther has the place: Βαιθσούρα is now "Beth-Zur" (15 places; the brief had "Bethzur").
Sirach 14:20 follows our Greek's τελευτήσει ("der in der Weisheit stirbt"; other editions read "meditates"). The section
titles inside some Greek Sirach verses are left out, as in the Spanish. D4's change of 2 Macc 14:6 to "Assidäer" is not
applied: D3 chose "Asidäer" for both places (the Greek has one sigma).

## Changes

| By | File | Verse | Old | New | Reason |
|---|---|---|---|---|---|
| D1 | tob | 7:2 | Wie gleich ist der Jüngling Tobit, meinem Vetter! | Wie gleich ist der Jüngling dem Tobit, meinem Vetter! | meaning: "ὡς ὅμοιος ὁ νεανίσκος Τωβὶτ τῷ ἀνεψιῷ μου" = the young man is like Tobit (dative); without "dem" the German names the youth "Tobit" |
| D1 | jdt | 7:16 | und er befahl, zu tun | und sie befahlen, zu tun | person: "συνέταξαν ποιεῖν καθὼς ἐλάλησαν" is plural (Holofernes and his servants), not singular |
| D2 | sir-1 | 1:30 | in der Furcht des HERRN gewandelt hast | zur Furcht des HERRN gekommen bist | meaning: ὅτι οὐ προσῆλθες φόβῳ Κυρίου = you did not come to the fear of the Lord (same verb as 1:28 μὴ προσέλθῃς αὐτῷ, rendered there "tritt nicht zu ihr"); "gewandelt" changes the sense |
| D2 | sir-4 | 38:25 | des Stachelstecken | des Stachelsteckens | spelling/grammar: genitive after "sich rühmt" needs -s (ἐν δόρατι κέντρου) |
| D2 | sir-2 | 24:22 | nicht zuschanden | nicht zu Schanden | spelling: Luther 1912 writes "zu Schanden" (72 files on disk, "zuschanden" 0); sir-1 2:10, 11:6 and bar 6:39 already have "zu Schanden" (οὐκ αἰσχυνθήσεται) |
| D2 | sir-2 | 15:4 | nicht zuschanden werden | nicht zu Schanden werden | spelling consistency, as sir-2 24:22 (οὐ μὴ καταισχυνθῇ) |
| D2 | sir-4 | 42:11 | zuschanden mache | zu Schanden mache | spelling consistency, as sir-2 24:22 (καταισχύνῃ σε) |
| D2 | sir-4 | 51:18 | nicht zuschanden werden | nicht zu Schanden werden | spelling consistency, as sir-2 24:22 (οὐ μὴ αἰσχυνθῶ) |
| D2 | tob | 10:2 | zuschanden geworden | zu Schanden geworden | spelling consistency with Luther 1912 (μήποτε κατῄσχυνται) |
| D2 | 1ma-1 | 4:31 | zuschanden werden | zu Schanden werden | spelling consistency with Luther 1912 (αἰσχυνθήτωσαν) |
| D2 | sir-4 | 49:4 | die Könige Judas | die Könige Juda's | name: genitive of the land/tribe is "Juda's" in Luther 1912 (132 files) and in bar 1:3, 1:8 and 1ma; "Judas" reads as the man Judas (οἱ βασιλεῖς Ἰούδα) |
| D3 | 1ma-1 | 2:51 | Gedenkt an die Werke der Väter | Gedenkt an die Werke unsrer Väter | omission: Greek "Μνήσθητε τῶν πατέρων ἡμῶν τὰ ἔργα" = the works of OUR fathers; "unsrer" dropped |
| D3 | 1ma-2 | 6:24 | so viele ihrer von uns fanden, die töteten sie | welche von uns gefunden wurden, die wurden getötet | meaning/grammar: "ὅσοι εὑρίσκοντο ἀφʼ ἡμῶν ἐθανατοῦντο" = as many of us as were found were killed (passive); current German is garbled ("ihrer von uns fanden") |
| D3 | 2ma-1 | 7:33 | Und ob der lebendige HERR, unser Herr, eine kleine Weile | Und ob unser lebendiger HERR eine kleine Weile | addition: "ὁ ζῶν Κύριος ἡμῶν" = our living Lord, one κύριος; "der lebendige HERR, unser Herr" doubles it |
| D3 | 2ma-2 | 15:25 | Trompeten | Posaunen | spelling/vocabulary: "μετὰ σαλπίγγων"; Luther 1912 never has "Trompete", uses Posaune (so 1ma-1..3 here) |
| D3 | 1ma-3 | 14:29 | aus den Kindern Jarib | aus den Kindern Jojarib | name consistency: "Ἰαρίβ" is the same priestly house as "Ἰωαρίβ" of 1 Macc 2:1 (1ma-1 "Jojaribs"); Luther 1912 form Jojarib (1 Chr 24:7, Neh 12:6) |
| D3 | 1ma-2 | 7:13 | Assidäer | Asidäer | name consistency: "Ἀσιδαῖοι" (single sigma); 2ma-2 14:6 has "Asidäer" |
| D3 | 2ma-2 | 10:32 | Gazara genannt | Geser genannt | name consistency: "Γάζαρα" = Gezer; Luther 1912 form Geser (Jos 10:33, 1 Kön 9:15), as 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| D3 | 1ma-3 | 13:53 | Gazara | Geser | name consistency: "Γάζαρα" = Gezer; Luther 1912 form Geser (Jos 10:33, 1 Kön 9:15), as 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| D3 | 1ma-3 | 14:7 | Gazara | Geser | name consistency: "Γάζαρα" = Gezer; Luther 1912 form Geser (Jos 10:33, 1 Kön 9:15), as 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| D3 | 1ma-3 | 14:34 | Gazara | Geser | name consistency: "Γάζαρα" = Gezer; Luther 1912 form Geser (Jos 10:33, 1 Kön 9:15), as 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| D3 | 1ma-3 | 15:28 | Gazara | Geser | name consistency: "Γάζαρα" = Gezer; Luther 1912 form Geser (Jos 10:33, 1 Kön 9:15), as 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| D3 | 1ma-3 | 15:35 | Gazara | Geser | name consistency: "Γάζαρα" = Gezer; Luther 1912 form Geser (Jos 10:33, 1 Kön 9:15), as 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| D3 | 1ma-3 | 16:1 | Gazara | Geser | name consistency: "Γάζαρα" = Gezer; Luther 1912 form Geser (Jos 10:33, 1 Kön 9:15), as 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| D3 | 1ma-3 | 16:19 | Gazara | Geser | name consistency: "Γάζαρα" = Gezer; Luther 1912 form Geser (Jos 10:33, 1 Kön 9:15), as 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| D3 | 1ma-3 | 16:21 | Gazara | Geser | name consistency: "Γάζαρα" = Gezer; Luther 1912 form Geser (Jos 10:33, 1 Kön 9:15), as 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| D3 | 1ma-2 | 6:2 | güldene | goldene | name/term consistency: 1ma-1, 1ma-3, 2ma-1, 2ma-2 all write "golden" (χρυσοῦς); Luther 1912 has golden 187x, gülden 6x |
| D3 | 1ma-2 | 6:12 | güldenen | goldenen | name/term consistency: 1ma-1, 1ma-3, 2ma-1, 2ma-2 all write "golden" (χρυσοῦς); Luther 1912 has golden 187x, gülden 6x |
| D3 | 1ma-2 | 6:39 | güldenen | goldenen | name/term consistency: 1ma-1, 1ma-3, 2ma-1, 2ma-2 all write "golden" (χρυσοῦς); Luther 1912 has golden 187x, gülden 6x |
| D3 | 1ma-2 | 10:20 | güldene | goldene | name/term consistency: 1ma-1, 1ma-3, 2ma-1, 2ma-2 all write "golden" (χρυσοῦς); Luther 1912 has golden 187x, gülden 6x |
| D3 | 1ma-2 | 10:89 | güldene | goldene | name/term consistency: 1ma-1, 1ma-3, 2ma-1, 2ma-2 all write "golden" (χρυσοῦς); Luther 1912 has golden 187x, gülden 6x |
| D4 | 2ma-2 | 10:35 | mannlich | männlich | spelling: Luther 1912 writes "männlich" (36x, e.g. 1Kor 16:13), never "mannlich"; Greek ἀῤῥενωδῶς |
| D4 | 2ma-2 | 14:43 | stürzte sich mannlich | stürzte sich männlich | spelling: Luther 1912 "männlich", not "mannlich"; Greek ἀνδρείως |
| D4 | 2ma-2 | 14:6 | Asidäer | Assidäer | NOT APPLIED (another reviewer chose the other form): name: same Greek Ἀσιδαῖοι is "Assidäer" in 1ma-2 7:13; one form for the book (or change 1ma-2 instead) |
| coord | 2ma-2 | 12:27 | sich mannlich; | sich männlich; | spelling: Luther 1912 writes "männlich" (never "mannlich"), as fixed by D4 in 10:35 and 14:43 |
| coord | 2ma-2 | 14:33 | Dionysus | Bacchus | name consistency: Διονύσῳ is "Bacchus" in 2ma-1 6:7 (as Zeus is "Jupiter", after Luther's Acts 14:12) |
| coord | sir-4 | 50:16 | getriebenen Trompeten | getriebenen Drommeten | term: σάλπιγξιν ἐλαταῖς; Luther 1912 has "Drommeten von getriebenem Silber" (Num 10:2) and never "Trompete" |
| coord | (all) | | danach / Danach (40 places) | darnach / Darnach | Luther 1912 writes "darnach" (155 files; "danach" 3) |
| coord | jdt | 14:7 | allen Hütten Judas | allen Hütten Juda's | Luther's genitive of Juda (as D2 in Sirach 49:4); Greek Ἰούδα |

## Second pass, Dec 29: every remaining verse, planted errors, a non-Claude check, a slant check, a final sample

Run with `npx tsx scripts/translate/run.mts luther1912-ai-deut` (the ai-translation-standard skill, "How to run it");
the pass bar was frozen in this record (below) before any check ran.

- **Full check.** Every verse outside the first sample, **3,292**, read against the Greek by 10 fresh Claude reviewers
  (Sonnet).
- **Planted errors.** 40 hidden first: **39 of 40 caught** (the miss: a left-out clause at Sirach 37:12). Planted
  errors are easier than real ones.
- **Rulings and fixes.** 96 real proposals; a second reviewer (Opus) applied **72** and kept 24 (fair Luther-style
  renderings, readings implied by context, rows that touched plants). By kind: 28 meaning (e.g. 1 Maccabees 4:4 "weil"
  for ἕως ἔτι, now "solange"), 23 addition (an added "denn / darum / so" for a plain καί or δέ), 9 person, 8 grammar,
  4 omission. Where the Greek on disk reads differently from other editions, this version now follows it as the
  Italian and Russian do (Sirach 46:5-6 plural, 49:10 "er aber hat Jakob getröstet", 50:20 blessing given to the
  Lord). Wisdom 12:20 keeps the sense "Nachsicht" with a new chapter note (the Greek has δεήσεως, an evident slip for
  διέσεως). Every change is in the table below.
- **Slant check.** 260 disputed or doctrine-sensitive verses: 4 findings, **1 applied** (Judith 11:11 "denn" for a
  plain καί, which made the sin the stated cause). Kept, with reasons: Tobit 12:12 "vor den Heiligen" (accusative
  singular after bringen, "before the Holy One"), Sirach 16:22 "seiner Gerechtigkeit" (the usual reading in context),
  1 Maccabees 14:41 "Führer" (ἡγούμενος; ordinary German in 1912).
- **Cross-family check.** Every verse, **4,082**, translated back into English by a local model of a different family
  (translategemma:12b, Google's Gemma; not Claude) without seeing the Greek, and compared by script with Brenton's
  English. 390 verses flagged, each ruled by a Claude reviewer: 387 false alarms, **3 fixed**: Sirach 10:9 now in
  the first person, as the Greek on disk has it (ἔῤῥιψα, "I cast out"; the French had the same slip, fixed too),
  Sirach 36:16 "habe sie zum Erbe empfangen" (κατεκληρονόμησα: received them as an inheritance; "beerbt" said he
  inherited from them), and 1 Maccabees 6:38, where the horsemen are themselves covered in the gorges, not
  covering the army. One more by the coordinator after the French and Italian checks found the same slip: Sirach 34:2
  "Die Sorge des Wachens nimmt den Schlummer" (ἀπαιτήσει: care takes slumber away; "fordert" said it demands it).
  1 Maccabees 10:82 has a new chapter note: the Greek on disk has φάραγγα, "ravine", an evident
  slip for φάλαγγα, "phalanx", which this version (like the others) follows.
- **Final sample.** A new reviewer read a random **200**: 9 findings, ruled 2 fixes: **1 meaning error** (2 Maccabees
  15:33, "man sollte" for "he said he would give") and 1 minor (Wisdom 4:4, a lost γάρ). Within the frozen bar.

<!-- translate:bar luther1912-ai-deut -->
### Second pass (Dec 29): the frozen pass bar

Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran: (1) the full-check reviewers catch at least 90% of ~40 planted errors (if fewer, the batches with a missed plant are read again by new reviewers); (2) a fresh reviewer's random sample of 200 verses finds at most 2 meaning errors (1%) (if more, another full pass); (3) every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted. The bar is not moved after results are seen.
<!-- /translate:bar luther1912-ai-deut -->

<!-- translate:report luther1912-ai-deut -->
### Second pass (Dec 29): results (written by scripts/translate/run.mts)

```json
{
 "version": "luther1912-ai-deut",
 "updated": "2026-12-29",
 "brief": "not kept",
 "verses": 4082,
 "bar": "Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran: (1) the full-check reviewers catch at least 90% of ~40 planted errors (if fewer, the batches with a missed plant are read again by new reviewers); (2) a fresh reviewer's random sample of 200 verses finds at most 2 meaning errors (1%) (if more, another full pass); (3) every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted. The bar is not moved after results are seen.",
 "priorChecked": 790,
 "fullCheck": {
  "verses": 3292,
  "batches": 10,
  "plants": 40,
  "caught": 39,
  "caughtByKind": {
   "person": "4/4",
   "omission": "7/8",
   "name": "8/8",
   "negation": "12/12",
   "number": "8/8"
  },
  "fixes": {
   "person": 9,
   "addition": 23,
   "meaning": 28,
   "grammar": 8,
   "omission": 4
  }
 },
 "xfam": {
  "model": "translategemma:12b",
  "mode": "bt",
  "verses": 4082,
  "flags": 390,
  "falseAlarms": 387,
  "fixes": {
   "person": 1,
   "meaning": 3
  },
  "status": "done"
 },
 "slant": {
  "verses": 260,
  "findings": 4,
  "fixes": {
   "addition": 1
  }
 },
 "final": {
  "n": 200,
  "errors": 1,
  "pass": true,
  "fixes": {
   "meaning": 2
  }
 },
 "rounds": []
}
```

| Stage | Verse | Kind | Old | New | Reason |
|---|---|---|---|---|---|
| check | jdt 10:9 | person | wie sie geredet hatte. | wie sie geredet hatten. | GRC καθότι ἐλάλησαν is plural ("as they had spoken"), not singular |
| check | wis 4:10 | addition | weil er unter den Sündern lebte | da er unter den Sündern lebte | GRC ζῶν is a bare participle ("while living"); "weil" asserts a cause |
| check | wis 4:16 | meaning | Es verdammt aber | Es wird aber verdammen | GRC Κατακρινεῖ is future, as in the surrounding verses |
| check | wis 7:8 | grammar | sie vor den Zeptern und Thronen | sie den Zeptern und Thronen vor | GRC Προέκρινα αὐτὴν σκήπτρων καὶ θρόνων "I preferred her to"; the German reads as "pulled in front of" |
| check | wis 7:20 | grammar | die Mancherlei der Gewächse | das Mancherlei der Gewächse | "Mancherlei" is neuter (GRC διαφορὰς φυτῶν) |
| check | wis 7:23 | meaning | alles übersehend | alles überschauend | GRC πανεπίσκοπον "overseeing all"; "übersehend" reads as overlooking/ignoring (Luther Acts 17:30) |
| check | wis 11:6 | addition | Denn anstatt der Quelle | Anstatt der Quelle | GRC Ἀντὶ μὲν: no γάρ, "Denn" adds a cause |
| check | wis 15:14 | omission | sind die Feinde | sind alle Feinde | πάντες ... οἱ ἐχθροὶ = all the enemies |
| check | wis 15:16 | meaning | aber kein Mensch | denn kein Mensch | οὐδεὶς γὰρ = for no man; "aber" reverses the logic |
| check | wis 19:6 | meaning | deinen Geboten | den ihr gegebenen Geboten | ταῖς ἰδίαις ἐπιταγαῖς = its own (particular) commands, not "thy" |
| check | wis 19:17 | addition | Darum wurden sie auch | Sie wurden aber auch | Ἐπλήγησαν δὲ καὶ: no "therefore" in the source |
| check | sir-1 3:15 | grammar | wie heiteres Wetter den Reif, | wie der Reif bei heiterem Wetter, | ὡς εὐδία ἐπὶ παγετῷ: German clause is garbled (accusative with no verb) |
| check | sir-1 4:17 | meaning | vertraut, und versucht ihn mit ihren Rechten | vertraut und ihn mit ihren Rechten versucht | ἕως οὗ ἐμπιστεύσῃ ... καὶ πειράσῃ: the testing belongs to the until-clause |
| check | sir-1 5:3 | meaning | wird es gewißlich rächen | wird dich gewißlich strafen | ἐκδικήσει σε = will punish you; object is "you", not "it" |
| check | sir-1 7:13 | grammar | keinerlei Lüge | irgendeine Lüge | Mὴ θέλε ψεύδεσθαι πᾶν ψεῦδος: "keine ... keinerlei" is a double negation in German |
| check | sir-1 11:10 | addition | denn wenn du viel vornimmst | wenn du viel vornimmst | GRC has no connective before ἐὰν πληθυνῇς; "denn" is added |
| check | sir-1 11:28 | addition | denn an seinen Kindern | und an seinen Kindern | GRC καὶ ἐν τέκνοις αὐτοῦ: plain "and", not "for" |
| check | sir-2 13:2 | meaning | Dieser stößt an, und jener zerbricht | Stößt der Topf an, so zerbricht er | GRC αὕτη ... καὶ αὕτη: both feminine, the pot (χύτρα) strikes and the same pot is broken, not the kettle |
| check | sir-2 15:13 | meaning | ist er auch nicht lieb | ist solches auch nicht lieb | GRC ἀγαπητὸν (neuter, the abomination); "er" reads as if the Lord were not dear to those who fear him |
| check | sir-2 23:13 | meaning | grobe Unzucht | grobe Zuchtlosigkeit | ἀπαιδευσίαν ἀσυρῆ is coarse lack of discipline (in speech), not the act of fornication |
| check | sir-3 26:16 | person | ihres Hauses | seines Hauses | ἐν κόσμῳ οἰκίας αὐτοῦ: the Greek on disk says his house |
| check | sir-3 27:23 | meaning | gibt deinen Worten einen Anstoß | bereitet dir mit deinen Worten einen Fallstrick | ἐν τοῖς λόγοις σου δώσει σκάνδαλον: he lays a snare in your words; 'einen Anstoß geben' reads as giving an impetus |
| check | sir-3 29:7 | addition | Darum wenden sich viele ab | Viele wenden sich ab | Πολλοὶ χάριν πονηρίας ἀπέστρεψαν: no 'therefore' in the source |
| check | sir-3 32:20 | omission | in der Zeit der Trübsal | in der Zeit seiner Trübsal | ἐν καιρῷ θλίψεως αὐτοῦ: 'his' left out |
| check | sir-3 34:11 | addition | Darum wird sein Gut bestehen | Sein Gut wird bestehen | Στερεωθήσεται τὰ ἀγαθὰ αὐτοῦ: no 'therefore' in the source |
| check | sir-3 34:19 | addition | darum keucht er nicht | und er keucht nicht | καὶ ... οὐκ ἀσθμαίνει: plain 'and', not 'therefore' |
| check | sir-3 34:27 | addition | denn er ist geschaffen | und er ist geschaffen | καὶ αὐτὸς ἔκτισται: plain 'and', not 'because' |
| check | sir-3 35:19 | meaning | so gereut es dich nicht nach der Tat | und nach der Tat laß dich's nicht gereuen | καὶ ἐν τῷ ποιῆσαί σε μὴ μεταμελοῦ is a second command, not a promised result |
| check | sir-4 37:9 | meaning | darnach von ferne | dir gegenüber | ἐξ ἐναντίας = opposite, over against you; 'darnach' and 'von ferne' are not in the Greek |
| check | sir-4 37:14 | meaning | zeigt ihm oft mehr an | zeigt ihm bisweilen mehr an | ἐνίοτε = sometimes, not often |
| check | sir-4 37:17 | meaning | Die Spur der Wandlung ist das Herz. | Eine Spur der Wandlung des Herzens: | Ἴχνος ἀλλοιώσεως καρδίας is a noun phrase (genitive καρδίας), leading into v.18; the Greek does not say the trace is the heart |
| check | sir-4 37:26 | meaning | Ehre ererben | Vertrauen ererben | κληρονομήσει πίστιν = trust, confidence, not honour |
| check | sir-4 39:1 | meaning | mit den Propheten | mit den Weissagungen | ἐν προφητείαις = with prophecies, not with prophets |
| check | sir-4 39:12 | addition | denn ich bin voll | und ich bin voll | καὶ ... ἐπληρώθην: plain 'and', no 'for' |
| check | sir-4 40:16 | meaning | Und wenn sie gleich stehen wie das Riedgras an allen Wassern und am Ufer der Flüsse, so werden sie doch vor allem Grase ausgerauft. | Das Riedgras an allen Wassern und am Ufer der Flüsse wird vor allem andern Grase ausgerauft. | Ἄχει ... ἐκτιλήσεται: the reed itself is the subject; the comparison and 'wenn sie gleich ... doch' are not in the Greek |
| check | sir-4 41:19 | grammar | dem Bunde, den Ellenbogen | dem Bunde; schämet euch, den Ellenbogen | ἀπὸ ... διαθήκης, καὶ ἀπὸ πήξεως ἀγκῶνος: two separate items; as punctuated the infinitive runs into 'Bunde' |
| check | sir-4 41:19 | meaning | daß man Nehmen und Geben verschmäht | beim Nehmen und Geben schnöde zu sein | ἀπὸ σκορακισμοῦ λήψεως καὶ δόσεως = of contemptuous rudeness in receiving and giving, not of refusing to take and give |
| check | sir-4 43:11 | addition | ; denn er ist sehr schön | ; er ist sehr schön | σφόδρα ὡραῖον: no 'for' in the Greek |
| check | sir-4 43:33 | meaning | gibt er Weisheit | hat er Weisheit gegeben | ἔδωκε σοφίαν is past |
| check | sir-4 46:5 | person | erhörte ihn | erhörte sie | ἐπήκουσεν αὐτῶν: plural on the disk Greek (other editions 'him') |
| check | sir-4 46:6 | person | seine Rüstung | ihre Rüstung | πανοπλίαν αὐτῶν: plural on the disk Greek (other editions 'his') |
| check | sir-4 47:11 | meaning | den Bund des Königreichs | den Bund der Könige | διαθήκην βασιλέων = covenant of kings |
| check | sir-4 49:10 | addition | denn sie haben Jakob getröstet | er aber hat Jakob getröstet | παρεκάλεσε δὲ: δέ, not 'for' |
| check | sir-4 50:20 | meaning | daß er den Segen des HERRN mit seinen Lippen gäbe | daß er mit seinen Lippen dem HERRN Lob gäbe | δοῦναι εὐλογίαν Κυρίῳ: dative on the disk Greek, blessing given to the Lord |
| check | sir-4 51:28 | meaning | und ihr werdet viel Gold durch sie erwerben | und erwerbet viel Gold durch sie | κτήσασθε is an imperative, not a future |
| check | sir-4 51:29 | meaning | und schämet euch seines Lobes nicht | und möget ihr euch seines Lobes nicht schämen | μὴ αἰσχυνθείητε is an optative (wish), like εὐφρανθείη before it, not a command |
| check | bar 2:1 | addition | Darum hat der HERR | Und der HERR hat | Καὶ ἔστησε Κύριος: plain "and", no "therefore" |
| check | bar 2:20 | meaning | sondern darum, daß du deinen Grimm und deinen Zorn über uns gesandt hast | denn du hast deinen Grimm und deinen Zorn über uns gesandt | ὅτι ἐνῆκας = for you have sent; the German makes the wrath the ground of the plea |
| check | bar 2:24 | addition | darum hast du deine Worte gehalten | und du hast deine Worte gehalten | καὶ ἔστησας: plain "and", no "therefore" |
| check | bar 3:4 | addition | darum hängt uns das Unglück an | und das Unglück hängt uns an | καὶ ἐκολλήθη: plain "and", no "therefore" |
| check | bar 4:11 | omission | Ich habe sie mit Freuden aufgezogen | Denn ich habe sie mit Freuden aufgezogen | ἔθρεψα γὰρ: "for" left out |
| check | bar 4:14 | person | Kommt her, ihr Nachbarinnen Zions | Es sollen herkommen die Nachbarinnen Zions | Ἐλθέτωσαν αἱ πάροικοι is third person plural imperative |
| check | bar 6:29 | grammar | Ihre Opfer rühren das Weib in ihrer Unreinigkeit und die Kindbetterin an | Das Weib in ihrer Unreinigkeit und die Kindbetterin, die rühren ihre Opfer an | ἀποκαθημένη καὶ λεχὼ ἅπτονται: the women touch the sacrifices; the German reads as if the sacrifices touch the women |
| check | 1ma-1 3:12 | person | Und sie nahmen ihren Raub | Und er nahm ihren Raub | ἔλαβε is singular |
| check | 1ma-1 3:22 | addition | darum fürchtet euch nicht vor ihnen | ihr aber, fürchtet euch nicht vor ihnen | ὑμεῖς δὲ μὴ φοβηθῆτε: "but you", no "therefore" |
| check | 1ma-1 3:51 | addition | Denn dein Heiligtum | Und dein Heiligtum | Καὶ τὰ ἅγιά σου: plain "and", no "for" |
| check | 1ma-1 4:4 | meaning | weil das Kriegsvolk noch zerstreut war | solange das Kriegsvolk noch zerstreut war | ἕως ἔτι = while, not because |
| check | sir-4 51:17 | addition | darum will ich dem, der mir Weisheit gibt, die Ehre geben | dem, der mir Weisheit gibt, will ich die Ehre geben | τῷ διδόντι μοι σοφίαν δώσω δόξαν: no "therefore" |
| check | sir-4 51:18 | addition | so werde ich nicht zu Schanden werden | und ich werde nicht zu Schanden werden | καὶ οὐ μὴ αἰσχυνθῶ: plain "and", no consequence |
| check | 1ma-2 7:42 | person | daß er übel geredet hat | daß sie übel geredet haben | Greek ὅτι κακῶς ἐλάλησαν is plural |
| check | 1ma-2 9:9 | addition | denn wir sind wenig | wir aber sind wenig | Greek ἡμεῖς δὲ ὀλίγοι: δὲ, not "for" |
| check | 1ma-2 9:22 | person | von seiner Größe | von ihrer Größe | Greek τῆς μεγαλωσύνης αὐτῶν: plural, the greatness of the deeds |
| check | 1ma-2 9:69 | person | und tötete viele von ihnen und beschloß | und sie töteten viele von ihnen; und er beschloß | Greek ἀπέκτειναν is plural, ἐβουλεύσατο singular |
| check | 1ma-3 12:14 | meaning | Doch wollten wir | So wollten wir | Greek οὖν (therefore), not an adversative "yet" |
| check | 2ma-1 2:18 | meaning | von allem, was unter dem Himmel ist, | von überall unter dem Himmel | Greek ἐκ τῆς ὑπὸ τὸν οὐρανόν: from every land under heaven (a place), not from all things |
| check | 2ma-1 5:18 | addition | Denn wären sie nicht | Wären sie aber nicht | Greek εἰ δὲ μή: plain δέ, no because |
| check | 2ma-1 6:13 | addition | Denn das ist | Und das ist | Greek Καὶ τὸ μὴ...: plain and, no because |
| check | 2ma-1 7:17 | meaning | harre, so wirst du seine große Macht sehen | harre und sieh seine große Macht | καρτέρει, καὶ θεώρει: two imperatives, not a future |
| check | 2ma-2 9:5 | addition | denn als er die Rede | und als er die Rede | ἄρτι δὲ αὐτοῦ καταλήξαντος: plain δέ, no 'denn' |
| check | 2ma-2 11:14 | omission | den König bereden, daß | den König bereden und nötigen, daß | πείσειν ... ἀναγκάζειν: 'compel' left out |
| check | 2ma-2 13:24 | grammar | bis an die Gerrener. | bis an die Gerrener zurück. | κατέλιπε στρατηγὸν: 'ließ ... als Hauptmann' needs 'zurück' |
| check | 2ma-2 15:32 | grammar | ausgestreckt und sich gerühmt hatte | ausgestreckt hatte, da er sich rühmte | ἣν ἐκτείνας ... ἐμεγαλαύχησε: the relative 'die' cannot be the object of 'sich gerühmt' |
| slant | jdt 11:11 | addition | denn eine Sünde hat sie ergriffen | und eine Sünde hat sie ergriffen | Greek 'καὶ κατελάβετο αὐτοὺς ἁμάρτημα' is a plain καί; 'denn' adds a causal link |
| final | wis 4:4 | meaning | Und ob sie gleich | Denn ob sie gleich | Κᾂν γὰρ: 'for even if', the reason for 4:4 is replaced by 'and' |
| final | 2ma-2 15:33 | meaning | man sollte sie stückweise | er wolle sie stückweise | ἔφη κατὰ μέρος δώσειν: he said that he would give it, not that one should |
| xfam | sir-1 10:9 | person | Wirft er doch schon, da er lebt, sein Eingeweide von sich. | Habe ich doch schon, da er lebt, sein Eingeweide hinausgeworfen. | Greek on disk has 1st singular ἔῤῥιψα (I cast out his entrails), not "he casts from himself"; hard line, a chapter note could give the common reading |
| xfam | sir-3 36:16 | meaning | habe sie beerbt | habe sie zum Erbe empfangen | κατεκληρονόμησα αὐτοὺς: 'I received them as inheritance'; 'sie beerben' means to inherit from them as their heir (same reading fixed in es/fr) |
| xfam | 1ma-2 6:38 | meaning | und das Heer in den Engen deckten | und selbst in den Engen gedeckt waren | καταφρασσόμενοι ἐν ταῖς φάραγξιν is passive: the horsemen were themselves covered in the gorges; they did not cover the army |
| xfam | sir-3 34:2 | meaning | fordert den Schlummer | nimmt den Schlummer | ἀπαιτήσει νυσταγμόν: care takes away slumber |
<!-- /translate:report luther1912-ai-deut -->
