/**
 * "Outside links left" for the roadmap (ROADMAP.md OL; my brother, hub 8c87ee80: "get rid of anything that links to
 * external websites"). Counts the links a reader can follow off our sites, by category, and the picture and text
 * credits separately (licences require those; they are to become plain text, not to go away).
 *
 *   npx tsx scripts/outside-links.mts          (add --json for a machine-readable copy)
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { ownPageCounts } from "../src/lib/own-pages";
import { labPageIndex } from "../src/lib/own-pages-lab";

const root = path.join(import.meta.dirname, "..");
const read = (f: string) => readFileSync(path.join(root, f), "utf8");
const URL_RE = /https?:\/\/[^\s"'`)<>\\]+/g;
const urls = (src: string) => src.match(URL_RE) ?? [];
const host = (u: string) => u.replace(/^https?:\/\//, "").split(/[/?#]/)[0].replace(/^www\./, "");

const OURS = /(^|\.)(versesacross\.com|libraryacross\.com|snoopwiggy\.com)$/;
const PICTURES = /(^|\.)(wikimedia\.org|creativecommons\.org|metmuseum\.org|loc\.gov|flickr\.com|clevelandart\.org|museunacional\.cat|nga\.gov|rijksmuseum\.nl|artic\.edu)$/;
/** Not links a reader follows: XML namespaces, structured data, APIs the code calls, sitemaps. */
const NOT_LINKS = /(^|\.)(w3\.org|schema\.org|sitemaps\.org|googleapis\.com|anthropic\.com|openai\.com|usefathom\.com)$/;

const wikipedia = (h: string) => /(^|\.)wikipedia\.org$/.test(h);
const wiktionary = (h: string) => /(^|\.)wiktionary\.org$/.test(h);
const rows: { category: string; count: number; note?: string }[] = [];
const row = (category: string, count: number, note?: string) => rows.push({ category, count, note });

// Ask AI's name cards: live Wikipedia lookups for any name without a page of ours (not countable ahead of time)
const c = ownPageCounts();
const live = `Ask AI name cards: a live Wikipedia card for any name without a page of ours; ${c.keys} public names open our pages (${c.traditions} traditions, ${c.books} books), ${Object.keys(labPageIndex()).length} more on founder devices (councils, creeds, trees)`;

// People profiles: each one's "From Wikipedia" summary link
{
  const src = read("src/lib/people-data.ts");
  const n = (src.match(/"url":"https:\/\/en\.wikipedia\.org[^"]*"/g) ?? []).length;
  row("People profiles: Wikipedia summary links", n);
}

// Study paths (learning-paths.ts): Wikipedia, then every other outside resource
{
  const u = urls(read("src/lib/learning-paths.ts")).map(host).filter((h) => !OURS.test(h) && !NOT_LINKS.test(h));
  const rest = u.filter((h) => !wikipedia(h));
  row("Study paths: Wikipedia links", u.filter(wikipedia).length);
  row("Study paths: other outside resources", rest.length, `${new Set(rest).size} sites`);
}

// Article name cards (data/articles/refs-cache.json): the "Read more" link of each cached card
{
  const refs = JSON.parse(read("data/articles/refs-cache.json")) as Record<string, { url?: string }>;
  const u = Object.values(refs).map((r) => r.url).filter((x): x is string => !!x && /^https?:/.test(x)).map(host);
  row("Article name cards: Wikipedia links", u.filter(wikipedia).length);
  row("Article name cards: Wiktionary links", u.filter(wiktionary).length);
  const rest = u.filter((h) => !wikipedia(h) && !wiktionary(h));
  if (rest.length) row("Article name cards: other links", rest.length);
}

// Everything else in the app's code (components, pages, lib), minus the files counted above and the credits
const COUNTED = new Set(["src/lib/people-data.ts", "src/lib/learning-paths.ts"]);
const walk = (d: string): string[] =>
  readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(tsx?|css)$/.test(e.name) ? [`${d}/${e.name}`] : []));
let pictures = 0;
const pictureFiles = new Map<string, number>();
{
  const other = new Map<string, number>();
  for (const f of walk("src")) {
    for (const h of urls(read(f)).map(host)) {
      if (!h || OURS.test(h) || NOT_LINKS.test(h)) continue;
      if (PICTURES.test(h)) {
        pictures++;
        pictureFiles.set(f, (pictureFiles.get(f) ?? 0) + 1);
        continue;
      }
      if (COUNTED.has(f)) continue;
      other.set(f, (other.get(f) ?? 0) + 1);
    }
  }
  const total = [...other.values()].reduce((a, b) => a + b, 0);
  const top = [...other.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([f, n]) => `${f.replace(/^src\//, "")} ${n}`);
  row("Other links in the app's code", total, `${other.size} files; most in ${top.join(", ")}`);
}

const linkTotal = rows.reduce((a, r) => a + r.count, 0);

// Credits, counted apart
const credits: { category: string; count: number; note?: string }[] = [];
credits.push({ category: "Picture credits (Wikimedia, Creative Commons, museums)", count: pictures, note: [...pictureFiles.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([f, n]) => `${f.replace(/^src\//, "")} ${n}`).join(", ") });
{
  const u = urls(read("data/catalog.json")).map(host).filter((h) => !OURS.test(h));
  const gutenbergEditions = (JSON.parse(read("data/literature-catalog.json")) as { books: [string, string, string, number, unknown[]][] }).books.reduce((n, b) => n + b[4].length, 0);
  credits.push({ category: "Text source credits (each version's source page)", count: u.length + gutenbergEditions, note: `${u.length} in the scripture catalog, ${gutenbergEditions} Gutenberg editions` });
}

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ links: rows, total: linkTotal, live, credits }, null, 1));
} else {
  console.log("Outside links left (roadmap OL)\n");
  for (const r of rows) console.log(`  ${String(r.count).padStart(5)}  ${r.category}${r.note ? `  (${r.note})` : ""}`);
  console.log(`  ${String(linkTotal).padStart(5)}  total\n`);
  console.log(`  plus ${live}\n`);
  console.log("Credits (licences require them; to become plain text)\n");
  for (const r of credits) console.log(`  ${String(r.count).padStart(5)}  ${r.category}${r.note ? `  (${r.note})` : ""}`);
}
