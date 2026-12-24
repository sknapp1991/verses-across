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
import path from "node:path";
import os from "node:os";
import { createElement, type ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { build } from "esbuild";
// @ts-expect-error -- ws ships no types here; only its constructor, send, on and once are used
import WebSocket from "ws";
import { launchEdge, SIGNIN_PAGE } from "./lib/edge-cdp";

const root = process.cwd();
const args = process.argv.slice(2);
const serveOnly = args.includes("--serve");
const r3Only = args.includes("--r3");
const r4Only = args.includes("--r4");
const r5Only = args.includes("--r5");
const live = args.includes("--live");
const outDir = args.filter((a) => !a.startsWith("--"))[0] ?? "docs/study-lab-v3-shots/after";
// (VA_PREVIEW_TMP: a folder of its own, so two runs at once don't share one Edge profile)
const tmp = process.env.VA_PREVIEW_TMP ?? path.join(os.tmpdir(), "va-preview-themes");
mkdirSync(tmp, { recursive: true });
const THEME = "forgiveness";

// 1. the props the server pages pass (src/app/themes/page.tsx, src/app/themes/[id]/page.tsx)
type TS = import("../src/lib/themes").ThemeSummary;
const index = JSON.parse(readFileSync("public/themes/index.json", "utf8")) as TS[];
const themes = index.filter((t) => (t.side ?? "scriptures") === "scriptures");
const { loadThemeServer, relatedThemesServer, themeSeed } = await import("../src/lib/themes-server");
const { themeQueryTitle } = await import("../src/lib/theme-titles");
const { nextInGroup } = await import("../src/lib/themes-browse");
const named = (x?: TS) => (x ? { id: x.id, name: x.name } : undefined);
const { themeWayOn } = await import("../src/lib/themes-browse");
/** The props src/app/themes/[id]/page.tsx computes for a theme. */
async function propsOf(id: string) {
  const t = index.filter((x) => x.id === id)[0];
  const full = (await loadThemeServer(id))!;
  const same = index.filter((x) => x.side === t.side);
  const i = same.indexOf(t);
  const way = themeWayOn((await relatedThemesServer(t, index, 8)).map((r) => ({ id: r.id, name: r.name })), named(same[i - 1]), named(same[i + 1]), named(nextInGroup(index, id)));
  return { theme: t, heading: themeQueryTitle(full, 4), initial: themeSeed(full), ...way };
}
const themeProps = await propsOf(THEME);
// round 3 (hub d8512f88 again): Love, the page my brother named
const R3 = "love";
const loveProps = await propsOf(R3);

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
  [`/themes/${R3}`]: { body: renderToString(tree(ThemeToolPage as ComponentType<never>, loveProps, `/themes/${R3}`)), props: loveProps, c: "theme" },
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
const page = (p: { body: string; props: unknown; c: string }, mode: "simple" | "adv", dark: boolean, pal = "") => `<!doctype html><html lang="en" class="${fontClasses} antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${links}<script>${pal ? `localStorage.setItem("gs:settings:v1",${JSON.stringify(JSON.stringify({ uiPalette: pal }))})` : 'localStorage.removeItem("gs:settings:v1")'}</script><script>${THEME_INIT_SCRIPT}</script><script>document.documentElement.classList.toggle("dark",${dark});${mode === "simple" ? 'document.documentElement.setAttribute("data-mode","simple")' : 'document.documentElement.removeAttribute("data-mode")'}</script><style>${css}</style></head>
<body class="overflow-hidden"><div id="root">${p.body}</div><script>window.__C=${JSON.stringify(p.c)};window.__P=${JSON.stringify(p.props).replace(/</g, "\\u003c")}</script><script type="module" src="/__bundle.js"></script></body></html>`;

// 5. serve it
const TYPES: Record<string, string> = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", "http://x");
  const p = PAGES[u.pathname === "/" ? "/themes" : u.pathname];
  if (p) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page(p, u.searchParams.get("__mode") === "simple" ? "simple" : "adv", u.searchParams.get("__dark") !== "0", (u.searchParams.get("__pal") ?? "").replace(/[^a-z]/g, "")));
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
// (Edge picks its own DevTools port, and only that Edge is spoken to: scripts/lib/edge-cdp.ts)
const { edge, pageWs } = await launchEdge(EDGE, path.join(tmp, "edge"));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ws = new WebSocket(pageWs, { perMessageDeflate: false });
await new Promise((ok) => ws.once("open", ok));
let id = 0;
const waiting = new Map<number, (v: unknown) => void>();
const logs: string[] = [];
type SeenTarget = { targetId: string; type: string; url: string; openerId?: string };
const seenTargets = new Map<string, SeenTarget>();
const closedTargets = new Set<string>();
/** Close a sign-in page Edge opened (SIGNIN_PAGE only), bring this page back to the front, and log it in full. */
function closeSignIn(t: SeenTarget) {
  closedTargets.add(t.targetId);
  ws.send(JSON.stringify({ id: 900000 + Math.floor(Math.random() * 99999), method: "Target.closeTarget", params: { targetId: t.targetId } }));
  ws.send(JSON.stringify({ id: 900000 + Math.floor(Math.random() * 99999), method: "Page.bringToFront", params: {} }));
  const opener = t.openerId ? seenTargets.get(t.openerId) : undefined;
  const line = `closed a sign-in page Edge opened: ${t.url} | opener ${t.openerId ? `${t.openerId} ${opener ? `${opener.type} ${opener.url}` : "(not seen)"}` : "none"}`;
  logs.push(line);
  console.log(line);
}
ws.on("message", (m: unknown) => {
  const msg = JSON.parse(String(m)) as { id?: number; result?: unknown; error?: unknown; method?: string; params?: { exceptionDetails?: { exception?: { description?: string }; text?: string }; type?: string; args?: { value?: unknown; description?: string }[] } };
  // (a sign-in page Edge opens of its own, any time: closed at once, and this page brought back to the front; its full
  // address and its opener logged, so where they come from can be seen. Only this script's own Edge is connected:
  // scripts/lib/edge-cdp.ts. Every page's address is kept, to name an opener.)
  if (msg.method === "Target.targetCreated" || msg.method === "Target.targetInfoChanged") {
    const ti = (msg.params as unknown as { targetInfo?: SeenTarget }).targetInfo;
    if (ti) seenTargets.set(ti.targetId, ti);
    if (ti && ti.type === "page" && SIGNIN_PAGE.test(ti.url) && !closedTargets.has(ti.targetId)) closeSignIn(ti);
  }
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
await cdp("Target.setDiscoverTargets", { discover: true });
await cdp("Runtime.enable");

type View = { name: string; w: number; h: number; phone: boolean };
const PHONE: View = { name: "phone", w: 390, h: 844, phone: true };
const DESK: View = { name: "desk", w: 1440, h: 900, phone: false };
const WIDE: View = { name: "wide", w: 1680, h: 1000, phone: false };
/** Reduced motion, emulated with the colour scheme (both go through one setEmulatedMedia). */
let stillMotion = false;
async function open(v: View, url: string, settle = 1800) {
  // (headless Edge now and then opens a sign-in page of its own, which takes the front: this page is then in the
  // background, where animation frames stop, so smooth scrolls and the rail's measuring stall. Close any such page
  // (SIGNIN_PAGE only, in this script's own Edge) and bring this one to the front first.)
  const all = (await cdp<{ targetInfos: SeenTarget[] }>("Target.getTargets")).targetInfos ?? [];
  for (const t of all) seenTargets.set(t.targetId, t);
  for (const t of all.filter((x) => x.type === "page" && SIGNIN_PAGE.test(x.url) && !closedTargets.has(x.targetId))) closeSignIn(t);
  await cdp("Page.bringToFront");
  // light or dark: with nothing saved the site follows prefers-color-scheme (theme-script.ts), so emulate it (as
  // scripts/preview-articles.mts does); the class toggle in the page alone is undone by the theme script
  const light = new URL(url).searchParams.get("__dark") === "0";
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: light ? "light" : "dark" }, { name: "prefers-reduced-motion", value: stillMotion ? "reduce" : "no-preference" }] });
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

