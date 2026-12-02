/**
 * Builds the Warm, Calm, Sepia and Night colour tokens and the six Accent choices with a perceptual method (OKLCH, the
 * way Adobe Leonardo and Radix Colors work), and writes them as plain hex into src/app/globals.css (between the
 * BEGIN/END markers) and src/lib/palette-colors.ts (the settings swatches). Safari 15.6 has no oklch(), so the browser
 * only ever sees hex. Classic (:root and .dark in globals.css) is never touched: it is read here only so the accents
 * can be checked against it.
 *
 * Run: npx tsx scripts/build-palettes.mts          (writes the two files)
 *      npx tsx scripts/build-palettes.mts --check  (exits 1 if they are not up to date)
 * scripts/test-palette.mts imports `upToDate()` for the same check.
 *
 * How a colour is made:
 *  - every colour is a hue angle and a chroma (colourfulness) in OKLCH; the script chooses the lightness L;
 *  - "contrast targets hit by construction": for text on a light page it walks L down from white and takes the FIRST
 *    (lightest, most colourful) value whose WCAG ratio passes against every surface it sits on; on a dark page it walks
 *    L up from black and takes the first (dimmest, least glaring) value that passes;
 *  - the ten tradition hues share ONE lightness per look and mode (the strictest hue's), so no tradition looks heavier
 *    than another; chroma is as close to the look's target as the sRGB gamut allows at that lightness;
 *  - out-of-gamut colours lose chroma (never lightness or hue), so the solved contrast holds.
 * docs/design-system.md explains the tokens; scripts/check-contrast.mts re-checks the result independently.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/* ---------- colour maths ---------- */

type Lch = readonly [number, number, number]; // OKLCH: L 0..1, C, h degrees

function oklchToLinear([L, C, h]: Lch): [number, number, number] {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
const inGamut = (rgb: number[]) => rgb.every((v) => v >= -1e-5 && v <= 1 + 1e-5);
const encode = (v: number) => {
  const x = Math.min(1, Math.max(0, v));
  return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
};

/** OKLCH -> #rrggbb; out of gamut, the chroma is lowered (bisection) until it fits, keeping L and h. */
function hex(c: Lch): string {
  const [L, C, h] = c;
  let rgb = oklchToLinear(c);
  if (!inGamut(rgb)) {
    let lo = 0,
      hi = C;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToLinear([L, mid, h]))) lo = mid;
      else hi = mid;
    }
    rgb = oklchToLinear([L, lo, h]);
  }
  return "#" + rgb.map((v) => Math.round(encode(v) * 255).toString(16).padStart(2, "0")).join("");
}

