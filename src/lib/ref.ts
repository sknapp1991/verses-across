/**
 * The Across reference layer, first slice (docs/knowledge-base-plan.md; roadmap OL step 2): our own short entries for
 * people and places, at /ref/<slug>, built by scripts/kb/build.mts into static files:
 *  - public/ref/index.json: every entry's slug, name, kind, one line and the names it is found by (other names, the
 *    English Wikipedia title Ask AI marks names with, Wikidata labels in our languages). Small: the name cards and
 *    the helper's reference_lookup read it.
 *  - public/ref/e/<shard>.json: the entries themselves, with what links to each ("what links here"), 256 shards by
 *    a hash of the slug, so a lookup reads two small files.
 * Shared by the Worker (src/lib/helper/server-tools.ts), the browser (src/components/entity-link.tsx) and the build:
 * no imports, plain code for old Safari.
 *
 * REF_PUBLIC (decision 6 in the plan, Skylar's call): while false, the /ref pages are built but noindex, out of the
 * sitemap and linked only on a founder's device (name cards, the helper's Sources line), like the private lab's
 * graduating pages. Flip it to open them to everyone.
 */
export const REF_PUBLIC = false;

export type RefKind = "person" | "deity" | "spirit" | "creature" | "legendary" | "group" | "place-thing" | "place";
export const REF_KIND_LABEL: Record<RefKind, string> = {
  person: "Person",
  deity: "God or goddess",
  spirit: "Spirit",
  creature: "Creature",
  legendary: "Legendary figure",
  group: "Group",
  "place-thing": "Place or thing",
  place: "Place",
};

/** One row of public/ref/index.json. `f`: the other names it is found by (never shown as such). */
export type RefIndexRow = { s: string; n: string; k: RefKind; l: string; f: string[] };
export type RefIndex = { v: 1; rows: RefIndexRow[] };

export type RefLink = { href: string; title: string; note?: string };
/** What links to an entry, built at deploy (scripts/kb/build.mts): our pages and the verses that name it. */
export type RefLinks = {
  articles: RefLink[];
  themes: RefLink[];
  paths: RefLink[];
  doorways: RefLink[];
  /** verses that name it (usual form, "Genesis 12:8"), in book order, at most REF_VERSES_SHOWN */
  verses: string[];
  /** how many verses name it in all */
  versesTotal: number;
};
export const REF_VERSES_SHOWN = 40;

export type RefEntry = {
  slug: string;
  kind: RefKind;
  name: string;
  /** other names and spellings, for readers */
  aka: string[];
  line: string;
  summary: string;
  /** a person's tradition, or "Bible" for the places */
  tradition: string;
  qid: string | null;
  /** names in other languages (Wikidata, CC0), by language code */
  labels: Record<string, string>;
  /** places: today's site and how sure that is (OpenBible); people: dates and what the era rests on */
  facts: { type?: string; modern?: string | null; confidence?: 0 | 1 | 2; candidates?: string[]; coords?: [number, number] | null; dates?: string; era?: string };
  /** the key passages (usual form; the app links them) */
  refs: string[];
  /** their works in our library (people) */
  works: RefLink[];
  links: RefLinks;
  /** where the summary's facts come from (shown as plain text) */
  sources: string[];
  /** licence credits the data needs (plain text) */
  credits: string[];
  /** how the summary was written */
  written: "bio" | "drafted";
};
export type RefShard = Record<string, RefEntry>;

/**
 * data/kb/see-also.json, built offline by scripts/kb/see-also.py: for each entry, up to `k` other entries nearest by
 * meaning (bge-base-en-v1.5, cosine, best first), only at or above the threshold (one for two places, one for the
 * rest). Entries with none are left out. Checked by scripts/test-see-also.mts.
 */
export type RefSeeAlso = {
  v: 1;
  model: string;
  revision: string;
  threshold: { place: number; other: number };
  k: number;
  n: Record<string, [string, number][]>;
};

export const REF_INDEX_PATH = "/ref/index.json";
/** 2 hex characters from the slug (FNV-1a), the shard an entry lives in. */
export function refShard(slug: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h & 0xff).toString(16).padStart(2, "0");
}
export const refShardPath = (slug: string) => `/ref/e/${refShard(slug)}.json`;
export const refHref = (slug: string) => `/ref/${slug}`;
export const REF_SLUG = /^[a-z0-9][a-z0-9-]{0,80}$/;

/** The same name however it is written: case, accents, apostrophes, dashes and a leading "the" (as own-pages.ts). */
export function refKey(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['\u2018\u2019\u02bc\u02bb`]/g, "")
    .replace(/[_\u2010-\u2015-]/g, " ")
    .replace(/[.,:;!?"\u201c\u201d()]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^the /, "");
}

/** Every key each row is found by: its name (also without a "(city)" note), and its other names. */
export function rowKeys(r: RefIndexRow): string[] {
  const out: string[] = [];
  for (const n of [r.n, r.n.replace(/\s*\([^)]*\)\s*$/, ""), r.s.replace(/-/g, " "), ...r.f]) {
    const k = refKey(n);
    if (k && out.indexOf(k) < 0) out.push(k);
  }
  return out;
}

/**
 * name key → slugs. A key two entries share lists both, in this order: an entry's own full name first, then its other
 * names, then its name without a note ("Carmel (Judah)" → "carmel") and its slug, so "Carmel" opens Mount Carmel.
 */
export function buildRefLookup(index: RefIndex): Map<string, string[]> {
  const m = new Map<string, string[]>();
  const put = (k: string, s: string) => {
    if (!k) return;
    const list = m.get(k) ?? [];
    if (list.indexOf(s) < 0) list.push(s);
    m.set(k, list);
  };
  for (const r of index.rows) put(refKey(r.n), r.s);
  for (const r of index.rows) for (const f of r.f) put(refKey(f), r.s);
  for (const r of index.rows) {
    put(refKey(r.n.replace(/\s*\([^)]*\)\s*$/, "")), r.s);
    put(refKey(r.s.replace(/-/g, " ")), r.s);
  }
  return m;
}

/**
 * Entries for a name: exact matches only (any spelling or language we know), at most `max`. A name that only starts
 * the same way ("David" → David Hume) is not a match: closeRefNames offers those.
 */
export function findRefRows(index: RefIndex, lookup: Map<string, string[]>, query: string, kind?: string, max = 3): RefIndexRow[] {
  const q = refKey(query);
  if (!q) return [];
  const bySlug = new Map(index.rows.map((r) => [r.s, r]));
  const out: RefIndexRow[] = [];
  for (const s of lookup.get(q) ?? []) {
    const r = bySlug.get(s);
    if (r && (!kind || kind === "any" || r.k === kind || (kind === "person" && r.k !== "place")) && out.length < max) out.push(r);
  }
  return out;
}

/** Close names for "no entry" answers: names that start with the query or share a word with it. */
export function closeRefNames(index: RefIndex, query: string, max = 5): string[] {
  const q = refKey(query);
  if (q.length < 3) return [];
  const words = q.split(" ").filter((w) => w.length >= 3);
  const out: string[] = [];
  for (const r of index.rows) {
    const keys = rowKeys(r);
    if (keys.some((k) => k.indexOf(q) === 0 || words.some((w) => k.split(" ").indexOf(w) >= 0))) out.push(r.n);
    if (out.length >= max) break;
  }
  return out;
}

/** OpenBible's confidence in a place's modern site, in words (our map's scale). */
export const CONFIDENCE_WORDS = ["uncertain", "likely", "widely agreed"] as const;
