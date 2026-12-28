// The front door hydrated in a real browser (src/components/front-door.tsx, over the app's Home on "/"), the way
// scripts/preview-home.mts previews Home: no dev server, no build. The server's "/" (src/app/page.tsx) rendered with
// react-dom/server, the same tree bundled with esbuild and hydrated, our Tailwind compiled from the sources, public/
// served, the rest fetched from the live site; then headless Edge over the DevTools protocol.
// Checks: it opens for a first visit on a phone and a computer; never for a returning reader, a second launch, or a bot
// (headless Edge as it is); Home doesn't move when it opens; focus starts inside it; every target is 44px or more; Esc
// is Skip; "Find a specific text" opens search with the box focused; "Read the Bible" saves Simple + the WEB first;
// the tour doesn't open by itself afterwards; no hydration errors. Screenshots to docs/front-door-shots/.
//   npx tsx scripts/preview-front-door.mts [outDir]
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import os from "node:os";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { build } from "esbuild";
// @ts-expect-error -- ws ships no types here; only its constructor, send, on and once are used
import WebSocket from "ws";
import { launchEdge } from "./lib/edge-cdp";

const root = process.cwd();
const outDir = process.argv.slice(2).filter((a) => !a.startsWith("--"))[0] ?? "docs/front-door-shots";
const tmp = path.join(os.tmpdir(), "va-preview-front-door");
mkdirSync(tmp, { recursive: true });
mkdirSync(outDir, { recursive: true });

// 1. the server's "/"
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const { default: Root } = await import("../src/app/page");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const wrap = (tree: unknown) =>
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, tree as never))));
const rootBody = renderToString(wrap(Root()));
ok0(!/What brings you here/.test(rootBody), "the server's \"/\" has no front door in it");
function ok0(c: boolean, what: string) {
  if (!c) {
    console.log("FAIL", what);
    process.exit(1);
  }
}

// 2. the same tree for the browser (router.push records where it would go)
const entry = path.join(tmp, "entry.tsx");
const src = (p: string) => JSON.stringify(path.join(root, p).replace(/\\/g, "/"));
writeFileSync(
  entry,
  `import { createElement } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { Suspense } from "react";
import { AppShell } from ${src("src/components/app-shell")};
import { ReaderView } from ${src("src/components/reader")};
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, PathParamsContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import Root from ${src("src/app/page")};
const noop = () => {};
const w = window as unknown as { __E: string[]; __PUSH: string[]; __H: boolean };
w.__E = []; w.__PUSH = [];
const router = { back: noop, forward: noop, refresh: noop, push: (h: string) => w.__PUSH.push(h), replace: (h: string) => w.__PUSH.push("replace:" + h), prefetch: noop, hmrRefresh: noop };
if (location.pathname.startsWith("/read/")) {
  // a chapter (client-rendered here: the reader's own server render isn't what is being looked at)
  const [, , work, book, chapter] = location.pathname.split("/");
  createRoot(document.getElementById("root")!).render(createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: location.pathname }, createElement(PathParamsContext.Provider, { value: { work, book, chapter } }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams(location.search) as never }, createElement(AppShell, null, createElement(Suspense, { fallback: null }, createElement(ReaderView))))))));
} else
hydrateRoot(document.getElementById("root")!, createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, Root())))), {
  onRecoverableError: (e) => w.__E.push(String((e as Error)?.message ?? e)),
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

// 3. our CSS, and the live fonts
const compiler = await compile(readFileSync("src/app/globals.css", "utf8"), { base: path.join(root, "src/app"), onDependency: () => {} });
const css = compiler.build(new Scanner({ sources: [{ base: path.join(root, "src"), pattern: "**/*", negated: false }] }).scan());
const { THEME_INIT_SCRIPT } = await import("../src/lib/theme-script");
const livePage = await (await fetch("https://versesacross.com/articles")).text();
const htmlTag = /<html[^>]*>/.exec(livePage)?.[0] ?? "<html>";
const fontClasses = (/class="([^"]*)"/.exec(htmlTag)?.[1] ?? "").split(/\s+/).filter((c) => c && c !== "dark" && c !== "light").join(" ");
const sheetHrefs = ((/<head>([\s\S]*?)<\/head>/.exec(livePage)?.[1] ?? "").match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? []).map((l) => /href="([^"]+)"/.exec(l)?.[1] ?? "").filter(Boolean);
const liveCss: string[] = [];
for (const h of sheetHrefs) {
  const sheetUrl = new URL(h, "https://versesacross.com");
  const sheet = await (await fetch(sheetUrl)).text().catch(() => "");
  liveCss.push(sheet.replace(/[^{}]*\.hm-[^{}]*\{[^{}]*\}/g, "").replace(/url\((["']?)(?!data:|https?:|\/)([^)"']+)\1\)/g, (_m, q: string, u: string) => `url(${q}${new URL(u, sheetUrl).pathname}${q})`));
}

/** first: nothing saved at all (a first visit); back: a returning reader; again: only the door's own key (second launch). */
type Seed = "first" | "back" | "again" | "keep" | "bible-simple" | "bible-adv";
function seed(s: Seed) {
  if (s === "keep") return "";
  const set = (k: string, v: string) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(v)});`;
  return (
    "localStorage.clear();sessionStorage.clear();" +
    (s === "back" ? set("gs:settings:v1", JSON.stringify({ uiMode: "advanced", openOn: "home", coloursNewsSeen: true, scripturesAsked: true })) : "") +
    (s === "again" ? set("va-front-door:v1", "shown") : "") +
    // just after "Read the Bible": the door's answer, the WEB first, the device's own mode
    (s.startsWith("bible-")
      ? set("va-front-door:v1", "bible") + set("gs:settings:v1", JSON.stringify({ uiMode: s === "bible-simple" ? "simple" : "advanced", versions: { bible: ["web", "kjv", "rvr1909"] }, coloursNewsSeen: true, scripturesAsked: true }))
      : "")
  );
}
const page = (s: Seed, dark: boolean, html = rootBody) => `<!doctype html><html lang="en" class="${fontClasses} antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>${liveCss.join("\n")}</style><script>${seed(s)}</script><script>${THEME_INIT_SCRIPT}</script><script>document.documentElement.classList.toggle("dark",${dark});</script><style>${css}</style></head>
<body class="overflow-hidden"><div id="root">${html}</div><script type="module" src="/__bundle.js"></script></body></html>`;

