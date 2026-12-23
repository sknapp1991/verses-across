/**
 * Checks for Hard days (/hard-days; docs/psychology-for-people-and-ai.md, rec. 9). Run: npx tsx scripts/test-hard-days.mts
 *
 *  - every reading resolves to a real chapter, and every verse it names is in the text the page shows (the version it
 *    prefers, else the site's defaults: the same resolver as the page, src/lib/passage-lines.ts)
 *  - every quoted phrase in an entry's line is in the shown text of each of its readings
 *  - care: no harsh words (a death wish, a cut throat, poison...) in the shown text or within 3 verses of it
 *  - the reader's chosen scriptures: nothing outside them shows (add-ons and the Bible canon too), Psalm 23 comes in
 *    their own edition, "Show all traditions" shows every entry, and a part with nothing of theirs says so
 *  - calm: not a study path (no map, Today, marks or badges), nothing stored, /help at the start and the end
 *  - old Safari: no lookbehind, Array.at, structuredClone or :has() in the new files
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { HARD_DAYS, PATH_ORDER, resolvedCalmPath, STUDY_PATHS, type ResolvedCalmReading } from "../src/lib/study-paths";
import { hiddenTotal, pickReading, sectionFromHash, sectionView } from "../src/lib/hard-days";
import { allowedBooks } from "../src/lib/helper/scope";
import { PRESETS } from "../src/lib/my-scriptures";
import { passageLines, passageVersions, type PassageChapters } from "../src/lib/passage-lines";
import { catalog } from "../src/lib/catalog";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  if (JSON.stringify(got) === JSON.stringify(want)) passed++;
  else {
    failed++;
    console.error(`FAIL ${name}\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`);
  }
}
const ok = (name: string, cond: boolean) => check(name, cond, true);

const path = resolvedCalmPath(HARD_DAYS);
const rawEntries = HARD_DAYS.sections.flatMap((s) => s.entries);
const entries = path.sections.flatMap((s) => s.entries);

/* ---- every reading resolves, and its verses are in the text the page shows ---- */
check("the six parts, in order", path.sections.map((s) => s.id), ["grief", "fear", "loneliness", "anger", "guilt", "exhaustion"]);
check("no entry or reading lost in resolving", [entries.length, entries.flatMap((e) => e.readings).length], [rawEntries.length, rawEntries.flatMap((e) => e.readings).length]);

const books = new Map<string, { chapters: PassageChapters } | null>();
function bookFile(work: string, ver: string, book: string) {
  const k = `${work}/${ver}/${book}`;
  if (!books.has(k)) {
    const f = join(ROOT, "public", "texts", work, ver, `${book}.json`);
    const src = join(ROOT, "data", "texts", work, ver, book);
    books.set(
      k,
      existsSync(f)
        ? JSON.parse(readFileSync(f, "utf8"))
        : existsSync(src)
          ? { chapters: Object.fromEntries(readdirSync(src).filter((c) => /^\d+\.json$/.test(c)).map((c) => [c.replace(".json", ""), JSON.parse(readFileSync(join(src, c), "utf8"))])) }
          : null,
    );
  }
  return books.get(k)!;
}
/** The text the page shows for a reading (no saved versions): its version and lines, or null. */
function shown(r: ResolvedCalmReading) {
  const { work, book, chapter, verse, endVerse } = r.parts;
  for (const ver of passageVersions(work, r.version ? [r.version] : [])) {
    const f = bookFile(work, ver, book);
    if (!f) continue;
    const lines = passageLines(f.chapters, chapter, verse, endVerse);
    if (lines.length) return { ver, chapters: f.chapters, lines };
  }
  return null;
}
const norm = (s: string) => s.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ");
for (const e of entries)
  for (const r of e.readings) {
    const s = shown(r);
    ok(`${r.id}: the page has text for it`, !!s);
    if (!s) continue;
    if (r.version) check(`${r.id}: shown in its preferred version`, s.ver, r.version);
    // every verse named is there (a range: each number in it)
    if (r.parts.verse) {
      const a = parseInt(r.parts.verse, 10);
      const b = r.parts.endVerse ? parseInt(r.parts.endVerse, 10) : a;
      const have = new Set<number>();
      for (const x of s.chapters[String(r.parts.chapter)]?.verses ?? []) {
        if (!x.t || x.cont) continue;
        const v0 = parseInt(x.v, 10);
        const v1 = x.to ? parseInt(x.to, 10) : v0;
        for (let k = v0; k <= v1 && k - v0 < 200; k++) have.add(k);
      }
      const missing: number[] = [];
      for (let n = a; n <= b; n++) if (!have.has(n)) missing.push(n);
      check(`${r.id}: verses ${a}-${b} all in ${s.ver}`, missing, []);
    }
    // every quoted phrase of the line is in this reading's text
    const text = norm(s.lines.map((l) => l.t).join(" "));
    for (const m of e.line.match(/"[^"]+"/g) ?? []) {
      const q = norm(m.slice(1, -1).replace(/[.,;:!?]+$/, ""));
      ok(`${r.id}: the quote ${m} is in ${s.ver}`, text.includes(q));
    }
  }

