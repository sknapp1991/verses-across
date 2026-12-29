# Huainanzi: AI translation (ai-hnz), second pass (Dec 2026)

The record of the checks run on our AI translation of the Huainanzi from the Classical Chinese (scripts/translate/run.mts; standard: the ai-translation-standard skill). Brief: kept (A written glossary and style guide, with chapter 1 as the model.)

## What was done (Dec 29)

Run with `npx tsx scripts/translate/run.mts ai-hnz` (the ai-translation-standard skill, "How to run it"); the pass bar
below was frozen before any check ran. No earlier verse-by-verse check was recorded, so every passage was read.

- **Full check.** All **819** passages read against the Chinese by 12 fresh Claude reviewers (Sonnet), then the five
  batches that missed a planted error (B03, B06, B07, B10, B11) read again by five new reviewers: 17 batches in all.
- **Planted errors: the bar was NOT met.** 40 hidden first (answer key outside the repo). **33 of 40 caught** (82.5%)
  even after the re-reads, below the frozen 90%. Missed: 2 of 4 changed persons (12:15, 16:4), 3 of 12 dropped
  negations (5:6, 5:22, 11:38), 2 of 8 left-out clauses (11:48, 18:31). Numbers and names: all caught. Planted errors
  are easier than real ones, so subtle real slips of these kinds may remain; the methods page says so.
- **A fault in the check, recorded as it happened.** Two reviewers (B02, B03) searched the translation files on disk
  instead of reading only their packet. Their findings were still ruled one by one against the Chinese, but those
  batches were not blind in the way the others were. The reviewer prompt now forbids opening data/ai-translations and
  data/texts.
- **Rulings and fixes.** 59 proposals; a second reviewer (Opus) applied 42 and the coordinator one more (the same
  person, Pang Meng, named one way throughout 17:16). **43 fixes**: 21 meaning, 7 grammar, 6 name, 5 addition, 2
  omission, 2 style.
- **Slant check.** 51 passages with religious or political weight: 4 findings, **2 applied**: 鬼 is "ghost(s)" as the
  glossary has it (1:2), and a bare 帝 is no longer "the Lord", which reads as the Christian title (6:10). Kept: 9:36
  and 15:5.
