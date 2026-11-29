// Helper for scripts/tts/librivox-nightly.sh (the LibriVox nightly batch): queue, state, time windows, gates.
// Plain Node, no packages. Each command prints one short answer the shell script reads.
//
//   node scripts/tts/librivox-nightly.mjs next                    # the next book: set, version, book, title, chapters, hours, lv_id, queue (tab-separated)
//   node scripts/tts/librivox-nightly.mjs stale                   # books left "running"/"stopped" by a run that died (set, status)
//   node scripts/tts/librivox-nightly.mjs waiting                 # books that passed the gate but aren't uploaded yet (set, version)
//   node scripts/tts/librivox-nightly.mjs estimate <set>          # minutes the book should take (measured rate once there is one)
//   node scripts/tts/librivox-nightly.mjs plan <minutes> <deadline-epoch>   # "go" | "wait <seconds> <why>" | "stop <why>" | "skip <why>"
//   node scripts/tts/librivox-nightly.mjs quiet [--margin <min>]  # prints the quiet window we're in (or about to be in), else nothing
//   node scripts/tts/librivox-nightly.mjs heavy <heavy-jobs.md>   # other sessions' lines in heavy-jobs.md (ours excluded)
//   node scripts/tts/librivox-nightly.mjs solo <set>              # readers in the downloaded project (items.json): count and names
//   node scripts/tts/librivox-nightly.mjs gate <set>              # "pass|fail <chapters passed> <chapters> <paragraph %>" from lit-report.csv
//   node scripts/tts/librivox-nightly.mjs uploadcheck <prefix>    # reads `upload.ts --dry-run --list` on stdin: "ok <n>" | "abort <why>"
//   node scripts/tts/librivox-nightly.mjs keys <version>          # first and last chapter keys of the book (for the R2 checks)
//   node scripts/tts/librivox-nightly.mjs items <set>             # archive.org item folders of the raw download (to delete)
//   node scripts/tts/librivox-nightly.mjs size <version>          # MB of the cut chapters (.cache-audio/<version>/librivox)
//   node scripts/tts/librivox-nightly.mjs bump <set> <key>        # counter + 1 in the book's state (interrupts); prints it
//   node scripts/tts/librivox-nightly.mjs record <set> key=value… # merge into data/raw/librivox/nightly-state.json
//   node scripts/tts/librivox-nightly.mjs log <set>               # append the book's line to data/raw/librivox/nightly-log.md
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync, appendFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const CACHE = path.join(ROOT, ".cache-audio");
const LIT = path.join(ROOT, "scripts", "tts", "librivox-lit.json");
// (LIBRIVOX_STATE / LIBRIVOX_LOG: a test copy, used by scripts/tts/librivox-nightly.test.sh)
const STATE = process.env.LIBRIVOX_STATE || path.join(ROOT, "data", "raw", "librivox", "nightly-state.json");
const LOG = process.env.LIBRIVOX_LOG || path.join(ROOT, "data", "raw", "librivox", "nightly-log.md");
const CATALOG = path.join(ROOT, "data", "literature-catalog.json");
export const OURS = "VA Claude (LibriVox nightly)";
export const GATE = 0.85; // a chapter passes with 85%+ of its paragraphs heard; a book passes with 85%+ of its chapters passing

/** Quiet windows (HOUSE-RULES section 3): [day filter, start "HH:MM", end "HH:MM"]. Day: 0 = Sunday. */
const QUIET = [
  [() => true, "02:45", "04:30", "nightly backups"],
  [() => true, "20:45", "21:30", "reserved evening window"],
  [(d) => d === 6, "09:00", "12:00", "reserved Saturday window"],
  [(d) => d >= 1 && d <= 5, "09:25", "09:35", "reserved morning window"],
  [(d) => d >= 1 && d <= 5, "15:55", "16:05", "reserved afternoon window"],
];

export const readJSON = (p, fallback) => {
  try {
    return JSON.parse(readFileSync(p, "utf8"));
  } catch {
    return fallback;
  }
};
export const queue = () => readJSON(LIT, []).filter((x) => x.queue).sort((a, b) => a.queue - b.queue);
export const pilot = () => readJSON(LIT, []).filter((x) => !x.queue);
export const state = () => readJSON(STATE, { books: {} });
const bookOf = (work) => readJSON(CATALOG, { books: [] }).books.find((b) => b[0] === work)?.[1];

/** Minutes per hour of audio, measured over the books done so far (null until there are 3). */
export function measuredRate(st = state()) {
  const done = Object.values(st.books).filter((b) => b.status === "done" && b.minutes > 0 && b.hours > 0);
  if (done.length < 3) return null;
  return done.reduce((s, b) => s + b.minutes, 0) / done.reduce((s, b) => s + b.hours, 0);
}
/** Estimated minutes for one book: download + faster-whisper align + trim intros + word times + upload. The default
 * comes from the Nov 28 Alice test (2.8 h of audio aligned in 4.5 min) with room to spare for the other steps. */
