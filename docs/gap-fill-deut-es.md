# Fill the gaps (row AX): the Deuterocanon in Spanish, RVR 1909 style (Dec 2026)

Version `rvr1909-ai-deut`, "AI translation of the Deuterocanon, from the Greek Septuagint, in the style of the
Reina-Valera 1909": Tobit, Judith, Wisdom, Sirach, Baruch (chapter 6 = the Letter of Jeremiah) and 1-2 Maccabees,
4,082 verses, translated by Claude from the Greek on disk (`data/texts/bible/greek`, Brenton's Septuagint; the Letter
of Jeremiah from the same edition's EPJ in `data/raw/grcbrent_vpl.zip`), one line per Greek verse with the Greek's verse
ids, in the vocabulary and spelling of the 1909 revision (á / é / ó, fué, dió, enclitics, the first word of each chapter
in capitals; "el Señor" for κύριος, never "Jehová"). 13 workers, brief in `data/raw/deut-es/BRIEF.txt` (git-ignored).
Source of truth: `data/ai-translations/deut-es/*.txt` → `scripts/import-gap-fill.ts`; check: `scripts/check-gap-fill.ts`.

Shown only in the RVR 1909 column, only for these 7 books and only when the reader presses "Show our AI translation into
Spanish" under "This version doesn't include this book"; the column then always says "Not part of the Reina-Valera 1909"
with what it is, and a Hide button. It is not offered as a version of its own in the version picker. For Segond,
Luther, Diodati and the Synodal the same place says "an AI translation into French/German/Italian/Russian is coming"
(all four since done the same way: docs/gap-fill-deut-fr.md, docs/gap-fill-deut-de.md, docs/gap-fill-deut-it.md and,
on Dec 28, docs/gap-fill-deut-ru.md; no column says "coming" any more).

## Second pass on a sample (3 fresh reviewers, every verse against the Greek)

| Reviewer | Sample | Verses |
|---|---|---|
| S1 | Tobit 1, 3, 6; Judith 2, 8; Wisdom 7, 13 | 239 |
| S2 | Sirach 1 (with the Prologue), 19, 30, 44, 50; Baruch 3, 6:1-30 | 279 |
| S3 | 1 Maccabees 1, 9, 14; 2 Maccabees 7, 12; names across the Maccabees files | 273 |

791 of 4,082 verses (19%). Errors found: 1 number (Judith 2:5, "doce mil" for the Greek's twelve myriads), 1 omission
(Judith 8:12 "y ahora"), 4 meaning (Wisdom 7:14, 7:15; Baruch 3:4, 6:11), 1 tense (2 Macc 7:6), and spelling/name
consistency fixes. All three reviewers judged the Spanish a convincing RVR 1909 register. A follow-up scan of every
myriad number (μυριάς) in the seven books found no other wrong number.

## Changes

| By | File | Verse | Old | New | Reason |
|---|---|---|---|---|---|
| S1 | jdt | 2:5 | con sus jinetes, doce mil; | con sus jinetes, ciento y veinte mil; | number: Greek "πλῆθος ἵππων σὺν ἀναβάταις μυριάδων δεκαδύο" = twelve myriads = 120,000 (the 12,000 is the horse archers of 2:15, "μυρίους δισχιλίους") |
| S1 | jdt | 8:12 | ¿Y quién sois vosotros | ¿Y ahora quién sois vosotros | omission: Greek "Καὶ νῦν τίνες ἐστὲ ὑμεῖς" (and now who are ye) |
| S1 | wis | 7:14 | es tesoro infinito para | es tesoro que nunca falta para | meaning: Greek "ἀνεκλιπὴς γὰρ θησαυρός" = an unfailing treasure; "infinito" follows the Vulgate's infinitus, not the Greek |
| S1 | wis | 7:15 | hablar según su voluntad | hablar con juicio | person/meaning: Greek "δῴη ὁ Θεὸς εἰπεῖν κατὰ γνώμην" = grant me to speak with judgment (as I intend); "su voluntad" makes it God's will |
| S2 | bar | 3:4 | y de los hijos de los que pecaron delante de ti | y de los hijos que pecaron delante de ti | Greek "καὶ υἱῶν τῶν ἁμαρτανόντων ἐναντίον σου" = "of the sons who sinned"; the sons are the ones who sinned, not the sons of those who sinned (and "οἳ οὐκ ἤκουσαν" refers to them) |
| S2 | bar | 6:11 | á las rameras de la casa | á las rameras del terrado | Greek "ταῖς ἐπὶ τοῦ στέγους πόρναις" = harlots on the roof (public harlots); in this letter "la casa" (τῆς οἰκίας, 6:13, 6:20, 6:21) means the idol's temple, so "de la casa" wrongly reads as temple women |
| S2 | sir-4 | 50:23 | Él nos dé | El nos dé | Spelling: the RVR 1909 never accents capital "El" for "he" (0 cases of "Él " in rvr1909); Greek "Δῴη ἡμῖν" |
| S3 | 2ma-1 | 7:6 | en verdad se consolará en nosotros | en verdad se consuela en nosotros | tense: Greek present 'ταῖς ἀληθείαις ἐφʼ ἡμῖν παρακαλεῖται' (is comforted / has compassion now); only the quoted Moses line is future (παρακληθήσεται) |
| S3 | 2ma-1 | 7:9 | Este recibió | éste recibió | spelling: demonstrative pronoun continuing the sentence from 7:8 ('διόπερ καὶ / οὗτος τὴν ἑξῆς ἔλαβε βάσανον'); RVR writes the pronoun 'éste', lower case mid-sentence (cf. 7:10 'después de éste') |
| S3 | 2ma-2 | 15:31 | á los del alcázar | á los de la fortaleza | name/term consistency: Greek 'τοὺς ἐκ τῆς ἄκρας'; ἄκρα is 'la fortaleza' in all 26 places in 1ma-1..3 and in 2ma-1 4:12, 5:5 |
| S3 | 2ma-2 | 15:35 | del alcázar | de la fortaleza | name/term consistency: Greek 'ἐκ τῆς ἄκρας'; ἄκρα is 'la fortaleza' everywhere else in 1-2 Maccabees |
| S3 | 1ma-2 | 8:5 | Perseo rey de Chittim | Perseo rey de Chîttim | name consistency: Greek 'Κιτιέων βασιλέα'; 1ma-1 1:1 has 'Chîttim', and RVR 1909 uses 'Chîttim' 4 times (vs 'Chittim' once) |
| S3 | 1ma-2 | 9:50 | y Emaús, y | y Emmaús, y | name consistency: Greek 'τὴν Ἐμμαοὺμ'; 1ma-1 3:40, 3:57, 4:3 have 'Emmaús', the RVR 1909 form (Luke 24:13) |
| S3 | 2ma-1 | 5:9 | á los Lacedemonios | á los Espartanos | NOT APPLIED: the Greek has Λακεδαιμονίους; kept as the Greek says |
| coord | sir-1 | 7:9 | Él | El | the RVR 1909 writes the capital pronoun without an accent |
| coord | sir-4 | 39:7 | Él | El | the RVR 1909 writes the capital pronoun without an accent |
| coord | sir-4 | 39:8 | Él | El | the RVR 1909 writes the capital pronoun without an accent |
| coord | sir-4 | 42:18 | Él | El | the RVR 1909 writes the capital pronoun without an accent |
| coord | sir-4 | 42:21 | Él | El | the RVR 1909 writes the capital pronoun without an accent |
| coord | sir-4 | 43:27 | Él | El | the RVR 1909 writes the capital pronoun without an accent |
| coord | sir-4 | 45:26 | Él | El | the RVR 1909 writes the capital pronoun without an accent |
| coord | sir-4 | 49:2 | Él | El | the RVR 1909 writes the capital pronoun without an accent |

Known choices left as they are: Judith 2:5 now gives 120,000 horsemen, as the Greek says (Brenton's English has 12,000);
2 Macc 5:9 keeps "Lacedemonios" as the Greek has it; the small section titles inside some Greek Sirach verses
(e.g. "ΠΕΡΙ ΤΕΚΝΩΝ" in 29:28) are left out, as Brenton's Greek prints them as headings.

## Fixes from the review of the branch (Dec 3)

| Verse | Old | New | Reason |
|---|---|---|---|
| Wisdom 2:7 | la flor del tiempo | la flor del aire | Greek "ἄνθος ἀέρος" |
| 1 Macc 2:7 | estar aquí sentado | estar allí sentado | Greek "καθίσαι ἐκεῖ" |
| Tobit 12:22 | las obras grandes y maravillosas de Dios | las obras grandes y maravillosas suyas | Greek "τὰ ἔργα ... αὐτοῦ" (Brenton's English adds "of God") |
| Tobit 12:5 | vete en paz | vete con salud | Greek "ὕπαγε ὑγιαίνων" |
| Judith 2 | chapter note added | | the Greek has 120,000 horsemen in 2:5; Brenton's English has 12,000 |

Also from that review: credits, copy/share, Ask, the helper's context and feedback now name the AI version (not the
RVR 1909) wherever its text is shown (`shownVersion` in src/lib/catalog.ts, `scripts/test-gap-fill.mts`); gap fillers are
not offered in search's version list; downloading the RVR 1909 for offline reading also saves this AI translation, and
the column keeps its "doesn't include this book" message and button offline after Hide. The version's description says
the Greek additions to Esther and Daniel are not included yet.

## Decisions with the French and German (Dec 3)

Policy for all three languages: translate what the Greek on disk says; other readings go in chapter notes. Added to the
Spanish: chapter notes on Wisdom 2:7 (many translations read "spring", ἔαρος; the Greek has ἀέρος, "of the air"),
Wisdom 18:1 (the Greek has οὖν where other editions have οὐ; the Spanish follows "not"), Sirach 43:23 ("Ἰησοῦς" for
νήσους, "islas"), 48:17 ("Gog" for water), 51:19 (ἐν ποιήσει λιμοῦ) and 2 Macc 10:32 (Gazara, "often identified with
Gezer; some suggest Jazer"); Sirach 50:3 needs none, as the Spanish keeps the Greek's "fué menoscabado". Place names
follow the RVR 1909's own form where it has the place: Βαιθσούρα is now "Beth-sur" (the RVR's form for Beth-zur), 15
places that had "Betsura".

## Second pass, Dec 29: every remaining verse, planted errors, a non-Claude check, a slant check, a final sample

Run with the new pipeline (`npx tsx scripts/translate/run.mts rvr1909-ai-deut`; how it works: the ai-translation-standard
skill, "How to run it"). The pass bar was frozen in this record (below) before any check ran.

- **Full check.** The first pass read whole chapters, 665 verses by its chapter list (the table above totals 791
  because reviewer S3 also checked names across the Maccabees files; those verses were not read in full). This pass
  read every other verse, **3,417** (665 + 3,417 = 4,082), against the Greek: 10 fresh Claude reviewers (Sonnet), about 340 verses each.
- **Planted errors.** Before the review, a script hid **40 errors** in the copy the reviewers read (12 dropped
  negations, 8 changed numbers, 8 swapped names, 8 left-out clauses, 4 person swaps); the answer key was kept outside
  the repo. **39 of 40 were caught** (the miss: a left-out clause at Wisdom 14:1). That is above the frozen bar of 90%.
  Planted errors are easier to see than real ones, so this shows the reviewers read every verse, not that they catch
  every subtle slip.
- **Rulings.** The reviewers proposed 61 real changes; a second reviewer (Opus) ruled on each against the Greek: **50
  applied, 11 not** (fair renderings, a recorded decision at Sirach 51:19, and Sirach 43:9 and Baruch 4:1, where the
  current text was right).
- **Real errors fixed in the full check: 50** (about 1.5% of the 3,417): 27 meaning (most often a tense or mood, e.g. a
  Greek future made a "let us", Sirach 2:18; a present made a future; "hacer justicia" for δικαιῶσαι), 9 person, 8
  addition (a "porque / por tanto / pues" for a plain καί or δέ), 3 grammar, 2 omission, 1 number (Judith 16:4,
  "millares" for myriads). No real lost negation turned up: every dropped "no" the reviewers fixed was a plant. Where
  the Greek on disk reads differently from other editions, this version now follows it as the Italian and Russian do
  (Sirach 10:9 "eché", 46:5 "los oyó", 1 Maccabees 6:38 "en las quebradas").
- **Cross-family check (not Claude).** Every verse (4,082) was translated back into English by a local
  **translategemma:12b** model (Google's Gemma family) without seeing the Greek; a script compared each with Brenton's
  English and flagged 355 verses (204 for a different count of negatives, 84 for low meaning similarity by bge-m3, 67
  for numbers). Claude reviewers ruled on every flag against the Greek: 349 false alarms, 6 real slips, 4 of them new
  (Wisdom 6:8, 10:5, Sirach 29:19, Baruch 3:23) and fixed; the other 2 had already been fixed in the full check.
- **Found later, by the French and German checks.** The Greek on disk has φάραγγα, "ravine", at 1 Maccabees 10:82,
  an evident slip for φάλαγγα, "phalanx"; this version's "escuadrón" follows the sense, and a chapter note now says
  so (all five languages carry it). At 6:38 the same word, φάραγξιν, is rendered as written ("quebradas").
- **Slant check.** One reviewer (Opus) read 260 disputed or doctrine-sensitive verses (the almsgiving and
  prayer-for-the-dead verses, Wisdom 2, Sirach 24, Baruch 3:37, 2 Maccabees 7 and 12, divine names) for theological,
  political or cultural tilt: **one change**, Sirach 42:2 "justificar al impío" (δικαιῶσαι, as Sirach 10:29), where
  "hacer justicia" had smoothed a disputed line. Divine names are consistent: κύριος "el Señor", θεός "Dios", ὕψιστος
  "el Altísimo", παντοκράτωρ "Todopoderoso".
- **Final sample.** A new reviewer read a random **200** verses of the corrected text: **1 error** (Wisdom 8:21,
  "continente", which follows the Vulgate, for "alcanzarla"), fixed. Within the frozen bar (at most 2). One error in
  200 puts the remaining rate at roughly 2.5% or less (95% confidence); it does not show there are none.

Every change, with its reason, is in `docs/translation-logs/rvr1909-ai-deut/` and in the table the pipeline writes
below; the verses where a real choice was made carry a translator's note (`data/translation-notes/rvr1909-ai-deut.json`).

<!-- translate:bar rvr1909-ai-deut -->
### Second pass (Dec 29): the frozen pass bar

Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran: (1) the full-check reviewers catch at least 90% of ~40 planted errors (if fewer, the batches with a missed plant are read again by new reviewers); (2) a fresh reviewer's random sample of 200 verses finds at most 2 meaning errors (1%) (if more, another full pass); (3) every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted. The bar is not moved after results are seen.
<!-- /translate:bar rvr1909-ai-deut -->

<!-- translate:report rvr1909-ai-deut -->
### Second pass (Dec 29): results (written by scripts/translate/run.mts)

```json
{
 "version": "rvr1909-ai-deut",
 "updated": "2026-12-29",
 "brief": "not kept",
 "verses": 4082,
 "bar": "Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran: (1) the full-check reviewers catch at least 90% of ~40 planted errors (if fewer, the batches with a missed plant are read again by new reviewers); (2) a fresh reviewer's random sample of 200 verses finds at most 2 meaning errors (1%) (if more, another full pass); (3) every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted. The bar is not moved after results are seen.",
 "priorChecked": 665,
 "fullCheck": {
  "verses": 3417,
  "batches": 10,
  "plants": 40,
  "caught": 39,
  "caughtByKind": {
   "name": "8/8",
   "omission": "7/8",
   "negation": "12/12",
   "person": "4/4",
   "number": "8/8"
  },
  "fixes": {
   "person": 9,
   "meaning": 27,
   "addition": 8,
   "number": 1,
   "omission": 2,
   "grammar": 3
  }
 },
 "xfam": {
  "model": "translategemma:12b",
  "mode": "bt",
  "verses": 4082,
  "flags": 355,
  "falseAlarms": 349,
  "fixes": {
   "meaning": 2,
   "addition": 1,
   "grammar": 1
  },
  "status": "done"
 },
 "slant": {
  "verses": 260,
  "findings": 1,
  "fixes": {
   "slant": 1
  }
 },
 "final": {
  "n": 200,
  "errors": 1,
  "pass": true,
  "fixes": {
   "meaning": 1,
   "grammar": 1
  }
 },
 "rounds": []
}
```

| Stage | Verse | Kind | Old | New | Reason |
|---|---|---|---|---|---|
| check | tob 2:10 | person | hasta que se fué á Elimaida | hasta que me fuí á Elimaida | GRC ἕως οὗ ἐπορεύθην = until I went (1st person) |
| check | tob 10:2 | meaning | han sido detenidos | ha sido avergonzado | GRC κατῄσχυνται = are put to shame/disappointed, not detained |
| check | tob 11:17 | person | delante de ellos | delante de él | GRC ἐνώπιον αὐτοῦ (singular) |
| check | tob 11:17 | person | misericordia de él | misericordia de ellos | GRC ἠλέησεν αὐτοὺς ὁ Θεός (them) |
| check | tob 14:4 | meaning | habló Jonás profeta de Nínive | habló el profeta Jonás acerca de Nínive | GRC Ἰωνὰς ὁ προφήτης περὶ Νινευὴ = Jonah spoke about Nineveh; not 'prophet of Nineveh' |
| check | jdt 5:24 | meaning | Por tanto subamos | Por tanto subiremos | GRC ἀναβησόμεθα is future, not exhortation |
| check | jdt 7:16 | person | y mandó que se hiciese | y mandaron que se hiciese | GRC συνέταξαν ποιεῖν (plural) |
| check | jdt 10:9 | person | como ella había dicho | como habían hablado | GRC καθότι ἐλάλησαν (plural) |
| check | jdt 12:9 | meaning | le traían su comida | tomaba su comida | Greek "προσηνέγκατο τὴν τροφὴν αὐτῆς" (middle, sg.) = she took her food, not that it was brought to her |
| check | jdt 12:16 | addition | porque desde el día | y desde el día | Greek "καὶ ἐτήρει καιρὸν": plain "and", no "because" |
| check | jdt 15:10 | meaning | y Dios se ha complacido en ellas | y complázcase Dios en ellas | Greek "καὶ εὐδοκήσαι" is an optative wish (may God be pleased), not a past statement |
| check | jdt 16:4 | number | con los millares de su ejército | con los diez millares de su ejército | Greek "ἐν μυριάσι" = tens of thousands, not thousands |
| check | wis 1:5 | meaning | será ahuyentado | será redargüido | Greek "ἐλεγχθήσεται" = will be reproved/convicted, not driven away |
| check | wis 1:16 | meaning | con las palabras la llamaron | con las palabras llamaron á la muerte | Greek "αὐτόν" is death (θάνατος); after 1:15 "la" reads as justice |
| check | wis 5:22 | meaning | Y de la ira, como de una ballesta, serán lanzados granizos llenos | Y como de una ballesta serán lanzados granizos llenos de ira | Greek "ἐκ πετροβόλου θυμοῦ πλήρεις ... χάλαζαι": hailstones full of wrath from a stone-thrower; "granizos llenos" is garbled |
| check | wis 9:1 | omission | y Señor de misericordia | y Señor de tu misericordia | Greek "Κύριε τοῦ ἐλέους σου": "tu" left out |
| check | wis 9:17 | grammar | si tú no dieres sabiduría, y enviares | si tú no diste sabiduría, y enviaste | Greek aorists "ἔδωκας ... ἔπεμψας" after "ἔγνω"; future subjunctive does not agree with "conoció" |
| check | wis 11:6 | addition | Porque en lugar de la fuente | En lugar de la fuente | Greek "Ἀντὶ μὲν": no "because" |
| check | wis 11:6 | meaning | turbada con sangre corrompida | turbados con sangre corrompida | Greek "ταραχθέντες" (masc. pl.) refers to the people troubled, not to the fountain |
| check | wis 15:9 | meaning | compite con los plateros y | compite con los que labran el oro y | Greek χρυσουργοῖς = goldsmiths (ἀργυροχόοις, silver-casters, is already the next phrase) |
| check | wis 17:14 | meaning | verdaderamente intolerable | verdaderamente impotente | Greek τὴν ἀδύνατον ὄντως νύκτα = the night that was truly powerless; ἀδύνατος does not mean intolerable |
| check | wis 17:14 | meaning | del infierno intolerable | del infierno impotente | Greek ἐξ ἀδυνάτου ᾅδου μυχῶν = from the recesses of powerless Hades |
| check | wis 18:15 | meaning | descendió del cielo | saltó del cielo | Greek ἥλατο = leapt |
| check | wis 19:17 | addition | Por tanto fueron heridos | Y fueron heridos | Greek Ἐπλήγησαν δὲ καὶ: no "therefore" |
| check | sir-1 2:18 | meaning | Caigamos | Caeremos | Greek Ἐμπεσούμεθα is future (we will fall), not an exhortation |
| check | sir-1 4:16 | person | tus generaciones | sus generaciones | Greek αἱ γενεαὶ αὐτοῦ (his generations) |
| check | sir-1 11:28 | addition | porque en sus hijos | y en sus hijos | Greek "καὶ ἐν τέκνοις" is a plain "and", not "because" |
| check | sir-2 16:25 | meaning | Declararé la doctrina con peso, y anunciaré | Declaro la doctrina con peso, y anuncio | tense: Greek presents "Ἐκφαίνω ... ἀπαγγέλλω", not futures |
| check | sir-2 16:27 | meaning | no tienen hambre, ni se fatigan, ni cesan | no tuvieron hambre, ni se fatigaron, ni cesaron | tense: Greek aorists "οὔτε ἐπείνασαν, οὔτε ἐκοπίασαν, καὶ οὐκ ἐξέλιπον" |
| check | sir-1 8:19 | meaning | porque no te lo agradecerá | y no te devuelva él favor | Greek "καὶ μὴ ἀναφερέτω σοι χάριν": plain "and" + third-person imperative, not "because" + future |
| check | sir-1 10:9 | person | echa fuera sus entrañas | eché fuera sus entrañas | Greek on disk "ἔῤῥιψα τὰ ἐνδόσθια αὐτοῦ" is first person aorist ("I cast out his entrails") |
| check | sir-2 20:7 | meaning | pasará el tiempo | traspasará el tiempo | Greek "ὑπερβήσεται καιρόν" = will overstep the right moment; "pasará el tiempo" reads as "will spend time" |
| check | sir-2 20:15 | meaning | hoy presta, | hoy prestará, | tense: Greek future "σήμερον δανειεῖ" |
| check | sir-2 23:14 | meaning | cuando te sentares entre los grandes | porque te sientas entre los grandes | Greek 'ἀναμέσον γὰρ μεγιστάνων συνεδρεύεις' = for thou sittest among great men |
| check | sir-3 32:20 | omission | tiempo de la aflicción | tiempo de su aflicción | Greek 'ἐν καιρῷ θλίψεως αὐτοῦ' (his affliction) |
| check | sir-2 24:28 | meaning | el postrero no la escudriñará | el postrero no la escudriñó | tense: Greek aorist 'οὐκ ἐξιχνίασεν', not future |
| check | sir-3 36:16 | meaning | y heredé con ellos como | y los heredé como | Greek 'κατεκληρονόμησα αὐτοὺς' = I received them as inheritance; there is no 'with' |
| check | sir-4 43:8 | grammar | según su nombre, la cual | según el nombre de ella, la cual | "la cual" has no antecedent after "El mes"; Greek "κατὰ τὸ ὄνομα αὐτῆς ... αὐξανομένη" (her, the moon) |
| check | sir-4 43:25 | addition | Porque allí hay | Y allí hay | Greek "Καὶ ἐκεῖ" (and there), no "because" |
| check | sir-4 45:21 | meaning | Porque comen | Porque comerán | tense: Greek future "φάγονται" |
| check | sir-4 46:5 | person | el gran Señor le oyó | el gran Señor los oyó | Greek on disk "ἐπήκουσεν αὐτῶν" (heard them), plural |
| check | sir-4 51:1 | meaning | alabaré tu nombre | alabo tu nombre | tense: Greek present "ἐξομολογοῦμαι τῷ ὀνόματί σου" |
| check | 1ma-1 3:30 | addition | porque había sobrepujado | y había sobrepujado | Greek "καὶ ἐπερίσσευσεν": plain "and", no "because" |
| check | 1ma-2 6:38 | meaning | entre los escuadrones | en las quebradas | Greek ἐν ταῖς φάραγξιν = in the ravines; 'escuadrones' follows a reading φάλαγξιν (Brenton's English) not the Greek on disk |
| check | 1ma-2 6:56 | grammar | Había vuelto | había vuelto | continues the sentence of 6:55 ('oyó Lisias que Filipo ... reinase,'); no capital mid-sentence |
| check | 1ma-2 7:42 | person | que habló mal | que hablaron mal | Greek κακῶς ἐλάλησαν (plural, they spoke evil) |
| check | 2ma-1 3:11 | meaning | y que no era como el impío Simón lo había calumniado | y que la cosa no era como el impío Simón calumniosamente había dicho | Greek "οὐχ ὥσπερ ἦν διαβάλλων ὁ δυσσεβὴς Σίμων": the matter was not as Simon had slanderously reported; the TR says Hircanus was not as Simon had slandered him |
| check | 2ma-1 4:27 | meaning | no daba orden ninguna | no pagaba cosa con regularidad | Greek 'οὐδὲν εὐτάκτει' = he paid none of it regularly; 'no daba orden' reads as 'gave no order' |
| check | 2ma-2 9:5 | addition | porque luego que | y luego que | Greek 'ἄρτι δὲ αὐτοῦ καταλήξαντος' has plain δέ, no 'because' |
| check | 2ma-2 14:25 | addition | gozaba de la vida como los demás | participó de la vida común | Greek 'ἐκοινώνησε βίου' = shared in life; 'como los demás' is not there |
| slant | sir-4 42:2 | slant | del juicio para hacer justicia al impío | del juicio para justificar al impío | Greek "περὶ κρίματος δικαιῶσαι τὸν ἀσεβῆ" = to justify (acquit) the ungodly; the same verb is "justificar" elsewhere in this Sirach (10:29 δικαιώσει, "justificará"; the Spanish has "justificar" in 1:22, 9:12, 13:22, 18:2, 18:22, 23:11, 26:29, 34:5 too) and RVR has "justificar al impío" (Exod 23:7, Isa 5:23, Rom 4:5); "hacer justicia al impío" softens the Greek to an easier sense, an interpretation that belongs in a note |
| final | wis 8:21 | meaning | ser continente, si Dios no me lo diese | alcanzarla, si Dios no me la diese | Greek ἐγκρατὴς ἔσομαι here = get possession of her (Wisdom, 8:17-20), "unless God gave" her; "continente" (chaste) follows the Vulgate, not the Greek in context |
| xfam | wis 6:8 | meaning | más fuerte inquisición | rigurosa inquisición | Greek ἰσχυρὰ ἔρευνα = a strict inquiry; there is no comparative ("más" follows the Vulgate fortior) |
| xfam | wis 10:5 | meaning | conoció al justo | halló al justo | Greek εὗρε τὸν δίκαιον = found the righteous man ("conoció" follows the Vulgate scivit) |
| xfam | sir-3 29:19 | addition | ganancias de negocios ajenos | ganancias de negocios | Greek διώκων ἐργολαβείας = pursuing contracts for gain; nothing says other people's |
| xfam | bar 3:23 | grammar | Ni los hijos de Agar | Y aun los hijos de Agar | Greek "Οἵτε υἱοὶ Ἄγαρ" has no negation; "Ni" leaves a broken negative clause before "mas ... no lo conocieron" |
| final | sir-1 8:19 | grammar | y no te devuelva él favor | y no te devuelva el favor | a typo in the earlier fix: the article "el", not the pronoun "él" |
<!-- /translate:report rvr1909-ai-deut -->
