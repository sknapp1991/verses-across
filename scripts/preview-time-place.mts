// A hydrated local preview of Time and place / Bible maps (no dev server, no full build: `next build` needs ~11-16 GB on
// this shared PC). Renders src/components/time-and-place.tsx to HTML with react-dom/server (as the server would),
// bundles the same component with esbuild and hydrates it in the browser, compiles our Tailwind from the sources, and
// serves it all on 127.0.0.1 with public/ (the places files, the paintings). Anything else (fonts, KJV texts, /_next)
// comes from the live site. Then it drives headless Edge over the DevTools protocol: heights, checks and screenshots.
//   npx tsx scripts/preview-time-place.mts [outDir] [--live]     (--live: measure the live page too, for "before")
//   npx tsx scripts/preview-time-place.mts --serve               (just serve, for a look by hand)
// (Study lab v3, docs/study-lab-design-v3.md 5.4; copied from scripts/preview-echoes.mts.)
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
const tmp = path.join(os.tmpdir(), "va-preview-time-place");
mkdirSync(tmp, { recursive: true });
const props = {};

// 2. the server's HTML (renderToString, so the browser can hydrate it), inside a stand-in router
const { TimeAndPlace } = await import("../src/components/time-and-place");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const tree = (C: typeof TimeAndPlace) =>
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/time-and-place" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, createElement(C)))));
const body = renderToString(tree(TimeAndPlace));

// 3. the same tree for the browser, hydrating that HTML
const entry = path.join(tmp, "entry.tsx");
writeFileSync(
  entry,
  `import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, PathParamsContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { TimeAndPlace } from ${JSON.stringify(path.join(root, "src/components/time-and-place").replace(/\\/g, "/"))};
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const errors: string[] = ((window as unknown as { __E: string[] }).__E = []);
hydrateRoot(document.getElementById("root")!, createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/time-and-place" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams(location.search) as never }, createElement(TimeAndPlace))))), {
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
  splitting: false,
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
const livePage = await (await fetch("https://versesacross.com/time-and-place")).text();
const htmlTag = /<html[^>]*>/.exec(livePage)?.[0] ?? "<html>";
const fontClasses = (/class="([^"]*)"/.exec(htmlTag)?.[1] ?? "").split(/\s+/).filter((c) => c && c !== "dark" && c !== "light").join(" ");
const links = ((/<head>([\s\S]*?)<\/head>/.exec(livePage)?.[1] ?? "").match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? []).join("\n");
const page = (mode: "simple" | "adv", dark: boolean) => `<!doctype html><html lang="en" class="${fontClasses} antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${links}<script>${THEME_INIT_SCRIPT}</script><script>document.documentElement.classList.toggle("dark",${dark});${mode === "simple" ? 'document.documentElement.setAttribute("data-mode","simple")' : 'document.documentElement.removeAttribute("data-mode")'}</script><style>${css}</style></head>
<body class="overflow-hidden"><div id="root">${body}</div><script>window.__P=${JSON.stringify(props).replace(/</g, "\\u003c")}</script><script type="module" src="/__bundle.js"></script></body></html>`;

// 5. serve it
const TYPES: Record<string, string> = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", "http://x");
  if (u.pathname === "/time-and-place" || u.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page(u.searchParams.get("__mode") === "simple" ? "simple" : "adv", u.searchParams.get("__dark") !== "0"));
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
console.log("serving", base + "/time-and-place");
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
async function open(v: View, url: string, settle = 1800) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: v.phone });
  await cdp("Page.navigate", { url });
  await sleep(settle);
  await evalJs(`new Promise((ok) => { let n = 0; const t = setInterval(() => { if (window.__H || ++n > 40) { clearInterval(t); ok(1); } }, 100); })`).catch(() => 0);
  await sleep(600);
}
/** The page's own scrolling area (LabPage's or ToolShell's <main>), or the document. */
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
const report: Record<string, unknown> = {};
mkdirSync(outDir, { recursive: true });

const wait = (ms: number) => sleep(ms);
const click = (js: string) => evalJs(`(() => { const el = ${js}; if (!el) return "missing"; el.click(); return "ok"; })()`);
const byText = (sel: string, text: string) => `[...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => e.textContent.indexOf(${JSON.stringify(text)}) >= 0)[0]`;
/** The map frame's height as a share of the screen, and its width. */
const mapShare = () => evalJs<string>(`(() => { const f = document.querySelector(".tp-frame"); if (!f) return "no map"; const r = f.getBoundingClientRect(); return Math.round(r.width) + "x" + Math.round(r.height) + " = " + Math.round((r.height / innerHeight) * 100) + "% of the screen height, top " + Math.round(r.top); })()`);
const mapReady = () => evalJs(`new Promise((ok) => { let n = 0; const t = setInterval(() => { if (document.querySelector(".tp-frame .sm-land") || ++n > 60) { clearInterval(t); ok(1); } }, 100); })`);
const sideways = (v: View) => evalJs<string>(`(() => { const m = ${SCROLLER}; return "main " + m.scrollWidth + "/" + m.clientWidth + ", page " + document.documentElement.scrollWidth + "/" + document.documentElement.clientWidth + (m.scrollWidth > ${v.w} ? " SIDEWAYS" : ""); })()`);
const focused = () => evalJs<string>(`(() => { const a = document.activeElement; return a ? (a.id || a.tagName) + (a.dataset && a.dataset.view ? "[" + a.dataset.view + "]" : "") + " " + (a.textContent || "").trim().slice(0, 40) : "none"; })()`);

if (live) {
  for (const v of [PHONE, DESK]) {
    await open(v, `https://versesacross.com/time-and-place`, 5000);
    report[`live-before-${v.name}`] = await height();
  }
}

