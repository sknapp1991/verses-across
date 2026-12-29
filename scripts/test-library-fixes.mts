/**
 * Checks for the Library Across fixes from the Dec 23 user tests (docs/user-tests-dec23/library-across.md and
 * speed-seo-android.md). Run: npx tsx scripts/test-library-fixes.mts
 *
 *  1. Related passages / Ask AI / My Study: a Library book's text is looked up in its first edition (H1)
 *  2. About: Library Across credits LibriVox's human readings (H3)
 *  3. Chapter labels: a book's own chapter names and numbers, not file numbers (H2), checked against every chapter file
 *  4. Books by title and author on both sites, with authors and edition labels (H4/H5)
 *  5. Tipitaka note-only chapters: out of the sitemap, noindex,follow with a self canonical (E1); the list re-derived
 *     from data/texts, so a stale data/tipitaka-stubs.json fails here
 *  6. Fable's review round: ranges, citations everywhere, the helper's labels, SEO names, word-start matching
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { cleanVerse } from "./lib/italics";
import { booksOfWork, catalog, chapterTitle, defaultVersionIds, DEFAULT_VERSIONS, findBook } from "../src/lib/catalog";
import { litLabels } from "../src/lib/lit-labels";
import { chapterRange, passageRef } from "../src/lib/passage-ref";
import { bookAuthor, bookByline, findBooks } from "../src/lib/book-match";
import { stubCount, stubTarget } from "../src/lib/stub-chapters";
import { sitemapParts } from "../src/lib/sitemap-parts";
import { seoChapterName } from "../src/lib/seo-shared";
import { chapterMetadata } from "../src/lib/seo";

const ROOT = path.resolve(import.meta.dirname, "..");
let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  if (JSON.stringify(got) === JSON.stringify(want)) passed++;
  else {
    failed++;
    console.error(`FAIL ${name}\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`);
  }
}
const src = (f: string) => readFileSync(path.join(ROOT, f), "utf8");

/* ---- 1. a Library book's default version ---- */
check("lit-frankenstein has no DEFAULT_VERSIONS row (the bug's cause)", DEFAULT_VERSIONS["lit-frankenstein"], undefined);
check("defaultVersionIds falls back to its first edition", defaultVersionIds("lit-frankenstein"), ["pg84"]);
check("defaultVersionIds for scripture unchanged", defaultVersionIds("bible")[0], DEFAULT_VERSIONS.bible[0]);
for (const f of ["src/components/xref-panel.tsx", "src/lib/ai-share.ts", "src/components/study-panel.tsx"])
  check(`${f}: no text lookup through DEFAULT_VERSIONS[work] alone`, /DEFAULT_VERSIONS\[(h|r\.ref|item)\.work\]/.test(src(f)), false);
{
  // every Library work resolves a version whose files exist
  const lit = catalog.works.filter((w) => w.id.startsWith("lit-"));
  const none = lit.filter((w) => !defaultVersionIds(w.id)[0]).map((w) => w.id);
  check(`all ${lit.length} Library works resolve a default version`, none.slice(0, 5), []);
}

/* ---- 2. About ---- */
{
  const about = src("src/app/about/page.tsx");
  const start = about.indexOf("{LIB ? (", about.indexOf("The texts and recordings"));
  const lib = about.slice(start, about.indexOf(") : (", start));
  check("About (Library): credits LibriVox volunteers", /LibriVox volunteers/.test(lib), true);
  check("About (Library): links librivox.org", /href="https:\/\/librivox\.org"/.test(lib), true);
  check("About (Library): no longer says every recording is a computer voice", /Recorded voices are computer voices/.test(lib), false);
  const va = about.slice(about.indexOf(") : (", start), about.indexOf("Terms of use"));
  check("About (Verses Across): still credits LibriVox and Kokoro", /LibriVox volunteers/.test(va) && /Kokoro/.test(va), true);
}

