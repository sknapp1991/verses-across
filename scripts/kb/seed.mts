/**
 * Knowledge base, step 1 (docs/knowledge-base-plan.md section 4.4): the entity list for the first slice.
 * Run: npx tsx scripts/kb/seed.mts   →   data/kb/entities.json
 *
 * - People: the 77 profile people (src/lib/people-data.ts, our bios in data/people/bios-*.json). Their English
 *   Wikipedia title (the profile's cached summary title) is kept only as a lookup key: Ask AI marks names with it.
 * - Places: the Bible places named in the most chapters (public/places/index.json `w`, built from OpenBible.info's
 *   geocoding data, CC BY 4.0, data/raw/places): every place with w >= 12, then the next ones in order until there are
 *   100 entries. A few OpenBible places are one place under two names ("Zion" the city and "Mount Zion"; "Horeb",
 *   "Mount Sinai" and its wilderness; "Ramah 4" = "Ramah 1"; the city and region of Samaria; the plains of Moab):
 *   those are joined into one entry (MERGE below). Each place keeps OpenBible's id, its Wikidata QID when OpenBible
 *   links one, its TIPNR-style id (Name@Ref), its modern identification and confidence, and every verse reference.
 *
 * Nothing here is written for readers: the summaries are in data/kb/place-summaries.json (ours, CC0) and the bios in
 * data/people; scripts/kb/build.mts joins them.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { PEOPLE } from "../../src/lib/people-data";

type IndexPlace = { id: string; n: string; c: number; t: string; m?: string; k?: string[]; b: [string, number[]][]; w: number };
type Ancient = {
  id: string;
  friendly_id: string;
  extra: string;
  linked_data?: Record<string, { id?: string }>;
  identifications: { description?: string; id_source?: string; score?: { time_total?: number; vote_total?: number } }[];
};

export type SeedPlace = {
  slug: string;
  kind: "place";
  name: string;
  /** other names readers meet (KJV spellings, OpenBible's other names, joined places) */
  aka: string[];
  qid: string | null;
  openbible: string[];
  tipnr: string[];
  type: string;
  /** OpenBible's modern identification of the best candidate, and its confidence (0 low … 2 high, our map's scale) */
  modern: string | null;
  confidence: number;
  /** OpenBible's candidate identifications, best first (plain text, its markup removed) */
  candidates: string[];
  /** every verse naming it (OSIS, e.g. "Gen.12.10"), in OpenBible's order */
  osis: string[];
  /** chapters naming it (our places index `w`), the ranking key */
  chapters: number;
};
export type SeedPerson = {
  slug: string;
  kind: "person" | "deity" | "spirit" | "creature" | "legendary" | "group" | "place-thing";
  name: string;
  aka: string[];
  /** the English Wikipedia title (lookup key for Ask AI's [[Title]] marks; no text is taken from it) */
  enwiki: string | null;
  tradition: string;
};

