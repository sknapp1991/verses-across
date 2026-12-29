/**
 * Re-check machine-aligned Strong's tags against the original-language words of each verse.
 *
 *   tsx scripts/realign-strongs.ts lsg1910|diodati|synodal|blivre|cuv-s [--dry] [--out <dir>] [--show jhn:3:16,...]
 *   tsx scripts/realign-strongs.ts web|asv|bbe [--dry] [--out <dir>] [--show ...]
 *   then: tsx scripts/test-strongs-key.mts   (agreement with the AI-answered key)
 * Run after `npm run strongs:extract` (it rewrites data/strongs/<version>; `npm run pack` copies it to public/).
 *
 * French (Louis Segond 1910). eBible's fraLSG tags were often off (John 3:16 "aimé" = G3588, the Greek article;
 * Ps 23:1 "je", "mon", "manquerai" = H3068, the LORD), and re-scoring them was not enough (94.8% on content words, Dec 28).
 * They are not used at all now; the reader's own Segond text is tagged afresh (see realignForeign below):
 *   - grammar words (pronouns, possessives, articles, ne/pas/point, être and avoir, prepositions, conjunctions) never
 *     carry a number (STOP_FR);
 *   - French word ↔ number habits are learned from the whole Bible (IBM Model 1 both ways, verse by verse, against the
 *     numbers really in that verse), and again through the KJV: French word ↔ the KJV's English word, whose number
 *     the KJV's hand tagging gives; the two are averaged; names spelled alike (Bigthan / Bigthana) match directly;
 *   - one use per number, surest pairs first; a grammar word of the original (kai, asher, lo, ...) only on a strong habit;
 *     anything under the bar is left untagged.
 *
 * Italian (Diodati), Russian (Synodal), Portuguese (Bíblia Livre), Dec 28: the same tagger (realignForeign), each with
 * its own grammar words (STOP_IT / STOP_RU / STOP_PT), elision rule and learning stem (LANGS), plus more Greek pronoun
 * and "be" numbers treated as grammar (MORE_FUNCTION_NUMS). Measured by test-strongs-key.mts on their own keys.
 *
 * Chinese (Chinese Union Version, simplified, cuv-s), Dec 29: the same tagger on words cut by scripts/segment-zh.py
 * (run it first; jieba 0.42.1, Bible names kept whole), with its own grammar words (STOP_ZH, and any word made only of
 * their characters), a character-level model beside the word one, name pieces joined to the name beside them, and tags
 * the reader would place on another word dropped. Measured on its own key (tuned half Gen 1 + John 1; Ps 23 + Rom 8
 * held back, not blind).
 *
 * English (WEB, ASV, BBE). eBible's tags for these were shifted: WEB Gen 1:1 had "God" = H8064 (heaven). Their
 * tags are not trusted at all; the words are tagged afresh from the reader's own verse text:
 *   - the KJV's hand tagging is the dictionary: for every English word, how often the KJV tags it, and with which
 *     numbers (exact word first, then a light stem: believeth / believes / believed → believ);
 *   - a word is tagged only if the KJV usually tags it (so "the", "my", "of" stay untagged, as in the KJV), and only
 *     with a number that really is in this verse (Hebrew OT / Greek NT words, plus the KJV's numbers);
 *   - a word the KJV never uses ("whoever", "formless") falls back to how often it and the number share verses in
 *     this version (Dice), with a stricter bar; anything without good evidence is left untagged.
 * The result is measured, not assumed: scripts/test-strongs-key.mts against scripts/strongs-answer-key.json.
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { spans } from "../src/lib/strongs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "data", "strongs");
const TEXTS = path.join(ROOT, "data", "texts", "bible");
const TARGET = process.argv.slice(2).find((a) => /^[a-z0-9-]+$/.test(a) && !a.startsWith("-")) ?? "lsg1910";
const REFS = ["greek", "hebrew", "kjv"];
const dry = process.argv.includes("--dry");
const outArg = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : null;
const OUT_DIR = outArg ? path.resolve(outArg) : path.join(DATA, TARGET);
const showArg = process.argv[process.argv.indexOf("--show") + 1];
const SHOW = new Set(process.argv.includes("--show") ? showArg.split(",") : ["jhn:3:16", "gen:1:1", "gen:1:2", "psa:23:1", "rom:5:8", "1jn:4:8", "jhn:1:1", "mat:5:9"]);

type Tag = [string, ...string[]];
type BookTags = Record<string, Tag[]>;

const read = async (dir: string, f: string): Promise<BookTags | null> => {
  try {
    return JSON.parse(await readFile(path.join(DATA, dir, f), "utf8"));
  } catch {
    return null;
  }
};

/** Strong's numbers in nearly every verse: never a target for a move. */
const PARTICLES = new Set(["G3588", "H853"]);

async function writeBooks(books: Map<string, BookTags>) {
  if (dry) return;
  await mkdir(OUT_DIR, { recursive: true });
  for (const [book, tags] of books)
    await writeFile(
      path.join(OUT_DIR, `${book}.json`),
      `{\n${Object.entries(tags).map(([k, t]) => `${JSON.stringify(k)}:${JSON.stringify(t)}`).join(",\n")}\n}\n`,
    );
  console.log(`wrote ${path.relative(ROOT, OUT_DIR)}`);
}

// ---------------------------------------------------------------- French (lsg1910)

