// Checks for Study paths v3's trail map (src/lib/trail-map.ts, hub 67f64799): the same trail every time, one stone a
// day and a cairn a week, in reading order, inside the drawing, week names clear of the trail, and the lit / today /
// lamp states. Run: npx tsx scripts/test-trail-map.mts
const T = await import("../src/lib/trail-map");
const { STUDY_PATHS } = await import("../src/lib/study-paths");

let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${a}, want ${b}`); }
};

const sizes = [5, 5, 5, 5];
const titles = ["In the beginning", "Before anything was", "Many tellings", "Questions about beginnings"];

/* ---- the desktop's column ---- */
const v = T.verticalTrail(sizes, titles);
check("vertical: 20 stones, 4 waymarks, 4 labels", [v.stones.length, v.waymarks.length, v.labels.length], [20, 4, 4]);
check("vertical: deterministic", JSON.stringify(T.verticalTrail(sizes, titles)) === JSON.stringify(v), true);
check("vertical: days numbered 1..20 with week and day", v.stones.map((s) => `${s.n}:${s.w}-${s.d}`).join(","), Array.from({ length: 20 }, (_, i) => `${i + 1}:${Math.floor(i / 5)}-${i % 5}`).join(","));
check("vertical: stones go down the page", v.stones.every((s, i) => i === 0 || s.y > v.stones[i - 1].y), true);
check("vertical: each cairn after its week's last stone, before the next week", v.waymarks.every((m) => {
  const last = v.stones.filter((s) => s.w === m.w).pop()!;
  const nextFirst = v.stones.find((s) => s.w === m.w + 1);
  return m.y > last.y && (!nextFirst || m.y < nextFirst.y);
}), true);
check("vertical: inside the drawing (stone radius kept clear)", [...v.stones, ...v.waymarks].every((p) => p.x >= 20 && p.x <= v.width - 20 && p.y >= 20 && p.y <= v.height - 20), true);
check("vertical: stones far enough apart to tap (40+ units)", v.stones.every((s, i) => i === 0 || Math.hypot(s.x - v.stones[i - 1].x, s.y - v.stones[i - 1].y) >= 40), true);
check("vertical: every stone a smooth pebble (radii 14-17 by 10.5-12.5, turned at most 12 degrees)", v.stones.every((s) => s.rx >= 14 && s.rx <= 17 && s.ry >= 10.5 && s.ry <= 12.5 && Math.abs(s.rot) <= 12), true);
// (hub 1f114941: "raggedy and janky") footfalls evenly spaced along the trail, alternating sides, and no corners
for (const [name, g, step] of [["vertical", v, 13], ["horizontal", T.horizontalTrail(sizes), 12]] as const) {
  const f = g.footfalls;
  const gaps = f.slice(1).map((p, i) => Math.hypot(p.x - f[i].x, p.y - f[i].y));
  check(`${name}: footfalls all along (${f.length})`, f.length > (name === "vertical" ? 90 : 60), true);
  check(`${name}: footfalls evenly spaced`, gaps.every((d) => d > step * 0.85 && d < step * 1.3), true);
  check(`${name}: no corners (direction turns under 12 degrees between footfalls)`, f.slice(1).every((p, i) => Math.abs(p.a - f[i].a) < 12), true);
  check(`${name}: stones sit on the trail line (between neighbouring footfalls)`, g.stones.every((s) => f.some((p) => Math.hypot(p.x - s.x, p.y - s.y) < step)), true);
}
check("vertical: the trail is one smooth line", /^M[\d. -]+(C[\d. -]+)+$/.test(v.trail), true);
check("vertical: labels on the far side, anchored to the edge", v.labels.every((l) => (l.anchor === "start" ? l.x === 8 : l.x === v.width - 8)), true);
check("vertical: label lines", v.labels.map((l) => l.lines), [["Part 1", "In the beginning"], ["Part 2", "Before anything was"], ["Part 3", "Many tellings"], ["Part 4", "Questions about", "beginnings"]]);

/* ---- the phone's strip ---- */
const h = T.horizontalTrail(sizes);
check("horizontal: 20 stones, 4 waymarks", [h.stones.length, h.waymarks.length], [20, 4]);
check("horizontal: deterministic", JSON.stringify(T.horizontalTrail(sizes)) === JSON.stringify(h), true);
check("horizontal: left to right, cairns between weeks", [...h.stones.map((s) => ({ x: s.x, k: `s${s.n}` })), ...h.waymarks.map((m) => ({ x: m.x, k: `w${m.w}` }))].sort((a, b) => a.x - b.x).map((p) => p.k).join(","),
  "s1,s2,s3,s4,s5,w0,s6,s7,s8,s9,s10,w1,s11,s12,s13,s14,s15,w2,s16,s17,s18,s19,s20,w3");
check("horizontal: inside the strip, buttons too (22 each way)", [...h.stones, ...h.waymarks].every((p) => p.y >= 22 && p.y <= h.height - 22 && p.x > 22 && p.x < h.width - 22), true);
check("horizontal: a 'Part n' over each part's first stone", h.labels.map((l) => l.lines[0]), ["Part 1", "Part 2", "Part 3", "Part 4"]);

/* ---- every real path draws ---- */
for (const p of STUDY_PATHS) {
  const s = p.weeks.map((w) => w.days.length);
  const g = T.verticalTrail(s, p.weeks.map((w) => w.title));
  check(`${p.id}: a stone a day, a cairn a week`, [g.stones.length, g.waymarks.length], [s.reduce((a, b) => a + b, 0), p.weeks.length]);
  check(`${p.id}: titles fit two lines`, g.labels.every((l) => l.lines.length <= 3 && l.lines.every((x) => x.length <= 20)), true);
}

/* ---- plants on the verge (floraSpots) ---- */
for (const p of STUDY_PATHS) {
  const s = p.weeks.map((w) => w.days.length);
  const g = T.verticalTrail(s, p.weeks.map((w) => w.title));
  const seed = T.seedOf(p.id);
  for (const count of [3, 4, 5, 6]) {
    const f = T.floraSpots(g, count, seed);
    check(`${p.id} flora ${count}: every plant finds room`, f.map((x) => x.i), [...Array(count).keys()]);
    check(`${p.id} flora ${count}: the same every time`, JSON.stringify(T.floraSpots(g, count, seed)), JSON.stringify(f));
    const mid = (x: { x: number; y: number }) => ({ x: x.x, y: x.y - 12 });
    const d = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
    check(`${p.id} flora ${count}: clear of every stone and its button`, f.every((x) => g.stones.every((st) => d(mid(x), st) >= 36)), true);
    check(`${p.id} flora ${count}: clear of every cairn`, f.every((x) => g.waymarks.every((w) => d(mid(x), { x: w.x, y: w.y - 4 }) >= 39)), true);
    check(`${p.id} flora ${count}: clear of each other`, f.every((x, i) => f.every((y, j) => i === j || d(mid(x), mid(y)) >= 38)), true);
    check(`${p.id} flora ${count}: inside the drawing`, f.every((x) => x.x >= 17 && x.x <= g.width - 17 && x.y - 26 >= 2 && x.y <= g.height), true);
    check(
      `${p.id} flora ${count}: off every week's label`,
      f.every((x) => g.labels.every((l) => {
        const b = T.labelBox(l);
        const m = mid(x);
        return Math.hypot(Math.max(b.x0 - m.x, 0, m.x - b.x1), Math.max(b.y0 - m.y, 0, m.y - b.y1)) >= T.FLORA_R;
      })),
      true,
    );
  }
  const strip = T.floraSpots(T.horizontalTrail(s), 6, seed);
  check(`${p.id} flora on the phone strip: inside its height`, strip.every((x) => x.y <= 92 && x.y - 26 >= 2), true);
}
check("flora: none asked, none given", T.floraSpots(T.verticalTrail(sizes), 0, 1), []);
check("seedOf: steady", [T.seedOf("creation") === T.seedOf("creation"), T.seedOf("creation") !== T.seedOf("word")], [true, true]);

