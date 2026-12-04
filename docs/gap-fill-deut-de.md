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
