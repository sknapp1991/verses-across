// A static preview of the Study paths world map (no dev server): renders components/study-world-map.tsx with
// react-dom/server, with the map's CSS from globals.css inlined, into one HTML file. Then a screenshot, e.g.:
//   npx tsx scripts/preview-study-map.mts <out.html> [width height] [dark]
//   msedge --headless=new --disable-gpu --window-size=1600,1100 --screenshot=<out.png> file:///<out.html>
import { readFileSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
const { StudyWorldMap } = await import("../src/components/study-world-map");
const out = process.argv[2] ?? "map-preview.html";
const w = Number(process.argv[3] ?? 1600), h = Number(process.argv[4] ?? 1100);
const dark = process.argv[5] === "dark";
const css = readFileSync("src/app/globals.css", "utf8");
const block = css.slice(css.indexOf("/* sw:start"), css.indexOf("/* sw:end */"));
const sizes = [5, 5, 5, 5];
const doneOf = (n: number) => (id: string) => (m: number) => m <= n && id !== "";
const items = [
  { id: "water", title: "Water across traditions", meta: "", action: "Start", sizes, isDone: doneOf(0)("water") },
  { id: "creation", title: "Creation across traditions", meta: "", action: "Continue: Lesson 8", sizes, isDone: doneOf(7)("creation") },
  { id: "word", title: "The Word", meta: "", action: "Continue: Lesson 3", sizes, isDone: doneOf(2)("word") },
  { id: "mercy", title: "Mercy", meta: "", action: "Look back", sizes, isDone: doneOf(20)("mercy") },
];
const phone = w < 600;
const size = phone ? { w: w - 20, h: Math.round(h * 0.7) } : { w: w - 48, h: h - 48 };
const html = renderToStaticMarkup(createElement(StudyWorldMap, { items, onChoose: () => {}, from: null, initialSize: size }));
const page = `<!doctype html><html class="${dark ? "dark" : ""}"><head><meta charset="utf-8"><style>
html{--paper:#fbfaf7;--panel:#f3f1ec;--ink:#1f1d1a;--line:#e2ded6;--accent:#b45309;--muted:#5f5a52}
html.dark{--paper:#15130f;--panel:#1c1a16;--ink:#ece7de;--line:#34302a;--accent:#f59e0b;--muted:#b3ab9e}
body{margin:0;${phone ? `width:${w}px;overflow:hidden;` : ""}background:var(--paper);color:var(--ink);font-family:system-ui,sans-serif}
.pad{padding:${phone ? 10 : 24}px;display:flex;flex-direction:column;height:${h - (phone ? 20 : 48)}px}
.pad .sw-map{${phone ? `height:${size.h}px` : `height:${size.h}px;flex:none`}}
.sw-card-line{display:block}
${block}
</style></head><body><div class="pad">${html}</div></body></html>`;
writeFileSync(out, page);
console.log("wrote", out, page.length);
