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
 */
import { readFileSync } from "node:fs";
import { coloursNewsDue, coloursNewsShows, startPalette, startPaletteJs, TRADITIONS, UI_PALETTES } from "../src/lib/palette";
import { THEME_INIT_SCRIPT } from "../src/lib/theme-script";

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
const raws: (string | null)[] = [null, "{}", '{"theme":"dark"}', '{"uiPalette":"warm"}', '{"uiPalette":"calm"}', '{"uiPalette":"classic"}', '{"uiPalette":"neon"}', '{"uiPalette":3}', '{"uiMode":"simple","tabs":[]}'];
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
  const env = {
    location: { hostname: "versesacross.com", pathname: "/", search: "", hash: "", replace: () => {} },
    localStorage: { getItem: (k: string) => store[k] ?? null },
    matchMedia: (q: string) => ({ matches: q.includes("dark") ? osDark : false }),
    screen: { width: 1440, height: 900 },
    document: { documentElement },
  };
  new Function(...Object.keys(env), THEME_INIT_SCRIPT)(...Object.values(env));
  return { palette: attrs["data-palette"] ?? null, dark: classes.has("dark") };
}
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
check("tags are two letters and unique", tags.every((t) => /^[A-Z][a-z]$/.test(t)) && new Set(tags).size === tags.length, true);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
