// A hydrated local preview of Home (the app's home page: /read, and "/" once the page is in the browser), as
// scripts/preview-articles.mts does for the Articles landing: no dev server and no full build (`next build` needs
// ~11-16 GB on this shared PC). Renders src/components/home-page.tsx inside the app's frame (src/components/app-shell.tsx,
// as src/app/read/(app)/layout.tsx does) to HTML with react-dom/server, bundles the same tree with esbuild and hydrates
// it, compiles our Tailwind from the sources, and serves it with public/ (the paintings) on 127.0.0.1; anything else
// (the verse of the day's data, …) is fetched from the live site. Then headless Edge over the DevTools protocol: the
// page's height at 390, 1280 and 1440, screenshots (dark and light, a first visit and a returning reader), hydration
// errors, sideways scrolling, and (after the makeover) the "Go deeper" strip and every entry point Home must keep.
//   npx tsx scripts/preview-home.mts [outDir]        (default docs/home-refresh-shots/after)
//   npx tsx scripts/preview-home.mts --serve         (just serve, for a look by hand)
// A returning reader (?__back=1): John 3 as the last place read, the one-time notes already seen; a first visit
// (?__back=0): nothing saved but the mode. ?__mode=simple|adv picks the mode; ?__dark=0 is light mode (with
// prefers-color-scheme emulated to match, as the site follows it when nothing is saved).
// Prints a JSON report; exits 1 when a check fails.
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
const outDir = args.filter((a) => !a.startsWith("--"))[0] ?? "docs/home-refresh-shots/after";
const tmp = path.join(os.tmpdir(), "va-preview-home");
mkdirSync(tmp, { recursive: true });

// 1. the server's HTML: Home inside the app's frame, inside a stand-in router (as /read)
const { AppShell } = await import("../src/components/app-shell");
const { HomePage } = await import("../src/components/home-page");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const body = renderToString(
  createElement(
    AppRouterContext.Provider,
    { value: router as never },
    createElement(
      PathnameContext.Provider,
      { value: "/read" },
      createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, createElement(AppShell, null, createElement(HomePage)))),
    ),
  ),
);

// and "/": the site's address (src/app/page.tsx): the plain Home first, then (root-home.tsx) the app's Home after mount
const { default: Root } = await import("../src/app/page");
const rootBody = renderToString(
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, Root())))),
);

// 2. the same tree for the browser, hydrating that HTML
const entry = path.join(tmp, "entry.tsx");
const src = (p: string) => JSON.stringify(path.join(root, p).replace(/\\/g, "/"));
writeFileSync(
  entry,
  `import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, PathParamsContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { AppShell } from ${src("src/components/app-shell")};
import { HomePage } from ${src("src/components/home-page")};
import Root from ${src("src/app/page")};
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const errors: string[] = ((window as unknown as { __E: string[] }).__E = []);
const at = location.pathname === "/" ? "/" : "/read";
const tree = at === "/" ? Root() : createElement(AppShell, null, createElement(HomePage));
hydrateRoot(document.getElementById("root")!, createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: at }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, tree)))), {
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

// 3. our CSS, compiled from the sources as the build would
const compiler = await compile(readFileSync("src/app/globals.css", "utf8"), { base: path.join(root, "src/app"), onDependency: () => {} });
const css = compiler.build(new Scanner({ sources: [{ base: path.join(root, "src"), pattern: "**/*", negated: false }] }).scan());
const { THEME_INIT_SCRIPT } = await import("../src/lib/theme-script");
const livePage = await (await fetch("https://versesacross.com/articles")).text();
const htmlTag = /<html[^>]*>/.exec(livePage)?.[0] ?? "<html>";
const fontClasses = (/class="([^"]*)"/.exec(htmlTag)?.[1] ?? "").split(/\s+/).filter((c) => c && c !== "dark" && c !== "light").join(" ");
// the live stylesheets (for the fonts), less their rules for Home's own classes (hm-*): deployed ones would leak in
const sheetHrefs = ((/<head>([\s\S]*?)<\/head>/.exec(livePage)?.[1] ?? "").match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? []).map((l) => /href="([^"]+)"/.exec(l)?.[1] ?? "").filter(Boolean);
const liveCss: string[] = [];
for (const h of sheetHrefs) {
  const sheetUrl = new URL(h, "https://versesacross.com");
  const sheet = await (await fetch(sheetUrl)).text().catch(() => "");
  liveCss.push(sheet.replace(/[^{}]*\.hm-[^{}]*\{[^{}]*\}/g, "").replace(/url\((["']?)(?!data:|https?:|\/)([^)"']+)\1\)/g, (_m, q: string, u: string) => `url(${q}${new URL(u, sheetUrl).pathname}${q})`));
}
const links = `<style>${liveCss.join("\n")}</style>`;

/** What this device has saved: the mode always; a returning reader also John 3 and the one-time notes seen. */
function seed(mode: "simple" | "advanced", back: boolean, palette = "") {
  const settings: Record<string, unknown> = { uiMode: mode, coloursNewsSeen: true, ...(palette ? { uiPalette: palette } : {}) };
  if (back) Object.assign(settings, { scripturesAsked: true, tabs: ["bible/jhn/3"], tabsRecent: ["bible"] });
  const set = (k: string, v: unknown) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(typeof v === "string" ? v : JSON.stringify(v))});`;
  return (
    "localStorage.clear();sessionStorage.clear();" +
    set("gs:settings:v1", settings) +
    set("va-tour:v1", "done") +
    (back ? set("va-last-place:v1", { scriptures: { k: "bible/jhn/3", at: Date.now() - 86_400_000 } }) + set("va-simple-headsup:v1", "1") : "")
  );
}
const page = (mode: "simple" | "advanced", dark: boolean, back: boolean, palette = "", html = body) => `<!doctype html><html lang="en" class="${fontClasses} antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${links}<script>${seed(mode, back, palette)}</script><script>${THEME_INIT_SCRIPT}</script><script>document.documentElement.classList.toggle("dark",${dark});</script><style>${css}</style></head>
<body class="overflow-hidden"><div id="root">${html}</div><script type="module" src="/__bundle.js"></script></body></html>`;

