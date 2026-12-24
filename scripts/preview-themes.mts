// A hydrated local preview of Themes (no dev server, no full build: `next build` needs ~11-16 GB on this shared PC).
// Copied from scripts/preview-echoes.mts. Renders /themes (src/components/themes-list.tsx ThemesIndex) and one theme
// page (src/components/theme-view.tsx ThemeToolPage, with the props src/app/themes/[id]/page.tsx computes) to HTML with
// react-dom/server, bundles the same components with esbuild and hydrates them in the browser, compiles our Tailwind
// from the sources, and serves it all on 127.0.0.1 with public/. Anything else (fonts, /_next) comes from the live
// site. Then it drives headless Edge over the DevTools protocol: page heights, checks and screenshots.
//   npx tsx scripts/preview-themes.mts [outDir] [--live]     (--live: measure the live pages too, for "before")
//   npx tsx scripts/preview-themes.mts --serve               (just serve, for a look by hand)
// (Study lab v3, docs/study-lab-design-v3.md 5.7; my brother, hub d8512f88.)
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { createElement, type ComponentType } from "react";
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
const tmp = path.join(os.tmpdir(), "va-preview-themes");
mkdirSync(tmp, { recursive: true });
const THEME = "forgiveness";

// 1. the props the server pages pass (src/app/themes/page.tsx, src/app/themes/[id]/page.tsx)
type TS = import("../src/lib/themes").ThemeSummary;
const index = JSON.parse(readFileSync("public/themes/index.json", "utf8")) as TS[];
const themes = index.filter((t) => (t.side ?? "scriptures") === "scriptures");
const { loadThemeServer, relatedThemesServer, themeSeed } = await import("../src/lib/themes-server");
const { themeQueryTitle } = await import("../src/lib/theme-titles");
const { nextInGroup } = await import("../src/lib/themes-browse");
const t = index.filter((x) => x.id === THEME)[0];
const full = (await loadThemeServer(THEME))!;
const same = index.filter((x) => x.side === t.side);
const i = same.indexOf(t);
const named = (x?: TS) => (x ? { id: x.id, name: x.name } : undefined);
const themeProps = {
  theme: t,
  heading: themeQueryTitle(full, 4),
  initial: themeSeed(full),
  related: (await relatedThemesServer(t, index)).map((r) => ({ id: r.id, name: r.name })),
  prev: named(same[i - 1]),
  next: named(same[i + 1]),
  nextGroup: named(nextInGroup(index, THEME)),
};

// 2. the server's HTML (renderToString, so the browser can hydrate it), inside a stand-in router
const { ThemesIndex } = await import("../src/components/themes-list");
const { ThemeToolPage } = await import("../src/components/theme-view");
const { ThemesTab } = await import("../src/components/guided-reading");
// the reader's Guided reading "Themes" tab, in a panel as narrow as the reader's (plans-panel.tsx)
const PANEL_CLS = "mx-auto h-app max-w-sm overflow-y-auto border-x border-line bg-paper py-4 text-muted";
const Panel = () => createElement("main", { className: PANEL_CLS }, createElement(ThemesTab));
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const tree = (C: ComponentType<never>, props: unknown, at: string) =>
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: at }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, createElement(C, props as never)))));
const PAGES: Record<string, { body: string; props: unknown; c: string }> = {
  "/themes": { body: renderToString(tree(ThemesIndex as ComponentType<never>, { themes }, "/themes")), props: { themes }, c: "index" },
  "/__panel": { body: renderToString(tree(Panel as ComponentType<never>, {}, "/read/bible/jhn/3")), props: {}, c: "panel" },
  [`/themes/${THEME}`]: { body: renderToString(tree(ThemeToolPage as ComponentType<never>, themeProps, `/themes/${THEME}`)), props: themeProps, c: "theme" },
};

