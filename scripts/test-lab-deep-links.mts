/**
 * The Study lab opened to search and wired into the reader (Dec 23, docs/recs-study-lab-dec23.md #1, #2, #4):
 *
 *  - findable: the public lab's index and seven tools are indexable (no robots noindex, their own title, description
 *    and main address) and in the sitemap's "lab" part with Pop culture Bible's saying pages; the private lab (every
 *    page under src/app/[lab]) and the six graduating tools stay noindex and out of every sitemap part, on both sites;
 *    the private address appears in no public list;
 *  - the saying pages: one per saying and "Did you know?" item, unique ids, a question for a title, a description
 *    under ~170 characters, verses that exist;
 *  - the deep links appear only when there is data: "Follow this word" (journey-words.ts) agrees with the concordance
 *    (when .cache-interlinear is on this machine), "On the map" only for chapters with places (lab-links.ts mapHref,
 *    against the built public/go-deeper.json), "Echoes" only for verses in a quotation or story (echoes.ts
 *    echoesHref); the components gate on them;
 *  - every "Try this" example on the index (study-lab.ts LAB_TRY) opens something real in its tool.
 *
 *   npx tsx scripts/test-lab-deep-links.mts
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { LAB_SEO, LAB_TRY, PUBLIC_LAB_PAGES } from "../src/lib/study-lab";
import { GRADUATING_PAGES, PRIVATE_LAB_SEGMENT } from "../src/lib/private-lab";
import { sitemapIndexXml, sitemapPartXml, sitemapParts } from "../src/lib/sitemap-parts";
import { SITE } from "../src/lib/seo-shared";
import { POP_PAGES, popAnswer, popNeighbours, popPage, popPageDescription, popPageTitle } from "../src/lib/pop-pages";
import { hasJourney, journeyHref } from "../src/lib/journey-words";
import { mapHref, type GoDeeperMap } from "../src/lib/lab-links";
import { echoesHref, echoesOfVerse, PARALLELS, QUOTATIONS } from "../src/lib/echoes";
import { STUDY_PATHS } from "../src/lib/study-paths";
import { findBook } from "../src/lib/catalog";
import { LAYER_VERSES } from "../src/lib/layer-verses";
import type { Side } from "../src/lib/site";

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
const NOINDEX = /robots: \{ index: false/;

/* ---------- findable: which pages are indexable ---------- */
const PUBLIC = ["/study-lab", ...PUBLIC_LAB_PAGES.map((p) => p.href as string)];
for (const h of PUBLIC) {
  const src = read(`src/app${h}/page.tsx`);
  ok(!NOINDEX.test(src) && !/noindex/i.test(src.replace(/\/\*[\s\S]*?\*\//g, "")), `${h}: indexable (no robots noindex)`);
  ok(src.includes(`pageMetadata({ ...LAB_SEO["${h}"], path: "${h}" })`), `${h}: its own title, description and main address`);
  const seo = LAB_SEO[h];
  ok(!!seo && seo.title.length >= 10 && seo.title.length <= 100, `${h}: a search title (${seo?.title.length} chars)`);
  ok(!!seo && seo.description.length >= 60 && seo.description.length <= 240, `${h}: a description (${seo?.description.length} chars)`);
}
ok(Object.keys(LAB_SEO).sort().join() === [...PUBLIC].sort().join(), "LAB_SEO covers exactly the index and the public tools");

// the private lab: every page under src/app/[lab] is noindex (the index, each page, each person)
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : f === "page.tsx" ? [p] : [];
  });
const walkAll = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walkAll(p) : [p];
  });
