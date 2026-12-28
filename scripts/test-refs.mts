/**
 * The reference finder (src/lib/refs.ts) links real references and leaves ordinary English alone.
 * False links seen in the Dec 28 test round: "Over 2,500 years" → Mishneh Torah "Overview", "On 5 January" → "One Who
 * Injures", "Catechism No. 2" → "Noah", "with AI. 1 Enoch" → Aitareya, "Sutra 2.30" (Yoga Sutras) → the Jain Sutrakritanga.
 *   npx tsx scripts/test-refs.mts
 */
import { findRefs } from "../src/lib/refs";

let fails = 0;
const book = (t: string) => findRefs(t).map((r) => `${r.ref.work}/${r.ref.book} ${r.ref.chapter}${r.verse ? ":" + r.verse : ""}`);
function expect(text: string, want: string[]) {
  const got = book(text);
  const ok = got.length === want.length && got.every((g, i) => g === want[i]);
  if (!ok) fails++;
  console.log(`${ok ? "ok  " : "FAIL"} ${JSON.stringify(text)} → ${JSON.stringify(got)}${ok ? "" : ` (want ${JSON.stringify(want)})`}`);
}

// Not references
expect("Over 2,500 years the tradition spread.", []);
expect("On 5 January 1527 Zurich drowned him.", []);
expect("the Baltimore Catechism No. 2, chapter 14", []);
expect("a sign on the ship reads Mark III No 11", []);
expect("edited and fact-checked with AI. 1 Enoch is quoted", []);
expect("Patanjali's Yoga Sutras (Sutra 2.30 & 2.36)", []);
expect("Since 1990 the temple has grown. About 3 people came. Nearly 40 years.", []);

// Real references still found
expect("John 3:16", ["bible/jhn 3:16"]);
expect("1 Cor 13:4", ["bible/1co 13:4"]);
expect("Rom. 6:4", ["bible/rom 6:4"]);
expect("Gen. 1:1", ["bible/gen 1:1"]);
expect("Matt 5:3", ["bible/mat 5:3"]);
expect("Psalm 23", ["bible/psa 23"]);
expect("Wisdom 2:24", ["bible/wis 2:24"]);
expect("Yoga Sutras 1.2", ["yoga-sutras/ys 1:2"]);
expect("Sutrakritanga 1.2", ["jaina/sutrakritanga 1:2"]);
expect("Pirkei Avot 1:1", ["mishnah/pirkei-avot 1:1"]);
expect("Surah 2:255", ["quran/quran 2:255"]);
expect("MN 10", ["tipitaka/mn 10"]);
expect("In John 3:16", ["bible/jhn 3:16"]);
// short forms (Fable, Dec 28): to the Bible's book, not a Midrash Rabbah title or another canon's book id
expect("Jn 3:16", ["bible/jhn 3:16"]);
expect("Ps 23", ["bible/psa 23"]);
expect("1 Cor 13", ["bible/1co 13"]);
expect("Is 53:5", ["bible/isa 53:5"]);
expect("Ex 20:3", ["bible/exo 20:3"]);
expect("Exod 20:3", ["bible/exo 20:3"]);
expect("Dt 6:4", ["bible/deu 6:4"]);
expect("Deut 6:4", ["bible/deu 6:4"]);
expect("Prov 3:5", ["bible/pro 3:5"]);
expect("Ro 8:28", ["bible/rom 8:28"]);
expect("Joh 3:16", ["bible/jhn 3:16"]);
expect("Eze 37:1", ["bible/ezk 37:1"]);
expect("1 Sam 3:1", ["bible/1sa 3:1"]);
expect("Yoga Sutra 1.2", ["yoga-sutras/ys 1:2"]);
expect("Deuteronomy Rabbah 2", ["midrash-rabbah/devarim-rabbah 2"]);
// "Is" only with chapter:verse; "Chap 3" is not a book
expect("What Is 3 times 4?", []);
expect("see Chap 3 below", []);
const inTanakh = findRefs("Deut 6:4", "tanakh").map((r) => `${r.ref.work}/${r.ref.book}`);
const tOk = inTanakh.length === 1 && inTanakh[0] === "tanakh/deu";
if (!tOk) fails++;
console.log(`${tOk ? "ok  " : "FAIL"} "Deut 6:4" read in the Tanakh → ${JSON.stringify(inTanakh)}`);

console.log(fails ? `\n${fails} failed` : "\nall passed");
process.exit(fails ? 1 : 0);
