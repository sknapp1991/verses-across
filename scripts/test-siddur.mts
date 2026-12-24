/**
 * The prayer book's printed instructions (verse.ins): kept out of the words, shown by the reader.
 * Run: npx tsx scripts/test-siddur.mts
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { chapterSchema, verseSchema, type Chapter } from "../src/lib/schema";
import { words } from "../src/lib/search-text";
import { versePieces } from "../src/lib/verse-lines";

// the schema
const ok = (x: unknown) => verseSchema.safeParse(x).success;
assert(ok({ v: "1", t: "a\nb" }));
assert(ok({ v: "1", t: "a\nb", ins: [{ at: 0, t: "Say:—" }, { at: 2, t: "(Thrice.)" }] }));
assert(!ok({ v: "1", t: "a", ins: [] }), "no empty list");
assert(!ok({ v: "1", t: "a", ins: [{ at: 2, t: "x" }] }), "past the verse's end");
assert(!ok({ v: "1", t: "a\nb", ins: [{ at: 1, t: "x" }, { at: 0, t: "y" }] }), "out of order");
assert(!ok({ v: "1", t: "a", ins: [{ at: 0, t: "" }] }), "empty instruction");
assert(!ok({ v: "1", t: "", ins: [{ at: 0, t: "x" }] }), "instructions alone are not a verse");

// the reader's pieces: the words joined are exactly t
const pieces = versePieces({ t: "a\nb\nc", ins: [{ at: 0, t: "H" }, { at: 2, t: "M" }, { at: 3, t: "E" }] });
assert.deepEqual(pieces.map((p) => [p.ins, p.text]), [[true, "H"], [false, "a\nb\n"], [true, "M"], [false, "c"], [true, "E"]]);

const chapters: Chapter[] = [1, 2, 3, 4, 5].map((n) => chapterSchema.parse(JSON.parse(readFileSync(`data/texts/siddur/singer/weekday/${n}.json`, "utf8"))));

// No word changed: words and instructions put back together read as the import did before they were parted
// (hashes of that text, spacing and line breaks evened out). KNOWN_EDITS lists every other difference since,
// as [now, before]; each is undone before hashing and must be found as often as said.
const BEFORE = ["a28cd0cd37b34895","e6099876958d6e2a","227da0c61bff1cf7","468262f54fc07db6","a1ca8fda92a14aa5"];
const KNOWN_EDITS: [string, string, number][] = [
  // the ")" of the two "God, faithful King!" conditions now closes the instruction, before those words
  ["add:—) God, faithful King!", "add:—God, faithful King!)", 2],
];
const undone = KNOWN_EDITS.map(() => 0);
const all = chapters.map((c) =>
  c.verses
    .map((v) => {
      let s = versePieces(v).map((p) => p.text).join("\n").replace(/—\s*/g, "—").replace(/\s+/g, " ").trim();
      KNOWN_EDITS.forEach(([now, before], i) => {
        const parts = s.split(now);
        undone[i] += parts.length - 1;
        s = parts.join(before);
      });
      return `${v.v} ${s}`;
    })
    .join("\n"),
);
assert.deepEqual(undone, KNOWN_EDITS.map((e) => e[2]));
assert.deepEqual(all.map((s) => createHash("sha256").update(s).digest("hex").slice(0, 16)), BEFORE);

// Instructions are not in the words search, read-aloud and copy work from
const verses = chapters.flatMap((c) => c.verses);
for (const v of verses) {
  assert.equal(versePieces(v).filter((p) => !p.ins).map((p) => p.text).join(""), v.t);
  for (const n of v.ins ?? []) assert(!v.t.split("\n").includes(n.t), `still in the words: ${n.t}`);
}
const prayer = verses.map((v) => v.t).join("\n");
for (const s of ["in an undertone", "To be said three times", "The Reader says Kaddish", "Repeat the last verse", "the following is added"])
  assert(!prayer.includes(s) && verses.some((v) => v.ins?.some((n) => n.t.includes(s))), s);
const indexed = new Set(words(prayer));
for (const w of words("undertone")) assert(!indexed.has(w), `search would find "${w}"`);
// (what stays in the words: printed titles and what is said aloud)
for (const s of ["Psalm c. A Psalm of Thanksgiving.", "\nGod, faithful King!\n", "Let us say grace.", "the New Moon.", "On New Moon say—", "On Passover—", "Men say:—", "On Purim.", "On Thursday.", "On Week-days:—", "At the Afternoon and Evening Services say:—", "Afternoon Service for Fridays."]) assert(prayer.includes(s), s);

console.log(`siddur: ${verses.filter((v) => v.ins).length} verses with ${verses.reduce((n, v) => n + (v.ins?.length ?? 0), 0)} instruction lines; all checks passed`);
