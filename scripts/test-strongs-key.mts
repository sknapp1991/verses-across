/**
 * How right are the machine-aligned Strong's tags? Scores data/strongs/<version> against an answer key
 * (scripts/strongs-answer-key.json) and fails if a version we show (src/lib/strongs.ts TAGGED) is under 95%.
 *   npx tsx scripts/test-strongs-key.mts [--dir <folder with <version>/<book>.json>] [--only web,asv]
 *
 * The key: every content word (nouns, verbs, adjectives, adverbs; not pronouns, articles, prepositions, auxiliaries,
 * conjunctions or contractions) of Genesis 1, Psalm 23, John 1 and Romans 8 in the WEB and ASV, and Genesis 1 +
 * Psalm 23 in the BBE (2,467 words). Built Dec 28: first filled from the KJV's hand tagging of the same verse
 * where the same word (light stem) carries one number there; every word the KJV does not share (≈480: "expanse",
 * "formless", "livestock", "testified", ...) answered by AI (Claude) from the Hebrew/Greek of the verse; then read through.
 * Where two numbers are both defensible ("said" = G3004 / G2036, the Greek tags' two spellings of one verb) the key
 * accepts either. "-" = no original word behind it (a tag there counts as wrong); ambiguous words are left out.
 *
 * French (lsg1910, 1,004 words): the same four chapters, Gen 1 / Ps 23 / John 1 / Rom 8 whole (Dec 28). Every entry
 * answered by AI (Claude) from the Hebrew/Greek: each content word of the Segond verse read against the verse's Hebrew/Greek words and their
 * Strong's numbers (data/strongs/hebrew|greek, with the lexicon's glosses); where the Greek tags skip a word
 * (John 1:15 κέκραγεν, Rom 8:30 ἐκάλεσεν) the number was taken from the Greek text itself. "-" marks a French word
 * with nothing behind it (Gen 1:16 the second "fit", Rom 8:29 the second "Fils"); quantifiers (tout), être/avoir and
 * words that are only half of a phrase ("rendu" in "rendu témoignage") are left out. Frozen before the French
 * tagger was rewritten; tuned on Gen 1 + John 1 only, Ps 23 + Rom 8 held back from tuning (printed every run, so not blind).
 *
 * Berean Standard Bible (bsb, Dec 28): the same four chapters, every content word of the BSB verse (same exclusions
 * as above, plus all/every/one/each/there/then/also and the like). Where the same word occurs the same number of times
 * in that verse's WEB, ASV or BBE entries with one answer, that answer was copied (835 words). The rest (211, marked
 * "h") were answered from the verse's Hebrew/Greek and the lexicon by an AI helper (Claude) before it looked at the
 * BSB's tags; no person has reviewed them. Alternates are only those the WEB/ASV/BBE entries accept for the same word
 * ("said" G3004|G2036, "Behold"/"Look" G1492|G3708|G2396), nothing wider. Words the BSB supplies with no original word
 * ("according to its kind": the l- prefix; "John replied" where the Greek has only ἔφη) are left out.
 *   FIRST PASS (frozen, the headline): 1,043 entries (1,041 keyed words + 2 "-"), all tagged: 1,016 right, 27 wrong =
 *   97.4% (BSB_FIRST_PASS below; the tags have changed since, so it is recorded, not recomputed).
 *   AFTER reading those misses, the key was changed: two entries REMOVED (John 1:29 "John" and 1:43 "Jesus": not in the
 *   critical Greek text the BSB translates, so supplied words) and three changed (John 1:18 "Son" = μονογενής G3439,
 *   1:41 "first" = πρῶτον G4412, both the critical text's words where the key had followed the KJV's Greek, the TR; Rom
 *   8:22 "groaning together" = G4959, where the copied WEB answer did not fit the BSB's wording). Now 1,041 entries
 *   (1,039 keyed). Known left as it is: John 1:38 "means" is keyed G2059 (TR) where the critical text has G3177.
 * The BSB is publisher-tagged, so it is not in APPROX.
 *
 * Italian (diodati, 1,019 entries), Russian (synodal, 1,026) and Portuguese (blivre, 1,042), Dec 28: the same four
 * chapters, AI-ANSWERED, NOT HUMAN-REVIEWED. Three AI helpers (Claude), one per language, answered every content word
 * of the verse from the verse's Hebrew/Greek words and the lexicon (the KJV's tags and the French key shown only as a
 * guide to which original words are there), before any tags for these versions existed; frozen before the first
 * score. Same exclusions as the French key (pronouns, articles, prepositions, conjunctions, negation, every form of
 * essere/avere, быть, ser/estar/ter/haver, quantifiers, half-phrases). "-" marks words with nothing behind them (the
 * Synodal's Septuagint additions in Gen 1: "И стало так", "И увидел Бог, что это хорошо"). Where the Greek tags skip
 * or mis-number a word (John 1:7 πιστεύσωσιν, Rom 8:33 δικαιῶν) the helpers keyed the right number, which the tagger
 * cannot reach; these count against it. Conventions differ slightly: the Portuguese key accepts only G3708 for the
 * "see" verbs (εἶδον, ἴδε, ὄψει) where the other keys also accept G1492/G2396/G3700, so it is the strictest; it was
 * left as frozen. Tuned on Gen 1 + John 1 only; Ps 23 + Rom 8 held back (printed as two halves). The held-back half
 * is NOT blind: it is printed on every run, so whoever tunes sees it. It was kept out of every tuning decision, but
 * treat it as a check on overfitting, not a sealed test set.
 *   First, untuned run (the French tagger with each language's grammar words and stem): diodati 96.5%, synodal 93.7%,
 *   blivre 95.1%. Tuned on the first half only: more Greek pronoun / "be" numbers treated as grammar (all three), the
 *   first 4 letters as the learning stem (synodal; blivre's stem cut to 4).
 *
 * Chinese Union Version, simplified (cuv-s, 1,077 entries, 53 "-"), Dec 29: the same four chapters, AI-ANSWERED, NOT
 * HUMAN-REVIEWED. Chinese has no spaces, so the verses were first cut into words by scripts/segment-zh.py (jieba, the
 * cut the tagger used then) and the key is written on those words. Three AI helpers (Claude: Gen 1 + Ps 23, John 1,
 * Rom 8) answered every content word from the verse's Hebrew/Greek words and the lexicon (the KJV's tags shown only as
 * a guide), before any cuv-s tags existed; frozen (sha1 75fefbc1...) before the first score and not changed since.
 * Same exclusions as the other keys, in Chinese terms: particles (的 了 着), pronouns, 是 / 有 / 在, prepositions,
 * conjunctions, negation, auxiliaries (必 要 会), measure words, quantifiers (一切 各 都), half-phrases. A word that
 * renders two original words (天地 = heavens + earth) accepts either number. Where the CUV follows the critical Greek
 * text (John 1:28 Bethany, 1:42 John; Rom 8:1's shorter verse) the helpers keyed the CUV's word; the tagger only sees
 * the KJV's Greek, so these count against it. Names the old cut split (John 1: 以/利亚, 伯/大尼) were keyed on a piece;
 * names are now kept whole, so those entries find no tag (coverage, not accuracy).
 * Tuned on Gen 1 + John 1 only; Ps 23 + Rom 8 are HELD BACK, NOT BLIND (printed on every run; kept out of every
 * tuning choice) but it WAS the pass/fail gate through four rounds of fixes after Fable's reviews, so it is a validation
 * figure, not an independent test; at 276 words, 95.3% is about +/-2.5 points. Both halves must be 95%+ for cuv-s to be
 * shown (checked below). The key has almost no names, so names are measured apart (the frozen name sample, below). Runs:
 *   first, untuned: 95.0% (tuned half 95.6%, held-back 93.8%);
 *   + the character model (chosen on the tuned half: 95.6% -> 96.3%): 96.1% (tuned 96.3%, held-back 95.7%);
 *   after Fable's review (wider grammar list, names kept whole): 95.9% of 829 (tuned 96.0%, held-back 95.6%);
 *   after round 2 (phrases out of the names, more grammar words the gate caught): 95.8% of 830 (tuned 96.0%, held-back
 *   95.3% = 261 of 274, one word over the bar);
 *   after round 3 (names numbered by votes over the whole Bible, glued pronouns cut off, cut names joined): 95.7% of 835 (tuned 95.9%,
 *   held-back 95.3% = 263 of 276, one word over the bar);
 *   after round 4 (a name's number only on a name and back; Ruth kept whole; no Greek pronoun numbers on Chinese
 *   words): 95.8% of 826 (tuned 96.0%, held-back
 *   95.3% = 263 of 276). Names, frozen sample of 200: 95.9% of 172 tagged right, 28 untagged.
 *   The name sample (scripts/zh-name-sample.json) was drawn after the round-4 findings, and after the 40% name bar was set
 *   (for Ruth, before any sample existed); then frozen and not tuned on. Its 147 AI-answered places (Claude, from the
 *   verse and its KJV tags, without the cuv-s tags; that can't be verified after the fact): 97.6% of 123 tagged; its 53
 *   automatic ones (the verse's only name number, the tagger's own idea, so not independent): 91.8% of 49, all 4 misses
 *   being the automatic answers' own (Canaan, Joshua, Jerubbaal not counted as names).
 *   Round 5: the Greek "be" numbers G1526, G5607, G1510 kept off Chinese words too (昔 = G5607 in Rev): same scores.
 *
 * Entries marked "h" were answered by AI (Claude) from the Hebrew/Greek (not copied from the KJV); their accuracy is printed on its own, since the
 * English realignment learns from the KJV too and the copied part of the key is not independent of it.
 * Measured: accuracy = right / (right + wrong) over keyed words that carry a tag; coverage = tagged / keyed.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spans, TAGGED } from "../src/lib/strongs";
import { LANGS } from "./realign-strongs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n: string) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : null);
const dir = path.resolve(arg("--dir") ?? path.join(root, "data", "strongs"));
const key: Record<string, Record<string, [string, string, "h"?][]>> = JSON.parse(readFileSync(path.join(root, "scripts", "strongs-answer-key.json"), "utf8"));
const only = arg("--only")?.split(",");

const words = (t: string) => t.match(/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu) ?? [];
/** Lower case; English possessive and French elision dropped ("God’s" → god, "l’abîme" → abîme). */
const normFr = (w: string) => w.toLowerCase().replace(/['’]s$/, "").replace(/^(l|d|j|m|n|s|t|c|qu)['’]/, "");
/** Italian: the part after the apostrophe ("dell'acque" → acque); Russian: ё read as е (the key may write either). */
const normFor = (version: string) =>
  version === "diodati" ? (w: string) => LANGS.diodati.unElide(w).toLowerCase() : version === "synodal" ? (w: string) => w.toLowerCase().replace(/ё/g, "е") : normFr;

