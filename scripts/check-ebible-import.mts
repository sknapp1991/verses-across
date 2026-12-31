/**
 * Checks one imported eBible version against the publisher's USFM, the way each new Bible is checked before it ships:
 *
 *   npx tsx scripts/check-ebible-import.mts <versionId> [--spot 200] [--seed 1] [--propose-map]
 *
 * 1. Full compare: every book of data/texts/bible/<versionId> (all its verses, in order) against the same book read
 *    from <ebibleId>_usfm.zip (for a Door43 version: the tag's archive in data/raw/door43/) with this script's own USFM
 *    reader (not the importer's). Whitespace, pilcrows and
 *    direction marks are ignored; any other difference is printed with its place, and the run fails.
 * 2. Verse slots: every USFM verse with text must land in exactly one cell (after the versification map); a mismatch
 *    fails, and so does a USFM book the import lacks (unless the catalog has no such book or the part excludes it).
 * 3. Spot check: <n> verses picked at random (seeded) are written side by side, imported text against USFM text, to
 *    data/raw/ebible-survey/spot/<versionId>.txt, for a person to read; any that differ are counted.
 * 4. Leftovers: characters that are rarely the translation's own (digits of any script in a non-Latin verse, a number
 *    alone in parentheses or opening a verse, * + # $ ` { } = | \ < >
 *    _ ~ @, control characters, a lone "-") are listed with their verses.
 * 5. --propose-map prints the versification map the USFM implies: "\v N-M" joined verses, and chapters that run past
 *    the KJV's last verse. Review it before writing data/versification/<versionId>.json.
 *
 * Downloads (cached) go to data/raw/ (git-ignored).
 */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { unzipSync, strFromU8 } from "fflate";
import { zipComment } from "./door43";

const ROOT = path.resolve(import.meta.dirname, "..");
const RAW = path.join(ROOT, "data", "raw");
const args = process.argv.slice(2);
const versionId = args[0];
if (!versionId) throw new Error("usage: tsx scripts/check-ebible-import.mts <versionId> [--spot 200] [--seed 1] [--propose-map]");
const opt = (name: string, dflt: number) => {
  const i = args.indexOf(name);
  return i >= 0 ? Number(args[i + 1]) : dflt;
};
const SPOT = opt("--spot", 200);
let seed = opt("--seed", 1);

const catalog = JSON.parse(await readFile(path.join(ROOT, "data", "catalog.json"), "utf8"));
const version = catalog.versions.find((v: { id: string }) => v.id === versionId);
if (!version?.import) throw new Error(`${versionId}: not in the catalog, or no import block`);
const ebibleId: string = version.import.id ?? version.import.parts?.[0]?.id;
if (version.import.parts?.length > 1) console.warn("  several parts: only the first part's USFM is compared");
const partCollection: string | undefined = version.import.parts?.[0]?.collection;

/* ---- USFM, read independently of the importer ---- */
// A Door43 version is compared with the same tag's archive the importer cached (scripts/door43.ts checks its commit).
const door43 = version.import.provider === "door43";
const zipPath = door43
  ? path.join(RAW, "door43", `${String(version.import.repo).replace("/", "_")}@${version.import.ref}.zip`)
  : path.join(RAW, `${ebibleId}_usfm.zip`);
