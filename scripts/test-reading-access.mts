/**
 * Reading access (Dec 24; docs/psychology-for-people-and-ai.md rec. 10): the Readable font (Atkinson Hyperlegible),
 * letter and word spacing, and the "Easier reading" switch.
 *   npx tsx scripts/test-reading-access.mts                 (all checks, headless Edge included)
 *   npx tsx scripts/test-reading-access.mts --no-browser    (only the checks that need no browser)
 *   npx tsx scripts/test-reading-access.mts --shots [dir]   (and screenshots; default docs/reading-access-shots)
 * VA_PREVIEW_TMP: a folder of its own for the Edge profile and the bundle (default <tmp>/va-reading-access).
 *
 * No browser:
 *  - the switch: on = the Readable font with spacing, off = the defaults; what it reads back as
 *  - which rows show in Simple and in Advanced (text-spacing.ts spacingRowsShown)
 *  - the <html> custom properties (readingVars) and the pre-paint script's copy of the rule (readingVarsJs) agree, and the
 *    pre-paint script carries it
 *  - a round trip through this device's storage (settings.ts, the same key as every reading setting): saved, read back,
 *    junk cleaned
 * Headless Edge (our CSS compiled from the sources, the pre-paint script, React rendered on the server and hydrated):
 *  - letter spacing reaches Latin, Greek and Cyrillic text and never Arabic, Hebrew, Devanagari, Bengali or Urdu (a
 *    whole verse in them, or a word of them in an English verse); word spacing reaches all
 *  - the Atkinson Hyperlegible file is fetched only when the Readable font is chosen
 *  - from the first paint (no app script on that page) the text is in the chosen face and spacing
 *  - Settings > Reading in Simple (the switch only) and Advanced (the switch and the rows), with no hydration errors;
 *    the switch turns it all on and off; 44 px targets
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import os from "node:os";

const args = process.argv.slice(2);
const noBrowser = args.includes("--no-browser");
const shots = args.includes("--shots");
const outDir = args.filter((a) => !a.startsWith("--"))[0] ?? "docs/reading-access-shots";

let failed = 0;
function check(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
}

// ---- 0. a stand-in browser for settings.ts (storage only) ----
const store = new Map<string, string>();
const g = globalThis as unknown as Record<string, unknown>;
g.localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() {
    return store.size;
  },
};
const { STORAGE_KEY, THEME_INIT_SCRIPT } = await import("../src/lib/theme-script");
// a returning reader on this device (Advanced), saved before Dec 24
store.set(STORAGE_KEY, JSON.stringify({ uiMode: "advanced", fontSize: 20 }));

const ts = await import("../src/lib/text-spacing");
const { EASIER_READING, easierReadingPatch, isEasierReading, spacingRowsShown, readingVars, readingVarsJs, LETTER_SPACINGS, WORD_SPACINGS } = ts;
const { READER_FONTS } = await import("../src/lib/reader-fonts");

// ---- 1. the switch ----
const plain = { readerFont: "reading", letterSpacing: 0, wordSpacing: 0 };
check("switch: off by default", isEasierReading(plain), false);
check("switch on: the Readable font with spacing", easierReadingPatch(true), { readerFont: "readable", letterSpacing: 0.04, wordSpacing: 0.16 });
check("switch on: its values are real steps", [(LETTER_SPACINGS as readonly number[]).includes(EASIER_READING.letterSpacing), (WORD_SPACINGS as readonly number[]).includes(EASIER_READING.wordSpacing)], [true, true]);
check("switch on reads back on", isEasierReading({ ...easierReadingPatch(true) }), true);
check("switch off: back to the defaults", easierReadingPatch(false), plain);
check("the Readable font alone isn't Easier reading", isEasierReading({ ...plain, readerFont: "readable" }), false);
check("spacing alone isn't Easier reading", isEasierReading({ ...plain, wordSpacing: 0.16 }), false);
check("Readable + spacing picked row by row in Advanced reads as on", isEasierReading({ readerFont: "readable", letterSpacing: 0.12, wordSpacing: 0 }), true);

// ---- 2. Simple vs Advanced ----
check("Advanced: the rows always show", [spacingRowsShown(false, plain), spacingRowsShown(false, easierReadingPatch(true))], [true, true]);
check("Simple: just the switch (nothing set)", spacingRowsShown(true, plain), false);
check("Simple: just the switch (switch on)", spacingRowsShown(true, easierReadingPatch(true)), false);
check("Simple: rows show when spacing was set another way, so it can be undone", [spacingRowsShown(true, { ...plain, letterSpacing: 0.08 }), spacingRowsShown(true, { ...plain, readerFont: "serif", wordSpacing: 0.24 })], [true, true]);

// ---- 3. the <html> custom properties, and the pre-paint copy ----
check("vars: defaults set nothing", readingVars(plain), {});
check("vars: Easier reading", readingVars(easierReadingPatch(true)), { "--reader-font": READER_FONTS.readable, "--reader-tracking": "0.04em", "--reader-wordsp": "0.16em" });
check("vars: junk sets nothing", readingVars({ readerFont: "comic", letterSpacing: 9, wordSpacing: "0.16" }), {});
check("vars: __proto__ isn't a font", readingVars({ readerFont: "__proto__" }), {});
{
  const fonts = ["reading", "readable", "literata", "serif", "sans", "mono", "comic", "constructor", 3, null, undefined];
  const ls = [0, 0.04, 0.08, 0.12, 0.05, -1, "0.08", null, undefined];
  const ws = [0, 0.08, 0.16, 0.24, 1, "x", undefined];
  const body = readingVarsJs("s");
  let agree = 0,
    total = 0;
  const bad: unknown[] = [];
  for (const readerFont of fonts)
    for (const letterSpacing of ls)
      for (const wordSpacing of ws) {
        total++;
        const s = { readerFont, letterSpacing, wordSpacing };
        const set: Record<string, string> = {};
        const document = { documentElement: { style: { setProperty: (k: string, v: string) => (set[k] = v) } } };
        new Function("s", "document", body)(s, document);
        if (JSON.stringify(set, Object.keys(set).sort()) === JSON.stringify(readingVars(s), Object.keys(readingVars(s)).sort())) agree++;
        else if (bad.length < 3) bad.push({ s, js: set, ts: readingVars(s) });
      }
  check(`pre-paint copy agrees with readingVars (${total} cases)`, { agree, bad }, { agree: total, bad: [] });
}
check("the pre-paint script carries it", THEME_INIT_SCRIPT.includes(readingVarsJs("s")), true);

// ---- 4. storage round trip (the same key as every reading setting) ----
{
  const settings = await import("../src/lib/settings");
  check("read: an older save has no spacing, the default font", (({ readerFont, letterSpacing, wordSpacing }) => ({ readerFont, letterSpacing, wordSpacing }))(settings.getSettings()), plain);
  settings.updateSettings(easierReadingPatch(true));
  const saved = JSON.parse(store.get(STORAGE_KEY)!) as Record<string, unknown>;
  check("saved under the settings key, beside the rest", [saved.readerFont, saved.letterSpacing, saved.wordSpacing, saved.fontSize], ["readable", 0.04, 0.16, 20]);
  // a fresh page load: a second copy of the module reads storage again (a query makes a new copy)
  const fresh = async (n: number) => (await import(`../src/lib/settings.ts?load=${n}`)) as typeof settings;
  const again = await fresh(2);
  const back = again.getSettings();
  check("read back on the next visit", [back.readerFont, back.letterSpacing, back.wordSpacing, isEasierReading(back)], ["readable", 0.04, 0.16, true]);
  store.set(STORAGE_KEY, JSON.stringify({ ...saved, readerFont: "papyrus", letterSpacing: 2, wordSpacing: "0.16" }));
  const junk = (await fresh(3)).getSettings();
  check("junk in storage is cleaned to the defaults", [junk.readerFont, junk.letterSpacing, junk.wordSpacing], ["reading", 0, 0]);
  const sync = (await import("../src/lib/settings")).SYNCED_SETTINGS as readonly string[];
  check("spacing follows to other devices (synced); the font stays per device", [sync.includes("letterSpacing"), sync.includes("wordSpacing"), sync.includes("readerFont")], [true, true, false]);
}

if (noBrowser) {
  console.log(failed ? `\n${failed} FAILED` : "\nall passed (browser checks skipped)");
  process.exit(failed ? 1 : 0);
}

// ---- 5. headless Edge ----
const { createElement } = await import("react");
const { renderToString } = await import("react-dom/server");
const { compile } = await import("@tailwindcss/node");
const { Scanner } = await import("@tailwindcss/oxide");
const { build } = await import("esbuild");
// @ts-expect-error -- ws ships no types here; only its constructor, send, on and once are used
const { default: WebSocket } = await import("ws");
const { launchEdge } = await import("./lib/edge-cdp");

const root = process.cwd();
const tmp = process.env.VA_PREVIEW_TMP ?? path.join(os.tmpdir(), "va-reading-access");
mkdirSync(tmp, { recursive: true });

// the server's HTML: Settings (Reading open) and John 1 in the app's frame; SSR runs with no saved settings (as a server does)
store.clear();
const { AppShell } = await import("../src/components/app-shell");
const { SettingsPanel } = await import("../src/components/settings-panel");
const { ReaderView } = await import("../src/components/reader");
const { openSettings } = await import("../src/lib/ui-store");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const JOHN = { work: "bible", book: "jhn", chapter: "1" };
const frame = (at: string, params: Record<string, string>, child: React.ReactNode) =>
  createElement(
    AppRouterContext.Provider,
    { value: router as never },
    createElement(PathnameContext.Provider, { value: at }, createElement(PathParamsContext.Provider, { value: params }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, child))),
  );
openSettings("reading");
const settingsHtml = renderToString(frame("/read/settings", {}, createElement("div", { className: "mx-auto h-dvh max-w-md border-x border-line bg-page" }, createElement(SettingsPanel))));
const readerHtml = renderToString(frame("/read/bible/jhn/1", JOHN, createElement(AppShell, null, createElement(ReaderView))));

const entry = path.join(tmp, "entry.tsx");
const src = (p: string) => JSON.stringify(path.join(root, p).replace(/\\/g, "/"));
writeFileSync(
  entry,
  `import { createElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, PathParamsContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { AppShell } from ${src("src/components/app-shell")};
import { SettingsPanel } from ${src("src/components/settings-panel")};
import { ReaderView } from ${src("src/components/reader")};
import { openSettings } from ${src("src/lib/ui-store")};
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const errors: string[] = ((window as unknown as { __E: string[] }).__E = []);
const reading = location.pathname.startsWith("/read/bible");
const params = reading ? ${JSON.stringify(JOHN)} : {};
if (!reading) openSettings("reading");
const tree = reading ? createElement(AppShell, null, createElement(ReaderView)) : createElement("div", { className: "mx-auto h-dvh max-w-md border-x border-line bg-page" }, createElement(SettingsPanel));
hydrateRoot(document.getElementById("root")!, createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: reading ? "/read/bible/jhn/1" : "/read/settings" }, createElement(PathParamsContext.Provider, { value: params }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, tree)))), {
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

// our CSS, compiled from the sources as the build would; the live site's stylesheets for the layout's fonts
const compiler = await compile(readFileSync("src/app/globals.css", "utf8"), { base: path.join(root, "src/app"), onDependency: () => {} });
const css = compiler.build(new Scanner({ sources: [{ base: path.join(root, "src"), pattern: "**/*", negated: false }] }).scan());
const livePage = await (await fetch("https://versesacross.com/articles")).text();
const htmlTag = /<html[^>]*>/.exec(livePage)?.[0] ?? "<html>";
const fontClasses = (/class="([^"]*)"/.exec(htmlTag)?.[1] ?? "").split(/\s+/).filter((c) => c && c !== "dark" && c !== "light").join(" ");
const sheetHrefs = ((/<head>([\s\S]*?)<\/head>/.exec(livePage)?.[1] ?? "").match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? []).map((l) => /href="([^"]+)"/.exec(l)?.[1] ?? "").filter(Boolean);
const liveCss: string[] = [];
for (const h of sheetHrefs) {
  const sheetUrl = new URL(h, "https://versesacross.com");
  const sheet = await (await fetch(sheetUrl)).text().catch(() => "");
  // (for the layout's fonts and their --font-* classes; it goes first, so our compiled CSS wins where both have a rule)
  liveCss.push(sheet.replace(/url\((["']?)(?!data:|https?:|\/)([^)"']+)\1\)/g, (_m, q: string, u: string) => `url(${q}${new URL(u, sheetUrl).pathname}${q})`));
}

const SCOPE_BODY = `<main style="padding:16px;max-width:40rem">
<p id="en" lang="en" class="reader-text">In the beginning was the Word <span id="en-he" lang="he">בְּרֵאשִׁית</span> <span id="en-ar" lang="ar">فِي الْبَدْءِ</span></p>
<p id="el" lang="el" class="reader-text">Ἐν ἀρχῇ ἦν ὁ λόγος</p>
<p id="ru" lang="ru" class="reader-text">В начале было Слово</p>
<p id="id" lang="id" class="reader-text">Pada mulanya adalah Firman</p>
<p id="he" lang="he" dir="rtl" class="reader-text">בְּרֵאשִׁ֖ית בָּרָ֣א אֱלֹהִ֑ים</p>
<p id="ar" lang="ar" dir="rtl" class="reader-text">فِي الْبَدْءِ كَانَ الْكَلِمَةُ</p>
<p id="hi" lang="hi" class="reader-text">आदि में वचन था</p>
<p id="bn" lang="bn" class="reader-text">আদিতে বাক্য ছিলেন</p>
<p id="ur" lang="ur" dir="rtl" class="reader-text">ابتدا میں کلام تھا</p>
<p id="ui" lang="en" class="text-sm">Menu text (not reading text)</p>
</main>`;

const seedJs = (seed: Record<string, unknown>) => `localStorage.clear();sessionStorage.clear();localStorage.setItem("gs:settings:v1",${JSON.stringify(JSON.stringify({ coloursNewsSeen: true, scripturesAsked: true, ...seed }))});localStorage.setItem("va-tour:v1","done");localStorage.setItem("va-simple-headsup:v1","1");`;
const page = (seed: Record<string, unknown>, html: string, app: boolean, dark: boolean) => `<!doctype html><html lang="en" class="${fontClasses} antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>${liveCss.join("\n")}</style><script>${seedJs(seed)}</script><script>${THEME_INIT_SCRIPT}</script><script>document.documentElement.classList.toggle("dark",${dark});</script><style>${css}</style></head>
<body${app ? ' class="overflow-hidden"' : ""}><div id="root">${html}</div>${app ? '<script type="module" src="/__bundle.js"></script>' : ""}</body></html>`;

const TYPES: Record<string, string> = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", "http://x");
  const seed = JSON.parse(u.searchParams.get("seed") ?? "{}") as Record<string, unknown>;
  const dark = u.searchParams.get("dark") === "1";
  if (u.pathname === "/scope" || u.pathname === "/read/settings" || u.pathname === "/read/bible/jhn/1") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    const html = u.pathname === "/scope" ? SCOPE_BODY : u.pathname === "/read/settings" ? settingsHtml : readerHtml;
    return res.end(page(seed, html, u.pathname !== "/scope", dark));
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
await cdp("Network.enable");
await cdp("Network.setCacheDisabled", { cacheDisabled: true });
const fetched: string[] = [];
ws.on("message", (m: unknown) => {
  const msg = JSON.parse(String(m)) as { method?: string; params?: { request?: { url?: string } } };
  if (msg.method === "Network.requestWillBeSent" && msg.params?.request?.url) fetched.push(msg.params.request.url);
});

type View = { name: string; w: number; h: number; phone: boolean };
const PHONE: View = { name: "phone390", w: 390, h: 844, phone: true };
const DESK: View = { name: "desk1280", w: 1280, h: 860, phone: false };
async function open(v: View, pathName: string, seed: Record<string, unknown>, dark = false, app = true) {
  await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: v.phone });
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }] });
  fetched.length = 0;
  logs.length = 0;
  await cdp("Page.navigate", { url: `${base}${pathName}?seed=${encodeURIComponent(JSON.stringify(seed))}&dark=${dark ? 1 : 0}` });
  await sleep(1500);
  if (app) await evalJs(`new Promise((ok) => { let n = 0; const t = setInterval(() => { if (window.__H || ++n > 60) { clearInterval(t); ok(1); } }, 100); })`).catch(() => 0);
  await evalJs(`document.fonts.ready.then(() => 1)`);
  await sleep(app ? 1500 : 300);
}
const atkinson = () => fetched.filter((u) => /atkinson-hyperlegible/.test(u)).length;

