// A hydrated local preview of Word journeys (no dev server, no full build: `next build` needs ~11-16 GB on this shared PC).
// A copy of scripts/preview-echoes.mts: renders src/components/word-journeys.tsx to HTML with react-dom/server (as the
// server would), bundles the same component with esbuild and hydrates it in the browser, compiles our Tailwind from the
// sources, and serves it all on 127.0.0.1 with public/ (the word lists, motifs.json, the KJV, the lexicon, the
// painting). /api/interlinear (the concordance, from R2) and anything else (fonts, /_next) come from the live site.
// Then it drives headless Edge over the DevTools protocol: page heights, states, deep links and screenshots.
//   npx tsx scripts/preview-word-journeys.mts [outDir] [--live]   (--live: measure and shoot the live page too, "before")
//   npx tsx scripts/preview-word-journeys.mts --serve             (just serve, for a look by hand)
// (Study lab v3, docs/study-lab-design-v3.md 5.3; my brother, hub be41a263.)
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
const args = process.argv.slice(2);
const serveOnly = args.includes("--serve");
const live = args.includes("--live");
const outDir = args.filter((a) => !a.startsWith("--"))[0] ?? "docs/study-lab-v3-shots/after";
const tmp = path.join(os.tmpdir(), "va-preview-word-journeys");
mkdirSync(tmp, { recursive: true });

// 1. the server page passes nothing (src/app/word-journeys/page.tsx)
const props = {};

// 2. the server's HTML (renderToString, so the browser can hydrate it), inside a stand-in router
const { WordJourneys: WJ } = await import("../src/components/word-journeys");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const tree = (C: typeof WJ) =>
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/word-journeys" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, createElement(C, props)))));
const body = renderToString(tree(WJ));

// 3. the same tree for the browser, hydrating that HTML
const entry = path.join(tmp, "entry.tsx");
writeFileSync(
  entry,
  `import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, PathParamsContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { WordJourneys as WJ } from ${JSON.stringify(path.join(root, "src/components/word-journeys").replace(/\\/g, "/"))};
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const props = (window as unknown as { __P: never }).__P;
const errors: string[] = ((window as unknown as { __E: string[] }).__E = []);
hydrateRoot(document.getElementById("root")!, createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: "/word-journeys" }, createElement(PathParamsContext.Provider, { value: {} }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams(location.search) as never }, createElement(WJ, props))))), {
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
const livePage = await (await fetch("https://versesacross.com/word-journeys")).text();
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
  if (u.pathname === "/word-journeys" || u.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page(u.searchParams.get("__mode") === "simple" ? "simple" : "adv", u.searchParams.get("__dark") !== "0"));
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
const port = (server.address() as { port: number }).port;
const base = `http://127.0.0.1:${port}`;
console.log("serving", base + "/word-journeys");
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
// (a headless tab has no window focus: without this, focus() moves activeElement but fires no focus events)
await cdp("Emulation.setFocusEmulationEnabled", { enabled: true });

type View = { name: string; w: number; h: number; phone: boolean };
const PHONE: View = { name: "phone", w: 390, h: 844, phone: true };
const DESK: View = { name: "desk", w: 1440, h: 900, phone: false };
async function open(v: View, url: string, settle = 1800) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: v.phone });
  // (the app sets light or dark from the device's preference after hydration, so the preference is emulated too)
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: url.indexOf("__dark=0") >= 0 ? "light" : "dark" }] });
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
/** Wait until the journey's thread (or anything) is drawn. */
const waitFor = (sel: string, ms = 15000) => evalJs(`new Promise((ok) => { const t0 = Date.now(); const t = setInterval(() => { if (document.querySelector(${JSON.stringify(sel)}) || Date.now() - t0 > ${ms}) { clearInterval(t); ok(1); } }, 150); })`);

if (live) {
  const beforeDir = "docs/study-lab-v3-shots/before";
  for (const v of [PHONE, DESK]) {
    for (const [name, q] of [["empty", ""], ["chesed", "?w=H2617"], ["across", "?m=mercy"]] as const) {
      await open(v, `https://versesacross.com/word-journeys${q}`, 5000);
      await sleep(2500);
      report[`live-${v.name}-${name}`] = await height();
      if (name !== "empty") {
        const h = await height();
        await shot(path.relative(outDir, path.join(beforeDir, `journeys-${v.name}-${name}.png`)), v);
        await shot(path.relative(outDir, path.join(beforeDir, `journeys-${v.name}tall-${name}.png`)), v, Math.min(h, v.phone ? 3200 : 2600));
      }
    }
  }
}

