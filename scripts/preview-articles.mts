// A hydrated local preview of the Articles landing (/articles), as scripts/preview-echoes.mts does for Echoes: no dev
// server and no full build (`next build` needs ~11-16 GB on this shared PC). Renders src/components/articles-landing.tsx
// to HTML with react-dom/server (with the props src/app/articles/page.tsx passes), bundles the same component with
// esbuild and hydrates it, compiles our Tailwind from the sources, and serves it with public/ (the paintings) on
// 127.0.0.1. Then headless Edge over the DevTools protocol: where the first article starts, screenshots, sorting,
// hovering, and the search glitch (hub e81cf735: typing then clearing a search must not move the search box).
//   npx tsx scripts/preview-articles.mts [outDir]        (default docs/articles-refresh-shots/after-r2)
//   npx tsx scripts/preview-articles.mts --serve         (just serve, for a look by hand)
// Round 2 (hub e81cf735): the first article under 700px at 1440x900, the doorways in two rows, "About each one" opening
// in place (and Escape closing it), "✓ Read" on its card's top line at every width (with Read history set: ?__read=1),
// and the search synopsis (hover a result: the sentence from the article's own text).
// Prints a JSON report; exits 1 when a check fails (hydration errors, the search box moving, sideways scrolling, …).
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
import type { ArticleSummary } from "../src/lib/articles";

const root = process.cwd();
const args = process.argv.slice(2);
const serveOnly = args.includes("--serve");
const outDir = args.filter((a) => !a.startsWith("--"))[0] ?? "docs/articles-refresh-shots/after-r2";
// (VA_PREVIEW_TMP: a folder of its own, so two runs at once don't share one Edge profile)
const tmp = process.env.VA_PREVIEW_TMP ?? path.join(os.tmpdir(), "va-preview-articles");
mkdirSync(tmp, { recursive: true });

// 1. the props the server page passes (src/app/articles/page.tsx)
const index = JSON.parse(readFileSync("public/articles/index.json", "utf8")) as ArticleSummary[];
const { startHere } = await import("../src/lib/article-reading");
const { START_HERE, START_HERE_NOTE } = await import("../src/lib/articles-start-here");
const PUBLISHED = index.filter((a) => a.status === "published");
const props = { articles: PUBLISHED, startHere: startHere(START_HERE, index).list.map((a) => ({ slug: a.slug, note: START_HERE_NOTE[a.slug] })) };

// 2. the server's HTML, inside a stand-in router
const { ArticlesLanding } = await import("../src/components/articles-landing");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const body = renderToString(
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/articles" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, createElement(ArticlesLanding, props))))),
);

