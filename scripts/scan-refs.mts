/**
 * Lists every scripture reference the link finder (src/lib/refs.ts) makes in the site's own prose: tradition pages,
 * articles, book overviews, study paths, doorways. Used to catch false links ("Over 2,500 years" → "Overview").
 *   npx tsx scripts/scan-refs.mts [out.tsv]
 * Each line: file, label, work/book chapter(:verse), the text around it.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { findRefs } from "../src/lib/refs";

const roots = ["data/traditions", "data/articles", "data/book-overviews", "data/study-paths", "data/doorways"];
const files: string[] = [];
const walk = (p: string) => {
  for (const f of readdirSync(p)) {
    const full = path.join(p, f);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(json|md)$/.test(f)) files.push(full);
  }
};
roots.forEach(walk);

const strings = (v: unknown, acc: string[]) => {
  if (typeof v === "string") acc.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, acc));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => strings(x, acc));
  return acc;
};

const lines: string[] = [];
for (const f of files) {
  const raw = readFileSync(f, "utf8");
  let texts: string[];
  try {
    texts = f.endsWith(".json") ? strings(JSON.parse(raw), []) : [raw];
  } catch {
    texts = [raw];
  }
  for (const t of texts)
    for (const r of findRefs(t)) {
      const ctx = t.slice(Math.max(0, r.start - 30), r.end + 20).replace(/\s+/g, " ");
      lines.push([f.replace(/\\/g, "/"), r.label, `${r.ref.work}/${r.ref.book} ${r.ref.chapter}${r.verse ? ":" + r.verse : ""}`, ctx].join("\t"));
    }
}
const out = process.argv[2];
if (out) writeFileSync(out, lines.join("\n") + "\n");
console.log(`${files.length} files, ${lines.length} references`);
