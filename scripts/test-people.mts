/**
 * People in the articles (the private lab, hub b81ba4ff):
 * - every name in data/articles/references.json has a profile, with a unique slug;
 * - each profile's articles match the built public/articles (published in `mentions`, review in `review`, the
 *   depths whose study guide lists the name);
 * - each summary is the cached Wikipedia text with its source, title and link, and the page credits it (CC BY-SA 4.0);
 * - the works are real catalog works, and a hand-listed work's catalog entry names the person;
 * - the pages are founder-gated and noindex, in the private lab's list, and nowhere in the sitemap;
 * - the Profile link on an article's name card is founder-only, and no public file names the lab or the people data;
 * - pictures (data/people/images.json): Commons only, a free licence (PD, CC0, CC BY, CC BY-SA) with its author, the
 *   SKIP list kept (al-Khidr never gets one), credited on the profile, lazy-loaded with alt text;
 * - our bios (data/people/bios-*.json) merge in, with the files or without them; every bio shown is one in the files;
 * - the sorts (A-Z, era, kind, tradition), the filters, and the dates line.
 *
 *   npx tsx scripts/test-people.mts      (after npx tsx scripts/build-articles.mts, which writes src/lib/people-data.ts)
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PEOPLE } from "../src/lib/people-data";
import { datesLine, eraDetail, filterPeople, lifeDates, personSlug, sortPeople, yearOf, type Person, type PersonBio } from "../src/lib/people";
import { PEOPLE_PATH, PENDING_RELEASES, PRIVATE_LAB_SEGMENT, PRIVATE_PAGES } from "../src/lib/private-lab";
import { sitemapParts } from "../src/lib/sitemap-parts";
import { buildPeople, readBios, readImages, WORKS } from "./build-people.mjs";
import { freeLicense, SKIP, tidyArtist, uploadThumb } from "./fetch-people-images.mjs";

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

// pictures: free, credited, from Commons, SKIP kept
const images = readImages();
ok(existsSync(path.join(root, "data/people/images.json")), "data/people/images.json exists (scripts/fetch-people-images.mts)");
for (const [n, i] of Object.entries(images)) {
  ok(!!refs.names[n], `images.json: ${n} is a name in references.json`);
  ok(freeLicense(i.license), `${n}: picture licence "${i.license}" is free (PD, CC0, CC BY, CC BY-SA)`);
  ok(!!i.artist && i.artist.trim().length > 0 && !/[<>]/.test(i.artist), `${n}: picture has an author/credit, no HTML`);
  ok(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//.test(i.thumbUrl) && !i.thumbUrl.includes("?"), `${n}: picture is a Commons file on upload.wikimedia.org (a thumb, or the original when it is smaller)`);
  ok(!/^(.+?) \1$/.test(i.artist) && !/\[\d+\]/.test(i.artist), `${n}: credit is tidy (${i.artist})`);
  ok(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(i.pageUrl), `${n}: links its Commons file page`);
  ok(/^https?:\/\//.test(i.licenseUrl), `${n}: has a licence link`);
  const p = PEOPLE.find((x) => x.name === n);
  ok(JSON.stringify(p?.image) === JSON.stringify(i), `${n}: the profile shows exactly the images.json picture`);
}
for (const p of PEOPLE) if (p.image && !p.image.ai) ok(JSON.stringify(images[p.name]) === JSON.stringify(p.image), `${p.name}: picture comes from images.json`);
for (const p of PEOPLE) if (p.image?.ai) {
  ok(!images[p.name] || !freeLicense(images[p.name].license) || !!SKIP[p.name], `${p.name}: our own picture only where Commons has none`);
  ok(/^\/people-img\/[a-z0-9-]+\.webp$/.test(p.image.thumbUrl) && existsSync(path.join(root, "public", p.image.thumbUrl)), `${p.name}: our picture is a file in public/people-img`);
  ok(!!p.image.alt, `${p.name}: our picture has alt text`);
}
ok(!!SKIP["al-Khidr"], "SKIP lists al-Khidr");
for (const n of Object.keys(SKIP)) {
  ok(!images[n], `${n}: on the SKIP list, no picture in images.json`);
  ok(!PEOPLE.find((p) => p.name === n)?.image || !!PEOPLE.find((p) => p.name === n)?.image?.ai, `${n}: on the SKIP list, no Commons picture on the profile (only our own, a scene)`);
}
const skipBuilt = buildPeople({ bios: {}, images: { "al-Khidr": { thumbUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/330px-X.jpg", pageUrl: "https://commons.wikimedia.org/wiki/File:X.jpg", artist: "A", license: "Public domain", licenseUrl: "https://commons.wikimedia.org/wiki/File:X.jpg" } } });
ok(!skipBuilt.find((p) => p.name === "al-Khidr")?.image || !!skipBuilt.find((p) => p.name === "al-Khidr")?.image?.ai, "the build drops a SKIP name's Commons picture even if images.json had one");
const nonFree = buildPeople({ bios: {}, images: { Plato: { thumbUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/330px-X.jpg", pageUrl: "https://commons.wikimedia.org/wiki/File:X.jpg", artist: "A", license: "Fair use", licenseUrl: "https://example.org" } } });
ok(!nonFree.find((p) => p.name === "Plato")?.image, "the build drops a non-free picture");
for (const l of ["Public domain", "PD-old", "PDM-owner", "CC0", "CC BY 4.0", "CC BY 2.0", "CC BY-SA 3.0", "CC BY-SA 2.5", "CC BY-SA 4.0", "CC BY-SA 3.0 de"]) ok(freeLicense(l), `freeLicense accepts "${l}"`);
for (const l of ["Fair use", "Non-free", "CC BY-NC 4.0", "CC BY-ND 4.0", "CC BY-NC-SA 3.0", "GFDL", "All rights reserved", "", "Copyrighted"]) ok(!freeLicense(l), `freeLicense rejects "${l}"`);
ok(tidyArtist("Unknown author Unknown author") === "Unknown author" && tidyArtist("August Köhler [1]") === "August Köhler", "credits are tidied");
ok(uploadThumb("https://thumb.wikimedia.org/wikipedia/commons/thumb/8/88/P.jpg/330px-P.jpg?utm_source=x") === "https://upload.wikimedia.org/wikipedia/commons/thumb/8/88/P.jpg/330px-P.jpg", "thumbnails move to upload.wikimedia.org, no tracking query");
const fetcher = read("scripts/fetch-people-images.mts");
ok(fetcher.includes('"VersesAcross/1.0 (build script)"') && fetcher.includes("await sleep("), "the fetch script is polite (User-Agent, a pause)");
ok(fetcher.indexOf("if (SKIP[name])") > 0 && fetcher.indexOf("if (SKIP[name])") < fetcher.indexOf("prop: \"pageimages\""), "the fetch script skips SKIP names before asking");
ok(fetcher.includes('page.imagerepository !== "local"') && fetcher.includes("pilicense: \"any\""), "the fetch script rejects files not on Commons itself");
ok(view.includes("Image: {p.image.artist}, {p.image.license} via Wikimedia Commons") && view.includes("href={p.image.pageUrl}"), "the profile credits and links each picture");
ok(view.includes('loading="lazy"') && view.includes("`${p.name}, ${p.image.artist}`") && view.includes('referrerPolicy="no-referrer"'), "pictures are lazy, with alt text, and send no referrer");
ok(view.includes("onError={() => setFailed(true)}") && /if \(!p\.image \|\| failed\)/.test(view), "no picture (or a failed one): the initial card");

// bios: with and without the files, and nothing made up
const bios = readBios();
ok(!readdirSync(path.join(root, "data/people")).some((f) => /sample|fake|test/i.test(f)), "no sample or fake files in data/people");
for (const [n, b] of Object.entries(bios)) {
  ok(!!refs.names[n], `bios: "${n}" is a name in references.json`);
  ok(typeof b.bio === "string" && b.bio.trim().length > 40 && typeof b.oneLine === "string" && !!b.oneLine.trim(), `${n}: bio and oneLine are written`);
  ok(!/lorem|ipsum|placeholder|TODO|sample bio/i.test(`${b.bio} ${b.oneLine}`), `${n}: no placeholder text`);
}
for (const p of PEOPLE) {
  if (!p.bio) continue;
  const b = bios[p.name];
  ok(!!b && p.bio.bio === b.bio.trim() && p.bio.oneLine === b.oneLine.trim() && p.bio.kind === b.kind, `${p.name}: the bio shown is the one in data/people`);
}
const none = buildPeople({ bios: {} });
ok(none.every((p) => !p.bio), "without bio files nobody has a bio");
ok(JSON.stringify(none.map((p) => ({ ...p, bio: undefined }))) === JSON.stringify(buildPeople().map((p) => ({ ...p, bio: undefined }))), "bios change nothing else");
const tmp = path.join(tmpdir(), `people-bios-${process.pid}`);
mkdirSync(tmp, { recursive: true });
try {
  ok(JSON.stringify(readBios(path.join(tmp, "missing"))) === "{}", "no data/people folder: no bios, no error");
  ok(JSON.stringify(readBios(tmp)) === "{}", "an empty folder: no bios");
  const t1: PersonBio = { bio: "Test text one, only in a temporary folder for this check.", kind: "person", tradition: "Greek philosophy", born: -428, died: -348, circa: true, era: "Classical Greece", oneLine: "Test line" };
  const t2: PersonBio = { bio: "Test text two, only in a temporary folder for this check.", kind: "deity", tradition: "Greek religion", era: -700, eraNote: "Hesiod, Theogony, c. 700 BCE", oneLine: "Test line two" };
  writeFileSync(path.join(tmp, "bios-1.json"), JSON.stringify({ Plato: t1 }));
  writeFileSync(path.join(tmp, "bios-2.json"), JSON.stringify({ Prometheus: t2, Thor: { bio: "x", kind: "nope", oneLine: "y" } }));
  writeFileSync(path.join(tmp, "notes.json"), JSON.stringify({ Odin: t2 }));
  const merged = readBios(tmp);
  ok(Object.keys(merged).sort().join(",") === "Plato,Prometheus,Thor", "bios-*.json files merge (other files ignored)");
  const built = buildPeople({ bios: merged });
  ok(built.find((p) => p.name === "Plato")?.bio?.bio === t1.bio && built.find((p) => p.name === "Plato")?.bio?.born === -428, "a bio lands on its profile");
  ok(built.find((p) => p.name === "Prometheus")?.bio?.eraNote === t2.eraNote, "optional fields come through");
  ok(!built.find((p) => p.name === "Thor")?.bio, "a broken bio (unknown kind) is left out");
  ok(!built.find((p) => p.name === "Odin")?.bio && !built.find((p) => p.name === "Socrates")?.bio, "nobody else gets a bio");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
ok(view.includes("Our own bio, written for Verses Across.") && view.includes(">From Wikipedia</summary>"), "a bio is labelled as ours; Wikipedia's text moves to a credited block");

// dates
ok(yearOf(-470) === -470 && yearOf("470 BCE") === -470 && yearOf("c. 1483") === 1483 && yearOf("5th century BCE") === -450 && yearOf("AD 30") === 30, "yearOf reads numbers and text");
ok(yearOf("Mahabharata", true) === null && yearOf("1200", true) === null && yearOf("c. 700 BCE", true) === -700, "loose text needs BCE/CE or a century");
ok(lifeDates({ born: -470, died: -399, circa: true }) === "c. 470–399 BCE", "c. 470–399 BCE");
ok(lifeDates({ born: 1483, died: 1546 }) === "1483–1546 CE", "1483–1546 CE");
ok(lifeDates({ born: -4, died: 30, circa: "born" }) === "c. 4 BCE – 30 CE", "c. 4 BCE – 30 CE");
ok(lifeDates({ born: 1943 }) === "born 1943 CE" && lifeDates({ died: -399 }) === "died 399 BCE" && lifeDates({}) === null, "one year, or none");
ok(datesLine({ bio: "b", oneLine: "o", kind: "deity", tradition: "Norse", era: 1220, eraNote: "Snorri's Prose Edda, c. 1220" }) === "earliest source: Snorri's Prose Edda, c. 1220", "myth figures: the earliest source");
ok(datesLine({ bio: "b", oneLine: "o", kind: "creature", tradition: "Hinduism", era: -400, eraNote: "earliest source: the Mahabharata" }) === "earliest source: the Mahabharata", "earliest source not doubled");
ok(datesLine({ bio: "b", oneLine: "o", kind: "person", tradition: "Hinduism", era: 400, eraNote: "Yoga Sutras: dates debated" }) === "Yoga Sutras: dates debated", "a person without years: the note as it is");
ok(datesLine({ bio: "b", oneLine: "o", kind: "person", tradition: "Philosophy", born: -384, died: -322, era: -384, eraNote: "born 384 BCE" }) === "384–322 BCE", "a person with years: the years");
ok(eraDetail({ bio: "b", oneLine: "o", kind: "person", tradition: "x", born: 700, died: 750, circa: true, eraNote: "tradition gives 788-820 CE" }) === "tradition gives 788-820 CE" && eraDetail({ bio: "b", oneLine: "o", kind: "person", tradition: "x", born: 1875, died: 1961, eraNote: "born 1875" }) === "", "the profile adds the era note only when it says more");
for (const p of PEOPLE) if (p.bio) ok(datesLine(p.bio).length > 0, `${p.name}: the card has a dates line`);

// sorts and filters (made-up people in memory only, never written)
const mk = (name: string, bio?: Partial<PersonBio>): Person => ({ slug: personSlug(name), name, aka: [], mentions: [], review: [], works: [], ...(bio ? { bio: { bio: "b", oneLine: "o", kind: "person", tradition: "", ...bio } as PersonBio } : {}) });
const pool = [
  mk("Zed", { born: 1900, kind: "person", tradition: "Secular" }),
  mk("al-Beta", { born: -500, kind: "deity", tradition: "Greek" }),
  mk("Alpha", { era: -1200, eraNote: "c. 1200 BCE", kind: "creature", tradition: "Norse" }),
  mk("Mu"),
  mk("Gamma", { kind: "person", tradition: "Greek", eraNote: "dates unknown" }),
  mk("Delta", { kind: "deity", tradition: "Norse", eraNote: "Prose Edda, c. 1220 CE" }),
];
const order = (l: Person[]) => l.map((p) => p.name).join(",");
ok(order(sortPeople(pool, "az")) === "Alpha,al-Beta,Delta,Gamma,Mu,Zed", `A–Z, al- filed under its name (${order(sortPeople(pool, "az"))})`);
ok(order(sortPeople(pool, "era")) === "Alpha,al-Beta,Delta,Zed,Gamma,Mu", `by era: oldest first, undated last (${order(sortPeople(pool, "era"))})`);
ok(order(sortPeople(pool, "kind")) === "Gamma,Zed,al-Beta,Delta,Alpha,Mu", `by kind: person, deity, …, creature, then no bio (${order(sortPeople(pool, "kind"))})`);
ok(order(sortPeople(pool, "tradition")) === "al-Beta,Gamma,Alpha,Delta,Zed,Mu", `by tradition, then no tradition (${order(sortPeople(pool, "tradition"))})`);
ok(order(pool) === "Zed,al-Beta,Alpha,Mu,Gamma,Delta", "sorting doesn't change the list it was given");
ok(order(filterPeople(pool, { kinds: ["person"] })) === "Zed,Gamma", "kind filter");
ok(order(filterPeople(pool, { trads: ["Greek"] })) === "al-Beta,Gamma", "tradition filter");
ok(order(filterPeople(pool, { kinds: ["person"], trads: ["Greek"] })) === "Gamma", "filters together");
ok(order(filterPeople(pool, { q: "BETA" })) === "al-Beta" && filterPeople(pool, {}).length === pool.length, "search, and no filter = everyone");
ok(filterPeople(PEOPLE, { q: "apep" }).some((p) => p.name === "Apophis"), "search finds other spellings");
for (const s of ["az", "era", "kind", "tradition"] as const) ok(sortPeople(PEOPLE, s).length === PEOPLE.length, `${s}: everyone is still there`);
ok(view.includes('const STORE_KEY = "lab-people-v1"') && view.includes("localStorage.setItem(STORE_KEY, JSON.stringify({ sort }))") && view.includes("useState<PeopleSort>(readSort)"), "the sort choice is remembered in this browser");
ok(!/\.at\(|\.findLast|structuredClone|toSorted|replaceAll|\?\.\[|Object\.hasOwn/.test(view), "no APIs newer than Safari 15.6 in the view");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
