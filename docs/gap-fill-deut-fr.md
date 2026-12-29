# Fill the gaps (row AX): the Deuterocanon in French, Segond 1910 style (Dec 2026)

Version `lsg1910-ai-deut`, "AI translation into French of the Deuterocanon, from the Greek Septuagint, in the style of
the Louis Segond 1910" ("Traduction IA des deutérocanoniques, d'après la Septante grecque, dans le style de la Segond
1910"): Tobit, Judith, Wisdom, Sirach, Baruch (chapter 6 = the Letter of Jeremiah) and 1-2 Maccabees, 4,082 verses,
translated by Claude from the same Greek as the Spanish (`data/texts/bible/greek`, Brenton's Septuagint; the Letter of
Jeremiah from the same edition's EPJ in `data/raw/grcbrent_vpl.zip`), one line per Greek verse with the Greek's verse
ids. 13 workers, brief in `data/raw/deut-fr/BRIEF.txt` (git-ignored). Source of truth:
`data/ai-translations/deut-fr/*.txt` → `scripts/import-gap-fill.ts`; check: `scripts/check-gap-fill.ts`. Shown exactly as
the Spanish one: only in the Segond 1910 column, only for these books, only after "Show our AI translation into French",
always under "Not part of the Louis Segond 1910"; not in the version picker or search's version list; downloaded with the
Segond for offline reading.

## Conventions (from the Segond 1910 on disk)

- **Divine name:** κύριος = "le Seigneur" (κύριε = "Seigneur"), never "l’Éternel". Segond's "l’Éternel" renders the
  Hebrew name; for the Greek κύριος its own New Testament has "le Seigneur" (on disk: 87 times in Luke, 115 in Acts, 0
  "Éternel"). κύριος of a man = "seigneur" / "mon seigneur" in lower case (Holofernes, the king). ὁ αἰώνιος in Baruch
  4-5 = "celui qui est éternel" (7 verses), so it is not read as Segond's name for God. ὕψιστος = "le Très-Haut",
  παντοκράτωρ = "le Tout-Puissant", δεσπότης = "Maître" / "Souverain".
- **Typography:** Segond's curly apostrophe ’, a colon with no space before it and a capital for direct speech, no
  quotation marks; normal sentence case at chapter openings (Segond has no capitals there); poetry (Wisdom, Sirach,
  Baruch 3:9-5:9) with a capital at the start of each half-line, as Segond prints Proverbs; "A"/"O" unaccented as
  capitals.
- **Terms:** Israel's priests "sacrificateurs", the high priest "souverain sacrificateur", the office "le souverain
  sacerdoce" / "la charge de souverain sacrificateur" (Segond never writes "grand prêtre"); pagan priests "prêtres";
  ἄκρα = "la citadelle"; ᾅδης = "le séjour des morts"; τὰ ἔθνη = "les nations" / "les païens".
- **Names:** Segond's form wherever Segond has the name (Nebucadnetsar, Jérusalem, Askalon, Asdod, Joppé, Guézer,
  Beth-Tsur, Kisleu, Sanchérib, Ésaïe, Josué, Baruc fils de Nérija), otherwise the traditional French form (Tobit /
  Tobie, Holopherne, Béthulie, Achiacar, Judas Maccabée, Bacchidès, Alcime; Lacédémoniens where the Greek says
  Λακεδαιμόνιοι, Spartiates where it says Σπαρτιᾶται). Greek gods by their Latin names, as in Segond's Acts 14 (Jupiter,
  Bacchus).

## Second pass on a sample (4 fresh reviewers, every verse against the Greek)

| Reviewer | Sample | Verses |
|---|---|---|
| F1 | Tobit 2, 7, 11; Judith 2, 7, 12; Wisdom 3, 10, 18 (and 2:7) | 197 |
| F2 | Sirach 1 (with the Prologue), 9, 24, 33, 38, 45; Baruch 1, 6:31-73; Sirach terms across its four files | 222 |
| F3 | 1 Maccabees 2, 6, 11; names and terms across all the Maccabees files | 207 |
| F4 | 1 Maccabees 15; 2 Maccabees 3, 10, 14 | 165 |

791 of 4,082 verses (19.4%). **Translation errors in the sample: 6 (0.8%)**: 3 meaning (Wisdom 10:5, Tobit 11:6 an
ambiguous "son père", Sirach 9:17), 2 additions (Sirach 38:8 "du Seigneur", 2 Macc 14:21 "Nicanor"), 1 grammar (Sirach
33:10); **0 numbers, 0 omissions, 0 tense or person**. The other changes are consistency between workers: names
(Guézer, Beth-Tsur, Assidéens, Askalon, Élymaïs, Bacchus) and Segond's priestly terms (then applied in every book). All
four reviewers judged the French a convincing Segond 1910 register. Sirach 25-36 was first written as prose; its
half-lines were then given Segond's capitals like the rest of Sirach (case only, 386 letters, checked by script).

