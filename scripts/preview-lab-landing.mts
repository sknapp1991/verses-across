// A hydrated local preview of the Study lab landing (no dev server, no full build: `next build` needs ~11-16 GB on this
// shared PC). Copied from scripts/preview-echoes.mts. Renders src/components/study-lab-landing.tsx to HTML with
// react-dom/server (as the server would), bundles the same component with esbuild and hydrates it in the browser,
// compiles our Tailwind from the sources, and serves it all on 127.0.0.1 with public/ (the paintings). Anything else
// (fonts, /_next) comes from the live site. Then it drives headless Edge over the DevTools protocol: heights, empty
// areas, the checks below, and screenshots (docs/study-lab-v3-shots/after/landing-v4-*.png).
//   npx tsx scripts/preview-lab-landing.mts [outDir] [--live]     (--live: measure the live page too, for "before")
//   npx tsx scripts/preview-lab-landing.mts --serve               (just serve, for a look by hand)
// (Study lab v4 landing, docs/study-lab-design-v3.md section 4b; my brother, hub 2e7c22cb.)
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { build } from "esbuild";
// @ts-expect-error -- ws ships no types here; only its constructor, send, on and once are used
import WebSocket from "ws";

const root = process.cwd();
const args = process.argv.slice(2);
const serveOnly = args.includes("--serve");
const live = args.includes("--live");
const outDir = args.filter((a) => !a.startsWith("--"))[0] ?? "docs/study-lab-v3-shots/after";
// (VA_PREVIEW_TMP: a folder of its own, so two runs at once don't share one Edge profile)
const tmp = process.env.VA_PREVIEW_TMP ?? path.join(os.tmpdir(), "va-preview-lab-landing");
mkdirSync(tmp, { recursive: true });

// 1. the props the server page passes (src/app/study-lab/page.tsx)
const index = JSON.parse(readFileSync("public/articles/index.json", "utf8")) as { slug: string; volume: number; status: string; title?: string; depths: Record<string, unknown> }[];
const articles = index.filter((a) => a.status === "published").map((a) => ({ slug: a.slug, volume: a.volume, title: a.title, depths: Object.fromEntries(Object.keys(a.depths).map((d) => [d, 1])) }));
const props = { articles };

// 2. the server's HTML, inside a stand-in router
const { StudyLabLanding } = await import("../src/components/study-lab-landing");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const body = renderToString(
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/study-lab" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, createElement(StudyLabLanding, props))))),
);

// 3. the same tree for the browser, hydrating that HTML
const entry = path.join(tmp, "entry.tsx");
writeFileSync(
  entry,
  `import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, PathParamsContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { StudyLabLanding } from ${JSON.stringify(path.join(root, "src/components/study-lab-landing").replace(/\\/g, "/"))};
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const props = (window as unknown as { __P: never }).__P;
const errors: string[] = ((window as unknown as { __E: string[] }).__E = []);
hydrateRoot(document.getElementById("root")!, createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/study-lab" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams(location.search) as never }, createElement(StudyLabLanding, props))))), {
  onRecoverableError: (e) => errors.push(String((e as Error)?.message ?? e)),
});
(window as unknown as { __H: boolean }).__H = true;
`,
);
await build({
  entryPoints: [entry],
  bundle: true,
  outfile: path.join(tmp, "bundle.js"),
  format: "esm",
  platform: "browser",
  target: "safari15",
  jsx: "automatic",
  tsconfig: path.join(root, "tsconfig.json"),
  nodePaths: [path.join(root, "node_modules")],
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_SITE": '"scriptures"', "process.env": "{}" },
  logLevel: "error",
  loader: { ".json": "json" },
});