// 4. serve it
const TYPES: Record<string, string> = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", "http://x");
  if (u.pathname === "/read" || u.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page(u.searchParams.get("__mode") === "simple" ? "simple" : "advanced", u.searchParams.get("__dark") !== "0", u.searchParams.get("__back") === "1", u.searchParams.get("__pal") ?? "", u.pathname === "/" ? rootBody : body));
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
console.log("serving", base + "/read");
if (serveOnly) await new Promise(() => {});

// 5. headless Edge over the DevTools protocol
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
const PHONE: View = { name: "phone390", w: 390, h: 844, phone: true };
const D1440: View = { name: "desk1440", w: 1440, h: 900, phone: false };
const D1280: View = { name: "desk1280", w: 1280, h: 800, phone: false };
async function open(v: View, url: string, settle = 2200) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: v.phone });
  const light = new URL(url).searchParams.get("__dark") === "0";
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: light ? "light" : "dark" }] });
  await cdp("Page.navigate", { url });
  await sleep(settle);
  await evalJs(`new Promise((ok) => { let n = 0; const t = setInterval(() => { if (window.__H || ++n > 40) { clearInterval(t); ok(1); } }, 100); })`).catch(() => 0);
  await sleep(1200);
}
/** Home's own scroller: the nearest scrolling box around its h1. */
const SCROLLER = `((() => { let e = document.querySelector("h1"); while (e && e !== document.body) { const s = getComputedStyle(e); if (/(auto|scroll)/.test(s.overflowY)) return e; e = e.parentElement; } return document.scrollingElement; })())`;
const height = () => evalJs<number>(`${SCROLLER}.scrollHeight`);
async function shot(file: string, v: View, tall?: number) {
  await evalJs(`document.querySelectorAll("img[loading=lazy]").forEach((i) => { i.loading = "eager"; })`);
  if (tall) {
    // (the frame is the window's height: make the window as tall as Home's content, for one picture of all of it)
    await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: tall, deviceScaleFactor: 1, mobile: v.phone });
  }
  await sleep(900);
  const r = await cdp<{ data: string }>("Page.captureScreenshot", { format: "png" });
  writeFileSync(path.join(outDir, file), Buffer.from(r.data, "base64"));
  if (tall) await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  console.log("  shot", file);
}
const report: Record<string, unknown> = {};
const fails: string[] = [];
mkdirSync(outDir, { recursive: true });

/** The bottom of Home (my brother, hub 44c5dfa9: About and Send feedback last, in their own section): the last screen,
 * scrolled to the end, on a computer and a phone, Advanced and Simple, light. `--bottom-only [outDir]`: just these. */