/** French elision: "l’abîme" → abîme, "qu’il" → il, "jusqu’à" → à ("aujourd’hui" is one word and stays). */
export function unElide(w: string): string {
  const m = /^(?:l|d|j|m|n|s|t|c|qu|lorsqu|puisqu|jusqu|quoiqu|presqu)['’](.+)$/i.exec(w);
  return m ? m[1] : w;
}

/**
 * Grammar words: never tagged. Personal pronouns, possessives, articles, ne / pas / point, every form of être and
 * avoir, demonstratives, relatives, common prepositions and conjunctions. In eBible's tags these carried the numbers
 * of the words next to them (Ps 23:1 "je", "mon", "manquerai" = H3068, the LORD).
 */
export const STOP_FR = new Set(
  (
    // articles, partitives
    "le la les un une des du de au aux " +
    // personal and reflexive pronouns
    "je me moi tu te toi il elle ils elles lui leur leurs eux nous vous on se soi y en " +
    // possessives
    "mon ma mes ton ta tes son sa ses notre nos votre vos mien mienne miens miennes tien tienne tiens tiennes sien sienne siens siennes nôtre nôtres vôtre vôtres " +
    // demonstratives, relatives, interrogatives
    "ce cet cette ces cela ceci ça celui celle ceux celles ci là qui que quoi dont où lequel laquelle lesquels lesquelles duquel auquel auxquels desquels quel quelle quels quelles " +
    // negation
    "ne pas point " +
    // être
    "être suis es est sommes êtes sont étais était étions étiez étaient fus fut fûmes fûtes furent serai seras sera serons serez seront serais serait serions seriez seraient sois soit soyons soyez soient fusse fût fussent été étant " +
    // avoir
    "avoir ai as a avons avez ont avais avait avions aviez avaient eus eut eûmes eûtes eurent aurai auras aura aurons aurez auront aurais aurait aurions auriez auraient aie aies ait ayons ayez aient eusse eût eussent eu eue ayant " +
    // prepositions
    "à dans par pour sur sous avec sans entre vers chez contre envers parmi selon dès depuis jusque jusqu " +
    // conjunctions and little linking words
    "et ou mais donc or ni car si comme quand lorsque puisque afin parce quoique tandis ainsi aussi même " +
    // interjections that stand for no word of their own
    "o ô oh ah"
  ).split(" "),
);

/**
 * Grammar words of the original (and, but, for, that, not, he, I, you, this, who, be, in, into, from, on, through,
 * as, so, if, ...; Hebrew asher, ki, el, al, lo, hayah, ...): a French content word takes one only on a strong habit.
 */
const FUNCTION_NUMS = new Set(
  (
    "G2532 G1161 G1063 G3754 G846 G1473 G4771 G2249 G5210 G3739 G3778 G1565 G5101 G5100 G3767 G3756 G3361 G3777 G3761 G1487 G1437 G2443 " +
    "G1510 G1722 G1519 G1537 G575 G4314 G1909 G1223 G2596 G3326 G5228 G4012 G235 G5613 G2531 G302 G3303 G1065 G1438 G3844 G4862 G5259 " +
    "H834 H3588 H413 H5921 H854 H5973 H3808 H408 H1961 H3651 H518 H1571 H2088 H1931 H1992 H589 H595 H859 H4480 H996 H8478 H5704 H3605 H3426 H369"
  ).split(" "),
);

/**
 * More grammar numbers of the Greek (Strong's gives the pronoun's cases and "be"'s forms their own numbers: me, mou, moi,
 * se, sou, soi, hymin, hymas, hymōn, hēmin, hēmas, hēmōn, ei, esti, ēn, kagō, hosos, oude, chōris, seautou). Used for the
 * Italian, Russian and Portuguese taggers (tuned on Gen 1 + John 1, Dec 28: John 1:19 "спросить" = G1488 "you are",
 * 1:33 "Пославший" = G3165 "me"); the French tagger keeps FUNCTION_NUMS alone, so its tags stay as measured.
 */
const MORE_FUNCTION_NUMS = new Set(
  "G3165 G3450 G3427 G1691 G1698 G1700 G4571 G4675 G4671 G5209 G5216 G5213 G2248 G2257 G2254 G1488 G2076 G2258 G2504 G3745 G3761 G5565 G4572 G1683 G1438".split(" "),
);

/** Lower case without accents: "Théresch" → theresch. */
const plain = (w: string) => w.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Spelling likeness, 0..1 (Dice over letter pairs): bigthan ~ bigthana 0.92, theresch ~ teresh 0.5, jean ~ john 0. */
export function similar(a: string, b: string): number {
  const pairs = (x: string) => {
    const out: string[] = [];
    for (let i = 0; i < x.length - 1; i++) out.push(x.slice(i, i + 2));
    return out;
  };
  const pa = pairs(a), pb = pairs(b);
  if (!pa.length || !pb.length) return 0;
  const left = new Map<string, number>();
  for (const p of pb) left.set(p, (left.get(p) ?? 0) + 1);
  let hit = 0;
  for (const p of pa) if ((left.get(p) ?? 0) > 0) hit++, left.set(p, left.get(p)! - 1);
  return (2 * hit) / (pa.length + pb.length);
}

/** Light French stemmer for learning (aimé, aimer, aimons, aime → aim; eaux → eau). Tags keep the word as written. */
export function stemFr(w: string): string {
  const x = w.toLowerCase().normalize("NFC");
  const m = /^(.{3,}?)(eraient|erions|assent|èrent|erons|eront|erais|erait|aient|asses|erez|erai|eras|ions|asse|ent|ons|era|ait|ais|ant|ées|ée|és|ez|er|es|é|e|s|x)$/.exec(x);
  return m ? m[1] : x;
}

// ---------------------------------------------------------------- Italian (diodati), Russian (synodal), Portuguese (blivre)

/** Italian elision: "dell'acque" → acque, "l'abisso" → abisso, "v'era" → era (the part after the last apostrophe). */
export function unElideIt(w: string): string {
  const m = /^[\p{L}]+['’](?:[\p{L}]+['’])*([\p{L}\p{M}]+)$/u.exec(w);
  return m ? m[1] : w;
}

/**
 * Italian grammar words (Diodati 1885's older spellings too: "de'", "ne'" lose their apostrophe in words(), so "de",
 * "ne", "co", "su", "da", "a" are here; "conciossiachè", "perciocchè", "acciocchè"). Never tagged.
 */
export const STOP_IT = new Set(
  (
    // articles (old plural "li", "lo"), articulated prepositions
    "il lo la i gli le li un uno una de del dello della dei degli delle al allo alla ai agli alle dal dallo dalla dai dagli dalle " +
    "nel nello nella nei negli nelle ne col collo colla coi cogli colle co sul sullo sulla sui sugli sulle su pel pei pello " +
    // personal and reflexive pronouns, clitics
    "io tu egli ei ella esso essa noi voi essi esse eglino elleno loro lui lei me te se sé mi ti ci vi si " +
    // possessives
    "mio mia miei mie tuo tua tuoi tue suo sua suoi sue nostro nostra nostri nostre vostro vostra vostri vostre " +
    // demonstratives, relatives, interrogatives
    "questo questa questi queste quello quella quelli quelle quei quegli quel costui costei costoro colui colei coloro cotesto cotesta ciò " +
    "che chi cui quale quali qual " +
    // negation
    "non né " +
    // essere
    "essere sono sei è siamo siete era eri eravamo eravate erano eran fui fosti fu fummo foste furono furon fia fien " +
    "sarò sarai sarà saremo sarete saranno sarei saresti sarebbe saremmo sareste sarebbero sia sii siate siano sieno fossi fosse fossimo foste fossero " +
    "stato stata stati state essendo " +
    // avere
    "avere ho hai ha abbiamo avete hanno avea aveva avevi avevamo avevate aveano avevano ebbi avesti ebbe avemmo aveste ebbero " +
    "avrò avrai avrà avremo avrete avranno avrei avrebbe avrebbero abbia abbi abbiate abbiano avessi avesse avessimo avessero avuto avendo " +
    // prepositions
    "di a da in con per tra fra sopra sotto dentro verso presso contro intorno appresso dinanzi davanti innanzi infino fino sin " +
    // conjunctions and little linking words
    "e ed o od ma però perciò perché perchè perciocché perciocchè poiché poichè conciossiaché conciossiachè acciocché acciocchè affinché " +
    "se come quando mentre siccome onde dunque adunque anzi pure eziandio ancora così anche " +
    // interjections
    "oh deh " +
    // Diodati's clipped and accent-variant forms (Dec 29, found carrying numbers: John 1:13 "nè" = G3761, "abbiam" = G2254)
    "lor sè nè son siam abbiam or ovvero ossia"
  ).split(" "),
);

/** Light Italian stemmer for learning (creò, creato, creare → cre; acque, acqua → acqu). Tags keep the word as written. */
export function stemIt(w: string): string {
  const x = w.toLowerCase().normalize("NFC");
  const m = /^(.{3,}?)(arono|erono|irono|avano|evano|ivano|eranno|iranno|ando|endo|ato|ata|ati|ate|ito|ita|iti|ite|uto|uta|uti|ute|are|ere|ire|ono|ano|ava|eva|iva|erà|irà|ò|ì|à|a|e|i|o)$/.exec(x);
  return m ? m[1] : x;
}

