/**
 * Terrain for Time and place (study lab): shaded relief images for the map and a coarse elevation grid for height
 * profiles, from NOAA's ETOPO1 1 Arc-Minute Global Relief Model (public domain, NOAA National Centers for
 * Environmental Information, doi:10.7289/V5C8276M).
 *
 * Source, downloaded once into data/raw/terrain/ (gitignored) as CSV subsets from NOAA's ERDDAP server
 * (dataset etopo180), about 30 MB in all:
 *   B="https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.csv0?altitude"
 *   curl -o data/raw/terrain/etopo1-levant.csv "$B%5B(27.5):1:(37.5)%5D%5B(29):1:(39)%5D"
 *   curl -o data/raw/terrain/etopo1-coarse5.csv "$B%5B(8):5:(47)%5D%5B(-10):5:(70)%5D"
 *
 * Writes public/places/relief-wide.png, relief-levant.png (grey and alpha: light slopes white, shaded slopes black,
 * flat ground clear, so one image works on light and dark themes) and public/places/elevation.json.
 * No image library: a small PNG writer on node:zlib.
 *
 * Run: npx tsx scripts/build-terrain.mts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { PROFILE_GRID, RELIEF, type ElevationFile, type GridSpec } from "../src/lib/time-and-place-terrain";

const RAW = "data/raw/terrain";
const OUT = "public/places";

type Grid = { w: number; h: number; spec: GridSpec; z: Float32Array };

/** ERDDAP csv0 rows: lat, lon, altitude; latitude ascending, then longitude. Stored north row first. */
function readGrid(file: string, spec: GridSpec): Grid {
  const w = Math.round((spec.east - spec.west) / spec.d) + 1;
  const h = Math.round((spec.north - spec.south) / spec.d) + 1;
  const z = new Float32Array(w * h).fill(NaN);
  const text = readFileSync(file, "utf8");
  let start = 0;
  let rows = 0;
  while (start < text.length) {
    let end = text.indexOf("\n", start);
    if (end < 0) end = text.length;
    const line = text.slice(start, end);
    start = end + 1;
    const a = line.split(",");
    if (a.length < 3) continue;
    const lat = Number(a[0]);
    const lon = Number(a[1]);
    const x = Math.round((lon - spec.west) / spec.d);
    const y = Math.round((spec.north - lat) / spec.d);
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    z[y * w + x] = Number(a[2]);
    rows++;
  }
  for (let i = 0; i < z.length; i++) if (Number.isNaN(z[i])) throw new Error(`${file}: missing cell ${i % w}, ${Math.floor(i / w)}`);
  console.log(`${file}: ${w} x ${h} (${rows} rows)`);
  return { w, h, spec, z };
}

/** Hillshade (light from the north-west, 45° up) as grey + alpha bytes. ex: vertical exaggeration. */
function hillshade(g: Grid, ex: number, strength: number): Uint8Array {
  const { w, h, spec, z } = g;
  const out = new Uint8Array(w * h * 2);
  const az = (315 * Math.PI) / 180;
  const alt = (45 * Math.PI) / 180;
  const flat = Math.sin(alt);
  const lx = Math.cos(alt) * Math.sin(az); // light towards the west (x grows east)
  const ly = Math.cos(alt) * Math.cos(az); // and the north (y grows north)
  const lz = Math.sin(alt);
  const at = (x: number, y: number) => z[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  for (let y = 0; y < h; y++) {
    const lat = spec.north - y * spec.d;
    const dxM = spec.d * 111320 * Math.cos((lat * Math.PI) / 180);
    const dyM = spec.d * 110540;
    for (let x = 0; x < w; x++) {
      // Horn's method: slopes east and north
      const zx =
        (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1))) / (8 * dxM);
      const zy =
        (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1) - (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1))) / (8 * dyM);
      const nx = -zx * ex;
      const ny = -zy * ex;
      const len = Math.hypot(nx, ny, 1);
      const s = Math.max(0, (nx * lx + ny * ly + lz) / len);
      const i = (y * w + x) * 2;
      if (s < flat) {
        out[i] = 0;
        out[i + 1] = Math.round(Math.min(1, ((flat - s) / flat) * strength) * 200);
      } else {
        out[i] = 255;
        out[i + 1] = Math.round(Math.min(1, ((s - flat) / (1 - flat)) * strength) * 170);
      }
    }
  }
  return out;
}

