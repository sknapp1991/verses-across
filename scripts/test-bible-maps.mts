/**
 * Checks for the Bible maps (Time and place), my brother's refresh (hub 8d67bf83).
 * Run: npx tsx scripts/test-bible-maps.mts
 *  - every place and journey stop lies on the map; journeys.json matches its source list
 *  - every journey verse exists in data/texts (KJV), every stop says what happens, and unsure pins say why
 *  - no APIs or CSS that Safari 15.6 lacks in the map's files
 *  - Simple mode folds the extra views with the pre-paint classes; the parchment and the deep links are wired
 *  - Study lab v3 (docs/study-lab-design-v3.md 5.4): the shared tool page, Start here, the top switch and search, the
 *    rail of views, every view on the map stage, pins and panel rows lighting each other, and every link into the page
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
// (through the line that ends the block)
const last = css.indexOf("/* tp: end */", a);
const tp = css.slice(a, last);
ok(a > 0 && last > a && tp.includes(".tp-map") && tp.includes(".tp-lit"), "the tp: CSS block is there, the lit pin too");
ok(/prefers-reduced-motion: reduce\) \{ \.tp-lit \{ animation: none/.test(tp), "the lit pin is still with reduced motion");
const BANS: [string, RegExp][] = [
  ["regex lookbehind", /\(\?<[=!]/],
  ["Array.at", /\.at\(/],
  ["structuredClone", /structuredClone/],
  [":has()", /:has\(/],
  ["color-mix", /color-mix\(/],
  ["Object.hasOwn", /Object\.hasOwn\(/],
  ["findLast", /\.findLast(Index)?\(/],
];
BANS.push(["Tailwind colour opacity (compiles to color-mix)", /\b(?:bg|text|border|fill|stroke|ring|from|to|via|shadow|outline|divide|accent)-[a-z]+(?:-[a-z]+)*\/\d+\b/]);
for (const [name, re] of BANS) {
  for (const f of files) ok(!re.test(read(f)), `${f}: no ${name}`);
  ok(!re.test(tp), `tp: CSS: no ${name}`);
}

/* ---- wiring ---- */
for (const f of files.filter((f) => f.endsWith(".tsx")))
  ok(!/^import (?!type ).*@\/lib\/time-and-place-journeys"/m.test(read(f)), `${f}: the stop lists stay out of the bundle`);
const page = read("src/components/time-and-place.tsx");
ok(page.includes('allViews || i < 2 ? "" : "adv-only "') && page.includes("More views") && page.includes("simple-only"), "Simple mode: two map views and More views");
ok(!css.includes(".tp-few"), "the old tab grid's rules are gone with it");
ok(read("src/components/verse-menu.tsx").includes("&v="), "the verse menu passes the verse to the map");
ok(page.includes('q.delete("v")'), "the map tidies ?v= from the address");
const map = read("src/components/time-and-place-map.tsx");
ok(["sm-sea", "sm-land", "sm-coast", "sm-river", "sm-lake", "tp-map"].every((c) => map.includes(c)), "the map wears the parchment");
ok(read("src/components/time-and-place-journeys.tsx").includes("stops as a list"), "journeys have a text equivalent");
ok(read("LICENSES.md").includes("Journeys on the Bible maps"), "LICENSES.md covers the journeys");

/* ---- Study lab v3 (docs/study-lab-design-v3.md 5.4) ---- */
ok(/<ToolShell[\s\S]*?painting="\/time-and-place"[\s\S]*?compact/.test(page) && page.includes('title="Where and when"'), "v3: the shared tool page, a short hero with the map painting");
ok(["Paul's 2nd journey", "Places in a chapter", "A timeline"].every((l) => page.includes(`label: "${l}"`)), "v3: Start here has the three steps");
ok(/id: "paul2", play: true/.test(page) && /setBook\("act"\);\s*setChapter\(27\)/.test(page) && page.includes('selectTab("time"'), "v3: the steps open Paul's 2nd journey playing, Acts 27, the timeline");
ok(page.includes(`focusSoon('#tp-panel-title[data-view="journeys"]')`) && page.includes(`focusSoon('#tp-panel-title[data-view="chapter"]')`) && page.includes('focusSoon("#tp-time-title", true)'), "v3: each step moves the focus to what it opened");
const journeysSrc = read("src/components/time-and-place-journeys.tsx");
ok(journeysSrc.includes('view="journeys"') && page.includes('view="chapter"') && read("src/components/time-and-place.tsx").includes('id="tp-time-title"'), "v3: the focus targets exist");
ok(journeysSrc.includes("useState(!!start?.play)"), "v3: a journey asked to play starts playing");
ok(/\["places", "Places"\],\s*\["time", "When written"\],\s*\["lives", "When they lived"\]/.test(page), "v3: the top switch: Places | When written | When they lived");
ok(page.indexOf("<Search") > 0 && page.indexOf("<Search") < page.indexOf('role="tabpanel"'), "v3: Find a place sits beside the switch, above every tab");
ok(/MODE_LIST[\s\S]*"chapter", "By chapter"[\s\S]*"journeys", "Journeys"[\s\S]*"eras", "Eras"[\s\S]*"heat", "Heat map"[\s\S]*"far", "How far"[\s\S]*"beyond", "Beyond the Bible"[\s\S]*"globe", "Globe"/.test(page), "v3: all seven map views are in the rail");
ok(page.includes("xl:flex-col") && page.includes("overflow-x-auto") && page.includes("xl:grid-cols-[10.5rem_minmax(0,1fr)]"), "v3: a rail on a computer, a chip row on a phone");
const stage = read("src/components/time-and-place-stage.tsx");
ok(stage.includes("lg:grid-cols-[minmax(0,1fr)_20rem]") && stage.includes("xl:grid-cols-[minmax(0,1fr)_22rem]") && stage.includes("lg:sticky"), "v3: the stage: the map in the middle, a sticky panel beside it");
ok(stage.includes('maxWidth: "96vh"'), "v3: the map is at most ~72% of the screen's height");
ok(/className="contents lg:sticky/.test(stage) && stage.includes("order-1") && stage.includes("order-2") && stage.includes("order-3"), "v3: on a phone the controls sit above the map, the details below");
const VIEWS: [string, string][] = [
  ["src/components/time-and-place.tsx", "By chapter"],
  ["src/components/time-and-place-journeys.tsx", "Journeys"],
  ["src/components/time-and-place-eras.tsx", "Eras"],
  ["src/components/time-and-place-heat.tsx", "Heat map"],
  ["src/components/time-and-place-distance.tsx", "How far"],
  ["src/components/time-and-place-beyond.tsx", "Beyond the Bible"],
  ["src/components/time-and-place-globe.tsx", "Globe"],
];
for (const [f, name] of VIEWS) {
  const src = read(f);
  ok(src.includes("<MapStage") && src.includes("<PanelTitle"), `v3: ${name} is on the map stage with a panel title`);
  ok(!/rounded-2xl border[^"]*bg-panel p-4/.test(src), `v3: ${name} draws no bordered box (the panel is the only surface)`);
}
for (const [f, name] of VIEWS.filter(([, n]) => n !== "How far" && n !== "Globe")) {
  const src = read(f);
  ok(/lit=\{overRow\}/.test(src) && /onPoint=\{setOverPin\}/.test(src) && src.includes("useRevealRow(overPin)") && src.includes("onMouseEnter"), `v3: ${name}: a row pointed at lights its pin, a pin lights its row`);
}
ok(/lit\?: string \| null;/.test(map) && /onPoint\?: \(id: string \| null\) => void;/.test(map) && map.includes("onMouseEnter={onPoint ?") && map.includes('className="tp-lit'), "v3: MapView lights a pin from outside and reports the pin pointed at (both optional)");
ok(map.includes("<circle r={22 * u} fill=\"transparent\" />"), "v3: pins keep their 44px hit circle");
ok(map.includes('aria-label="Zoom in"') && map.includes('aria-label="Zoom out"') && map.includes("Fit"), "v3: zoom controls on the map");
ok(/named in \{chapter\}:\{vs\.join\(", "\)\}/.test(page), 'v3: the panel lists each place with "named in 27:7"');
ok(page.includes("Journeys through this chapter") && page.includes("Play {j.title}"), "v3: a play-journey control where a journey passes");
ok(/const r = \(n: number\) => Math\.round\(n \* 100\) \/ 100;/.test(map), "hydration: the server-drawn wide box is rounded");
// every credit, era and marker stays
for (const t of ["OpenBible.info Bible Geocoding Data", "CC BY 4.0", "OpenStreetMap contributors", "Natural Earth", "ETOPO1", "Bible text: King James Version"])
  ok(page.includes(t), `v3: the credit "${t}" stays`);
ok(read("src/components/time-and-place-eras.tsx").includes("(approximate reach)") && map.includes("(approximate)"), 'v3: "approximate" stays on the eras');
ok(journeysSrc.includes("MARK_LABEL[stop.mark]") && journeysSrc.includes("MARK_LABEL[s.mark]"), "v3: traditional / debated / approximate stops stay marked");

/* ---- Fable's review of v3 (must-fixes and nice-to-haves) ---- */
ok(/const PHONE_ROWS = 6;/.test(page) && page.includes('folded ? "hidden lg:block" : undefined') && /aria-expanded=\{rowsOpen\}/.test(page) && page.includes("Show all ${inChapter.length}") && page.includes("lg:hidden"), "review 1: a phone shows 6 places and Show all (aria-expanded), a computer every row");
ok(page.includes('flex flex-wrap gap-1.5 lg:block') && page.includes('hidden text-xs text-faint lg:block">\n                        named in'), "review 1: phone rows are compact chips; the verses show from 1024px");
ok(page.includes("if (id === tab && !(then && placeFromHash()))") && page.includes('window.dispatchEvent(new Event("hashchange"))'), "review 2: a Start step closes an open place page on the same tab");
ok(page.includes('document.getElementById("tp-stage")') && page.includes("el.focus({ preventScroll: true })") && stage.includes("scroll-mt-28"), "review 3: a step scrolls the map stage (clear of the bar) and focuses the title without scrolling");
ok(stage.includes("lg:top-24") && !stage.includes("lg:top-20") && page.includes("xl:top-24") && page.includes("sticky top-24 z-10"), "review a: sticky parts clear the lab bar; the timeline's years stick");
ok(page.includes('<p className="hidden text-xs text-muted lg:block">'), "review b: the pointing hint only where there is a pointer layout");
ok(read("src/components/time-and-place-search.tsx").includes('"fixed z-20"') && read("src/components/time-and-place-distance.tsx").includes("        float"), "review c: How far's lists float over the map");
ok(/const PHONE_CHIPS = 12;/.test(read("src/components/time-and-place-eras.tsx")) && read("src/components/time-and-place-eras.tsx").includes("aria-expanded={chipsOpen}"), "review e: Eras' places are capped on a phone too");
ok(page.indexOf("More views") > page.indexOf('role="tablist" aria-label="Map view"') && /<\/div>\n\s*\{\/\* \(outside the tablist/.test(page), "review f: More views sits outside the tablist");
ok(/<section aria-label=\{label\} className="order-3/.test(stage) && !/<section[^>]*contents/.test(stage), "review g: the panel's region is a real box on a phone");
ok(page.includes("open={() => openPage(sel.id)}"), "review h: the chapter card opens the place page as pushed, so Back closes it");
ok(page.includes('inline-flex min-h-11 min-w-8 items-center justify-center text-accent') && read("src/components/time-and-place-beyond.tsx").includes('className="inline-flex min-h-11 items-center text-accent hover:underline">'), "review i: the chapter numbers and Beyond's Read links are 44px tall");
ok(page.includes('aria-controls="tp-credits"') && page.includes('id="tp-credits" className={`space-y-1 ${open ? "" : "hidden lg:block"}`}') && page.includes("Places adapted from") && page.includes("Some locations © OpenStreetMap contributors. Maps: Natural Earth."), "review 1: on a phone the credits keep a one-line attribution and fold the rest");
ok(/const MAP_SIZE = \{ w: Math\.round\(MAP_SIZE_RAW\.w \* 100\) \/ 100/.test(map), "review j: the map's size is rounded for the server render");

/* ---- every link into the page still opens what it names ---- */
const linkFiles: string[] = [];
const walk = (d: string) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = `${d}/${e.name}`;
    if (e.isDirectory()) walk(p);
    else if (/\.(tsx?|mts)$/.test(e.name) && !/time-and-place/.test(e.name)) linkFiles.push(p);
  }
};
walk("src");
const links = new Set<string>();
for (const f of linkFiles) for (const m of read(f).matchAll(/\/time-and-place([?#][^"`'\s)]*)/g)) links.add(m[1]);
const PARAMS = new Set(["ch", "v", "journey"]);
for (const l of links) {
  const [q, h] = l.charAt(0) === "#" ? ["", l.slice(1)] : [l.slice(1).split("#")[0], l.split("#")[1] ?? ""];
  const names = q ? q.split("&").map((x) => x.split("=")[0]) : [];
  ok(names.every((n) => PARAMS.has(n)) && (!h || h.indexOf("place=") === 0), `deep link /time-and-place${l}: every part is read by the page`);
}
ok(links.size >= 3, `deep links found in the source (${links.size})`);
ok(/get\("ch"\)/.test(page) && /get\("v"\)/.test(page) && /get\("journey"\)/.test(page) && page.includes("placeFromHash()"), "the page reads ?ch=, ?v=, ?journey= and #place=");
ok(page.includes('s?.tab === "lives"') && read("src/components/characters-view.tsx").includes('"va-time-place:v1"'), 'the "When they lived" link from a character page still opens that tab');

console.log(`bible maps: ${passes} passed, ${fails} failed (${built.length} journeys, ${stops} stops)`);
process.exit(fails ? 1 : 0);
