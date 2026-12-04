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