const PLACES_WANTED = 100;
/** OpenBible ids joined into another entry (the key's place absorbs the listed ones). */
const MERGE: Record<string, string[]> = {
  af20c46: ["abd9596"], // Zion (another name for Jerusalem) + Mount Zion
  abfba2a: ["a9bb03e", "ae50cf1"], // Mount Sinai + Mount Horeb + the wilderness of Sinai
  a6d57ed: ["a90f6e1"], // Ramah 1 + Ramah 4 ("another name for Ramah 1")
  a041bb3: ["a282dce"], // Samaria the city + the region named after it
  aa0b1d6: ["aca767b"], // Moab + the plains of Moab
  a4cc324: ["af4c2cd"], // the river Arnon + its valley
};
/** Other names OpenBible lists that would send a reader to the wrong entry (a translation's variant reading). */
const NOT_AKA: Record<string, string[]> = {
  a2735ff: ["Syria", "Esau"],
  a197f19: ["Achaia"],
  ac71e65: ["Palestine"],
  a69c1d4: ["Syria-damascus"],
  a159fa4: ["Syria-damascus"],
};
/** Our entry names where OpenBible's display name is a KJV form or a people's name (the KJV form stays an aka). */
const NAMES: Record<string, { name: string; slug?: string }> = {
  af20c46: { name: "Zion" },
  abfba2a: { name: "Mount Sinai" },
  a041bb3: { name: "Samaria" },
  aa0b1d6: { name: "Moab" },
  a6d57ed: { name: "Ramah" },
  a159fa4: { name: "Aram (Syria)", slug: "aram" },
  a32a4f8: { name: "Chaldea" },
  a64f355: { name: "Bethel" },
  a112427: { name: "Bethlehem" },
  a98e4d7: { name: "Sidon" },
  ac71e65: { name: "Philistia" },
  a033b84: { name: "Susa" },
  ac5a1ec: { name: "Cush", slug: "cush" },
  a9bba61: { name: "Kiriath-jearim" },
  af92088: { name: "Jabesh-gilead" },
  ac2cef0: { name: "Kadesh-barnea" },
  ad2f6c2: { name: "Beersheba" },
  a149f13: { name: "Judea" },
  a84f426: { name: "City of David" },
  a3e21c6: { name: "Mount Carmel" },
  a053f15: { name: "Carmel (Judah)", slug: "carmel-judah" },
  a513646: { name: "Dan (city)", slug: "dan-city" },
  ac2c4c5: { name: "Mount of Olives" },
  a3d18b2: { name: "Red Sea" },
  ae981db: { name: "Mount Seir", slug: "seir" },
  a341fe8: { name: "Mount Hermon", slug: "hermon" },
  af3daeb: { name: "Eden" },
  ae41ab4: { name: "Antioch" },
  a81ab85: { name: "Sheba" },
  ae067b5: { name: "Rabbah" },
};

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const plain = (s: string | undefined) => (s ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

export function seedPlaces(): SeedPlace[] {
  const index = (JSON.parse(readFileSync("public/places/index.json", "utf8")) as { places: IndexPlace[] }).places;
  const ancient = new Map<string, Ancient>();
  for (const line of readFileSync("data/raw/places/ancient.jsonl", "utf8").split("\n"))
    if (line.trim()) {
      const a = JSON.parse(line) as Ancient;
      ancient.set(a.id, a);
    }
  const absorbed = new Set(Object.values(MERGE).flat());
  const ranked = [...index].sort((a, b) => b.w - a.w || a.n.localeCompare(b.n));
  const picked: IndexPlace[] = [];
  for (const p of ranked) {
    const id = p.id.split("/")[0];
    if (absorbed.has(id)) continue;
    if (p.w < 12 && picked.length >= PLACES_WANTED) break;
    picked.push(p);
  }
  const byId = new Map(index.map((p) => [p.id.split("/")[0], p]));
  const out = picked.map((p) => {
    const id = p.id.split("/")[0];
    const ids = [id, ...(MERGE[id] ?? [])];
    const parts = ids.map((x) => ({ idx: byId.get(x)!, a: ancient.get(x)! }));
    const linked = parts.flatMap(({ a }) => Object.values(a.linked_data ?? {}).map((v) => v.id).filter((v): v is string => typeof v === "string"));
    const qid = linked.find((v) => /^Q\d+$/.test(v)) ?? null;
    const tipnr = [...new Set(linked.filter((v) => /@/.test(v)))];
    const osis = [...new Set(parts.flatMap(({ a }) => (JSON.parse(a.extra) as { osises?: string[] }).osises ?? []))];
    const named = NAMES[id];
    const friendly = parts[0].a.friendly_id.replace(/\s+\d+$/, "");
    const name = named?.name ?? friendly;
    const aka = [
      ...new Set(
        [p.n, friendly, ...parts.slice(1).map(({ idx, a }) => [idx.n, a.friendly_id.replace(/\s+\d+$/, "")]).flat(), ...(p.k ?? [])].filter(
          (x) => x && x !== name && !/^(tel|tell|khirbet|ain|al|el|jebel|wadi)\b/i.test(x) && x.toLowerCase() !== (p.m ?? "").toLowerCase(),
        ),
      ),
    ];
    return {
      slug: named?.slug ?? slugify(name),
      kind: "place" as const,
      name,
      aka,
      qid,
      openbible: ids,
      tipnr,
      type: p.t,
      modern: p.m && p.m !== "undefined" ? p.m : null,
      confidence: p.c,
      candidates: parts[0].a.identifications.map((i) => plain(i.description)).filter(Boolean).slice(0, 4),
      osis,
      chapters: parts.reduce((n, { idx }) => n + idx.w, 0),
    };
  });
  // an "other name" that is another entry's own name (Hermon's "Lebanon", Geba's "Gibeah") is left out
  const names = new Set(out.map((e) => e.name.toLowerCase()));
  for (const e of out) {
    const bad = new Set((NOT_AKA[e.openbible[0]] ?? []).map((x) => x.toLowerCase()));
    e.aka = e.aka.filter((a) => !names.has(a.toLowerCase()) && !bad.has(a.toLowerCase()));
  }
  return out;
}

export function seedPeople(): SeedPerson[] {
  return PEOPLE.map((p) => ({
    slug: p.slug,
    kind: p.bio!.kind,
    name: p.name,
    aka: [...new Set([...p.aka, ...(p.summary && p.summary.title !== p.name ? [p.summary.title] : [])])],
    enwiki: p.summary?.source === "Wikipedia" ? p.summary.title : null,
    tradition: p.bio!.tradition,
  }));
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/kb/seed.mts")) {
  const places = seedPlaces();
  const people = seedPeople();
  const slugs = [...places, ...people].map((e) => e.slug);
  const dup = slugs.filter((s, i) => slugs.indexOf(s) !== i);
  if (dup.length) throw new Error(`duplicate slugs: ${dup.join(", ")}`);
  mkdirSync("data/kb", { recursive: true });
  writeFileSync("data/kb/entities.json", JSON.stringify({ people, places }, null, 1) + "\n");
  console.log(`data/kb/entities.json: ${people.length} people, ${places.length} places`);
}
