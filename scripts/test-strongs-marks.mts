/**
 * KJV+ ("Original-word numbers", src/lib/strongs-marks.ts + components/strongs-numbers.tsx): where the numbers go, how
 * they're written, that the verse's text is unchanged around them, and the card's summaries, against the real tag and
 * lexicon files.
 *   npx tsx scripts/test-strongs-marks.mts
 * Needs public/strongs, public/lexicon and public/word-journeys/family.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { anyTagged, derivNums, numKind, numLabel, numsAsked, numsButtonFor, numsButtonLabel, numsName, numsShown, numsStep, NUMS_NAME, taggedPhrase, visitFromStore, withoutNums, numsSpoken, padNum, renderings, shortGloss, unpadNum, uniqNums, verseMarks, versePieces, type Piece } from "../src/lib/strongs-marks";
import { APPROX, codePointBefore, codePointSpan, derivText, kjvRenderings, nextSlice, spans, TAGGED, tapPad, tapWord, type LexEntry, type Tag } from "../src/lib/strongs";
import { STOP_ZH } from "./realign-strongs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f: string) => readFileSync(path.join(root, f), "utf8");
const json = <T,>(f: string) => JSON.parse(read(f)) as T;
let checks = 0;
let fails = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const eq = (got: unknown, want: unknown, msg: string) => ok(JSON.stringify(got) === JSON.stringify(want), `${msg}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
const textOf = (ps: Piece[]) => ps.map((p) => ("text" in p ? p.text : "")).join("");

/* ---- labels ---- */
eq(numLabel(["G3056"]), "3056", "one number: digits only");
eq(numLabel(["G1722", "G746", "G1722"]), "1722·746", "several joined, each once");
eq(numLabel(["X12", "H430"]), "430", "junk dropped");
eq(numKind(["H430"]), "H", "Hebrew tint");
eq(numKind(["G26"]), "G", "Greek tint");
eq(numKind(["H430", "G2316"]), "HG", "both");
eq(numKind([]), "", "none");
eq(numsSpoken(["G3056"]), "Strong’s G3056", "spoken, one");
eq(numsSpoken(["H7225", "H1254", "H430"]), "Strong’s H7225, H1254 and H430", "spoken, three");
eq(uniqNums(["G1", "G1", "H2"]), ["G1", "H2"], "uniq");
eq(padNum("G26"), "G0026", "pad");
eq(padNum("H8064"), "H8064", "pad (4 digits already)");
eq(unpadNum("G0026"), "G26", "unpad");
eq(unpadNum("H0430"), "H430", "unpad Hebrew");

/* ---- marks in a verse (KJV John 1:1, real tags) ---- */
const jn = json<Record<string, Tag[]>>("public/strongs/kjv/jhn.json");
const jn11 = "In the beginning was the Word, and the Word was with God, and the Word was God.";
const m = verseMarks(jn11, jn["1:1"]);
eq(m.length, jn["1:1"].length, "every KJV John 1:1 tag gets a number");
eq(m[0], { at: 2, nums: ["G1722"], word: "In" }, "first mark after “In”");
eq(m[3], { at: 29, nums: ["G3056"], word: "Word" }, "“Word” → G3056 after the word, before the comma");
ok(m.every((x, i) => i === 0 || x.at > m[i - 1].at), "marks in reading order");
eq(verseMarks(jn11, undefined), [], "no tags: no marks");
eq(verseMarks("", jn["1:1"]), [], "no text: no marks");

/* ---- pieces: the text is never changed, marks sit at their offsets, red stays red ---- */
{
  const ps = versePieces(jn11, [], m);
  eq(textOf(ps), jn11, "pieces rebuild the verse exactly (no red)");
  let at = 0;
  let good = true;
  for (const p of ps) {
    if ("text" in p) at += p.text.length;
    else if (p.mark.at !== at) good = false;
  }
  ok(good, "each mark sits right after its word");
  eq(ps.filter((p) => "mark" in p).length, m.length, "every mark placed");
  // red range covering "the Word was with God" (12..54 roughly) with marks inside
  const red: [number, number][] = [[3, 53]];
  const pr = versePieces(jn11, red, m);
  eq(textOf(pr), jn11, "pieces rebuild the verse exactly (with red)");
  const redText = pr.filter((p): p is { text: string; red: boolean } => "text" in p && p.red).map((p) => p.text).join("");
  eq(redText, jn11.slice(3, 53), "the red stretch is still exactly the red range, cut around the numbers");
  ok(!pr.some((p, i) => i > 0 && "text" in p && "text" in pr[i - 1] && (pr[i - 1] as { red: boolean }).red === p.red), "no two neighbouring text pieces of the same colour");
  eq(versePieces("abc", [], []), [{ text: "abc", red: false }], "plain verse: one piece");
  eq(versePieces("abc", [[0, 3]], []), [{ text: "abc", red: true }], "all red: one red piece");
  eq(textOf(versePieces("abc", [[1, 99]], [{ at: 3, nums: ["G1"], word: "c" }])), "abc", "out-of-range red is clamped");
  const end = versePieces("ab", [], [{ at: 2, nums: ["G1"], word: "ab" }]);
  ok("mark" in end[end.length - 1], "a mark at the very end comes last");
}

