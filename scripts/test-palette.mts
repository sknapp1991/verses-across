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
 *  - Dec 15: Olive Umber and Seashell added (seven presets; the Settings row is MAIN_PALETTES, six, with no Classic)
 *  - Dec 2: five looks (Sepia and Night added; Night is always dark, in the pre-paint script and in themeIsDark), every
 *    look has its CSS blocks, Night has no pure white, Classic's blocks are byte-for-byte as they were, the generated
 *    tokens are up to date with scripts/build-palettes.mts, and the Accent (startAccent, its pre-paint copy,
 *    html[data-accent], one CSS block per accent and mode)
 *  - Dec 2, Custom (custom-palette.ts): the derivation (every token, strict hex, readable presets), hex validation,
 *    "Fix contrast" converging, the shared OKLCH maths (oklch.ts) round-tripping, and the pre-paint script copying the
 *    saved tokens onto <html> (no Accent over Custom, Classic when the tokens are missing)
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
  PRESET_PALETTES,
  startAccent,
  startAccentJs,
  startPalette,
  MAIN_PALETTES,
  startPaletteJs,
  TRADITIONS,
  UI_ACCENTS,
  UI_PALETTES,
} from "../src/lib/palette";
import { pageColor } from "../src/lib/theme-color";
import { THEME_INIT_SCRIPT } from "../src/lib/theme-script";
import { upToDate as palettesUpToDate } from "./build-palettes.mjs";
import {
  CHECKS,
  checkSet,
  checkTokens,
  cleanCustomPalette,
  cleanCustomTokens,
  deriveAll,
  deriveTokens,
  fixContrast,
  isDarkPage,
  isHex,
  PAGE_EXTRAS,
  parseHexInput,
  PICK_KEYS,
  presetPalette,
  START_FROM,
  startFromPalette,
  TOKEN_KEYS,
  type CustomSet,
} from "../src/lib/custom-palette";
import { hex, hexToOklch } from "../src/lib/oklch";

