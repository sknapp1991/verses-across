/**
 * The reader's Study Lab drawer (hub 70070689): the lookups return the right things for known verses (from the real
 * files in public/), nothing is fetched while the drawer is closed, what it draws hides empty sections, and its files
 * stay within what Safari 15.6 can run. Not covered: clicking it in a real browser.
 *
 *   npx tsx scripts/test-study-drawer.mts
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = path.join(import.meta.dirname, "..");
const read = (f: string) => readFileSync(path.join(root, f), "utf8");
let fails = 0;
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};

// the site's static files, served from public/, every request written down
const asked: string[] = [];
globalThis.fetch = (async (input: string | URL | Request) => {
  const url = String(input);
  asked.push(url);
  const f = path.join(root, "public", url.split("?")[0]);
  return existsSync(f) ? new Response(readFileSync(f)) : new Response("", { status: 404 });
}) as typeof fetch;
(globalThis as { React?: typeof React }).React = React; // (tsx compiles JSX the classic way)

/* ---------- closed: nothing is loaded ---------- */
const store = await import("../src/lib/study-drawer");
const data = await import("../src/lib/study-drawer-data");
store.selectStudyVerse({ work: "bible", book: "jhn", chapter: 3, verse: "16" });
ok(asked.length === 0, `importing the drawer's store and lookups and selecting a verse fetches nothing (${asked.join(", ")})`);
const shell = read("src/components/study-drawer.tsx");
ok(!/from "\.\/study-drawer-body"|study-drawer-data|interlinear-panel/.test(shell), "the shell imports no contents or data");
ok(/dynamic\(\(\) => import\("\.\/study-drawer-body"\)/.test(shell), "the contents are their own chunk");
ok(/if \(!showing\) return null;[\s\S]*<Body /.test(shell), "the contents are only rendered while showing");
ok(!/study-drawer-(data|body)/.test(read("src/components/reader.tsx")), "the reader imports only the shell and the store");
ok(!/from "\.\/(study-drawer-data|pop-pages|pop-culture)"|study-drawer-data/.test(read("src/lib/study-drawer.ts")), "the store is data-free");

/* ---------- the lookups ---------- */
type V = { work: string; book: string; chapter: number; verse: string };
const bible = (book: string, chapter: number, verse: string): V => ({ work: "bible", book, chapter, verse });
const chapterWords = async (book: string, chapter: number) => {
  const f = path.join(root, ".cache-interlinear", book, `${chapter}.json`);
  if (existsSync(f)) return JSON.parse(readFileSync(f, "utf8"));
  return { "1": [["x", "x", "x", "H0430", 0]], "16": [["x", "x", "x", "G2316", 0]], "23": [["x", "x", "x", "G3933", 0]] };
};
async function all(v: V) {
  const l = data.drawerLoaders(v, chapterWords);
  return { echoes: await l.echoes, words: await l.words, places: await l.places, articles: await l.articles, pop: await l.pop, themes: await l.themes };
}
const hrefs = (x: { href: string }[]) => x.map((i) => i.href);

/* ---------- offline: a failed load is an error, never "nothing" (and it is tried again later) ---------- */
const realFetch = globalThis.fetch;
globalThis.fetch = (async () => {
  throw new TypeError("offline");
}) as typeof fetch;
const off = data.drawerLoaders(bible("gen", 1, "1"), async () => null);
for (const name of Object.keys(off) as (keyof typeof off)[])
  ok(
    await off[name].then(
      () => false,
      () => true,
    ),
    `offline: ${name} fails loudly`,
  );
globalThis.fetch = realFetch;

const john = await all(bible("jhn", 3, "16"));
ok(john.echoes.length === 0, "John 3:16: no hand-picked echoes");
ok(john.words.length > 0 && john.words.every((w) => w[3].charAt(0) === "G"), `John 3:16: Greek words (${john.words.length})`);
ok(john.places === null, "John 3:16 names no place");
ok(hrefs(john.articles).indexOf("/articles/serpent") >= 0, `John 3: the articles that cite it (${hrefs(john.articles).join(", ")})`);
ok(hrefs(john.pop).length > 0, `John 3:16: pop culture items (${hrefs(john.pop).join(", ")})`);

const gen = await all(bible("gen", 1, "1"));
const stories = gen.echoes.filter((e) => e.tag === "Told across traditions");
ok(
  stories.length > 0 && stories.every((e) => /^\/echoes\?v=bible\/gen\/1:1&story=[a-z0-9-]+$/.test(e.href)) && new Set(hrefs(stories)).size === stories.length,
  `Genesis 1:1: stories told across traditions, each with its own link (${hrefs(stories).join(", ")})`,
);
ok(hrefs(gen.themes).join() === "/themes/creation" && gen.themes[0].label.length > 0, `Genesis 1:1: the creation theme (${hrefs(gen.themes).join()})`);
ok(gen.words.length > 0 && gen.words[0][3].charAt(0) === "H", "Genesis 1:1: Hebrew words");
ok(gen.places === null, "Genesis 1:1 names no place");
ok(hrefs(gen.articles).indexOf("/articles/waters") >= 0, "Genesis 1: articles");

const mat = await all(bible("mat", 1, "23"));
const isa = mat.echoes.find((e) => e.label === "Isaiah 7:14");
ok(!!isa && isa.tag === "Quotes" && /\/read\/bible\/isa\/7.*#v14$/.test(isa.href), `Matthew 1:23 quotes Isaiah 7:14 (${JSON.stringify(mat.echoes)})`);
const back = await all(bible("isa", 7, "14"));
ok(back.echoes.some((e) => e.label === "Matthew 1:23" && e.tag === "Quoted in"), "Isaiah 7:14 is quoted in Matthew 1:23");

const beth = await all(bible("mat", 2, "1"));
ok(!!beth.places && beth.places.names.indexOf("Bethlehem") >= 0 && beth.places.href === "/time-and-place?ch=mat.2&v=1", `Matthew 2:1 names Bethlehem (${JSON.stringify(beth.places)})`);

const quran = await all({ work: "quran", book: "quran", chapter: 1, verse: "1" });
ok(quran.words.length === 0 && quran.places === null, "outside the Bible: no Hebrew / Greek words or places");

ok(data.verseInList("25-28", 27) && data.verseInList("3, 5", 5) && !data.verseInList("3-7", 8), "verse ranges and lists");
const counts: Record<string, number> = {};
for (const u of asked) counts[u] = (counts[u] ?? 0) + 1;
ok(Object.values(counts).every((n) => n === 1), `every file is fetched once (${JSON.stringify(counts)})`);

/* ---------- the built files are current ---------- */
const { popRefs } = await import("./build-pop-refs.mjs");
ok(read("public/pop-refs.json") === JSON.stringify(popRefs()) + "\n", "pop-refs.json is current (npx tsx scripts/build-pop-refs.mts)");
const index = JSON.parse(read("public/themes/index.json")) as { id: string; name: string }[];
ok(read("public/themes/names.json") === JSON.stringify(Object.fromEntries(index.map((t) => [t.id, t.name]))), "themes/names.json matches index.json");
ok(!asked.some((u) => u === "/themes/index.json"), "the themes' full index is never fetched");

/* ---------- what it draws ---------- */
const { StudyDrawerView } = await import("../src/components/study-drawer-body");
const draw = (verse: V | null, d: object, loading = false) => renderToStaticMarkup(createElement(StudyDrawerView, { verse, data: d, loading }));
const titles = (html: string) => Array.from(html.matchAll(/<section aria-label="([^"]+)"/g), (m) => m[1]);
const m = draw(bible("mat", 1, "23"), mat);
ok(titles(m).indexOf("Echoes") >= 0 && /Isaiah 7:14/.test(m) && titles(m).indexOf("Places named") < 0, `Matthew 1:23 drawn, empty sections hidden (${titles(m).join(", ")})`);
ok(titles(draw(bible("jhn", 3, "16"), john)).indexOf("Echoes") < 0, "John 3:16: no empty Echoes section");
const none = { echoes: [], words: [], places: null, articles: [], pop: [], themes: [] };
ok(/Nothing in the Study Lab for this verse yet/.test(draw(bible("jhn", 3, "2"), none)) && titles(draw(bible("jhn", 3, "2"), none)).length === 0, "nothing: the quiet line");
ok(!/Nothing in the Study Lab/.test(draw(bible("jhn", 3, "2"), {}, true)), "not while still looking");
ok(!/Nothing in the Study Lab/.test(draw(bible("jhn", 3, "2"), { ...none, failed: true })), "a failed load is not called empty");
ok(/Tap a verse/.test(draw(null, {})), "no verse yet: says to tap one");
ok(/aria-label="Close Study Lab"/.test(m) && /<h2 tabindex="-1"/.test(m), "a close button and a focusable heading");

/* ---------- Safari 15.6 ---------- */
for (const f of ["src/lib/study-drawer.ts", "src/lib/study-drawer-data.ts", "src/components/study-drawer.tsx", "src/components/study-drawer-body.tsx"]) {
  const src = read(f).replace(/\/\*[\s\S]*?\*\//g, "");
  ok(!/\(\?<[=!]/.test(src), `${f}: no regex lookbehind`);
  ok(!/\.at\(/.test(src), `${f}: no .at()`);
  ok(!/structuredClone/.test(src), `${f}: no structuredClone`);
  ok(!/:has\(|\bhas-\[|group-has-|peer-has-/.test(src), `${f}: no :has()`);
}

console.log(`${checks - fails}/${checks} study drawer checks passed`);
process.exit(fails ? 1 : 0); // (imported components keep timers alive)
