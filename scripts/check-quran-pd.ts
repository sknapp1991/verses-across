/**
 * Spot-check of scripts/import-quran-pd.ts (Rodwell and Sale aligned to the Hafs count):
 *  - a random sample of cells per version, each printed beside the source verses it came from (the alignment report
 *    keeps them) and Pickthall's verse(s) for the same ayat, to judge the alignment by eye;
 *  - alignment statistics: bead shapes, mean lexical score, the suras with the weakest scores;
 *  - leftovers: words that look like a note marker still glued on ("corruptlyk"), digits, stray capitals.
 *
 *   npx tsx scripts/check-quran-pd.ts [rodwell|sale] [--n=30] [--seed=1]
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "data", "texts", "quran");
type Cell = { v: string; t: string; to?: string; n?: string };
type Bead = { a: number; b: number; v: string; to?: string; lex: number; own: string };
type Report = Record<string, { units: Record<string, string[]>; stats: { sura: number; beads: Bead[] }[] }>;

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
let seed = Number(arg("seed", "1"));
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

async function vocab() {
  const v = new Set(Object.keys(JSON.parse(await readFile(path.join(ROOT, "data", "words", "freq-en.json"), "utf8"))));
  for (const dir of [path.join(ROOT, "data", "texts", "bible", "kjv"), path.join(OUT, "pickthall")])
    for (const book of await readdir(dir)) {
      if (book.endsWith(".json")) continue;
      for (const f of await readdir(path.join(dir, book)))
        for (const x of JSON.parse(await readFile(path.join(dir, book, f), "utf8")).verses) for (const m of x.t.matchAll(/[A-Za-z]+/g)) v.add(m[0].toLowerCase());
    }
  return v;
}

async function main() {
  const report = JSON.parse(await readFile(path.join(ROOT, "data", "raw", "quran-pd", "alignment.json"), "utf8")) as Report;
  const which = process.argv[2] && !process.argv[2].startsWith("--") ? [process.argv[2]] : ["rodwell", "sale"];
  const n = Number(arg("n", "30"));
  const words = await vocab();
  for (const version of which) {
    const r = report[version];
    console.log(`\n════════ ${version} ════════`);
    const cells: { sura: number; c: Cell; bead: Bead; k: number }[] = [];
    const counts = new Map<string, number>();
    const own = new Map<string, number>();
    for (const s of r.stats) {
      const ch = JSON.parse(await readFile(path.join(OUT, version, "quran", `${s.sura}.json`), "utf8"));
      s.beads.forEach((b, k) => {
        cells.push({ sura: s.sura, c: ch.verses[k], bead: b, k });
        counts.set(`${b.a}-${b.b}`, (counts.get(`${b.a}-${b.b}`) ?? 0) + 1);
      });
      for (const x of ch.verses as Cell[]) for (const m of x.t.matchAll(/[A-Za-z]+/g)) own.set(m[0].toLowerCase(), (own.get(m[0].toLowerCase()) ?? 0) + 1);
    }
    const lex = cells.reduce((x, c) => x + c.bead.lex, 0) / cells.length;
    console.log(`cells ${cells.length}; bead shapes ${[...counts].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}: ${v} (${((100 * v) / cells.length).toFixed(1)}%)`).join(", ")}`);
    console.log(`mean lexical score ${lex.toFixed(3)}; cells scoring 0: ${cells.filter((c) => c.bead.lex === 0).length}`);
    const per = r.stats
      .map((s) => ({ sura: s.sura, lex: s.beads.reduce((x, b) => x + b.lex, 0) / s.beads.length, odd: s.beads.filter((b) => b.a !== 1 || b.b !== 1).length, cells: s.beads.length }))
      .sort((a, b) => a.lex - b.lex);
    console.log(`weakest suras (mean lexical, non-1-1 beads/cells): ${per.slice(0, 10).map((p) => `${p.sura} ${p.lex.toFixed(2)} ${p.odd}/${p.cells}`).join("; ")}`);
    console.log(`most reshaped suras: ${[...per].sort((a, b) => b.odd / b.cells - a.odd / a.cells).slice(0, 8).map((p) => `${p.sura} ${p.odd}/${p.cells}`).join("; ")}`);

    // leftovers
    const odd = new Map<string, string[]>();
    for (const { sura, c } of cells)
      for (const m of c.t.matchAll(/[A-Za-z]+|\d+|[A-Z]{3,}/g)) {
        const w = m[0];
        const lw = w.toLowerCase();
        const glued = !words.has(lw) && (own.get(lw) ?? 0) <= 2 && (words.has(lw.slice(0, -1)) || words.has(lw.slice(0, -2)));
        if (/^\d/.test(w) || glued || /^[A-Z]{3,}$/.test(w)) odd.set(w, [...(odd.get(w) ?? []), `${sura}:${c.v}`]);
      }
    console.log(`possible leftovers (${odd.size}): ${[...odd].map(([w, l]) => `${w} ${l.slice(0, 2).join(",")}`).join("; ")}`);

    // sample
    const ref = new Map<number, Cell[]>();
    for (let i = 0; i < n; i++) {
      const pick = cells[Math.floor(rand() * cells.length)];
      if (!ref.has(pick.sura)) ref.set(pick.sura, JSON.parse(await readFile(path.join(OUT, "pickthall", "quran", `${pick.sura}.json`), "utf8")).verses);
      const pv = ref.get(pick.sura)!;
      const j = pv.findIndex((x) => x.v === pick.c.v);
      const pk = pv.slice(j, j + pick.bead.b);
      const s = r.stats.find((x) => x.sura === pick.sura)!;
      const before = s.beads.slice(0, pick.k).reduce((x, b) => x + b.a, 0);
      const src = r.units[pick.sura].slice(before, before + pick.bead.a);
      console.log(`\n── ${pick.sura}:${pick.c.v}${pick.c.to ? "–" + pick.c.to : ""} (${pick.bead.a}-${pick.bead.b}, own ${pick.bead.own}, lex ${pick.bead.lex})`);
      console.log(`  ours:      ${pick.c.t.slice(0, 300)}`);
      if (src.join(" ") !== pick.c.t) console.log(`  source:    ${src.join(" | ").slice(0, 300)}`);
      console.log(`  Pickthall: ${pk.map((x) => `[${x.v}] ${x.t}`).join(" ").slice(0, 300)}`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
