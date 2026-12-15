/**
 * Contrast check over the final colour tokens in src/app/globals.css, for every look x mode x accent, as the browser
 * cascades them:
 *  - looks: Classic (= :root / .dark), Warm, Calm, Sepia, Olive Umber, Seashell (light and dark) and Night (always dark: one set);
 *  - accents: Auto (the look's own) and the six html[data-accent] choices, each laid over every look and mode.
 * Run: npx tsx scripts/check-contrast.mts   (add --verbose to list every set)
 *
 * Text pairs need WCAG AA (4.5:1); UI parts (the accent as a button or dot, the "today" ring, the "heard" bar) need 3:1.
 * Classic is the look from before palettes and is kept as it was on purpose: its own shortfalls (its --faint) are
 * reported but never fail the run. Anything else short (any other look, or any accent pair, Classic's included) fails.
 * The tokens are built by scripts/build-palettes.mts; this file checks them independently (its own WCAG maths).
 */
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const verbose = process.argv.includes("--verbose");

/** The custom properties of the block whose selector list starts with `selector`. */
function block(selector: string): Record<string, string> {
  const at = css.indexOf(`\n${selector}`);
  if (at < 0) throw new Error(`no block ${selector}`);
  const open = css.indexOf("{", at);
  const body = css.slice(open + 1, css.indexOf("}", open));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\b/g)) out[m[1]] = m[2].toLowerCase();
  return out;
}
const root = block(":root {");
const dark = block(".dark {");
const looks: Record<string, Record<string, string>> = {
  "classic light": root,
  "classic dark": { ...root, ...dark },
  "warm light": { ...root, ...block('html[data-palette="warm"] {') },
  "warm dark": { ...root, ...dark, ...block('html[data-palette="warm"] {'), ...block('html[data-palette="warm"].dark {') },
  "calm light": { ...root, ...block('html[data-palette="calm"] {') },
  "calm dark": { ...root, ...dark, ...block('html[data-palette="calm"] {'), ...block('html[data-palette="calm"].dark {') },
  "sepia light": { ...root, ...block('html[data-palette="sepia"] {') },
  "sepia dark": { ...root, ...dark, ...block('html[data-palette="sepia"] {'), ...block('html[data-palette="sepia"].dark {') },
  "olive light": { ...root, ...block('html[data-palette="olive"] {') },
  "olive dark": { ...root, ...dark, ...block('html[data-palette="olive"] {'), ...block('html[data-palette="olive"].dark {') },
  "seashell light": { ...root, ...block('html[data-palette="seashell"] {') },
  "seashell dark": { ...root, ...dark, ...block('html[data-palette="seashell"] {'), ...block('html[data-palette="seashell"].dark {') },
  // Night forces the dark class: :root, .dark, then its one block
  "night dark": { ...root, ...dark, ...block('html[data-palette="night"] {') },
};
const ACCENTS = ["auto", "teal", "indigo", "wine", "forest", "amber", "slate"];
const ACCENT_TOKENS = new Set(["accent", "accent-ink", "accent-soft", "accent-text"]);