/* ---- 3. chapter labels ---- */
const ct = (work: string, book: string, c: number) => chapterTitle(findBook(work, book), c, book);
check("Frankenstein file 1", ct("lit-frankenstein", "frankenstein", 1), "Frankenstein, Letter 1");
check("Frankenstein file 5 = Chapter 1", ct("lit-frankenstein", "frankenstein", 5), "Frankenstein, Chapter 1");
check("Frankenstein file 28 = Chapter 24", ct("lit-frankenstein", "frankenstein", 28), "Frankenstein, Chapter 24");
check("Pride and Prejudice file 1", ct("lit-pride-and-prejudice", "pride-and-prejudice", 1), "Pride and Prejudice, Preface");
check("Pride and Prejudice file 2 = Chapter 1", ct("lit-pride-and-prejudice", "pride-and-prejudice", 2), "Pride and Prejudice, Chapter 1");
check("Moby-Dick file 1", ct("lit-moby-dick", "moby-dick", 1), "Moby-Dick, Etymology");
check("Moby-Dick file 3 (Loomings) = 1", ct("lit-moby-dick", "moby-dick", 3), "Moby-Dick 1");
check("Jane Eyre file 2 = Chapter 1", ct("lit-jane-eyre", "jane-eyre", 2), "Jane Eyre, Chapter 1");
check("Jane Eyre last file", ct("lit-jane-eyre", "jane-eyre", 39), "Jane Eyre, Conclusion");
check("Don Quixote file 3 = 1 (after two introduction parts)", ct("lit-don-quixote", "don-quixote", 3), "Don Quixote 1");
check("Les Misérables file 2 = 1", ct("lit-les-miserables", "les-miserables", 2), "Les Misérables 1");
check("Tess file 2 = Chapter 1", ct("lit-tess-of-the-durbervilles", "tess-of-the-durbervilles", 2), "Tess of the d'Urbervilles, Chapter 1");
check("War and Peace file 29", ct("lit-war-and-peace", "war-and-peace", 29), "War and Peace, Book 2 · Chapter 1");
check("Time Machine: Wells' Introduction is chapter 1", ct("lit-time-machine", "time-machine", 2), "The Time Machine 2");
check("scripture unchanged: John 3", ct("bible", "jhn", 3), "John 3");
check("scripture unchanged: SN 12.2", ct("tipitaka", "sn12", 2), "SN 12.2");
check("passage ref, Library", passageRef({ work: "lit-frankenstein", book: "frankenstein", chapter: 5 }, "2"), "Frankenstein, Chapter 1, para. 2");
check("passage ref, Library, several", passageRef({ work: "lit-frankenstein", book: "frankenstein", chapter: 5 }, "2, 4"), "Frankenstein, Chapter 1, paras. 2, 4");
check("passage ref, scripture", passageRef({ work: "bible", book: "jhn", chapter: 3 }, "16"), "John 3:16");
check("search title, Frankenstein file 5", seoChapterName(findBook("lit-frankenstein", "frankenstein")!, 5), "Frankenstein, Chapter 1");
{
  // Every Library book: as many labels as chapters, and every own label is the file's own title (roman numerals as
  // numbers, long titles shortened, all-caps titles in title case); a counted chapter counts up from 1 without gaps.
  const lit = JSON.parse(src("data/literature-catalog.json")) as { books: [string, string, string, number, [number][]][] };
  const romanToArabic = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  let labelled = 0;
  let own = 0;
  const bad: string[] = [];
  for (const [work, book, , chapters, eds] of lit.books) {
    const labels = litLabels(work);
    if (!labels) continue;
    labelled++;
    if (labels.length !== chapters) bad.push(`${work}: ${labels.length} labels for ${chapters} chapters`);
    let lastN = 0;
    labels.forEach((l, i) => {
      if ("n" in l) {
        if (l.n !== lastN + 1 && l.n !== 1) bad.push(`${work}/${i + 1}: counted ${l.n} after ${lastN}`);
        lastN = l.n;
        return;
      }
      own++;
      const head = readFileSync(path.join(ROOT, "data", "texts", work, `pg${eds[0][0]}`, book, `${i + 1}.json`), "utf8").slice(0, 2000);
      const title = JSON.parse(/"title":("(?:[^"\\]|\\.)*")/.exec(head)?.[1] ?? '""') as string;
      const a = romanToArabic(l.own.replace(/…$/, ""));
      // the label's words appear in the title (numbers may have been roman there)
      const t = romanToArabic(title.replace(/\s+/g, " "));
      const words = a.split(" ").filter((w) => !/^\d+$/.test(w));
      if (!words.every((w) => t.includes(w))) bad.push(`${work}/${i + 1}: "${l.own}" vs "${title}"`);
    });
  }
  check("every label matches its chapter file", bad.slice(0, 8), []);
  console.log(`chapter labels: ${labelled} books labelled, ${own} own labels checked against their files`);
  // the five books of the user test with front matter, plus Frankenstein: file 1 is never called "<book> 1"
  for (const [w, b] of [["lit-frankenstein", "frankenstein"], ["lit-pride-and-prejudice", "pride-and-prejudice"], ["lit-jane-eyre", "jane-eyre"], ["lit-moby-dick", "moby-dick"], ["lit-picture-of-dorian-gray", "picture-of-dorian-gray"], ["lit-northanger-abbey", "northanger-abbey"]])
    check(`${w}: file 1 named by its own title, not "<book> 1"`, ct(w, b, 1) === `${findBook(w, b)!.name} 1`, false);
}

