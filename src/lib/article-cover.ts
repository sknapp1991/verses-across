/**
 * An article's cover picture (docs/articles-review.md, 9; docs/articles-covers.md): a small generative drawing.
 *
 * - Each VOLUME has its own motif (Pillars: columns; Bestiary: a trail of footprints; Flora: leaves and petals;
 *   Cosmos: orbits; Numbers: polygons; Figures: arches; Narratives: waves; Practices: flames; Theology: overlapping
 *   circles; Last things: a horizon). Unknown or missing volume: the overlapping circles.
 * - The colours are the traditions the article compares (its first four), so the palette says "who is in the room".
 * - Each ARTICLE gets its own variation from its slug (count, layout, rotation, scale, a faint texture), always the
 *   same for the same slug: every card is its own, and still recognisably from its volume.
 * Abstract on purpose (no figures, no one faith's symbols over another's).
 *
 * One drawing, two uses: inline SVG on the /articles cards (with the site's theme colours for the ground and the
 * faint lines, so it fits all six looks, light and dark) and, at build time, the article's 1200×630 share picture
 * (scripts/build-article-og.tsx → public/og/articles/<slug>.png). No runtime calls, no image services.
 */

/** A colour per tradition (data, like the bookcase's bindings): soft enough to overlap. Others get one by name. */
export const TRADITION_COLOURS: Record<string, string> = {
  Judaism: "#2f5d9e",
  Christianity: "#a23b3b",
  Islam: "#1f7a4d",
  Hinduism: "#e06c1f",
  Buddhism: "#c08a1e",
  Taoism: "#0f766e",
  Confucianism: "#6d28d9",
  Philosophy: "#5b6b82",
  Psychology: "#be185d",
  "Greek religion": "#3b6fd4",
  "Mesopotamian religion": "#9a6b3f",
};
const SPARE = ["#7a5a2a", "#3c6e71", "#8a4f7d", "#4f6d3a", "#9b4a2c"];

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 17);
export const traditionColour = (t: string) => TRADITION_COLOURS[t] ?? SPARE[hash(t) % SPARE.length];

/** The circles' colours: the article's first four traditions (at least one). */
export const coverColours = (traditions: string[]) => (traditions.length ? traditions.slice(0, 4) : ["Philosophy"]).map(traditionColour);

/** The motif each volume draws (src/lib/articles.ts VOLUMES). */
export const VOLUME_MOTIF: Record<number, Motif> = {
  1: "pillars",
  2: "tracks",
  3: "leaves",
  4: "orbits",
  5: "polygons",
  6: "arches",
  7: "waves",
  8: "flames",
  9: "circles",
  10: "horizon",
};
export type Motif = "pillars" | "tracks" | "leaves" | "orbits" | "polygons" | "arches" | "waves" | "flames" | "circles" | "horizon";
export const motifOf = (volume?: number): Motif => (volume && VOLUME_MOTIF[volume]) || "circles";

const n2 = (x: number) => Math.round(x * 10) / 10;
/** an opacity, to two decimals */
const o2 = (x: number) => Math.round(x * 100) / 100;

/** A small seeded random (mulberry32): the same slug always draws the same picture. */
function seeded(seed: number) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** a number in [a, b) */
    range: (a: number, b: number) => a + next() * (b - a),
    /** a whole number in [a, b] */
    int: (a: number, b: number) => a + Math.floor(next() * (b - a + 1)),
  };
}
type Rand = ReturnType<typeof seeded>;

type Ctx = {
  w: number;
  h: number;
  /** the shorter and longer sides, and whether the picture stands up (the share picture's side panel) */
  S: number;
  L: number;
  tall: boolean;
  cols: string[];
  alpha: number;
  ground: string;
  ring: string;
  r: Rand;
  /** a fill in the i-th tradition's colour */
  fill: (i: number, a?: number) => string;
  /** a point along the long side (0–1) and across the short side (0–1) */
  at: (along: number, across: number) => [number, number];
};

