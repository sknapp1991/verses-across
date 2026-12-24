/**
 * The reader's "Go deeper" line (hub 3f0f602e; every tradition since Dec 23, recs-articles-dec23 #1): for each chapter,
 * the published articles that discuss it, most citations first, at most three, and (Bible chapters) whether Time and
 * place has places on its map for it (public/places/<book>.json). Written to public/go-deeper.json, which the reader
 * fetches once, after a chapter is shown (src/components/go-deeper.tsx). Keys are "<work>/<book>/<chapter>", the
 * reader's own ids ("bible/gen/3", "quran/quran/2", "tipitaka/mn/22", "ggs/raag-aasaa/127").
 *
 * What counts as a citation:
 * - the Bible: "Book C:V" in the text ("Genesis 3:5", "1 Corinthians 6:19": book, chapter and verse; a bare
 *   "Genesis 3" is not counted), as before;
 * - every other work: a link the article makes to the chapter in our reader, /read/<work>/<book>/<chapter> (with or
 *   without #v12 or ?v=), for a book and chapter the catalog really has. Most works' references ("MN 22", "Uttaradhyayana
 *   10", "Raag Aasaa 127") have no one spelling to match, but every quotation is linked, so the link is the reference.
 * Works on Library Across's shelves are left out (articles are a Verses Across thing).
 *
 *   npx tsx scripts/build-go-deeper.mts      (also run by scripts/build-articles.mts at its end, so it never goes stale)
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (f: string) => JSON.parse(readFileSync(path.join(ROOT, f), "utf8"));

/** At most this many articles under one chapter (a phone shows them on one or two lines). */
export const GO_DEEPER_MAX = 3;

type Item = { id: string; name: string; work?: string; chapters?: number };
type Cat = { religions: { id: string; collections: { id: string; items: Item[] }[] }[] };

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

/**
 * Every work's books, "work/book" -> its chapter count, from the catalog (the Bible too, though its citations are read
 * from the text). `skip`: works to leave out (Library Across's).
 */
export function workBooks(skip: (work: string) => boolean = () => false): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of (read("data/catalog.json") as Cat).religions)
    for (const c of r.collections)
      for (const i of c.items) if (i.work && !skip(i.work)) m.set(`${i.work}/${i.id}`, Math.max(m.get(`${i.work}/${i.id}`) ?? 0, i.chapters ?? 0));
  return m;
}

/**
 * Every link in an article's HTML to a chapter of a work other than the Bible, as "work/book/chapter" (one per link;
 * only books and chapters the catalog has). href="/read/quran/quran/2#v255", href="/read/hadith/nawawi/1?v=…".
 */
export function linkedChapters(html: string, books: Map<string, number>): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/href="\/read\/([a-z0-9-]+)\/([a-z0-9-]+)\/(\d{1,4})(?:[?#][^"]*)?"/g)) {
    const [, work, book, c] = m;
    if (work === "bible") continue; // (the Bible's citations are its "Book C:V" text: citedChapters)
    const ch = Number(c);
    const n = books.get(`${work}/${book}`);
    if (n && ch >= 1 && ch <= n) out.push(`${work}/${book}/${ch}`);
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

export type GoDeeperMap = { titles: Record<string, string>; ch: Record<string, { a?: string[]; p?: 1 }> };

/**
 * The map from the articles given ({slug, title, html of every depth}): chapter -> articles, most citations first (then
 * by slug), at most GO_DEEPER_MAX. Pure, so the test can feed it made-up articles.
 */
export function goDeeperMap(
  articles: { slug: string; title: string; html: string }[],
  names: Map<string, { id: string; chapters: number }>,
  books: Map<string, number>,
  places: Iterable<string> = [],
): GoDeeperMap {
  const counts = new Map<string, Map<string, number>>(); // chapter -> slug -> citations
  const add = (key: string, slug: string) => {
    const m = counts.get(key) ?? new Map<string, number>();
    m.set(slug, (m.get(slug) ?? 0) + 1);
    counts.set(key, m);
  };
  for (const a of articles) {
    for (const ch of citedChapters(plain(a.html), names)) add(`bible/${ch}`, a.slug);
    for (const ch of linkedChapters(a.html, books)) add(ch, a.slug);
  }
  const ch: GoDeeperMap["ch"] = {};
  const used = new Set<string>();
  for (const [k, m] of counts) {
    const top = [...m]
      .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
      .slice(0, GO_DEEPER_MAX)
      .map(([s]) => s);
    top.forEach((s) => used.add(s));
    ch[k] = { a: top };
  }
  for (const k of places) ch[k] = { ...(ch[k] ?? {}), p: 1 };
  const titles = Object.fromEntries(articles.filter((a) => used.has(a.slug)).map((a) => [a.slug, a.title]));
  return { titles, ch: Object.fromEntries(Object.keys(ch).sort().map((k) => [k, ch[k]])) };
}

/** Writes public/go-deeper.json from the published articles (scripts/build-articles.mts calls this at its end). */
export async function buildGoDeeper() {
  // (catalog.ts is loaded here, not at the top: the tests import the pure parts above without it)
  const { sideOfWork } = await import("../src/lib/catalog");
  const names = bookNames();
  const books = workBooks((w) => sideOfWork(w) === "library");
  const index = read("public/articles/index.json") as { slug: string; title: string; status: string }[];
  const articles = index
    .filter((a) => a.status === "published")
    .map((a) => {
      const art = read(`public/articles/${a.slug}.json`) as { tiers: Record<string, { html: string }> };
      return { slug: a.slug, title: a.title, html: Object.values(art.tiers).map((t) => t.html).join("\n") };
    });
  // Time and place: Bible chapters with at least one place on the map
  const places = new Set<string>();
  const ids = new Set([...names.values()].map((b) => b.id));
  const dir = path.join(ROOT, "public", "places");
  if (existsSync(dir))
    for (const f of readdirSync(dir)) {
      const id = f.replace(/\.json$/, "");
      if (!f.endsWith(".json") || !ids.has(id)) continue;
      const d = JSON.parse(readFileSync(path.join(dir, f), "utf8")) as { places?: { v?: Record<string, unknown> }[] };
      for (const p of d.places ?? []) for (const c of Object.keys(p.v ?? {})) places.add(`bible/${id}/${c}`);
    }
  const map = goDeeperMap(articles, names, books, places);
  const body = JSON.stringify(map) + "\n";
  writeFileSync(path.join(ROOT, "public", "go-deeper.json"), body);
  const cited = Object.values(map.ch).filter((c) => c.a?.length);
  const works = new Set(Object.keys(map.ch).filter((k) => map.ch[k].a?.length).map((k) => k.split("/")[0]));
  console.log(
    `go-deeper.json: ${cited.length} chapters in ${works.size} works cited by ${Object.keys(map.titles).length} articles; ${places.size} chapters with places; ${(body.length / 1024).toFixed(1)} KB`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) await buildGoDeeper();