// 5a. CSS scoping and first paint (a page with no app script: only the pre-paint script can have set anything)
const SPACED = { uiMode: "advanced", ...easierReadingPatch(true), letterSpacing: 0.12, wordSpacing: 0.24 };
await open(DESK, "/scope", SPACED, false, false);
const styles = await evalJs<Record<string, { ls: string; ws: string; ff: string }>>(
  `Object.fromEntries([...document.querySelectorAll("[id]")].filter((e) => e.id !== "root").map((e) => { const s = getComputedStyle(e); return [e.id, { ls: s.letterSpacing, ws: s.wordSpacing, ff: s.fontFamily }]; }))`,
);
const px = (v: string) => (v === "normal" ? 0 : parseFloat(v));
const spaced = (k: string) => px(styles[k]?.ls ?? "normal") > 0;
check("letter spacing: Latin, Greek, Cyrillic, Indonesian get it", ["en", "el", "ru", "id"].map(spaced), [true, true, true, true]);
check("letter spacing: never Hebrew, Arabic, Hindi, Bengali, Urdu", ["he", "ar", "hi", "bn", "ur"].map(spaced), [false, false, false, false, false]);
check("letter spacing: a Hebrew or Arabic word inside an English verse doesn't inherit it", ["en-he", "en-ar"].map(spaced), [false, false]);
check("word spacing: every script, reading text only", [...["en", "el", "he", "ar", "hi", "ur"].map((k) => px(styles[k]?.ws ?? "0") > 0), px(styles.ui?.ws ?? "0") > 0, spaced("ui")], [true, true, true, true, true, true, false, false]);
check("first paint: the Readable face, before any app script", /Atkinson/.test(styles.en?.ff ?? ""), true);
check("the menu text stays in its own face", /Atkinson/.test(styles.ui?.ff ?? ""), false);
check("Readable chosen: the Atkinson file is fetched", atkinson() > 0, true);
await open(DESK, "/scope", { uiMode: "advanced" }, false, false);
const plainStyles = await evalJs<{ ls: string; ff: string }>(`(() => { const s = getComputedStyle(document.getElementById("en")); return { ls: s.letterSpacing, ff: s.fontFamily }; })()`);
check("nothing chosen: no spacing, the default face, no Atkinson file", [px(plainStyles.ls) > 0, /Atkinson/.test(plainStyles.ff), atkinson()], [false, false, 0]);

