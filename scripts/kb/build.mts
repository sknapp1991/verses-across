/**
 * Knowledge base, the build (docs/knowledge-base-plan.md sections 4.2-4.4): joins the seed, Wikidata's names, our
 * place summaries and our people bios, works out "what links here" for every entry, and writes the static files
 * src/lib/ref.ts describes (public/ref/index.json + public/ref/e/<shard>.json). Rerun after any article, theme, study
 * path or doorway ships. Run: npx tsx scripts/kb/build.mts
 *
 * Place summaries: data/kb/drafts/places-<n>.json (Sonnet drafts from data/kb/drafts/facts-<n>.json, checked against
 * our KJV files) are merged into data/kb/place-summaries.json the first time; after that the merged file is the one
 * to edit (a reviewer's fixes go there).
 *
 * What links here (all at build time):
 *  - articles: people from their profile's curated mentions (published articles only); places by their names in the
 *    articles' text at every depth, scripture quotations (blockquotes) left out;
 *  - themes: places when a theme passage is a verse that names the place (OpenBible's verse list); people when a
 *    theme passage's text names them (Bible passages only for people of the Jewish and Christian traditions, so
 *    "Hermes" in Romans 16 isn't the god);
 *  - study paths and doorways: their own text (titles, notes, questions, points) names the entry;
 *  - verses: places, every verse OpenBible lists; people, a short hand list (Enoch, Leviathan).
 * Names shared by two entries ("Carmel") count for one owner only; a few names too ambiguous in running text ("Dan",
 * "Asia", "Ai") are never matched in text (their verses and themes still link).
 *
 * OpenBible's "modern site" is shown only for towns, mountains and hills: for regions, rivers and peoples it names a
 * single town (Egypt = Ain Shams), and the drafters found several wrong coordinates (Aram, Libnah, Persia), so no
 * coordinates are shown at all in this slice.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { PEOPLE } from "../../src/lib/people-data";
import { booksOfWork, serverReadHref } from "../../src/lib/catalog";
import { traditionHref } from "../../src/lib/tradition-ids";
import { REF_VERSES_SHOWN, refKey, refShard, type RefEntry, type RefIndex, type RefIndexRow, type RefKind, type RefLink } from "../../src/lib/ref";
import { osisParts, osisRef } from "./osis";

type SeedPlace = { slug: string; name: string; aka: string[]; qid: string | null; type: string; modern: string | null; confidence: number; candidates: string[]; osis: string[] };
type SeedPerson = { slug: string; kind: RefKind; name: string; aka: string[]; enwiki: string | null; tradition: string };
type Wd = { qid: string; enwiki: string | null; aliases: string[]; labels: Record<string, string> };
type PlaceText = { line: string; summary: string; key_refs: string[] };
type Bio = { bio: string; oneLine: string; tradition: string; born?: number | string | null; died?: number | string | null; eraNote?: string };

const read = <T,>(p: string): T => JSON.parse(readFileSync(p, "utf8")) as T;
const seed = read<{ people: SeedPerson[]; places: SeedPlace[] }>("data/kb/entities.json");
const wd = read<Record<string, Wd>>("data/kb/wikidata.json");
const bios: Record<string, Bio> = { ...read<Record<string, Bio>>("data/people/bios-1.json"), ...read<Record<string, Bio>>("data/people/bios-2.json") };

/* ---------- our place summaries ---------- */
const SUMMARIES = "data/kb/place-summaries.json";
if (!existsSync(SUMMARIES)) {
  const merged: Record<string, PlaceText> = {};
  for (const f of readdirSync("data/kb/drafts").filter((f) => /^places-\d+\.json$/.test(f)).sort())
    for (const p of read<(PlaceText & { slug: string })[]>(`data/kb/drafts/${f}`)) merged[p.slug] = { line: p.line, summary: p.summary, key_refs: p.key_refs };
  writeFileSync(SUMMARIES, JSON.stringify(merged, null, 1) + "\n");
}
const placeText = read<Record<string, PlaceText>>(SUMMARIES);

/**
 * Small wording changes to a few bios for the entries only, where a sentence matched Wikipedia's for 8+ words
 * (scripts/test-kb.mts; the profiles keep the bio as written).
 */
