# Fill the gaps (row AX): the Deuterocanon in Italian, Diodati style (Dec 2026)

Version `diodati-ai-deut`, "AI translation into Italian of the Deuterocanon, from the Greek Septuagint, in the style of
the Diodati Bible" ("Traduzione IA dei libri deuterocanonici dal greco dei Settanta, nello stile della Diodati"): Tobit,
Judith, Wisdom, Sirach, Baruch (chapter 6 = the Letter of Jeremiah) and 1-2 Maccabees, 4,082 verses, translated by
Claude from the same Greek as the Spanish, French and German (`data/texts/bible/greek`, Brenton's Septuagint; the Letter
of Jeremiah from the same edition's EPJ in `data/raw/grcbrent_vpl.zip`), one line per Greek verse with the Greek's verse
ids. The Diodati we carry is eBible.org's ita1885, the 1885 revision of Giovanni Diodati's 1641 Bible; it has no
Apocrypha. Diodati's own Bible did carry these books, but this is **not Diodati's own translation** of them (the workers
were told not to reproduce it, or any modern Italian Bible, from memory). 13 workers, one per part file, brief in
`data/raw/deut-it/BRIEF.txt` (git-ignored; the parts were written chapter by chapter into `data/raw/deut-it/work/` so a
stop lost nothing). Source of truth: `data/ai-translations/deut-it/*.txt` → `scripts/import-gap-fill.ts`; check:
`scripts/check-gap-fill.ts`. Second pass: every verse (below). Shown exactly as the Spanish, French and German ones: only in the Diodati column, only for
these books, only after "Show our AI translation into Italian", always under "Not part of the Diodati"; not in the
version picker. The Diodati column no longer says "coming"; since the Russian (Dec 28, docs/gap-fill-deut-ru.md) none does.

## Conventions (from the Diodati 1885 on disk)

- **Divine name: "il Signore"** (normal case: "del Signore", "al Signore"; vocative κύριε = "Signore" / "o Signore") for
  κύριος meaning God. Our Diodati has no Apocrypha to take the usage from, so the rule follows how the same edition
  renders the **Greek** κύριος in its New Testament: Luke 1:6 "le leggi del Signore", 1:9 "il tempio del Signore",
  Acts 2:20-21 "il giorno del Signore", "il nome del Signore", 2:25 "Io ho avuto del continuo il Signore davanti agli
  occhi" (on disk 91 "Signore" in Luke and 112 in Acts; it prints "SIGNORE" in capitals only as the first word
  of a chapter, below, and its Old Testament uses the same "il Signore" for the Hebrew name). κύριος ὁ θεός = "il Signore Iddio" (as Gen 2:4, Luke 1:32, Acts 2:39).
  δεσπότης of God = "Signore" too, as Diodati renders δέσποτα in Luke 2:29 and Acts 4:24; δυνάστης of God (2 Maccabees,
  Sirach 16:11) likewise. κύριος of a man (Holofernes, Nebuchadnezzar, a master) = "signore" in lower case ("signor
  mio", as Gen 42:10): all 32 such places checked. θεός = "Iddio" as subject and in "l'Iddio d'Israele", "Dio" after a
  preposition ("di Dio", "a Dio"), as Diodati writes; ὕψιστος = "l'Altissimo", παντοκράτωρ = "l'Onnipotente"; ὁ
  αἰώνιος as a title of God in Baruch 4-5 = "il Sempiterno". Never "Geova" or "l'Eterno".
- **Spelling and register of 1885:** only grave accents, as on disk (è, perchè, nè, poichè, così; Diodati has no acute
  accent at all); straight apostrophe; perciocchè, acciocchè, conciossiachè, eziandio, adunque, laonde, appo, niuno,
  teco/meco/seco; "figliuolo/figliuoli" (never "figlio/figli"), "avea/aveano"; contracted de', ne', a', co', da';
  speech after a colon with a capital and no quotation marks; numbers in words ("centoventimila", "dugento"), no digits.
- **Chapter openings:** the first word in capitals, as the 1885 printing has it ("NEL principio", "OR questi sono"); after
  a one-letter "E" the next word too ("E TUTTO Israele", "E NELL'anno"), "ED" itself otherwise. The rule holds for the
  divine name too, as Diodati prints it (Ps 10:1 "O SIGNORE, perchè te ne stai lontano?", Ps 94:1 "O SIGNORE Iddio", Isa
  25:1 "SIGNORE, tu sei il mio Dio"): so Baruch 3:1 and Sirach 23:1 open "O SIGNORE", and "Signore" everywhere else.
- **Terms:** ἄκρα = "la fortezza" (the citadel), ὀχύρωμα = "luogo forte" in 1 Maccabees to keep the two apart;
  τάλαντον = "talento", μνᾶ = "mina", δραχμή = "dramma"; ᾅδης = "l'inferno" (as Diodati's Luke 16:23); τὰ ἔθνη = "le
  genti"; ἀλλόφυλοι = "gli stranieri"; σάλπιγξ = "tromba"; the assembly = "la raunanza".
- **Names:** Diodati's form wherever Diodati has the name (Nebucadnesar for Ναβουχοδονοσόρ, Babilonia, Asdod, Ascalon,
  Ioppe as his New Testament, Ghezer, Betsur, Chedes, Ezechia, Sennacherib, Rab-sache, Esar-haddon, Chisleu, Ioiarib,
  Gennesaret, Finees, Eleazaro, Zorobabel, Iesua figliuolo di Iosadac, Hebron, Absalom, Adullam, Hamat), otherwise the
  traditional Italian form (Tobit / Tobia, Raffaele, Giuditta, Oloferne, Betulia, Achior, Achiacaro, Giuda Maccabeo,
  Mattatia, Gionatan, Bacchide, Alcimo, Nicanore, Antioco, Tolomeo, Asidei, Gesù figliuolo di Sirac); Lacedemoni where
  the Greek says Λακεδαιμόνιοι, Spartani where it says Σπαρτιᾶται. Greek gods by their Italian Latin names, as Diodati's
  Acts 14:12 (Giove, Mercurio): Bacco, Ercole.
- **Not done:** Diodati's Proverbs capitalise each half-line of verse; Wisdom and Sirach here keep sentence case.

## The Greek on disk decides (same policy and chapter notes as the other three)

Judith 2:5 = 120,000 horsemen (twelve myriads; Brenton's English has 12,000), with the same chapter note; Wisdom 2:7 "il
fior dell'aria" with the note on "spring"; Wisdom 18:1, Sirach 43:23 ("isole"), 48:17 ("l'acqua"), 50:3 ("fu cavata"),
51:19 ("nel digiuno fui diligente"), and in the Italian also Tobit 3:15 (μηκέτι placed before "to pity me") and Wisdom
12:6 (μυσταθείας σου, for μύστας θιάσου) keep the sense with a note saying what the Greek has; Tobit 3:16 follows the
Greek "of the Great One" (τοῦ μεγάλου, "del Grande", as the German and French), without adding "God"; Sirach 14:20 "che muore nella
sapienza"; 2 Macc 10:32 "Gazara" with the note (the Gazara of 1 Maccabees is Diodati's "Ghezer"). The second pass also
moved Wisdom 15:5 to what the Greek on disk says (εἰς ὄνειδος, "a reproach", not the other reading "desire") and Wisdom
18:25 to its plural (ἐφοβήθησαν). Section titles run into some Greek Sirach verses (43:33, 50:29, 18:29, 20:26, 23:6,
23:27, 29:28, 30:13b, 30:32, 34:31) are left out, as in the other languages. Verse ids missing in Brenton's Sirach stay
missing.

## Second pass: a sample, then every verse, then a final check

**1. Sample (4 fresh reviewers, R1-R4).** Drawn at random (seed 20261228): 19.4% of each part file, as runs of up to 8
verses, so every book is in it (`data/raw/deut-it/sample.json`).

| Reviewer | Sample | Verses |
|---|---|---|
| R1 | Tobit, Judith, Wisdom | 199 |
| R2 | Sirach 1-36 (the prologue was not drawn) | 187 |
| R3 | Sirach 37-51, Baruch with the Letter of Jeremiah, 1 Maccabees 1-5 | 183 |
| R4 | 1 Maccabees 6-16, 2 Maccabees; plus names across the five Maccabees files | 225 |

794 of 4,082 verses (19.5%): **22 translation errors (2.8%)**: 13 meaning, 4 person, 3 grammar, 1 omission, 1
addition, 0 numbers (a 23rd, Sirach 24:5, was reverted: see the table); plus 2 names in the sample (ὀχύρωμα as "fortezza", clashing with the citadel) and the same in 4
places outside it. That was well above the French and German (6 errors each, 0.8%), so:

**2. Every other verse (13 fresh reviewers, F-<part>, one per part file).** All 3,288 verses not in the sample, each
clause by clause against the Greek, with a checklist built from what the sample found. **93 changes**: 53 meaning, 18
addition, 10 person, 5 omission, 2 grammar, 0 numbers, 2 names (Judith "Esdrelon" made "Esdrelom"), 3 style ("caminabile",
"Re dei re", "ED ANTIOCO"). The commonest slip by far: a "because / therefore / so" (perciocchè,
laonde, perciò, così, adunque) where the Greek has a plain καί or δέ; then wrong mood (a future for an imperative or the
reverse, 1 Macc 2:51, 9:9, 10:16, 2 Macc 7:17, Sirach 45:21), wrong person or number (Tobit 2:10, 1 Macc 3:12, 13:18),
a genitive absolute or participle given the wrong subject (Wisdom 18:9, 2 Macc 4:34, 6:18), and two lost negations
(Judith 8:27, Sirach 37:28 "not everything" read as "nothing"). Judith had the most (14 in 273 verses), Sirach 13-36 the
fewest (5 in 519). One suggestion was declined: 1 Macc 7:5 keeps "sommo sacerdozio" (ἱερατεύειν; Alcimus seeks the high
priesthood, 7:21, as Brenton reads it). Judith 10:9 now follows the plural ἐλάλησαν on disk, as the French.

**3. Final check (a new reviewer who fixed nothing).** A fresh random sample of 200 verses from all 4,082 (seed 4082200,
`data/raw/deut-it/final-sample.json`: Sirach 66, 1 Maccabees 57, Wisdom 24, 2 Maccabees 16, Tobit 13, Judith 13, Baruch
11), every clause against the Greek: **0 errors**. (Zero in 200 bounds the remaining rate at about 1.5% with 95%
confidence; the full pass is what actually lowered it.)

After the review (coordinator, Dec 28): Sirach 24:5 back to "son camminata" (Diodati's own construction: 57 times
on disk with essere, never with avere; R2's change reverted), 2 Macc 12:18 a participle again for the added "perciocchè", Judith 13:8 "con la sua
forza" (no "tutta" in the Greek), Tobit 3:16 as above.

In all: 114 translation fixes (66 meaning, 14 person, 22 addition, 6 omission, 6 grammar), 9 name fixes and 4 style
fixes; 128 rows in the table below, one of them (Sirach 24:5) reverted, so 113 translation fixes stand (5 grammar).

**Numbers:** every verse with a myriad (28 in these books; `GAPFILL_MYRIADS=1 npx tsx scripts/check-gap-fill.ts` prints
them) was checked against the Greek: all right (e.g. Judith 2:5 and 2:15, 1 Macc 11:45 and 15:13 = centoventimila,
2 Macc 13:2 = centodiecimila, 15:27 = trentacinquemila); the reviewers also checked every other number in their samples.

**Left as they are (noted by the translators):** 1 Macc 6:43 "Eleazaro Savaran" follows the Greek here (Σαυαράν; 2:5 has
"Avaran"), as the French and German do; 1 Macc 10:82 "la falange" where the Greek on disk has φάραγγα (an evident slip,
as the French); Judith 16:11 "temettero" as the Greek has it (Brenton's English "cried aloud").

## Changes

| By | File | Verse | Old | New | Reason |
|---|---|---|---|---|---|
| R1 | tob | 6:12 | che altrimenti egli non sia reo di morte | altrimenti egli sarebbe reo di morte | meaning: Greek ἢ ὀφειλήσει θάνατον = "or else he will be liable to death"; "che altrimenti egli non sia reo" reads as a negation (he would NOT be guilty) |
| R1 | jdt | 5:4 | dell'occidente. | dell'occidente? | grammar: the question begun in 5:3 (τίς ... διὰ τί) ends here; the Italian closes it with a full stop |
| R1 | jdt | 5:11 | e li aggirò con astuzia | ed essi li aggirarono con astuzia | person: Greek κατεσοφίσαντο is plural (they, the Egyptians), as the following ἐταπείνωσαν / ἔθεντο ("li afflissero ... li ridussero") |
| R1 | jdt | 10:17 | e li accompagnarono con lei | e li diedero per compagnia a lei | meaning: Greek παρέζευξαν αὐτῇ = they joined (the hundred men) to her as escort; "li accompagnarono con lei" says they accompanied the men |
| R1 | jdt | 12:6 | che sia lasciato uscire la tua serva | che sia lasciata uscire la tua serva | grammar: agreement: "la tua serva" (τὴν δούλην σου) is feminine |
| R1 | jdt | 12:9 | finchè le si portava il suo cibo | finchè prendeva il suo cibo | meaning: Greek προσηνέγκατο (middle, subject Judith) = she took her food, not that it was brought to her |
| R1 | jdt | 12:13 | Non si rincresca ora questa bella giovane | Non rincresca ora a questa bella giovane | grammar: "rincrescere" is not reflexive with the person as subject; Greek μὴ ὀκνησάτω ἡ παιδίσκη |
| R1 | wis | 14:15 | misteri e sacrificii | misteri e cerimonie | meaning: Greek τελετάς = rites/initiations, not sacrifices |
| R1 | wis | 15:5 | la cui vista muove gli stolti a concupiscenza, onde desiderano | la cui vista torna in vituperio agli stolti, ed essi desiderano | meaning: the Greek on disk has εἰς ὄνειδος ἔρχεται (comes to reproach), not εἰς ὄρεξιν (desire, the other reading Brenton's English follows); ποθεῖ τε = "and (one) desires" |
| R1 | wis | 16:11 | acciocchè, cadendo in una profonda dimenticanza, non fossero distolti | acciocchè non cadessero in una profonda dimenticanza, e non fossero distolti | meaning: Greek ἵνα μὴ ... ἐμπεσόντες λήθην ... γένωνται: the negation covers the falling too ("lest, falling into deep forgetfulness, they..."); the Italian says they do fall |
| R1 | wis | 18:25 | e le temette | e le temettero | person: the Greek on disk has ἐφοβήθησαν (plural, "they feared"); the singular follows the other reading ἐφοβήθη |
| R2 | sir-2 | 24:5 | e son camminata | ed ho camminato | REVERTED (Diodati has essere + camminato 57 times on disk and avere never; the 1885 text takes essere here, so it is not an error). Was: grammar: Greek περιεπάτησα = I walked; "camminare" takes avere in Italian (Diodati Job 38:16 "hai tu passeggiato"), "son camminata" is not grammatical |
| R2 | sir-3 | 28:13 | Maledite il susurrone | Maledici il susurrone | person: Greek καταρᾶσθαι is an infinitive used as a command; in this section Sirach speaks to one hearer (28:6-8 Ricordati, Astienti, tu scemerai), so 2nd singular, not plural "Maledite" |
| R3 | sir-4 | 39:12 | perciocchè io son ripieno | ed io son ripieno | meaning: Greek καὶ ὡς διχομηνία ἐπληρώθην is joined by plain καί ("and I am filled like the full moon"); "perciocchè" adds a causal link the Greek does not have |
| R3 | sir-4 | 40:14 | verranno meno in perpetuo | verranno meno del tutto | meaning: Greek εἰς συντέλειαν ἐκλείψουσιν = will fail utterly / come to an end; "in perpetuo" (for ever) is a different sense |
| R3 | sir-4 | 41:16 | ed ogni cosa non è approvata | e non ogni cosa è approvata | meaning: Greek οὐ πάντα πᾶσιν ἐν πίστει εὐδοκιμεῖται = not everything is approved by all; "ogni cosa non è approvata" reads as "nothing is approved" |
| R3 | sir-4 | 51:28 | acquisterete | acquistate | meaning: Greek κτήσασθε is an imperative ("get much gold by her"), parallel to Μετάσχετε; the Italian turns it into a future promise |
| R3 | bar | 2:20 | profeti, dicendo: | profeti: | addition: Greek 2:20 ends with τῶν προφητῶν; there is no λέγων (2:21 opens directly with Οὕτως εἶπε Κύριος) |
| R3 | 1ma-1 | 2:41 | e non muoiamo tutti | e non morremo tutti | meaning: Greek καὶ οὐ μὴ ἀποθάνωμεν = emphatic future "and we shall not all die" (the result of fighting); "non muoiamo" reads as an exhortation ("let us not die") |
| R4 | 1ma-2 | 7:42 | ch'egli ha parlato male | ch'essi hanno parlato male | person: Greek on disk has plural ἐλάλησαν ("they spoke evil"); Italian made it singular (Brenton's English "he"); the following κρῖνον αὐτόν stays singular |
| R4 | 1ma-3 | 12:17 | intorno al rinnovamento della nostra fratellanza | intorno al rinnovamento, ed alla nostra fratellanza | omission: Greek has two nouns: περὶ τῆς ἀνανεώσεως καὶ τῆς ἀδελφότητος ἡμῶν; Italian merged them into one |
| R4 | 2ma-1 | 2:21 | valorosamente si portarono da prodi | con generoso zelo si portarono da prodi | meaning: φιλοτίμως = zealously, with ambition for honour, not "valiantly"; ἀνδραγαθήσασιν already gives "si portarono da prodi", so "valorosamente" doubles it and loses φιλοτίμως |
| R4 | 2ma-1 | 7:4 | riguardando gli altri fratelli e la madre | mentre gli altri fratelli e la madre riguardavano | meaning: genitive absolute τῶν λοιπῶν ἀδελφῶν καὶ τῆς μητρὸς συνορώντων = the brothers and mother looking on; the bare gerund reads as if the king were looking at them |
| R4 | 1ma-3 | 11:18 | nelle fortezze furono distrutti da quelli ch'erano nelle fortezze | ne' luoghi forti furono distrutti da quelli ch'erano ne' luoghi forti | name: ἐν τοῖς ὀχυρώμασιν: decided term ὀχύρωμα = "luogo forte" (1 Macc 1-5, and 1ma-2 8:10, 10:12, 10:37, 1ma-3 13:33, 14:42, 15:7); "fortezza" is reserved for ἄκρα in 1 Maccabees |
| R4 | 1ma-3 | 16:8 | fuggirono nella fortezza | fuggirono nel luogo forte | name: εἰς τὸ ὀχύρωμα; term ὀχύρωμα = "luogo forte" in 1 Maccabees; "la fortezza" there means the ἄκρα of Jerusalem |
| R4 | 1ma-2 | 6:62 | vide la fortezza del luogo | vide la fortificazione del luogo | name: OUTSIDE SAMPLE. τὸ ὀχύρωμα τοῦ τόπου (the fortification of Mount Sion), not the ἄκρα; "la fortezza" in 1 Macc is the term for ἄκρα, so it misleads here (or "il luogo forte") |
| R4 | 1ma-3 | 12:33 | alle fortezze vicine | a' luoghi forti vicini | name: OUTSIDE SAMPLE. τῶν πλησίων ὀχυρωμάτων; term ὀχύρωμα = "luogo forte" in 1 Maccabees |
| R4 | 1ma-3 | 12:34 | dare la fortezza a quelli | dare il luogo forte a quelli | name: OUTSIDE SAMPLE. τὸ ὀχύρωμα (of Joppe); term ὀχύρωμα = "luogo forte" in 1 Maccabees ("la guardassero" can stay: αὐτήν = Joppe) |
| R4 | 1ma-3 | 12:45 | con l'altre fortezze | con gli altri luoghi forti | name: OUTSIDE SAMPLE. τὰ λοιπὰ ὀχυρώματα; term ὀχύρωμα = "luogo forte" in 1 Maccabees |
| F-tob | tob | 2:10 | finchè egli andò in Elimaide | finchè io andai in Elimaide | person: Greek ἕως οὗ ἐπορεύθην is first person singular ("until I went into Elymais", as Brenton); the Italian makes Achiacharus the one who went |
| F-tob | tob | 5:16 | e Iddio vi dia buon viaggio | e siate prosperati nel viaggio | addition: Greek καὶ εὐοδωθείητε is a passive optative wish with no subject ("and may you prosper"); "Iddio" is not in the Greek here (God is named only later in the verse) |
| F-tob | tob | 11:13 | dalle canti | da' canti | grammar: "canto" (corner of the eye, κάνθων) is masculine: "da' canti", not "dalle canti" |
| F-jdt | jdt | 1:6 | e nella pianura Arioc, re degli Elimei; e molte genti si raunarono in battaglia contro a' figliuoli di Cheleul | ed Arioc, re degli Elimei, nella pianura; e molte genti si raunarono alla battaglia de' figliuoli di Cheleul | meaning: Greek καὶ πεδίῳ Εἰριὼχ ὁ βασιλεὺς Ἐλυμαίων: Arioch is a subject of συνήντησαν (he met him), not a name of the plain; εἰς παράταξιν υἱῶν Χελεούλ = to the battle array of the sons of Cheleoul, no 'against' (contro a') in the Greek |
| F-jdt | jdt | 1:14 | in vituperio. | in vituperio di essa. | omission: Greek εἰς ὄνειδος αὐτῆς: 'her' (the city's) shame, left out |
| F-jdt | jdt | 2:21 | si accamparono | si accampò | person: Greek ἐπεστρατοπέδευσεν is singular (he, Holofernes, encamped), as 2:22 ἔλαβε |
| F-jdt | jdt | 3:8 | perciocchè egli avea deliberato | ed egli avea deliberato | meaning: Greek has plain καὶ ἦν δεδογμένον αὐτῷ, not a causal conjunction |
| F-jdt | jdt | 3:9 | ad Esdrelon | ad Esdrelom | name: same plain as 1:8 and 7:3 (Esdrelom, the brief's form); keep one form for Ἐσδρηλών / Ἐσδρηλώμ |
| F-jdt | jdt | 4:6 | ad Esdrelon | ad Esdrelom | name: same plain as 1:8 and 7:3 (Esdrelom, the brief's form); keep one form for Ἐσδρηλών / Ἐσδρηλώμ |
| F-jdt | jdt | 5:23 | Perciocchè, dicevano, noi | Perciocchè noi | addition: 'dicevano' is not in the Greek (οὐ γὰρ φοβηθησόμεθα); the Greek itself passes from the reported speech of 5:22 into direct speech |
| F-jdt | jdt | 5:24 | Saliamo adunque | Noi saliremo adunque | meaning: Greek ἀναβησόμεθα is future indicative (we will go up), parallel to ἔσονται, not an exhortation |
| F-jdt | jdt | 8:21 | così sarà presa tutta la Giudea | così giacerà tutta la Giudea | meaning: Greek οὕτως καθήσεται πᾶσα ἡ Ἰουδαία = so all Judea shall sit (lie desolate); 'sarà presa' repeats ληφθῆναι and is not what the Greek says |
| F-jdt | jdt | 8:27 | come egli ha passati coloro per lo fuoco, per esaminare il cuor loro, così egli non ha fatta vendetta di noi | egli non ha passati noi per lo fuoco come coloro, per esaminare il cuor loro, e non ha fatta vendetta di noi | meaning: Greek ὅτι οὐ καθὼς ἐκείνους ἐπύρωσεν ..., καὶ ἡμᾶς οὐκ ἐξεδίκησεν: the first οὐ (he has NOT tried us by fire as he did them) was lost, and καί is 'and', not 'così' |
| F-jdt | jdt | 10:9 | come ella avea detto | come aveano detto | person: Greek on disk καθότι ἐλάλησαν is plural (as they had spoken); Brenton's English 'as she had spoken' follows another reading; coordinator may keep 'ella' if this is a decided slip |
| F-jdt | jdt | 11:9 | perciocchè gli uomini di Betulia | cioè, che gli uomini di Betulia | meaning: Greek ὅτι here gives the content of what was heard (that the men of Bethulia saved him), not a reason |
| F-jdt | jdt | 11:11 | perciocchè il peccato li ha sorpresi | e il peccato li ha sorpresi | meaning: Greek has plain καὶ κατελάβετο αὐτοὺς ἁμάρτημα, not a causal conjunction |
| F-jdt | jdt | 15:10 | e Iddio se ne è compiaciuto | e Iddio se ne compiaccia | meaning: Greek εὐδοκήσαι is optative (may God be pleased), a wish, parallel to εὐλογημένη γίνου |
| F-wis | wis | 5:22 | E dalla sua ira, come da una macchina da lanciar pietre, saranno gittate grandini piene; | E grandini piene d'ira saranno gittate come da una macchina da lanciar pietre; | meaning: Greek ἐκ πετροβόλου θυμοῦ πλήρεις ῥιφήσονται χάλαζαι: θυμοῦ goes with πλήρεις (hailstones full of wrath) cast as from a stone-thrower; the Italian makes the wrath the engine and leaves "piene" without its complement, and adds "sua" |
| F-wis | wis | 5:23 | ; così l'iniquità | ; e l'iniquità | addition: Greek plain καὶ ἐρημώσει ... ἀνομία; "così" adds a consequence the Greek does not state |
| F-wis | wis | 18:7 | Così fu aspettata | E fu aspettata | addition: Greek Προσεδέχθη δέ: plain connective, "Così" adds an inference |
| F-wis | wis | 18:9 | cantando già innanzi le lodi de' padri | mentre i padri cantavano già innanzi le lodi | meaning: Greek πατέρων ἤδη προαναμελπόντων αἴνους is a genitive absolute: the fathers were already singing the praises; the Italian makes the children sing praises of the fathers |
| F-wis | wis | 18:12 | Così tutti insieme | E tutti insieme | addition: Greek Ὁμοθυμαδὸν δὲ πάντες: plain δέ, "Così" adds an inference |
| F-wis | wis | 19:17 | Perciò furono | E furono | meaning: Greek Ἐπλήγησαν δὲ καί: plain δέ, not "therefore" |
| F-sir-1 | sir-1 | 5:3 | senza fallo ne farà la vendetta | senza fallo farà vendetta di te | omission: Greek ἐκδικῶν ἐκδικήσει σε = will surely punish/avenge on THEE; the object σε is lost and "ne" makes it vengeance for something else |
| F-sir-1 | sir-1 | 5:8 | esse non ti gioveranno nulla | tu non ne profitterai nulla | person: Greek οὐδὲν γὰρ ὠφελήσεις is 2nd sing. (thou shalt profit nothing); the Italian makes the riches the subject (3rd plural) |
| F-sir-1 | sir-1 | 6:6 | ma il tuo consigliere sia uno di mille | ma i tuoi consiglieri sieno uno di mille | person: Greek οἱ δὲ σύμβουλοί σου is plural (thy counsellors), with plural ἔστωσαν |
| F-sir-1 | sir-1 | 6:19 | ed aspetta i suoi buoni frutti | ed aspettane i buoni frutti | meaning: Greek ἀνάμενε is an imperative addressed to the reader (and wait for her good fruits); "ed aspetta" after "come colui che ara e semina" reads as part of the simile (as one who ploughs, sows and waits) |
| F-sir-1 | sir-1 | 8:9 | ; e da loro imparerai | ; perciocchè da loro imparerai | omission: Greek ὅτι παρʼ αὐτῶν μαθήσῃ = for/because from them thou shalt learn (same ὅτι as 8:8, rendered perciocchè there); the causal ὅτι is lost |
| F-sir-1 | sir-1 | 9:13 | i merli della città | i merli delle città | meaning: Greek ἐπὶ ἐπάλξεων πόλεων: cities is plural |
| F-sir-1 | sir-1 | 11:28 | ; perciocchè l'uomo sarà conosciuto | ; e l'uomo sarà conosciuto | addition: Greek has plain καί (καὶ ἐν τέκνοις αὐτοῦ γνωσθήσεται ἀνήρ), not a causal conjunction |
| F-sir-1 | sir-1 | 12:12 | e che alla fine tu non riconosca le mie parole, e non sii trafitto de' miei detti | e alla fine tu riconoscerai le mie parole, e sarai trafitto de' miei detti | meaning: Greek ἐπιγνώσῃ and κατανυγήσῃ are future indicatives (thou shalt at last acknowledge my words and be pricked by them), a new main clause, not more subjunctives under μήποτε; the Italian "che ... non riconosca ... non sii trafitto" reads as two negated purpose clauses |
| F-sir-2 | sir-2 | 20:13 | saranno sparse in vano | saranno sparse | addition: Greek χάριτες δὲ μωρῶν ἐκχυθήσονται = "shall be poured out"; "in vano" is not in the Greek |
| F-sir-2 | sir-2 | 23:14 | quando tu siedi | perciocchè tu siedi | meaning: Greek ἀναμέσον γὰρ μεγιστάνων συνεδρεύεις = "for thou sittest"; γάρ gives the reason, not a time clause |
| F-sir-3 | sir-3 | 25:2 | mi son grandemente sdegnato | mi son grandemente sdegnata | grammar: same speaker as 25:1, which is feminine in the Greek (ὡραΐσθην ... ἀνέστην ὡραία) and in the Italian (son fatta bella, mi son levata bella); keep the gender consistent |
| F-sir-3 | sir-3 | 26:12 | contro ad ogni saetta | contro alla saetta | addition: Greek ἔναντι βέλους = before/against an arrow; παντὸς belongs only to πασσάλου, not to βέλους |
| F-sir-3 | sir-3 | 32:20 | nel tempo dell'afflizione | nel tempo della sua afflizione | omission: Greek ἐν καιρῷ θλίψεως αὐτοῦ = in the time of his affliction; αὐτοῦ left out |
| F-sir-4 | sir-4 | 37:11 | intorno ad alcuna opera | intorno ad ogni opera | meaning: Greek περὶ παντὸς ἔργου = about every work; "alcuna" in a positive clause means "some" |
| F-sir-4 | sir-4 | 37:28 | Perciocchè ogni cosa non giova a tutti, ed ogni anima non si compiace | Perciocchè non ogni cosa giova a tutti, e non ogni anima si compiace | meaning: Greek οὐ πάντα πᾶσι συμφέρει, καὶ οὐ πᾶσα ψυχή = not everything suits everyone, not every soul; "ogni cosa non giova" reads as a total negation (nothing helps) |
| F-sir-4 | sir-4 | 45:21 | essi mangiano | essi mangeranno | meaning: Greek φάγονται is future (they shall eat), not present |
| F-sir-4 | sir-4 | 48:8 | per successori dopo te | per successori dopo lui | person: Greek προφήτας διαδόχους μετʼ αὐτόν = after him (third person), not after you |
| F-sir-4 | sir-4 | 49:10 | perciocchè egli consolò | ma egli consolò | meaning: Greek παρεκάλεσε δέ: plain δέ, not causal γάρ; "perciocchè" adds a reason the Greek does not give |
| F-bar | bar | 1:10 | comperate adunque | e comperate | meaning: Greek καὶ ἀγοράσατε: plain καί, no "therefore" (adunque added) |
| F-bar | bar | 1:20 | Laonde ci son | E ci son | meaning: Greek Καὶ ἐκολλήθη: plain καί, not "therefore" |
| F-bar | bar | 2:5 | Così sono stati | E sono stati | meaning: Greek Καὶ ἐγενήθησαν: plain καί, not "so" |
| F-bar | bar | 2:9 | Laonde il Signore ha vegliato | E il Signore ha vegliato | meaning: Greek Καὶ ἐγρηγόρησε: plain καί, not "therefore" |
| F-bar | bar | 2:24 | perciò tu hai | e tu hai | meaning: Greek καὶ ἔστησας: plain καί, not "therefore" |
| F-bar | bar | 3:4 | laonde ci son | e ci son | meaning: Greek καὶ ἐκολλήθη ἡμῖν τὰ κακά: plain καί, not "therefore" |
| F-bar | bar | 3:28 | laonde perirono | e perirono | meaning: Greek Καὶ ἀπώλοντο: plain καί, not "therefore" |
| F-bar | bar | 6:13 | Bisogna nettar loro la faccia | Si netta loro la faccia | meaning: Greek Ἐκμάσσονται τὸ πρόσωπον (middle/passive: their faces are wiped), no "it is necessary" |
| F-bar | bar | 6:24 | la ruggine, non risplenderà | la ruggine, essi non risplenderanno | person: Greek οὐ μὴ στίλψωσιν is plural (they, the idols, will not shine), not the gold |
| F-1ma-1 | 1ma-1 | 2:51 | e voi riceverete | e ricevete | meaning: δέξασθε is an aorist imperative (receive), not a future |
| F-1ma-1 | 1ma-1 | 3:8 | stornò l'ira d'Israele | stornò l'ira da Israele | meaning: ἀπέστρεψεν ὀργὴν ἀπὸ Ἰσραήλ = turned wrath away FROM Israel; d'Israele reads as Israel's own wrath |
| F-1ma-1 | 1ma-1 | 3:12 | E presero le loro spoglie | E prese le loro spoglie | person: ἔλαβε is singular (he took), not plural |
| F-1ma-1 | 1ma-1 | 3:22 | voi dunque non temiate | ma voi non temiate | meaning: ὑμεῖς δὲ: plain δέ, no therefore |
| F-1ma-1 | 1ma-1 | 3:30 | perciocchè egli avea avanzato | ed egli avea avanzato | meaning: καὶ ἐπερίσσευσεν: plain καί, not because |
| F-1ma-2 | 1ma-2 | 7:19 | che s'erano rifuggiti a lui | che s'erano partiti da lui | meaning: τῶν ἀπ' αὐτοῦ αὐτομολησάντων = who had deserted FROM him (Brenton: had forsaken him); 'rifuggiti a lui' says they fled TO him |
| F-1ma-2 | 1ma-2 | 9:9 | e poi ritorneremo co' nostri fratelli, e combatteremo contro a loro | e ritorniamo co' nostri fratelli, e combattiamo contro a loro | meaning: ἐπιστρέψωμεν ... πολεμήσωμεν are hortatory subjunctives like σώζωμεν (let us return, let us fight), not futures; 'poi' is not in the Greek |
| F-1ma-2 | 1ma-2 | 9:9 | ma ora noi siamo pochi | ma noi siamo pochi | addition: ἡμεῖς δὲ ὀλίγοι: no 'now' in this clause (τὸ νῦν belongs to σώζωμεν, already rendered 'ora') |
| F-1ma-2 | 1ma-2 | 9:22 | erano molto grandi | erano in grandissimo numero | meaning: πολλὰ γὰρ ἦν σφόδρα = they were very MANY (Brenton: very many), not very great |
| F-1ma-2 | 1ma-2 | 10:16 | Troveremmo noi | Troveremo noi | meaning: μὴ εὑρήσομεν = future indicative (shall we find), not conditional |
| F-1ma-2 | 1ma-2 | 10:16 | ora dunque facciamolo nostro amico | ora dunque noi lo faremo nostro amico | meaning: καὶ νῦν ποιήσομεν = future indicative (now we will make him), not an exhortation |
| F-1ma-2 | 1ma-2 | 10:33 | e tutti sieno franchi da' tributi, eziandio delle lor bestie | e tutti rimettano i tributi, eziandio delle lor bestie | meaning: πάντες ἀφιέτωσαν τοὺς φόρους = let all REMIT the tributes (active imperative; Brenton: let all my officers remit the tributes even of their cattle); the Italian made 'all' the exempted ones |
| F-1ma-2 | 1ma-2 | 10:53 | conciossiachè io mi sia affrontato con lui in battaglia, ed egli e il suo campo sieno stati rotti | ed io mi sono affrontato con lui in battaglia, ed egli e il suo campo sono stati rotti | meaning: Greek opens with plain καὶ συνῆψα, continuing the ἐπεί clause of 10:52; 'conciossiachè' adds a causal the Greek does not have |
| F-1ma-3 | 1ma-3 | 11:38 | laonde tutte le schiere | e tutte le schiere | addition: Greek has plain καὶ ἤχθραναν (and all the forces became hostile); "laonde" (therefore) adds a causal link |
| F-1ma-3 | 1ma-3 | 13:18 | Perciocchè egli non gli mandò | Perciocchè io non gli mandai | person: Greek ὅτι οὐκ ἀπέστειλα is 1st person singular (because I did not send him), not third person |
| F-1ma-3 | 1ma-3 | 13:37 | una ferma pace | una gran pace | meaning: Greek εἰρήνην μεγάλην = great peace, not firm peace |
| F-1ma-3 | 1ma-3 | 14:44 | E che a niuno del popolo, nè de' sacerdoti, fosse lecito | E non sarà lecito a niuno del popolo, nè de' sacerdoti, | meaning: Greek οὐκ ἐξέσται is future indicative, a direct decree (it shall not be lawful), matching 14:45 ἔνοχος ἔσται "sarà colpevole"; not a past subjunctive dependent clause |
| F-1ma-3 | 1ma-3 | 14:44 | ciò ch'egli direbbe | ciò ch'egli dirà | meaning: Greek τοῖς ὑπʼ αὐτοῦ ῥηθησομένοις is future (what shall be spoken by him), in line with the decree now in the future |
| F-1ma-3 | 1ma-3 | 14:46 | di concedere a Simone di fare secondo queste parole | di stabilire queste cose per Simone, e di fare secondo queste parole | meaning: Greek εὐδόκησε πᾶς ὁ λαὸς θέσθαι Σίμωνι, καὶ ποιῆσαι: the people consented to ordain this for Simon AND (themselves) to act on these words; the Italian merged the two infinitives and made Simon the doer |
| F-1ma-3 | 1ma-3 | 15:1 | ED ANTIOCO | ED Antioco | style: chapter-opening rule: only "Ed" itself goes in capitals ("ED una visione") |
| F-2ma-1 | 2ma-1 | 1:12 | contro alla città santa | nella città santa | meaning: Greek τοὺς παραταξαμένους ἐν τῇ ἁγίᾳ πόλει = those who fought IN the holy city (ἐν), not against it |
| F-2ma-1 | 2ma-1 | 2:30 | Perciocchè l'entrar addentro | L'entrar addentro | addition: Greek opens Τὸ μὲν ἐμβατεύειν (μέν, answered by τὸ δέ in 2:31); there is no γάρ, so no 'perciocchè' |
| F-2ma-1 | 2ma-1 | 4:34 | benchè colui fosse in sospetto | benchè egli fosse in sospetto | meaning: Greek καίπερ ἐν ὑποψίᾳ κείμενος is nominative, agreeing with Andronicus (the subject): HE was under suspicion; 'colui' shifts it to Onias |
| F-2ma-1 | 2ma-1 | 5:13 | Così si facevano | E si facevano | addition: Greek Ἐγίνοντο δὲ: plain δέ, no 'so/thus' |
| F-2ma-1 | 2ma-1 | 5:21 | caminabile | camminabile | style: Diodati spells camminare/cammino with mm throughout (no 'camin-' forms); Greek πορευτόν |
| F-2ma-1 | 2ma-1 | 6:13 | Perciocchè il non lasciar | E il non lasciar | addition: Greek Καὶ τὸ μὴ πολὺν χρόνον ἐᾶσθαι: plain καί, no γάρ |
| F-2ma-1 | 2ma-1 | 6:18 | era costretto, aprendogli per forza la bocca, a mangiar | era costretto ad aprir la bocca, e a mangiar | meaning: Greek ἀναχανὼν (aorist active participle, nominative, of Eleazar) ἠναγκάζετο φαγεῖν = he, opening his mouth, was compelled to eat; nobody else pries his mouth open |
| F-2ma-1 | 2ma-1 | 6:24 | Perciocchè, disse egli, non | Perciocchè non | addition: Greek Οὐ γὰρ τῆς ἡμετέρας ἡλικίας ἄξιόν ἐστιν has no verb of saying; 'disse egli' is added |
| F-2ma-1 | 2ma-1 | 7:14 | ma quant'è a te | perciocchè quant'è a te | meaning: Greek σοὶ μὲν γὰρ ἀνάστασις: γάρ (for), not an adversative 'but' |
| F-2ma-1 | 2ma-1 | 7:17 | e vedrai la sua gran potenza | e riguarda la sua gran potenza | meaning: Greek καρτέρει, καὶ θεώρει: both imperatives (abide, and behold); 'vedrai' makes the second a future |
| F-2ma-1 | 2ma-1 | 7:26 | ella prese a persuadere il figliuolo | ella promise di persuadere il figliuolo | meaning: Greek ἐπεδέξατο πείσειν (future infinitive) = she undertook/promised to persuade her son; 'prese a persuadere' says she began doing it (and in 7:27 she in fact urges the opposite) |
| F-2ma-2 | 2ma-2 | 8:9 | primi amici del re | primi amici | addition: Greek τῶν πρώτων φίλων, 'one of the chief friends'; 'del re' is not in the Greek |
| F-2ma-2 | 2ma-2 | 8:30 | e s'impadronirono di alte fortezze | e s'impadronirono molto bene di alte fortezze | omission: Greek ὀχυρωμάτων ὑψηλῶν εὖ μάλα ἐγκρατεῖς ἐγένοντο: εὖ μάλα ('very well') was left out |
| F-2ma-2 | 2ma-2 | 8:33 | e così ricevettero | e questi ricevettero | addition: Greek οἵ τινες ... ἐκομίσαντο, a plain relative ('who received'); 'così' (so/thus) is added |
| F-2ma-2 | 2ma-2 | 9:4 | Laonde, levatosi in ira | E levatosi in ira | meaning: Greek Ἐπαρθεὶς δὲ: plain δέ, not 'therefore'; the 'perciò' later in the verse is the real διό |
| F-2ma-2 | 2ma-2 | 9:5 | invisibile; perciocchè, appena | invisibile; ed appena | meaning: Greek ἄρτι δὲ αὐτοῦ καταλήξαντος: plain δέ, not 'because' |
| F-2ma-2 | 2ma-2 | 11:14 | mandò loro a persuaderli di far pace | mandò loro, e li persuase di far pace | meaning: Greek προσαποστείλας ἔπεισε: aorist indicative 'he sent and persuaded them', not a purpose clause |
| F-2ma-2 | 2ma-2 | 12:11 | di dargli del bestiame, e di giovargli eziandio | di dar del bestiame, e di giovar loro eziandio | person: Greek ὠφελήσειν αὐτούς = help THEM (plural, Judas' men); δώσειν has no dative 'to him' |
| F-2ma-2 | 2ma-2 | 12:13 | Egli assalì eziandio una città forte, nella quale si entrava per ponti, | Egli prese eziandio a far ponte verso una città forte, | meaning: Greek Ἐπέβαλε ... ἐπί τινα πόλιν γεφυροῦν: he set about bridging (making a way) to a city; it does not describe the city as entered by bridges (Brenton: 'went about to make a bridge unto') |
| F-2ma-2 | 2ma-2 | 13:4 | Re dei re | Re de' re | style: Diodati register: contracted 'de'' before a consonant in the plural |
| F-2ma-2 | 2ma-2 | 14:1 | entrato con la sua armata per lo porto | entrato per lo porto | addition: Greek μετὰ πλήθους ἰσχυροῦ καὶ στόλου: στόλος appears once and is already 'con navi'; 'con la sua armata' doubles it |
| F-2ma-2 | 2ma-2 | 14:4 | che pareano essere del tempio | che si usavano nel tempio | meaning: Greek τῶν νομιζομένων θαλλῶν τοῦ ἱεροῦ: the customary (accustomed) boughs of the temple, not 'which seemed to be' |
| F-2ma-2 | 2ma-2 | 14:9 | Tu adunque, o re | Or tu, o re | addition: Greek Ἕκαστα δὲ ... σὺ βασιλεῦ: plain δέ, no 'therefore' (οὖν) |
| coord | sir-4 | 45:23 | figliuolo d'Eleazar | figliuolo d'Eleazaro | name: Diodati's form for Aaron's son (Num 25:7 "Finees, figliuolo d'Eleazaro"), as everywhere else in these books |
| coord | 1ma-1 | 1:1 | ED AVVENNE | ED avvenne | style: only "ED" goes in capitals at a chapter opening, as Diodati (Acts 16:9 "ED una visione"); as F-1ma-3 did in 15:1 |
| coord | 2ma-2 | 12:18 | in que' luoghi; perciocchè egli se n'era partito | in que' luoghi, essendosene egli partito | addition: the Greek has participles (ἐκλελυκότα, καταλελοιπότα), no γάρ; "perciocchè" added a reason |
| coord | jdt | 13:8 | di tutta la sua forza | con la sua forza | addition: ἐν τῇ ἰσχύϊ αὐτῆς, "with her strength"; no "all" |
| coord | tob | 3:16 | della gloria del grande Iddio | della gloria del Grande | addition: the Greek has only τοῦ μεγάλου, "of the Great One" (Ῥαφαήλ is pushed into 3:17); "Iddio" was added; as the German and French |
| coord | sir-2 | 24:5 | ed ho camminato | e son camminata | revert of R2's change: Diodati's own construction (e.g. "son camminati"), as Baruch 4:13 here |

## Dec 29: cross-family and slant checks

Run with `npx tsx scripts/translate/run.mts diodati-ai-deut` (docs/ai-translation-standard.md). This version had
already been read in full (above), so this pass added the two checks the standard asks for that had not been run.

- **Cross-family check.** A random **1,200** of the 4,082 verses translated back into English by a local model of a
  different family (translategemma:12b, Google's Gemma; not Claude) without seeing the Greek, and compared by script
  with Brenton's English. 111 flagged, each ruled by a Claude reviewer: 110 false alarms, **1 fixed**: Sirach 34:2
  "toglierà il sonnecchiare" (ἀπαιτήσει: care takes slumber away, not "requires" it; the same slip was in the French,
  German and Russian and is fixed in all). The second half of that verse is a knot in the Greek on disk (ὕπνος in the
  nominative); it is left as it was, with the sense of Brenton's English.
- **Slant check.** The 260 verses with the most doctrine-sensitive words, read by one fresh reviewer, ruled by a second
  (Opus): 2 findings, **1 applied**: Judith 5:8 "si dipartirono" (in Diodati's Italian "si sviarono" means going
  astray, a judgment Achior does not make). Kept: Wisdom 2:13 "servitore" for παῖς (it can mean servant; the claim
  to be God's son is spelled out at 2:16 and 2:18), a close call.
- **Found by the other languages' checks.** 1 Maccabees 10:82 now has a chapter note (the Greek on disk has φάραγγα,
  "ravine", an evident slip for φάλαγγα, "phalanx", which this version's "falange" follows).

<!-- translate:bar diodati-ai-deut -->
### Second pass (Dec 29): the frozen pass bar

Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran (this pass: the cross-family and slant checks only, on a text already read in full): every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted; if the confirmed errors exceed 1% of the verses, the text gets another full verse-by-verse pass. The bar is not moved after results are seen.
<!-- /translate:bar diodati-ai-deut -->

Brief status since renamed "kept privately (not in the repository)": the brief is git-ignored.

<!-- translate:report diodati-ai-deut -->
### Second pass (Dec 29): results (written by scripts/translate/run.mts)

```json
{
 "version": "diodati-ai-deut",
 "updated": "2026-12-29",
 "brief": "kept",
 "verses": 4082,
 "bar": "Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran (this pass: the cross-family and slant checks only, on a text already read in full): every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted; if the confirmed errors exceed 1% of the verses, the text gets another full verse-by-verse pass. The bar is not moved after results are seen.",
 "priorChecked": 0,
 "xfam": {
  "model": "translategemma:12b",
  "mode": "bt",
  "verses": 1200,
  "flags": 111,
  "falseAlarms": 110,
  "fixes": {
   "meaning": 1
  },
  "status": "done"
 },
 "slant": {
  "verses": 260,
  "findings": 2,
  "fixes": {
   "slant": 1
  }
 },
 "rounds": []
}
```

| Stage | Verse | Kind | Old | New | Reason |
|---|---|---|---|---|---|
| slant | jdt 5:8 | slant | si sviarono dalla via | si dipartirono dalla via | Greek ἐξέβησαν ἐξ ὁδοῦ = went out of / left the way of their ancestors; "sviarsi" means went astray, judging the turn to the God of heaven as a fault |
| xfam | sir-3 34:2 | meaning | richiederà il sonnecchiare | toglierà il sonnecchiare | ἀπαιτήσει νυσταγμόν is demands back/takes away slumber (not "requires"); in ἀῤῥώστημα βαρὺ ἐκνήψει ὕπνος the nominative ὕπνος is the subject: sleep sobers one from a grave illness, not the illness breaking sleep |
<!-- /translate:report diodati-ai-deut -->