export function score(version: string, base = dir, books_?: string[]) {
  const norm = normFor(version);
  const books = new Map<string, Record<string, [string, ...string[]][]>>();
  let keyed = 0, tagged = 0, right = 0, wrong = 0, handRight = 0, handWrong = 0;
  const misses: string[] = [];
  for (const [ref, entries] of Object.entries(key[version])) {
    const [book, ch, v] = ref.split(":");
    if (books_ && !books_.includes(book)) continue;
    if (!books.has(book)) books.set(book, JSON.parse(readFileSync(path.join(base, version, `${book}.json`), "utf8")));
    // The verse's tags as one list of (word, numbers), multi-word surfaces split.
    const flat: [string, string[]][] = [];
    for (const [s, ...nums] of books.get(book)![`${ch}:${v}`] ?? []) for (const w of words(s)) flat.push([norm(w), nums]);
    const seen = new Map<string, number>();
    for (const [w, ans, hand] of entries) {
      const k = norm(w);
      const nth = seen.get(k) ?? 0;
      seen.set(k, nth + 1);
      const hit = flat.filter(([fw]) => fw === k)[nth];
      if (ans !== "-") keyed++;
      if (!hit) continue;
      tagged++;
      const ok = ans !== "-" && hit[1].some((n) => ans.split("|").includes(n));
      if (hand) ok ? handRight++ : handWrong++;
      if (ok) right++;
      else {
        wrong++;
        if (misses.length < 400) misses.push(`${ref} ${w}: ${hit[1].join("/")} (key ${ans})`);
      }
    }
  }
  return { keyed, tagged, right, wrong, hand: handRight / (handRight + handWrong || 1), handN: handRight + handWrong, accuracy: right / (right + wrong || 1), coverage: tagged / (keyed || 1), misses };
}

