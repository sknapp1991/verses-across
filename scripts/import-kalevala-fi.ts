/**
 * The Kalevala in Finnish (Elias Lönnrot's "New Kalevala", 1849), beside Kirby's English (version "lonnrot").
 *
 *   Text: Project Gutenberg #7000 (public domain), copied from the Finnish Literature Society's 28th printed
 *         edition of the 1849 Kalevala.
 *   Scan used for spot checks: archive.org/details/kalevala184900hels (the 1849 printing).
 *
 * Verse k of a runo is the same passage as Kirby's stanza k: the Finnish lines are cut at Kirby's line numbers
 * (his follow the Finnish lines), labelled with the Finnish line numbers. His numbers drift by a line in a few
 * places, so each cut is chosen near his number where the Finnish sentence ends and the
 * stanza's length matches (a small dynamic programme). Run import-world.ts kalevala first.
 *
 *   npx tsx scripts/import-kalevala-fi.ts
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cached, gutenbergBody, resetVersion, ROOT, writeChapter } from "./lib/world";

const WINDOW = 8;

/**
 * Line breaks the Gutenberg file has in the wrong place (found by syllable count, checked against the 1849 and 1909
 * printings): [runo, the lines as they are there, the lines as printed].
 */
export const LINE_FIXES: [number, string[], string[]][] = [
  [19, ["tullaksesi toivottelit mulle,", "miehelle hyvälle,"], ["tullaksesi toivottelit", "mulle, miehelle hyvälle,"]],
  [25, ["vierellä verevä", "muoto, punaposki puolellansa!"], ["vierellä verevä muoto,", "punaposki puolellansa!"]],
  [25, ["näitä pestyjä", "pihoja, tasaisia tanteria,"], ["näitä pestyjä pihoja,", "tasaisia tanteria,"]],
  [26, ["Sanan virkkoi,", "noin nimesi:"], ["Sanan virkkoi, noin nimesi:"]],
  [26, ["haavan halkona kuleksi, tunge pääsi turpehesen,"], ["haavan halkona kuleksi,", "tunge pääsi turpehesen,"]],
];

/** One runo's lines with its wrong breaks mended; each must be found exactly once. */
export function mend(runo: number, lines: string[]) {
  const out = [...lines];
  for (const [n, from, to] of LINE_FIXES) {
    if (n !== runo) continue;
    const at = out.flatMap((_, i) => (from.every((l, k) => out[i + k] === l) ? [i] : []));
    if (at.length !== 1) throw new Error(`runo ${runo}: "${from[0]}" found ${at.length} times`);
    out.splice(at[0], from.length, ...to);
  }
  return out;
}

/** Cut positions (line counts) for Kirby's stanzas: ends[i] is his last line number, lens[i] his English line count. */
export function cuts(lines: string[], ends: number[], lens: number[]) {
  const N = lines.length;
  const K = ends.length;
  const stop = (c: number) => (/[.!?]["”'»)]*$/.test(lines[c - 1]) ? 0 : /[;:]["”'»)]*$/.test(lines[c - 1]) ? 0.3 : 3);
  let prev = new Map<number, { cost: number; path: number[] }>([[0, { cost: 0, path: [] }]]);
  for (let i = 0; i < K; i++) {
    const next = new Map<number, { cost: number; path: number[] }>();
    const last = i === K - 1;
    const lo = last ? N : Math.max(1, ends[i] - WINDOW);
    const hi = last ? N : Math.min(N - (K - 1 - i), ends[i] + WINDOW);
    for (let c = lo; c <= hi; c++)
      for (const [p, s] of prev) {
        if (p >= c) continue;
        const cost = s.cost + (last ? 0 : stop(c) + 0.3 * Math.abs(c - ends[i])) + 0.5 * Math.abs(c - p - lens[i]);
        if (cost < (next.get(c)?.cost ?? Infinity)) next.set(c, { cost, path: [...s.path, c] });
      }
    prev = next;
  }
  const best = prev.get(N);
  if (!best) throw new Error("no cut");
  return best.path;
}

async function main() {
  const txt = gutenbergBody(await cached("kalevala-fi", "pg7000.txt", "https://www.gutenberg.org/cache/epub/7000/pg7000.txt"));
  const parts = txt.split(/^[ \t]*(\S+(?: \S+)? runo)[ \t]*$/m);
  if (parts.length !== 101) throw new Error(`runos: ${(parts.length - 1) / 2}`);
  await resetVersion("kalevala", "lonnrot");
  let total = 0;
  let moved = 0;
  for (let n = 1; n <= 50; n++) {
    const title = parts[2 * n - 1].trim();
    // "* * *" closes the last runo: a divider, not a line of the poem
    const lines = mend(n, parts[2 * n].split("\n").map((l) => l.trim()).filter((l) => l && !/^[*\s]+$/.test(l)));
    const kirby = JSON.parse(await readFile(path.join(ROOT, "data", "texts", "kalevala", "kirby", "kalevala", `${n}.json`), "utf8")) as { verses: { v: string; t: string; n: string }[] };
    const ends = kirby.verses.map((v) => Number(v.n.split("–").pop()));
    const at = cuts(lines, ends, kirby.verses.map((v) => v.t.split("\n").length));
    moved += at.filter((c, i) => c !== ends[i]).length;
    const verses = kirby.verses.map((v, i) => {
      const from = (i ? at[i - 1] : 0) + 1;
      return { v: v.v, t: lines.slice(from - 1, at[i]).join("\n"), n: from === at[i] ? String(from) : `${from}–${at[i]}` };
    });
    await writeChapter("kalevala", "lonnrot", "kalevala", n, verses, undefined, title);
    total += lines.length;
  }
  console.log(`kalevala lonnrot: 50 runos, ${total} lines; ${moved} stanza ends differ from Kirby's numbers`);
}

if (/import-kalevala-fi\.ts$/.test(process.argv[1] ?? ""))
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
