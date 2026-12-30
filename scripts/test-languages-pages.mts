/**
 * The languages' own pages (src/lib/language-pages.ts, src/lib/language-scope-server.ts, src/app/languages).
 *   npx tsx scripts/test-languages-pages.mts
 *
 * Fails when:
 *  - a language some version of a site is in has no page on that site, or a page's address isn't lower-case and url-safe;
 *  - a version (gap fillers aside) is on no page or on two, or on the other site's pages;
 *  - a scope line claims a whole Bible, Old or New Testament that isn't whole in the version's files (planted cases
 *    too: a Bible missing one chapter, a New Testament only, portions) or says "whole" for a non-Bible work;
 *  - "Start reading" opens a chapter with no verses in that version, or a book the version doesn't have;
 *  - a title says "Bible" without a Bible on the page, or "scripture" at all;
 *  - the sitemap lacks /languages or a language page (both sites), or lists one twice;
 *  - data/language-scopes.json (what the pages show) isn't what the files say now (scripts/build-language-scopes.mts);
 *  - the pages are noindex, aren't built ahead of time, read files while building, or the cache headers are missing.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { booksOfWork, catalog, sideOfWork } from "../src/lib/catalog";
import { countLine, describeScope, hasBible, languageDescription, languagePages, languageTitle, nativeShown, pageSlugOf, type Coverage } from "../src/lib/language-pages";
import { bookIsWhole, computeVersionScope, coverageOf } from "../src/lib/language-scope-server";
import { bibleSummary, packScope, versionScope } from "../src/lib/language-scopes";
import { buildLanguageScopes, languageScopesJson } from "./build-language-scopes.mjs";
import { LANGUAGES } from "../src/lib/languages";
import { sitemapParts } from "../src/lib/sitemap-parts";
import { SITE } from "../src/lib/seo-shared";
import type { Side } from "../src/lib/site";

let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) passed++;
  else {
    failed++;
    console.error(`FAIL ${name}\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`);
  }
}

const SIDES: Side[] = ["scriptures", "library"];
const shown = catalog.versions.filter((v) => !v.fillsGap);

/* ---- pages: every language, every version once ---- */
for (const side of SIDES) {
  const pages = languagePages(side);
  const mine = shown.filter((v) => sideOfWork(v.work) === side);
  const langs = new Set(mine.map((v) => v.language));
  const slugs = new Set(pages.map((p) => p.slug));
  check(`${side}: every language has a page`, [...langs].filter((l) => !slugs.has(pageSlugOf(l))), []);
  // every code in use is in LANGUAGES (else a page would show the raw code as its name)
  check(`${side}: every language code is in languages.ts`, [...langs].filter((l) => !LANGUAGES.some((x) => x.code === l)), []);
  check(`${side}: slugs unique`, slugs.size, pages.length);
  check(`${side}: slugs lower-case and url-safe`, pages.filter((p) => !/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/.test(p.slug)).map((p) => p.slug), []);
  check(`${side}: lang codes well formed`, pages.filter((p) => !/^[a-z]{2,3}(-[A-Z][a-z]{3})?$/.test(p.lang)).map((p) => p.lang), []);
  const seen = new Map<string, number>();
  for (const p of pages) for (const v of p.versions) seen.set(v.id, (seen.get(v.id) ?? 0) + 1);
  check(`${side}: every version on a page`, mine.filter((v) => !seen.has(v.id)).map((v) => v.id), []);
  check(`${side}: no version twice`, [...seen].filter(([, k]) => k > 1).map(([id]) => id), []);
  check(`${side}: only this site's versions`, pages.flatMap((p) => p.versions.filter((v) => sideOfWork(v.work) !== side).map((v) => v.id)), []);
  check(`${side}: a version is on its own language's page`, pages.flatMap((p) => p.versions.filter((v) => pageSlugOf(v.language) !== p.slug).map((v) => v.id)), []);
  check(`${side}: alphabetical`, pages.map((p) => p.name), [...pages.map((p) => p.name)].sort((a, b) => a.localeCompare(b, "en")));
  // titles: "Bible" only with a Bible; never "scripture"; the native name when it differs
  for (const p of pages) {
    const t = languageTitle(p, side);
    if (/\bBible\b/.test(t) !== hasBible(p)) check(`${side}/${p.slug}: "Bible" in the title iff a Bible`, t, "(title naming a Bible only when one is here)");
    if (/scriptur/i.test(t)) check(`${side}/${p.slug}: no "scripture" in the title`, t, "(no scripture)");
    const native = nativeShown(p);
    if (native && !t.includes(native)) check(`${side}/${p.slug}: native name in the title`, t, native);
    const d = languageDescription(p, side, "Verses Across");
    if (d.length < 50 || d.length > 300) check(`${side}/${p.slug}: description length`, d.length, "50-300");
    if (!countLine(p)) check(`${side}/${p.slug}: a count line`, "", "something");
  }
  console.log(`${side}: ${pages.length} language pages, ${mine.length} versions`);
}
{
  const pages = languagePages("scriptures");
  const ro = pages.find((p) => p.slug === "ro");
  check("ro-Cyrl on /languages/ro", [ro?.codes, ro?.name, ro?.lang], [["ro-Cyrl"], "Romanian", "ro"]);
  check("Romanian title says its script", languageTitle(ro!, "scriptures", bibleSummary(ro!).reach), "Romanian Bible in Cyrillic letters — Română");
  check("Romanian description says its script", /Romanian \(Română\), in Cyrillic letters/.test(languageDescription(ro!, "scriptures", "Verses Across")), true);
  check("no /languages/ro-cyrl", pages.some((p) => p.slug === "ro-cyrl"), false);
  check("Classical Chinese keeps zh; modern Chinese a page each", ["zh", "zh-hans", "zh-hant"].map((s) => pages.find((p) => p.slug === s)?.name), ["Classical Chinese", "Chinese (Simplified)", "Chinese (Traditional)"]);
  check("Vietnamese title", languageTitle(pages.find((p) => p.slug === "vi")!, "scriptures"), "Vietnamese Bible — Tiếng Việt");
  check("Pali title (no Bible)", languageTitle(pages.find((p) => p.slug === "pi")!, "scriptures"), "Pali texts — Pāli");
  const dji = pages.find((p) => p.slug === "dji")!;
  check("Djinang: \"Bible portions\", never just \"Bible\"", languageTitle(dji, "scriptures", bibleSummary(dji).reach), "Djinang Bible portions");
  check("Djinang description says portions", /Bible portions: 2 books of the New Testament/.test(languageDescription(dji, "scriptures", "Verses Across", bibleSummary(dji).best)), true);
  // every page: "Bible portions" exactly when no Bible there is whole
  check(
    "titles: whole vs portions",
    pages.filter(hasBible).filter((p) => /Bible portions/.test(languageTitle(p, "scriptures", bibleSummary(p).reach)) !== !p.versions.some((v) => v.work === "bible" && versionScope(v).whole)).map((p) => p.slug),
    [],
  );
  check("Hausa title (native = English)", languageTitle(pages.find((p) => p.slug === "ha")!, "scriptures"), "Hausa Bible");
}

