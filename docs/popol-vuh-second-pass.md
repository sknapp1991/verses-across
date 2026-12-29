# Popol Vuh: AI translation (ai-popol), second pass (Dec 2026)

The record of the checks run on our AI translation of the Popol Vuh from the Spanish (Ximénez, 1857 ed.) (scripts/translate/run.mts; standard: the ai-translation-standard skill). Brief: none recorded (No brief for the translation is recorded (the Spanish cleaning is in its import script).)

## What was done (Dec 29)

Run with `npx tsx scripts/translate/run.mts ai-popol` (the ai-translation-standard skill, "How to run it"); the pass
bar below was frozen before any check ran. No earlier check was recorded, so every paragraph was read; this text failed
its final sample twice, and under the frozen bar that meant reading every paragraph again each time.

- **Full check.** All **160** paragraphs read against Ximénez's Spanish by 5 fresh Claude reviewers (Sonnet).
- **Planted errors.** 40 hidden first: **39 of 40 caught** (the miss: a left-out clause in 38:1). Planted errors are
  easier than real ones.
- **Rulings and fixes.** 105 proposals; a second reviewer (Opus) applied 98. By kind: 74 meaning, 7 name, 6 omission,
  5 addition, 4 person, 2 grammar. Two book-wide families came out of it: Ximénez's "ídolo" had been rendered "god" and
  is now "idol", and "cementerio" is now "cemetery".
- **Slant check.** 59 paragraphs with religious weight read for tilt: the reviewer found that Ximénez's "infierno" had
  been rendered "the underworld", a modern reading he did not write. Ruled as a family: **"hell" in 94
  places**, the rest of the "idol" family (45 places) and "cemetery" (6), plus 7 single fixes, among them "illustrious"
  for "esclarecidos" (not "enlightened"), "asking" for a prayer word, and, by the coordinator from an earlier review,
  the two lines in chapter 3 where the gods want someone "who will sustain and nourish us", now the Spanish's "sustained
  and fed" (the makers are the ones to be fed). "Hell" is faithful to Ximénez but is a missionary's word, so chapter 11
  (its first use) now has a translator's note: Ximénez writes "infierno"; the K'iche' text names Xibalba, the place of
  the lords of death, which is not the Christian hell. Chapter 2 (first "idol") and chapter 16 (first "cemetery", which
  Ximénez glosses himself as "the place where they played ball") have the same kind of note, and the methods page says
  it too. Our own chapter headings (12, 17, 18, 24) are ours, not Ximénez's: they said "the Underworld" and now say
  "Xibalba", neutral.
- **Cross-family check.** Every paragraph read beside the Spanish by a local model of a different family (gemma4:12b,
  Google's Gemma; not Claude): 54 flagged, each ruled by a Claude reviewer: 2 real, **1 fixed** (the bat-god's name
  now spelled Gamazotz, as Ximénez has it, not the modern Camazotz). The other, in 29:3, was a slip in Ximénez's Spanish (see below).
- **Final sample, round 1: FAILED.** With 160 paragraphs, the "random 200" is every paragraph. A new reviewer team
  found 35 issues; 26 fixed, of which **8 meaning errors**, over the frozen bar of 2.
- **Full pass 2.** Every paragraph read again by 9 new reviewers in smaller batches: 81 proposals, **60 fixed** (42
  meaning, 12 addition, 3 grammar, 3 omission). Families: Ximénez's past-tense "dijeron que" is now "They said that"
  every time (the hearsay present "they say" only where his Spanish has the present), and "convite" is "banquet".
- **Final sample, round 2: FAILED.** 18 findings, 11 fixed, **8 meaning errors**. Five were one family: Ximénez's
  "lobo" had been rendered "coyote"; it is now "wolf" in all five places (his one real "coyote" stays). Two were in
  29:3, where the earlier ruling had kept the sense of an evident slip in Ximénez (the peoples refuse their own offer of
  silver) on the promise of a chapter note, but this text has no chapter notes. The verse now follows the Spanish with
  "[so the Spanish]" after the slip. The word printed "Dildo (?)" in the same verse is so in Scherzer's 1857 Spanish,
  query and all, and is kept.
- **Full pass 3.** Every paragraph read again by 9 new reviewers: 45 proposals, **12 fixed**.
- **Final sample, round 3: PASSED.** 22 findings, 7 fixed, **1 meaning error** (44:2, "were celebrated" for the active
  "celebraron"), within the bar. The bar was never changed. One honest caveat: during round 3 the coordinator first
  gave the ruler its own wording of what counts as a meaning error, then withdrew it before the ruler started; the ruler
  labelled its rulings to match the earlier rounds' RULINGS files.
- **Slips in Ximénez kept as sense, not shown in the text.** "con dos de Yaqui" (for "los de Yaqui") and Tohil's "no
  nos amedrentéis" keep the evident sense in the English; they are recorded in this pass's translator's notes
  (data/translation-notes/ai-popol.json) so a reader can see them.
- **In all**, 367 changes, every one in the table below.

<!-- translate:bar ai-popol -->
### Second pass (Dec 29): the frozen pass bar

Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran: (1) the full-check reviewers catch at least 90% of ~40 planted errors (if fewer, the batches with a missed plant are read again by new reviewers); (2) a fresh reviewer's random sample of 200 verses finds at most 2 meaning errors (1%) (if more, another full pass); (3) every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted. The bar is not moved after results are seen.
<!-- /translate:bar ai-popol -->

<!-- translate:report ai-popol -->
### Second pass (Dec 29): results (written by scripts/translate/run.mts)

```json
{
 "version": "ai-popol",
 "updated": "2026-12-29",
 "brief": "none recorded",
 "verses": 160,
 "bar": "Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran: (1) the full-check reviewers catch at least 90% of ~40 planted errors (if fewer, the batches with a missed plant are read again by new reviewers); (2) a fresh reviewer's random sample of 200 verses finds at most 2 meaning errors (1%) (if more, another full pass); (3) every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted. The bar is not moved after results are seen.",
 "priorChecked": 0,
 "fullCheck": {
  "verses": 160,
  "batches": 5,
  "plants": 40,
  "caught": 39,
  "caughtByKind": {
   "omission": "7/8",
   "negation": "12/12",
   "number": "8/8",
   "person": "4/4",
   "name": "8/8"
  },
  "fixes": {
   "meaning": 74,
   "name": 7,
   "addition": 5,
   "omission": 6,
   "person": 4,
   "grammar": 2
  }
 },
 "xfam": {
  "model": "gemma4:12b",
  "mode": "check",
  "verses": 160,
  "flags": 54,
  "falseAlarms": 52,
  "fixes": {
   "name": 1
  },
  "status": "done"
 },
 "slant": {
  "verses": 59,
  "findings": 150,
  "fixes": {
   "meaning": 3,
   "slant": 148,
   "addition": 1
  }
 },
 "final": {
  "n": 160,
  "errors": 8,
  "pass": false,
  "fixes": {
   "person": 5,
   "meaning": 12,
   "addition": 8,
   "grammar": 1
  }
 },
 "rounds": [
  {
   "round": 2,
   "verses": 160,
   "batches": 9,
   "fixes": {
    "meaning": 42,
    "addition": 12,
    "grammar": 3,
    "omission": 3
   },
   "final": {
    "n": 160,
    "errors": 8,
    "pass": false,
    "fixes": {
     "person": 2,
     "meaning": 8,
     "grammar": 1
    }
   }
  },
  {
   "round": 3,
   "verses": 160,
   "batches": 9,
   "fixes": {
    "meaning": 6,
    "person": 1,
    "number": 1,
    "omission": 1,
    "addition": 2,
    "grammar": 1
   },
   "final": {
    "n": 160,
    "errors": 1,
    "pass": true,
    "fixes": {
     "addition": 4,
     "meaning": 2,
     "grammar": 1
    }
   }
  }
 ]
}
```

