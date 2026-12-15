/**
 * What the helper's tools do in the Worker (src/app/api/ask/route.ts): the three server tools (search, a passage,
 * the catalog) and the checking/resolving of client actions before they go to the browser. Everything reads the
 * site's own data: the catalog, and the static text and search files (public/texts, public/search), through
 * `readAsset` (the ASSETS binding on Cloudflare; a stub in scripts/test-helper.mts).
 *
 * Tool results are short (a few hundred words at most): they go back into the conversation, so long ones cost tokens
 * on every later step.
 */
import { booksOfWork, catalog, chapterTitle, DEFAULT_VERSIONS, findBook, getVersion, sideOfWork, versionsForWork, type BookRef } from "../catalog";
import { findRefs } from "../refs";
import { getLanguage } from "../languages";
import { normalizeWord, RAW_WORD, shardFile, type SearchMeta, type SearchShard } from "../search-text";
import { SITE_SIDE } from "../site";
import themes from "../../../data/themes.json";
import articles from "../../../public/articles/index.json";
import type { HelperAction } from "./protocol";
import { safeInternalPath, type ToolInput } from "./tools";
import type { PageContext } from "./prompt";

/** Reads one static JSON file by its site path ("/texts/bible/kjv/jhn.json"); null when missing. */
export type ReadAsset = (rel: string) => Promise<unknown | null>;
export type ToolCtx = { readAsset: ReadAsset; page?: PageContext | null };
export type ToolOutcome = { text: string; isError?: boolean; action?: HelperAction; line?: string; status?: string };

type BookFile = { chapters: Record<string, { verses: { v: string; t: string; cont?: string }[]; title?: string }> };

const MAX_RESULT = 3500;
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const lc = (s: string) => s.toLowerCase().trim();

/* ---------- names → ids ---------- */

const onThisSite = (work: string) => sideOfWork(work) === SITE_SIDE;
const WORKS = catalog.works.filter((w) => onThisSite(w.id) && booksOfWork(w.id).length > 0);

/** A work from its id or name ("bible", "Quran", "the Gita"); undefined when unknown. */
export function resolveWork(q: string | undefined): string | undefined {
  if (!q) return undefined;
  const n = lc(q).replace(/^the\s+/, "");
  return (
    WORKS.find((w) => w.id === n)?.id ??
    WORKS.find((w) => lc(w.name) === n)?.id ??
    WORKS.find((w) => lc(w.name).includes(n) || n.includes(lc(w.name)))?.id ??
    findRefs(`${titleCase(n)} 1`)[0]?.ref.work
  );
}
const titleCase = (s: string) => s.replace(/(^|\s)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());

/**
 * A chapter from a book name or id ("John", "jhn", "1 Corinthians", "Surah"), in the named work, or the reader's
 * work when the name is in several (Genesis: Bible and Tanakh). Null when unknown or the chapter is out of range.
 */
export function resolveRef(book: string, chapter: number, work?: string, preferWork?: string): BookRef | null {
  const w = resolveWork(work);
  const id = lc(book).replace(/\s+/g, "");
  const tryIn = (wk: string) => {
    const list = booksOfWork(wk);
    return list.find((b) => b.id === id) ?? list.find((b) => lc(b.name) === lc(book)) ?? list.find((b) => lc(b.name).startsWith(lc(book)));
  };
  let found: { work: string; book: string } | null = null;
  // the named work, then the one the reader has open (Genesis in the Tanakh is "Genesis · Bereshit"), then any
  for (const wk of [w, w ? undefined : preferWork]) {
    if (found || !wk || !onThisSite(wk)) continue;
    const b = tryIn(wk);
    if (b) found = { work: wk, book: b.id };
  }
  if (!found) {
    const r = findRefs(`${titleCase(book.trim())} ${chapter}`, w ?? preferWork)[0];
    if (r && onThisSite(r.ref.work)) found = { work: r.ref.work, book: r.ref.book };
  }
  if (!found) return null;
  const entry = findBook(found.work, found.book);
  if (!entry?.chapters || chapter < 1 || chapter > entry.chapters) return null;
  return { ...found, chapter };
}

