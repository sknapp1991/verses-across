/**
 * The Custom look (Skylar, Dec 2: "a 'customize yourself' where they can change each color and see an example template
 * as they do it"). Pure functions and data: no React, no storage, no DOM, so scripts/test-palette.mts checks them.
 *
 * The reader picks five colours per mode (light and dark): Background, Text, Buttons & links, Cards and Highlights.
 * Everything else follows from those with the same OKLCH method as the preset looks (oklch.ts, shared with
 * scripts/build-palettes.mts): the raised surface and the lines step from the page; grey and faint text are the
 * dimmest text-hued colours that still read on every surface; the tints, the button label, the accent as small text,
 * the traditions row, the "heard" bar and the ten tradition hues are solved for the chosen background. Plain hex out.
 *
 * Stored per device (settings.ts customPalette, like uiPalette), with the derived token map beside it
 * (customTokens), so the pre-paint script (theme-script.ts) only has to copy it onto <html> before the first paint.
 */
import { contrast, hex, hexToOklch, lum, passes, solveSafe } from "./oklch";
import { PRESET_PICKS } from "./palette-colors";

/** The five picks. */
export type PickKey = "paper" | "ink" | "accent" | "panel" | "glow";
export const PICK_KEYS: readonly PickKey[] = ["paper", "ink", "accent", "panel", "glow"];
export const PICK_LABELS: Record<PickKey, string> = { paper: "Background", ink: "Text", accent: "Buttons & links", panel: "Cards", glow: "Highlights" };
export type CustomSet = Record<PickKey, string>;
export interface CustomPalette {
  light: CustomSet;
  dark: CustomSet;
}

/** Every token the look sets (the same list build-palettes.mts writes per look). */
export const HUE_NAMES = ["wine", "blue", "green", "orange", "violet", "magenta", "ochre", "sky", "olive", "slate"] as const;
export const TOKEN_KEYS: readonly string[] = [
  "paper", "panel", "raised", "ink", "muted", "faint", "line", "accent", "accent-ink", "accent-soft", "accent-text", "glow", "glow-soft", "trad", "trad-soft", "heard",
  ...HUE_NAMES.flatMap((n) => [`t-${n}`, `t-${n}-soft`, `t-${n}-on`]),
];
/** The tokens globals.css maps to Tailwind colours (--color-*: var(--*)), so a scoped preview sets those too. */
export const COLOR_MAPPED = ["paper", "panel", "raised", "ink", "muted", "faint", "line", "accent", "accent-ink", "accent-soft", "trad", "trad-soft", "heard", "accent-text", "glow", "glow-soft"];
export type Tokens = Record<string, string>;
/**
 * The derivation's version, stored beside the tokens (settings.ts customTokensV). Bump it when deriveTokens changes:
 * saved tokens from an older version are derived again from the picks on load (the pre-paint script still shows the
 * old ones for that first paint, which are valid colours, just from the older rules).
 */
export const CUSTOM_TOKENS_V = 2; // (2, Dec 23: grey and faint text also read on the accent and glow tints)
/** Group chat colours that globals.css sets per light/dark (:root and .dark), not per look: Custom sets them from its
 * own page, so a dark "light" set gets the dark ones. */
export const PAGE_EXTRAS = {
  light: { whisper: "#b0236e", "name-l": "36%" },
  dark: { whisper: "#f472b6", "name-l": "70%" },
} as const;
export interface CustomTokens {
  light: Tokens;
  dark: Tokens;
}

/* ---------- validation ---------- */

