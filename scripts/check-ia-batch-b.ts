/**
 * Spot-check for scripts/import-ia-batch-b.ts and scripts/import-batch-b-wiki.ts: every verse's (and commentary
 * paragraph's) words must appear, in order, in the raw download (8-word windows, letters and digits only); it prints
 * the share found, the worst verses, a few random verses, and how many verses still hold OCR-looking junk.
 *
 *   npx tsx scripts/check-ia-batch-b.ts [samples per text, default 3]
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const RAW = path.join(ROOT, "data", "raw", "batch-b");
const TEXTS = path.join(ROOT, "data", "texts");

type Item = { name: string; raw: string[]; texts?: string; commentary?: string };
const ITEMS: Item[] = [
  { name: "Yoga Sutras (Vivekananda)", raw: ["b7-raja-yoga/raja-yoga_djvu.txt"], texts: "yoga-sutras/vivekananda" },
  { name: "Vivekananda's commentary", raw: ["b7-raja-yoga/raja-yoga_djvu.txt"], commentary: "vivekananda-ys" },
  { name: "Summa, Supplement", raw: ["b2-blocks"], texts: "summa/dominican/summa-supp" },
  { name: "Ante-Nicene Fathers", raw: ["b3-blocks"], texts: "ante-nicene-fathers/anf" },
  { name: "Moabite Stone (Ginsburg)", raw: ["b10-records/recordsofpastbei11unse_djvu.txt"], texts: "mesha-stele/ginsburg" },
  { name: "Treaty (Goodwin)", raw: ["b10-records/recordsofthepast04unknuoft_djvu.txt"], texts: "egypt-hittite-treaty/goodwin" },
  { name: "Fragments of a Faith Forgotten", raw: ["b8-fragments/fragmentsoffaith00meaduoft_djvu.txt"], texts: "fragments-faith-forgotten/mead" },
];

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/(\w)-\s+(\w)/g, "$1$2") // line-break hyphens in the OCR
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

async function files(dir: string): Promise<string[]> {
  const out: string[] = [];
  let es;
  try {
    es = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of es) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await files(p)));
    else if (e.name.endsWith(".json")) out.push(p);
  }
  return out;
}

async function rawText(rel: string) {
  const p = path.join(RAW, rel);
  if (rel.endsWith(".txt")) return readFile(p, "utf8");
  // a folder of Wikisource blocks
  let s = "";
  for (const f of await files(p)) s += " " + (JSON.parse(await readFile(f, "utf8")) as { text: string }[]).map((b) => b.text).join(" ");
  return s;
}

async function main() {
  const samples = Number(process.argv[2] ?? 3);
  for (const it of ITEMS) {
    const units: { ref: string; t: string }[] = [];
    if (it.texts)
      for (const f of await files(path.join(TEXTS, it.texts))) {
        const c = JSON.parse(await readFile(f, "utf8"));
        for (const v of c.verses) units.push({ ref: `${c.book} ${c.chapter}:${v.v}`, t: v.t });
      }
    if (it.commentary)
      for (const f of await files(path.join(ROOT, "data", "commentary", it.commentary))) {
        const b = JSON.parse(await readFile(f, "utf8")) as { chapters: Record<string, { verses: string; text: string }[]> };
        for (const [c, ns] of Object.entries(b.chapters)) for (const n of ns) units.push({ ref: `${c}:${n.verses || "intro"}`, t: n.text });
      }
    if (!units.length) {
      console.log(`\n${it.name}: not imported`);
      continue;
    }
    const raw = " " + (await Promise.all(it.raw.map(rawText))).map(norm).join(" ") + " ";
    let found = 0, all = 0, junk = 0;
    const worst: { ref: string; share: number; miss: string }[] = [];
    for (const u of units) {
      if (/[\^§«»|<>]|[a-z][A-Z]{2,}[a-z]|\b[A-Z][a-z]*\d+[a-z]+\b/.test(u.t)) junk++;
      let f = 0, n = 0, miss = "";
      for (const line of u.t.split(/\n+/)) {
        const w = norm(line).split(" ").filter(Boolean);
        for (let i = 0; i < Math.max(1, w.length - 7); i += 8) {
          const win = ` ${w.slice(i, i + 8).join(" ")} `;
          if (win.trim().length < 3) continue;
          n++;
          if (raw.includes(win)) f++;
          else if (!miss) miss = win.trim();
        }
      }
      found += f;
      all += n;
      if (f < n) worst.push({ ref: u.ref, share: f / n, miss });
    }
    worst.sort((a, b) => a.share - b.share);
    console.log(`\n${it.name}: ${units.length} units, ${((100 * found) / (all || 1)).toFixed(2)}% of 8-word windows found in the source; ${worst.length} with a miss; ${junk} with OCR-looking junk`);
    for (const w of worst.slice(0, 5)) console.log(`  ${w.ref} ${(100 * w.share).toFixed(0)}%  first miss: "${w.miss}"`);
    for (let k = 0; k < samples; k++) {
      const u = units[Math.floor(Math.random() * units.length)];
      console.log(`  sample ${u.ref}: ${u.t.slice(0, 150).replace(/\n/g, " / ")}…`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