/** Russian grammar words: never tagged. Pronouns, possessives, prepositions, conjunctions, particles, negation, быть. */
export const STOP_RU = new Set(
  (
    // conjunctions and particles
    "и а но же ибо что чтобы если ли бы да или ни то также тоже как когда где куда откуда потому так дабы ежели или либо " +
    // negation
    "не нет " +
    // prepositions
    "в во на над надо под подо пред предо перед передо при о об обо от ото из изо к ко с со у по за для до без через между среди около против ради " +
    // personal and reflexive pronouns
    "я меня мне мной мною мы нас нам нами ты тебя тебе тобой тобою вы вас вам вами он его него ему нему им ним нём нем " +
    "она её ее неё нее ей ней ею нею оно они их них ими ними себя себе собой собою " +
    // possessives
    "мой моя моё мое мои моего моей моему моим моих моими моею твой твоя твоё твое твои твоего твоей твоему твоим твоих твоими твоею " +
    "свой своя своё свое свои своего своей своему своим своих своими своею наш наша наше наши нашего нашей нашему нашим наших нашими " +
    "ваш ваша ваше ваши вашего вашей вашему вашим ваших вашими " +
    // demonstratives, relatives, interrogatives
    "чрез котором которою " +
    "этот эта это эти этого этой этому этим этих этими тот та то те того той тому тем тех теми сей сия сие сии сего сей сему сим сих " +
    "который которая которое которые которого которой которому которым которых которыми кто кого кому кем ком чего чему чем чём " +
    // быть
    "быть был была было были есть будет будут буду будешь будем будете будь будьте суть еси есмь"
  ).split(" "),
);

const CYR: Record<string, string> = Object.fromEntries(
  "а a б b в v г g д d е e ё e ж zh з z и i й i к k л l м m н n о o п p р r с s т t у u ф f х h ц ts ч ch ш sh щ sh ъ _ ы y ь _ э e ю yu я ya"
    .split(" ")
    .reduce<string[][]>((acc, x, i, all) => (i % 2 ? acc : [...acc, [x, all[i + 1]]]), [])
    .map(([c, l]) => [c, l === "_" ? "" : l]),
);
/** Cyrillic → Latin letters, so a Russian name can be compared with the KJV's ("Давида" → davida ~ david). */
export const latinRu = (w: string) => [...w.toLowerCase()].map((c) => CYR[c] ?? c).join("");

/**
 * Russian learning stem: the first four letters (ё read as е, reflexive -ся/-сь dropped): сотворил, сотворить → сотв;
 * землю, земли → земл. Russian endings are too many for a light suffix list (tried Dec 28: 93.1% on Gen 1 + John 1;
 * the first 4 letters 96.1%, 5 94.4%, 6 93.9%). Tags keep the word as written.
 */
export function stemRu(w: string): string {
  const x = w.toLowerCase().replace(/ё/g, "е").replace(/^(.{3,}?)(ся|сь)$/, "$1");
  return x.slice(0, 4);
}

/** Portuguese grammar words: never tagged. */
export const STOP_PT = new Set(
  (
    // articles, contractions
    "o a os as um uma uns umas do da dos das no na nos nas num numa nuns numas ao aos à às pelo pela pelos pelas dum duma " +
    // personal and reflexive pronouns, clitics (fez-se → fez, se)
    "eu tu ele ela eles elas nós vós me te se lhe lhes vos mim ti si comigo contigo consigo conosco convosco lo la los las no " +
    // possessives
    "meu minha meus minhas teu tua teus tuas seu sua seus suas nosso nossa nossos nossas vosso vossa vossos vossas " +
    // demonstratives, relatives, interrogatives
    "este esta estes estas isto esse essa esses essas isso aquele aquela aqueles aquelas aquilo deste desta destes destas disto " +
    "desse dessa desses dessas disso daquele daquela daqueles daquelas daquilo neste nesta nestes nestas nisto nesse nessa nisso " +
    "naquele naquela naqueles naquelas naquilo àquele àquela que quem qual quais cujo cuja cujos cujas " +
    // negation
    "não nem " +
    // ser
    "ser sou és é somos sois são era eras éramos éreis eram fui foste foi fomos fostes foram fora seja sejas sejamos sejais sejam " +
    "fosse fosses fôssemos fossem for formos forem serei serás será seremos sereis serão seria seriam sido sendo " +
    // estar
    "estar estou estás está estamos estais estão estava estavas estavam esteve estiveram esteja estejam estivesse estivessem estando " +
    // ter, haver
    "ter tenho tens tem temos tendes têm tinha tinhas tinham teve tiveram tenha tenham tivesse tivessem terá terão teria tido tendo " +
    "haver hei hás há havemos haveis hão havia haviam houve houveram haja hajam houvesse haverá haverão havido havendo " +
    // prepositions
    "de em por para com sem sobre sob entre até contra desde perante após ante trás " +
    // conjunctions and little linking words
    "e ou mas porém pois porque porquanto se como quando também logo contudo todavia portanto assim conforme " +
    // interjections
    "ó oh ah " +
    // de/em + pronoun contractions and "ei" (Dec 29, found carrying numbers: 1Ch 29:3 "ei" = H7521)
    "dele dela deles delas nele nela neles nelas nesses nessas ei"
  ).split(" "),
);

/** Light Portuguese stemmer for learning (criou, criar, criado → cri; águas → águ). Tags keep the word as written. */
export function stemPt(w: string): string {
  const x = w.toLowerCase().normalize("NFC");
  const m = /^(.{3,}?)(aram|eram|iram|avam|iam|ando|endo|indo|ados|adas|idos|idas|ado|ada|ido|ida|ará|erá|irá|ões|ãos|ão|ar|er|ir|ou|eu|iu|am|em|as|es|os|a|e|o|s)$/.exec(x);
  return m ? m[1] : x;
}

// ---------------------------------------------------------------- Chinese (cuv-s)

/**
 * Chinese grammar words (Chinese Union Version, simplified): never tagged. Structural and aspect particles, pronouns,
 * demonstratives, 是 / 有 / 乃 (be, have, exist), prepositions and localisers, conjunctions, negation, auxiliaries,
 * measure words. Not 地 / 得 (also "earth", "obtain") or 能 (G1410, "can", which the KJV tags too).
 */
export const STOP_ZH = new Set(
  (
    // particles
    "的 了 着 过 之 所 呢 吗 啊 阿 呀 吧 哉 乎 矣 焉 么 " +
    // pronouns, demonstratives, interrogatives
    "我 你 他 她 它 我们 你们 他们 她们 它们 咱们 自己 己 尔 汝 吾 其 彼 此 这 那 这些 那些 这样 那样 这个 那个 这般 如此 谁 什么 甚么 何 哪 " +
    // be, have, exist
    "是 有 乃 乃是 就是 便是 不是 原是 " +
    // prepositions and localisers
    "在 于 从 自 向 往 到 对 给 把 被 将 为 为着 为了 替 由 借着 藉着 照着 按着 按 照 同 与 和 跟 及 以 里 上 下 " +
    // conjunctions and linking adverbs
    "并 且 而 而且 或 或是 但 但是 却 只是 然而 因 因为 所以 因此 于是 若 若是 倘若 如 如同 像 好像 虽然 虽 就 便 也 又 都 还 " +
    // negation
    "不 没 没有 未 非 勿 莫 别 不要 不可 不能 不致 " +
    // auxiliaries and aspect adverbs
    "必 要 会 可 当 应当 该 已 已经 曾 必要 将要 必将 就要 " +
    // measure words
    "个 位 件 条 些 " +
    // found carrying numbers in the first run by the grammar gate (Dec 29, Fable): "since", "how could", "even", "may",
    // "there / here / where", "among / inside", "how / why", "one another", "someone", "until", "all"
    "既 既然 岂 岂可 岂非 连 甚至 可以 那里 这里 哪里 里面 中间 之中 之间 之下 之上 怎样 怎么 如何 为什么 为何 何必 何其 何曾 " +
    "彼此 有人 所有 无论 不论 不但 不但如此 直到 自从 从此 还有 还要 们 不如 当下 不过 如下 与其 这么 那么 过于 不必 并非 莫非 若非 未必 而已 因而 并且 " +
    // "than" (比大卫 "than David" was joined to the name on Dec 29)
    "比 " +
    // round 2: conjunctions, indefinite and interrogative pronouns found carrying numbers by the gate's own wider list
    "免得 只要 或者 除了 何况 以致 不然 纵然 即便 除非 况且 至于 此外 某 某人 大家 人家 本身 各自 多少 几时 何时 岂能 似乎 仿佛 好比 犹如 遂 故 尚且 倘或 如果 什么样 假如 以至"
  ).split(" "),
);
/** A word made only of STOP_ZH's single characters is grammar too (是从, 不了, 就让), but for these content words. */
const ZH_STOP_CH = new Set([...STOP_ZH].filter((w) => w.length === 1));
const ZH_CONTENT = new Set(["以为", "不同", "跟着", "跟随", "所在", "是非", "上当"]);
export const stopZh = (w: string) => STOP_ZH.has(w) || (w.length > 1 && !ZH_CONTENT.has(w) && [...w].every((c) => ZH_STOP_CH.has(c) || c === "让"));