/* ---------------- a minimal PNG writer (grey + alpha, 8 bits) ---------------- */

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Buffer {
  const b = Buffer.alloc(12 + data.length);
  b.writeUInt32BE(data.length, 0);
  b.write(type, 4, "ascii");
  Buffer.from(data).copy(b, 8);
  b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length);
  return b;
}
function png(w: number, h: number, ga: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 4; // grey + alpha
  // Each row with the "sub" filter (neighbouring pixels are alike, so it packs well)
  const stride = w * 2;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    const o = y * (stride + 1);
    raw[o] = 1;
    for (let i = 0; i < stride; i++) {
      const cur = ga[y * stride + i];
      const left = i >= 2 ? ga[y * stride + i - 2] : 0;
      raw[o + 1 + i] = (cur - left) & 0xff;
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", new Uint8Array(0)),
  ]);
}

/** Alpha in steps of 8 (no visible difference, a much smaller file). */
const quantise = (ga: Uint8Array) => {
  for (let i = 1; i < ga.length; i += 2) ga[i] = ga[i] < 6 ? 0 : Math.min(255, Math.round(ga[i] / 8) * 8);
  return ga;
};

const wide = readGrid(`${RAW}/etopo1-coarse5.csv`, RELIEF[0].grid);
const levant = readGrid(`${RAW}/etopo1-levant.csv`, RELIEF[1].grid);
const files: [string, Grid, number][] = [
  [RELIEF[0].src, wide, 6],
  [RELIEF[1].src, levant, 3],
];
for (const [src, g, ex] of files) {
  const buf = png(g.w, g.h, quantise(hillshade(g, ex, 1.6)));
  writeFileSync(`public${src}`, buf);
  console.log(`${src}: ${g.w} x ${g.h}, ${(buf.length / 1024).toFixed(0)} KB`);
}

/* ---------------- the elevation grid for profiles ---------------- */

const pg = PROFILE_GRID;
const pw = Math.round((pg.east - pg.west) / pg.d) + 1;
const ph = Math.round((pg.north - pg.south) / pg.d) + 1;
const ox = Math.round((pg.west - levant.spec.west) / pg.d);
const oy = Math.round((levant.spec.north - pg.north) / pg.d);
const z: number[] = [];
for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) z.push(Math.round(levant.z[(oy + y) * levant.w + ox + x]));
// Open sea (the Mediterranean, the Gulf of Aqaba): cells below sea level joined to the grid's edge are set to 0, so a
// profile over water reads as sea level, not the sea floor. The Dead Sea and the Sea of Galilee basins are land below
// sea level that never touches the edge (the Jezreel valley and the Arava rise above 0), so they keep their heights.
{
  const sea = new Uint8Array(pw * ph);
  const stack: number[] = [];
  for (let x = 0; x < pw; x++) stack.push(x, (ph - 1) * pw + x);
  for (let y = 0; y < ph; y++) stack.push(y * pw, y * pw + pw - 1);
  while (stack.length) {
    const i = stack.pop()!;
    if (sea[i] || z[i] >= 0) continue;
    sea[i] = 1;
    const x = i % pw;
    const y = (i - x) / pw;
    if (x > 0) stack.push(i - 1);
    if (x < pw - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - pw);
    if (y < ph - 1) stack.push(i + pw);
  }
  let n = 0;
  for (let i = 0; i < z.length; i++)
    if (sea[i]) {
      z[i] = 0;
      n++;
    }
  console.log(`  open-sea cells set to 0: ${n}`);
}
const ef: ElevationFile = { w: pw, h: ph, z };
const es = JSON.stringify(ef);
writeFileSync(`${OUT}/elevation.json`, es);
console.log(`elevation.json: ${pw} x ${ph}, ${(es.length / 1024).toFixed(0)} KB`);

// Checks: the heights the page's quick picks rely on
const at = (lon: number, lat: number) => z[Math.round((pg.north - lat) / pg.d) * pw + Math.round((lon - pg.west) / pg.d)];
for (const [n, lon, lat] of [
  ["Jericho (Tell es-Sultan)", 35.444, 31.871],
  ["Jerusalem (Old City)", 35.234, 31.777],
  ["Dead Sea, north shore", 35.53, 31.75],
  ["Nazareth", 35.297, 32.702],
  ["Sea of Galilee", 35.59, 32.82],
  ["Mount Hermon", 35.857, 33.416],
] as [string, number, number][])
  console.log(`  ${n}: ${at(lon, lat)} m`);