/** One reference written out ("John 3", "Surah 2:255") → a chapter; null when it isn't one. */
export function resolveRefText(text: string, preferWork?: string): BookRef | null {
  const r = findRefs(titleCase(text.trim()), preferWork)[0];
  if (r && onThisSite(r.ref.work)) return r.ref;
  const m = /^(.+?)\s+(\d{1,4})(?:[:.]\d+.*)?$/.exec(text.trim());
  return m ? resolveRef(m[1], Number(m[2]), undefined, preferWork) : null;
}

export const refLabel = (r: BookRef, verse?: string) => `${chapterTitle(findBook(r.work, r.book), r.chapter, r.book)}${verse ? `:${verse}` : ""}`;

/**
 * Version ids for a work: the ones named (ids or abbreviations), else the reader's (when they're reading that work),
 * else the work's defaults. Unknown names are reported back.
 */
export function resolveVersions(work: string, named: string[] | undefined, page?: PageContext | null): { ids: string[]; unknown: string[] } {
  const all = versionsForWork(work);
  if (named?.length) {
    const ids: string[] = [];
    const unknown: string[] = [];
    for (const n of named) {
      const squash = (s: string) => lc(s).replace(/[\s.-]+/g, "");
      const v = all.find((x) => x.id === lc(n)) ?? all.find((x) => squash(x.abbr) === squash(n)) ?? all.find((x) => lc(getLanguage(x.language).name) === lc(n));
      if (!v) unknown.push(n);
      else if (!ids.includes(v.id)) ids.push(v.id);
    }
    return { ids, unknown };
  }
  const mine = page?.work === work ? (page.versions ?? []).map((v) => v.id).filter((id) => all.some((x) => x.id === id)) : [];
  return { ids: mine.length ? mine : (DEFAULT_VERSIONS[work] ?? all.slice(0, 1).map((v) => v.id)), unknown: [] };
}
const abbr = (id: string) => getVersion(id)?.abbr ?? id;

/* ---------- get_passage ---------- */

function inRange(v: string, range?: string) {
  if (!range) return true;
  const [a, b] = range.split(/\s*[-–]\s*/).map((x) => parseInt(x, 10));
  const n = parseInt(v, 10);
  return b ? n >= a && n <= b : n === a;
}

export async function getPassage(input: ToolInput<"get_passage">, ctx: ToolCtx): Promise<ToolOutcome> {
  const ref = resolveRef(input.book, input.chapter, input.work, ctx.page?.work);
  if (!ref) return { text: `No chapter "${input.book} ${input.chapter}" on this site. Check the book name (catalog_lookup) and chapter number.`, isError: true };
  const { ids, unknown } = resolveVersions(ref.work, input.versions, ctx.page);
  const lines: string[] = [`${refLabel(ref)}${input.verses ? `:${input.verses}` : ""}`];
  if (unknown.length) lines.push(`(Not available for this work: ${unknown.join(", ")}.)`);
  const budget = Math.floor(MAX_RESULT / Math.max(1, Math.min(ids.length, 3)));
  for (const id of ids.slice(0, 3)) {
    const book = (await ctx.readAsset(`/texts/${ref.work}/${id}/${ref.book}.json`)) as BookFile | null;
    const ch = book?.chapters?.[String(ref.chapter)];
    if (!ch) {
      lines.push(`${abbr(id)}: (not in this version)`);
      continue;
    }
    const text = ch.verses
      .filter((v) => v.t && !v.cont && inRange(v.v, input.verses))
      .map((v) => `${v.v} ${v.t}`)
      .join(" ");
    lines.push(`${abbr(id)} (${getLanguage(getVersion(id)?.language ?? "en").name}): ${text ? cut(text, budget) : "(no such verses)"}`);
  }
  return { text: lines.join("\n"), status: `Reading ${refLabel(ref)}…` };
}

/* ---------- search_texts (the same index and word rules as the app's Search, src/lib/search.ts) ---------- */