async function bottomShots(prefix = "bottom") {
  for (const [v, mode] of [[D1440, "adv"], [PHONE, "simple"], [PHONE, "adv"]] as const) {
    await open(v, `${base}/read?__mode=${mode}&__back=1&__dark=0`);
    await evalJs(`(() => { const s = ${SCROLLER}; s.scrollTop = s.scrollHeight; })()`);
    await sleep(400);
    await shot(`${prefix}-${v.name}-${mode}.png`, v);
  }
}
if (args.includes("--bottom-only")) {
  await bottomShots();
  ws.close();
  edge.kill();
  server.close();
  process.exit(0);
}

/** The ways in Home must keep (by a link's address or a control's words), checked in each view. */
const KEEP = `(() => {
  const main = document.querySelector("h1").closest("div[class*='overflow-y-auto']") || document.body;
  const hrefs = [...main.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"));
  const text = main.innerText.replace(/\\s+/g, " ");
  const has = (h) => hrefs.some((x) => x === h || x.startsWith(h + "#") || x.startsWith(h + "?"));
  return {
    themes: has("/themes"), articles: has("/articles"), studyLab: has("/study-lab"), scriptures: has("/scriptures"),
    bibleHistory: has("/bible-history"), differences: has("/differences"), about: has("/about"),
    read: hrefs.some((x) => x.startsWith("/read/")),
    continueOrStart: /Continue reading|Start reading/.test(text), verseOfDay: !!main.querySelector("#home-today"),
    mode: !!main.querySelector("#home-mode-switch"), tour: /tour/i.test(text), suggestions: /Suggest/i.test(text),
    feedback: /Send feedback/.test(text), plans: /reading plan/i.test(text),
  };
})()`;

for (const v of [D1440, D1280, PHONE]) {
  const mode = v.phone ? "simple" : "adv";
  for (const back of [false, true]) {
    for (const dark of back ? [true, false] : [true]) {
      const tag = `${v.name}${back ? "-back" : "-first"}${dark ? "" : "-light"}`;
      await open(v, `${base}/read?__mode=${mode}&__back=${back ? 1 : 0}&__dark=${dark ? 1 : 0}`);
      const h = await height();
      report[`${tag}-height`] = h;
      const errs = await evalJs<string[]>("window.__E || ['no hydration']");
      report[`${tag}-hydration-errors`] = errs;
      if (errs.length) fails.push(`${tag}: hydration errors`);
      const l = logs.splice(0).filter((x) => !/Failed to load resource|ERR_|net::/.test(x));
      if (l.length) report[`${tag}-logs`] = l;
      const sideways = await evalJs<string>(`(() => { const m = ${SCROLLER}; return m.scrollWidth + "/" + m.clientWidth; })()`);
      const [sw, cw] = sideways.split("/").map(Number);
      if (sw > cw + 1) fails.push(`${tag}: scrolls sideways (${sideways})`);
      if (back) {
        const cont = await evalJs<boolean>(`/Continue reading/.test(document.body.innerText)`);
        report[`${tag}-continue-shows`] = cont;
        if (!cont) fails.push(`${tag}: "Continue reading" missing for a returning reader`);
      }
      if (!dark) report[`${tag}-is-light`] = await evalJs<string>(`document.documentElement.classList.contains("dark") ? "dark" : "light"`);
      if (dark && !back) report[`${v.name}-keeps`] = await evalJs<Record<string, boolean>>(KEEP);
      await shot(`${tag}.png`, v);
      if (dark) await shot(`${tag}-tall.png`, v, Math.min(h + (v.phone ? 120 : 64), 6000));
    }
  }
}

// the Warm palette (where the Explore row shows: globals.css .trad-explore)
for (const v of [D1440, PHONE]) {
  await open(v, `${base}/read?__mode=${v.phone ? "simple" : "adv"}&__back=1&__pal=warm`);
  report[`${v.name}-warm-explore`] = await evalJs<boolean>(`(() => { const e = document.getElementById("home-explore"); return !!e && e.getClientRects().length > 0; })()`);
  await shot(`${v.name}-warm-tall.png`, v, Math.min((await height()) + (v.phone ? 120 : 64), 6000));
}