export function estimate(x, st = state()) {
  const rate = measuredRate(st);
  return Math.ceil(rate ? 1.25 * rate * x.hours + 2 : 3 + 2.5 * x.hours + 0.1 * x.chapters);
}

function windowsAround(now) {
  const out = [];
  for (let d = -1; d <= 1; d++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
    for (const [ok, a, z, why] of QUIET) {
      if (!ok(day.getDay())) continue;
      const at = (hm) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), +hm.slice(0, 2), +hm.slice(3)).getTime();
      out.push({ start: at(a), end: at(z), why: `${why} ${a}-${z}` });
    }
  }
  return out.sort((p, q) => p.start - q.start);
}

/** Can a book of `minutes` start now and finish before the deadline without touching a quiet window? */
export function plan(minutes, deadline, now = Date.now()) {
  const night = (deadline - now) / 60000;
  if (minutes > 7 * 60) return `skip needs about ${minutes} min, longer than any night`;
  if (now >= deadline) return "stop past the window end";
  const finish = now + minutes * 60000;
  if (finish > deadline) return `stop needs about ${minutes} min, only ${Math.max(0, Math.floor(night))} min left before the window end`;
  const hit = windowsAround(new Date(now)).find((w) => w.start < finish && w.end > now);
  if (hit) {
    if (hit.end + minutes * 60000 > deadline) return `stop ${hit.why} and then not enough time left`;
    return `wait ${Math.ceil((hit.end - now) / 1000) + 30} ${hit.why}`;
  }
  return "go";
}

/** The quiet window we're in, or will be within `margin` minutes. */
export function quiet(margin = 0, now = Date.now()) {
  const w = windowsAround(new Date(now)).find((x) => x.start - margin * 60000 <= now && now < x.end);
  return w ? w.why : "";
}

function litReport(set) {
  const p = path.join(CACHE, "lit-report.csv");
  if (!existsSync(p)) return [];
  return readFileSync(p, "utf8")
    .split(/\r?\n/)
    .slice(1)
    .filter((l) => l.startsWith(set + ","))
    .map((l) => {
      const [, version, book, chapter, heard, paragraphs, share, seconds, status] = l.split(",");
      return { version, book, chapter: +chapter, heard: +heard, paragraphs: +paragraphs, share: +share, seconds: +seconds, status };
    });
}

export function gate(x) {
  const rows = litReport(x.set ?? x.work);
  const byCh = new Map(rows.map((r) => [r.chapter, r]));
  let passed = 0;
  for (let c = 1; c <= x.chapters; c++) {
    const r = byCh.get(c);
    if (r && r.status === "cut" && r.share >= GATE) passed++;
  }
  const heard = rows.reduce((s, r) => s + r.heard, 0);
  const paras = rows.reduce((s, r) => s + r.paragraphs, 0);
  const pct = paras ? (100 * heard) / paras : 0;
  return { ok: x.chapters > 0 && passed / x.chapters >= GATE, passed, total: x.chapters, pct: Math.round(pct * 10) / 10 };
}

function dirSizeMB(p) {
  let n = 0;
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const q = path.join(d, e.name);
      if (e.isDirectory()) walk(q);
      else n += statSync(q).size;
    }
  };
  if (existsSync(p)) walk(p);
  return Math.round(n / 1e5) / 10;
}

function find(set) {
  const x = queue().find((q) => (q.set ?? q.work) === set);
  if (!x) {
    console.error(`not in the queue: ${set}`);
    process.exit(2);
  }
  return x;
}