/* ---- the real tag files against the REAL verse text (data/texts): numbers land on nearly every tag, never inside a word ---- */
const LETTER = /[\p{L}\p{M}\p{N}]/u;
const HAN_CH = /\p{Script=Han}/u;
/**
 * Chinese (Dec 29): words have no spaces, so a Han character beside a Han word is not "inside a word" by itself.
 * There the rule is: a tagged word is never just a piece of a longer word that the version's own tags write as one, at
 * least 3 times in the book (天地, 深渊, 水面), unless the rest of that longer word is another tagged word beside it (圣 + 山上
 * is the segmenter's cut, not a stray number; 地 alone inside an untagged 天地 is a stray number and fails).
 */
function hanWords(book: Record<string, Tag[]>): string[] {
  const n = new Map<string, number>();
  for (const list of Object.values(book)) for (const [s] of list) if (s.length > 1 && [...s].every((c) => HAN_CH.test(c))) n.set(s, (n.get(s) ?? 0) + 1);
  return [...n].filter(([, c]) => c >= 3).map(([s]) => s);
}
/** Does the tagged word text[st, at) sit inside a longer known word whose other characters no other tag covers? */
export function hanCut(text: string, st: number, at: number, known: string[], covered: Set<number>): boolean {
  return known.some((w) => {
    if (w.length <= at - st) return false;
    for (let a = Math.max(0, at - w.length); a <= st; a++)
      if (text.slice(a, a + w.length) === w) {
        const rest = [];
        for (let k = a; k < a + w.length; k++) if (k < st || k >= at) rest.push(k);
        if (rest.some((k) => !covered.has(k))) return true;
      }
    return false;
  });
}
/** Is the word edge glued to a letter outside the word? Only for Latin, Cyrillic etc. (any letter outside, as before Dec 29). */
const glued = (out: string, inn: string) => LETTER.test(out) && !(HAN_CH.test(out) && HAN_CH.test(inn));

for (const v of TAGGED) {
  const dir = path.join(root, "public/strongs", v);
  ok(existsSync(dir), `${v}: tag files exist`);
  if (!existsSync(dir)) continue;
  const files = readdirSync(dir);
  ok(files.length >= 27, `${v}: at least a testament of books (${files.length})`);
  let tags = 0;
  let found = 0;
  let inWord = 0;
  let verses = 0;
  for (const b of ["gen", "psa", "jhn", "rom"]) {
    if (!files.includes(`${b}.json`)) continue;
    const book = json<Record<string, Tag[]>>(`public/strongs/${v}/${b}.json`);
    const known = hanWords(book);
    for (let ch = 1; ch <= 3; ch++) {
      const f = `data/texts/bible/${v}/${b}/${ch}.json`;
      if (!existsSync(path.join(root, f))) continue;
      for (const vs of json<{ verses: { v: string; t: string }[] }>(f).verses) {
        const list = book[`${ch}:${vs.v}`];
        if (!list || !vs.t) continue;
        verses++;
        tags += list.filter((t) => t[0] && uniqNums(t.slice(1)).length).length;
        const ms = verseMarks(vs.t, list);
        found += ms.length;
        const covered = new Set<number>();
        for (const mk of ms) for (let k = mk.at - mk.word.length; k < mk.at; k++) covered.add(k);
        for (const mk of ms) {
          const st = mk.at - mk.word.length;
          if (glued(vs.t.charAt(mk.at), vs.t.charAt(mk.at - 1)) || glued(vs.t.charAt(st - 1), vs.t.charAt(st))) inWord++;
          else if (HAN_CH.test(mk.word) && hanCut(vs.t, st, mk.at, known, covered)) inWord++;
        }
        if (textOf(versePieces(vs.t, [], ms)) !== vs.t) inWord += 1000; // (the text must never change)
      }
    }
  }
  ok(verses > 30, `${v}: real verses checked (${verses})`);
  ok(tags > 0 && found / tags > 0.97, `${v}: numbers placed for ${found}/${tags} tags in real text`);
  eq(inWord, 0, `${v}: no number inside a word, text unchanged`);
  const one = json<Record<string, Tag[]>>(`public/strongs/${v}/${files[0]}`);
  ok(Object.values(one).every((list) => list.every((t) => t.slice(1).every((n) => /^[HG]\d+$/.test(n)))), `${v}: numbers are H/G digits`);
}
// whole words only: "in" isn't found inside "beginning"
eq(verseMarks("the beginning in it", [["in", "G1722"]]), [{ at: 16, nums: ["G1722"], word: "in" }], "a tag matches a whole word, not part of one");
eq(verseMarks("beginning", [["in", "G1722"]]), [], "only inside a word: left out");
// Chinese (cuv-s): no spaces, so a Han word between Han characters is whole; Latin rules unchanged next to it
eq(verseMarks("起初，　神创造天地。", [["起初", "H7225"], ["神", "H430"], ["创造", "H1254"], ["天地", "H8064"]]).map((x) => [x.word, x.at]), [["起初", 2], ["神", 5], ["创造", 7], ["天地", 9]], "Han words placed between Han characters");
eq(verseMarks("太初有道，道与　神同在", [["道", "G3056"], ["道", "G3056"], ["神", "G2316"]]).map((x) => x.at), [4, 6, 9], "a repeated Han word: each in order");
eq(verseMarks("Abc神", [["Ab", "G1"]]), [], "a Latin word glued to a Latin letter is still left out, Han beside it or not");
eq(verseMarks("神Ab", [["Ab", "G1"]]).length, 0, "a Han letter before a Latin word still glues (Han rule only between two Han characters)");
ok(hanCut("神创造天地", 4, 5, ["天地"], new Set([0, 1, 2, 4])), "Han rule: 地 alone inside an untagged 天地 fails");
ok(!hanCut("神创造天地", 4, 5, ["天地"], new Set([3, 4])), "Han rule: 天 and 地 both tagged side by side passes");
ok(!hanCut("在我以后来的", 2, 4, ["后来"], new Set([2, 3, 4])), "Han rule: an overlap (以后 + 来 against 后来) is not a piece of a longer word");
ok(["web", "asv", "bbe", "lsg1910", "diodati", "synodal", "blivre", "cuv-s"].every((v) => APPROX.has(v)), "machine-matched versions still marked approximate");

