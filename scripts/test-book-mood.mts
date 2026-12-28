/**
 * Book mood, ready to go public (Dec 28; components/book-mood.tsx, lib/book-mood-flag.ts, lib/mood-contrast.ts).
 *   npx tsx scripts/test-book-mood.mts                (all checks, headless Edge included; needs the network for John 3's text)
 *   npx tsx scripts/test-book-mood.mts --no-browser   (only the checks that need no browser)
 * VA_PREVIEW_TMP: a folder of its own for the Edge profile and the bundle (default <tmp>/va-book-mood).
 *
 * No browser:
 *  - the WCAG contrast maths (oklch.ts contrast) on known pairs, and colour parsing
 *  - moodKeeps: planted cases for every pair (accent on page/cards/tint, its label, text on the tint, the mixes when one
 *    part is kept, text and accent over the wash); for every book on every preset look and on Custom looks made from
 *    every preset plus two hard ones, what is shown after the guard reads (every pair checked)
 *  - on/off: moodOn's rule, ?mood= parsing, and the pre-paint script's copy of the rule (run in a stand-in page) agree for
 *    every case; the pre-paint script carries it
 *  - settings.ts: bookMood defaults to true, a saved false stays, junk reads as true
 * Headless Edge (our CSS compiled from the sources, the pre-paint script, React rendered on the server and hydrated):
 *  - the server HTML has no /book-art/ URL in src, srcset or a background-image (only in custom properties)
 *  - first paint (no app script): with the preview flag the painting's box has its height before the picture arrives and
 *    keeps it after, and the right size of picture is fetched; without it, no box and no /book-art/ file fetched; a
 *    Custom look shows its own accent until the guard has run ("pending"), a preset look the book's from the start
 *  - /read/bible/jhn/3#v16 with mood on and off, phone and computer: after the text loads the verse is centred in the
 *    reading pane and marked, the painting is above it, no layout shift, no hydration errors
 *  - a Custom look: data-mood-keep matches moodKeeps, and the wrapper's --accent is the look's own where kept
 *  - Settings > Reading: "Book paintings" only on a preview device, in Simple and Advanced; tapping it saves bookMood
 *    false (44 px target); the next chapter load then opens plain (html[data-mood] unset by the pre-paint script)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import os from "node:os";

const noBrowser = process.argv.includes("--no-browser");
let failed = 0;
function check(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
}

// ---- 0. a stand-in browser for settings.ts and the flag (storage only) ----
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

const { contrast } = await import("../src/lib/oklch");
const { parseColour, moodKeeps, mixHex, MOOD_MIN } = await import("../src/lib/mood-contrast");
const { moodOn, moodAsked, moodAvailable, readPreview, moodInitJs, MOOD_PREVIEW_KEY, MOOD_DEFAULT_ON } = await import("../src/lib/book-mood-flag");
const { STORAGE_KEY, THEME_INIT_SCRIPT } = await import("../src/lib/theme-script");
const { deriveAll, presetPalette, CUSTOM_TOKENS_V } = await import("../src/lib/custom-palette");
const ART = JSON.parse(readFileSync("src/lib/book-art.json", "utf8")) as Record<string, Record<"light" | "dark", { accent: string; soft: string; ink: string }> & { dir: string }>;

// ---- 1. the contrast maths ----
const r2 = (x: number) => Math.round(x * 100) / 100;
check("contrast: white on black is 21", r2(contrast("#ffffff", "#000000")), 21);
check("contrast: the same colour is 1", r2(contrast("#7b5e32", "#7b5e32")), 1);
check("contrast: #767676 on white 4.54 (the classic AA grey), #777777 4.48 (just under)", [r2(contrast("#767676", "#ffffff")), r2(contrast("#777777", "#ffffff"))], [4.54, 4.48]);
check("contrast: either order", contrast("#336c75", "#fbf7f0") === contrast("#fbf7f0", "#336c75"), true);
check("contrast: #0000ff on white 8.59, #ff0000 on white 4.0", [r2(contrast("#0000ff", "#ffffff")), r2(contrast("#ff0000", "#ffffff"))], [8.59, 4]);
check(
  "parse: hex, short hex, rgb(), rgb() with spaces, opaque alpha",
  ["#AbCdEf", " #abc ", "rgb(18, 52, 86)", "rgb(18 52 86)", "rgba(18, 52, 86, 1)", "rgb(18 52 86 / 100%)"].map(parseColour),
  ["#abcdef", "#aabbcc", "#123456", "#123456", "#123456", "#123456"],
);
check("parse: see-through, var(), names, junk, empty: null", ["rgba(0,0,0,0.5)", "var(--paper)", "white", "#12345", "rgb(300,0,0)", "", undefined].map((v) => parseColour(v)), [null, null, null, null, null, null, null]);

// ---- 2. moodKeeps ----
const css = readFileSync("src/app/globals.css", "utf8");
type Look = { paper: string; panel: string; raised: string; ink: string; muted: string; faint: string; accentText?: string; accentSoft?: string };
const camel = (k: string) => k.replace(/-(\w)/g, (_m, c: string) => c.toUpperCase());
const looks: { name: string; dark: boolean; look: Look }[] = [];
for (const m of css.matchAll(/^([^\n{}]*(?::root|\.dark|data-palette)[^\n{}]*)\{([^}]*)\}/gm)) {
  const v = Object.fromEntries([...m[2].matchAll(/--(paper|panel|raised|ink|muted|faint|accent-text|accent-soft):\s*(#[0-9a-fA-F]{6})/g)].map((x) => [camel(x[1]), x[2].toLowerCase()]));
  if (!v.paper || !v.faint) continue;
  const lum = contrast(v.paper, "#000000") > contrast(v.paper, "#ffffff");
  looks.push({ name: m[1].trim(), dark: !lum, look: v as Look });
}
check("globals.css: the preset looks found (light and dark)", [looks.filter((l) => !l.dark).length >= 5, looks.filter((l) => l.dark).length >= 5], [true, true]);

/**
 * What a reader would see with these parts kept, every pair checked: the accent in use on the page, cards, raised and
 * the tint in use; page text on the tint in use; text and accent over the wash (as black or white at its strength).
 * Pairs made only of the look's own colours are the look's own business (custom-palette.ts checks them).
 */
