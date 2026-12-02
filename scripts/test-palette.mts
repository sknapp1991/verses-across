/**
 * Checks for the colour palettes (Skylar, Dec 1): the pure logic in src/lib/palette.ts and the pre-paint script.
 * Run: npx tsx scripts/test-palette.mts
 *
 *  - the default rule: a first visit starts on Warm, settings saved before palettes start on Classic, a saved
 *    palette always wins (and a broken value falls back to Classic, never to Warm)
 *  - the pre-paint script's copy of the rule (startPaletteJs) gives the same answers, and the whole pre-paint script
 *    (THEME_INIT_SCRIPT) sets html[data-palette] next to the dark class
 *  - the one-time "choose your colours" card: who (only readers from before palettes, once) and when (Home or a
 *    chapter's end, never elsewhere)
 *  - the tradition hues: every catalog tradition has a tag and a hue, and globals.css maps the same hues
 *  - Dec 2: five looks (Sepia and Night added; Night is always dark, in the pre-paint script and in themeIsDark), every
 *    look has its CSS blocks, Night has no pure white, Classic's blocks are byte-for-byte as they were, the generated
 *    tokens are up to date with scripts/build-palettes.mts, and the Accent (startAccent, its pre-paint copy,
 *    html[data-accent], one CSS block per accent and mode)
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import {
  ACCENT_SWATCH,
  coloursNewsDue,
  coloursNewsShows,
  isUiAccent,
  PALETTE_PREVIEW,
  paletteForcesDark,
  startAccent,
  startAccentJs,
  startPalette,
  startPaletteJs,
  TRADITIONS,
  UI_ACCENTS,
  UI_PALETTES,
} from "../src/lib/palette";
import { pageColor } from "../src/lib/theme-color";
import { THEME_INIT_SCRIPT } from "../src/lib/theme-script";
import { upToDate as palettesUpToDate } from "./build-palettes.mjs";

let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }
}

/* ---------- the default rule ---------- */
check("first visit: warm", startPalette(null), "warm");
check("saved before palettes (empty): classic", startPalette({}), "classic");
check("saved before palettes (a theme): classic", startPalette({ theme: "dark" } as object), "classic");
for (const p of UI_PALETTES) check(`saved ${p} wins`, startPalette({ uiPalette: p }), p);
check("saved junk: classic", startPalette({ uiPalette: "neon" }), "classic");
check("saved null: classic", startPalette({ uiPalette: null }), "classic");

/* ---------- the pre-paint copy agrees ---------- */
const js = (raw: string | null) => new Function("r", "s", `return ${startPaletteJs("r", "s")};`)(raw, JSON.parse(raw || "{}")) as string;
const raws: (string | null)[] = [null, "{}", '{"theme":"dark"}', '{"uiPalette":"warm"}', '{"uiPalette":"calm"}', '{"uiPalette":"classic"}', '{"uiPalette":"sepia"}', '{"uiPalette":"night"}', '{"uiPalette":"neon"}', '{"uiPalette":3}', '{"uiPalette":"indexOf"}', '{"uiMode":"simple","tabs":[]}'];
for (const raw of raws) check(`pre-paint agrees: ${raw}`, js(raw), startPalette(raw ? JSON.parse(raw) : null));