/* ---- scope: planted cases ---- */
const bible = booksOfWork("bible");
const full = (ids: string[]): Coverage => new Map(ids.map((id) => [id, { full: true }]));
const OT = bible.filter((b) => b.collection.id === "ot").map((b) => b.id);
const NT = bible.filter((b) => b.collection.id === "nt").map((b) => b.id);
{
  const b = { work: "bible" };
  check("planted: 66 whole books → Whole Bible", describeScope(b, full([...OT, ...NT])).whole, "bible");
  const oneShort = full([...OT, ...NT]);
  oneShort.set("mal", { full: false });
  const s1 = describeScope(b, oneShort);
  check("planted: one book in part → not whole", [s1.whole, /Whole Bible/.test(s1.line), s1.partial], ["nt", false, true]);
  check("planted: names the part book", /Malachi/.test(s1.line), true);
  const noRev = full([...OT, ...NT.filter((x) => x !== "rev")]);
  const s2 = describeScope(b, noRev);
  check("planted: a missing book → not whole", [s2.whole, /Whole Bible/.test(s2.line), /^26 books of the New Testament/.test(s2.line)], ["ot", false, true]);
  check("planted: NT only", describeScope(b, full(NT)), { line: "New Testament", whole: "nt", partial: true });
  const unknown: Coverage = new Map([...OT, ...NT].map((id) => [id, { full: null }]));
  check("planted: completeness unknown → not whole", describeScope(b, unknown).whole, null);
  check("planted: portions", describeScope(b, new Map([["luk", { full: false }], ["1jn", { full: true }]])).line, "2 books of the New Testament: Luke (in part), 1 John");
  check("planted: no files → nothing claimed", describeScope(b, null), { line: "", whole: null, partial: false });
  check("planted: non-Bible never 'whole'", describeScope({ work: "mishnah" }, full(booksOfWork("mishnah").map((x) => x.id))).whole, null);
}

