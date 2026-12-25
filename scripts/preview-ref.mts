// A hydrated local preview of /ref entry pages, for the "See also" row (scripts/kb/see-also.py). Made the way
// scripts/preview-info-pages.mts is: no dev server and no full build (`next build` needs ~11-16 GB on this shared PC).
// Renders src/app/ref/[slug]/page.tsx (an async server component, awaited here) to HTML with react-dom/server, bundles
// the same tree with esbuild and hydrates it, compiles our Tailwind from the sources, and serves it with public/ on
// 127.0.0.1 (fonts from the live site). Then headless Edge (scripts/lib/edge-cdp.ts): screenshots in dark and light at
// 1440 and 390 (the whole page), hydration errors, the See also row's targets (44px), and an entry with no neighbours
// shows no row.
//   npx tsx scripts/preview-ref.mts [outDir] [slug ...]   (default docs/ref-see-also-shots; gibeah odin meister-eckhart)
// VA_PREVIEW_TMP: a folder of its own, so two runs at once don't share one Edge profile.
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import os from "node:os";
import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { build } from "esbuild";
// @ts-expect-error -- ws ships no types here; only its constructor, send, on and once are used
import WebSocket from "ws";
import { launchEdge } from "./lib/edge-cdp";

process.env.NEXT_PUBLIC_SITE = "scriptures";
const root = process.cwd();
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const outDir = args[0] ?? "docs/ref-see-also-shots";
const SLUGS = args.length > 1 ? args.slice(1) : ["gibeah", "odin", "meister-eckhart"];
const tmp = process.env.VA_PREVIEW_TMP ?? path.join(os.tmpdir(), "va-preview-ref");
mkdirSync(tmp, { recursive: true });

// 1. the server's HTML, inside a stand-in router
const { default: RefPage } = await import("../src/app/ref/[slug]/page");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const wrap = (el: ReactNode, at: string) =>
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: at }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, el))));
const BODIES: Record<string, string> = {};
for (const s of SLUGS) BODIES[`/ref/${s}`] = renderToString(wrap(await RefPage({ params: Promise.resolve({ slug: s }) }), `/ref/${s}`));