const P = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${n2(x)} ${n2(y)}`).join("");
const deg = (rad: number) => (rad * 180) / Math.PI;
const tr = (x: number, y: number, rot = 0) => `translate(${n2(x)} ${n2(y)})${rot ? ` rotate(${n2(rot)})` : ""}`;

/** 1 Pillars of the Soul: columns on a ground line, some with domes, fluted. */
function pillars(c: Ctx) {
  const { w, h, r } = c;
  const n = c.tall ? r.int(3, 5) : r.int(3, 6);
  const span = w * r.range(0.62, 0.8);
  const slot = span / n;
  const cw = Math.min(slot * (c.tall ? r.range(0.52, 0.66) : r.range(0.42, 0.58)), h * 0.32);
  const x0 = (w - span) / 2 + (r.next() - 0.5) * (w - span) * 0.8;
  const base = h * 0.88;
  const domes = r.next() < 0.4;
  let out = `<line x1="0" y1="${n2(base)}" x2="${w}" y2="${n2(base)}" style="stroke:${c.ring};stroke-width:${n2(h / 90)}"/>`;
  for (let i = 0; i < n; i++) {
    const x = x0 + slot * i + (slot - cw) / 2;
    const top = h * r.range(0.18, 0.55);
    const cap = cw * 0.26;
    out += `<rect x="${n2(x)}" y="${n2(top)}" width="${n2(cw)}" height="${n2(base - top)}" ${c.fill(i)}/>`;
    out += domes
      ? `<path d="M${n2(x)} ${n2(top)}A${n2(cw / 2)} ${n2(cw / 2)} 0 0 1 ${n2(x + cw)} ${n2(top)}Z" ${c.fill(i)}/>`
      : `<rect x="${n2(x - cw * 0.18)}" y="${n2(top - cap)}" width="${n2(cw * 1.36)}" height="${n2(cap)}" rx="${n2(cap / 3)}" ${c.fill(i)}/>`;
    out += `<rect x="${n2(x - cw * 0.14)}" y="${n2(base - cap * 0.8)}" width="${n2(cw * 1.28)}" height="${n2(cap * 0.8)}" ${c.fill(i)}/>`;
    // fluting: two thin grooves in the ground's colour
    for (const f of [0.34, 0.66]) {
      const fx = x + cw * f;
      out += `<line x1="${n2(fx)}" y1="${n2(top + cap * 0.6)}" x2="${n2(fx)}" y2="${n2(base - cap * 1.3)}" style="stroke:${c.ground};stroke-opacity:0.45;stroke-width:${n2(cw / 14)}"/>`;
    }
  }
  return out;
}

/** A gentle curve along the long side: its point and direction at t. */
function curve(c: Ctx, amp: number, freq: number, phase: number) {
  return (t: number, off = 0): { x: number; y: number; a: number } => {
    const across = (t2: number) => 0.5 + amp * Math.sin(2 * Math.PI * freq * t2 + phase);
    const along = (t2: number) => 0.06 + 0.88 * t2;
    const [x1, y1] = c.at(along(t), across(t));
    const [x2, y2] = c.at(along(t + 0.001), across(t + 0.001));
    const a = Math.atan2(y2 - y1, x2 - x1);
    return { x: x1 - Math.sin(a) * off, y: y1 + Math.cos(a) * off, a };
  };
}

/** 2 The Sacred Bestiary: a winding trail of paw prints. */
function tracks(c: Ctx) {
  const { r } = c;
  const path = curve(c, r.range(0.1, 0.2), r.range(0.5, 1.3), r.range(0, Math.PI * 2));
  const m = r.int(5, 8);
  const s = Math.min(c.S * r.range(0.15, 0.19), (c.L * 0.88) / (m * 1.7));
  const line = P(Array.from({ length: 33 }, (_, i) => { const p = path(i / 32); return [p.x, p.y] as [number, number]; }));
  let out = `<path d="${line}" style="fill:none;stroke:${c.ring};stroke-width:${n2(s / 7)};stroke-dasharray:${n2(s / 3)} ${n2(s / 3)}"/>`;
  const toes = r.next() < 0.5 ? [-58, -20, 20, 58] : [-45, 0, 45];
  for (let i = 0; i < m; i++) {
    const p = path((i + 0.5) / m, (i % 2 ? 1 : -1) * s * 0.75);
    const rot = deg(p.a) + 90 + r.range(-12, 12);
    let print = `<ellipse cx="0" cy="${n2(s * 0.25)}" rx="${n2(s * 0.46)}" ry="${n2(s * 0.38)}" ${c.fill(i)}/>`;
    for (const t of toes) {
      const ra = ((t - 90) * Math.PI) / 180;
      print += `<circle cx="${n2(Math.cos(ra) * s * 0.66)}" cy="${n2(Math.sin(ra) * s * 0.66 + s * 0.05)}" r="${n2(s * 0.17)}" ${c.fill(i)}/>`;
    }
    out += `<g transform="${tr(p.x, p.y, rot)}">${print}</g>`;
  }
  return out;
}

const leaf = (l: number, wd: number) => `M0 0Q${n2(l * 0.45)} ${n2(-wd)} ${n2(l)} 0Q${n2(l * 0.45)} ${n2(wd)} 0 0Z`;

/** 3 Sacred Flora & Harvest: a sprig of leaves, or a few flowers. */
function leaves(c: Ctx) {
  const { r } = c;
  if (r.next() < 0.55) {
    const path = curve(c, r.range(0.05, 0.14), r.range(0.4, 1), r.range(0, Math.PI * 2));
    const stem = P(Array.from({ length: 33 }, (_, i) => { const p = path(i / 32); return [p.x, p.y] as [number, number]; }));
    let out = `<path d="${stem}" style="fill:none;stroke:${c.cols[0]};stroke-opacity:${c.alpha};stroke-width:${n2(c.S / 50)};stroke-linecap:round"/>`;
    const m = r.int(6, 10);
    const l = Math.min(c.S * r.range(0.3, 0.4), (c.L * 0.88 * 2) / m);
    for (let i = 0; i < m; i++) {
      const p = path((i + 0.5) / m);
      const side = i % 2 ? 1 : -1;
      const rot = deg(p.a) + side * r.range(40, 65);
      out += `<path d="${leaf(l * r.range(0.8, 1.1), l * r.range(0.22, 0.32))}" transform="${tr(p.x, p.y, rot)}" ${c.fill(i)}/>`;
    }
    return out;
  }
  const k = r.int(1, 3);
  let out = "";
  for (let j = 0; j < k; j++) {
    const R = c.S * (k === 1 ? 0.4 : r.range(0.26, 0.36));
    const [cx, cy] = c.at((j + 0.5) / k * 0.8 + 0.1 + r.range(-0.04, 0.04), r.range(0.4, 0.6));
    const p = r.int(5, 8);
    const turn = r.range(0, 360);
    for (let i = 0; i < p; i++) {
      out += `<path d="${leaf(R, R * 0.3)}" transform="${tr(cx, cy, turn + (360 / p) * i)}" ${c.fill(j + (i % 2) * (c.cols.length > 2 ? 1 : 0))}/>`;
    }
    out += `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(R * 0.16)}" ${c.fill(j + 1, Math.min(1, c.alpha + 0.2))}/>`;
  }
  return out;
}

