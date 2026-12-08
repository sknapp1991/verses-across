/**
 * People profiles for the private lab (my brother, hub b81ba4ff; src/lib/people.ts): one profile for every name in
 * data/articles/references.json `names`, written to src/lib/people-data.ts. Each has
 * - the cached Wikipedia summary from data/articles/refs-cache.json (scripts/article-refs.mts fetched it; nothing is
 *   fetched here), with its source, title and link for the CC BY-SA credit, exactly as the article cards show it;
 * - the articles that name them, from the built public/articles/*.json (the depths whose study guide lists the
 *   name), published ones in `mentions` and ones still in review in `review`;
 * - their works in our library: the references.json books `by` them with a `read` link, and the catalog works in
 *   WORKS below. The catalog has no author field, so WORKS is a hand-checked list, and the build stops if a work
 *   doesn't exist or its catalog name (or its version's name or translator) doesn't name the person. Left out on
 *   purpose: works only attributed to someone by tradition (the Golden Verses of Pythagoras, 1 Enoch) and
 *   collections that hold other people's writing too (Hesiod and the Homeric Hymns: his two poems come from the
 *   books list instead).
 *
 * - our own bio, when one is written (data/people/bios-*.json, objects keyed by the exact name; every field optional
 *   here, so the build works with no bio files at all; set PEOPLE_NO_BIOS=1 to build without them);
 * - a freely licensed picture from Wikimedia Commons (data/people/images.json, written by
 *   scripts/fetch-people-images.mts; a name on its SKIP list never gets one, and a non-free licence is dropped here too).
 *
 *   npx tsx scripts/build-people.mts      (also run by scripts/build-articles.mts at its end, so it never goes stale)
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { KINDS, personSlug, type Person, type PersonBio, type PersonImage, type PersonMention, type PersonWork } from "../src/lib/people";
import type { Depth } from "../src/lib/articles";
import { freeLicense, SKIP } from "./fetch-people-images.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const read = (f: string) => JSON.parse(readFileSync(path.join(ROOT, f), "utf8"));
const DEPTHS: Depth[] = ["short", "medium", "long"];

type RefSpec = { wiki?: string; wikt?: string; wiktLang?: string; aka?: string[]; by?: string; read?: string };
type Cat = {
  works: { id: string; name: string }[];
  versions: { id: string; work: string; name: string; translator?: string }[];
  religions: { collections: { items: { id: string; work?: string; name: string }[] }[] }[];
};

/** Catalog works by the person (checked against the catalog when built; see the note at the top). */
export const WORKS: Record<string, { work: string; version?: string; note?: string }[]> = {
  Plato: [{ work: "republic" }, { work: "plato-dialogues" }],
  Aristotle: [{ work: "metaphysics" }, { work: "nicomachean" }],
  Augustine: [{ work: "confessions" }],
  Confucius: [{ work: "analects", note: "his sayings, gathered by his disciples" }],
  Mencius: [{ work: "mencius" }],
  Patanjali: [{ work: "yoga-sutras" }],
  "Carl Jung": [{ work: "jung-unconscious" }],
  "David Hume": [{ work: "hume-dialogues" }],
  "Martin Luther": [{ work: "bible", version: "luther1912", note: "his German Bible, in its 1912 revision" }],
  "Lewis Spence": [{ work: "popol-vuh", version: "spence", note: "his retelling" }],
};

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const names = (name: string, r: RefSpec) => [name, ...(r.aka ?? [])].map(fold);
const says = (text: string | undefined, forms: string[]) => !!text && forms.some((f) => new RegExp(`(^|[^a-z])${f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z])`).test(fold(text)));

export const PEOPLE_DIR = path.join(ROOT, "data", "people");

/** A bio we can show: the text, the one line and a known kind. */
export const bioProblem = (b: Partial<PersonBio> | null | undefined): string | null =>
  !b || typeof b !== "object"
    ? "not an object"
    : typeof b.bio !== "string" || !b.bio.trim()
      ? "no bio text"
      : typeof b.oneLine !== "string" || !b.oneLine.trim()
        ? "no oneLine"
        : !KINDS.includes(b.kind as PersonBio["kind"])
          ? `unknown kind "${String(b.kind)}"`
          : null;