| Stage | Verse | Kind | Old | New | Reason |
|---|---|---|---|---|---|
| check | popol-vuh-full/1 2 | meaning | gives breath and being | gives breath and breathing | ES 'da respiración y resuello': both mean breath; 'being' is not in the source |
| check | popol-vuh-full/2 2 | meaning | by which that god is called | by which that idol is called | ES 'que se le dice á aquel ídolo': idol, not god |
| check | popol-vuh-full/3 1 | meaning | who then did as they were told | who then did their work | ES 'que hicieron sus obras' (did their works), not obeyed |
| check | popol-vuh-full/3 2 | name | Heart of the Sky, Heart of the Earth, the Formers | Uguxcah, Uguxleu, the Formers | ES gives the K'iche' names 'Uguxcah, Uguxleu' here; names are kept as Ximénez spells them |
| check | popol-vuh-full/3 2 | addition | the matter reached her and | the matter reached that diviner and | ES 'al formador adivino alcanzó': the forming diviner (masculine form); no 'her' |
| check | popol-vuh-full/4 1 | meaning | struck them in the face and shamed them | reproached them to their faces and shamed them | ES 'les dieron en rostro, y afrentaron': idiom for reproaching to the face, as rendered later in the chapter; no blows |
| check | popol-vuh-full/4 1 | meaning | get into the caves, and the caves closed up | get into the holes, and the holes closed up | ES 'meterse en los hoyos': holes, not caves |
| check | popol-vuh-full/7 2 | omission | and by my teeth and my eyes alone | and with them alone I eat, with my teeth, and with my eyes | ES 'con eso solo como con los dientes y con mis ojos': 'I eat' left out |
| check | popol-vuh-full/7 2 | person | take them out; help me | take them out; help them | ES 'sacadlos, ayudadlos': help them, not me |
| check | popol-vuh-full/8 1 | meaning | Lift it? I shall carry it | Lift it up! I shall carry it | ES '¡Levantadlo!': a command, not a question |
| check | popol-vuh-full/9 1 | meaning | go in after it from below | go in after it, upwards | ES 'vayas en su seguimiento para arriba': upwards, not from below |
| check | popol-vuh-full/9 1 | meaning | and it came out again | and then he came out | ES 'y salióse luego' after 'probó á entrar... el cangrejo iba subiendo': Sipacua comes out, then is asked if he caught it |
| check | popol-vuh-full/9 1 | meaning | it will be best to go in from above | it will be best to go in facing upwards | ES 'que luego entre para arriba': upwards, not from above |
| check | popol-vuh-full/9 1 | meaning | And then he went in from above | And then he went in facing upwards | ES 'Y luego entró para arriba': upwards (the mountain then falls on his chest) |
| check | popol-vuh-full/10 1 | meaning | Am I not [your servant]? | Am I not first? | ES '¿no soy primero?': am I not first; '[your servant]' is invented |
| check | popol-vuh-full/10 1 | meaning | Cabracan will long in his heart to eat it. | Cabracan has longed in his heart to eat it. | ES 'mucho deseó': past, not future |
| check | popol-vuh-full/11 2 | name | Ahalcana ("he who makes the dropsy") | Ahalsana ("he who makes the dropsy") | ES spells the name Ahalsana |
| check | popol-vuh-full/11 2 | name | Ahalpuh and Ahalcana | Ahalpuh and Ahalsana | ES 'de Ahalpuh y de Ahalsana' |
| check | popol-vuh-full/12 1 | person | But he did not answer them. | But they did not answer them. | ES "no les respondieron" is plural |
| check | popol-vuh-full/12 3 | meaning | the house where they shivered | the house where they knelt | ES "casa donde arrodillaban" (arrodillar = to kneel) |
| check | popol-vuh-full/12 3 | meaning | here you shall be broken | here you shall be snatched away | ES "seréis arrebatados" = carried off, not broken |
| check | popol-vuh-full/13 2 | meaning | Hold to the word, for it shall be done. | Hold to the word when it is done. | ES "concurrid á la palabra cuando sea hecha": a time clause, not a reason |
| check | popol-vuh-full/13 3 | meaning | the red dragon's-blood tree | the red scarlet-dye tree | ES "granapalo colorado": grana is the scarlet dye (cochineal); the source does not name dragon's blood |
| check | popol-vuh-full/13 3 | meaning | And then, while they were in amazement, the owl and the others who had taken the maiden went away. | And then the owl and the others who had taken the maiden went away amazed. | ES "se fueron admirados el tecolote y los demás": the owls are the amazed ones |
| check | popol-vuh-full/16 1 | meaning | they made their plans for the night | they made their plans in the night | ES "avisaron á la noche": the planning was done at night, not for the night |
| check | popol-vuh-full/16 2 | addition | they saw it reflected in the chile | they saw it in the chile | ES "lo vieron en el chile": no word for reflected |
| check | popol-vuh-full/18 1 | meaning | the other said to him, "What bit you, Patán?" | again it was said to him, "What bit you, Patán?" | ES "le dijo otra vez" = said again, not the other |
| check | popol-vuh-full/18 1 | meaning | the other said to him, "What bit you, Quicxiq?" | again it was said to him, "What bit you, Quicxiq?" | ES "le dijo otra vez" = said again, not the other |
| check | popol-vuh-full/18 1 | meaning | They saw the faces of all of them | They made known the faces of all of them | ES "A todos les manifestaron sus caras": they revealed them, not saw |
| check | popol-vuh-full/19 1 | meaning | which was shining when it arrived | which was shining when they arrived | "cuando llegaron" is plural: the messengers arrived, not the torch |
| check | popol-vuh-full/19 1 | meaning | They are already caught. | They are already beaten. | "ya están ganados" = they are beaten |
| check | popol-vuh-full/19 1 | meaning | Where shall we put this ball of ours | Where shall we throw this ball of ours | "Dónde echaremos" = throw (as the rest of the passage) |
| check | popol-vuh-full/19 1 | meaning | In no way; you will throw yours, | By no means shall you throw this one of yours, | "De ninguna suerte está vuestra echaréis": a refusal; the negation was detached, reversing the sense |
| check | popol-vuh-full/19 1 | meaning | the flowers they cut with their teeth | the flowers they picked with their teeth | "las flores que cojían con los dientes": took, not cut |
| check | popol-vuh-full/19 1 | meaning | those we have beaten are to come at once | what we have won is to come at once | "vengan lo que hemos ganado": neuter "what we have won" (the flowers) |
| check | popol-vuh-full/20 3 | meaning | put the head in the ball court | put the head in the cemetery | "poner la cabeza al cementerio" |
| check | popol-vuh-full/21 1 | omission | "Darken it again." | "Make your mark again, and let it grow dark." | "otra vez señala y obscúrese": "señala" dropped |
| check | popol-vuh-full/21 1 | meaning | four times the old vulture darkened it | four times the old vulture made his mark | "cuatro veces señalo el viejo zapilote" |
| check | popol-vuh-full/21 1 | meaning | "Yes, it will be good," they said, when Hun-ahpu was made. | "Yes, it will be good," they said, "when Hun-ahpu is made." | "estará bueno, dijeron, cuando sea hecho": still future, part of the speech |
| check | popol-vuh-full/21 1 | meaning | stay there in the ball court | stay there in the cemetery | "estáte allí en el cementerio" |
| check | popol-vuh-full/21 2 | meaning | the head of Hun-ahpu was in the ball court | the head of Hun-ahpu was in the cemetery | "en el cementerio" |
| check | popol-vuh-full/21 2 | person | "Now you are beaten; | "Now they are beaten; | "ya fueron ganados" is third person plural |
| check | popol-vuh-full/21 2 | meaning | it passed over the ball court | it passed over the cemetery | "pasó sobre el cementerio" |
| check | popol-vuh-full/21 2 | meaning | set the turtle over the ball court | set the turtle over the cemetery | "sentar la tortuga sobre el cementerio" |
| check | popol-vuh-full/21 2 | meaning | smashing to pieces in the ball court | smashing to pieces in the cemetery | "haciéndose pedazos al cementerio" |
| check | popol-vuh-full/22 2 | name | called Xulu and Pacam, who were | called Xulupacam, who were | Ximénez spells the name "Xulupacam" |
| check | popol-vuh-full/22 2 | meaning | like a pit in the ground, like an oven, | like a pit in the ground, like theirs, | "como hoyo en la tierra, como la de ellos": no oven |
| check | popol-vuh-full/22 2 | name | called Xulu and Pacam, to whom | called Xulupacam, to whom | "llamaron á Xulupacam, á quien" |
| check | popol-vuh-full/23 1 | grammar | , were what they danced. | : that was what they danced. | "era lo que bailaban"; "what they did was little: only ..., were" is garbled |
| check | popol-vuh-full/23 1 | omission | Dance, and first do that cutting | Dance and speak, and first do that cutting | "bailad y hablad primero": "hablad" missing |
| check | popol-vuh-full/23 2 | meaning | a desire came upon the lords, their ruin, from this dance | a desire came upon the lords, their despair, from this dance | "les vino en deseo su desesperación á los Señores de este su baile": desperation, not ruin |
| check | popol-vuh-full/23 2 | meaning | made themselves known before all | praised themselves before all | "se alabaron ante todos": praised/boasted |
| check | popol-vuh-full/24 1 | meaning | and the vines. | and the ropes. | "los mecates": cords/ropes, not vines |
| check | popol-vuh-full/24 2 | meaning | their leave-taking | their counsel | "así fué su avisamiento": counsel/admonition, not a farewell |
| check | popol-vuh-full/25 1 | meaning | those who will sustain us to be made | those we will sustain to be made | "de ser hechos los sustentados nuestros": the ones sustained by us, direction reversed |
| check | popol-vuh-full/26 1 | omission | made men, in their image, | made men, or in their image, | "hechos hombres ó á su imagen" |
| check | popol-vuh-full/27 1 | name | Nihaibab | Nihaybab | Ximénez spells it "Nihaybab" |
| check | popol-vuh-full/27 1 | meaning | you god, sky and earth | you idol, sky and earth | "tú ídolo": "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/28 1 | meaning | gods of wood and stone | idols of wood and stone | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/28 2 | meaning | to get the gods. | to get the idols. | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/28 2 | meaning | the gods came out | the idols came out | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/28 2 | meaning | come out was the god Tohil | come out was the idol Tohil | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/28 2 | meaning | then the god Avilix | then the idol Avilix | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/28 2 | meaning | then the god Hacavitz | then the idol Hacavitz | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/28 2 | meaning | the name of the god that | the name of the idol that | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/28 2 | meaning | so the god of the people | so the idol of the people | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/28 2 | meaning | is also the god Tohil | is also the idol Tohil | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/28 2 | meaning | whose god likewise | whose idol likewise | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/28 3 | meaning | because the god of all of them | because the idol of all of them | "era uno su ídolo de todos": "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/28 3 | meaning | the name of their god was | the name of their idol was | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/29 1 | meaning | where the god Tohil was | where the idol Tohil was | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/29 1 | meaning | who was the god of the people | who was the idol of the people | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/29 1 | meaning | then the god spoke | then the idol spoke | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/29 1 | meaning | "God, you are our sustenance | "Idol, you are our sustenance | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/29 1 | meaning | our food, you, god!" | our food, you, idol!" | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/29 1 | meaning | I am your god when | I am your idol when | "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/29 2 | meaning | "Ah, god, we are | "Ah, idol, we are | "¡ah, ídolo!": "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/29 2 | meaning | This truly is your god, | This truly is your idol, | "vuestro ídolo": "ídolo(s)": idol, not "god" |
| check | popol-vuh-full/32 1 | meaning | yet they seemed despairing about the god | and they do not appear, and are despairing for the idol | ES 'y no parecen y están desesperados para el ídolo': the negation is lost ('no parecen'), not 'they seemed' |
| check | popol-vuh-full/33 2 | meaning | the men were not many then, but were few | the men were not big then, but were small | ES 'no eran grandes los hombres entonces, sino que eran pequeños': size, not number |
| check | popol-vuh-full/34 1 | person | through all the peoples who are ours | through all the peoples who are yours | ES 'por todos los pueblos suyos', same 'suyos' as 'we are yours' just before |
| check | popol-vuh-full/34 1 | meaning | The deer's hide will be left behind | The deer's hair will be left behind | ES 'será dejada la lana del venado': lana is the hair/wool, not the hide |
| check | popol-vuh-full/34 1 | addition | the deer [the men] were each on his own mountain | the deer were each on their own mountain | ES 'los venados cada uno en su cerro': no gloss 'the men' in Ximénez |
| check | popol-vuh-full/35 1 | meaning | these deaths of our people, who are killing us one by one? | these deaths of the people, who are killing us one by one? | ES 'las muertes del pueblo, que de uno en uno nos van matando': the people are the killers; 'our people' is not in the source and reverses it |
| check | popol-vuh-full/36 1 | meaning | And the peoples from whom they were killing went far off to the top of a mountain | And the peoples went far off to the top of a mountain, away from where they were being killed | ES 'se fueron lejos á lo alto de un cerro los pueblos de adonde los mataban'; the English is garbled |
| check | popol-vuh-full/36 2 | meaning | these upstarts of the Quiché | these additions of the Quiché | ES 'estas añadiduras de los Quichées': additions, not 'upstarts' |
| check | popol-vuh-full/36 2 | meaning | And these upstarts of ours are few | And these additions of ours are few | ES 'esta nuestra añadidura son pocos' |
| check | popol-vuh-full/36 2 | grammar | Or is this great anger of Tohil | Or is this a great anger of Tohil | ES 'ó si es grande enojo este del Tohil'; the question is garbled without the article |
| check | popol-vuh-full/37 2 | addition | , for all the soldiers stayed awake on the road | ; instead all the soldiers stayed awake on the road | ES 'no llegaron sino que en el camino velaron': 'sino que', no 'for' |
| check | popol-vuh-full/37 2 | meaning | and set them all around the town | and they went about all around the town | ES 'y se anduvieron á la redonda del pueblo': they went around, not were set |
| check | popol-vuh-full/38 1 | meaning | "They are not many," the spies said | "The lookouts are not many," they said | ES 'Las espías no son muchas, dijeron': the lookouts are the ones said to be few |
| check | popol-vuh-full/38 2 | meaning | And it was not those whom they pursued with all their heart who died | And those who pursued with all their heart did not die | ES 'no murieron aquellos que de todo su corazón perseguían': the pursuers did not die |
| check | popol-vuh-full/39 1 | meaning | then they burned offerings before the memorial | then they cut before the memorial | ES 'luego cortaron ante la memoria de sus padres': no burning or offerings in the source |
| check | popol-vuh-full/40 2 | omission | the sign of the greatness of the great lords | the sign of the greatness and of the great lords | ES 'señal de la grandeza y grandes Señores' |
| check | popol-vuh-full/40 3 | addition | when the others passed | when they passed | ES 'cuando pasaron': no 'the others' |
| check | popol-vuh-full/41 1 | meaning | of kings and lords did so: | of kings and lords, I mean: | Source 'la cuarta generación de reyes y Señores dijo:' introduces the names (dijo, evidently for digo); nothing says 'did so' |
| check | popol-vuh-full/42 1 | name | Ahpop, Ahpop-camba, 2. | Ahpop-Ahpop-camba, 2. | Source gives 'Ahpop-Ahpop-camba' as the single first of the nine |
| check | popol-vuh-full/45 1 | omission | of the people of Caviquib, was | of the people of Caviquib-Avilix, was | Source 'Tohil de los de Caviquib-avilix'; 'avilix' dropped |
| slant | popol-vuh-full/11 2 | meaning | But this was before Hun-batz and Hun-choven were defeated | But this was after Hun-batz and Hun-choven were defeated | ES "pero esto fué después de ser vencidos": después = after, not before |
| slant | popol-vuh-full/24 1 | slant | the enlightened vassals do not belong to you | the illustrious vassals do not belong to you | ES "vasallos esclarecidos": esclarecido = illustrious/noble; "enlightened" reads in a spiritual sense the Spanish does not state |
| slant | popol-vuh-full/24 2 | slant | by all the enlightened sons and vassals | by all the illustrious sons and vassals | ES "esclarecidos hijos vasallos": illustrious, as in 24:1; "enlightened" adds a spiritual sense |
| slant | popol-vuh-full/27 1 | slant | spent their time only in praying | spent their time only in asking | ES "solo se entretenían en pedir": pedir = ask/petition; "praying" adds devotional framing (the invocation follows and speaks for itself) |
| slant | popol-vuh-full/30 1 | slant | their god was called Chamalcan | their idol was called Chamalcan | ES "su ídolo se llamaba Chamalcan"; ruling: ídolo = idol |
| slant | popol-vuh-full/30 1 | slant | this was what the god had spoken of | this was what the idol had spoken of | ES "lo que habia dicho el ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/30 1 | slant | the place the god came from | the place the idol came from | ES "adonde vino el ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/30 1 | slant | thanksgiving before the god | thanksgiving before the idol | ES "vuestro agradecimiento ante el ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/34 1 | slant | this they burned before Tohil, their god | this they burned before Tohil, their idol | ES "quemaron ante el Tohil, su ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/34 1 | addition | giving them direction, and the gods said: | giving them direction, and they said: | ES "y dijeron:" has no "gods"; adding the title tilts the speakers (Tohil, Avilix, Hacavitz) toward divinity where Ximénez calls them idols |
| slant | popol-vuh-full/34 1 | slant | when they brought the blood to the god | when they brought the blood to the idol | ES "cuando le traian la sangre al ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/37 2 | slant | Tohil shall be our god | Tohil shall be our idol | ES "el Tohil será nuestro ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/41 1 | slant | began to be sacrificed before the god | began to be sacrificed before the idol | ES "sacrificar á los de Ylocab ante el ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/41 1 | slant | men being sacrificed before the god | men being sacrificed before the idol | ES "ser los hombres sacrificados ante el ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/41 1 | slant | the god began to be held in awe | the idol began to be held in awe | ES "empezó á ser tenido el ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/43 1 | slant | when the house of the god | when the house of the idol | ES "cuando se hizo la casa del ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/43 1 | slant | nor did these build the house of the god | nor did these build the house of the idol | ES "ni estos hicieron la casa del ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/45 2 | slant | in your presence, you god! | in your presence, you idol! | ES "solo haya paz en tu presencia, tú ídolo!"; ruling: ídolo = idol (as "you idol" in 27:1) |
| slant | popol-vuh-full/16 2 | slant | the road to the ball court, the place where | the road to the cemetery, or the place where | ES "camino del cementerio, ó lugar donde jugaban su pelota"; ruling: cementerio = cemetery (Ximénez glosses it himself) |
| slant | popol-vuh-full/17 1 | slant | to play ball in the ball court | to play ball in the cemetery | ES "á jugar á la pelota al cementerio"; ruling: cementerio = cemetery |
| slant | popol-vuh-full/17 1 | slant | cleaned the ball court of their fathers | cleaned the cemetery of their fathers | ES "limpiaron el cementerio de sus padres"; ruling: cementerio = cemetery |
| slant | popol-vuh-full/17 1 | slant | call my grandsons at the ball court | call my grandsons at the cemetery | ES "llamar á mis nietos al cementerio"; ruling: cementerio = cemetery |
| slant | popol-vuh-full/17 1 | slant | it came over the ball court | it came over the cemetery | ES "llegó sobre el cementerio"; ruling: cementerio = cemetery |
| slant | popol-vuh-full/17 1 | slant | on the parapet of the ball court | on the parapet of the cemetery | ES "sobre las almenas del cementerio"; ruling: cementerio = cemetery |
| slant | popol-vuh-full/31 2 | slant | And now the god spoke to them: | And now the idol spoke to them: | ES "ahora les dijo el ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/32 1 | slant | took up their gods on their backs | took up their idols on their backs | ES "tomaron cargados sus ídolos"; ruling: ídolo = idol |
| slant | popol-vuh-full/32 1 | slant | there the god Hacavitz stayed | there the idol Hacavitz stayed | ES "estuvo el ídolo Hacabitz"; ruling: ídolo = idol |
| slant | popol-vuh-full/32 1 | slant | Mahucutah stayed with his god | Mahucutah stayed with his idol | ES "Mahucutah con su ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/32 1 | slant | where the gods of Tanub and Ylocab were | where the idols of Tanub and Ylocab were | ES "estaban los ídolos Tanub y Ylocab"; ruling: ídolo = idol |
| slant | popol-vuh-full/32 1 | slant | where the god of Tanub was | where the idol of Tanub was | ES "estuvo el ídolo del Tanub"; ruling: ídolo = idol |
| slant | popol-vuh-full/32 1 | slant | where the god of Ylocab was | where the idol of Ylocab was | ES "estaba su ídolo de los de Ylocab"; ruling: ídolo = idol |
| slant | popol-vuh-full/32 1 | slant | now our gods are put away | now our idols are put away | ES "están nuestros ídolos metidos"; ruling: ídolo = idol |
| slant | popol-vuh-full/32 1 | slant | over all the gods of the peoples | over all the idols of the peoples | ES "sobre todos los ídolos de los pueblos"; ruling: ídolo = idol |
| slant | popol-vuh-full/33 2 | slant | then the gods Tohil, Avilix and Hacavitz turned to stone | then the idols Tohil, Avilix and Hacavitz turned to stone | ES "se hicieron piedra los ídolos Tohil, Avilix y Hacabitz"; ruling: ídolo = idol |
| slant | popol-vuh-full/33 2 | slant | also the gods of the puma | also the idols of the puma | ES "los ídolos del león"; ruling: ídolo = idol |
| slant | popol-vuh-full/33 2 | slant | Tohil is the god of those of Yaqui | Tohil is the idol of those of Yaqui | ES "es Tohil su ídolo de los de Yaqui"; ruling: ídolo = idol |
| slant | popol-vuh-full/33 2 | slant | Tanub with their god, who | Tanub with their idol, who | ES "con su ídolo que así mismo era Tohil"; ruling: ídolo = idol |
| slant | popol-vuh-full/33 2 | slant | the name of the god of the three tribes | the name of the idol of the three tribes | ES "el nombre del ídolo de las tres tribus"; ruling: ídolo = idol |
| slant | popol-vuh-full/33 2 | slant | the name of the god of the people of Rabinal | the name of the idol of the people of Rabinal | ES "el nombre del ídolo de los de Rabinal"; ruling: ídolo = idol |
| slant | popol-vuh-full/33 2 | slant | because the name of their god was different | because the name of their idol was different | ES "era diferente el nombre de su ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/33 2 | slant | is the name of their god, and | is the name of their idol, and | ES "es el nombre de su ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/33 2 | slant | Like their god, they took | Like their idol, they took | ES "Así como su ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/33 2 | slant | was changed with the god: | was changed with the idol: | ES "el ídolo se le trocó su idioma"; ruling: ídolo = idol |
| slant | popol-vuh-full/33 2 | slant | when their god was given them | when their idol was given them | ES "cuando se les dio su ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/33 2 | slant | the names of the gods were in order | the names of the idols were in order | ES "los nombres de los ídolos"; ruling: ídolo = idol |
| slant | popol-vuh-full/35 1 | slant | elbows before the god and smeared | elbows before the idol and smeared | ES "los codos ante el ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/36 2 | slant | Tohil to be our god in slavery | Tohil to be our idol in slavery | ES "será nuestro idolo él Tohil en esclavitud"; ruling: ídolo = idol |
| slant | popol-vuh-full/42 1 | slant | built the house of the god | built the house of the idol | ES "hicieron la casa del ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/44 2 | slant | nor did any have a different god | nor did any have a different idol | ES "ni tenia diferente ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/45 1 | slant | the name of the house of the god; | the name of the house of the idol; | ES "el nombre de la casa del ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/45 1 | slant | named with the name of the god. | named with the name of the idol. | ES "del nombre del ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/45 1 | slant | the house of the god of the people of Ahan-Quiché | the house of the idol of the people of Ahan-Quiché | ES "la casa del ídolo de los de Ahan-quiche"; ruling: ídolo = idol |
| slant | popol-vuh-full/45 1 | slant | mortified themselves before the god | mortified themselves before the idol | ES "se quebrantaban ante el ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/45 1 | slant | copal before the god Tohil | copal before the idol Tohil | ES "quemaban copal ante el ídolo Tohil"; ruling: ídolo = idol |
| slant | popol-vuh-full/45 1 | slant | fasting in the house of the god | fasting in the house of the idol | ES "ayunando en la casa del ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/45 1 | slant | petitions they made before the god | petitions they made before the idol | ES "que pedían ante el ídolo"; ruling: ídolo = idol |
| slant | popol-vuh-full/11 2 | slant | was the underworld | was hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/11 2 | slant | to the underworld, | to hell, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/11 2 | slant | of the underworld. | of hell. | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/11 2 | slant | of the underworld said. | of hell said. | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/11 2 | slant | of the underworld, | of hell, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/11 2 | slant | of the underworld wanted | of hell wanted | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/11 2 | slant | to the underworld. | to hell. | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 1 | slant | of the underworld. | of hell. | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 1 | slant | from the underworld | from hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 1 | slant | to the underworld | to hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 1 | slant | lords of the underworld, | lords of hell, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 1 | slant | those of the underworld, | those of hell, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 1 | slant | of the underworld began | of hell began | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 1 | slant | of the underworld laughed | of hell laughed | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 1 | slant | of the underworld were | of hell were | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 2 | slant | of the underworld | of hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 3 | slant | of the underworld was | of hell was | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 3 | slant | of the underworld had, | of hell had, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 3 | slant | of the underworld, | of hell, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 3 | slant | of the underworld when | of hell when | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/12 3 | slant | of the underworld ordered | of hell ordered | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/13 3 | slant | of the underworld smelled | of hell smelled | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/13 3 | slant | of the underworld were | of hell were | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/14 1 | slant | in the underworld | in hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/15 2 | slant | to the underworld | to hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/16 1 | slant | in the underworld | in hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/17 1 | slant | of the underworld heard | of hell heard | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/17 1 | slant | of the underworld arrived, | of hell arrived, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/17 1 | slant | to the underworld | to hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/17 1 | slant | of the underworld have | of hell have | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/17 1 | slant | from the underworld | from hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/18 1 | slant | to the underworld, | to hell, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/18 1 | slant | into the underworld | into hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/18 1 | slant | of the underworld intended; | of hell intended; | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/18 1 | slant | to the underworld: | to hell: | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/18 1 | slant | of the underworld were, | of hell were, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/18 1 | slant | of the underworld wanted | of hell wanted | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/18 1 | slant | of the underworld. | of hell. | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/18 1 | slant | of the underworld thought | of hell thought | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | of the underworld to | of hell to | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | those of the underworld. "By | those of hell. "By | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | those of the underworld said, "It | those of hell said, "It | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | those of the underworld. "Not | those of hell. "Not | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | said those of the underworld. "Very | said those of hell. "Very | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | of the underworld threw | of hell threw | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | of the underworld saw | of hell saw | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | of the underworld, | of hell, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | those of the underworld said, "What | those of hell said, "What | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | those of the underworld. "We | those of hell. "We | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | of those of the underworld were glad | of those of hell were glad | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | and those of the underworld were glad | and those of hell were glad | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | those of the underworld. "Where | those of hell. "Where | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | by those of the underworld. "Very | by those of hell. "Very | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | those of the underworld. These | those of hell. These | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | of the underworld: | of hell: | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | those of the underworld were beaten; | those of hell were beaten; | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/19 1 | slant | those of the underworld were dismayed, | those of hell were dismayed, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/20 1 | slant | of the underworld wanted: | of hell wanted: | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/20 1 | slant | lord of the underworld said, | lord of hell said, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/20 1 | slant | those of the underworld said, | those of hell said, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/20 2 | slant | of the underworld | of hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/20 3 | slant | of the underworld | of hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/21 2 | slant | of the underworld threw | of hell threw | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/21 2 | slant | those of the underworld went after | those of hell went after | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/21 2 | slant | those of the underworld went to | those of hell went to | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/21 2 | slant | of the underworld came, | of hell came, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/21 2 | slant | of the underworld said, | of hell said, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/21 2 | slant | of the underworld by | of hell by | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/22 2 | slant | of the underworld, | of hell, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/22 2 | slant | in the underworld | in hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/22 2 | slant | of the underworld ask | of hell ask | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/22 2 | slant | of the underworld have | of hell have | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/22 2 | slant | of the underworld made | of hell made | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/22 2 | slant | of the underworld were | of hell were | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/23 1 | slant | those of the underworld, | those of hell, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/23 1 | slant | of the underworld; | of hell; | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/23 1 | slant | of the underworld watched | of hell watched | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/23 1 | slant | those of the underworld were | those of hell were | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/23 1 | slant | of the underworld. | of hell. | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/23 1 | slant | lords of the underworld, | lords of hell, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/23 1 | slant | of the underworld came | of hell came | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/23 1 | slant | lords of the underworld were | lords of hell were | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/23 2 | slant | of the underworld, | of hell, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/23 2 | slant | of the underworld was | of hell was | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/23 2 | slant | of the underworld. | of hell. | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/24 1 | slant | of the underworld fell | of hell fell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/24 1 | slant | of the underworld, | of hell, | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/24 1 | slant | those of the underworld. And | those of hell. And | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/24 1 | slant | of the underworld; | of hell; | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/24 1 | slant | defeated those of the underworld. | defeated those of hell. | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/24 2 | slant | of the underworld | of hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/29 2 | slant | of the underworld | of hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/29 2 | slant | from the underworld | from hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| slant | popol-vuh-full/43 1 | slant | to the underworld | to hell | ES "infierno"; ruling: the English says what Ximénez's Spanish says (infierno = hell) |
| xfam | popol-vuh-full/20 3 | name | cut off by Camazotz | cut off by Gamazotz | ES 'cortada su cabeza por el Gamazotz'; names are kept as Ximenez spells them |
| slant | popol-vuh-full/3 2 | meaning | one again who will sustain and nourish us, who will call on us | one again sustained and fed, who will call on us | ES 'otra vez sustentado y alimentado que nos invoque': sustentado y alimentado are passive participles (sustained and fed), as the ruler found for the same reversal in chapter 25 (#59) |
| slant | popol-vuh-full/3 2 | meaning | whether this is the one who is to sustain and nourish, | whether this is the one who is to be sustained and fed, | ES 'si es este el que se ha de sustentar y alimentar': the one who is to be sustained and fed, as #59 |
| final | popol-vuh-full/1 2 | person | we shall bring it out | we shall bring them out | ES "los sacaremos" is plural (the stories) |
| final | popol-vuh-full/2 2 | person | The mountains were made by miracle and wonder alone | The mountain was made by miracle and wonder alone | ES "el cerro fué hecho" is singular |
| final | popol-vuh-full/2 2 | person | sprang up on their face | sprang up on its face | ES "en su faz", referring to the singular "el cerro" |
| final | popol-vuh-full/3 2 | meaning | tell us your news | tell our news | ES "decid nuestra nueva": "our" news, not "your" |
| final | popol-vuh-full/5 1 | addition | to rise above everything | to surpass | ES "solo deseó la grandeza y sobrepujar": no "everything" |
| final | popol-vuh-full/6 1 | person | the mountains called Hun-ahpu-pecul, Yaxcanul-mucamob and Hulisnab appeared already made | the mountain called Hun-ahpu-pecul, Yaxcanul-mucamob, Hulisnab appeared already made | ES "amaneció hecho el cerro llamado ..." is singular |
| final | popol-vuh-full/10 1 | meaning | Hun-ahpu and Xbalanque say that they | Hun-ahpu and Xbalanque said that they | ES "decian" is past, "said" |
| final | popol-vuh-full/10 1 | grammar | buried in the earth. (Great and wise is the Creator,) when | buried in the earth (great and wise is the Creator) when | ES runs on, "ha de ser enterrado, (es grande sabio el criador) cuando fueron sacadas á luz"; the full stop leaves the "when" clause dangling |
| final | popol-vuh-full/10 1 | addition | to tell all the deeds | to tell the deeds | ES "contar las obras": no "all" |
| final | popol-vuh-full/11 2 | meaning | "the flying eel" | "the flying litter" | ES "angurilla voladora": a form of "angarilla" (litter, hand-barrow); eel would be "anguila" |
| final | popol-vuh-full/11 2 | meaning | "he who makes the dropsy" | "he who makes the watery matter" | ES "aguadija" is the watery humour from sores, not dropsy |
| final | popol-vuh-full/15 2 | addition | knew of the twins' birth | knew of their birth | ES "sabían su nacimiento": no "twins" |
| final | popol-vuh-full/16 1 | addition | stretching their hands and feet before their grandmother and rubbing them | of their hands and feet before their grandmother, and rubbed them | ES "enbalde creian su trabajo de sus manos y pies ante su abuela, y las refregaban": nothing about stretching |
| final | popol-vuh-full/16 1 | meaning | all the animals passed in front of | all the animals stood before | ES "todos se pararon los animales por delante": stood/stopped, not passed |
| final | popol-vuh-full/18 1 | person | said Cuchumaquic, when it bit the seventh, who said "Ow!" "What has bitten you, Ahalpuh?" | it was said, when it bit the seventh, who said "Ow!" "What has bitten you, Ahalpuh?" said Cuchumaquic. | Source puts "dijo Cuchumaquic" after "¿qué te ha mordido, Ahalpuh?"; the question before is only "dijo" |
| final | popol-vuh-full/21 1 | addition | and so his head would be bone as before | and likewise his head would be bone | "así mismo sera hueso su cabeza"; "as before" is not in the source |
| final | popol-vuh-full/25 2 | meaning | , which were brought from Paxil | , and how they were brought from Paxil | "y como se traían de Paxil": the animals showed how they were brought |
| final | popol-vuh-full/26 1 | meaning | we have feeling | we have taste | "tenemos gusto" (the sense of taste) |
| final | popol-vuh-full/28 2 | addition | hanging on the back of Balam-quitzé, who carried him | whom Balam-quitzé carried hanging | "pendiente que lo llevaba Balam-quitzé"; "on the back" is not in the source |
| final | popol-vuh-full/33 2 | meaning | Why, we have seen the sun; why, the dawn has come for us! | To what end have we now seen the sun, and to what end has the dawn now come for us? | "¿á qué ya vimos al sol, y qué ya nos amaneció?" is a lamenting question, not an exclamation |
| final | popol-vuh-full/34 1 | meaning | where their wives or women went about | where their wives or females went about | "sus mugeres ó hembras": hembras are females; "women" only repeats "wives" |
| final | popol-vuh-full/36 1 | addition | and the four kept their children safe | and they kept their children safe | "y libraron á sus hijos": the source does not say "the four" |
| final | popol-vuh-full/36 5 | addition | a temptation for the three | a temptation for them | ES "que hubiese sido tentación de ellos": no number is given |
| final | popol-vuh-full/36 5 | meaning | that Balam-quitzé, Balam-acab and Mahucutah, the naguals of men, fell | that Balam-quitzé, Balam-acab and Mahucutah fell through the naguals of men | ES "que cayesen por los naguales de los hombres aquel Balam-quitzé...": the naguals belong to those men; the men are not themselves "the naguals of men" |
| final | popol-vuh-full/37 2 | meaning | their silver jewels | their silver jades | ES "sus chalchigüites de plata": chalchigüites, rendered "jades" elsewhere in this verse |
| final | popol-vuh-full/43 1 | meaning | and so, little by little, all | and so, more or less, all | ES "y así á poco mas ó menos": "more or less", not "little by little" |
| pass2 | popol-vuh-full/2 2 | meaning | And they say that they consulted | And they said that they consulted | ES "dijeron que consultaron": past "they said", not a present hearsay "they say" |
| pass2 | popol-vuh-full/2 2 | meaning | And they say that the earth was formed | And they said that the earth was formed | ES "dijeron que se formó la tierra por ellos": "they said" |
| pass2 | popol-vuh-full/3 1 | meaning | They say that they discussed it | They said that they discussed it | ES "dijeron que lo consultaron y parlaron": "they said" |
| pass2 | popol-vuh-full/3 2 | addition | do not just make 'yol, yol'; do not merely cry out, but speak | do not make 'yol, yol'; do not cry out; speak | ES "no hagáis 'yol, yol'; no gritéis, hablad": "just" and "merely" are added and soften the two prohibitions |
| pass2 | popol-vuh-full/3 2 | meaning | though we are their Formers | for we are their Formers | ES "porque somos nosotros sus formadores": causal "porque", not concessive "though" |
| pass2 | popol-vuh-full/3 2 | meaning | They say that it was formed | They said that it was formed | ES "dijeron que fué formado": "they said" |
| pass2 | popol-vuh-full/3 2 | meaning | They say that they held council again | They said that they held council again | ES "dijeron que consultaron otra vez": "they said" |
| pass2 | popol-vuh-full/3 2 | meaning | And they say that they began | And they said that they began | ES "dijeron que empezaron á adivinar": "they said" |
| pass2 | popol-vuh-full/4 1 | meaning | for your faces, so that you might be well liked | before your faces, and you might have been well liked | ES "en vuestras caras y fuerais bien quistos": plain "y", not a purpose "so that"; "en vuestras caras" is before/in your faces |
| pass2 | popol-vuh-full/4 1 | meaning | Perhaps you would not be dying now if you had looked to yourselves. | Perhaps you would not have died now; why did you not look to yourselves? | ES "¿Quizás no hubierais muerto ahora; porque no mirasteis por vosotros?": a question (why did you not look out for yourselves), made into a conditional statement |
| pass2 | popol-vuh-full/8 1 | meaning | an arm's length of tunnel, in which | making an arm off the pit, in which | 'un brazo hizo de hoyo' is a side arm (branch) of the pit, not a length of one arm |
| pass2 | popol-vuh-full/8 1 | meaning | Do you not hear my voice? I hear your echo | You do not hear my voice, and I hear your echo | 'no ois mi voz, y yo os oigo el eco' is printed as a statement, not a question |
| pass2 | popol-vuh-full/9 1 | meaning | and how he too was defeated | and how once again he was defeated | 'y que otra vez fué vencido': 'otra vez' is again, not 'he too' |
| pass2 | popol-vuh-full/9 1 | meaning | What wounded their hearts was the killing | And it seemed an affront to their hearts, the killing | 'Y esto les pareció desprecio en su corazón': it seemed to them contempt/affront, not a wound |
| pass2 | popol-vuh-full/9 1 | meaning | made an image of a crab out of a leaf | made an image of a crab, and from a leaf | 'hicieron una imagen de cangrejo y de una hoja ... hicieron las manos': the leaf is for the claws, not the whole image |
| pass2 | popol-vuh-full/9 1 | grammar | called ec; they made the crab's big claws from it, | called ec, they made the crab's big claws, | follows the previous fix: 'de una hoja ... hicieron las manos grandes del cangrejo' |
| pass2 | popol-vuh-full/10 1 | addition | Raxa-caculha spoke, and they say that they spoke to | Raxa-caculha said that they spoke to | 'dijeron que hablaron': one saying and one speaking; 'spoke, and they say' is doubled |
| pass2 | popol-vuh-full/10 1 | grammar | shall overcome him; and they smeared | shall overcome him." And they smeared | 'y la tierra le untaron ellos' is narration; the boys' speech has to close before it |
| pass2 | popol-vuh-full/10 1 | grammar | brought to light." This | brought to light. This | closing quote moved earlier (previous line) |
| pass2 | popol-vuh-full/11 2 | meaning | to give them sores on their legs | to give them pus in their legs | 'darles materias en sus piernas': materias is pus, as in the gloss of Ahalpuh |
| pass2 | popol-vuh-full/14 1 | meaning | and this is what I carry | and so does this that I carry | ES "soy de Hun-hun-ahpu y esto que traigo": she and what she carries both belong to Hun-hun-ahpu |
| pass2 | popol-vuh-full/14 1 | addition | that she may come | that the guardian may come | ES "al que guarda el bastimento para que venga" gives no female; "she" is added |
| pass2 | popol-vuh-full/15 3 | meaning | What is this that has happened to us, brothers? | How is it that we were told this, brothers? | ES "¿cómo se nos ha dicho esto, hermanos nuestros": being told, not something happening |
| pass2 | popol-vuh-full/16 1 | meaning | they gave orders to an animal | they gave word to an animal | ES "avisaron á un animal": told/notified, not ordered |
| pass2 | popol-vuh-full/16 1 | meaning | they made their plans in the night | they gave word in the night | ES "avisaron á la noche": gave notice, not made plans (the counsel is the next clause) |
| pass2 | popol-vuh-full/17 2 | meaning | are alive. Grandmother, and you, mother, do not weep | are alive, grandmother. And you, mother, do not weep | ES "diréis que están vivos tus nietos, abuela, y vos, madre, no lloréis": "grandmother" addresses the first clause; only the mother is told not to weep |
| pass2 | popol-vuh-full/17 2 | meaning | did not plant them in the fields | did not plant them in the wild | ES "no las sembraron en el monte": wild/wooded land, not fields |
| pass2 | popol-vuh-full/18 1 | meaning | what bit you?" "I don't know | who bit you?" "I don't know | ES "¿quién te mordió?": who, not what |
| pass2 | popol-vuh-full/19 1 | meaning | though they have burned all night | after they have burned all night | ES "habiendo ardido toda la noche" (having burned all night); "though" adds a concession |
| pass2 | popol-vuh-full/19 1 | meaning | Strange are their faces, and strange are their ways | Different are their faces, and different are their ways | ES "diversa es su cara, y diversas son sus costumbres": diverse/different, not strange |
| pass2 | popol-vuh-full/19 1 | omission | knives of obsidian (chay) | knives of chay (lime?) | ES "navajas de chay, (cal?)": the parenthetical query "(cal?)" is dropped and "obsidian" is supplied in its place |
| pass2 | popol-vuh-full/20 3 | meaning | like Chaquitzam, which was their killer | and their slaughter was like Chaquitzam | ES "así como Chaquitzam era su matanza": matanza is slaughter/killing, not a killer |
| pass2 | popol-vuh-full/21 2 | meaning | and Hun-ahpu only crouched | and likewise Hun-ahpu crouched | ES "y asi mismo se encogía Hun-ahpu": "así mismo" is likewise, not "only" |
| pass2 | popol-vuh-full/22 2 | meaning | they sent for two diviners | they sent two diviners | ES "enviaron dos adivinos": sent them, not sent for them |
| pass2 | popol-vuh-full/22 2 | meaning | 'Would it be good to throw their bones | 'Would it not be good to throw their bones | ES "No será bueno que echemos sus huesos en la barranca": the negation of the question is lost |
| pass2 | popol-vuh-full/22 2 | addition | this sweet drink of ours | this sweet of ours | ES "este nuestro dulce": no "drink" |
| pass2 | popol-vuh-full/22 2 | meaning | they stretched out their arms | they stretched out their hands | ES "se tendieron las manos": hands, not arms |
| pass2 | popol-vuh-full/24 2 | addition | sons and vassals | vassal sons | ES "esclarecidos hijos vasallos" has no "and": one group, vassal sons. |
| pass2 | popol-vuh-full/25 1 | omission | for everything to be completed | for everything, everything, to be completed | ES "se acabe de perfeccionar todo, todo": the repetition is dropped. |
| pass2 | popol-vuh-full/25 2 | meaning | which was a paradise | which was paradise | ES "que era el paraíso": definite, paradise itself, not one paradise among several. |
| pass2 | popol-vuh-full/25 2 | meaning | and food and drink went in | and they went in as food and drink | ES "y entraron de comida y bebida": the nine drinks entered as food and drink. |
| pass2 | popol-vuh-full/25 2 | meaning | they set about creating | they began to talk of creating | ES "pusieron en plática el criar": they discussed creating; they had not yet set about it. |
| pass2 | popol-vuh-full/26 2 | meaning | with these now | with these again | ES "¿qué haremos otra vez con estos?": "again", not "now". |
| pass2 | popol-vuh-full/27 1 | meaning | carried out the plan | made the decision | ES "tomaron el consejo": they took the counsel or decision; nothing about carrying out a plan. |
| pass2 | popol-vuh-full/29 2 | addition | by twisting it in his sandal | by twisting round in his sandal | ES "dando vueltas en su zapato": turning round in his shoe; no object "it". |
| pass2 | popol-vuh-full/29 3 | meaning | Have you no pity on us, who ask for a little fire? | You have no pity on us, who ask for a little fire. | ES "no tenéis piedad de nosotros que pedimos un poco de fuego" is a statement with no question marks. |
| pass2 | popol-vuh-full/29 3 | addition | join themselves to me | join together | ES "si quieren juntarse": no "to me". |
| pass2 | popol-vuh-full/34 1 | meaning | Guard against the sight of the eyes, against the deceits | Keep that sight of the eyes, of the deceits | ES 'guardad aquella vista de los ojos de los engaños': guardad = keep (the deer's hair, to deceive with), not guard against |
| pass2 | popol-vuh-full/35 1 | meaning | deaths of the people, who are killing us one by one | deaths of the people, that we are being killed one by one | ES 'las muertes del pueblo, que de uno en uno nos van matando': the people are the ones dying, not the killers |
| pass2 | popol-vuh-full/36 1 | addition | the tracks were made like the tracks of jaguars; and the four did not show themselves | they made the tracks like the tracks of jaguars; and they did not show themselves | ES 'las hacían, y no se manifestaban': no 'four' in the source |
| pass2 | popol-vuh-full/37 1 | meaning | What must be done is to overpower them | What will be done is to overpower them | ES 'Lo que se hará, será sobrepujarlos': future, not obligation |
| pass2 | popol-vuh-full/37 2 | meaning | their beards and their eyebrows | their beards and their eyes | ES 'sus barbas y sus ojos': eyes, not eyebrows |
| pass2 | popol-vuh-full/39 1 | omission | nor were they in the throes of death | nor were they in the throes of death, nor in agony | ES 'tampoco agonizaban ni estaban in agone': two clauses, one dropped |
| pass2 | popol-vuh-full/40 1 | meaning | to receive their kingdom | to receive their empire | ES 'recibir su imperio'; rendered 'empire' in 40:3 for the same phrase |
| pass2 | popol-vuh-full/40 3 | meaning | great was their power over the peoples | great was the power of the peoples | ES 'fué grande su ser de los pueblos': the peoples' own being/power, not power over them |
| pass2 | popol-vuh-full/40 3 | meaning | They were looking for the hills of the town | They were looking at the hills of the town | ES 'Estaban mirando los cerros': looking at, not for |
| pass2 | popol-vuh-full/46 67 | addition | three great banquet-houses, | three great banquets, | ES 'tres grandes convites': banquets, no 'houses' (44:2 has 'eleven great banquets') |
| pass2 | popol-vuh-full/46 67 | addition | three banquet-houses all met | three banquets all met | ES 'los tres convites': no 'houses' |
| pass2 | popol-vuh-full/46 67 | addition | councils or banquet-houses | councils or banquets | ES 'juntas ó convites': no 'houses' |
| pass2 | popol-vuh-full/46 68 | addition | council and banquet-house | council and banquet | ES 'junta y convite': no 'house' |
| final2 | popol-vuh-full/11 2 | person | the name of their father is Hun-hun-ahpu | the name of their fathers is Hun-hun-ahpu | Spanish "el nombre de sus padres de ellos" is plural (fathers), and "y asi son llamados" goes on in the plural; the brothers Hun-hun-ahpu and Vucub-hun-ahpu are named next |
| final2 | popol-vuh-full/16 1 | meaning | the wildcat, the coyote, the peccary | the wildcat, the wolf, the peccary | Spanish "el lobo" is wolf, not coyote (the text writes "coyote" itself where it means it, part 1); may be a New World fauna convention like jaguar/puma, none recorded |
| final2 | popol-vuh-full/16 1 | meaning | neither the wildcat nor the coyote | neither the wildcat nor the wolf | Spanish "el lobo" is wolf, not coyote (same word as earlier in this verse) |
| final2 | popol-vuh-full/17 1 | meaning | Then you will get there. | Then you will be able to go. | Source 'y así podras ir' (will be able to go), not arrival. |
| final2 | popol-vuh-full/20 3 | grammar | great seizing brutes and their slaughter | great seizing brutes, and their slaughter | Run-on; source separates 'tomadores grandes brutos, así como...'. |
| final2 | popol-vuh-full/21 2 | meaning | Come, here is our rubber ball; we have found it, | Come to where our rubber ball is, and let us find it, | Source 'venid, donde está el hule nuestro, y que lo hallemos': not yet found; subjunctive wish. |
| final2 | popol-vuh-full/25 2 | meaning | the coyote | the wolf | Source 'el lobo' (wolf). |
| final2 | popol-vuh-full/29 3 | person | What will you give us, so that we may have mercy on you? | "What shall we give you, so that we may have mercy on you?" [so the Spanish] | Source '¿qué os daremos' (we to you). Note: context suggests a slip in Ximénez; rule whether the smoothing was deliberate. |
| final2 | popol-vuh-full/29 3 | meaning | And the four said to the peoples, "We do not want silver." | And the peoples said, "We do not want silver" [so the Spanish], they said to Balam-quitzé, Balam-acab, Mahucutah and Yquibalam. | Source 'Y dijeron los pueblos: no queremos plata, les dijeron á Balam-quitzé...': speakers reversed. Note: may be a deliberate fix of a source slip; rule. |
| final2 | popol-vuh-full/35 1 | meaning | only howl like coyotes, wildcats | only howl like wolves, wildcats | Source 'gritaban lobos' (wolves). |
| final2 | popol-vuh-full/35 1 | meaning | only howled like coyotes, like wildcats | only howled like wolves, like wildcats | Source 'gritaban como lobos' (wolves). |
| pass3 | popol-vuh-full/1 2 | meaning | who shared in all that was done afterwards | who imparted everything, along with what they did afterwards | ES 'que comunicaron todo con lo que hicieron después': they communicated everything, with what they themselves did; not 'shared in all that was done' |
| pass3 | popol-vuh-full/3 2 | meaning | the other one, you of the toltecat | another, no, you of the toltecat | ES 'otro no': the negation is lost in 'the other one' |
| pass3 | popol-vuh-full/3 2 | person | she said to the maize | it was said to the maize | ES 'le dijo al mais y al tzité' names no speaker or gender; 'she' is added |
| pass3 | popol-vuh-full/5 1 | number | Seven Macaw) | Seven Macaws) | Ximénez's gloss 'esto es, siete huacamayas' is plural |
| pass3 | popol-vuh-full/11 2 | omission | died face down, at the door | died face down, or at the door | ES 'muriesen boca abajo, ó á la puerta de la casa ó detras de ella': the first 'or' was dropped |
| pass3 | popol-vuh-full/13 2 | meaning | And so I have done with you. | And this is what I have done with you. | ES "y así lo he hecho contigo" means thus I have done in your case; "I have done with you" reads in English as being finished with her |
| pass3 | popol-vuh-full/15 3 | meaning | to your brothers, you have scorned me and brought me to misery. Do not | to your brothers, and have scorned me and brought me to misery, do not | ES "si algo les habéis hecho ... y me habéis menospreciado y puesto en miseria; no hagáis eso": the scorning is part of the if-clause, not a statement that follows from it |
| pass3 | popol-vuh-full/24 1 | addition | And so the faces of these enemies | And likewise the faces of these enemies | ES "y así mismo" (likewise), not a consequence |
| pass3 | popol-vuh-full/29 2 | meaning | in his sandal | in his shoe | ES "en su zapato" |
| pass3 | popol-vuh-full/29 3 | grammar | ""What shall we give you, so that we may have mercy on you?" [so the Spanish]" | "What shall we give you, so that we may have mercy on you?" [so the Spanish] | Doubled quotes and an editorial note that is not in the ES |
| pass3 | popol-vuh-full/41 1 | addition | and so they built up | and likewise they built up | ES "y así mismo hacían": likewise, no consequence |
| pass3 | popol-vuh-full/45 1 | meaning | all day long | every day | ES "todos los dias": every day, not all day |
| final3 | popol-vuh-full/3 1 | addition | So it was said to them, and their homes were fixed for the great and small birds as well | It was said to the great and small birds that their dwelling be fixed for them | Spanish: 'les fué dicho que se les afirme su morada, á los grandes y pequeños pájaros' (said to the birds great and small; nothing for 'as well', and the homes are to be fixed, not already fixed) |
| final3 | popol-vuh-full/4 1 | addition | Because you never gave us our food | Because you did not give us our food | 'porque no nos dabais nuestra comida' has no 'never' |
| final3 | popol-vuh-full/7 2 | meaning | and that you know how to take out | and that you go about taking out | 'y que pasáis sacar el guzano': you pass by (go about) to take out the worm, not 'know how' |
| final3 | popol-vuh-full/14 1 | addition | and only a little time was left before the birth of Hun-ahpu and Xbalanque, as they were called | and Hun-ahpu and Xbalanque, as they were called, were still to be born | 'le faltaban para nacer á Hun-ahpu y Xbalanque' says they were not yet born; no 'only a little time' |
| final3 | popol-vuh-full/22 2 | addition | each of us will fly over it | each of us will fly | Source: 'cuatro veces volaremos cada uno'; no 'over it'. |
| final3 | popol-vuh-full/41 1 | grammar | when they married them. | when they married them off. | 'cuando los casaban' is when they gave their children in marriage; 'married them' reads as the parents marrying the children. |
| final3 | popol-vuh-full/44 2 | meaning | entered and were celebrated on their thrones | entered and celebrated on their thrones | 'que entraron y celebraron sobre sus tronos y asientos': active, the captains celebrate. |
<!-- /translate:report ai-popol -->
