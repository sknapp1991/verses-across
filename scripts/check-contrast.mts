/**
 * Contrast check over the final colour tokens in src/app/globals.css, for all six sets (Warm, Calm, Classic x light,
 * dark), as the browser cascades them (Classic = :root / .dark; Warm and Calm = those plus their own blocks).
 * Run: npx tsx scripts/check-contrast.mts
 *
 * Text pairs need WCAG AA (4.5:1); UI parts (the accent as a button or dot, the "today" ring) need 3:1.
 * Classic is the look from before palettes and is kept as it was on purpose: its results are reported but never fail
 * the run (its --faint is the known shortfall). Any Warm or Calm shortfall fails it.
 */
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");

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
const sets: Record<string, Record<string, string>> = {
  "classic light": root,
  "classic dark": { ...root, ...dark },
  "warm light": { ...root, ...block('html[data-palette="warm"] {') },
  "warm dark": { ...root, ...dark, ...block('html[data-palette="warm"] {'), ...block('html[data-palette="warm"].dark {') },
  "calm light": { ...root, ...block('html[data-palette="calm"] {') },
  "calm dark": { ...root, ...dark, ...block('html[data-palette="calm"] {'), ...block('html[data-palette="calm"].dark {') },
};

const lum = (h: string) =>
  [0, 2, 4]
    .map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a: string, b: string) => {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const HUES = ["wine", "blue", "green", "orange", "violet", "magenta", "ochre", "sky", "olive", "slate"];
let bad = 0;
for (const [name, t] of Object.entries(sets)) {
  const classic = name.startsWith("classic");
  const pairs: [string, string, string, number][] = []; // label, fg, bg, minimum
  for (const s of ["paper", "panel", "raised"]) {
    pairs.push([`ink/${s}`, "ink", s, 4.5], [`muted/${s}`, "muted", s, 4.5], [`faint/${s}`, "faint", s, 4.5], [`accent-text/${s}`, "accent-text", s, 4.5]);
    pairs.push([`accent (UI)/${s}`, "accent", s, 3], [`glow (UI)/${s}`, "glow", s, 3]);
  }
  pairs.push(["accent-ink/accent (button)", "accent-ink", "accent", 4.5], ["accent-text/accent-soft", "accent-text", "accent-soft", 4.5], ["ink/accent-soft", "ink", "accent-soft", 4.5], ["ink/glow-soft", "ink", "glow-soft", 4.5]);
  // the traditions row above the book tabs (tabs.tsx): text-trad on its tint and the panel, text-paper on bg-trad
  pairs.push(["trad/trad-soft", "trad", "trad-soft", 4.5], ["trad/panel", "trad", "panel", 4.5], ["paper/trad (chosen)", "paper", "trad", 4.5], ["heard (UI)/panel", "heard", "panel", 3]);
  // (the site already uses the accent itself as small link text in many places: Warm and Calm keep that AA too)
  if (!classic) for (const s of ["paper", "panel", "raised"]) pairs.push([`accent as text/${s}`, "accent", s, 4.5]);
  if (!classic)
    for (const h of HUES) {
      for (const s of ["paper", "panel", "raised"]) pairs.push([`t-${h}/${s}`, `t-${h}`, s, 4.5]);
      pairs.push([`t-${h}/its tint`, `t-${h}`, `t-${h}-soft`, 4.5], [`t-${h}-on/t-${h} (badge)`, `t-${h}-on`, `t-${h}`, 4.5], [`ink/t-${h}-soft (tile)`, "ink", `t-${h}-soft`, 4.5]);
    }
  const fails: string[] = [];
  let lowest = Infinity;
  for (const [label, f, b, min] of pairs) {
    if (!t[f] || !t[b]) {
      fails.push(`${label}: missing token`);
      continue;
    }
    const r = ratio(t[f], t[b]);
    lowest = Math.min(lowest, r / min);
    if (r < min) fails.push(`${label} ${r.toFixed(2)} < ${min}`);
  }
  const known = classic; // Classic is the look from before palettes, unchanged on purpose: reported, never failed
  if (fails.length && !known) bad += fails.length;
  console.log(
    `${name.padEnd(13)} ${pairs.length} pairs: ${fails.length ? `${fails.length} short${known ? " (Classic, kept as it was)" : ""}: ${fails.join("; ")}` : "ALL PASS"}` +
      ` (tightest margin ${lowest.toFixed(2)}x the minimum)`,
  );
}
if (bad) {
  console.log(`${bad} failing pairs`);
  process.exit(1);
}