type Term = { word: string; prefix: boolean };
export function parseTerms(q: string): Term[] {
  const terms: Term[] = [];
  for (const part of q.split(/\s+/)) {
    const prefix = part.endsWith("*");
    for (const m of part.matchAll(RAW_WORD)) {
      const word = normalizeWord(m[0]);
      if (word && !terms.some((t) => t.word === word)) terms.push({ word, prefix: false });
    }
    if (prefix && terms.length) terms[terms.length - 1].prefix = true;
  }
  return terms.slice(0, 6);
}

function shardsFor(meta: SearchMeta, word: string, prefix: boolean): string[] {
  let best: string | null = null;
  for (const s of meta.shards) if (word.startsWith(s) && s.length > (best?.length ?? -1)) best = s;
  if (!prefix) return best !== null ? [best] : [];
  const longer = meta.shards.filter((s) => s.startsWith(word) && s !== best);
  return (best !== null ? [best, ...longer] : longer).slice(0, 8);
}
const decode = (deltas: number[]) => {
  let n = 0;
  return deltas.map((d) => (n += d));
};
function ordinalToVerse(meta: SearchMeta, o: number) {
  let ord = 0;
  for (const [book, chapters] of meta.books)
    for (let i = 0; i < chapters.length; i++) {
      const ids = chapters[i];
      const n = typeof ids === "number" ? ids : ids.length;
      if (o < ord + n) return { book, chapter: i + 1, v: typeof ids === "number" ? String(o - ord + 1) : ids[o - ord] };
      ord += n;
    }
  return null;
}

/** Verse ordinals in `version` with every term (AND), or null when the version has no index. */
export async function searchOrdinals(version: string, terms: Term[], readAsset: ReadAsset): Promise<{ meta: SearchMeta; ords: number[] } | null> {
  const meta = (await readAsset(`/search/${version}/meta.json`)) as SearchMeta | null;
  if (!meta?.shards) return null;
  let result = null as Set<number> | null;
  for (const t of terms) {
    const found = new Set<number>();
    for (const s of shardsFor(meta, t.word, t.prefix)) {
      const shard = (await readAsset(`/search/${version}/${shardFile(s)}.json`)) as SearchShard | null;
      if (!shard) continue;
      if (t.prefix) {
        for (const w in shard) if (w.startsWith(t.word)) decode(shard[w]).forEach((o) => found.add(o));
      } else if (shard[t.word]) decode(shard[t.word]).forEach((o) => found.add(o));
    }
    const prev = result;
    result = prev ? new Set([...found].filter((o) => prev.has(o))) : found;
    if (!result.size) break;
  }
  return { meta, ords: [...(result ?? [])].sort((a, b) => a - b) };
}

export async function searchTexts(input: ToolInput<"search_texts">, ctx: ToolCtx): Promise<ToolOutcome> {
  const terms = parseTerms(input.query);
  if (!terms.length) return { text: "Give at least one word to search for.", isError: true };
  const work = resolveWork(input.work) ?? (ctx.page?.work && onThisSite(ctx.page.work) ? ctx.page.work : "bible");
  if (input.work && !resolveWork(input.work)) return { text: `Unknown work "${input.work}". Use catalog_lookup to find its id.`, isError: true };
  const { ids } = resolveVersions(work, input.versions, ctx.page);
  const version = ids.find((id) => getVersion(id)) ?? ids[0];
  if (!version) return { text: `No searchable version for ${work}.`, isError: true };
  // At most 20 file reads per search (review: Worker subrequest limits): the index meta and up to 15 shards here (a
  // short prefix* that spans more shards searches only the first ones), and up to 4 books for the verse texts below.
  let left = 16;
  const capped: ReadAsset = (rel) => (left-- > 0 ? ctx.readAsset(rel) : Promise.resolve(null));
  const found = await searchOrdinals(version, terms, capped);
  if (!found) return { text: `${abbr(version)} has no search index.`, isError: true };
  const total = found.ords.length;
  const status = `Searching ${abbr(version)} for “${input.query}”…`;
  if (!total) return { text: `No verses in ${abbr(version)} (${work}) contain ${terms.map((t) => t.word + (t.prefix ? "*" : "")).join(" + ")}.`, status };
  const lines = [`${total} verse${total === 1 ? "" : "s"} in ${abbr(version)} (${work}) for "${input.query}"${total > 8 ? ", first 8 in book order" : ""}:`];
  const books = new Map<string, Promise<BookFile | null>>();
  for (const o of found.ords.slice(0, 8)) {
    const at = ordinalToVerse(found.meta, o);
    if (!at) continue;
    if (!books.has(at.book) && books.size < 4) books.set(at.book, ctx.readAsset(`/texts/${work}/${version}/${at.book}.json`) as Promise<BookFile | null>);
    const file = await books.get(at.book);
    const t = file?.chapters?.[String(at.chapter)]?.verses.find((v) => v.v === at.v)?.t;
    lines.push(`- ${refLabel({ work, book: at.book, chapter: at.chapter }, at.v)}${t ? `: ${cut(t, 240)}` : ""}`);
  }
  return { text: lines.join("\n"), status };
}

