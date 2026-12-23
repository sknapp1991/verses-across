/**
 * Knowledge base, step 2 (docs/knowledge-base-plan.md section 4.4): facts and names from Wikidata (CC0: no credit
 * required; we credit it anyway). Run after seed.mts: npx tsx scripts/kb/wikidata.mts [--offline]
 *
 * One `wbgetentities` request per 50 items, with a generic User-Agent and a pause between requests. People are looked
 * up by their English Wikipedia title (sitelinks), places by the QID OpenBible links. The raw answers are cached in
 * data/raw/kb/wd/ (not in git), so a rerun with --offline needs no network. Output: data/kb/wikidata.json, trimmed to
 * what we use: the QID, the English description and aliases, labels in our ~30 languages, the English Wikipedia title
 * (a lookup key for Ask AI's [[Title]] marks), coordinates (P625), the Pleiades id (P1584) and a few dates.
 * No Wikipedia text is fetched or stored.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const LANGS = ["en", "es", "pt", "fr", "de", "it", "ru", "zh-hans", "zh-hant", "hi", "bn", "ur", "ar", "fa", "id", "sw", "ko", "vi", "uk", "pl", "tr", "ja", "he", "el", "am", "ta", "te", "tl", "ro", "nl"];
const CACHE = "data/raw/kb/wd";
const UA = "VersesAcross-kb/0.1 (reference build; contact via the site)";
const offline = process.argv.includes("--offline");

type Seed = { people: { slug: string; enwiki: string | null }[]; places: { slug: string; qid: string | null }[] };
type WdEntity = {
  id: string;
  missing?: string;
  labels?: Record<string, { value: string }>;
  descriptions?: Record<string, { value: string }>;
  aliases?: Record<string, { value: string }[]>;
  sitelinks?: Record<string, { title: string }>;
  claims?: Record<string, { mainsnak?: { datavalue?: { value: unknown } } }[]>;
};
export type WdFacts = {
  qid: string;
  enwiki: string | null;
  description: string | null;
  aliases: string[];
  labels: Record<string, string>;
  coords: [number, number] | null;
  pleiades: string | null;
  born: string | null;
  died: string | null;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(params: Record<string, string>, cacheKey: string): Promise<{ entities?: Record<string, WdEntity> }> {
  const file = `${CACHE}/${cacheKey}.json`;
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  if (offline) throw new Error(`not cached: ${file}`);
  const url = `https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: "wbgetentities", format: "json", props: "labels|descriptions|aliases|sitelinks|claims", languages: LANGS.join("|"), sitefilter: "enwiki", ...params })}`;
  let res = await fetch(url, { headers: { "User-Agent": UA } });
  // busy (429/503): wait as asked (Retry-After, else 30 s), up to three times
  for (let tries = 0; (res.status === 429 || res.status === 503) && tries < 3; tries++) {
    await sleep(Math.min(120, Number(res.headers.get("retry-after")) || 30) * 1000);
    res = await fetch(url, { headers: { "User-Agent": UA } });
  }
  if (!res.ok) throw new Error(`wikidata ${res.status}`);
  const json = await res.json();
  if (!(json as { error?: unknown }).error) writeFileSync(file, JSON.stringify(json));
  else throw new Error(`wikidata error: ${JSON.stringify((json as { error: unknown }).error).slice(0, 200)}`);
  await sleep(1500);
  return json;
}

const claim = (e: WdEntity, p: string) => e.claims?.[p]?.[0]?.mainsnak?.datavalue?.value;
const time = (v: unknown) => (v && typeof v === "object" && "time" in v ? String((v as { time: string }).time).replace(/^\+/, "").replace(/T.*$/, "") : null);

function trim(e: WdEntity): WdFacts {
  const c = claim(e, "P625") as { latitude?: number; longitude?: number } | undefined;
  const labels: Record<string, string> = {};
  for (const l of LANGS) if (e.labels?.[l]) labels[l] = e.labels[l].value;
  return {
    qid: e.id,
    enwiki: e.sitelinks?.enwiki?.title ?? null,
    description: e.descriptions?.en?.value ?? null,
    aliases: (e.aliases?.en ?? []).map((a) => a.value),
    labels,
    coords: c && typeof c.latitude === "number" && typeof c.longitude === "number" ? [Math.round(c.latitude * 1e4) / 1e4, Math.round(c.longitude * 1e4) / 1e4] : null,
    pleiades: typeof claim(e, "P1584") === "string" ? (claim(e, "P1584") as string) : null,
    born: time(claim(e, "P569")),
    died: time(claim(e, "P570")),
  };
}

async function main() {
  mkdirSync(CACHE, { recursive: true });
  const seed = JSON.parse(readFileSync("data/kb/entities.json", "utf8")) as Seed;
  const out: Record<string, WdFacts> = {};
  // places: by QID
  const placeQ = seed.places.filter((p) => p.qid);
  for (let i = 0; i < placeQ.length; i += 50) {
    const batch = placeQ.slice(i, i + 50);
    const r = await get({ ids: batch.map((p) => p.qid!).join("|") }, `places-${i / 50}`);
    for (const p of batch) {
      const e = r.entities?.[p.qid!];
      if (e && !e.missing) out[p.slug] = trim(e);
    }
  }
  // people: by English Wikipedia title
  const people = seed.people.filter((p) => p.enwiki);
  for (let i = 0; i < people.length; i += 50) {
    const batch = people.slice(i, i + 50);
    const r = await get({ sites: "enwiki", titles: batch.map((p) => p.enwiki!).join("|") }, `people-${i / 50}`);
    const byTitle = new Map(Object.values(r.entities ?? {}).filter((e) => !e.missing && e.sitelinks?.enwiki).map((e) => [e.sitelinks!.enwiki.title, e]));
    for (const p of batch) {
      const e = byTitle.get(p.enwiki!) ?? byTitle.get(p.enwiki!.replace(/_/g, " "));
      if (e) out[p.slug] = trim(e);
    }
  }
  writeFileSync("data/kb/wikidata.json", JSON.stringify(out, null, 1) + "\n");
  const missing = [...seed.people, ...seed.places].filter((e) => !out[e.slug]).map((e) => e.slug);
  console.log(`data/kb/wikidata.json: ${Object.keys(out).length} entries; none for ${missing.length}: ${missing.join(", ")}`);
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/kb/wikidata.mts")) void main();