for (const v of [PHONE, DESK]) {
  const mode = v.phone ? "simple" : "adv";
  const url = (q = "") => `${base}/time-and-place?__mode=${mode}${q}`;
  await open(v, url());
  await evalJs(`localStorage.clear()`);
  await open(v, url());
  await mapReady();
  await wait(800);
  report[`height-${v.name}`] = await height();
  report[`map-${v.name}`] = await mapShare();
  report[`hydration-errors-${v.name}`] = await evalJs<string[]>("window.__E || ['no hydration']");
  report[`logs-${v.name}`] = logs.splice(0);
  report[`sideways-${v.name}`] = await sideways(v);
  report[`panel-${v.name}`] = await evalJs<string>(`(() => { const t = document.getElementById("tp-panel-title"); const rows = document.querySelectorAll('[aria-label^="Places named in"] li').length; return (t ? t.textContent : "no title") + " | " + rows + " rows"; })()`);
  report[`touch-under-44-${v.name}`] = await evalJs<string[]>(`[...document.querySelectorAll("#tp-work button, #tp-work select, #tp-work input[type=search], #tp-work a")].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5 && e.getBoundingClientRect().height > 0).map((e) => e.tagName + " " + (e.getAttribute("aria-label") || e.textContent).trim().slice(0, 30) + " h=" + Math.round(e.getBoundingClientRect().height)).slice(0, 12)`);
  await shot(`maps-${v.name}.png`, v);
  await shot(`maps-${v.name}tall.png`, v, Math.min(Number(report[`height-${v.name}`]), v.phone ? 3200 : 2600));
  if (v.phone) report["simple-views"] = await evalJs<string>(`[...document.querySelectorAll('[aria-label="Map view"] button')].filter((b) => b.offsetParent).map((b) => b.textContent.trim().replace(/\\s+/g, " ")).join(" | ")`);

  // Start step 2: Acts 27's places in the panel; point at a name (its pin lights), at a pin (its name lights), pick one
  await click(byText("nav[aria-label='Start here'] button", "Places in a chapter"));
  await wait(1500);
  report[`step2-focus-${v.name}`] = await focused();
  if (!v.phone) {
    const row = await evalJs<{ x: number; y: number; id: string }>(`(() => { const b = document.querySelectorAll('[aria-label^="Places named in"] li button')[3]; const r = b.getBoundingClientRect(); return { x: r.left + 60, y: r.top + r.height / 2, id: b.closest("li").dataset.rowId }; })()`);
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: row.x, y: row.y });
    await wait(400);
    report["hover-row-lights-pin"] = await evalJs<string>(`(() => { const l = document.querySelector(".tp-frame .tp-lit"); return l ? "lit pin, animation " + getComputedStyle(l).animationName : "no lit pin"; })()`) + " for " + row.id;
    await shot(`maps-desk-chapter-hover.png`, v);
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });
    // a pin pointed at: the pin's g gets mouseenter
    const pin = await evalJs<{ x: number; y: number } | null>(`(() => { const gs = [...document.querySelectorAll(".tp-frame g.cursor-pointer")]; const g = gs[2]; if (!g) return null; const r = g.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    if (pin) {
      await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: pin.x, y: pin.y });
      await wait(400);
      report["hover-pin-lights-row"] = await evalJs<string>(`(() => { const b = document.querySelector('[aria-label^="Places named in"] button[data-lit]'); return b ? "lit row: " + b.textContent.trim().slice(0, 40) : "no lit row"; })()`);
      await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });
    }
  }
  await click(`document.querySelectorAll('[aria-label^="Places named in"] li button')[1]`);
  await wait(1500);
  report[`picked-${v.name}`] = await evalJs<string>(`(() => { const a = document.querySelector('#tp-work article'); return a ? a.querySelector("h3").textContent + " | " + a.textContent.slice(0, 120) : "no card"; })()`);
  if (v.phone) await evalJs(`document.getElementById("tp-panel-title").scrollIntoView({ block: "start" }); ${SCROLLER}.scrollTop += 300;`);
  await wait(600);
  await shot(`maps-${v.name}-chapter.png`, v);

  // Start step 1: Paul's second journey, playing
  await evalJs(`${SCROLLER}.scrollTop = 0`);
  await click(byText("nav[aria-label='Start here'] button", "Paul's 2nd journey"));
  await wait(2500);
  report[`step1-focus-${v.name}`] = await focused();
  await wait(4500);
  report[`journey-${v.name}`] = await evalJs<string>(`(() => { const b = [...document.querySelectorAll("#tp-work button")].filter((x) => /Pause|Play/.test(x.textContent))[0]; return (document.getElementById("tp-panel-title") || {}).textContent + " | " + (([...document.querySelectorAll("#tp-work p")].filter((x) => /^Stop \\d+ of/.test(x.textContent))[0] || {}).textContent || "no stop line") + " | button: " + (b ? b.textContent : "none"); })()`);
  report[`journey-map-${v.name}`] = await mapShare();
  if (!v.phone) {
    const row = await evalJs<{ x: number; y: number }>(`(() => { const b = document.querySelectorAll('[data-row-id] button')[1]; const r = b.getBoundingClientRect(); return { x: r.left + 60, y: r.top + r.height / 2 }; })()`);
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: row.x, y: row.y });
    await wait(400);
    report["journey-hover-stop"] = await evalJs<string>(`document.querySelector(".tp-frame .tp-lit") ? "lit" : "not lit"`);
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });
  }
  await shot(`maps-${v.name}-journey.png`, v);
  report[`journey-sideways-${v.name}`] = await sideways(v);

  // Start step 3: the timeline
  await evalJs(`${SCROLLER}.scrollTop = 0`);
  await click(byText("nav[aria-label='Start here'] button", "A timeline"));
  await wait(1500);
  report[`step3-focus-${v.name}`] = await focused();
  report[`height-time-${v.name}`] = await height();
  await shot(`maps-${v.name}-timeline.png`, v);
  await click(`document.getElementById("tp-tab-lives")`);
  await wait(1500);
  report[`height-lives-${v.name}`] = await height();
  report[`lives-sideways-${v.name}`] = await sideways(v);

  // every view: drawn, no errors, the map's share of the screen (from a fresh visit: the last tab is remembered)
  await evalJs(`localStorage.clear()`);
  await open(v, url());
  await mapReady();
  if (v.phone) await click(byText("[aria-label='Map view'] button", "More views"));
  const views: Record<string, string> = {};
  for (const id of ["eras", "heat", "far", "beyond", "globe", "journeys", "chapter"]) {
    await click(`document.getElementById("tp-mode-${id}")`);
    await wait(2500);
    views[id] = (await evalJs<string>(`(document.querySelector("#tp-panel-title") || {}).textContent || "no title"`)) + " | " + (id === "globe" ? "globe" : await mapShare()) + " | " + (await sideways(v));
    if (!v.phone && (id === "eras" || id === "heat")) await shot(`maps-desk-${id}.png`, v);
  }
  report[`views-${v.name}`] = views;
  report[`views-logs-${v.name}`] = logs.splice(0);
  // the rail by keyboard: an arrow moves to the next view
  await evalJs(`document.getElementById("tp-mode-chapter") && document.getElementById("tp-mode-chapter").focus()`);
  await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowDown", code: "ArrowDown", windowsVirtualKeyCode: 40 });
  await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowDown", code: "ArrowDown", windowsVirtualKeyCode: 40 });
  await wait(1500);
  report[`rail-keys-${v.name}`] = await evalJs<string>(`document.activeElement.id + " selected=" + document.activeElement.getAttribute("aria-selected")`);

  // deep links
  const deep: Record<string, string> = {};
  await open(v, url("&ch=act.27&v=7"));
  await wait(1500);
  deep["?ch=act.27&v=7"] = await evalJs<string>(`(document.getElementById("tp-panel-title") || {}).textContent + " | picked: " + ((document.querySelector('#tp-work article h3') || {}).textContent || "none") + " | address after: " + location.search`);
  await open(v, url("&ch=mat.2&v=1"));
  await wait(1500);
  deep["?ch=mat.2&v=1 (study drawer)"] = await evalJs<string>(`(document.getElementById("tp-panel-title") || {}).textContent + " | picked: " + ((document.querySelector('#tp-work article h3') || {}).textContent || "none")`);
  await open(v, url("&journey=paul2"));
  await wait(2500);
  deep["?journey=paul2"] = await evalJs<string>(`(document.getElementById("tp-panel-title") || {}).textContent + " | address after: " + location.search`);
  await open(v, url() + "#place=a15257a");
  await wait(2500);
  deep["#place=a15257a"] = await evalJs<string>(`(document.querySelector("article h2") || {}).textContent + " | " + location.hash`);
  await evalJs(`localStorage.setItem("va-time-place:v1", JSON.stringify({ tab: "lives" }))`);
  await open(v, url());
  await wait(1500);
  deep["saved tab lives (character page link)"] = await evalJs<string>(`(document.querySelector("[role=tabpanel]") || {}).id + " | " + (document.getElementById("lives-title") || {}).textContent`);
  await evalJs(`localStorage.clear()`);
  report[`deeplinks-${v.name}`] = deep;

  // Fable's review: the fixes, in the browser
  const fix: Record<string, string> = {};
  const barBottom = `Math.round(document.querySelector(".sticky.top-0").getBoundingClientRect().bottom)`;
  // 2: a Start step while a place page is open closes it and opens what it names
  await open(v, url() + "#place=a15257a");
  await wait(2500);
  await click(byText("nav[aria-label='Start here'] button", "Places in a chapter"));
  await wait(2500);
  fix["2 step over a place page"] = await evalJs<string>(`"hash '" + location.hash + "' | place page shown: " + !!document.querySelector("button") && ([...document.querySelectorAll("button")].some((b) => b.textContent.indexOf("Back to the map") >= 0 && b.offsetParent)) + " | focus: " + (document.activeElement && document.activeElement.id) + " " + (document.activeElement && document.activeElement.textContent)`);
  // 3: after the step, the map's top clears the sticky bar (computer)
  fix["3 map top vs bar bottom"] = await evalJs<string>(`Math.round(document.querySelector(".tp-frame").getBoundingClientRect().top) + " vs " + ${barBottom}`);
  if (!v.phone) await shot("maps-desk-step-chapter.png", v);
  // h: the chapter card's "Open the place page", then Back, closes the page
  await click(`document.querySelectorAll('[aria-label^="Places named in"] li button')[0]`);
  await wait(1200);
  await click(byText("#tp-work article button", "Open the place page"));
  await wait(2000);
  const onPage = await evalJs<string>(`location.hash`);
  await evalJs(`history.back()`);
  await wait(1500);
  fix["h open then Back"] = onPage + " -> '" + (await evalJs<string>(`location.hash + "' map shown: " + !!(document.querySelector(".tp-frame") && document.querySelector(".tp-frame").offsetParent)`));
  // 1: the phone's list: 6 chips and Show all
  fix["1 rows shown"] = await evalJs<string>(`(() => { const lis = [...document.querySelectorAll("#tp-chapter-places li")]; const b = [...document.querySelectorAll("#tp-work button[aria-controls=tp-chapter-places]")][0]; return lis.filter((l) => l.offsetParent).length + " of " + lis.length + " | button: " + (b && b.offsetParent ? b.textContent + " expanded=" + b.getAttribute("aria-expanded") : "hidden"); })()`);
  if (v.phone) {
    await click(`document.querySelector("#tp-work button[aria-controls=tp-chapter-places]")`);
    await wait(400);
    fix["1 after Show all"] = await evalJs<string>(`[...document.querySelectorAll("#tp-chapter-places li")].filter((l) => l.offsetParent).length + " | " + document.querySelector("#tp-work button[aria-controls=tp-chapter-places]").getAttribute("aria-expanded")`);
    await click(`document.querySelector("#tp-work button[aria-controls=tp-chapter-places]")`);
  }
  // a: the timeline's years stick under the bar
  await click(`document.getElementById("tp-tab-time")`);
  await wait(1200);
  await evalJs(`${SCROLLER}.scrollTop = 1400`);
  await wait(400);
  fix["a years row top vs bar bottom"] = await evalJs<string>(`Math.round(document.querySelector(".sticky.top-24").getBoundingClientRect().top) + " vs " + ${barBottom}`);
  await shot(`maps-${v.name}-timeline-scrolled.png`, v);
  // c: How far's list floats (computer)
  if (!v.phone) {
    await click(`document.getElementById("tp-tab-places")`);
    await wait(800);
    await click(`document.getElementById("tp-mode-far")`);
    await wait(2500);
    await evalJs(`(() => { const i = document.querySelector("#tp-work input[aria-controls=tp-far-b-results]"); i.focus(); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(i, "Be"); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await wait(800);
    fix["c list"] = await evalJs<string>(`(() => { const l = document.getElementById("tp-far-b-results"); if (!l) return "no list"; const box = l.parentElement; const r = box.getBoundingClientRect(); return getComputedStyle(box).position + " " + Math.round(r.left) + "," + Math.round(r.top) + " " + Math.round(r.width) + "x" + Math.round(r.height) + " items " + l.children.length; })()`);
    await shot("maps-desk-far-search.png", v);
  }
  // f: an arrow key on the last view goes round to the first view, never to More views (a fresh visit: the tab is remembered)
  await evalJs(`localStorage.clear()`);
  await open(v, url());
  await wait(1000);
  await evalJs(`document.getElementById("tp-mode-journeys").focus()`);
  await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
  await wait(600);
  fix["f arrow from the last view"] = await evalJs<string>(`document.activeElement.id + " " + document.activeElement.textContent.trim().slice(0, 20)`);
  report[`fixes-${v.name}`] = fix;
  report[`fixes-logs-${v.name}`] = logs.splice(0);
  report[`deeplink-logs-${v.name}`] = logs.splice(0);
}

// reduced motion: the journey still plays (the map jumps), the lit pin doesn't animate
await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
await open(DESK, `${base}/time-and-place?__mode=adv&journey=paul2`);
await wait(2500);
await click(byText("#tp-work button", "Play"));
await wait(4200);
const row = await evalJs<{ x: number; y: number }>(`(() => { const b = document.querySelectorAll('[data-row-id] button')[2]; const r = b.getBoundingClientRect(); return { x: r.left + 60, y: r.top + r.height / 2 }; })()`);
await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: row.x, y: row.y });
await wait(300);
report["reduced-motion"] = await evalJs<string>(`(([...document.querySelectorAll("#tp-work p")].filter((x) => /^Stop \\d+ of/.test(x.textContent))[0] || {}).textContent || "no stop line") + " | lit animation: " + (document.querySelector(".tp-frame .tp-lit") ? getComputedStyle(document.querySelector(".tp-frame .tp-lit")).animationName : "none")`);
await cdp("Emulation.setEmulatedMedia", { features: [] });
// light mode, desktop
await open(DESK, `${base}/time-and-place?__mode=adv&__dark=0`);
await mapReady();
await shot("maps-light-desk.png", DESK);
report["logs-end"] = logs.splice(0);
console.log(JSON.stringify(report, null, 2));
ws.close();
edge.kill();
server.close();
process.exit(0);