// 3. the same tree for the browser, hydrating that HTML
const entry = path.join(tmp, "entry.tsx");
writeFileSync(
  entry,
  `import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, PathParamsContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { ArticlesLanding } from ${JSON.stringify(path.join(root, "src/components/articles-landing").replace(/\\/g, "/"))};
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const props = (window as unknown as { __P: never }).__P;
const errors: string[] = ((window as unknown as { __E: string[] }).__E = []);
hydrateRoot(document.getElementById("root")!, createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/articles" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams(location.search) as never }, createElement(ArticlesLanding, props))))), {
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
const compiler = await compile(readFileSync("src/app/globals.css", "utf8"), { base: path.join(root, "src/app"), onDependency: () => {} });
const css = compiler.build(new Scanner({ sources: [{ base: path.join(root, "src"), pattern: "**/*", negated: false }] }).scan());
const { THEME_INIT_SCRIPT } = await import("../src/lib/theme-script");
const livePage = await (await fetch("https://versesacross.com/articles")).text();
const htmlTag = /<html[^>]*>/.exec(livePage)?.[0] ?? "<html>";
const fontClasses = (/class="([^"]*)"/.exec(htmlTag)?.[1] ?? "").split(/\s+/).filter((c) => c && c !== "dark" && c !== "light").join(" ");
// the live stylesheets (fonts and all), less their rules for this page's own classes (al-*): the deployed ones would
// leak old rules into this preview of new ones
const sheetHrefs = ((/<head>([\s\S]*?)<\/head>/.exec(livePage)?.[1] ?? "").match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? []).map((l) => /href="([^"]+)"/.exec(l)?.[1] ?? "").filter(Boolean);
const liveCss: string[] = [];
for (const h of sheetHrefs) {
  const sheet = await (await fetch(new URL(h, "https://versesacross.com"))).text().catch(() => "");
  // (its relative font addresses made absolute: the rules now sit in the page, not in the sheet's folder)
  const sheetUrl = new URL(h, "https://versesacross.com");
  liveCss.push(
    sheet
      .replace(/[^{}]*\.al-[^{}]*\{[^{}]*\}/g, "")
      .replace(/url\((["']?)(?!data:|https?:|\/)([^)"']+)\1\)/g, (_m, q: string, u: string) => `url(${q}${new URL(u, sheetUrl).pathname}${q})`),
  );
}
const links = `<style>${liveCss.join("\n")}</style>`;
// Read history for ?__read=1: the newest eight articles and three doorways (otherwise none: the profile is reused)
const READ_SLUGS = [...PUBLISHED].sort((a, b) => (b.date || "").localeCompare(a.date || "")).filter((a) => !a.slug.startsWith("tradition-")).slice(0, 8).map((a) => a.slug).concat(["tradition-judaism", "tradition-buddhism", "tradition-shinto"]);
const readScript = (on: boolean) => (on ? `localStorage.setItem("va-article-read:v1", ${JSON.stringify(JSON.stringify(Object.fromEntries(READ_SLUGS.map((s) => [s, { medium: "2026-12-20" }]))))});` : `localStorage.removeItem("va-article-read:v1");`) + `localStorage.removeItem("va-articles-view:v1");`;
const page = (mode: "simple" | "adv", dark: boolean, read = false) => `<!doctype html><html lang="en" class="${fontClasses} antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${links}<script>${readScript(read)}</script><script>${THEME_INIT_SCRIPT}</script><script>document.documentElement.classList.toggle("dark",${dark});${mode === "simple" ? 'document.documentElement.setAttribute("data-mode","simple")' : 'document.documentElement.removeAttribute("data-mode")'}</script><style>${css}</style></head>
<body class="overflow-hidden"><div id="root">${body}</div><script>window.__P=${JSON.stringify(props).replace(/</g, "\\u003c")}</script><script type="module" src="/__bundle.js"></script></body></html>`;

// 5. serve it
const TYPES: Record<string, string> = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", "http://x");
  if (u.pathname === "/articles" || u.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page(u.searchParams.get("__mode") === "simple" ? "simple" : "adv", u.searchParams.get("__dark") !== "0", u.searchParams.get("__read") === "1"));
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
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
console.log("serving", base + "/articles");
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
  if (msg.method === "Runtime.consoleAPICalled" && msg.params?.type === "error") logs.push(`console.error: ${(msg.params.args ?? []).map((a) => a.value ?? a.description).join(" ")}`.slice(0, 400));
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
const D1440: View = { name: "desk1440", w: 1440, h: 900, phone: false };
const D1280: View = { name: "desk1280", w: 1280, h: 800, phone: false };
async function open(v: View, url: string, settle = 1800) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: v.phone });
  // light or dark: with nothing saved, the site follows prefers-color-scheme (theme-script.ts) and so do its own
  // components after hydration, so the page's own toggle alone isn't enough: the browser has to prefer it too
  const light = new URL(url).searchParams.get("__dark") === "0";
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: light ? "light" : "dark" }] });
  await cdp("Page.navigate", { url });
  await sleep(settle);
  await evalJs(`new Promise((ok) => { let n = 0; const t = setInterval(() => { if (window.__H || ++n > 40) { clearInterval(t); ok(1); } }, 100); })`).catch(() => 0);
  await sleep(900);
}
const SCROLLER = `(document.querySelector("main.overflow-y-auto") || document.scrollingElement)`;
const height = () => evalJs<number>(`${SCROLLER}.scrollHeight`);
async function shot(file: string, v: View, tall?: number) {
  // (lazy paintings in a scrolled box don't always load in headless Edge: load them all for the picture)
  await evalJs(`document.querySelectorAll("img[loading=lazy]").forEach((i) => { i.loading = "eager"; })`);
  if (tall) await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: tall, deviceScaleFactor: 1, mobile: v.phone });
  await sleep(700);
  const r = await cdp<{ data: string }>("Page.captureScreenshot", { format: "png" });
  writeFileSync(path.join(outDir, file), Buffer.from(r.data, "base64"));
  if (tall) await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  console.log("  shot", file);
}
/** The first article on the page (the feature, else the first card): its top, in the first screen. */
const firstArticleTop = () =>
  evalJs<number>(`(() => { const e = document.querySelector('section[aria-labelledby="newest-article"]') || document.querySelector("main ul li a[href^='/articles/']")?.closest("li"); return e ? Math.round(e.getBoundingClientRect().top) : -1; })()`);
const report: Record<string, unknown> = {};
const fails: string[] = [];
mkdirSync(outDir, { recursive: true });

// --tabs: the two-tab design only (scripts/lib/tab-check.ts)
if (args.includes("--tabs")) {
  const { tabCheck } = await import("./lib/tab-check");
  const t = await tabCheck({ cdp: cdp as never, evalJs, sleep, open: (u: string) => open(D1440, u, 2500) }, `${base}/articles?__mode=adv`, "/articles");
  console.log(JSON.stringify(t.report, null, 2));
  console.log(t.fails.length ? `TABS: ${t.fails.length} FAILED\n - ${t.fails.join("\n - ")}` : "TABS: all checks pass");
  ws.close();
  edge.kill();
  server.close();
  process.exit(t.fails.length ? 1 : 0);
}

for (const v of [D1440, D1280, PHONE]) {
  await open(v, `${base}/articles?__mode=${v.phone ? "simple" : "adv"}`);
  report[`${v.name}-first-article-top`] = await firstArticleTop();
  report[`${v.name}-height`] = await height();
  const errs = await evalJs<string[]>("window.__E || ['no hydration']");
  report[`${v.name}-hydration-errors`] = errs;
  if (errs.length) fails.push(`${v.name}: hydration errors`);
  report[`${v.name}-logs`] = logs.splice(0);
  report[`${v.name}-sideways`] = await evalJs<string>(`(() => { const m = ${SCROLLER}; return m.scrollWidth + "/" + m.clientWidth; })()`);
  const [sw, cw] = String(report[`${v.name}-sideways`]).split("/").map(Number);
  if (sw > cw + 1) fails.push(`${v.name}: scrolls sideways`);
  await shot(`${v.name}.png`, v);
  if (v.name !== "desk1280") await shot(`${v.name}-tall.png`, v, Math.min(await height(), v.phone ? 4000 : 3600));
  // the depth links: on one line? (each card's row of depth links)
  report[`${v.name}-depth-rows`] = await evalJs<string>(`(() => { const rows = [...document.querySelectorAll("main li")].map((li) => [...li.querySelectorAll("a[href*='?depth=']")]).filter((a) => a.length > 1); const lines = rows.map((as) => new Set(as.map((a) => Math.round(a.getBoundingClientRect().top))).size); const short = rows.filter((as, i) => lines[i] > 1).map((as) => Math.round(as.reduce((w, a) => w + a.getBoundingClientRect().width + 5, -5)) + "/" + Math.round(as[0].parentElement.clientWidth)); return rows.length + " cards with depth links; on 1 line: " + lines.filter((n) => n === 1).length + "; most lines: " + Math.max(0, ...lines) + (short.length ? "; wrapped need/have px: " + short.join(" ") : ""); })()`);
  // the vine drawn (newest first)
  report[`${v.name}-vines`] = await evalJs<number>(`document.querySelectorAll("main svg [data-stem]").length / 3`);
}

// sorting by volume and by tradition (desk 1440): the vine stays, groups apart
for (const s of ["volume", "tradition"]) {
  await open(D1440, `${base}/articles?__mode=adv`);
  await evalJs(`(() => { const sel = document.querySelector('select[aria-label="Order"]'); sel.value = "${s}"; sel.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await sleep(2500);
  report[`sort-${s}-vines`] = await evalJs<number>(`document.querySelectorAll("main svg [data-stem]").length / 3`);
  report[`sort-${s}-groups`] = await evalJs<number>(`document.querySelectorAll("main section[aria-labelledby^='group-']").length`);
  await evalJs(`(() => { const g = document.querySelector("main section[aria-labelledby^='group-']"); if (g) { g.scrollIntoView({ block: "start" }); ${SCROLLER}.scrollTop -= 110; } })()`);
  await sleep(2500);
  await shot(`sort-${s}.png`, D1440);
  await evalJs(`${SCROLLER}.scrollTop = 0`);
  await shot(`sort-${s}-tall.png`, D1440, Math.min(await height(), 5200));
}

// hover a card (desk 1440)
await open(D1440, `${base}/articles?__mode=adv`);
await evalJs(`(() => { const ul = document.querySelector("main ul[aria-label*='newest first']"); ul && ul.scrollIntoView({ block: "start" }); ${SCROLLER}.scrollTop -= 40; })()`);
await sleep(3500);
const hb = await evalJs<{ x: number; y: number } | null>(`(() => { const li = document.querySelector("main ul[aria-label*='newest first'] > li"); if (!li) return null; const r = li.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 60 }; })()`);
if (hb) {
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: hb.x, y: hb.y });
  await sleep(600);
  await shot("hover-card.png", D1440);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 2, y: 2 });
}
// hover a tradition doorway
const tb = await evalJs<{ x: number; y: number } | null>(`(() => { ${SCROLLER}.scrollTop = 0; const a = document.querySelector("#traditions")?.closest("section")?.querySelector("a[href^='/articles/tradition-']"); if (!a) return null; const r = a.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
if (tb) {
  await sleep(300);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: tb.x, y: tb.y });
  await sleep(600);
  await shot("hover-doorway.png", D1440);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 2, y: 2 });
}

// the search glitch (hub e81cf735): click into the search, type "love", then clear it, and press Escape
for (const v of [D1440, PHONE]) {
  await open(v, `${base}/articles?__mode=${v.phone ? "simple" : "adv"}`);
  const top = () => evalJs<number>(`Math.round(document.querySelector('input[aria-label="Search articles"]').getBoundingClientRect().top)`);
  const box = () => evalJs<string>(`(() => { const t = document.getElementById("traditions"); return t ? "box h=" + Math.round(t.closest("section").getBoundingClientRect().height) : "no box"; })()`);
  await evalJs(`document.querySelector('input[aria-label="Search articles"]').focus()`);
  await sleep(300);
  const steps: string[] = [`focus: input top ${await top()}, ${await box()}`];
  const tops = [await top()];
  await cdp("Input.insertText", { text: "love" });
  await sleep(700);
  tops.push(await top());
  steps.push(`typed love: input top ${tops[1]}, ${await box()}, ${await evalJs<number>(`document.querySelectorAll("main li a[href^='/articles/']:not([href*='?depth='])").length`)} article links`);
  if (v.name === "desk1440") await shot("search-typed.png", v);
  for (let i = 0; i < 4; i++) {
    await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
    await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
    await sleep(120);
  }
  await sleep(700);
  tops.push(await top());
  steps.push(`deleted: input top ${tops[2]}, ${await box()}`);
  if (v.name === "desk1440") await shot("search-cleared.png", v);
  await cdp("Input.insertText", { text: "love" });
  await sleep(600);
  tops.push(await top());
  await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(700);
  tops.push(await top());
  steps.push(`typed again ${tops[3]}, then Escape: input top ${tops[4]}, value "${await evalJs<string>(`document.querySelector('input[aria-label="Search articles"]').value`)}", ${await box()}, focus ${await evalJs<string>("document.activeElement && document.activeElement.getAttribute('aria-label')")}`);
  if (v.name === "desk1440") await shot("search-escaped.png", v);
  report[`search-${v.name}`] = steps;
  const moved = Math.max(...tops) - Math.min(...tops);
  report[`search-${v.name}-input-moved-px`] = moved;
  if (moved > 2) fails.push(`${v.name}: the search box moved ${moved}px while searching`);
}

// light mode, desktop: the top, and both groupings
await open(D1440, `${base}/articles?__mode=adv&__dark=0`);
report["light-is-light"] = await evalJs<string>(`(document.documentElement.classList.contains("dark") ? "dark" : "light") + " " + getComputedStyle(document.querySelector("main")).backgroundColor`);
if (!String(report["light-is-light"]).startsWith("light")) fails.push("light mode didn't come out light");
await shot("desk1440-light.png", D1440);
for (const s of ["volume", "tradition"]) {
  await open(D1440, `${base}/articles?__mode=adv&__dark=0`);
  await evalJs(`(() => { const sel = document.querySelector('select[aria-label="Order"]'); sel.value = "${s}"; sel.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  await sleep(2500);
  await evalJs(`(() => { const g = document.querySelector("main section[aria-labelledby^='group-']"); if (g) { g.scrollIntoView({ block: "start" }); ${SCROLLER}.scrollTop -= 110; } })()`);
  await sleep(2500);
  await shot(`sort-${s}-light.png`, D1440);
  await evalJs(`${SCROLLER}.scrollTop = 0`);
  await shot(`sort-${s}-light-tall.png`, D1440, Math.min(await height(), 5200));
}
// the depth links at in-between widths (2 columns at 700, 3 at 1024)
for (const w of [1024, 700]) {
  const v: View = { name: `w${w}`, w, h: 900, phone: false };
  await open(v, `${base}/articles?__mode=adv`);
  report[`w${w}-depth-rows`] = await evalJs<string>(`(() => { const rows = [...document.querySelectorAll("main li")].map((li) => [...li.querySelectorAll("a[href*='?depth=']")]).filter((a) => a.length > 1); const lines = rows.map((as) => new Set(as.map((a) => Math.round(a.getBoundingClientRect().top))).size); return rows.length + " cards; on 1 line: " + lines.filter((n) => n === 1).length; })()`);
  await shot(`w${w}.png`, v);
}
// the phone strip: tab order follows what is seen (row by row)
await open(PHONE, `${base}/articles?__mode=simple`);
report["phone-strip-order"] = await evalJs<string>(`(() => { const as = [...document.querySelectorAll(".al-doors a")]; const pos = as.map((a) => { const r = a.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.left)]; }); let ok = true; for (let i = 1; i < pos.length; i++) if (pos[i][0] < pos[i - 1][0] - 2 || (Math.abs(pos[i][0] - pos[i - 1][0]) <= 2 && pos[i][1] < pos[i - 1][1])) ok = false; return (ok ? "reading order" : "NOT reading order") + ", " + new Set(pos.map((p) => p[0])).size + " rows"; })()`);
if (!String(report["phone-strip-order"]).startsWith("reading")) fails.push("phone strip: tab order isn't the order seen");

/* ---------- round 2 (hub e81cf735) ---------- */
// the first article high, the doorways in two rows, the wash, no Study lab pill (desktop)
for (const v of [D1440, D1280]) {
  await open(v, `${base}/articles?__mode=adv`);
  const top = await firstArticleTop();
  report[`r2-${v.name}-first-article-top`] = top;
  if (v === D1440 && (top < 0 || top > 700)) fails.push(`${v.name}: the first article starts at ${top}px (want under 700)`);
  const rows = await evalJs<number>(`new Set([...document.querySelectorAll(".al-doors a")].map((a) => Math.round(a.getBoundingClientRect().top))).size`);
  report[`r2-${v.name}-doorway-rows`] = rows;
  if (rows !== 2) fails.push(`${v.name}: the doorways take ${rows} rows (want 2)`);
  report[`r2-${v.name}-doorway-tile`] = await evalJs<string>(`(() => { const a = document.querySelector(".al-doors a"); const i = a.querySelector(".al-door-art").getBoundingClientRect(); const r = a.getBoundingClientRect(); return Math.round(r.width) + "x" + Math.round(r.height) + ", painting " + Math.round(i.width) + "x" + Math.round(i.height); })()`);
  report[`r2-${v.name}-box-height`] = await evalJs<number>(`Math.round(document.getElementById("traditions").closest("section").getBoundingClientRect().height)`);
}
{
  const txt = await evalJs<string>(`document.querySelector("main").innerText`);
  if (/hands-on tools for going deeper/i.test(txt)) fails.push("the Study lab pill is still on the page");
  report["r2-wash"] = await evalJs<string>(`(() => { const w = document.querySelector(".al-wash"); return w ? Math.round(w.getBoundingClientRect().height) + "px, " + (getComputedStyle(w).backgroundImage.split("radial-gradient").length - 1) + " gradients" : "none"; })()`);
  if (report["r2-wash"] === "none") fails.push("no background wash");
}

// "About each one": opens in place (no navigation), 20 lines and a link to /traditions; Escape closes it, focus back
for (const v of [D1440, PHONE]) {
  await open(v, `${base}/articles?__mode=${v.phone ? "simple" : "adv"}`);
  const btn = `document.getElementById("traditions").closest("section").querySelector("button[aria-controls]")`;
  report[`r2-${v.name}-about-closed`] = await evalJs<string>(`(() => { const b = ${btn}; const p = document.getElementById(b.getAttribute("aria-controls")); return b.getAttribute("aria-expanded") + " " + (p.hidden ? "hidden" : "shown") + ", " + p.querySelectorAll("a[href^='/articles/tradition-']").length + " doorway links and " + p.querySelectorAll("a[href='/traditions']").length + " to /traditions in the HTML"; })()`);
  const bb = await evalJs<{ x: number; y: number }>(`(() => { const r = ${btn}.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await cdp("Input.dispatchMouseEvent", { type: "mousePressed", x: bb.x, y: bb.y, button: "left", clickCount: 1 });
  await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x: bb.x, y: bb.y, button: "left", clickCount: 1 });
  await sleep(700);
  const opened = await evalJs<string>(`(() => { const b = ${btn}; const p = document.getElementById(b.getAttribute("aria-controls")); return location.pathname + " " + b.getAttribute("aria-expanded") + " " + (p.hidden ? "hidden" : "shown") + " h=" + Math.round(p.getBoundingClientRect().height) + " items=" + p.querySelectorAll("li").length; })()`);
  report[`r2-${v.name}-about-open`] = opened;
  if (!/^\/articles true shown/.test(opened) || !/items=20/.test(opened)) fails.push(`${v.name}: About each one didn't open in place (${opened})`);
  await evalJs(`(() => { const s = document.getElementById("traditions").closest("section"); s.scrollIntoView({ block: "start" }); ${SCROLLER}.scrollTop -= 16; })()`);
  await sleep(500);
  await shot(`${v.name}-traditions-open.png`, v);
  if (v === D1440) await shot(`${v.name}-traditions-open-tall.png`, v, 1500);
  await evalJs(`document.getElementById(${btn}.getAttribute("aria-controls")).querySelector("a").focus()`);
  await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(400);
  const closed = await evalJs<string>(`(() => { const b = ${btn}; return b.getAttribute("aria-expanded") + " " + (document.activeElement === b ? "focus on the button" : "focus elsewhere"); })()`);
  report[`r2-${v.name}-about-escape`] = closed;
  if (closed !== "false focus on the button") fails.push(`${v.name}: Escape didn't close About each one (${closed})`);
  // Escape with the focus still on the button (Fable's note): open it from the keyboard, then Escape at once
  await evalJs(`${btn}.focus()`);
  await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await sleep(400);
  const reopened = await evalJs<string>(`${btn}.getAttribute("aria-expanded")`);
  await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(400);
  const onBtn = `${reopened} -> ${await evalJs<string>(`${btn}.getAttribute("aria-expanded")`)}`;
  report[`r2-${v.name}-about-escape-on-button`] = onBtn;
  if (onBtn !== "true -> false") fails.push(`${v.name}: Escape on the button didn't close the panel (${onBtn})`);
}

// "✓ Read" on the card's top line, centred with the volume and the date, at every width (Read history set)
const readLine = `(() => { const out = []; for (const b of document.querySelectorAll("main .al-read")) { const line = b.parentElement; const r = b.getBoundingClientRect(); const v = line.querySelector(".al-meta-vol").getBoundingClientRect(); const d = line.querySelector(".al-meta-date"); const dr = d ? d.getBoundingClientRect() : v; const c = (x) => x.top + x.height / 2; out.push({ off: Math.max(Math.abs(c(r) - c(v)), Math.abs(c(r) - c(dr))), lineH: line.getBoundingClientRect().height, right: Math.round(line.getBoundingClientRect().right - r.right), clipped: line.scrollWidth > line.clientWidth + 1 }); } return out; })()`;
for (const w of [1440, 1280, 1024, 820, 700, 390]) {
  const v: View = w === 390 ? PHONE : { name: `w${w}`, w, h: 900, phone: false };
  await open(v, `${base}/articles?__mode=${v.phone ? "simple" : "adv"}&__read=1`);
  const r = await evalJs<{ off: number; lineH: number; right: number; clipped: boolean }[]>(readLine);
  const worst = r.reduce((m, x) => Math.max(m, x.off), 0);
  const tallest = r.reduce((m, x) => Math.max(m, x.lineH), 0);
  report[`r2-read-${w}`] = `${r.length} Read marks; centres off by at most ${worst.toFixed(1)}px; line at most ${Math.round(tallest)}px tall; ${r.filter((x) => x.right <= 1).length} at the line's right end; ${r.filter((x) => x.clipped).length} clipped`;
  if (!r.length) fails.push(`${w}: no Read marks with Read history set`);
  if (worst > 1.5 || tallest > 24 || r.some((x) => x.clipped)) fails.push(`${w}: a Read mark is off its line (${report[`r2-read-${w}`]})`);
  if (w === 1440 || w === 390) {
    await evalJs(`(() => { const b = document.querySelectorAll("main ul[aria-label*='newest first'] .al-read")[0]; b && b.closest("li").scrollIntoView({ block: "center" }); })()`);
    await sleep(1500);
    await shot(`read-${v.name}.png`, v);
  }
}

// the search synopsis: "love", hover (or focus) a result: the sentence from the article's own text, the word marked;
// its text fetched once, only for the card pointed at
for (const v of [D1440, PHONE]) {
  await open(v, `${base}/articles?__mode=${v.phone ? "simple" : "adv"}`);
  await evalJs(`document.querySelector('input[aria-label="Search articles"]').focus()`);
  await cdp("Input.insertText", { text: "love" });
  await sleep(900);
  const n = await evalJs<number>(`document.querySelectorAll("main ul[aria-label*='newest first'] > li").length`);
  report[`r2-search-${v.name}-results`] = n;
  const fetched = () => evalJs<string[]>(`performance.getEntriesByType("resource").map((e) => e.name).filter((u) => u.includes("/articles/text/")).map((u) => u.split("/").pop())`);
  report[`r2-search-${v.name}-texts-before-hover`] = await fetched();
  await evalJs(`(() => { const ul = document.querySelector("main ul[aria-label*='newest first']"); ul.scrollIntoView({ block: "start" }); ${SCROLLER}.scrollTop -= 90; })()`);
  await sleep(1200);
  if (!v.phone) {
    const hb2 = await evalJs<{ x: number; y: number }>(`(() => { const li = document.querySelector("main ul[aria-label*='newest first'] > li"); const r = li.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 80 }; })()`);
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: hb2.x, y: hb2.y });
    await sleep(1400);
  } else await sleep(1200);
  const syn = await evalJs<{ text: string; from: string; marks: string[]; opacity: string; position: string }[]>(`[...document.querySelectorAll("main .al-syn")].map((e) => ({ text: e.innerText.replace(/\\s+/g, " ").slice(0, 260), from: e.dataset.from || "", marks: [...e.querySelectorAll("mark")].map((m) => m.textContent), opacity: getComputedStyle(e).opacity, position: getComputedStyle(e).position }))`);
  report[`r2-search-${v.name}-synopses`] = syn.slice(0, 6);
  report[`r2-search-${v.name}-texts-after`] = await fetched();
  report[`r2-search-${v.name}-hover-media`] = await evalJs<string>(`matchMedia("(hover: none)").matches ? "hover: none" : "hover: hover"`);
  if (!syn.length || !syn[0].marks.some((m) => /love/i.test(m))) fails.push(`${v.name}: the first result has no synopsis with "love" marked`);
  if (!v.phone && (syn[0].from !== "text" || syn[0].opacity !== "1")) fails.push(`${v.name}: the hovered card's synopsis isn't the article's sentence, shown (${syn[0].from}, opacity ${syn[0].opacity})`);
  if (!v.phone && syn.slice(1).some((x) => x.opacity !== "0")) fails.push(`${v.name}: a card not hovered shows its synopsis`);
  await shot(`search-hover-${v.name}.png`, v);
  if (!v.phone) {
    // keyboard: Tab onto the second card's title shows its synopsis too
    await evalJs(`document.querySelectorAll("main ul[aria-label*='newest first'] > li a.al-title")[1]?.focus()`);
    await sleep(1200);
    report["r2-search-focus"] = await evalJs<string>(`(() => { const li = document.querySelectorAll("main ul[aria-label*='newest first'] > li")[1]; const e = li && li.querySelector(".al-syn"); return e ? getComputedStyle(e).opacity + " " + (e.dataset.from || "") + ": " + e.innerText.replace(/\\s+/g, " ").slice(0, 160) : "none"; })()`);
    if (!/^1 text/.test(String(report["r2-search-focus"]))) fails.push(`keyboard focus doesn't show the synopsis (${report["r2-search-focus"]})`);
  }
}
// the pointer already resting where the first result will be, then a search (Fable's note): no pointerenter comes,
// yet the card under it must still fetch its text and leave "Finding…"
{
  await open(D1440, `${base}/articles?__mode=adv`);
  await evalJs(`(() => { const ul = document.querySelector("main ul[aria-label*='newest first']"); ul.scrollIntoView({ block: "start" }); ${SCROLLER}.scrollTop -= 90; })()`);
  await sleep(800);
  const p0 = await evalJs<{ x: number; y: number }>(`(() => { const r = document.querySelector("main ul[aria-label*='newest first'] > li").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 80 }; })()`);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: p0.x, y: p0.y });
  await sleep(300);
  await evalJs(`(() => { const i = document.querySelector('input[aria-label="Search articles"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(i, "love"); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
  await sleep(1800);
  const under = await evalJs<string>(`(() => { const li = [...document.querySelectorAll("main ul[aria-label*='newest first'] > li")].find((l) => l.matches(":hover")); const e = li && li.querySelector(".al-syn"); return e ? (e.dataset.from || "none") + ": " + e.innerText.replace(/\\s+/g, " ").slice(0, 120) : "no hovered card"; })()`);
  report["r2-search-pointer-resting"] = under;
  if (/Finding where/.test(under)) fails.push(`the card under a resting pointer stays on "Finding…" (${under})`);
}
// light mode, the top
await open(D1440, `${base}/articles?__mode=adv&__dark=0&__read=1`);
await shot("desk1440-light-read.png", D1440);
report.fails = fails;
console.log(JSON.stringify(report, null, 2));
ws.close();
edge.kill();
server.close();
process.exit(fails.length ? 1 : 0);
