/**
 * Red-letter words of Jesus (scripts/build-redletter.ts → data/redletter/<version>.json, public/redletter): every range
 * sits inside its verse, in order, starting on a word or an opening mark; the BSB's ranges match its publisher's USFM.
 *   npx tsx scripts/test-redletter.mts
 * Needs public/redletter (npm run pack); the BSB count check also needs data/raw/bsb-official/bsb_usfm.zip (skipped if absent).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { strFromU8, unzipSync } from "fflate";
import { openingMarks } from "./build-redletter";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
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

type Ranges = Record<string, Record<string, [number, number][]>>;
const texts = new Map<string, Map<string, string>>();
function verseText(version: string, book: string, key: string) {
  const [ch, v] = key.split(":");
  const k = `${version}/${book}/${ch}`;
  if (!texts.has(k)) {
    const f = path.join(root, "data", "texts", "bible", version, book, `${ch}.json`);
    const m = new Map<string, string>();
    if (existsSync(f)) for (const x of JSON.parse(readFileSync(f, "utf8")).verses as { v: string; t: string }[]) m.set(x.v, x.t);
    texts.set(k, m);
  }
  return texts.get(k)!.get(v);
}
const red = (version: string, book: string, key: string) => {
  const d: Ranges = JSON.parse(readFileSync(path.join(root, "data", "redletter", `${version}.json`), "utf8"));
  const t = verseText(version, book, key) ?? "";
  return (d[book]?.[key] ?? []).map(([s, e]) => t.slice(s, e));
};

/* ---- openingMarks ---- */
eq(openingMarks("Jesus replied, “Truly, I tell you.”", 16, "“Truly, I tell you.”", 0), 15, "the source's opening quote is taken in");
eq(openingMarks("Jesus replied, “Truly, I tell you.”", 16, "Truly, I tell you.”", 0), 16, "no mark in the source: starts on the word");
eq(openingMarks("Il dit: «\u202fJe suis", 10, "« Je suis", 0), 8, "« with a narrow space before the word");
eq(openingMarks("“A” “B”", 5, "“B”", 4), 4, "never before the previous range's end (floor)");
eq(openingMarks("x “B”", 3, "‘B", 0), 3, "a different mark in our text: not taken");
eq(openingMarks("He said, “Go.”", 10, ", “Go.”", 0), 9, "only the quote: the narration comma before it stays black");
eq(openingMarks("He said—Go.", 8, "—Go.", 0), 8, "a dash is never taken");

/* ---- every version's ranges against its verse text ---- */
const LETTER = /[\p{L}\p{N}]/u;
const versions = readdirSync(path.join(root, "data", "redletter")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
ok(versions.includes("bsb"), "BSB has red letters");
for (const v of versions) {
  const d: Ranges = JSON.parse(readFileSync(path.join(root, "data", "redletter", `${v}.json`), "utf8"));
  let bad = 0;
  let verses = 0;
  const examples: string[] = [];
  for (const [book, byVerse] of Object.entries(d))
    for (const [key, ranges] of Object.entries(byVerse)) {
      verses++;
      const t = verseText(v, book, key);
      let prev = 0;
      for (const [s, e] of ranges) {
        const good = t !== undefined && s >= prev && s < e && e <= t.length && LETTER.test(t.slice(s, e)) && !LETTER.test(t.charAt(s - 1)) && !LETTER.test(t.charAt(e));
        if (!good) {
          bad++;
          if (examples.length < 3) examples.push(`${book} ${key} [${s},${e}]`);
        }
        prev = e;
      }
    }
  ok(verses > 1000, `${v}: red verses (${verses})`);
  eq(bad, 0, `${v}: ranges inside the verse, in order, on word edges${examples.length ? ` (e.g. ${examples.join(", ")})` : ""}`);
}

/* ---- the BSB, from the publisher's USFM ---- */
eq(red("bsb", "jhn", "3:3"), ["“Truly, truly, I tell you, no one can see the kingdom of God unless he is born again.”"], "BSB John 3:3, quote marks and all");
eq(red("bsb", "mat", "5:3"), ["“Blessed are the poor in spirit,", "for theirs is the kingdom of heaven."], "BSB Matthew 5:3 (two lines of poetry)");
eq(red("bsb", "jhn", "3:16"), ["For God so loved the world that He gave His one and only Son, that everyone who believes in Him shall not perish but have eternal life."], "BSB John 3:16 (the BSB gives it to Jesus)");
eq(red("bsb", "mat", "1:1"), [], "BSB Matthew 1:1: none");
eq(red("bsb", "luk", "9:33"), [], "BSB Luke 9:33 (Peter): none");
ok(red("bsb", "act", "9:5").join(" ").startsWith("“I am Jesus, whom you are persecuting"), "BSB Acts 9:5: the voice from heaven");
const zip = path.join(root, "data", "raw", "bsb-official", "bsb_usfm.zip");
if (existsSync(zip)) {
  // every verse the USFM marks is red here, and no other
  const files = unzipSync(new Uint8Array(readFileSync(zip)));
  const marked = new Set<string>();
  for (const [name, bytes] of Object.entries(files)) {
    if (!name.endsWith(".usfm")) continue;
    const usfm = strFromU8(bytes);
    const book = /\\id\s+(\w+)/.exec(usfm)![1].toLowerCase();
    let ch = "";
    for (const part of usfm.split(/(?=\\c\s|\\v\s)/)) {
      const c = /^\\c\s+(\d+)/.exec(part);
      if (c) ch = c[1];
      const m = /^\\v\s+(\d+)/.exec(part);
      if (m && part.includes("\\wj ")) marked.add(`${book} ${ch}:${m[1]}`);
    }
  }
  const d: Ranges = JSON.parse(readFileSync(path.join(root, "data", "redletter", "bsb.json"), "utf8"));
  const ours = new Set(Object.entries(d).flatMap(([b, m]) => Object.keys(m).map((k) => `${b} ${k}`)));
  const missing = [...marked].filter((k) => !ours.has(k));
  const extra = [...ours].filter((k) => !marked.has(k));
  eq([missing.length, extra.length], [0, 0], `BSB: the ${marked.size} verses the USFM marks are the red ones${missing.length ? ` (missing ${missing.slice(0, 5).join(", ")})` : ""}${extra.length ? ` (extra ${extra.slice(0, 5).join(", ")})` : ""}`);
} else console.log("(bsb_usfm.zip not in data/raw: USFM count check skipped)");

/* ---- packed for the reader ---- */
const index = path.join(root, "public", "redletter", "index.json");
ok(existsSync(index), "public/redletter/index.json exists (npm run pack)");
if (existsSync(index)) {
  const idx: Record<string, string[]> = JSON.parse(readFileSync(index, "utf8"));
  ok(idx.bsb?.includes("jhn") && existsSync(path.join(root, "public", "redletter", "bsb", "jhn.json")), "BSB is in the reader's red-letter index");
}

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