/* ---- Chinese names (Dec 29, Fable): never a number on one character of a known name ---- */
// scripts/zh-names.json: names segment-zh.py found from the text and the Hebrew/Greek names' numbers (not from the tags
// under test). A one-character tag inside a name's place in the text, with no tag reaching past the name's edges, is a
// name cut in pieces (Gen 23:2 had 列 = H7153, 希 = H2275 inside 基列·亚巴 before the names were kept whole). A tag
// or another name that reaches past an edge is a different reading of the characters (Mark 6:27 拿 "take" + 约翰 John
// is not the name 拿约, Naioth).
if (TAGGED.has("cuv-s")) {
  const names = json<string[]>("scripts/zh-names.json");
  ok(names.length > 1000 && names.includes("基列·亚巴") && names.includes("以利亚"), `Chinese names list (${names.length})`);
  // Fable round 2: phrases ("摩押地杀败米甸", "旷野里") had got in. Each part of a name is at most 5 characters, and none
  // begins or ends with a grammar character of the tagger's STOP_ZH, but for the ones real names begin or end with
  // (以色列, 他玛, 她玛, 所罗门, 何西阿, 便雅悯, 别是巴, 比拿雅, 亚们, 但, 非尼哈, 该亚法, 阿拉法) or with 从 往 向 见 来 去 死 里 对 用 些 个 地 长 前.
  const zhStopCh = new Set([...STOP_ZH].filter((w) => w.length === 1));
  const edgeOk = new Set([..."以他她所何便别比们但非该阿"]);
  const badEdge = (c: string) => (zhStopCh.has(c) && !edgeOk.has(c)) || "从往向见来去死里对用些个地长前".includes(c);
  const badNames = names.filter((nm) => nm.split("·").some((p) => !p || [...p].length > 5 || badEdge(p[0]) || badEdge(p[p.length - 1])));
  eq(badNames, [], "Chinese names: no part over 5 characters, none beginning or ending with a grammar character");
  let split = 0, checked = 0;
  const seen: string[] = [];
  for (const f of readdirSync(path.join(root, "public/strongs/cuv-s"))) {
    const b = f.slice(0, -5);
    const book = json<Record<string, Tag[]>>(`public/strongs/cuv-s/${f}`);
    for (let ch = 1; existsSync(path.join(root, `data/texts/bible/cuv-s/${b}/${ch}.json`)); ch++)
      for (const vs of json<{ verses: { v: string; t: string }[] }>(`data/texts/bible/cuv-s/${b}/${ch}.json`).verses) {
        const list = book[`${ch}:${vs.v}`];
        if (!list || !vs.t) continue;
        const sp = spans(vs.t, list);
        for (const nm of names.filter((x) => x.length > 1))
          for (let i = vs.t.indexOf(nm); i >= 0; i = vs.t.indexOf(nm, i + 1)) {
            checked++;
            const j = i + nm.length;
            const crosses =
              sp.some((x) => x.start < j && x.end > i && (x.start < i || x.end > j)) ||
              names.some((o) => {
                for (let k = vs.t.indexOf(o); k >= 0; k = vs.t.indexOf(o, k + 1)) if (k < j && k + o.length > i && (k < i || k + o.length > j)) return true;
                return false;
              });
            if (!crosses && sp.some((x) => x.end - x.start === 1 && x.start >= i && x.end <= j)) {
              split++;
              if (seen.length < 5) seen.push(`${b} ${ch}:${vs.v} ${nm}`);
            }
          }
      }
  }
  ok(checked > 20000, `Chinese name places checked (${checked})`);
  eq(split, 0, `Chinese names never numbered on one character alone (${seen.join(", ")})`);
}

