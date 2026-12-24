/**
 * Builds the Warm, Calm, Sepia, Night, Olive Umber and Seashell colour tokens and the six Accent choices with a perceptual method (OKLCH, the
 * way Adobe Leonardo and Radix Colors work), and writes them as plain hex into src/app/globals.css (between the
 * BEGIN/END markers) and src/lib/palette-colors.ts (the settings swatches). Safari 15.6 has no oklch(), so the browser
 * only ever sees hex. Classic (:root and .dark in globals.css) is not written by this script: it is kept by hand (its
 * --faint was moved to AA by hand on Dec 23, the a11y pass) and read here so the accents can be checked against it.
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
// the colour maths (OKLCH, WCAG contrast, the lightness solver) is shared with the Custom look's editor in the browser
import { contrast, hex, hexToOklch, lum, passes, solve, type Lch } from "../src/lib/oklch";
export { contrast };

/* ---------- the looks ---------- */

/** The ten tradition hues (palette.ts Hue), as OKLCH hue angles: spread round the wheel, slate a low-chroma blue-grey. */
const HUES: Record<string, { h: number; chroma?: number }> = {
  // (Dec 15 retune toward a Wada-like family: hues nudged earthy, chroma lowered in each look's `hues.c`)
  // These angles are the masters (source: Claude's Corner/palettes/CHOSEN-2026-12-15.md). Check any retune against this
  // list and that file, not against the last change, so the colours don't drift a little at a time.
  wine: { h: 18 },
  blue: { h: 260 },
  green: { h: 158 },
  orange: { h: 50 },
  violet: { h: 300 },
  magenta: { h: 338 },
  ochre: { h: 85 },
  sky: { h: 226 },
  olive: { h: 122 },
  slate: { h: 255, chroma: 0.03 },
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
  /** Fixed hexes (Olive Umber, Seashell: Wada palettes, Dec 15): the accent and glow are taken as given, not solved */
  fixed?: { accent: string; glow: string };
}

/** A look's mode from the five given hexes (paper, panel, ink, accent, glow); every other token is derived as for the
 * other looks. Raised and line are stepped from the panel in OKLCH. */
function fixedMode(dark: boolean, p: { paper: string; panel: string; ink: string; accent: string; glow: string }): ModeSpec {
  const [pl, pc, ph] = hexToOklch(p.panel);
  const [, ac, ah] = hexToOklch(p.accent);
  const [, gc, gh] = hexToOklch(p.glow);
  const [, ic, ih] = hexToOklch(p.ink);
  return {
    dark,
    paper: p.paper,
    panel: p.panel,
    raised: dark ? [pl + 0.035, pc, ph] : "#ffffff",
    line: dark ? [pl + 0.085, pc, ph] : [pl - 0.055, pc * 1.1, ph],
    text: { h: ih, c: Math.min(ic, 0.02), ink: p.ink, muted: dark ? 7 : 7.5, faint: 4.6 },
    accent: { h: ah, c: ac, soft: dark ? [0.3, 0.045, ah] : [0.945, 0.03, ah] },
    glow: { h: gh, c: Math.max(gc, 0.1), soft: dark ? [0.29, 0.045, gh] : [0.952, 0.035, gh] },
    heard: { h: 160, c: 0.08 },
    trad: { h: gh, c: dark ? 0.12 : 0.15 },
    hues: dark ? { c: 0.1, soft: [0.29, 0.045], on: [0.2, 0.035] } : { c: 0.13, soft: [0.952, 0.03], on: "white" },
    fixed: { accent: p.accent, glow: p.glow },
  };
}

interface Look {
  name: string;
  /** Light mode (Night has none: it is always dark) */
  light?: ModeSpec;
  dark: ModeSpec;
}