/** Every data/people/bios-*.json, merged in file-name order (a later file wins a name, with a warning). */
export function readBios(dir = PEOPLE_DIR): Record<string, PersonBio> {
  const out: Record<string, PersonBio> = {};
  if ((dir === PEOPLE_DIR && process.env.PEOPLE_NO_BIOS === "1") || !existsSync(dir)) return out;
  for (const f of readdirSync(dir).filter((x) => /^bios-.*\.json$/.test(x)).sort()) {
    const data = JSON.parse(readFileSync(path.join(dir, f), "utf8")) as Record<string, PersonBio>;
    for (const [name, b] of Object.entries(data)) {
      if (out[name]) console.warn(`people: ${name} has a bio in more than one file; ${f} wins`);
      out[name] = b;
    }
  }
  return out;
}

/** data/people/images.json, or nothing. */
export function readImages(dir = PEOPLE_DIR): Record<string, PersonImage> {
  const f = path.join(dir, "images.json");
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as Record<string, PersonImage>) : {};
}

/** data/people/ai-images.json: our own pictures for names with no free Commons one (hub 8f5d7081). */
export function readAiImages(dir = PEOPLE_DIR): Record<string, { slug: string; alt: string; prompt: string }> {
  const f = path.join(dir, "ai-images.json");
  if (!existsSync(f)) return {};
  const all = JSON.parse(readFileSync(f, "utf8")) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(all).filter(([k]) => !k.startsWith("$"))) as Record<string, { slug: string; alt: string; prompt: string }>;
}
function aiImageFor(name: string, a: { slug: string; alt: string } | undefined): { image?: PersonImage } {
  if (!a) return {};
  const file = path.join(ROOT, "public", "people-img", `${a.slug}.webp`);
  if (!existsSync(file)) {
    console.warn(`people: ${name}: no ${file} yet`);
    return {};
  }
  return { image: { thumbUrl: `/people-img/${a.slug}.webp`, pageUrl: "", artist: "Illustration made with AI", license: "", licenseUrl: "", ai: true, alt: a.alt } };
}