// 4. our CSS, compiled from the sources as the build would
const cssIn = readFileSync("src/app/globals.css", "utf8");
const compiler = await compile(cssIn, { base: path.join(root, "src/app"), onDependency: () => {} });
const scanner = new Scanner({ sources: [{ base: path.join(root, "src"), pattern: "**/*", negated: false }] });
const css = compiler.build(scanner.scan());
const { THEME_INIT_SCRIPT } = await import("../src/lib/theme-script");
const livePage = await (await fetch("https://versesacross.com/study-lab")).text();
const htmlTag = /<html[^>]*>/.exec(livePage)?.[0] ?? "<html>";
const fontClasses = (/class="([^"]*)"/.exec(htmlTag)?.[1] ?? "").split(/\s+/).filter((c) => c && c !== "dark" && c !== "light").join(" ");
const links = ((/<head>([\s\S]*?)<\/head>/.exec(livePage)?.[1] ?? "").match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? []).join("\n");
const page = (dark: boolean, lastHref: string | null) => `<!doctype html><html lang="en" class="${fontClasses} antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${links}<script>try{var k="gs:settings:v1",o=JSON.parse(localStorage.getItem(k)||"{}");o.theme=${dark}?"dark":"light";localStorage.setItem(k,JSON.stringify(o));}catch(e){}</script><script>${THEME_INIT_SCRIPT}</script><script>document.documentElement.classList.toggle("dark",${dark});document.documentElement.removeAttribute("data-mode");
${lastHref ? `localStorage.setItem("va-lab-last:v1", JSON.stringify({ href: ${JSON.stringify(lastHref)}, at: Date.now() }));` : `localStorage.removeItem("va-lab-last:v1");`}</script><style>${css}</style></head>
<body class="overflow-hidden"><div id="root">${body}</div><script>window.__P=${JSON.stringify(props).replace(/</g, "\\u003c")}</script><script type="module" src="/__bundle.js"></script></body></html>`;

// 5. serve it
const TYPES: Record<string, string> = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", "http://x");
  if (u.pathname === "/study-lab" || u.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page(u.searchParams.get("__dark") !== "0", u.searchParams.get("__last")));
  }
  if (u.pathname === "/__bundle.js") {
    res.writeHead(200, { "content-type": "text/javascript" });
    return res.end(readFileSync(path.join(tmp, "bundle.js")));
  }
  if (u.pathname.startsWith("/api/")) {
    res.writeHead(404);
    return res.end();
  }
  const f = path.join(root, "public", decodeURIComponent(u.pathname));
  if (f.startsWith(path.join(root, "public")) && existsSync(f) && statSync(f).isFile()) {
    res.writeHead(200, { "content-type": TYPES[path.extname(f)] ?? "application/octet-stream" });
    return res.end(readFileSync(f));
  }
  try {
    const r = await fetch(`https://versesacross.com${u.pathname}${u.search}`);
    res.writeHead(r.status, { "content-type": r.headers.get("content-type") ?? "application/octet-stream", "access-control-allow-origin": "*" });
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch {
    res.writeHead(502);
    res.end();
  }
});
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
const port = (server.address() as { port: number }).port;
const base = `http://127.0.0.1:${port}`;
console.log("serving", base + "/study-lab");
if (serveOnly) await new Promise(() => {});

