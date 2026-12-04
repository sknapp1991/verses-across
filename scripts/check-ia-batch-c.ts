/**
 * Spot-check for scripts/import-ia-batch-c.ts: every verse's words must appear, in order, in the raw download (8-word
 * windows, letters and digits only); it prints the share found, the worst verses, a few random verses, how many verses
 * still hold OCR-looking junk, and how many look like a footnote that slipped into the text.
 *
 *   npx tsx scripts/check-ia-batch-c.ts [samples per text, default 3]
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const RAW = path.join(ROOT, "data", "raw", "batch-c");
const TEXTS = path.join(ROOT, "data", "texts");

type Item = { name: string; raw: string[]; texts: string; from?: number };
// The Cowell Jataka (C1) is held; its entry reports "not imported" unless the importer is run with "jataka".
const ITEMS: Item[] = [
  {
    name: "Jataka (Cowell)",
    raw: [
      "c1-jataka/jatakaorstoriesofb01cowe_djvu.txt",
      "c1-jataka/jatakaorstoriesofb02cowe_djvu.txt",
      "c1-jataka/jatakaorstoriesofb03cowe_djvu.txt",
      "c1-jataka/jatakaorstorieso0000whdr_djvu.txt",
      "c1-jataka/cup-jataka-vol-5-francis-cowell-1905_djvu.txt",
      "c1-jataka/jatakaorstorieso06cowe_djvu.txt",
    ],
    texts: "jataka-cowell/cowell",
  },
  { name: "Dadestan-i Denig 42-94 (West)", raw: ["c6-avesta/dd42.htm"], texts: "dadestan-i-denig/west-dd", from: 42 },
  { name: "Zadspram (West)", raw: ["c6-avesta/zadspram.html"], texts: "zadspram/west-zs" },
  { name: "Yoga Sutras (Woods)", raw: ["c8-woods/yogasystemofpata00wooduoft_djvu.txt"], texts: "yoga-sutras/woods" },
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
  const t = await readFile(path.join(RAW, rel), rel.endsWith(".txt") ? "utf8" : "latin1");
  if (rel.endsWith(".txt")) return t;
  // HTML: tags and entities out, footnote numbers (<SUP>) and page numbers dropped as the importer does.
  return t
    .replace(/<SUP>\d+<\/SUP>/gi, "")
    .replace(/<FONT COLOR=blue SIZE=2>\[\d+\]<\/FONT>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&\w+;/g, " ");
}

async function main() {
  const samples = Number(process.argv[2] ?? 3);
  for (const it of ITEMS) {
    const units: { ref: string; t: string }[] = [];
    for (const f of await files(path.join(TEXTS, it.texts))) {
      const c = JSON.parse(await readFile(f, "utf8"));
      if (it.from && c.chapter < it.from) continue;
      for (const v of c.verses) units.push({ ref: `${c.book} ${c.chapter}:${v.v}`, t: v.t });
    }
    if (!units.length) {
      console.log(`\n${it.name}: not imported`);
      continue;
    }
    const rw = (await Promise.all(it.raw.map(rawText))).map(norm).join(" ").split(" ").filter(Boolean);
    const grams = new Set<string>();
    for (let i = 0; i + 8 <= rw.length; i++) grams.add(rw.slice(i, i + 8).join(" "));
    const has = (win: string) => {
      const w = win.split(" ");
      if (w.length >= 8) return grams.has(win);
      for (const g of grams) if (g.startsWith(win + " ") || g === win) return true;
      return false;
    };
    let found = 0, all = 0, junk = 0, notes = 0;
    const worst: { ref: string; share: number; miss: string }[] = [];
    for (const u of units) {
      if (/[\^§«»|<>■]|[a-z][A-Z]{2,}[a-z]|\b[A-Z][a-z]*\d+[a-z]+\b/.test(u.t)) junk++;
      if (/\b(Scholiast|scholiast|Schol\.|Cf\.|cf\.|Childers|op\. cit|ibid)\b|\bp\.\s?\d+|\b[Vv]ol\.\s?[ivxIVX\d]/.test(u.t)) notes++;
      let f = 0, n = 0, miss = "";
      for (const line of u.t.split(/\n+/)) {
        const w = norm(line).split(" ").filter(Boolean);
        for (let i = 0; i < Math.max(1, w.length - 7); i += 8) {
          const win = w.slice(i, i + 8).join(" ");
          if (win.length < 3 || w.length < 8) continue;
          n++;
          if (has(win)) f++;
          else if (!miss) miss = win;
        }
      }
      found += f;
      all += n;
      if (f < n) worst.push({ ref: u.ref, share: f / n, miss });
    }
    worst.sort((a, b) => a.share - b.share);
    console.log(
      `\n${it.name}: ${units.length} units, ${((100 * found) / (all || 1)).toFixed(2)}% of 8-word windows found in the source; ${worst.length} with a miss; ${junk} with OCR-looking junk; ${notes} that look like a footnote`,
    );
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
