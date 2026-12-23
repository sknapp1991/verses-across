// Checks every study path file (data/study-paths/<id>.json; plan item 3, hub 1f114941; how to write one:
// docs/study-paths-authoring.md). Exits 1 on any problem. Run: npx tsx scripts/check-study-paths.mts
//
// - index.json, the files and the imports in src/lib/study-paths.ts agree (each path listed once, each file listed)
// - each file: only known fields, the id is its file name, a title and blurb; 4 weeks of 5 days unless `length` says
// - each week: a title and a group question; each day: a title (none twice in a path), a note, a question, readings
// - every reading resolves (the catalog has the work, book and chapter) and its verses are in the text the day shows,
//   read with the same resolver the day uses (src/lib/passage-lines.ts) from public/texts (or data/texts before a pack)
// - an article is a known, published one; no outside links anywhere (roadmap OL)
// - the plants (flora.json): names, a 2-4 sentence lesson, 1-3 references that resolve like readings, a "why" per path
//   or "*"; a path's "flora" lists 3 to 6 known plants
// - the calm paths (CALM_PATH_FILES: Hard days): not on the map; parts with an id and a title, entries with one short
//   line and readings checked like a path's (a reading's "version", when given, must have the verses itself)
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const DIR = join(ROOT, "data", "study-paths");
const { CALM_PATH_FILES, PATH_FILES, PATH_ORDER, STUDY_PATHS, resolveReading } = await import("../src/lib/study-paths");
const { readingId } = await import("../src/lib/study-path-progress");
const { passageLines, passageVersions } = await import("../src/lib/passage-lines");

const problems: string[] = [];
const notes: string[] = [];
const bad = (where: string, what: string) => problems.push(`${where}: ${what}`);

/* ---- the index, the files, the imports ---- */
const CALM = Object.keys(CALM_PATH_FILES);
const files = readdirSync(DIR)
  .filter((f) => f.endsWith(".json") && f !== "index.json" && f !== "flora.json")
  .map((f) => f.replace(/\.json$/, ""))
  .filter((id) => !CALM.includes(id));
const order: unknown = JSON.parse(readFileSync(join(DIR, "index.json"), "utf8"));
if (!Array.isArray(order) || !order.every((x) => typeof x === "string")) bad("index.json", "must be a list of path ids");
const ids = (order as string[]) ?? [];
for (const id of ids) {
  if (ids.indexOf(id) !== ids.lastIndexOf(id)) bad("index.json", `"${id}" is listed twice`);
  if (!files.includes(id)) bad("index.json", `"${id}" has no file data/study-paths/${id}.json`);
  if (!PATH_FILES[id]) bad("src/lib/study-paths.ts", `"${id}" is in index.json but not imported into PATH_FILES`);
}
for (const f of files) if (!ids.includes(f)) bad(`${f}.json`, "not listed in index.json (it won't appear on the map)");
for (const k of Object.keys(PATH_FILES)) if (!ids.includes(k)) bad("src/lib/study-paths.ts", `PATH_FILES has "${k}", which index.json doesn't list`);
if (JSON.stringify(PATH_ORDER) !== JSON.stringify(ids)) bad("src/lib/study-paths.ts", "PATH_ORDER differs from index.json");

/* ---- each path ---- */
const ARTICLES = new Map(
  (JSON.parse(readFileSync(join(ROOT, "public", "articles", "index.json"), "utf8")) as { slug: string; status: string }[]).map((a) => [a.slug, a.status]),
);
const OUTSIDE = /https?:\/\/|www\.|\.com\b|\.org\b/i;
const ID = /^[a-z0-9-]{1,40}$/; // (study-path-progress.ts: the id a link can carry)
const keysOk = (where: string, o: Record<string, unknown>, allowed: string[]) => {
  for (const k of Object.keys(o)) if (!allowed.includes(k)) bad(where, `unknown field "${k}" (allowed: ${allowed.join(", ")})`);
};
const text = (where: string, v: unknown, what: string) => {
  if (typeof v !== "string" || !v.trim()) return bad(where, `${what} missing`);
  if (OUTSIDE.test(v)) bad(where, `${what} has an outside link`);
};
const books = new Map<string, { chapters: Record<string, { verses: { v: string; t: string; to?: string; cont?: string }[] } | undefined> } | null>();
const bookFile = (work: string, version: string, book: string) => {
  const k = `${work}/${version}/${book}`;
  if (!books.has(k)) {
    const f = join(ROOT, "public", "texts", work, version, `${book}.json`);
    // the packed book the site serves; before a pack (scripts/pack-texts.ts), its chapter files in data/texts
    const src = join(ROOT, "data", "texts", work, version, book);
    books.set(
      k,
      existsSync(f)
        ? JSON.parse(readFileSync(f, "utf8"))
        : existsSync(src)
          ? {
              chapters: Object.fromEntries(
                readdirSync(src)
                  .filter((c) => /^\d+\.json$/.test(c))
                  .map((c) => [c.replace(".json", ""), JSON.parse(readFileSync(join(src, c), "utf8"))]),
              ),
            }
          : null,
    );
  }
  return books.get(k)!;
};

