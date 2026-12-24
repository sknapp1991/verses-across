// A hydrated local preview of the three info pages (/bible-history, /differences, /about), for their facelift (my
// brother, hub 9a91230c). Copied from scripts/preview-themes.mts: no dev server and no full build (`next build` needs
// ~11-16 GB on this shared PC). Renders each page's server component (src/app/<page>/page.tsx) to HTML with
// react-dom/server, bundles the same tree with esbuild and hydrates it, compiles our Tailwind from the sources, and
// serves it with public/ on 127.0.0.1 (anything else from the live site). Then headless Edge over the DevTools
// protocol: each page's height at 1440, 1280 and 390, screenshots in dark and light (prefers-color-scheme emulated, as
// the site follows it when nothing is saved), hydration errors, sideways scrolling at 390 and 360, and (after) the
// Classic palette, the rail's light, reduced motion and the 44px targets.
//   npx tsx scripts/preview-info-pages.mts [outDir] [--before]   (default docs/info-pages-shots/after)
//   npx tsx scripts/preview-info-pages.mts --serve               (just serve, for a look by hand)
// VA_PREVIEW_TMP: a folder of its own, so two runs at once don't share one Edge profile.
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
const isBefore = args.includes("--before");
const outDir = args.filter((a) => !a.startsWith("--"))[0] ?? (isBefore ? "docs/info-pages-shots/before" : "docs/info-pages-shots/after");
const tmp = process.env.VA_PREVIEW_TMP ?? path.join(os.tmpdir(), "va-preview-info-pages");
mkdirSync(tmp, { recursive: true });

// 1. the server's HTML, inside a stand-in router
const { default: History } = await import("../src/app/bible-history/page");
const { default: Differences } = await import("../src/app/differences/page");
const { default: About } = await import("../src/app/about/page");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const tree = (C: ComponentType, at: string) =>
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: at }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, createElement(C)))));
const PAGES: Record<string, { body: string; c: string; name: string }> = {
  "/bible-history": { body: renderToString(tree(History, "/bible-history")), c: "history", name: "history" },
  "/differences": { body: renderToString(tree(Differences, "/differences")), c: "differences", name: "differences" },
  "/about": { body: renderToString(tree(About, "/about")), c: "about", name: "about" },
};

// (--only=about: just that page, e.g. for one page's own round; the server still serves all three)
const only = (args.filter((x) => x.startsWith("--only="))[0] ?? "").slice(7);
const LIST = Object.entries(PAGES).filter(([, p]) => !only || p.name === only);