**Numbers:** every verse with a myriad (μυριάς, μύριοι: 28 in these books; `GAPFILL_MYRIADS=1 npx tsx
scripts/check-gap-fill.ts` prints them) was checked against the Greek, as for the Spanish: all right. Judith 2:5 has
120,000 horsemen as the Greek says (μυριάδων δεκαδύο; Brenton's English has 12,000), with the same chapter note as the
Spanish; 2:15 has 120,000 men and 12,000 mounted archers.

**Decisions after the review (Dec 3; policy: translate what the Greek on disk says, other readings go in notes), the
same in all three languages:** Wisdom 2:7 is "la fleur de l’air" (ἄνθος ἀέρος), with a chapter note that many
translations read "spring" (ἔαρος); 2 Macc 10:32 is transliterated "Gazara", with a note "often identified with Gezer;
some suggest Jazer" (the Gazara of 1 Maccabees stays Segond's "Guézer"); where the Greek on disk has an evident slip
the translation keeps the sense and a chapter note says what the Greek has: Wisdom 18:1 (οὖν for οὐ), Sirach 43:23
("Ἰησοῦς" for νήσους), 48:17 ("Gog" for water), 50:3 (ἠλαττώθη, "was made less"), 51:19 (ἐν ποιήσει λιμοῦ); place names
take Segond's own form where Segond has the place (Beth-Tsur). The section titles inside some Greek Sirach verses (e.g.
"ΠΕΡΙ ΤΕΚΝΩΝ" in 29:28) are left out, as in the Spanish.

## Changes

