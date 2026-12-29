/**
 * How right are the machine-aligned Strong's tags? Scores data/strongs/<version> against a hand answer key
 * (scripts/strongs-answer-key.json) and fails if a version we show (src/lib/strongs.ts TAGGED) is under 95%.
 *   npx tsx scripts/test-strongs-key.mts [--dir <folder with <version>/<book>.json>] [--only web,asv]
 *
 * The key: every content word (nouns, verbs, adjectives, adverbs; not pronouns, articles, prepositions, auxiliaries,
 * conjunctions or contractions) of Genesis 1, Psalm 23, John 1 and Romans 8 in the WEB and ASV, and Genesis 1 +
 * Psalm 23 in the BBE (2,467 words). Built Dec 28: first filled from the KJV's hand tagging of the same verse
 * where the same word (light stem) carries one number there; every word the KJV does not share (≈480: "expanse",
 * "formless", "livestock", "testified", ...) answered by hand from the Hebrew/Greek of the verse; then read through.
 * Where two numbers are both defensible ("said" = G3004 / G2036, the Greek tags' two spellings of one verb) the key
 * accepts either. "-" = no original word behind it (a tag there counts as wrong); ambiguous words are left out.
 *
 * French (lsg1910, 1,004 words): the same four chapters, Gen 1 / Ps 23 / John 1 / Rom 8 whole (Dec 28). Every entry
 * answered by hand: each content word of the Segond verse read against the verse's Hebrew/Greek words and their
 * Strong's numbers (data/strongs/hebrew|greek, with the lexicon's glosses); where the Greek tags skip a word
 * (John 1:15 κέκραγεν, Rom 8:30 ἐκάλεσεν) the number was taken from the Greek text itself. "-" marks a French word
 * with nothing behind it (Gen 1:16 the second "fit", Rom 8:29 the second "Fils"); quantifiers (tout), être/avoir and
 * words that are only half of a phrase ("rendu" in "rendu témoignage") are left out. Frozen before the French
 * tagger was rewritten; tuned on Gen 1 + John 1 only, Ps 23 + Rom 8 held back as an unseen check.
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
 * Entries marked "h" were answered by hand (not copied from the KJV); their accuracy is printed on its own, since the
 * English realignment learns from the KJV too and the copied part of the key is not independent of it.
 * Measured: accuracy = right / (right + wrong) over keyed words that carry a tag; coverage = tagged / keyed.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TAGGED } from "../src/lib/strongs";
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
};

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
    // the machine-tagged foreign Bibles were tuned on Gen 1 + John 1 only; Ps 23 + Rom 8 are the unseen check
    if (v in LANGS) {
      const a = score(v, dir, ["gen", "jhn"]), b = score(v, dir, ["psa", "rom"]);
      console.log(`      tuned half (Gen 1, John 1) ${pct(a.accuracy)} of ${a.right + a.wrong}; held-back half (Ps 23, Rom 8) ${pct(b.accuracy)} of ${b.right + b.wrong}`);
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
          for (const w of words(s))
            if (GATE[v].has(L.unElide(w).toLowerCase()) || GATE[v].has(w.toLowerCase())) {
              grammar++;
              if (seen.length < 5) seen.push(`${f} ${k} ${w}`);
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