function shownFails(m: { accent: string; soft: string; ink: string; backdrop?: number }, page: Look, keep: string[]): string[] {
  const out: string[] = [];
  const okText = (x: string, bg: string) => contrast(x, bg) >= Math.min(MOOD_MIN, contrast(x, page.paper));
  const acc = keep.includes("accent") ? page.accentText! : m.accent;
  const soft = keep.includes("soft") ? page.accentSoft! : m.soft;
  const texts = [page.ink, page.muted, page.faint];
  if (!keep.includes("accent")) {
    for (const gnd of [page.paper, page.panel, page.raised]) if (contrast(acc, gnd) < MOOD_MIN) out.push(`accent on ${gnd}`);
    if (contrast(m.ink, acc) < MOOD_MIN) out.push("label on accent");
  }
  if (!keep.includes("soft")) for (const x of texts) if (!okText(x, soft)) out.push(`${x} on tint`);
  if (!(keep.includes("accent") && keep.includes("soft")) && contrast(acc, soft) < MOOD_MIN) out.push("accent on tint");
  if (!keep.includes("back") && m.backdrop)
    for (const w of [mixHex("#000000", page.paper, m.backdrop), mixHex("#ffffff", page.paper, m.backdrop)])
      for (const x of [...texts, acc]) if (!okText(x, w)) out.push(`${x} over the wash`);
  return out;
}
{
  // the preset looks: palette.py made every book's colours for them (accent and tint); only what it doesn't check may
  // be kept here (the accent on the tint, the wash as plain black/white)
  const counts: Record<string, number> = {};
  let bad = 0;
  for (const e of Object.values(ART)) for (const l of looks) {
    const m = e[l.dark ? "dark" : "light"];
    const k = moodKeeps(m, l.look);
    for (const x of k) counts[x] = (counts[x] ?? 0) + 1;
    if (shownFails(m, l.look, k).length) bad++;
    if (k.length === 0 && shownFails(m, { ...l.look }, []).length) bad++;
  }
  check(`every book on every preset look (${Object.keys(ART).length} x ${looks.length}): what is shown reads`, bad, 0);
  console.log(`     (preset looks, parts the guard would keep if they were Custom: ${JSON.stringify(counts)}; the guard runs only on Custom looks)`);
}
const classic = looks.find((l) => !l.dark)!.look;
const gen = { ...ART["bible/gen"].light, backdrop: 0 };
check("gen on the first light look (no wash): nothing kept", moodKeeps(gen, classic), []);
check("a mid-grey page: the accent is kept (the book's dark accent can't read on it)", moodKeeps(gen, { ...classic, paper: "#8a8a8a" }).includes("accent"), true);
check("a card under 4.5 keeps the accent even when the page passes", moodKeeps(gen, { ...classic, panel: "#6f6f6f" }), ["accent"]);
check("the label on the accent is checked too", moodKeeps({ ...gen, ink: "#8c8c8c" }, classic), ["accent"]);
check("a tint too dark for the text keeps the tint", moodKeeps({ ...gen, soft: "#555555" }, { ...classic, accentSoft: "#f2ebe1" }), ["soft"]);
check("a kept tint whose look colour the book accent can't read on: both kept", moodKeeps({ ...gen, soft: "#555555" }, { ...classic, accentSoft: "#9a8a70" }), ["accent", "soft"]);
check("the book's accent on the book's tint is checked (both pass alone, fail together): both kept", moodKeeps({ ...gen, accent: "#6a6a6a", ink: "#ffffff", soft: "#d8d8d8" }, { ...classic, paper: "#ffffff", panel: "#ffffff", raised: "#ffffff", ink: "#111111", muted: "#444444", faint: "#555555" }), ["accent", "soft"]);
check("a kept accent whose look text can't read on the book's tint: both kept", moodKeeps(gen, { ...classic, paper: "#8a8a8a", accentText: "#9a9a9a" }).slice(0, 2), ["accent", "soft"]);
check(
  "a text colour already under 4.5 on the look's page: the tint may not make it worse, may match it",
  [moodKeeps({ ...gen, soft: "#f0f0f0" }, { ...classic, paper: "#ffffff", faint: "#aaaaaa" }).includes("soft"), moodKeeps({ ...gen, soft: "#ffffff" }, { ...classic, paper: "#ffffff", faint: "#aaaaaa" }).includes("soft")],
  [true, false],
);
check("a wash that pulls text under 4.5 drops the wash", moodKeeps({ ...gen, backdrop: 0.3 }, classic).includes("back"), true);
check("mixHex", [mixHex("#000000", "#ffffff", 0.5), mixHex("#ff0000", "#0000ff", 1), mixHex("#ff0000", "#0000ff", 0)], ["#808080", "#ff0000", "#0000ff"]);
check("no readable page colour: everything kept", [moodKeeps(gen, {}), moodKeeps(gen, { ...classic, paper: "var(--x)" })], [["accent", "soft", "back"], ["accent", "soft", "back"]]);
const grey = { light: { paper: "#8a8a8a", ink: "#000000", accent: "#1d3557", panel: "#9a9a9a", glow: "#ffe08a" }, dark: { paper: "#5c5c5c", ink: "#ffffff", accent: "#ffd166", panel: "#4a4a4a", glow: "#355070" } };
const lookOf = (tk: Record<string, string>): Look => ({ paper: tk.paper, panel: tk.panel, raised: tk.raised, ink: tk.ink, muted: tk.muted, faint: tk.faint, accentText: tk["accent-text"], accentSoft: tk["accent-soft"] });
{
  // Custom looks: every preset's picks as a Custom look, plus two hard ones; for each, what is shown must read
  const sets = [...["warm", "calm", "classic", "sepia", "night", "olive", "seashell"].flatMap((p) => { try { return [presetPalette(p as never)]; } catch { return []; } })];
  const cream = { light: { paper: "#fffdf5", ink: "#1a1a1a", accent: "#7b2d26", panel: "#f4efe0", glow: "#fde68a" }, dark: { paper: "#141414", ink: "#f2f2f2", accent: "#9ad0ec", panel: "#1f1f1f", glow: "#3b3b1f" } };
  let cases = 0,
    wrong = 0,
    kept = 0,
    none = 0;
  const firstBad: string[] = [];
  for (const set of [...sets, grey, cream]) {
    const tk = deriveAll(set as never);
    for (const mode of ["light", "dark"] as const) {
      const page = lookOf(tk[mode]);
      for (const [key, e] of Object.entries(ART)) {
        const k = moodKeeps(e[mode], page);
        cases++;
        const f = shownFails(e[mode], page, k);
        if (f.length) {
          wrong++;
          if (firstBad.length < 3) firstBad.push(`${key} ${mode} keep=${k.join(",")}: ${f.join("; ")}`);
        }
        if (k.length) kept++;
        else none++;
      }
    }
  }
  check(`Custom looks (${cases} book x look x mode): what is shown always reads`, firstBad, []);
  check("the grey Custom look keeps the accent for every book", Object.values(ART).every((e) => moodKeeps(e.light, lookOf(deriveAll(grey).light)).includes("accent")), true);
  console.log(`     (${kept} of ${cases} Custom cases keep a part, ${none} keep nothing)`);
}

