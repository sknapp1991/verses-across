/**
 * Theme pages for search (docs/seo-plan.md plan #10), all computed from the theme files, nothing written by hand:
 *  - the H1 the way people ask: "What the Bible, the Quran, the Mahabharata, the Pali Canon and 11 more
 *    traditions say about forgiveness", and the <title> topic first ("Forgiveness: what the Bible, the Quran and 13
 *    more traditions say"), from the traditions actually in that theme's passages (most passages first),
 *    each named by the text most of its passages come from;
 *  - the meta description from the theme's own one-line description;
 *  - related themes: the themes that share the most passages (then chapters, then traditions) with this one;
 *  - which themes a chapter's verses are in (the reader's "Appears in themes" line) and a work's or book's themes
 *    (landing pages), from /themes/refs.json ("bible/gen/1:3" → ["creation", …]).
 *
 * Plain functions (no React, no Next.js, no file reads), so scripts/test-seo.mts can check them.
 */
import type { Theme, ThemeSummary } from "./themes";

/** How searchers name a text ("what the Quran says"); a work not listed is named by its tradition. */
const WORK_SPEAKER: Record<string, string> = {
  bible: "the Bible",
  quran: "the Quran",
  tanakh: "the Tanakh",
  talmud: "the Talmud",
  mishnah: "the Mishnah",
  gita: "the Gita",
  mahabharata: "the Mahabharata",
  ramayana: "the Ramayana",
  vedas: "the Vedas",
  upanishads: "the Upanishads",
  tipitaka: "the Pali Canon",
  dhammapada: "the Dhammapada",
  ggs: "the Guru Granth Sahib",
  "tao-te-ching": "the Tao Te Ching",
  zhuangzi: "Zhuangzi",
  analects: "the Analects",
  mencius: "Mencius",
  "yoga-sutras": "the Yoga Sutras",
  aqdas: "the Bahá'í writings",
  "hidden-words": "the Bahá'í writings",
  gathas: "the Avesta",
  yasna: "the Avesta",
  vendidad: "the Avesta",
  yashts: "the Avesta",
  nihongi: "the Nihongi",
  kojiki: "the Kojiki",
};
const TRADITION_SPEAKER: Record<string, string> = {
  christianity: "Christian writings",
  judaism: "Jewish writings",
  islam: "Islamic writings",
  hinduism: "Hindu scripture",
  buddhism: "Buddhist scripture",
  sikhism: "the Guru Granth Sahib",
  jainism: "Jain scripture",
  zoroastrianism: "the Avesta",
  bahai: "the Bahá'í writings",
  taoism: "Taoist writings",
  confucianism: "the Confucian classics",
  shinto: "Shinto texts",
  yoga: "yoga texts",
  secular: "philosophers",
  psychology: "psychologists",
  "greco-roman": "Greek and Roman myth",
  indigenous: "Indigenous traditions",
  african: "African traditions",
  european: "European myth",
  "ancient-near-east": "ancient Near Eastern texts",
};
/** Ties (most themes have 8 passages from each big tradition) go to the traditions most searchers know. */
const LEAD = ["christianity", "islam", "hinduism", "buddhism", "judaism"];

const workOf = (ref: string) => ref.slice(0, ref.indexOf("/"));
/** "bible/gen/1:3" → "bible/gen/1" */
export const chapterOfRef = (ref: string) => ref.slice(0, ref.lastIndexOf(":"));

export type Speaker = { tradition: string; name: string; passages: number };

/** The theme's traditions, most passages first, each named the way people search for it. */
export function themeSpeakers(t: Pick<Theme, "traditions">): Speaker[] {
  const rank = (id: string) => (LEAD.includes(id) ? LEAD.indexOf(id) : LEAD.length);
  const order = new Map(t.traditions.map((tr, i) => [tr.id, i]));
  const named = t.traditions
    .filter((tr) => tr.passages.length > 0)
    .map((tr) => {
      // the best-known text with passages here, most passages first (a tie: the one with the strongest passage, listed
      // first): Christianity's passages from the Imitation of Christ and the Bible → "the Bible"; none → the tradition
      const counts = new Map<string, number>();
      for (const p of tr.passages) if (WORK_SPEAKER[workOf(p.ref)]) counts.set(workOf(p.ref), (counts.get(workOf(p.ref)) ?? 0) + 1);
      const top = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
      return { tradition: tr.id, name: (top && WORK_SPEAKER[top]) || TRADITION_SPEAKER[tr.id] || tr.name, passages: tr.passages.length };
    })
    // (counted up to the 4 a page shows at first: a tradition whose passages were hand-reviewed down to 4 isn't
    // outranked by one that kept 8 found automatically)
    .sort((a, b) => Math.min(b.passages, 4) - Math.min(a.passages, 4) || rank(a.tradition) - rank(b.tradition) || order.get(a.tradition)! - order.get(b.tradition)!);
  // one name once (two traditions named alike would read twice)
  return named.filter((s, i) => named.findIndex((x) => x.name === s.name) === i);
}