function main() {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === "next") {
    const st = state();
    const only = args[0];
    const skip = new Set(["done", "failed", "awaiting-upload", "too-long"]);
    const x = queue().find((q) => (only ? (q.set ?? q.work) === only : !skip.has(st.books[q.work]?.status)));
    if (!x) return;
    console.log([x.set ?? x.work, x.version, bookOf(x.work) ?? "", x.title, x.chapters, x.hours, x.lv_id, x.queue, st.books[x.work]?.status ?? "queued"].join("\t"));
  } else if (cmd === "stale") {
    const st = state();
    for (const q of queue()) if (["running", "stopped"].includes(st.books[q.work]?.status)) console.log(`${q.set ?? q.work}\t${st.books[q.work].status}`);
  } else if (cmd === "waiting") {
    const st = state();
    for (const q of queue()) if (st.books[q.work]?.status === "awaiting-upload" && st.books[q.work]?.reason !== "--no-upload") console.log(`${q.set ?? q.work}	${q.version}`);
  } else if (cmd === "estimate") {
    console.log(estimate(find(args[0])));
  } else if (cmd === "plan") {
    console.log(plan(+args[0], +args[1] * 1000));
  } else if (cmd === "quiet") {
    const i = args.indexOf("--margin");
    const q = quiet(i >= 0 ? +args[i + 1] : 0);
    if (q) console.log(q);
  } else if (cmd === "heavy") {
    const t = existsSync(args[0]) ? readFileSync(args[0], "utf8") : "";
    for (const l of t.split(/\r?\n/)) {
      const s = l.trim();
      if (!s.startsWith("|") || /^\|\s*Session\s*\|/.test(s) || /^\|[\s|:-]+\|?$/.test(s) || s.includes(OURS)) continue;
      console.log(s);
    }
  } else if (cmd === "solo") {
    const items = readJSON(path.join(CACHE, `librivox-${args[0]}`, "items.json"), []);
    const readers = [...new Set(items.flatMap((i) => i.readers ?? []))];
    console.log(`${readers.length}\t${readers.join("; ")}`);
  } else if (cmd === "gate") {
    const g = gate(find(args[0]));
    console.log(`${g.ok ? "pass" : "fail"} ${g.passed} ${g.total} ${g.pct}`);
  } else if (cmd === "uploadcheck") {
    // Every key must be under the book's prefix and new (never sent before: uploaded.json has no entry for it).
    const prefix = args[0];
    const lines = readFileSync(0, "utf8").split(/\r?\n/).filter((l) => l.startsWith("UPLOAD "));
    const foreign = lines.filter((l) => !l.split(" ")[2].startsWith(prefix));
    const over = lines.filter((l) => l.split(" ")[1] !== "new");
    if (!lines.length) console.log("abort nothing to upload");
    else if (foreign.length) console.log(`abort ${foreign.length} files outside ${prefix} are waiting to upload (first: ${foreign[0].split(" ")[2]})`);
    else if (over.length) console.log(`abort ${over.length} files would overwrite earlier uploads (first: ${over[0].split(" ")[2]})`);
    else console.log(`ok ${lines.length}`);
  } else if (cmd === "keys") {
    const x = queue().find((q) => q.version === args[0]) ?? find(args[0]);
    const book = bookOf(x.work);
    const dir = path.join(CACHE, x.version, "librivox", book);
    const chs = (existsSync(dir) ? readdirSync(dir) : []).filter((f) => f.endsWith(".mp3")).map((f) => parseInt(f, 10)).sort((a, b) => a - b);
    const first = chs[0] ?? 1;
    const last = chs[chs.length - 1] ?? x.chapters;
    console.log(`${x.version}/librivox/${book}/${first}.json ${x.version}/librivox/${book}/${first}.mp3 ${x.version}/librivox/${book}/${last}.mp3`);
  } else if (cmd === "items") {
    const items = readJSON(path.join(CACHE, `librivox-${args[0]}`, "items.json"), []);
    for (const i of items) if (i.ia && /^[\w.-]+$/.test(i.ia)) console.log(i.ia);
  } else if (cmd === "size") {
    console.log(dirSizeMB(path.join(CACHE, args[0], "librivox")));
  } else if (cmd === "bump") {
    // bump <set> <key>: add 1 to a counter in the book's state (e.g. interrupts) and print the new value
    const x = find(args[0]);
    const st = state();
    const b = (st.books[x.work] ??= { title: x.title, version: x.version, lv_id: x.lv_id, reader: x.reader, url: x.url, chapters: x.chapters, hours: x.hours });
    b[args[1]] = (+b[args[1]] || 0) + 1;
    b.updated = new Date().toISOString();
    writeFileSync(STATE, JSON.stringify(st, null, 1));
    console.log(b[args[1]]);
  } else if (cmd === "record") {
    const x = find(args[0]);
    const st = state();
    const b = (st.books[x.work] ??= { title: x.title, version: x.version, lv_id: x.lv_id, reader: x.reader, url: x.url, chapters: x.chapters, hours: x.hours });
    for (const kv of args.slice(1)) {
      const i = kv.indexOf("=");
      const k = kv.slice(0, i);
      const v = kv.slice(i + 1);
      b[k] = v !== "" && !isNaN(+v) && !/^0\d/.test(v) ? +v : v;
    }
    b.updated = new Date().toISOString();
    writeFileSync(STATE, JSON.stringify(st, null, 1));
  } else if (cmd === "log") {
    const x = find(args[0]);
    const b = state().books[x.work] ?? {};
    if (!existsSync(LOG))
      writeFileSync(LOG, "# LibriVox nightly log\n\n| Finished | Book | Status | Chapters passed | Paragraphs heard | Word-timed | Hours | MB | Minutes | Note |\n|---|---|---|---|---|---|---|---|---|---|\n");
    const when = new Date().toLocaleString("sv-SE").slice(0, 16);
    const cell = (v) => String(v ?? "").replace(/\|/g, "/");
    appendFileSync(LOG, `| ${when} | ${cell(x.title)} (${x.version}) | ${cell(b.status)} | ${cell(b.chapters_passed ?? "")}/${x.chapters} | ${cell(b.paragraph_pct ?? "")}% | ${cell(b.word_pct ?? "")}% | ${x.hours} | ${cell(b.mb ?? "")} | ${cell(b.minutes ?? "")} | ${cell(b.reason ?? "")} |\n`);
  } else {
    console.error("unknown command; see the top of this file");
    process.exit(2);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
