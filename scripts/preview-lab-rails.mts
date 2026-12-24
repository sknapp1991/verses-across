// The shared section rail (src/components/lab/tool-shell.tsx SectionNav) on the other Study lab pages, after Themes'
// round 3 changed how it lights (my brother, hub d8512f88). The same hydrated preview as scripts/preview-themes.mts
// (react-dom/server HTML, an esbuild bundle that hydrates it, our Tailwind, public/ served on 127.0.0.1, the rest from
// the live site), driving headless Edge: on Letters as numbers and Word journeys (the pages with a rail) at 1440 and on
// a phone, the rail's dot while scrolling, a click keeping its section lit, the phone's chip row; on Echoes and Pop
// culture (no rail), that none is drawn.
//   npx tsx scripts/preview-lab-rails.mts [outDir]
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
const outDir = args.filter((a) => !a.startsWith("--"))[0] ?? "docs/study-lab-v3-shots/after";
// (VA_PREVIEW_TMP: a folder of its own, so two runs at once don't share one Edge profile)
const tmp = process.env.VA_PREVIEW_TMP ?? path.join(os.tmpdir(), "va-preview-lab-rails");
mkdirSync(tmp, { recursive: true });
const serveOnly = args.includes("--serve");

// 1. the props each server page passes (src/app/<page>/page.tsx)
import echoRows from "../public/echoes/v2/rows.json";
import articleIndex from "../public/articles/index.json";
const { releasedDives } = await import("../src/lib/deep-dives");
type Art = { slug: string; status?: string };
const arts = articleIndex as Art[];
const popProps = {
  articleDives: arts.filter((a) => a.status === "published" && a.slug.startsWith("pop-")).map((a) => a.slug.slice(4)),
  articles: arts.filter((a) => a.status === "published").map((a) => a.slug),
  released: releasedDives().map((d) => d.id),
};
const C = {
  letters: { file: "src/components/layers-view", name: "LayersView", path: "/aleph-alpha-alif", props: {} },
  journeys: { file: "src/components/word-journeys", name: "WordJourneys", path: "/word-journeys", props: {} },
  echoes: { file: "src/components/echoes", name: "Echoes", path: "/echoes", props: echoRows },
  pop: { file: "src/components/pop-culture-bible", name: "PopCultureBible", path: "/pop-culture-bible", props: popProps },
} as const;

// 2. the server's HTML, inside a stand-in router
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const tree = (Comp: ComponentType<never>, props: unknown, at: string) =>
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: at }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, createElement(Comp, props as never)))));
const PAGES: Record<string, { body: string; props: unknown; c: string }> = {};
for (const [k, c] of Object.entries(C)) {
  const mod = (await import(`../${c.file}`)) as Record<string, ComponentType<never>>;
  PAGES[c.path] = { body: renderToString(tree(mod[c.name], c.props, c.path)), props: c.props, c: k };
}