function contrastOf(a: string, b: string) {
  const lum = (h: string) =>
    [1, 3, 5]
      .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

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
for (const p of PRESET_PALETTES) check(`saved ${p} wins`, startPalette({ uiPalette: p }), p);
const okPicks = { light: { paper: "#ffffff", ink: "#111111", accent: "#0055aa", panel: "#f0f0f0", glow: "#aa7700" }, dark: { paper: "#000000", ink: "#eeeeee", accent: "#66aaff", panel: "#111111", glow: "#ffbb33" } };
check("saved custom with tokens and picks wins", startPalette({ uiPalette: "custom", customTokens: { light: {}, dark: {} }, customPalette: okPicks }), "custom");
check("saved custom with tokens but no picks: classic", startPalette({ uiPalette: "custom", customTokens: { light: {}, dark: {} } }), "classic");
check("saved custom with a bad pick: classic", startPalette({ uiPalette: "custom", customTokens: { light: {}, dark: {} }, customPalette: { ...okPicks, dark: { ...okPicks.dark, ink: "#EEEEEE" } } }), "classic");
check("saved custom without tokens: classic", startPalette({ uiPalette: "custom", customPalette: okPicks }), "classic");
check("saved custom with half the tokens: classic", startPalette({ uiPalette: "custom", customTokens: { light: {} }, customPalette: okPicks }), "classic");
check("saved junk: classic", startPalette({ uiPalette: "neon" }), "classic");
check("saved null: classic", startPalette({ uiPalette: null }), "classic");

/* ---------- the pre-paint copy agrees ---------- */
const js = (raw: string | null) => new Function("r", "s", `return ${startPaletteJs("r", "s")};`)(raw, JSON.parse(raw || "{}")) as string;
const okPicksJson = JSON.stringify(okPicks);
const raws: (string | null)[] = [null, "{}", '{"uiPalette":"custom"}', '{"uiPalette":"custom","customTokens":{"light":{},"dark":{}}}', `{"uiPalette":"custom","customTokens":{"light":{},"dark":{}},"customPalette":${okPicksJson}}`, `{"uiPalette":"custom","customTokens":{"light":{},"dark":{}},"customPalette":{"light":${JSON.stringify(okPicks.light)},"dark":{"paper":"#000"}}}`, `{"uiPalette":"custom","customTokens":{"light":{},"dark":{}},"customPalette":{"light":${JSON.stringify(okPicks.light)},"dark":"x"}}`, `{"uiPalette":"custom","customTokens":{"light":{},"dark":{}},"customPalette":{"light":${JSON.stringify(okPicks.light)},"dark":{"paper":1,"ink":"#000000","accent":"#000000","panel":"#000000","glow":"#000000"}}}`, '{"uiPalette":"custom","customTokens":{"light":"x","dark":{}}}', '{"uiPalette":"custom","customTokens":null}', '{"theme":"dark"}', '{"uiPalette":"warm"}', '{"uiPalette":"calm"}', '{"uiPalette":"classic"}', '{"uiPalette":"sepia"}', '{"uiPalette":"night"}', '{"uiPalette":"olive"}', '{"uiPalette":"seashell"}', '{"uiPalette":"neon"}', '{"uiPalette":3}', '{"uiPalette":"indexOf"}', '{"uiMode":"simple","tabs":[]}'];
for (const raw of raws) check(`pre-paint agrees: ${raw}`, js(raw), startPalette(raw ? JSON.parse(raw) : null));

/* ---------- the whole pre-paint script ---------- */
function runPrePaint(saved: string | null, osDark = false) {
  const attrs: Record<string, string> = {};
  const classes = new Set<string>();
  const store: Record<string, string> = saved == null ? {} : { "gs:settings:v1": saved };
  lastStyle = {};
  const style = { setProperty: (k: string, v: string) => (lastStyle[k] = v), colorScheme: "" };
  const documentElement = {
    classList: { toggle: (c: string, on: boolean) => (on ? classes.add(c) : classes.delete(c)) },
    setAttribute: (k: string, v: string) => (attrs[k] = v),
    style,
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
  if (style.colorScheme) lastStyle["color-scheme"] = style.colorScheme;
  const live = metas.find((m) => m.name === "theme-color" && "data-live" in m.attrs);
  lastThemeColor = live ? live.content : null;
  return { palette: attrs["data-palette"] ?? null, dark: classes.has("dark"), ...(attrs["data-accent"] ? { accent: attrs["data-accent"] } : {}) };
}
let lastThemeColor: string | null = null;
let lastStyle: Record<string, string> = {};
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
check("seven preset looks, in order", PRESET_PALETTES, ["warm", "calm", "classic", "sepia", "night", "olive", "seashell"]);
check("then Custom", UI_PALETTES, ["warm", "calm", "classic", "sepia", "night", "olive", "seashell", "custom"]);
check("the Settings row: six looks, no Classic", MAIN_PALETTES, ["warm", "calm", "sepia", "night", "olive", "seashell"]);
check("olive and seashell are saved as themselves", [startPalette({ uiPalette: "olive" }), startPalette({ uiPalette: "seashell" })], ["olive", "seashell"]);
check("a saved Classic stays Classic", startPalette({ uiPalette: "classic" }), "classic");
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
for (const p of ["warm", "calm", "sepia", "olive", "seashell"]) check(`${p}: light and dark blocks`, has(`html[data-palette="${p}"]`) && has(`html[data-palette="${p}"].dark`), true);
check("night: one block (always dark)", has('html[data-palette="night"]') && !has('html[data-palette="night"].dark'), true);
for (const a of UI_ACCENTS.filter((x) => x !== "auto")) check(`accent ${a}: light and dark blocks`, has(`html[data-accent="${a}"][data-palette]`) && has(`html[data-accent="${a}"][data-palette].dark`), true);
const nightBlock = css.slice(css.indexOf('\nhtml[data-palette="night"] {'), css.indexOf("}", css.indexOf('\nhtml[data-palette="night"] {')));
check("night: true black page", /--paper: #000000;/.test(nightBlock), true);
check("night: softened text", /--ink: #d8d4cc;/.test(nightBlock), true);
check("night: no pure white", /#fff(fff)?\b/i.test(nightBlock), false);
check("night: dark colour scheme", /color-scheme: dark;/.test(nightBlock), true);
for (const p of ["sepia", "night", "olive", "seashell"]) check(`${p} shows tradition tags`, css.includes(`html[data-palette="${p}"] .trad-tag`), true);
// Classic is exactly as it was (Dec 1): its two blocks, byte for byte, but for --faint, moved to AA by the a11y pass
// (Dec 23; scripts/test-a11y-basics.mts checks its contrast)
const classicBlocks = (s: string) =>
  (s.replace(/\r\n/g, "\n").match(/\n:root \{[^}]*\}\n\n\.dark \{[^}]*\}/)?.[0] ?? "missing").replace(/\n  --faint: #[0-9a-f]{6};/g, "");
const before = execFileSync("git", ["show", "e62f01f65:src/app/globals.css"], { encoding: "utf8", cwd: new URL("..", import.meta.url) });
check("Classic unchanged since it shipped (but --faint)", classicBlocks(css) === classicBlocks(before), true);
// the generated tokens match their source
check("build-palettes.mts output is up to date", palettesUpToDate(), true);
check("tags are two letters and unique", tags.every((t) => /^[A-Z][a-z]$/.test(t)) && new Set(tags).size === tags.length, true);

/* ---------- Custom (Dec 2) ---------- */
// the shared OKLCH maths round-trips every preset colour and some edge colours
const roundTrip = ["#000000", "#ffffff", "#7f7f7f", "#ff0000", "#00ff00", "#0000ff", "#123456", ...START_FROM.flatMap(({ id }) => [...Object.values(startFromPalette(id).light), ...Object.values(startFromPalette(id).dark)])];
check("oklch round-trips", roundTrip.filter((x) => hex(hexToOklch(x)) !== x), []);

// hex validation
check("isHex: #rrggbb", [isHex("#a1b2c3"), isHex("#000000")], [true, true]);
check("isHex: strict", ["#A1B2C3", "#abc", "a1b2c3", "#a1b2c3 ", "#a1b2cg", "", null, 0xffffff, "#a1b2c3d4", "red", "url(x)"].map(isHex), Array(11).fill(false));
check("parseHexInput: forgiving typing", ["#ABC", "abc", "aabbcc", " #AABBCC ", "#12345", "xyz", "#1234567", ""].map(parseHexInput), ["#aabbcc", "#aabbcc", "#aabbcc", "#aabbcc", null, null, null, null]);
const good = presetPalette("warm");
check("cleanCustomPalette keeps a good one", cleanCustomPalette(good), good);
check("cleanCustomPalette drops extra keys", cleanCustomPalette({ light: { ...good.light, evil: "x" }, dark: good.dark }), good);
for (const [name, bad] of [
  ["null", null],
  ["a string", "warm"],
  ["no dark", { light: good.light }],
  ["a missing pick", { light: { ...good.light, glow: undefined }, dark: good.dark }],
  ["an upper-case hex", { light: { ...good.light, ink: "#FFFFFF" }, dark: good.dark }],
  ["a short hex", { light: good.light, dark: { ...good.dark, paper: "#000" } }],
  ["a CSS injection", { light: { ...good.light, accent: "#000000;background:url(x)" }, dark: good.dark }],
] as const)
  check(`cleanCustomPalette rejects ${name}`, cleanCustomPalette(bad), null);
const all = deriveAll(good);
check("cleanCustomTokens keeps derived tokens", cleanCustomTokens(all), all);
check("cleanCustomTokens rejects a missing token", cleanCustomTokens({ light: { ...all.light, "t-wine": undefined }, dark: all.dark }), null);
check("cleanCustomTokens rejects a bad value", cleanCustomTokens({ light: all.light, dark: { ...all.dark, ink: "red" } }), null);

// the derivation: every token, strict hex, the picks kept as picked; every preset's colours read (Classic's light
// accent as link text is its known shortfall, check-contrast.mts)
for (const { id } of START_FROM)
  for (const m of ["light", "dark"] as const) {
    const set = startFromPalette(id)[m];
    const t = deriveTokens(set);
    check(`derive ${id} ${m}: every token`, TOKEN_KEYS.filter((k) => !isHex(t[k])), []);
    check(`derive ${id} ${m}: picks kept`, PICK_KEYS.map((k) => t[k]), PICK_KEYS.map((k) => set[k]));
    check(`derive ${id} ${m}: dark page detected`, isDarkPage(set.paper), m === "dark" || id === "night");
    const fails = checkTokens(t).filter((r) => !r.pass).map((r) => r.id);
    check(`derive ${id} ${m}: readable`, fails, id === "classic" && m === "light" ? ["links"] : []);
  }
check("derive: deterministic", deriveTokens(good.light), deriveTokens({ ...good.light }));
const wt = deriveTokens(good.light);
check("derive: grey text sits between the text and faint", contrastOf(wt.ink, wt.paper) > contrastOf(wt.muted, wt.paper) && contrastOf(wt.muted, wt.paper) > contrastOf(wt.faint, wt.paper), true);
check("derive: a dark background gets light grey text", isDarkPage(deriveTokens({ paper: "#101820", ink: "#e8e8e8", accent: "#66aaff", panel: "#18222c", glow: "#ffaa33" }).faint), false);
check("CHECKS name the key pairs", CHECKS.map((c) => c.label), ["Text", "Text on Cards", "Grey text", "Faint text", "Links", "Accent text", "Button labels", "Highlights", "Highlighted text"]);
check("check: hard to read is caught", checkSet({ ...good.light, panel: "#333333" }).filter((r) => !r.pass).map((r) => r.label).includes("Text on Cards"), true);

// "Fix contrast" converges: nasty sets and seeded random ones all end readable; a fixed pick keeps its hue
const nasty: CustomSet[] = [
  { ...good.light, ink: "#cccccc" },
  { ...good.light, panel: "#333333" },
  { ...good.light, accent: "#ffff00" },
  { paper: "#808080", ink: "#7f7f7f", accent: "#808080", panel: "#828282", glow: "#808080" },
  { paper: "#000000", ink: "#111111", accent: "#000033", panel: "#000000", glow: "#111100" },
  { paper: "#ffffff", ink: "#ffffff", accent: "#ffffff", panel: "#ffffff", glow: "#ffffff" },
  { paper: "#ff0000", ink: "#00ff00", accent: "#0000ff", panel: "#ffff00", glow: "#00ffff" },
];
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rh = () => "#" + [0, 0, 0].map(() => Math.floor(rnd() * 256).toString(16).padStart(2, "0")).join("");
for (let i = 0; i < 60; i++) nasty.push({ paper: rh(), ink: rh(), accent: rh(), panel: rh(), glow: rh() });
const unfixed = nasty.filter((s) => checkSet(fixContrast(s)).some((r) => !r.pass));
check("fix contrast: every set ends readable", unfixed, []);
check("fix contrast: a readable set is left alone", fixContrast(good.light), good.light);
const hueDrift = nasty.flatMap((s) => {
  const f = fixContrast(s);
  return PICK_KEYS.filter((k) => f[k] !== s[k] && hexToOklch(s[k])[1] > 0.05 && hexToOklch(f[k])[1] > 0.05).filter((k) => {
    const d = Math.abs(hexToOklch(s[k])[2] - hexToOklch(f[k])[2]);
    return Math.min(d, 360 - d) > 12;
  });
});
check("fix contrast: hues kept", hueDrift, []);
check("fix contrast: Text on Cards moves the cards", (() => {
  const f = fixContrast({ ...good.light, panel: "#333333" });
  return [f.ink, f.paper, f.panel !== "#333333"];
})(), [good.light.ink, good.light.paper, true]);

// the pre-paint script: Custom copies the saved tokens for the mode onto <html>, sets no Accent, colours the bar
const savedCustom = (extra: object = {}) => JSON.stringify({ uiPalette: "custom", customPalette: good, customTokens: all, uiAccent: "wine", ...extra });
const extras = (d: boolean) => Object.fromEntries(Object.entries(PAGE_EXTRAS[d ? "dark" : "light"]).map(([k, v]) => [`--${k}`, v]));
const vars = (t: Record<string, string>) => ({ ...Object.fromEntries(TOKEN_KEYS.map((k) => [`--${k}`, t[k]])), ...extras(isDarkPage(t.paper)) });
check("pre-paint custom, light", runPrePaint(savedCustom({ theme: "light" })), { palette: "custom", dark: false });
check("pre-paint custom, light: tokens on <html>", lastStyle, { ...vars(all.light), "color-scheme": "light" });
check("pre-paint custom, light: browser bar", lastThemeColor, all.light.paper);
check("pre-paint custom, system dark", runPrePaint(savedCustom(), true), { palette: "custom", dark: true });
check("pre-paint custom, dark: tokens on <html>", lastStyle, { ...vars(all.dark), "color-scheme": "dark" });
check("pre-paint custom, dark: browser bar", lastThemeColor, all.dark.paper);
// the page's darkness follows the shown set's own Background: a dark "light" set (Start from Night) gets the dark rules
const nightPicks = presetPalette("night");
const nightAll = deriveAll(nightPicks);
check("pre-paint custom, a dark light set: dark class", runPrePaint(JSON.stringify({ uiPalette: "custom", customPalette: nightPicks, customTokens: nightAll, theme: "light" })), { palette: "custom", dark: true });
check("pre-paint custom, a dark light set: dark scheme and chat colours", [lastStyle["color-scheme"], lastStyle["--whisper"], lastStyle["--name-l"]], ["dark", PAGE_EXTRAS.dark.whisper, PAGE_EXTRAS.dark["name-l"]]);
const lightDark = { light: good.light, dark: good.light };
check("pre-paint custom, a light dark set: no dark class", runPrePaint(JSON.stringify({ uiPalette: "custom", customPalette: lightDark, customTokens: deriveAll(lightDark) }), true), { palette: "custom", dark: false });
// the pre-paint's darkness test agrees with isDarkPage, colour by colour
{
  let s2 = 11;
  const r2 = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
  const papers = ["#000000", "#ffffff", "#767676", "#777777", "#595959", "#5a5a5a", ...Array.from({ length: 300 }, () => "#" + [0, 0, 0].map(() => Math.floor(r2() * 256).toString(16).padStart(2, "0")).join(""))];
  const off = papers.filter((paper) => {
    const t = { ...all.light, paper };
    return runPrePaint(JSON.stringify({ uiPalette: "custom", customPalette: good, customTokens: { light: t, dark: t }, theme: "light" })).dark !== isDarkPage(paper);
  });
  check("pre-paint darkness agrees with isDarkPage", off, []);
}
check("pre-paint custom without tokens: classic, nothing inline", [runPrePaint('{"uiPalette":"custom","theme":"light"}'), lastStyle], [{ palette: "classic", dark: false }, {}]);
runPrePaint(savedCustom({ theme: "light", customTokens: { light: { ink: "red;x", "bad key!": "#000000", "evil-name": "#000000", whisper: "#000000", paper: "#ffffff" }, dark: {} } }));
check("pre-paint custom: only known token names and hex values", lastStyle, { "--paper": "#ffffff", ...extras(false), "color-scheme": "light" });
check("pre-paint: browser bar ignores a bad Custom background", [runPrePaint(savedCustom({ theme: "light", customTokens: { light: { ...all.light, paper: "red" }, dark: all.dark } })), lastThemeColor], [{ palette: "custom", dark: false }, pageColor("classic", false)]);
check("pageColor: a bad Custom background falls back", pageColor("custom", true, { light: { paper: "#ffffff" }, dark: { paper: "#000;x" } }), pageColor("classic", true));
check("pageColor: a good Custom background", pageColor("custom", true, { light: { paper: "#ffffff" }, dark: { paper: "#101010" } }), "#101010");
check("pre-paint: a preset sets nothing inline", [runPrePaint('{"uiPalette":"warm"}'), lastStyle], [{ palette: "warm", dark: false }, {}]);
check("pre-paint string: custom tokens inline", /setProperty\("--"\+k/.test(THEME_INIT_SCRIPT), true);
// globals.css shows the tradition dots and tiles with Custom too
check("custom shows tradition tags", css.includes('html[data-palette="custom"] .trad-tag'), true);
check("custom shows the Explore row", css.includes(':not([data-palette="custom"]) .trad-explore'), true);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