const privatePages = walk(path.join(root, "src/app/[lab]"));
ok(privatePages.length >= 20, `found the private lab's pages (${privatePages.length})`);
for (const p of privatePages) ok(/robots: \{ index: false, follow: false, nocache: true/.test(readFileSync(p, "utf8")), `private ${path.relative(root, p)}: noindex`);
// the six graduating tools: still noindex (scripts/test-lab-seven.mts checks the gate too)
for (const g of GRADUATING_PAGES) ok(NOINDEX.test(read(`src/app${g.href}/page.tsx`)), `${g.href}: still noindex`);

// the sitemap: the lab part on Verses Across holds exactly the public lab; nothing private anywhere
const POP_URLS = POP_PAGES.map((p) => `${SITE}/pop-culture-bible/${p.item.id}`);
for (const side of ["scriptures", "library"] as Side[]) {
  const parts = sitemapParts(side);
  const all = parts.flatMap((p) => p.entries.map((e) => e.url));
  ok(!all.some((u) => u.includes(PRIVATE_LAB_SEGMENT)), `${side}: no private lab address in the sitemap`);
  ok(!all.some((u) => /\/lab-[a-z0-9]{6,}/.test(u)), `${side}: nothing that looks like a private lab address`);
  for (const g of GRADUATING_PAGES) ok(!all.includes(`${SITE}${g.href}`), `${side}: ${g.href} (graduating, gated) not in the sitemap`);
  for (const h of ["/badge", "/compare", "/groups", "/hard-days", "/testers", "/play/who-said-it"]) ok(!all.includes(`${SITE}${h}`), `${side}: noindex page ${h} not in the sitemap`);
  const lab = parts.find((p) => p.id === "lab");
  if (side === "scriptures") {
    const want = [...PUBLIC.map((h) => `${SITE}${h}`), ...POP_URLS];
    ok(!!lab && lab.entries.map((e) => e.url).sort().join() === [...want].sort().join(), `scriptures: the lab part is the index, the 7 tools and ${POP_URLS.length} saying pages`);
  } else ok(!lab && !all.some((u) => /\/(study-lab|pop-culture-bible|word-journeys|echoes)/.test(u)), "library: no Study lab in Library Across's sitemap");
}
// the generated sitemap files themselves (the XML the routes send) and the site's top-level public JSON
for (const side of ["scriptures", "library"] as Side[]) {
  const parts = sitemapParts(side);
  const xml = sitemapIndexXml(parts) + parts.map((p) => sitemapPartXml(p)).join("");
  ok(!xml.includes(PRIVATE_LAB_SEGMENT), `${side}: the generated sitemap XML has no private lab address`);
}
for (const f of readdirSync(path.join(root, "public")).filter((x) => x.endsWith(".json")))
  ok(!read(`public/${f}`).includes(PRIVATE_LAB_SEGMENT), `public/${f}: no private lab address`);
// a build on this machine: no client bundle carries the private address (founder-gate.tsx loads it after the check)
const staticDir = path.join(root, ".next", "static");
if (existsSync(staticDir)) {
  const files = walkAll(staticDir).filter((f) => /\.(js|json|html|txt)$/.test(f));
  const leak = files.filter((f) => readFileSync(f, "utf8").includes(PRIVATE_LAB_SEGMENT));
  ok(leak.length === 0, `.next/static (${files.length} files, from the last local build): no private lab address (${leak.slice(0, 2).map((f) => path.relative(root, f)).join(", ")})`);
} else console.log("(no .next/static here: client bundles not scanned)");
// the private address isn't in any public list or new page
for (const f of ["src/lib/study-lab.ts", "src/lib/pop-pages.ts", "src/lib/lab-links.ts", "src/lib/journey-words.ts", "src/lib/sitemap-parts.ts", "src/app/pop-culture-bible/[id]/page.tsx"])
  ok(!read(f).includes(PRIVATE_LAB_SEGMENT) && !/from "[^"]*private-lab"/.test(read(f)), `${f}: no private lab address, no import of it`);

/* ---------- Pop culture Bible's saying pages ---------- */
const ids = POP_PAGES.map((p) => p.item.id);
ok(ids.length >= 40, `saying pages: ${ids.length}`);
ok(new Set(ids).size === ids.length, "saying pages: ids unique");
ok(ids.every((id) => /^[a-z0-9-]+$/.test(id)), "saying pages: ids are url-safe");
ok(ids.includes("god-helps") && ids.includes("money-root") && ids.includes("writing-wall"), "saying pages: the famous ones are there");
const gh = popPage("god-helps")!;
ok(popPageTitle(gh) === "\u201cGod helps those who help themselves\u201d is not in the Bible", `facts keep their own answer as the title (${popPageTitle(gh)})`);
ok(popPageTitle(popPage("drop-bucket")!) === "Is \u201cA drop in the bucket\u201d in the Bible?", "a saying's title is the question people search");
for (const p of POP_PAGES) {
  const d = popPageDescription(p);
  ok(d.length > 20 && d.length <= 170, `${p.item.id}: description ${d.length} chars`);
  for (const r of p.item.refs) {
    const b = findBook("bible", r.book);
    ok(!!b && r.chapter >= 1 && r.chapter <= (b.chapters ?? 0), `${p.item.id}: ${r.label} is a real chapter`);
  }
  const a = popAnswer(p);
  ok(/^(Yes|Close|No|Not|Both|The idea|The story)\b/.test(a) && a.endsWith("."), `${p.item.id}: opens with a plain answer (${a})`);
  // an answer naming a verse names one of the item's own references
  const named = /((?:[123] )?[A-Z][a-z]+(?: of [A-Z][a-z]+)? \d+:\d+(?:-\d+)?)/.exec(a)?.[1];
  ok(!named || p.item.refs.some((r) => r.label === named), `${p.item.id}: the answer's verse (${named}) is one of its references`);
  const n = popNeighbours(p);
  ok(n.length === 4 && n.every((x) => x.section === p.section && x.item.id !== p.item.id), `${p.item.id}: four other sayings of its kind`);
}
ok(read("src/components/pop-culture-bible.tsx").includes("HAS_PAGE.has(item.id)"), "the list links each saying to its own page");
ok(/generateStaticParams\(\) \{\s*return SITE_SIDE === "scriptures"/.test(read("src/app/pop-culture-bible/[id]/page.tsx")), "saying pages: built on Verses Across only");
ok(/dynamicParams = false/.test(read("src/app/pop-culture-bible/[id]/page.tsx")), "saying pages: any other id is a 404");
ok(read("src/app/pop-culture-bible/[id]/page.tsx").includes("{popAnswer(p)}"), "saying pages: the plain answer is on the page");

/* ---------- deep links only when there is data ---------- */
// Follow this word (Interlinear → Word journeys)
ok(hasJourney("H2617") && hasJourney("H2617A") && hasJourney("G0026") && hasJourney("G3056"), "journey: chesed, agapē, logos have one");
ok(!hasJourney("H9001") && !hasJourney("H9003") && !hasJourney("") && !hasJourney("X1234") && !hasJourney("H12"), "journey: prefix tags, blanks and odd tags have none");
ok(!hasJourney("G9999") && !hasJourney("H9999"), "journey: numbers past the lists have none");
ok(journeyHref("H0430") === "/word-journeys?w=H430" && journeyHref("G0026") === "/word-journeys?w=G26", "journey address: the short form the page writes");
const concDir = path.join(root, ".cache-interlinear", "conc");
if (existsSync(concDir)) {
  // the bit list agrees with the concordance, number by number (built from it, so any drift shows)
  const have = new Set<string>();
  for (const f of readdirSync(concDir).filter((x) => x.endsWith(".json")))
    for (const [k, e] of Object.entries(JSON.parse(readFileSync(path.join(concDir, f), "utf8")) as Record<string, { n: number }>)) {
      const m = /^([HG]\d{4})/.exec(k);
      if (m && e.n > 0) have.add(m[1]);
    }
  let wrong = 0;
  let without = 0;
  for (const l of ["H", "G"])
    for (let n = 1; n <= (l === "H" ? 8700 : 6100); n++) {
      const t = `${l}${String(n).padStart(4, "0")}`;
      if (!have.has(t)) without++;
      if (hasJourney(t) !== have.has(t)) wrong++;
    }
  ok(wrong === 0, `journey bits agree with the concordance (${wrong} differ)`);
  ok(without > 100, `some numbers really have no journey, and get no link (${without})`);
} else console.log("(no .cache-interlinear here: the bit list's agreement with the concordance is not checked)");
const inter = read("src/components/interlinear-panel.tsx");
ok(/SITE_SIDE === "scriptures" && hasJourney\(w\[3\]\) && \(\s*<Link\s+href=\{journeyHref\(w\[3\]\)\}/.test(inter), "Interlinear: Follow this word only when the word has a journey, Verses Across only");

// On the map (verse menu → Time and place), against the BUILT public/go-deeper.json
const go = JSON.parse(read("public/go-deeper.json")) as GoDeeperMap;
const withPlaces = Object.keys(go.ch).filter((k) => go.ch[k].p);
ok(withPlaces.length > 500, `go-deeper.json marks chapters with places (${withPlaces.length})`);
let hits = 0;
for (const k of withPlaces) {
  const parts = k.split("/");
  const [work, book, ch] = parts.length === 3 ? parts : ["bible", ...parts];
  const b = findBook("bible", book);
  // the page's own ?ch= rule (time-and-place.tsx): a Bible book outside the Apocrypha, a chapter in range
  ok(work === "bible" && !!b && b.collection.id !== "apocrypha" && Number(ch) >= 1 && Number(ch) <= (b.chapters ?? 0), `${k}: a chapter Time and place opens`);
  // every real key in the file is found by mapHref (catches a key-format change in either direction)
  if (mapHref(go, work, book, Number(ch)) === `/time-and-place?ch=${book}.${ch}`) hits++;
}
ok(hits === withPlaces.length, `map: mapHref finds every chapter with places in the built file (${hits} of ${withPlaces.length})`);
ok(mapHref(go, "bible", "act", 27) === "/time-and-place?ch=act.27", "map: Acts 27 (the shipwreck) has places in the built file");
const noPlaces = ["bible/phm/1", "bible/psa/150", "bible/ecc/3"].find((k) => !go.ch[k]?.p && !go.ch[k.slice(6)]?.p);
ok(!!noPlaces && mapHref(go, "bible", noPlaces.split("/")[1], Number(noPlaces.split("/")[2])) === null, `map: a chapter without places gets no link (${noPlaces})`);
ok(mapHref(go, "quran", "quran", 1) === null && mapHref(null, "bible", "act", 27) === null, "map: not for other works, nor before the file loads");
ok(mapHref({ titles: {}, ch: { "bible/gen/12": { p: 1 } } }, "bible", "gen", 12) === "/time-and-place?ch=gen.12", "map: the <work>/<book>/<chapter> keys");
ok(mapHref({ titles: {}, ch: { "gen/12": { p: 1 } } }, "bible", "gen", 12) === "/time-and-place?ch=gen.12", "map: the older file's keys still work");

// Echoes (verse menu → Echoes)
ok(echoesHref("bible/isa/7:14") === "/echoes?v=bible/isa/7:14" && echoesHref("bible/mat/1:23") !== null, "echoes: both sides of a quotation link");
ok(echoesHref("quran/quran/11:37") !== null && echoesOfVerse("quran/quran/11:37").stories[0]?.id === "flood", "echoes: a verse in a story across traditions links (the flood)");
ok(echoesHref("bible/phm/1:25") === null && echoesHref("bible/isa/7:15") === null, "echoes: a verse with none gets no link");
for (const q of QUOTATIONS) ok(echoesOfVerse(q.from).quotes.includes(q) && echoesOfVerse(q.to).quotes.includes(q), `echoes: ${q.from} → ${q.to} found from both ends`);
const menu = read("src/components/verse-menu.tsx");
ok(menu.indexOf("(lab.map || lab.echoes) && (") > menu.indexOf("Report it"), "verse menu: the Study lab line is last, so it can't push a button down as it arrives");
ok(/\(lab\.map \|\| lab\.echoes\) && \(/.test(menu), "verse menu: the Study lab line shows only when there is a link");
ok(/\{lab\.map && \(/.test(menu) && /\{lab\.echoes && \(/.test(menu), "verse menu: each link only with its data");
ok(/if \(SITE_SIDE !== "scriptures"\) return;/.test(menu), "verse menu: no lab links on Library Across");
ok(/import\("@\/lib\/echoes"\)/.test(menu) && !/^import .* from "@\/lib\/echoes"/m.test(menu), "verse menu: the echoes list loads only when a menu opens");

// verse-level targets: every verse an Echoes link can land on is a real verse in the text the page shows (KJV, Pickthall)
const textFiles = new Map<string, { chapters: Record<string, { verses: { v: string }[] }> } | null>();
const verseExists = (ref: string) => {
  const [work, book, cv] = ref.split("/");
  const [c, v] = cv.split(":");
  const ver = work === "bible" ? "kjv" : work === "quran" ? "pickthall" : null;
  if (!ver) return null; // (Gilgamesh: not a verse-numbered text)
  const file = `public/texts/${work}/${ver}/${book}.json`;
  if (!textFiles.has(file)) textFiles.set(file, existsSync(path.join(root, file)) ? JSON.parse(read(file)) : null);
  return !!textFiles.get(file)?.chapters?.[c]?.verses?.some((x) => x.v === v);
};
const verseRefs = [...QUOTATIONS.flatMap((q) => [q.from, q.to]), ...PARALLELS.flatMap((p) => p.tellings.flatMap((t) => t.verses))];
let verseChecked = 0;
for (const ref of verseRefs) {
  const e = verseExists(ref);
  if (e === null) continue;
  verseChecked++;
  ok(e, `echoes target ${ref}: a real verse in the text`);
  ok(echoesHref(ref) !== null, `echoes target ${ref}: its menu gets the link`);
}
ok(verseChecked > 80, `echoes: verse-level targets checked (${verseChecked})`);
// the Interlinear's word links: a real word's tag in a real verse leads to a journey (Genesis 1:1's bara, John 3:16's agapaō)
ok(hasJourney("H1254A") && hasJourney("G0025"), "journey: words from real verses (bara H1254A in Gen 1:1, agapaō G25 in John 3:16)");
// the saying pages' verse links land on verses that exist (the first verse of each reference)
for (const p of POP_PAGES)
  for (const r of p.item.refs) if (r.verse) ok(verseExists(`bible/${r.book}/${r.chapter}:${r.verse.split(/[-–]/)[0]}`) === true, `${p.item.id}: ${r.label} lands on a real verse`);

/* ---------- "Try this": every example opens something real ---------- */
const journeys = (JSON.parse(read("public/places/journeys.json")) as { id: string }[]).map((j) => j.id);
const layers = read("src/components/layers-view.tsx");
for (const t of PUBLIC_LAB_PAGES) ok((LAB_TRY[t.href] ?? []).length >= 2, `${t.title}: two "Try this" examples`);
for (const [tool, list] of Object.entries(LAB_TRY)) {
  ok(PUBLIC_LAB_PAGES.some((p) => p.href === tool), `Try this: ${tool} is a public tool`);
  for (const x of list) {
    const u = new URL(x.href, SITE);
    const q = u.searchParams;
    const real = (() => {
      if (u.pathname.startsWith("/pop-culture-bible/")) return !!popPage(u.pathname.split("/")[2]);
      if (!u.pathname.startsWith(tool)) return false;
      switch (tool) {
        case "/time-and-place":
          if (q.get("journey")) return journeys.includes(q.get("journey")!);
          return !!mapHref(go, "bible", q.get("ch")!.split(".")[0], Number(q.get("ch")!.split(".")[1]));
        case "/study-paths": {
          const p = STUDY_PATHS.find((s) => s.id === q.get("path"));
          const day = Number(q.get("day"));
          return !!p && day >= 1 && day <= p.weeks.reduce((n, w) => n + w.days.length, 0) && q.get("view") === "day";
        }
        case "/word-journeys":
          return hasJourney(`${q.get("w")![0]}${q.get("w")!.slice(1).padStart(4, "0")}`);
        case "/aleph-alpha-alif":
          return u.hash === "#puzzles" ? layers.includes('id="puzzles"') : LAYER_VERSES.some((v) => `#verse-${v.id}` === u.hash) && layers.includes("id={`verse-${v.id}`}");
        case "/echoes":
          return q.get("v") ? !!echoesHref(q.get("v")!) : PARALLELS.some((p) => p.id === q.get("story"));
        case "/speed-reader": {
          const [b, c] = (q.get("ch") ?? "").split(".");
          const book = findBook("bible", b);
          return !!book && Number(c) >= 1 && Number(c) <= (book.chapters ?? 0);
        }
        default:
          return false;
      }
    })();
    ok(real, `Try this: "${x.label}" (${x.href}) opens a real example`);
    ok(x.label.length > 3 && x.label.length <= 60, `Try this: "${x.label}" is short`);
  }
}
// the pages read the parameters the examples use
ok(/get\("journey"\)/.test(read("src/components/time-and-place.tsx")), "Time and place reads ?journey=");
ok(/get\("v"\)/.test(read("src/components/echoes.tsx")) && /get\("story"\)/.test(read("src/components/echoes.tsx")), "Echoes reads ?v= and ?story=");
ok(/get\("ch"\)/.test(read("src/components/speed-reader.tsx")), "Speed reader reads ?ch=");
const landing = read("src/components/study-lab-landing.tsx");
ok(!landing.includes("<WhatsInside") && landing.includes("<TryThis tool={tool} />"), "the index's cards: Try this instead of the repeated What's inside");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