const BIO_EDITS: Record<string, [string, string][]> = {
  vishnu: [["Vishnu is one of the principal deities of Hinduism.", "Vishnu is one of the great gods of Hinduism."]],
  shiva: [["Shiva is one of the principal deities of Hinduism.", "Shiva is one of the great gods of Hinduism."]],
};
const editBio = (slug: string, text: string) => (BIO_EDITS[slug] ?? []).reduce((t, [a, b]) => (t.includes(a) ? t.replace(a, b) : (() => { throw new Error(`bio edit for ${slug} no longer matches`); })()), text);

/** Other names shown on the entry but not used to find it: they are better known as someone else ("Rama", Matthew's
 * spelling of Ramah, is the Hindu Rama first; "Carmel" alone is Mount Carmel). Compared as lookup keys, so a label in another language that
 * reads the same ("Ramá") is left out too. */
const NOT_FOUND_BY: Record<string, string[]> = { ramah: ["Rama"], "carmel-judah": ["Carmel"] };

/** Kinds of place whose OpenBible "modern site" is a real site (not one town standing for a region). */
const SITE_TYPES = new Set(["settlement", "mountain", "hill"]);
/** A few people's key passages (the profiles have no verse lists yet). */
const PERSON_REFS: Record<string, string[]> = {
  enoch: ["Genesis 5:18", "Genesis 5:24", "Luke 3:37", "Hebrews 11:5", "Jude 1:14"],
  leviathan: ["Job 3:8", "Job 41:1", "Psalm 74:14", "Psalm 104:26", "Isaiah 27:1"],
};
/** Never matched in running text (verses and themes still link). */
const NO_TEXT_MATCH = new Set(["dan-city", "asia", "ai", "carmel-judah", "mara", "geshur", "ra"]);
/** A name two entries share goes to one of them. */
const OWNER: Record<string, string> = { Carmel: "mount-carmel" };

/* ---------- the entries, without links ---------- */
const bookOrder = new Map(booksOfWork("bible").map((b, i) => [b.id, i]));
const sortOsis = (list: string[]) =>
  [...list]
    .filter((o) => osisParts(o))
    .sort((a, b) => {
      const x = osisParts(a)!;
      const y = osisParts(b)!;
      return (bookOrder.get(x.book) ?? 99) - (bookOrder.get(y.book) ?? 99) || x.chapter - y.chapter || Number(x.verse) - Number(y.verse);
    });
const yearText = (y: number | string | null | undefined) => (y === null || y === undefined || y === "" ? "" : typeof y === "number" ? (y < 0 ? `${-y} BCE` : `${y} CE`) : y);
const otherLangs = (l: Record<string, string>) => Object.fromEntries(Object.entries(l).filter(([k]) => k !== "en"));
const noLinks = () => ({ articles: [], themes: [], paths: [], doorways: [], verses: [], versesTotal: 0 });

const entries: RefEntry[] = [];
for (const p of seed.people) {
  const person = PEOPLE.find((x) => x.slug === p.slug)!;
  const bio = bios[person.name];
  const w = wd[p.slug];
  const born = yearText(bio.born);
  const died = yearText(bio.died);
  entries.push({
    slug: p.slug,
    kind: p.kind,
    name: p.name,
    aka: p.aka,
    line: bio.oneLine.replace(/\.$/, ""),
    summary: editBio(p.slug, bio.bio),
    tradition: bio.tradition,
    qid: w?.qid ?? null,
    labels: w ? otherLangs(w.labels) : {},
    facts: { ...(born || died ? { dates: `${born || "?"} to ${died || "?"}` } : {}), ...(bio.eraNote ? { era: bio.eraNote } : {}) },
    refs: PERSON_REFS[p.slug] ?? [],
    works: person.works.map((x) => ({ href: serverReadHref({ work: x.work, book: x.book, chapter: x.chapter }, x.version ? [x.version] : undefined), title: x.title, ...(x.note ? { note: x.note } : {}) })),
    links: noLinks(),
    sources: ["Our own bio, written for Verses Across"],
    credits: w ? ["Names in other languages: Wikidata (CC0)"] : [],
    written: "bio",
  });
}
for (const p of seed.places) {
  const t = placeText[p.slug];
  if (!t) throw new Error(`no summary for ${p.slug}`);
  const w = wd[p.slug];
  const qid = w?.qid ?? p.qid;
  const sorted = sortOsis(p.osis);
  entries.push({
    slug: p.slug,
    kind: "place",
    name: p.name,
    aka: p.aka,
    line: t.line.replace(/\.$/, ""),
    summary: t.summary,
    tradition: "Bible",
    qid,
    labels: w ? otherLangs(w.labels) : {},
    facts: SITE_TYPES.has(p.type) && p.modern ? { type: p.type, modern: p.modern, confidence: Math.max(0, Math.min(2, p.confidence)) as 0 | 1 | 2 } : { type: p.type },
    refs: t.key_refs,
    works: [],
    links: { ...noLinks(), verses: sorted.slice(0, REF_VERSES_SHOWN).map(osisRef), versesTotal: sorted.length },
    sources: [
      "OpenBible.info's Bible geocoding (the modern site, how sure it is, and the verses naming the place)",
      ...(qid ? [`Wikidata ${qid} (other names)`] : []),
      "The Bible text (King James Version) for each event named",
    ],
    credits: ["Place data: OpenBible.info, CC BY 4.0", ...(w ? ["Names in other languages: Wikidata (CC0)"] : [])],
    written: "drafted",
  });
}
for (const s of Object.keys(PERSON_REFS)) {
  const e = entries.find((x) => x.slug === s)!;
  e.links.verses = PERSON_REFS[s];
  e.links.versesTotal = PERSON_REFS[s].length;
}
const bySlug = new Map(entries.map((e) => [e.slug, e]));

