/**
 * "Authenticity disputed" (src/lib/authenticity.ts, data/catalog.json `authenticity` + `authenticityNote`):
 * - which texts carry it: exactly the reviewed list, and never a living faith's scripture (the rule: provenance as a
 *   document in doubt, not traditional-authorship debates);
 * - the notes: one or two plain sentences, at most 300 characters;
 * - which notes a work in some versions gets (the work's, then a shown version's; never another work's version);
 * - Ask AI: the helper's rule, the [Page] line, get_passage and catalog_lookup carry the label and its reason;
 * - the label: a <details>/<summary> with no script (old Safari), and the reader header, the work and book pages,
 *   the library menu and the All scriptures page use it.
 *
 *   npx tsx scripts/test-authenticity.mts
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { catalog } from "../src/lib/catalog";
import { AUTHENTICITY_LABEL, authenticityLineForAI, authenticityNotes, disputedVersionsOf, fallbackAuthenticityLines, versionAuthenticity, workAuthenticity, workPageAuthenticity } from "../src/lib/authenticity";
import { HELPER_SYSTEM, pageContextText } from "../src/lib/helper/prompt";
import { catalogLookup, getPassage } from "../src/lib/helper/server-tools";
import { AuthenticityLabel } from "../src/components/authenticity-label";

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

// --- which texts carry it (the reviewed list; a new one is a deliberate change to this list)
const works = catalog.works.filter((w) => w.authenticity).map((w) => w.id);
const versions = catalog.versions.filter((v) => v.authenticity).map((v) => v.id);
ok(JSON.stringify(works) === JSON.stringify(["apostolic-fathers", "yezidi-books"]), `labelled works are the reviewed list (got ${works.join(", ")})`);
ok(JSON.stringify(versions) === JSON.stringify(["ancl-longer"]), `labelled versions are the reviewed list (got ${versions.join(", ")})`);
// a living faith's scripture is never labelled for traditional-authorship debates, nor its versions
const NEVER = ["bible", "tanakh", "quran", "gita", "ggs", "aqdas", "hidden-words", "book-of-mormon", "doctrine-and-covenants", "pearl-of-great-price", "science-and-health", "heaven-and-hell", "holy-piby", "enoch", "thomas", "jubilees", "golden-verses", "sepher-yetzirah"];
for (const w of NEVER) {
  ok(catalog.works.some((x) => x.id === w), `${w} is in the catalog (the never-list names real works)`);
  ok(!workAuthenticity(w) && disputedVersionsOf(w).length === 0, `${w} is not labelled`);
}

// --- the notes
for (const x of [...catalog.works, ...catalog.versions])
  if (x.authenticityNote) {
    const n = x.authenticityNote;
    ok(n.length <= 300, `${x.id}: note under 300 characters (${n.length})`);
    ok(!/[\u2013\u2014!]/.test(n), `${x.id}: note has no dashes or exclamation marks`);
    ok(!/\b(fake|fraud|hoax|bogus|forged by)\b/i.test(n), `${x.id}: note is calm (no alarm words)`);
  }

// --- which notes a work in some versions gets
ok(authenticityNotes("yezidi-books", ["joseph"]).length === 1, "the Yezidi books get their work's note");
// only al-Jilwah and Mashaf Res: the poem of Sheikh Adi and the prayer printed with them are ordinary hymn texts
ok(JSON.stringify(catalog.works.find((w) => w.id === "yezidi-books")?.authenticityBooks) === JSON.stringify(["al-jilwah", "mashaf-res"]), "the Yezidi label covers al-Jilwah and Mashaf Res only");
ok(authenticityNotes("yezidi-books", ["joseph"], "al-jilwah").length === 1 && authenticityNotes("yezidi-books", ["joseph"], "mashaf-res").length === 1, "al-Jilwah and Mashaf Res carry it");
ok(authenticityNotes("yezidi-books", ["joseph"], "yezidi-hymns").length === 0, "the Yezidi hymns don't");
ok(!!workAuthenticity("yezidi-books") && !workAuthenticity("yezidi-books", "yezidi-hymns"), "the work's own page has it, the hymns' book page doesn't");
ok(authenticityNotes("apostolic-fathers", ["ancl-longer"], "ignatius-romans").length === 1, "a version's note holds on any of its books");
ok(authenticityNotes("yezidi-books").length === 1, "…with or without versions");
ok(authenticityNotes("apostolic-fathers", ["ancl"], "ignatius-romans").length === 0, "Ignatius's shorter letters (ancl) get no label");
const longer = authenticityNotes("apostolic-fathers", ["ancl", "ancl-longer"], "ignatius-romans");
ok(longer.length === 1 && longer[0].version === "ancl-longer" && longer[0].versionAbbr === versionAuthenticity("ancl-longer")?.versionAbbr, "the longer form gets its own note, named");
ok(authenticityNotes("bible", ["ancl-longer"]).length === 0, "a version's note never shows on another work");
ok(authenticityNotes("bible", ["kjv", "web"]).length === 0, "the Bible gets none");
ok(authenticityNotes("apostolic-fathers", ["ancl-longer", "ancl-longer"], "ignatius-romans").length === 1, "a version once");

// the Martyrdom of Ignatius only: its book page and lists carry it, not the letters and not the whole collection's page
ok(!!workAuthenticity("apostolic-fathers", "martyrdom-ignatius"), "the Martyrdom of Ignatius carries it");
ok(["ignatius-romans", "1-clement", "martyrdom-polycarp"].every((b) => !workAuthenticity("apostolic-fathers", b)), "…and no other book of the Apostolic Fathers");
ok(!workPageAuthenticity("apostolic-fathers", 18) && !!workPageAuthenticity("yezidi-books", 3), "a work's page shows it only when it covers at least half the books");

// --- Ask AI
ok(HELPER_SYSTEM.includes(`"${AUTHENTICITY_LABEL}"`) && /say so briefly/.test(HELPER_SYSTEM), "the helper's system prompt has the rule");
ok(/never apply it to texts that aren't marked/.test(HELPER_SYSTEM), "…and not to unmarked texts");
ok(!pageContextText({ work: "yezidi-books", book: "yezidi-hymns", chapter: 1, reference: "Yezidi Hymns 1", versions: [{ id: "joseph", abbr: "Joseph", language: "en" }] }).includes(AUTHENTICITY_LABEL), "the [Page] line leaves the hymns unmarked");
const yz = pageContextText({ work: "yezidi-books", workName: "The Yezidi Sacred Books", book: "al-jilwah", chapter: 1, reference: "Al-Jilwah 1", versions: [{ id: "joseph", abbr: "Joseph", language: "en" }] });
ok(yz.includes(AUTHENTICITY_LABEL) && yz.includes("late 19th century"), "the [Page] line carries the label and its reason");
const gen = pageContextText({ work: "bible", book: "gen", chapter: 1, reference: "Genesis 1", versions: [{ id: "kjv", abbr: "KJV", language: "en" }] });
ok(!gen.includes(AUTHENTICITY_LABEL), "…and not for Genesis");
const ign = pageContextText({ work: "apostolic-fathers", book: "ignatius-ephesians", chapter: 1, reference: "Ignatius, Ephesians 1", versions: [{ id: "ancl", abbr: "R-D", language: "en" }, { id: "ancl-longer", abbr: "L", language: "en" }] });
ok(ign.includes(AUTHENTICITY_LABEL) && ign.includes("4th century"), "the [Page] line names a disputed version on screen");
ok(authenticityLineForAI("bible", ["kjv"]) === "", "no line for the Bible");
const look = catalogLookup({ query: "yezidi" });
ok(look.text.includes(AUTHENTICITY_LABEL), "catalog_lookup marks the Yezidi books");
ok(!catalogLookup({ query: "quran" }).text.includes(AUTHENTICITY_LABEL), "…and not the Quran");
ok(catalogLookup({ query: "ancl-longer" }).text.includes(AUTHENTICITY_LABEL), "catalog_lookup marks the longer Ignatius");
const fakeBook = { chapters: { "1": { verses: [{ v: "1", t: "Test verse." }] } } };
const passage = await getPassage({ work: "yezidi-books", book: "al-jilwah", chapter: 1 } as Parameters<typeof getPassage>[0], { readAsset: async () => fakeBook });
ok(!passage.isError && passage.text.includes(AUTHENTICITY_LABEL) && passage.text.includes("Test verse."), `get_passage adds the label to the passage (${passage.text.slice(0, 80)})`);
const hymns = await getPassage({ work: "yezidi-books", book: "yezidi-hymns", chapter: 1 } as Parameters<typeof getPassage>[0], { readAsset: async () => fakeBook });
ok(!hymns.isError && !hymns.text.includes(AUTHENTICITY_LABEL), "get_passage leaves the Yezidi hymns unmarked");
const kjv = await getPassage({ work: "bible", book: "gen", chapter: 1, versions: ["kjv"] } as Parameters<typeof getPassage>[0], { readAsset: async () => fakeBook });
ok(!kjv.text.includes(AUTHENTICITY_LABEL), "…and not to Genesis");
// the fallbacks: built from the request's page context (ids), since its `context.work` is the display name
const fb = fallbackAuthenticityLines({ work: "yezidi-books", book: "al-jilwah", versions: [{ id: "joseph" }] });
ok(fb.length === 1 && fb[0].includes(AUTHENTICITY_LABEL) && fb[0].includes("late 19th century") && /say so briefly/.test(fb[0]), "the fallbacks get the label, the reason and the instruction");
ok(fallbackAuthenticityLines({ work: "yezidi-books", book: "yezidi-hymns", versions: [{ id: "joseph" }] }).length === 0, "…not for the hymns");
ok(fallbackAuthenticityLines({ work: "apostolic-fathers", book: "ignatius-romans", versions: [{ id: "ancl" }, { id: "ancl-longer" }] }).length === 1, "…and for a disputed version on screen");
ok(fallbackAuthenticityLines({ work: "bible", book: "gen", versions: [{ id: "kjv" }] }).length === 0 && fallbackAuthenticityLines(null).length === 0, "…nothing for Genesis or no page");
// a display name (what `context.work` carries) is not a work id: the old bug would give nothing here
ok(fallbackAuthenticityLines({ work: "The Yezidi Sacred Books (al-Jilwah and Mashaf Res)" }).length === 0, "a display name is not taken for a work id");
ok(/fallbackAuthenticityLines\(page\)/.test(read("src/app/api/ask/route.ts")) && /fallbackSystem\(b\.context, deep, "", b\.page\)/.test(read("src/app/api/ask/route.ts")), "route.ts passes the page context to the fallbacks' prompt");

// --- the label
const html = renderToStaticMarkup(createElement(AuthenticityLabel, { notes: [workAuthenticity("yezidi-books")!] }));
ok(/^<details[^>]*data-authenticity/.test(html) && html.includes("<summary") && html.includes(AUTHENTICITY_LABEL), "a <details> with the label as its summary");
ok(!/<details[^>]* open/.test(html), "closed until tapped");
ok(html.includes("late 19th century"), "the note inside");
ok(renderToStaticMarkup(createElement(AuthenticityLabel, { notes: [] })) === "", "nothing when there's no note");
const advOnly = renderToStaticMarkup(createElement(AuthenticityLabel, { notes: [], advOnly: [versionAuthenticity("ancl-longer")!] }));
ok(/^<details[^>]*class="[^"]*adv-only/.test(advOnly), "a second column's note alone: the whole label is Advanced only");
const src = read("src/components/authenticity-label.tsx") + read("src/lib/authenticity.ts");
ok(!/use client|useState|useEffect/.test(src), "the label needs no script");
ok(!/\(\?<[=!]|structuredClone|\.toSorted\(|\.findLast\(|Object\.hasOwn|\.at\(-|:has\(/.test(src), "no newer web APIs (Safari 15.6)");
// where it shows
ok(/<AuthenticityLabel[\s\S]{0,200}authenticityNotes\(bookRef\.work/.test(read("src/components/reader.tsx")), "the reader's chapter header shows it");
const landing = read("src/components/landing-page.tsx");
ok(/workAuthenticity\(l\.work, l\.book\.id\) : workPageAuthenticity\(l\.work, l\.books\.length\)/.test(landing) && /<AuthenticityLabel key=\{n\.work\}/.test(landing) && /<VersionAuthenticity id=\{v\.id\} \/>/.test(landing), "the work and book pages show it (work, and each disputed version)");
ok(/workAuthenticity\(item\.work, item\.id\)/.test(read("src/components/sidebar.tsx")), "the library menu marks the book");
ok(/workAuthenticity\(b\.work, b\.book\)/.test(read("src/components/directory-page.tsx")), "the All scriptures page marks the book");

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