// 2. the same tree for the browser, hydrating that HTML
const entry = path.join(tmp, "entry.tsx");
const imp = (p: string) => JSON.stringify(path.join(root, p).replace(/\\/g, "/"));
writeFileSync(
  entry,
  `import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, PathParamsContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import RefPage from ${imp("src/app/ref/[slug]/page")};
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const w = window as unknown as { __E: string[]; __H: boolean };
const errors: string[] = (w.__E = []);
const slug = location.pathname.replace(/^\\/ref\\//, "");
const el = await RefPage({ params: Promise.resolve({ slug }) });
hydrateRoot(document.getElementById("root")!, createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: location.pathname }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams(location.search) as never }, el)))), {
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
  // (es2022 only for this harness's top-level await; the page itself ships through Next's own build)
  target: "es2022",
  jsx: "automatic",
  tsconfig: path.join(root, "tsconfig.json"),
  nodePaths: [path.join(root, "node_modules")],
  define: { "process.env.NODE_ENV": process.env.PREVIEW_DEV ? '"development"' : '"production"', "process.env.NEXT_PUBLIC_SITE": '"scriptures"', "process.env": "{}" },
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
const sheetHrefs = ((/<head>([\s\S]*?)<\/head>/.exec(livePage)?.[1] ?? "").match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? []).map((l) => /href="([^"]+)"/.exec(l)?.[1] ?? "").filter(Boolean);
const liveCss: string[] = [];
for (const h of sheetHrefs) {
  const sheetUrl = new URL(h, "https://versesacross.com");
  const sheet = await (await fetch(sheetUrl)).text().catch(() => "");
  liveCss.push(sheet.replace(/url\((["']?)(?!data:|https?:|\/)([^)"']+)\1\)/g, (_m, q: string, u: string) => `url(${q}${new URL(u, sheetUrl).pathname}${q})`));
}
const page = (body: string, dark: boolean) => `<!doctype html><html lang="en" class="${fontClasses} antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>${liveCss.join("\n")}</style><script>localStorage.removeItem("gs:settings:v1");sessionStorage.clear();</script><script>${THEME_INIT_SCRIPT}</script><script>document.documentElement.classList.toggle("dark",${dark});</script><style>${css}</style></head>
<body class="overflow-hidden"><div id="root">${body}</div><script type="module" src="/__bundle.js"></script></body></html>`;

// 4. serve it
const TYPES: Record<string, string> = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", "http://x");
  const body = BODIES[u.pathname];
  if (body) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page(body, u.searchParams.get("__dark") !== "0"));
  }
  if (u.pathname === "/__bundle.js") {
    res.writeHead(200, { "content-type": "text/javascript" });
    return res.end(readFileSync(path.join(tmp, "bundle.js")));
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

// 5. headless Edge over the DevTools protocol
const EDGE = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"].find((p) => existsSync(p))!;
const { edge, pageWs } = await launchEdge(EDGE, path.join(tmp, "edge"));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ws = new WebSocket(pageWs, { perMessageDeflate: false });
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
const VIEWS: View[] = [
  { name: "1440", w: 1440, h: 900, phone: false },
  { name: "390", w: 390, h: 844, phone: true },
];
const SCROLLER = `(document.querySelector("main.overflow-y-auto") || document.scrollingElement)`;
const report: Record<string, unknown> = {};
const fails: string[] = [];
mkdirSync(outDir, { recursive: true });
for (const s of SLUGS) {
  for (const v of VIEWS) {
    for (const dark of [true, false]) {
      const tag = `${s}-${v.name}-${dark ? "dark" : "light"}`;
      await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }] });
      await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
      await cdp("Emulation.setTouchEmulationEnabled", { enabled: v.phone });
      await cdp("Page.navigate", { url: `${base}/ref/${s}?__dark=${dark ? 1 : 0}` });
      await sleep(1500);
      await evalJs(`new Promise((ok) => { let n = 0; const t = setInterval(() => { if (window.__H || ++n > 50) { clearInterval(t); ok(1); } }, 100); })`).catch(() => 0);
      await sleep(500);
      const errs = await evalJs<string[]>("window.__H ? window.__E : ['did not hydrate']");
      if (errs.length) fails.push(`${tag}: ${errs.join(" | ")}`);
      const l = logs.splice(0).filter((x) => !/Failed to load resource|ERR_|net::/.test(x));
      if (l.length) report[`${tag}-logs`] = l;
      const row = await evalJs<{ shown: boolean; names: string[]; minH: number; minW: number }>(`(() => {
        const sec = document.querySelector('section[aria-labelledby="see-also"]');
        const as = sec ? [...sec.querySelectorAll("a")] : [];
        const rs = as.map((a) => a.getBoundingClientRect());
        return { shown: !!sec, names: as.map((a) => a.textContent), minH: rs.length ? Math.min(...rs.map((r) => r.height)) : 0, minW: rs.length ? Math.min(...rs.map((r) => r.width)) : 0 };
      })()`);
      report[tag] = row;
      if (row.shown && (row.minH < 44 || row.minW < 44)) fails.push(`${tag}: a See also target under 44px (${row.minW}x${row.minH})`);
      const sw = await evalJs<string>(`(() => { const m = ${SCROLLER}; return m.scrollWidth + "/" + m.clientWidth; })()`);
      const [a, b] = sw.split("/").map(Number);
      if (a > b + 1) fails.push(`${tag}: scrolls sideways (${sw})`);
      const h = await evalJs<number>(`${SCROLLER}.scrollHeight`);
      await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: Math.min(h + 8, 15000), deviceScaleFactor: 1, mobile: v.phone });
      await sleep(600);
      const r = await cdp<{ data: string }>("Page.captureScreenshot", { format: "png" });
      writeFileSync(path.join(outDir, `${tag}.png`), Buffer.from(r.data, "base64"));
      console.log("  shot", `${tag}.png`, JSON.stringify(row));
    }
  }
}
writeFileSync(path.join(outDir, "report.json"), JSON.stringify({ report, fails }, null, 2));
ws.close();
edge.kill();
server.close();
console.log(fails.length ? `FAILS:\n${fails.join("\n")}` : "no fails");
process.exit(fails.length ? 1 : 0);
