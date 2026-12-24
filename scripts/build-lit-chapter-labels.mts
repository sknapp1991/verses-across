/**
 * The Library's chapter labels: each book's own name for each of its chapter files ("Letter 1", "Chapter 1",
 * "Preface"), so the site can say "Frankenstein, Chapter 1" where it used to say "Frankenstein 5" (the file
 * number, which is off by the front matter in 228+ books; user test Dec 23, H2). URLs keep the file numbers.
 *
 * Read from the first edition's chapter files (their "title") and data/story-start.json (where front matter ends).
 * Small enough for the client bundle (named chapters are counted, not spelled out: the reader shows their names).
 *
 * Compact form, decoded in src/lib/catalog.ts (chapterLabel): { "<work>": Segment[] } where a Segment is a label
 * string, or [template, first, count] = template with "#" replaced by first..first+count-1 ("" = "<book> n").
 *
 *   npx tsx scripts/build-lit-chapter-labels.mts        → data/lit-chapter-labels.json (committed)
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const lit = JSON.parse(readFileSync(path.join(ROOT, "data", "literature-catalog.json"), "utf8")) as {
  books: [string, string, string, number, [number, ...unknown[]][]][];
};

type Segment = string | [template: string, first: number, count: number];

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 };
function roman(s: string): number | null {
  if (!/^[IVXLC]+$/.test(s)) return null;
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const a = ROMAN[s[i]];
    const b = ROMAN[s[i + 1]] ?? 0;
    n += a < b ? -a : a;
  }
  return n > 0 && n < 400 ? n : null;
}
/** "Chapter IV" / "Book II — Chapter IX." → "Chapter 4" / "Book 2 — Chapter 9" (the reader still shows the book's own heading). */
const KEYWORD = /\b(chapter|chap\.?|book|part|letter|canto|act|scene|section|volume|vol\.?|stave|lecture|essay|sermon|article|fit|fytte|story|tale|day|night|epistle|ode|psalm|sonnet)\s+([IVXLC]+)\b\.?/gi;
export const arabic = (label: string) => label.replace(KEYWORD, (all, k: string, r: string) => (roman(r) ? `${k} ${roman(r)}` : all)).trim();

/** "Part 2 — Chapter 14" → ["Part 2 — Chapter #", 14]: the last number becomes the run's slot. */
function split(label: string): [string, number] | null {
  const m = /^(.*?)(\d+)(\D*)$/.exec(label);
  // the number ends the label ("Chapter 3", "Letter 4.", "Chapter 2 (part 1)"), and words come before it
  if (!m || m[2].length > 5 || label.includes("#") || !/^[\s.:)\]]*$/.test(m[3]) || !/[A-Za-z]/.test(m[1]) || m[1].length > 60) return null;
  return [`${m[1]}#${m[3]}`, Number(m[2])];
}

/**
 * Leading files that are front matter even when data/story-start.json doesn't list the book (it leaves out books
 * whose story starts inside a preface; for labels a "Preface" is still a preface).
 */
const FRONT =
  /^(the )?(author.?s.? |translator.?s.? |editor.?s.? |publisher.?s.? |transcriber.?s.? )?(preface|foreword|introduction|introductory( note)?|prefatory note|note|dedication|advertisement|to the reader|contents|table of contents|opening pages|etymology|extracts\b|apologue)/i;
/** Books whose "Introduction" is the author's own first chapter (Wells numbers it I). */
const COUNTS_FROM_ONE = new Set(["lit-time-machine"]);

/**
 * One book's labels. Front matter keeps its own titles ("Preface", "Introduction (part 2)"). In the book itself, when
 * the titles are numbered ("Chapter 1", "Letter 4", "Book 2 · Chapter 3") they are kept; when they are names
 * ("Loomings") the chapters are counted from where the book begins: ["", k, count] = "<book> k", so Moby-Dick's
 * "Loomings" is "Moby-Dick 1", not 3.
 */
export function encode(labels: (string | null)[], start: number, work = ""): Segment[] {
  const out: Segment[] = [];
  let front = Math.max(0, start - 1);
  if (!COUNTS_FROM_ONE.has(work)) while (front < Math.min(labels.length - 1, 8) && FRONT.test(labels[front] ?? "")) front++;
  const body = labels.slice(front).map((l) => (l === null ? null : arabic(l)));
  const numbered = body.filter((l) => l !== null && split(l)).length >= 0.8 * body.length;
  const push = (template: string, n: number) => {
    const last = out[out.length - 1];
    if (Array.isArray(last) && last[0] === template && last[1] + last[2] === n) last[2]++;
    else out.push([template, n, 1]);
  };
  // "CONCLUSION" → "Conclusion"; long titles cut at a word
  const short = (raw: string) => {
    const l = /[a-z]/.test(raw) || !/[A-Z]{3}/.test(raw) ? raw : raw.toLowerCase().replace(/(^|[\s(“"‘'-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
    return l.length > 60 ? `${l.slice(0, 57).replace(/\s+\S*$/, "")}…` : l;
  };
  labels.forEach((raw, i) => {
    if (i < front) {
      const s = raw === null ? null : split(raw);
      if (s) push(s[0], s[1]);
      else out.push(raw === null ? `Part ${i + 1}` : short(raw));
      return;
    }
    const l = body[i - front];
    const s = numbered && l !== null ? split(l) : null;
    if (s) push(s[0], s[1]);
    else if (numbered && l) out.push(short(l));
    else push("", i + 1 - front);
  });
  // single-item runs of an own label read better as plain strings
  return out.map((x) => (Array.isArray(x) && x[2] === 1 && x[0] !== "" ? x[0].replace("#", String(x[1])) : x));
}

const tidy = (t: unknown): string | null => {
  if (typeof t !== "string") return null;
  const s = t.replace(/\s+/g, " ").trim();
  return s ? s : null;
};

const starts = JSON.parse(readFileSync(path.join(ROOT, "data", "story-start.json"), "utf8")) as Record<string, [number, ...unknown[]]>;
const out: Record<string, Segment[]> = {};
let files = 0;
let missing = 0;
let same = 0;
for (const [work, book, , chapters, editions] of lit.books) {
  const gid = editions[0]?.[0];
  if (!gid) continue;
  const labels: (string | null)[] = [];
  for (let c = 1; c <= chapters; c++) {
    const f = path.join(ROOT, "data", "texts", work, `pg${gid}`, book, `${c}.json`);
    let title: string | null = null;
    try {
      // the title sits near the top: read the head only (some chapters are large)
      const head = readFileSync(f, "utf8").slice(0, 2000);
      const m = /"title":("(?:[^"\\]|\\.)*")/.exec(head);
      title = m ? tidy(JSON.parse(m[1])) : null;
    } catch {
      missing++;
    }
    labels.push(title);
    files++;
  }
  const enc = encode(labels, starts[`${work}/${book}`]?.[0] ?? 1, work);
  // "<book> 1".."<book> N": what the site said anyway, so the book needs no entry
  if (enc.length === 1 && Array.isArray(enc[0]) && enc[0][0] === "" && enc[0][1] === 1) {
    same++;
    continue;
  }
  out[work] = enc;
}

const file = path.join(ROOT, "data", "lit-chapter-labels.json");
const json = `{\n${Object.entries(out)
  .map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`)
  .join(",\n")}\n}\n`;
writeFileSync(file, json);
console.log(`${Object.keys(out).length} books labelled (${same} need none), ${files} chapter files (${missing} unreadable) → data/lit-chapter-labels.json (${(json.length / 1024).toFixed(0)} KB)`);