/* ---- 4. books by title and author ---- */
const names = (q: string) => findBooks(q, "library", 10).map((m) => `${m.work}/${m.book}`);
check('"meditations" finds Marcus Aurelius (Verses Across)', names("meditations").includes("meditations/med"), true);
check('"plato" finds The Republic', names("plato").includes("republic/republic"), true);
check('"republic" finds The Republic first', names("republic")[0], "republic/republic");
check('"austen" finds Pride and Prejudice by author', names("austen").includes("lit-pride-and-prejudice/pride-and-prejudice"), true);
check('"frankenstein" first hit', names("frankenstein")[0], "lit-frankenstein/frankenstein");
check("the other site's book is marked as such", findBooks("plato", "library").find((m) => m.work === "republic")?.side, "scriptures");
// (this script runs as Verses Across, so the link is local here; on Library Across readHref gives versesacross.com's address)
check("its link opens the book", findBooks("plato", "library").find((m) => m.work === "republic")?.href, "/read/republic/republic/1");
check("author: Pride and Prejudice", bookAuthor("lit-pride-and-prejudice"), "Jane Austen");
check("byline: Frankenstein", bookByline("lit-frankenstein"), "Mary Wollstonecraft Shelley");
{
  const a = bookByline("lit-le-morte-darthur");
  const b = bookByline("lit-le-morte-darthur-sir-thomas-malorys-book");
  check("two Le Morte d'Arthurs can be told apart", !!a && !!b && a !== b, true);
  check("…and both name Malory", [a, b].every((x) => x?.startsWith("Thomas Malory")), true);
}
check("no byline for scripture", bookByline("bible"), undefined);
{
  const sidebar = src("src/components/sidebar.tsx");
  check("left list shows the other site's matching books", /<BookMatches[^>]*only="other"/.test(sidebar), true);
  check("left list results show the author", /bookByline\(h\.item\.work\)/.test(sidebar), true);
  check("all-books search lists books by title or author first", /<BookMatches query=\{query\} heading="Books by title or author"/.test(src("src/components/search-panel.tsx")), true);
  check("sister-site line mentions philosophy", /scriptures and philosophy/.test(src("src/lib/site.ts")), true);
}