// 3. the same trees for the browser, hydrating that HTML
const entry = path.join(tmp, "entry.tsx");
const imp = (p: string) => JSON.stringify(path.join(root, p).replace(/\\/g, "/"));
writeFileSync(
  entry,
  `import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, PathParamsContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { ThemesIndex } from ${imp("src/components/themes-list")};
import { ThemeToolPage } from ${imp("src/components/theme-view")};
import { ThemesTab } from ${imp("src/components/guided-reading")};
const Panel = () => createElement("main", { className: ${JSON.stringify("mx-auto h-app max-w-sm overflow-y-auto border-x border-line bg-paper py-4 text-muted")} }, createElement(ThemesTab));
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const w = window as unknown as { __P: never; __C: string; __E: string[]; __H: boolean };
const errors: string[] = (w.__E = []);
const C = (w.__C === "theme" ? ThemeToolPage : w.__C === "panel" ? Panel : ThemesIndex) as never;
hydrateRoot(document.getElementById("root")!, createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: location.pathname }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams(location.search) as never }, createElement(C, w.__P))))), {
  onRecoverableError: (e) => errors.push(String((e as Error)?.message ?? e)),
});
w.__H = true;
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
const livePage = await (await fetch("https://versesacross.com/themes")).text();
const htmlTag = /<html[^>]*>/.exec(livePage)?.[0] ?? "<html>";
const fontClasses = (/class="([^"]*)"/.exec(htmlTag)?.[1] ?? "").split(/\s+/).filter((c) => c && c !== "dark" && c !== "light").join(" ");
const links = ((/<head>([\s\S]*?)<\/head>/.exec(livePage)?.[1] ?? "").match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? []).join("\n");
const page = (p: { body: string; props: unknown; c: string }, mode: "simple" | "adv", dark: boolean) => `<!doctype html><html lang="en" class="${fontClasses} antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${links}<script>${THEME_INIT_SCRIPT}</script><script>document.documentElement.classList.toggle("dark",${dark});${mode === "simple" ? 'document.documentElement.setAttribute("data-mode","simple")' : 'document.documentElement.removeAttribute("data-mode")'}</script><style>${css}</style></head>
<body class="overflow-hidden"><div id="root">${p.body}</div><script>window.__C=${JSON.stringify(p.c)};window.__P=${JSON.stringify(p.props).replace(/</g, "\\u003c")}</script><script type="module" src="/__bundle.js"></script></body></html>`;

// 5. serve it
const TYPES: Record<string, string> = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", "http://x");
  const p = PAGES[u.pathname === "/" ? "/themes" : u.pathname];
  if (p) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page(p, u.searchParams.get("__mode") === "simple" ? "simple" : "adv", u.searchParams.get("__dark") !== "0"));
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
console.log("serving", base + "/themes", base + `/themes/${THEME}`);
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
const beforeDir = "docs/study-lab-v3-shots/before";

if (live) {
  mkdirSync(beforeDir, { recursive: true });
  for (const v of [PHONE, DESK]) {
    for (const [name, url] of [["themes", "https://versesacross.com/themes"], [`themes-${THEME}`, `https://versesacross.com/themes/${THEME}`]]) {
      await open(v, url, 4000);
      report[`live-${v.name}-${name}`] = await height();
      if (name !== "themes") {
        // (the index's before shots are the audit's, Dec 24 morning)
        const keep = outDir;
        await shotTo(beforeDir, `${name}-${v.name}.png`, v);
        await shotTo(beforeDir, `${name}-${v.name}tall.png`, v, Math.min(await height(), v.phone ? 3200 : 2600));
        void keep;
      }
    }
  }
}

async function shotTo(dir: string, file: string, v: View, tall?: number) {
  if (tall) await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: tall, deviceScaleFactor: 1, mobile: v.phone });
  await sleep(500);
  const r = await cdp<{ data: string }>("Page.captureScreenshot", { format: "png" });
  writeFileSync(path.join(dir, file), Buffer.from(r.data, "base64"));
  if (tall) await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  console.log("  shot", dir, file);
}
const sideways = (v: View) =>
  evalJs<string>(`(() => { const m = ${SCROLLER}; const bad = [...document.querySelectorAll("main *")].filter((e) => e.getBoundingClientRect().right > ${v.w} + 1 && e.getBoundingClientRect().width > 0).filter((e) => { let p = e.parentElement; while (p) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") return p.tagName === "MAIN"; p = p.parentElement; } return true; }).slice(0, 5).map((e) => e.tagName + "." + String(e.className).slice(0, 60)); return "main " + m.scrollWidth + "/" + m.clientWidth + (bad.length ? " culprits " + bad.join(", ") : ""); })()`);