/* ---- Words mode: the tapped word (lib/strongs.ts tapWord) ---- */
{
  const zh = "起初，　神创造天地。";
  const zs = spans(zh, [["起初", "H7225"], ["神", "H430"], ["创造", "H1254"], ["天地", "H8064"]]);
  eq(tapWord(zh, 6, zs, true, 6).word, "创造", "Chinese: the tagged word under the tapped character, not the whole clause");
  eq(tapWord(zh, 7, zs, true, 6).word, "创造", "Chinese: caret after the character, tap inside it: still that word");
  eq(tapWord(zh, 7, zs, true, 7).word, "天地", "Chinese: the next character tapped: the next word");
  eq(tapWord(zh, 7, zs, true, 7).hit?.nums, ["H8064"], "Chinese: its numbers");
  eq(tapWord(zh, 6, undefined, true, 6).word, "造", "Chinese, no tags: one character");
  eq(tapWord("这是好的", 1, [], true, 1).word, "是", "Chinese, untagged character: one character");
  const en = "In the beginning was the Word";
  const es = spans(en, [["beginning", "G746"], ["Word", "G3056"]]);
  eq(tapWord(en, 9, es).word, "beginning", "Latin: the run of letters, as before");
  eq(tapWord(en, 16, es).hit?.nums, ["G746"], "Latin: a caret at the word's end still finds it, as before");
  eq(tapWord("God’s love", 2, undefined).word, "God’s", "Latin: apostrophes kept inside, as before");
  eq(tapWord("  ", 1, undefined).word, "", "no word: empty");
  eq(tapWord(zh, 6, undefined).word, "神创造天地", "Chinese in a version without Chinese tags (cuv-t, Japanese): the whole run, as before");
  eq(tapWord(zh, 6, zs, false, 6).word, "神创造天地", "no han flag: tags or not, the old behaviour");
  const ast = "神𠀀造天";
  eq(tapWord(ast, 1, undefined, true, 1).word, "𠀀", "a character outside the BMP is one character, never half of one");
  eq(tapWord(ast, 2, undefined, true, 2).word, "𠀀", "an index on its second half: the whole character");
  eq(codePointBefore(ast, 3), [1, 3], "the code point before a caret, whole");
  eq(codePointSpan(ast, 3), [3, 4], "the code point at an index");
  ok(
    /const han = \/\^zh\\b\/\.test\(getVersion\(at\.version\)\?\.language \?\? ""\) && \(\(at\.work === "bible" && TAGGED\.has\(at\.version\)\) \|\| betaLinked\(at\.version, at\.book\)\)/.test(read("src/components/word-study.tsx")),
    "Words mode: the Chinese tap only in a Chinese Bible with tags, or a beta-numbered Chinese original (the Tao Te Ching)",
  );
  ok(/tapWord\(text, offset, spans\(text, list\), han, char\)/.test(read("src/components/word-study.tsx")), "Words mode uses tapWord with the verse's tags");
}
ok(!APPROX.has("kjv") && !APPROX.has("rvr1909") && !APPROX.has("luther1912"), "KJV, RVR, Luther are not approximate");
// the Berean Standard Bible: its publisher's own tagging (scripts/build-bsb-strongs.ts), shown and not approximate
ok(TAGGED.has("bsb") && !APPROX.has("bsb") && numsButtonFor("bsb"), "BSB tagged, not approximate, has the # switch");
{
  const g11 = verseMarks("In the beginning God created the heavens and the earth.", json<Record<string, Tag[]>>("public/strongs/bsb/gen.json")["1:1"]);
  eq(g11.map((x) => `${x.word}=${x.nums.join("/")}`), ["In the beginning=H7225", "God=H430", "created=H1254", "heavens=H8064", "earth=H776"], "BSB Gen 1:1 numbers (no number on a lone “the” or “and”)");
}

/* ---- the card: renderings in a book ---- */
{
  const r = renderings(jn, "G3056");
  ok(r.length > 0 && r[0].form.toLowerCase() === "word" && r[0].n >= 10, `John, KJV, G3056 mostly “word”/“Word”, counted together (got ${JSON.stringify(r.slice(0, 3))})`);
  ok(r.every((x, i) => i === 0 || r[i - 1].n >= x.n), "most used first");
  const fake: Record<string, Tag[]> = { "1:1": [["Love", "G26"], ["love", "G26"], ["charity", "G26"], ["love", "G25"]] };
  eq(renderings(fake, "G26"), [{ form: "Love", n: 2 }, { form: "charity", n: 1 }], "capitals counted together, most common spelling kept (tie: first seen)");
  eq(renderings(null, "G26"), [], "no tags: none");
  eq(renderings(fake, "G26", 1).length, 1, "limit");
  const rv = renderings(json<Record<string, Tag[]>>("public/strongs/rvr1909/jhn.json"), "G3056");
  ok(rv.some((x) => x.form === "Verbo"), "Spanish: G3056 includes “Verbo”");
}