/* ---- 5. Tipitaka note-only chapters ---- */
check("7,919 note-only chapters", stubCount("tipitaka"), 7919);
check("AN 4.334 points to 304", stubTarget("tipitaka", "an4", 334), 304);
check("AN 4.304 has its own text", stubTarget("tipitaka", "an4", 304), undefined);
check("other works untouched", stubTarget("bible", "jhn", 3), undefined);
{
  // the note in the file agrees
  const f = JSON.parse(src("data/texts/tipitaka/sc-en/an4/334.json")) as { note?: string; verses: unknown[] };
  check("AN 4.334's file is note-only", [f.verses.length, /see chapter 304/.test(f.note ?? "")], [0, true]);
  const urls = new Set(sitemapParts("scriptures").flatMap((p) => p.entries.map((e) => e.url)));
  check("sitemap: AN 4.334 left out", urls.has("https://versesacross.com/read/tipitaka/an4/334"), false);
  check("sitemap: AN 4.304 kept", urls.has("https://versesacross.com/read/tipitaka/an4/304"), true);
  const tip = [...urls].filter((u) => u.includes("/read/tipitaka/") && /\/\d+$/.test(u)).length;
  check("sitemap: no stub chapter at all", [...urls].filter((u) => { const m = /\/read\/tipitaka\/([^/]+)\/(\d+)$/.exec(u); return m && stubTarget("tipitaka", m[1], Number(m[2])) !== undefined; }).length, 0);
  const all = booksOfWork("tipitaka").reduce((n, b) => n + (b.chapters ?? 0), 0);
  check("sitemap: Tipitaka chapters = all chapters less the stubs", tip, all - stubCount("tipitaka"));
  console.log(`sitemap: ${tip} Tipitaka chapter addresses (${all} chapters, ${stubCount("tipitaka")} note-only left out)`);
}
{
  // re-derive the note-only chapters from the files: the committed list must match them exactly
  const dir = path.join(ROOT, "data", "texts", "tipitaka");
  const versions = readdirSync(dir).filter((v) => !v.startsWith("."));
  const fresh = new Map<string, number>();
  const listedWithText: string[] = [];
  for (const b of booksOfWork("tipitaka"))
    for (let c = 1; c <= (b.chapters ?? 0); c++) {
      let target: number | null = null;
      let ok = true;
      let anyText = false;
      for (const v of versions) {
        const f = path.join(dir, v, b.id, `${c}.json`);
        if (!existsSync(f)) continue;
        const ch = JSON.parse(readFileSync(f, "utf8")) as { verses?: unknown[]; note?: string };
        if ((ch.verses?.length ?? 0) > 0) anyText = true;
        const m = /see chapter (\d+)\.?$/.exec(ch.note ?? "");
        if ((ch.verses?.length ?? 0) > 0 || !m || (target !== null && Number(m[1]) !== target)) ok = false;
        else target = Number(m[1]);
      }
      if (ok && target !== null && target !== c) fresh.set(`${b.id}/${c}`, target);
      if (anyText && stubTarget("tipitaka", b.id, c) !== undefined) listedWithText.push(`${b.id}/${c}`);
    }
  check("no listed stub has text", listedWithText.slice(0, 5), []);
  const stale: string[] = [];
  for (const [k, t] of fresh) {
    const [book, c] = k.split("/");
    if (stubTarget("tipitaka", book, Number(c)) !== t) stale.push(`${k} → ${t} missing`);
  }
  check("the stub list matches the files (rerun scripts/build-tipitaka-stubs.mts)", [stale.slice(0, 5), fresh.size], [[], stubCount("tipitaka")]);
}

