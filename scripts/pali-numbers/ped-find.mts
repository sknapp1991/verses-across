/**
 * Find a page of the PTS Pali-English Dictionary (1921-25) in archive.org item palitextsocietys00pali, for the sample
 * readers of workbench/dhammapada-word-numbers (rounds j, k). Only finds pages: the reader then opens the page image
 * (https://archive.org/download/palitextsocietys00pali/page/n<leaf>.jpg) and judges on the image.
 * Uses archive.org's own OCR of the item, downloaded once into a cache OUTSIDE the repo (~/.cache/ped-pali); nothing of
 * the dictionary is written into the repo.
 *   npx tsx scripts/pali-numbers/ped-find.mts heads [fromLeaf toLeaf]   running heads: leaf, printed page, first/last head
 *   npx tsx scripts/pali-numbers/ped-find.mts find <word> [...]          leaves whose OCR has the word (diacritics folded)
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { gunzipSync } from "node:zlib";

const ID = "palitextsocietys00pali";
const DIR = path.join(os.homedir(), ".cache", "ped-pali");
mkdirSync(DIR, { recursive: true });
function get(name: string): Buffer {
  const f = path.join(DIR, name);
  if (!existsSync(f)) execFileSync("curl", ["-sL", "-o", f, `https://archive.org/download/${ID}/${name}`]);
  return readFileSync(f);
}
const text = gunzipSync(get(`${ID}_hocr_searchtext.txt.gz`)).toString("utf8");
const index = JSON.parse(gunzipSync(get(`${ID}_hocr_pageindex.json.gz`)).toString("utf8")) as number[][];
const pages = (JSON.parse(get(`${ID}_page_numbers.json`).toString("utf8")) as { pages: { pageNumber: string }[] }).pages;
/** The OCR text of image n<leaf> (the page index runs one ahead of the image numbers: checked on n100 = printed 79). */
const leafText = (leaf: number) => (index[leaf + 1] ? text.slice(index[leaf + 1][0], index[leaf + 1][1]) : "");
const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[ŋṁṃ]/g, "m")
    .replace(/[^a-z]/g, "");

const [cmd, ...args] = process.argv.slice(2);
if (cmd === "heads") {
  const a = Number(args[0] ?? 0), z = Number(args[1] ?? index.length - 2);
  for (let l = a; l <= z; l++) {
    const ls = leafText(l).split("\n").map((x) => x.trim()).filter(Boolean);
    console.log(`n${l}\tpage ${pages[l]?.pageNumber ?? "?"}\t${(ls[0] ?? "").slice(0, 30)}\t${(ls[2] ?? "").slice(0, 30)}`);
  }
} else if (cmd === "find") {
  for (const w of args) {
    const k = fold(w);
    const heads: string[] = [];
    const inside: string[] = [];
    for (let l = 0; l < index.length - 1; l++) {
      const toks = leafText(l).split(/\s+/);
      // a headword is printed with a capital: a capitalised token that folds to the word
      const n = toks.filter((x) => /^[A-ZĀĪŪṬḌṆÑ]/.test(x) && fold(x) === k).length;
      if (n) heads.push(`n${l} (page ${pages[l]?.pageNumber ?? "?"}) capitalised x${n}`);
      else if (inside.length < 10 && toks.some((x) => fold(x) === k)) inside.push(`n${l} (page ${pages[l]?.pageNumber ?? "?"})`);
    }
    const hits = [...heads.slice(0, 15), ...(inside.length ? [`as a plain word: ${inside.join(", ")}`] : [])];
    console.log(`${w}: ${hits.slice(0, 25).join("; ") || "no hit (OCR may have misread it: use heads to find the page by alphabet)"}`);
  }
} else console.log("usage: heads [from to] | find <word> ...");
