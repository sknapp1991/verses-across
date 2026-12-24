/**
 * Checks for the Bible maps (Time and place), my brother's refresh (hub 8d67bf83).
 * Run: npx tsx scripts/test-bible-maps.mts
 *  - every place and journey stop lies on the map; journeys.json matches its source list
 *  - every journey verse exists in data/texts (KJV), every stop says what happens, and unsure pins say why
 *  - no APIs or CSS that Safari 15.6 lacks in the map's files
 *  - Simple mode folds the extra views with the pre-paint classes; the parchment and the deep links are wired
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { project, unproject, MAP_SIZE, type BookPlaces, type IndexPlace } from "../src/lib/time-and-place";
import { ERAS } from "../src/lib/time-and-place-eras";
import { JOURNEYS, type Journey } from "../src/lib/time-and-place-journeys";

let fails = 0;
let passes = 0;
function ok(cond: boolean, what: string) {
  if (cond) passes++;
  else {
    fails++;
    console.error(`FAIL: ${what}`);
  }
}
const read = (f: string) => readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const json = <T,>(f: string) => JSON.parse(read(f)) as T;
const onMap = (x: number, y: number) => Number.isFinite(x) && Number.isFinite(y) && x >= 0 && y >= 0 && x <= MAP_SIZE.w && y <= MAP_SIZE.h;

/* ---- coordinates ---- */
const [px, py] = project(35.23, 31.78); // Jerusalem
const [lon, lat] = unproject(px, py);
ok(Math.abs(lon - 35.23) < 0.02 && Math.abs(lat - 31.78) < 0.02, "projection goes there and back");
const index = json<{ places: IndexPlace[] }>("public/places/index.json").places;
const byAid = new Map(index.map((p) => [p.id.split("/")[0], p]));
ok(index.every((p) => (p.x === undefined ? !!p.u : onMap(p.x, p.y!))), "every indexed place is on the map, or says why not");
ok(index.every((p) => p.c === 0 || p.c === 1 || p.c === 2), "every place has a sureness");
const jer = byAid.get("a15257a")!;
const [jl, jt] = unproject(jer.x!, jer.y!);
ok(Math.abs(jl - 35.23) < 0.1 && Math.abs(jt - 31.78) < 0.1, "Jerusalem is at Jerusalem");
let books = 0;
for (const f of readdirSync("public/places")) {
  if (!/^[0-9a-z]{3}\.json$/.test(f) || f === "map.json") continue;
  books++;
  ok(json<BookPlaces>(`public/places/${f}`).places.every((p) => (p.x === undefined ? !!p.u : onMap(p.x, p.y!))), `places of ${f} are on the map`);
}
ok(books > 55, `places files for the books (${books})`);

/* ---- journeys ---- */
const built = json<Journey[]>("public/places/journeys.json");
ok(built.map((j) => j.id).join() === JOURNEYS.map((j) => j.id).join(), "journeys.json lists the journeys of the source (run build-places)");
const chapters = new Map<string, Set<string>>();
function verses(book: string, chapter: number): Set<string> {
  const key = `${book}/${chapter}`;
  let s = chapters.get(key);
  if (!s) {
    const f = `data/texts/bible/kjv/${key}.json`;
    s = new Set(existsSync(f) ? json<{ verses: { v: string }[] }>(f).verses.map((v) => v.v) : []);
    chapters.set(key, s);
  }
  return s;
}
let stops = 0;
for (const j of built) {
  const src = JOURNEYS.find((s) => s.id === j.id)!;
  ok(ERAS.some((e) => e.id === j.era), `${j.id}: a known era`);
  ok(["Old Testament", "The Gospels", "Paul"].includes(j.group), `${j.id}: a known group`);
  for (const [ri, r] of j.routes.entries()) {
    ok(r.stops.length === src.routes[ri]?.stops.length, `${j.id}/${r.id}: same stops as the source`);
    for (const [i, s] of r.stops.entries()) {
      stops++;
      const at = `${j.id}/${r.id} stop ${i + 1} (${s.n})`;
      const from = src.routes[ri].stops[i];
      const p = byAid.get(from.p);
      ok(!!p && s.id === p.id, `${at}: a known place`);
      ok(onMap(s.x, s.y), `${at}: on the map`);
      if (p && !from.modern) ok(s.x === p.x && s.y === p.y, `${at}: at the place's own coordinates`);
      ok(s.r.length > 0, `${at}: has verses`);
      for (const [b, c, v0, v1] of s.r) for (let v = v0; v <= v1; v++) ok(verses(b, c).has(String(v)), `${at}: ${b} ${c}:${v} is in data/texts`);
      // the built verse ranges are exactly the source's references
      const want = from.refs.split(";").flatMap((part) => {
        const [, b, c, spec] = /^\s*(\w+) (\d+):([\d,-]+)\s*$/.exec(part)!;
        return spec.split(",").map((piece) => {
          const [v0, v1 = v0] = piece.split("-").map(Number);
          return [b, Number(c), v0, v1];
        });
      });
      ok(JSON.stringify(s.r) === JSON.stringify(want), `${at}: verses match the source (run build-places)`);
      if (from.name) ok(s.n === from.name, `${at}: shown by the verse's name`);
      for (const [b, c] of s.r) ok(!!json<{ journeys?: Record<string, [string][]> }>(`public/places/${b}.json`).journeys?.[c]?.some((e) => e[0] === j.id), `${at}: ${b} ${c} offers this journey`);
      ok(!!s.note && s.note === from.note, `${at}: a line about what happens`);
      ok(s.mark === from.mark && s.why === from.why, `${at}: mark matches the source`);
      if (s.mark) ok(!!s.why && /[.]$/.test(s.why), `${at}: an unsure pin says why`);
    }
  }
}
const marked = (jid: string, name: string) => built.find((j) => j.id === jid)!.routes[0].stops.find((s) => s.n === name)?.mark;
ok(marked("exodus", "Sinai") === "tradition", "Jebel Musa is marked as tradition");
ok(marked("jesus", "Golgotha") === "tradition" && marked("jesus", "Emmaus") === "debated", "Golgotha and Emmaus are marked");