/* ---------- the whole pre-paint script ---------- */
function runPrePaint(saved: string | null, osDark = false) {
  const attrs: Record<string, string> = {};
  const classes = new Set<string>();
  const store: Record<string, string> = saved == null ? {} : { "gs:settings:v1": saved };
  const documentElement = {
    classList: { toggle: (c: string, on: boolean) => (on ? classes.add(c) : classes.delete(c)) },
    setAttribute: (k: string, v: string) => (attrs[k] = v),
    style: { setProperty: () => {} },
  };
  const metas: { name: string; content: string; attrs: Record<string, string> }[] = [];
  const head = { prepend: (m: (typeof metas)[number]) => metas.unshift(m) };
  const createElement = () => ({ name: "", content: "", attrs: {} as Record<string, string>, setAttribute(k: string, v: string) { this.attrs[k] = v; } });
  const env = {
    location: { hostname: "versesacross.com", pathname: "/", search: "", hash: "", replace: () => {} },
    localStorage: { getItem: (k: string) => store[k] ?? null },
    matchMedia: (q: string) => ({ matches: q.includes("dark") ? osDark : false }),
    screen: { width: 1440, height: 900 },
    document: { documentElement, head, createElement },
  };
  new Function(...Object.keys(env), THEME_INIT_SCRIPT)(...Object.values(env));
  const live = metas.find((m) => m.name === "theme-color" && "data-live" in m.attrs);
  lastThemeColor = live ? live.content : null;
  return { palette: attrs["data-palette"] ?? null, dark: classes.has("dark"), ...(attrs["data-accent"] ? { accent: attrs["data-accent"] } : {}) };
}
let lastThemeColor: string | null = null;
check("pre-paint: first visit", runPrePaint(null), { palette: "warm", dark: false });
check("pre-paint: first visit, OS dark", runPrePaint(null, true), { palette: "warm", dark: true });
check("pre-paint: existing reader", runPrePaint('{"theme":"light","fontSize":20}'), { palette: "classic", dark: false });
check("pre-paint: existing reader, dark", runPrePaint('{"theme":"dark"}'), { palette: "classic", dark: true });
check("pre-paint: saved calm, system theme, OS dark", runPrePaint('{"uiPalette":"calm"}', true), { palette: "calm", dark: true });
check("pre-paint: saved warm, light", runPrePaint('{"uiPalette":"warm","theme":"light"}', true), { palette: "warm", dark: false });
// broken storage: no attribute at all, which the CSS shows as Classic (settings.ts read() falls back to Classic too)
check("pre-paint: broken settings", runPrePaint("{not json"), { palette: null, dark: false });
check("pre-paint string sets data-palette", /setAttribute\("data-palette",/.test(THEME_INIT_SCRIPT), true);
check("pre-paint string: palette right after the dark class", THEME_INIT_SCRIPT.indexOf('toggle("dark",d)') < THEME_INIT_SCRIPT.indexOf("data-palette"), true);

/* ---------- five looks (Dec 2) ---------- */
check("five looks, in order", UI_PALETTES, ["warm", "calm", "classic", "sepia", "night"]);
for (const p of UI_PALETTES) check(`${p} has a preview`, PALETTE_PREVIEW[p].light.length === 4 && PALETTE_PREVIEW[p].dark.length === 4, true);
check("only Night forces dark", UI_PALETTES.filter(paletteForcesDark), ["night"]);
check("pre-paint: saved sepia, light", runPrePaint('{"uiPalette":"sepia","theme":"light"}', true), { palette: "sepia", dark: false });
check("pre-paint: saved sepia, dark", runPrePaint('{"uiPalette":"sepia","theme":"dark"}'), { palette: "sepia", dark: true });
check("pre-paint: Night ignores light", runPrePaint('{"uiPalette":"night","theme":"light"}'), { palette: "night", dark: true });
check("pre-paint: Night ignores system light", runPrePaint('{"uiPalette":"night"}', false), { palette: "night", dark: true });
/* the browser bar's colour (theme-color.ts) follows the look and its dark state, before the first paint too */
for (const [raw, osDark, p, d] of [
  [null, false, "warm", false],
  [null, true, "warm", true],
  ['{"uiPalette":"sepia","theme":"dark"}', false, "sepia", true],
  ['{"uiPalette":"sepia","theme":"light"}', true, "sepia", false],
  ['{"uiPalette":"night","theme":"light"}', false, "night", true],
  ['{"theme":"dark"}', false, "classic", true],
] as const) {
  runPrePaint(raw, osDark);
  check(`pre-paint theme-color: ${raw}, OS dark ${osDark}`, lastThemeColor, pageColor(p, d));
}
check("theme-color: Night's bar is black", pageColor("night", true), "#000000");
check("theme-color: Classic as the static tags", [pageColor("classic", false), pageColor("classic", true)], ["#fbfaf7", "#15130f"]);
// themeIsDark (settings.ts) is a client module; its rule is checked by reading the source line
const settingsSrc = readFileSync(new URL("../src/lib/settings.ts", import.meta.url), "utf8");
check("themeIsDark forces dark for Night", /themeIsDark = \(theme: Theme, osDark: boolean, palette\?: UiPalette\) =>\s*paletteForcesDark\(palette\) \|\|/.test(settingsSrc), true);

/* ---------- accents (Dec 2) ---------- */
check("Auto then six accents", UI_ACCENTS, ["auto", "teal", "indigo", "wine", "forest", "amber", "slate"]);
check("nothing saved: Auto", startAccent(null), "auto");
check("saved without an accent: Auto", startAccent({}), "auto");
for (const a of UI_ACCENTS) check(`saved ${a} wins`, startAccent({ uiAccent: a }), a);
check("saved junk accent: Auto", startAccent({ uiAccent: "neon" }), "auto");
check("isUiAccent rejects a number", isUiAccent(3), false);
const accJs = (raw: string | null) => new Function("s", `return ${startAccentJs("s")};`)(JSON.parse(raw || "{}")) as string;
for (const raw of [null, "{}", '{"uiAccent":"auto"}', '{"uiAccent":"teal"}', '{"uiAccent":"slate"}', '{"uiAccent":"neon"}', '{"uiAccent":7}', '{"uiAccent":"indexOf"}']) {
  const want = startAccent(raw ? JSON.parse(raw) : null);
  check(`accent pre-paint agrees: ${raw}`, accJs(raw), want === "auto" ? "" : want);
}
check("pre-paint: accent set", runPrePaint('{"uiPalette":"calm","uiAccent":"wine"}'), { palette: "calm", dark: false, accent: "wine" });
check("pre-paint: Auto sets no accent", runPrePaint('{"uiPalette":"calm","uiAccent":"auto"}'), { palette: "calm", dark: false });
check("pre-paint: junk accent sets none", runPrePaint('{"uiPalette":"warm","uiAccent":"neon"}'), { palette: "warm", dark: false });
check("pre-paint: accent with Classic", runPrePaint('{"theme":"dark","uiAccent":"forest"}'), { palette: "classic", dark: true, accent: "forest" });
check("pre-paint: first visit, no accent", runPrePaint(null), { palette: "warm", dark: false });
check("pre-paint string sets data-accent", /setAttribute\("data-accent",/.test(THEME_INIT_SCRIPT), true);
for (const a of UI_ACCENTS.filter((x) => x !== "auto")) check(`accent ${a} has swatch colours`, /^#[0-9a-f]{6}$/.test(ACCENT_SWATCH[a as Exclude<typeof a, "auto">].light) && /^#[0-9a-f]{6}$/.test(ACCENT_SWATCH[a as Exclude<typeof a, "auto">].dark), true);

/* ---------- the "choose your colours" card ---------- */
check("card: first visit never", coloursNewsDue(null), false);
check("card: saved before palettes", coloursNewsDue({}), true);
check("card: saved before palettes (a theme)", coloursNewsDue({ theme: "dark" } as object), true);
// the first save after this release keeps both fields (settings.ts read() fills them): still due, still Classic
const firstSave = { theme: "dark", uiPalette: startPalette({}), coloursNewsSeen: !coloursNewsDue({}) };
check("card: after a save, still classic", startPalette(firstSave), "classic");
check("card: after a save, still due", coloursNewsDue(firstSave), true);
check("card: seen (closed or a colour picked)", coloursNewsDue({ ...firstSave, coloursNewsSeen: true }), false);
check("card: a new reader's first save: never", coloursNewsDue({ uiPalette: "warm", coloursNewsSeen: true }), false);
check("card: a palette saved without the flag: not due", coloursNewsDue({ uiPalette: "calm" }), false);
check("card: shows on Home", coloursNewsShows(true, "home"), true);
check("card: shows at a chapter's end", coloursNewsShows(true, "chapter-end"), true);
check("card: never elsewhere (mid-chapter)", coloursNewsShows(true, "elsewhere"), false);
check("card: not due, not on Home", coloursNewsShows(false, "home"), false);
check("card: not due, not at a chapter's end", coloursNewsShows(false, "chapter-end"), false);

/* ---------- the tradition hues ---------- */
const catalog = JSON.parse(readFileSync(new URL("../data/catalog.json", import.meta.url), "utf8")) as { religions: { id: string }[] };
for (const r of catalog.religions) check(`tradition ${r.id} has a tag and hue`, !!TRADITIONS[r.id], true);
const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const cssMap: Record<string, string> = {};
for (const m of css.matchAll(/\[data-trad="([^"]+)"\]\s*\{\s*--tc:\s*var\(--t-([a-z]+)\)/g)) cssMap[m[1]] = m[2];
check("globals.css maps the same hues", cssMap, Object.fromEntries(Object.entries(TRADITIONS).map(([id, t]) => [id, t.hue])));
const tags = Object.values(TRADITIONS).map((t) => t.tag);

/* ---------- the CSS blocks (Dec 2) ---------- */
const has = (sel: string) => css.includes(`\n${sel} {`);
for (const p of ["warm", "calm", "sepia"]) check(`${p}: light and dark blocks`, has(`html[data-palette="${p}"]`) && has(`html[data-palette="${p}"].dark`), true);
check("night: one block (always dark)", has('html[data-palette="night"]') && !has('html[data-palette="night"].dark'), true);
for (const a of UI_ACCENTS.filter((x) => x !== "auto")) check(`accent ${a}: light and dark blocks`, has(`html[data-accent="${a}"][data-palette]`) && has(`html[data-accent="${a}"][data-palette].dark`), true);
const nightBlock = css.slice(css.indexOf('\nhtml[data-palette="night"] {'), css.indexOf("}", css.indexOf('\nhtml[data-palette="night"] {')));
check("night: true black page", /--paper: #000000;/.test(nightBlock), true);
check("night: softened text", /--ink: #d8d4cc;/.test(nightBlock), true);
check("night: no pure white", /#fff(fff)?\b/i.test(nightBlock), false);
check("night: dark colour scheme", /color-scheme: dark;/.test(nightBlock), true);
for (const p of ["sepia", "night"]) check(`${p} shows tradition tags`, css.includes(`html[data-palette="${p}"] .trad-tag`), true);
// Classic is exactly as it was (Dec 1): its two blocks, byte for byte
const classicBlocks = (s: string) => s.replace(/\r\n/g, "\n").match(/\n:root \{[^}]*\}\n\n\.dark \{[^}]*\}/)?.[0] ?? "missing";
const before = execFileSync("git", ["show", "e62f01f65:src/app/globals.css"], { encoding: "utf8", cwd: new URL("..", import.meta.url) });
check("Classic unchanged since it shipped", classicBlocks(css) === classicBlocks(before), true);
// the generated tokens match their source
check("build-palettes.mts output is up to date", palettesUpToDate(), true);
check("tags are two letters and unique", tags.every((t) => /^[A-Z][a-z]$/.test(t)) && new Set(tags).size === tags.length, true);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
