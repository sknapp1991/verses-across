// Lists every joined cell over a verse most modern translations leave out, in asPublished texts (wave 11 excluded).
// usage: node audit.mjs <repoRoot> [--full]
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { resolve } from "node:path";
const ROOT = resolve(process.argv[2]);
const FULL = process.argv.includes("--full");
const cat = JSON.parse(readFileSync(join(ROOT, "data/catalog.json"), "utf8"));
const W11_IDS = new Set("kwd-wbt kyz-wbt lac-wbt maj-wbt maq-wbt mau-wbt maz-wbt mcb-wbt mcd-wbt mcf-wbt mib-wbt mie-wbt mig-wbt mil-wbt mir-wbt".split(" "));
const W11 = new Set("kwd kyzNT lacNT majNT maqNT mauNT mazNT mcbNT mcdNT mcfNT mibNT mieNT migNT milNT mirNT".split(" "));
const TARGETS = { mat: ["17:21", "18:11", "23:14"], mrk: ["7:16", "9:44", "9:46", "11:26", "15:28"], luk: ["17:36", "23:17"], jhn: ["5:4"], act: ["8:37", "15:34", "24:7", "28:29"], rom: ["16:24"] };
const PAR = { "mat 17:21": ["mrk 9:29"], "mat 18:11": ["luk 19:10"], "mat 23:14": ["mrk 12:40", "luk 20:47"], "mrk 7:16": ["mrk 4:23"], "mrk 9:44": ["mrk 9:48"], "mrk 9:46": ["mrk 9:48"], "mrk 11:26": ["mat 6:15"], "mrk 15:28": ["luk 22:37"], "luk 17:36": ["mat 24:40"], "luk 23:17": ["mat 27:15", "mrk 15:6"], "jhn 5:4": ["jhn 5:7"], "act 8:37": [], "act 15:34": ["act 15:40"], "act 24:7": ["act 23:26"], "act 28:29": [], "rom 16:24": ["rom 16:20"] };
import { createRequire } from "node:module";
const { unzipSync, strFromU8 } = createRequire(join(ROOT, "package.json"))("fflate");
const zips = new Map();
const BK = { mat: "MAT", mrk: "MRK", luk: "LUK", jhn: "JHN", act: "ACT", rom: "ROM" };
function usfmVerse(eid, b, c, v) {
  if (!zips.has(eid)) { const f = join(ROOT, "data/raw", `${eid}_usfm.zip`); zips.set(eid, existsSync(f) ? unzipSync(new Uint8Array(readFileSync(f))) : null); }
  const z = zips.get(eid); if (!z) return "(no usfm zip)";
  const name = Object.keys(z).find((n) => /\.u?sfm$/i.test(n) && n.toUpperCase().includes(BK[b])); if (!name) return "(no book)";
  const txt = strFromU8(z[name]);
  const ci = txt.search(new RegExp(`\\\\c ${c}\\b`)); if (ci < 0) return "(no chapter)";
  const rest = txt.slice(ci);
  const vi = rest.search(new RegExp(`\\\\v ${v}[-\\s]`)); if (vi < 0) return "(no verse)";
  const after = rest.slice(vi + 3);
  const end = after.search(/\\(v|c) \d/);
  return rest.slice(vi, vi + 3 + (end < 0 ? 3000 : end)).replace(/\s+/g, " ");
}
const cache = new Map();
function chap(id, b, c) {
  const k = `${id}/${b}/${c}`;
  if (!cache.has(k)) { const f = join(ROOT, "data/texts/bible", id, b, `${c}.json`); cache.set(k, existsSync(f) ? JSON.parse(readFileSync(f, "utf8")).verses : null); }
  return cache.get(k);
}
const verse = (id, ref) => { const [b, cv] = ref.split(" "); const [c, v] = cv.split(":"); return chap(id, b, c)?.find((x) => x.v === v); };
const short = (s, n = 400) => (s && s.length > n ? s.slice(0, n) + "…" : s);
const results = [];
for (const ver of cat.versions.filter((v) => v.asPublished)) {
  const eid = ver.import?.id ?? ver.id;
  if (W11.has(eid) || W11_IDS.has(ver.id)) continue; // wave 11: by import id and by version id
  for (const [b, refs] of Object.entries(TARGETS)) {
    const chs = new Set(refs.map((r) => r.split(":")[0]));
    for (const c of chs) {
      const vs = chap(ver.id, b, c); if (!vs) continue;
      for (const cell of vs) {
        if (!cell.to) continue;
        const from = Number(cell.v);
        const to = String(cell.to).includes(":") ? 999 : Number(cell.to);
        const hit = refs.filter((r) => r.split(":")[0] === c).filter((r) => { const v = Number(r.split(":")[1]); return v >= from && v <= to; });
        if (!hit.length) continue;
        results.push({ id: ver.id, eid, ref: `${b} ${c}:${cell.v}-${cell.to}`, n: cell.n, hit, t: cell.t, par: hit.flatMap((h) => PAR[`${b} ${h}`]).map((p) => [p, verse(ver.id, p)?.t, verse("kjv", p)?.t]), usfm: usfmVerse(ver.import?.id ?? ver.import?.parts?.[0]?.id, b, c, cell.v), kjv: Array.from({ length: Math.min(to, from + 8) - from + 1 }, (_, i) => `${c}:${from + i} ${verse("kjv", `${b} ${c}:${from + i}`)?.t}`) });
      }
    }
  }
}
const byText = {};
for (const r of results) (byText[r.eid] ??= []).push(r.ref);
console.log(`${results.length} cells in ${Object.keys(byText).length} texts`);
for (const [k, v] of Object.entries(byText)) console.log(`${k}: ${v.join("; ")}`);
if (FULL) for (const r of results) {
  console.log(`\n=== ${r.eid} (${r.id}) ${r.ref} [n=${r.n}] covers ${r.hit.join(",")}`);
  console.log(`TEXT: ${r.t}`);
  const fn = [...String(r.usfm).matchAll(/\\f .*?\\f\*/g)].map((m) => m[0]); if (fn.length) console.log(`  FOOTNOTES: ${fn.join(" || ")}`); if (/^\(/.test(r.usfm)) console.log("  USFM " + r.usfm);
  for (const k of r.kjv) console.log(`  KJV ${short(k, 300)}`);
  for (const [p, t, k] of r.par) console.log(`  PAR ${p}: ${short(t)}\n      KJV: ${short(k, 200)}`);
}
