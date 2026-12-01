/**
 * Spot-check for scripts/import-batch-a.ts: every verse's words must appear, in order, in the raw download.
 * For each text it normalises the raw file (letters and digits only, lower case) and checks each verse line in windows
 * of 8 words; it prints the share of windows found, the worst verses, and a few random verses beside the source.
 *
 *   npx tsx scripts/check-batch-a.ts [samples per text, default 5]
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const RAW = path.join(ROOT, "data", "raw");
const TEXTS = path.join(ROOT, "data", "texts");

const TEXTS_TO_CHECK: { name: string; dir: string; raw: string[]; enc?: BufferEncoding }[] = [
  { name: "Pirkei Avot (Gorfinkle)", dir: "mishnah/gorfinkle", raw: ["pirkei-avot/8547.txt"] },
  { name: "Gulistan (Ross)", dir: "gulistan/ross", raw: ["gulistan/13060-0.txt"] },
  { name: "Baltimore Catechism", dir: "baltimore-catechism/baltimore", raw: ["baltimore-catechism/14551-0.txt", "baltimore-catechism/14552-0.txt", "baltimore-catechism/14553-0.txt", "baltimore-catechism/14554-0.txt"] },
  { name: "Bundahishn (West)", dir: "bundahishn/west-bd", raw: ["pahlavi/bundahis.html"], enc: "latin1" },
  { name: "Dadestan-i Denig (West)", dir: "dadestan-i-denig/west-dd", raw: ["pahlavi/dd.htm"], enc: "latin1" },
  { name: "Apostolic Fathers (ANCL)", dir: "apostolic-fathers/ancl", raw: ["apostolic-fathers/77576-0.txt"] },
  { name: "Ignatius, longer form (ANCL)", dir: "apostolic-fathers/ancl-longer", raw: ["apostolic-fathers/77576-0.txt"] },
  { name: "Pistis Sophia (Horner)", dir: "pistis-sophia/horner", raw: ["pistis-sophia/76266-0.txt"] },
];

const ENT: Record<string, string> = { amp: "&", quot: '"', nbsp: " ", acirc: "a", ecirc: "e", ocirc: "o", ucirc: "u", icirc: "i", aacute: "a", eacute: "e" };
const norm = (s: string) =>
  s
    .replace(/<SUP>\d+<\/SUP>|<FONT COLOR=blue SIZE=2>\[\d+\]<\/FONT>/gi, "") // footnote and page marks (avesta.org)
    .replace(/<\/?(?:I|EM|B)>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(\w+);/g, (_, n: string) => ENT[n] ?? " ")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\[\d+(\^[ab])?\]|\(\d{1,3}\)/g, " ") // footnote and page marks, as the importer drops them
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

async function files(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await files(p)));
    else if (e.name.endsWith(".json")) out.push(p);
  }
  return out;
}

async function main() {
  const samples = Number(process.argv[2] ?? 5);
  for (const t of TEXTS_TO_CHECK) {
    const raw = " " + (await Promise.all(t.raw.map((r) => readFile(path.join(RAW, r), t.enc ?? "utf8")))).map(norm).join(" ") + " ";
    const verses: { ref: string; t: string }[] = [];
    for (const f of await files(path.join(TEXTS, t.dir))) {
      const c = JSON.parse(await readFile(f, "utf8"));
      for (const v of c.verses) verses.push({ ref: `${c.book} ${c.chapter}:${v.v}`, t: v.t });
    }
    let found = 0;
    let all = 0;
    const worst: { ref: string; share: number; miss: string }[] = [];
    for (const v of verses) {
      let f = 0;
      let n = 0;
      let miss = "";
      for (const line of v.t.split("\n")) {
        const w = norm(line.replace(/^Q\. |^A\. /, "")).split(" ").filter(Boolean);
        if (!w.length) continue;
        const step = 8;
        for (let i = 0; i < Math.max(1, w.length - step + 1); i += step) {
          const win = ` ${w.slice(i, i + step).join(" ")} `;
          n++;
          if (raw.includes(win)) f++;
          else if (!miss) miss = win.trim();
        }
      }
      found += f;
      all += n;
      if (f < n) worst.push({ ref: v.ref, share: f / n, miss });
    }
    worst.sort((a, b) => a.share - b.share);
    console.log(`\n${t.name}: ${verses.length} verses, ${((100 * found) / all).toFixed(2)}% of 8-word windows found in the source; ${worst.length} verses with a miss`);
    for (const w of worst.slice(0, 6)) console.log(`  ${w.ref} ${(100 * w.share).toFixed(0)}%  first miss: "${w.miss}"`);
    for (let k = 0; k < samples; k++) {
      const v = verses[Math.floor(Math.random() * verses.length)];
      console.log(`  sample ${v.ref}: ${v.t.slice(0, 160).replace(/\n/g, " / ")}…`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
