/**
 * Book mood paintings (preview behind ?mood=1; components/book-mood.tsx). Run: npx tsx scripts/test-book-art.mts
 * (exits 1 on any failure). For every entry in src/lib/book-art.json:
 *  1. its folder in public/book-art has header.webp 1600x661, header-sm.webp 800x331 and bg.webp 48x20 (the sizes
 *     book-mood.tsx and the CSS expect; scripts/book-art/finish.py makes them), each under 140 KB;
 *  2. the key's book matches the folder, and palette.py lists the same books (its BOOKS is where the alt text lives);
 *  3. the alt text is one plain sentence (no "image of", no trailing full stop, like the pilot's);
 *  4. every contrast palette.py recorded is at least 4.5 (WCAG AA), light and dark.
 * The checks also run on a planted bad entry, so a check that can't fail fails here.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
let pass = 0,
  fail = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (ok) pass++;
  else {
    fail++;
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
  }
};

/** Width and height from a WebP file's first chunk (lossy VP8, lossless VP8L or extended VP8X). */
export function webpSize(b: Uint8Array): [number, number] | null {
  const tag = (o: number) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  if (b.length < 30 || tag(0) !== "RIFF" || tag(8) !== "WEBP") return null;
  const kind = tag(12);
  if (kind === "VP8 ") return [(b[26] | (b[27] << 8)) & 0x3fff, (b[28] | (b[29] << 8)) & 0x3fff];
  if (kind === "VP8L") {
    const v = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
    return [(v & 0x3fff) + 1, ((v >>> 14) & 0x3fff) + 1];
  }
  if (kind === "VP8X") return [(b[24] | (b[25] << 8) | (b[26] << 16)) + 1, (b[27] | (b[28] << 8) | (b[29] << 16)) + 1];
  return null;
}

type Entry = { dir: string; alt: string; light: { contrast: Record<string, number> }; dark: { contrast: Record<string, number> } };
const SIZES: [string, number, number][] = [
  ["header", 1600, 661],
  ["header-sm", 800, 331],
  ["bg", 48, 20],
];

/** Every problem with one entry (empty = fine). */
function problems(key: string, e: Entry, artRoot: string): string[] {
  const out: string[] = [];
  if (key.split("/")[1] !== e.dir) out.push(`key ${key} but folder ${e.dir}`);
  for (const [name, w, h] of SIZES) {
    const p = join(artRoot, e.dir, `${name}.webp`);
    if (!existsSync(p)) {
      out.push(`missing ${e.dir}/${name}.webp`);
      continue;
    }
    const size = webpSize(new Uint8Array(readFileSync(p)));
    if (!size || size[0] !== w || size[1] !== h) out.push(`${e.dir}/${name}.webp is ${size ? size.join("x") : "not a webp"}, want ${w}x${h}`);
    if (statSync(p).size > 140_000) out.push(`${e.dir}/${name}.webp is ${statSync(p).size} bytes`);
  }
  const alt = e.alt ?? "";
  if (alt.length < 20 || alt.length > 160) out.push(`alt length ${alt.length}`);
  if (/^(an? )?(image|picture|painting|photo|illustration) of/i.test(alt)) out.push(`alt starts "${alt.slice(0, 20)}"`);
  if (/[.!?]\s*\S/.test(alt) || /\.$/.test(alt)) out.push("alt is not one sentence without a full stop");
  for (const mode of ["light", "dark"] as const)
    for (const [k, v] of Object.entries(e[mode]?.contrast ?? {})) if (!(v >= 4.5)) out.push(`${mode} ${k} ${v}`);
  if (!e.light?.contrast || !e.dark?.contrast) out.push("no contrast record");
  return out;
}

const art = JSON.parse(readFileSync(join(ROOT, "src/lib/book-art.json"), "utf8")) as Record<string, Entry>;
const artRoot = join(ROOT, "public/book-art");
let bytes = 0;
for (const [key, e] of Object.entries(art)) {
  const p = problems(key, e, artRoot);
  check(key, p.length === 0, p.join("; "));
  for (const [name] of SIZES) {
    const f = join(artRoot, e.dir, `${name}.webp`);
    if (existsSync(f)) bytes += statSync(f).size;
  }
}
check("covers the pilot", ["bible/gen", "bible/jhn", "enoch/1en"].every((k) => k in art));

// palette.py writes book-art.json from its BOOKS list: the same keys, or one of them was hand-edited
const py = readFileSync(join(ROOT, "scripts/book-art/palette.py"), "utf8");
const pyKeys = [...py.matchAll(/^\s+"([a-z0-9]+\/[a-z0-9]+)": \(/gm)].map((m) => m[1]).sort();
check("palette.py lists the same books", JSON.stringify(pyKeys) === JSON.stringify(Object.keys(art).sort()), `${pyKeys.length} vs ${Object.keys(art).length}`);
check("total size stays modest", bytes < 12_000_000, `${bytes} bytes`);

// planted bad entries: each check must be able to fail
const good = art["bible/gen"];
const planted: [string, string, Entry][] = [
  ["wrong folder", "bible/exo", { ...good }],
  ["missing files", "bible/zzz", { ...good, dir: "zzz" }],
  ["image-of alt", "bible/gen", { ...good, alt: "Image of a stormy sea at dawn over the dark water" }],
  ["two sentences", "bible/gen", { ...good, alt: "A stormy sea at dawn. Clouds part over the water" }],
  ["low contrast", "bible/gen", { ...good, light: { contrast: { ...good.light.contrast, accentWorstBackground: 3.9 } } }],
];
for (const [name, key, e] of planted) check(`planted: ${name}`, problems(key, e, artRoot).length > 0);
const sm = new Uint8Array(readFileSync(join(artRoot, "gen", "header-sm.webp")));
check("planted: size reader sees a small header", JSON.stringify(webpSize(sm)) !== JSON.stringify([1600, 661]));

console.log(`book art: ${Object.keys(art).length} books, ${bytes} bytes; ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