// Simple mode at desktop widths (no groups tile): Your reading's rows have no hole
/** Each row of Your reading's grid: how much of the grid's width its tiles fill (1 = no hole). */
const ROWS_FILLED = `(() => { const g = document.querySelector("#home-yours").closest("section").querySelector(".grid"); const W = g.getBoundingClientRect(); const kids = [...g.querySelectorAll(":scope > *")].flatMap((k) => getComputedStyle(k).display === "contents" ? [...k.children] : [k]).filter((k) => k.getClientRects().length); const rows = {}; for (const k of kids) { const r = k.getBoundingClientRect(); const t = Math.round(r.top); rows[t] = (rows[t] || 0) + r.width; } const gap = parseFloat(getComputedStyle(g).columnGap) || 0; return Object.values(rows).map((w) => Math.round(((w + gap * 2) / W.width) * 100) / 100); })()`;
for (const v of [D1280, D1440]) {
  for (const back of [false, true]) {
    const tag = `${v.name}-simple${back ? "-back" : "-first"}`;
    await open(v, `${base}/read?__mode=simple&__back=${back ? 1 : 0}`);
    const rows = await evalJs<number[]>(ROWS_FILLED);
    report[`${tag}-your-reading-rows-filled`] = rows;
    // (a row: its tiles' widths plus two gaps over the grid's width; a lone one-column tile in three columns is ~0.36)
    if (rows.some((r) => r < 0.97)) fails.push(`${tag}: a hole in Your reading (${rows.join(", ")})`);
    report[`${tag}-height`] = await height();
    await shot(`${tag}.png`, v);
    await shot(`${tag}-tall.png`, v, Math.min((await height()) + 64, 6000));
  }
}
// and Advanced, for comparison (three tiles in one row)
await open(D1440, `${base}/read?__mode=adv&__back=1`);
report["desk1440-adv-your-reading-rows-filled"] = await evalJs<number[]>(ROWS_FILLED);

// "/" (src/app/page.tsx + root-home.tsx): the plain Home hydrates, then the app's Home takes over with the title where it was
for (const v of [D1440, PHONE]) {
  const q = v.phone ? "__mode=simple&__back=1" : "__mode=adv&__back=0";
  await open(v, `${base}/?${q}`, 3000);
  const errs = await evalJs<string[]>("window.__E || ['no hydration']");
  report[`root-${v.name}-hydration-errors`] = errs;
  if (errs.length) fails.push(`root ${v.name}: hydration errors`);
  const appHome = await evalJs<boolean>(`!!document.getElementById("home-today")`);
  report[`root-${v.name}-app-home`] = appHome;
  if (!appHome) fails.push(`root ${v.name}: the app's Home didn't take over`);
  report[`root-${v.name}-h1-top`] = await evalJs<number>(`Math.round(document.querySelector("h1").getBoundingClientRect().top)`);
  await shot(`root-${v.name}.png`, v);
}
{
  // the plain Home's title where the app's will be (same frame, same classes): measured with script off
  await cdp("Emulation.setScriptExecutionDisabled", { value: true });
  for (const v of [D1440, PHONE]) {
    // (not open(): its wait for hydration would never end with script off)
    await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
    await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
    await cdp("Page.navigate", { url: `${base}/?__mode=${v.phone ? "simple" : "adv"}` });
    await sleep(2500);
    const top = await evalJs<number>(`Math.round(document.querySelector("h1").getBoundingClientRect().top)`).catch(() => -1);
    // (no script: the dark class from the page's own inline script isn't set either, so this shot is light)
    report[`root-${v.name}-plain-h1-top`] = top;
    const app = report[`root-${v.name}-h1-top`] as number;
    if (top >= 0 && Math.abs(top - app) > 2) fails.push(`root ${v.name}: the title moves ${top} -> ${app}px when the app takes over`);
    await shot(`root-${v.name}-plain.png`, v);
  }
  await cdp("Emulation.setScriptExecutionDisabled", { value: false });
}

