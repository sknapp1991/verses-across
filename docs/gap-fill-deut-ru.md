# Fill the gaps (row AX): the Deuterocanon in Russian, Synodal style (Dec 2026)

Version `synodal-ai-deut`, "AI translation into Russian of the Deuterocanon, from the Greek Septuagint, in the style of
the Synodal Bible" ("ИИ-перевод неканонических книг с греческого текста Септуагинты, в стиле Синодального перевода"):
Tobit, Judith, Wisdom, Sirach, Baruch (chapter 6 = the Letter of Jeremiah) and 1-2 Maccabees, 4,082 verses, translated
by Claude from the same Greek as the Spanish, French, German and Italian (`data/texts/bible/greek`, Brenton's
Septuagint; the Letter of Jeremiah from the same edition's EPJ), one line per Greek verse with the Greek's verse ids.
The Synodal we carry is eBible.org's russyn, the Russian Synodal translation (1876) in modern (post-1918) spelling; it
has the 66 books only, none of these. Full Synodal Bibles from 1876 on do print these books, as non-canonical books,
in their own 19th-century translation: this is **not the Synodal's own translation** of them (the workers were told not
to reproduce it, or any modern Russian Bible, from memory; we have no copy of it on disk to compare, so a short
stock phrase may still coincide). 13 workers, one per part file, brief in `data/raw/deut-ru/BRIEF.txt` (git-ignored;
the parts were written chapter by chapter into `data/raw/deut-ru/work/`, so a stop lost nothing). Source of truth:
`data/ai-translations/deut-ru/*.txt` → `scripts/import-gap-fill.ts`; check: `scripts/check-gap-fill.ts` (Russian STYLE
section). Shown exactly as the other four: only in the Synodal column, only for these books, only after "Show our AI
translation into Russian", always under "Not part of the Synodal"; not in the version picker. With this, no column says
"coming" any more (`GAP_PLANNED` in `src/lib/catalog.ts` is empty).

## Conventions (from the Synodal on disk)

- **Divine name: "Господь"** (Господа, Господу, Господом, о Господе; vocative κύριε = "Господи") for κύριος meaning
  God, with the Synodal's possessive adjective for a genitive after a noun where it reads naturally ("храм Господень",
  "день Господень", "имя Господне", "страх Господень"). Our Synodal has no Apocrypha to take the usage from, so the rule
  follows how it renders the **Greek** κύριος in its New Testament: Luke 1:6 "по всем заповедям и уставам Господним",
  1:9 "войти в храм Господень", Acts 2:20 "день Господень", 2:21 "имя Господне", 2:25 "видел я пред собою Господа
  всегда" (on disk "Господь" 3,527 times, never "ГОСПОДЬ" in capitals, "Иегова" only 5 times in the Old Testament).
  κύριος ὁ θεός = "Господь Бог" (Luke 1:32, Acts 2:39). δεσπότης and δυνάστης of God = "Владыка", vocative "Владыко",
  as Luke 2:29 and Acts 4:24; κύριος of a man = "господин" in lower case. θεός = "Бог" (vocative "Боже"); ὕψιστος =
  "Всевышний", παντοκράτωρ = "Вседержитель", ὁ αἰώνιος (Baruch 4-5) = "Вечный", ὁ ἅγιος = "Святый" ("Святаго", the
  Synodal's spelling: 66 times on disk against 5 "Святого"). Never "Иегова", "Яхве" or "Сущий".
- **Pronouns for God capitalised**, as the Synodal does (Acts 2:25 "о Нем", Gen 1:27 "по образу Своему", Isa 40:11
  "стадо Свое"): Он, Его, Ему, Ты, Тебя, Твой, Свой, Сам. Men, idols and Wisdom stay lower case. "Ангел" capitalised,
  as the Synodal (300 times against 14).
- **Spelling of our copy:** modern orthography with **no ё** (one ё in 31,125 verses on disk: "все", "ее", "пришел"),
  no ѣ/і/ѳ/ѵ or final ъ; "лице" / "пред лицем" as on disk; archaic -ою/-ею instrumental where natural.
- **Speech** after a colon, first word in lower case, no quotation marks, as on disk ("И сказал Бог: да будет свет").
  The Synodal's “ ” for speech inside speech is not used. A dash is the Synodal's spaced hyphen " - ", used sparingly;
  letter greetings end "- радоваться" as Acts 23:26, and a letter's heading starts with a capital even after a colon, as Ezra 4:11, 4:17, 5:7. "Итак" takes no comma, as the Synodal most often (195 times against 117). Numbers in words, no digits.
- **Register:** ибо (only for γάρ / ὅτι / διότι), дабы, ныне, сей, оный, доколе, посему / итак (only for οὖν, διό, διὰ
  τοῦτο), весьма, пред, очи, уста, десница, вретище, всесожжение, сонм; "сыны Израилевы"; vocative τέκνον = "Сын
  мой!" in Sirach, as Synodal Proverbs. No capital at chapter openings (the Synodal has none).
- **Terms:** ἄκρα = "крепость", ὀχύρωμα = "укрепление" (kept apart in 1 Maccabees); βωμός = "идольский жертвенник"
  beside θυσιαστήριον "жертвенник"; ᾅδης = "ад" (Luke 16:23); τὰ ἔθνη = "народы", and "язычники" where Gentiles stand
  against Israel (as the Synodal New Testament); ἀλλόφυλοι = "иноплеменники"; τάλαντον "талант", μνᾶ "мина", δραχμή
  "драхма"; σκηνοπηγία "праздник кущей", ἐγκαίνια "обновление" (John 10:22).
- **Names:** the Synodal's form wherever our Synodal has the name (checked on disk: Навуходоносор, Азот, Аскалон,
  Иоппия, Газер, Вефцур, Кедес, Хеврон, Массифа, Вефорон, Беф-Сан, Эммаус, Одоллам, Емаф, Киттим, Екбатаны, Сузы,
  Еллины, Сеннахирим, Рабсак, Езекия, Финеес, Иисус сын Навин, Зоровавель, Иисус сын Иоседеков, Хаслев, Шеват, сатана
  in lower case), otherwise the traditional Russian church form (Товит / Товия, Рафаил, Асмодей, Иудифь, Олоферн,
  Ахиор, Ветилуя, Маттафия, Иуда Маккавей, Ионафан, Вакхид, Алким, Никанор, Птоломей, Антиох, Иисус сын Сирахов);
  Лакедемоняне for Λακεδαιμόνιοι, Спартанцы for Σπαρτιᾶται. Greek gods as Acts 14:12 ("Зевс", "Ермий"): Зевс
  Олимпийский / Странноприимный, Дионис. 2 Macc 10:32 Γάζαρα = "Газара" (1 Maccabees' Gazara is the Synodal's "Газер").