/**
 * The verse cut into words by scripts/segment-zh.py (jieba; Chinese has no spaces), read once. Each verse's pieces,
 * punctuation and spaces included, rebuild its text exactly.
 */
let zhSeg: Record<string, string[]> | null = null;
async function loadZhSeg(version: string) {
  const f = path.join(ROOT, ".cache", "zh-seg", `${version}.json`);
  try {
    zhSeg = JSON.parse(await readFile(f, "utf8"));
  } catch {
    throw new Error(`realign-strongs: ${path.relative(ROOT, f)} is missing; run: python -I scripts/segment-zh.py ${version}`);
  }
}
/**
 * For joining Chinese name pieces: the Strong's numbers that are names (every item of the lexicon's KJV renderings
 * begins with a capital letter: "Hebron.", "Egypt, Egyptians, Mizraim."; not "Ai (from margin), city" or "Gentile,
 * heathen, nation"), and the characters names are spelled with: in at least 3 names of scripts/zh-names.json (made by
 * segment-zh.py), and inside one of those names in at least 60% of their uses in the whole text (so 从, 见, 属, 里,
 * 便, 生, 来, which are in names too, are not: tried Dec 29 without this, "从耶路撒冷", "见大卫", "保罗从" came out).
 */
let zhNames: { proper: Set<string>; loose: Set<string>; chars: Set<string>; list: Set<string> } | null = null;
async function loadZhNames(texts: string[]) {
  const lex: Record<string, { kjv?: string }> = JSON.parse(await readFile(path.join(ROOT, "data", "lexicon", "strongs.json"), "utf8"));
  const names: string[] = JSON.parse(await readFile(path.join(ROOT, "scripts", "zh-names.json"), "utf8"));
  const inNames = new Map<string, number>();
  for (const s of names) for (const c of new Set(s)) if (c !== "·") inNames.set(c, (inNames.get(c) ?? 0) + 1);
  const total = new Map<string, number>(), inside = new Map<string, number>();
  const longest = [...names].sort((a, b) => b.length - a.length);
  for (let t of texts) {
    for (const c of t) total.set(c, (total.get(c) ?? 0) + 1);
    for (const s of longest)
      if (t.includes(s)) {
        const k = t.split(s).length - 1;
        for (const c of s) inside.set(c, (inside.get(c) ?? 0) + k);
        t = t.split(s).join("|");
      }
  }
  const items = (k: string) => k.replace(/\[(?:idiom|phrase)\]|\bX\b/g, "").split(",").map((x) => x.trim()).filter(Boolean);
  zhNames = {
    proper: new Set(Object.entries(lex).filter(([, e]) => { const it = items(e.kjv ?? ""); return it.length > 0 && it.every((x) => /^[A-Z][a-z]/.test(x)); }).map(([k]) => k)),
    // a name among other renderings ("Canaan, merchant, traffick"): the first one capitalised
    loose: new Set(Object.entries(lex).filter(([, e]) => /^[A-Z][a-z]/.test(items(e.kjv ?? "")[0] ?? "")).map(([k]) => k)),
    chars: new Set([...inNames].filter(([c, n]) => n >= 3 && (inside.get(c) ?? 0) >= 0.6 * (total.get(c) ?? 1)).map(([c]) => c)),
    list: new Set(names),
  };
}
/** The verse's words with their character offsets (pieces without a letter, i.e. punctuation and spaces, left out). */
function zhWords(book: string, key: string, text: string): { w: string; at: number }[] {
  const pieces = zhSeg?.[`${book} ${key}`];
  if (!pieces || pieces.join("") !== text) throw new Error(`realign-strongs: segmentation does not match the text of ${book} ${key}; re-run scripts/segment-zh.py`);
  const out: { w: string; at: number }[] = [];
  let at = 0;
  for (const p of pieces) {
    if (/[\p{L}\p{N}]/u.test(p)) out.push({ w: p, at });
    at += p.length;
  }
  return out;
}

/** A language the foreign tagger knows: its grammar words, elision rule, learning stem, and spelling for names. */
type Lang = {
  stop: { has(w: string): boolean };
  unElide: (w: string) => string;
  stem: (w: string) => string;
  latin?: (w: string) => string;
  moreFunc?: boolean;
  cut?: number;
  /** Words come from a segmentation with offsets (Chinese), not from spaces; tags the reader would place elsewhere are dropped. */
  seg?: boolean;
};
export const LANGS: Record<string, Lang> = {
  lsg1910: { stop: STOP_FR, unElide, stem: stemFr },
  diodati: { stop: STOP_IT, unElide: unElideIt, stem: stemIt, moreFunc: true },
  synodal: { stop: STOP_RU, unElide: (w) => w, stem: stemRu, latin: latinRu, moreFunc: true },
  // cut: the stem's first 4 letters only (Gen 1 + John 1: 95.0%, against 94.8% uncut and 94.5% at 5)
  blivre: { stop: STOP_PT, unElide: (w) => w, stem: stemPt, moreFunc: true, cut: 4 },
  "cuv-s": { stop: { has: stopZh }, unElide: (w) => w, stem: (w) => w, moreFunc: true, seg: true },
};

/**
 * Tag a foreign text afresh (Segond, Diodati, Synodal, Bíblia Livre; eBible's French tags are not trusted at all). Learned, not looked up: IBM Model 1,
 * trained both ways over the whole Bible between the French verse (grammar words removed, light stems) and the
 * Strong's numbers that really are in that verse (Hebrew OT / Greek NT words, plus the KJV's numbers):
 *   - forward: each French word picks the number it most likely translates (or none);
 *   - backward: each number picks the French word that most likely renders it (or none);
 *   - a (word, number) pair scores the geometric mean of the two, so both directions must agree.
 * Then per verse: the surest pairs first, each number used about as often as the verse has it (one use per
 * number); a word whose choice was used up keeps it only if very sure (two French words for one original word:
 * "connus d’avance", "premier-né"); anything under the bar is left untagged.
 */