/** 4 Elements, Cosmos & Geography: tilted orbits, a centre, planets, a few stars. */
function orbits(c: Ctx) {
  const { r } = c;
  const [cx, cy] = c.at(r.range(0.3, 0.7), r.range(0.42, 0.58));
  const tilt = r.range(0.28, 0.5);
  const rot = (c.tall ? 90 : 0) + r.range(-14, 14);
  const k = r.int(2, 4);
  let out = "";
  let planets = "";
  for (let i = 0; i < k; i++) {
    const rx = c.L * (0.14 + i * (0.3 / k));
    out += `<ellipse cx="0" cy="0" rx="${n2(rx)}" ry="${n2(rx * tilt)}" style="fill:none;stroke:${c.ring};stroke-width:${n2(c.S / 90)}"/>`;
    const t = r.range(0, Math.PI * 2);
    planets += `<circle cx="${n2(Math.cos(t) * rx)}" cy="${n2(Math.sin(t) * rx * tilt)}" r="${n2(c.S * r.range(0.05, 0.1))}" ${c.fill(i + 1)}/>`;
  }
  out = `<g transform="${tr(cx, cy, rot)}">${out}<circle cx="0" cy="0" r="${n2(c.S * r.range(0.14, 0.2))}" ${c.fill(0)}/>${planets}</g>`;
  const stars = r.int(5, 9);
  for (let i = 0; i < stars; i++) {
    const [sx, sy] = c.at(r.next(), r.next());
    const s = c.S * r.range(0.015, 0.035);
    out += `<path d="M0 ${n2(-s * 2)}L${n2(s * 0.5)} ${n2(-s * 0.5)}L${n2(s * 2)} 0L${n2(s * 0.5)} ${n2(s * 0.5)}L0 ${n2(s * 2)}L${n2(-s * 0.5)} ${n2(s * 0.5)}L${n2(-s * 2)} 0L${n2(-s * 0.5)} ${n2(-s * 0.5)}Z" transform="${tr(sx, sy)}" ${c.fill(i, c.alpha * 0.8)}/>`;
  }
  return out;
}