## The Greek on disk decides (same policy and chapter notes as the other four)

The same places and the same chapter notes as the Italian: Judith 2:5 = 120,000 horsemen (twelve myriads; Brenton's
English has 12,000); Wisdom 2:7 "цвет воздуха"; Wisdom 12:6, 18:1, Tobit 3:15, Sirach 43:23 ("острова"), 48:17
("воду"), 50:3 ("был иссечен"), 51:19 ("и в посте был я тщателен") keep the sense with a note saying what the Greek
has; Tobit 3:16 "Великого" without "Бога"; Wisdom 15:5 "в поношение" (εἰς ὄνειδος), 18:25 plural; Judith 10:9 plural,
16:11 "убоялись"; Sirach 14:20; 1 Macc 6:37 thirty-two men on each elephant, 6:43 "Елеазар Саваран", 7:5 the high
priesthood, 10:82 "фаланга", 12:7 "Дария", 13:43 "Газа", all as the Greek here has them and as the Italian.
Section titles run into some Greek Sirach verses are left out. The workers read a few other slips by sense and listed
them (e.g. Sirach 22:5 ἀμιμασθήσεται = ἀτιμασθήσεται, 50:18 ἤχῳ for οἴκῳ, 1 Macc 12:40 ἀπολέσαι, 16:17 κακά); readings
that differ from other editions but make sense were kept (Sirach 17:13 and 23:2 αὐτῶν, 34:2 ὕπνος as subject, Wisdom
2:23 ἰδιότητος, 1 Macc 2:42 συναγωγὴ Ἰουδαίων). Coordinator: Baruch 3:37 has wisdom ("она") as the subject of ὤφθη, as
the Italian and the passage (3:9-4:1), with a chapter note that traditional renderings read "Он".

## Review: every verse from the start, tested with planted errors, then a final sample

The Italian's first draft had 2.8% errors in a sample, so the Russian skipped the sample stage: **every verse was
checked against the Greek by a fresh reviewer** (one per part file, F-<part>, never the translator), with a checklist
of the Italian's commonest slips (an added "ибо / посему" for a plain καί or δέ, imperative vs future, person and
number, participle subjects, lost negations, every number).