/** One reading (a path's, or a plant's reference): it resolves, and its verses are in the text the day shows. Its id, or null. */
function checkReading(rr: string, r: Record<string, unknown>, calm = false): string | null {
  const no = (what: string) => (bad(rr, what), null);
  keysOk(rr, r, ["work", "book", "chapter", "v", "label", "name", ...(calm ? ["version"] : [])]);
  if (r.version !== undefined && (typeof r.version !== "string" || !passageVersions(String(r.work)).length)) return no('"version" must be a version id');
  if (typeof r.work !== "string" || typeof r.book !== "string" || !Number.isInteger(r.chapter))
    return no("needs work, book (text) and chapter (a whole number)");
  if (r.v !== undefined && (typeof r.v !== "string" || !/^\d+(-\d+)?$/.test(r.v))) return no(`"v" must be "12" or "3-8", not ${JSON.stringify(r.v)}`);
  if (r.label !== undefined) text(rr, r.label, "label");
  if (r.name !== undefined) text(rr, r.name, "name");
  const reading = r as { work: string; book: string; chapter: number; v?: string };
  const rid = readingId(reading);
  const res = resolveReading(reading);
  if (!res) return no(`${rid}: the catalog has no such work, book or chapter`);
  const [a, b] = (reading.v ?? "").split("-").map(Number);
  if (reading.v && b !== undefined && !(b > a)) return no(`"v" ${reading.v}: the range must go up`);
  // the text the day shows: the first version (as the day tries them) that has these verses
  let shown: { version: string; got: Set<number> } | null = null;
  let hasChapter = false;
  // (a calm path's "version" is tried first, as its page does: study-path-passage.tsx `prefer`)
  const first = typeof r.version === "string" ? [r.version] : [];
  for (const ver of first.length ? [...first] : passageVersions(reading.work)) {
    const f = bookFile(reading.work, ver, reading.book);
    if (!f) continue;
    if (f.chapters[String(reading.chapter)]) hasChapter = true;
    const lines = passageLines(f.chapters, reading.chapter, res.parts.verse, res.parts.endVerse);
    if (!lines.length) continue;
    const got = new Set<number>();
    // the verses this version really has: cells with text (a verse merged into another isn't one), each up to its `to`
    for (const x of f.chapters[String(reading.chapter)]?.verses ?? []) {
      if (!x.t || x.cont) continue;
      const v0 = parseInt(x.v, 10);
      const v1 = x.to ? parseInt(x.to, 10) : v0;
      for (let k = v0; k <= (v1 >= v0 && v1 - v0 < 200 ? v1 : v0); k++) got.add(k);
    }
    shown = { version: ver, got };
    break;
  }
  if (!shown)
    return no(
      hasChapter
        ? `${rid}: the chapter has no verses ${reading.v} in any version the day tries`
        : `${rid}: no text for it in public/texts or data/texts (versions tried: ${passageVersions(reading.work).join(", ")})`,
    );
  if (reading.v) for (let n = a; n <= (b ?? a); n++) if (!shown.got.has(n)) bad(rr, `${rid}: ${shown.version} has no verse ${n}`);
  return rid;
}
/* ---- the plants (flora.json): every field, every reference, no outside links ---- */
const floraRaw = JSON.parse(readFileSync(join(DIR, "flora.json"), "utf8")) as { default?: unknown; plants?: Record<string, Record<string, unknown>> };
const PLANTS = floraRaw.plants ?? {};
if (!Array.isArray(floraRaw.default) || floraRaw.default.some((x) => typeof x !== "string" || !PLANTS[x]))
  bad("flora.json", '"default" must list plant ids that exist');