// 6. headless Edge over the DevTools protocol
const EDGE = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find((p) => existsSync(p))!;
const dbg = 9200 + Math.floor(Math.random() * 500);
const edge = spawn(EDGE, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${dbg}`, `--user-data-dir=${path.join(tmp, "edge")}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let ver: { webSocketDebuggerUrl: string } | null = null;
for (let i = 0; i < 50 && !ver; i++) {
  await sleep(200);
  ver = await fetch(`http://127.0.0.1:${dbg}/json/version`).then((r) => r.json() as Promise<{ webSocketDebuggerUrl: string }>, () => null);
}
const tabs = (await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
const ws = new WebSocket(tabs.filter((t) => t.type === "page")[0].webSocketDebuggerUrl, { perMessageDeflate: false });
await new Promise((ok) => ws.once("open", ok));
let id = 0;
const waiting = new Map<number, (v: unknown) => void>();
const logs: string[] = [];
ws.on("message", (m: unknown) => {
  const msg = JSON.parse(String(m)) as { id?: number; result?: unknown; error?: unknown; method?: string; params?: { exceptionDetails?: { exception?: { description?: string }; text?: string }; type?: string; args?: { value?: unknown; description?: string }[] } };
  if (msg.method === "Runtime.exceptionThrown") logs.push(`exception: ${msg.params?.exceptionDetails?.exception?.description ?? msg.params?.exceptionDetails?.text}`.slice(0, 400));
  if (msg.method === "Runtime.consoleAPICalled" && (msg.params?.type === "error" || msg.params?.type === "warning")) logs.push(`console.${msg.params.type}: ${(msg.params.args ?? []).map((a) => a.value ?? a.description).join(" ")}`.slice(0, 400));
  if (msg.id && waiting.has(msg.id)) {
    waiting.get(msg.id)!(msg.error ? Promise.reject(new Error(JSON.stringify(msg.error))) : msg.result);
    waiting.delete(msg.id);
  }
});
const cdp = <T = Record<string, unknown>,>(method: string, params: Record<string, unknown> = {}) =>
  new Promise<T>((ok) => {
    const n = ++id;
    waiting.set(n, ok as (v: unknown) => void);
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const evalJs = async <T,>(expr: string): Promise<T> => {
  const r = await cdp<{ result: { value: T }; exceptionDetails?: unknown }>("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
};
await cdp("Page.enable");
await cdp("Runtime.enable");

type View = { name: string; w: number; h: number; phone: boolean };
const PHONE: View = { name: "phone", w: 390, h: 844, phone: true };
const DESK: View = { name: "desk", w: 1440, h: 900, phone: false };
const DESK1280: View = { name: "desk1280", w: 1280, h: 800, phone: false };
async function open(v: View, url: string, settle = 1500, reduced = false) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: v.phone });
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" }] });
  await cdp("Page.navigate", { url });
  await sleep(settle);
  await evalJs(`new Promise((ok) => { let n = 0; const t = setInterval(() => { if (window.__H || ++n > 40) { clearInterval(t); ok(1); } }, 100); })`).catch(() => 0);
  await sleep(700);
  // (load every painting now, lazy ones too, so the screenshots aren't blank boxes)
  await evalJs(`Promise.all([...document.images].map((i) => { i.loading = "eager"; return i.decode().catch(() => 0); }))`).catch(() => 0);
}
const SCROLLER = `(document.querySelector("main.overflow-y-auto") || document.scrollingElement)`;
const height = () => evalJs<number>(`${SCROLLER}.scrollHeight`);
async function shot(file: string, v: View, tall?: number) {
  if (tall) await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: tall, deviceScaleFactor: 1, mobile: v.phone });
  await sleep(500);
  const r = await cdp<{ data: string }>("Page.captureScreenshot", { format: "png" });
  writeFileSync(path.join(outDir, file), Buffer.from(r.data, "base64"));
  if (tall) await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  console.log("  shot", file);
}
// --tabs: the two-tab design only (scripts/lib/tab-check.ts)
if (args.includes("--tabs")) {
  const { tabCheck } = await import("./lib/tab-check");
  const t = await tabCheck({ cdp: cdp as never, evalJs, sleep, open: (u: string) => open(DESK, u, 2500) }, `${base}/study-lab?__mode=adv`, "/study-lab");
  console.log(JSON.stringify(t.report, null, 2));
  console.log(t.fails.length ? `TABS: ${t.fails.length} FAILED\n - ${t.fails.join("\n - ")}` : "TABS: all checks pass");
  ws.close();
  edge.kill();
  server.close();
  process.exit(t.fails.length ? 1 : 0);
}

/**
 * Empty areas on a computer: in the top, the gap under the shorter of the two columns; on the grid, for each row of
 * groups, the gap between each group's last card text and the row's lowest one (what reads as a hole).
 */
const EMPTY = `(() => {
  const top = document.querySelector("main header").parentElement;
  const cols = [...top.children].map((c) => { const kids = [...c.querySelectorAll("*")]; return Math.max(...kids.map((k) => k.getBoundingClientRect().bottom)) - c.getBoundingClientRect().top; });
  const secs = [...document.querySelectorAll("section[id^=lab-group-], section[aria-labelledby=lab-nearby]")];
  const rows = {};
  for (const s of secs) { const t = Math.round(s.getBoundingClientRect().top); const bottom = Math.max(...[...s.querySelectorAll("*")].map((k) => k.getBoundingClientRect().bottom)); (rows[t] = rows[t] || []).push([s.id || "next-door", Math.round(bottom), Math.round(s.getBoundingClientRect().left), Math.round(s.getBoundingClientRect().right)]); }
  const out = { top: cols.map(Math.round), topGap: Math.round(Math.abs(cols[0] - (cols[1] || 0))), rows: [] };
  for (const k of Object.keys(rows)) { const r = rows[k]; const lo = Math.max(...r.map((x) => x[1])); out.rows.push(r.map((x) => x[0] + " gap " + (lo - x[1]) + " x " + x[2] + "-" + x[3]).join("; ")); }
  const c = document.querySelector("main > div > div").getBoundingClientRect();
  out.content = Math.round(c.left) + "-" + Math.round(c.right);
  return out;
})()`;
const report: Record<string, unknown> = {};
mkdirSync(outDir, { recursive: true });

