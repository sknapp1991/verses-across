// Checks for the Study paths' real map (src/lib/study-geo.ts, public/study-map/*.json; my brother, hub 4b59c69a, Dec 23;
// it replaced the Dec 13 inked fantasy world): every place has real coordinates inside its region and on the map, every
// pin points at a real place with a reason, every reading of every path (and of Hard days) has a place and a region, the
// suras split between Mecca and Medina, the geometry files are there and small, and the map's code keeps to Safari 15.6.
// Run: npx tsx scripts/test-study-map.mts
import { existsSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
const G = await import("../src/lib/study-geo");
const { resolvedPaths, resolvedCalmPath, HARD_DAYS } = await import("../src/lib/study-paths");

let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) pass++;
  else {
    fail++;
    console.log(`FAIL ${name}: got ${a}, want ${b}`);
  }
};
const inBox = (lon: number, lat: number, [w, s, e, n]: number[]) => lon >= w && lon <= e && lat >= s && lat <= n;

/* ---- places and regions ---- */
check("place ids are unique", new Set(G.PLACES.map((p) => p.id)).size, G.PLACES.length);
check("region ids are unique", new Set(G.REGIONS.map((r) => r.id)).size, G.REGIONS.length);
for (const r of G.REGIONS) {
  const [w, s, e, n] = r.bbox;
  check(`${r.id}: a real box`, w < e && s < n && w >= -180 && e <= 180 && s >= -90 && n <= 90, true);
  check(`${r.id}: on the map`, inBox(w, s, [G.GEO.west, G.GEO.south, G.GEO.east, G.GEO.north]) && inBox(e, n, [G.GEO.west, G.GEO.south, G.GEO.east, G.GEO.north]), true);
  check(`${r.id}: has a place`, G.PLACES.some((p) => p.region === r.id), true);
}
for (const p of G.PLACES) {
  const r = G.REGION_BY_ID[p.region];
  check(`${p.id}: its region exists`, !!r, true);
  check(`${p.id}: valid coordinates`, Number.isFinite(p.lon) && Number.isFinite(p.lat) && Math.abs(p.lon) <= 180 && Math.abs(p.lat) <= 90, true);
  if (r) check(`${p.id}: inside ${r.id}`, inBox(p.lon, p.lat, r.bbox), true);
  const [x, y] = G.project(p.lon, p.lat);
  check(`${p.id}: on the map`, x > 0 && x < G.GEO_W && y > 0 && y < G.GEO_H, true);
  // the finer coastline is there for every region the lesson maps zoom into (Balkh is a rough centre, on the world level)
  if (!p.area) check(`${p.id}: inside a detail box`, G.DETAIL_BOXES.some((b) => inBox(p.lon, p.lat, b)), true);
}

/* ---- known coordinates (a planted check: these are well known; within ~0.05°) ---- */
const near = (id: string, lon: number, lat: number) => {
  const p = G.PLACE_BY_ID[id];
  check(`${id} where it is`, !!p && Math.abs(p.lon - lon) < 0.05 && Math.abs(p.lat - lat) < 0.05, true);
};
near("jerusalem", 35.23, 31.78);
near("mecca", 39.83, 21.42);
near("bodh-gaya", 84.99, 24.7);
near("amritsar", 74.88, 31.62);
near("qufu", 116.99, 35.6);
near("nara", 135.8, 34.69);
near("reykholt", -21.29, 64.66);
near("babylon", 44.42, 32.54);

/* ---- the projection ---- */
const [x0, y0] = G.project(G.GEO.west, G.GEO.north);
check("north-west corner is 0,0", [Math.round(x0), Math.round(y0)], [0, 0]);
check("east is right of west, north above south", G.project(10, 0)[0] > G.project(0, 0)[0] && G.project(0, 40)[1] < G.project(0, 20)[1], true);
// Mercator: a degree of latitude near 64°N is about 2.3x one at the equator (shapes stay true)
const dy = (lat: number) => G.project(0, lat)[1] - G.project(0, lat + 1)[1];
check("Mercator stretch at 64N", Math.abs(dy(64) / dy(0) - 1 / Math.cos((64.5 * Math.PI) / 180)) < 0.05, true);

/* ---- pins ---- */
for (const pn of G.allPins()) {
  check(`pin ${pn.place}: a real place`, !!G.PLACE_BY_ID[pn.place], true);
  check(`pin ${pn.place}: says why`, pn.why.length > 20 && /[.)]$/.test(pn.why), true);
  check(`pin ${pn.place}: sureness 0-2`, [0, 1, 2].includes(pn.sure), true);
}
check("sura 1 is Meccan", G.pinOf("quran", "quran", 1)?.place, "mecca");
check("sura 2 is Medinan", G.pinOf("quran", "quran", 2)?.place, "medina");
check("sura 96 is Meccan", G.pinOf("quran", "quran", 96)?.place, "mecca");
check("sura 110 is Medinan", G.pinOf("quran", "quran", 110)?.place, "medina");
check("Revelation on Patmos", G.pinOf("bible", "rev")?.place, "patmos");
check("Mark in Galilee", G.pinOf("bible", "mrk")?.place, "capernaum");
check("a Bible psalm at Jerusalem", G.pinOf("bible", "psa")?.place, "jerusalem");
check("unknown work falls back to its tradition", G.pinOf("no-such-work", "x", 1, "Sikhism")?.place, "nankana");
check("an unlisted NT book: the generic New Testament line", G.pinOf("bible", "rom")?.why.startsWith("A book of the New Testament"), true);
check("a deuterocanonical book: the Second Temple line", G.pinOf("bible", "tob")?.why.startsWith("A Jewish book"), true);
check("John at Ephesus, by tradition", [G.pinOf("bible", "jhn")?.place, G.pinOf("bible", "jhn")?.sure], ["ephesus", 1]);
check("Zhuangzi does not get Laozi's line", /Laozi/.test(G.pinOf("zhuangzi", "x", 1, "Taoism & Chinese Folk Religion")?.why ?? ""), false);
check("unknown work and tradition: no pin", G.pinOf("no-such-work", "x", 1, "Nowhere"), null);