for (const [pid, pl] of Object.entries(PLANTS)) {
  const at = `flora.json ${pid}`;
  if (!ID.test(pid)) bad(at, "plant ids are lowercase letters, digits and hyphens");
  keysOk(at, pl, ["name", "names", "lesson", "refs", "why"]);
  text(at, pl.name, "name");
  text(at, pl.names, "names");
  text(at, pl.lesson, "lesson");
  const sentences = typeof pl.lesson === "string" ? pl.lesson.split(/(?<=[.!?])\s+(?=[A-Z"])/).length : 0;
  if (sentences < 2 || sentences > 4) bad(at, `the lesson has ${sentences} sentences; keep it to 2-4`);
  const refs = Array.isArray(pl.refs) ? (pl.refs as Record<string, unknown>[]) : [];
  if (refs.length < 1 || refs.length > 3) bad(at, `${refs.length} references; give 1 to 3`);
  refs.forEach((r, i) => checkReading(`${at} reference ${i + 1}`, r));
  const why = (pl.why ?? {}) as Record<string, unknown>;
  if (typeof why !== "object" || !why["*"]) bad(at, 'why: needs a "*" (for any path)');
  for (const [k, v] of Object.entries(why)) {
    if (k !== "*" && !files.includes(k)) bad(at, `why: no path "${k}"`);
    text(`${at} why ${k}`, v, "text");
  }
}

let readings = 0;
for (const id of files) {
  const raw = JSON.parse(readFileSync(join(DIR, `${id}.json`), "utf8")) as Record<string, unknown>;
  const at = `${id}.json`;
  keysOk(at, raw, ["id", "title", "blurb", "length", "flora", "weeks"]);
  if (raw.id !== id) bad(at, `"id" is "${String(raw.id)}", but the file is ${id}.json`);
  if (!ID.test(id)) bad(at, "the id must be lowercase letters, digits and hyphens (up to 40)");
  text(at, raw.title, "title");
  text(at, raw.blurb, "blurb");
  if (raw.flora !== undefined) {
    const fl = raw.flora;
    if (!Array.isArray(fl) || !fl.every((x) => typeof x === "string")) bad(at, '"flora" must be a list of plant ids');
    else {
      for (const x of fl) if (!PLANTS[x]) bad(at, `flora: no plant "${x}" in flora.json`);
      if (new Set(fl).size !== fl.length) bad(at, "flora: a plant is listed twice");
      if (fl.length < 3 || fl.length > 6) bad(at, `flora: ${fl.length} plants; a trail has room for 3 to 6`);
    }
  }
  const len = (raw.length ?? { weeks: 4, days: 5 }) as { weeks: number; days: number };
  if (raw.length !== undefined) keysOk(`${at} length`, raw.length as Record<string, unknown>, ["weeks", "days"]);
  const weeks = Array.isArray(raw.weeks) ? (raw.weeks as Record<string, unknown>[]) : [];
  if (weeks.length !== len.weeks) bad(at, `${weeks.length} weeks, expected ${len.weeks}${raw.length ? "" : ' (or declare "length")'}`);
  const titles = new Map<string, string>();
  weeks.forEach((wk, wi) => {
    const ww = `${at} week ${wi + 1}`;
    keysOk(ww, wk, ["title", "group", "days"]);
    text(ww, wk.title, "title");
    text(ww, wk.group, "group question");
    const days = Array.isArray(wk.days) ? (wk.days as Record<string, unknown>[]) : [];
    if (days.length !== len.days) bad(ww, `${days.length} days, expected ${len.days}`);
    days.forEach((day, di) => {
      const dd = `${ww} day ${di + 1}`;
      keysOk(dd, day, ["title", "readings", "article", "note", "question"]);
      text(dd, day.title, "title");
      text(dd, day.note, "note");
      text(dd, day.question, "question");
      if (typeof day.title === "string") {
        const was = titles.get(day.title.trim().toLowerCase());
        if (was) bad(dd, `the title "${day.title}" is also ${was}`);
        else titles.set(day.title.trim().toLowerCase(), `week ${wi + 1} day ${di + 1}`);
      }
      if (day.article !== undefined) {
        const st = ARTICLES.get(String(day.article));
        if (!st) bad(dd, `article "${String(day.article)}" is not one of ours`);
        else if (st !== "published") notes.push(`${dd}: article "${String(day.article)}" is ${st}; the day leaves it out until it's published`);
      }
      const rs = Array.isArray(day.readings) ? (day.readings as Record<string, unknown>[]) : [];
      if (!rs.length) bad(dd, "no readings");
      const seen = new Set<string>();
      rs.forEach((r, ri) => {
        readings++;
        const rr = `${dd} reading ${ri + 1}`;
        const rid = checkReading(rr, r);
        if (!rid) return;
        if (seen.has(rid)) bad(rr, `the same reading twice in a day (${rid})`);
        seen.add(rid);
      });
    });
  });
}

/* ---- the calm paths (Hard days): parts by feeling, one line per entry, readings checked like a path's ---- */
for (const id of CALM) {
  const at = `${id}.json`;
  if (!existsSync(join(DIR, at))) {
    bad(at, "CALM_PATH_FILES names it, but there is no file");
    continue;
  }
  const raw = JSON.parse(readFileSync(join(DIR, at), "utf8")) as Record<string, unknown>;
  if (ids.includes(id)) bad("index.json", `"${id}" is a calm path: it isn't on the map`);
  keysOk(at, raw, ["id", "title", "blurb", "sections"]);
  if (raw.id !== id) bad(at, `"id" is "${String(raw.id)}", but the file is ${id}.json`);
  text(at, raw.title, "title");
  text(at, raw.blurb, "blurb");
  const sections = Array.isArray(raw.sections) ? (raw.sections as Record<string, unknown>[]) : [];
  if (!sections.length) bad(at, "no sections");
  const sids = new Set<string>();
  sections.forEach((sec, si) => {
    const ss = `${at} section ${si + 1}`;
    keysOk(ss, sec, ["id", "title", "entries"]);
    if (typeof sec.id !== "string" || !ID.test(sec.id)) bad(ss, "the id is lowercase letters, digits and hyphens");
    else if (sids.has(sec.id)) bad(ss, `the id "${sec.id}" is used twice`);
    else sids.add(sec.id);
    text(ss, sec.title, "title");
    const entries = Array.isArray(sec.entries) ? (sec.entries as Record<string, unknown>[]) : [];
    if (!entries.length) bad(ss, "no entries");
    const seen = new Set<string>();
    entries.forEach((e, ei) => {
      const ee = `${ss} entry ${ei + 1}`;
      keysOk(ee, e, ["readings", "line"]);
      text(ee, e.line, "line");
      if (typeof e.line === "string" && e.line.length > 160) bad(ee, `the line is ${e.line.length} characters; keep it to one short line (160)`);
      const rs = Array.isArray(e.readings) ? (e.readings as Record<string, unknown>[]) : [];
      if (!rs.length) bad(ee, "no readings");
      rs.forEach((r, ri) => {
        readings++;
        const rid = checkReading(`${ee} reading ${ri + 1}`, r, true);
        if (!rid) return;
        if (seen.has(rid)) bad(`${ee} reading ${ri + 1}`, `${rid} is also in another entry of this part`);
        seen.add(rid);
      });
    });
  });
  if (JSON.stringify(raw) !== JSON.stringify(CALM_PATH_FILES[id])) bad(at, "differs from what src/lib/study-paths.ts loads");
}

/* ---- what the site loads is what's on disk ---- */
for (const p of STUDY_PATHS) {
  const disk = JSON.parse(readFileSync(join(DIR, `${p.id}.json`), "utf8"));
  if (JSON.stringify(disk) !== JSON.stringify(p)) bad(`${p.id}.json`, "differs from what src/lib/study-paths.ts loads");
}

for (const n of notes) console.log(`note: ${n}`);
for (const p of problems) console.log(`PROBLEM ${p}`);
console.log(`check-study-paths: ${files.length} paths, ${CALM.length} calm, ${readings} readings, ${problems.length} problem${problems.length === 1 ? "" : "s"}`);
if (problems.length) process.exit(1);