const polygon = (sides: number, R: number) =>
  P(Array.from({ length: sides }, (_, i) => [Math.cos((2 * Math.PI * i) / sides - Math.PI / 2) * R, Math.sin((2 * Math.PI * i) / sides - Math.PI / 2) * R] as [number, number])) + "Z";

/** 5 Sacred Numbers, Geometry & Objects: overlapping regular polygons over a faint construction figure. */
function polygons(c: Ctx) {
  const { r } = c;
  const n = Math.max(2, Math.min(5, c.cols.length + r.int(0, 1)));
  const R = Math.min(c.S * r.range(0.3, 0.38), (c.L * 0.8) / (2 + (n - 1) * 1.15));
  const step = R * r.range(1.0, 1.3);
  const start = 0.5 - (step * (n - 1)) / 2 / c.L;
  const [gx, gy] = c.at(r.range(0.3, 0.7), 0.5);
  const gs = r.int(3, 8);
  let out = `<g transform="${tr(gx, gy, r.range(0, 60))}"><circle cx="0" cy="0" r="${n2(c.S * 0.46)}" style="fill:none;stroke:${c.ring};stroke-width:${n2(c.S / 110)}"/><path d="${polygon(gs, c.S * 0.46)}" style="fill:none;stroke:${c.ring};stroke-width:${n2(c.S / 110)}"/></g>`;
  const first = r.int(3, 6);
  for (let i = 0; i < n; i++) {
    const [x, y] = c.at(start + (i * step) / c.L, 0.5 + r.range(-0.08, 0.08));
    const sides = 3 + ((first - 3 + i * r.int(1, 2)) % 6);
    out += `<path d="${polygon(sides, R * (sides === 3 ? 1.12 : 1))}" transform="${tr(x, y, r.range(-20, 20))}" ${c.fill(i)}/>`;
  }
  return out;
}

/** 6 Archetypal Figures & Roles: a row of doorways (round or pointed arches) on a ground line. */
function arches(c: Ctx) {
  const { w, h, r } = c;
  const n = r.int(3, 5);
  const span = w * r.range(0.6, 0.82);
  const slot = span / n;
  const aw = Math.min(slot * r.range(0.7, 0.9), h * 0.55);
  const x0 = (w - span) / 2 + (r.next() - 0.5) * (w - span) * 0.8;
  const base = h * 0.9;
  const pointed = r.next() < 0.45;
  const shape = (x: number, wd: number, top: number) => {
    const rr = wd / 2;
    return pointed
      ? `M${n2(x)} ${n2(base)}V${n2(top + wd * 0.55)}Q${n2(x)} ${n2(top + wd * 0.12)} ${n2(x + rr)} ${n2(top)}Q${n2(x + wd)} ${n2(top + wd * 0.12)} ${n2(x + wd)} ${n2(top + wd * 0.55)}V${n2(base)}Z`
      : `M${n2(x)} ${n2(base)}V${n2(top + rr)}A${n2(rr)} ${n2(rr)} 0 0 1 ${n2(x + wd)} ${n2(top + rr)}V${n2(base)}Z`;
  };
  let out = `<line x1="0" y1="${n2(base)}" x2="${w}" y2="${n2(base)}" style="stroke:${c.ring};stroke-width:${n2(h / 90)}"/>`;
  for (let i = 0; i < n; i++) {
    const x = x0 + slot * i + (slot - aw) / 2;
    const top = Math.min(base - aw * 0.9, h * r.range(0.12, 0.45));
    out += `<path d="${shape(x, aw, top)}" ${c.fill(i)}/>`;
    const inset = aw * r.range(0.2, 0.28);
    out += `<path d="${shape(x + inset, aw - inset * 2, top + inset)}" style="fill:${c.ground};fill-opacity:0.55"/>`;
  }
  return out;
}

