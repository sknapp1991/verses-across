/**
 * People in the articles (the private lab, hub b81ba4ff):
 * - every name in data/articles/references.json has a profile, with a unique slug;
 * - each profile's articles match the built public/articles (published in `mentions`, review in `review`, the
 *   depths whose study guide lists the name);
 * - each summary is the cached Wikipedia text with its source, title and link, and the page credits it (CC BY-SA 4.0);
 * - the works are real catalog works, and a hand-listed work's catalog entry names the person;
 * - the pages are founder-gated and noindex, in the private lab's list, and nowhere in the sitemap;
 * - the Profile link on an article's name card is founder-only, and no public file names the lab or the people data.
 *
 *   npx tsx scripts/test-people.mts      (after npx tsx scripts/build-articles.mts, which writes src/lib/people-data.ts)
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { PEOPLE } from "../src/lib/people-data";
import { personSlug } from "../src/lib/people";
import { PEOPLE_PATH, PENDING_RELEASES, PRIVATE_LAB_SEGMENT, PRIVATE_PAGES } from "../src/lib/private-lab";
import { sitemapParts } from "../src/lib/sitemap-parts";
import { buildPeople, WORKS } from "./build-people.mjs";

let fails = 0;
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const root = path.join(import.meta.dirname, "..");
const read = (f: string) => readFileSync(path.join(root, f), "utf8");
const json = (f: string) => JSON.parse(read(f));

const refs = json("data/articles/references.json") as { names: Record<string, { wiki?: string; aka?: string[] }>; books: Record<string, { by?: string; read?: string }> };
const cache = json("data/articles/refs-cache.json") as Record<string, { source: string; title: string; text: string; url: string }>;
const cat = json("data/catalog.json") as { works: { id: string }[]; versions: { id: string; work: string }[]; religions: { collections: { items: { id: string; work?: string }[] }[] }[] };
const index = json("public/articles/index.json") as { slug: string; title: string; status: string }[];

// every name, one profile each
const names = Object.keys(refs.names);
ok(PEOPLE.length === names.length, `one profile per name (${PEOPLE.length} profiles, ${names.length} names)`);
for (const n of names) {
  const p = PEOPLE.find((x) => x.name === n);
  ok(!!p, `${n}: has a profile`);
  if (p) {
    ok(p.slug === personSlug(n), `${n}: slug is personSlug(name) (the Profile link builds it the same way)`);
    ok(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug), `${n}: slug "${p.slug}" is plain`);
    ok(JSON.stringify(p.aka) === JSON.stringify(refs.names[n].aka ?? []), `${n}: other spellings kept`);
  }
}
ok(new Set(PEOPLE.map((p) => p.slug)).size === PEOPLE.length, "slugs are unique");
ok(JSON.stringify(buildPeople()) === JSON.stringify(PEOPLE), "src/lib/people-data.ts is up to date (run scripts/build-articles.mts)");

// mentions, from the built articles
const want = new Map<string, { published: Map<string, string[]>; review: Map<string, string[]> }>();
for (const a of index) {
  if (a.status !== "published" && a.status !== "review") continue;
  const art = json(`public/articles/${a.slug}.json`) as { tiers: Record<string, { study?: { kind: string; label: string }[] }> };
  for (const d of ["short", "medium", "long"])
    for (const s of art.tiers[d]?.study ?? []) {
      if (s.kind !== "name") continue;
      const w = want.get(s.label) ?? { published: new Map(), review: new Map() };
      const m = a.status === "published" ? w.published : w.review;
      m.set(a.slug, [...(m.get(a.slug) ?? []), d]);
      want.set(s.label, w);
    }
}
const titles = new Map(index.map((a) => [a.slug, a]));
const flat = (m: Map<string, string[]> | undefined) => [...(m ?? new Map<string, string[]>())].map(([s, d]) => `${s}:${d.join("+")}`).sort().join(" ");
for (const p of PEOPLE) {
  const w = want.get(p.name);
  ok(flat(new Map(p.mentions.map((m) => [m.slug, m.depths]))) === flat(w?.published), `${p.name}: published mentions match the articles`);
  ok(flat(new Map(p.review.map((m) => [m.slug, m.depths]))) === flat(w?.review), `${p.name}: review mentions match the articles`);
  for (const m of p.mentions) ok(titles.get(m.slug)?.status === "published" && titles.get(m.slug)?.title === m.title, `${p.name}: ${m.slug} is published, title right`);
  for (const m of p.review) ok(titles.get(m.slug)?.status === "review" && titles.get(m.slug)?.title === m.title, `${p.name}: ${m.slug} is in review, title right`);
}
for (const label of want.keys()) ok(!!PEOPLE.find((p) => p.name === label), `every name the articles mark (${label}) has a profile`);
ok(PEOPLE.some((p) => p.name === "David Hume" && p.mentions.length > 0), "David Hume is named in a published article");

// attribution
for (const p of PEOPLE) {
  const c = cache[`wiki:${refs.names[p.name].wiki}`];
  ok(!!p.summary, `${p.name}: has a summary`);
  if (!p.summary || !c) continue;
  ok(p.summary.text === c.text && p.summary.url === c.url && p.summary.title === c.title, `${p.name}: summary is the cached card text`);
  ok(p.summary.source === "Wikipedia" && /^https:\/\/en\.wikipedia\.org\//.test(p.summary.url) && !!p.summary.title, `${p.name}: credited to a Wikipedia page`);
}
const view = read("src/components/people-view.tsx");
ok(view.includes("(CC BY-SA 4.0)") && view.includes("p.summary.url") && view.includes("{p.summary.source}: {p.summary.title}"), "the profile credits and links its summary as the cards do");

// works
const firstBooks = new Set(cat.religions.flatMap((r) => r.collections.flatMap((c) => c.items.map((i) => `${i.work}/${i.id}`))));
for (const p of PEOPLE)
  for (const w of p.works) {
    ok(cat.works.some((x) => x.id === w.work) && firstBooks.has(`${w.work}/${w.book}`), `${p.name}: ${w.title} opens a real book (${w.work}/${w.book})`);
    if (w.version) ok(cat.versions.some((v) => v.id === w.version && v.work === w.work), `${p.name}: version ${w.version} is ${w.work}'s`);
  }
for (const [title, b] of Object.entries(refs.books))
  if (b.by && b.read && refs.names[b.by]) ok(!!PEOPLE.find((p) => p.name === b.by)?.works.some((w) => w.title === title), `${b.by}: their book ${title} is listed`);
for (const n of Object.keys(WORKS)) ok(!!refs.names[n], `WORKS: ${n} is a name in references.json`);
for (const n of ["Pythagoras", "Enoch"]) ok(!PEOPLE.find((p) => p.name === n)?.works.length, `${n}: no works only attributed by tradition`);
for (const n of ["Ra", "Leviathan", "Vishnu", "Hernán Cortés"]) ok(!PEOPLE.find((p) => p.name === n)?.works.length, `${n}: no works matched by a lookalike title`);

// the pages: gated, noindex, listed privately, never in the sitemap
const gate = read("src/components/founder-gate.tsx");
for (const [file, page] of [
  ["src/app/[lab]/people/page.tsx", '<FounderGate page="people" />'],
  ["src/app/[lab]/people/[person]/page.tsx", '<FounderGate page="person" slug={person} />'],
]) {
  const src = read(file);
  ok(src.includes(page), `${file}: wrapped in the Founder gate`);
  ok(/robots: \{ index: false, follow: false, nocache: true, googleBot: \{ index: false, follow: false \} \}/.test(src), `${file}: noindex`);
  ok(src.includes("dynamicParams = false") && src.includes("lab !== PRIVATE_LAB_SEGMENT"), `${file}: only at the lab's address`);
  ok(!/from "[^"]*people-view"/.test(src), `${file}: does not import the view directly`);
}
ok(gate.includes('page === "people"\n    ? import("./people-view")') && gate.includes('page === "person"\n    ? import("./people-view")'), "the gate loads the people pages after the check");
ok(PEOPLE_PATH === `/${PRIVATE_LAB_SEGMENT}/people`, "PEOPLE_PATH is in the private lab");
ok(PRIVATE_PAGES.some((p) => p.href === PEOPLE_PATH), "listed in the private lab");
ok(PENDING_RELEASES.some((p) => p.href === PEOPLE_PATH && p.status === "New: first version (Dec 6)"), 'status "New: first version (Dec 6)"');
for (const side of ["scriptures", "library"] as const) {
  const urls = sitemapParts(side).flatMap((p) => p.entries.map((e) => e.url));
  ok(!urls.some((u) => u.includes(PRIVATE_LAB_SEGMENT)), `${side}: no private lab address in the sitemap`);
  ok(!urls.some((u) => /\/people(\/|$)/.test(u)), `${side}: no people page in the sitemap`);
}

// the Profile link: founder-only, and nothing public names the lab or the people
const study = read("src/components/article-study.tsx");
ok(study.includes('{r.kind === "name" && <ProfileSlot name={r.label} />}'), "the name card shows ProfileSlot, for names only");
ok(!/from "@\/lib\/(private-lab|people|people-data)"/.test(study), "article-study.tsx imports neither the lab nor the people data");
const slot = gate.slice(gate.indexOf("export function ProfileSlot"));
ok(slot.length > 30 && slot.includes("const ok = useFounder();") && slot.includes('SITE_SIDE === "scriptures" && ok === true'), "ProfileSlot shows only after the founder check");
ok(slot.includes('import("@/lib/private-lab")') && slot.includes('import("@/lib/people")'), "ProfileSlot loads the lab's address and the slug only after the check");
ok(/return open && href \?/.test(slot), "ProfileSlot draws nothing until the check passes");
ok(!/useSearchParams/.test(slot) && !/useSearchParams/.test(study), "no search params in the link or the card (prerender-safe)");
ok(!/^import [^;]*"@\/lib\/(private-lab|people|people-data)";/m.test(gate.replace(/^import type [^;]*;/gm, "")), "founder-gate.tsx imports the lab and people only dynamically");
for (const f of ["src/components/article-study.tsx", "src/components/article-reader.tsx", "src/components/ref-link.tsx", "src/components/founder-gate.tsx", "src/lib/people.ts"])
  ok(!read(f).includes(PRIVATE_LAB_SEGMENT), `${f}: doesn't name the lab's address`);
for (const f of ["src/components/article-study.tsx", "src/components/article-reader.tsx"]) ok(!read(f).includes("people-data"), `${f}: doesn't load the people data`);

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