/** Interactive things under 44px tall (visible ones), by their text. */
const small = () =>
  evalJs<string[]>(`[...document.querySelectorAll("main a, main button, main input")].filter((e) => e.offsetParent && e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().height < 43.5 && !e.closest("header")).slice(0, 8).map((e) => (e.textContent || e.getAttribute("aria-label") || e.tagName).trim().slice(0, 30) + " " + Math.round(e.getBoundingClientRect().height))`);

for (const v of [PHONE, DESK]) {
  const mode = v.phone ? "simple" : "adv";
  // the index: the cloud's "All"
  await open(v, `${base}/themes?__mode=${mode}`);
  report[`index-${v.name}`] = await height();
  report[`index-hydration-${v.name}`] = await evalJs<string[]>("window.__E || ['no hydration']");
  report[`index-logs-${v.name}`] = logs.splice(0);
  report[`index-links-${v.name}`] = await evalJs<number>(`new Set([...document.querySelectorAll('main a[href^="/themes/"]')].map((a) => a.getAttribute("href"))).size`);
  report[`index-sideways-${v.name}`] = await sideways(v);
  report[`index-small-${v.name}`] = await small();
  report[`index-view-${v.name}`] = await evalJs<string>(`[...document.querySelectorAll('[aria-label="Show the themes as"] button')].filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.textContent).join() + " | address " + location.search`);
  await shot(`themes-${v.name}.png`, v);
  await shot(`themes-${v.name}tall.png`, v, Math.min(report[`index-${v.name}`] as number, v.phone ? 3200 : 2600));
  // one group's cloud, chosen from the rail: focus goes to the cloud
  await evalJs(`[...document.querySelectorAll('nav[aria-label="Groups of themes"] button')].filter((b) => b.textContent.indexOf("Love and mercy") === 0)[0].click()`);
  await sleep(900);
  report[`cloud-focus-${v.name}`] = await evalJs<string>(`document.activeElement && (document.activeElement.getAttribute("aria-labelledby") || document.activeElement.tagName) + " | " + (document.activeElement.textContent || "").slice(0, 40)`);
  // hover (computer) or focus a word: the spotlight
  if (!v.phone) {
    const box = await evalJs<{ x: number; y: number }>(`(() => { const a = [...document.querySelectorAll('main a[href="/themes/mercy"]')][0]; a.scrollIntoView({ block: "center" }); const r = a.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await sleep(300);
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: box.x, y: box.y });
    await sleep(400);
    report["cloud-hover-spotlight"] = await evalJs<string>(`(document.querySelector("main [role=status][aria-live]") || {}).textContent`);
  }
  await sleep(500);
  report[`cloud-url-${v.name}`] = await evalJs<string>("location.search");
  await evalJs(`(() => { const n = document.querySelector('nav[aria-label="Groups of themes"]'); n.scrollIntoView({ block: "start" }); ${SCROLLER}.scrollTop -= 90; })()`);
  await shot(`themes-${v.name}-cloud.png`, v);
  // the list view, for that group
  await evalJs(`[...document.querySelectorAll('[aria-label="Show the themes as"] button')].filter((b) => b.textContent === "List")[0].click()`);
  await sleep(900);
  report[`list-${v.name}`] = await evalJs<string>(`(document.querySelector("#browse [role=status]") || {}).textContent + " | " + location.search + " | focus " + (document.activeElement && document.activeElement.textContent)`);
  await shot(`themes-${v.name}-list.png`, v);
  // ?g= and ?view=list open where they say
  await open(v, `${base}/themes?__mode=${mode}&g=life-and-death&view=list&p=1`);
  report[`deeplink-${v.name}`] = await evalJs<string>(`(document.querySelector("#browse [role=status]") || {}).textContent`);
  // the chapter finder (Start here, step 3)
  await open(v, `${base}/themes?__mode=${mode}`);
  await evalJs(`[...document.querySelectorAll('nav[aria-label="Start here"] button')][0].click()`);
  await sleep(900);
  report[`step3-focus-${v.name}`] = await evalJs<string>("document.activeElement && document.activeElement.id");
  await evalJs(`[...document.querySelectorAll("#in-a-chapter button")].filter((b) => b.textContent === "John 15")[0].click()`);
  await sleep(2500);
  report[`finder-${v.name}`] = await evalJs<string>(`(document.querySelector("#in-a-chapter [aria-live]") || {}).textContent`);
  report[`finder-quran-${v.name}`] = await evalJs<string>(`(async () => { const i = document.getElementById("th-find-input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "Quran 2"); i.dispatchEvent(new Event("input", { bubbles: true })); await new Promise((r) => setTimeout(r, 100)); i.form.requestSubmit(); await new Promise((r) => setTimeout(r, 2000)); const o = document.querySelector("#in-a-chapter [aria-live]"); return o.textContent + " | " + [...o.querySelectorAll("a")].map((a) => a.getAttribute("href")).slice(0, 2).join(" "); })()`);
  await shot(`themes-${v.name}-chapter.png`, v);

  // a theme page
  await open(v, `${base}/themes/${THEME}?__mode=${mode}`, 2500);
  report[`theme-${v.name}`] = await height();
  report[`theme-hydration-${v.name}`] = await evalJs<string[]>("window.__E || ['no hydration']");
  report[`theme-logs-${v.name}`] = logs.splice(0);
  report[`theme-columns-${v.name}`] = await evalJs<string>(`(() => { const xs = new Set([...document.querySelectorAll("article[id^=tr-]")].map((a) => Math.round(a.getBoundingClientRect().left))); return xs.size + " column(s); " + document.querySelectorAll("article[id^=tr-]").length + " traditions"; })()`);
  report[`theme-sideways-${v.name}`] = await sideways(v);
  report[`theme-small-${v.name}`] = await small();
  report[`theme-rail-${v.name}`] = await evalJs<number>(`document.querySelectorAll('nav[aria-label="On this page"] a').length`);
  await shot(`themes-${THEME}-${v.name}.png`, v);
  await shot(`themes-${THEME}-${v.name}tall.png`, v, Math.min(report[`theme-${v.name}`] as number, v.phone ? 3200 : 2600));
  // "N more" opens and moves the keyboard to the first new passage
  report[`theme-more-${v.name}`] = await evalJs<string>(`(async () => { const b = [...document.querySelectorAll("#tr-judaism button[data-more]")].filter((x) => x.offsetParent)[0]; if (!b) return "no button"; const t = b.textContent; b.click(); await new Promise((r) => setTimeout(r, 400)); return t + " -> focus " + (document.activeElement && document.activeElement.textContent) + "; shown " + [...document.querySelectorAll("#tr-judaism li")].filter((x) => x.offsetParent).length; })()`);
  // phones: "Show all 17 traditions" unfolds and moves the keyboard to the first new one; a folded chip unfolds too
  if (v.phone) {
    report["phone-show-all"] = await evalJs<string>(`(async () => { const vis = () => [...document.querySelectorAll("article[id^=tr-]")].filter((x) => x.offsetParent).length; const before = vis(); const b = [...document.querySelectorAll("button")].filter((x) => /^Show all \\d+ traditions$/.test(x.textContent))[0]; if (!b) return "no button"; b.click(); await new Promise((r) => setTimeout(r, 400)); return before + " -> " + vis() + " shown; focus " + (document.activeElement && document.activeElement.id); })()`);
    await open(v, `${base}/themes/${THEME}?__mode=${mode}`, 2500);
    report["phone-books"] = await evalJs<string>(`(async () => { const vis = () => [...document.querySelectorAll("article[id^=bk-]")].filter((x) => x.offsetParent).length; const before = vis(); const b = [...document.querySelectorAll("button")].filter((x) => / more books$/.test(x.textContent))[0]; if (!b) return "no button"; b.click(); await new Promise((r) => setTimeout(r, 400)); return before + " -> " + vis() + " books; focus " + (document.activeElement && document.activeElement.id); })()`);
    await open(v, `${base}/themes/${THEME}?__mode=${mode}`, 2500);
  }
  // the rail jumps to a tradition and focuses it (Islam: folded on a phone until its chip is tapped)
  report[`theme-rail-jump-${v.name}`] = await evalJs<string>(`(async () => { const a = document.querySelector('nav[aria-label="On this page"] a[href="#tr-islam"]'); a.click(); await new Promise((r) => setTimeout(r, 600)); return document.activeElement && document.activeElement.id; })()`);
}
// which view shows, and which button looks pressed: at first paint (the bundle blocked: the server's HTML and the
// inline ?view= script only), then hydrated. The two should read the same.
const seen = () =>
  evalJs<string>(`(() => { const shows = [...document.querySelectorAll("#browse input[type=search]")].some((e) => e.offsetParent) ? "list" : ""; const cloud = [...document.querySelectorAll("#th-spotlight, #browse h4")].some((e) => e.offsetParent) ? "cloud" : ""; const lit = [...document.querySelectorAll('[aria-label="Show the themes as"] button')].filter((b) => getComputedStyle(b).backgroundColor !== "rgba(0, 0, 0, 0)").map((b) => b.textContent).join(); return "shows " + shows + cloud + ", lit " + lit + ", height " + ${SCROLLER}.scrollHeight; })()`);
await cdp("Network.enable");
for (const v of [PHONE, DESK])
  for (const q of ["", "&view=cloud", "&view=list"]) {
    const url = `${base}/themes?__mode=${v.phone ? "simple" : "adv"}${q}`;
    await cdp("Network.setBlockedURLs", { urls: ["*__bundle.js*"] });
    await open(v, url, 1800);
    const before = await seen();
    await cdp("Network.setBlockedURLs", { urls: [] });
    await open(v, url);
    report[`paint-${v.name}${q}`] = `${before} -> ${await seen()}`;
  }
// a phone's choice of the cloud is kept over a reload
await open(PHONE, `${base}/themes?__mode=simple`);
await evalJs(`[...document.querySelectorAll('[aria-label="Show the themes as"] button')].filter((b) => b.textContent === "Cloud")[0].click()`);
await sleep(900);
const chosen = await evalJs<string>("location.href");
await open(PHONE, chosen);
report["phone-cloud-reload"] = `${new URL(chosen).search} | ${await seen()}`;
// a chapter the book hasn't got: said plainly, no Read link
report["finder-past"] = await evalJs<string>(`(async () => { const i = document.getElementById("th-find-input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "MN 999"); i.dispatchEvent(new Event("input", { bubbles: true })); await new Promise((r) => setTimeout(r, 100)); i.form.requestSubmit(); await new Promise((r) => setTimeout(r, 500)); const o = document.querySelector("#in-a-chapter [aria-live]"); return o.textContent + " | links " + o.querySelectorAll("a").length; })()`);
// the Guided reading panel's Themes tab (the plain list, as before): nothing of the cloud, and the address untouched
await open(PHONE, `${base}/__panel?__mode=simple&g=keep`);
report["panel"] = await evalJs<string>(`document.querySelectorAll('main a[href^="/themes/"]').length + " links; toggle " + !!document.querySelector('[aria-label="Show the themes as"]') + "; rail " + !!document.querySelector('nav[aria-label="Groups of themes"]') + "; address " + location.search`);
report["panel-hydration"] = await evalJs<string[]>("window.__E || ['no hydration']");
await shot("themes-guided-panel-phone.png", PHONE);
// light mode, desktop
await open(DESK, `${base}/themes?__mode=adv&__dark=0`);
await shot("themes-light-desk.png", DESK);
await open(DESK, `${base}/themes/${THEME}?__mode=adv&__dark=0`);
await shot(`themes-${THEME}-light-desk.png`, DESK);
console.log(JSON.stringify(report, null, 2));
ws.close();
edge.kill();
server.close();
process.exit(0);