// After the makeover: the Go deeper strip (three cards, each a painting, a line and its link) and no stray Themes tile
if (!args.includes("--before")) {
  for (const v of [D1440, PHONE]) {
    await open(v, `${base}/read?__mode=${v.phone ? "simple" : "adv"}&__back=1`);
    const g = await evalJs<{ cards: { href: string; img: boolean; line: string }[]; themesLinks: number } | null>(`(() => {
      const s = document.querySelector("#home-deeper")?.closest("section");
      if (!s) return null;
      const cards = [...s.querySelectorAll("li")].map((li) => ({ href: li.querySelector("a[href]")?.getAttribute("href") || "", img: !!li.querySelector("img"), line: (li.querySelector("p")?.textContent || "").trim() }));
      const main = document.querySelector("h1").closest("div[class*='overflow-y-auto']");
      const themesLinks = [...main.querySelectorAll("a[href='/themes'], a[href^='/themes#']")].length;
      return { cards, themesLinks };
    })()`);
    report[`${v.name}-go-deeper`] = g;
    const want = ["/articles", "/study-lab", "/themes"];
    if (!g) fails.push(`${v.name}: no Go deeper strip`);
    else {
      if (g.cards.map((c) => c.href).join() !== want.join()) fails.push(`${v.name}: Go deeper cards ${g.cards.map((c) => c.href).join()}`);
      if (g.cards.some((c) => !c.img || !c.line)) fails.push(`${v.name}: a Go deeper card lacks its painting or its line`);
      if (g.themesLinks !== 1) fails.push(`${v.name}: ${g.themesLinks} links to /themes on Home (want only the strip's)`);
    }
    // keyboard: every card reachable, 44px tall at least
    // (More's rows, the tiles' buttons and links, each Go deeper card (its link covers the card), the top's buttons (the
    // mode switch, the tour link), the Today card's links and buttons, a group card's)
    const small = await evalJs<string[]>(`[...document.querySelectorAll("[data-hm-target], .hm-tile a, .hm-tile button, .hm-deep, .hm-top-intro button, #home-today > a, #home-today > button, #home-today > div > a, #home-today > div > button, section[aria-label^='My group'] button")].filter((a) => a.getClientRects().length && a.getBoundingClientRect().height < 44).map((a) => a.textContent.trim().slice(0, 40))`);
    if (small.length) fails.push(`${v.name}: targets under 44px: ${small.join(" | ")}`);
  }
  // nothing dropped: every way in Home had before is still here, and the Study lab now too (Advanced desktop, and the
  // phone in Simple)
  for (const v of [D1440, PHONE]) {
    const k = report[`${v.name}-keeps`] as Record<string, boolean>;
    const missing = Object.entries(k).filter(([, on]) => !on).map(([key]) => key);
    if (missing.length) fails.push(`${v.name}: missing ${missing.join(", ")}`);
  }
}

// Explore's tiles with the traditions' paintings (my brother, hub af30dc19): each tile a painting (decorative, the
// tradition's doorway art) and the whole tile the link; a phone keeps them compact (a small picture beside the words,
// no taller than the old 96px tile); 44px at least; no sideways scroll; the painting still with reduced motion.
// Shown with every look but Classic (globals.css .trad-explore): Warm and Calm here, light and dark.
if (!args.includes("--before")) {
  const PHONE360: View = { name: "phone360", w: 360, h: 740, phone: true };
  const ART = (await import("../src/components/home-page")).TRADITION_ART;
  for (const v of [D1440, PHONE, PHONE360]) {
    for (const [pal, dark] of [["warm", false], ["warm", true], ["calm", false], ["calm", true]] as const) {
      if (v === PHONE360 && pal === "calm") continue;
      const tag = `explore-${v.name}-${pal}-${dark ? "dark" : "light"}`;
      await open(v, `${base}/read?__mode=${v.phone ? "simple" : "adv"}&__back=1&__pal=${pal}&__dark=${dark ? 1 : 0}`);
      // (open() sets the colour scheme alone; reduced motion on top of it, for the check below)
      await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: "reduce" }] });
      await sleep(300);
      const e = await evalJs<{ tiles: { trad: string; href: string; src: string; alt: string | null; h: number; imgH: number; links: number; cut: boolean }[]; still: boolean; sideways: boolean } | null>(`(() => {
        const s = document.getElementById("home-explore")?.closest("section");
        if (!s || !s.getClientRects().length) return null;
        const tiles = [...s.querySelectorAll("a[data-trad]")].map((a) => { const i = a.querySelector("img"); return { trad: a.getAttribute("data-trad"), href: a.getAttribute("href"), src: i ? i.getAttribute("src") : "", alt: i ? i.getAttribute("alt") : null, h: Math.round(a.getBoundingClientRect().height), imgH: i ? Math.round(i.parentElement.getBoundingClientRect().height) : 0, links: a.querySelectorAll("a").length, cut: [...a.querySelectorAll(".truncate")].some((n) => n.scrollWidth > n.clientWidth + 1) }; });
        const i = s.querySelector(".lab-zoom");
        const sc = ${SCROLLER};
        s.scrollIntoView({ block: "center" });
        return { tiles, still: !i || getComputedStyle(i).transitionDuration === "0s", sideways: document.documentElement.scrollWidth > innerWidth || sc.scrollWidth > sc.clientWidth + 1 };
      })()`);
      report[tag] = e;
      if (!e) {
        fails.push(`${tag}: no Explore row`);
        continue;
      }
      if (e.tiles.length < 4) fails.push(`${tag}: ${e.tiles.length} tiles`);
      for (const t of e.tiles) {
        if (t.src !== `/article-img/${ART[t.trad]}.webp`) fails.push(`${tag}: ${t.trad} has ${t.src}, not its doorway painting`);
        if (t.alt !== "") fails.push(`${tag}: ${t.trad}'s painting isn't marked decorative (alt="")`);
        if (t.h < 44) fails.push(`${tag}: ${t.trad} is ${t.h}px tall (under 44)`);
        if (v.phone && t.h > 96) fails.push(`${tag}: ${t.trad} is ${t.h}px tall on a phone (the old tile was 96)`);
        if (t.cut) fails.push(`${tag}: ${t.trad}'s name is cut off`);
        if (!/^\/read\//.test(t.href)) fails.push(`${tag}: ${t.trad} doesn't open the reader (${t.href})`);
      }
      if (!e.still) fails.push(`${tag}: the painting moves with reduced motion`);
      if (e.sideways) fails.push(`${tag}: scrolls sideways`);
      await shot(`${tag}.png`, v);
    }
  }
}