const lum = (h: string) =>
  [0, 2, 4]
    .map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a: string, b: string) => {
  const x = lum(a),
    y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const HUES = ["wine", "blue", "green", "orange", "violet", "magenta", "ochre", "sky", "olive", "slate"];
type Pair = [label: string, fg: string, bg: string, min: number];
function pairsFor(classic: boolean): Pair[] {
  const pairs: Pair[] = [];
  for (const s of ["paper", "panel", "raised"]) {
    pairs.push([`ink/${s}`, "ink", s, 4.5], [`muted/${s}`, "muted", s, 4.5], [`faint/${s}`, "faint", s, 4.5], [`accent-text/${s}`, "accent-text", s, 4.5]);
    pairs.push([`accent (UI)/${s}`, "accent", s, 3], [`glow (UI)/${s}`, "glow", s, 3]);
    // (the site uses the accent itself as small link text in many places: every look but Classic keeps that AA)
    if (!classic) pairs.push([`accent as text/${s}`, "accent", s, 4.5]);
  }
  pairs.push(["accent-ink/accent (button)", "accent-ink", "accent", 4.5], ["accent-text/accent-soft", "accent-text", "accent-soft", 4.5], ["ink/accent-soft", "ink", "accent-soft", 4.5], ["ink/glow-soft", "ink", "glow-soft", 4.5]);
  // a chosen pill: text-accent on bg-accent-soft (controls.tsx Choices)
  if (!classic) pairs.push(["accent/accent-soft (chosen pill)", "accent", "accent-soft", 4.5]);
  // the traditions row above the book tabs (tabs.tsx): text-trad on its tint and the panel, text-paper on bg-trad
  pairs.push(["trad/trad-soft", "trad", "trad-soft", 4.5], ["trad/panel", "trad", "panel", 4.5], ["paper/trad (chosen)", "paper", "trad", 4.5], ["heard (UI)/panel", "heard", "panel", 3]);
  if (!classic)
    for (const h of HUES) {
      for (const s of ["paper", "panel", "raised"]) pairs.push([`t-${h}/${s}`, `t-${h}`, s, 4.5]);
      pairs.push([`t-${h}/its tint`, `t-${h}`, `t-${h}-soft`, 4.5], [`t-${h}-on/t-${h} (badge)`, `t-${h}-on`, `t-${h}`, 4.5], [`ink/t-${h}-soft (tile)`, "ink", `t-${h}-soft`, 4.5]);
    }
  return pairs;
}

let bad = 0;
let total = 0;
let sets = 0;
let lowestAll = Infinity;
const summary: string[] = [];
for (const [name, base] of Object.entries(looks)) {
  const classic = name.startsWith("classic");
  const isDark = name.endsWith("dark");
  const row: string[] = [];
  for (const acc of ACCENTS) {
    // (a dark look may carry its own tint for an accent, html[data-accent][data-palette="<look>"].dark, after the shared one)
    const own = isDark ? `html[data-accent="${acc}"][data-palette="${name.split(" ")[0]}"].dark {` : "";
    const t = acc === "auto" ? base : { ...base, ...block(`html[data-accent="${acc}"][data-palette]${isDark ? ".dark" : ""} {`), ...(own && css.includes(`\n${own}`) ? block(own) : {}) };
    // an accent laid over Classic must pass its own pairs, the accent-as-text ones included
    const pairs = pairsFor(classic).concat(classic && acc !== "auto" ? [["paper", "panel", "raised"].map((s): Pair => [`accent as text/${s}`, "accent", s, 4.5]), [["accent/accent-soft (chosen pill)", "accent", "accent-soft", 4.5] as Pair]].flat() : []);
    const fails: string[] = [];
    let known = 0;
    let lowest = Infinity;
    for (const [label, f, b, min] of pairs) {
      if (!t[f] || !t[b]) {
        fails.push(`${label}: missing token`);
        continue;
      }
      const r = ratio(t[f], t[b]);
      lowest = Math.min(lowest, r / min);
      if (r < min) {
        // Classic's own (non-accent) shortfalls are kept as they were on purpose
        if (classic && !ACCENT_TOKENS.has(f) && !ACCENT_TOKENS.has(b)) known++;
        fails.push(`${label} ${r.toFixed(2)} < ${min}`);
      }
    }
    if (!classic) lowestAll = Math.min(lowestAll, lowest);
    total += pairs.length;
    sets++;
    bad += fails.length - known;
    const note = fails.length ? `${fails.length} short${known === fails.length ? " (Classic's own, kept as it was)" : ""}: ${fails.join("; ")}` : "ALL PASS";
    if (verbose || fails.length - known > 0 || (acc === "auto" && fails.length)) console.log(`${name.padEnd(12)} + ${acc.padEnd(6)} ${pairs.length} pairs: ${note} (tightest ${lowest.toFixed(2)}x)`);
    row.push(`${acc} ${fails.length - known ? "FAIL" : "ok"} ${lowest.toFixed(2)}x`);
  }
  summary.push(`${name.padEnd(12)} ${row.join(" | ")}`);
}
console.log("\nlook x mode   accents (tightest margin over the minimum)");
for (const s of summary) console.log(s);
console.log(`\n${sets} sets, ${total} pairs; tightest margin outside Classic's own tokens: ${lowestAll.toFixed(2)}x the minimum`);
if (bad) {
  console.log(`${bad} failing pairs`);
  process.exit(1);
}
console.log("no failing pairs (Classic's own --faint shortfall is reported above and kept on purpose)");