**Testing the reviewers.** The first two reviews (Baruch, Sirach 1-12) came back in under two minutes with one change
each, well below the Italian rate, so before trusting them every part got **planted errors**: 6 per part (5 in Sirach
13-24), placed at random by a script the reviewers never saw (a "не" removed, "И" turned into "Ибо", "мы"/"вы" swapped,
a number changed), recorded outside the repo, and Baruch and Sirach 1-12 were reviewed again by new reviewers. Any
plant missed would have been reverted by the script and the part reviewed again. **All 77 plants were caught** (26
lost negations, 26 added "ибо", 12 person, 13 numbers), and the second reviews of Baruch and Sirach 1-12 found 1 and 0
real errors beyond the first. So the low counts below look real, not a sign of a skim; but planted errors are simpler
than real ones, so this shows the reviewers read every verse, not that they catch every subtle slip.

**Real errors found in all 4,082 verses: 39** (about 1.0%, well under the Italian's first draft): 17 meaning, 11
addition, 5 person, 5 omission, 1 grammar, 0 numbers, 0 names. Unlike the Italian, the real errors were
mostly small: a word added (πᾶς as "все / всяком" in Baruch 2:2, Sirach 35:13, 1 Macc 14:36; "сердца" in Tobit 3:1;
"надеясь" and "впустую" in Sirach 16:7 and 20:13), a connective added or changed for a plain καί (Judith 10:19, 11:11,
Sirach 38:33, 2 Macc 6:13), a participle or genitive absolute given the wrong subject (2 Macc 10:25, 11:6), person
(Judith 7:16, 8:3, Sirach 22:27, 43:4, 1 Macc 3:12) and mood (Judith 8:33, 2 Macc 7:17); one negation turned round (1
Macc 12:40) and one added (2 Macc 6:25). No real lost negation and no real wrong number turned up: every dropped "не"
and every wrong number the reviewers fixed was a plant. By part: Judith 7, 1 Maccabees 1-5 5, Sirach 13-24, Sirach
25-36, 1 Maccabees 11-16 and 2 Maccabees 1-7 4 each, 2 Maccabees 8-15 3, Tobit, Sirach 37-51 and Baruch 2 each,
Sirach 1-12 and Wisdom 1 each, 1 Maccabees 6-10 0.

**Final check (a new reviewer who fixed nothing).** A fresh random sample of 200 verses from all 4,082 (seed 4082201,
`data/raw/deut-ru/final-sample.json`: Sirach 68, 1 Maccabees 48, 2 Maccabees 30, Judith 18, Wisdom 18, Tobit 12,
Baruch 6), every clause against the Greek: **0 errors**. Zero in 200 bounds the remaining rate at about 1.5% with 95%
confidence; it does not show there are none.

**Numbers:** every verse with a myriad (28 in these books; `GAPFILL_MYRIADS=1 npx tsx scripts/check-gap-fill.ts` prints
them) was checked by the coordinator against the Greek: all right (Judith 2:5 and 2:15, 1 Macc 11:45 and 15:13 = сто
двадцать тысяч, 11:47 = сто тысяч, 2 Macc 5:14 = восемьдесят тысяч, 13:2 = сто десять тысяч, 15:27 = тридцать пять
тысяч); the reviewers also checked every other number, date and sum in their parts.

## Changes

The 39 real fixes and the coordinator's changes (the 77 planted errors and their fixes are left out: they were never
part of the translation).