/**
 * The grammar-word gate's OWN lists (Dec 29): written apart from the tagger's stop lists (realign-strongs.ts STOP_*),
 * which this test does not read, so a word the tagger forgot fails here (Fable found "nè", "abbiam", "чрез", "котором",
 * "dele", "nela" carrying numbers while the old check, which used the tagger's own list, passed). Pronouns, articles,
 * prepositions, conjunctions, negation, the verbs "to be" / "to have" (and their clipped and contracted forms).
 * Quantifiers (tout, tutto, весь, todo) are not here: the KJV tags "all" too.
 */
const list = (s: string) => new Set(s.split(/\s+/).filter(Boolean));
export const GATE: Record<string, Set<string>> = {
  lsg1910: list(`le la les un une des du de au aux je me moi tu te toi il elle ils elles lui leur leurs eux nous vous on se soi y en
    mon ma mes ton ta tes son sa ses notre nos votre vos ce cet cette ces cela ceci celui celle ceux celles qui que quoi dont lequel laquelle
    lesquels lesquelles ne pas point suis es est sommes êtes sont étais était étaient fut furent sera seront soit soient été ai as a avons avez ont
    avait avaient eut eurent aura auront ait aient eu à dans par pour sur sous avec sans entre vers chez et ou mais donc or ni car si comme quand
    lorsque puisque afin parce`),
  diodati: list(`il lo la i gli le li un uno una de del dello della dei degli delle al allo alla ai agli alle dal dallo dalla dai dagli dalle
    nel nello nella nei negli nelle ne col collo colla coi cogli colle co sul sullo sulla sui sugli sulle su pel pei io tu egli ei ella esso essa
    noi voi essi esse eglino elleno loro lor lui lei me te se sé sè mi ti ci vi si mio mia miei mie tuo tua tuoi tue suo sua suoi sue nostro
    nostra nostri nostre vostro vostra vostri vostre questo questa questi queste quello quella quelli quelle quei quegli quel costui costei
    costoro colui colei coloro ciò che chi cui quale quali qual non né nè è sono son sei siamo siam siete era erano eran fu furono furon
    sarà saranno sia siano sieno fosse fossero stato stata stati state essendo ho hai ha abbiamo abbiam avete hanno avea aveva aveano avevano
    ebbe ebbero avrà avranno abbia abbiano avesse avessero avuto avendo di a da in con per tra fra e ed o od ma però perciò perché perchè
    perciocché perciocchè poiché poichè acciocché acciocchè affinché conciossiaché conciossiachè se or ovvero ossia`),
  synodal: list(`и а но же ибо что чтобы если ли бы или ни не нет в во на над под пред перед при о об обо от из изо к ко с со у по за для до без чрез
    через между я меня мне мной мною мы нас нам нами ты тебя тебе тобой тобою вы вас вам вами он его него ему нему им ним нём нем она её ее неё нее
    ей ней ею нею оно они их них ими ними себя себе собой собою мой моя моё мое мои моего моей моему моим моих моими твой твоя твоё твое твои
    твоего твоей твоему твоим твоих свой своя своё свое свои своего своей своему своим своих своими наш наша наше наши нашего нашей нашему нашим
    наших ваш ваша ваше ваши вашего вашей вашему вашим ваших этот эта это эти этого этой этому этим этих тот та те того той тому тем тех сей сия
    сие сии сего сему сих который которая которое которые которого которой которому которым котором которою которых которыми кто кого кому кем
    чего чему чем быть был была было были есть будет будут буду будь суть еси есмь`),
  blivre: list(`o a os as um uma uns umas do da dos das no na nos nas num numa ao aos à às pelo pela pelos pelas dum duma dele dela deles delas nele
    nela neles nelas deste desta destes destas disto desse dessa desses dessas disso daquele daquela daqueles daquelas daquilo neste nesta nestes
    nestas nisto nesse nessa nesses nessas nisso naquele naquela naqueles naquelas naquilo eu tu ele ela eles elas nós vós me te se lhe lhes vos
    mim ti si comigo contigo consigo conosco convosco lo la los las meu minha meus minhas teu tua teus tuas seu sua seus suas nosso nossa nossos
    nossas vosso vossa vossos vossas este esta estes estas isto esse essa esses essas isso aquele aquela aqueles aquelas aquilo que quem qual
    quais cujo cuja não nem é são era eram foi foram seja sejam fosse fossem será serão sido sendo está estão estava estavam tem têm tinha tinham
    há havia houve haja de em por para com sem sobre sob entre até e ou mas porém pois porque porquanto se ei`),
  // Chinese (Dec 29): whole tag surfaces (the tagger's words, cut by scripts/segment-zh.py). Written apart from the
  // tagger's STOP_ZH, and wider: besides particles, pronouns, 是 / 有 (be, have), prepositions, conjunctions, negation and
  // auxiliaries, the words Fable found carrying numbers in the first run (既 既然 岂 连 可以 那里 中间), "where / here /
  // there / how / why" words, reciprocal and indefinite pronouns (彼此, 有人). A surface made only of grammar characters
  // fails too (GATE_ZH_CHARS below: 是从, 不了, 就让), whatever the lists say. Round 2 (Fable: the list had become a
  // subset of the tagger's again): conjunctions, indefinite and interrogative pronouns the tagger did not list (免得
  // "lest", 只要, 或者, 除了, 何况, 某人, 多少, 何时, 岂能, 似乎, 故, 遂, 尚且, 倘或, 如果, 假如: 466 tags caught, then
  // added to the tagger), and more it still does not list (亦, 即, 则, 否则, 以免, 例如, 即使, 咱: GATE_ONLY_ZH, checked).
  "cuv-s": list(`的 了 着 过 之 呢 吗 啊 呀 吧 么 哉 乎 矣 焉 我 你 他 她 它 我们 你们 他们 她们 它们 咱们 自己 这 那 这些 那些 这个 那个
    这样 那样 这般 如此 其 此 彼 谁 什么 甚么 何 哪 是 乃 乃是 就是 便是 不是 原是 有 在 于 从 自 自从 向 往 把 被 对 与 和 同 及 跟 借着 藉着
    照着 按着 并 且 而 而且 并且 或 或是 但 但是 却 然而 因 因为 所以 因此 于是 若 若是 倘若 如同 好像 虽然 就 便 也 又 还 不 没 没有 未 非
    勿 莫 必 要 会 可 可以 当 应当 该 已经 曾 既 既然 岂 连 甚至 直到 那里 这里 哪里 里面 中间 之中 之间 怎样 怎么 如何 为什么 为何 何必
    彼此 有人 所有 无论 不但 不论
    免得 只要 或者 除了 何况 以致 不然 纵然 即便 除非 况且 至于 此外 某 某人 大家 人家 本身 各自 多少 几时 何时 岂能 似乎 仿佛 好比
    犹如 遂 故 咱 亦 即 则 乃至 因着 以便 以免 抑或 譬如 例如 宛如 甚而 否则 哪怕 即使 倘或 假如 如果 要是 以至 然则 尚且 什么样`),
};
/**
 * Chinese grammar characters: a surface made only of these (是从, 不了, 就让, 不能, 可以) is grammar. Not 为 / 以 (以为 =
 * "think"), 同 / 跟 (不同 "different", 跟着 "follow"), 中 (midst), and 到 / 给 / 让 only inside a longer word (alone: arrive,
 * give, yield). Three content words made of them are not grammar: 是非 (right and wrong), 所在 (place), 上当 (be deceived).
 */