// 2. the same trees for the browser, hydrating that HTML
const entry = path.join(tmp, "entry.tsx");
const imp = (p: string) => JSON.stringify(path.join(root, p).replace(/\\/g, "/"));
writeFileSync(
  entry,
  `import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, PathParamsContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import History from ${imp("src/app/bible-history/page")};
import Differences from ${imp("src/app/differences/page")};
import About from ${imp("src/app/about/page")};
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const w = window as unknown as { __C: string; __E: string[]; __H: boolean };
const errors: string[] = (w.__E = []);
const C = (w.__C === "history" ? History : w.__C === "differences" ? Differences : About) as never;
hydrateRoot(document.getElementById("root")!, createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: location.pathname }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams(location.search) as never }, createElement(C))))), {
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

// 3. our CSS, compiled from the sources as the build would
const compiler = await compile(readFileSync("src/app/globals.css", "utf8"), { base: path.join(root, "src/app"), onDependency: () => {} });
const css = compiler.build(new Scanner({ sources: [{ base: path.join(root, "src"), pattern: "**/*", negated: false }] }).scan());
const { THEME_INIT_SCRIPT } = await import("../src/lib/theme-script");
const livePage = await (await fetch("https://versesacross.com/about")).text();
const htmlTag = /<html[^>]*>/.exec(livePage)?.[0] ?? "<html>";
const fontClasses = (/class="([^"]*)"/.exec(htmlTag)?.[1] ?? "").split(/\s+/).filter((c) => c && c !== "dark" && c !== "light").join(" ");
// the live stylesheets (for the fonts), less any rules for the new classes (ip-*), so a deployed copy can't leak in
const sheetHrefs = ((/<head>([\s\S]*?)<\/head>/.exec(livePage)?.[1] ?? "").match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? []).map((l) => /href="([^"]+)"/.exec(l)?.[1] ?? "").filter(Boolean);
const liveCss: string[] = [];
for (const h of sheetHrefs) {
  const sheetUrl = new URL(h, "https://versesacross.com");
  const sheet = await (await fetch(sheetUrl)).text().catch(() => "");
  liveCss.push(sheet.replace(/[^{}]*\.ip-[^{}]*\{[^{}]*\}/g, "").replace(/url\((["']?)(?!data:|https?:|\/)([^)"']+)\1\)/g, (_m, q: string, u: string) => `url(${q}${new URL(u, sheetUrl).pathname}${q})`));
}
const links = `<style>${liveCss.join("\n")}</style>`;
const page = (p: { body: string; c: string }, dark: boolean, pal = "") => `<!doctype html><html lang="en" class="${fontClasses} antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${links}<script>${pal ? `localStorage.setItem("gs:settings:v1",${JSON.stringify(JSON.stringify({ uiPalette: pal }))})` : 'localStorage.removeItem("gs:settings:v1")'};sessionStorage.clear();</script><script>${THEME_INIT_SCRIPT}</script><script>document.documentElement.classList.toggle("dark",${dark});</script><style>${css}</style></head>
<body class="overflow-hidden"><div id="root">${p.body}</div><script>window.__C=${JSON.stringify(p.c)}</script><script type="module" src="/__bundle.js"></script></body></html>`;

// 4. serve it
const TYPES: Record<string, string> = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", "http://x");
  const p = PAGES[u.pathname];
  if (p) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page(p, u.searchParams.get("__dark") !== "0", (u.searchParams.get("__pal") ?? "").replace(/[^a-z]/g, "")));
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
console.log("serving", Object.keys(PAGES).map((p) => base + p).join(" "));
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
const D1440: View = { name: "1440", w: 1440, h: 900, phone: false };
const D1280: View = { name: "1280", w: 1280, h: 800, phone: false };
const PHONE: View = { name: "390", w: 390, h: 844, phone: true };
const P360: View = { name: "360", w: 360, h: 740, phone: true };
let still = false;
async function open(v: View, url: string, settle = 1600) {
  const light = new URL(url).searchParams.get("__dark") === "0";
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: light ? "light" : "dark" }, { name: "prefers-reduced-motion", value: still ? "reduce" : "no-preference" }] });
  await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: v.phone });
  await cdp("Page.navigate", { url });
  await sleep(settle);
  await evalJs(`new Promise((ok) => { let n = 0; const t = setInterval(() => { if (window.__H || ++n > 40) { clearInterval(t); ok(1); } }, 100); })`).catch(() => 0);
  await sleep(700);
}
const SCROLLER = `(document.querySelector("main.overflow-y-auto") || document.scrollingElement)`;
const height = () => evalJs<number>(`${SCROLLER}.scrollHeight`);
async function shot(file: string, v: View, tall?: number) {
  await evalJs(`document.querySelectorAll("img[loading=lazy]").forEach((i) => { i.loading = "eager"; })`);
  if (tall) await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: tall, deviceScaleFactor: 1, mobile: v.phone });
  await sleep(700);
  const r = await cdp<{ data: string }>("Page.captureScreenshot", { format: "png" });
  writeFileSync(path.join(outDir, file), Buffer.from(r.data, "base64"));
  if (tall) await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  console.log("  shot", file);
}

const report: Record<string, unknown> = {};
const fails: string[] = [];
mkdirSync(outDir, { recursive: true });

for (const [route, p] of LIST) {
  for (const v of [D1440, D1280, PHONE]) {
    for (const dark of [true, false]) {
      const tag = `${p.name}-${v.name}${dark ? "-dark" : "-light"}`;
      await open(v, `${base}${route}?__dark=${dark ? 1 : 0}`);
      const h = await height();
      report[`${tag}-height`] = h;
      const errs = await evalJs<string[]>("window.__E || ['no hydration']");
      if (errs.length) {
        report[`${tag}-hydration-errors`] = errs;
        fails.push(`${tag}: hydration errors`);
      }
      const l = logs.splice(0).filter((x) => !/Failed to load resource|ERR_|net::/.test(x));
      if (l.length) report[`${tag}-logs`] = l;
      if (!dark) report[`${tag}-is`] = await evalJs<string>(`document.documentElement.classList.contains("dark") ? "dark" : "light"`);
      const sw = await evalJs<string>(`(() => { const m = ${SCROLLER}; return m.scrollWidth + "/" + m.clientWidth; })()`);
      const [a, b] = sw.split("/").map(Number);
      if (a > b + 1) fails.push(`${tag}: scrolls sideways (${sw})`);
      await shot(`${tag}.png`, v);
      // the whole page, in dark, once per width (capped: Edge's screenshots stop at about 16k px)
      if (dark) await shot(`${tag}-tall.png`, v, Math.min(h + 8, 15000));
    }
  }
  // 360: nothing sideways
  await open(P360, `${base}${route}`);
  const sw = await evalJs<string>(`(() => { const m = ${SCROLLER}; const wide = [...m.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest(".overflow-x-auto, .lab-rail, [data-scrolls]"); }).slice(0, 5).map((e) => e.tagName + "." + String(e.className).slice(0, 60)); return m.scrollWidth + "/" + m.clientWidth + " " + wide.join(" | "); })()`);
  report[`${p.name}-360-sideways`] = sw;
  const [a, b] = sw.split(" ")[0].split("/").map(Number);
  if (a > b + 1) fails.push(`${p.name} 360: scrolls sideways (${sw})`);
}

if (!isBefore) {
  // the Classic palette, light and dark (and the default Warm above)
  for (const [route, p] of LIST) {
    for (const dark of [true, false]) {
      await open(D1440, `${base}${route}?__dark=${dark ? 1 : 0}&__pal=classic`);
      report[`${p.name}-classic-${dark ? "dark" : "light"}-palette`] = await evalJs<string>(`document.documentElement.getAttribute("data-palette")`);
      await shot(`${p.name}-1440-classic-${dark ? "dark" : "light"}.png`, D1440);
    }
    await open(PHONE, `${base}${route}?__dark=0&__pal=classic`);
    await shot(`${p.name}-390-classic-light.png`, PHONE);
  }

  // the rail: a click lights its target (the light then fades); the rail is sticky; Share is in the top bar
  for (const [route, p] of LIST) {
    await open(D1440, `${base}${route}`);
    const r = await evalJs<Record<string, unknown>>(`(async () => {
      const nav = document.querySelector('nav[aria-label="On this page"]');
      const links = nav ? [...nav.querySelectorAll("a[href^='#']")] : [];
      const pick = links[Math.min(2, links.length - 1)];
      if (!pick) return { rail: false };
      const target = document.getElementById(pick.getAttribute("href").slice(1));
      pick.click();
      await new Promise((ok) => setTimeout(ok, 120));
      const lit = target.hasAttribute("data-flash");
      const flashOpacity = getComputedStyle(target, "::before").opacity;
      await new Promise((ok) => setTimeout(ok, 1500));
      const navTop = Math.round(nav.getBoundingClientRect().top);
      const targetTop = Math.round(target.getBoundingClientRect().top);
      await new Promise((ok) => setTimeout(ok, 1800));
      const after = target.hasAttribute("data-flash");
      const share = !!document.querySelector('.sticky [aria-label="Share this page"]');
      const focused = document.activeElement === target;
      return { rail: true, links: links.length, lit, flashOpacity, navTop, targetTop, unlitLater: !after, share, focused, sticky: getComputedStyle(nav).position };
    })()`);
    report[`${p.name}-rail`] = r;
    if (!r.rail || !r.lit || r.flashOpacity !== "1" || !r.unlitLater || !r.share || r.sticky !== "sticky") fails.push(`${p.name}: rail/flash/share check ${JSON.stringify(r)}`);
    await shot(`${p.name}-1440-scrolled.png`, D1440);
  }

  // arriving at a part from elsewhere (the helper's "/about#helper-privacy", ai-window.tsx): the item is lit, then fades,
  // and its bullet (.ip-list li::after) stays visible beside .lab-flash's ::before
  if (!only || only === "about") {
    // (sampled from the start: the light comes 250ms after hydration and fades from 1.6s)
    await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
    await cdp("Emulation.setDeviceMetricsOverride", { width: D1440.w, height: D1440.h, deviceScaleFactor: 1, mobile: false });
    await cdp("Emulation.setTouchEmulationEnabled", { enabled: false });
    // (from another page: the tab is on /about already, and a hash change alone loads nothing)
    await cdp("Page.navigate", { url: "about:blank" });
    await sleep(300);
    await cdp("Page.navigate", { url: `${base}/about#helper-privacy` });
    await sleep(300);
    const r = await evalJs<Record<string, unknown>>(`(async () => {
      let li = null, lit = false, flash = "0";
      for (let i = 0; i < 60 && !lit; i++) {
        await new Promise((ok) => setTimeout(ok, 100));
        li = document.getElementById("helper-privacy");
        if (li && li.hasAttribute("data-flash")) { lit = true; await new Promise((ok) => setTimeout(ok, 50)); flash = getComputedStyle(li, "::before").opacity; }
      }
      const dot = getComputedStyle(li, "::after");
      const bullet = dot.content !== "none" && dot.backgroundColor !== "rgba(0, 0, 0, 0)" && dot.width !== "auto";
      const top = Math.round(li.getBoundingClientRect().top);
      await new Promise((ok) => setTimeout(ok, 3000));
      return { lit, flash, bullet, top, unlitLater: !li.hasAttribute("data-flash"), bulletAfter: getComputedStyle(li, "::after").backgroundColor !== "rgba(0, 0, 0, 0)" };
    })()`);
    report["about-arrive-helper-privacy"] = r;
    if (!r.lit || r.flash !== "1" || !r.bullet || !r.bulletAfter || !r.unlitLater) fails.push(`about#helper-privacy arrival: ${JSON.stringify(r)}`);
    await cdp("Page.navigate", { url: "about:blank" });
    await sleep(300);
    await open(D1440, `${base}/about#helper-privacy`, 0);
    await shot("about-1440-arrive-helper-privacy.png", D1440);
  }
  // Why Bibles differ on a phone (skipped with --only= another page): the next Bible's text peeks in (about a fifth), so it's clear there is more
  for (const v of !only || only === "differences" ? [P360, PHONE] : []) {
    await open(v, `${base}/differences`);
    const peek = await evalJs<number[]>(`[...document.querySelectorAll(".ip-trio")].slice(0, 6).map((t) => { const box = t.getBoundingClientRect(); const b = t.children[1].getBoundingClientRect(); return Math.round(((box.right - b.left) / b.width) * 100) / 100; })`);
    report[`differences-${v.name}-peek`] = peek;
    if (peek.some((x) => x < 0.12 || x > 0.3)) fails.push(`differences ${v.name}: the next text peeks in by ${peek.join(", ")} (want ~0.15-0.2)`);
    await evalJs(`document.querySelector(".ip-trio").scrollIntoView({ block: "center" })`);
    await shot(`differences-${v.name}-peek.png`, v);
  }

  // 44px targets (links and buttons that aren't in running text), keyboard: everything focusable has a visible ring
  for (const [route, p] of LIST) {
    for (const v of [D1440, PHONE]) {
      await open(v, `${base}${route}`);
      const small = await evalJs<string[]>(`(() => {
        const m = ${SCROLLER};
        return [...m.querySelectorAll("a[href], button")].filter((e) => {
          if (!e.getClientRects().length) return false;
          if (e.closest("p, li:not([data-target]), footer")) return false;   // links inside running text
          if (e.closest(".sticky")) return false;   // the shared slim top bar (article-top-bar.tsx, not this page's): checked on its own pages
          const r = e.getBoundingClientRect();
          return r.height < 44 - 0.5 || r.width < 24;
        }).map((e) => (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 40));
      })()`);
      report[`${p.name}-${v.name}-small-targets`] = small;
      if (small.length) fails.push(`${p.name} ${v.name}: targets under 44px: ${small.join(" | ")}`);
    }
  }

  // reduced motion: nothing animates
  still = true;
  for (const [route, p] of LIST) {
    await open(D1440, `${base}${route}`);
    const moving = await evalJs<string[]>(`[...document.querySelectorAll("[class*='ip-']")].filter((e) => { const s = getComputedStyle(e); return (s.animationName && s.animationName !== "none") || (parseFloat(s.transitionDuration) > 0 && !/^(color|opacity)$/.test(s.transitionProperty)); }).slice(0, 5).map((e) => String(e.className).slice(0, 60))`);
    report[`${p.name}-reduced-motion-moving`] = moving;
    if (moving.length) fails.push(`${p.name}: moves with reduced motion: ${moving.join(" | ")}`);
  }
  still = false;

  // heights against before
  const beforeFile = path.join(path.dirname(outDir), "before", "report.json");
  if (existsSync(beforeFile)) {
    const was = JSON.parse(readFileSync(beforeFile, "utf8")) as Record<string, unknown>;
    const table: Record<string, string> = {};
    for (const k of Object.keys(report).filter((x) => x.endsWith("-dark-height"))) {
      table[k.replace(/-dark-height$/, "")] = `${was[k]} -> ${report[k]}`;
      // (About is exempt: its privacy items stay in full view, never folded, the review's call: it may grow on a phone)
      if (k.indexOf("-390-") > 0 && !k.startsWith("about-") && typeof was[k] === "number" && (report[k] as number) > (was[k] as number)) fails.push(`${k}: ${report[k]}px on a phone, longer than before (${was[k]}px)`);
    }
    report.heights = table;
  }
}

report.fails = fails;
writeFileSync(path.join(outDir, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close();
edge.kill();
server.close();
process.exit(fails.length ? 1 : 0);