// ---- 3. on/off ----
check("the default: off for everyone (preview only) until the owner turns it on", MOOD_DEFAULT_ON, false);
check(
  "moodOn: setting x preview x default",
  [moodOn(true, false, false), moodOn(true, true, false), moodOn(false, true, false), moodOn(undefined, true, false), moodOn(true, false, true), moodOn(false, false, true), moodOn("junk", false, true)],
  [false, true, false, true, true, false, true],
);
check("moodAvailable", [moodAvailable(false, false), moodAvailable(true, false), moodAvailable(false, true)], [false, true, true]);
check("?mood=", ["?mood=1", "?a=b&mood=0", "?mood=10", "?xmood=1", "", "?mood=1&v=kjv"].map(moodAsked), ["1", "0", null, null, null, "1"]);
store.clear();
check("readPreview: ?mood=1 remembers, nothing keeps it, ?mood=0 forgets", [readPreview("?mood=1"), store.get(MOOD_PREVIEW_KEY), readPreview(""), readPreview("?mood=0"), store.has(MOOD_PREVIEW_KEY)], [true, "1", true, false, false]);
check("the pre-paint script carries the rule", THEME_INIT_SCRIPT.includes(moodInitJs("s")), true);
{
  let agree = 0,
    total = 0;
  for (const setting of [true, false, undefined, "x"])
    for (const stored of [false, true])
      for (const search of ["", "?mood=1", "?mood=0", "?v=kjv&mood=1"]) {
        total++;
        const ls = new Map<string, string>(stored ? [[MOOD_PREVIEW_KEY, "1"]] : []);
        const fakeLs = { getItem: (k: string) => ls.get(k) ?? null, setItem: (k: string, v: string) => void ls.set(k, v), removeItem: (k: string) => void ls.delete(k) };
        const attrs: Record<string, string> = {};
        const document = { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } };
        new Function("s", "document", "localStorage", "location", moodInitJs("s"))({ bookMood: setting }, document, fakeLs, { search });
        store.clear();
        if (stored) store.set(MOOD_PREVIEW_KEY, "1");
        const want = moodOn(setting, readPreview(search));
        if ((attrs["data-mood"] === "on") === want && ls.has(MOOD_PREVIEW_KEY) === store.has(MOOD_PREVIEW_KEY)) agree++;
      }
  check(`the pre-paint copy agrees with moodOn + readPreview (${total} cases)`, agree, total);
  const broken = { getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); }, removeItem: () => {} };
  const attrs: Record<string, string> = {};
  new Function("s", "document", "localStorage", "location", moodInitJs("s"))({}, { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } }, broken, { search: "?mood=1" });
  check("storage blocked: no error, off (default off)", attrs["data-mood"] ?? "unset", "unset");
}