// 4. serve
const TYPES: Record<string, string> = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", "http://x");
  if (u.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page((u.searchParams.get("__seed") as Seed) ?? "first", u.searchParams.get("__dark") !== "0"));
  }
  if (/^\/read\/[^/]+\/[^/]+\/\d+$/.test(u.pathname)) {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page((u.searchParams.get("__seed") as Seed) ?? "bible-simple", u.searchParams.get("__dark") !== "0", ""));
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

// 5. headless Edge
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
  if (msg.method === "Runtime.exceptionThrown") logs.push(`exception: ${msg.params?.exceptionDetails?.exception?.description ?? msg.params?.exceptionDetails?.text}`.slice(0, 300));
  if (msg.method === "Runtime.consoleAPICalled" && msg.params?.type === "error") logs.push(`console.error: ${(msg.params.args ?? []).map((a) => a.value ?? a.description).join(" ")}`.slice(0, 300));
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
const DESK: View = { name: "desk1440", w: 1440, h: 900, phone: false };
const UA_PHONE = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const UA_DESK = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0";
/** As a person's browser (no headless UA, navigator.webdriver false), unless `bot`. */
let personScript: string | null = null;
async function open(v: View, s: Seed, o: { dark?: boolean; bot?: boolean; wait?: number } = {}) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone, screenWidth: v.w, screenHeight: v.h });
  await cdp("Emulation.setTouchEmulationEnabled", v.phone ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: o.dark === false ? "light" : "dark" }] });
  if (personScript) await cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier: personScript });
  personScript = null;
  if (o.bot) await cdp("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36" });
  else {
    await cdp("Emulation.setUserAgentOverride", { userAgent: v.phone ? UA_PHONE : UA_DESK });
    personScript = (await cdp<{ identifier: string }>("Page.addScriptToEvaluateOnNewDocument", { source: "Object.defineProperty(navigator, 'webdriver', { get: () => false });" })).identifier;
  }
  await cdp("Page.navigate", { url: `${base}/?__seed=${s}&__dark=${o.dark === false ? 0 : 1}` });
  await sleep(1500);
  await evalJs(`new Promise((ok) => { let n = 0; const t = setInterval(() => { if (window.__H || ++n > 40) { clearInterval(t); ok(1); } }, 100); })`).catch(() => 0);
  await sleep(o.wait ?? 1500);
}
async function shot(file: string) {
  await sleep(500);
  const r = await cdp<{ data: string }>("Page.captureScreenshot", { format: "png" });
  writeFileSync(path.join(outDir, file), Buffer.from(r.data, "base64"));
  console.log("  shot", file);
}
/** Every prompt, note or card that can be on screen (the door, the tour, Home's one-time notes, the Ask bubble, the
 * install and colours cards, toasts): the visible ones' names. */