export const GATE_ZH_CHARS = new Set([..."的了着过之所呢吗啊吧么是有乃在于从自向往对把被与和及并且而或但却因若如就便也又都还不没未非勿莫必要会可当该已曾既岂连我你他她它们咱这那此其谁何哪里上下"]);
const GATE_ZH_IN_WORD = new Set([..."到给让"]);
const GATE_ZH_CONTENT = new Set(["是非", "所在", "上当"]);
/**
 * Round 3 (Fable): a pronoun, demonstrative, 的, 在 or 被 glued to a word ("他杀", "我家", "那国", "的士", "在世界上") is
 * grammar too, unless the whole is a name (scripts/zh-names.json: 他施, 她玛) or one of these words.
 */
const ZH_GLUE = new Set([..."我你他她它咱这那的在被"]);
const ZH_GLUE_OK = new Set(["的确", "他人"]);
const zhNamesList = new Set<string>(JSON.parse(readFileSync(path.join(root, "scripts", "zh-names.json"), "utf8")));
export const zhGlued = (w: string) => w.length > 1 && ZH_GLUE.has(w[0]) && !ZH_GLUE_OK.has(w) && !zhNamesList.has(w) && !GATE["cuv-s"].has(w);
export const zhGrammar = (w: string) =>
  zhGlued(w) ||
  !GATE_ZH_CONTENT.has(w) && [...w].every((c) => GATE_ZH_CHARS.has(c) || (w.length > 1 && GATE_ZH_IN_WORD.has(c))) && [...w].some((c) => GATE_ZH_CHARS.has(c));