/** Strictly #rrggbb, lower case (what is stored and applied). */
export const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/.test(v);
/** What a reader typed in a hex field, as #rrggbb, or null: "#AbC", "abc", "aabbcc" and "#AABBCC" all work. */
export function parseHexInput(v: string): string | null {
  const s = v.trim().toLowerCase().replace(/^#/, "");
  if (/^[0-9a-f]{6}$/.test(s)) return `#${s}`;
  if (/^[0-9a-f]{3}$/.test(s)) return `#${s[0]}${s[0]}${s[1]}${s[1]}${s[2]}${s[2]}`;
  return null;
}
const cleanSet = (v: unknown): CustomSet | null => {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  return PICK_KEYS.every((k) => isHex(o[k])) ? (Object.fromEntries(PICK_KEYS.map((k) => [k, o[k]])) as CustomSet) : null;
};
/** A saved custom palette, or null when anything in it is missing or not strictly #rrggbb. */
export function cleanCustomPalette(v: unknown): CustomPalette | null {
  if (!v || typeof v !== "object") return null;
  const light = cleanSet((v as { light?: unknown }).light);
  const dark = cleanSet((v as { dark?: unknown }).dark);
  return light && dark ? { light, dark } : null;
}
const cleanTokenSet = (v: unknown): Tokens | null => {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  return TOKEN_KEYS.every((k) => isHex(o[k])) ? Object.fromEntries(TOKEN_KEYS.map((k) => [k, o[k] as string])) : null;
};
/** A saved derived token map, or null unless it has every token, each strictly #rrggbb. */
export function cleanCustomTokens(v: unknown): CustomTokens | null {
  if (!v || typeof v !== "object") return null;
  const light = cleanTokenSet((v as { light?: unknown }).light);
  const dark = cleanTokenSet((v as { dark?: unknown }).dark);
  return light && dark ? { light, dark } : null;
}

/* ---------- "Start from" ---------- */

export type PresetId = keyof typeof PRESET_PICKS;
/**
 * More places to start, only in this editor (my brother, hub e3012803: "another 6 more additional color options ...
 * a scarlet/gold, 5 more others you suggest"). Each passes checkTokens in light and dark as written.
 */
const MORE_PICKS = {
  scarlet: { light: { paper: "#fbf6ef", ink: "#24150f", accent: "#a3141f", panel: "#f4e9dc", glow: "#a86b00" }, dark: { paper: "#170d0c", ink: "#efe2d4", accent: "#f0727a", panel: "#221413", glow: "#e3b341" } },
  forest: { light: { paper: "#f6f7f1", ink: "#1a2119", accent: "#2f6b3a", panel: "#ebeee2", glow: "#8a5a12" }, dark: { paper: "#0e140f", ink: "#dfe7dc", accent: "#86c99a", panel: "#151d16", glow: "#d9a855" } },
  ocean: { light: { paper: "#f4f8fa", ink: "#14202a", accent: "#0b5f8a", panel: "#e6eff4", glow: "#00777a" }, dark: { paper: "#0a1219", ink: "#dbe6ee", accent: "#6cb8e6", panel: "#111c25", glow: "#4fd1c5" } },
  lavender: { light: { paper: "#f9f7fb", ink: "#1f1a26", accent: "#6a3fa0", panel: "#efebf5", glow: "#a2466b" }, dark: { paper: "#121018", ink: "#e5e0ee", accent: "#bca2ec", panel: "#1a1722", glow: "#ee9ab8" } },
  desert: { light: { paper: "#faf4ec", ink: "#271c14", accent: "#a2471f", panel: "#f2e6d6", glow: "#6d6a10" }, dark: { paper: "#18110c", ink: "#eee2d3", accent: "#f09a6b", panel: "#221912", glow: "#cfc46a" } },
  royal: { light: { paper: "#f7f7fb", ink: "#151a2e", accent: "#283c9c", panel: "#eaebf4", glow: "#9a6a00" }, dark: { paper: "#0c0e18", ink: "#dfe2f0", accent: "#9fb0ff", panel: "#141726", glow: "#e8c25a" } },
} as const;
export type StartId = PresetId | keyof typeof MORE_PICKS;
export const START_FROM: readonly { id: StartId; name: string }[] = [
  { id: "warm", name: "Warm" },
  { id: "calm", name: "Calm" },
  { id: "classic", name: "Classic" },
  { id: "sepia", name: "Sepia" },
  { id: "night", name: "Night" },
  { id: "olive", name: "Olive Umber" },
  { id: "seashell", name: "Seashell" },
  { id: "scarlet", name: "Scarlet & gold" },
  { id: "forest", name: "Forest" },
  { id: "ocean", name: "Ocean" },
  { id: "lavender", name: "Lavender" },
  { id: "desert", name: "Desert" },
  { id: "royal", name: "Royal blue" },
];
/** A "Start from" choice's five picks, light and dark, as a fresh custom palette. */
export const startFromPalette = (id: StartId): CustomPalette => {
  const p = id in MORE_PICKS ? MORE_PICKS[id as keyof typeof MORE_PICKS] : PRESET_PICKS[id as PresetId];
  return { light: { ...p.light }, dark: { ...p.dark } };
};
/** A preset look's five picks, light and dark, as a fresh custom palette. */
export const presetPalette = (id: PresetId): CustomPalette => ({ light: { ...PRESET_PICKS[id].light }, dark: { ...PRESET_PICKS[id].dark } });
/** What the editor starts with when nothing is saved: Warm. */
export const DEFAULT_CUSTOM: CustomPalette = presetPalette("warm");

/* ---------- deriving the rest ---------- */

const clampL = (L: number) => Math.min(0.995, Math.max(0.005, L));
/** Whether a page colour is dark (white text reads better on it than black). */
export const isDarkPage = (paper: string) => contrast(paper, "#ffffff") > contrast(paper, "#000000");
const TEXT = 4.6; // WCAG AA is 4.5: a hair over, so rounding never lands under

/**
 * A tint for a selected pill or a highlight: a step from the page toward the text, in the given hue, then back toward
 * the page (and past it) until the text still reads on it.
 */
function tintOf(paper: string, ink: string, h: number, C: number, dark: boolean): string {
  const P = hexToOklch(paper);
  let L = clampL(P[0] + (dark ? 0.1 : -0.035));
  let x = hex([L, C, h]);
  for (let i = 0; i < 60 && contrast(ink, x) < TEXT; i++) {
    L = clampL(L + (dark ? -0.005 : 0.005));
    x = hex([L, C, h]);
  }
  return x;
}

/** The tokens the readability check needs (everything but the ten tradition hues: quick enough for every drag). */
export function deriveCore(set: CustomSet): Tokens {
  const { paper, ink, accent, panel, glow } = set;
  const dark = isDarkPage(paper);
  const toward = dark ? "light" : "dark";
  const P = hexToOklch(paper),
    Pn = hexToOklch(panel),
    I = hexToOklch(ink),
    A = hexToOklch(accent),
    G = hexToOklch(glow);
  const t: Tokens = { paper, panel, ink, accent, glow };
  // raised (a card on a card, menus): on a light page a step lighter than the page; on a dark page a step above the card
  t.raised = dark ? hex([clampL(Pn[0] + 0.035), Pn[1], Pn[2]]) : hex([clampL(Math.max(P[0], Pn[0]) + 0.02), P[1] * 0.5, P[2]]);
  t.line = hex([clampL(dark ? Math.max(P[0], Pn[0]) + 0.1 : Math.min(P[0], Pn[0]) - 0.07), Math.min(P[1] + 0.008, 0.03), P[2]]);
  const surf = [t.paper, t.panel, t.raised];
  // grey and faint text: the dimmest text-hued colour that reads on every surface (grey aims between the text and AA)
  const tc = Math.min(I[1], 0.04);
  const mutedTarget = Math.max(TEXT, Math.min(7, (Math.min(...surf.map((s) => contrast(ink, s))) + TEXT) / 2));
  // the accent's tint, its button label (white or a deep shade of it, whichever reads better) and its small-text form
  t["accent-soft"] = tintOf(paper, ink, A[2], Math.min(A[1], dark ? 0.05 : 0.035), dark);
  const deep = hex([0.17, Math.min(0.04, A[1]), A[2]]);
  t["accent-ink"] = contrast("#ffffff", accent) >= contrast(deep, accent) ? "#ffffff" : deep;
  t["accent-text"] = passes(accent, [...surf, t["accent-soft"]], TEXT) ? accent : solveSafe(A[2], A[1], toward, (x) => passes(x, [...surf, t["accent-soft"]], TEXT));
  // the highlights: the "today" ring is the pick; its tint (a highlighted verse), the traditions row, "heard"
  t["glow-soft"] = tintOf(paper, ink, G[2], Math.min(G[1], dark ? 0.045 : 0.035), dark);
  t["trad-soft"] = t["glow-soft"];
  t.trad = solveSafe(G[2], Math.max(G[1], 0.08), toward, (x) => passes(x, [...surf, t["trad-soft"]], TEXT) && contrast(paper, x) >= TEXT);
  t.heard = solveSafe(175, 0.08, toward, (x) => passes(x, surf, dark ? 4 : 3.4));
  // grey and faint text: also AA on the two tints (a selected or highlighted row; a11y pass, Dec 23)
  const tints = [t["accent-soft"], t["glow-soft"]];
  t.muted = solveSafe(I[2], tc, toward, (x) => passes(x, surf, mutedTarget) && passes(x, tints, TEXT));
  t.faint = solveSafe(I[2], tc, toward, (x) => passes(x, [...surf, ...tints], TEXT));
  return t;
}

/** Tradition hues as OKLCH angles (build-palettes.mts HUES). */
const HUE_ANGLES: Record<(typeof HUE_NAMES)[number], { h: number; chroma?: number }> = {
  wine: { h: 12 }, blue: { h: 262 }, green: { h: 162 }, orange: { h: 45 }, violet: { h: 298 },
  magenta: { h: 332 }, ochre: { h: 80 }, sky: { h: 232 }, olive: { h: 125 }, slate: { h: 255, chroma: 0.035 },
};

/** Every token for one mode's five picks: the core, plus the ten tradition hues re-solved for this background. */
export function deriveTokens(set: CustomSet): Tokens {
  const t = deriveCore(set);
  const dark = isDarkPage(set.paper);
  const toward = dark ? "light" : "dark";
  const surf = [t.paper, t.panel, t.raised];
  const P = hexToOklch(t.paper);
  const C = dark ? 0.1 : 0.13;
  const softL = clampL(P[0] + (dark ? 0.105 : -0.026));
  // each hue's tint, label colour and check, worked out once per hue (not once per candidate the solver tries)
  const hues = HUE_NAMES.map((n) => {
    const { h, chroma } = HUE_ANGLES[n];
    const cc = chroma ?? C;
    const soft = hex([softL, cc === C ? 0.032 : 0.012, h]);
    const on = dark ? hex([0.2, 0.04, h]) : "#ffffff";
    const against = [...surf, soft];
    return { n, h, cc, soft, on, ok: (x: string) => passes(x, against, TEXT) && contrast(on, x) >= TEXT };
  });
  // one shared lightness (the strictest hue's) so no tradition looks heavier than another, as in the preset looks
  const each = hues.map(({ h, cc, ok }) => lum(solveSafe(h, cc, toward, ok)));
  const target = dark ? Math.max(...each) : Math.min(...each);
  for (const { n, h, cc, soft, on, ok } of hues) {
    // the first lightness at least as far from the page as the shared one that passes for this hue
    t[`t-${n}`] = solveSafe(h, cc, toward, (y) => (dark ? lum(y) >= target - 1e-9 : lum(y) <= target + 1e-9) && ok(y));
    t[`t-${n}-soft`] = soft;
    t[`t-${n}-on`] = on;
  }
  return Object.fromEntries(TOKEN_KEYS.map((k) => [k, t[k]])); // (in the CSS blocks' order)
}

/** Both modes' tokens (what settings.ts stores beside the picks, for the pre-paint script). */
export const deriveAll = (p: CustomPalette): CustomTokens => ({ light: deriveTokens(p.light), dark: deriveTokens(p.dark) });

/* ---------- the readability guard ---------- */

export interface Check {
  id: string;
  /** Plain name for the badge: "Hard to read: <label>". */
  label: string;
  fg: string;
  bg: readonly string[];
  min: number;
}
/** The key pairs (WCAG AA: 4.5:1 for text, 3:1 for the highlight ring). */
export const CHECKS: readonly Check[] = [
  { id: "text", label: "Text", fg: "ink", bg: ["paper"], min: 4.5 },
  { id: "cards", label: "Text on Cards", fg: "ink", bg: ["panel", "raised"], min: 4.5 },
  { id: "muted", label: "Grey text", fg: "muted", bg: ["paper", "panel", "raised", "accent-soft", "glow-soft"], min: 4.5 },
  { id: "faint", label: "Faint text", fg: "faint", bg: ["paper", "panel", "raised", "accent-soft", "glow-soft"], min: 4.5 },
  { id: "links", label: "Links", fg: "accent", bg: ["paper", "panel"], min: 4.5 },
  { id: "accent-text", label: "Accent text", fg: "accent-text", bg: ["paper", "panel", "raised", "accent-soft"], min: 4.5 },
  { id: "button", label: "Button labels", fg: "accent-ink", bg: ["accent"], min: 4.5 },
  { id: "highlight", label: "Highlights", fg: "glow", bg: ["paper"], min: 3 },
  { id: "highlighted", label: "Highlighted text", fg: "ink", bg: ["glow-soft"], min: 4.5 },
];
export interface CheckResult {
  id: string;
  label: string;
  /** The worst ratio over its backgrounds, and which background that was. */
  ratio: number;
  worst: string;
  min: number;
  pass: boolean;
}
export function checkTokens(t: Tokens): CheckResult[] {
  return CHECKS.map((c) => {
    let ratio = Infinity,
      worst = c.bg[0];
    for (const b of c.bg) {
      const r = contrast(t[c.fg], t[b]);
      if (r < ratio) [ratio, worst] = [r, b];
    }
    return { id: c.id, label: c.label, ratio, worst, min: c.min, pass: ratio >= c.min };
  });
}
export const checkSet = (set: CustomSet) => checkTokens(deriveCore(set));

/**
 * Which picks to nudge for a failing check, in order: the colour at fault as the reader would see it first, then the
 * surface behind it (a mid-tone background leaves no colour that reads on it, so the background has to move).
 */
function culprits(r: CheckResult, set: CustomSet): PickKey[] {
  const surface: PickKey = r.worst === "paper" ? "paper" : r.worst === "panel" ? "panel" : isDarkPage(set.paper) ? "panel" : "paper";
  switch (r.id) {
    case "text":
      return ["ink", "paper"];
    case "cards":
      return ["panel", "ink"];
    case "links":
    case "accent-text":
      return ["accent", surface === "panel" ? "panel" : "paper"];
    case "button":
      return ["accent"];
    case "highlight":
      return ["glow", "paper"];
    case "highlighted":
      return ["glow", "ink", "paper"];
    default:
      // grey or faint text short: no text colour reads on that surface, so the surface moves (raised follows the page on
      // a light page and the cards on a dark one)
      return [surface];
  }
}

/**
 * The smallest lightness step (either way, hue kept) that makes `ok` true, or null. Steps are 0.01 of lightness; each
 * direction is searched coarsely (every 8th step) to find the first passing step, then bisected inside that stretch,
 * so a pick costs about 30 checks instead of 200. The closer of the two directions wins (lighter on a tie).
 */
function nudge(s: CustomSet, key: PickKey, ok: (cand: CustomSet) => boolean): CustomSet | null {
  const [L, C, h] = hexToOklch(s[key]);
  const at = (dir: number, step: number) => ({ ...s, [key]: hex([L + dir * step * 0.01, C, h]) });
  const COARSE = 8;
  const first = (dir: number): number | null => {
    const max = Math.floor((dir > 0 ? 1 - L : L) * 100 + 1e-9); // steps that stay inside 0..1
    if (max < 1) return null;
    let lo = 0; // a step known not to pass (0 = the colour as it is)
    for (let hi = Math.min(COARSE, max); ; hi = Math.min(hi + COARSE, max)) {
      if (ok(at(dir, hi))) {
        // the first passing step in (lo, hi]: bisect (it passes at hi)
        while (hi - lo > 1) {
          const mid = (lo + hi) >> 1;
          if (ok(at(dir, mid))) hi = mid;
          else lo = mid;
        }
        return hi;
      }
      if (hi === max) return null;
      lo = hi;
    }
  };
  const up = first(1);
  const down = first(-1);
  if (up !== null && (down === null || up <= down)) return at(1, up);
  return down !== null ? at(-1, down) : null;
}

/**
 * "Fix contrast": nudges the offending colour's lightness (keeping its hue) by the smallest step that makes its check
 * pass without breaking one that passed, check by check, until everything reads (or nothing more can be done). When the
 * colour at fault can't get there alone, the surface behind it moves. A readable set is left as it is.
 */
export function fixContrast(set: CustomSet): CustomSet {
  let s = { ...set };
  if (checkSet(s).every((r) => r.pass)) return s;
  // A mid-tone background or card leaves almost no colour that reads on it: first move it toward the page's own end
  // (lighter on a light page, darker on a dark one) until some text colour can reach 7:1 on it.
  const dark = isDarkPage(s.paper);
  for (const k of ["paper", "panel"] as const) {
    const [L, C, h] = hexToOklch(s[k]);
    const best = (x: string) => Math.max(contrast(x, "#ffffff"), contrast(x, "#000000"));
    for (let i = 1; i <= 100 && best(s[k]) < 7; i++) s = { ...s, [k]: hex([clampL(L + (dark ? -i : i) * 0.01), C, h]) };
  }
  for (let round = 0; round < 24; round++) {
    const results = checkSet(s);
    const failing = results.filter((r) => !r.pass);
    if (!failing.length) return s;
    const passed = new Set(results.filter((r) => r.pass).map((r) => r.id));
    let next: CustomSet | null = null;
    for (const f of failing) {
      const fixes = (c: CustomSet) => checkSet(c).find((x) => x.id === f.id)!.pass;
      const keeps = (c: CustomSet) => {
        const r = checkSet(c);
        return r.find((x) => x.id === f.id)!.pass && r.every((x) => x.pass || !passed.has(x.id));
      };
      const keys = culprits(f, s);
      for (const k of keys) if (!next) next = nudge(s, k, keeps);
      // nothing fixes it cleanly: the smallest fix of the colour at fault, even if another pair needs fixing next
      if (!next) for (const k of keys) if (!next) next = nudge(s, k, fixes);
      if (next) break;
    }
    if (!next) return s;
    s = next;
  }
  return s;
}

/* ---------- applying ---------- */

/** CSS custom properties for a token map: --name, and --color-name where globals.css maps one (for a scoped preview). */
export function tokenVars(t: Tokens, withColorNames = false): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of TOKEN_KEYS) if (t[k]) out[`--${k}`] = t[k];
  if (withColorNames) for (const k of COLOR_MAPPED) if (t[k]) out[`--color-${k}`] = t[k];
  return out;
}

