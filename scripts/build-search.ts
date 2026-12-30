/**
 * Build the full-text search index: one inverted index per version, sharded by word prefix,
 * written as static files to public/search/<version>/ (git-ignored, rebuilt on predev / prebuild).
 *
 *   meta.json       books + verse counts per chapter (to decode verse ordinals) and the shard list
 *   <hex>.json      { word: [delta-encoded verse ordinals] } for every word starting with that prefix
 *
 * Shards start as one per first letter and split by the next letter until each is under SHARD_BYTES,
 * so a lookup downloads one small file. Words are normalised with src/lib/search-text.ts (same code
 * as the browser; after changing its word rules, bump SEARCH_VERSION in public/sw.js so returning visitors drop old
 * shards). A verse ordinal is the verse's position when walking books (catalog order) →
 * chapters → verses exactly as stored in the packed book files.
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import path from "node:path";
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import { booksOfWork, catalog, DEFAULT_VERSIONS, sideOfWork } from "../src/lib/catalog";
import { SITE_SIDE } from "../src/lib/site";
import { normalizeWord, RAW_WORD, shardFile, wordForms, type SearchMeta, type SearchShard } from "../src/lib/search-text";

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "data", "texts");
const OUT = process.env.SEARCH_OUT || path.join(ROOT, "public", "search"); // SEARCH_OUT: another folder (timing and byte-compare tests)
const SHARD_BYTES = 150_000;
const LIT_ONE_FILE = 2_000_000;
const LIBRARY_SHARD_BYTES = 400_000;

type Chapter = { verses: { v: string; t: string }[] };

/*
 * The same words as search-text.ts's indexWords() and words(), with each distinct word normalised once (Dec 30: the
 * normalising regexes, run again for every "the" and "and", were ~200 s of the ~6 min this script took). The results
 * are the same arrays in the same order, so the files written are byte-identical. Cleared now and then to cap memory.
 */
const formsMemo = new Map<string, string[]>();
const normMemo = new Map<string, string>();
const MEMO_MAX = 2_000_000;
function indexWordsMemo(text: string): string[] {
  if (formsMemo.size > MEMO_MAX) formsMemo.clear();
  const out: string[] = [];
  // (match(): the same words as matchAll(), as plain strings, much faster over millions of verses)
  for (const raw of text.match(RAW_WORD) ?? []) {
    let f = formsMemo.get(raw);
    if (f === undefined) formsMemo.set(raw, (f = wordForms(raw)));
    for (const w of f) out.push(w);
  }
  return out;
}
function wordsMemo(text: string): string[] {
  if (normMemo.size > MEMO_MAX) normMemo.clear();
  const out: string[] = [];
  for (const raw of text.match(RAW_WORD) ?? []) {
    let w = normMemo.get(raw);
    if (w === undefined) normMemo.set(raw, (w = normalizeWord(raw)));
    if (w) out.push(w);
  }
  return out;
}

/**
 * A book's chapter files 1..n in order, up to 64 read at a time (the reads were ~75 s of waiting when made one by one);
 * undefined where a chapter is missing or not valid JSON, as the old one-by-one try/catch had it. Any other read error
 * (too many open files, a disk error) stops the build rather than quietly leaving chapters out of the index.
 */
async function readChapters(dir: string, n: number): Promise<(Chapter | undefined)[]> {
  const out: (Chapter | undefined)[] = [];
  for (let first = 1; first <= n; first += 64) {
    const batch = Array.from({ length: Math.min(64, n - first + 1) }, (_, i) =>
      readFile(path.join(dir, `${first + i}.json`), "utf8")
        .then((s) => JSON.parse(s) as Chapter)
        .catch((e: NodeJS.ErrnoException) => {
          if (e?.code === "ENOENT" || e instanceof SyntaxError) return undefined;
          throw e;
        }),
    );
    out.push(...(await Promise.all(batch)));
  }
  return out;
}

async function exists(p: string) {
  try {
    await readdir(p);
    return true;
  } catch {
    return false;
  }
}

function encode(list: number[]) {
  const out: number[] = [];
  let prev = 0;
  for (const n of list) {
    out.push(n - prev);
    prev = n;
  }
  return out;
}

const sizes = new Map<string, number>();
/** Bytes this word adds to a shard file: "word":[deltas], */
function sizeOf(words: string[], postings: Map<string, number[]>) {
  let n = 2;
  for (const w of words) {
    let s: number | undefined = sizes.get(w);
    if (s === undefined) {
      const size: number = Buffer.byteLength(JSON.stringify(w)) + 2 + JSON.stringify(encode(postings.get(w) ?? [])).length;
      sizes.set(w, size);
      s = size;
    }
    n += s;
  }
  return n;
}