/* ---- 6. Fable's review round ---- */
check("range, scripture unchanged", chapterRange({ work: "bible", book: "mat" }, 1, 3), "Matthew 1–3");
check("range, Library: both ends labelled", chapterRange({ work: "lit-frankenstein", book: "frankenstein" }, 5, 12), "Frankenstein, Chapter 1–8");
check("range, Library across front matter", chapterRange({ work: "lit-frankenstein", book: "frankenstein" }, 4, 7), "Frankenstein, Letter 4 – Chapter 3");
check("range, Library counted chapters", chapterRange({ work: "lit-moby-dick", book: "moby-dick" }, 3, 10), "Moby-Dick 1–8");
{
  const { refsLabel, laterLabel } = await import("../src/lib/today");
  check("Today: a Library run", refsLabel([5, 6, 7].map((chapter) => ({ work: "lit-frankenstein", book: "frankenstein", chapter }))), "Frankenstein, Chapter 1–3");
  check("Today: a scripture run unchanged", refsLabel([1, 2].map((chapter) => ({ work: "bible", book: "mat", chapter }))), "Matthew 1–2");
  check("Study later: Library", laterLabel({ work: "lit-frankenstein", book: "frankenstein", chapter: 5, verse: "2", kind: "later" } as never), "Frankenstein, Chapter 1, para. 2");
  check("Study later: scripture", laterLabel({ work: "bible", book: "jhn", chapter: 3, verse: "16", kind: "later" } as never), "John 3:16");
}
check("passage ref, a range of paragraphs", passageRef({ work: "lit-frankenstein", book: "frankenstein", chapter: 5 }, "2", "4"), "Frankenstein, Chapter 1, paras. 2–4");
check("passage ref, scripture range", passageRef({ work: "bible", book: "jhn", chapter: 3 }, "16", "18"), "John 3:16–18");
for (const f of ["src/components/ref-link.tsx", "src/lib/themes.ts", "src/lib/speech.ts", "src/components/read-together.tsx", "src/components/garland-view.tsx", "src/lib/today.ts", "src/components/today-card.tsx"])
  check(`${f}: no chapterTitle(...)}:\${verse} citations or label–number ranges left`, /chapterTitle\([^)]*\)\}(:\$\{|–\$\{)/.test(src(f)), false);
{
  const { refLabel, passageSource } = await import("../src/lib/helper/server-tools");
  check("helper: scripture label unchanged", refLabel({ work: "bible", book: "jhn", chapter: 3 }, "16"), "John 3:16");
  check("helper: a Library label gives the tool chapter number", refLabel({ work: "lit-frankenstein", book: "frankenstein", chapter: 5 }, "2"), "Frankenstein, Chapter 1, para. 2 (chapter 5 in tool calls)");
  check("helper: scripture source label unchanged", passageSource({ work: "bible", book: "jhn", chapter: 3 }, undefined, "16–18")?.label, "John 3:16-18");
  // (this script runs as Verses Across, where a Library book isn't a source; the label rule is the same on the Library)
}
{
  const { seoNameParts } = await import("../src/lib/seo");
  check("SEO: a label with its own ' · ' isn't split (Emma)", seoNameParts(seoChapterName(findBook("lit-emma", "emma")!, 2)), ["Emma, Volume 1 · Chapter 2", ""]);
  check("SEO: the work's name still split off (Quran)", seoNameParts(seoChapterName(findBook("quran", "quran")!, 1))[1] !== "", true);
  check("SEO: John 3 · Holy Bible", seoNameParts("John 3 · Holy Bible"), ["John 3", "Holy Bible"]);
}
{
  const n = (q: string) => findBooks(q, "library", 40).map((m) => m.work);
  check('"man" doesn\'t find Romans', n("man").includes("bible"), false);
  check('"art" doesn\'t find Le Morte d\'Arthur', n("art").some((w) => w.startsWith("lit-le-morte")), false);
  check('"arthur" finds Le Morte d\'Arthur', n("arthur").some((w) => w.startsWith("lit-le-morte")), true);
  check("reader: the subtitle drop is for Library books only", /isLiteratureWork\(ref\.work\) && title\.toLowerCase\(\)\.endsWith/.test(src("src/components/reader.tsx")), true);
  check("one author parser (sidebar uses book-match's editionNames)", /editionNames\(v\)/.test(src("src/components/sidebar.tsx")) && !/translated by "\)/.test(src("src/components/sidebar.tsx")), true);
}
{
  const stub = await chapterMetadata("tipitaka", "an4", "334");
  check("AN 4.334: noindex, follow", stub.robots, { index: false, follow: true });
  // one signal: noindex,follow; canonical, og:url and JSON-LD all its own address (Fable, Dec 23)
  check("AN 4.334: self canonical", stub.alternates?.canonical, "/read/tipitaka/an4/334");
  check("AN 4.334: og:url the same", (stub.openGraph as { url?: string } | undefined)?.url, "/read/tipitaka/an4/334");
  const real = await chapterMetadata("tipitaka", "an4", "304");
  check("AN 4.304: indexable, self-canonical", [real.robots, real.alternates?.canonical], [undefined, "/read/tipitaka/an4/304"]);
}

/* 7. Gutenberg's _italics_ marks: gone from every Library chapter; drawings, blanks and subscripts keep theirs */
{
  check("italics: a mark standing alone leaves one space", cleanVerse("cold meats.” _ The end", 0), "cold meats.” The end");
  check("italics: diagrams, ruled tables, blanks, subscripts stay", ["| \\ || - _\n| <--- >||", "|____|_|_|_|", "a ____ of H_O"].map((t) => cleanVerse(t, 0)), ["| \\ || - _\n| <--- >||", "|____|_|_|_|", "a ____ of H_O"]);
  check("italics: stray runs after a word, only in the books that have them", [cleanVerse("_must___ love", 30486), cleanVerse("don’t you see t__ w__", 0)], ["must love", "don’t you see t__ w__"]);
  const marked: string[] = [];
  const texts = path.join(ROOT, "data", "texts");
  for (const work of readdirSync(texts).filter((d) => d.startsWith("lit-")))
    for (const f of readdirSync(path.join(texts, work), { recursive: true }) as string[]) {
      if (!f.endsWith(".json")) continue;
      const raw = readFileSync(path.join(texts, work, f), "utf8");
      if (!raw.includes("_")) continue;
      const gid = Number(f.split(/[\\/]/)[0].slice(2));
      if ((JSON.parse(raw) as { verses: { t: string }[] }).verses.some((v) => cleanVerse(v.t, gid) !== v.t)) marked.push(`${work}/${f}`);
    }
  check("italics: no Library chapter has marks left to strip", marked.slice(0, 5), []);
}

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