| By | File | Verse | Old | New | Reason |
|---|---|---|---|---|---|
| F-tob | tob | 2:8 | и бегал, и вот | и бежал, и вот | meaning: ἀπέδρα (aorist) = he ran away / fled (cf. 1:19), not he ran about |
| F-tob | tob | 3:1 | с болезнью сердца | с болезнью | addition: μετʼ ὀδύνης = with grief; the Greek has no καρδίας |
| F-jdt | jdt | 7:16 | и он повелел | и они повелели | person: Greek on disk has plural συνέταξαν (they ordered) |
| F-jdt | jdt | 8:3 | над вязавшими снопы | над вязавшим снопы | person: τοῦ δεσμεύοντος τὸ δρᾶγμα is singular (the one binding sheaves) |
| F-jdt | jdt | 8:33 | Вы станьте у ворот | Вы станете у ворот | meaning: Ὑμεῖς στήσεσθε is future indicative, not imperative |
| F-jdt | jdt | 10:19 | потому что оставленные смогут | которые, будучи оставлены, смогут | addition: Greek has a relative clause οἳ ἀφεθέντες δυνήσονται, no causal conjunction (ὅτι already rendered by the first ибо) |
| F-jdt | jdt | 11:11 | ибо овладел ими грех | и овладел ими грех | addition: Greek καὶ κατελάβετο αὐτοὺς ἁμάρτημα: plain καί |
| F-jdt | jdt | 11:23 | и если сделаешь | ибо если сделаешь | omission: Greek ὅτι ἐὰν ποιήσῃς: the causal ὅτι is dropped |
| F-jdt | jdt | 12:8 | И, выходя, молилась | И, когда выходила из воды, молилась | meaning: ὡς ἀνέβη = when she came up (from bathing at the spring, 12:7), not going out |
| F-wis | wis | 15:7 | И горшечник, с трудом | Ибо и горшечник, с трудом | omission: Greek Καὶ γὰρ κεραμεύς: the γάρ is left out (rendered "Ибо и" elsewhere in this book, e.g. 12:3) |
| F-sir-1 | sir-1 | 1:25 | притчи ведения | притча ведения | meaning: Greek has the singular παραβολὴ ἐπιστήμης (a proverb of knowledge); the plural is not in the text |
| F-sir-2 | sir-2 | 16:3 | не надейся на число их | не надейся на место их | meaning: Greek μὴ ἔπεχε ἐπὶ τὸν τόπον αὐτῶν = their place (standing), not their number; the disk has τόπον (Brenton's English 'multitude' follows another reading) |
| F-sir-2 | sir-2 | 16:7 | отпали, надеясь на силу свою | отпали в силе своей | addition: Greek οἳ ἀπέστησαν τῇ ἰσχύϊ αὐτῶν: plain dative 'in/by their strength'; 'надеясь' (trusting) is added |
| F-sir-2 | sir-2 | 20:13 | прольются впустую | прольются | addition: Greek χάριτες δὲ μωρῶν ἐκχυθήσονται: 'shall be poured out'; 'впустую' is added |
| F-sir-2 | sir-2 | 22:27 | не пасть от них | не пасть от нее | person: Greek ἵνα μὴ πέσω ἀπʼ αὐτῆς: singular feminine (the guard/seal), not plural |
| F-sir-3 | sir-3 | 27:6 | Возделывание дерева показывает плод его | Плод показывает возделывание дерева | meaning: Greek γεώργιον ξύλου ἐκφαίνει ὁ καρπὸς αὐτοῦ: the subject is ὁ καρπός (nominative), the fruit shows the tending of the tree; the Russian reads as the tending showing the fruit |
| F-sir-3 | sir-3 | 27:23 | найдет повод к соблазну | положит соблазн | meaning: Greek ἐν τοῖς λόγοις σου δώσει σκάνδαλον = he will set/give a stumbling block (slander) in your words, not "find an occasion" |
| F-sir-3 | sir-3 | 34:2 | тяжкая болезнь прогонит сон | сон отрезвит от тяжкой болезни | meaning: Greek ἀῤῥώστημα βαρὺ ἐκνήψει ὕπνος: ὕπνος is nominative, so on disk sleep is the subject (sleep sobers from a heavy sickness); the Russian follows the other reading (Brenton/KJV "a sore disease breaketh sleep", ὕπνον). Coordinator may keep it if that reading is preferred, but the Greek on disk decides |
| F-sir-3 | sir-3 | 35:13 | И за все это | И за это | addition: Greek Καὶ ἐπὶ τούτοις = and for these things; no πᾶς, "все" is added |
| F-sir-4 | sir-4 | 38:33 | но в собрании | и в собрании | addition: Greek καὶ ἐν ἐκκλησίᾳ: plain καί, not ἀλλά |
| F-sir-4 | sir-4 | 43:4 | Раздувают горн в работах зноя | Раздувающий горн - в работах зноя | person: Greek Κάμινον φυσῶν: singular participle (one blowing a furnace), not they blow |
| F-bar | bar | 2:2 | о всяком муже | о муже | addition: Greek ἐπὶ ἄνθρωπον Ἰσραὴλ καὶ Ἰούδα has no πᾶς ("всяком" added) |
| F2-bar | bar | 3:18 | Ибо и обделывающие | Ибо обделывающие | addition: Greek Ὅτι οἱ τὸ ἀργύριον τεκταίνοντες: no καί (minor) |
| F-1ma-1 | 1ma-1 | 2:7 | сидеть здесь | сидеть там | meaning: Greek καθίσαι ἐκεῖ = there, not here |
| F-1ma-1 | 1ma-1 | 2:24 | заколол его на жертвеннике | заколол его на идольском жертвеннике | meaning: Greek ἐπὶ τὸν βωμόν: βωμός = идольский жертвенник (as 2:23), not θυσιαστήριον |
| F-1ma-1 | 1ma-1 | 2:25 | и жертвенник разрушил | и идольский жертвенник разрушил | meaning: Greek τὸν βωμὸν καθεῖλε: βωμός = идольский жертвенник |
| F-1ma-1 | 1ma-1 | 3:12 | И взяли добычу их | И взял он добычу их | person: Greek Καὶ ἔλαβε τὰ σκῦλα: singular (Judas) |
| F-1ma-1 | 1ma-1 | 4:58 | отвращено поношение от язычников | отвращено поношение язычников | meaning: Greek ἀπεστράφη ὄνειδος ἐθνῶν = the reproach of the Gentiles was removed; от язычников reads as turned away from them |
| F-1ma-3 | 1ma-3 | 11:66 | просили его принять от него | просили его, чтобы получить от него | grammar: τοῦ δεξιὰς λαβεῖν: they asked to receive right hands; "просили его принять от него" makes him both the one asked and the giver |
| F-1ma-3 | 1ma-3 | 12:9 | И мы, хотя | Итак и мы, хотя | omission: Kαὶ ἡμεῖς οὖν: the οὖν is not rendered |
| F-1ma-3 | 1ma-3 | 12:40 | как бы Ионафан не допустил его | что Ионафан не допустит его | meaning: μήποτε οὐκ ἐάσῃ αὐτόν: he feared Jonathan would NOT let him; Russian "боялся, как бы не допустил" means he feared Jonathan WOULD let him |
| F-1ma-3 | 1ma-3 | 14:36 | оскверняли все вокруг | оскверняли вокруг | addition: ἐμίαινον κύκλῳ τῶν ἁγίων: no πᾶς in the Greek |
| F-2ma-1 | 2ma-1 | 6:13 | Ибо и то | И то | addition: Greek Καὶ τὸ μὴ πολὺν χρόνον: plain καί, no γάρ |
| F-2ma-1 | 2ma-1 | 6:25 | не впали в заблуждение чрез меня, а я навлек бы | впали в заблуждение чрез меня, и я навлек бы | meaning: Greek πλανηθῶσι διʼ ἐμέ, καὶ μῦσος ... κατακτήσομαι has no μή: the ἵνα of 6:24 states what pretending would cause (the young led astray, and I would get shame); the added "не" inverts it and "а" breaks the pairing |
| F-2ma-1 | 2ma-1 | 7:14 | что Он опять воскресит; | что Он опять воскресит их; | omission: Greek πάλιν ἀναστήσεσθαι ὑπʼ αὐτοῦ ("to be raised again by Him", said of those dying); the transitive "воскресит" needs its object |
| F-2ma-1 | 2ma-1 | 7:17 | и увидишь великую | и смотри на великую | meaning: Greek καρτέρει, καὶ θεώρει: two imperatives ("wait, and behold"); "увидишь" turns the second into a future |
| F-2ma-2 | 2ma-2 | 10:25 | когда он приближался | когда тот приближался | meaning: συνεγγίζοντος αὐτοῦ: the genitive absolute is Timothy approaching (10:24); "он" right after "с Маккавеем" reads as Maccabeus |
| F-2ma-2 | 2ma-2 | 11:6 | что он осаждает | что тот осаждает | meaning: πολιορκοῦντα αὐτόν: Lysias besieging; "он" right after "бывшие с Маккавеем" reads as Maccabeus |
| F-2ma-2 | 2ma-2 | 11:8 | явился пред ними всадник | явился впереди них всадник | omission: προηγούμενος αὐτῶν = going before them, leading them; "пред ними" (in front of their eyes) loses that |
| coord | bar | 3:37 | Он явился на земле и обращался | она явилась на земле и обращалась | meaning: ὤφθη has no subject; the passage (3:9-4:1) is about wisdom, "Αὕτη ἡ βίβλος" follows in 4:1, as the Italian ("ella") and other versions |
| coord | bar,tob | (5 places) | Святого | Святаго | style: the Synodal spelling of the title (66 times on disk, Святого 5), as the other parts |
| coord | 1ma-2, 1ma-3, 2ma-2 | 1 Macc 10:18, 10:25, 14:20, 15:2; 2 Macc 11:22, 11:27 | царь Александр / царь Димитрий / начальники / царь Антиох | Царь Александр / Царь Димитрий / Начальники / Царь Антиох | style: a letter's heading starts with a capital after a colon, as the Synodal (Ezra 4:11, 4:17, 5:7) and 1 Macc 11:30 here (review after Fable) |
| coord | 2ma-1 | 1:1 | в Египте, радоваться | в Египте, - радоваться | style: the Synodal's " - радоваться" (Jas 1:1), as every other greeting here |
| coord | all | (44 places) | Итак, | Итак | style: no comma after Итак, as the Synodal most often (195 against 117) |
| coord | bar | 6:7 | ангел Мой | Ангел Мой | style: capitalised, as the Synodal and the rest of these books (Fable) |

## Dec 29: cross-family and slant checks

Run with `npx tsx scripts/translate/run.mts synodal-ai-deut` (docs/ai-translation-standard.md). This version had
already been read in full (above), so this pass added the two checks the standard asks for that had not been run.

- **Cross-family check.** A random **1,200** of the 4,082 verses translated back into English by a local model of a
  different family (translategemma:12b, Google's Gemma; not Claude) without seeing the Greek, and compared by script
  with Brenton's English. 103 flagged, each ruled by a Claude reviewer: 102 false alarms, **1 fixed**: Wisdom 15:5
  "и безумный вожделеет" (the subject is the fool, not "he"). One more by the coordinator after the French and Italian
  checks found the same slip: Sirach 34:2 "отнимет дремоту" (ἀπαιτήσει: care takes slumber away, not "demands" it).
- **Slant check.** The 260 verses with the most doctrine-sensitive words, read by one fresh reviewer, ruled by a second
  (Opus): no doctrinal tilt found; divine names and key terms consistent. 2 findings, **both applied**: Sirach 45:23
  "совершил умилостивление" (the verb needs its object) and 48:10 "записан" (καταγραφείς: written down).
- **Found by the other languages' checks.** 1 Maccabees 10:82 now has a chapter note (the Greek on disk has φάραγγα,
  "ravine", an evident slip for φάλαγγα, "phalanx", which this version's "фалангою" follows).

<!-- translate:bar synodal-ai-deut -->
### Second pass (Dec 29): the frozen pass bar

Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran (this pass: the cross-family and slant checks only, on a text already read in full): every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted; if the confirmed errors exceed 1% of the verses, the text gets another full verse-by-verse pass. The bar is not moved after results are seen.
<!-- /translate:bar synodal-ai-deut -->

Brief status since renamed "kept privately (not in the repository)": the brief is git-ignored.

<!-- translate:report synodal-ai-deut -->
### Second pass (Dec 29): results (written by scripts/translate/run.mts)

```json
{
 "version": "synodal-ai-deut",
 "updated": "2026-12-29",
 "brief": "kept",
 "verses": 4082,
 "bar": "Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran (this pass: the cross-family and slant checks only, on a text already read in full): every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted; if the confirmed errors exceed 1% of the verses, the text gets another full verse-by-verse pass. The bar is not moved after results are seen.",
 "priorChecked": 0,
 "xfam": {
  "model": "translategemma:12b",
  "mode": "bt",
  "verses": 1200,
  "flags": 103,
  "falseAlarms": 102,
  "fixes": {
   "grammar": 1,
   "meaning": 1
  },
  "status": "done"
 },
 "slant": {
  "verses": 260,
  "findings": 2,
  "fixes": {
   "grammar": 1,
   "meaning": 1
  }
 },
 "rounds": []
}
```

| Stage | Verse | Kind | Old | New | Reason |
|---|---|---|---|---|---|
| slant | sir-4 45:23 | grammar | и умилостивил за Израиля | и совершил умилостивление за Израиля | ἐξιλάσατο περὶ τοῦ Ἰσραήλ = made atonement for Israel; "умилостивил за" has no object and is ungrammatical |
| slant | sir-4 48:10 | meaning | ты предназначен в обличениях | ты записан в обличениях | ὁ καταγραφεὶς = written down, recorded; "предназначен" reads an appointment or predestination into it |
| xfam | wis 15:5 | grammar | и он вожделеет | и безумный вожделеет | ποθεῖ is singular and generic (the fool), but TR has only plural "безумным" before "он", so the pronoun reads as "вид" (the sight) doing the longing |
| xfam | sir-3 34:2 | meaning | потребует дремоты | отнимет дремоту | ἀπαιτήσει νυσταγμόν: care takes away slumber |
<!-- /translate:report synodal-ai-deut -->