/** Split words into prefix shards, each small enough. */
function shard(all: string[], postings: Map<string, number[]>, oneFileUpTo = 0): Map<string, string[]> {
  // Small enough for one file: a single shard with the empty prefix.
  if (oneFileUpTo && sizeOf(all, postings) <= oneFileUpTo) return new Map([["", all]]);
  const result = new Map<string, string[]>();
  const split = (prefix: string, list: string[]) => {
    if (sizeOf(list, postings) <= SHARD_BYTES || list.every((w) => w === prefix)) {
      result.set(prefix, list);
      return;
    }
    const groups = new Map<string, string[]>();
    const exact: string[] = [];
    for (const w of list) {
      const chars = [...w];
      if (chars.length <= [...prefix].length) exact.push(w);
      else {
        const p = chars.slice(0, [...prefix].length + 1).join("");
        (groups.get(p) ?? groups.set(p, []).get(p)!).push(w);
      }
    }
    if (exact.length) result.set(prefix, exact);
    for (const [p, l] of groups) split(p, l);
  };
  const first = new Map<string, string[]>();
  for (const w of all) {
    const p = [...w][0];
    (first.get(p) ?? first.set(p, []).get(p)!).push(w);
  }
  for (const [p, l] of first) split(p, l);
  return result;
}

async function buildVersion(work: string, version: string) {
  const postings = new Map<string, number[]>();
  sizes.clear();
  const books: SearchMeta["books"] = [];
  let ordinal = 0;
  for (const b of booksOfWork(work)) {
    const dir = path.join(SRC, work, version, b.id);
    if (!(await exists(dir))) continue;
    const counts: (number | string[])[] = [];
    for (const c of await readChapters(dir, b.chapters!)) {
      if (!c) {
        counts.push(0);
        continue;
      }
      const regular = c.verses.every((x, i) => x.v === String(i + 1));
      counts.push(regular ? c.verses.length : c.verses.map((x) => x.v));
      for (const v of c.verses) {
        // (indexWords: words() plus the Uthmani dagger-alif alternates, so "هذا" and "الكتاب" both find the Qur'an)
        // (each word once per verse: a list that already ends with this verse is skipped, as a Set did before)
        for (const w of indexWordsMemo(v.t)) {
          const list = postings.get(w);
          if (!list) postings.set(w, [ordinal]);
          else if (list[list.length - 1] !== ordinal) list.push(ordinal);
        }
        ordinal++;
      }
    }
    books.push([b.id, counts]);
  }

  const all = [...postings.keys()].sort();
  // A literature book is searched on its own: one file (up to 2 MB) keeps the 1,000+ books to ~2,000 files.
  const shards = shard(all, postings, work.startsWith("lit-") ? LIT_ONE_FILE : 0);
  const dir = path.join(OUT, version);
  await mkdir(dir, { recursive: true });
  let bytes = 0;
  for (const [prefix, list] of shards) {
    const data: SearchShard = {};
    for (const w of list) data[w] = encode(postings.get(w)!);
    const body = JSON.stringify(data);
    bytes += body.length;
    await writeFile(path.join(dir, `${shardFile(prefix)}.json`), body);
  }
  const meta: SearchMeta = { version, books, shards: [...shards.keys()].sort(), words: all.length };
  await writeFile(path.join(dir, "meta.json"), JSON.stringify(meta));
  // English → this language word equivalents (scripts/build-dict.ts), for cross-language search.
  try {
    await writeFile(path.join(dir, "dict.json"), await readFile(path.join(ROOT, "data", "dict", `${version}.json`)));
  } catch {
    /* English versions have none */
  }
  return { files: shards.size + 1, bytes, words: all.length, verses: ordinal };
}

/**
 * The Library's search across all its books (public/search/_library/): which chapters of which books contain a
 * word, for "which books mention a whale?". One index for every book on the Library side (each book's main
 * English edition, or its work's first default version), by chapter (not paragraph, so it stays ~50 MB). Words in more than half of all chapters
 * ("the", "and"… about 200) are left out and listed in meta.json as `common`, so the search can say so.
 *
 *   meta.json   { books: [work, book, title, chapters][], shards, words, common }   (chapter ordinals run book by
 *               book, chapter by chapter, in this order)
 *   <hex>.json  { word: [delta-encoded chapter ordinals] }
 */