/** 7 Parables, Myths & Narratives: layered waves under a sun or moon. */
function waves(c: Ctx) {
  const { w, h, r } = c;
  const b = Math.max(3, Math.min(4, c.cols.length + 1));
  const top = h * r.range(0.38, 0.5);
  const gap = (h * 0.94 - top) / b;
  const sx = w * r.range(0.15, 0.85);
  let out = `<circle cx="${n2(sx)}" cy="${n2(top - c.S * 0.02 - c.S * 0.1)}" r="${n2(c.S * r.range(0.1, 0.15))}" ${c.fill(b, c.alpha * 0.75)}/>`;
  for (let i = 0; i < b; i++) {
    const y0 = top + gap * i;
    const amp = (c.tall ? w * 0.5 : h) * r.range(0.03, 0.07);
    const len = w * (c.tall ? r.range(0.5, 0.9) : r.range(0.22, 0.45));
    const ph = r.range(0, Math.PI * 2);
    const pts = Array.from({ length: 41 }, (_, j) => {
      const x = (w * j) / 40;
      return [x, y0 + amp * Math.sin((2 * Math.PI * x) / len + ph)] as [number, number];
    });
    out += `<path d="${P(pts)}L${w} ${h}L0 ${h}Z" ${c.fill(i, c.alpha * 0.8)}/>`;
  }
  return out;
}

/** 8 Sacred Practices & Rituals: candles and flames, ripples of quiet around one. */
function flames(c: Ctx) {
  const { w, h, r } = c;
  const n = r.int(3, 5);
  const span = w * r.range(0.55, 0.78);
  const slot = span / n;
  const x0 = (w - span) / 2 + (r.next() - 0.5) * (w - span) * 0.8;
  const base = h * 0.92;
  const quiet = r.int(0, n - 1);
  let out = "";
  for (let i = 0; i < n; i++) {
    const cx = x0 + slot * (i + 0.5);
    const fw = Math.min(slot * 0.5, h * 0.26);
    const candle = h * r.range(0.12, 0.32);
    const by = base - candle;
    const fh = Math.min(Math.max(h * r.range(0.3, 0.44), fw * 1.4), by - h * 0.04);
    const lean = fw * r.range(-0.35, 0.35);
    if (i === quiet) {
      for (let k = 1; k <= 3; k++) out += `<circle cx="${n2(cx)}" cy="${n2(by - fh * 0.4)}" r="${n2(fh * 0.5 + k * c.S * 0.09)}" style="fill:none;stroke:${c.ring};stroke-width:${n2(c.S / 100)}"/>`;
    }
    out += `<rect x="${n2(cx - fw * 0.3)}" y="${n2(by)}" width="${n2(fw * 0.6)}" height="${n2(candle)}" rx="${n2(fw * 0.08)}" ${c.fill(i, c.alpha * 0.45)}/>`;
    const flame = (fwid: number, fht: number) =>
      `M${n2(cx + lean)} ${n2(by - fht)}C${n2(cx + fwid * 0.9)} ${n2(by - fht * 0.45)} ${n2(cx + fwid * 0.55)} ${n2(by)} ${n2(cx)} ${n2(by)}C${n2(cx - fwid * 0.55)} ${n2(by)} ${n2(cx - fwid * 0.9)} ${n2(by - fht * 0.45)} ${n2(cx + lean)} ${n2(by - fht)}Z`;
    out += `<path d="${flame(fw / 2 + fw * 0.2, fh)}" ${c.fill(i)}/>`;
    out += `<path d="${flame(fw * 0.28, fh * 0.5)}" style="fill:${c.ground};fill-opacity:0.5"/>`;
  }
  return out;
}