if (door43 && !existsSync(zipPath)) throw new Error(`${zipPath}: not found; run scripts/import-ebible.ts ${versionId} first`);
if (door43) {
  // The archive must still be the commit the catalog pins (its zip comment names it), as the importer checks.
  const commit = zipComment(new Uint8Array(await readFile(zipPath)));
  if (commit !== version.import.commit) throw new Error(`${zipPath}: commit "${commit}", the catalog pins ${version.import.commit}`);
}
if (!existsSync(zipPath)) {
  const url = `https://ebible.org/Scriptures/${ebibleId}_usfm.zip`;
  console.log(`Downloading ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed: ${res.status} ${url}`);
  await writeFile(zipPath, Buffer.from(await res.arrayBuffer()));
}
type Slot = { ch: number; v: number; vl?: string; to?: number; t: string };
const usfm = new Map<string, Slot[]>(); // book -> verse slots in order
const BOOK_ALIAS: Record<string, string> = { ...(version.import.bookAliases ?? {}) };
for (const [name, data] of Object.entries(unzipSync(new Uint8Array(await readFile(zipPath))))) {
  if (!/\.u?sfm$/i.test(name)) continue;
  let src = strFromU8(data).replace(/^\uFEFF/, "");
  const id = /\\id\s+(\S+)/.exec(src)?.[1];
  if (!id) continue;
  const book = (BOOK_ALIAS[id] ?? id).toLowerCase();
  src = src
    .replace(/\\(f|fe|x|ef|ex|rq)\s[\s\S]*?\\\1\*/g, " ") // notes, cross-references and inline references
    .replace(/\\fig\s[\s\S]*?\\fig\*/g, " ")
    .replace(/\\(va|vp|ca|cp)\s[\s\S]*?\\\1\*/g, " ") // alternate and published numbers
    .replace(/\/\//g, " ") // USFM's optional line break
    .replace(/\\zaln-s\s?[^\\]*?\\\*|\\zaln-e\\\*/g, "") // Door43 aligned Bibles: alignment milestones around the words
    .replace(/\|[^\\|]*?(?=\\\+?w\*)/g, ""); // word attributes: \w word|strong="..."\w*
  const lines = src.split(/\r?\n/);
  const kept: string[] = [];
  let started = false;
  for (const l of lines) {
    if (/^\\c\s/.test(l)) started = true;
    if (!started) continue; // the book's introduction and titles
    if (/^\\(s\d?|ms\d?|mr|r|sr|sp|qa|cl|d0|rem|sts|toc\d?|h|mt\d?|mte\d?|ip|is\d?|imt\d?|io\d?|iot|ili\d?|ie|iex|lit|restore|periph|cd)(\s|$)/.test(l)) continue;
    kept.push(l);
  }
  const body = kept.join("\n");
  const slots: Slot[] = [];
  let ch = 0;
  let cur: Slot | null = null;
  let pending = ""; // \d before verse 1 (psalm titles): text the VPL gives with verse 1
  for (const part of body.split(/(\\c\s+\d+|\\v\s+\d+[a-z]?(?:[-\u2010-\u2015]\d+[a-z]?)?)/)) {
    const c = /^\\c\s+(\d+)/.exec(part);
    const v = /^\\v\s+(\d+)([a-z]?)(?:[-\u2010-\u2015](\d+))?/.exec(part);
    if (c) {
      ch = Number(c[1]);
      cur = null;
      pending = "";
    } else if (v) {
      cur = { ch, v: Number(v[1]), ...(v[2] ? { vl: v[1] + v[2] } : {}), ...(v[3] ? { to: Number(v[3]) } : {}), t: pending };
      pending = "";
      slots.push(cur);
    } else {
      const text = part.replace(/\\\+?[a-z]+\d*\*/g, " ").replace(/\\\+?[a-z]+\d*\s?/g, " ");
      if (cur) cur.t += " " + text;
      else pending += " " + text;
    }
  }
  for (const s of slots) s.t = s.t.replace(/\s+/g, " ").trim();
  usfm.set(book, slots);
}

// Chapters the catalog leaves out on purpose inside a book (import.skipChapters, as Helong's Mark 16) are not compared:
// the import has none of their verses. A whole book left out keeps its own note below.
const skipped = (version.import.skipChapters ?? []) as { book: string; from: number; to?: number }[];
let skippedSlots = 0;
for (const [book, slots] of usfm) {
  const keep = slots.filter((s) => !skipped.some((r) => r.book === book && s.ch >= r.from && s.ch <= (r.to ?? 999)));
  if (keep.length && keep.length !== slots.length) {
    skippedSlots += slots.length - keep.length;
    usfm.set(book, keep);
  }
}
if (skippedSlots) console.log(`note: ${skippedSlots} USFM verse slot(s) in chapters left out by import.skipChapters, not compared`);

/* ---- the import ---- */
const dir = path.join(ROOT, "data", "texts", "bible", versionId);
const idx = JSON.parse(await readFile(path.join(dir, "index.json"), "utf8")) as { verseCounts: Record<string, number[]> };
type V = { v: string; t: string; n?: string; to?: string; cont?: string };
const imported = new Map<string, { ch: number; v: V }[]>();
for (const book of Object.keys(idx.verseCounts)) {
  const list: { ch: number; v: V }[] = [];
  // By the files there are: a portion's chapters need not start at 1 (Yale's Genesis is chapters 37-50).
  for (const c of (await readdir(path.join(dir, book))).filter((f) => /^\d+\.json$/.test(f)).map((f) => parseInt(f)).sort((a, b) => a - b)) {
    const f = path.join(dir, book, `${c}.json`);
    for (const v of (JSON.parse(await readFile(f, "utf8")) as { verses: V[] }).verses) if (!v.cont) list.push({ ch: c, v });
  }
  imported.set(book, list);
}

// Ignored: whitespace, pilcrows, zero-width space, direction marks, BOM. ZWJ and ZWNJ (U+200D, U+200C) are kept: in
// Indic scripts they change how letters join (Holiya "परमेश्‍वर"), so losing one would be a real difference.
const norm = (s: string) => s.replace(/[\s\u00b6\u200b\u200e\u200f\u2028\u2029\ufeff]/g, "");
let fails = 0;
const out: string[] = [];
const say = (s: string) => {
  out.push(s);
  console.log(s);
};

/* 1. full compare, book by book */
let booksCompared = 0;
let booksSame = 0;
for (const [book, list] of imported) {
  const slots = usfm.get(book);
  if (!slots) {
    say(`FAIL ${book}: in the import but not in the USFM`);
    fails++;
    continue;
  }
  booksCompared++;
  const a = norm(list.map((x) => x.v.t).join(""));
  const b = norm(slots.map((s) => s.t).join(""));
  if (a === b) {
    booksSame++;
    continue;
  }
  fails++;
  // Walk both streams; at each difference, resynchronise by skipping the fewest characters on one side, and list the
  // skipped text as removed (in the USFM, not the import) or added (in the import, not the USFM).
  // The verse holding a character: removed text is found in the USFM's own verses, added text in the import's, so a
  // removal at the very end of a verse is labelled with that verse, not the next one.
  const verseAt = (pos: number) => {
    let acc = 0;
    for (const x of list) {
      acc += norm(x.v.t).length;
      if (acc > pos) return `${x.ch}:${x.v.v}`;
    }
    return "end";
  };
  const usfmVerseAt = (pos: number) => {
    let acc = 0;
    for (const x of slots) {
      acc += norm(x.t).length;
      if (acc > pos) return `${x.ch}:${x.v}`;
    }
    return "end";
  };
  const diffs: string[] = [];
  let i = 0;
  let j = 0;
  const K = 12;
  while (i < a.length || j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    let found = false;
    for (let k = 1; k <= 600 && !found; k++) {
      // A few characters changed for others (a letter swapped for its look-alike, "__" for a dash): up to 4 on each side.
      for (let ka = 1; ka <= Math.min(k, 4) && !found && k <= 4; ka++) {
        const kb = ka === k ? Math.min(k, 4) : k;
        for (const [x, y] of ka === kb ? [[ka, kb]] : [[ka, kb], [kb, ka]])
          if (!found && a.slice(i + x, i + x + 6) === b.slice(j + y, j + y + 6)) {
            diffs.push(`${book} ${verseAt(i)} changed: ${b.slice(j, j + y)} -> ${a.slice(i, i + x)}`);
            i += x;
            j += y;
            found = true;
          }
      }
      if (found) break;
      if (b.slice(j + k, j + k + K) === a.slice(i, i + K)) {
        diffs.push(`${book} ${usfmVerseAt(j)} removed: ${b.slice(j, j + k)}`);
        j += k;
        found = true;
      } else if (a.slice(i + k, i + k + K) === b.slice(j, j + K)) {
        diffs.push(`${book} ${verseAt(i)} added: ${a.slice(i, i + k)}`);
        i += k;
        found = true;
      }
    }
    if (!found) {
      diffs.push(`${book} ${verseAt(i)} UNALIGNED from here:\n      import: ${a.slice(i, i + 80)}\n      USFM:   ${b.slice(j, j + 80)}`);
      break;
    }
  }
  say(`FAIL ${book}: ${diffs.length} difference(s) from the USFM`);
  for (const d of diffs) say(`    ${d}`);
}
// A USFM book the import lacks fails, unless the catalog has no such book or the version takes only another testament.
const collectionOf = new Map<string, string>();
for (const r of catalog.religions)
  for (const c of r.collections)
    for (const it of c.items) if (it.work === version.work && it.chapters && !collectionOf.has(it.id)) collectionOf.set(it.id, c.id);
for (const book of usfm.keys())
  if (!imported.has(book)) {
    if (!collectionOf.has(book)) say(`note ${book}: in the USFM, not a book of this work in the catalog`);
    else if (partCollection && collectionOf.get(book) !== partCollection) say(`note ${book}: in the USFM; this version takes only "${partCollection}"`);
    // A whole book the catalog leaves out on purpose (import.skipChapters from chapter 1, with no end or past its last
    // chapter; e.g. a book the copyright page doesn't name), with the reason the reader is shown.
    else if (
      (version.import.skipChapters ?? []).some(
        (r: { book: string; from: number; to?: number }) => r.book === book && r.from === 1 && (r.to ?? 999) >= Math.max(...(usfm.get(book) ?? []).map((s) => s.ch)),
      )
    )
      say(`note ${book}: in the USFM; left out by import.skipChapters`);
    else {
      say(`FAIL ${book}: in the USFM but not imported`);
      fails++;
    }
  }
say(`full compare: ${booksSame}/${booksCompared} books identical to the USFM (whitespace ignored)`);

/* 2. verse counts */
let usfmSlots = 0;
let usfmEmpty = 0;
for (const [book, slots] of usfm) {
  if (!imported.has(book)) continue;
  for (const s of slots) s.t ? usfmSlots++ : usfmEmpty++;
}
let importedCells = 0;
for (const list of imported.values()) importedCells += list.length;
// Each USFM verse with text lands in one cell (its own, or the one the versification map sends it to); two verses the map
// sends to one place share a cell. The import must have exactly that many cells.
const mapPath = path.join(ROOT, "data", "versification", `${versionId}.json`);
const mapFile = existsSync(mapPath) ? JSON.parse(await readFile(mapPath, "utf8")) : {};
const vmap: Record<string, string> = mapFile.map ?? {};
/** The cell a USFM verse belongs in: the map's target for it (a divided verse by its number with the letter, "4a"), else
 *  its own place. A divided verse the map sends elsewhere only by its bare number has no defined cell (undefined). */
function targetOf(book: string, x: Slot): string | undefined {
  const key = `${book} ${x.ch}:${x.vl ?? x.v}`;
  return vmap[key] ?? (vmap[`${book} ${x.ch}:${x.v}`] === undefined ? key : undefined);
}
const targets = new Set<string>();
for (const [book, slots] of usfm) {
  if (!imported.has(book)) continue;
  for (const s of slots) {
    if (!s.t) continue;
    const key = `${book} ${s.ch}:${s.v}`;
    // The same cell cellCheck reads it from (a verse the source divides, "\v 4a", by its number with the letter).
    const to = targetOf(book, s);
    if (to === undefined) {
      say(`FAIL ${book} ${s.ch}:${s.vl}: the map sends its verse number elsewhere but not this part`);
      fails++;
      continue;
    }
    // "c:v+" is an extra row of its own for each verse sent there.
    if (to !== "(apocrypha)") targets.add(to.endsWith("+") ? `${to} ${key}` : to);
  }
}
say(`verse slots: USFM ${usfmSlots} with text (+${usfmEmpty} empty) → ${targets.size} cells expected, import has ${importedCells}`);
if (targets.size !== importedCells) {
  say(`FAIL verse slots: ${targets.size} expected, ${importedCells} imported`);
  fails++;
}

/** The USFM text a cell should hold, and whether it does. A cell the map moved, joined or labelled (it has "n") must hold
 *  exactly the words of every USFM verse the map sends to it, in order (an extra row "20a" takes the first verse sent to
 *  "20+", "20b" the second); any other cell its own verse's. Never empty. */
function cellCheck(book: string, ch: number, v: V): { s: string; same: boolean } {
  let s: string;
  let same: boolean;
  if (v.n) {
    // A cell the map moved, joined or labelled: its words must be exactly those of every USFM verse the map sends to
    // it, in order (an extra row "20a" takes the first verse sent to "20+", "20b" the second), and not empty.
    const extra = /^(\d+)([a-z]+)$/.exec(v.v);
    const target = extra ? `${book} ${ch}:${extra[1]}+` : `${book} ${ch}:${v.v}${v.to ? `-${v.to}` : ""}`;
    const sources = (usfm.get(book) ?? []).filter((x) => x.t && targetOf(book, x) === target);
    const picked = extra ? [sources[extra[2].charCodeAt(0) - 97]].filter(Boolean) : sources;
    s = picked.length ? picked.map((x) => x.t).join(" ") : "(none)";
    same = picked.length > 0 && norm(v.t) !== "" && norm(s) === norm(v.t);
  } else {
    s = usfm.get(book)?.find((x) => x.ch === ch && x.v === Number(v.v))?.t ?? "(none)";
    same = norm(v.t) !== "" && norm(s) === norm(v.t);
  }
  return { s, same };
}

/* 3. spot check */
const rand = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const all: { book: string; ch: number; v: V }[] = [];
for (const [book, list] of imported) for (const x of list) all.push({ book, ...x });
const picks = new Set<number>();
while (picks.size < Math.min(SPOT, all.length)) picks.add(Math.floor(rand() * all.length));
const spot: string[] = [];
let spotSame = 0;
for (const i of [...picks].sort((x, y) => x - y)) {
  const { book, ch, v } = all[i];
  const { s, same } = cellCheck(book, ch, v);
  if (same) spotSame++;
  spot.push(`${same ? "  " : "≠ "}${book} ${ch}:${v.v}${v.n ? ` (source ${v.n})` : ""}\n  import: ${v.t}\n  USFM:   ${s}\n`);
}
await mkdir(path.join(RAW, "ebible-survey", "spot"), { recursive: true });
await writeFile(path.join(RAW, "ebible-survey", "spot", `${versionId}.txt`), spot.join("\n"));
say(`spot check: ${spotSame}/${picks.size} random verses match the USFM verse (written to data/raw/ebible-survey/spot/${versionId}.txt)`);
if (spotSame !== picks.size) fails++;
// Every moved, joined or labelled cell, not only the sampled ones.
let moved = 0;
const movedBad: string[] = [];
for (const { book, ch, v } of all)
  if (v.n) {
    moved++;
    if (!cellCheck(book, ch, v).same) movedBad.push(`${book} ${ch}:${v.v} (source ${v.n})`);
  }
say(`moved cells: ${moved - movedBad.length}/${moved} hold exactly the USFM verses the map sends there${movedBad.length ? `: FAIL ${movedBad.slice(0, 12).join(", ")}` : ""}`);
if (movedBad.length) fails++;

/* 4. leftovers */
const nonLatin = (t: string) => (t.match(/\p{L}/gu) ?? []).filter((c) => !/\p{Script=Latin}/u.test(c)).length > (t.match(/\p{L}/gu) ?? []).length / 2;
const odd = /[*+#$`{}=|\\<>_~@\u0000-\u0008\u000b-\u001f\u007f-\u009f]|^\s*-\s*$/;
// Digits of any script: a number standing alone in parentheses or opening a verse looks like a typed verse number ("(२४)
// गयुस…", "12 जव…"); in a mostly non-Latin verse any digit is worth a look.
const typedNumber = /\(\s*\p{Nd}+\s*\)|^\s*\p{Nd}+[\s.)]/u;
const hits: string[] = [];
for (const x of all) {
  const t = x.v.t;
  if (odd.test(t) || typedNumber.test(t) || (nonLatin(t) && /\p{Nd}/u.test(t))) hits.push(`${x.book} ${x.ch}:${x.v.v}: ${t.slice(0, 120)}`);
}
say(`leftover scan: ${hits.length} verse(s) with characters to look at`);
for (const h of hits.slice(0, 30)) say(`    ${h}`);

/* 5. versification proposal */
if (args.includes("--propose-map")) {
  const kjv = JSON.parse(await readFile(path.join(ROOT, "data", "texts", "bible", "kjv", "index.json"), "utf8")).verseCounts as Record<string, number[]>;
  const map: Record<string, string> = {};
  for (const [book, slots] of usfm) {
    if (!imported.has(book)) continue;
    for (const s of slots) if (s.to && s.to > s.v) map[`${book} ${s.ch}:${s.v}`] = `${book} ${s.ch}:${s.v}-${s.to}`;
    const byCh = new Map<number, number>();
    for (const s of slots) byCh.set(s.ch, Math.max(byCh.get(s.ch) ?? 0, s.to ?? s.v));
    for (const [c, n] of byCh) {
      const k = kjv[book]?.[c - 1];
      if (k === undefined) say(`  map: ${book} ${c} has no KJV chapter`);
      else if (n > k) say(`  map: ${book} ${c} runs to ${n}, KJV has ${k}`);
      else if (n < k) say(`  map: ${book} ${c} ends at ${n}, KJV has ${k} (gaps or joined verses)`);
    }
  }
  say(`proposed joined-verse map (${Object.keys(map).length} entries):\n${JSON.stringify(map, null, 1)}`);
}

console.log(fails ? `${fails} problem(s)` : "all checks passed");
process.exit(fails ? 1 : 0);
