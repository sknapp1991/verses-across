/**
 * Pop culture Bible deep dives (src/lib/deep-dives.ts):
 * - release dates: a deep dive with a releaseDate is off the public page until 7 AM US Eastern that day (summer and
 *   winter time both), the server page passes the released ones and the page re-checks them in the browser;
 * - every verse: its `kjv` words are in the King James text on disk (data/texts/bible/kjv), in the verses it names;
 * - a deep dive's Library Across book is a real work on that site.
 *
 *   npx tsx scripts/test-deep-dives.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { DEEP_DIVES, easternStamp, isReleased, libraryBookHref, releaseLabel, releasedDives } from "../src/lib/deep-dives";
import { booksOfWork, sideOfWork } from "../src/lib/catalog";

let fails = 0;
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const root = path.join(import.meta.dirname, "..");
const read = (f: string) => readFileSync(path.join(root, f), "utf8");

/* ---------- release dates ---------- */
const at = (iso: string) => new Date(iso);
ok(easternStamp(at("2026-12-10T12:00:00Z")) === "2026-12-10T07:00", "noon UTC on Dec 10 is 7 AM EST");
ok(easternStamp(at("2026-07-01T11:00:00Z")) === "2026-07-01T07:00", "11 AM UTC on Jul 1 is 7 AM EDT");
ok(easternStamp(at("2026-12-10T04:30:00Z")) === "2026-12-09T23:30", "early UTC is still the day before in ET");

const dated = { releaseDate: "2026-12-10" };
ok(!isReleased(dated, at("2026-12-03T15:00:00Z")), "a week before: hidden");
ok(!isReleased(dated, at("2026-12-10T05:00:00Z")), "midnight ET on the day: still hidden");
ok(!isReleased(dated, at("2026-12-10T11:59:00Z")), "6:59 AM ET: still hidden");
ok(isReleased(dated, at("2026-12-10T12:00:00Z")), "7:00 AM ET: public");
ok(isReleased(dated, at("2027-01-01T00:00:00Z")), "later: public");
ok(isReleased({}, at("2000-01-01T00:00:00Z")), "no release date: always public");
ok(!isReleased({ releaseDate: "2026-07-02" }, at("2026-07-02T10:59:00Z")) && isReleased({ releaseDate: "2026-07-02" }, at("2026-07-02T11:00:00Z")), "summer time: 7 AM EDT is 11:00 UTC");

const benHur = DEEP_DIVES.find((d) => d.id === "ben-hur");
ok(!!benHur, "Ben-Hur deep dive exists");
ok(benHur?.releaseDate === "2026-12-10", "Ben-Hur releases Thu Dec 10");
const before = releasedDives(at("2026-12-03T15:00:00Z")).map((d) => d.id);
ok(!before.includes("ben-hur"), "Ben-Hur is not on the public page before Dec 10");
for (const id of ["t2", "monte-cristo", "matrix", "shawshank", "lotr", "dune", "avatar"]) ok(before.includes(id), `${id} stays public`);
ok(releasedDives(at("2026-12-10T12:00:00Z")).some((d) => d.id === "ben-hur"), "Ben-Hur is public from 7 AM ET Dec 10");
for (const d of DEEP_DIVES) if (d.releaseDate) ok(/^\d{4}-\d{2}-\d{2}$/.test(d.releaseDate) && !isNaN(Date.parse(d.releaseDate)), `${d.id}: release date is YYYY-MM-DD`);
const ids = DEEP_DIVES.map((d) => d.id);
ok(new Set(ids).size === ids.length, "deep dive ids are unique");
ok(releaseLabel("2026-12-10") === "Thursday, December 10, at 7 AM ET", `release label (${releaseLabel("2026-12-10")})`);

// the page filters on both sides
const page = read("src/app/pop-culture-bible/page.tsx");
ok(/released=\{releasedDives\(\)/.test(page), "the server page passes the released deep dives");
const comp = read("src/components/pop-culture-bible.tsx");
ok(comp.includes("useShownDives(released)"), "the page component filters with useShownDives");
ok(comp.includes("isReleased(d)") && comp.includes("keptFounder"), "the browser re-checks the dates, and a founder's device sees previews");
ok(comp.includes("<DeepDives dives={dives}") && !comp.includes("<DeepDives dives={DEEP_DIVES}"), "the deep dive list shows only the shown dives");
ok(/dives\.filter\(\(d\) => hit\(diveHaystack\(d\)\)\)/.test(comp), "search finds only the shown dives");
ok(comp.includes("This deep dive goes public on {releaseLabel(") && comp.includes("const waiting"), "a link to a waiting deep dive says when it goes public instead of opening another");

/* ---------- verses against the KJV on disk ---------- */
const chapters = new Map<string, Map<number, string>>();
function verses(book: string, chapter: number) {
  const key = `${book}/${chapter}`;
  let m = chapters.get(key);
  if (!m) {
    const j = JSON.parse(read(`data/texts/bible/kjv/${book}/${chapter}.json`)) as { verses: { v: string; t: string }[] };
    m = new Map(j.verses.map((v) => [Number(v.v), v.t]));
    chapters.set(key, m);
  }
  return m;
}
let refs = 0;
for (const d of DEEP_DIVES)
  for (const p of d.parts)
    for (const r of p.refs) {
      refs++;
      const vs = verses(r.book, r.chapter);
      // a whole chapter (no verse): its first to last verse
      const [a, b] = r.verse ? r.verse.split(",")[0].split("-").map(Number) : [1, vs.size];
      const text: string[] = [];
      for (let v = a; v <= (b || a); v++) {
        ok(vs.has(v), `${d.id}: ${r.label} has verse ${v}`);
        text.push(vs.get(v) ?? "");
      }
      if (r.kjv) ok(text.join(" ").includes(r.kjv), `${d.id}: "${r.kjv}" is in the KJV of ${r.label}`);
    }

/* ---------- Library Across books ---------- */
for (const d of DEEP_DIVES) {
  if (!d.book) continue;
  ok(booksOfWork(d.book.work).length === 1, `${d.id}: ${d.book.work} is a work of one book`);
  ok(sideOfWork(d.book.work) === "library", `${d.id}: ${d.book.work} is on Library Across`);
  ok(libraryBookHref(d.book) === `https://libraryacross.com/read/${d.book.work}`, `${d.id}: links to its Library Across page`);
}
ok(benHur?.book?.work === "lit-ben-hur", "Ben-Hur links its novel on Library Across");

console.log(`${checks - fails}/${checks} passed (${refs} verses checked)`);
if (fails) process.exit(1);