// 5b. the app: Settings > Reading, hydrated
async function settingsCheck(v: View, mode: "simple" | "advanced", seed: Record<string, unknown> = {}) {
  await open(v, "/read/settings", { uiMode: mode, ...seed });
  return evalJs<{ errors: string[]; switch: string | null; rows: string[]; small: string[]; atk: boolean }>(`(() => {
    const sw = [...document.querySelectorAll('[role="switch"]')].find((b) => /Easier reading/.test(b.textContent || ""));
    const rows = [...document.querySelectorAll('[role="radiogroup"]')].map((g) => g.getAttribute("aria-label")).filter((l) => /^(Letter|Word) spacing$/.test(l || ""));
    const mine = [...document.querySelectorAll('[role="radiogroup"][aria-label$="spacing"] button')].concat(sw ? [sw] : []);
    const small = mine.filter((b) => b.getBoundingClientRect().height < 44).map((b) => (b.textContent || "").trim().slice(0, 20));
    return { errors: window.__E || [], switch: sw ? sw.getAttribute("aria-checked") : null, rows, small, atk: false };
  })()`);
}
for (const v of [DESK, PHONE]) {
  const simple = await settingsCheck(v, "simple");
  check(`${v.name} Simple: the switch (off), no fine rows, no hydration errors`, [simple.switch, simple.rows, simple.errors], ["false", [], []]);
  if (shots) await shot(`settings-${v.name}-simple.png`, v);
  const adv = await settingsCheck(v, "advanced");
  check(`${v.name} Advanced: the switch and the rows`, [adv.switch, adv.rows], ["false", ["Letter spacing", "Word spacing"]]);
  check(`${v.name}: 44 px targets`, adv.small, []);
  check(`${v.name}: nothing fetches the Atkinson file until it's chosen`, atkinson(), 0);
  if (shots) await shot(`settings-${v.name}-advanced.png`, v);
}
// the switch, tapped (Simple, phone): on sets it all, the Atkinson file arrives, off undoes it
{
  await open(PHONE, "/read/settings", { uiMode: "simple" });
  await evalJs(`[...document.querySelectorAll('[role="switch"]')].find((b) => /Easier reading/.test(b.textContent || "")).click()`);
  await sleep(800);
  const on = await evalJs<{ sw: string; saved: Record<string, unknown> }>(`({ sw: [...document.querySelectorAll('[role="switch"]')].find((b) => /Easier reading/.test(b.textContent || "")).getAttribute("aria-checked"), saved: JSON.parse(localStorage.getItem("gs:settings:v1")) })`);
  check("tap on: saved under the settings key", [on.sw, on.saved.readerFont, on.saved.letterSpacing, on.saved.wordSpacing], ["true", "readable", 0.04, 0.16]);
  check("tap on: the Readable font is now in use (the Font row's sample), so its file is fetched", atkinson() > 0, true);
  if (shots) await shot(`settings-phone390-simple-on.png`, PHONE);
  await evalJs(`[...document.querySelectorAll('[role="switch"]')].find((b) => /Easier reading/.test(b.textContent || "")).click()`);
  await sleep(500);
  const off = await evalJs<{ saved: Record<string, unknown> }>(`({ saved: JSON.parse(localStorage.getItem("gs:settings:v1")) })`);
  check("tap off: back to the defaults", [off.saved.readerFont, off.saved.letterSpacing, off.saved.wordSpacing], ["reading", 0, 0]);
  const simpleRows = await settingsCheck(PHONE, "simple", { letterSpacing: 0.08 });
  check("Simple with spacing set elsewhere: the rows show, to undo it", simpleRows.rows, ["Letter spacing", "Word spacing"]);
}

