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
import { ASKED, POP_PAGES, VERSION_NOTE, popAnswer, popIndexable, popNeighbours, popPage, popPageDescription, popPageTitle, popSearchText, popVerdict } from "../src/lib/pop-pages";
import { POP_SECTIONS } from "../src/lib/pop-culture";
import { filterItems, readListParams } from "../src/lib/lab-list";
import { DEEP_DIVES } from "../src/lib/deep-dives";
import { hasJourney, journeyHref } from "../src/lib/journey-words";
import { mapHref, type GoDeeperMap } from "../src/lib/lab-links";
import { echoesHrefOf, echoesIn, expandRef, pairFor, quoteRows, readEchoesAddress, storyRows, writeEchoesAddress, type EchoIndex, type QuotesFile, type StoriesFile } from "../src/lib/echoes";
import { STUDY_PATHS } from "../src/lib/study-paths";
import { findBook } from "../src/lib/catalog";
import { parseSpeedRead } from "../src/lib/speed-reader";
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
const POP_URLS = POP_PAGES.filter(popIndexable).map((p) => `${SITE}/pop-culture-bible/${p.item.id}`);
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
    const b = findBook(r.work ?? "bible", r.book);
    ok(!!b && r.chapter >= 1 && r.chapter <= (b.chapters ?? 0), `${p.item.id}: ${r.label} is a real chapter`);
    ok(!r.work || r.work === "bible" || !!r.version, `${p.item.id}: ${r.label} names the version it is read in`);
  }
  const a = popAnswer(p);
  // the asked kinds (sayings, Did you know?, Beyond the Bible) open with a yes, a close or a no; films, books and songs
  // with what ties them to the Bible (and, for themes, whose reading it is)
  const plain = ASKED.has(p.section)
    ? /^(Yes|Close|No|Not|Both|The idea|The story)\b/
    : /^(The Bible behind it|A common reading|The author said so|The makers said so|Through)\b/;
  ok(plain.test(a) && a.endsWith("."), `${p.item.id}: opens with a plain answer (${a})`);
  ok(ASKED.has(p.section) === (popVerdict(p) !== null), `${p.item.id}: an answer mark only on the asked kinds`);
  // an answer naming a verse names one of the item's own references ("Mishnah Sanhedrin 4:5" ends with "Sanhedrin 4:5")
  const named = /((?:[123] )?[A-Z][a-z]+(?: of [A-Z][a-z]+)? \d+:\d+(?:-\d+)?)/.exec(a)?.[1];
  ok(!named || p.item.refs.some((r) => r.label === named || r.label.endsWith(` ${named}`)), `${p.item.id}: the answer's verse (${named}) is one of its references`);
  ok(popPageTitle(p).length >= 8 && popPageTitle(p).length <= 110, `${p.item.id}: a page title (${popPageTitle(p).length} chars)`);
  const n = popNeighbours(p);
  ok(n.length === 4 && n.every((x) => x.section === p.section && x.item.id !== p.item.id), `${p.item.id}: four other sayings of its kind`);
}
// "Yes" only when the KJV has the saying in those words (tablet test, Dec 23: "turn the other cheek" said Yes): the
// saying's words in a row in the KJV, lower-cased, punctuation and apostrophes dropped ("brother’s" = "brothers"). Only a
// leading "a"/"an" may be missing ("A labour of love": "and labour of love"); a missing "at"/"the" or an extra KJV word
// inside ("the spirit indeed is willing") makes it Close (Fable, Dec 23).
const kjvWords = (s: string) => s.toLowerCase().replace(/[’']/g, "").split(/[^a-z0-9]+/).filter(Boolean);
function kjvHasPhrase(saying: string, kjv: string) {
  const want = kjvWords(saying);
  if (want.length > 1 && (want[0] === "a" || want[0] === "an")) want.shift();
  return ` ${kjvWords(kjv).join(" ")} `.includes(` ${want.join(" ")} `);
}
function kjvOf(r: { book: string; chapter: number; verse?: string; work?: string; version?: string }) {
  // another work (Beyond the Bible): its built text, in the version the item names
  const c =
    r.work && r.work !== "bible"
      ? (JSON.parse(read(`public/texts/${r.work}/${r.version}/${r.book}.json`)) as { chapters: Record<string, { verses: { v: string; t: string }[] }> }).chapters[String(r.chapter)]
      : (JSON.parse(read(`data/texts/bible/kjv/${r.book}/${r.chapter}.json`)) as { verses: { v: string; t: string }[] });
  if (!c) return "";
  const [a, b] = (r.verse ?? "").split("-").map(Number);
  return c.verses.filter((v) => !a || (+v.v >= a && +v.v <= (b || a))).map((v) => v.t).join(" ");
}
// the matcher itself: a planted yes and the two the tablet tester caught
ok(kjvHasPhrase("The salt of the earth", "Ye are the salt of the earth: but if") && kjvHasPhrase("A labour of love", "and labour of love"), "kjv match: finds a phrase that is there");
ok(!kjvHasPhrase("At the eleventh hour", "about the eleventh hour he went") && !kjvHasPhrase("The spirit is willing", "the spirit indeed is willing"), "kjv match: a missing 'at' or an extra word is not 'Yes'");
ok(!kjvHasPhrase("Turn the other cheek", kjvOf({ book: "mat", chapter: 5, verse: "39" })) && !kjvHasPhrase("You reap what you sow", kjvOf({ book: "gal", chapter: 6, verse: "7" })), "kjv match: rejects words that are not there");
let yes = 0;
for (const p of POP_PAGES) {
  if (!popAnswer(p).startsWith("Yes")) continue;
  yes++;
  const text = p.item.refs.map(kjvOf).join(" ");
  ok(kjvHasPhrase(p.item.title, text), `${p.item.id}: "Yes" and the KJV has "${p.item.title}" (${p.item.refs.map((r) => r.label).join(", ")})`);
}
ok(yes >= 40, `"Yes" answers checked against the text: ${yes}`);
// every quoted fragment is really there, word for word (curly and straight quotes alike): `kjv` in the first Bible
// reference, `quote` in the first reference into another work, in the version it names (second version, Dec 23)
const flat = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ");
let quotes = 0;
for (const p of POP_PAGES) {
  const { item } = p;
  const bible = item.refs.find((r) => !r.work || r.work === "bible");
  const other = item.refs.find((r) => r.work && r.work !== "bible");
  if (item.kjv) {
    quotes++;
    ok(!!bible && flat(kjvOf(bible)).includes(flat(item.kjv)), `${item.id}: the KJV words are in ${bible?.label}`);
  }
  if (item.quote) {
    quotes++;
    ok(!!other && flat(kjvOf(other)).includes(flat(item.quote)), `${item.id}: the quote is in ${other?.label} (${other?.version})`);
    ok(!!other?.version && !!VERSION_NOTE[other.version], `${item.id}: the page names ${other?.version}'s translator`);
  }
  // every claim of origin has something behind it: a quote checked against a text here, or a named source
  if (ASKED.has(p.section)) ok(!!item.kjv || !!item.quote || !!item.source, `${item.id}: its answer is backed by a quote or a source`);
  if (popVerdict(p) === "no" && !item.refs.length) ok(!!item.source, `${item.id}: a "not there" with nothing to read names where it comes from`);
}
ok(quotes >= 180, `quotes checked word for word: ${quotes}`);
// words an answer puts in quotation marks are in the item's own texts ("Both" answers included: Fable, Dec 23); not for
// "The story, not the word “good”", which names a word that isn't there
let answerQuotes = 0;
for (const p of POP_PAGES) {
  const a = popAnswer(p);
  if (/^The (story|idea)\b/.test(a)) continue;
  const texts = flat(p.item.refs.map(kjvOf).join(" ")).toLowerCase();
  for (const m of a.matchAll(/\u201c([^\u201d]+)\u201d/g)) {
    answerQuotes++;
    ok(texts.includes(flat(m[1]).toLowerCase()), `${p.item.id}: the answer's \u201c${m[1]}\u201d is in its texts`);
  }
}
ok(answerQuotes >= 6, `words quoted in answers checked: ${answerQuotes}`);
// a "Who said ...?" or "Where does ...?" question isn't answered "Yes"
for (const p of POP_PAGES) if (/^(Who|Where)\b/.test(popPageTitle(p))) ok(!popAnswer(p).startsWith("Yes"), `${p.item.id}: a "${popPageTitle(p).split(" ")[0]}" question doesn't get "Yes"`);
// a "not there" description says "From" the work it comes from, "Compare" only the Bible verses near it
ok(/^From Hamlet/.test(popPageDescription(popPage("own-self")!)), `own-self: "From Hamlet" (${popPageDescription(popPage("own-self")!).slice(0, 40)})`);
// thin pages (films, books, songs) stay out of search for now: noindex,follow, out of the sitemap
ok(POP_PAGES.filter(popIndexable).every((p) => ASKED.has(p.section)) && POP_PAGES.some((p) => !popIndexable(p)), "only the asked kinds are indexable");
ok(/robots: \{ index: false, follow: true \}/.test(read("src/app/pop-culture-bible/[id]/page.tsx")), "a thin page is noindex,follow");
ok(/setTimeout\(/.test(read("src/components/pop-culture-bible.tsx")) && /try \{\s*window\.history\.replaceState/.test(read("src/components/pop-culture-bible.tsx")), "the address update is debounced and can't throw");
// the matcher on another work: Legge's "trodden" is not "named"
ok(!kjvHasPhrase("The Tao that can be named", kjvOf({ work: "tao-te-ching", version: "legge-ttc", book: "ttc", chapter: 1, verse: "1" })), "match: Legge's Tao Te Ching 1 doesn't say 'named'");
ok(!popAnswer(popPage("tao-named")!).startsWith("Yes") && popVerdict(popPage("whole-world-blind")!) === "no", "Beyond the Bible: an honest Close and No");
// Beyond the Bible: its size and breadth (not only the Bible: fairness.md P4)
const beyond = POP_PAGES.filter((p) => p.section === "beyond");
ok(beyond.length >= 20, `Beyond the Bible: ${beyond.length} items`);
const works = new Set(beyond.flatMap((p) => p.item.refs.map((r) => r.work ?? "bible")));
ok(["tao-te-ching", "dhammapada", "gita", "quran", "mishnah", "talmud", "analects", "upanishads", "yasna", "vedas"].every((w) => works.has(w)), `Beyond the Bible: ten traditions' texts (${[...works].join(", ")})`);
ok(POP_PAGES.length === POP_SECTIONS.reduce((n, s) => n + s.items.length, 0), `every item has a page (${POP_PAGES.length})`);
// links on: a deep dive that exists, a theme that exists, an article that exists
const themeIds = new Set((JSON.parse(read("public/themes/index.json")) as { id: string }[]).map((t) => t.id));
for (const { item } of POP_PAGES) {
  if (item.dive) ok(DEEP_DIVES.some((d) => d.id === item.dive), `${item.id}: deep dive ${item.dive} exists`);
  if (item.theme) ok(themeIds.has(item.theme), `${item.id}: theme ${item.theme} exists`);
  if (item.article) ok(existsSync(path.join(root, "data/articles", item.article, "article.json")), `${item.id}: article ${item.article} exists`);
}
const list = read("src/components/pop-culture-bible.tsx");
ok(/get\("tab"\)/.test(list) && /get\("q"\)/.test(list) && /replaceState/.test(list), "the list opens at ?tab= and ?q=, and keeps the address in step");
// third version (Dec 24): ?g= and ?p= on ItemBrowser; an older ?tab= maps onto the same group; item pages link ?g=
ok(/readListParams\(window\.location\.search/.test(list) && /writeListParams\(/.test(list) && /u\.delete\("tab"\)/.test(list), "the list reads and writes ?g= / ?p=, and maps ?tab= onto ?g=");
ok(read("src/app/pop-culture-bible/[id]/page.tsx").includes("/pop-culture-bible?g=${p.section}"), "saying pages: the kind's crumb opens its group");
for (const g of [...POP_SECTIONS.map((s) => s.id), "dives"]) ok(readListParams(`?g=${g}`, [...POP_SECTIONS.map((s) => s.id), "dives"]).group === g, `?g=${g} is a group the list knows`);
ok(/articles\.includes\(item\.article\)/.test(list) && /PUBLISHED\.has\(item\.article\)/.test(read("src/app/pop-culture-bible/[id]/page.tsx")), "an article is linked only once published");
// search: the page folds the query and the text one way (Fable, Dec 24: these five found nothing)
const found = (q: string) => filterItems(POP_PAGES, q, (p) => popSearchText(p.item)).map((p) => p.item.id);
for (const [q, id] of [
  ["3:16", "superman"],
  ["Matthew 5:39", "other-cheek"],
  ["eye, a tooth", "eye-for-eye"],
  ["\u201cGod helps those who help themselves.\u201d", "god-helps"],
  ["Mis\u00e9rables", "les-mis"],
]) ok(found(q).includes(id), `search "${q}" finds ${id} (${found(q).slice(0, 4).join(", ")})`);
ok(found("miserables").join() === found("Mis\u00e9rables").join(), "search: accents don't matter");
ok(/text=\{\(p\) => popSearchText\(p\.item\)\}/.test(list) && /filterItems\(\[h\], query/.test(list), "the list and the deep dives share one search rule");
ok(/label: "Deep dives"[^}]*href: "#deep-dives"/.test(list), "Start here's third step goes to the deep dives");
// Safari 15.6: no lookbehind, Array.at, structuredClone or :has() in the new code
for (const f of ["src/components/pop-culture-bible.tsx", "src/lib/pop-pages.ts", "src/lib/pop-culture.ts", "src/app/pop-culture-bible/[id]/page.tsx"]) {
  const src = read(f);
  ok(!/\(\?<[=!]/.test(src) && !/\.at\(/.test(src) && !/structuredClone/.test(src) && !/:has\(/.test(src), `${f}: nothing Safari 15.6 lacks`);
}
for (const id of ["writing-wall", "other-cheek", "reap-sow"]) ok(!popAnswer(popPage(id)!).startsWith("Yes"), `${id}: not "Yes" (the KJV says it in other words)`);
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

// Echoes (verse menu → Echoes): the built files the page and the menu read (scripts/build-echoes-v2.mts)
const echoIndex = JSON.parse(read("public/echoes/v2/verses.json")) as EchoIndex;
const QUOTATIONS = (JSON.parse(read("public/echoes/v2/quotations.json")) as QuotesFile).items;
const PARALLELS = (JSON.parse(read("public/echoes/v2/stories.json")) as StoriesFile).items;
const echoesHref = (ref: string) => (echoIndex[ref] ? echoesHrefOf(ref) : null);
const echoesOfVerse = (ref: string) => echoesIn(ref, QUOTATIONS, PARALLELS);
ok(echoesHref("bible/isa/7:14") === "/echoes?v=bible/isa/7:14" && echoesHref("bible/mat/1:23") !== null, "echoes: both sides of a quotation link");
ok(echoesHref("quran/quran/11:37") !== null && echoesOfVerse("quran/quran/11:37").stories[0]?.id === "flood", "echoes: a verse in a story across traditions links (the flood)");
ok(echoesHref("bible/phm/1:25") === null && echoesHref("bible/isa/7:15") === null, "echoes: a verse with none gets no link");
for (const q of QUOTATIONS)
  ok([q.nt, ...q.ot].flatMap(expandRef).every((r) => echoesOfVerse(r).quotes.includes(q) && !!echoesHref(r)), `echoes: ${q.nt} ← ${q.ot.join(", ")} found from every verse of both ends`);
// Echoes v3 (docs/study-lab-design-v3.md 5.5): every address the page has been given still opens the same place
{
  const A = (q: string) => readEchoesAddress(q);
  const same = (a: unknown, b: unknown, msg: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg} (${JSON.stringify(a)})`);
  same(A("?v=bible/isa/7:14"), { page: 1, verse: "bible/isa/7:14", section: "quotes" }, "echoes ?v= (verse menu, LAB_TRY): the quotations");
  same(A("?story=flood"), { page: 1, story: "flood", section: "stories" }, "echoes ?story= (LAB_TRY): the stories");
  same(A("?v=bible/gen/1:1&story=creation-days"), { page: 1, verse: "bible/gen/1:1", story: "creation-days", section: "stories" }, "echoes ?v=&story= (Study Lab drawer): the story opens");
  same(A("?v=quran/quran/11:37"), { page: 1, verse: "quran/quran/11:37", section: "stories" }, "echoes ?v= a non-Bible verse: the stories");
  same(A("?tab=map").section, "maps", "echoes ?tab=map: the maps");
  same(A("?tab=stories").section, "stories", "echoes ?tab=stories");
  same(A("?tab=quotes&v=quran/quran/11:37").section, "quotes", "echoes: ?tab= wins over what the others point at");
  same(A("?book=mat&from=isa"), { page: 1, book: "mat", from: "isa", section: "quotes" }, "echoes ?book= ?from=");
  same(A("?book=isa&from=mat"), { page: 1 }, "echoes: ?book= must be New Testament, ?from= Old");
  same(A("?group=thomas&work=quran"), { page: 1, group: "thomas", work: "quran", section: "stories" }, "echoes ?group= ?work=");
  same(A("?group=nope&kind=x&p=-2&v=<script>&story=A%20B"), { page: 1 }, "echoes: bad values are dropped");
  same(A("?kind=allusion&p=3"), { page: 3, kind: "allusion", section: "quotes" }, "echoes ?kind= ?p= (new in v3)");
  // a verse opens its own quotation; every quotation is reached from every verse of both ends
  const rows = quoteRows(QUOTATIONS);
  ok(pairFor("bible/isa/7:14", rows) === QUOTATIONS.find((q) => q.nt === "bible/mat/1:23")?.id, "echoes ?v=bible/isa/7:14 opens Matthew 1:23");
  ok(pairFor("bible/mat/1:23", rows) === pairFor("bible/isa/7:14", rows), "echoes: both ends of Isaiah 7:14 / Matthew 1:23 open the same pair");
  ok(pairFor("quran/quran/11:37", rows) === undefined && pairFor("bible/phm/1:25", rows) === undefined, "echoes: a verse in no quotation opens none");
  for (const q of QUOTATIONS) {
    const p = pairFor(expandRef(q.nt)[0], rows);
    const hit = QUOTATIONS.find((x) => x.id === p);
    ok(!!hit && expandRef(hit.nt).indexOf(expandRef(q.nt)[0]) >= 0, `echoes: the crawlable link for ${q.id} (${echoesHrefOf(expandRef(q.nt)[0])}) opens a quotation from that verse`);
  }
  ok(storyRows(PARALLELS).length === PARALLELS.length && storyRows(PARALLELS).some((s) => s.id === "flood" && s.works.includes("gilgamesh")), "echoes: the gallery's rows carry each story's works");
  // the address the page writes back: its own parameters replaced, ?v= and others kept as written, ?tab= dropped
  same(writeEchoesAddress("?v=bible/isa/7:14&tab=quotes", { book: "mat", page: 2 }), "?book=mat&p=2", "echoes: ?v= and ?tab= are dropped once used (a reload keeps the book and page)");
  same(writeEchoesAddress("?utm=x&v=bible/isa/7:14", {}), "?utm=x", "echoes: others' parameters kept");
  same(writeEchoesAddress("?book=mat&story=flood", {}), "", "echoes: back to the start clears its parameters");
  same(writeEchoesAddress("?x=1#y", { from: "isa", kind: "quote", group: "thomas", work: "quran", story: "flood", page: 1 }), "?x=1&from=isa&kind=quote&group=thomas&work=quran&story=flood#y", "echoes: every place written; p=1 left out; others and #hash kept");
  const back = A(writeEchoesAddress("", { book: "rom", from: "psa", kind: "allusion", page: 2, group: "quran", work: "quran", story: "flood" }));
  same(back, { page: 2, story: "flood", book: "rom", from: "psa", kind: "allusion", group: "quran", work: "quran", section: "stories" }, "echoes: what is written reads back the same");
}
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
const verseRefs = [...QUOTATIONS.flatMap((q) => [q.nt, ...q.ot]), ...PARALLELS.flatMap((p) => p.tellings.flatMap((t) => t.verses))].flatMap(expandRef);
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
// the saying pages' verse links land on verses that exist (the first verse of each reference; another work's in its version)
for (const p of POP_PAGES)
  for (const r of p.item.refs)
    if (r.verse)
      ok(
        r.work && r.work !== "bible"
          ? kjvOf({ ...r, verse: r.verse.split(/[-–]/)[0] }) !== ""
          : verseExists(`bible/${r.book}/${r.chapter}:${r.verse.split(/[-–]/)[0]}`) === true,
        `${p.item.id}: ${r.label} lands on a real verse`,
      );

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
          if (q.get("m")) return (JSON.parse(read("public/word-journeys/motifs.json")) as { motifs: { id: string }[] }).motifs.some((m) => m.id === q.get("m"));
          return hasJourney(`${q.get("w")![0]}${q.get("w")!.slice(1).padStart(4, "0")}`);
        case "/aleph-alpha-alif":
          if (u.hash === "#count") return read("src/components/letters-tools.tsx").includes('id="count"') && layers.includes("<WordCounter />");
          return u.hash === "#puzzles" ? layers.includes('id="puzzles"') : LAYER_VERSES.some((v) => `#verse-${v.id}` === u.hash) && layers.includes("id={`verse-${v.id}`}");
        case "/echoes":
          return q.get("v") ? !!echoesHref(q.get("v")!) : PARALLELS.some((p) => p.id === q.get("story"));
        case "/speed-reader": {
          // (the page's own rule: lib/speed-reader.ts parseSpeedRead)
          const p = parseSpeedRead(u.search);
          const book = p && findBook(p.work, p.book);
          return !!p && !!book && p.chapter >= 1 && p.chapter <= (book.chapters ?? 0);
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
{
  // (Study lab v3: the page reads its address through lib/echoes.ts readEchoesAddress)
  const page = read("src/components/echoes.tsx");
  const lib = read("src/lib/echoes.ts");
  ok(/readEchoesAddress\(window\.location\.search\)/.test(page) && /get\("v"\)/.test(lib) && /get\("story"\)/.test(lib), "Echoes reads ?v= and ?story=");
}
// (the Speed reader reads ?ch= through parseSpeedRead since Dec 23; scripts/test-speed-reader.mts checks the rule)
ok(/get\("ch"\)/.test(read("src/components/speed-reader.tsx")) || (/parseSpeedRead\(/.test(read("src/components/speed-reader.tsx")) && /get\("ch"\)/.test(read("src/lib/speed-reader.ts"))), "Speed reader reads ?ch=");
const landing = read("src/components/study-lab-landing.tsx");
// (v4, my brother on hub 2e7c22cb: "let's not have it jump rank or hierarchy": the index links to the tools and
// top-level places only; LAB_TRY's examples stay checked above as known-good deep links, but aren't on the index)
ok(!landing.includes("<WhatsInside") && !/LAB_TRY|TryThis/.test(landing), "the index's cards: no examples deep inside one tool");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
