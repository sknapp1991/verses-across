/**
 * Echoes V2 (docs/echoes-v2.md): builds the page's three static files from the hand-made lists in data/echoes.
 *
 *   npx tsx scripts/build-echoes-v2.mts
 *     reads  data/echoes/quotations.json      [{ nt: "mat/1:23", ot: ["isa/7:14"], kind: "quote"|"allusion", note? }]
 *            data/echoes/stories-*.json        [{ id, title, group?, kind, summary, tellings, alike, differ, scholars? }]
 *     writes public/echoes/v2/quotations.json { texts: { ref: KJV text }, items: [Quote] }   (Bible refs made full)
 *            public/echoes/v2/stories.json    { texts: { verse ref: { t, n? } }, items: [Story] }
 *            public/echoes/v2/verses.json     { verse ref: 1 quotation | 2 story | 3 both }   (the verse menu's index)
 *            public/echoes/v2/rows.json       { quotes: [QuoteRow], stories: [StoryRow] }      (no texts: the page's list
 *                                             and gallery, imported by src/app/echoes/page.tsx into the server HTML)
 *
 * Texts are copied from data/texts in the version Echoes shows (src/lib/echoes.ts ECHO_VERSION), so the page shows
 * exactly the site's words without loading whole books. Any missing verse stops the build (scripts/test-echoes.mts
 * checks the same, and that these files are current).
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { ECHO_VERSION, expandRef, isRef, parseVerse, bibleOrder, quoteRows, storyRows, type Quote, type Story, type StoryGroup, type EchoIndex } from "../src/lib/echoes";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "data", "echoes");
const OUT = path.join(ROOT, "public", "echoes", "v2");

type RawVerse = { v: string; t: string; n?: string; cont?: string };
const chapters = new Map<string, Record<string, RawVerse[]> | null>();
function chapterVerses(work: string, book: string, c: number | string): RawVerse[] | null {
  const key = `${work}/${book}/${c}`;
  if (!chapters.has(key)) {
    const v = ECHO_VERSION[work];
    try {
      const f = JSON.parse(readFileSync(path.join(ROOT, "data", "texts", work, v, book, `${c}.json`), "utf8")) as { verses: RawVerse[] };
      chapters.set(key, { v: f.verses });
    } catch {
      chapters.set(key, null);
    }
  }
  return chapters.get(key)?.v ?? null;
}
/** One verse's text as the reader shows it (a verse printed inside another cell shows that cell). */
export function verseText(ref: string): RawVerse | null {
  const r = parseVerse(ref);
  if (!ECHO_VERSION[r.work]) return null;
  let v = chapterVerses(r.work, r.book, r.chapter)?.find((x) => x.v === r.verse) ?? null;
  if (v?.cont) {
    const [c, cv] = v.cont.split(":");
    v = chapterVerses(r.work, r.book, c)?.find((x) => x.v === cv) ?? null;
  }
  return v && v.t ? v : null;
}

export type RawQuote = { nt: string; ot: string[]; kind: "quote" | "allusion"; note?: string };
export type RawStory = Omit<Story, "group"> & { group?: StoryGroup };

export function readSources() {
  const quotes = JSON.parse(readFileSync(path.join(DATA, "quotations.json"), "utf8")) as RawQuote[];
  const stories: Story[] = [];
  for (const f of readdirSync(DATA).filter((x) => /^stories-.*\.json$/.test(x)).sort()) {
    const list = JSON.parse(readFileSync(path.join(DATA, f), "utf8")) as RawStory[];
    for (const s of list) stories.push({ ...s, group: s.group ?? (f === "stories-quran.json" ? "quran" : "traditions") });
  }
  return { quotes, stories };
}

const ORDER: StoryGroup[] = ["quran", "traditions", "beyond", "thomas", "repeats"];

export function build() {
  const { quotes: rawQuotes, stories: rawStories } = readSources();
  const problems: string[] = [];

  // quotations, in New Testament order
  const full = (r: string) => (r.startsWith("bible/") ? r : `bible/${r}`);
  const quotes: Quote[] = rawQuotes
    .map((q) => ({ nt: full(q.nt), ot: q.ot.map(full), kind: q.kind, ...(q.note ? { note: q.note } : {}) }))
    .sort((a, b) => bibleOrder(a.nt) - bibleOrder(b.nt) || bibleOrder(a.ot[0]) - bibleOrder(b.ot[0]))
    .map((q, i) => ({ id: `q${i + 1}`, ...q }));
  const qTexts: Record<string, string> = {};
  for (const q of quotes)
    for (const r of [q.nt, ...q.ot]) {
      if (!isRef(r)) problems.push(`quotation: bad reference ${r}`);
      const parts = expandRef(r).map(verseText);
      if (parts.some((p) => !p)) problems.push(`quotation: missing verse in ${r}`);
      else qTexts[r] = parts.map((p) => p!.t).join(" ");
    }

  // stories, by group, in the files' order
  const stories = rawStories.slice().sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group));
  const sTexts: Record<string, { t: string; n?: string }> = {};
  for (const s of stories)
    for (const t of s.tellings) {
      for (const r of [t.read, ...t.verses]) if (!isRef(r)) problems.push(`${s.id}: bad reference ${r}`);
      if (!verseText(t.read)) problems.push(`${s.id}: "read" ${t.read} is not a verse`);
      for (const r of t.verses)
        for (const one of expandRef(r)) {
          const v = verseText(one);
          if (!v) problems.push(`${s.id}: missing ${one}`);
          else sTexts[one] = v.n && v.n !== parseVerse(one).verse ? { t: v.t, n: v.n } : { t: v.t };
        }
    }

  // the verse menu's index
  const index: EchoIndex = {};
  const mark = (r: string, bit: number) => {
    for (const one of expandRef(r)) index[one] = (index[one] ?? 0) | bit;
  };
  for (const q of quotes) [q.nt, ...q.ot].forEach((r) => mark(r, 1));
  for (const s of stories) for (const t of s.tellings) t.verses.forEach((r) => mark(r, 2));
  const sortedIndex = Object.fromEntries(Object.entries(index).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

  return { quotes, qTexts, stories, sTexts, index: sortedIndex, problems };
}

export const outFiles = (b: ReturnType<typeof build>) => ({
  "quotations.json": JSON.stringify({ texts: b.qTexts, items: b.quotes }),
  "stories.json": JSON.stringify({ texts: b.sTexts, items: b.stories }),
  "verses.json": JSON.stringify(b.index),
  "rows.json": JSON.stringify({ quotes: quoteRows(b.quotes), stories: storyRows(b.stories) }),
});

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const b = build();
  if (b.problems.length) {
    console.error(b.problems.join("\n"));
    console.error(`${b.problems.length} problem(s): nothing written`);
    process.exit(1);
  }
  mkdirSync(OUT, { recursive: true });
  for (const [name, body] of Object.entries(outFiles(b))) {
    writeFileSync(path.join(OUT, name), body);
    console.log(`public/echoes/v2/${name}  ${(body.length / 1024).toFixed(1)} KB`);
  }
  const allusions = b.quotes.filter((q) => q.kind === "allusion").length;
  console.log(`${b.quotes.length} quotations (${b.quotes.length - allusions} quotes, ${allusions} allusions), ${b.stories.length} stories, ${Object.keys(b.index).length} verses indexed`);
}