// ---- 4. settings.ts ----
{
  store.clear();
  store.set(STORAGE_KEY, JSON.stringify({ uiMode: "advanced" }));
  // (a query makes a fresh copy of the module, as a new page load would)
  const fresh = async (n: number) => (await import(`../src/lib/settings.ts?m=${n}`)) as typeof import("../src/lib/settings");
  const s1 = await fresh(1);
  check("settings: an older save follows the flag (bookMood true)", s1.getSettings().bookMood, true);
  s1.updateSettings({ bookMood: false });
  check("settings: off is saved under the settings key", (JSON.parse(store.get(STORAGE_KEY)!) as { bookMood?: unknown }).bookMood, false);
  const s2 = await fresh(2);
  check("settings: read back off on the next visit", s2.getSettings().bookMood, false);
  store.set(STORAGE_KEY, JSON.stringify({ bookMood: "no" }));
  const s3 = await fresh(3);
  check("settings: junk reads as on (follow the flag)", s3.getSettings().bookMood, true);
  check("settings: per device, not synced", (s3.SYNCED_SETTINGS as readonly string[]).includes("bookMood"), false);
}

if (noBrowser) {
  console.log(failed ? `\n${failed} FAILED` : "\nall passed (browser checks skipped)");
  process.exit(failed ? 1 : 0);
}

// ---- 5. headless Edge ----
store.clear();
const { createElement } = await import("react");
const { renderToString } = await import("react-dom/server");
const { compile } = await import("@tailwindcss/node");
const { Scanner } = await import("@tailwindcss/oxide");
const { build } = await import("esbuild");
// @ts-expect-error -- ws ships no types here; only its constructor, send, on and once are used
const { default: WebSocket } = await import("ws");
const { launchEdge } = await import("./lib/edge-cdp");