/* ---------- catalog_lookup ---------- */

type ThemeRow = { id: string; name: string; group?: string; side?: string };
type ArticleRow = { slug: string; title: string; subtitle?: string; traditions?: string[] };

export function catalogLookup(input: ToolInput<"catalog_lookup">): ToolOutcome {
  const q = lc(input.query);
  const has = (s: string | undefined) => !!s && lc(s).includes(q);
  const out: string[] = [];
  for (const r of catalog.religions) {
    const works = [...new Set(r.collections.flatMap((c) => c.items.map((i) => i.work).filter((w): w is string => !!w && onThisSite(w))))];
    if (works.length && has(r.name)) out.push(`Tradition: ${r.name}; works: ${works.map((w) => `${catalog.works.find((x) => x.id === w)?.name ?? w} (${w})`).join(", ")}`);
  }
  for (const w of WORKS)
    if (w.id === q || has(w.name)) {
      const vs = versionsForWork(w.id);
      out.push(`Work: ${w.name} (${w.id}), ${booksOfWork(w.id).length} books; versions: ${vs.slice(0, 10).map((v) => `${v.abbr}=${v.id} (${getLanguage(v.language).name})`).join(", ")}${vs.length > 10 ? ` and ${vs.length - 10} more` : ""}`);
    }
  for (const v of catalog.versions)
    if (onThisSite(v.work) && (lc(v.abbr) === q || v.id === q || has(v.name) || lc(getLanguage(v.language).name) === q))
      out.push(`Version: ${v.abbr} (${v.id}), ${getLanguage(v.language).name}, ${cut(v.name, 70)}; work ${v.work}`);
  for (const w of WORKS)
    for (const b of booksOfWork(w.id)) if (lc(b.name) === q || (q.length > 3 && has(b.name))) out.push(`Book: ${b.name} (work ${w.id}, book ${b.id}), ${b.chapters} chapters`);
  for (const t of themes as ThemeRow[]) if ((t.side ?? "scriptures") === SITE_SIDE && (has(t.name) || has(t.group))) out.push(`Theme: ${t.name} → /themes/${t.id}`);
  if (SITE_SIDE === "scriptures")
    for (const a of articles as ArticleRow[]) if (has(a.title) || has(a.subtitle) || a.traditions?.some(has)) out.push(`Article: ${a.title} → /articles/${a.slug}`);
  if (!out.length) return { text: `Nothing on this site matches "${input.query}". Try a shorter or different word.`, status: "Looking it up…" };
  const shown = [...new Set(out)];
  return { text: cut(shown.slice(0, 15).join("\n") + (shown.length > 15 ? `\n(${shown.length - 15} more; ask more precisely)` : ""), MAX_RESULT), status: "Looking it up…" };
}

/* ---------- client actions: checked and resolved here, done in the browser ---------- */