const prompts = () =>
  evalJs<string[]>(`[...document.querySelectorAll("dialog[open], [role=dialog], .news-card, .install-card, [data-one-note], .toast, .ask-hint")].filter((e) => e.getClientRects().length).map((e) => e.getAttribute("aria-label") || e.className.split(" ")[0] || e.tagName)`);
const doorOpen = () => evalJs<boolean>(`!!document.querySelector('dialog[open][aria-label="What brings you here?"]')`);
const key = () => evalJs<string | null>(`localStorage.getItem("va-front-door:v1")`);
const report: Record<string, unknown> = {};
const fails: string[] = [];
const check = (c: boolean, what: string) => {
  report[what] = c;
  if (!c) fails.push(what);
};

/* ---------- the one hint after "Read the Bible", on John 1 ---------- */
const hintOnly = process.argv.includes("--hint-only");
async function openReader(v: View, s: Seed, query: string) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone, screenWidth: v.w, screenHeight: v.h });
  await cdp("Emulation.setTouchEmulationEnabled", v.phone ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
  await cdp("Emulation.setUserAgentOverride", { userAgent: v.phone ? UA_PHONE : UA_DESK });
  await cdp("Page.navigate", { url: `${base}/read/bible/jhn/1?__seed=${s}${query}` });
  await sleep(6000); // (the text loads from the live site; the hint waits 2.5 s after the chapter opens)
}
const HINT_SEL = '[aria-labelledby="door-hint-title"]';
for (const [v, s, q] of [
  [{ name: "phone390", w: 390, h: 844, phone: true }, "bible-simple", ""],
  [{ name: "phone375", w: 375, h: 667, phone: true }, "bible-simple", ""],
  [{ name: "desk1440x1200", w: 1440, h: 1200, phone: false }, "bible-adv", "&v=web"],
  [{ name: "desk1440x900", w: 1440, h: 900, phone: false }, "bible-adv", "&v=web"],
] as [View, Seed, string][]) {
  await openReader(v, s, q);
  const r = await evalJs<{ hint: number[] | null; text: string; clash: string[]; versionsShown: string; mode: string }>(`(() => {
    const h = document.querySelector(${JSON.stringify(HINT_SEL)});
    const rect = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
    const hr = h ? rect(h) : null;
    const clash = [];
    if (hr) for (const e of document.querySelectorAll("[data-note-avoid], [data-audio-dock], .bt-bar, [data-chapter-nav]")) {
      if (!e.getClientRects().length || getComputedStyle(e).opacity === "0") continue;
      const b = rect(e);
      if (b[0] < hr[2] && b[2] > hr[0] && b[1] < hr[3] && b[3] > hr[1]) clash.push((e.className || e.tagName).toString().split(" ")[0] + " " + b.join(","));
    }
    const vb = [...document.querySelectorAll('header button[aria-haspopup="dialog"], button[aria-haspopup="dialog"]')].find((b) => /^\\s*Versions/.test(b.innerText));
    return { hint: hr, text: h ? h.innerText.replace(/\\s+/g, " ") : "", clash, versionsShown: vb && vb.getClientRects().length ? vb.innerText.replace(/\\s+/g, " ") : "", mode: document.documentElement.getAttribute("data-mode") || "advanced" };
  })()`);
  report[`hint-${v.name}`] = r;
  check(!!r.hint, `${v.name}: the hint shows on John 1 after Read the Bible`);
  if (r.hint) {
    check(r.hint[1] >= 0 && r.hint[3] <= v.h && r.hint[0] >= 0 && r.hint[2] <= v.w, `${v.name}: the hint is all on screen (${r.hint.join(",")})`);
    check(r.clash.length === 0, `${v.name}: the hint covers no chapter pill, tab bar or player (${r.clash.join(" | ")})`);
    check(v.phone ? /Tap WEB at the top of the chapter/.test(r.text) && /simple view/.test(r.text) : /Click Versions at the top/.test(r.text) && !/simple view/.test(r.text), `${v.name}: the hint's words fit its mode and screen`);
  }
  check(r.mode === (v.phone ? "simple" : "advanced"), `${v.name}: the device's own mode (${r.mode})`);
  if (v.phone && r.hint) {
    // scrolled down a little: the phone's chapter pill comes back in its corner, and the card moves up above it
    for (let i = 0; i < 4; i++) await cdp("Input.dispatchMouseEvent", { type: "mouseWheel", x: Math.round(v.w / 2), y: 140, deltaX: 0, deltaY: 250 });
    await sleep(2500);
    const again = await evalJs<{ clash: string[]; pill: boolean }>(`(() => {
      const h = document.querySelector(${JSON.stringify(HINT_SEL)}); if (!h) return { clash: ["no hint"], pill: false };
      const hr = h.getBoundingClientRect(); const clash = []; let pill = false;
      for (const e of document.querySelectorAll("[data-note-avoid], [data-audio-dock], .bt-bar")) {
        if (!e.getClientRects().length || getComputedStyle(e).opacity === "0") continue;
        if (e.hasAttribute("data-note-avoid")) pill = true;
        const b = e.getBoundingClientRect();
        if (b.left < hr.right && b.right > hr.left && b.top < hr.bottom && b.bottom > hr.top) clash.push((e.className || e.tagName).toString().split(" ")[0]);
      }
      return { clash, pill };
    })()`);
    report[`hint-${v.name}-scrolled`] = again;
    check(again.clash.length === 0, `${v.name}: scrolled, with the chapter pill back (${again.pill}), the hint still covers nothing (${again.clash.join(" | ")})`);
    await shot(`hint-${v.name}-scrolled.png`);
  }
  if (!v.phone) check(/Versions 1$/.test(r.versionsShown), `${v.name}: ?v=web opens one version in Advanced (top bar: ${r.versionsShown})`);
  await shot(`hint-${v.name}.png`);
  if (!v.phone && v.h === 900) {
    // "Click any verse": a click on verse 1 really opens its menu on a computer
    await evalJs(`document.querySelector(${JSON.stringify(HINT_SEL)}).querySelector("button").click()`);
    const at = await evalJs<number[]>(`(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/In the beginning was the Word/.test(n.textContent)) { const r = n.parentElement.getBoundingClientRect(); return [r.left + 40, r.top + r.height / 2]; } return []; })()`);
    if (at.length) {
      for (const type of ["mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x: at[0], y: at[1], button: "left", clickCount: 1 });
      await sleep(800);
    }
    const menu = await evalJs<string>(`(() => { const d = [...document.querySelectorAll("dialog[open], [role=dialog], [role=menu]")].filter((e) => e.getClientRects().length).map((e) => e.getAttribute("aria-label") || e.className.split(" ")[0]); return d.join(" | "); })()`);
    report["desk-verse-click"] = menu;
    check(/verse|Verse/.test(menu), `desk: clicking a verse opens its menu (${menu})`);
    await shot("hint-desk-verse-click.png");
  }
}
if (hintOnly) {
  writeFileSync(path.join(outDir, "report-hint.json"), JSON.stringify({ ...report, fails }, null, 2));
  console.log(JSON.stringify({ ...report, fails }, null, 2));
  ws.close();
  edge.kill();
  server.close();
  process.exit(fails.length ? 1 : 0);
}

for (const v of [PHONE, DESK]) {
  // a first visit: Home first, then the door, with nothing under it moving
  await open(v, "first", { wait: 0 });
  const before = await evalJs<string>(`JSON.stringify([...document.querySelectorAll("h1")].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().top)))`);
  await sleep(1500);
  check(await doorOpen(), `${v.name}: opens for a first visit`);
  const after = await evalJs<string>(`JSON.stringify([...document.querySelectorAll("h1")].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().top)))`);
  check(before === after, `${v.name}: Home doesn't move when it opens (${before} -> ${after})`);
  report[`${v.name}-mode`] = await evalJs<string>(`document.documentElement.getAttribute("data-mode") || "advanced"`);
  check((await key()) === "shown", `${v.name}: marked as it opens`);
  {
    const p = await prompts();
    check(p.length === 1, `${v.name}: the door is the only prompt on screen (${p.join(" | ")})`);
  }
  check(await evalJs<boolean>(`!!document.activeElement && !!document.activeElement.closest("dialog[open]")`), `${v.name}: focus starts inside`);
  const sizes = await evalJs<number[]>(`[...document.querySelectorAll("dialog[open] a, dialog[open] button")].map((e) => Math.round(e.getBoundingClientRect().height))`);
  check(sizes.length === 6 && sizes.every((h) => h >= 44), `${v.name}: 6 targets, each 44px or taller (${sizes.join()})`);
  const box = await evalJs<{ top: number; bottom: number; h: number; scroll: boolean }>(`(() => { const d = document.querySelector("dialog[open]"); const r = d.getBoundingClientRect(); const s = d.firstElementChild; return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: innerHeight, scroll: s.scrollHeight > s.clientHeight + 1 }; })()`);
  report[`${v.name}-box`] = box;
  check(!box.scroll, `${v.name}: everything fits without scrolling inside`);
  {
    const edges = await evalJs<number[]>(`[...document.querySelectorAll("dialog[open] li .font-serif")].map((e) => Math.round(e.getBoundingClientRect().left))`);
    check(edges.length === 5 && new Set(edges).size === 1, `${v.name}: every title starts at the same edge (${edges.join(",")})`);
  }
  check(await evalJs<boolean>(`(() => { const d = document.querySelector("dialog[open]"); return d.scrollWidth <= d.clientWidth + 1; })()`), `${v.name}: nothing sideways`);
  await shot(`${v.name}-dark.png`);
  check((await evalJs<string[]>("window.__E")).length === 0, `${v.name}: no hydration errors`);
  // light
  await open(v, "first", { dark: false, wait: 1500 });
  await shot(`${v.name}-light.png`);
  // Esc = Skip
  await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(400);
  check(!(await doorOpen()) && (await key()) === "skip", `${v.name}: Esc closes it as Skip`);
  // a reload, or the installed app's second launch: never again
  await open(v, "keep");
  check(!(await doorOpen()), `${v.name}: not after skip (reload)`);
  await open(v, "again");
  check(!(await doorOpen()), `${v.name}: not on a second launch (shown before, unanswered)`);
  // (control: on that later visit, Simple's deferred one-time note does come; Advanced has none)
  if (v.phone) check((await evalJs<number>(`document.querySelectorAll("[data-one-note]").length`)) === 1, `${v.name}: a later visit gets the one-time note the door's visit held back`);
  // a returning reader
  await open(v, "back");
  check(!(await doorOpen()), `${v.name}: not for a returning reader`);
  // a bot (a headless browser's own user agent)
  await open(v, "first", { bot: true });
  check(!(await doorOpen()), `${v.name}: not for a bot`);
}

// a short phone (375x667): the list may scroll, Skip stays in reach; titles start at one edge
{
  const SMALL: View = { name: "phone375", w: 375, h: 667, phone: true };
  await open(SMALL, "first");
  check(await doorOpen(), "phone375: opens");
  const r = await evalJs<{ skip: number[]; vh: number; edges: number[]; onTop: boolean }>(`(() => { const d = document.querySelector("dialog[open]"); const b = [...d.querySelectorAll("button")].find((x) => x.textContent.trim() === "Skip").getBoundingClientRect(); const edges = [...d.querySelectorAll("li .font-serif")].map((e) => Math.round(e.getBoundingClientRect().left)); const sk = [...d.querySelectorAll("button")].find((x) => x.textContent.trim() === "Skip"); const hit = document.elementFromPoint(b.left + 6, b.top + 6); return { skip: [Math.round(b.top), Math.round(b.bottom)], vh: innerHeight, edges, onTop: !!hit && (hit === sk || sk.contains(hit) || hit === sk.parentElement) }; })()`);
  report["phone375-door"] = r;
  check(r.skip[0] >= 0 && r.skip[1] <= r.vh, `phone375: Skip is on screen without scrolling (${r.skip.join("-")} of ${r.vh})`);
  check(new Set(r.edges).size === 1, `phone375: every title starts at the same edge (${r.edges.join(",")})`);
  check(r.onTop, "phone375: nothing draws over Skip (the list scrolls under it)");
  await shot("phone375-dark.png");
}

// the answers (computer)
await open(DESK, "first");
await evalJs(`[...document.querySelectorAll("dialog[open] button")].find((b) => /Find a specific text/.test(b.textContent)).click()`);
await sleep(900);
const search = await evalJs<{ key: string | null; focused: boolean; door: boolean }>(`({ key: localStorage.getItem("va-front-door:v1"), focused: !!document.activeElement && document.activeElement.tagName === "INPUT" && /Word, theme or verse/.test(document.activeElement.placeholder || ""), door: !!document.querySelector("dialog[open][aria-label='What brings you here?']") })`);
report["find-a-text"] = search;
check(search.key === "text" && !search.door && search.focused, "Find a specific text: search opens with its box focused");
await shot("desk1440-after-find.png");

await open(PHONE, "first");
await evalJs(`[...document.querySelectorAll("dialog[open] a")].find((a) => /Read the Bible/.test(a.textContent)).click()`);
await sleep(500);
const bible = await evalJs<{ key: string | null; push: string[]; mode: unknown; first: unknown }>(`(() => { const s = JSON.parse(localStorage.getItem("gs:settings:v1") || "{}"); return { key: localStorage.getItem("va-front-door:v1"), push: window.__PUSH, mode: s.uiMode, first: (s.versions && s.versions.bible || [])[0] }; })()`);
report["read-the-bible"] = bible;
check(bible.key === "bible" && bible.mode === "simple" && bible.first === "web" && bible.push.some((h) => /^\/read\/bible\/jhn\/1$/.test(h)), "Read the Bible (phone): stays Simple, the WEB first, off to John 1");

// Read the Bible on a computer: stays Advanced, John 1 with ?v=web (one column), and nothing else comes up on the way
await open(DESK, "first");
await evalJs(`[...document.querySelectorAll("dialog[open] a")].find((a) => /Read the Bible/.test(a.textContent)).click()`);
await sleep(600);
{
  const b = await evalJs<{ push: string[]; mode: unknown; first: unknown }>(`(() => { const s = JSON.parse(localStorage.getItem("gs:settings:v1") || "{}"); return { push: window.__PUSH, mode: s.uiMode, first: (s.versions && s.versions.bible || [])[0] }; })()`);
  report["read-the-bible-desk"] = b;
  check(b.mode === "advanced" && b.first === "web" && b.push.some((h) => h === "/read/bible/jhn/1?v=web"), "Read the Bible (computer): stays Advanced, off to John 1 in the WEB alone (?v=web)");
  const p = await prompts();
  check(p.length === 0, `desk1440: Read the Bible brings up nothing else on the way (${p.join(" | ")})`);
}

// Just look around: then nothing else for the rest of the visit (the tour waits 10 s; the Ask bubble and Home's notes
// longer or at once): watched for 14 s, on a phone (Simple) and a computer (Advanced)
for (const v of [PHONE, DESK]) {
  await open(v, "first");
  await evalJs(`[...document.querySelectorAll("dialog[open] button")].find((b) => /Just look around/.test(b.textContent)).click()`);
  await sleep(400);
  check(!(await doorOpen()) && (await key()) === "look", `${v.name}: Just look around closes it, answered`);
  const seen = new Set<string>();
  for (let i = 0; i < 14; i++) {
    for (const x of await prompts()) seen.add(x);
    await sleep(1000);
  }
  check(seen.size === 0, `${v.name}: no other prompt for 14 s after the door (${[...seen].join(" | ")})`);
  if (!v.phone) await shot("desk1440-after-look.png");
  else await shot("phone390-after-look.png");
}

const l = logs.filter((x) => !/Failed to load resource|ERR_|net::/.test(x));
if (l.length) report.logs = l.slice(0, 10);
report.fails = fails;
writeFileSync(path.join(outDir, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close();
edge.kill();
server.close();
process.exit(fails.length ? 1 : 0);
