/**
 * Echoes V2 (docs/echoes-v2.md): the data and the page's links.
 *
 *  - every reference in data/echoes is well formed and is a real verse in the text the page shows (data/texts, in
 *    ECHO_VERSION), ranges stay in one chapter and are short, quotations run New Testament ← Old;
 *  - the built files in public/echoes/v2 are current (the same as a fresh build) and the verse index holds every verse
 *    a quotation or story shows, and nothing else;
 *  - stories: unique ids, known groups and kinds, the "alike" and "different" lines filled, at least two tellings,
 *    and no wording that states borrowing as fact outside "scholars" (which must read as a view);
 *  - links: every telling's "Read" and every verse opens a real chapter of a real book on Verses Across;
 *  - scripts/echoes/show.py reads the same versions as the page; the page avoids what Safari 15.6 lacks.
 *
 *   npx tsx scripts/test-echoes.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { build, outFiles, readSources } from "./build-echoes-v2.mjs";
import { ECHO_BOOKS, ECHO_VERSION, NT_START, STORY_GROUPS, echoesIn, expandRef, isRef, parseVerse } from "../src/lib/echoes";
import { findBook, getVersion, readHref, sideOfWork } from "../src/lib/catalog";

const root = path.resolve(import.meta.dirname, "..");
const read = (p: string) => readFileSync(path.join(root, p), "utf8");
let fails = 0;
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};

const b = build();
ok(b.problems.length === 0, `build: no missing verses (${b.problems.slice(0, 5).join("; ")})`);
for (const [name, body] of Object.entries(outFiles(b))) ok(read(`public/echoes/v2/${name}`) === body, `public/echoes/v2/${name} is current (run npx tsx scripts/build-echoes-v2.mts)`);

const { quotes: raw } = readSources();
ok(b.quotes.length >= 400, `quotations: a full list (${b.quotes.length})`);
ok(b.quotes.filter((q) => q.kind === "quote").length >= 250, "quotations: most are labelled quotations");
ok(b.quotes.filter((q) => q.kind === "allusion").length >= 100, "quotations: allusions are labelled too");
ok(raw.length === b.quotes.length, "quotations: none lost in the build");

const short = (r: string) => {
  const p = parseVerse(r);
  return !p.end || (Number(p.end) > Number(p.verse) && Number(p.end) - Number(p.verse) <= 5);
};
const seen = new Set<string>();
for (const q of b.quotes) {
  const key = `${q.nt}<${q.ot.join(",")}`;
  ok(!seen.has(key), `quotation ${key}: no duplicate`);
  seen.add(key);
  ok(q.kind === "quote" || q.kind === "allusion", `quotation ${key}: kind`);
  ok(ECHO_BOOKS.indexOf(parseVerse(q.nt).book) >= NT_START, `quotation ${key}: the quoting verse is in the New Testament`);
  for (const o of q.ot) ok(ECHO_BOOKS.indexOf(parseVerse(o).book) >= 0 && ECHO_BOOKS.indexOf(parseVerse(o).book) < NT_START, `quotation ${key}: ${o} is in the Old Testament`);
  for (const r of [q.nt, ...q.ot]) ok(isRef(r) && short(r), `quotation ${key}: ${r} is a short range in one chapter`);
  ok(!q.note || (q.note.length <= 200 && !/\b(proves?|obviously|clearly prophesied)\b/i.test(q.note)), `quotation ${key}: note short and modest`);
}

const ids = new Set<string>();
const groups = new Set(STORY_GROUPS.map((g) => g.id as string));
const BORROW = /\b(borrow(ed|s|ing)?|copied|copies|plagiari\w*|took (it|this|the story|the account) from|derived from|lifted from)\b/i;
const HEDGE = /\b(scholars?|historians?|view|views|think|thinks|suggests?|argue[sd]?|some|many|debated?|differ|disputed|possibl[ey]|likely|perhaps|tradition|often|widely|readers|identified)\b/i;
for (const s of b.stories) {
  ok(!ids.has(s.id) && /^[a-z0-9-]+$/.test(s.id), `story ${s.id}: a unique id`);
  ids.add(s.id);
  ok(groups.has(s.group), `story ${s.id}: group "${s.group}"`);
  ok(["story", "saying", "law", "history"].indexOf(s.kind) >= 0, `story ${s.id}: kind "${s.kind}"`);
  ok(!!s.title && !!s.summary && !!s.alike && !!s.differ, `story ${s.id}: title, summary, alike and different filled`);
  ok(s.tellings.length >= 2 && s.tellings.length <= 6, `story ${s.id}: two to six tellings`);
  for (const text of [s.title, s.summary, s.alike, s.differ]) ok(!BORROW.test(text), `story ${s.id}: no borrowing stated as fact ("${(BORROW.exec(text) ?? [""])[0]}")`);
  if (s.scholars) ok(HEDGE.test(s.scholars), `story ${s.id}: "scholars" reads as a view`);
  for (const t of s.tellings) {
    ok(!!ECHO_VERSION[t.work], `story ${s.id}: ${t.work} has a version`);
    ok(t.verses.length >= 1 && t.verses.length <= 6, `story ${s.id}: ${t.work} shows one to six passages`);
    for (const r of [t.read, ...t.verses]) {
      ok(isRef(r) && short(r) && parseVerse(r).work === t.work, `story ${s.id}: ${r} well formed, short, in ${t.work}`);
    }
  }
}
ok(b.stories.length >= 60, `stories: a full list (${b.stories.length})`);
for (const g of STORY_GROUPS) ok(b.stories.some((s) => s.group === g.id), `stories: some in "${g.name}"`);
for (const id of ["flood", "joseph", "golden-rule", "jude-enoch"]) ok(ids.has(id), `stories: "${id}" is there (linked from elsewhere)`);

// links: a real chapter of a real book, on this site, in a version that exists
const refs = [...b.quotes.flatMap((q) => [q.nt, ...q.ot]), ...b.stories.flatMap((s) => s.tellings.flatMap((t) => [t.read, ...t.verses]))];
const books = new Set<string>();
for (const r of refs) {
  const p = parseVerse(r);
  const key = `${p.work}/${p.book}/${p.chapter}`;
  if (books.has(key)) continue;
  books.add(key);
  const book = findBook(p.work, p.book);
  ok(!!book, `link ${r}: ${p.work}/${p.book} is in the catalog`);
  ok(!book?.chapters || p.chapter <= book.chapters, `link ${r}: chapter ${p.chapter} within the book`);
  ok(sideOfWork(p.work) === "scriptures", `link ${r}: on Verses Across`);
  ok(!!getVersion(ECHO_VERSION[p.work]), `link ${r}: version ${ECHO_VERSION[p.work]} exists`);
  ok(readHref({ work: p.work, book: p.book, chapter: p.chapter }, [ECHO_VERSION[p.work]], p.verse).startsWith(`/read/${p.work}/${p.book}/${p.chapter}`), `link ${r}: reader address`);
}

// the verse index: exactly the verses shown
const shown = new Set([...b.quotes.flatMap((q) => [q.nt, ...q.ot]), ...b.stories.flatMap((s) => s.tellings.flatMap((t) => t.verses))].flatMap(expandRef));
ok(Object.keys(b.index).length === shown.size && [...shown].every((r) => !!b.index[r]), `verse index: every verse shown, nothing else (${shown.size})`);
for (const r of ["bible/isa/7:14", "bible/mat/1:23", "quran/quran/11:37", "bible/psa/22:1", "bible/mat/27:46"]) ok(!!b.index[r], `verse index: ${r}`);
ok(!b.index["bible/phm/1:25"], "verse index: a verse with no echoes is absent");
const e = echoesIn("bible/mrk/1:3", b.quotes, b.stories);
ok(e.quotes.some((q) => q.nt.startsWith("bible/mrk/1:")), "echoesIn: a verse inside a range finds its quotation");

// show.py reads the same versions
const py = read("scripts/echoes/show.py");
for (const [w, v] of Object.entries(ECHO_VERSION)) ok(py.includes(`"${w}": "${v}"`), `show.py: ${w} → ${v}`);

// Safari 15.6 and lazy loading
const page = read("src/components/echoes.tsx") + read("src/lib/echoes.ts");
ok(!/\.at\(|structuredClone|\(\?<[=!]|:has\(|\.findLast\(|\.toSorted\(/.test(page), "page: nothing Safari 15.6 lacks");
ok(!/from "@\/lib\/catalog"/.test(read("src/lib/echoes.ts")), "echoes.ts: no catalog import (the verse menu loads it)");
ok(!/import .*public\/echoes|from ".*\.json"/.test(read("src/components/echoes.tsx")), "page: data fetched, not bundled");
{
  // the server page imports only the texts-free rows (Fable, Dec 24: the full files carry every text, ~190 KB each)
  const server = read("src/app/echoes/page.tsx");
  const imports = server.match(/from "[^"]*\.json"/g) ?? [];
  ok(imports.length === 1 && /public\/echoes\/v2\/rows\.json"$/.test(imports[0]), `page.tsx: imports only public/echoes/v2/rows.json (${imports.join(", ")})`);
  ok(!/quotations\.json|stories\.json/.test(server), "page.tsx: no quotations.json or stories.json (their texts load in the browser)");
  const rows = JSON.parse(read("public/echoes/v2/rows.json")) as { quotes: Record<string, unknown>[]; stories: Record<string, unknown>[] };
  ok(rows.quotes.length === b.quotes.length && rows.stories.length === b.stories.length, "rows.json: every quotation and story");
  ok(rows.quotes.every((q) => !("note" in q) && !("texts" in q)) && rows.stories.every((x) => !("summary" in x) && !("tellings" in x)), "rows.json: no texts, notes or tellings");
  ok(read("public/echoes/v2/rows.json").length < 60_000, "rows.json: small (under 60 KB)");
}
ok(/readEchoesAddress\(window\.location\.search\)/.test(read("src/components/echoes.tsx")) && /get\("v"\)/.test(read("src/lib/echoes.ts")) && /get\("story"\)/.test(read("src/lib/echoes.ts")), "page: reads ?v= and ?story= (lib/echoes.ts readEchoesAddress)");
ok(/AI-written/.test(read("src/components/echoes.tsx")), "page: AI-written notes are labelled");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
