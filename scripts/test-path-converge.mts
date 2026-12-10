// Checks for the Study paths map where every path meets in the centre (src/lib/path-converge.ts, hub 1f114941): 1 to 8
// paths, each trail with its days and cairns in order from its card to the light, the cards inside the drawing and not
// overlapping, the same map every time. Run: npx tsx scripts/test-path-converge.mts
const C = await import("../src/lib/path-converge");
const { STUDY_PATHS } = await import("../src/lib/study-paths");

let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a === b) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${a}, want ${b}`); }
};
const four = [5, 5, 5, 5];
const overlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const dist = (p: { x: number; y: number }, q: { x: number; y: number }) => Math.hypot(p.x - q.x, p.y - q.y);

for (const [name, fn] of [["radial", C.convergeRadial], ["down", C.convergeDown]] as const) {
  for (let n = 1; n <= 8; n++) {
    const m = fn(Array.from({ length: n }, () => four));
    const tag = `${name} ${n}`;
    check(`${tag}: a trail each`, m.trails.length, n);
    check(`${tag}: deterministic`, JSON.stringify(fn(Array.from({ length: n }, () => four))) === JSON.stringify(m), true);
    check(`${tag}: 20 stones and 4 cairns each`, m.trails.every((t) => t.stones.length === 20 && t.cairns.length === 4), true);
    check(`${tag}: days in order from the card toward the light`, m.trails.every((t) => t.stones.every((s, k) => s.n === k + 1) && dist(t.stones[0], m.centre) > dist(t.stones[19], m.centre)), true);
    check(`${tag}: every stone inside the drawing`, m.trails.every((t) => [...t.stones, ...t.cairns].every((p) => p.x > 4 && p.x < m.width - 4 && p.y > 4 && p.y < m.height - 4)), true);
    check(`${tag}: cards inside the drawing`, m.trails.every((t) => t.card.x >= 0 && t.card.y >= 0 && t.card.x + t.card.w <= m.width && t.card.y + t.card.h <= m.height), true);
    check(`${tag}: no two cards overlap`, m.trails.every((t, i) => m.trails.every((u, j) => j <= i || !overlap(t.card, u.card))), true);
    check(`${tag}: no stone under its own card`, m.trails.every((t) => t.stones.every((s) => !(s.x > t.card.x && s.x < t.card.x + t.card.w && s.y > t.card.y && s.y < t.card.y + t.card.h))), true);
    check(`${tag}: each trail ends at the light (its last cairn)`, m.trails.every((t) => dist(t.cairns[3], m.centre) < 70), true);
    check(`${tag}: stones far enough apart to see (5+)`, m.trails.every((t) => t.stones.every((s, k) => !k || dist(s, t.stones[k - 1]) >= 5)), true);
  }
}
// evenly spaced round the light
const r3 = C.convergeRadial([four, four, four]);
check("radial 3: angles 120 degrees apart", [0, 1, 2].map((i) => Math.round((C.angleOf(i, 3) * 180) / Math.PI)), [-90, 30, 150]);
check("radial 2: side by side, left first", [0, 1].map((i) => Math.round((C.angleOf(i, 2) * 180) / Math.PI)), [-180, 0]);
check("radial 4: top left, top right, bottom right, bottom left (reading order, then clockwise)", [0, 1, 2, 3].map((i) => Math.round((C.angleOf(i, 4) * 180) / Math.PI)), [-135, -45, 45, 135]);
const r4 = C.convergeRadial([four, four, four, four]);
check("radial 4: the first card is top left, the second top right", [r4.trails[0].card.x < r4.trails[1].card.x, r4.trails[0].card.y === r4.trails[1].card.y, r4.trails[0].card.y < r4.trails[3].card.y], [true, true, true]);
const r2 = C.convergeRadial([four, four]);
check("radial 2: the first card on the left", r2.trails[0].card.x < r2.trails[1].card.x, true);
check("radial 3: the first card above the light", r3.trails[0].card.y + r3.trails[0].card.h < r3.centre.y, true);
const d3 = C.convergeDown([four, four, four]);
check("down 3: cards stacked top to bottom", d3.trails.every((t, i) => !i || t.card.y > d3.trails[i - 1].card.y + d3.trails[i - 1].card.h), true);
check("down 3: each trail's stones stay out from under every card", d3.trails.every((t) => t.stones.every((s) => d3.trails.every((u) => !(s.x + 5 > u.card.x && s.x - 5 < u.card.x + u.card.w && s.y + 5 > u.card.y && s.y - 5 < u.card.y + u.card.h)))), true);
check("down 3: the light below every card", d3.trails.every((t) => t.card.y + t.card.h < d3.centre.y), true);
// the real paths
const real = C.convergeRadial(STUDY_PATHS.map((p) => p.weeks.map((w) => w.days.length)));
check("real paths: a trail each, a stone a day", real.trails.map((t) => t.stones.length), STUDY_PATHS.map((p) => p.weeks.reduce((a, w) => a + w.days.length, 0)));

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