/** The people, in references.json order. */
export function buildPeople(opts: { bios?: Record<string, PersonBio>; images?: Record<string, PersonImage> } = {}): Person[] {
  const bios = opts.bios ?? readBios();
  const images = opts.images ?? readImages();
  const ai = readAiImages();
  const refs = read("data/articles/references.json") as { names: Record<string, RefSpec>; books: Record<string, RefSpec> };
  const cache = read("data/articles/refs-cache.json") as Record<string, { source: "Wikipedia" | "Wiktionary"; title: string; text: string; url: string }>;
  const cat = read("data/catalog.json") as Cat;
  const index = read("public/articles/index.json") as { slug: string; title: string; status: string }[];

  // who each article names, depth by depth (its study guide's "n:<name>" entries)
  const named = new Map<string, { published: PersonMention[]; review: PersonMention[] }>();
  const built = new Set(readdirSync(path.join(ROOT, "public", "articles")));
  for (const a of index) {
    if (a.status !== "published" && a.status !== "review") continue;
    if (!built.has(`${a.slug}.json`)) throw new Error(`people: public/articles/${a.slug}.json is missing`);
    const art = read(`public/articles/${a.slug}.json`) as { tiers: Partial<Record<Depth, { study?: { key: string; kind: string; label: string }[] }>> };
    const by = new Map<string, Depth[]>();
    for (const d of DEPTHS)
      for (const s of art.tiers[d]?.study ?? [])
        if (s.kind === "name") {
          const list = by.get(s.label) ?? [];
          if (!list.includes(d)) list.push(d);
          by.set(s.label, list);
        }
    for (const [name, depths] of by) {
      const m = named.get(name) ?? { published: [], review: [] };
      (a.status === "published" ? m.published : m.review).push({ slug: a.slug, title: a.title, depths });
      named.set(name, m);
    }
  }

  const firstBook = (work: string) => {
    for (const r of cat.religions) for (const c of r.collections) for (const i of c.items) if (i.work === work) return i.id;
    return null;
  };
  const people: Person[] = [];
  for (const [name, r] of Object.entries(refs.names)) {
    const forms = names(name, r);
    const works: PersonWork[] = [];
    // the books list: written by them, and in the library
    for (const [title, b] of Object.entries(refs.books)) {
      if (!b.by || fold(b.by) !== fold(name) || !b.read) continue;
      const m = /^\/read\/([^/?#]+)\/([^/?#]+)\/(\d+)$/.exec(b.read);
      if (!m) throw new Error(`people: ${title}: an unexpected read link ${b.read}`);
      works.push({ title, work: m[1], book: m[2], chapter: Number(m[3]) });
    }
    // the hand-checked catalog works
    for (const w of WORKS[name] ?? []) {
      const work = cat.works.find((x) => x.id === w.work);
      if (!work) throw new Error(`people: ${name}: no work "${w.work}" in the catalog`);
      const version = w.version ? cat.versions.find((v) => v.id === w.version && v.work === w.work) : undefined;
      if (w.version && !version) throw new Error(`people: ${name}: no version "${w.version}" of ${w.work}`);
      const vs = version ? [version] : cat.versions.filter((v) => v.work === w.work);
      if (!says(work.name, forms) && !vs.some((v) => says(v.name, forms) || says(v.translator, forms)))
        throw new Error(`people: ${name}: the catalog doesn't name them for ${w.work}; check before listing it`);
      const book = firstBook(w.work);
      if (!book) throw new Error(`people: ${name}: ${w.work} has no books`);
      // (a book from the books list already opens this work: keep that one, it names the book)
      if (!w.version && works.some((x) => x.work === w.work && !x.version)) continue;
      works.push({ title: version ? version.name : work.name, work: w.work, book, chapter: 1, ...(w.version ? { version: w.version } : {}), ...(w.note ? { note: w.note } : {}) });
    }
    const c = r.wiki ? cache[`wiki:${r.wiki}`] : undefined;
    const m = named.get(name);
    people.push({
      slug: personSlug(name),
      name,
      aka: r.aka ?? [],
      ...(c ? { summary: { source: c.source, title: c.title, text: c.text, url: c.url } } : {}),
      mentions: m?.published ?? [],
      review: m?.review ?? [],
      works,
      ...bioFor(name, bios[name]),
      ...(imageFor(name, images[name]).image ? imageFor(name, images[name]) : aiImageFor(name, ai[name])),
    });
  }
  for (const n of Object.keys(bios)) if (!refs.names[n]) console.warn(`people: a bio for "${n}", who is not a name in references.json`);
  for (const n of Object.keys(images)) if (!refs.names[n]) console.warn(`people: a picture for "${n}", who is not a name in references.json`);
  const slugs = new Set<string>();
  for (const p of people) {
    if (!p.slug || slugs.has(p.slug)) throw new Error(`people: slug "${p.slug}" (${p.name}) is empty or taken`);
    slugs.add(p.slug);
  }
  return people;
}

const BIO_FIELDS = ["bio", "kind", "tradition", "born", "died", "circa", "era", "eraNote", "oneLine"] as const;
function bioFor(name: string, b: PersonBio | undefined): { bio?: PersonBio } {
  if (!b) return {};
  const problem = bioProblem(b);
  if (problem) {
    console.warn(`people: ${name}: bio left out (${problem})`);
    return {};
  }
  const out: Record<string, unknown> = {};
  for (const k of BIO_FIELDS) if (b[k] !== undefined && b[k] !== null && b[k] !== "") out[k] = typeof b[k] === "string" ? (b[k] as string).trim() : b[k];
  return { bio: out as PersonBio };
}
function imageFor(name: string, i: PersonImage | undefined): { image?: PersonImage } {
  if (!i || SKIP[name]) return {};
  if (!freeLicense(i.license) || !i.artist || !/^https:\/\/upload\.wikimedia\.org\//.test(i.thumbUrl) || !/^https:\/\/commons\.wikimedia\.org\//.test(i.pageUrl)) {
    console.warn(`people: ${name}: picture left out (${i.license}, ${i.thumbUrl})`);
    return {};
  }
  return { image: { thumbUrl: i.thumbUrl, pageUrl: i.pageUrl, artist: i.artist, license: i.license, licenseUrl: i.licenseUrl } };
}

/** Writes src/lib/people-data.ts (scripts/build-articles.mts calls this at its end). */
export function writePeople() {
  const people = buildPeople();
  const body = [
    "/**",
    " * Generated by scripts/build-people.mts from data/articles/references.json, refs-cache.json (Wikipedia text, CC BY-SA",
    " * 4.0: credit and link each summary where it is shown), the built public/articles, data/catalog.json and data/people",
    " * (our bios; Wikimedia Commons pictures, hotlinked, credit each one). Do not edit by hand. Loaded only by the private",
    " * lab's people pages, after the founder check.",
    " */",
    'import type { Person } from "./people";',
    "",
    "export const PEOPLE: Person[] = [",
    ...people.map((p) => `  ${JSON.stringify(p)},`),
    "];",
    "",
  ].join("\n");
  writeFileSync(path.join(ROOT, "src", "lib", "people-data.ts"), body);
  console.log(`people-data.ts: ${people.length} people, ${people.filter((p) => p.mentions.length).length} in published articles, ${people.filter((p) => p.works.length).length} with works in the library, ${people.filter((p) => p.bio).length} with a bio, ${people.filter((p) => p.image).length} with a picture`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) writePeople();