ok(!built.some((j) => j.routes.some((r) => r.stops.some((s) => s.n === "Antioch" || s.n === "Grecia" || s.n === "Zidon" || s.n === "Sin"))), "no stop titles that differ from the verse");

/* ---- Safari 15.6 ---- */
const files = [
  ...readdirSync("src/components").filter((f) => f.startsWith("time-and-place")).map((f) => `src/components/${f}`),
  ...readdirSync("src/lib").filter((f) => f.startsWith("time-and-place")).map((f) => `src/lib/${f}`),
];
const css = read("src/app/globals.css");
const a = css.indexOf("/* tp:");
// (through the Simple-mode rules that end the block)
const last = css.indexOf(".tp-few > *", a);
const tp = css.slice(a, css.indexOf("\n", last));
ok(a > 0 && last > a && tp.includes(".tp-map") && tp.includes('html[data-mode="simple"] .tp-few'), "the tp: CSS block is there, Simple-mode rules too");
const BANS: [string, RegExp][] = [
  ["regex lookbehind", /\(\?<[=!]/],
  ["Array.at", /\.at\(/],
  ["structuredClone", /structuredClone/],
  [":has()", /:has\(/],
  ["color-mix", /color-mix\(/],
  ["Object.hasOwn", /Object\.hasOwn\(/],
  ["findLast", /\.findLast(Index)?\(/],
];
for (const [name, re] of BANS) {
  for (const f of files) ok(!re.test(read(f)), `${f}: no ${name}`);
  ok(!re.test(tp), `tp: CSS: no ${name}`);
}

/* ---- wiring ---- */
for (const f of files.filter((f) => f.endsWith(".tsx")))
  ok(!/^import (?!type ).*@\/lib\/time-and-place-journeys"/m.test(read(f)), `${f}: the stop lists stay out of the bundle`);
const page = read("src/components/time-and-place.tsx");
ok(page.includes('allViews || i < 2 ? "" : "adv-only "') && page.includes("More views") && page.includes("simple-only"), "Simple mode: two map views and More views");
ok(css.includes('html[data-mode="simple"] .tp-few'), "Simple mode: the folded tabs have their layout");
ok(read("src/components/verse-menu.tsx").includes("&v="), "the verse menu passes the verse to the map");
ok(page.includes('q.delete("v")'), "the map tidies ?v= from the address");
const map = read("src/components/time-and-place-map.tsx");
ok(["sm-sea", "sm-land", "sm-coast", "sm-river", "sm-lake", "tp-map"].every((c) => map.includes(c)), "the map wears the parchment");
ok(read("src/components/time-and-place-journeys.tsx").includes("stops as a list"), "journeys have a text equivalent");
ok(read("LICENSES.md").includes("Journeys on the Bible maps"), "LICENSES.md covers the journeys");

console.log(`bible maps: ${passes} passed, ${fails} failed (${built.length} journeys, ${stops} stops)`);
process.exit(fails ? 1 : 0);