/** "forgiveness", "the golden rule", "the nature of God" (a name's own capitals inside it stay). */
export function themeTopic(name: string): string {
  const special: Record<string, string> = { "Know yourself": "knowing yourself" };
  if (special[name]) return special[name];
  return /^[A-Z][a-z]/.test(name) ? name[0].toLowerCase() + name.slice(1) : name;
}

/** "13 more traditions", or "13 more traditions and thinkers" when philosophers or psychologists are among them. */
const THINKERS = new Set(["secular", "psychology"]);
function moreLabel(rest: Speaker[]): string {
  const n = rest.length;
  const thinkers = rest.filter((s) => THINKERS.has(s.tradition)).length;
  if (n === 1) return `1 more ${thinkers ? "thinker" : "tradition"}`;
  return `${n} more ${thinkers === n ? "thinkers" : thinkers ? "traditions and thinkers" : "traditions"}`;
}

/**
 * "What the Bible, the Quran, the Mahabharata and 12 more traditions say about forgiveness": `shown` names (3 or 4),
 * then how many more traditions; one name alone "says".
 */
export function themeQueryTitle(t: Pick<Theme, "traditions" | "name">, shown = 4): string {
  const speakers = themeSpeakers(t);
  const named = speakers.slice(0, shown).map((s) => s.name);
  const more = speakers.length - named.length;
  const topic = themeTopic(t.name);
  if (!named.length) return `${t.name} across the world's scriptures`;
  if (named.length === 1 && !more) return `What ${named[0]} says about ${topic}`;
  const list = more ? [...named, moreLabel(speakers.slice(named.length))] : named;
  return `What ${list.slice(0, -1).join(", ")} and ${list[list.length - 1]} say about ${topic}`;
}

/**
 * The <title>: the topic first, then the question, as many names (up to 3) as fit in `max` characters (search results
 * show about 60): "Forgiveness: what the Bible, the Quran and 13 more traditions say". One name always.
 */
export function themeSearchTitle(t: Pick<Theme, "traditions" | "name">, max = 65): string {
  const speakers = themeSpeakers(t);
  if (!speakers.length) return `${t.name} across the world's scriptures`;
  const make = (k: number) => {
    const named = speakers.slice(0, k).map((s) => s.name);
    const more = speakers.length - named.length;
    if (named.length === 1 && !more) return `${t.name}: what ${named[0]} says`;
    const list = more ? [...named, moreLabel(speakers.slice(named.length))] : named;
    return `${t.name}: what ${list.slice(0, -1).join(", ")} and ${list[list.length - 1]} say`;
  };
  for (let k = Math.min(3, speakers.length); k > 1; k--) if (make(k).length <= max) return make(k);
  return make(1);
}

/**
 * The meta description: the theme's own one-line description (written with AI, as the themes page says), then
 * what the page holds; about 160 characters at most.
 */
export function themeMetaDescription(s: Pick<ThemeSummary, "text" | "side" | "traditions" | "books">, t: Pick<Theme, "traditions" | "books"> | null): string {
  const text = s.text.trim().replace(/\s+/g, " ");
  const tails =
    s.side === "library"
      ? (() => {
          const k = t?.books.length ?? s.books;
          return [` A passage from each of ${k} classic ${k === 1 ? "book" : "books"}, side by side. Free, no ads.`, ` Passages from ${k} classic ${k === 1 ? "book" : "books"}.`, ""];
        })()
      : (() => {
          const k = t?.traditions.length ?? s.traditions;
          const tr = `${k} ${k === 1 ? "tradition" : "traditions"}`;
          return [` Passages from the scriptures of ${tr}, side by side. Free, no ads.`, ` Passages from ${tr}, side by side.`, ` From ${tr}.`, ""];
        })();
  for (const tail of tails) if ((text + tail).length <= 160) return text + tail;
  return `${text.slice(0, 157).replace(/\s+\S*$/, "")}…`;
}

