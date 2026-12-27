/**
 * "Save as PDF" (/print, /print/bundle; src/lib/print-book.ts).
 *   npx tsx scripts/test-print-book.mts                              (the rules and the book HTML)
 *   npx tsx scripts/test-print-book.mts --base http://127.0.0.1:3000  (also the pages of a running next start)
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { booksOfWork, catalog, getVersion } from "../src/lib/catalog";
import { bookHtml, booksFor, disputedNotes, esc, licenseUrl, formatSelection, MAX_ITEMS, parseSelection, PDF_EXCLUDED, pdfBlocked, pdfVersionFor, publicNote, selectionBytes, MAX_BYTES, LARGE_BYTES } from "../src/lib/print-book";
import { printTitle } from "../src/lib/print-title";
import type { BookFile } from "../src/lib/chapter-store";
import type { OfflineIndex } from "../src/lib/landing";

let failed = 0;
function check(name: string, got: unknown, want: unknown = true) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
}
const read = (p: string) => readFileSync(p, "utf8");

/* the address */
check("one book", parseSelection("kjv:jhn"), [{ version: "kjv", books: ["jhn"] }]);
check("a whole work", parseSelection("kjv,charles"), [{ version: "kjv" }, { version: "charles" }]);
check("a run of books", parseSelection("kjv:gen~lev.jhn")?.[0].books, ["gen", "exo", "lev", "jhn"]);
check("round trip", formatSelection(parseSelection("kjv:gen~lev.jhn,charles")!), "kjv:gen~lev.jhn,charles");
check("unknown version", parseSelection("nope"), null);
check("unknown book", parseSelection("kjv:nope"), null);
check("backwards run", parseSelection("kjv:exo~gen"), null);
check("too many items", parseSelection(new Array(MAX_ITEMS + 1).fill("kjv").join(",")), null);
check("a gap filler is not a version of its own", parseSelection("rvr1909-ai-deut"), null);
check("empty", parseSelection(""), null);

/* licences */
for (const id of Object.keys(PDF_EXCLUDED)) check(`${id} is excluded`, !!pdfBlocked(getVersion(id)!));
check("no version with 'no formal licence' can be printed", catalog.versions.filter((v) => /no formal|all rights reserved/i.test(v.license) && !pdfBlocked(v)).map((v) => v.id), []);
check("non-commercial terms are fine", ["davidson", "bahai-hw", "touger"].filter((id) => pdfBlocked(getVersion(id)!)), []);
check("an excluded version is never the button's version", pdfVersionFor("ggs", ["khalsa"])?.id !== "khalsa");
check("the reader's version is used when it may be", pdfVersionFor("bible", ["web"])?.id, "web");
check("our FLAG reminders are not printed", /FLAG/.test(publicNote(getVersion("kjv")!.licenseNote)), false);

/* sizes */
const index = JSON.parse(read("public/offline/index.json")) as OfflineIndex;
const both = parseSelection("kjv,charles")!.map((i) => booksFor(i, index)!);
const bytes = selectionBytes(both, index);
check("KJV + 1 Enoch is large but printable", bytes > LARGE_BYTES && bytes < MAX_BYTES);
check("the whole Talmud in English is past the cap", selectionBytes([booksFor({ version: "davidson" }, index)!], index) > MAX_BYTES);
check("a version lists only the books it has", booksFor({ version: "brenton", books: ["gen", "mat"] }, index)!.books.map((b) => b.id), ["gen"]);
check("bundle title", printTitle(both), `${both[0].version.work === "bible" ? catalog.works.find((w) => w.id === "bible")!.name : ""} + ${both[1].books[0].name}`);

/* the book's HTML */
function load(work: string, version: string, book: string): BookFile {
  const dir = path.join("data", "texts", work, version, book);
  const chapters: BookFile["chapters"] = {};
  for (const f of readdirSync(dir).filter((f) => /^\d+\.json$/.test(f))) {
    const c = JSON.parse(read(path.join(dir, f)));
    chapters[String(c.chapter)] = c;
  }
  return { work, version, book, chapters };
}
const html = (work: string, version: string, book: string) => bookHtml(getVersion(version)!, booksOfWork(work).find((b) => b.id === book)!, load(work, version, book), 0);
const gen = html("bible", "kjv", "gen");
check("every chapter has a heading", (gen.match(/<h3>/g) ?? []).length, 50);
check("verse text and numbers", gen.includes('<p class="pv"><b class="pn">1</b> In the beginning'));
const he = booksOfWork("tanakh")[0].id;
check("Hebrew is right to left", /class="reader-text" lang="he" dir="rtl"/.test(html("tanakh", "mt", he)));
check("Arabic is right to left", /lang="ar" dir="rtl"/.test(html("quran", "tanzil", "quran")));
check("the basmala head is printed", html("quran", "tanzil", "quran").includes('<p class="ph">'));
const made: BookFile = {
  work: "bible",
  version: "kjv",
  book: "jhn",
  chapters: { "1": { verses: [{ v: "1", t: "a <b> & c", to: "2" }, { v: "2", t: "", cont: "1:1" }, { v: "3", t: "three", n: "4" }] } },
};
const m = bookHtml(getVersion("kjv")!, booksOfWork("bible").find((b) => b.id === "jhn")!, made, 0);
check("text is escaped", m.includes(esc("a <b> & c")));
check("a joined verse shows its range", m.includes('<span class="pa">(1–2)</span>'));
check("the verse it took in says so", m.includes("↑ joined with v. 1"));
check("a version's own number shows", m.includes('<span class="pa">(4)</span>'));