/* ---- titles ---- */
check("wrap: short", T.wrapTitle("Many tellings"), ["Many tellings"]);
check("wrap: three lines become two, ending in …", T.wrapTitle("One two three four five six seven eight nine ten eleven"), ["One two three four", "five six seven…"]);

/* ---- states ---- */
const done = new Set([1, 2, 3, 4, 5, 7]);
const st = T.trailState(sizes, (n) => done.has(n), 8, 8);
check("state: lit count", st.lit, 6);
check("state: week 1's cairn lit, week 2's not", st.waymarks.map((w) => w.lit), [true, false, false, false]);
check("state: the next lesson and the lamp on lesson 8", st.stones.filter((s) => s.current || s.here).map((s) => s.n), [8]);
check("state: not all lit", st.allLit, false);
const all = T.trailState(sizes, () => true, null, 20);
check("state: the whole path lit", [all.allLit, all.lit, all.waymarks.every((w) => w.lit)], [true, 20, true]);
check("state: nothing done, no cairns", T.trailState(sizes, () => false, null, 1).waymarks.some((w) => w.lit), false);
check("state: an empty week's cairn never lights", T.trailState([0], () => true, null, null).waymarks[0].lit, false);

/* ---- names ---- */
check("label: done", T.stoneLabel(7, "When the heavens were unnamed", { done: true, current: false, here: false }), "Lesson 7: When the heavens were unnamed, done");
check("label: next lesson, here", T.stoneLabel(8, "Order out of struggle", { done: false, current: true, here: true }), "Lesson 8: Order out of struggle, next lesson, you are here");

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