async function buildLibrary() {
  const { LIBRARY_SHELVES } = await import("../src/lib/side");
  const lit = JSON.parse(await readFile(path.join(ROOT, "data", "literature-catalog.json"), "utf8")) as {
    books: [string, string, string, number, [number, ...unknown[]][]][];
    shelves: { id: string; collections: { books: string[] }[] }[];
  };
  const onLibrary = new Set(lit.shelves.filter((s) => LIBRARY_SHELVES.has(s.id)).flatMap((s) => s.collections.flatMap((c) => c.books)));
  const postings = new Map<string, number[]>();
  sizes.clear();
  const books: [string, string, string, number][] = [];
  // Every book on the Library's shelves: the Gutenberg books (literature-catalog.json, each its main edition), then
  // the shelves' other works from data/catalog.json (Psychology, Paine's Age of Reason on Freethought), each in its
  // first default (else first stored) version (parity audit, Nov 28: they were missing from "Search all books").
  const sources: [string, string, string, number, string][] = [];
  for (const [work, book, title, chapters, eds] of lit.books) if (onLibrary.has(work)) sources.push([work, book, title, chapters, path.join(SRC, work, `pg${eds[0][0]}`, book)]);
  const litWorks = new Set(sources.map(([w]) => w));
  for (const w of catalog.works) {
    if (litWorks.has(w.id) || sideOfWork(w.id) !== "library") continue;
    const versions = [...(DEFAULT_VERSIONS[w.id] ?? []), ...catalog.versions.filter((v) => v.work === w.id).map((v) => v.id)];
    let version: string | undefined;
    for (const v of versions)
      if (await exists(path.join(SRC, w.id, v))) {
        version = v;
        break;
      }
    if (!version) continue;
    for (const b of booksOfWork(w.id)) if (b.chapters) sources.push([w.id, b.id, b.name, b.chapters, path.join(SRC, w.id, version, b.id)]);
  }
  let ordinal = 0;
  for (const [work, book, title, chapters, dir] of sources) {
    books.push([work, book, title, chapters]);
    for (const c of await readChapters(dir, chapters)) {
      if (!c) {
        ordinal++;
        continue;
      }
      // (each word once per chapter, in first-seen order, as the Set this used to fill)
      for (const v of c.verses)
        for (const w of wordsMemo(v.t)) {
          if (w.length < 2 || /^\d+$/.test(w)) continue;
          const list = postings.get(w);
          if (!list) postings.set(w, [ordinal]);
          else if (list[list.length - 1] !== ordinal) list.push(ordinal);
        }
      ordinal++;
    }
  }
  const common: string[] = [];
  for (const [w, list] of postings)
    if (list.length > ordinal / 2) {
      common.push(w);
      postings.delete(w);
    }
  // Words in sorted order, cut into files of ~400 KB (about 130 files, not thousands): `shards` lists each
  // file's first word, so the browser finds a word's file by where it sorts (file i = s<i>.json).
  const all = [...postings.keys()].sort();
  const dir = path.join(OUT, "_library");
  await mkdir(dir, { recursive: true });
  const firsts: string[] = [];
  let bytes = 0;
  let data: SearchShard = {};
  let size = 0;
  const flush = async () => {
    if (!size) return;
    const body = JSON.stringify(data);
    bytes += body.length;
    await writeFile(path.join(dir, `s${firsts.length - 1}.json`), body);
    data = {};
    size = 0;
  };
  for (const w of all) {
    if (!size) firsts.push(w);
    const enc = encode(postings.get(w)!);
    data[w] = enc;
    size += w.length + 4 + JSON.stringify(enc).length;
    if (size >= LIBRARY_SHARD_BYTES) await flush();
  }
  await flush();
  await writeFile(path.join(dir, "meta.json"), JSON.stringify({ books, shards: firsts, words: all.length, common: common.sort() }));
  console.log(`  _library    ${String(all.length).padStart(7)} words  ${String(ordinal).padStart(6)} chapters in ${books.length} books  ${firsts.length + 1} files, ${(bytes / 1e6).toFixed(1)} MB (${common.length} common words left out)`);
  return { files: firsts.length + 1, bytes };
}