/* ---- the card: short gloss, roots, words built from it ---- */
eq(shortGloss("to reconstitute (in health, home or organization)"), "to reconstitute (in health, home or organization)", "short def kept");
eq(shortGloss("disclosure; revelation"), "disclosure", "cut at ;");
ok(shortGloss("a".repeat(30) + " " + "b".repeat(60)).endsWith("…"), "long def cut with …");
ok(shortGloss("a".repeat(30) + " " + "b".repeat(60)).length <= 71, "long def at most ~70");
eq(shortGloss(undefined), "", "no def");
eq(derivNums("from G575 (ἀπό) and G2525 (καθίστημι);"), ["G575", "G2525"], "roots from a derivation");
eq(derivNums("from G575 and G575", "G601"), ["G575"], "each once");
eq(derivNums("a primitive root"), [], "no numbers");
eq(derivNums("from H0430", "H430"), [], "itself left out (and padding read)");

// the lexicon: most roots named in derivations are entries we can show
const lex: Record<string, LexEntry> = {};
for (const f of readdirSync(path.join(root, "public/lexicon"))) Object.assign(lex, json<Record<string, LexEntry>>(`public/lexicon/${f}`));
let named = 0;
let have = 0;
for (const [k, e] of Object.entries(lex))
  for (const n of derivNums(e.deriv, k)) {
    named++;
    if (lex[n]) have++;
  }
ok(named > 5000 && have / named > 0.97, `roots named in derivations are in the lexicon (${have}/${named})`);
ok(!!lex.G3056?.lemma && !!lex.G3056?.pron && !!lex.G3056?.deriv, "G3056 has lemma, pronunciation and derivation");

// words built from it (Word journeys' family index), keyed by padded numbers
{
  const shard = (n: string) => `public/word-journeys/family/${n[0]}${Math.floor(Number(n.slice(1)) / 200)}.json`;
  const g = padNum("G3004"); // λέγω: many words built from it
  ok(existsSync(path.join(root, shard(g))), "family shard for G3004");
  const kids = (json<Record<string, [string, string, string, string, number][]>>(shard(g))[g] ?? []);
  ok(kids.length > 0 && kids.some((k) => unpadNum(k[0]) === "G3056"), `λόγος (G3056) is among the words built from λέγω (G3004) (${kids.length})`);
}