/** WCAG 2 relative luminance and contrast ratio, on the final hex. */
function lum(h: string) {
  return [1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
}
export function contrast(a: string, b: string) {
  const x = lum(a),
    y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const passes = (c: string, against: string[], min: number) => against.every((b) => contrast(c, b) >= min);

/**
 * The lightness that first meets `ok`: `toward` "dark" walks L down from 0.99 (text on a light page: the lightest
 * passing value), "light" walks up from 0.05 (text on a dark page: the dimmest passing value). Returns L and the hex.
 */
function solve(h: number, C: number, toward: "dark" | "light", ok: (hx: string) => boolean): { L: number; hex: string } {
  for (let i = 0; i <= 940; i++) {
    const L = toward === "dark" ? 0.99 - i * 0.001 : 0.05 + i * 0.001;
    const hx = hex([L, C, h]);
    if (ok(hx)) return { L, hex: hx };
  }
  throw new Error(`no lightness passes for hue ${h}, chroma ${C}`);
}

/* ---------- the looks ---------- */

/** The ten tradition hues (palette.ts Hue), as OKLCH hue angles: spread round the wheel, slate a low-chroma blue-grey. */
const HUES: Record<string, { h: number; chroma?: number }> = {
  wine: { h: 12 },
  blue: { h: 262 },
  green: { h: 162 },
  orange: { h: 45 },
  violet: { h: 298 },
  magenta: { h: 332 },
  ochre: { h: 80 },
  sky: { h: 232 },
  olive: { h: 125 },
  slate: { h: 255, chroma: 0.035 },
};

interface ModeSpec {
  dark: boolean;
  /** Surfaces (OKLCH or a fixed hex) */
  paper: Lch | string;
  panel: Lch | string;
  raised: Lch | string;
  line: Lch | string;
  /** Text: a hue and chroma (a hint of the page's warmth) and each step's contrast target against the surfaces (ink
   * against paper; muted and faint against the worst of paper, panel and raised). A string ink is a fixed hex. */
  text: { h: number; c: number; ink: number | string; muted: number; faint: number };
  accent: { h: number; c: number; soft: Lch };
  glow: { h: number; c: number; soft: Lch };
  heard: { h: number; c: number };
  trad: { h: number; c: number };
  /** Tradition hues: target chroma, the tint's L and C, and the badge text colour ("white" or an OKLCH L, C). */
  hues: { c: number; soft: [number, number]; on: "white" | [number, number] };
}

interface Look {
  name: string;
  /** Light mode (Night has none: it is always dark) */
  light?: ModeSpec;
  dark: ModeSpec;
}

const LOOKS: Record<"warm" | "calm" | "sepia" | "night", Look> = {
  // Warm and vivid: cream paper, a deep teal action colour, bold tradition badges
  warm: {
    name: "Warm",
    light: {
      dark: false,
      paper: [0.978, 0.011, 85],
      panel: [0.946, 0.018, 82],
      raised: "#ffffff",
      line: [0.895, 0.024, 80],
      text: { h: 70, c: 0.012, ink: 15.5, muted: 7, faint: 4.6 },
      accent: { h: 200, c: 0.1, soft: [0.945, 0.03, 190] },
      glow: { h: 55, c: 0.15, soft: [0.952, 0.035, 75] },
      heard: { h: 55, c: 0.15 },
      trad: { h: 50, c: 0.15 },
      hues: { c: 0.17, soft: [0.952, 0.032], on: "white" },
    },
    dark: {
      dark: true,
      paper: [0.185, 0.009, 70],
      panel: [0.215, 0.011, 70],
      raised: [0.25, 0.013, 70],
      line: [0.33, 0.016, 70],
      text: { h: 80, c: 0.014, ink: 14, muted: 7, faint: 4.6 },
      accent: { h: 185, c: 0.11, soft: [0.3, 0.045, 190] },
      glow: { h: 70, c: 0.15, soft: [0.29, 0.045, 70] },
      heard: { h: 70, c: 0.15 },
      trad: { h: 70, c: 0.15 },
      hues: { c: 0.13, soft: [0.29, 0.05], on: [0.2, 0.04] },
    },
  },
  // Calm and modern: off-white / near-black, one indigo action colour, soft tradition tints
  calm: {
    name: "Calm",
    light: {
      dark: false,
      paper: [0.982, 0.002, 100],
      panel: [0.955, 0.003, 100],
      raised: "#ffffff",
      line: [0.91, 0.004, 100],
      text: { h: 270, c: 0.008, ink: 16, muted: 7.5, faint: 4.6 },
      accent: { h: 278, c: 0.2, soft: [0.955, 0.025, 280] },
      glow: { h: 55, c: 0.15, soft: [0.958, 0.03, 70] },
      heard: { h: 160, c: 0.08 },
      trad: { h: 50, c: 0.15 },
      hues: { c: 0.1, soft: [0.958, 0.02], on: "white" },
    },
    dark: {
      dark: true,
      paper: [0.17, 0.005, 270],
      panel: [0.2, 0.006, 270],
      raised: [0.235, 0.008, 270],
      line: [0.31, 0.01, 270],
      text: { h: 270, c: 0.006, ink: 15, muted: 7, faint: 4.6 },
      accent: { h: 278, c: 0.11, soft: [0.31, 0.06, 278] },
      glow: { h: 65, c: 0.12, soft: [0.28, 0.04, 65] },
      heard: { h: 160, c: 0.08 },
      trad: { h: 65, c: 0.12 },
      hues: { c: 0.075, soft: [0.28, 0.03], on: [0.2, 0.03] },
    },
  },
  // Sepia: a warm, low-glare page for long reading (light), and a dim brown dark (not black)
  sepia: {
    name: "Sepia",
    light: {
      dark: false,
      paper: [0.945, 0.03, 85],
      panel: [0.918, 0.034, 82],
      raised: [0.968, 0.022, 85],
      line: [0.86, 0.036, 80],
      text: { h: 60, c: 0.03, ink: 11, muted: 6, faint: 4.6 },
      accent: { h: 40, c: 0.12, soft: [0.9, 0.04, 50] },
      glow: { h: 70, c: 0.13, soft: [0.9, 0.05, 80] },
      heard: { h: 175, c: 0.08 },
      trad: { h: 55, c: 0.13 },
      hues: { c: 0.11, soft: [0.9, 0.035], on: [0.975, 0.015] },
    },
    dark: {
      dark: true,
      paper: [0.275, 0.018, 70],
      panel: [0.305, 0.02, 70],
      raised: [0.34, 0.022, 70],
      line: [0.41, 0.024, 70],
      text: { h: 80, c: 0.03, ink: 9, muted: 5.6, faint: 4.6 },
      accent: { h: 55, c: 0.1, soft: [0.4, 0.045, 55] },
      glow: { h: 75, c: 0.12, soft: [0.39, 0.045, 75] },
      heard: { h: 175, c: 0.07 },
      trad: { h: 75, c: 0.12 },
      hues: { c: 0.08, soft: [0.39, 0.035], on: [0.24, 0.03] },
    },
  },
  // Night: true black for OLED screens, softened text (no pure white anywhere); always dark
  night: {
    name: "Night",
    dark: {
      dark: true,
      paper: "#000000",
      panel: [0.165, 0.003, 80],
      raised: [0.205, 0.004, 80],
      line: [0.29, 0.006, 80],
      text: { h: 80, c: 0.01, ink: "#d8d4cc", muted: 7, faint: 4.6 },
      accent: { h: 230, c: 0.08, soft: [0.27, 0.04, 230] },
      glow: { h: 70, c: 0.11, soft: [0.25, 0.04, 70] },
      heard: { h: 70, c: 0.11 },
      trad: { h: 70, c: 0.11 },
      hues: { c: 0.075, soft: [0.24, 0.03], on: [0.16, 0.02] },
    },
  },
};

/** The six Accent choices (settings.ts uiAccent): one hue and chroma each, light and dark solved against every look. */
export const ACCENT_SPECS: Record<"teal" | "indigo" | "wine" | "forest" | "amber" | "slate", { name: string; h: number; c: number; cd: number }> = {
  teal: { name: "Teal", h: 195, c: 0.11, cd: 0.1 },
  indigo: { name: "Indigo", h: 278, c: 0.19, cd: 0.11 },
  wine: { name: "Wine", h: 10, c: 0.16, cd: 0.1 },
  forest: { name: "Forest", h: 150, c: 0.12, cd: 0.1 },
  amber: { name: "Amber", h: 65, c: 0.14, cd: 0.13 },
  slate: { name: "Slate", h: 255, c: 0.04, cd: 0.035 },
};

/* ---------- solving one look and mode ---------- */

const TEXT = 4.6; // WCAG AA is 4.5: a hair over, so rounding never lands under
/** On a dark page the dimmest passing accent looks dull: the accent aims at 6:1 there (its text form 7:1). */
const DARK_ACCENT = 6;
const asHex = (v: Lch | string) => (typeof v === "string" ? v : hex(v));

function build(m: ModeSpec): Record<string, string> {
  const t: Record<string, string> = {};
  const toward = m.dark ? "light" : "dark";
  t.paper = asHex(m.paper);
  t.panel = asHex(m.panel);
  t.raised = asHex(m.raised);
  const surf = [t.paper, t.panel, t.raised];
  const { h, c } = m.text;
  t.ink = typeof m.text.ink === "string" ? m.text.ink : solve(h, c, toward, (x) => contrast(x, t.paper) >= (m.text.ink as number)).hex;
  t.muted = solve(h, c, toward, (x) => passes(x, surf, m.text.muted)).hex;
  t.faint = solve(h, c, toward, (x) => passes(x, surf, m.text.faint)).hex;
  t.line = asHex(m.line);

  // the accent: a button colour that also reads as small text on every surface and on its own tint
  t["accent-soft"] = hex(m.accent.soft);
  const onAccentColour = m.dark ? hex([0.17, Math.min(0.04, m.accent.c), m.accent.h]) : "#ffffff";
  const acc = solve(m.accent.h, m.accent.c, toward, (x) => passes(x, [...surf, t["accent-soft"]], m.dark ? DARK_ACCENT : TEXT) && contrast(onAccentColour, x) >= TEXT);
  t.accent = acc.hex;
  t["accent-ink"] = onAccentColour;
  t["accent-text"] = solve(m.accent.h, m.accent.c, toward, (x) => passes(x, [...surf, t["accent-soft"]], m.dark ? DARK_ACCENT + 1 : 5.6)).hex;

  // the "today" amber (a ring: UI, 3:1, aimed higher so it reads at a glance), its tint, the traditions row, "heard"
  t["glow-soft"] = hex(m.glow.soft);
  t.glow = solve(m.glow.h, m.glow.c, toward, (x) => passes(x, surf, m.dark ? 6 : 3.6)).hex;
  t["trad-soft"] = t["glow-soft"];
  t.trad = solve(m.trad.h, m.trad.c, toward, (x) => passes(x, [...surf, t["trad-soft"]], TEXT) && contrast(t.paper, x) >= TEXT).hex;
  t.heard = solve(m.heard.h, m.heard.c, toward, (x) => passes(x, surf, m.dark ? 4 : 3.4)).hex;

  // the tradition hues: one shared lightness (the strictest hue's), each as colourful as the gamut allows there
  const softOf = (hh: number, cc: number) => hex([m.hues.soft[0], cc === m.hues.c ? m.hues.soft[1] : Math.min(m.hues.soft[1], 0.012), hh]);
  const onOf = (hh: number) => (m.hues.on === "white" ? "#ffffff" : hex([m.hues.on[0], m.hues.on[1], hh]));
  const okHue = (hh: number, cc: number) => (x: string) =>
    passes(x, [...surf, softOf(hh, cc)], TEXT) && contrast(onOf(hh), x) >= TEXT && contrast(t.ink, softOf(hh, cc)) >= TEXT;
  const each = Object.values(HUES).map(({ h: hh, chroma }) => solve(hh, chroma ?? m.hues.c, toward, okHue(hh, chroma ?? m.hues.c)).L);
  const shared = m.dark ? Math.max(...each) : Math.min(...each);
  for (const [name, { h: hh, chroma }] of Object.entries(HUES)) {
    const cc = chroma ?? m.hues.c;
    let x = hex([shared, cc, hh]);
    // (rounding can leave a hue a hair short at the shared lightness: then that hue alone steps on until it passes)
    if (!okHue(hh, cc)(x)) x = solve(hh, cc, toward, (y) => okHue(hh, cc)(y) && (m.dark ? lum(y) >= lum(x) : lum(y) <= lum(x))).hex;
    t[`t-${name}`] = x;
    t[`t-${name}-soft`] = softOf(hh, cc);
    t[`t-${name}-on`] = onOf(hh);
  }
  return t;
}

/* ---------- Classic, read (never written) ---------- */

const CSS_PATH = new URL("../src/app/globals.css", import.meta.url);
const css = readFileSync(CSS_PATH, "utf8");
function classicBlock(selector: string): Record<string, string> {
  const at = css.indexOf(`\n${selector}`);
  const open = css.indexOf("{", at);
  const body = css.slice(open + 1, css.indexOf("}", open));
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map((m) => [m[1], m[2].toLowerCase()]));
}
const classicLight = classicBlock(":root {");
const classicDark = { ...classicLight, ...classicBlock(".dark {") };

/* ---------- build everything ---------- */

const built: Record<string, { light?: Record<string, string>; dark: Record<string, string> }> = {};
for (const [id, look] of Object.entries(LOOKS)) built[id] = { light: look.light && build(look.light), dark: build(look.dark) };

// every surface and ink an accent can sit on, light and dark (Classic included)
const lightSets = [classicLight, ...Object.values(built).flatMap((b) => (b.light ? [b.light] : []))];
const darkSets = [classicDark, ...Object.values(built).map((b) => b.dark)];
const surfacesOf = (sets: Record<string, string>[]) => sets.flatMap((s) => [s.paper, s.panel, s.raised]);

const accents: Record<string, { light: Record<string, string>; dark: Record<string, string>; looks: Record<string, Record<string, string>> }> = {};
for (const [id, a] of Object.entries(ACCENT_SPECS)) {
  const out = { light: {} as Record<string, string>, dark: {} as Record<string, string>, looks: {} as Record<string, Record<string, string>> };
  for (const mode of ["light", "dark"] as const) {
    const dark = mode === "dark";
    const sets = dark ? darkSets : lightSets;
    const surf = surfacesOf(sets);
    const inks = sets.map((s) => s.ink);
    const toward = dark ? "light" : "dark";
    const C = dark ? a.cd : a.c;
    // the tint: a selected pill or a highlight; every look's ink must read on it
    let softL = dark ? 0.3 : 0.945;
    let soft = hex([softL, dark ? 0.05 : 0.035, a.h]);
    while (!inks.every((k) => contrast(k, soft) >= TEXT)) {
      softL += dark ? -0.005 : 0.005;
      soft = hex([softL, dark ? 0.05 : 0.035, a.h]);
    }
    const onAccent = dark ? hex([0.17, Math.min(0.04, C), a.h]) : "#ffffff";
    const accent = solve(a.h, C, toward, (x) => passes(x, [...surf, soft], dark ? DARK_ACCENT : TEXT) && contrast(onAccent, x) >= TEXT).hex;
    const text = solve(a.h, C, toward, (x) => passes(x, [...surf, soft], dark ? DARK_ACCENT + 1 : 5.6)).hex;
    out[mode] = { accent, "accent-ink": onAccent, "accent-soft": soft, "accent-text": text };
    // A dark look with a lighter page (Sepia's dim brown): the shared tint (solved for the darkest looks) would sit
    // darker than its panels, a hole rather than a highlight. That look gets its own tint: the lightest, from the
    // look's own tint lightness down to its panel's, that its ink, this accent and its text form still read on.
    if (dark)
      for (const [id, look] of Object.entries(LOOKS)) {
        const panelL = typeof look.dark.panel === "string" ? 0 : look.dark.panel[0];
        if (softL >= panelL) continue;
        const ink = built[id].dark.ink;
        let own: string | null = null;
        for (let L = look.dark.accent.soft[0]; L >= panelL && !own; L -= 0.005) {
          const x = hex([L, 0.05, a.h]);
          if (contrast(ink, x) >= TEXT && contrast(accent, x) >= TEXT && contrast(text, x) >= TEXT) own = x;
        }
        if (!own) throw new Error(`${id} dark: no tint for the ${id} accent at or above its panel`);
        out.looks[id] = { "accent-soft": own };
      }
  }
  accents[id] = out;
}

/* ---------- write globals.css ---------- */

const ORDER = ["paper", "panel", "raised", "ink", "muted", "faint", "line", "accent", "accent-ink", "accent-soft", "accent-text", "glow", "glow-soft", "trad", "trad-soft", "heard"];
const tokens = (t: Record<string, string>) => {
  const keys = [...ORDER, ...Object.keys(HUES).flatMap((n) => [`t-${n}`, `t-${n}-soft`, `t-${n}-on`])];
  return keys.map((k) => `  --${k}: ${t[k]};`).join("\n");
};
const NOTES: Record<string, string> = {
  warm: "Warm and vivid (warm)",
  calm: "Calm and modern (calm)",
  sepia: "Sepia (sepia): a warm, low-glare page for long reading",
  night: "Night (night): true black for OLED screens, softened text, no pure white; always dark (the pre-paint script and themeIsDark force the dark class)",
};
let out = "";
for (const [id, b] of Object.entries(built)) {
  if (b.light) out += `/* ${NOTES[id]}, light */\nhtml[data-palette="${id}"] {\n${tokens(b.light)}\n}\n\n`;
  if (id === "night") out += `/* ${NOTES[id]} */\nhtml[data-palette="night"] {\n${tokens(b.dark)}\n  color-scheme: dark;\n}\n\n`;
  else out += `/* ${NOTES[id]}, dark */\nhtml[data-palette="${id}"].dark {\n${tokens(b.dark)}\n}\n\n`;
}
out +=
  "/* Accent (settings.ts uiAccent; html[data-accent], set before the first paint): replaces the look's own accent. One\n" +
  "   light and one dark set per accent, solved against every look's surfaces (Classic's too). The extra [data-palette]\n" +
  "   and .dark in the selectors outrank the look blocks above. Auto = no data-accent = the look's own. */\n";
for (const [id, a] of Object.entries(accents)) {
  const lines = (t: Record<string, string>) => Object.entries(t).map(([k, v]) => `  --${k}: ${v};`).join("\n");
  out += `html[data-accent="${id}"][data-palette] {\n${lines(a.light)}\n}\nhtml[data-accent="${id}"][data-palette].dark {\n${lines(a.dark)}\n}\n`;
  // (after the block above, at the same specificity, so a dark look's own tint wins)
  for (const [look, t] of Object.entries(a.looks)) out += `html[data-accent="${id}"][data-palette="${look}"].dark {\n${lines(t)}\n}\n`;
}

const BEGIN = "/* BEGIN generated by scripts/build-palettes.mts: do not edit by hand, run the script */\n";
const END = "/* END generated by scripts/build-palettes.mts */";
const b0 = css.indexOf(BEGIN),
  e0 = css.indexOf(END);
if (b0 < 0 || e0 < 0) throw new Error("globals.css: the BEGIN/END markers are missing");
const nextCss = css.slice(0, b0 + BEGIN.length) + out + css.slice(e0);

/* ---------- write palette-colors.ts (the settings swatches) ---------- */

type Four = [string, string, string, string];
const four = (t: Record<string, string>): Four => [t.paper, t.accent, t["t-wine"], t["t-blue"]];
const preview: Record<string, { light: Four; dark: Four }> = {
  // Classic shows no tradition hues: its dots are its two bar colours (as before)
  classic: { light: [classicLight.paper, classicLight.accent, classicLight.trad, classicLight.heard], dark: [classicDark.paper, classicDark.accent, classicDark.trad, classicDark.heard] },
};
for (const [id, b] of Object.entries(built)) preview[id] = { light: four(b.light ?? b.dark), dark: four(b.dark) };
const swatch = Object.fromEntries(Object.entries(accents).map(([id, a]) => [id, { light: a.light.accent, dark: a.dark.accent }]));
/** One entry per line: `{\n  key: value,\n}` */
const lines = (o: Record<string, unknown>) => `{\n${Object.entries(o).map(([k, v]) => `  ${k}: ${JSON.stringify(v).replace(/"(light|dark)":/g, "$1: ").replace(/,/g, ", ")},`).join("\n")}\n}`;
const ts =
  "/* Generated by scripts/build-palettes.mts: do not edit by hand. The settings swatches' fixed colours (palette.ts). */\n\n" +
  "/** Per look, light and dark: page, accent, and two tradition dots (Classic: its two bar colours). */\n" +
  `export const PREVIEW_COLORS = ${lines(preview)} as const;\n\n` +
  "/** Per accent, its colour in light and dark. */\n" +
  `export const ACCENT_COLORS = ${lines(swatch)} as const;\n`;
const TS_PATH = new URL("../src/lib/palette-colors.ts", import.meta.url);

/** Whether globals.css and palette-colors.ts hold what this script would write. */
export function upToDate() {
  let old = "";
  try {
    old = readFileSync(TS_PATH, "utf8");
  } catch {}
  return nextCss === css && old.replace(/\r\n/g, "\n") === ts;
}

const isMain = !!process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (!isMain) {
  // imported (by the test): compute only
} else if (process.argv.includes("--check")) {
  const same = upToDate();
  console.log(same ? "palettes up to date" : "palettes OUT OF DATE: run npx tsx scripts/build-palettes.mts");
  if (!same) process.exit(1);
} else {
  writeFileSync(CSS_PATH, nextCss);
  writeFileSync(TS_PATH, ts);
  for (const [id, b] of Object.entries(built))
    console.log(`${id.padEnd(6)} light ${b.light ? `${b.light.paper} ink ${b.light.ink} accent ${b.light.accent}` : "(always dark)"}  dark ${b.dark.paper} ink ${b.dark.ink} accent ${b.dark.accent}`);
  for (const [id, a] of Object.entries(accents)) console.log(`accent ${id.padEnd(7)} light ${a.light.accent} dark ${a.dark.accent}`);
}
