// A static preview of the Study paths maps (no dev server): renders components/study-world-map.tsx (and one lesson's
// study-lesson-map.tsx picture) with react-dom/server, with the real paths, the geometry files inlined and the maps' CSS
// from globals.css, into one HTML file. Then a screenshot, e.g.:
//   npx tsx scripts/preview-study-map.mts <out.html> [width height] [dark] [path id] [lesson n]
//   msedge --headless=new --disable-gpu --window-size=1600,1100 --screenshot=<out.png> file:///<out.html>
import { readFileSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
const { StudyWorldMap } = await import("../src/components/study-world-map");
const { resolvedPaths } = await import("../src/lib/study-paths");
const { pathStops } = await import("../src/lib/study-geo");
const out = process.argv[2] ?? "map-preview.html";
const w = Number(process.argv[3] ?? 1600), h = Number(process.argv[4] ?? 1100);
const dark = process.argv[5] === "dark";
const pick = process.argv[6] ?? null;
const css = readFileSync("src/app/globals.css", "utf8");
const block = css.slice(css.indexOf("/* sw:start"), css.indexOf("/* sw:end */"));
const world = JSON.parse(readFileSync("public/study-map/world.json", "utf8"));
const detail = JSON.parse(readFileSync("public/study-map/detail.json", "utf8"));
const paths = resolvedPaths();
const items = paths.map((p, i) => ({
  id: p.id,
  title: p.title,
  meta: "",
  state: i === 1 ? ("going" as const) : ("new" as const),
  action: i === 1 ? "Continue: lesson 8" : "Start lesson 1",
  sizes: p.weeks.map((x) => x.days.length),
  isDone: (n: number) => i === 1 && n < 8,
  ...pathStops(p),
  lessonTitles: p.weeks.flatMap((x) => x.days.map((d) => d.title)),
}));
const phone = w < 600;
const size = phone ? { w: w - 20, h: Math.min(544, Math.max(304, Math.round(h * 0.5))) } : { w: w - 48, h: Math.min(Math.round((w - 48) / 2.39), h - 240) };
const html = renderToStaticMarkup(createElement(StudyWorldMap, { items, sel: pick ?? "", initialSize: size, initialGeo: { world, detail } }));
const page = `<!doctype html><html class="${dark ? "dark" : ""}"><head><meta charset="utf-8"><style>
html{--paper:#fbfaf7;--panel:#f3f1ec;--ink:#1f1d1a;--line:#e2ded6;--accent:#b45309;--accent-ink:#fff;--muted:#5f5a52;--faint:#8d877d}
html.dark{--paper:#15130f;--panel:#1c1a16;--ink:#ece7de;--line:#34302a;--accent:#f59e0b;--accent-ink:#1a1206;--muted:#b3ab9e;--faint:#847c70}
body{margin:0;${phone ? `width:${w}px;overflow:hidden;` : ""}background:var(--paper);color:var(--ink);font-family:system-ui,sans-serif}
.pad{padding:${phone ? 10 : 24}px;display:flex;flex-direction:column}
.pad .sw-map{height:${size.h}px;flex:none}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
${block}
</style></head><body><div class="pad">${html}</div></body></html>`;
writeFileSync(out, page);
console.log("wrote", out, page.length);
