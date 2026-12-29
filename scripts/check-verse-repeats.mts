/**
 * Finds verses that repeat another verse where they should not: the sign of a source file in which one passage was
 * pasted over another. A full compare with the publisher's USFM cannot see this, since the fault is in the USFM too
 * (found this way: Gata' 1 Peter 3 carrying 2 Peter 3, Gowlan Luke 12 carrying Luke 13).
 *
 *   npx tsx scripts/check-verse-repeats.mts <versionId> [<versionId>...] [--root data/texts/bible] [--list]
 *
 * Two verses are a repeat when most of the shorter one's letters, in runs of 6, are also in the other. A repeat is
 * expected, and passed over, when the KJV or the WEB has it too (the Gospels' parallels, the letters to the seven
 * churches, Numbers 7), and so is a single repeat between two different Gospels. Others that have been read go in
 * data/verse-repeats-allow.json: "allow" for genuine ones, "known" for source faults already in docs/errata/.
 *
 * Fails on any remaining repeat. "Runs" (three or more repeats between the same two chapters at matching verse
 * numbers) are printed first: those are nearly always a pasted passage, while a single repeat is often two verses that
 * the translation words alike. Verses far longer than usual are listed too, for a person to read (one verse may hold
 * several renderings); they don't fail the run.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const at = args.indexOf("--root");
const base = path.resolve(ROOT, at >= 0 ? args[at + 1] : "data/texts/bible");
const list = args.includes("--list");
const ids = args.filter((a, i) => !a.startsWith("--") && !(at >= 0 && i === at + 1));
if (!ids.length) throw new Error("usage: tsx scripts/check-verse-repeats.mts <versionId>... [--root dir] [--list]");

const RUN = 6; // letters per run
const MIN = 45; // shorter verses ("Rejoice always.") are not judged
const SAME = 0.6; // share of the shorter verse found in the other
const REFERENCE_SAME = 0.3; // at this share in the KJV or WEB, the two verses really are alike

type Verse = { key: string; book: string; ch: number; v: number; grams: Set<string>; len: number };

function read(dir: string) {
  const out = new Map<string, Verse>();
  for (const book of readdirSync(dir, { withFileTypes: true })) {
    if (!book.isDirectory()) continue;
    for (const file of readdirSync(path.join(dir, book.name))) {
      const chapter = JSON.parse(readFileSync(path.join(dir, book.name, file), "utf8")) as {
        chapter: number;
        verses: { v: string; t: string; cont?: string }[];
      };
      for (const x of chapter.verses) {
        if (x.cont) continue;
        const s = x.t.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
        const grams = new Set<string>();
        for (let i = 0; i + RUN <= s.length; i++) grams.add(s.slice(i, i + RUN));
        const key = `${book.name} ${chapter.chapter}:${x.v}`;
        out.set(key, { key, book: book.name, ch: chapter.chapter, v: parseInt(x.v), grams, len: s.length });
      }
    }
  }
  return out;
}

function share(a: Set<string>, b: Set<string>) {
  const [small, large] = a.size < b.size ? [a, b] : [b, a];
  if (!small.size) return 0;
  let n = 0;
  for (const g of small) if (large.has(g)) n++;
  return n / small.size;
}

const references = ["kjv", "web"].map((id) => read(path.join(ROOT, "data", "texts", "bible", id)));
const allowFile = path.join(ROOT, "data", "verse-repeats-allow.json");
type Pairs = Record<string, string[]>;
const listed: { allow: Pairs; known: Pairs } = existsSync(allowFile)
  ? JSON.parse(readFileSync(allowFile, "utf8"))
  : { allow: {}, known: {} };
const GOSPELS = new Set(["mat", "mrk", "luk", "jhn"]);

let failed = 0;
for (const id of ids) {
  const verses = read(path.join(base, id));
  // Candidates share a run that few verses have; common phrases would pair everything with everything.
  const index = new Map<string, Verse[]>();
  for (const x of verses.values()) {
    if (x.len < MIN) continue;
    for (const g of x.grams) {
      const l = index.get(g);
      if (l) l.push(x);
      else index.set(g, [x]);
    }
  }
  const shared = new Map<Verse, Map<Verse, number>>();
  for (const l of index.values()) {
    if (l.length < 2 || l.length > 20) continue;
    for (let i = 0; i < l.length; i++)
      for (let j = i + 1; j < l.length; j++) {
        const m = shared.get(l[i]) ?? new Map<Verse, number>();
        shared.set(l[i], m);
        m.set(l[j], (m.get(l[j]) ?? 0) + 1);
      }
  }
  const found: [Verse, Verse, number][] = [];
  const ok = new Set([...(listed.allow[id] ?? []), ...(listed.known[id] ?? [])]);
  for (const [a, m] of shared)
    for (const [b, n] of m) {
      if (n / Math.min(a.grams.size, b.grams.size) < SAME / 2) continue;
      const s = share(a.grams, b.grams);
      if (s < SAME || ok.has(`${a.key}~${b.key}`) || ok.has(`${b.key}~${a.key}`)) continue;
      const real = references.some((r) => {
        const x = r.get(a.key);
        const y = r.get(b.key);
        return x && y && share(x.grams, y.grams) >= REFERENCE_SAME;
      });
      if (!real) found.push([a, b, s]);
    }

  // Runs: the same two chapters, matching verse numbers.
  const byChapters = new Map<string, [Verse, Verse, number][]>();
  for (const f of found) {
    const [a, b] = f;
    if (a.v !== b.v) continue;
    const k = `${a.book} ${a.ch} ~ ${b.book} ${b.ch}`;
    byChapters.set(k, [...(byChapters.get(k) ?? []), f]);
  }
  const runs = [...byChapters].filter(([, l]) => l.length >= 3);
  const inRun = new Set(runs.flatMap(([, l]) => l));
  // One Gospel telling what another tells is expected; a pasted passage between Gospels still shows as a run.
  const parallel = ([a, b]: [Verse, Verse, number]) => a.book !== b.book && GOSPELS.has(a.book) && GOSPELS.has(b.book);
  const singles = found.filter((f) => !inRun.has(f) && !parallel(f));

  // Far longer than the KJV's verse, allowing for how wordy this translation is as a whole.
  const kjv = references[0];
  let mine = 0;
  let theirs = 0;
  for (const x of verses.values()) {
    const k = kjv.get(x.key);
    if (k) (mine += x.len), (theirs += k.len);
  }
  const long = [...verses.values()].filter((x) => {
    const k = kjv.get(x.key);
    if (!k || !theirs) return false;
    const usual = (k.len * mine) / theirs;
    return x.len > 2.4 * usual && x.len - usual > 120;
  });

  console.log(`${id}: ${verses.size} verses; ${runs.length} run(s), ${singles.length} single repeat(s), ${long.length} very long`);
  for (const [k, l] of runs.sort())
    console.log(`  RUN ${k}: verses ${l.map(([a]) => a.v).sort((x, y) => x - y).join(", ")}`);
  for (const [a, b, s] of list ? singles : singles.slice(0, 12)) console.log(`  one ${a.key} ~ ${b.key} (${s.toFixed(2)})`);
  if (!list && singles.length > 12) console.log(`  … ${singles.length - 12} more (--list)`);
  if (long.length) console.log(`  long: ${long.map((x) => x.key).slice(0, list ? 999 : 12).join(", ")}`);
  if (runs.length || singles.length) failed++;
}
process.exit(failed ? 1 : 0);