/* ---------- names to look for in running text ---------- */
const nameOwners = new Map<string, Set<string>>();
const textNames = new Map<string, string[]>();
for (const e of entries) {
  if (NO_TEXT_MATCH.has(e.slug)) continue;
  const skip = NOT_FOUND_BY[e.slug] ?? [];
  const list = [...new Set([e.name.replace(/\s*\([^)]*\)$/, ""), ...e.aka.filter((a) => a.length >= 4 && skip.indexOf(a) < 0)].filter((n) => /^[A-Z]/.test(n)))];
  textNames.set(e.slug, list);
  for (const n of list) (nameOwners.get(n) ?? nameOwners.set(n, new Set()).get(n)!).add(e.slug);
}
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const nameRe = new Map<string, RegExp>();
for (const [slug, list] of textNames) {
  const mine = list.filter((n) => (nameOwners.get(n)!.size === 1 ? true : OWNER[n] === slug));
  if (mine.length) nameRe.set(slug, new RegExp(`(?<![\\p{L}\\p{N}'’-])(?:${mine.map(esc).join("|")})(?![\\p{L}\\p{N}-])`, "u"));
}
/** The entries a text names. */
export const namedIn = (text: string) => [...nameRe].filter(([, re]) => re.test(text)).map(([slug]) => slug);
const strip = (html: string) =>
  html
    .replace(/<blockquote[\s\S]*?<\/blockquote>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&[a-z]+;/g, " ");

const add = (slug: string, group: "articles" | "themes" | "paths" | "doorways", link: RefLink) => {
  const e = bySlug.get(slug);
  if (e && !e.links[group].some((l) => l.href === link.href)) e.links[group].push(link);
};

/* articles */
type ArticleFile = { slug: string; title: string; status: string; tiers?: Record<string, { html: string }> };
const articles = readdirSync("public/articles")
  .filter((f) => f.endsWith(".json") && f !== "index.json")
  .map((f) => read<ArticleFile>(`public/articles/${f}`))
  .filter((a) => a.status === "published")
  .sort((a, b) => a.title.localeCompare(b.title));
for (const a of articles) {
  const text = Object.values(a.tiers ?? {}).map((t) => strip(t.html)).join("\n");
  for (const slug of namedIn(text)) if (bySlug.get(slug)!.kind === "place") add(slug, "articles", { href: `/articles/${a.slug}`, title: a.title });
}
for (const p of PEOPLE)
  for (const m of p.mentions) {
    const a = articles.find((x) => x.slug === m.slug);
    if (a) add(p.slug, "articles", { href: `/articles/${a.slug}`, title: a.title });
  }

/* themes */
type Theme = { id: string; name: string; side?: string; traditions?: { passages: { ref: string; text: string }[] }[] };
const versesOf = new Map<string, Set<string>>();
for (const p of seed.places)
  for (const o of p.osis) {
    const x = osisParts(o);
    if (!x) continue;
    const k = `${x.book}/${x.chapter}:${x.verse}`;
    (versesOf.get(k) ?? versesOf.set(k, new Set()).get(k)!).add(p.slug);
  }