// 3. the same trees for the browser, hydrating that HTML
const entry = path.join(tmp, "entry.tsx");
const imp = (p: string) => JSON.stringify(path.join(root, p).replace(/\\/g, "/"));
writeFileSync(
  entry,
  `import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, PathParamsContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
${Object.entries(C).map(([k, c]) => `import { ${c.name} as ${k} } from ${imp(c.file)};`).join("\n")}
const ALL = { ${Object.keys(C).join(", ")} } as Record<string, never>;
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const w = window as unknown as { __P: never; __C: string; __E: string[]; __H: boolean };
const errors: string[] = (w.__E = []);
hydrateRoot(document.getElementById("root")!, createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: location.pathname }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams(location.search) as never }, createElement(ALL[w.__C], w.__P))))), {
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
  const p = PAGES[u.pathname];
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
console.log("serving", Object.keys(PAGES).map((p) => base + p).join(" "));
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
/** Reduced motion, emulated with the colour scheme (both go through one setEmulatedMedia). */
const stillMotion = false;
async function open(v: View, url: string, settle = 1800) {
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

const sideways = (v: View) =>
  evalJs<string>(`(() => { const m = ${SCROLLER}; const bad = [...document.querySelectorAll("main *")].filter((e) => e.getBoundingClientRect().right > ${v.w} + 1 && e.getBoundingClientRect().width > 0).filter((e) => { let p = e.parentElement; while (p) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") return p.tagName === "MAIN"; p = p.parentElement; } return true; }).slice(0, 5).map((e) => e.tagName + "." + String(e.className).slice(0, 60)); return "main " + m.scrollWidth + "/" + m.clientWidth + (bad.length ? " culprits " + bad.join(", ") : ""); })()`);

const fails: string[] = [];
const check = (cond: unknown, what: string) => {
  if (!cond) fails.push(what);
};
const RAIL = `nav[aria-label="On this page"]`;
const STATE = `(() => {
  const m = ${SCROLLER}; const top = m.getBoundingClientRect().top + 64; const bot = Math.min(innerHeight, m.getBoundingClientRect().bottom);
  const rail = [...document.querySelectorAll('${RAIL} a')];
  const lit = rail.filter((a) => a.hasAttribute("data-lit")).map((a) => a.getAttribute("href").slice(1));
  const cur = (rail.filter((a) => a.getAttribute("aria-current") === "location")[0] || { getAttribute: () => "#" }).getAttribute("href").slice(1);
  const pos = rail.map((a) => { const id = a.getAttribute("href").slice(1); const e = document.getElementById(id); const b = e ? e.getBoundingClientRect() : { top: 0, bottom: 0, height: 0 }; return id + "@" + Math.round(b.top) + "-" + Math.round(b.bottom); });
  const onScreen = rail.map((a) => a.getAttribute("href").slice(1)).filter((id) => { const e = document.getElementById(id); if (!e) return false; const b = e.getBoundingClientRect(); if (!b.height) return false; return Math.min(b.bottom, bot) - Math.max(b.top, top) > 0; });
  const pinned = rail.map((a) => a.getAttribute("href").slice(1)).filter((id) => { for (let e = document.getElementById(id); e && e !== m; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === "sticky" || p === "fixed") return true; } return false; });
  return { lit, cur, onScreen, pinned, pos, at: Math.round(m.scrollTop), end: Math.round(m.scrollHeight - m.clientHeight), h: innerHeight };
})()`;
type St = { lit: string[]; cur: string; onScreen: string[]; pinned: string[]; pos: string[]; at: number; end: number; h: number };
const D1280: View = { name: "d1280", w: 1280, h: 800, phone: false };
for (const v of [D1280, DESK, PHONE]) {
  const mode = v.phone ? "simple" : "adv";
  for (const key of (v === D1280 ? ["letters"] : ["letters", "journeys", "echoes", "pop"]) as (keyof typeof C)[]) {
    const c = C[key];
    await open(v, `${base}${c.path}?__mode=${mode}`, 3000);
    const tag = `${key}-${v.name}`;
    report[`${tag}-hydration`] = await evalJs<string[]>("window.__E || ['no hydration']");
    report[`${tag}-logs`] = logs.splice(0).filter((l) => !/Failed to load resource|favicon/.test(l)).slice(0, 4);
    const ids = await evalJs<string[]>(`[...document.querySelectorAll('${RAIL} a')].map((a) => a.getAttribute("href").slice(1))`);
    report[`${tag}-rail`] = ids;
    if (key === "echoes" || key === "pop") {
      check(ids.length === 0, `${tag}: no rail expected, found ${ids.join(",")}`);
      report[`${tag}-sideways`] = await sideways(v);
      continue;
    }
    check(ids.length >= 2, `${tag}: the rail is there`);
    if (ids.length < 2) continue;
    // scrolling down in steps: the current one is on screen and lit, and is the one the eye is on (the last whose top
    // has passed the upper quarter, or the first on screen at the top)
    const seenCur = new Set<string>();
    const trail: string[] = [];
    for (let k = 0; k < 120; k++) {
      const st = await evalJs<St>(STATE);
      seenCur.add(st.cur);
      if (!trail.length || trail[trail.length - 1].split(" ")[0] !== st.cur) trail.push(`${st.cur} (at ${st.at})`);
      check(st.lit.indexOf(st.cur) >= 0, `${tag}: at ${st.at} the current ${st.cur} isn't lit`);
      check(st.lit.length === 1, `${tag}: at ${st.at} "one" mode lit ${st.lit.length} (${st.lit.join(",")})`);
      // (a section held in place, Letters' key in its sticky side panel, never takes the dot by scrolling)
      check(st.pinned.indexOf(st.cur) < 0, `${tag}: at ${st.at} the dot went to ${st.cur}, which is held in place (sticky)`);
      if (st.onScreen.length) check(st.onScreen.indexOf(st.cur) >= 0, `${tag}: at ${st.at} the current ${st.cur} is off screen (on screen: ${st.onScreen.join(",")}; ${st.pos.join(" ")})`);
      if (st.at >= st.end) {
        report[`${tag}-bottom`] = st;
        break;
      }
      await evalJs(`${SCROLLER}.scrollTop += 120`);
      await sleep(130);
    }
    report[`${tag}-trail`] = trail.join(" -> ");
    const pinnedNow = (await evalJs<St>(STATE)).pinned;
    report[`${tag}-pinned`] = pinnedNow;
    check(seenCur.size === ids.filter((x) => pinnedNow.indexOf(x) < 0).length, `${tag}: every section current at some point (${[...seenCur].join(",")} of ${ids.join(",")})`);
    // clicking each, from the top: it stays the current one and has focus; the page frame doesn't move
    for (const id of ids) {
      await evalJs(`${SCROLLER}.scrollTop = 0`);
      await sleep(300);
      await evalJs(`document.querySelector('${RAIL} a[href="#${id}"]').click()`);
      const got: string[] = [];
      for (const ms of [60, 400, 1200]) {
        await sleep(ms === 60 ? 60 : ms === 400 ? 340 : 800);
        got.push(await evalJs<string>(`(document.querySelector('${RAIL} a[aria-current="location"]') || { getAttribute: () => "none" }).getAttribute("href")`));
      }
      report[`${tag}-click-${id}`] = got.join(" ");
      check(got.every((g) => g === `#${id}`), `${tag}: clicking ${id} keeps it lit (${got.join(" ")})`);
      const doc = await evalJs<string>(`(document.scrollingElement || document.documentElement).scrollTop + " " + document.activeElement.id`);
      check(doc === `0 ${id}`, `${tag}: after clicking ${id}, document scroll / focus: ${doc}`);
      // and a later scroll away hands it back to the measuring
    }
    // the flash is off on these pages (opt-in)
    check(await evalJs<boolean>(`!document.querySelector("[data-rail-flash]")`), `${tag}: no flash (Themes only)`);
    if (v.phone) {
      // the chip row: the lit chip in sight after scrolling to the end, and the row never moves the page sideways
      await evalJs(`${SCROLLER}.scrollTop = ${SCROLLER}.scrollHeight`);
      await sleep(600);
      report[`${tag}-chips`] = await evalJs<string>(`(() => { const ul = document.querySelector('${RAIL} ul'); const a = ul.querySelector('a[aria-current="location"]'); if (!a) return "no current"; const u = ul.getBoundingClientRect(); const b = a.getBoundingClientRect(); return a.getAttribute("href") + " in sight " + (b.left >= u.left - 1 && b.right <= u.right + 1) + " row " + ul.scrollLeft + "/" + (ul.scrollWidth - ul.clientWidth); })()`);
      check(/in sight true/.test(report[`${tag}-chips`] as string), `${tag}: the lit chip is in sight (${report[`${tag}-chips`]})`);
      report[`${tag}-sideways`] = await sideways(v);
      check(/^main (\d+)\/\1/.test(report[`${tag}-sideways`] as string), `${tag}: sideways scroll (${report[`${tag}-sideways`]})`);
      await evalJs(`${SCROLLER}.scrollTop = 0`);
      await sleep(300);
    }
    await shot(`rails-${tag}.png`, v);
  }
}
// The side panel (ToolShell's aside, 1280px and up) and the panel inside it: one scrollbar, not two (Fable, on the sticky
// fix: the panels were as tall as the aside's whole room, 0.25rem more than it has inside its padding, so both scrolled)
const D1440: View = { name: "d1440", w: 1440, h: 900, phone: false };
const D1280b: View = { name: "d1280", w: 1280, h: 800, phone: false };
for (const v of [D1280b, D1440]) {
  for (const key of ["letters", "journeys", "echoes", "pop"] as (keyof typeof C)[]) {
    const c = C[key];
    await open(v, `${base}${c.path}?__mode=adv`, 3000);
    const tag = `${key}-${v.name}`;
    // scrolled down a little, so the aside is stuck below the bar
    await evalJs(`${SCROLLER}.scrollTop = 600`);
    await sleep(500);
    report[`${tag}-scrollers`] = await evalJs<string>(`(() => { const a = document.querySelector("main aside"); if (!a || !a.offsetParent) return "no aside"; const all = [a, ...a.querySelectorAll("*")].filter((e) => { const o = getComputedStyle(e).overflowY; return (o === "auto" || o === "scroll") && e.scrollHeight > e.clientHeight + 1 && e.clientHeight > 40; }); return all.length + " scrolling: " + all.map((e) => (e.id || e.tagName.toLowerCase()) + " " + e.scrollHeight + "/" + e.clientHeight).join(", "); })()`);
    check(!/^[2-9]\d* scrolling/.test(report[`${tag}-scrollers`] as string), `${tag}: one scrollbar in the side panel (${report[`${tag}-scrollers`]})`);
  }
}
console.log(JSON.stringify(report, null, 2));
console.log(fails.length ? `RAILS: ${fails.length} FAILED\n - ${fails.join("\n - ")}` : "RAILS: all checks pass");
ws.close();
edge.kill();
server.close();
process.exit(fails.length ? 1 : 0);