/* ---- every path step has a place and a region ---- */
const paths = resolvedPaths();
const index = JSON.parse(readFileSync("data/study-paths/index.json", "utf8")) as string[];
check("all paths in index.json resolve", paths.map((p) => p.id).sort(), index.slice().sort());
for (const p of paths) {
  let n = 0;
  for (const w of p.weeks)
    for (const d of w.days) {
      n++;
      for (const r of d.readings) {
        const x = G.placeReading(r);
        check(`${p.id} lesson ${n} ${r.label}: placed`, !!x && !!x.region, true);
      }
      check(`${p.id} lesson ${n}: at least one place`, G.lessonPlaces(d.readings).length >= 1, true);
    }
  const { stops, lessonStop } = G.pathStops(p);
  check(`${p.id}: a stop per lesson`, lessonStop.length === n && lessonStop.every((s) => !!s), true);
  check(`${p.id}: stops cover every lesson`, Array.from(new Set(stops.flatMap((s) => s.lessons))).sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i + 1));
  check(`${p.id}: visits more than one region`, new Set(stops.map((s) => s.place.region)).size > 1, true);
}
for (const s of resolvedCalmPath(HARD_DAYS).sections)
  for (const e of s.entries) for (const r of e.readings) check(`hard-days ${s.id} ${r.label}: placed`, !!G.placeReading(r), true);

/* ---- fitting a view ---- */
const pts = ["jerusalem", "babylon"].map((id) => G.PLACE_BY_ID[id]);
const b = G.fitPlaces(pts, 2, 70);
check("fit: aspect", Math.abs(b.w / b.h - 2) < 1e-9, true);
check("fit: holds the places", pts.every((p) => { const [x, y] = G.project(p.lon, p.lat); return x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h; }), true);
const wide = G.insideMap(G.fitPlaces([G.PLACE_BY_ID.qumarkaj, G.PLACE_BY_ID.nara], 2, 70));
check("insideMap: inside", wide.x >= 0 && wide.y >= 0 && wide.x + wide.w <= G.GEO_W + 1e-6 && wide.y + wide.h <= G.GEO_H + 1e-6, true);

/* ---- the geometry files ---- */
for (const [f, maxGz] of [["world.json", 40], ["detail.json", 60]] as const) {
  const path = `public/study-map/${f}`;
  check(`${f} exists`, existsSync(path), true);
  if (!existsSync(path)) continue;
  const txt = readFileSync(path, "utf8");
  const g = JSON.parse(txt) as { land: string; coast: string; lakes: string; rivers: string; boxes?: unknown[] };
  check(`${f}: has land, coast, lakes, rivers`, [g.land, g.coast, g.lakes, g.rivers].every((s) => typeof s === "string" && s.length > 100), true);
  check(`${f}: path data only`, /^[MLlz0-9 .-]+$/i.test(g.land + g.coast), true);
  const gz = gzipSync(txt).length / 1024;
  check(`${f}: under ${maxGz} KB gzipped (${gz.toFixed(0)})`, gz < maxGz, true);
  void statSync;
}
const det = JSON.parse(readFileSync("public/study-map/detail.json", "utf8")) as { boxes: unknown[] };
check("detail.json: one box per DETAIL_BOXES", det.boxes.length, G.DETAIL_BOXES.length);

/* ---- the landing's one button: Start, Continue or Look back ---- */
const { EMPTY, dayCount, progressOf, pathButton, withDayDone } = await import("../src/lib/study-path-progress");
const one = paths[0];
const press = (st: typeof EMPTY) => {
  const t = progressOf(one, st);
  return pathButton(t, t.current);
};
check("a path not begun", press(EMPTY), { state: "new", action: "Start lesson 1" });
let saved = withDayDone({ paths: {} }, one.id, 0, 0, true);
check("after lesson 1", press(saved.paths[one.id]), { state: "going", action: "Continue: lesson 2" });
for (let w = 0; w < one.weeks.length; w++) for (let d = 0; d < one.weeks[w].days.length; d++) saved = withDayDone(saved, one.id, w, d, true);
check("all lessons done", [Object.keys(saved.paths[one.id].done).length, press(saved.paths[one.id])], [dayCount(one), { state: "finished", action: "Look back" }]);

/* ---- old Safari (15.6): none of the newer things in the map's code ---- */
for (const f of ["src/lib/study-geo.ts", "src/components/study-geo-base.tsx", "src/components/study-world-map.tsx", "src/components/study-paths-landing.tsx", "src/components/study-lesson-map.tsx"]) {
  const src = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  check(`${f}: no lookbehind`, /\(\?<[=!]/.test(src), false);
  check(`${f}: no .at(`, /\.at\(/.test(src), false);
  check(`${f}: no structuredClone`, /structuredClone/.test(src), false);
  check(`${f}: no findLast / toSorted / replaceAll`, /\.(findLast|findLastIndex|toSorted|toReversed|replaceAll)\(/.test(src), false);
  check(`${f}: no :has(`, /:has\(/.test(src), false);
}
const css = readFileSync("src/app/globals.css", "utf8");
const block = css.slice(css.indexOf("/* The real map (hub 4b59c69a"), css.indexOf("/* sw:end */"));
check("map CSS: no :has(", /:has\(/.test(block), false);

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