/* ---- care: nothing harsh in what's shown or within 3 verses of it (where the reader link lands) ---- */
// (a death wish, a cut throat, poison, a rebuke to the grieving; scripture's ordinary war imagery, "sheep for the slaughter" in Romans 8:36, is not on the list)
const HARSH = /take away my life|that he might die|throat|worms shall eat|poison|suicide|self-harm|get a hold of yourself|kill (my|him|her)self/i;
for (const e of entries)
  for (const r of e.readings) {
    const s = shown(r);
    if (!s) continue;
    const from = r.parts.verse ? parseInt(r.parts.verse, 10) - 3 : 1;
    const to = r.parts.verse ? parseInt(r.parts.endVerse ?? r.parts.verse, 10) + 3 : 1e9;
    const near = (s.chapters[String(r.parts.chapter)]?.verses ?? []).filter((x) => parseInt(x.v, 10) >= from && parseInt(x.v, 10) <= to).map((x) => x.t ?? "");
    const hit = near.find((t) => HARSH.test(t));
    check(`${r.id}: nothing harsh within 3 verses`, hit ?? null, null);
  }
// planted: the old Elijah anchor would fail this check
ok("planted: 1 Kings 19:4 is caught", HARSH.test("he requested for himself that he might die; and said: 'It is enough; now, O LORD, take away my life'"));

/* ---- the lines: one short neutral line each ---- */
for (const e of entries) {
  ok(`a line is one short line: ${e.line.slice(0, 40)}`, e.line.length <= 160 && !/\n/.test(e.line));
  ok(`no outside links: ${e.line.slice(0, 40)}`, !/https?:|www\./.test(e.line));
}
// across the traditions, in every part more than one
const tradsOf = (s: (typeof path.sections)[number]) => new Set(s.entries.map((e) => e.readings[0].tradition));
for (const s of path.sections) ok(`${s.id}: at least three traditions`, tradsOf(s).size >= 3);
ok("the path reads from at least seven traditions", new Set(entries.map((e) => e.readings[0].tradition)).size >= 7);

/* ---- the tradition filter (My scriptures, add-ons, canon) ---- */
const scopeOf = (id: string) => {
  const p = PRESETS.find((x) => x.id === id)!.scope;
  return { trads: p.trads, off: p.off, canon: p.canon };
};
const religionsOf = (work: string, book: string) =>
  catalog.religions.filter((r) => r.collections.some((c) => c.items.some((i) => i.work === work && i.id === book))).map((r) => r.id);
/** Every reading shown under a choice is inside it (for showAll false). */
function allInside(allowed: Set<string> | null) {
  return path.sections.every((s) => sectionView(s.entries, allowed, false).shown.every(({ reading }) => !allowed || allowed.has(reading.book)));
}

// no choice: everything, in the first edition (the Tanakh for the Hebrew Bible), nothing hidden
const all = allowedBooks({ trads: [], off: [] });
check("no choice: allowedBooks is everything", all, null);
check("no choice: nothing hidden", hiddenTotal(path.sections, all), 0);
check("no choice: Psalm 23 from the Tanakh", sectionView(path.sections[0].entries, all, false).shown[0].reading.book, "tanakh/psa");

// the Protestant Bible: only Bible books, Psalm 23 in the Bible, the rest hidden until "Show all traditions"
const prot = allowedBooks(scopeOf("protestant"))!;
ok("Protestant: every passage shown is inside the choice", allInside(prot));
check("Protestant: Psalm 23 from the Bible", sectionView(path.sections[0].entries, prot, false).shown[0].reading.book, "bible/psa");
check(
  "Protestant: only Christianity shows",
  [...new Set(path.sections.flatMap((s) => sectionView(s.entries, prot, false).shown.map(({ reading }) => religionsOf(reading.parts.work, reading.parts.book).includes("christianity"))))],
  [true],
);
ok("Protestant: something is hidden, so the page offers to show it", hiddenTotal(path.sections, prot) > 0);
ok("Protestant: every part still has passages", path.sections.every((s) => sectionView(s.entries, prot, false).shown.length > 0));
check(
  "Protestant + Show all: every entry, Psalm 23 still in the Bible",
  [path.sections.reduce((n, s) => n + sectionView(s.entries, prot, true).shown.length, 0), sectionView(path.sections[0].entries, prot, true).shown[0].reading.book],
  [entries.length, "bible/psa"],
);