/** 9 Comparative Theology & Metaphysics (and the default): overlapping circles, in a row or a cluster. */
function circles(c: Ctx, k: number) {
  const { w, h, cols } = c;
  const { tall, L: long, S: short } = c;
  const r = Math.min(short * (cols.length > 2 ? 0.3 : 0.34), (long / (2 + (cols.length - 1) * 1.05)) * 0.92);
  const cluster = cols.length >= 3 && c.r.next() < 0.5;
  if (cluster) {
    // a ring of circles meeting in the middle (three or four traditions)
    const R = Math.min(short * 0.26, long * 0.2);
    const d = R * 0.62;
    const [mx, my] = c.at(c.r.range(0.35, 0.65), 0.5);
    const turn = c.r.range(0, Math.PI * 2);
    return cols
      .map((col, i) => {
        const t = turn + (2 * Math.PI * i) / cols.length;
        return `<circle cx="${n2(mx + Math.cos(t) * d)}" cy="${n2(my + Math.sin(t) * d)}" r="${n2(R)}" style="fill:${col};fill-opacity:${o2(c.alpha)}"/>`;
      })
      .join("");
  }
  const step = r * 1.05;
  const along0 = long / 2 - (step * (cols.length - 1)) / 2;
  return cols
    .map((col, i) => {
      const off = ((((k >> (i * 3)) % 7) - 3) / 3) * r * 0.18; // a little to one side or the other
      const along = along0 + i * step;
      const [cx, cy] = tall ? [w / 2 + off, along] : [along, h / 2 + off];
      return `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" style="fill:${col};fill-opacity:${c.alpha}"/>`;
    })
    .join("");
}

/** 10 Eschatology & the Afterlife: a sun on the horizon, in bands, its rays, its reflection. */
function horizon(c: Ctx) {
  const { w, h, r } = c;
  const hy = h * r.range(0.6, 0.74);
  const cx = w * r.range(0.25, 0.75);
  const k = c.cols.length + 1;
  const R0 = Math.min(c.S * r.range(0.5, 0.62), hy * 0.92);
  let out = "";
  const rays = r.int(9, 15);
  const spread = r.range(0.85, 1);
  for (let i = 0; i < rays; i++) {
    const t = Math.PI + (Math.PI * (i + 0.5)) / rays;
    const a1 = R0 * 1.12, a2 = R0 * r.range(1.35, 1.8);
    out += `<line x1="${n2(cx + Math.cos(t) * a1 * spread)}" y1="${n2(hy + Math.sin(t) * a1)}" x2="${n2(cx + Math.cos(t) * a2 * spread)}" y2="${n2(hy + Math.sin(t) * a2)}" style="stroke:${c.ring};stroke-width:${n2(c.S / 80)};stroke-linecap:round"/>`;
  }
  for (let i = 0; i < k; i++) {
    const R = R0 * (1 - i / (k + 0.6));
    out += `<path d="M${n2(cx - R)} ${n2(hy)}A${n2(R)} ${n2(R)} 0 0 1 ${n2(cx + R)} ${n2(hy)}Z" ${c.fill(i, c.alpha * (i ? 0.85 : 0.6))}/>`;
  }
  out += `<line x1="0" y1="${n2(hy)}" x2="${w}" y2="${n2(hy)}" style="stroke:${c.ring};stroke-width:${n2(c.S / 70)}"/>`;
  const lines = r.int(3, 5);
  for (let i = 0; i < lines; i++) {
    const y = hy + ((h - hy) * (i + 1)) / (lines + 1);
    const half = R0 * (1 - i / (lines + 0.5)) * r.range(0.6, 1);
    out += `<line x1="${n2(cx - half)}" y1="${n2(y)}" x2="${n2(cx + half)}" y2="${n2(y)}" style="stroke:${c.cols[i % c.cols.length]};stroke-opacity:${o2(c.alpha * 0.55)};stroke-width:${n2(c.S / 45)};stroke-linecap:round"/>`;
  }
  return out;
}