// the bottom of Home (hub 44c5dfa9): About and Send feedback are the last ways in on the page, in every view; the tour
// is in the first screen
if (!args.includes("--before")) {
  for (const [v, mode] of [[D1440, "adv"], [D1440, "simple"], [PHONE, "simple"], [PHONE, "adv"]] as const) {
    await open(v, `${base}/read?__mode=${mode}&__back=1&__dark=0`);
    const b = await evalJs<{ last: string[]; tourTop: number; vh: number; footH: number[] }>(`(() => {
      const main = document.querySelector("h1").closest("div[class*='overflow-y-auto']") || document.body;
      const all = [...main.querySelectorAll("a[href], button")].filter((e) => e.getClientRects().length);
      const tour = all.filter((e) => /Take (the|a 30-second) tour/.test(e.textContent))[0];
      const f = main.querySelector("footer");
      return { last: all.slice(-2).map((e) => e.textContent.trim()), tourTop: tour ? Math.round(tour.getBoundingClientRect().top) : -1, vh: innerHeight, footH: f ? [...f.querySelectorAll("a, button")].map((e) => Math.round(e.getBoundingClientRect().height)) : [] };
    })()`);
    const tag = `${v.name}-${mode}`;
    report[`${tag}-bottom`] = b;
    if (!(/^About /.test(b.last[0]) && b.last[1] === "Send feedback")) fails.push(`${tag}: the page doesn't end with About and Send feedback (${b.last.join(" | ")})`);
    if (b.footH.length !== 2 || b.footH.some((h) => h < 44)) fails.push(`${tag}: footer links under 44px (${b.footH.join()})`);
    if (b.tourTop < 0 || b.tourTop > b.vh * (v.phone ? 2 : 1.2)) fails.push(`${tag}: the tour isn't near the top (${b.tourTop}px; window ${b.vh}px)`);
  }
  await bottomShots();
}

// the phone must not get longer: against the heights saved by the --before run (docs/home-refresh-shots/before/report.json)
const beforeFile = path.join(path.dirname(outDir), "before", "report.json");
if (!args.includes("--before") && existsSync(beforeFile)) {
  const was = JSON.parse(readFileSync(beforeFile, "utf8")) as Record<string, unknown>;
  for (const k of Object.keys(report).filter((x) => x.startsWith("phone390") && x.endsWith("-height"))) {
    report[`${k}-before`] = was[k];
    if (typeof was[k] === "number" && (report[k] as number) > (was[k] as number)) fails.push(`${k}: ${report[k]}px, longer than before (${was[k]}px)`);
  }
}
report.fails = fails;
writeFileSync(path.join(outDir, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close();
edge.kill();
server.close();
process.exit(fails.length ? 1 : 0);
