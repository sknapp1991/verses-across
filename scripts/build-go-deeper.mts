/**
 * The reader's "Go deeper" line (hub 3f0f602e): for each Bible chapter, the published articles that cite a verse in
 * it ("Genesis 3:5", "1 Corinthians 6:19": book, chapter and verse; a bare "Genesis 3" is not counted) and whether
 * Time and place has places on its map for it (public/places/<book>.json). Written to public/go-deeper.json, which
 * the reader fetches once, after a Bible chapter is shown (src/components/go-deeper.tsx).
 *
 *   npx tsx scripts/build-go-deeper.mts      (also run by scripts/build-articles.mts at its end, so it never goes stale)
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (f: string) => JSON.parse(readFileSync(path.join(ROOT, f), "utf8"));

type Item = { id: string; name: string; work?: string; chapters?: number };
type Cat = { religions: { collections: { id: string; items: Item[] }[] }[] };

/** The Bible's books (the 66 and the deuterocanon in the catalog), name -> id, plus the usual other spellings. */
export function bookNames(): Map<string, { id: string; chapters: number }> {
  const m = new Map<string, { id: string; chapters: number }>();
  for (const r of (read("data/catalog.json") as Cat).religions)
    for (const c of r.collections) for (const i of c.items) if (i.work === "bible") m.set(i.name.toLowerCase(), { id: i.id, chapters: i.chapters ?? 0 });
  const alias = (a: string, b: string) => {
    const x = m.get(b.toLowerCase());
    if (x && !m.has(a.toLowerCase())) m.set(a.toLowerCase(), x);
  };
  alias("Psalm", "Psalms");
  alias("Song of Songs", "Song of Solomon");
  alias("Revelations", "Revelation");
  alias("Ecclesiasticus", "Sirach");
  alias("Wisdom", "Wisdom of Solomon");
  return m;
}

/** Every "Book C:V" in a text, as "id/C" (a chapter the book really has). */
export function citedChapters(text: string, names: Map<string, { id: string; chapters: number }>): string[] {
  const list = [...names.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`\\b(${list.join("|")})\\.?\\s+(\\d{1,3}):\\d{1,3}`, "gi");
  const out: string[] = [];
  for (const m of text.matchAll(re)) {
    const b = names.get(m[1].toLowerCase());
    const ch = Number(m[2]);
    if (b && ch >= 1 && ch <= b.chapters) out.push(`${b.id}/${ch}`);
  }
  return out;
}

const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');

/** Writes public/go-deeper.json from the published articles (scripts/build-articles.mts calls this at its end). */
export function buildGoDeeper() {
  const names = bookNames();
  const index = read("public/articles/index.json") as { slug: string; title: string; status: string }[];
  const titles: Record<string, string> = {};
  const counts = new Map<string, Map<string, number>>(); // chapter -> slug -> citations
  for (const a of index) {
    if (a.status !== "published") continue;
    const art = read(`public/articles/${a.slug}.json`) as { tiers: Record<string, { html: string }> };
    const text = Object.values(art.tiers)
      .map((t) => plain(t.html))
      .join(" ");
    for (const ch of citedChapters(text, names)) {
      const m = counts.get(ch) ?? new Map<string, number>();
      m.set(a.slug, (m.get(a.slug) ?? 0) + 1);
      counts.set(ch, m);
      titles[a.slug] = a.title;
    }
  }
  // Time and place: chapters with at least one place on the map
  const places = new Set<string>();
  const ids = new Set([...names.values()].map((b) => b.id));
  const dir = path.join(ROOT, "public", "places");
  if (existsSync(dir))
    for (const f of readdirSync(dir)) {
      const id = f.replace(/\.json$/, "");
      if (!f.endsWith(".json") || !ids.has(id)) continue;
      const d = JSON.parse(readFileSync(path.join(dir, f), "utf8")) as { places?: { v?: Record<string, unknown> }[] };
      for (const p of d.places ?? []) for (const c of Object.keys(p.v ?? {})) places.add(`${id}/${c}`);
    }
  const ch: Record<string, { a?: string[]; p?: 1 }> = {};
  for (const [k, m] of counts) ch[k] = { a: [...m].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([s]) => s) };
  for (const k of places) ch[k] = { ...(ch[k] ?? {}), p: 1 };
  const sorted = Object.fromEntries(Object.keys(ch).sort().map((k) => [k, ch[k]]));
  writeFileSync(path.join(ROOT, "public", "go-deeper.json"), JSON.stringify({ titles, ch: sorted }) + "\n");
  console.log(`go-deeper.json: ${counts.size} chapters cited by ${Object.keys(titles).length} articles; ${places.size} chapters with places`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) buildGoDeeper();
