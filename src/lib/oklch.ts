/**
 * OKLCH colour maths, shared by scripts/build-palettes.mts (the preset looks, at build time) and the Custom look's
 * editor (custom-palette.ts, in the browser). Pure functions: no DOM, no storage. Safari 15.6 has no oklch() in CSS, so
 * everything here ends in plain #rrggbb.
 *
 *  - every colour is a lightness L (0..1), a chroma C (colourfulness) and a hue angle h in OKLCH;
 *  - hex() turns OKLCH into #rrggbb; out of gamut it lowers the chroma (never the lightness or hue), so a solved
 *    contrast holds;
 *  - contrast() is WCAG 2's ratio, measured on the final hex;
 *  - solve() walks the lightness from one end and returns the first value that passes a test (build-palettes.mts);
 *    solveSafe() does the same in coarse-then-fine steps (fast enough to run while a colour is dragged) and never
 *    throws: when nothing passes it returns black or white, whichever end it was walking to.
 */

export type Lch = readonly [number, number, number]; // OKLCH: L 0..1, C, h degrees

export function oklchToLinear([L, C, h]: Lch): [number, number, number] {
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
export function hex(c: Lch): string {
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

/** #rrggbb -> OKLCH (the inverse of hex(); a grey gets hue 0). */
export function hexToOklch(h: string): Lch {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, B);
  let H = C < 1e-4 ? 0 : (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return [L, C, H];
}

/** WCAG 2 relative luminance and contrast ratio, on the final hex. */
export function lum(h: string) {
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
export const passes = (c: string, against: string[], min: number) => against.every((b) => contrast(c, b) >= min);

/**
 * The lightness that first meets `ok`: `toward` "dark" walks L down from 0.99 (text on a light page: the lightest
 * passing value), "light" walks up from 0.05 (text on a dark page: the dimmest passing value). Returns L and the hex.
 */
export function solve(h: number, C: number, toward: "dark" | "light", ok: (hx: string) => boolean): { L: number; hex: string } {
  for (let i = 0; i <= 940; i++) {
    const L = toward === "dark" ? 0.99 - i * 0.001 : 0.05 + i * 0.001;
    const hx = hex([L, C, h]);
    if (ok(hx)) return { L, hex: hx };
  }
  throw new Error(`no lightness passes for hue ${h}, chroma ${C}`);
}

/**
 * solve() for the browser: steps of 0.01, then back in steps of 0.001 to the first passing value. Never throws: when no
 * lightness passes, black (walking dark) or white (walking light), the most contrast there is.
 */
export function solveSafe(h: number, C: number, toward: "dark" | "light", ok: (hx: string) => boolean): string {
  const at = (i: number) => (toward === "dark" ? 0.99 - i * 0.001 : 0.05 + i * 0.001);
  for (let i = 0; i <= 940; i += 10) {
    if (!ok(hex([at(i), C, h]))) continue;
    for (let j = Math.max(0, i - 9); j < i; j++) {
      const x = hex([at(j), C, h]);
      if (ok(x)) return x;
    }
    return hex([at(i), C, h]);
  }
  return toward === "dark" ? "#000000" : "#ffffff";
}