- **Cross-family check.** A random 300 passages read beside the Chinese by a local model of a different family
  (qwen3.5-9b, Alibaba's Qwen; not Claude), which listed possible mismatches: 147 flagged, each ruled by a Claude
  reviewer. 3 proposed as real; **2 fixed** (7:17 an emended word now in [brackets] as the glossary requires; 13:32 尋常
  "a span or two" now "a fathom or two"). Not taken: 16:56, where the proposal read 文王污膺，鮑申傴背 as describing their
  bodies; the coordinator kept the English, which follows the story of King Wen of Chu lying prone while his tutor Bao
  Shen caned him (from the coordinator's knowledge of the story, not a checked commentary).
- **Final sample.** A new reviewer read a random **200**: 11 findings, 7 fixes, of which **2 meaning errors**, within
  the frozen bar of 2.
- **Side findings, not changed.** 夏后氏 and 璜 are rendered more than one way across chapters; 嶢山 is kept as recorded.
  The Wikisource Chinese was not re-checked against a printed edition in this pass.

<!-- translate:bar ai-hnz -->
### Second pass (Dec 29): the frozen pass bar

Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran: (1) the full-check reviewers catch at least 90% of ~40 planted errors (if fewer, the batches with a missed plant are read again by new reviewers); (2) a fresh reviewer's random sample of 200 verses finds at most 2 meaning errors (1%) (if more, another full pass); (3) every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted. The bar is not moved after results are seen.
<!-- /translate:bar ai-hnz -->

<!-- translate:report ai-hnz -->
### Second pass (Dec 29): results (written by scripts/translate/run.mts)

```json
{
 "version": "ai-hnz",
 "updated": "2026-12-29",
 "brief": "kept",
 "verses": 819,
 "bar": "Pass bar, frozen 2026-12-29 18:35 UTC, before any check of this pass ran: (1) the full-check reviewers catch at least 90% of ~40 planted errors (if fewer, the batches with a missed plant are read again by new reviewers); (2) a fresh reviewer's random sample of 200 verses finds at most 2 meaning errors (1%) (if more, another full pass); (3) every flag of the cross-family pass and of the slant check is ruled on by a Claude reviewer, and every confirmed error is fixed and counted. The bar is not moved after results are seen.",
 "priorChecked": 0,
 "fullCheck": {
  "verses": 819,
  "batches": 17,
  "plants": 40,
  "caught": 33,
  "caughtByKind": {
   "person": "2/4",
   "omission": "6/8",
   "negation": "9/12",
   "number": "8/8",
   "name": "8/8"
  },
  "fixes": {
   "meaning": 21,
   "grammar": 7,
   "omission": 2,
   "name": 6,
   "addition": 5,
   "style": 2
  }
 },
 "xfam": {
  "model": "qwen3.5-9b-40k",
  "mode": "check",
  "verses": 300,
  "flags": 147,
  "falseAlarms": 144,
  "fixes": {
   "addition": 1,
   "number": 1
  },
  "status": "done"
 },
 "slant": {
  "verses": 51,
  "findings": 4,
  "fixes": {
   "meaning": 1,
   "slant": 1
  }
 },
 "final": {
  "n": 200,
  "errors": 2,
  "pass": true,
  "fixes": {
   "grammar": 3,
   "person": 1,
   "meaning": 2,
   "addition": 1
  }
 },
 "rounds": []
}
```

| Stage | Verse | Kind | Old | New | Reason |
|---|---|---|---|---|---|
| check | huainanzi/1 6 | meaning | for a whole day | for days on end | 曠日 is over many days, not a single day |
| check | huainanzi/1 10 | grammar | So that the ox | Thus, that the ox | 故 introduces a statement, not a purpose; "So that" garbles the sentence |
| check | huainanzi/1 16 | meaning | water can be followed | water can be felt | 水可循: 循 is to stroke or feel with the hand (as verse 17 循之不得其身), not follow |
| check | huainanzi/1 21 | omission | beauties with their delicate faces | the delicate beauties of Qi | 齊靡曼之色: Qi (the state, parallel to Zhaoge) is left out |
| check | huainanzi/1 21 | meaning | in the mind and will | in the heart and will | 心志: glossary renders 心 as heart |
| check | huainanzi/2 12 | name | be Feng Meng | be Pang Meng | 逢蒙 is the same archer as 逢蒙子 in huainanzi/1 6, rendered Pang Mengzi there |
| check | huainanzi/2 24 | meaning | nature does not stir up harmony | nature does not disturb harmony | 性不動和: nature does not unsettle the harmony; "stir up harmony" says the reverse |
| check | huainanzi/3 24 | addition | frost falls with the rain | frost falls | source 夏寒雨霜: 雨 is the verb (frost falls); no rain is mentioned |
| check | huainanzi/4 15 | style | Green is their color, and it governs the liver | Azure is their color, and it governs the liver | source 蒼色; glossary: 青 is green, 蒼 is azure |
| check | huainanzi/5 5 | meaning | the people of the four borders will retreat | the neighbors on all four sides will retreat | 四鄰入保: 'the four neighbors', not 四鄙 'borders' (which this source has in months 6 and 12) |
| check | huainanzi/5 16 | omission | the grain-fed animals | the grass-fed and grain-fed animals | 芻豢: both 芻 (grass-fed) and 豢 (grain-fed); cf. 5/9 |
| check | huainanzi/5 22 | meaning | will come out in that region in the winter | will come out of their dwellings in the winter | 蟄蟲冬出其鄉: 鄉 is the creatures' own places, not a region |
| check | huainanzi/6 4 | grammar | The Way has none it goes to out of favor and none it leaves out of favor. | The Way goes to no one out of partiality and leaves no one out of partiality. | 無私就也，無私去也; the old English is garbled |
| check | huainanzi/5 13 | meaning | to the Heavenly Lineage | to the Honored Ones of Heaven | 天宗: the honoured powers of heaven (sun, moon, stars) receiving sacrifice, not a lineage |
| check | huainanzi/8 4 | name | the Diaoyu and Wuxiang dances | the plume-waving and Wuxiang dances | 掉羽 is the dance of waving feathers (掉 wave, 羽 plumes), not a proper name Diaoyu; 武象 is the named dance |
| check | huainanzi/9 2 | grammar | the awe he inspires was stern | the awe he inspired was stern | 威厲而不殺: narrative of Shennong's time in past tense; present 'inspires' clashes |
| check | huainanzi/9 12 | meaning | avoid drought and damp | avoid dryness and damp | 燥濕 is dryness and damp (what one shelters from indoors), not drought |
| check | huainanzi/11 7 | meaning | sea turtles and alligators | great softshell turtles and alligators | 黿鼉: 黿 is the great freshwater softshell turtle of rivers and springs, not a sea turtle |
| check | huainanzi/13 37 | meaning | steal a knife buckle | steal a knife or a hook | 終不盜刀鉤: a knife and a hook, two petty items, not a knife buckle |
| check | huainanzi/13 43 | addition | So after the beginning of autumn | And yet after the beginning of autumn | 然而立秋之後: 然而 is "yet", not "so" |
| check | huainanzi/13 45 | grammar | arrested and asked why, they said, | arrested, they asked him why: | 勒問其故曰: "they said" has no referent and the sentence is garbled |
| check | huainanzi/15 8 | meaning | bleached bones fill the field | exposed corpses fill the field | 暴骸盈場: remains left exposed; 'bleached' is not in the source and contradicts a battle just fought |
| check | huainanzi/15 12 | name | when he reached the Fan there was a flood | when he reached the Si there was a flood | 至汜而水: the character is 汜 (Si), not 氾 (Fan) |
| check | huainanzi/15 30 | style | Qi has its emptiness and fullness | The qi has its emptiness and fullness | 夫氣之有虛實也: capitalized 'Qi' reads as the state of Qi, named earlier in this verse |
| check | huainanzi/17 81 | meaning | one who takes long strides has far-reaching aims | one with big feet has far-reaching aims | 蹠巨 is large feet (soles), parallel with 體大 large body; not long strides |
| check | huainanzi/18 3 | addition | were taken back after two generations | [were taken back] after two generations | 功臣二世而爵祿 has no word for taken back; a supplied/emended word must be bracketed (glossary) |
| check | huainanzi/18 9 | grammar | did not dare lose their humane hearts | do not dare lose their humane hearts | 不敢失仁心 is a general statement, parallel with the present 'have departed' |
| check | huainanzi/18 17 | meaning | but do not work in practice | but [do not work] in practice | Chinese reads 不害於事 (do no harm to affairs); the rendering follows a corrected reading, which must be bracketed (cf. 不可用 at the end) |
| check | huainanzi/18 48 | meaning | Shen beans | Shen [pepper] | 申菽 is the fragrant plant worn with 杜茞 (read as 申椒), not beans, which nobody wears |
| check | huainanzi/18 48 | grammar | they made their users captives | they make their users captives | 非其世而用之，則為之擒矣 is a general statement, matching 'do not work' |
| check | huainanzi/18 51 | meaning | into small likes | into a small excellence | 小好 is a petty merit or good point (the one principle clung to), not 'likes' |
| check | huainanzi/19 9 | grammar | Now if one speaks not of the summit of the nine heavens, then of the bottom of the Yellow Springs, these are | Now one speaks either of the summit of the nine heavens or else of the bottom of the Yellow Springs; these are | 不稱九天之頂，則言黃泉之底 is an either-or; the English sentence is garbled |
| check | huainanzi/19 13 | meaning | and always say they have no time | and mostly plead that they have no time | 多不暇日之故: 多 is mostly, not always |
| check | huainanzi/19 21 | meaning | like autumn flowers in the wind | like autumn herbs in the wind | 秋藥 is an autumn herb (angelica), not flowers |
| check | huainanzi/20 25 | name | [Zhou's army] | [King Zhou's army] | 紂's army; "Zhou's army" reads as the army of the Zhou dynasty, which is King Wu's side |
| check | huainanzi/20 32 | meaning | is great is followed | is great prospers | 位高而道大者從: 從 (things go smoothly) is the opposite of 凶; not "is followed" |
| check | huainanzi/21 12 | meaning | laying out human affairs from end to beginning | laying out the ends and beginnings of human affairs | 擘畫人事之終始: the endings and beginnings, not an order running from end to beginning |
| check | huainanzi/21 24 | name | Uncle Cai and Uncle Guan | Cai Shu and Guan Shu | 蔡叔、管叔: same names are given as Guan Shu and Cai Shu in 20.12 and 20.21 |
| check | huainanzi/5 6 | meaning | will rise in their season | will rise from time to time | 百螣時起: 時 here is "at times / repeatedly" (cf. 風災數起), not "in their season". |
| check | huainanzi/5 7 | addition | young hawks learn to fly | hawks learn to fly | 鷹乃學習 says only "hawks"; "young" is not in the source and is not bracketed. |
| check | huainanzi/6 10 | meaning | the cunning creatures died | the fierce creatures died | 狡蟲死: 狡 of beasts means fierce, harmful (the beasts of prey of the opening), not cunning. |
| check | huainanzi/18 58 | addition | bring him only harm | bring him no benefit | 今朝於吳而不利: 不利 "not to profit"; "only" is added |
| check | huainanzi/17 16 | name | Yi or Feng Meng | Yi or Pang Meng | 逢蒙, the same archer as 1:6 and 2:12, which read Pang Meng(zi); one form throughout (the ruler's follow-up to #8) |
| slant | huainanzi/1 2 | meaning | came forth like spirits | came forth like ghosts | 鬼出電入: 鬼 is ghost in the glossary (神 = spirit); keep the two apart |
| slant | huainanzi/6 10 | slant | paid court to the Lord at the Numinous Gate | paid court to the High God at the Numinous Gate | 朝帝於靈門: bare 帝 (the sky-god/thearch); 'the Lord' reads as the Christian title; the packet uses 'Lord on High' only for 上帝 (9:36) |
| final | huainanzi/1 2 | grammar | As wind rises and clouds gather | As wind rose and clouds gathered | tense clash with "there was nothing they did not answer" (風興雲蒸，事無不應) |
| final | huainanzi/1 2 | grammar | as thunder sounds and rain falls | as thunder sounded and rain fell | tense clash with "their responses never ran out" (雷聲雨降，並應無窮) |
| final | huainanzi/1 5 | person | So they can be placed above and the people do not feel their weight; they can stand in front and the crowd is not harmed. The world turns to them, and the wicked and crooked fear them. Because they contend with nothing, nothing dares contend with them. | So [those who have reached the Way] can be placed above and the people do not feel their weight; they can stand in front and the crowd is not harmed. The world turns to them, and the wicked and crooked fear them. Because they contend with nothing, nothing dares contend with them. | 是以處上、居前、天下歸之、其無爭: said of the one who has reached the Way; "they" reads as the ten thousand things just named |
| final | huainanzi/5 2 | meaning | empty the prisons | thin out the prisons | 省囹圄 is to reduce (those held in) the prisons, not empty them |
| final | huainanzi/5 4 | grammar | He orders the five storehouses and has | He gives orders to the five storehouses and has | 命五庫: "orders the storehouses" alone is garbled |
| final | huainanzi/15 22 | meaning | a canopy of rotten lotus leaves | a [shield] of rotten lotus leaves | 腐荷之矰: "canopy" is no sense of 矰; the usual corrected reading is 櫓 (shield), which needs brackets |
| final | huainanzi/20 28 | addition | one small delight | a single delight | 豈直一說之快哉: the source has no "small" |
| xfam | huainanzi/7 17 | addition | it was not that he was able to stop craving | it was not that he was able to [stop] craving | Source has 非能貪富貴之位 with no word for stop or not; the negation is an emendation (非能不貪) and the glossary requires emended words to be bracketed |
| xfam | huainanzi/13 32 | number | a span or two | a fathom or two | 尋常 is eight to sixteen chi (a xun or two), not a hand span |
<!-- /translate:report ai-hnz -->
