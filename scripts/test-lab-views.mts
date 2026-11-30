/**
 * Checks for the private lab index's views (src/lib/private-lab-views.ts, src/lib/private-lab-layouts.ts):
 * - the per-page metadata covers every page of PRIVATE_PAGES (and nothing else), and its place ids match the places index;
 * - every view's layout gives finite positions inside the canvas for every formation, at phone, tablet and desktop sizes
 *   (book spines whole inside it too), and its rotation keeps them inside as it turns.
 *
 *   npx tsx scripts/test-lab-views.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { PRIVATE_PAGES } from "../src/lib/private-lab";
import { ERAS, N, PAGES, PAGE_META, PLACES, SKIES, THEMES, VIEWS, MOST_LINKED, type CanvasView } from "../src/lib/private-lab-views";
import { LAYOUTS, VIEW_STYLE, bottomOf, nodeSizes, rotated, topOf, type ViewLayout } from "../src/lib/private-lab-layouts";

let fails = 0;
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};

// metadata
const ids = PRIVATE_PAGES.map((p) => p.href.slice(p.href.lastIndexOf("/") + 1));
for (const id of ids) ok(!!PAGE_META[id], `metadata for page "${id}"`);
for (const id of Object.keys(PAGE_META)) ok(ids.includes(id), `metadata key "${id}" is a page`);
ok(PAGES.length === ids.length && N === ids.length, "PAGES matches PRIVATE_PAGES");
const eraIds = ERAS.map((e) => e.id as string);
for (const [id, m] of Object.entries(PAGE_META)) {
  ok(THEMES.some((t) => t.id === m.theme), `${id}: theme`);
  ok(SKIES.some((s) => s.id === m.sky), `${id}: constellation`);
  ok(m.era === null || eraIds.includes(m.era), `${id}: era`);
  ok(m.span === null || (eraIds.indexOf(m.span[0]) <= eraIds.indexOf(m.span[1]) && (m.era === null || (eraIds.indexOf(m.span[0]) <= eraIds.indexOf(m.era) && eraIds.indexOf(m.era) <= eraIds.indexOf(m.span[1])))), `${id}: span holds its era`);
  ok(m.place === null || !!PLACES[m.place], `${id}: place "${m.place}" is an anchor`);
}
const index = JSON.parse(readFileSync(path.join(import.meta.dirname, "..", "public", "places", "index.json"), "utf8")) as { places: { id: string; x?: number; y?: number }[] };
const byId = new Map(index.places.map((p) => [p.id, p]));
for (const [k, p] of Object.entries(PLACES)) {
  const real = byId.get(p.id);
  ok(!!real && real.x === p.x && real.y === p.y, `place ${k} (${p.id}) matches public/places/index.json`);
}

// layouts
const SIZES = [
  { w: 320, h: 560 },
  { w: 360, h: 640 },
  { w: 768, h: 700 },
  { w: 1280, h: 800 },
];
const views = VIEWS.map((v) => v.id).filter((v): v is CanvasView => v !== "cards");
const inside = (x: number, y: number, w: number, h: number) => Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= w && y >= 0 && y <= h;
for (const view of views) {
  for (const { w, h } of SIZES) {
    const phone = w < 640;
    const sizes = nodeSizes(phone, VIEW_STYLE[view].allLabels);
    const focuses = view === "orbit" ? [MOST_LINKED, 0, N - 1] : [MOST_LINKED];
    for (const focus of focuses) {
      const L: ViewLayout = LAYOUTS[view]({ w, h, phone, sizes, focus });
      const tag = `${view} ${w}x${h}${view === "orbit" ? ` sun ${PAGES[focus].id}` : ""}`;
      ok(L.sequence.length > 0 && L.sequence.every((s) => !!L.formations[s]), `${tag}: sequence names formations`);
      for (const [name, f] of Object.entries(L.formations)) {
        ok(f.pts.length === N, `${tag} ${name}: ${N} positions`);
        f.pts.forEach((p, i) => {
          ok(!!p && inside(p.x, p.y, w, h), `${tag} ${name}: ${PAGES[i].id} at (${p?.x}, ${p?.y}) inside`);
          const sp = f.spine?.[i];
          if (sp) ok(inside(p.x - sp.w, p.y - sp.h, w, h) && inside(p.x + sp.w, p.y + sp.h, w, h), `${tag} ${name}: ${PAGES[i].id} spine inside`);
          // the raw layout already fits the node with its label (so the engine's clamp never has to move it)
          else {
            const n = sizes[i];
            const e = 0.5;
            ok(
              p.x >= n.padX - e && p.x <= w - n.padX + e && p.y >= topOf(n) - e && p.y <= bottomOf(n, h) + e,
              `${tag} ${name}: ${PAGES[i].id} at (${p.x.toFixed(1)}, ${p.y.toFixed(1)}) fits with its label`,
            );
          }
        });
        if (L.rotate)
          for (const a of [0.7, 2, 3.6, 5.1])
            f.pts.forEach((p, i) => {
              const q = rotated(p, L.rotate!, a * (L.rotate!.rates[i] ? 1 : 0));
              ok(inside(q.x, q.y, w, h), `${tag} ${name}: ${PAGES[i].id} turned ${a} inside`);
            });
      }
    }
  }
}

console.log(`${checks - fails}/${checks} checks passed${fails ? `, ${fails} failed` : ""}`);
if (fails) process.exit(1);
