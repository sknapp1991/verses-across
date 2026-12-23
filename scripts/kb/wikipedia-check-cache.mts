/**
 * Knowledge base: the text-overlap check's reference copy (docs/knowledge-base-plan.md section 9: "no n-gram overlap
 * with Wikipedia's text beyond a small threshold"). Fetches the plain-text lead section of each place's English
 * Wikipedia article (titles from data/kb/wikidata.json) into data/raw/kb/wp-leads.json, which is NOT in git and is
 * never shown or reused: scripts/test-kb.mts only compares our summaries against it. People are checked against the
 * Wikipedia summaries the profiles already cache (src/lib/people-data.ts).
 * Run: npx tsx scripts/kb/wikipedia-check-cache.mts
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const OUT = "data/raw/kb/wp-leads.json";
const UA = "VersesAcross-kb/0.1 (reference build; contact via the site)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const wd = JSON.parse(readFileSync("data/kb/wikidata.json", "utf8")) as Record<string, { enwiki: string | null }>;
const seed = JSON.parse(readFileSync("data/kb/entities.json", "utf8")) as { places: { slug: string }[] };
const have: Record<string, string> = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
const want = seed.places.map((p) => ({ slug: p.slug, title: wd[p.slug]?.enwiki })).filter((x): x is { slug: string; title: string } => !!x.title && !have[x.slug]);

mkdirSync("data/raw/kb", { recursive: true });
for (let i = 0; i < want.length; i += 20) {
  const batch = want.slice(i, i + 20);
  const url = `https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: "query", format: "json", prop: "extracts", exintro: "1", explaintext: "1", exlimit: "20", redirects: "1", titles: batch.map((b) => b.title).join("|") })}`;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`wikipedia ${res.status}`);
  const j = (await res.json()) as { query?: { pages?: Record<string, { title: string; extract?: string }>; redirects?: { from: string; to: string }[]; normalized?: { from: string; to: string }[] } };
  const alias = new Map<string, string>();
  for (const r of [...(j.query?.normalized ?? []), ...(j.query?.redirects ?? [])]) alias.set(r.from, r.to);
  const byTitle = new Map(Object.values(j.query?.pages ?? {}).map((p) => [p.title, p.extract ?? ""]));
  for (const b of batch) {
    let t = b.title;
    for (let k = 0; k < 3 && alias.has(t); k++) t = alias.get(t)!;
    const text = byTitle.get(t);
    if (text) have[b.slug] = text;
  }
  await sleep(1500);
}
writeFileSync(OUT, JSON.stringify(have));
console.log(`${OUT}: ${Object.keys(have).length} leads`);