if (live) {
  for (const v of [PHONE, DESK, DESK1280]) {
    await open(v, `https://versesacross.com/study-lab`, 4000);
    report[`live-${v.name}`] = await height();
  }
  await open(DESK1280, `https://versesacross.com/study-lab`, 4000);
  await shot("landing-v4-before-desk1280.png", DESK1280);
}

if (args.includes("--cards")) {
  for (const v of [DESK, DESK1280, PHONE]) {
    const cardH: string[] = [];
    for (const t of ["", "/pop-culture-bible", "/time-and-place", "/study-paths", "/word-journeys", "/aleph-alpha-alif", "/echoes", "/speed-reader"]) {
      await open(v, `${base}/study-lab${t ? `?__last=${t}` : ""}`, 900);
      cardH.push((t || "first") + " " + (await evalJs<number>(`Math.round(document.querySelector("a.lab-main").getBoundingClientRect().height)`)));
    }
    console.log(v.name, cardH.join(", "), "| top", JSON.stringify(await evalJs<unknown>(EMPTY + ".top")).slice(0, 40));
  }
  edge.kill();
  process.exit(0);
}
for (const v of [DESK, DESK1280, PHONE]) {
  // the first visit
  await open(v, `${base}/study-lab`);
  const h = await height();
  report[`height-${v.name}`] = h;
  report[`hydration-${v.name}`] = await evalJs<string[]>("window.__E || ['no hydration']");
  report[`logs-${v.name}`] = logs.splice(0);
  if (!v.phone) report[`empty-${v.name}`] = await evalJs<unknown>(EMPTY);
  // nothing cut off with "…": no element with text-overflow ellipsis or a line clamp, and no text wider than its box
  report[`ellipsis-${v.name}`] = await evalJs<string[]>(`[...document.querySelectorAll("main *")].filter((e) => { const s = getComputedStyle(e); return s.textOverflow === "ellipsis" || (s.webkitLineClamp && s.webkitLineClamp !== "none") || (e.children.length === 0 && e.textContent.trim() && e.scrollWidth > e.clientWidth + 1 && s.overflow !== "visible"); }).map((e) => e.tagName + ":" + e.textContent.slice(0, 40))`);
  report[`sideways-${v.name}`] = await evalJs<string>(`(() => { const m = ${SCROLLER}; return m.scrollWidth + "/" + m.clientWidth; })()`);
  // the landing's links: tools and top-level places only
  report[`links-${v.name}`] = await evalJs<string[]>(`[...new Set([...document.querySelectorAll("main a[href]")].map((a) => a.getAttribute("href")))]`);
  report[`small-targets-${v.name}`] = await evalJs<string[]>(`[...document.querySelectorAll("main a[href], main button, main summary")].filter((a) => a.offsetParent && a.getAttribute("tabindex") !== "-1").filter((a) => { const r = a.getBoundingClientRect(); return r.height < 44 && r.width > 0; }).map((a) => a.textContent.trim().slice(0, 30) + " " + Math.round(a.getBoundingClientRect().height))`);
  report[`today-${v.name}`] = await evalJs<string>(`[...document.querySelectorAll("main li")].filter((l) => l.textContent.indexOf("Try today") >= 0).map((l) => l.querySelector("h3")?.textContent).join(",")`);
  await shot(`landing-v4-${v.name}.png`, v);
  await shot(`landing-v4-${v.name}tall.png`, v, Math.min(h, 4000));
  // Find your way: click a group; the page goes there, focus moves to it, and it lights in its colour, then fades
  await evalJs(`[...document.querySelectorAll("nav[aria-label='Tool groups'] a")].filter((a) => a.getAttribute("href") === "#lab-group-play")[0].click()`);
  await sleep(v.phone ? 700 : 600);
  report[`jump-${v.name}`] = await evalJs<string>(`(() => { const s = document.getElementById("lab-group-play"); return ["focus " + (document.activeElement && document.activeElement.id), "lit " + s.hasAttribute("data-flash"), "top " + Math.round(s.getBoundingClientRect().top), "light " + getComputedStyle(s, "::before").opacity, location.hash].join(" | "); })()`);
  await shot(`landing-v4-${v.name}-jump.png`, v);
  await sleep(2600);
  report[`jump-after-${v.name}`] = await evalJs<string>(`(() => { const s = document.getElementById("lab-group-play"); return "lit " + s.hasAttribute("data-flash") + " | shadow " + getComputedStyle(s, "::before").opacity; })()`);
  // two quick jumps: only the second group stays lit, and both go dark after the light's time
  await evalJs(`(async () => { const a = (h) => [...document.querySelectorAll("nav[aria-label='Tool groups'] a")].filter((x) => x.getAttribute("href") === h)[0]; a("#lab-group-maps-time").click(); await new Promise((r) => setTimeout(r, 300)); a("#lab-group-words").click(); })()`);
  await sleep(300);
  report[`double-jump-${v.name}`] = await evalJs<string>(`["maps " + document.getElementById("lab-group-maps-time").hasAttribute("data-flash"), "words " + document.getElementById("lab-group-words").hasAttribute("data-flash"), "lit " + document.querySelectorAll("[data-flash]").length].join(" | ")`);
  await sleep(1800);
  report[`double-jump-after-${v.name}`] = await evalJs<number>(`document.querySelectorAll("[data-flash]").length`);
  // the main card's height for every tool (it must not grow after hydration: its min-height holds the tallest)
  const cardH: string[] = [];
  for (const t of ["", "/pop-culture-bible", "/time-and-place", "/study-paths", "/word-journeys", "/aleph-alpha-alif", "/echoes", "/speed-reader"]) {
    await open(v, `${base}/study-lab${t ? `?__last=${t}` : ""}`, 900);
    cardH.push((t || "first") + " " + (await evalJs<number>(`Math.round(document.querySelector("a.lab-main").getBoundingClientRect().height)`)));
  }
  report[`card-heights-${v.name}`] = cardH.join(", ");
  // returning: Continue where you left off (Echoes), and its hover
  await open(v, `${base}/study-lab?__last=/echoes`);
  report[`continue-${v.name}`] = await evalJs<string>(`(() => { const a = document.querySelector("a.lab-main"); return [a.getAttribute("href"), a.textContent.replace(/\\s+/g, " ").trim().slice(0, 70), "links in card " + a.querySelectorAll("a").length].join(" | "); })()`);
  if (!v.phone) {
    const box = await evalJs<{ x: number; y: number }>(`(() => { const r = document.querySelector("a.lab-main .lab-clip").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await evalJs(`document.querySelector("a.lab-main").scrollIntoView({ block: "center" })`);
    await sleep(300);
    const box2 = await evalJs<{ x: number; y: number }>(`(() => { const r = document.querySelector("a.lab-main .lab-clip").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    void box;
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: box2.x, y: box2.y });
    await sleep(900);
    report[`hover-open-${v.name}`] = await evalJs<string>(`(() => { const o = document.querySelector("a.lab-main .lab-open"); const c = document.querySelector("a.lab-main .lab-clip").getBoundingClientRect(); const img = document.querySelector("a.lab-main .lab-clip img").getBoundingClientRect(); return "opacity " + getComputedStyle(o).opacity + " | " + o.textContent.trim() + " | img inside box: " + (img.left >= c.left - 0.5 && img.right <= c.right + 0.5 && img.top >= c.top - 0.5 && img.bottom <= c.bottom + 0.5); })()`);
    await shot(`landing-v4-${v.name}-continue-hover.png`, v);
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });
  } else {
    await evalJs(`document.querySelector("a.lab-main").scrollIntoView({ block: "center" })`);
    await shot(`landing-v4-${v.name}-continue.png`, v);
  }
}
// reduced motion: the jump still lands and lights, with no transition
await open(DESK, `${base}/study-lab`, 1500, true);
await evalJs(`[...document.querySelectorAll("nav[aria-label='Tool groups'] a")].filter((a) => a.getAttribute("href") === "#lab-group-words")[0].click()`);
await sleep(200);
report["jump-reduced"] = await evalJs<string>(`(() => { const s = document.getElementById("lab-group-words"); return ["focus " + (document.activeElement && document.activeElement.id), "lit " + s.hasAttribute("data-flash"), "transition " + getComputedStyle(s, "::before").transitionDuration, "top " + Math.round(s.getBoundingClientRect().top)].join(" | "); })()`);
// light mode
for (const v of [DESK, PHONE]) {
  await open(v, `${base}/study-lab?__dark=0`);
  await shot(`landing-v4-light-${v.name}.png`, v);
  report[`light-${v.name}`] = await evalJs<string>("document.documentElement.className + ' ' + document.documentElement.getAttribute('data-palette')");
  if (!v.phone) await shot(`landing-v4-light-${v.name}tall.png`, v, Math.min(await height(), 4000));
}
console.log(JSON.stringify(report, null, 2));
writeFileSync(path.join(tmp, "report.json"), JSON.stringify(report, null, 2));
ws.close();
edge.kill();
server.close();
process.exit(0);