// 5c. John 1: normal vs Easier reading (+ the widest steps), on a computer and a phone
async function john(v: View, seed: Record<string, unknown>) {
  await open(v, "/read/bible/jhn/1", { uiMode: v.phone ? "simple" : "advanced", tabs: ["bible/jhn/1"], ...seed });
  await evalJs(`new Promise((ok) => { let n = 0; const t = setInterval(() => { if (document.querySelector(".reader-text") || ++n > 80) { clearInterval(t); ok(1); } }, 100); })`);
  await evalJs(`document.fonts.ready.then(() => 1)`);
  await sleep(800);
  return evalJs<{ errors: string[]; ff: string; ls: string; ws: string; n: number }>(`(() => { const p = document.querySelector(".reader-text"); const s = p ? getComputedStyle(p) : null; return { errors: window.__E || [], ff: s ? s.fontFamily : "", ls: s ? s.letterSpacing : "", ws: s ? s.wordSpacing : "", n: document.querySelectorAll(".reader-text").length }; })()`);
}
for (const v of [DESK, PHONE]) {
  const normal = await john(v, {});
  check(`${v.name} John 1, defaults: text shown, plain, no Atkinson file, no hydration errors`, [normal.n > 5, /Atkinson/.test(normal.ff), px(normal.ls) > 0, atkinson(), normal.errors], [true, false, false, 0, []]);
  if (shots) await shot(`john1-${v.name}-normal.png`, v);
  const easy = await john(v, easierReadingPatch(true));
  check(`${v.name} John 1, Easier reading: Atkinson, spaced, no hydration errors`, [easy.n > 5, /Atkinson/.test(easy.ff), px(easy.ls) > 0, px(easy.ws) > 0, atkinson() > 0, easy.errors], [true, true, true, true, true, []]);
  if (shots) await shot(`john1-${v.name}-easier.png`, v);
  if (shots) {
    await john(v, { readerFont: "readable", letterSpacing: 0.12, wordSpacing: 0.24 });
    await shot(`john1-${v.name}-widest.png`, v);
  }
}
// a change while reading (here from another tab: the store hears the storage event): app-shell.tsx sets and removes the vars
{
  await john(DESK, {});
  const vars = `["--reader-font", "--reader-tracking", "--reader-wordsp"].map((k) => document.documentElement.style.getPropertyValue(k))`;
  const change = (patch: Record<string, unknown>) =>
    `(() => { const k = "gs:settings:v1"; const old = localStorage.getItem(k); const v = JSON.stringify(Object.assign(JSON.parse(old || "{}"), ${JSON.stringify(patch)})); localStorage.setItem(k, v); window.dispatchEvent(new StorageEvent("storage", { key: k, oldValue: old, newValue: v })); return 1; })()`;
  await evalJs(change(easierReadingPatch(true)));
  await sleep(600);
  const on = await evalJs<string[]>(vars);
  const onFace = await evalJs<string>(`getComputedStyle(document.querySelector(".reader-text")).fontFamily`);
  await evalJs(change(easierReadingPatch(false)));
  await sleep(600);
  const off = await evalJs<string[]>(vars);
  check("while reading: turned on, <html> gets the vars and the text the face", [on.map(Boolean), /Atkinson/.test(onFace)], [[true, true, true], true]);
  check("while reading: turned off, the vars are removed", off, ["", "", ""]);
}
if (logs.length) console.log("page logs:\n  " + logs.slice(0, 8).join("\n  "));

async function shot(file: string, v: View) {
  mkdirSync(outDir, { recursive: true });
  // Settings: scrolled to the Font row, so the text controls and the switch are in the picture
  if (file.startsWith("settings")) await evalJs(`(document.querySelector('[role="radiogroup"][aria-label="Font"]') || document.body).scrollIntoView({ block: "start" })`);
  await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  await sleep(300);
  const r = await cdp<{ data: string }>("Page.captureScreenshot", { format: "png" });
  writeFileSync(path.join(outDir, file), Buffer.from(r.data, "base64"));
  console.log("     shot", path.join(outDir, file));
}

ws.close();
edge.kill();
server.close();
console.log(failed ? `\n${failed} FAILED` : "\nall passed");
process.exit(failed ? 1 : 0);
