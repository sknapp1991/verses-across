// A hydrated local preview of Echoes (no dev server, no full build: `next build` needs ~11-16 GB on this shared PC).
// Renders src/components/echoes.tsx to HTML with react-dom/server (as the server would, with the rows the page passes),
// bundles the same component with esbuild and hydrates it in the browser, compiles our Tailwind from the sources, and
// serves it all on 127.0.0.1 with public/ (the echoes files, the paintings). Anything else (fonts, /_next) comes from the
// live site. Then it drives headless Edge over the DevTools protocol: page heights and screenshots.
//   npx tsx scripts/preview-echoes.mts [outDir] [--live]     (--live: measure the live page too, for "before")
//   npx tsx scripts/preview-echoes.mts --serve               (just serve, for a look by hand)
// (Study lab v3, docs/study-lab-design-v3.md 5.5.)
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
const tmp = path.join(os.tmpdir(), "va-preview-echoes");
mkdirSync(tmp, { recursive: true });

// 1. the rows the server page passes (src/app/echoes/page.tsx)
const { quoteRows, storyRows } = await import("../src/lib/echoes");
const quotes = quoteRows(JSON.parse(readFileSync("public/echoes/v2/quotations.json", "utf8")).items);
const stories = storyRows(JSON.parse(readFileSync("public/echoes/v2/stories.json", "utf8")).items);
const props = { quotes, stories };

// 2. the server's HTML (renderToString, so the browser can hydrate it), inside a stand-in router
const { Echoes } = await import("../src/components/echoes");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const tree = (C: typeof Echoes) =>
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/echoes" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, createElement(C, props)))));
const body = renderToString(tree(Echoes));

// 3. the same tree for the browser, hydrating that HTML
const entry = path.join(tmp, "entry.tsx");
writeFileSync(
  entry,
  `import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, PathParamsContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { Echoes } from ${JSON.stringify(path.join(root, "src/components/echoes").replace(/\\/g, "/"))};
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const props = (window as unknown as { __P: never }).__P;
const errors: string[] = ((window as unknown as { __E: string[] }).__E = []);
hydrateRoot(document.getElementById("root")!, createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/echoes" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams(location.search) as never }, createElement(Echoes, props))))), {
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
const livePage = await (await fetch("https://versesacross.com/echoes")).text();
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
  if (u.pathname === "/echoes" || u.pathname === "/") {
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
console.log("serving", base + "/echoes");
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

if (live) {
  for (const v of [PHONE, DESK]) {
    for (const tab of ["quotes", "stories", "map"]) {
      await open(v, `https://versesacross.com/echoes?tab=${tab}`, 4000);
      report[`live-${v.name}-${tab}`] = await height();
    }
  }
}