const bare: BookFile = { ...made, chapters: { "1": { verses: [{ v: "1", t: "one", to: "3" }] } } };
const b = bookHtml(getVersion("kjv")!, booksOfWork("bible").find((x) => x.id === "jhn")!, bare, 0);
check("verses a range covers with no slot of their own say so", (b.match(/↑ joined with v\. 1/g) ?? []).length, 2);
check("cortes is excluded", !!pdfBlocked(getVersion("cortes")!));
for (const w of catalog.works.filter((w) => w.authenticity === "disputed" && w.authenticityBooks)) {
  const v = catalog.versions.find((v) => v.work === w.id)!;
  const none = disputedNotes(v, booksOfWork(w.id).filter((x) => !w.authenticityBooks!.includes(x.id)));
  check(`${w.id}: no mark without a disputed book`, none.filter((n) => n.includes(w.authenticityNote!)), []);
  const one = booksOfWork(w.id).find((x) => w.authenticityBooks!.includes(x.id))!;
  check(`${w.id}: the disputed book is named`, disputedNotes(v, booksOfWork(w.id)).some((n) => n.startsWith("Authenticity disputed (") && n.includes(one.name)));
}
check("CC licence links", [licenseUrl("CC BY-SA 4.0"), licenseUrl("CC BY 3.0"), licenseUrl("CC0 (public domain dedication)"), licenseUrl("Public Domain") ?? null], [
  "https://creativecommons.org/licenses/by-sa/4.0/",
  "https://creativecommons.org/licenses/by/3.0/",
  "https://creativecommons.org/publicdomain/zero/1.0/",
  null,
]);

/* the entry points and the routes are there */
check("print routes exist", ["src/app/print/page.tsx", "src/app/print/bundle/page.tsx"].every((f) => existsSync(f)));
check("noindex", ["src/app/print/page.tsx", "src/app/print/bundle/page.tsx"].every((f) => /robots: \{ index: false/.test(read(f))));
check("book pages, the More sheet and Read together offer it", ["src/components/landing-page.tsx", "src/components/more-sheet.tsx", "src/components/read-together.tsx"].every((f) => /PDF/.test(read(f))));

/* the running site */
const at = process.argv.indexOf("--base");
if (at > 0) {
  const base = process.argv[at + 1];
  const get = async (u: string) => {
    const r = await fetch(base + u, { redirect: "manual" });
    return { status: r.status, body: await r.text(), location: r.headers.get("location") };
  };
  const one = await get("/print?p=kjv:jhn");
  check("a book's print page", one.status, 200);
  check("its robots tag", /<meta name="robots" content="noindex, nofollow"/.test(one.body));
  check("its credits", one.body.includes("Sources and credits") && one.body.includes(esc(getVersion("kjv")!.attribution!).replace(/&#39;/g, "&#x27;")));
  check("a bundle", (await get("/print?p=kjv,charles")).status, 200);
  for (const id of Object.keys(PDF_EXCLUDED)) check(`${id} is a 404`, (await get(`/print?p=${id}`)).status, 404);
  check("an excluded version inside a bundle is a 404", (await get("/print?p=kjv,khalsa")).status, 404);
  check("unknown is a 404", (await get("/print?p=nope")).status, 404);
  check("no selection is a 404", (await get("/print")).status, 404);
  check("a version without the book goes to one with it", (await get("/print?p=brenton:mat")).status, 307);
  check("past the cap says so", (await get("/print?p=davidson")).body.includes("Too large for one PDF"));
  check("the picker", (await get("/print/bundle")).status, 200);
  check("the book page's button", (await get("/read/bible/jhn")).body.includes("Save this book as PDF"));
  check("the work page's button", (await get("/read/bible")).body.includes("Save the whole"));
}

console.log(failed ? `${failed} FAILED` : "all passed");
process.exit(failed ? 1 : 0);