const PANEL_NAMES: Record<string, string> = {
  settings: "Settings",
  "my-study": "My Study",
  plans: "Guided reading",
  search: "Search",
  themes: "Themes",
  about: "About",
  tour: "the tour",
  groups: "Study groups",
  articles: "Articles",
  "study-lab": "the Study lab",
};
const SECTION_NAMES: Record<string, string> = {
  reading: "Reading",
  display: "Layout & display",
  versions: "Translations & languages",
  mode: "Mode",
  scriptures: "My scriptures",
  privacy: "Privacy",
  offline: "Offline & install",
  about: "About & help",
};
const TARGET_NAMES: Record<string, string> = {
  menu: "the Menu button",
  home: "the Home button",
  search: "the Search button",
  listen: "the Listen button",
  ask: "the Ask button",
  "my-study": "My Study",
  plans: "Guided reading",
  versions: "the versions button",
  "display-options": "Display options",
  settings: "Settings",
};

const done = (action: HelperAction, line: string): ToolOutcome => ({ action, line, text: `Done on the reader's screen: ${line}.` });

export function openPassage(input: ToolInput<"open_passage">, page?: PageContext | null): ToolOutcome {
  const ref = resolveRef(input.book, input.chapter, input.work, page?.work);
  if (!ref) return { text: `No chapter "${input.book} ${input.chapter}" on this site.`, isError: true };
  let versions: string[] | undefined;
  let extra = "";
  if (input.versions?.length) {
    const r = resolveVersions(ref.work, input.versions, page);
    if (!r.ids.length) return { text: `None of these versions exist for ${ref.work}: ${r.unknown.join(", ")}. Use catalog_lookup.`, isError: true };
    versions = r.ids.slice(0, 4);
    const langs = [...new Set(versions.slice(1).map((id) => getLanguage(getVersion(id)?.language ?? "en").name))];
    const firstLang = getLanguage(getVersion(versions[0])?.language ?? "en").name;
    const others = langs.filter((l) => l !== firstLang);
    extra = others.length ? ` · ${others.join(", ")} beside it` : ` · ${versions.map(abbr).join(", ")}`;
  }
  return done({ kind: "open_passage", ref, ...(input.verse ? { verse: input.verse } : {}), ...(versions ? { versions } : {}) }, `Opened ${refLabel(ref, input.verse)}${extra}`);
}

export function openPanel(input: ToolInput<"open_panel">): ToolOutcome {
  const section = input.panel === "settings" ? input.section : undefined;
  const query = input.panel === "search" ? input.query : undefined;
  const line = `Opened ${PANEL_NAMES[input.panel]}${section ? ` › ${SECTION_NAMES[section]}` : ""}${query ? ` for “${query}”` : ""}`;
  return done({ kind: "open_panel", panel: input.panel, ...(section ? { section } : {}), ...(query ? { query } : {}) }, line);
}

const PAGE_TITLES: Record<string, string> = Object.fromEntries([
  ...(themes as ThemeRow[]).map((t) => [`/themes/${t.id}`, `the theme ${t.name}`]),
  ...(articles as ArticleRow[]).map((a) => [`/articles/${a.slug}`, `the article “${a.title}”`]),
]);
export function openPage(input: ToolInput<"open_page">): ToolOutcome {
  const path = safeInternalPath(input.path);
  if (!path) return { text: `"${input.path}" isn't a page the helper can open. Use a path listed in open_page, or open_passage for a chapter.`, isError: true };
  return done({ kind: "open_page", path }, `Opened ${PAGE_TITLES[path] ?? path}`);
}

export function createPlan(input: ToolInput<"create_study_plan">, page?: PageContext | null): ToolOutcome {
  const bad: string[] = [];
  const days = input.days.map((d) => {
    const refs: BookRef[] = [];
    for (const r of d.refs) {
      const ref = resolveRefText(r, page?.work);
      if (ref) refs.push(ref);
      else bad.push(r);
    }
    return { refs, ...(d.note ? { note: d.note } : {}) };
  });
  if (bad.length) return { text: `These references aren't chapters on this site: ${[...new Set(bad)].slice(0, 8).join(", ")}. Fix them and call create_study_plan again.`, isError: true };
  const n = days.length;
  return done({ kind: "create_plan", title: input.title, days }, `Saved the plan “${input.title}” (${n} day${n === 1 ? "" : "s"}) in Guided reading`);
}

export function highlightTarget(input: ToolInput<"highlight">): ToolOutcome {
  return done({ kind: "highlight", target: input.target }, `Showing ${TARGET_NAMES[input.target]}`);
}