/** The faint texture under the motif: rings, a dot grid, or fine diagonal lines (by slug). */
function texture(c: Ctx, kind: number, k: number, id: string) {
  const { w, h, r } = c;
  if (kind === 0) {
    const rx = w * (0.25 + (k % 50) / 100);
    const ry = h * (0.3 + ((k >> 6) % 40) / 100);
    return { defs: "", body: Array.from({ length: 7 }, (_, i) => `<circle cx="${n2(rx)}" cy="${n2(ry)}" r="${n2(c.S * 0.18 + i * c.S * 0.16)}" style="fill:none;stroke:${c.ring};stroke-width:${n2(c.S / 160)}"/>`).join("") };
  }
  if (kind === 1) {
    const sp = c.S / r.range(7, 10);
    return {
      defs: `<defs><pattern id="${id}" width="${n2(sp)}" height="${n2(sp)}" patternUnits="userSpaceOnUse"><circle cx="${n2(sp / 2)}" cy="${n2(sp / 2)}" r="${n2(c.S / 110)}" style="fill:${c.ring}"/></pattern></defs>`,
      body: `<rect width="${w}" height="${h}" style="fill:url(#${id})"/>`,
    };
  }
  // fine diagonal lines, as a pattern (one line drawn, tiled and turned)
  const sp = c.S / r.range(5, 8);
  const turn = r.next() < 0.5 ? 45 : -45;
  return {
    defs: `<defs><pattern id="${id}" width="${n2(sp)}" height="${n2(sp)}" patternUnits="userSpaceOnUse" patternTransform="rotate(${turn})"><line x1="${n2(sp / 2)}" y1="0" x2="${n2(sp / 2)}" y2="${n2(sp)}" style="stroke:${c.ring};stroke-width:${n2(c.S / 220)}"/></pattern></defs>`,
    body: `<rect width="${w}" height="${h}" style="fill:url(#${id})"/>`,
  };
}

/**
 * The cover as an SVG string. `ground` and `ring` may be CSS colours or var(--…) (they go in style attributes);
 * `w`×`h` is the drawing's own size (it scales to its box, cropped to fill). `volume` picks the motif (none: circles).
 */
export function coverSvg(
  a: { slug: string; traditions: string[]; volume?: number },
  o: { w: number; h: number; ground: string; ring: string; alpha?: number; px?: boolean },
) {
  const { w, h } = o;
  const cols = coverColours(a.traditions);
  const k = hash(a.slug);
  const tall = h > w;
  const motif = motifOf(a.volume);
  const alpha = o.alpha ?? 0.62;
  const c: Ctx = {
    w, h, tall, cols, alpha, ground: o.ground, ring: o.ring,
    S: Math.min(w, h),
    L: Math.max(w, h),
    r: seeded(k ^ (a.volume ?? 0) * 0x9e3779b1),
    fill: (i, al = alpha) => `style="fill:${cols[((i % cols.length) + cols.length) % cols.length]};fill-opacity:${o2(al)}"`,
    at: (along, across) => (tall ? [w * across, h * along] : [w * along, h * across]),
  };
  // the default (no volume) keeps the first covers' rings; the volumes vary their texture by slug
  const tex = texture(c, motif === "circles" && !a.volume ? 0 : c.r.int(0, 2), k, `vac${k.toString(36)}`);
  const draw: Record<Motif, () => string> = {
    pillars: () => pillars(c),
    tracks: () => tracks(c),
    leaves: () => leaves(c),
    orbits: () => orbits(c),
    polygons: () => polygons(c),
    arches: () => arches(c),
    waves: () => waves(c),
    flames: () => flames(c),
    circles: () => (a.volume ? circles(c, k) : circles({ ...c, r: { ...c.r, next: () => 1 } }, k)),
    horizon: () => horizon(c),
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${o.px ? w : "100%"}" height="${o.px ? h : "100%"}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${tex.defs}<rect width="${w}" height="${h}" style="fill:${o.ground}"/>${tex.body}<g>${draw[motif]()}</g></svg>`;
}