/* ---- wiring (source checks) ---- */
const sn = read("src/components/strongs-numbers.tsx");
const css = read("src/app/globals.css");
const snCss = css.slice(css.indexOf("/* KJV+ original-word numbers"), css.indexOf("/* Reading levels (underlines"));
const markFn = sn.slice(sn.indexOf("export function snMark"), sn.indexOf("export function numberAt"));
ok(/<span[\s\S]*aria-hidden[\s\S]*\/>/.test(markFn) && !/on[A-Z]\w*=/.test(markFn), "a number is a plain hidden span with no handlers or text");
ok(!/stopPropagation/.test(sn), "nothing stops the verse's own taps");
ok(!/::after/.test(snCss) && !/position:\s*absolute/.test(snCss), "no padded hit area overlapping the words");
ok(/r\.left - pad\.x[\s\S]{0,80}r\.bottom \+ pad\.y/.test(sn) && /pointer: coarse/.test(sn), "a tap counts within tapPad of the digits (wider on touch)");
eq(tapPad(26, 12, true), { x: 4, y: 10 }, "touch: a 26×12 number gets a 34×32 target");
eq(tapPad(14, 12, true), { x: 9, y: 10 }, "touch: a one-digit number gets a 32×32 target");
eq(tapPad(26, 12, false), { x: 4, y: 4 }, "mouse: a few px, so a click beside it still lands on the word");
ok(/after:-inset-x-2 after:-inset-y-2/.test(read("src/components/word-study.tsx")), "card's root links: a wider tap area that doesn't move the text");
ok(/content:\s*attr\(data-n\)/.test(snCss), "digits drawn from data-n");
ok(/margin-inline-start/.test(snCss), "spacing follows the writing direction (Hebrew)");
ok(!/text-decoration:\s*underline/.test(snCss), "text-decoration longhands (Safari 15.6)");
ok(/prefers-reduced-motion[^{]*\{\s*\.sn/.test(snCss), "reduced motion: no number animation");
ok(read("src/lib/settings.ts").includes("strongsNums: (p as { strongsNums?: unknown }).strongsNums === true"), "setting parsed, off by default");
ok(/StrongsCtx\.Provider/.test(read("src/components/reader.tsx")), "the reader provides the tags");
ok(/numberTap\(p,/.test(read("src/components/reader.tsx")), "the verse tap asks for a number first");
ok(/openWordNums/.test(sn), "a number opens the existing word card");
ok(!/void el\.offsetWidth/.test(read("src/components/word-study.tsx")), "one reflow for the number glow, not one per number");
ok(/!strongsNums && state\?\.via === "num"\) closeWordStudy/.test(read("src/components/word-study.tsx")), "a number's card closes when the numbers are switched off");
ok(/full\.slice\(/.test(read("src/components/reading-levels.tsx")), "reading levels' name rule reads the whole verse");
for (const f of ["top-bar", "settings-panel"]) ok(read(`src/components/${f}.tsx`).includes("<StrongsToggle />"), `${f}: the switch`);
const ctl = read("src/components/controls.tsx");

/* ---- the switch, Dec 28: "#" in a tagged column's header, the Aa Text panel, ?nums= ; the KJV+ picker row is gone ---- */
{
  // which headers get the "#": exactly the tagged Bibles
  for (const v of TAGGED) ok(numsButtonFor(v), `"#" in ${v}'s header`);
  for (const v of ["niv", "nrsv", "kjva", "web-ai", "quran-ar", "drb", "vulgate", "", "KJV"]) ok(!numsButtonFor(v), `no "#" in ${v || "(empty)"}'s header`);
  eq(numsButtonLabel(false), "Show original-word numbers", "off: the button offers to show");
  eq(numsButtonLabel(true), "Hide original-word numbers", "on: the button offers to hide");
  ok(anyTagged(["niv", "kjv"]) && !anyTagged(["niv"]) && !anyTagged([]), "anyTagged");
  // ?nums=
  eq(numsAsked("?nums=1"), true, "?nums=1 on");
  eq(numsAsked("?nums=0"), false, "?nums=0 off");
  eq(numsAsked("?v=kjv,web&nums=1"), true, "with ?v= first");
  eq(numsAsked("?nums=0&v=kjv"), false, "with ?v= after");
  eq(numsAsked("?v=kjv"), null, "no nums: leave it");
  eq(numsAsked(""), null, "empty query");
  eq(numsAsked("?nums=2"), null, "junk value ignored");
  eq(numsAsked("?nums=10"), null, "longer value ignored");
  eq(numsAsked("?mynums=1"), null, "another parameter's name ignored");
  eq(new URLSearchParams("?v=kjv,web&nums=1").get("v"), "kjv,web", "?v= still reads alongside nums");
  const rd = read("src/components/reader.tsx");
  const btn = rd.slice(rd.indexOf("function NumsButton"), rd.indexOf("function VersionLabel"));
  ok(/\{\(bible \|\| BETA_VERSIONS\.has\(c\.version\.id\)\) && numsButtonFor\(c\.version\.id\) && <NumsButton \/>\}/.test(rd), "the header shows \"#\" only for tagged versions, in a Bible or a beta-numbered original");
  ok(/role="columnheader"[\s\S]{0,1500}<NumsButton \/>/.test(rd), "the \"#\" sits in the column header");
  ok(/aria-pressed=\{on\}/.test(btn) && /aria-label=\{numsName\(t\)\}/.test(btn) && /title=\{tip\}/.test(btn), "\"#\": aria-pressed with one stable name, a hover tip that flips");
  eq(NUMS_NAME, "Original-word numbers", "one name everywhere");
  eq(numsName(), NUMS_NAME, "the interface's English name is NUMS_NAME (i18n nums.name)");
  ok((sn.match(/label=\{numsName\(t\)\}/g) ?? []).length === 2 && !/label="[^"]*KJV\+/.test(sn), "both switches use the one name, no (KJV+)");
  ok(/className=\{`adv-only /.test(btn), "\"#\": Advanced only, hidden by CSS before the first paint");
  ok(/h-6 w-6/.test(btn) && /after:-inset-y-2\.5/.test(btn) && /after:left-0 /.test(btn) && /after:-right-5/.test(btn) && /ml-2/.test(btn), "\"#\": 24 px to see, 44×44 to tap (24+10+10 high, 24+20 wide), never over the ▶ before it");
  ok(/after:-inset-2 /.test(rd.slice(rd.indexOf("function VersionPlay"), rd.indexOf("function NumsButton"))), "▶'s own area ends 8 px out, inside the \"#\"'s ml-2 gap");
  ok(/setStrongsNums\(!on\)/.test(btn) && !/useState/.test(btn), "\"#\": one shared setting, no state of its own");
  ok(/useNumsParam\(`\$\{ref\.work\}\/\$\{ref\.book\}\/\$\{ref\.chapter\}`\)/.test(rd), "the reader reads ?nums= on each chapter");
  // ?nums= is for this visit only: it never saves or syncs the setting; a switch tap is a real choice and saves
  const param = sn.slice(sn.indexOf("export function useNumsParam"), sn.indexOf("/** The tags of the tagged versions"));
  ok(/numsAsked\(window\.location\.search\)[\s\S]{0,300}apply\(numsStep\(|apply\(step\)/.test(param) && !/tap:/.test(param), "?nums= goes through numsStep, as no tap");
  ok(!/updateSettings|setStrongsNums/.test(param), "?nums= never saves the setting itself (outreach links)");
  ok(/sessionStorage\.setItem\(VISIT_KEY/.test(sn), "this visit's choice lives in sessionStorage");
  ok(/export function setStrongsNums[\s\S]{0,160}tap: on/.test(sn), "a switch tap is a numbsStep tap".replace("numbs", "nums"));
  ok(/window\.history\.replaceState\(null, "", `\$\{window\.location\.pathname\}\$\{withoutNums\(window\.location\.search\)\}\$\{window\.location\.hash\}`\)/.test(sn), "nums= leaves the address the app's way (replaceState, path + rest + hash)");
  // the address without nums=
  eq(withoutNums("?nums=1"), "", "only nums: no query left");
  eq(withoutNums("?v=kjv,web&nums=1"), "?v=kjv,web", "?v= kept");
  eq(withoutNums("?nums=0&v=kjv&x=2"), "?v=kjv&x=2", "the rest kept, in order");
  eq(withoutNums("?v=kjv"), "?v=kjv", "nothing to take");
  eq(withoutNums(""), "", "empty");
  // numsStep, played through like a reader would (a stand-in for sessionStorage, the saved setting and the address)
  {
    type World = { url: string; stored: string | null; saved: boolean };
    const load = (w: World) => {
      const st = numsStep({ param: numsAsked(w.url), stored: w.stored, saved: w.saved });
      if (st.store !== undefined) w.stored = st.store;
      if (st.save !== undefined) w.saved = st.save;
      if (st.strip) w.url = withoutNums(w.url);
      return st.shown;
    };
    const tap = (w: World, on: boolean) => {
      const st = numsStep({ param: null, stored: w.stored, saved: w.saved, tap: on });
      if (st.store !== undefined) w.stored = st.store;
      if (st.save !== undefined) w.saved = st.save;
      return st.shown;
    };
    const w: World = { url: "?v=kjv&nums=1", stored: null, saved: false };
    eq(load(w), true, "?nums=1 opens with the numbers");
    eq([w.saved, w.stored, w.url], [false, "1", "?v=kjv"], "…not saved, kept for the visit, nums= gone from the address");
    eq(load(w), true, "reload: still showing (this visit)");
    eq(tap(w, false), false, "a tap on # hides them");
    eq([w.saved, w.stored], [false, null], "…a real choice: saved off, the visit's choice cleared");
    eq(load(w), false, "reload after the tap: the tap holds (the link can't come back)");
    // without the strip, the same reload would undo the tap: the reason nums= leaves the address
    eq(numsStep({ param: true, stored: null, saved: false }).shown, true, "(control: an address still carrying nums=1 would show them again)");
    const w2: World = { url: "?nums=0", stored: null, saved: true };
    eq(load(w2), false, "?nums=0 hides them for the visit");
    eq([w2.saved, w2.url], [true, ""], "…the saved 'on' is left alone");
    eq(tap(w2, true), true, "a tap shows them again");
    eq([w2.saved, w2.stored], [true, null], "…saved on, visit cleared");
    const w3: World = { url: "", stored: null, saved: true };
    eq(load(w3), true, "no link: the saved setting");
    eq(numsStep({ param: null, stored: "junk", saved: false }).shown, false, "junk in storage: the saved setting");
    eq(numsStep({ param: true, stored: "0", saved: false, tap: false }), { shown: false, store: null, save: false, strip: false }, "a tap beats everything");
  }
  eq([numsShown(false, null), numsShown(true, null), numsShown(false, true), numsShown(true, false)], [false, true, true, false], "shown: the visit's ?nums= wins, else the saved setting");
  eq([visitFromStore("1"), visitFromStore("0"), visitFromStore(null), visitFromStore("x")], [true, false, null, null], "the visit's stored choice");
  ok(/numsShownNow\(\) && numberTap\(p,/.test(rd), "a verse tap follows what is shown (visit or saved)");
  ok(/const on = useStrongsOn\(\)/.test(btn), "\"#\" shows what is on screen (visit or saved)");
  // the hints' Bible list comes from TAGGED
  const phrase = taggedPhrase([
    { abbr: "KJV", lang: "en", langName: "English" },
    { abbr: "LSG 1910", lang: "fr", langName: "French" },
    { abbr: "RVR 1909", lang: "es", langName: "Spanish" },
    { abbr: "LXX + TR", lang: "el", langName: "Greek" },
    { abbr: "WLC + SG", lang: "he", langName: "Hebrew" },
  ]);
  eq(phrase, "the KJV, French and Spanish Bibles and the Greek and Hebrew", "taggedPhrase");
  eq(taggedPhrase([{ abbr: "KJV", lang: "en", langName: "English" }]), "the KJV Bible", "taggedPhrase, one");
  eq(taggedPhrase([{ abbr: "x", lang: "el", langName: "Greek" }]), "the Greek", "taggedPhrase, originals only");
  ok(/taggedPhrase\(\s*\[\.\.\.TAGGED\]/.test(sn) && !/Spanish, French and German/.test(sn), "the hints are built from TAGGED, not written by hand");
  ok(/Segond 1910 \(French\)/.test(sn.slice(0, 800)), "the header comment names the French");
  // Simple: the machine-matched note shows once per device, not on every load
  const note = sn.slice(sn.indexOf("const NOTE_SEEN_KEY"), sn.indexOf("export function StrongsNote") + 1800);
  ok(/localStorage\.setItem\(NOTE_SEEN_KEY, "1"\)/.test(note) && /simple && wants && !noteSeenBefore\(\)/.test(note) && /simple && !showSimple/.test(note), "Simple: the ≈ note once, then remembered");
  ok(/an Advanced feature; in Simple the numbers are a visual extra/.test(sn), "keyboard path stated (Words mode, Advanced)");
  ok(/sync/i.test(sn.slice(sn.indexOf("export function useStrongsOn") - 700, sn.indexOf("export function useStrongsOn"))), "the Simple-mode sync side effect is noted in the code");
  ok(/export function setStrongsNums[\s\S]{0,400}data-sn-flash/.test(sn), "switching on lights the numbers");
  ok(/html\[data-sn-flash\] \.sn:not\(\.sn-lit\)\s*\{\s*animation/.test(snCss) && /prefers-reduced-motion[\s\S]*html\[data-sn-flash\] \.sn:not\(\.sn-lit\) \{ animation: none; \}/.test(snCss), "the switch-on glow, and none under reduced motion");
  ok(!/uiMode|\bsimple\b/.test(sn.slice(sn.indexOf("export function useStrongsOn"), sn.indexOf("export function setStrongsNums")).replace(/^\s*(\/\/|\/?\*).*$/gm, "")), "numbers show once on, in Simple too");
  // the Aa Text panel: desktop menu, narrow panel and the phone sheet
  eq((ctl.match(/<StrongsTextRow \/>/g) ?? []).length, 2, "the switch in both desktop Aa panels");
  ok(read("src/components/more-sheet.tsx").includes("<StrongsTextRow />"), "the switch in the phone's Aa sheet");
  const row = sn.slice(sn.indexOf("export function StrongsTextRow"));
  ok(!/uiMode|simple/.test(row.slice(0, row.indexOf("\n}\n"))), "the Aa switch shows in both modes");
  ok(/!numsWork\(ref\.work\)/.test(row) && /anyTagged\(versions\)/.test(row), "the Aa switch: Bibles and beta-numbered originals only, with a note when none on screen has numbers");
  // the separate KJV+ row in the version picker is gone, and nothing points at it
  for (const f of ["src/components/controls.tsx", "src/components/top-bar.tsx", "src/components/more-sheet.tsx", "src/components/settings-panel.tsx", "src/components/reader.tsx"])
    ok(!/KjvPlusRow|KJV<sup/.test(read(f)), `${f}: no KJV+ row`);
}
/* ---- Psalm 119 with three versions: numbers go in a slice at a time, on-screen verses first ---- */
{
  const jobs = Array.from({ length: 528 }, (_, i) => ({ v: String((i % 176) + 1) }));
  ok(/nextSlice\(queue, onScreen, SLICE\)/.test(sn) && /const SLICE = 12;/.test(sn), "the reader marks at most 12 verses per slice");
  let slices = 0, most = 0;
  const left = [...jobs];
  while (left.length) {
    const s = nextSlice(left, new Set(["100", "101", "102"]), 12);
    for (const j of s) left.splice(left.indexOf(j), 1);
    most = Math.max(most, s.length);
    slices++;
  }
  // before: all 528 verses marked in one render (~0.75 s on the test phone); after: ≤12 per slice, 44 slices
  eq([most, slices], [12, 44], "Ps 119 × 3 versions: verses marked per slice / slices");
  eq(nextSlice(jobs, new Set(["100"]), 12).slice(0, 3).map((j) => j.v), ["100", "100", "100"], "the verses on screen go first (all three versions)");
  eq(nextSlice(jobs, null, 3).map((j) => j.v), ["1", "2", "3"], "otherwise in reading order");
  ok(/requestIdleCallback[\s\S]{0,120}setTimeout\(pump, 16\)/.test(sn), "a timer where there's no requestIdleCallback (Safari)");
}

/* ---- word card wording ---- */
eq(derivText("from H7218 (רֹאשׁ); the head"), "H7218 (רֹאשׁ); the head", "Comes from: no doubled 'from'");
eq(derivText("a primitive root"), "a primitive root", "a deriv without 'from' is left alone");
eq(kjvRenderings("band, [idiom] every (man), first, [idiom] poor, top."), { text: "band, every (man)*, first, poor*, top.", phrase: true }, "Hebrew [idiom] → *");
eq(kjvRenderings("after, X are, + grudgingly, with(-out)."), { text: "after, are*, grudgingly*, with(-out).", phrase: true }, "Greek X / + → *");
eq(kjvRenderings("God, judges."), { text: "God, judges.", phrase: false }, "no marks, no note");
{
  const lex = json<Record<string, LexEntry>>("data/lexicon/strongs.json");
  let marks = 0;
  for (const e of Object.values(lex)) if (/\[(idiom|phrase)\]|(^|[\s,(])[X+]\s/.test(kjvRenderings(e.kjv).text)) marks++;
  eq(marks, 0, "no [idiom], X or + left in any card's KJV list");
  ok(!/\[idiom\]/.test(read("src/components/word-study.tsx").replace(/\/\/.*$/gm, "")), "the card prints no [idiom]");
}
ok(/via === "num" \? \(\s*<>\s*\{original\(false\)\}\s*\{english\(true\)\}/.test(read("src/components/word-study.tsx")), "opened from a number: the original word first, the English dictionary after");

// Safari 15.6 safety in the new files
for (const f of ["src/lib/strongs-marks.ts", "src/lib/strongs.ts", "src/components/strongs-numbers.tsx", "src/components/word-study.tsx", "src/components/reader.tsx", "src/components/controls.tsx", "scripts/realign-strongs.ts"]) {
  const src = read(f);
  ok(!/\.at\(|structuredClone|findLast|\(\?<[=!]|color-mix|:has\(/.test(src), `${f}: no newer web APIs`);
}

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