async function realignForeign(L: Lang) {
  const files = (await readdir(path.join(DATA, "kjv"))).filter((f) => f.endsWith(".json"));
  const fIds = new Map<string, number>([["", 0]]); // 0 = NULL
  const nIds = new Map<string, number>([["", 0]]);
  const nNames: string[] = [""];
  const fid = (s: string) => {
    let i = fIds.get(s);
    if (i === undefined) fIds.set(s, (i = fIds.size));
    return i;
  };
  const nid = (s: string) => {
    let i = nIds.get(s);
    if (i === undefined) nIds.set(s, (i = nIds.size)), nNames.push(s);
    return i;
  };
  const eIds = new Map<string, number>([["", 0]]);
  const eid = (s: string) => {
    let i = eIds.get(s);
    if (i === undefined) eIds.set(s, (i = eIds.size));
    return i;
  };
  /** f: French stems; n: the verse's numbers (once per use); e: the KJV's tagged English words, en: their numbers. */
  /** Chinese only: c = the characters of the verse's words (cOf: per word), a second, character-level model. */
  type Verse = { book: string; key: string; surf: string[]; at: number[]; text: string; f: number[]; c: number[]; cOf: number[][]; n: number[]; e: number[]; en: number[][]; names: [string, number[]][] };
  const cIds = new Map<string, number>([["", 0]]);
  const cid = (s: string) => {
    let i = cIds.get(s);
    if (i === undefined) cIds.set(s, (i = cIds.size));
    return i;
  };
  const verses: Verse[] = [];
  if (L.seg) await loadZhSeg(TARGET);
  for (const f of files) {
    const book = f.replace(/\.json$/, "");
    const all = await Promise.all(REFS.map((r) => read(r, f)));
    const refs = all.filter(Boolean) as BookTags[];
    const kjvOf = () => all[REFS.indexOf("kjv")];
    for (const [key, t] of await chapters(TARGET, book)) {
      const cand = new Map<string, number>();
      for (const r of refs) {
        const here = new Map<string, number>();
        for (const [, ...nums] of r[key] ?? []) for (const n of nums) if (!PARTICLES.has(n)) bump(here, n);
        for (const [n, c] of here) cand.set(n, Math.max(cand.get(n) ?? 0, c));
      }
      if (!cand.size) continue;
      const surf: string[] = [];
      const at: number[] = [];
      const fs: number[] = [];
      for (const { w: raw, at: a } of L.seg ? zhWords(book, key, t) : words(t).map((w) => ({ w, at: -1 }))) {
        const w = L.unElide(raw);
        if (L.stop.has(w.toLowerCase()) || /^\d/.test(w)) continue;
        surf.push(w);
        at.push(a);
        fs.push(fid(L.cut ? L.stem(w).slice(0, L.cut) : L.stem(w)));
      }
      const ns: number[] = [];
      for (const [n, c] of cand) for (let k = 0; k < c; k++) ns.push(nid(n));
      const es: number[] = [], en: number[][] = [];
      const names: [string, number[]][] = [];
      for (const [s, ...nums] of kjvOf()?.[key] ?? [])
        for (const w of words(s)) {
          const ok = nums.filter((n) => !PARTICLES.has(n));
          if (!ok.length) continue;
          es.push(eid(stemEn(w)));
          en.push(ok.map(nid));
          if (/^\p{Lu}/u.test(w) && w.length > 2) names.push([plain(w), ok.map(nid)]);
        }
      const cOf = L.seg ? surf.map((w) => [...w].map(cid)) : [];
      verses.push({ book, key, surf, at, text: L.seg ? t : "", f: fs, c: cOf.flat(), cOf, n: ns, e: es, en, names });
    }
  }

  // IBM Model 1 both ways. t[a*W+b] = P(b | a); keys are numbers so the tables stay small.
  const NF = fIds.size, NN = nIds.size;
  const ITER = 8;
  const train = (src: (v: Verse) => number[], tgt: (v: Verse) => number[], NT: number) => {
    let t = new Map<number, number>();
    const init = 1 / NT;
    for (let it = 0; it < ITER; it++) {
      const count = new Map<number, number>();
      const tot = new Map<number, number>();
      for (const v of verses) {
        const s = [0, ...src(v)];
        for (const b of tgt(v)) {
          let z = 0;
          for (const a of s) z += it ? t.get(a * NT + b) ?? 0 : init;
          if (!z) continue;
          for (const a of s) {
            const p = (it ? t.get(a * NT + b) ?? 0 : init) / z;
            if (p < 1e-6) continue;
            count.set(a * NT + b, (count.get(a * NT + b) ?? 0) + p);
            tot.set(a, (tot.get(a) ?? 0) + p);
          }
        }
      }
      t = new Map();
      for (const [k, c] of count) t.set(k, c / tot.get(Math.floor(k / NT))!);
    }
    return t;
  };
  const NE = eIds.size;
  const fwd = train((v) => v.n, (v) => v.f, NF); // P(French stem | number)
  const bwd = train((v) => v.f, (v) => v.n, NN); // P(number | French stem)
  const efw = train((v) => v.e, (v) => v.f, NF); // P(French stem | KJV English word)
  const ebw = train((v) => v.f, (v) => v.e, NE); // P(KJV English word | French stem)
  // Chinese: the same model over single characters, so a word seldom written alone (渊, mostly in 深渊; 昼, in 白昼)
  // borrows what its characters learned elsewhere
  const NC = cIds.size;
  const cfw = L.seg ? train((v) => v.n, (v) => v.c, NC) : new Map<number, number>(); // P(character | number)
  const cbw = L.seg ? train((v) => v.c, (v) => v.n, NN) : new Map<number, number>(); // P(number | character)

  /** Which of the verse's src items produced target b: posterior per distinct src id (NULL left out). */
  const post = (t: Map<number, number>, NT: number, src: number[], b: number) => {
    let z = t.get(b) ?? 0;
    for (const a of src) z += t.get(a * NT + b) ?? 0;
    const out = new Map<number, number>();
    if (z) for (const a of src) out.set(a, (out.get(a) ?? 0) + (t.get(a * NT + b) ?? 0) / z);
    return out;
  };

  const FUNC = new Set([...FUNCTION_NUMS, ...(L.moreFunc ? MORE_FUNCTION_NUMS : [])].map((n) => nIds.get(n)).filter((i): i is number => i !== undefined));
  const FUNC_MIN = 0.6;
  // (plus "they are" G1526, "being" G5607, "I am" G1510 for Chinese only, Fable round 5: 昔 = G5607 5x in Revelation,
  // 一样 / 既然如此 = G1526; MORE_FUNCTION_NUMS itself is shared with the Italian, Russian and Portuguese taggers)
  const ZH_NEVER = new Set([...MORE_FUNCTION_NUMS, "G1526", "G5607", "G1510"].map((n) => nIds.get(n)).filter((i): i is number => i !== undefined));
  const MIN = 0.3; // the pair must be at least this sure, else the word stays untagged
  const REUSE = 0.6; // a number already used in the verse goes to a second word only this sure
  let tagged = 0, untagged = 0, reused = 0, misplaced = 0, namePieces = 0;
  if (L.seg) await loadZhNames(verses.map((v) => v.text));
  // Chinese names by votes on their order (Fable, Dec 29: names that always share their verses can't be told apart by counting:
  // 阿拉法 / 俄梅戛 had each other's numbers, 米煞 had Abed-nego's, 撒慕拿 Zebah's). Votes, over the whole Bible: a verse
  // whose names (zh-names.json, in reading order) and the KJV's name numbers (in its order) are as many as each other
  // pairs them by place: a full vote when it is one name, 0.3 when more (Chinese puts "of" first, so "Gog, the land of
  // Magog" is 玛各地的歌革: place in a longer verse is only a hint). A name takes the number its votes give (0.6+, 60%+:
  // one verse of its own, or two that agree).
  // "Twins", two name numbers in each other's verses 80%+ of the time (2+ verses): a name left with one of them and no vote
  // is left untagged rather than guessed.
  const kjvNames = (v: Verse) => {
    const out: number[] = [];
    for (const ns of v.en) for (const n of ns) if (zhNames!.proper.has(nNames[n]) && !out.includes(n)) out.push(n);
    return out;
  };
  const zhNamesIn = (v: Verse) => {
    const out: string[] = [];
    for (const { w } of zhWords(v.book, v.key, v.text)) if (zhNames!.list.has(w) && !out.includes(w)) out.push(w);
    return out;
  };
  const votes = new Map<string, Map<number, number>>();
  const twins = new Map<number, Set<number>>();
  if (L.seg) {
    const cnt = new Map<number, number>(), co = new Map<string, number>();
    for (const v of verses) {
      const cn = zhNamesIn(v), kn = kjvNames(v);
      if (cn.length && cn.length === kn.length)
        cn.forEach((w, i) => {
          const m = votes.get(w) ?? new Map<number, number>();
          m.set(kn[i], (m.get(kn[i]) ?? 0) + (cn.length === 1 ? 1 : 0.3));
          votes.set(w, m);
        });
      const ps = [...new Set(v.n)].filter((n) => zhNames!.proper.has(nNames[n]));
      for (const a of ps) {
        cnt.set(a, (cnt.get(a) ?? 0) + 1);
        for (const b of ps) if (a < b) co.set(`${a},${b}`, (co.get(`${a},${b}`) ?? 0) + 1);
      }
    }
    for (const [k, c] of co) {
      const [a, b] = k.split(",").map(Number);
      if (c >= 2 && c >= 0.8 * Math.min(cnt.get(a)!, cnt.get(b)!)) {
        twins.set(a, (twins.get(a) ?? new Set()).add(b));
        twins.set(b, (twins.get(b) ?? new Set()).add(a));
      }
    }
  }
  let byVote = 0, twinDropped = 0, offName = 0;
  const zhText = L.seg ? verses.map((v) => v.text).join("\n") : "";
  const books = new Map<string, BookTags>();
  const shown: string[] = [];
  for (const v of verses) {
    const nCount = new Map<number, number>();
    for (const n of v.n) nCount.set(n, (nCount.get(n) ?? 0) + 1);
    const nums = [...nCount.keys()];
    const fSet = [...new Set(v.f)];
    const key = (f: number, n: number) => f * NN + n;
    // direct: forward (which number made this French word) x backward (which French word renders this number)
    const pf = new Map<number, number>(), pb = new Map<number, number>();
    for (const f of fSet) for (const [n, p] of post(fwd, NF, v.n, f)) pf.set(key(f, n), p);
    for (const n of nums) for (const [f, p] of post(bwd, NN, v.f, n)) pb.set(key(f, n), Math.max(pb.get(key(f, n)) ?? 0, p));
    // through the KJV: which KJV word this French word renders, and the number the KJV's hand tagging gives it
    const qf = new Map<number, number>(), qb = new Map<number, number>();
    const eNums = new Map<number, Set<number>>();
    v.e.forEach((e, k) => {
      const set = eNums.get(e) ?? new Set<number>();
      for (const n of v.en[k]) set.add(n);
      eNums.set(e, set);
    });
    for (const f of fSet)
      for (const [e, p] of post(efw, NF, v.e, f)) for (const n of eNums.get(e)!) qf.set(key(f, n), (qf.get(key(f, n)) ?? 0) + p);
    for (const e of eNums.keys())
      for (const [f, p] of post(ebw, NE, v.f, e)) for (const n of eNums.get(e)!) qb.set(key(f, n), Math.max(qb.get(key(f, n)) ?? 0, p));
    // names: a capitalised French word spelled like one of the KJV's names in the verse takes that name's number
    // (Bigthan / Théresch always share their verses, so counting alone cannot tell them apart)
    v.surf.forEach((w, i) => {
      if (!/^\p{Lu}/u.test(w)) return;
      const p = plain(L.latin ? L.latin(w) : w);
      for (const [name, ns] of v.names)
        if (similar(p, name) >= 0.5)
          for (const n of ns) qf.set(key(v.f[i], n), 1), qb.set(key(v.f[i], n), 1);
    });
    const g = (m: Map<number, number>, m2: Map<number, number>, k: number) => Math.sqrt(Math.min(1, m.get(k) ?? 0) * Math.min(1, m2.get(k) ?? 0));
    const ckey = (c: number, n: number) => c * NN + n;
    const rf = new Map<number, number>(), rb = new Map<number, number>();
    if (L.seg) {
      for (const c of new Set(v.c)) for (const [n, p] of post(cfw, NC, v.n, c)) rf.set(ckey(c, n), p);
      for (const n of nums) for (const [c, p] of post(cbw, NN, v.c, n)) rb.set(ckey(c, n), Math.max(rb.get(ckey(c, n)) ?? 0, p));
    }
    const score = (f: number, n: number, i: number) => {
      const d = g(pf, pb, key(f, n)), q = g(qf, qb, key(f, n));
      // averaged: on Gen 1 + John 1 either alone was ~94.5%, together 96% (French); Chinese adds its character model
      // (Gen 1 + John 1, the tuned half: 95.6% without it, 96.3% with it, and more words tagged; measured before the
      // grammar and name fixes of the same day)
      const s = L.seg ? (d + q + Math.max(0, ...v.cOf[i].map((c) => g(rf, rb, ckey(c, n))))) / 3 : (d + q) / 2;
      // a grammar word of the original goes to a French word only on a strong habit ("non" = G3756)
      // Chinese: the Greek pronoun and "be" numbers (MORE_FUNCTION_NUMS) never go to a Chinese word, whose pronouns are
      // all grammar words (祖宗 "ancestors" took G2257 "our" 21 times, Fable round 4)
      if (L.seg && ZH_NEVER.has(n)) return 0;
      return FUNC.has(n) && s < FUNC_MIN ? 0 : s;
    };
    const pairs: { i: number; n: number; s: number }[] = [];
    v.f.forEach((f, i) => {
      for (const n of nums) {
        const s = score(f, n, i);
        if (s >= MIN) pairs.push({ i, n, s });
      }
    });
    pairs.sort((a, b) => b.s - a.s || a.i - b.i);
    const left = new Map(nCount);
    const pick = v.f.map(() => 0);
    for (const x of pairs) {
      if (pick[x.i] || !(left.get(x.n)! > 0)) continue;
      pick[x.i] = x.n;
      left.set(x.n, left.get(x.n)! - 1);
    }
    // two French words for one original word sit side by side ("Bien-aimé", "premier-né", "connus d’avance")
    const first = pick.slice();
    for (const x of pairs)
      if (!pick[x.i] && x.s >= REUSE && (first[x.i - 1] === x.n || first[x.i + 1] === x.n)) {
        pick[x.i] = x.n;
        reused++;
      }
    const out: Tag[] = [];
    const outAt: number[] = [];
    v.surf.forEach((w, i) => {
      if (pick[i]) out.push([w, nNames[pick[i]]]), outAt.push(v.at[i]), tagged++;
      else untagged++;
    });
    if (L.seg) {
      // Chinese names jieba doesn't know come out in pieces (1 Ch 15:18 撒迦 / 利雅 = Zechariah). A tag whose number is a
      // name takes in the pieces right beside it (no gap) that are spelled only with name characters, are not grammar
      // words, and are untagged or carry the same number: at most 3 more pieces, each at most 2 characters.
      const all = zhWords(v.book, v.key, v.text);
      const tagAt = new Map<number, string>();
      out.forEach(([, n], j) => tagAt.set(outAt[j], n));
      // names by their votes (see above)
      {
        const want = new Map<string, number>();
        for (const p of all) {
          const m = votes.get(p.w);
          if (!m || want.has(p.w)) continue;
          const here = [...m].filter(([n]) => nCount.has(n)).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
          if (!here.length) continue;
          // share among all its votes of the same testament (per verse instead, 耶稣 took Christ's number in Rom 8:34,
          // where the KJV's Greek has only "Christ", and 歌革 took "Lord GOD"'s in Ezekiel 38-39)
          const same = [...m].filter(([n]) => nNames[n][0] === nNames[here[0][0]][0]).reduce((t, [, c]) => t + c, 0);
          if (here[0][1] >= 0.6 && here[0][1] >= 0.6 * same) want.set(p.w, here[0][0]);
        }
        const forced = new Set<number>();
        for (const p of all) {
          const n = want.get(p.w);
          if (n === undefined) continue;
          if (tagAt.get(p.at) !== nNames[n]) {
            if (!tagAt.has(p.at)) tagged++;
            tagAt.set(p.at, nNames[n]);
            byVote++;
          }
          forced.add(p.at);
        }
        // a name with a twin's number in a verse that has both, and no vote: left untagged
        for (const [at, n] of [...tagAt]) {
          const id = nIds.get(n)!;
          if (forced.has(at) || !zhNames!.proper.has(n)) continue;
          if ([...(twins.get(id) ?? [])].some((t) => nCount.has(t))) tagAt.delete(at), tagged--, twinDropped++;
        }
        // a number now on more words than the verse has it: the words not given it by name lose it
        const uses = new Map<string, number[]>();
        for (const [at, n] of tagAt) uses.set(n, [...(uses.get(n) ?? []), at]);
        for (const [n, ats] of uses) {
          const max = nCount.get(nIds.get(n)!) ?? 1;
          if (ats.length > max && ats.some((a) => forced.has(a)))
            for (const a of ats.filter((x) => !forced.has(x)).slice(0, ats.length - max)) tagAt.delete(a), tagged--;
        }
      }
      const used = new Set<number>();
      const joined: { w: string; at: number; n: string }[] = [];
      for (let j = 0; j < all.length; j++) {
        const n = tagAt.get(all[j].at);
        if (!n || used.has(j)) continue;
        let a = j, z = j;
        if (zhNames!.proper.has(n)) {
          // a name's first character that is also a grammar word (以利押 = 以 / 利押, 以西结, 该亚法, 非尼哈, 阿拉法) joins too,
          // on the left only, when the whole is written at least twice in the Bible (Fable round 3: 利押 16x, 西结 4x)
          const lead = (k: number) =>
            k === a - 1 && all[k].w.length === 1 && "以非该阿".includes(all[k].w) && !tagAt.has(all[k].at) && zhText.split(all[k].w + all[a].w).length > 2;
          const ok = (k: number) =>
            k >= 0 && k < all.length && !used.has(k) && (tagAt.get(all[k].at) ?? n) === n && all[k].w.length <= 2 &&
            ((!L.stop.has(all[k].w) && [...all[k].w].every((c) => zhNames!.chars.has(c))) || lead(k));
          const next = (k: number, l: number) => all[k].at + all[k].w.length === all[l].at;
          while (z - a < 3 && ok(a - 1) && next(a - 1, a)) a--;
          while (z - a < 3 && ok(z + 1) && next(z, z + 1)) z++;
        }
        for (let k = a; k <= z; k++) {
          if (k !== j && tagAt.has(all[k].at)) tagged--;
          if (k !== j) namePieces++;
          used.add(k);
        }
        joined.push({ w: v.text.slice(all[a].at, all[z].at + all[z].w.length), at: all[a].at, n });
      }
      out.length = 0;
      outAt.length = 0;
      // Fable round 4: a name's number only on a name (scripts/zh-names.json, or a joined name spelled only in name
      // characters): Ruth's H7327 had gone to 催 and 麦穗 while 路得 was cut in two; and a name only with a name's number
      // (保罗 had τε G5037, 祖宗 "our" G2257): otherwise left untagged
      const nameLike = (w: string) =>
        zhNames!.list.has(w) || (w.length > 1 && [...w].every((c) => zhNames!.chars.has(c) || "以非该阿·".includes(c)));
      // (the second rule only for names of two characters or more, with the looser test for a name's number: 迦南 =
      // H3667 "Canaan, merchant, traffick"; one-character names, 含 闪 嫩, are ordinary words too)
      for (const x of joined) {
        const proper = zhNames!.proper.has(x.n);
        if ((proper && !nameLike(x.w)) || (x.w.length > 1 && !zhNames!.loose.has(x.n) && zhNames!.list.has(x.w))) {
          tagged--, offName++;
          continue;
        }
        out.push([x.w, x.n]), outAt.push(x.at);
      }
      // Chinese: the reader finds each tag by searching the verse in order (lib/strongs.ts spans). A tag that search
      // would put anywhere but on its own word (an earlier, untagged 光 inside 光明) is dropped, and the search re-run.
      for (let bad = true; bad; ) {
        const sp = spans(v.text, out);
        const k = out.findIndex((_, j) => sp[j]?.start !== outAt[j]);
        bad = k >= 0;
        if (bad) out.splice(k, 1), outAt.splice(k, 1), tagged--, untagged++, misplaced++;
      }
    }
    const b = books.get(v.book) ?? {};
    b[v.key] = out;
    books.set(v.book, b);
    if (SHOW.has(`${v.book}:${v.key}`)) shown.push(`${v.book} ${v.key}: ${out.map(([w, n]) => `${w}=${n}`).join(" ")}`);
  }
  console.log(shown.join("\n"));
  console.log(
    `${TARGET}: ${verses.length} verses, ${tagged} words tagged (${reused} sharing a number with a word next to it), ${untagged} content words left untagged` +
      `${L.seg ? ` (${misplaced} dropped: the reader would place them on another word; ${namePieces} name pieces joined to the name beside them; names numbered by their votes: ${byVote}; names with a twin's number left untagged: ${twinDropped}; a name's number off a name, or a name with another number, left untagged: ${offName})` : ""}; ` +
      `${(process.memoryUsage().rss / 1e9).toFixed(1)} GB peak-ish`,
  );
  await writeBooks(books);
}