/* ---------- related themes ---------- */

export type ThemeShape = { id: string; refs: readonly string[]; groups: readonly string[] };

/** A theme's passages and its traditions (or, for a Library theme, its books' works), for relatedThemes. */
export const themeShape = (t: Pick<Theme, "id" | "traditions" | "books">): ThemeShape => ({
  id: t.id,
  refs: [...t.traditions.flatMap((tr) => tr.passages.map((p) => p.ref)), ...t.books.flatMap((b) => b.passages.map((p) => p.ref))],
  groups: [...t.traditions.map((tr) => tr.id), ...t.books.map((b) => b.work)],
});

/**
 * The `k` themes most like this one: the same passages count most, then passages from the same chapters, then the
 * same traditions (Jaccard). Ties: the order of `all` (the themes index). Only themes from `all` (one site's).
 */
export function relatedThemes(all: readonly ThemeShape[], id: string, k = 5): string[] {
  const me = all.find((t) => t.id === id);
  if (!me) return [];
  const refs = new Set(me.refs);
  const chapters = new Set(me.refs.map(chapterOfRef));
  const groups = new Set(me.groups);
  const scored = all
    .filter((t) => t.id !== id)
    .map((t, i) => {
      const shared = new Set(t.refs.filter((r) => refs.has(r))).size;
      const sharedCh = new Set(t.refs.map(chapterOfRef).filter((c) => chapters.has(c))).size;
      const g = new Set(t.groups);
      const inter = [...g].filter((x) => groups.has(x)).length;
      const union = new Set([...g, ...groups]).size || 1;
      return { id: t.id, i, score: shared * 3 + sharedCh + inter / union };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i);
  return scored.slice(0, k).map((x) => x.id);
}

/* ---------- themes of a chapter, a book, a work ---------- */

export type ThemeRefs = Record<string, string[]>;

/**
 * Theme passage counts by chapter ("bible/jhn/3"), book ("bible/jhn") and work ("bible"), built once per refs file
 * (kept with it for the life of the server instance: the reader asks on every chapter, the landing pages per book).
 */
const indexes = new WeakMap<ThemeRefs, Map<string, Map<string, number>>>();
function refIndex(refs: ThemeRefs): Map<string, Map<string, number>> {
  let idx = indexes.get(refs);
  if (idx) return idx;
  idx = new Map();
  for (const [ref, ids] of Object.entries(refs)) {
    const chapter = chapterOfRef(ref);
    const book = chapter.slice(0, chapter.lastIndexOf("/"));
    const work = book.slice(0, book.indexOf("/"));
    for (const key of [chapter, book, work]) {
      const m = idx.get(key) ?? new Map<string, number>();
      idx.set(key, m);
      for (const id of ids) m.set(id, (m.get(id) ?? 0) + 1);
    }
  }
  indexes.set(refs, idx);
  return idx;
}

function ranked(counts: Map<string, number> | undefined, allowed: ReadonlySet<string>, order: readonly string[]): { id: string; passages: number }[] {
  const at = new Map(order.map((id, i) => [id, i]));
  return [...(counts ?? [])]
    .filter(([id]) => allowed.has(id))
    .map(([id, passages]) => ({ id, passages }))
    .sort((a, b) => b.passages - a.passages || (at.get(a.id) ?? 0) - (at.get(b.id) ?? 0));
}

/** Themes with passages in a book ("bible/jhn/") or a work ("bible/"), most first. */
export function themesUnder(refs: ThemeRefs, prefix: string, allowed: ReadonlySet<string>, order: readonly string[]): { id: string; passages: number }[] {
  return ranked(refIndex(refs).get(prefix.replace(/\/$/, "")), allowed, order);
}

/** A chapter's themes ("bible/jhn/3"), most verses first. */
export function chapterThemes(refs: ThemeRefs, chapter: string, allowed: ReadonlySet<string>, order: readonly string[]): { id: string; passages: number }[] {
  return ranked(refIndex(refs).get(chapter), allowed, order);
}
