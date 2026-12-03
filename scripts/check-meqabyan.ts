/**
 * Self-check of 1-3 Meqabyan (scripts/import-meqabyan.ts): the Ge'ez (geez-meq) against the AI translation (ai-meq).
 *
 *   npx tsx scripts/check-meqabyan.ts
 *
 * 1. Same books, chapters and verse numbers in both; the expected totals (753 + 424 + 208 verses).
 * 2. No empty verse; no Ge'ez letters or digitisation marks (%, ")") left in the English.
 * 3. Verses whose English is very long or very short for their Ge'ez (a verse moved or dropped), listed to look at.
 * 4. Names in one form only (Sebelyanos, Tsirutsaydan, Maccabeus): other spellings are listed.
 * Exits 1 if 1 or 2 fail.
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const BASE = path.join(ROOT, "data", "texts", "meqabyan");
const EXPECT: Record<string, { chapters: number; verses: number }> = {
  "1mq": { chapters: 36, verses: 753 },
  "2mq": { chapters: 21, verses: 424 },
  "3mq": { chapters: 10, verses: 208 },
};
type Ch = { chapter: number; note?: string; verses: { v: string; t: string }[] };

async function load(version: string, book: string): Promise<Ch[]> {
  const dir = path.join(BASE, version, book);
  const files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort((a, b) => parseInt(a) - parseInt(b));
  return Promise.all(files.map(async (f) => JSON.parse(await readFile(path.join(dir, f), "utf8")) as Ch));
}

async function main() {
  const errors: string[] = [];
  const odd: string[] = [];
  const ratios: { ref: string; r: number }[] = [];
  for (const [book, want] of Object.entries(EXPECT)) {
    const gz = await load("geez-meq", book);
    const en = await load("ai-meq", book);
    const count = (cs: Ch[]) => cs.reduce((s, c) => s + c.verses.length, 0);
    if (gz.length !== want.chapters || en.length !== want.chapters) errors.push(`${book}: ${gz.length} Ge'ez / ${en.length} English chapters, expected ${want.chapters}`);
    if (count(gz) !== want.verses || count(en) !== want.verses) errors.push(`${book}: ${count(gz)} Ge'ez / ${count(en)} English verses, expected ${want.verses}`);
    for (const [i, g] of gz.entries()) {
      const e = en[i];
      if (!e || e.chapter !== g.chapter) {
        errors.push(`${book} ${g.chapter}: no English chapter`);
        continue;
      }
      if (g.verses.map((v) => v.v).join() !== e.verses.map((v) => v.v).join()) errors.push(`${book} ${g.chapter}: verse numbers differ`);
      for (const [j, v] of e.verses.entries()) {
        const ref = `${book} ${g.chapter}:${v.v}`;
        if (!v.t.trim() || !g.verses[j]?.t.trim()) errors.push(`${ref}: empty verse`);
        if (/[ሀ-᎟]/.test(v.t)) errors.push(`${ref}: Ge'ez letters in the English`);
        if (/[%)]{2}|%/.test(v.t)) errors.push(`${ref}: digitisation mark in the English`);
        const gl = (g.verses[j]?.t ?? "").replace(/[\s፡።]/g, "").length;
        if (gl >= 12) ratios.push({ ref, r: v.t.length / gl });
        const m = v.t.match(/\b(Seblanyos|Sablanyos|Sebelianos|Tsirutsaidan|Tsirutsaydon|Maccabis|Meqabis|Reaytawite)\b/);
        if (m) odd.push(`${ref}: ${m[0]}`);
      }
    }
  }
  // English letters per Ge'ez syllable: typically ~3.5-5; far outside → look at the verse.
  const sorted = [...ratios].sort((a, b) => a.r - b.r);
  const median = sorted[Math.floor(sorted.length / 2)]?.r ?? 0;
  const outliers = ratios.filter((x) => x.r < median * 0.45 || x.r > median * 2.2);
  console.log(`Meqabyan: ${Object.values(EXPECT).reduce((s, x) => s + x.verses, 0)} verses expected; English/Ge'ez length median ${median.toFixed(2)}`);
  console.log(`Length outliers (look at): ${outliers.length}`);
  for (const o of outliers) console.log(`  ${o.ref} (${o.r.toFixed(2)})`);
  console.log(`Other name spellings: ${odd.length}`);
  for (const o of odd) console.log(`  ${o}`);
  console.log(errors.length ? `ERRORS: ${errors.length}\n  ${errors.join("\n  ")}` : "OK: verse numbers match, no empty verses, no Ge'ez left in the English");
  if (errors.length) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