/**
 * Round 3 (my brother, hub d8512f88): the Start step's jump, the rail's dot (scroll and click), the new-tab links, the
 * way on without repeats, and the shots (docs/study-lab-v3-shots/after/themes-r3-*.png). `--r3` runs only this.
 */
async function round3() {
  const r: Record<string, unknown> = {};
  const fails: string[] = [];
  const check = (cond: unknown, what: string) => {
    if (!cond) fails.push(what);
  };
  // what's scrolled besides the page's own <main>, and where the top bar is: a jump must only scroll <main>
  const layout = () =>
    evalJs<{ others: string[]; barTop: number; mainTop: number; mainScroll: number; docScroll: number; sideways: number }>(`(() => {
      const m = ${SCROLLER};
      const others = [document.documentElement, document.body, ...document.querySelectorAll("#root, #root *")].filter((e) => e !== m && !e.matches('nav[aria-label="On this page"] ul') && (e.scrollTop > 0 || (e.scrollLeft > 0 && getComputedStyle(e).overflowX !== "auto"))).map((e) => e.tagName + "." + String(e.className).slice(0, 40) + " top " + e.scrollTop + " left " + e.scrollLeft);
      const bar = m.querySelector("header, nav");
      return { others, barTop: Math.round((m.firstElementChild || m).getBoundingClientRect().top), mainTop: Math.round(m.getBoundingClientRect().top), mainScroll: Math.round(m.scrollTop), docScroll: Math.round((document.scrollingElement || document.documentElement).scrollTop), sideways: m.scrollWidth - m.clientWidth };
    })()`);
  for (const v of [DESK, PHONE]) {
    const mode = v.phone ? "simple" : "adv";
    // 1. Start here, "Themes in a chapter": only <main> scrolls, nothing clipped, the box in sight and focused
    await open(v, `${base}/themes?__mode=${mode}`);
    const before = await layout();
    // nothing may hang off <main>'s bottom (absolute screen-reader-only words did), or the document can scroll
    r[`doc-overflow-${v.name}`] = await evalJs<string>(`document.documentElement.scrollHeight + "/" + document.documentElement.clientHeight`);
    check(/^(\d+)\/\1$/.test(r[`doc-overflow-${v.name}`] as string), `${v.name}: /themes: the document itself can scroll (${r[`doc-overflow-${v.name}`]})`);
    await evalJs(`[...document.querySelectorAll('nav[aria-label="Start here"] li')].filter((li) => /Themes in a book or chapter/.test(li.textContent))[0].querySelector("a, button").click()`);
    await sleep(1400);
    const after = await layout();
    const box = await evalJs<{ top: number; bottom: number; focus: string; h: number }>(`(() => { const i = document.getElementById("th-find-input"); const b = i.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), focus: document.activeElement && document.activeElement.id, h: innerHeight }; })()`);
    r[`start-step-${v.name}`] = { before, after, box };
    check(after.others.length === 0, `${v.name}: Start step scrolled something besides <main>: ${after.others.join("; ")}`);
    check(after.mainTop === before.mainTop && after.docScroll === 0, `${v.name}: Start step moved the page frame (main top ${before.mainTop} -> ${after.mainTop}, document ${after.docScroll})`);
    check(after.sideways <= 0, `${v.name}: Start step left a sideways scroll`);
    check(box.top >= 0 && box.bottom <= box.h, `${v.name}: the chapter box is in sight (${box.top}-${box.bottom} of ${box.h})`);
    check(box.focus === "th-find-input", `${v.name}: the chapter box has focus (${box.focus})`);
    await shot(`themes-r3-start-step-${v.name}.png`, v);
    // twice more (a second click on the step mustn't drift either)
    await evalJs(`[...document.querySelectorAll('nav[aria-label="Start here"] li')].filter((li) => /Themes in a book or chapter/.test(li.textContent))[0].querySelector("a, button").click()`);
    await sleep(1200);
    const again = await layout();
    check(again.others.length === 0 && again.mainTop === before.mainTop, `${v.name}: Start step, second click: ${again.others.join("; ")} main top ${again.mainTop}`);
    // the other two steps, for the same
    await open(v, `${base}/themes?__mode=${mode}`);
    await evalJs(`document.querySelector('nav[aria-label="Start here"] a[href="#browse"]').click()`);
    await sleep(1200);
    const browse = await layout();
    check(browse.others.length === 0 && browse.mainTop === before.mainTop, `${v.name}: Browse step: ${browse.others.join("; ")}`);
  }

  // 2. the cloud and the list (desk + phone), with hover
  await open(DESK, `${base}/themes?__mode=adv`);
  r["cloud-groups"] = await evalJs<string>(`[...document.querySelectorAll(".th-group[data-thg]")].map((g) => g.getAttribute("data-thg") + ":" + getComputedStyle(g).boxShadow.slice(0, 30)).join(" | ")`);
  check(((r["cloud-groups"] as string).match(/\|/g) ?? []).length >= 7, "cloud: every group wears a colour");
  check(await evalJs<boolean>(`[...document.querySelectorAll(".th-group svg")].length >= 8`), "cloud: a drawing per group");
  await evalJs(`(() => { const n = document.querySelector('#browse'); n.scrollIntoView({ block: "start" }); })()`);
  await shot("themes-r3-cloud-desk.png", DESK);
  // hover a word: its group's colour fills in
  const wordBox = await evalJs<{ x: number; y: number }>(`(() => { const a = document.querySelector('.th-group a.th-word:not([data-lit])'); a.scrollIntoView({ block: "center" }); const b = a.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: wordBox.x, y: wordBox.y });
  await sleep(500);
  // (round 4: the fill is a soft glow behind the word, its ::before, and a line drawn in, its ::after)
  await sleep(400);
  r["cloud-hover"] = await evalJs<string>(`(() => { const a = document.querySelector(".th-word:hover"); return a ? a.textContent + " glow " + getComputedStyle(a, "::before").opacity + " bg " + getComputedStyle(a, "::before").backgroundColor + " line " + getComputedStyle(a, "::after").transform : "none"; })()`);
  check(/glow 1 bg rgb/.test(r["cloud-hover"] as string) && !/line matrix\(0,/.test(r["cloud-hover"] as string), "cloud: hover fills a word in");
  await shot("themes-r3-hover-cloud-desk.png", DESK);
  await evalJs(`[...document.querySelectorAll('[aria-label="Show the themes as"] button')].filter((b) => b.textContent === "List")[0].click()`);
  await sleep(900);
  await evalJs(`document.querySelector("#browse").scrollIntoView({ block: "start" })`);
  await sleep(300);
  const rowBox = await evalJs<{ x: number; y: number }>(`(() => { const a = document.querySelectorAll(".th-row")[1]; const b = a.getBoundingClientRect(); return { x: b.left + 40, y: b.top + b.height / 2 }; })()`);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: rowBox.x, y: rowBox.y });
  await sleep(500);
  await sleep(400);
  r["list-hover"] = await evalJs<string>(`(() => { const a = document.querySelector(".th-row:hover"); return a ? a.textContent.slice(0, 20) + " fill " + getComputedStyle(a, "::after").opacity + " bg " + getComputedStyle(a, "::after").backgroundColor : "none"; })()`);
  check(/fill 1 bg rgb/.test(r["list-hover"] as string), "list: hover fills a row in");
  check(await evalJs<boolean>(`document.querySelectorAll(".th-list section[data-thg] h3 svg").length >= 8`), "list: a drawing by each group's heading");
  await shot("themes-r3-list-desk.png", DESK);
  await open(PHONE, `${base}/themes?__mode=simple`);
  await evalJs(`document.querySelector("#browse").scrollIntoView({ block: "start" })`);
  await shot("themes-r3-list-phone.png", PHONE);
  await open(PHONE, `${base}/themes?__mode=simple&view=cloud`);
  await evalJs(`document.querySelector("#browse").scrollIntoView({ block: "start" })`);
  await shot("themes-r3-cloud-phone.png", PHONE);

  // 3. a theme page (Love): colours, links, the way on
  await open(DESK, `${base}/themes/${R3}?__mode=adv`, 2500);
  r["love-hydration"] = await evalJs<string[]>("window.__E || ['no hydration']");
  r["love-logs"] = logs.splice(0);
  check((r["love-hydration"] as string[]).length === 0, "love: no hydration errors");
  r["love-doc-overflow"] = await evalJs<string>(`document.documentElement.scrollHeight + "/" + document.documentElement.clientHeight`);
  check(/^(\d+)\/\1$/.test(r["love-doc-overflow"] as string), `love: the document itself can scroll (${r["love-doc-overflow"]})`);
  await shot(`themes-r3-${R3}-desk.png`, DESK);
  r["love-trad-colours"] = await evalJs<number>(`new Set([...document.querySelectorAll("article.th-trad")].map((a) => getComputedStyle(a).boxShadow)).size`);
  check((r["love-trad-colours"] as number) >= 6, "love: the traditions wear different hues");
  // links to the other site open in a new tab; this site's stay
  r["love-links"] = await evalJs<string>(`(() => { const away = [...document.querySelectorAll('main a[href^="http"]')].filter((a) => /libraryacross\.com|versesacross\.com/.test(a.href)); const bad = away.filter((a) => a.target !== "_blank" || !/noopener/.test(a.rel)); const here = [...document.querySelectorAll('main a[href^="/read/"]')]; const wrong = here.filter((a) => a.target); return away.length + " to the other site (" + bad.length + " not new-tab); " + here.length + " here (" + wrong.length + " with a target)"; })()`);
  // (this site's carry no target in the page: a click names the reader's tab, round 4's check below)
  check(/^[1-9]\d* to the other site \(0 not new-tab\); [1-9]\d* here \(0 with a target\)$/.test(r["love-links"] as string), `love: new-tab links (${r["love-links"]})`);
  // the foot: no theme named twice, no text twice
  r["love-foot"] = await evalJs<string>(`(() => { const foot = [...document.querySelectorAll('#related-themes-nav a, nav[aria-label="More themes"] a')]; const ids = foot.map((a) => a.getAttribute("href")); const texts = foot.map((a) => a.textContent.replace(/[←→\\s]+/g, " ").trim()); return ids.join(",") + " | dup ids " + (ids.length - new Set(ids).size) + " | texts " + texts.join(" / "); })()`);
  check(/dup ids 0 \|/.test(r["love-foot"] as string), `love: the foot names each theme once (${r["love-foot"]})`);
  // hover a passage's reference
  const refBox = await evalJs<{ x: number; y: number }>(`(() => { const a = document.querySelector("#tr-judaism .th-ref"); a.scrollIntoView({ block: "center" }); const b = a.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: refBox.x, y: refBox.y });
  await sleep(500);
  r["love-hover"] = await evalJs<string>(`(() => { const a = document.querySelector(".th-ref:hover"); return a ? a.textContent + " bg " + getComputedStyle(a).backgroundColor : "none"; })()`);
  check(/bg rgb/.test(r["love-hover"] as string) && !/rgba\(0, 0, 0, 0\)/.test(r["love-hover"] as string), "love: hover fills a reference in");
  await shot(`themes-r3-hover-${R3}-desk.png`, DESK);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });

  // 4. the rail's dot. Scrolling down the page in steps: every tradition on screen is lit, and every one is lit at some
  // (a wide screen too: four columns put Christianity in the first row, beside Ancient Egypt, where my brother saw it)
  for (const vw of [WIDE, DESK]) {
    // point; at the very bottom the last section is lit.
    await open(vw, `${base}/themes/${R3}?__mode=adv`, 2500);
    const STATE = `(() => {
      const m = ${SCROLLER}; const top = m.getBoundingClientRect().top + 64; const bot = Math.min(innerHeight, m.getBoundingClientRect().bottom);
      const rail = [...document.querySelectorAll('nav[aria-label="On this page"] a')];
      const lit = rail.filter((a) => a.hasAttribute("data-lit")).map((a) => a.getAttribute("href").slice(1));
      const cur = (rail.filter((a) => a.getAttribute("aria-current") === "location")[0] || { getAttribute: () => "#" }).getAttribute("href").slice(1);
      const onScreen = rail.map((a) => a.getAttribute("href").slice(1)).filter((id) => { const e = document.getElementById(id); if (!e) return false; const b = e.getBoundingClientRect(); if (!b.height) return false; const vis = Math.min(b.bottom, bot) - Math.max(b.top, top); return vis >= Math.min(48, b.height * 0.5); });
      return { lit, cur, onScreen, at: Math.round(m.scrollTop), end: Math.round(m.scrollHeight - m.clientHeight) };
    })()`;
    type St = { lit: string[]; cur: string; onScreen: string[]; at: number; end: number };
    const everLit = new Set<string>();
    const misses: string[] = [];
    const all = await evalJs<string[]>(`[...document.querySelectorAll('nav[aria-label="On this page"] a')].map((a) => a.getAttribute("href").slice(1))`);
    for (let k = 0; k < 80; k++) {
      const st = await evalJs<St>(STATE);
      for (const id of st.lit) everLit.add(id);
      const unlit = st.onScreen.filter((id) => st.lit.indexOf(id) < 0);
      if (unlit.length) misses.push(`at ${st.at}: ${unlit.join(",")} on screen but dark`);
      if (st.lit.indexOf(st.cur) < 0) misses.push(`at ${st.at}: the current ${st.cur} isn't lit`);
      if (st.at >= st.end) {
        r[`rail-bottom-${vw.name}`] = st;
        check(st.lit.indexOf(all[all.length - 1]) >= 0, `rail (${vw.name}): at the bottom the last section (${all[all.length - 1]}) is lit (${st.lit.join(",")})`);
        break;
      }
      await evalJs(`${SCROLLER}.scrollTop += 220`);
      await sleep(140);
    }
    r[`rail-ever-lit-${vw.name}`] = `${everLit.size} of ${all.length}`;
    check(everLit.size === all.length, `rail (${vw.name}): every section lit at some point (missing ${all.filter((x) => !everLit.has(x)).join(",")})`);
    check(misses.length === 0, `rail (${vw.name}): ${misses.slice(0, 4).join("; ")}`);
    // Clicking Christianity: it stays the one lit while the page moves there and after it rests; its column lights and fades
    await evalJs(`${SCROLLER}.scrollTop = 0`);
    await sleep(400);
    const samples: string[] = [];
    await evalJs(`document.querySelector('nav[aria-label="On this page"] a[href="#tr-christianity"]').click()`);
    for (const ms of [50, 250, 500, 900, 1400]) {
      await sleep(ms - (samples.length ? [50, 250, 500, 900, 1400][samples.length - 1] : 0));
      samples.push(await evalJs<string>(`(() => { const c = document.querySelector('nav[aria-label="On this page"] a[aria-current="location"]'); const art = document.getElementById("tr-christianity"); return (c ? c.getAttribute("href") : "none") + (art.hasAttribute("data-flash") ? " +flash" : ""); })()`));
    }
    r[`rail-click-christianity-${vw.name}`] = samples;
    check(samples.every((x) => x.indexOf("#tr-christianity") === 0), `rail (${vw.name}): Christianity stays lit after the click (${samples.join(" ; ")})`);
    check(samples[1].indexOf("+flash") > 0, `rail (${vw.name}): Christianity's column lights up`);
    r[`rail-click-focus-${vw.name}`] = await evalJs<string>("document.activeElement && document.activeElement.id");
    check(r[`rail-click-focus-${vw.name}`] === "tr-christianity", `rail (${vw.name}): focus moves to Christianity`);
    await shot(`themes-r3-rail-christianity-${vw.name}.png`, vw);
    await sleep(2200);
    r[`rail-click-later-${vw.name}`] = await evalJs<string>(`(() => { const c = document.querySelector('nav[aria-label="On this page"] a[aria-current="location"]'); const art = document.getElementById("tr-christianity"); return (c ? c.getAttribute("href") : "none") + " flash " + art.hasAttribute("data-flash") + " opacity " + getComputedStyle(art, "::before").opacity; })()`);
    check(/^#tr-christianity flash false/.test(r[`rail-click-later-${vw.name}`] as string), `rail (${vw.name}): still Christianity, the light gone (${r[`rail-click-later-${vw.name}`]})`);
    // a nudge of the wheel while Christianity is on screen keeps it; scrolling it away moves on
    await evalJs(`${SCROLLER}.scrollTop += 30`);
    await sleep(300);
    r[`rail-nudge-${vw.name}`] = await evalJs<string>(`document.querySelector('nav[aria-label="On this page"] a[aria-current="location"]').getAttribute("href")`);
    check(r[`rail-nudge-${vw.name}`] === "#tr-christianity", `rail (${vw.name}): a small scroll keeps Christianity (${r[`rail-nudge-${vw.name}`]})`);
  }
  // the last tradition and the Library, clicked: each the one lit
  for (const id of ["tr-zoroastrianism", "th-l-sec", "related-themes-nav"]) {
    await evalJs(`document.querySelector('nav[aria-label="On this page"] a[href="#${id}"]').click()`);
    await sleep(1300);
    const c = await evalJs<string>(`document.querySelector('nav[aria-label="On this page"] a[aria-current="location"]').getAttribute("href")`);
    check(c === `#${id}`, `rail: clicking ${id} keeps it lit (${c})`);
  }
  r["rail-frame"] = await layout();
  check((r["rail-frame"] as { others: string[] }).others.length === 0, `rail: a jump scrolled something besides <main>`);
  // the rail (taller than the window) keeps the lit item in sight by scrolling itself, at the bottom of the page too
  await evalJs(`${SCROLLER}.scrollTop = ${SCROLLER}.scrollHeight`);
  await sleep(700);
  r["rail-in-sight"] = await evalJs<string>(`(() => { const ul = document.querySelector('nav[aria-label="On this page"] ul'); const a = ul.querySelector('a[aria-current="location"]'); const u = ul.getBoundingClientRect(); const b = a.getBoundingClientRect(); return a.getAttribute("href") + " in sight " + (b.top >= u.top - 1 && b.bottom <= u.bottom + 1 && b.bottom <= innerHeight) + " rail " + Math.round(ul.scrollTop) + "/" + (ul.scrollHeight - ul.clientHeight); })()`);
  check(/in sight true/.test(r["rail-in-sight"] as string), `rail: the lit item is in sight (${r["rail-in-sight"]})`);
  // reduced motion: the jump and the light are still (no fade)
  stillMotion = true;
  await open(DESK, `${base}/themes/${R3}?__mode=adv`, 2500);
  await evalJs(`document.querySelector('nav[aria-label="On this page"] a[href="#tr-islam"]').click()`);
  await sleep(100);
  r["rail-reduced"] = await evalJs<string>(`(() => { const art = document.getElementById("tr-islam"); return document.querySelector('nav[aria-label="On this page"] a[aria-current="location"]').getAttribute("href") + " transition " + getComputedStyle(art, "::before").transitionDuration; })()`);
  check(/^#tr-islam transition 0s/.test(r["rail-reduced"] as string), `rail: reduced motion, no fade (${r["rail-reduced"]})`);
  stillMotion = false;

  // 4b. light mode, for real (the page's background must be light): the cloud, the list, Love
  const bg = () => evalJs<string>(`getComputedStyle(${SCROLLER}).backgroundColor`);
  const isLight = (c: string) => { const m = /(\d+), (\d+), (\d+)/.exec(c); return !!m && (Number(m[1]) + Number(m[2]) + Number(m[3])) / 3 > 180; };
  await open(DESK, `${base}/themes?__mode=adv&__dark=0`);
  r["light-bg"] = await bg();
  check(isLight(r["light-bg"] as string), `light: the page is light (${r["light-bg"]})`);
  await evalJs(`document.querySelector("#browse").scrollIntoView({ block: "start" })`);
  await shot("themes-r3-cloud-light.png", DESK);
  await evalJs(`[...document.querySelectorAll('[aria-label="Show the themes as"] button')].filter((b) => b.textContent === "List")[0].click()`);
  await sleep(900);
  await evalJs(`document.querySelector("#browse").scrollIntoView({ block: "start" })`);
  await shot("themes-r3-list-light.png", DESK);
  await open(DESK, `${base}/themes/${R3}?__mode=adv&__dark=0`, 2500);
  r["light-love-bg"] = await bg();
  check(isLight(r["light-love-bg"] as string), `light: Love is light (${r["light-love-bg"]})`);
  await evalJs(`${SCROLLER}.scrollTop = 380`);
  await shot(`themes-r3-${R3}-light.png`, DESK);
  await evalJs(`${SCROLLER}.scrollTop = 1500`);
  await shot(`themes-r3-${R3}-light-2.png`, DESK);

  // 4c. the Classic palette (no tradition tones of its own: every colour falls back to the accent), light and dark
  for (const dark of ["0", "1"]) {
    await open(DESK, `${base}/themes?__mode=adv&__dark=${dark}&__pal=classic`);
    const pal = await evalJs<string>(`document.documentElement.getAttribute("data-palette") + " " + getComputedStyle(document.documentElement).getPropertyValue("--t-wine").trim()`);
    await evalJs(`[...document.querySelectorAll('nav[aria-label="Groups of themes"] button')].filter((b) => b.textContent.indexOf("Love and mercy") === 0)[0].click()`);
    await sleep(700);
    // (round 5: the spotlight is a prompt until a theme is pointed at: point at one first)
    const wb = await evalJs<{ x: number; y: number }>(`(() => { const a = document.querySelector(".th-group a.th-word"); const b = a.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: wb.x, y: wb.y });
    await sleep(500);
    r[`classic-${dark}`] = await evalJs<string>(`(() => { const on = document.querySelector('nav[aria-label="Groups of themes"] button[aria-pressed="true"]'); const sp = document.getElementById("th-spotlight"); const g = document.querySelector(".th-group"); return "palette " + ${JSON.stringify("")} + " | chosen bg " + getComputedStyle(on).backgroundColor + " | spotlight bg " + getComputedStyle(sp).backgroundColor + " | band " + getComputedStyle(g).backgroundImage.slice(0, 60); })()`);
    r[`classic-${dark}`] = pal + " | " + r[`classic-${dark}`];
    check(!/chosen bg rgba\(0, 0, 0, 0\)/.test(r[`classic-${dark}`] as string) && !/spotlight bg rgba\(0, 0, 0, 0\)/.test(r[`classic-${dark}`] as string), `classic: the chosen group and the spotlight keep a fill (${r[`classic-${dark}`]})`);
    await shot(`themes-r3-cloud-classic-${dark === "0" ? "light" : "dark"}.png`, DESK);
    await open(DESK, `${base}/themes/${R3}?__mode=adv&__dark=${dark}&__pal=classic`, 2500);
    await evalJs(`${SCROLLER}.scrollTop = 380`);
    await shot(`themes-r3-${R3}-classic-${dark === "0" ? "light" : "dark"}.png`, DESK);
  }

  // 5. phone: the theme page (chips), a chip chosen
  await open(PHONE, `${base}/themes/${R3}?__mode=simple`, 2500);
  r["love-phone-hydration"] = await evalJs<string[]>("window.__E || ['no hydration']");
  r["love-phone-sideways"] = await sideways(PHONE);
  r["love-phone-small"] = await small();
  await shot(`themes-r3-${R3}-phone.png`, PHONE);
  await evalJs(`document.querySelector('nav[aria-label="On this page"] a[href="#tr-christianity"]').click()`);
  await sleep(1300);
  r["love-phone-chip"] = await evalJs<string>(`document.querySelector('nav[aria-label="On this page"] a[aria-current="location"]').getAttribute("href") + " focus " + (document.activeElement && document.activeElement.id)`);
  check(/^#tr-christianity focus tr-christianity/.test(r["love-phone-chip"] as string), `phone: the Christianity chip (${r["love-phone-chip"]})`);
  await shot(`themes-r3-${R3}-phone-christianity.png`, PHONE);
  r["fails"] = fails;
  console.log(JSON.stringify(r, null, 2));
  console.log(fails.length ? `ROUND 3: ${fails.length} FAILED\n - ${fails.join("\n - ")}` : "ROUND 3: all checks pass");
  return fails.length;
}
/**
 * Round 4 (my brother, hub d8512f88 once more): no rule in the headers, new-tab passages, the finder's makeover
 * (Proverbs, a typo, mal 3, nothing found, a chapter tile), the wash and the pop, light, Classic and a phone. Shots:
 * docs/study-lab-v3-shots/after/themes-r4-*.png. `--r4` runs only this.
 */
async function round4() {
  const r: Record<string, unknown> = {};
  const fails: string[] = [];
  const check = (cond: unknown, what: string) => {
    if (!cond) fails.push(what);
  };
  const ask = (q: string, wait = 1500) =>
    evalJs<string>(`(async () => { const i = document.getElementById("th-find-input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ${JSON.stringify(q)}); i.dispatchEvent(new Event("input", { bubbles: true })); await new Promise((r) => setTimeout(r, 150)); i.form.requestSubmit(); await new Promise((r) => setTimeout(r, ${wait})); const o = document.querySelector("#th-find-out"); return o.textContent.replace(/\\s+/g, " ").trim(); })()`);
  const toFinder = () => evalJs(`document.getElementById("in-a-chapter").scrollIntoView({ block: "start" })`);
  for (const v of [DESK, PHONE]) {
    const mode = v.phone ? "simple" : "adv";
    await open(v, `${base}/themes?__mode=${mode}${v.phone ? "&view=cloud" : ""}`);
    r[`hydration-${v.name}`] = await evalJs<string[]>("window.__E || ['no hydration']");
    check((r[`hydration-${v.name}`] as string[]).length === 0, `${v.name}: no hydration errors`);
    r[`sideways-${v.name}`] = await sideways(v);
    check(/^main (\d+)\/\1$/.test(r[`sideways-${v.name}`] as string), `${v.name}: nothing sideways (${r[`sideways-${v.name}`]})`);
    r[`doc-${v.name}`] = await evalJs<string>(`document.documentElement.scrollHeight + "/" + document.documentElement.clientHeight`);
    check(/^(\d+)\/\1$/.test(r[`doc-${v.name}`] as string), `${v.name}: the document itself can't scroll (${r[`doc-${v.name}`]})`);
    // 1. no rule in the group headers (the cloud's; the list's has no line under it either)
    r[`rules-${v.name}`] = await evalJs<string>(`document.querySelectorAll(".th-group-rule").length + " rules; head items " + [...(document.querySelector(".th-group-head") || { children: [] }).children].map((c) => c.className.split(" ")[0]).join(",")`);
    check(/^0 rules; head items th-group-icon,th-group-label,th-group-count$/.test(r[`rules-${v.name}`] as string), `${v.name}: the group header is icon, name, count (${r[`rules-${v.name}`]})`);
    // 5. the wash behind the top, and the painting fading into it
    r[`wash-${v.name}`] = await evalJs<string>(`(() => { const w = document.querySelector(".th-wash"); const b = w.getBoundingClientRect(); const img = document.querySelector("header img"); return "wash " + Math.round(b.top) + "+" + Math.round(b.height) + " layers " + (getComputedStyle(w).backgroundImage.match(/radial-gradient/g) || []).length + "; img mask " + (getComputedStyle(img).webkitMaskImage || getComputedStyle(img).maskImage).slice(0, 24) + "; first child " + document.querySelector("main").firstElementChild.className.slice(0, 20); })()`);
    check(/layers [4-9]/.test(r[`wash-${v.name}`] as string) && /img mask linear-gradient/.test(r[`wash-${v.name}`] as string) && /first child sticky/.test(r[`wash-${v.name}`] as string), `${v.name}: the wash (${r[`wash-${v.name}`]})`);
    await shot(`themes-r4-top-${v.name}.png`, v);
    // 3. the finder (at the foot since round 5; scrolled to first)
    await toFinder();
    await sleep(300);
    await shot(`themes-r4-finder-${v.name}.png`, v);
    r[`finder-proverbs-${v.name}`] = await ask("Proverbs");
    const tiles = await evalJs<string>(`document.querySelectorAll("#in-a-chapter .th-ch").length + " tiles, " + document.querySelectorAll("#in-a-chapter .th-ch[data-has]").length + " lit; read " + [...document.querySelectorAll("#th-find-out a")].filter((a) => /^Read/.test(a.textContent)).map((a) => a.getAttribute("href")).join(" ")`);
    r[`finder-proverbs-tiles-${v.name}`] = tiles;
    check(/Proverbs has verses in \d+ themes/.test(r[`finder-proverbs-${v.name}`] as string), `${v.name}: Proverbs alone shows the book's themes (${r[`finder-proverbs-${v.name}`]})`);
    check(/^31 tiles, [1-9]\d* lit; read \/read\/bible\/pro/.test(tiles), `${v.name}: Proverbs' chapters, lit where they have themes, and a Read link (${tiles})`);
    r[`finder-small-${v.name}`] = await evalJs<string[]>(`[...document.querySelectorAll("#in-a-chapter a, #in-a-chapter button, #in-a-chapter input")].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent.trim().slice(0, 20) + " " + Math.round(e.getBoundingClientRect().height))`);
    check((r[`finder-small-${v.name}`] as string[]).length === 0, `${v.name}: the finder's targets are 44px (${(r[`finder-small-${v.name}`] as string[]).join("; ")})`);
    await toFinder();
    await sleep(300);
    await shot(`themes-r4-finder-proverbs-${v.name}.png`, v, v.phone ? 1500 : 1100);
    // a chapter tile
    r[`finder-tile-${v.name}`] = await evalJs<string>(`(async () => { document.querySelector("#in-a-chapter .th-ch[data-has]").click(); await new Promise((r) => setTimeout(r, 900)); return document.querySelector("#th-find-out").textContent.replace(/\\s+/g, " ").trim() + " | box " + document.getElementById("th-find-input").value; })()`);
    check(/Proverbs \d+ is in \d+ themes?/.test(r[`finder-tile-${v.name}`] as string) && /All of Proverbs/.test(r[`finder-tile-${v.name}`] as string), `${v.name}: a chapter tile shows that chapter (${r[`finder-tile-${v.name}`]})`);
    r[`finder-typo-${v.name}`] = await ask("provrbs");
    check(/Did you mean Proverbs\?/.test(r[`finder-typo-${v.name}`] as string), `${v.name}: provrbs -> Did you mean Proverbs? (${r[`finder-typo-${v.name}`]})`);
    await toFinder();
    await sleep(300);
    await shot(`themes-r4-finder-typo-${v.name}.png`, v, v.phone ? 1500 : 1100);
    r[`finder-mal3-${v.name}`] = await ask("mal 3");
    check(/Malachi 3 is in \d+ themes?|None of Malachi 3/.test(r[`finder-mal3-${v.name}`] as string), `${v.name}: mal 3 (${r[`finder-mal3-${v.name}`]})`);
    r[`finder-malachi-${v.name}`] = await ask("malachi");
    check(/Malachi/.test(r[`finder-malachi-${v.name}`] as string) && !/couldn/.test(r[`finder-malachi-${v.name}`] as string), `${v.name}: malachi (${r[`finder-malachi-${v.name}`]})`);
    r[`finder-jude-${v.name}`] = await ask("Jude 5");
    check(/no chapter 5 in Jude: it has one chapter\./.test(r[`finder-jude-${v.name}`] as string) && !/Pick one below/.test(r[`finder-jude-${v.name}`] as string), `${v.name}: Jude 5, a one-chapter book (${r[`finder-jude-${v.name}`]})`);
    r[`finder-a11y-${v.name}`] = await evalJs<string>(`(() => { const o = document.getElementById("th-find-out"); return "live " + o.getAttribute("aria-live") + " focus " + (document.activeElement === o) + " max " + document.getElementById("th-find-input").maxLength; })()`);
    check(r[`finder-a11y-${v.name}`] === "live null focus true max 80", `${v.name}: the answer takes focus, no aria-live too; 80 characters at most (${r[`finder-a11y-${v.name}`]})`);
    r[`finder-none-${v.name}`] = await ask("xyzzy", 400);
    check(/We couldn’t find a book called “xyzzy”[\s\S]*Try:\s*Proverbs/.test(r[`finder-none-${v.name}`] as string), `${v.name}: nothing found, with books to try (${r[`finder-none-${v.name}`]})`);
    // chips while typing
    r[`finder-chips-${v.name}`] = await evalJs<string>(`(async () => { const i = document.getElementById("th-find-input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "pro"); i.dispatchEvent(new Event("input", { bubbles: true })); await new Promise((r) => setTimeout(r, 200)); return [...document.querySelectorAll("#in-a-chapter form + div button")].map((b) => b.textContent).join(" | "); })()`);
    check(/^Proverbs \|/.test(r[`finder-chips-${v.name}`] as string), `${v.name}: chips while typing (${r[`finder-chips-${v.name}`]})`);
  }
  // 2 + 4. a theme page: every passage in a new tab, the wash in its group's colour, no rules under the headings
  for (const v of [DESK, PHONE]) {
    await open(v, `${base}/themes/${R3}?__mode=${v.phone ? "simple" : "adv"}`, 2500);
    r[`love-hydration-${v.name}`] = await evalJs<string[]>("window.__E || ['no hydration']");
    check((r[`love-hydration-${v.name}`] as string[]).length === 0, `love ${v.name}: no hydration errors`);
    // the two-tab design, as Articles: a click on a passage names the reader's tab (site-<host>), the installed app
    // none; the other site's open a new tab with ↗; a theme link gets no target. (A later listener cancels each click
    // after the page's own listener has run, so nothing really opens.)
    r[`love-links-${v.name}`] = await evalJs<string>(`(() => {
      const stop = (e) => e.preventDefault(); document.addEventListener("click", stop);
      const here = [...document.querySelectorAll('main a[href^="/read/"]')].filter((a) => a.offsetParent);
      const away = [...document.querySelectorAll('main a[href^="http"]')].filter((a) => /libraryacross|versesacross/.test(a.href));
      const theme = [...document.querySelectorAll('main a[href^="/themes/"]')].filter((a) => a.offsetParent)[0];
      here.slice(0, 3).forEach((a) => a.click()); theme.click();
      const named = here.slice(0, 3).map((a) => a.getAttribute("target")).join(",");
      document.removeEventListener("click", stop);
      return here.length + " passages, clicked -> " + named + "; away " + away.length + " (" + away.filter((a) => a.target === "_blank" && /↗/.test(a.textContent)).length + " new-tab ↗); theme link target " + theme.getAttribute("target") + "; expect site-" + location.host;
    })()`);
    check(new RegExp(`^[1-9]\\d* passages, clicked -> (site-[^,]+),\\1,\\1; away (\\d+) \\(\\2 new-tab ↗\\); theme link target null; expect \\1$`).test(r[`love-links-${v.name}`] as string), `love ${v.name}: links (${r[`love-links-${v.name}`]})`);
    r[`love-heads-${v.name}`] = await evalJs<string>(`[...document.querySelectorAll(".th-sec-head")].map((h) => getComputedStyle(h).backgroundImage).join(",")`);
    check(!/gradient/.test(r[`love-heads-${v.name}`] as string), `love ${v.name}: no rule under section headings`);
    r[`love-wash-${v.name}`] = await evalJs<string>(`(() => { const w = document.querySelector(".th-wash-one"); return w ? w.parentElement.getAttribute("data-thg") + " " + getComputedStyle(w).backgroundImage.slice(0, 40) : "none"; })()`);
    check(/^wine radial-gradient/.test(r[`love-wash-${v.name}`] as string), `love ${v.name}: the wash in its group's colour (${r[`love-wash-${v.name}`]})`);
    await shot(`themes-r4-theme-${v.name}.png`, v);
    if (!v.phone) {
      await evalJs(`${SCROLLER}.scrollTop = 420`);
      await shot(`themes-r4-theme-bands-desk.png`, v);
    }
  }
  // 2b. the two tabs, for real (Fable's finding on round 4): which tab a passage opens in. Three tabs: a fresh one (no
  // name: Themes names itself the study tab, so the reader opens in its own tab and Themes stays); one the site already
  // named after itself, as DomainMove does to every unnamed tab before the page's own code runs (a study page takes it
  // over now: link-targets.ts studyTabName; before, the passage replaced the page, on Articles and the Study lab too);
  // and the installed app (one window: no target). A real mouse click each time; the new tab, if any, is looked for and closed.
  const tabRun = async (label: string, before: string, inject?: string) => {
    let script: string | undefined;
    if (inject) script = (await cdp<{ identifier: string }>("Page.addScriptToEvaluateOnNewDocument", { source: inject })).identifier;
    await evalJs(`window.name = ${JSON.stringify(before)}`);
    await open(DESK, `${base}/themes/${R3}?__mode=adv`, 2500);
    const name = await evalJs<string>("window.name");
    const box = await evalJs<{ x: number; y: number; href: string }>(`(() => { const a = [...document.querySelectorAll('main a[href^="/read/"]')].filter((x) => x.offsetParent)[0]; a.scrollIntoView({ block: "center" }); const b = a.getBoundingClientRect(); return { x: b.left + Math.min(20, b.width / 2), y: b.top + b.height / 2, href: a.getAttribute("href") }; })()`);
    const pagesBefore = ((await cdp<{ targetInfos: { targetId: string; type: string; url: string }[] }>("Target.getTargets")).targetInfos).filter((t) => t.type === "page").map((t) => t.targetId);
    await cdp("Input.dispatchMouseEvent", { type: "mousePressed", x: box.x, y: box.y, button: "left", clickCount: 1 });
    await cdp("Input.dispatchMouseEvent", { type: "mouseReleased", x: box.x, y: box.y, button: "left", clickCount: 1 });
    await sleep(2500);
    const after = (await cdp<{ targetInfos: { targetId: string; type: string; url: string }[] }>("Target.getTargets")).targetInfos.filter((t) => t.type === "page");
    const fresh = after.filter((t) => pagesBefore.indexOf(t.targetId) < 0);
    // (only reader tabs count: headless Edge now and then opens a page of its own, a sign-in "/oauth/authorize")
    const opened = fresh.filter((t) => /^\/read\//.test(new URL(t.url).pathname));
    const here = await evalJs<string>("location.pathname").catch(() => "?");
    for (const t of fresh) await cdp("Target.closeTarget", { targetId: t.targetId });
    // (this page to the front again: a page left in the background runs no CSS transitions, which later checks need)
    await cdp("Page.bringToFront");
    if (script) await cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier: script });
    const out = `tab named ${JSON.stringify(name)}; clicked ${box.href.split("?")[0]}; new tabs ${opened.length}${opened.length ? " (" + opened.map((t) => new URL(t.url).pathname).join(",") + ")" : ""}; this tab now ${here}`;
    r[`tabs-${label}`] = out;
    return { name, opened: opened.length, here, out };
  };
  const fresh = await tabRun("fresh", "");
  check(fresh.name === "va-study" && fresh.opened === 1 && fresh.here === `/themes/${R3}`, `tabs: a fresh tab: Themes stays and the reader opens in its own tab (${fresh.out})`);
  // a tab already named the study tab: left as it is, and Themes stays
  const again = await tabRun("fresh-again", "va-study");
  check(again.opened === 1 && again.here === `/themes/${R3}`, `tabs: the study tab again: Themes stays (${again.out})`);
  const named = await tabRun("site-named", "", `if (!window.name) window.name = "site-" + location.host;`);
  check(named.name === "va-study" && named.opened === 1 && named.here === `/themes/${R3}`, `tabs: a tab the site named after itself (DomainMove): Themes takes it over as the study tab, stays, and the reader opens in its own tab (${named.out})`);
  const app = await tabRun("standalone", "", `Object.defineProperty(navigator, "standalone", { get: () => true });`);
  check(app.opened === 0, `tabs: the installed app opens no new tab (${app.out})`);
  await evalJs(`window.name = ""`);

  // 4. hover, light mode, Classic
  await open(DESK, `${base}/themes?__mode=adv`);
  await evalJs(`document.getElementById("browse").scrollIntoView({ block: "start" })`);
  await sleep(300);
  const wordBox = await evalJs<{ x: number; y: number }>(`(() => { const a = [...document.querySelectorAll('.th-group a.th-word:not([data-lit])')][3]; const b = a.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: wordBox.x, y: wordBox.y });
  await sleep(700);
  r["hover-word"] = await evalJs<string>(`(() => { const a = document.querySelector(".th-word:hover"); return a ? a.textContent + " glow " + getComputedStyle(a, "::before").opacity + " line " + getComputedStyle(a, "::after").transform + "; spotlight " + document.querySelector("#th-spotlight .th-spot-in p:nth-of-type(2)").textContent : "none"; })()`);
  check(/glow 1 line (none|matrix\(1, 0, 0, 1)/.test(r["hover-word"] as string), `hover: a word glows and is underlined (${r["hover-word"]})`);
  await shot("themes-r4-cloud-desk.png", DESK);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });
  for (const [dark, pal, name] of [["0", "", "light"], ["0", "classic", "classic-light"], ["1", "classic", "classic-dark"]]) {
    await open(DESK, `${base}/themes?__mode=adv&__dark=${dark}${pal ? `&__pal=${pal}` : ""}`);
    await shot(`themes-r4-${name}-desk.png`, DESK);
    await evalJs(`document.getElementById("browse").scrollIntoView({ block: "start" })`);
    await shot(`themes-r4-${name}-cloud-desk.png`, DESK);
    await open(DESK, `${base}/themes/${R3}?__mode=adv&__dark=${dark}${pal ? `&__pal=${pal}` : ""}`, 2500);
    await shot(`themes-r4-${name}-theme-desk.png`, DESK);
  }
  // 6. reduced motion: the groups are there at once
  stillMotion = true;
  await open(DESK, `${base}/themes?__mode=adv`, 600);
  r["still"] = await evalJs<string>(`[...document.querySelectorAll(".th-group")].map((g) => getComputedStyle(g).animationName + "/" + getComputedStyle(g).opacity).slice(0, 3).join(" ")`);
  check(/^none\/1 none\/1 none\/1$/.test(r["still"] as string), `reduced motion: no rising (${r["still"]})`);
  stillMotion = false;
  r["logs"] = logs.splice(0);
  r["fails"] = fails;
  console.log(JSON.stringify(r, null, 2));
  console.log(fails.length ? `ROUND 4: ${fails.length} FAILED\n - ${fails.join("\n - ")}` : "ROUND 4: all checks pass");
  return fails.length;
}
/**
 * Round 5 (my brother, hub d8512f88 again): the finder at the foot (and ?ch= still lands on it), nothing lit at first,
 * the spotlight on the rail's top line and pinned while scrolling, and four hover effects. Shots:
 * docs/study-lab-v3-shots/after/themes-r5-*.png. `--r5` runs only this.
 */
async function round5() {
  const r: Record<string, unknown> = {};
  const fails: string[] = [];
  const check = (cond: unknown, what: string) => {
    if (!cond) fails.push(what);
  };
  await cdp("Page.bringToFront");
  // 1. the order: the browser, then the finder at the foot; Start here in the same order
  await open(DESK, `${base}/themes?__mode=adv`);
  r["hydration"] = await evalJs<string[]>("window.__E || ['no hydration']");
  check((r["hydration"] as string[]).length === 0, "no hydration errors");
  r["order"] = await evalJs<string>(`(() => { const y = (id) => Math.round(document.getElementById(id).getBoundingClientRect().top + ${SCROLLER}.scrollTop); const steps = [...document.querySelectorAll('nav[aria-label="Start here"] li')].map((li) => li.textContent.replace(/^[0-9]/, "").slice(0, 26)); return "browse " + y("browse") + ", finder " + y("in-a-chapter") + ", page " + ${SCROLLER}.scrollHeight + " | steps " + steps.join(" / "); })()`);
  check(/^browse (\d+), finder (\d+)/.test(r["order"] as string) && Number(/browse (\d+)/.exec(r["order"] as string)![1]) < Number(/finder (\d+)/.exec(r["order"] as string)![1]), `the finder comes after the browser (${r["order"]})`);
  check(/steps Forgiveness.* \/ Browse by group.* \/ Themes in a book/.test(r["order"] as string), `Start here in the page's order (${r["order"]})`);
  await shot("themes-r5-order-desk.png", DESK, Math.min(await height(), 4200));
  // 2. nothing lit at first: the spotlight is a prompt
  await evalJs(`document.getElementById("browse").scrollIntoView({ block: "start" })`);
  await sleep(400);
  r["empty"] = await evalJs<string>(`(() => { const sp = document.getElementById("th-spotlight"); return document.querySelectorAll(".th-word[data-lit]").length + " lit; spotlight " + sp.className.split(" ")[0] + ": " + sp.textContent.slice(0, 40); })()`);
  check(/^0 lit; spotlight th-spot-empty: Hover over a theme/.test(r["empty"] as string), `nothing lit at first (${r["empty"]})`);
  await shot("themes-r5-browse-empty-desk.png", DESK);
  // 3. the spotlight's top on the rail's top line; then, scrolled well down, both pinned below the bar, and a word far
  // down the cloud shows in it
  const tops = () => evalJs<{ rail: number; spot: number; bar: number; cloud: number }>(`(() => { const t = (e) => Math.round(e.getBoundingClientRect().top); return { rail: t(document.querySelector('nav[aria-label="Groups of themes"] ul')), spot: t(document.getElementById("th-spotlight")), bar: Math.round(document.querySelector("main").firstElementChild.getBoundingClientRect().bottom), cloud: t(document.querySelector(".th-group")) }; })()`);
  const t0 = await tops();
  r["tops-start"] = t0;
  check(Math.abs(t0.rail - t0.spot) <= 2 && Math.abs(t0.cloud - t0.rail) <= 2, `the spotlight, the rail and the cloud start on one line (${JSON.stringify(t0)})`);
  await evalJs(`${SCROLLER}.scrollTop += 900`);
  await sleep(500);
  const t1 = await tops();
  r["tops-scrolled"] = t1;
  check(Math.abs(t1.rail - t1.spot) <= 2 && t1.spot >= t1.bar && t1.spot - t1.bar <= 20, `scrolled: the rail and the spotlight pinned together below the bar (${JSON.stringify(t1)})`);
  const far = await evalJs<{ x: number; y: number; name: string }>(`(() => { const words = [...document.querySelectorAll(".th-group a.th-word")].filter((a) => { const b = a.getBoundingClientRect(); return b.top > innerHeight * 0.55 && b.bottom < innerHeight - 10; }); const a = words[words.length - 1]; const b = a.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, name: a.textContent }; })()`);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: far.x, y: far.y });
  await sleep(700);
  r["pinned"] = await evalJs<string>(`(() => { const sp = document.getElementById("th-spotlight"); const b = sp.getBoundingClientRect(); return sp.querySelector(".th-spot-in p:nth-of-type(2)").textContent + " | in view " + (b.top >= 0 && b.bottom <= innerHeight); })()`);
  check(r["pinned"] === `${far.name} | in view true`, `a word far down shows in the pinned spotlight (${r["pinned"]}; pointed at ${far.name})`);
  await shot("themes-r5-pinned-desk.png", DESK);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });
  // 4. the four hovers: one word of each, its line's origin (or its lift and ring)
  await evalJs(`${SCROLLER}.scrollTop = 0`);
  await evalJs(`document.getElementById("browse").scrollIntoView({ block: "start" })`);
  await sleep(400);
  for (const fx of ["left", "right", "centre", "ring"]) {
    const box = await evalJs<{ x: number; y: number } | null>(`(() => { const a = [...document.querySelectorAll('.th-group a.th-word[data-fx="${fx}"]')].filter((x) => { const b = x.getBoundingClientRect(); return b.top > 120 && b.bottom < innerHeight - 20; })[0]; if (!a) return null; const b = a.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
    if (!box) {
      check(false, `hover ${fx}: no such word on screen`);
      continue;
    }
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: box.x, y: box.y });
    await sleep(800);
    r[`hover-${fx}`] = await evalJs<string>(`(() => { const a = document.querySelector(".th-word:hover"); if (!a) return "none"; const af = getComputedStyle(a, "::after"); const bf = getComputedStyle(a, "::before"); return a.getAttribute("data-fx") + " " + a.textContent + " | line " + af.display + " " + af.transformOrigin + " " + af.transform + " | glow " + bf.opacity + " ring " + (bf.boxShadow.indexOf("inset") >= 0) + " | word " + getComputedStyle(a).transform; })()`);
    const v = r[`hover-${fx}`] as string;
    if (fx === "ring") check(/^ring .*line none .*glow 1 ring true \| word matrix\(1, 0, 0, 1, 0, -2\)/.test(v), `hover ring: lifts inside a ring (${v})`);
    else check(new RegExp(`^${fx} .*line block (\\S+px) .*matrix\\(1, 0, 0, 1, 0, 0\\)`).test(v), `hover ${fx}: a line drawn in (${v})`);
    if (fx === "left") check(/line block 0px /.test(v), `hover left: from the left (${v})`);
    if (fx === "right" || fx === "centre") check(!/line block 0px /.test(v), `hover ${fx}: not from the left (${v})`);
    await shot(`themes-r5-hover-${fx}-desk.png`, DESK);
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });
    await sleep(300);
  }
  // reduced motion: the ring word doesn't lift
  stillMotion = true;
  await open(DESK, `${base}/themes?__mode=adv`, 800);
  await evalJs(`document.getElementById("browse").scrollIntoView({ block: "start" })`);
  const rb = await evalJs<{ x: number; y: number }>(`(() => { const a = [...document.querySelectorAll('.th-group a.th-word[data-fx="ring"]')].filter((x) => x.getBoundingClientRect().top > 120)[0]; const b = a.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: rb.x, y: rb.y });
  await sleep(300);
  r["still-ring"] = await evalJs<string>(`(() => { const a = document.querySelector(".th-word:hover"); return a ? getComputedStyle(a).transform + " " + getComputedStyle(a, "::before").transform : "none"; })()`);
  check(/^none none$/.test(r["still-ring"] as string), `reduced motion: the ring word doesn't lift or grow (${r["still-ring"]})`);
  stillMotion = false;
  await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });
  // 1b. ?ch= (the verse menu's "Themes in this chapter") still lands on the finder, now at the foot
  await open(DESK, `${base}/themes?__mode=adv&ch=bible/jhn/3#in-a-chapter`, 2500);
  await sleep(1500);
  r["deep-link"] = await evalJs<string>(`(() => { const s = document.getElementById("in-a-chapter").getBoundingClientRect(); const o = document.getElementById("th-find-out"); const ob = o.getBoundingClientRect(); return "finder top " + Math.round(s.top) + " | answer " + Math.round(ob.top) + "-" + Math.round(ob.bottom) + " of " + innerHeight + " | " + o.textContent.replace(/[ \\n]+/g, " ").slice(0, 40) + " | focus " + (document.activeElement === o); })()`);
  check(/answer (-?\d+)-(\d+) of (\d+) \| (John 3 is in|None of John 3)/.test(r["deep-link"] as string) && (() => { const m = /answer (-?\d+)-\d+ of (\d+)/.exec(r["deep-link"] as string)!; return Number(m[1]) >= 0 && Number(m[1]) < Number(m[2]); })(), `?ch= lands on the finder's answer (${r["deep-link"]})`);
  await shot("themes-r5-deep-link-desk.png", DESK);
  // phones: as before (no spotlight; the list first)
  await open(PHONE, `${base}/themes?__mode=simple`);
  r["phone"] = await evalJs<string>(`(() => { const c = document.getElementById("th-spotlight-col"); return "spotlight shown " + !!(c && c.offsetParent) + "; sideways " + (${SCROLLER}.scrollWidth - ${SCROLLER}.clientWidth) + "; hydration " + (window.__E || []).length; })()`);
  check(r["phone"] === "spotlight shown false; sideways 0; hydration 0", `phone: as before (${r["phone"]})`);
  await shot("themes-r5-order-phone.png", PHONE, Math.min(await height(), 5200));
  r["logs"] = logs.splice(0);
  r["fails"] = fails;
  console.log(JSON.stringify(r, null, 2));
  console.log(fails.length ? `ROUND 5: ${fails.length} FAILED\n - ${fails.join("\n - ")}` : "ROUND 5: all checks pass");
  return fails.length;
}
if (r5Only) {
  const bad = await round5();
  ws.close();
  edge.kill();
  server.close();
  process.exit(bad ? 1 : 0);
}
if (r4Only) {
  const bad = await round4();
  ws.close();
  edge.kill();
  server.close();
  process.exit(bad ? 1 : 0);
}
if (r3Only) {
  const bad = await round3();
  ws.close();
  edge.kill();
  server.close();
  process.exit(bad ? 1 : 0);
}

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
  report[`finder-${v.name}`] = await evalJs<string>(`(document.querySelector("#th-find-out") || {}).textContent`);
  report[`finder-quran-${v.name}`] = await evalJs<string>(`(async () => { const i = document.getElementById("th-find-input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "Quran 2"); i.dispatchEvent(new Event("input", { bubbles: true })); await new Promise((r) => setTimeout(r, 100)); i.form.requestSubmit(); await new Promise((r) => setTimeout(r, 2000)); const o = document.querySelector("#th-find-out"); return o.textContent + " | " + [...o.querySelectorAll("a")].map((a) => a.getAttribute("href")).slice(0, 2).join(" "); })()`);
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
report["finder-past"] = await evalJs<string>(`(async () => { const i = document.getElementById("th-find-input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "MN 999"); i.dispatchEvent(new Event("input", { bubbles: true })); await new Promise((r) => setTimeout(r, 100)); i.form.requestSubmit(); await new Promise((r) => setTimeout(r, 500)); const o = document.querySelector("#th-find-out"); return o.textContent + " | links " + o.querySelectorAll("a").length; })()`);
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
const r3bad = (await round3()) + (await round4()) + (await round5());
ws.close();
edge.kill();
server.close();
process.exit(r3bad ? 1 : 0);