/** Gate words the tagger's STOP_ZH does not list, so the gate can still catch what the tagger would miss (checked when run). */
export const GATE_ONLY_ZH = ["亦", "即", "则", "否则", "以免", "例如", "即使", "咱", "乃至", "抑或", "譬如", "宛如", "甚而", "哪怕", "然则"];

/** The BSB's score on its key as first frozen (Dec 28), before any key entry was changed: see the header. */
export const BSB_FIRST_PASS = { right: 1016, wrong: 27 };

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let fails = 0;
  for (const v of Object.keys(key)) {
    if (only && !only.includes(v)) continue;
    const r = score(v);
    const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
    console.log(`${v.padEnd(5)} accuracy ${pct(r.accuracy)} (${r.right} right, ${r.wrong} wrong)  coverage ${pct(r.coverage)} (${r.tagged} of ${r.keyed} keyed words tagged)  hand-answered words only ${pct(r.hand)} of ${r.handN}  ${TAGGED.has(v) ? "shown" : "hidden"}`);
    // the machine-tagged foreign Bibles were tuned on Gen 1 + John 1 only; Ps 23 + Rom 8 are held back from tuning (not blind:
    // printed here on every run)
    if (v in LANGS) {
      const a = score(v, dir, ["gen", "jhn"]), b = score(v, dir, ["psa", "rom"]);
      console.log(`      tuned half (Gen 1, John 1) ${pct(a.accuracy)} of ${a.right + a.wrong}; held-back half (Ps 23, Rom 8) ${pct(b.accuracy)} of ${b.right + b.wrong}`);
      // Chinese (Dec 29, Fable): both halves must pass on their own, not only the whole (it was added on that bar)
      if (v === "cuv-s" && TAGGED.has(v) && (a.accuracy < 0.95 || b.accuracy < 0.95)) {
        fails++;
        console.error(`FAIL ${v} is shown but a half is under 95% (tuned ${pct(a.accuracy)}, held-back ${pct(b.accuracy)})`);
      }
    }
    if (process.argv.includes("--misses")) for (const m of r.misses) console.log(`   ${m}`);
    if (v === "bsb")
      console.log(`      bsb first pass (frozen, the headline): accuracy ${pct(BSB_FIRST_PASS.right / (BSB_FIRST_PASS.right + BSB_FIRST_PASS.wrong))} (${BSB_FIRST_PASS.right} right, ${BSB_FIRST_PASS.wrong} wrong of ${BSB_FIRST_PASS.right + BSB_FIRST_PASS.wrong}); the line above is the corrected key on today's tags`);
    // every version we show must pass; a hidden one is only measured
    if (TAGGED.has(v) && r.accuracy < 0.95) {
      fails++;
      console.error(`FAIL ${v} is shown but under 95% (${pct(r.accuracy)})`);
    }
  }
  // Chinese names that always share their verses get their own numbers, not each other's (Fable round 3: Alpha / Omega,
  // Meshach = Abed-nego's number, Zalmunna = Zebah's): each of these, wherever it is tagged, 90%+ with its own number
  if (!only || only.includes("cuv-s")) {
    const PAIRS: [string, string, string?][] = [
      ["阿拉法", "G1"], ["俄梅戛", "G5598"], ["沙得拉", "H7714|H7715"], ["米煞", "H4335|H4336"], ["亚伯尼歌", "H5664|H5665"],
      ["西巴", "H2078", "jdg"], ["撒慕拿", "H6759"], ["押玛", "H126"], ["洗扁", "H6636|H6650"], ["利斯巴", "H7532"], ["爱雅", "H345", "2sa"],
      ["何弗尼", "H2652"], ["非尼哈", "H6372"], ["雅斤", "H3199"], ["波阿斯", "H1162"], ["歌革", "H1463|G1136"], ["玛各", "H4031|G3098"],
    ];
    const zdir = path.join(dir, "cuv-s");
    const all = new Map<string, Record<string, [string, ...string[]][]>>();
    for (const f of readdirSync(zdir)) all.set(f.slice(0, -5), JSON.parse(readFileSync(path.join(zdir, f), "utf8")));
    const bad: string[] = [];
    for (const [w, ans, only1] of PAIRS) {
      let n = 0, ok = 0;
      for (const [b, tags] of all) {
        if (only1 && b !== only1) continue;
        for (const list of Object.values(tags)) for (const [s, ...ns] of list) if (s === w) n++, ns.some((x) => ans.split("|").includes(x)) && ok++;
      }
      // Left untagged is right, a wrong number is not, for three of them: Rizpah / Aiah (Chinese puts Aiah first, 爱雅的
      // 女儿利斯巴, "Rizpah the daughter of Aiah", and 爱雅 is not kept as a name: 爱 + 雅各, "loved Jacob"), and Zebah in
      // Judges 8 ("the kings of Midian, Zebah and Zalmunna" has Midian first in Chinese, 米甸王西巴和撒慕拿)
      if ((!["爱雅", "利斯巴", "西巴"].includes(w) && n === 0) || ok < 0.9 * n) bad.push(`${w} ${ok}/${n}`);
    }
    console.log(`cuv-s names that share their verses (阿拉法 / 俄梅戛, 沙得拉 / 米煞 / 亚伯尼歌, ...): ${PAIRS.length - bad.length} of ${PAIRS.length} right${bad.length ? `; wrong: ${bad.join(", ")}` : ""}`);
    if (bad.length) {
      fails++;
      console.error("FAIL cuv-s: a name that shares its verses carries another name's number");
    }
  }
  // Chinese names (Fable round 4). The key above has almost no names, so names are measured here:
  //  1. a name's number (every KJV rendering of it capitalised) only on a name: scripts/zh-names.json, or two characters or
  //     more all found in 3+ of its names (a joined name: 撒迦利雅); Ruth's H7327 had gone to 催 and 麦穗;
  //  2. a name of two characters or more only with a name's number (its first KJV rendering capitalised: Canaan,
  //     merchant, traffick): 保罗 had τε G5037, 祖宗 "our" G2257;
  //  3. a frozen sample of 200 name places (scripts/zh-name-sample.json, drawn once with a fixed seed from the text, answered
  //     from the KJV verse, or by an AI helper without seeing the tags): 95%+ of the tagged ones right.
  if (!only || only.includes("cuv-s")) {
    const lex: Record<string, { kjv?: string }> = JSON.parse(readFileSync(path.join(root, "data", "lexicon", "strongs.json"), "utf8"));
    const items = (k: string) => k.replace(/\[(?:idiom|phrase)\]|\bX\b/g, "").split(",").map((x) => x.trim()).filter(Boolean);
    const strict = (n: string) => { const it = items(lex[n]?.kjv ?? ""); return it.length > 0 && it.every((x) => /^[A-Z][a-z]/.test(x)); };
    const loose = (n: string) => /^[A-Z][a-z]/.test(items(lex[n]?.kjv ?? "")[0] ?? "");
    const charN = new Map<string, number>();
    for (const w of zhNamesList) for (const c of new Set(w)) charN.set(c, (charN.get(c) ?? 0) + 1);
    const nameLike = (w: string) => zhNamesList.has(w) || (w.length > 1 && [...w].every((c) => (charN.get(c) ?? 0) >= 3 || "以非该阿·".includes(c)));
    const offName = (w: string, n: string) => strict(n) && !nameLike(w);
    const nameOff = (w: string, n: string) => w.length > 1 && zhNamesList.has(w) && !loose(n);
    const planted: [string, string, boolean][] = [["麦穗", "H7327", true], ["催", "H7327", true], ["氏", "H2226", true], ["路得", "H7327", false], ["撒迦利雅", "H2148", false], ["保罗", "G5037", true], ["祖宗", "G2257", false], ["保罗", "G3972", false], ["迦南", "H3667", false]];
    const off = planted.filter(([w, n, bad]) => (offName(w, n) || nameOff(w, n)) !== bad);
    if (off.length) {
      fails++;
      console.error(`FAIL the Chinese name rules on planted cases: ${off.map(([w, n]) => `${w}=${n}`).join(" ")}`);
    }
    const zdir = path.join(dir, "cuv-s");
    const books = new Map<string, Record<string, [string, ...string[]][]>>();
    for (const f of readdirSync(zdir)) books.set(f.slice(0, -5), JSON.parse(readFileSync(path.join(zdir, f), "utf8")));
    let a = 0, b = 0;
    const seenA: string[] = [], seenB: string[] = [];
    for (const [bk, tags] of books)
      for (const [k, list] of Object.entries(tags))
        for (const [w, ...ns] of list) {
          if (ns.some((n) => offName(w, n))) a++, seenA.length < 5 && seenA.push(`${bk} ${k} ${w}=${ns}`);
          if (ns.every((n) => nameOff(w, n))) b++, seenB.length < 5 && seenB.push(`${bk} ${k} ${w}=${ns}`);
        }
    console.log(`cuv-s a name's number off a name: ${a}${seenA.length ? ` (${seenA.join(", ")})` : ""}; a name with another word's number: ${b}${seenB.length ? ` (${seenB.join(", ")})` : ""}`);
    if (a || b) {
      fails++;
      console.error("FAIL cuv-s: a name's number on an ordinary word, or a name carrying an ordinary word's number");
    }
    const sample: { ref: string; name: string; nth: number; answer: string }[] = JSON.parse(readFileSync(path.join(root, "scripts", "zh-name-sample.json"), "utf8")).sample;
    let right = 0, wrong = 0, untagged = 0;
    const missed: string[] = [];
    for (const e of sample) {
      const [bk, key] = e.ref.split(" ");
      const [ch, vv] = key.split(":");
      const text = (JSON.parse(readFileSync(path.join(root, "data", "texts", "bible", "cuv-s", bk, `${ch}.json`), "utf8")).verses as { v: string; t: string }[]).find((x) => x.v === vv)?.t ?? "";
      let at = -1;
      for (let i = 0; i <= e.nth; i++) at = text.indexOf(e.name, at + 1);
      const sp = spans(text, books.get(bk)?.[key] ?? []).find((x) => x.start === at && x.end === at + e.name.length);
      if (!sp) {
        untagged++;
        continue;
      }
      if (e.answer !== "-" && e.answer !== "x" && sp.nums.some((n) => e.answer.split("|").includes(n))) right++;
      else wrong++, missed.length < 12 && missed.push(`${e.ref} ${e.name}=${sp.nums.join("/")} (key ${e.answer})`);
    }
    const rate = right / (right + wrong || 1);
    console.log(
      `cuv-s names, frozen sample of ${sample.length}: ${(100 * rate).toFixed(1)}% of ${right + wrong} tagged right (${wrong} wrong), ${untagged} untagged${missed.length ? `; wrong: ${missed.join(", ")}` : ""}`,
    );
    if (TAGGED.has("cuv-s") && rate < 0.95) {
      fails++;
      console.error("FAIL cuv-s: names under 95% on the frozen sample");
    }
  }
  // the glued-word rule (round 3): planted cases
  if (!only || only.includes("cuv-s")) {
    const want: [string, boolean][] = [["他杀", true], ["我家", true], ["那国", true], ["的士", true], ["在世界上", true], ["他施", false], ["她玛", false], ["的确", false], ["他人", false], ["耶和华", false]];
    const off = want.filter(([w, g]) => zhGrammar(w) !== g);
    if (off.length) {
      fails++;
      console.error(`FAIL the Chinese glued-word rule: ${off.map(([w]) => w).join(" ")}`);
    }
  }
  // The Chinese gate is not the tagger's list: words it holds that the tagger would tag
  if (!only || only.includes("cuv-s")) {
    const stop = LANGS["cuv-s"].stop;
    const missed = GATE_ONLY_ZH.filter((w) => !(GATE["cuv-s"].has(w) || zhGrammar(w)) || stop.has(w));
    console.log(`cuv-s gate-only words (the tagger does not stop them, the gate fails them): ${GATE_ONLY_ZH.length - missed.length} of ${GATE_ONLY_ZH.length}`);
    if (missed.length) {
      fails++;
      console.error(`FAIL the Chinese gate is not independent of the tagger here: ${missed.join(" ")}`);
    }
  }
  // Grammar words (French je, mon, le, est; Italian il, mio, è; Russian мой, и, был; Portuguese o, meu, é) never carry a
  // number (lsg1910 Ps 23:1 "je", "mon" were H3068, the LORD). Every machine-tagged foreign version is checked, with
  // GATE's lists (not the tagger's).
  for (const [v, L] of Object.entries(LANGS)) {
    if (only && !only.includes(v)) continue;
    const fr = path.join(dir, v);
    let files: string[];
    try {
      files = readdirSync(fr).filter((x) => x.endsWith(".json"));
    } catch {
      continue; // not tagged yet
    }
    let grammar = 0;
    const seen: string[] = [];
    for (const f of files) {
      const tags: Record<string, [string, ...string[]][]> = JSON.parse(readFileSync(path.join(fr, f), "utf8"));
      for (const [k, list] of Object.entries(tags))
        for (const [s] of list)
          // a Chinese tag is one word, whole (便·哈达's dot would split Ben-hadad into the grammar word 便 and 哈达)
          for (const w of v === "cuv-s" ? [s] : words(s))
            if (GATE[v].has(L.unElide(w).toLowerCase()) || GATE[v].has(w.toLowerCase()) || (v === "cuv-s" && zhGrammar(w))) {
              grammar++;
              if (seen.length < 12) seen.push(`${f} ${k} ${w}`);
            }
    }
    const ps23 = JSON.parse(readFileSync(path.join(fr, "psa.json"), "utf8"))["23:1"] as [string, ...string[]][];
    const lord = ps23.filter(([, ...n]) => n.includes("H3068")).map(([s]) => s);
    console.log(`${v} grammar words carrying a number: ${grammar}${seen.length ? ` (${seen.join(", ")})` : ""}; Ps 23:1 H3068 on: ${lord.join(", ")}`);
    if (grammar || lord.length !== 1) {
      fails++;
      console.error(`FAIL ${v}: a grammar word carries a number, or Ps 23:1's H3068 is not on exactly one word (the LORD)`);
    }
  }
  if (fails) process.exit(1);
  console.log("ok");
}