/**
 * For the pre-paint script: a statement that copies the saved tokens for the mode onto <html> (inline custom
 * properties win over every look's CSS block) and sets the colour scheme. `s` names the parsed settings and `d` the
 * dark boolean, which only picks the set: whether the page shows dark (the dark class, color-scheme, the group chat
 * colours) follows the set's own Background (isDarkPage), so a dark "light" set gets the dark rules. Only the known
 * token names are applied, each value strictly #rrggbb. Keep alike with custom-look.ts applyCustomLook.
 */
export const customTokensJs = (s: string, d: string) =>
  `var ct=${s}.customTokens&&${s}.customTokens[${d}?"dark":"light"],cs=document.documentElement.style,hx=/^#[0-9a-f]{6}$/;if(ct){for(var k in ct)if(${JSON.stringify(TOKEN_KEYS)}.indexOf(k)>=0&&hx.test(ct[k]))cs.setProperty("--"+k,ct[k]);var pd=${d};if(hx.test(ct.paper)){var pl=0;for(var i=0;i<3;i++){var v=parseInt(ct.paper.substr(1+2*i,2),16)/255;pl+=(v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4))*[0.2126,0.7152,0.0722][i]}pd=1.05/(pl+0.05)>(pl+0.05)/0.05}document.documentElement.classList.toggle("dark",pd);var px=pd?${JSON.stringify(PAGE_EXTRAS.dark)}:${JSON.stringify(PAGE_EXTRAS.light)};for(var e in px)cs.setProperty("--"+e,px[e]);cs.colorScheme=pd?"dark":"light"}`;