const BIBLICAL = new Set(["Judaism", "Christianity"]);
for (const f of readdirSync("public/themes").filter((f) => f.endsWith(".json") && f !== "index.json").sort()) {
  const t = read<Theme>(`public/themes/${f}`);
  if ((t.side ?? "scriptures") !== "scriptures") continue;
  const link = { href: `/themes/${t.id}`, title: t.name };
  for (const tr of t.traditions ?? [])
    for (const ps of tr.passages) {
      const m = /^(bible|tanakh)\/([a-z0-9]+)\/(\d+):(\d+)/.exec(ps.ref);
      if (m) for (const slug of versesOf.get(`${m[2]}/${m[3]}:${m[4]}`) ?? []) add(slug, "themes", link);
      for (const slug of namedIn(ps.text)) {
        const e = bySlug.get(slug)!;
        // not from the Bible for gods of other traditions, and not a work named after the entry (Hobbes' Leviathan)
        if (e.kind === "place" || (m && !BIBLICAL.has(e.tradition)) || ps.ref.split("/")[0].indexOf(slug) >= 0) continue;
        add(slug, "themes", link);
      }
    }
}

/* study paths */
type Day = { title: string; note?: string; question?: string };
type PathFile = { id: string; title: string; weeks: { title: string; days: Day[] }[] };
for (const id of read<string[]>("data/study-paths/index.json")) {
  const p = read<PathFile>(`data/study-paths/${id}.json`);
  let n = 0;
  for (const w of p.weeks)
    for (const d of w.days) {
      n++;
      for (const slug of namedIn([d.title, d.note, d.question].filter(Boolean).join("\n")))
        add(slug, "paths", { href: `/study-paths?path=${encodeURIComponent(p.id)}&day=${n}&view=day`, title: `${p.title}: ${d.title}` });
    }
}

/* doorways (their reading lists and sources left out: titles of books, not the tradition's own words) */
const flat = (v: unknown): string => (typeof v === "string" ? v : Array.isArray(v) ? v.map(flat).join("\n") : v && typeof v === "object" ? Object.values(v).map(flat).join("\n") : "");
for (const f of readdirSync("data/traditions").filter((f) => f.endsWith(".json")).sort()) {
  const d = read<{ id: string; name: string; glance?: unknown; intro?: unknown; sections?: unknown }>(`data/traditions/${f}`);
  for (const slug of namedIn(flat([d.glance, d.intro, d.sections]))) add(slug, "doorways", { href: traditionHref(d.id), title: `${d.name}: a doorway` });
}

/* ---------- write ---------- */
const index: RefIndex = {
  v: 1,
  rows: entries
    .map((e): RefIndexRow => {
      const w = wd[e.slug];
      const enwiki = seed.people.find((x) => x.slug === e.slug)?.enwiki;
      // Wikidata's English aliases are left out of matching (Fable, Dec 22: Mara carries "Kṛṣṇa", so "Krsna" found Mara):
      // only our own other names, the Wikipedia title and the labels in other languages
      const found = [...new Set([...e.aka, ...(enwiki ? [enwiki] : []), ...(w?.enwiki ? [w.enwiki] : []), ...Object.values(e.labels)])];
      const skip = (NOT_FOUND_BY[e.slug] ?? []).map(refKey);
      return { s: e.slug, n: e.name, k: e.kind, l: e.line, f: found.filter((x) => x !== e.name && skip.indexOf(refKey(x)) < 0) };
    })
    .sort((a, b) => a.n.localeCompare(b.n)),
};
// an other name that is another entry's own name (Wikidata's "Syria" for Damascus) would send a reader to the wrong entry
for (const r of index.rows) r.f = r.f.filter((x) => !index.rows.some((o) => o !== r && o.n.toLowerCase() === x.toLowerCase()));

rmSync("public/ref/e", { recursive: true, force: true });
mkdirSync("public/ref/e", { recursive: true });
writeFileSync("public/ref/index.json", JSON.stringify(index));
const shards = new Map<string, Record<string, RefEntry>>();
for (const e of entries) {
  const k = refShard(e.slug);
  (shards.get(k) ?? shards.set(k, {}).get(k)!)[e.slug] = e;
}
for (const [k, v] of shards) writeFileSync(`public/ref/e/${k}.json`, JSON.stringify(v));
const count = (g: "articles" | "themes" | "paths" | "doorways" | "verses") => entries.filter((e) => e.links[g].length).length;
console.log(
  `public/ref: ${entries.length} entries (${seed.people.length} people, ${seed.places.length} places) in ${shards.size} shards; ` +
    `with articles ${count("articles")}, themes ${count("themes")}, study paths ${count("paths")}, doorways ${count("doorways")}, verses ${count("verses")}; ` +
    `index ${(JSON.stringify(index).length / 1024).toFixed(0)} KB`,
);