const root = process.cwd();
const tmp = process.env.VA_PREVIEW_TMP ?? path.join(os.tmpdir(), "va-book-mood");
mkdirSync(tmp, { recursive: true });
const { AppShell } = await import("../src/components/app-shell");
const { SettingsPanel } = await import("../src/components/settings-panel");
const { ReaderView } = await import("../src/components/reader");
const { openSettings } = await import("../src/lib/ui-store");
const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
const { PathnameContext, PathParamsContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
const noop = () => {};
const router = { back: noop, forward: noop, refresh: noop, push: noop, replace: noop, prefetch: noop, hmrRefresh: noop };
const JOHN3 = { work: "bible", book: "jhn", chapter: "3" };
const frame = (at: string, params: Record<string, string>, child: React.ReactNode) =>
  createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: at }, createElement(PathParamsContext.Provider, { value: params }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, child))));
openSettings("reading");
const settingsHtml = renderToString(frame("/read/settings", {}, createElement("div", { className: "mx-auto h-dvh max-w-md border-x border-line bg-page" }, createElement(SettingsPanel))));
const readerHtml = renderToString(frame("/read/bible/jhn/3", JOHN3, createElement(AppShell, null, createElement(ReaderView))));
check("server HTML: the painting's box and backdrop are in the page (the flag isn't known on the server)", [readerHtml.includes("book-mood-head"), readerHtml.includes("book-mood-backdrop")], [true, true]);
{
  // no picture URL anywhere a browser fetches from by itself (old Safari ignores loading="lazy"): only custom properties
  const fetchable = [...readerHtml.matchAll(/\b(?:src|srcset|href|poster)="[^"]*\/book-art\/[^"]*"/g), ...readerHtml.matchAll(/background(?:-image)?:[^;"]*\/book-art\//g)].map((m) => m[0]);
  const inVars = [...readerHtml.matchAll(/--mood-(?:head|head-sm|bg):url\(\/book-art\/jhn\/[a-z-]+\.webp\)/g)].length;
  check("server HTML: no /book-art/ URL in src, srcset or a background; the three in custom properties", [fetchable, inVars, readerHtml.split("/book-art/").length - 1], [[], 3, 3]);
  const planted = readerHtml.replace('class="book-mood-pic"', 'class="book-mood-pic" style="background-image:url(/book-art/jhn/header.webp)"');
  check("planted: an inline background-image would be caught", [...planted.matchAll(/background(?:-image)?:[^;"]*\/book-art\//g)].length, 1);
}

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
const params = reading ? ${JSON.stringify(JOHN3)} : {};
if (!reading) openSettings("reading");
const tree = reading ? createElement(AppShell, null, createElement(ReaderView)) : createElement("div", { className: "mx-auto h-dvh max-w-md border-x border-line bg-page" }, createElement(SettingsPanel));
hydrateRoot(document.getElementById("root")!, createElement(AppRouterContext.Provider, { value: router as never }, createElement(PathnameContext.Provider, { value: reading ? "/read/bible/jhn/3" : "/read/settings" }, createElement(PathParamsContext.Provider, { value: params }, createElement(SearchParamsContext.Provider, { value: new URLSearchParams() as never }, tree)))), {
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
const compiler = await compile(css, { base: path.join(root, "src/app"), onDependency: () => {} });
const builtCss = compiler.build(new Scanner({ sources: [{ base: path.join(root, "src"), pattern: "**/*", negated: false }] }).scan());

const seedJs = (seed: Record<string, unknown>, preview: boolean) =>
  `localStorage.clear();sessionStorage.clear();localStorage.setItem("gs:settings:v1",${JSON.stringify(JSON.stringify({ coloursNewsSeen: true, scripturesAsked: true, ...seed }))});localStorage.setItem("va-tour:v1","done");localStorage.setItem("va-simple-headsup:v1","1");${preview ? `localStorage.setItem(${JSON.stringify(MOOD_PREVIEW_KEY)},"1");` : ""}`;
const page = (seed: Record<string, unknown>, preview: boolean, html: string, app: boolean) => `<!doctype html><html lang="en" class="antialiased"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<script>${seedJs(seed, preview)}</script><script>${THEME_INIT_SCRIPT}</script><style>${builtCss}</style></head>
<body class="overflow-hidden"><div id="root">${html}</div>${app ? '<script type="module" src="/__bundle.js"></script>' : ""}</body></html>`;

const TYPES: Record<string, string> = { ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".css": "text/css", ".woff2": "font/woff2" };
let imgDelay = 0; // ms the painting is held back (so the first paint happens before it arrives)
const server = createServer(async (req, res) => {
  const u = new URL(req.url ?? "/", "http://x");
  const seed = JSON.parse(u.searchParams.get("seed") ?? "{}") as Record<string, unknown>;
  const preview = u.searchParams.get("pv") === "1";
  const app = u.searchParams.get("app") !== "0";
  if (u.pathname === "/read/settings" || u.pathname === "/read/bible/jhn/3") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end(page(seed, preview, u.pathname === "/read/settings" ? settingsHtml : readerHtml, app));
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
    if (imgDelay && u.pathname.startsWith("/book-art/")) await new Promise((r) => setTimeout(r, imgDelay));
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
const fetched: string[] = [];
ws.on("message", (m: unknown) => {
  const msg = JSON.parse(String(m)) as { id?: number; result?: unknown; error?: unknown; method?: string; params?: { request?: { url?: string } } };
  if (msg.method === "Network.requestWillBeSent" && msg.params?.request?.url) fetched.push(msg.params.request.url);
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
// layout shifts from the very start of each page (buffered entries are kept from navigation)
await cdp("Page.addScriptToEvaluateOnNewDocument", {
  source: `window.__LS=[];try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(!e.hadRecentInput)window.__LS.push({v:e.value,t:Math.round(e.startTime),n:(e.sources||[]).map(function(s){var n=s.node;return n&&n.className?String(n.className).slice(0,40):n&&n.nodeName||""})})})}).observe({type:"layout-shift",buffered:true})}catch(e){}`,
});

type View = { name: string; w: number; h: number; phone: boolean };
const PHONE: View = { name: "phone390", w: 390, h: 844, phone: true };
const DESK: View = { name: "desk1280", w: 1280, h: 860, phone: false };
async function open(v: View, at: string, seed: Record<string, unknown>, preview: boolean, app = true, hash = "") {
  await cdp("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.phone });
  await cdp("Emulation.setTouchEmulationEnabled", { enabled: v.phone });
  fetched.length = 0;
  await cdp("Page.navigate", { url: `${base}${at}?seed=${encodeURIComponent(JSON.stringify(seed))}&pv=${preview ? 1 : 0}&app=${app ? 1 : 0}${hash}` });
}
const waitFor = (expr: string, tries = 100) => evalJs(`new Promise((ok) => { let n = 0; const t = setInterval(() => { if ((${expr}) || ++n > ${tries}) { clearInterval(t); ok(1); } }, 100); })`);
const artFetched = () => fetched.filter((u) => u.includes("/book-art/")).length;

// 5a. first paint, no app script: only the pre-paint script and the server's HTML
const headDone = `performance.getEntriesByType("resource").some((e) => /\\/book-art\\/jhn\\/header(-sm)?\\.webp/.test(e.name) && e.responseEnd > 0)`;
const firstPaint = `(() => { const h = document.querySelector(".book-mood-head"), w = document.querySelector(".book-mood"); return { h: h ? Math.round(h.getBoundingClientRect().height) : -1, mood: document.documentElement.getAttribute("data-mood"), done: ${headDone}, dark: document.documentElement.classList.contains("dark"), accent: w ? getComputedStyle(w).getPropertyValue("--accent").trim().toLowerCase() : "", htmlAccent: getComputedStyle(document.documentElement).getPropertyValue("--accent").trim().toLowerCase(), keep: w ? w.getAttribute("data-mood-keep") : null }; })()`;
type First = { h: number; mood: string | null; done: boolean; dark: boolean; accent: string; htmlAccent: string; keep: string | null };
for (const v of [PHONE, DESK]) {
  imgDelay = 1500;
  await open(v, "/read/bible/jhn/3", { uiMode: v.phone ? "simple" : "advanced" }, true, false);
  await waitFor(`document.readyState !== "loading"`);
  const before = await evalJs<First>(firstPaint);
  await waitFor(headDone, 60);
  await sleep(200);
  const after = await evalJs<First>(firstPaint);
  check(`${v.name} first paint, preview on: html[data-mood], the painting's room before the picture arrives, the same after`, [before.mood, before.done, before.h > 100, after.done, after.h === before.h], ["on", false, true, true, true]);
  const heads = fetched.filter((u) => /\/book-art\/jhn\/header/.test(u)).map((u) => u.replace(/^.*\//, ""));
  check(`${v.name}: one painting fetched, the ${v.phone ? "800" : "1600"} px one; and the wash`, [heads, fetched.some((u) => u.endsWith("/book-art/jhn/bg.webp"))], [[v.phone ? "header-sm.webp" : "header.webp"], true]);
  check(`${v.name} first paint, a preset look: the book's accent from the start`, after.accent, ART["bible/jhn"][after.dark ? "dark" : "light"].accent);
  imgDelay = 0;
  await open(v, "/read/bible/jhn/3", { uiMode: v.phone ? "simple" : "advanced" }, false, false);
  await waitFor(`document.readyState === "complete"`);
  await sleep(800);
  const off = await evalJs<First>(firstPaint);
  check(`${v.name} first paint, no preview: no room, no /book-art/ file fetched`, [off.mood, off.h, artFetched()], [null, 0, 0]);
}
{
  // a Custom look before the app runs: "pending" keeps the look's own accent
  await open(DESK, "/read/bible/jhn/3", { uiMode: "advanced", uiPalette: "custom", customPalette: grey, customTokens: deriveAll(grey as never), customTokensV: CUSTOM_TOKENS_V, theme: "light" }, true, false);
  await waitFor(`document.readyState === "complete"`);
  const f = await evalJs<First>(firstPaint);
  check("first paint, a Custom look: pending, the look's own accent (no flash of the book's)", [f.keep, f.accent === f.htmlAccent, f.accent !== ART["bible/jhn"].light.accent], ["pending", true, true]);
}

// 5b. the deep link, hydrated: lands on verse 16, painting above it, nothing shifts
async function deepLink(v: View, preview: boolean, seed: Record<string, unknown> = {}) {
  await open(v, "/read/bible/jhn/3", { uiMode: v.phone ? "simple" : "advanced", tabs: ["bible/jhn/3"], ...seed }, preview, true, "#v16");
  await waitFor(`window.__H && document.getElementById("v16")`, 150);
  await sleep(2500);
  return evalJs<{ errors: string[]; found: boolean; off: number; target: boolean; head: number; headAbove: boolean; ls: { v: number; t: number; n: string[] }[]; mood: string | null; keep: string | null; accent: string; htmlAccent: string; dark: boolean }>(`(() => {
    const el = document.getElementById("v16"), sc = document.querySelector(".reader-scroll"), head = document.querySelector(".book-mood-head"), wrap = document.querySelector(".book-mood");
    const r = el ? el.getBoundingClientRect() : null, s = sc ? sc.getBoundingClientRect() : null;
    return {
      errors: window.__E || [], found: !!el, target: !!(el && (el.classList.contains("is-target") || el.closest(".is-target"))),
      off: r && s ? Math.round((r.top + r.height / 2) - (s.top + s.height / 2)) : 9999,
      head: head ? Math.round(head.getBoundingClientRect().height) : -1,
      headAbove: !!(head && r && head.getBoundingClientRect().bottom <= r.top),
      ls: window.__LS || [], mood: document.documentElement.getAttribute("data-mood"),
      keep: wrap ? wrap.getAttribute("data-mood-keep") : null,
      accent: wrap ? getComputedStyle(wrap).getPropertyValue("--accent").trim() : "",
      htmlAccent: getComputedStyle(document.documentElement).getPropertyValue("--accent").trim(),
      dark: document.documentElement.classList.contains("dark"),
    };
  })()`);
}
// (layout shift: the desktop reader has a small one of its own, ~0.01 at ~150 ms from its toolbar rows, mood or not;
//  so mood on must shift no more than mood off, and both stay well under "good" (0.1). A painting put in late would
//  push the whole chapter down by its height: 0.2 or more.)
for (const v of [PHONE, DESK]) {
  const shifts: Record<string, number> = {};
  for (const preview of [false, true]) {
    const d = await deepLink(v, preview);
    const shift = d.ls.reduce((a, e) => a + e.v, 0);
    shifts[preview ? "on" : "off"] = shift;
    check(
      `${v.name} #v16, mood ${preview ? "on" : "off"}: verse centred (within 60 px), marked, ${preview ? "painting above it" : "no painting"}, no hydration errors`,
      [d.found, Math.abs(d.off) <= 60, d.target, preview ? d.head > 100 && d.headAbove : d.head === 0, d.errors],
      [true, true, true, true, []],
    );
    console.log(`      (verse 16 ${d.off} px from the pane's centre; layout shift ${shift.toFixed(4)}${d.ls.length ? `: ${JSON.stringify(d.ls.slice(0, 3))}` : ""})`);
    if (preview) check(`${v.name} mood on: the wrapper's accent is the book's (${d.dark ? "dark" : "light"})`, d.accent.toLowerCase(), ART["bible/jhn"][d.dark ? "dark" : "light"].accent);
  }
  check(`${v.name}: mood on shifts no more than mood off (+0.01: the toolbar's own shift varies 0.009-0.014 run to run), both under 0.05`, [shifts.on <= shifts.off + 0.01, shifts.on < 0.05, shifts.off < 0.05], [true, true, true]);
}

// planted: the painting put in after the jump (as before Dec 28, when it appeared only once the app had started):
// the checks above must see it. (Scroll anchoring off, as in Safari 15.6, which has none: Edge's anchoring would
// otherwise hold the verse in place and hide the move, though not the shift.)
{
  await deepLink(PHONE, false);
  const late = await evalJs<{ off: number; shift: number }>(`new Promise((ok) => { window.__LS = []; document.querySelector(".reader-scroll").style.overflowAnchor = "none"; document.documentElement.setAttribute("data-mood", "on"); setTimeout(() => { const el = document.getElementById("v16").getBoundingClientRect(), s = document.querySelector(".reader-scroll").getBoundingClientRect(); ok({ off: Math.round(el.top + el.height / 2 - (s.top + s.height / 2)), shift: window.__LS.reduce((a, e) => a + e.v, 0) }); }, 800); })`);
  console.log(`      (planted: verse 16 ${late.off} px off centre, shift ${late.shift.toFixed(3)})`);
  check("planted: a painting shown late moves verse 16 off centre and shifts the layout (the checks can fail)", [Math.abs(late.off) > 60, late.shift >= 0.05], [true, true]);
}

// 5c. Custom looks: the kept parts follow moodKeeps, and a kept accent is the look's own
for (const [name, set] of [
  ["grey", grey],
  ["warm", presetPalette("warm" as never)],
] as const) {
  const tokens = deriveAll(set as never);
  const want = moodKeeps(ART["bible/jhn"].light, lookOf(tokens.light)).join(" ");
  const d = await deepLink(DESK, true, { uiPalette: "custom", customPalette: set, customTokens: tokens, customTokensV: CUSTOM_TOKENS_V, theme: "light" });
  check(`Custom "${name}": data-mood-keep = moodKeeps (${JSON.stringify(want)}), no hydration errors`, [d.keep ?? "", d.errors], [want, []]);
  check(`Custom "${name}": the wrapper's --accent is ${want.includes("accent") ? "the look's own" : "the book's"}`, d.accent.toLowerCase(), want.includes("accent") ? d.htmlAccent.toLowerCase() : ART["bible/jhn"].light.accent);
}

// 5d. Settings > Reading (the Settings page alone, no reader: the switch and what it saves; the chapter load after it
// is checked with deepLink below)
async function settingsSwitch(v: View, mode: "simple" | "advanced", preview: boolean) {
  await open(v, "/read/settings", { uiMode: mode }, preview);
  await waitFor(`window.__H`);
  await sleep(1200);
  return evalJs<{ errors: string[]; sw: string | null; h: number }>(`(() => { const b = [...document.querySelectorAll('[role="switch"]')].find((x) => /Book paintings/.test(x.textContent || "")); return { errors: window.__E || [], sw: b ? b.getAttribute("aria-checked") : null, h: b ? Math.round(b.getBoundingClientRect().height) : 0 }; })()`);
}
for (const v of [PHONE, DESK])
  for (const mode of ["simple", "advanced"] as const) {
    const on = await settingsSwitch(v, mode, true);
    check(`${v.name} ${mode}: preview device shows "Book paintings" (on), 44 px, no hydration errors`, [on.sw, on.h >= 44, on.errors], ["true", true, []]);
    const off = await settingsSwitch(v, mode, false);
    check(`${v.name} ${mode}: not a preview device, no switch`, off.sw, null);
  }
{
  await settingsSwitch(PHONE, "simple", true);
  await evalJs(`[...document.querySelectorAll('[role="switch"]')].find((x) => /Book paintings/.test(x.textContent || "")).click()`);
  await sleep(500);
  const r = await evalJs<{ saved: unknown; sw: string | null }>(`({ saved: JSON.parse(localStorage.getItem("gs:settings:v1")).bookMood, sw: [...document.querySelectorAll('[role="switch"]')].find((x) => /Book paintings/.test(x.textContent || "")).getAttribute("aria-checked") })`);
  check("tap: off saved (bookMood false)", [r.saved, r.sw], [false, "false"]);
  // the next page load: the pre-paint script reads it, so a chapter opens plain
  const d = await deepLink(PHONE, true, { bookMood: false });
  check("saved off + preview flag: the chapter opens plain, verse 16 still centred", [d.mood, d.head, Math.abs(d.off) <= 60], [null, 0, true]);
}

ws.close();
edge.kill();
server.close();
console.log(failed ? `\n${failed} FAILED` : "\nall passed");
process.exit(failed ? 1 : 0);