| By | File | Verse | Old | New | Reason |
|---|---|---|---|---|---|
| F1 | tob | 2:10 | en Élymaïde | en Élymaïs | name: Greek Ἐλυμαΐδα (acc. of Ἐλυμαΐς); 1ma-2 (6:1) writes Élymaïs, keep one form |
| F1 | tob | 11:6 | et dit à son père: | et dit au père de Tobie: | meaning: Greek εἶπε τῷ πατρὶ αὐτοῦ = to HIS (the son's) father, i.e. Tobit; with Anne as subject, French à son père reads as her own father |
| F1 | jdt | 2:28 | d’Ascalon | d’Askalon | name: Greek Ἀσκάλωνι; Segond 1910 writes Askalon (13x) and 1ma-2/1ma-3 use Askalon |
| F1 | wis | 10:5 | reconnut le juste | trouva le juste | meaning: Greek εὗρε τὸν δίκαιον = found (not recognized) the righteous |
| F2 | sir-1 | 9:17 | L’ouvrage est loué par la main des artisans | L’ouvrage est loué à cause de la main des artisans | meaning: Ἐν χειρὶ τεχνιτῶν ἔργον ἐπαινεθήσεται = the work is praised for (because of) the craftsman's hand; 'loué par' makes the artisans the ones who praise |
| F2 | sir-3 | 33:10 | Il n’y a personne que nous! | Il n’y a personne d’autre que nous! | spelling/grammar: οὐκ ἔστι πλὴν ἡμῶν; 'personne que nous' is not correct French |
| F2 | sir-4 | 38:8 | Et les œuvres du Seigneur n’ont point de fin | Et ses œuvres n’ont point de fin | addition: καὶ οὐ μὴ συντελέσῃ ἔργα αὐτοῦ = 'his works' (ambiguous in the Greek); 'du Seigneur' is an added interpretation |
| F3 | 1ma-3 | 13:53 | Gazara | Guézer | name consistency: Γάζαρα (Gezer) = Segond’s Guézer, as in 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| F3 | 1ma-3 | 14:7 | Gazara | Guézer | name consistency: Γάζαρα (Gezer) = Segond’s Guézer, as in 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| F3 | 1ma-3 | 14:34 | Gazara | Guézer | name consistency: Γάζαρα (Gezer) = Segond’s Guézer, as in 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| F3 | 1ma-3 | 15:28 | Gazara | Guézer | name consistency: Γάζαρα (Gezer) = Segond’s Guézer, as in 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| F3 | 1ma-3 | 15:35 | Gazara | Guézer | name consistency: Γάζαρα (Gezer) = Segond’s Guézer, as in 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| F3 | 1ma-3 | 16:1 | Gazara | Guézer | name consistency: Γάζαρα (Gezer) = Segond’s Guézer, as in 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| F3 | 1ma-3 | 16:19 | Gazara | Guézer | name consistency: Γάζαρα (Gezer) = Segond’s Guézer, as in 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| F3 | 1ma-3 | 16:21 | Gazara | Guézer | name consistency: Γάζαρα (Gezer) = Segond’s Guézer, as in 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| F3 | 2ma-2 | 10:32 | Gazara | Guézer | name consistency: Γάζαρα (Gezer) = Segond’s Guézer, as in 1ma-1 4:15 and 1ma-2 7:45, 9:52 |
| F3 | 1ma-1 | 4:29 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 1ma-1 | 4:61 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 1ma-2 | 6:7 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 1ma-2 | 6:26 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 1ma-2 | 6:31 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 1ma-2 | 6:49 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 1ma-2 | 6:50 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 1ma-2 | 9:52 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 1ma-2 | 10:14 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 1ma-3 | 11:65 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 1ma-3 | 14:7 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 1ma-3 | 14:33 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 2ma-2 | 11:5 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 2ma-2 | 13:19 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 2ma-2 | 13:22 | Bethsur | Beth-Tsur | name consistency: Βαιθσούρα = Segond’s Beth-Tsur (Jos 15:58, Né 3:16); one Segond form in all parts |
| F3 | 1ma-2 | 7:13 | Asidéens | Assidéens | name consistency: Ἀσιδαῖοι, Assidéens as in 2ma-2 14:6 |
| F3 | 1ma-2 | 10:20 | grand prêtre de ta nation | souverain sacrificateur de ta nation | key term consistency: ἀρχιερεύς / ἱερεὺς μέγας = souverain sacrificateur (Segond’s term; Segond never writes grand prêtre), as 1ma-3 and 2ma elsewhere |
| F3 | 1ma-2 | 10:32 | au grand prêtre | au souverain sacrificateur | key term consistency: ἀρχιερεύς / ἱερεὺς μέγας = souverain sacrificateur (Segond’s term; Segond never writes grand prêtre), as 1ma-3 and 2ma elsewhere |
| F3 | 1ma-2 | 10:38 | du grand prêtre | du souverain sacrificateur | key term consistency: ἀρχιερεύς / ἱερεὺς μέγας = souverain sacrificateur (Segond’s term; Segond never writes grand prêtre), as 1ma-3 and 2ma elsewhere |
| F3 | 1ma-2 | 10:70 | le grand prêtre: | le souverain sacrificateur: | key term consistency: ἀρχιερεύς / ἱερεὺς μέγας = souverain sacrificateur (Segond’s term; Segond never writes grand prêtre), as 1ma-3 and 2ma elsewhere |
| F3 | 1ma-3 | 12:20 | Onias, grand prêtre | Onias, souverain sacrificateur | key term consistency: ἀρχιερεύς / ἱερεὺς μέγας = souverain sacrificateur (Segond’s term; Segond never writes grand prêtre), as 1ma-3 and 2ma elsewhere |
| F3 | 1ma-3 | 14:20 | Simon, grand prêtre | Simon, souverain sacrificateur | key term consistency: ἀρχιερεύς / ἱερεὺς μέγας = souverain sacrificateur (Segond’s term; Segond never writes grand prêtre), as 1ma-3 and 2ma elsewhere |
| F3 | 1ma-3 | 15:2 | Simon, grand prêtre | Simon, souverain sacrificateur | key term consistency: ἀρχιερεύς / ἱερεὺς μέγας = souverain sacrificateur (Segond’s term; Segond never writes grand prêtre), as 1ma-3 and 2ma elsewhere |
| F3 | 1ma-3 | 11:27 | dans la souveraine sacrificature | dans le souverain sacerdoce | key term consistency: ἀρχιερωσύνη = le souverain sacerdoce (as 1ma-2 7:21; sacerdoce is Segond’s word, sacrificature is not in Segond) |
| F3 | 1ma-3 | 11:57 | dans la souveraine sacrificature | dans le souverain sacerdoce | key term consistency: ἀρχιερωσύνη = le souverain sacerdoce (as 1ma-2 7:21; sacerdoce is Segond’s word, sacrificature is not in Segond) |
| F3 | 1ma-3 | 14:38 | dans la souveraine sacrificature | dans le souverain sacerdoce | key term consistency: ἀρχιερωσύνη = le souverain sacerdoce (as 1ma-2 7:21; sacerdoce is Segond’s word, sacrificature is not in Segond) |
| F3 | 1ma-3 | 14:47 | exercer la souveraine sacrificature | exercer le souverain sacerdoce | key term consistency: ἀρχιερωσύνη = le souverain sacerdoce (as 1ma-2 7:21; sacerdoce is Segond’s word, sacrificature is not in Segond) |
| F3 | 1ma-3 | 16:24 | de sa souveraine sacrificature | de son souverain sacerdoce | key term consistency: ἀρχιερωσύνη = le souverain sacerdoce (as 1ma-2 7:21; sacerdoce is Segond’s word, sacrificature is not in Segond) |
| F4 | 2ma-2 | 14:21 | Nicanor s’avança | le jour arriva | Greek καὶ προῆλθε has no subject and no name: Nicanor is added; Brenton and KJV read it as the appointed day coming ("and when the day came, and stools were set for either of them") |
| F4 | 2ma-2 | 14:33 | à Dionysos | à Bacchus | Greek τῷ Διονύσῳ: same god, same Greek form as 2 Macc 6:7 (τῷ Διονύσῳ), which 2ma-1 renders "Bacchus" twice; one name for the book |
| coord | 1ma-2 | 7:14 | Un homme qui est prêtre, de la race | Un homme qui est sacrificateur, de la race | term: ἱερεύς of Israel; Segond calls Israel's priests "sacrificateurs" (prêtres only for pagan priests), as the rest of 1-2 Maccabees |
| coord | 1ma-2 | 7:33 | quelques-uns des prêtres sortirent | quelques-uns des sacrificateurs sortirent | term: ἱερεῖς of the temple; Segond's "sacrificateurs" |
| coord | 1ma-2 | 7:36 | Les prêtres entrèrent | Les sacrificateurs entrèrent | term: ἱερεῖς of the temple; Segond's "sacrificateurs" |
| coord | bar | 1:7 | fils de Schallum, le prêtre, aux prêtres, et | fils de Schallum, le sacrificateur, aux sacrificateurs, et | term: τὸν ἱερέα καὶ πρὸς τοὺς ἱερεῖς; Segond's "sacrificateur(s)" for Israel's priests |
| coord | bar | 1:16 | à nos prêtres, à nos prophètes | à nos sacrificateurs, à nos prophètes | term: τοῖς ἱερεῦσιν ἡμῶν; Segond's word (cf. Dan 9:6 "nos chefs, nos pères") |
| coord | sir-1 | 7:29 | Et révère ses prêtres. | Et révère ses sacrificateurs. | term: τοὺς ἱερεῖς αὐτοῦ; Segond's "sacrificateurs" |
| coord | sir-1 | 7:31 | Crains le Seigneur, et honore le prêtre; | Crains le Seigneur, et honore le sacrificateur; | term: ἱερέα; Segond's "sacrificateur" |
| coord | jdt | 4:6 | Joakim, le grand prêtre, qui | Joakim, le souverain sacrificateur, qui | term: ὁ ἱερεὺς ὁ μέγας; Segond's "souverain sacrificateur" (Hag 1:1 for the same Greek), as in 1-2 Maccabees |
| coord | jdt | 4:8 | Joakim, le grand prêtre, et | Joakim, le souverain sacrificateur, et | term: as 4:6 |
| coord | jdt | 4:14 | Joakim, le grand prêtre, et tous ceux qui se tenaient devant le Seigneur, les prêtres et | Joakim, le souverain sacrificateur, et tous ceux qui se tenaient devant le Seigneur, les sacrificateurs et | term: as 4:6; οἱ ἱερεῖς = "les sacrificateurs" |
| coord | jdt | 11:13 | réservées pour les prêtres qui | réservées pour les sacrificateurs qui | term: τοῖς ἱερεῦσι; Segond's "sacrificateurs" |
| coord | jdt | 15:8 | Joakim, le grand prêtre, et | Joakim, le souverain sacrificateur, et | term: as 4:6 |
| coord | sir-4 | 50:1 | Simon, fils d’Onias, le grand prêtre, | Simon, fils d’Onias, le souverain sacrificateur, | term: ἱερεὺς ὁ μέγας; Segond's "souverain sacrificateur" |
| coord | sir-4 | 50:12 | des mains des prêtres, | des mains des sacrificateurs, | term: ἐκ χειρῶν ἱερέων; Segond's "sacrificateurs" |

## Second pass, Dec 29: every remaining verse, planted errors, a non-Claude check, a slant check, a final sample

Run with `npx tsx scripts/translate/run.mts lsg1910-ai-deut` (the ai-translation-standard skill, "How to run it"); the
pass bar was frozen in this record (below) before any check ran.

- **Full check.** Every verse outside the first sample, **3,291**, read against the Greek by 10 fresh Claude reviewers
  (Sonnet).
- **Planted errors.** 40 hidden first (12 negations, 8 numbers, 8 names, 8 left-out clauses, 4 persons), answer key
  outside the repo: **40 of 40 caught**. Planted errors are easier than real ones.
- **Rulings and fixes.** 67 real proposals; a second reviewer (Opus) applied 55 and kept 12 (fair renderings, rows
  that touched plants). One more by the coordinator from a ruler's note (Sirach 49:10: "Mais il consola Jacob, Et il
  les délivra": the Greek on disk has a singular subject and δέ). **56 fixes** in all: 22 addition (mostly a "car /
  donc / ainsi" for a plain καί or δέ, the commonest French slip), 19 meaning, 6 omission (e.g. Judith 10:8, the
  repeated "God" dropped), 5 person, 4 grammar. 1 Maccabees 12:37 now follows the Greek on disk ("il s'approcha de la
  muraille du torrent"). Sirach 51:20 keeps the sense "avec elle" with a new chapter note (the Greek has μετʼ αὐτῶν).
  Every change is in the table below.
- **Slant check.** 260 disputed or doctrine-sensitive verses: 8 findings, **6 applied**, plus one the coordinator
  matched to them: Sirach 42:2 "pour justifier l'impie" (δικαιῶσαι, as 10:29 and the other languages), Sirach 16:22
  "les œuvres de justice" (the Greek has no "his"), and "tout-puissant" in lower case where it describes God or the
  Lord rather than standing as a title, as Segond 1910 writes it (50:17, 2 Maccabees 3:22, 3:30, 7:35; 42:17 by the
  coordinator). Kept: Judith 11:11 "car" (a reading of καί, not a misstatement) and Sirach 51:10 "mon Seigneur" with a
  capital (the Greek on disk capitalises it, as the other versions read it).
- **Cross-family check.** Every verse, **4,082**, translated back into English by a local model of a different family
  (translategemma:12b, Google's Gemma; not Claude) without seeing the Greek, and compared by script with Brenton's
  English (a meaning-similarity score, the count of negatives, the numbers). 375 verses flagged, each ruled by a
  Claude reviewer: 370 false alarms, **5 fixed**: three dropped "Car" for γάρ (Judith 9:7, Wisdom 6:15, 11:14), an
  added "Ainsi" (Tobit 14:1), and Sirach 34:2, where "réclame l'assoupissement, Mais" read as worry calling for
  sleep (now "ravit l'assoupissement, Et": care robs sleep). The ruler also noticed that the Greek on disk has
  φάραγξ, "ravine", at 1 Maccabees 6:38 and 10:82, where φάλαγξ, "phalanx", is expected. At 10:82 all five languages
  follow the sense "phalanx", and each now has a chapter note saying so; at 6:38 only this French version reads
  "phalanges" (the others render "ravines" as the Greek on disk has it), so the note there is the French version's
  alone. The German cross-family check later found Sirach 10:9 in the third person where the Greek on disk has the
  first (ἔῤῥιψα, "I cast out"), as the Spanish, Italian and Russian render it; the French had the same slip and now
  reads "j'ai rejeté".
- **Final sample.** A new reviewer read a random **200**: 5 findings, ruled 3 fixes (1 Maccabees 7:19 "déserté d'auprès
  de lui": a meaning error; Sirach 11:31 a dropped "Car"; 2 Maccabees 7:5 "le roi ordonna"). Counted by the pipeline's
  rule (meaning, person, number, name, omission, addition): **2**, within the frozen bar of 2.

<!-- translate:bar lsg1910-ai-deut -->
### Second pass (Dec 29): the frozen pass bar

Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran: (1) the full-check reviewers catch at least 90% of ~40 planted errors (if fewer, the batches with a missed plant are read again by new reviewers); (2) a fresh reviewer's random sample of 200 verses finds at most 2 meaning errors (1%) (if more, another full pass); (3) every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted. The bar is not moved after results are seen.
<!-- /translate:bar lsg1910-ai-deut -->

<!-- translate:report lsg1910-ai-deut -->
### Second pass (Dec 29): results (written by scripts/translate/run.mts)

```json
{
 "version": "lsg1910-ai-deut",
 "updated": "2026-12-29",
 "brief": "not kept",
 "verses": 4082,
 "bar": "Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran: (1) the full-check reviewers catch at least 90% of ~40 planted errors (if fewer, the batches with a missed plant are read again by new reviewers); (2) a fresh reviewer's random sample of 200 verses finds at most 2 meaning errors (1%) (if more, another full pass); (3) every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted. The bar is not moved after results are seen.",
 "priorChecked": 791,
 "fullCheck": {
  "verses": 3291,
  "batches": 10,
  "plants": 40,
  "caught": 40,
  "caughtByKind": {
   "omission": "8/8",
   "name": "8/8",
   "negation": "12/12",
   "person": "4/4",
   "number": "8/8"
  },
  "fixes": {
   "addition": 22,
   "omission": 6,
   "grammar": 4,
   "meaning": 19,
   "person": 5
  }
 },
 "xfam": {
  "model": "translategemma:12b",
  "mode": "bt",
  "verses": 4082,
  "flags": 375,
  "falseAlarms": 370,
  "fixes": {
   "addition": 1,
   "omission": 3,
   "meaning": 1,
   "person": 1
  },
  "status": "done"
 },
 "slant": {
  "verses": 260,
  "findings": 8,
  "fixes": {
   "addition": 1,
   "slant": 1,
   "style": 5
  }
 },
 "final": {
  "n": 200,
  "errors": 2,
  "pass": true,
  "fixes": {
   "omission": 1,
   "meaning": 1,
   "grammar": 1
  }
 },
 "rounds": []
}
```

| Stage | Verse | Kind | Old | New | Reason |
|---|---|---|---|---|---|
| check | tob 5:2 | addition | l’argent, puisque je ne connais pas | l’argent, alors que je ne connais pas | καὶ οὐ γινώσκω αὐτόν: plain καὶ, no 'since' |
| check | tob 12:6 | addition | ne tardez donc pas | et ne tardez pas | καὶ μὴ ὀκνεῖτε: plain καὶ, no 'donc' |
| check | jdt 10:8 | omission | Que le Dieu de nos pères | Que Dieu, le Dieu de nos pères, | ὁ Θεὸς ὁ Θεὸς τῶν πατέρων ἡμῶν: the first, repeated «God» is left out |
| check | wis 13:5 | addition | la grandeur et la beauté des créatures font connaître | la grandeur de la beauté des créatures fait connaître | ἐκ μεγέθους καλλονῆς κτισμάτων: greatness of the beauty; the Greek on disk has no καὶ |
| check | wis 14:20 | omission | regarda comme un objet d’adoration | regarda maintenant comme un objet d’adoration | νῦν σέβασμα ἐλογίσαντο: 'now' left out |
| check | wis 15:19 | grammar | Ils n’ont rien de beau, autant qu’on en peut désirer à la vue des animaux | Ils n’ont pas même assez de beauté pour qu’on les désire, comme il arrive à la vue des animaux | Οὐδʼ ὅσον ἐπιποθῆσαι ὡς ἐν ζώων ὄψει καλὰ τυγχάνει: the French is garbled |
| check | wis 17:6 | meaning | qu’un feu soudain, plein de terreur | qu’un feu allumé de lui-même, plein de terreur | αὐτομάτη πυρὰ: a fire kindled of itself, not a sudden one |
| check | sir-1 2:18 | meaning | Tombons entre les mains du Seigneur | Nous tomberons entre les mains du Seigneur | ἐμπεσούμεθα is future, not an exhortation |
| check | sir-1 3:17 | addition | de l’homme agréé de Dieu | de l’homme agréé | ὑπὸ ἀνθρώπου δεκτοῦ: no 'God' in the Greek |
| check | sir-1 11:28 | addition | Car c’est dans ses enfants | Et c’est dans ses enfants | Greek καὶ ἐν τέκνοις: plain 'and', not 'because' |
| check | sir-2 13:2 | meaning | Celle-ci le heurtera, et il sera brisé. | Le pot la heurtera, et c’est lui qui sera brisé. | αὕτη προσκρούσει, καὶ αὕτη συντριβήσεται: the same one (the pot, χύτρα) strikes and is broken; 'Celle-ci' reads as the cauldron striking |
| check | sir-2 22:19 | meaning | y fait naître le sentiment | y fait paraître le sentiment | ἐκφαίνει = brings to light, reveals (not creates) |
| check | sir-2 23:14 | meaning | Quand tu sièges | Car tu sièges | ἀναμέσον γὰρ μεγιστάνων συνεδρεύεις: 'for you sit among the great'; γάρ turned into 'when' |
| check | sir-3 29:27 | meaning | étranger, devant un homme honorable | étranger, de devant un homme honorable | ἔξελθε ἀπὸ προσώπου δόξης: go out from before the honoured one, not 'before' him |
| check | sir-3 30:13 | meaning | De peur qu’il ne te blesse par sa conduite honteuse | De peur qu’il ne trébuche à ta honte | ἵνα μὴ ἐν τῇ ἀσχημοσύνῃ σου προσκόψῃ: that he not stumble, to your shame |
| check | sir-3 32:20 | omission | au temps de l’affliction | au temps de son affliction | ἐν καιρῷ θλίψεως αὐτοῦ: αὐτοῦ left out |
| check | sir-3 36:16 | meaning | j’ai recueilli leur héritage comme ceux du commencement | je les ai reçus en héritage, comme dès le commencement | κατεκληρονόμησα αὐτοὺς καθὼς ἀπʼ ἀρχῆς: 'as from the beginning', not 'like those of the beginning' |
| check | sir-3 36:22 | addition | de tes serviteurs qui t’implorent | de ceux qui t’implorent | τῶν ἱκετῶν σου: suppliants; no 'servants' |
| check | sir-4 39:7 | addition | les secrets du Seigneur | ses secrets | Greek ἐν τοῖς ἀποκρύφοις αὐτοῦ = "his secrets"; "du Seigneur" is an added interpretation |
| check | sir-4 40:14 | addition | Quand l’homme injuste ouvre | Quand il ouvre | Greek ἐν τῷ ἀνοῖξαι αὐτὸν χεῖρας names no subject; "l’homme injuste" is added |
| check | sir-4 40:15 | meaning | Ce sont des racines impures | Et les racines impures sont | Greek καὶ ῥίζαι ἀκάθαρτοι ἐπʼ ἀκροτόμου πέτρας: a second clause, not an identification of the shoots as roots |
| check | sir-4 42:21 | addition | Car il est avant | Et il est avant | Greek καὶ ἕως ἐστὶ πρὸ τοῦ αἰῶνος: plain "and", not "because" |
| check | sir-4 44:23 | addition | donna le pays en héritage | donna un héritage | Greek καὶ ἔδωκεν αὐτῷ ἐν κληρονομίᾳ: no "land" is named |
| check | sir-4 47:21 | addition | Car la souveraineté | De sorte que la souveraineté | Greek γενέσθαι δίχα τυραννίδα is an infinitive of result; "Car" (because) reverses the logic |
| check | sir-4 49:5 | omission | Ils livrèrent leur corne | Car ils livrèrent leur corne | Greek Ἔδωκαν γὰρ: "for" is left out |
| check | sir-4 49:10 | addition | Car ils consolèrent | Et ils consolèrent | Greek παρεκάλεσε δὲ: no "because" |
| check | bar 2:21 | meaning | et vous demeurerez | et demeurez | GRC καθίσατε is an imperative like κλίνατε and ἐργάσασθε, not a future |
| check | bar 2:27 | addition | Cependant tu as agi | Et tu as agi | GRC Καὶ ἐποίησας: plain 'and', no 'however' |
| check | bar 4:28 | omission | Comme votre pensée | Car, comme votre pensée | GRC Ὥσπερ γὰρ: 'for' left out |
| check | 1ma-1 1:33 | grammar | Ils bâtirent la cité de David d’une muraille | Ils fortifièrent la cité de David d’une muraille | GRC ᾠκοδόμησαν τὴν πόλιν Δαυὶδ τείχει: 'bâtir une cité d’une muraille' is not French |
| check | 1ma-1 3:12 | person | Ils prirent leurs dépouilles | Il prit leurs dépouilles | GRC ἔλαβε is singular |
| check | 1ma-1 3:16 | person | Il s’approcha | Ils s’approchèrent | GRC ἤγγισαν is plural |
| check | 1ma-1 3:22 | addition | vous donc, ne les craignez pas | et vous, ne les craignez pas | GRC ὑμεῖς δὲ: no 'therefore' |
| check | 1ma-1 3:29 | meaning | les tributs du pays étaient faibles | les percepteurs des tributs du pays étaient peu nombreux | GRC οἱ φορολόγοι τῆς χώρας ὀλίγοι: the tribute collectors were few |
| check | 1ma-1 3:56 | person | Il dit à ceux | Ils dirent à ceux | GRC εἶπον is plural (contrast εἶπεν in 3:58) |
| check | 1ma-1 4:31 | addition | Enferme de même cette armée | Enferme cette armée | GRC Σύγκλεισον τὴν παρεμβολὴν ταύτην: no 'likewise' |
| check | 1ma-3 12:37 | meaning | une partie de la muraille, du côté du torrent, vers l’orient, était tombée | et il s’approcha de la muraille du torrent, vers l’orient | the Greek on disk has καὶ ἤγγισε τοῦ τείχους τοῦ χειμάῤῥου ('came near the wall of the brook'), nothing about a fall (other editions read ἔπεσεν); if the fall is kept as an evident slip, it needs a chapter note |
| check | 1ma-3 12:40 | addition | il cherchait donc un moyen | et il cherchait un moyen | καὶ ἐζήτει: plain 'and', no 'therefore' |
| check | 1ma-3 13:17 | addition | il envoya néanmoins | et il envoya | καὶ πέμπει: plain 'and', no 'nevertheless' |
| check | 1ma-3 13:19 | addition | Il envoya donc | Et il envoya | Καὶ ἀπέστειλε: plain 'and' |
| check | 1ma-3 14:27 | addition | Ils gravèrent donc | Et ils gravèrent | Καὶ κατέγραψαν: plain 'and' |
| check | 1ma-3 14:35 | meaning | toutes ces choses, à cause de la justice | toutes ces choses, et à cause de la justice | πάντα ταῦτα, καὶ τὴν δικαιοσύνην: a second ground, not the motive for doing these things |
| check | 1ma-3 16:7 | addition | car la cavalerie | or la cavalerie | ἡ δὲ ἵππος: δέ, not 'because' |
| check | 1ma-3 16:17 | addition | Il commit ainsi une | Et il commit une | Καὶ ἐποίησεν: plain 'and', no 'thus' |
| check | 2ma-1 2:18 | omission | nous espérons en Dieu | car nous espérons en Dieu | ἐλπίζομεν γὰρ ἐπὶ τῷ Θεῷ: γάρ left out |
| check | 2ma-1 2:32 | meaning | sans ajouter rien de plus à ce qui a été dit | après avoir seulement ajouté ceci à ce qui a été dit | τοῖς προειρημένοις τοσοῦτον ἐπιζεύξαντες: having added just this much to what was said |
| check | 2ma-1 5:18 | grammar | celui-ci, comme Héliodore | cet homme, comme Héliodore | οὗτος is Antiochus; after le peuple as subject, celui-ci reads as the people |
| check | 2ma-1 6:13 | addition | Car ne pas laisser | Et ne pas laisser | Καὶ τὸ μὴ πολὺν χρόνον: plain 'and', no 'because' |
| check | 2ma-1 6:26 | grammar | j’échappais pour | j’échappe pour | Εἰ... ἐξελοῦμαι (future) ... ἐκφεύξομαι: si + imperfect cannot take je n'échapperai |
| check | 2ma-1 7:17 | meaning | tu verras sa grande puissance | vois sa grande puissance | καὶ θεώρει is an imperative (look at his great power), not a future |
| check | 2ma-2 8:23 | meaning | il chargea Éléazar de lire le livre saint; et, ayant donné | il y joignit Éléazar; puis, ayant lu le livre saint et donné | παραγνοὺς is nominative (the one who read is Judas, who also gives the watchword); Ἐλεάζαρον is added to the brothers, not charged with the reading |
| check | 2ma-2 9:9 | meaning | des vers fourmillaient dans le corps | des vers sortaient en foule du corps | ἐκ τοῦ σώματος σκώληκας ἀναζεῖν: worms swarmed out of the body |
| check | 2ma-2 12:11 | person | de l’aider en toutes choses | de les aider en tout le reste | ἐν τοῖς λοιποῖς ὠφελήσειν αὐτούς: help them, in other things |
| check | 2ma-2 12:24 | meaning | les pères de plusieurs | les parents de plusieurs | γονεῖς = parents (fathers and mothers) |
| check | 2ma-2 12:25 | meaning | par beaucoup de serments | par beaucoup de paroles | διὰ πλειόνων: with many words; no oaths in the Greek |
| check | sir-4 49:10 | person | Et ils consolèrent Jacob, Et ils le délivrèrent | Mais il consola Jacob, Et il les délivra | Greek παρεκάλεσε δὲ τὸν Ἰακὼβ, καὶ ἐλυτρώσατο αὐτοὺς: singular subject (he comforted), plural object (them), and δέ; raised by the ruler of #33 |
| slant | sir-2 16:22 | addition | les œuvres de sa justice | les œuvres de justice | Greek Ἔργα δικαιοσύνης has no "his"; "sa" makes them God's works, which the Greek leaves open (the sinner is speaking) |
| slant | sir-4 42:2 | slant | du jugement qui rend justice à l’impie | du jugement pour justifier l’impie | Greek κρίματος δικαιῶσαι τὸν ἀσεβῆ: δικαιόω is "justifier" elsewhere (10:29 "Qui justifiera"); "rend justice à" smooths a disputed verse into one reading. Keep the term; any explanation belongs in a note |
| slant | sir-4 50:17 | style | Le Dieu Tout-Puissant, le Très-Haut | Le Dieu tout-puissant, le Très-Haut | παντοκράτορι as an attribute of Θεῷ: lower case as Segond (Gn 17:1 le Dieu tout-puissant) and as most of this version (7x Seigneur tout-puissant, 2x Dieu tout-puissant, e.g. 2ma-2 8:18); capital only for the bare title "le Tout-Puissant" |
| slant | 2ma-1 3:22 | style | le Dieu Tout-Puissant | le Dieu tout-puissant | παντοκράτορα Θεὸν: attribute, lower case as Segond and 2ma-2 8:18 (le Dieu tout-puissant); same title, one form |
| slant | 2ma-1 3:30 | style | le Seigneur Tout-Puissant | le Seigneur tout-puissant | τοῦ παντοκράτορος... Κυρίου: attribute, lower case as Jdt 15:10, 16:17, Bar 3:1, 3:4 (Seigneur tout-puissant) |
| slant | 2ma-1 7:35 | style | du Dieu Tout-Puissant | du Dieu tout-puissant | τοῦ παντοκράτορος ἐπόπτου Θεοῦ: attribute, lower case as 2ma-2 8:18; one form for the same title |
| slant | sir-4 42:17 | style | Seigneur Tout-Puissant | Seigneur tout-puissant | as the slant ruling for 50:17 etc.: Segond 1910 writes 'Seigneur tout-puissant' in lower case when it describes a title |
| final | sir-1 11:31 | omission | Il tend des embûches | Car il tend des embûches | Τὰ γὰρ ἀγαθὰ εἰς κακὰ μεταστρέφων ἐνεδρεύει: γὰρ (car) is left out |
| final | 1ma-2 7:19 | meaning | qui avaient déserté de son côté | qui avaient déserté d’auprès de lui | ἀπὸ τῶν ἀπʼ αὐτοῦ αὐτομολησάντων = who had deserted from him; « de son côté » is unclear and can read as deserting to his side or on their part |
| final | 2ma-1 7:5 | grammar | il ordonna de l’approcher | le roi ordonna de l’approcher | ἄχρηστον δὲ αὐτὸν … γενόμενον, ἐκέλευσε: the mutilated man (accusative) is not the one who orders; « Quand il fut mutilé, il ordonna » reads as the same person |
| xfam | tob 14:1 | addition | Ainsi Tobit acheva | Et Tobit acheva | Greek Καὶ ἐπαύσατο: plain "and"; "Ainsi" adds a consequence |
| xfam | jdt 9:7 | omission | Voici, les Assyriens | Car voici, les Assyriens | Greek Ἰδοὺ γὰρ: "for" dropped |
| xfam | wis 6:15 | omission | Penser à elle est | Car penser à elle est | Greek Τὸ γὰρ ἐνθυμηθῆναι: "for" dropped |
| xfam | wis 11:14 | omission | Celui qu’ils avaient autrefois | Car celui qu’ils avaient autrefois | Greek Τὸν γὰρ ἐν ἐκθέσει: "for" dropped |
| xfam | sir-3 34:2 | meaning | réclame l’assoupissement, Mais | ravit l’assoupissement, Et | apaitesei nustagmon = demands back, takes away, slumber (care robs sleep, like the illness in line 2, joined by kai); reclame ... Mais reads as worry calling for sleep |
| xfam | sir-1 10:9 | person | Car pendant sa vie même l’homme rejette ses entrailles. | Car pendant sa vie même j’ai rejeté ses entrailles. | Greek on disk ὅτι ἐν ζωῇ ἔῤῥιψα τὰ ἐνδόσθια αὐτοῦ: first person, 'I cast out'; as the Spanish, Italian and Russian, and the German now |
<!-- /translate:report lsg1910-ai-deut -->