const THREAD = "[aria-label^='The books, in order'] button";
/** Choose a step (1 the journey, 2 the verses, 3 other words) and say where the word and the steps came to rest. */
const step = async (n: number) => {
  await evalJs(`document.querySelectorAll("#wj-steps button")[${n - 1}].click()`);
  await sleep(1500);
  return evalJs<string>(`(() => { const t = (id) => Math.round(document.getElementById(id).getBoundingClientRect().top); return "step ${n}: steps at " + t("wj-steps") + "px, word at " + t("wj-top") + "px, scroller " + ${SCROLLER}.scrollTop + ", document " + document.scrollingElement.scrollTop; })()`);
};
for (const v of [PHONE, DESK]) {
  const mode = v.phone ? "simple" : "adv";
  await open(v, `${base}/word-journeys?__mode=${mode}`);
  await waitFor(THREAD);
  await sleep(800);
  const h = await height();
  report[`after-${v.name}`] = h;
  report[`logs-${v.name}`] = logs.splice(0);
  if (!v.phone) report["panel-reserved"] = await evalJs<string>(`(() => { const a = document.querySelector("aside"); return a ? "aside " + Math.round(a.getBoundingClientRect().width) + "px, card " + !!document.getElementById("wj-card") : "no aside"; })()`);
  report[`hydration-errors-${v.name}`] = await evalJs<string[]>("window.__E || ['no hydration']");
  report[`opening-${v.name}`] = await evalJs<string>(`[document.getElementById("wj-word")?.textContent, document.querySelectorAll(${JSON.stringify(THREAD)}).length + " beads", (document.querySelector("#wj-verses [role=status]")||{}).textContent, location.search || "(no params)"].join(" | ")`);
  await shot(`journeys-${v.name}.png`, v);
  await shot(`journeys-${v.name}tall.png`, v, Math.min(h, v.phone ? 3200 : 2600));
  // the thread: hover (a mouse) or focus (a phone) shows "Psalms: N verses"
  const psa = `[...document.querySelectorAll(${JSON.stringify(THREAD)})].filter((b) => b.getAttribute("aria-label").indexOf("Psalms") === 0)[0]`;
  await evalJs(`${psa}.scrollIntoView({block:"center"})`);
  await sleep(300);
  if (!v.phone) {
    const box = await evalJs<{ x: number; y: number }>(`(() => { const r = ${psa}.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await cdp("Input.dispatchMouseEvent", { type: "mouseMoved", x: box.x, y: box.y });
  } else await evalJs(`${psa}.focus()`);
  await sleep(500);
  report[`bead-tip-${v.name}`] = await evalJs<string>(`(document.getElementById("wj-tip")||{}).textContent || "none"`);
  report[`bead-caption-${v.name}`] = await evalJs<string>(`(document.querySelector("#wj-journey p[aria-live]")||{}).textContent + " | focus: " + (document.activeElement && document.activeElement.getAttribute("aria-label"))`);
  report[`bead-size-${v.name}`] = await evalJs<string>(`(() => { const r = ${psa}.getBoundingClientRect(); return Math.round(r.width) + "x" + Math.round(r.height); })()`);
  await shot(`journeys-${v.name}-bead.png`, v);
  // keyboard: one tab stop, arrows move along the books
  report[`bead-keys-${v.name}`] = await evalJs<string>(`(async () => { const bs = [...document.querySelectorAll(${JSON.stringify(THREAD)})]; const stops = bs.filter((b) => b.tabIndex === 0).length; const a = document.activeElement; a.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); await new Promise((r) => setTimeout(r, 200)); return stops + " tab stop(s); after ArrowRight: " + (document.activeElement.getAttribute("aria-label") || "?"); })()`);
  // click Psalms: chosen without anything moving; step 2 opens on it
  await evalJs(`${psa}.click()`);
  await sleep(1500);
  await shot(`journeys-${v.name}-chosen.png`, v);
  report[`step2-${v.name}`] = await step(2);
  report[`bead-click-${v.name}`] = await evalJs<string>(`[(document.querySelector("#wj-verses [role=status]")||{}).textContent, document.getElementById("wj-verses-title")?.textContent].join(" | ")`);
  await sleep(600);
  report[`bead-click-url-${v.name}`] = await evalJs<string>("location.search");
  await shot(`journeys-${v.name}-book.png`, v);
  // open a verse in the list
  await evalJs(`document.querySelector("[id^=wj-row-]").click()`);
  await sleep(2500);
  report[`verse-open-${v.name}`] = await evalJs<string>(`(document.querySelector("[id^=wj-open-]")||{}).textContent?.slice(0, 160) || "none"`);
  await shot(`journeys-${v.name}-verse.png`, v);
  // scrolled down the list: the steps stay stuck under the bar, and another step doesn't move them
  await evalJs(`${SCROLLER}.scrollTop += 900`);
  await sleep(500);
  report[`stuck-${v.name}`] = await evalJs<number>(`Math.round(document.getElementById("wj-steps").getBoundingClientRect().top)`);
  await shot(`journeys-${v.name}-scrolled.png`, v);
  report[`step3-${v.name}`] = await step(3);
  await shot(`journeys-${v.name}-families.png`, v);
  report[`step1-${v.name}`] = await step(1);
  await shot(`journeys-${v.name}-step1.png`, v);
  // across traditions: the columns
  await open(v, `${base}/word-journeys?__mode=${mode}&view=across`, 2500);
  await waitFor("#wj-across h3");
  await sleep(1200);
  report[`after-across-${v.name}`] = await height();
  report[`across-${v.name}`] = await evalJs<string>(`(() => { const ul = document.querySelector("#wj-across ul.snap-x"); const lis = ul ? [...ul.children] : []; const tops = new Set(lis.map((l) => Math.round(l.getBoundingClientRect().top))); return lis.length + " words on " + tops.size + " row(s); focus " + (document.activeElement && document.activeElement.id) + "; " + document.querySelector("#wj-across h3").textContent + " | " + location.search; })()`);
  await evalJs(`document.getElementById("wj-across").scrollIntoView({block:"start"})`);
  await sleep(400);
  await shot(`journeys-${v.name}-across.png`, v);
  // deep links: ?w= (the Interlinear, the drawer, other tools), ?m= (LAB_TRY), ?g=&p=
  for (const [name, q, sel] of [
    ["w-H430", "w=H430", THREAD],
    ["w-G26", "w=G26", THREAD],
    ["w-h2617a", "w=h2617a", THREAD],
    ["m-light", "m=light", "#wj-across h3"],
    ["g-psa-p2", "w=H2617&g=psa&p=2", "[id^=wj-row-]"],
    ["g-num", "w=H2617&g=psa", "[id^=wj-row-]"],
    ["g-past-end", "w=H2617&g=psa&p=99", "[id^=wj-row-]"],
    ["w-yhwh", "w=H3068", THREAD],
  ] as const) {
    await open(v, `${base}/word-journeys?__mode=${mode}&${q}`, 2000);
    await waitFor(sel);
    await sleep(1500);
    report[`deeplink-${name}-${v.name}`] = await evalJs<string>(
      `[document.getElementById("wj-word")?.textContent, (document.querySelector("#wj-across h3")||{}).textContent, (document.querySelector("#wj-verses [role=status]")||{}).textContent, location.search, name === "w-yhwh" ? ((document.body.innerText.match(/Traditionally read aloud as Adonai[^.]*\\./) || ["no Adonai note"])[0] + (document.body.innerText.indexOf("Say it:") >= 0 ? " | SAY IT SHOWN" : "")) : ""].join(" | ")`.replace("name ===", JSON.stringify(name) + " ==="),
    );
  }
  // the divine name: YHWH everywhere a transliteration would show, the KJV's capitals, the Adonai note
  await open(v, `${base}/word-journeys?__mode=${mode}&w=H3068`, 2000);
  await waitFor(THREAD);
  await sleep(1500);
  report[`yhwh-${v.name}`] = await evalJs<string>(`[document.getElementById("wj-word")?.textContent, "yehovah shown: " + /yehovah/i.test(document.body.innerText), (document.body.innerText.match(/The KJV: [^\\n]{0,80}/) || ["no KJV line"])[0]].join(" | ")`);
  if (!v.phone) await shot(`journeys-${v.name}-yhwh.png`, v);
  // the letter-value sum on one line in the panel (Advanced: a computer)
  if (!v.phone) report["gematria-line"] = await evalJs<string>(`(() => { const s = document.querySelector("#wj-card span[dir=ltr]"); if (!s) return "none"; return "height " + Math.round(s.getBoundingClientRect().height) + ", scroll " + s.scrollWidth + "/" + s.clientWidth; })()`);
  // an empty bead: reachable, and it says so
  report[`empty-bead-${v.name}`] = await evalJs<string>(`(async () => { const b = document.querySelector(${JSON.stringify(THREAD)} + "[aria-disabled=true]"); if (!b) return "none empty"; b.focus(); await new Promise((r) => setTimeout(r, 300)); return document.querySelectorAll(${JSON.stringify(THREAD)} + "[aria-disabled=true]").length + " empty; focus " + (document.activeElement === b) + "; " + (document.querySelector("#wj-journey p[aria-live]") || {}).textContent; })()`);
  // pick a word from the chips: the journey changes, the address says so, focus on the journey
  await open(v, `${base}/word-journeys?__mode=${mode}`);
  await waitFor(THREAD);
  await step(3);
  report[`pick-${v.name}`] = await evalJs<string>(`(async () => { const chip = [...document.querySelectorAll("#wj-pick button[aria-pressed]")].filter((b) => b.textContent.indexOf("Peace") === 0)[0]; chip.click(); await new Promise((r) => setTimeout(r, 300)); const link = [...document.querySelectorAll("#wj-pick a")].filter((x) => x.textContent.indexOf("shalom") >= 0)[0]; const href = link.getAttribute("href"); link.click(); await new Promise((r) => setTimeout(r, 4000)); return [href, document.getElementById("wj-word")?.textContent, "focus " + (document.activeElement && document.activeElement.id), location.search].join(" | "); })()`);
  // nothing scrolls sideways; the panel (computer) stays put
  report[`sideways-${v.name}`] = await evalJs<string>(`(() => { const m = ${SCROLLER}; return "main " + m.scrollWidth + "/" + m.clientWidth; })()`);
  if (!v.phone) report["sticky-panel"] = await evalJs<string>(`(async () => { const m = ${SCROLLER}; const p = document.getElementById("wj-card"); if (!p) return "no panel"; const out = []; for (const y of [600, 900, 1200]) { m.scrollTop = y; await new Promise((r) => setTimeout(r, 150)); out.push(y + ":" + Math.round(p.getBoundingClientRect().top)); } return out.join(" "); })()`);
  report[`small-targets-${v.name}`] = await evalJs<string[]>(`[...document.querySelectorAll("main a, main button, main select, main input, main summary")].filter((e) => e.offsetParent && !e.closest("footer p") && !e.closest("[role=tooltip]")).filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.5 && !(e.closest("p") && e.tagName === "BUTTON" && e.closest("#wj-family")); }).slice(0, 12).map((e) => e.tagName + " " + (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 40) + " h=" + Math.round(e.getBoundingClientRect().height))`);
  report[`logs2-${v.name}`] = logs.splice(0);
}
// light mode, desktop
await open(DESK, `${base}/word-journeys?__mode=adv&__dark=0`);
await waitFor(THREAD);
await sleep(800);
await shot("journeys-light-desk.png", DESK);
report["light-is-light"] = await evalJs<string>(`document.documentElement.classList.contains("dark") ? "STILL DARK" : "light"`);
await step(3);
await shot("journeys-light-desk-families.png", DESK);
// a Greek word (the one-book sections, Acts and Revelation), dark and light, computer and phone, with a bead's tip
for (const [name, v, dark] of [["desk", DESK, 1], ["light-desk", DESK, 0], ["phone", PHONE, 1], ["light-phone", PHONE, 0]] as const) {
  await open(v, `${base}/word-journeys?__mode=${v.phone ? "simple" : "adv"}&__dark=${dark}&w=G26`, 2000);
  await waitFor(THREAD);
  await sleep(1500);
  await evalJs(`document.querySelector(${JSON.stringify(THREAD)}).closest("#wj-journey").scrollIntoView({ block: "start" })`);
  await evalJs(`${SCROLLER}.scrollTop -= 180`);
  await sleep(500);
  await shot(`journeys-greek-${name}.png`, v);
  await evalJs(`[...document.querySelectorAll(${JSON.stringify(THREAD)})].filter((b) => b.getAttribute("aria-label").indexOf("John (") === 0)[0].focus()`);
  await sleep(400);
  await shot(`journeys-greek-${name}-tip.png`, v);
}
console.log(JSON.stringify(report, null, 2));
ws.close();
edge.kill();
server.close();
process.exit(0);
