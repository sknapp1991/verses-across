/**
 * The plain text of every published article (public/articles/text/<slug>.txt), for the Articles landing's search synopsis
 * (src/lib/article-snippet.ts): each article's fullest depth, one paragraph a line. build-articles.mts writes these
 * too; this writes them alone from the built public/articles/<slug>.json, without rebuilding the articles.
 *   npx tsx scripts/build-article-text.mts
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { articleTextFile } from "../src/lib/article-snippet";
import type { Article } from "../src/lib/articles";

const OUT = path.join(import.meta.dirname, "..", "public", "articles");
// (cleared first, so an article taken back to review or removed leaves no text behind)
rmSync(path.join(OUT, "text"), { recursive: true, force: true });
mkdirSync(path.join(OUT, "text"), { recursive: true });
let n = 0;
let bytes = 0;
for (const f of readdirSync(OUT)) {
  if (!f.endsWith(".json") || f === "index.json" || f === "search.json") continue;
  const a = JSON.parse(readFileSync(path.join(OUT, f), "utf8")) as Article;
  if (a.status !== "published") continue; // (articles in review: no public text yet)
  const text = articleTextFile(a);
  if (!text) continue;
  writeFileSync(path.join(OUT, "text", `${a.slug}.txt`), text);
  n++;
  bytes += Buffer.byteLength(text);
}
console.log(`article text: ${n} files, ${Math.round(bytes / n / 1024)} KB each on average`);
