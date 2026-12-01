/**
 * Spot-check of the Summa import (scripts/import-summa.ts): a random sample of articles compared word by word with the
 * raw Gutenberg text, found independently by the article's bracketed reference ("[I-II, Q. 5, Art. 3]") and cut at the
 * next separator line. Footnotes in brackets, italics underscores and editors' notes are removed from the raw side
 * first (the import leaves them out); everything else must match.
 *
 *   npx tsx scripts/check-summa.ts [sample size, default 20] [seed]
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PARTS } from "./import-summa";

const ROOT = path.resolve(__dirname, "..");
const words = (s: string) =>
  s
    .replace(/\[\*[^\]]*(\[[^\]]*\][^\]]*)*\]/g, " ")
    .replace(/_/g, " ")
    .toLowerCase()
    .match(/[a-z0-9]+/g) ?? [];

/** Longest common subsequence of two word lists, as a share of the longer one. */
function similarity(a: string[], b: string[]) {
  const prev = new Uint16Array(b.length + 1);
  const cur = new Uint16Array(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    prev.set(cur);
  }
  return prev[b.length] / Math.max(a.length, b.length, 1);
}

function firstDiff(a: string[], b: string[]) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return `ours: …${a.slice(Math.max(0, i - 5), i + 8).join(" ")}…\n      raw:  …${b.slice(Math.max(0, i - 5), i + 8).join(" ")}…`;
}

async function main() {
  const n = Number(process.argv[2] ?? 20);
  let seed = Number(process.argv[3] ?? Date.now() % 100000);
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  console.log(`seed ${seed}`);
  const raws = new Map<string, string>();
  for (const p of PARTS) raws.set(p.book, (await readFile(path.join(ROOT, "data", "raw", "summa", p.file), "utf8")).replace(/\r\n?/g, "\n"));
  let checked = 0;
  let bad = 0;
  while (checked < n) {
    const part = PARTS[Math.floor(rand() * PARTS.length)];
    const q = 1 + Math.floor(rand() * part.questions);
    const c = JSON.parse(await readFile(path.join(ROOT, "data", "texts", "summa", "dominican", part.book, `${q}.json`), "utf8"));
    const v = c.verses[Math.floor(rand() * c.verses.length)];
    const raw = raws.get(part.book)!;
    const at = raw.indexOf(`[${part.ref}, Q. ${q}, Art. ${v.v}]`);
    if (at < 0) continue; // a reference printed differently: pick another
    const body = raw.slice(raw.indexOf("\n", at) + 1);
    const end = body.search(/\n\s*_{5,}\s*\n|\n[A-Z]+ ARTICLE \[|\*\*\* ?END OF (?:THE|THIS) PROJECT GUTENBERG|\nEnd of (?:the )?Project Gutenberg/i);
    const src = words(end > 0 ? body.slice(0, end) : body);
    const ours = words(v.t);
    const s = similarity(ours, src);
    checked++;
    const ok = s >= 0.99;
    if (!ok) bad++;
    console.log(`${ok ? "ok " : "BAD"} ${part.ref} q.${q} a.${v.v}: ${ours.length} words, similarity ${s.toFixed(4)}`);
    if (!ok) console.log(`      ${firstDiff(ours, src)}`);
  }
  console.log(`${checked - bad}/${checked} articles match (≥ 0.99)`);
  if (bad) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