/* ---- a book is whole by its verses, not only its chapters ---- */
{
  const kjv = JSON.parse(readFileSync("data/texts/bible/kjv/index.json", "utf8")).verseCounts as Record<string, number[]>;
  check("planted: Obadiah with 5 of 21 verses → in part", bookIsWhole("bible", "oba", 1, [5]), false);
  check("planted: Philemon with 20 of 25 → in part", bookIsWhole("bible", "phm", 1, [20]), false);
  check("planted: Jude whole", bookIsWhole("bible", "jud", 1, kjv.jud), true);
  check("planted: 3 John, 15 shown with 14 → whole", bookIsWhole("bible", "3jn", 1, [13]), true);
  check("planted: Mark without 7:16, 9:44, 9:46, 11:26, 15:28 and 16:9-20 → whole", bookIsWhole("bible", "mrk", 16, kjv.mrk.map((x, i) => x - ([0, 0, 0, 0, 0, 0, 1, 0, 2, 0, 1, 0, 0, 0, 1, 12][i] ?? 0))), true);
  check("planted: Mark missing a chapter's worth of verses → in part", bookIsWhole("bible", "mrk", 16, kjv.mrk.map((x, i) => (i === 3 ? 10 : x))), false);
  check("planted: a missing chapter → in part", bookIsWhole("bible", "jhn", 21, kjv.jhn.slice(0, 20)), false);
  // a version with no text folder fails, not quietly says nothing
  let threw = false;
  try {
    computeVersionScope({ work: "bible", id: "no-such-version" });
  } catch {
    threw = true;
  }
  check("missing text folder fails the scopes script", threw, true);
  let threw2 = false;
  try {
    versionScope({ work: "bible", id: "no-such-version" });
  } catch {
    threw2 = true;
  }
  check("a version missing from the scopes file fails the build", threw2, true);
}

/* ---- data/language-scopes.json is current ---- */
{
  const t0 = Date.now();
  const fresh = buildLanguageScopes();
  const ms = Date.now() - t0;
  const file = readFileSync("data/language-scopes.json", "utf8").replace(/\r\n/g, "\n");
  const stored = JSON.parse(file) as Record<string, unknown>;
  check("scopes file: same versions", { missing: Object.keys(fresh).filter((k) => !(k in stored)), extra: Object.keys(stored).filter((k) => !(k in fresh)) }, { missing: [], extra: [] });
  check("scopes file: same scopes (else run npx tsx scripts/build-language-scopes.mts)", Object.keys(fresh).filter((k) => JSON.stringify(fresh[k]) !== JSON.stringify(stored[k])).slice(0, 10), []);
  check("scopes file: written by the script", file === languageScopesJson(fresh), true);
  check("pack round-trips", JSON.stringify(packScope(versionScope({ work: "bible", id: "dji-wbt" }))), JSON.stringify(stored["dji-wbt"]));
  console.log(`scopes worked out from the files in ${ms} ms`);
}