// the Tanakh: the Hebrew Bible passages in the Tanakh, no New Testament
const tanakh = allowedBooks(scopeOf("tanakh"))!;
ok("Tanakh: every passage shown is inside the choice", allInside(tanakh));
check("Tanakh: works shown", [...new Set(path.sections.flatMap((s) => sectionView(s.entries, tanakh, false).shown.map(({ reading }) => reading.parts.work)))], ["tanakh"]);

// the Qur'an: Rumi (Sufi writings, the "Hadith, commentary & more" add-on) is set aside; with the add-on on, he shows
const quranOnly = allowedBooks(scopeOf("quran"))!;
const lonely = path.sections.find((s) => s.id === "loneliness")!;
const works = (allowed: Set<string> | null) => sectionView(lonely.entries, allowed, false).shown.map(({ reading }) => reading.parts.work);
ok("Qur'an only: every passage shown is inside the choice", allInside(quranOnly));
check("Qur'an only: loneliness shows the Qur'an, not the Masnavi", works(quranOnly), ["quran"]);
check("Islam with its add-ons: the Masnavi too", works(allowedBooks({ trads: ["islam"], off: [] })), ["quran", "masnavi"]);

// Sikhism in every part; a tradition with nothing in a part (Bahá'í, grief): the page says so, Show all fills it
const sikh = allowedBooks({ trads: ["sikhism"], off: [] })!;
check("Sikhism: grief shows Sohila", sectionView(path.sections[0].entries, sikh, false).shown.map(({ reading }) => reading.parts.work), ["ggs"]);
ok("Sikhism: every part has a passage", path.sections.every((s) => sectionView(s.entries, sikh, false).shown.length > 0));
const bahai = allowedBooks({ trads: ["bahai"], off: [] })!;
check("Bahá'í: grief has nothing of theirs (the page says so)", sectionView(path.sections[0].entries, bahai, false).shown.length, 0);
check("Bahá'í + Show all: grief shows every entry", sectionView(path.sections[0].entries, bahai, true).shown.length, path.sections[0].entries.length);
const hindu = allowedBooks({ trads: ["hinduism"], off: [] })!;
ok("Hinduism: more than the Gita", new Set(path.sections.flatMap((s) => sectionView(s.entries, hindu, false).shown.map(({ reading }) => reading.parts.work))).size >= 3);

// two traditions: Christianity and Judaism both chosen, the Hebrew Bible comes from the Tanakh (the first listed)
const both = allowedBooks({ trads: ["christianity", "judaism"], off: [] })!;
check("Christianity and Judaism: Psalm 23 from the Tanakh", sectionView(path.sections[0].entries, both, false).shown[0].reading.book, "tanakh/psa");

// planted: a reading outside every choice is never shown under one, and an entry with none left is hidden
const planted = [{ readings: [{ book: "nowhere/none" }] }];
check("planted: hidden under a choice", sectionView(planted, prot, false), { shown: [], hidden: 1 });
check("planted: pickReading finds nothing", pickReading(planted[0].readings, prot), null);
check("planted: shown with no choice", sectionView(planted, null, false).shown.length, 1);

// the hash names a part ("#grief"), anything else opens none
check("hash: #fear", sectionFromHash("#fear", path.sections.map((s) => s.id)), "fear");
check("hash: unknown", sectionFromHash("#streak", path.sections.map((s) => s.id)), null);

/* ---- calm: not a study path, nothing stored, /help at both ends ---- */
const read = (f: string) => readFileSync(join(ROOT, f), "utf8");
ok("not a study path (map, Today, trail, badges)", !STUDY_PATHS.some((p) => (p.id as string) === "hard-days") && !PATH_ORDER.includes("hard-days"));
const page = read("src/components/hard-days.tsx");
const imports = page.split("\n").filter((l) => /^import\b/.test(l)).join("\n");
ok("the page imports no progress, streaks, badges or storage", !/study-path-progress|activity|achievements|lab-badges|goals|streak|finds|storage|localStorage/.test(imports + page.replace(/^\s*(\*|\/\/).*$/gm, "")));
check("/help linked twice (the start and the end)", (page.match(/href="\/help"/g) ?? []).length, 2);
ok("no reflection questions or notes in the data", rawEntries.every((e) => Object.keys(e).every((k) => k === "readings" || k === "line")));
ok("Guided's Paths tab links it", read("src/components/guided-reading.tsx").includes('href="/hard-days"'));

/* ---- old Safari 15.6 ---- */
for (const f of ["src/components/hard-days.tsx", "src/lib/hard-days.ts", "src/app/hard-days/page.tsx"]) {
  const src = read(f);
  ok(`${f}: no lookbehind`, !/\(\?<[=!]/.test(src));
  ok(`${f}: no Array.at, structuredClone or :has()`, !/\.at\(|structuredClone|:has\(/.test(src));
}

console.log(`test-hard-days: ${entries.length} passages in ${path.sections.length} parts; ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
