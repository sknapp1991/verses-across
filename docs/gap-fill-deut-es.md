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