for (const v of [PHONE, DESK]) {
  const mode = v.phone ? "simple" : "adv";
  await open(v, `${base}/echoes?__mode=${mode}`);
  const h = await height();
  report[`after-${v.name}`] = h;
  report[`logs-${v.name}`] = logs.splice(0);
  report[`text-${v.name}`] = await evalJs<string>("document.body.innerText.slice(0, 200)");
  if (args.includes("--debug")) {
    console.log(JSON.stringify(report, null, 2));
    process.exit(0);
  }
  report[`hydration-errors-${v.name}`] = await evalJs<string[]>("window.__E || ['no hydration']");
  report[`console-${v.name}`] = await evalJs<string>(`document.querySelectorAll("#quotes li").length + " rows; " + (document.querySelector("[role=status]")||{}).textContent`);
  await shot(`echoes-${v.name}.png`, v);
  await shot(`echoes-${v.name}tall.png`, v, Math.min(h, v.phone ? 3200 : 2600));
  // a pair opened: the first row after Matthew's heading (on a phone, under its row; on a computer, in the panel)
  await evalJs(`document.getElementById("echo-row-q2").click()`);
  await sleep(900);
  report[`focus-after-open-${v.name}`] = await evalJs<string>("document.activeElement && (document.activeElement.id || document.activeElement.tagName)");
  report[`after-open-${v.name}`] = await height();
  if (v.phone) await evalJs(`document.getElementById("echo-pair-q2").scrollIntoView({block:"start"}); ${SCROLLER}.scrollTop -= 80;`);
  else await evalJs(`document.getElementById("quotes").scrollIntoView({block:"start"})`);
  await sleep(500);
  await shot(`echoes-${v.name}-pair.png`, v);
  // hover a row (computer): the first lines of both texts
  if (!v.phone) {
    const box = await evalJs<{ x: number; y: number }>(`(() => { const r = document.getElementById("echo-row-q5").getBoundingClientRect(); return { x: r.left + 40, y: r.top + r.height / 2 }; })()`);
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: box.x, y: box.y });
    await sleep(400);
    report["hover-tooltip-shown"] = await evalJs<boolean>(`getComputedStyle(document.getElementById("echo-tip-q5")).display !== "none"`);
    await shot(`echoes-${v.name}-hover.png`, v);
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: 5, y: 5 });
  }
  // the deep links: the Start-here example and the flood (LAB_TRY), and the drawer's ?v=&story=
  await open(v, `${base}/echoes?__mode=${mode}&v=bible/isa/7:14`);
  report[`deeplink-v-${v.name}`] = await evalJs<string>(`[document.querySelector("[id^=echo-row][aria-pressed=true], [id^=echo-row][aria-expanded=true]")?.id, document.getElementById("echo-verse-title")?.textContent, location.search].join(" | ")`);
  await shot(`echoes-${v.name}-verse.png`, v);
  await open(v, `${base}/echoes?__mode=${mode}&story=flood`, 2500);
  report[`deeplink-story-${v.name}`] = await evalJs<string>(`[document.querySelector("#echo-story h3")?.textContent, document.activeElement?.id || "", Math.round(document.getElementById("echo-story")?.getBoundingClientRect().top ?? -1)].join(" | ")`);
  await shot(`echoes-${v.name}-story.png`, v);
  await open(v, `${base}/echoes?__mode=${mode}&book=rom&from=psa&kind=quote`);
  report[`deeplink-filters-${v.name}`] = await evalJs<string>(`(document.querySelector("#quotes [role=status]")||{}).textContent`);
  // Fable's must-fixes, in the browser: a filter choice keeps the fold open and the keyboard on the chip
  await open(v, `${base}/echoes?__mode=${mode}`);
  report[`filters-${v.name}`] = await evalJs<string>(`(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const fold = [...document.querySelectorAll("#echo-filters button[aria-expanded]")][0];
    fold.click(); await wait(200);
    const chip = [...document.querySelectorAll('#echo-filters [aria-label=Kind] button')].filter((b) => b.textContent.trim() === "Allusions")[0];
    chip.focus(); chip.click(); await wait(500);
    const fold2 = [...document.querySelectorAll("#echo-filters button[aria-expanded]")][0];
    const sel = document.querySelector("#echo-filters select");
    sel.value = "psa"; sel.dispatchEvent(new Event("change", { bubbles: true })); await wait(500);
    const fold3 = [...document.querySelectorAll("#echo-filters button[aria-expanded]")][0];
    return ["open after kind: " + fold2.getAttribute("aria-expanded"), "focus: " + (document.activeElement && document.activeElement.textContent.trim()), "open after book: " + fold3.getAttribute("aria-expanded"), "same chip node: " + document.body.contains(chip), (document.querySelector("#quotes [role=status]")||{}).textContent].join(" | ");
  })()`);
  await sleep(600);
  report[`filters-url-${v.name}`] = await evalJs<string>("location.search");
  // a footer link opens its pair in place (and keeps its crawlable href)
  await open(v, `${base}/echoes?__mode=${mode}`);
  report[`footer-link-${v.name}`] = await evalJs<string>(`(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    document.querySelector("footer details").open = true;
    const a = [...document.querySelectorAll("footer details a")].filter((x) => x.textContent.indexOf("Romans 3:10") === 0)[0];
    const href = a.getAttribute("href");
    a.click(); await wait(1200);
    const on = document.querySelector('[id^=echo-row][aria-pressed=true], [id^=echo-row][aria-expanded=true]');
    const st = [...document.querySelectorAll("footer details a")].filter((x) => x.getAttribute("href") === "/echoes?story=flood")[0];
    st.click(); await wait(1500);
    return [href, on && on.id, on && on.textContent.slice(0, 30), "focus " + (document.activeElement && document.activeElement.id), "story " + (document.querySelector("#echo-story h3") || {}).textContent, location.pathname].join(" | ");
  })()`);
  // ?p= past the end: the last page, written back; ?v= dropped after use
  await open(v, `${base}/echoes?__mode=${mode}&book=jud&p=99`);
  await sleep(700);
  report[`clamp-${v.name}`] = await evalJs<string>(`(document.querySelector("#quotes [role=status]")||{}).textContent + " | " + location.search`);
  await open(v, `${base}/echoes?__mode=${mode}&v=bible/isa/7:14`);
  await sleep(700);
  report[`v-dropped-${v.name}`] = await evalJs<string>("location.search");
  // the phone's pager on one line; no empty aside under the content
  await open(v, `${base}/echoes?__mode=${mode}&p=4`);
  report[`pager-${v.name}`] = await evalJs<string>(`(() => { const n = document.querySelector("#quotes nav[aria-label=Pages]"); const bs = [...n.querySelectorAll("button")].filter((b) => b.offsetParent); const tops = new Set(bs.map((b) => Math.round(b.getBoundingClientRect().top))); return bs.length + " buttons on " + tops.size + " line(s): " + bs.map((b) => b.textContent.replace(/\s+/g, " ").trim()).join(" "); })()`);
  // nothing scrolls sideways; the side panel stays put while the list scrolls (the Letters helper's fix in ToolShell)
  report[`sideways-${v.name}`] = await evalJs<string>(`(() => { const m = ${SCROLLER}; return "main " + m.scrollWidth + "/" + m.clientWidth + ", page " + document.documentElement.scrollWidth + "/" + document.documentElement.clientWidth; })()`);
  if (Number(String(report[`sideways-${v.name}`]).split(" ")[1].split("/")[0]) > v.w)
    report[`sideways-culprits-${v.name}`] = await evalJs<string[]>(`[...document.querySelectorAll("main *")].filter((e) => e.getBoundingClientRect().right > ${v.w} + 1 && e.getBoundingClientRect().width > 0).filter((e) => { let p = e.parentElement; while (p) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") return p.tagName === "MAIN"; p = p.parentElement; } return true; }).slice(0, 8).map((e) => e.tagName + "." + String(e.className).slice(0, 90) + " r=" + Math.round(e.getBoundingClientRect().right))`);
  if (!v.phone)
    report["sticky-panel"] = await evalJs<string>(`(async () => { const m = ${SCROLLER}; const p = document.getElementById("echo-panel"); const out = []; for (const y of [600, 900, 1200]) { m.scrollTop = y; await new Promise((r) => setTimeout(r, 150)); out.push(y + ":" + Math.round(p.getBoundingClientRect().top)); } return out.join(" "); })()`);
  report[`aside-${v.name}`] = await evalJs<string>(`(() => { const a = document.querySelector("aside"); return a ? getComputedStyle(a).display + " h=" + a.getBoundingClientRect().height : "none"; })()`);
  if (v.phone) {
    await open(v, `${base}/echoes?__mode=simple&tab=map`);
    report["simple-tab-map-scroll"] = await height().then(() => evalJs<number>(`${SCROLLER}.scrollTop`));
  }
}
// light mode, desktop
await open(DESK, `${base}/echoes?__mode=adv&__dark=0`);
await shot("echoes-light-desk.png", DESK);
console.log(JSON.stringify(report, null, 2));
ws.close();
edge.kill();
server.close();
process.exit(0);
