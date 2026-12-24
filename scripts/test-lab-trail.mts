// Checks for the Study lab landing's face lift (hub 67f64799): the tools' paintings (src/lib/lab-paintings.ts) and the
// trail's geometry (src/lib/lab-trail.ts), and that the landing keeps what it had.
// Run: npx tsx scripts/test-lab-trail.mts
import { existsSync, readFileSync } from "node:fs";
import { LAB_PAINTINGS, labPainting } from "../src/lib/lab-paintings";
import { GRADUATING_PAINTINGS, graduatingPainting } from "../src/lib/lab-paintings-graduating";
import { sampleSmooth, smoothSegments } from "../src/lib/trail-map";
import { footfallBatches, footfalls, labTrail, rowsOf, trailPoints, type TrailBox, type TrailStop } from "../src/lib/lab-trail";
import { LAB_GROUPS, PUBLIC_LAB_PAGES } from "../src/lib/study-lab";
import { GRADUATING_PAGES } from "../src/lib/private-lab";

let pass = 0, fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) pass++;
  else { fail++; console.log(`FAIL ${name}: got ${g}, want ${w}`); }
};
const root = new URL("..", import.meta.url);
const read = (f: string) => readFileSync(new URL(f, root), "utf8");

/* ---------- paintings ---------- */
for (const t of [...PUBLIC_LAB_PAGES, ...GRADUATING_PAGES]) {
  const p = PUBLIC_LAB_PAGES.some((x) => x.href === t.href) ? labPainting(t.href) : graduatingPainting(t.href);
  check(`${t.href}: has a painting`, !!p, true);
  if (p) check(`${t.href}: its file exists`, existsSync(new URL(`public${p.src}`, root)), true);
}
check("the public list holds only the public tools", Object.keys(LAB_PAINTINGS).sort(), PUBLIC_LAB_PAGES.map((t) => t.href.slice(1)).sort());
check("the graduating list holds only the graduating tools", Object.keys(GRADUATING_PAINTINGS).sort(), GRADUATING_PAGES.map((t) => t.href.slice(1)).sort());
check("a graduating tool has no public painting", GRADUATING_PAGES.every((t) => !labPainting(t.href)), true);
check("graduating paintings: files", Object.keys(GRADUATING_PAINTINGS).every((n) => existsSync(new URL(`public/lab-img/tools/${n}.webp`, root))), true);
check("every painting is a file", Object.keys(LAB_PAINTINGS).every((n) => existsSync(new URL(`public/lab-img/tools/${n}.webp`, root))), true);
check("alt text: short and plain", [...Object.values(LAB_PAINTINGS), ...Object.values(GRADUATING_PAINTINGS)].every((a) => a.length > 20 && a.length < 120 && !/image of|picture of/i.test(a)), true);
check("by the address's last part, a query ignored", labPainting("/echoes?x=1#y")?.src, "/lab-img/tools/echoes.webp");
check("no painting, none", labPainting("/nothing-here"), undefined);
check("not fooled by an object's own names", labPainting("/constructor"), undefined);
const paintings = read("src/lib/lab-paintings.ts");
check("the paintings list names no private address", /lab-2bv|private-lab/.test(paintings.replace(/the private lab's Pending releases/, "")), false);

/* ---------- rows ---------- */
const box = (x: number, y: number): TrailBox => ({ x, y, w: 300, h: 380, ay: 85 });
check("rows: by top, left to right", rowsOf([box(400, 0), box(60, 0), box(60, 420)]).map((r) => [r.y, r.xs]), [[85, [210, 550]], [505, [210]]]);
check("rows: none", rowsOf([]), []);

/* ---------- the wide trail: four groups, cairns left, right, left, right ---------- */
const lanes = { left: 28, right: 1028 };
let y = 0;
const groups: TrailStop[] = LAB_GROUPS.map((g, gi) => {
  const cairn = { x: gi % 2 ? lanes.right : lanes.left, y: y + 25 };
  y += 70;
  const n = g.hrefs.length;
  // 3 columns from x=56, odd groups fill from the right
  const cards = Array.from({ length: n }, (_, i) => box(gi % 2 ? 56 + (2 - i) * 332 : 56 + i * 332, y));
  y += 380 + 64;
  return { cairn, cards };
});
const pts = trailPoints(groups, lanes, 0, y);
check("wide: starts in the first cairn's lane, at the top", pts[0], { x: 28, y: 0 });
check("wide: passes every cairn", groups.every((g) => pts.some((p) => p.x === g.cairn.x && p.y === g.cairn.y)), true);
check("wide: passes every card's middle", groups.every((g) => g.cards.every((c) => pts.some((p) => p.x === c.x + 150 && p.y === c.y + 85))), true);
check("wide: only ever in the lanes or a row or a crossing", pts.every((p) => p.x === 28 || p.x === 1028 || groups.some((g) => g.cards.some((c) => p.y === c.y + 85))), true);
check("wide: goes down the page, never back up", pts.every((p, i) => !i || p.y >= pts[i - 1].y), true);
check("wide: ends at the bottom", pts[pts.length - 1].y, y);
const t = labTrail(groups, lanes, 0, y)!;
check("wide: a path, no NaN", t.d.startsWith("M") && !/NaN|Infinity/.test(t.d + JSON.stringify(t.footfalls)), true);
check("wide: not one column", t.oneColumn, false);
check("footfalls: along the way, in order", t.footfalls.length > 50 && t.footfalls.every((f, i, a) => f.at >= 0 && f.at <= 1 && (!i || f.at >= a[i - 1].at)), true);
check("footfalls: left and right in turn", footfalls([{ x: 0, y: 0 }, { x: 100, y: 0 }], 20).map((f) => Math.sign(f.y)), [-1, 1, -1, 1, -1]);
const batches = footfallBatches(t.footfalls, 12);
check("batches: about twelve, every footfall once, in order", batches.length <= 12 && batches.length >= 10 && batches.reduce((n, b) => n + b.items.length, 0) === t.footfalls.length && batches.every((b, i) => !i || b.at > batches[i - 1].at), true);
check("shared sampler: starts and ends on the line's ends", [sampleSmooth([{ x: 0, y: 0 }, { x: 40, y: 10 }, { x: 80, y: 0 }])[0], sampleSmooth([{ x: 0, y: 0 }, { x: 40, y: 10 }, { x: 80, y: 0 }]).slice(-1)[0]], [{ x: 0, y: 0 }, { x: 80, y: 0 }]);
check("shared sampler: one segment per gap", smoothSegments([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 0 }]).length, 2);
check("lab-trail samples with trail-map's sampler", /sampleSmooth\(/.test(read("src/lib/lab-trail.ts")) && !/3 \* u \* u \* t/.test(read("src/lib/lab-trail.ts")), true);
check("footfalls: none on a point", footfalls([{ x: 0, y: 0 }]), []);

/* ---------- a phone: one column, down the left lane ---------- */
let py = 0;
const phone: TrailStop[] = LAB_GROUPS.map((g) => {
  const cairn = { x: 20, y: py + 25 };
  py += 70;
  const cards = g.hrefs.map(() => {
    const b = box(40, py);
    py += 420;
    return b;
  });
  return { cairn, cards };
});
const pp = labTrail(phone, { left: 20, right: 20 }, 0, py, true)!;
check("phone: one column", pp.oneColumn, true);
check("phone: stays in the left lane (a little sway)", pp.points.every((p) => Math.abs(p.x - 20) <= 5), true);
check("phone: a point beside every card", pp.points.length, 2 + LAB_GROUPS.length + LAB_GROUPS.reduce((n, g) => n + g.hrefs.length, 0));
check("no groups, no trail", labTrail([], lanes, 0, 100), null);

/* ---------- the landing keeps what it had (v4, docs/study-lab-design-v3.md section 4b) ---------- */
// (the v4 landing has the lab's own look, lenses, instead of the trail; labTrail above is no longer used by any page:
// kept and tested until the v4 landing is accepted, then removed with its checks. The cairns stay on Study paths.)
const landing = read("src/components/study-lab-landing.tsx");
const css = read("src/app/globals.css");
const code = landing.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
check("landing: the badges button and the shelf", landing.includes("<BadgesButton articles={articles}") && landing.includes("<LabBadgesShelf />"), true);
check("landing: Continue from lab-last, Start here on a first visit", /readLabLast\(\)/.test(landing) && landing.includes('"Start here"') && landing.includes('"Continue where you left off"'), true);
check("landing: every group a headed section", /LAB_GROUPS\.map\(\(g\) =>/.test(landing) && /id=\{`lab-group-\$\{g\.id\}`\}/.test(landing) && /aria-labelledby=\{`lab-group-\$\{g\.id\}-name`\}/.test(landing), true);
check("landing: no cairns, path or lamp (those are Study paths')", /function Cairn|function Lamp|lab-walk|--trail-/.test(code), false);
check("landing: .lab-walk stays for Word journeys", /className="lab-walk /.test(read("src/components/word-journeys.tsx")) && /\.lab-walk \{/.test(css), true);
check("landing: the lenses and the constellation", /function Lens\(/.test(landing) && /function Constellation\(/.test(landing) && /\.lab-lens \{/.test(css), true);
check("landing: every public tool has a place in the constellation", PUBLIC_LAB_PAGES.every((t) => landing.includes(`"${t.href}": { x:`)), true);
check("landing: paintings lazy below the top, sized", /loading="lazy"/.test(landing) && /width=\{LAB_IMG_W\}/.test(landing), true);
check("landing: no private address", /lab-2bv|private-lab/.test(landing), false);
check("landing: never imports the graduating paintings", /lab-paintings-graduating/.test(landing), false);
check("private lab index: the graduating paintings", /graduatingPainting\(p\.href\)/.test(read("src/components/private-lab-index.tsx")), true);
check("landing: the HTML order is the order you see (no rtl)", /direction:rtl/.test(landing), false);
check("landing: jump links focus their section", /tabIndex=\{-1\}/.test(landing) && /\.focus\(\{ preventScroll: true \}\)/.test(landing), true);
check("landing: one wide grid on a computer (groups span their tools)", /xl:grid-cols-4/.test(landing) && /SPAN\[n\]/.test(landing), true);
check("landing: the motion stops with reduced motion", /prefers-reduced-motion: reduce\) \{\r?\n  \.lab-star, \.lab-lens-big, \.lab-zoom, \.lab-open, \.lab-flash::before/.test(css), true);

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