const LOOKS: Record<"warm" | "calm" | "sepia" | "night" | "olive" | "seashell", Look> = {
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
      hues: { c: 0.135, soft: [0.952, 0.032], on: "white" },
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
      hues: { c: 0.105, soft: [0.29, 0.05], on: [0.2, 0.04] },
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
      hues: { c: 0.085, soft: [0.958, 0.02], on: "white" },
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
      hues: { c: 0.065, soft: [0.28, 0.03], on: [0.2, 0.03] },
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
      hues: { c: 0.095, soft: [0.9, 0.035], on: [0.975, 0.015] },
    },
    dark: {
      dark: true,
      paper: [0.275, 0.018, 70],
      panel: [0.305, 0.02, 70],
      raised: [0.34, 0.022, 70],
      line: [0.41, 0.024, 70],
      text: { h: 80, c: 0.03, ink: 9, muted: 5.6, faint: 4.6 },
      accent: { h: 55, c: 0.1, soft: [0.35, 0.045, 55] },
      glow: { h: 75, c: 0.12, soft: [0.35, 0.045, 75] },
      heard: { h: 175, c: 0.07 },
      trad: { h: 75, c: 0.12 },
      hues: { c: 0.07, soft: [0.39, 0.035], on: [0.24, 0.03] },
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
      hues: { c: 0.065, soft: [0.24, 0.03], on: [0.16, 0.02] },
    },
  },
  // Olive Umber (Wada No. 296) and Seashell (Wada No. 176): the five given hexes per mode, the rest derived
  olive: {
    name: "Olive Umber",
    light: fixedMode(false, { paper: "#faf7ea", panel: "#f2edd7", ink: "#1e2c32", accent: "#886348", glow: "#71502f" }),
    dark: fixedMode(true, { paper: "#1a0c01", panel: "#261504", ink: "#f0ecd5", accent: "#d8a37b", glow: "#7a593a" }),
  },
  seashell: {
    name: "Seashell",
    light: fixedMode(false, { paper: "#fff4ec", panel: "#fee8db", ink: "#1d2d2e", accent: "#3b7274", glow: "#aa828c" }),
    dark: fixedMode(true, { paper: "#1b0a03", panel: "#281407", ink: "#efd9cc", accent: "#78cdd0", glow: "#f9c1ce" }),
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

/** A given glow colour, kept as given when it already reads at 3:1 (the "today" ring is UI) on every surface; otherwise
 * stepped in lightness only (same hue and chroma) the least that does. Olive Umber dark and Seashell light needed it. */
function nudgeGlow(given: string, surf: string[], dark: boolean): string {
  if (passes(given, surf, 3.05)) return given;
  const [L, C, H] = hexToOklch(given);
  for (let x = L; x > 0 && x < 1; x += dark ? 0.002 : -0.002) {
    const h2 = hex([x, C, H]);
    if (passes(h2, surf, 3.05)) return h2;
  }
  throw new Error(`glow ${given}: no lightness reads at 3:1`);
}

/** Grey (--muted) and faint text for one look and mode: the dimmest text-hued colour that reads on paper, panel and
 * raised at the look's own target, and at AA (4.6) on the accent and glow tints, plus any `extraTints` (the six
 * Accent choices' tints for this look and mode). */
function solveGreys(t: Record<string, string>, m: ModeSpec, extraTints: string[]) {
  const toward = m.dark ? "light" : "dark";
  const surf = [t.paper, t.panel, t.raised];
  const tints = [t["accent-soft"], t["glow-soft"], ...extraTints];
  const { h, c } = m.text;
  t.muted = solve(h, c, toward, (x) => passes(x, surf, m.text.muted) && passes(x, tints, TEXT)).hex;
  t.faint = solve(h, c, toward, (x) => passes(x, [...surf, ...tints], m.text.faint)).hex;
}

function build(m: ModeSpec): Record<string, string> {
  const t: Record<string, string> = {};
  const toward = m.dark ? "light" : "dark";
  t.paper = asHex(m.paper);
  t.panel = asHex(m.panel);
  t.raised = asHex(m.raised);
  const surf = [t.paper, t.panel, t.raised];
  const { h, c } = m.text;
  t.ink = typeof m.text.ink === "string" ? m.text.ink : solve(h, c, toward, (x) => contrast(x, t.paper) >= (m.text.ink as number)).hex;
  t.line = asHex(m.line);

  // the accent: a button colour that also reads as small text on every surface and on its own tint
  t["accent-soft"] = hex(m.accent.soft);
  const onAccentColour = m.dark ? hex([0.17, Math.min(0.04, m.accent.c), m.accent.h]) : "#ffffff";
  const acc = solve(m.accent.h, m.accent.c, toward, (x) => passes(x, [...surf, t["accent-soft"]], m.dark ? DARK_ACCENT : TEXT) && contrast(onAccentColour, x) >= TEXT);
  t.accent = m.fixed ? m.fixed.accent : acc.hex;
  if (m.fixed) {
    if (contrast(onAccentColour, t.accent) < TEXT) throw new Error(`fixed accent ${t.accent}: its button text is under ${TEXT}`);
    // the tint steps away from the page until the accent reads on it (a chosen pill: accent on accent-soft)
    let sl = m.accent.soft[0];
    while (contrast(t.accent, t["accent-soft"]) < TEXT) {
      sl += m.dark ? -0.005 : 0.005;
      t["accent-soft"] = hex([sl, m.accent.soft[1], m.accent.soft[2]]);
    }
  }
  t["accent-ink"] = onAccentColour;
  t["accent-text"] = solve(m.accent.h, m.accent.c, toward, (x) => passes(x, [...surf, t["accent-soft"]], m.dark ? DARK_ACCENT + 1 : 5.6)).hex;

  // the "today" amber (a ring: UI, 3:1, aimed higher so it reads at a glance), its tint, the traditions row, "heard"
  t["glow-soft"] = hex(m.glow.soft);
  t.glow = m.fixed ? nudgeGlow(m.fixed.glow, surf, m.dark) : solve(m.glow.h, m.glow.c, toward, (x) => passes(x, surf, m.dark ? 6 : 3.6)).hex;
  t["trad-soft"] = t["glow-soft"];
  t.trad = solve(m.trad.h, m.trad.c, toward, (x) => passes(x, [...surf, t["trad-soft"]], TEXT) && contrast(t.paper, x) >= TEXT).hex;
  t.heard = solve(m.heard.h, m.heard.c, toward, (x) => passes(x, surf, m.dark ? 4 : 3.4)).hex;
  // grey and faint text: on the surfaces, and also (AA) on the tints they sit on in a selected or highlighted row
  // (a11y pass, Dec 23: Warm dark's faint was 3.86:1 on its accent tint). solveGreys re-runs this once every accent's
  // tint is known.
  solveGreys(t, m, []);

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
// (a working copy may have CRLF line ends on Windows: the markers and blocks are matched on LF)
const css = readFileSync(CSS_PATH, "utf8").replace(/\r\n/g, "\n");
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

// grey and faint text also read on every Accent choice's tint for that look and mode (a highlighted row)
for (const [id, look] of Object.entries(LOOKS))
  for (const mode of ["light", "dark"] as const) {
    const t = built[id][mode];
    const spec = mode === "light" ? look.light : look.dark;
    if (!t || !spec) continue;
    const tints = Object.values(accents).map((a) => (mode === "dark" && a.looks[id]?.["accent-soft"]) || a[mode]["accent-soft"]);
    solveGreys(t, spec, tints);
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
  olive: "Olive Umber (olive): Wada No. 296",
  seashell: "Seashell (seashell): Wada No. 176",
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
// "Start from" in the Custom look's editor (custom-palette.ts): each look's five picks, light and dark
const picks = (t: Record<string, string>) => ({ paper: t.paper, ink: t.ink, accent: t.accent, panel: t.panel, glow: t.glow });
const presetPicks: Record<string, { light: ReturnType<typeof picks>; dark: ReturnType<typeof picks> }> = { classic: { light: picks(classicLight), dark: picks(classicDark) } };
for (const [id, b] of Object.entries(built)) presetPicks[id] = { light: picks(b.light ?? b.dark), dark: picks(b.dark) };
const swatch = Object.fromEntries(Object.entries(accents).map(([id, a]) => [id, { light: a.light.accent, dark: a.dark.accent }]));
/** One entry per line: `{\n  key: value,\n}` */
const lines = (o: Record<string, unknown>) => `{\n${Object.entries(o).map(([k, v]) => `  ${k}: ${JSON.stringify(v).replace(/"(light|dark)":/g, "$1: ").replace(/,/g, ", ")},`).join("\n")}\n}`;
const ts =
  "/* Generated by scripts/build-palettes.mts: do not edit by hand. The settings swatches' fixed colours (palette.ts). */\n\n" +
  "/** Per look, light and dark: page, accent, and two tradition dots (Classic: its two bar colours). */\n" +
  `export const PREVIEW_COLORS = ${lines(preview)} as const;\n\n` +
  "/** Per accent, its colour in light and dark. */\n" +
  `export const ACCENT_COLORS = ${lines(swatch)} as const;\n\n` +
  "/** Per look, light and dark: the five colours the Custom look's editor starts from (custom-palette.ts). */\n" +
  `export const PRESET_PICKS = ${lines(presetPicks)} as const;\n`;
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