async function main() {
  // --library-only: just the Library's all-books index (the rest of public/search is left as it is)
  if (process.argv.includes("--library-only")) {
    await rm(path.join(OUT, "_library"), { recursive: true, force: true });
    await buildLibrary();
    return;
  }
  // --versions=web,harden: rebuild just these versions' indexes (after an import); the rest is left as it is.
  const only = process.argv.find((a) => a.startsWith("--versions="))?.slice(11).split(",").filter(Boolean);
  // --languages=hi,ar: rebuild every version in these languages (after a change to search-text.ts for one script).
  const langs = process.argv.find((a) => a.startsWith("--languages="))?.slice(12).split(",").filter(Boolean);
  if (langs) only?.push(...catalog.versions.filter((v) => langs.includes(v.language)).map((v) => v.id));
  if (langs && !only) {
    for (const v of catalog.versions.filter((x) => langs.includes(x.language))) {
      if (!(await exists(path.join(SRC, v.work, v.id)))) continue;
      await rm(path.join(OUT, v.id), { recursive: true, force: true });
      const r = await buildVersion(v.work, v.id);
      console.log(`  ${v.id.padEnd(11)} ${String(r.words).padStart(7)} words  ${String(r.verses).padStart(6)} verses  ${r.files} files  ${(r.bytes / 1e6).toFixed(2)} MB`);
    }
    return;
  }
  if (only) {
    for (const v of catalog.versions.filter((x) => only.includes(x.id))) {
      await rm(path.join(OUT, v.id), { recursive: true, force: true });
      const r = await buildVersion(v.work, v.id);
      console.log(`  ${v.id.padEnd(11)} ${String(r.words).padStart(7)} words  ${String(r.verses).padStart(6)} verses  ${r.files} files`);
    }
    return;
  }
  await rm(OUT, { recursive: true, force: true });
  const t0 = Date.now();
  // On Cloudflare's build machines (WORKERS_CI, or PRUNE_SITE=1 as scripts/prune-site.mts) only this site's indexes
  // are made: prune-site would delete the other site's right after (the same test as its own, so public/search ends
  // up the same), and Library Across's ~1,000 books took most of Verses Across's build time (Dec 30).
  const siteOnly = !!(process.env.WORKERS_CI || process.env.PRUNE_SITE);
  const known = new Set(catalog.works.map((w) => w.id));
  const otherSite = (work: string) => siteOnly && known.has(work) && sideOfWork(work) !== SITE_SIDE;
  const versions: { work: string; id: string }[] = [];
  for (const v of catalog.versions) if (!otherSite(v.work) && (await exists(path.join(SRC, v.work, v.id)))) versions.push({ work: v.work, id: v.id });
  if (new Set(versions.map((v) => v.id)).size !== versions.length) throw new Error("build-search: two versions share an id (they would share a folder)");

  // Each version's index is made on its own, so they are shared out to worker threads (one per CPU, at most 4; the
  // Workers Builds machine has 4) while this thread makes the Library's index. Same files as one by one.
  // SEARCH_THREADS=0 (or 1) builds them one by one on this thread.
  const threads = Math.min(4, Number(process.env.SEARCH_THREADS ?? availableParallelism()));
  const results = new Array<VersionResult | undefined>(versions.length);
  let next = 0;
  const runWorker = () =>
    new Promise<void>((resolve, reject) => {
      const worker = new Worker(__filename);
      let done = false;
      const give = () => {
        if (next >= versions.length) {
          done = true;
          return void worker.terminate().then(() => resolve(), reject);
        }
        const i = next++;
        worker.postMessage({ i, ...versions[i] });
      };
      worker.on("message", (m: { i: number; r?: VersionResult; error?: string }) => {
        // (a worker that failed sends its error here, so the message and stack are printed before the build stops)
        if (m.error !== undefined) return reject(new Error(`build-search: ${versions[m.i].id} failed in a worker thread:\n${m.error}`));
        results[m.i] = m.r;
        give();
      });
      worker.on("error", reject);
      worker.on("exit", (code) => done || reject(new Error(`build-search: a worker thread stopped (exit ${code})`)));
      give();
    });
  const sequential = async () => {
    for (let i = next; i < versions.length; i = ++next) results[i] = await buildVersion(versions[i].work, versions[i].id);
  };
  const lib = siteOnly && SITE_SIDE !== "library" ? undefined : buildLibrary();
  await Promise.all([lib, ...(threads > 1 ? Array.from({ length: threads }, runWorker) : [sequential()])]);
  let files = 0;
  let bytes = 0;
  {
    const r = await lib;
    if (r) {
      files += r.files;
      bytes += r.bytes;
    }
  }
  for (const [i, v] of versions.entries()) {
    const r = results[i]!;
    files += r.files;
    bytes += r.bytes;
    console.log(`  ${v.id.padEnd(11)} ${String(r.words).padStart(7)} words  ${String(r.verses).padStart(6)} verses  ${r.files} files`);
  }
  const skipped = siteOnly ? ` (this site's only: ${versions.length} versions${lib ? " + the Library's index" : ""})` : "";
  console.log(`build-search: ${files} files, ${(bytes / 1e6).toFixed(1)} MB → public/search in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${threads > 1 ? `${threads} threads` : "one thread"}${skipped}`);
}

type VersionResult = Awaited<ReturnType<typeof buildVersion>>;

if (isMainThread)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
// A worker thread (main() above): make each version's index it is given, and say when it's done.
else
  parentPort!.on("message", (m: { i: number; work: string; id: string }) =>
    buildVersion(m.work, m.id).then(
      (r) => parentPort!.postMessage({ i: m.i, r }),
      (e) => parentPort!.postMessage({ i: m.i, error: e instanceof Error ? (e.stack ?? e.message) : String(e) }),
    ),
  );