// ---------------------------------------------------------------- English (web, asv, bbe)

/** Words in a verse, in reading order (apostrophes kept inside a word: "hasn’t", "God’s"). */
export function words(text: string): string[] {
  return text.match(/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu) ?? [];
}
/** Lower case, possessive dropped. */
export const norm = (w: string) => w.toLowerCase().replace(/['’]s$/, "");
/** Light English stem: believeth / believes / believed / believing → believ; heavens → heaven. */
export function stemEn(w: string): string {
  const x = norm(w);
  const m = /^(.{3,}?)(eth|est|ing|ed|es|s|e)$/.exec(x);
  return m ? m[1] : x;
}

type Stats = { occ: Map<string, number>; tagged: Map<string, number>; pair: Map<string, number> };
const newStats = (): Stats => ({ occ: new Map(), tagged: new Map(), pair: new Map() });
const bump = (m: Map<string, number>, k: string, by = 1) => m.set(k, (m.get(k) ?? 0) + by);

async function chapters(version: string, book: string) {
  const out = new Map<string, string>();
  let names: string[] = [];
  try {
    names = await readdir(path.join(TEXTS, version, book));
  } catch {
    return out;
  }
  for (const f of names) {
    if (!/^\d+\.json$/.test(f)) continue;
    const c = JSON.parse(await readFile(path.join(TEXTS, version, book, f), "utf8"));
    for (const v of c.verses) if (!v.cont) out.set(`${c.chapter}:${v.v}`, v.t as string);
  }
  return out;
}

async function realignEnglish() {
  const files = (await readdir(path.join(DATA, "kjv"))).filter((f) => f.endsWith(".json"));
  // 1. The KJV as dictionary: per word (exact) and per stem, how often it occurs, how often it is tagged, with what.
  const exact = newStats();
  const stem = newStats();
  /** cand: number → how many times it is in the verse (Hebrew/Greek words; the KJV's count if more, 1 if only there). */
  type Verse = { book: string; key: string; text: string; cand: Map<string, number> };
  const verses: Verse[] = [];
  for (const f of files) {
    const book = f.replace(/\.json$/, "");
    const kjv = (await read("kjv", f)) ?? {};
    const kjvText = await chapters("kjv", book);
    for (const text of kjvText.values())
      for (const w of words(text)) {
        bump(exact.occ, norm(w));
        bump(stem.occ, stemEn(w));
      }
    for (const tags of Object.values(kjv))
      for (const [surface, ...nums] of tags)
        for (const w of words(surface)) {
          bump(exact.tagged, norm(w));
          bump(stem.tagged, stemEn(w));
          for (const n of nums) {
            bump(exact.pair, `${norm(w)}|${n}`);
            bump(stem.pair, `${stemEn(w)}|${n}`);
          }
        }
    // 2. The target's verses with the numbers that are really there.
    const refs = (await Promise.all(REFS.map((r) => read(r, f)))).filter(Boolean) as BookTags[];
    const text = await chapters(TARGET, book);
    for (const [key, t] of text) {
      const cand = new Map<string, number>();
      for (const r of refs) {
        const here = new Map<string, number>();
        for (const [, ...nums] of r[key] ?? []) for (const n of nums) bump(here, n);
        for (const [n, c] of here) cand.set(n, Math.max(cand.get(n) ?? 0, c));
      }
      if (cand.size) verses.push({ book, key, text: t, cand });
    }
  }

  // 3. Fallback for words the KJV never uses: verse-level Dice in the target version itself.
  const nW = new Map<string, number>();
  const nN = new Map<string, number>();
  const nWN = new Map<string, number>();
  for (const v of verses) {
    for (const n of v.cand.keys()) bump(nN, n);
    for (const w of new Set(words(v.text).map(stemEn))) {
      bump(nW, w);
      for (const n of v.cand.keys()) bump(nWN, `${w}|${n}`);
    }
  }
  const dice = (w: string, n: string) => (2 * (nWN.get(`${w}|${n}`) ?? 0)) / ((nW.get(w) ?? 0) + (nN.get(n) ?? 0) || 1);

  const MIN_OCC = 5; // enough KJV uses to trust its tagging habit for the word
  const MIN_RATE = 0.35; // the KJV tags the word at least this often (else it is a grammar word there)
  let tagged = 0, untagged = 0, viaKjv = 0, viaDice = 0;
  const books = new Map<string, BookTags>();
  const shown: string[] = [];
  /** Every number this word could stand for in the verse, with a score (KJV habit share, or Dice). */
  const options = (w: string, cand: Map<string, number>): { n: string; p: number; kjv: boolean }[] => {
    const e = norm(w), s = stemEn(w);
    const st = (exact.occ.get(e) ?? 0) >= MIN_OCC ? { s: exact, k: e } : (stem.occ.get(s) ?? 0) >= MIN_OCC ? { s: stem, k: s } : null;
    const out: { n: string; p: number; kjv: boolean }[] = [];
    if (st) {
      const tg = st.s.tagged.get(st.k) ?? 0;
      if (tg / st.s.occ.get(st.k)! < MIN_RATE) return out;
      for (const n of cand.keys()) {
        const c = st.s.pair.get(`${st.k}|${n}`) ?? 0;
        if (c >= 2 && c / tg >= 0.01) out.push({ n, p: c / tg, kjv: true });
      }
    } else {
      for (const n of cand.keys()) {
        if (PARTICLES.has(n)) continue;
        const d = dice(s, n);
        if (d >= 0.15 && (nWN.get(`${s}|${n}`) ?? 0) >= 3) out.push({ n, p: d, kjv: false });
      }
    }
    return out.sort((a, b) => b.p - a.p);
  };
  for (const v of verses) {
    // Competitive linking: the surest (word, number) pairs first, each number used about as often as the verse has it
    // ("herbs" takes H6212, so "grass" gets H1877, not H6212 again). Then a word whose first choice was used up keeps
    // it only when it is a strong habit (two English words for one original word: "only begotten", "takes away").
    const ws = words(v.text);
    const opts = ws.map((w) => options(w, v.cand));
    const left = new Map(v.cand);
    const pick: string[] = ws.map(() => "");
    const via: boolean[] = ws.map(() => true);
    const pairs = opts.flatMap((o, i) => o.map((x) => ({ i, ...x }))).sort((a, b) => b.p - a.p);
    for (const x of pairs) {
      if (pick[x.i] || !(left.get(x.n)! > 0)) continue;
      pick[x.i] = x.n;
      via[x.i] = x.kjv;
      left.set(x.n, left.get(x.n)! - 1);
    }
    for (let i = 0; i < ws.length; i++)
      if (!pick[i] && opts[i][0] && opts[i][0].p >= 0.3) (pick[i] = opts[i][0].n), (via[i] = opts[i][0].kjv);
    const out: Tag[] = [];
    for (let i = 0; i < ws.length; i++) {
      if (pick[i]) {
        out.push([ws[i], pick[i]]);
        tagged++;
        if (via[i]) viaKjv++;
        else viaDice++;
      } else untagged++;
    }
    const b = books.get(v.book) ?? {};
    b[v.key] = out;
    books.set(v.book, b);
    if (SHOW.has(`${v.book}:${v.key}`)) shown.push(`${v.book} ${v.key}: ${out.map(([w, n]) => `${w}=${n}`).join(" ")}`);
  }
  console.log(shown.join("\n"));
  console.log(
    `${TARGET}: ${verses.length} verses, ${tagged} words tagged (${viaKjv} from the KJV's habits, ${viaDice} from verse co-occurrence), ${untagged} left untagged`,
  );
  await writeBooks(books);
}

/** The English versions the KJV-dictionary tagger is for. */
const ENGLISH = new Set(["web", "asv", "bbe"]);

const isMain = !!process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename ?? "");
if (isMain)
  // an unknown name must not fall through to the English tagger (it would tag a foreign text with English habits)
  (LANGS[TARGET]
    ? realignForeign(LANGS[TARGET])
    : ENGLISH.has(TARGET)
      ? realignEnglish()
      : Promise.reject(new Error(`realign-strongs: unknown version "${TARGET}" (known: ${[...ENGLISH, ...Object.keys(LANGS)].join(", ")})`))
  ).catch((e) => {
    console.error(e);
    process.exit(1);
  });