/* ---- scope: every real version ---- */
{
  const bad: string[] = [];
  const startBad: string[] = [];
  let whole = 0;
  for (const v of shown.filter((x) => sideOfWork(x.work) === "scriptures")) {
    const s = versionScope(v);
    const has = coverageOf(v);
    if (!has) bad.push(`${v.id}: files not found`);
    const fullOf = (ids: string[]) => !!has && ids.every((id) => has.get(id)?.full === true);
    if (/Whole Bible/.test(s.line) || s.whole === "bible") {
      whole++;
      if (!(v.work === "bible" && fullOf([...OT, ...NT]))) bad.push(`${v.id}: says whole Bible`);
    }
    if (s.whole === "nt" && !fullOf(NT)) bad.push(`${v.id}: says New Testament`);
    if (s.whole === "ot" && !fullOf(OT)) bad.push(`${v.id}: says Old Testament`);
    if (v.work !== "bible" && (s.whole || /whole/i.test(s.line))) bad.push(`${v.id}: "whole" for a non-Bible`);
    if (/^(Old|New) Testament(;|$)/.test(s.line) && !s.whole) bad.push(`${v.id}: bare testament without whole`);
    if (s.partial && /Whole Bible/.test(s.line)) bad.push(`${v.id}: partial but Whole`);
    // the start chapter has verses (and the book is one the version has)
    if (!s.start) startBad.push(`${v.id}: no start`);
    else {
      if (has && has.size && !has.has(s.start.book)) startBad.push(`${v.id}: start book ${s.start.book} not in the version`);
      const f = join(process.cwd(), "data", "texts", v.work, v.id, s.start.book, `${s.start.chapter}.json`);
      if (existsSync(f) && /"verses"\s*:\s*\[\s*\]/.test(readFileSync(f, "utf8").slice(0, 4000))) startBad.push(`${v.id}: start ${s.start.book} ${s.start.chapter} is empty`);
    }
  }
  check("no scope line overclaims", bad, []);
  check("every start chapter has verses", startBad, []);
  check("some whole Bibles found (the check can pass)", whole > 50, true);
  // known partials, from their catalog notes
  const line = (id: string) => versionScope(catalog.versions.find((v) => v.id === id)!);
  check("Djinang: portions, Genesis and Luke in part", line("dji-wbt").line, "2 books of the New Testament: Luke (in part), 1 John; 1 book of the Old Testament: Genesis (in part)");
  check("Djinang starts at Genesis 1", line("dji-wbt").start, { book: "gen", chapter: 1 });
  check("Yindjibarndi starts at Luke 15", line("yij-wbt").start, { book: "luk", chapter: 15 });
  check("Tyndale: New Testament", [line("tyndale").line, line("tyndale").start?.book], ["New Testament", "mat"]);
  check("KJV: whole, from Genesis 1", [line("kjv").whole, line("kjv").start], ["bible", { book: "gen", chapter: 1 }]);
}

/* ---- sitemap ---- */
for (const side of SIDES) {
  const parts = sitemapParts(side);
  const part = parts.find((p) => p.id === "languages");
  const urls = part?.entries.map((e) => e.url) ?? [];
  const want = [`${SITE}/languages`, ...languagePages(side).map((p) => `${SITE}/languages/${p.slug}`)];
  check(`${side}: sitemap part "languages" lists them all`, urls, want);
  const all = parts.flatMap((p) => p.entries.map((e) => e.url)).filter((u) => u.includes("/languages"));
  check(`${side}: language addresses only in that part`, all.length, want.length);
}

/* ---- the pages' files ---- */
{
  const index = readFileSync("src/app/languages/page.tsx", "utf8");
  const page = readFileSync("src/app/languages/[code]/page.tsx", "utf8");
  check("not noindex", /index: false/.test(index + page), false);
  check("not force-dynamic", /force-dynamic/.test(index + page), false);
  check("built ahead of time", /generateStaticParams/.test(page) && /dynamicParams = false/.test(page), true);
  check("native names carry lang and dir", /lang=\{p\.lang\} dir=\{p\.dir\}/.test(index) && /lang=\{p\.lang\} dir=\{p\.dir\}/.test(page), true);
  check("reuse link only when offered", /reuse=\{reuse\.ok\}/.test(page) && /\{reuse && \(/.test(page), true);
  const cfg = readFileSync("next.config.ts", "utf8");
  check("cache headers", /source: "\/languages"/.test(cfg) && /source: "\/languages\/:code"/.test(cfg), true);
  // no file reads while next build renders them (that ran the Workers build out of time, Dec 30)
  check("pages read no files", /language-scope-server|node:fs|from "fs"|readFile|data\/texts/.test(index + page + readFileSync("src/lib/language-scopes.ts", "utf8").replace(/^\s*(\/\*\*|\*).*$/gm, "")), false);
  // Safari 15.6
  const css = index + page;
  check("Safari 15.6: no :has, color-mix, .at(, structuredClone, lookbehind, /NN colours", [/:has\(/, /color-mix/, /\.at\(/, /structuredClone/, /\(\?<[=!]/, /(bg|text|border)-[a-z-]+\/\d{2}\b/].filter((r) => r.test(css)).map(String), []);
  // linked from the footer, About, the reuse and works' pages
  check("linked from Home's footer", /href="\/languages"/.test(readFileSync("src/components/home-page.tsx", "utf8")), true);
  check("linked from About", /href="\/languages"/.test(readFileSync("src/app/about/page.tsx", "utf8")), true);
  check("linked from a version's reuse page", /languagePathOf\(v\)/.test(readFileSync("src/app/reuse/[version]/page.tsx", "utf8")), true);
  check("linked from a work's page", /languagePathOf\(v\)/.test(readFileSync("src/components/landing-page.tsx", "utf8")), true);
}

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
