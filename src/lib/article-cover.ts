/**
 * An article's cover picture (docs/articles-review.md, 9): overlapping circles, one per tradition the article
 * compares, in that tradition's colour, over faint rings placed by the article's slug. Abstract on purpose (no
 * figures, no symbols of one faith over another): where the traditions meet is the site's subject.
 *
 * One drawing, two uses: inline SVG on the /articles cards (with the site's theme colours for the ground and the
 * rings, so it fits all six looks) and, at build time, the article's 1200×630 share picture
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

const n2 = (x: number) => Math.round(x * 10) / 10;

/**
 * The cover as an SVG string. `ground` and `ring` may be CSS colours or var(--…) (they go in style attributes);
 * `w`×`h` is the drawing's own size (it scales to its box, cropped to fill).
 */
export function coverSvg(a: { slug: string; traditions: string[] }, o: { w: number; h: number; ground: string; ring: string; alpha?: number; px?: boolean }) {
  const { w, h } = o;
  const cols = coverColours(a.traditions);
  const k = hash(a.slug);
  // the circles in a row along the longer side, overlapping by about half, all on the picture
  const tall = h > w;
  const [long, short] = tall ? [h, w] : [w, h];
  const r = Math.min(short * (cols.length > 2 ? 0.3 : 0.34), (long / (2 + (cols.length - 1) * 1.05)) * 0.92);
  const step = r * 1.05;
  const along0 = long / 2 - (step * (cols.length - 1)) / 2;
  // rings around a centre set by the slug: each article its own
  const rx = w * (0.25 + ((k % 50) / 100));
  const ry = h * (0.3 + (((k >> 6) % 40) / 100));
  const rings = Array.from({ length: 7 }, (_, i) => `<circle cx="${n2(rx)}" cy="${n2(ry)}" r="${n2(h * 0.18 + i * h * 0.16)}" style="fill:none;stroke:${o.ring};stroke-width:${n2(h / 160)}"/>`).join("");
  const circles = cols
    .map((c, i) => {
      const off = ((((k >> (i * 3)) % 7) - 3) / 3) * r * 0.18; // a little to one side or the other
      const along = along0 + i * step;
      const [cx, cy] = tall ? [w / 2 + off, along] : [along, h / 2 + off];
      return `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}" style="fill:${c};fill-opacity:${o.alpha ?? 0.62}"/>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${o.px ? w : "100%"}" height="${o.px ? h : "100%"}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="${w}" height="${h}" style="fill:${o.ground}"/>${rings}${circles}</svg>`;
}
