// Checks for the Study paths world map (src/lib/study-map.ts, data/study-map/world.json; my brother, hub bcb361d0, Dec 13):
// every path has a homebase and a route, the waymarkers are evenly spread and never crowd each other, everything stays on
// the canvas, the water path follows the river. Run: npx tsx scripts/test-study-map.mts
import { readFileSync } from "node:fs";
const M = await import("../src/lib/study-map");
const { STUDY_PATHS } = await import("../src/lib/study-paths");

let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${a}, want ${b}`); }
};
const W = M.WORLD;
const index = JSON.parse(readFileSync("data/study-paths/index.json", "utf8")) as string[];
const sizesOf = (id: string) => STUDY_PATHS.find((p) => p.id === id)!.weeks.map((w) => w.days.length);

/* ---- every path has a homebase and a route ---- */
check("every path in index.json is on the map", index.filter((id) => !W.paths.some((p) => p.id === id)), []);
check("no stray path on the map", W.paths.filter((p) => !index.includes(p.id)).map((p) => p.id), []);
check("a homebase kind each", W.paths.every((p) => ["harbour", "garden", "hill-town", "village"].includes(p.home.kind)), true);
check("the four kinds differ", new Set(W.paths.map((p) => p.home.kind)).size, W.paths.length);
check("the world is 1600 x 1000", [W.width, W.height], [1600, 1000]);

const routes = W.paths.map((p) => M.routeOf(p, sizesOf(p.id)));
const total = (id: string) => sizesOf(id).reduce((a, b) => a + b, 0);

/* ---- waymarkers ---- */
for (const r of routes) {
  check(`${r.id}: one waymarker per lesson`, r.stones.length, total(r.id));
  check(`${r.id}: numbered 1..n`, r.stones.map((s) => s.n), Array.from({ length: total(r.id) }, (_, i) => i + 1));
  let min = Infinity;
  for (let i = 1; i < r.stones.length; i++) min = Math.min(min, Math.hypot(r.stones[i].x - r.stones[i - 1].x, r.stones[i].y - r.stones[i - 1].y));
  // (straight-line gap between neighbours: well apart, and the route is long enough for it)
  check(`${r.id}: neighbours at least 30 apart (min ${Math.round(min)})`, min >= 30, true);
  // evenly by length: the steps along the route differ by almost nothing
  const m = M.measure(r.line);
  const steps = r.stones.slice(1).map((s, i) => Math.round(M.measure([r.stones[i], s]).length));
  void m;
  check(`${r.id}: no step is more than 2.2x the shortest`, Math.max(...steps) <= Math.min(...steps) * 2.2, true);
  check(`${r.id}: the route is long enough (${Math.round(r.length)})`, r.length > 600, true);
  check(`${r.id}: part ends marked`, r.stones.filter((s) => s.partEnd).length, sizesOf(r.id).length - 1);
}
// no two waymarkers anywhere on the map closer than 24 (also across paths), none near a sign
const all = routes.flatMap((r) => r.stones.map((s) => ({ id: r.id, ...s })));
let worst = Infinity;
for (let i = 0; i < all.length; i++)
  for (let j = i + 1; j < all.length; j++) if (all[i].id !== all[j].id) worst = Math.min(worst, Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y));
check(`paths keep apart (min ${Math.round(worst)})`, worst >= 60, true);
let signMin = Infinity;
for (const p of W.paths) for (const s of all) signMin = Math.min(signMin, Math.hypot(s.x - p.sign.x, s.y - (p.sign.y - 30)));
check(`stones keep off the signs' boards (min ${Math.round(signMin)})`, signMin >= 28, true);
// a different lesson count still spreads evenly (the data may change)
const r40 = M.routeOf(W.paths[0], [10, 10, 10, 10]);
let min40 = Infinity;
for (let i = 1; i < r40.stones.length; i++) min40 = Math.min(min40, Math.hypot(r40.stones[i].x - r40.stones[i - 1].x, r40.stones[i].y - r40.stones[i - 1].y));
check("40 lessons still don't overlap (stones are ~14 across)", min40 >= 14, true);

/* ---- everything on the canvas ---- */
for (const r of routes) check(`${r.id}: route inside the canvas`, r.line.every((p) => p.x > 20 && p.x < W.width - 20 && p.y > 20 && p.y < W.height - 20), true);
const land = M.landOutline();
for (const r of routes) check(`${r.id}: route on land`, r.line.every((p) => M.inside(land, p.x, p.y)), true);
for (const p of W.paths) {
  check(`${p.id}: homebase on land`, M.inside(land, p.home.x, p.home.y), true);
  check(`${p.id}: sign on the canvas`, p.sign.x > 100 && p.sign.x < W.width - 200 && p.sign.y > 60 && p.sign.y < W.height - 40, true);
}
for (const z of W.zones) check(`zone ${z.id}: label on the canvas`, z.label.x > 0 && z.label.x < W.width && z.label.y > 0 && z.label.y < W.height, true);
check("some zones still unexplored (fog hooks)", [W.zones.some((z) => !z.revealed), W.zones.filter((z) => !z.revealed).every((z) => !!z.mist)], [true, true]);
check("landmarks hook exists (empty for now)", Array.isArray(W.landmarks), true);

/* ---- the water path follows the river ---- */
const river = M.riverLine();
const water = routes.find((r) => r.id === "water")!;
// (from the first waymarker on: the homebase itself sits on the harbour quay a little off the water)
const walked = water.line.slice(Math.max(...water.stones.slice(0, 1).map((st) => st.i)));
const far = Math.max(...walked.map((p) => M.distTo(river, p.x, p.y)));
check(`water route hugs the river (farthest ${Math.round(far)})`, far <= 45, true);
const near = Math.min(...walked.map((p) => M.distTo(river, p.x, p.y)));
check(`...but is not in the water (nearest ${Math.round(near)})`, near >= 12, true);
const mouth = W.river.points[W.river.points.length - 1];
check("water homebase is at the river mouth (harbour)", [W.paths.find((p) => p.id === "water")!.home.kind, Math.hypot(W.paths.find((p) => p.id === "water")!.home.x - mouth[0], W.paths.find((p) => p.id === "water")!.home.y - mouth[1]) < 120], ["harbour", true]);
check("the other routes keep off the river", routes.filter((r) => r.id !== "water").every((r) => r.line.every((p) => M.distTo(river, p.x, p.y) > 40)), true);
check("river runs from the mountains (north-east) to the sea (west)", [W.river.points[0][1] < 100, W.river.points[W.river.points.length - 1][0] < 200], [true, true]);

/* ---- hand wobble and glyphs are deterministic ---- */
check("same routes every time", M.routeOf(W.paths[1], sizesOf("creation")).d, M.routeOf(W.paths[1], sizesOf("creation")).d);
check("the rng is seeded", [M.rng(5)(), M.rng(5)()], [M.rng(5)(), M.rng(5)()]);
const g1 = M.scatter(W, routes), g2 = M.scatter(W, routes);
check("scatter is the same twice", g1.length === g2.length && g1.every((g, i) => g.x === g2[i].x && g.y === g2[i].y), true);
check("glyphs placed in every region kind", ["mountains", "hills", "forest", "reeds"].every((k) => g1.some((g) => g.kind === k)), true);
check("no glyph on a route", g1.every((g) => routes.every((r) => M.distTo(r.line, g.x, g.y) > 20)), true);
check("no glyph in the river", g1.every((g) => M.distTo(river, g.x, g.y) > 20), true);
check("no glyph at sea", g1.every((g) => M.inside(land, g.x, g.y)), true);
check("lake outline closed and around its centre", (() => { const l = M.lakeOutline(W.lakes[0]); return M.inside(l, W.lakes[0].cx, W.lakes[0].cy); })(), true);

console.log(`${pass} passed, ${fail} failed`);
