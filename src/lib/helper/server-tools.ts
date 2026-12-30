/**
 * What the helper's tools do in the Worker (src/app/api/ask/route.ts): the four server tools (search, a passage,
 * the catalog, our reference entries) and the checking/resolving of client actions before they go to the browser. Everything reads the
 * site's own data: the catalog, and the static text and search files (public/texts, public/search), through
 * `readAsset` (the ASSETS binding on Cloudflare; a stub in scripts/test-helper.mts).
 *
 * Tool results are short (a few hundred words at most): they go back into the conversation, so long ones cost tokens
 * on every later step.
 */
import { booksOfWork, catalog, chapterTitle, DEFAULT_VERSIONS, findBook, getVersion, isLiteratureWork, serverReadHref, sideOfWork, versionsForWork, type BookRef } from "../catalog";
import { passageRef } from "../passage-ref";
import { AUTHENTICITY_LABEL, authenticityLineForAI, workAuthenticity } from "../authenticity";
import { findRefs } from "../refs";
import { getLanguage } from "../languages";
import { normalizeWord, RAW_WORD, shardFile, type SearchMeta, type SearchShard } from "../search-text";
import { SITE_SIDE } from "../site";
import themes from "../../../data/themes.json";
import articles from "../../../public/articles/index.json";
import type { HelperAction, Source } from "./protocol";
import { safeInternalPath, type ToolInput } from "./tools";
import type { PageContext } from "./prompt";
import { allowedBooks } from "./scope";
import { cleanChanges, describeChanges } from "./setup";
import { PRESETS } from "../my-scriptures";
import {
  buildRefLookup,
  closeRefNames,
  CONFIDENCE_WORDS,
  findRefRows,
  REF_INDEX_PATH,
  REF_KIND_LABEL,
  refHref,
  refKey,
  refShardPath,
  type RefEntry,
  type RefIndex,
  type RefShard,
} from "../ref";

/** Reads one static JSON file by its site path ("/texts/bible/kjv/jhn.json"); null when missing. */
export type ReadAsset = (rel: string) => Promise<unknown | null>;
export type ToolCtx = { readAsset: ReadAsset; page?: PageContext | null };
/**
 * For the answer's Sources row (sources.ts), only when it isn't an error: `sources` our own pages this result gave the
 * model; `citable` pages it only listed (search hits, themes, articles), which count only if the answer cites them.
 */
export type ToolOutcome = { text: string; isError?: boolean; endTurn?: boolean; action?: HelperAction; line?: string; status?: string; sources?: Source[]; citable?: Source[] };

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

/**
 * A passage as the model reads it in tool results. A Library book is named by its own label, plus the chapter number
 * the tools take (file numbers: Frankenstein's "Chapter 1" is chapter 5), so what it reads and what it can call agree:
 * "Frankenstein, Chapter 1, para. 2 (chapter 5 in tool calls)". Scripture as before ("John 3:16").
 */
export const refLabel = (r: BookRef, verse?: string) =>
  isLiteratureWork(r.work) ? `${passageRef(r, verse)} (chapter ${r.chapter} in tool calls)` : `${chapterTitle(findBook(r.work, r.book), r.chapter, r.book)}${verse ? `:${verse}` : ""}`;
/** The same passage as the reader sees it (source chips, status lines): no tool numbers. */
const shownLabel = (r: BookRef, verse?: string) => (isLiteratureWork(r.work) ? passageRef(r, verse) : refLabel(r, verse));

/**
 * A chapter as a source: its label ("John 3:16-18") and its address on this site, with the versions read (no ?v= for
 * the defaults) and the first verse asked for (#v16). Null for a chapter that isn't on this site.
 */
export function passageSource(ref: BookRef, versions?: string[], verses?: string): Source | null {
  if (!onThisSite(ref.work)) return null;
  const entry = findBook(ref.work, ref.book);
  if (!entry?.chapters || ref.chapter < 1 || ref.chapter > entry.chapters) return null;
  const first = verses ? /^\s*(\d{1,4})/.exec(verses)?.[1] : undefined;
  const range = verses?.trim().replace(/\s+/g, "");
  const ok = range && /^[\d,:\u2013-]{1,20}$/.test(range) ? range.replace(/\u2013/g, "-") : undefined;
  const label = isLiteratureWork(ref.work) ? shownLabel(ref, ok) : `${refLabel(ref)}${ok ? `:${ok}` : ""}`;
  return { kind: "passage", label: label.slice(0, 120), href: serverReadHref({ work: ref.work, book: ref.book, chapter: ref.chapter }, versions?.length ? versions : undefined, first) };
}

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
  const lines: string[] = [refLabel(ref, input.verses)]; // ("John 3:16"; a Library book also gives its tool chapter number)
  if (unknown.length) lines.push(`(Not available for this work: ${unknown.join(", ")}.)`);
  const budget = Math.floor(MAX_RESULT / Math.max(1, Math.min(ids.length, 3)));
  const read: string[] = [];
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
    // a text shown as published (NC/ND licence, docs/shown-as-published.md): word for word or not at all (prompt.ts)
    const asPub = getVersion(id)?.asPublished ? " [shown as published: quote exactly, never reword, paraphrase or translate]" : "";
    lines.push(`${abbr(id)} (${getLanguage(getVersion(id)?.language ?? "en").name})${asPub}: ${text ? cut(text, budget) : "(no such verses)"}`);
    if (text) read.push(id);
  }
  const disputed = authenticityLineForAI(ref.work, ids.slice(0, 3), ref.book);
  if (disputed) lines.push(`(${disputed} Say so briefly when you quote or discuss it.)`);
  // a source only when some text came back: the versions that had it, named in the address only when the reader
  // doesn't already have them all on screen (else the reader's own versions open, unchanged)
  const mine = ctx.page?.work === ref.work ? (ctx.page.versions ?? []).map((v) => v.id) : [];
  const src = read.length ? passageSource(ref, read.every((id) => mine.includes(id)) ? undefined : read, input.verses) : null;
  return { text: lines.join("\n"), status: `Reading ${shownLabel(ref)}…`, ...(src ? { sources: [src] } : {}) };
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
  const citable: Source[] = [];
  for (const o of found.ords.slice(0, 8)) {
    const at = ordinalToVerse(found.meta, o);
    if (!at) continue;
    const hit = passageSource({ work, book: at.book, chapter: at.chapter }, undefined, at.v);
    if (hit) citable.push(hit);
    if (!books.has(at.book) && books.size < 4) books.set(at.book, ctx.readAsset(`/texts/${work}/${version}/${at.book}.json`) as Promise<BookFile | null>);
    const file = await books.get(at.book);
    const t = file?.chapters?.[String(at.chapter)]?.verses.find((v) => v.v === at.v)?.t;
    lines.push(`- ${refLabel({ work, book: at.book, chapter: at.chapter }, at.v)}${t ? `: ${cut(t, 240)}` : ""}`);
  }
  return { text: lines.join("\n"), status, ...(citable.length ? { citable } : {}) };
}

/* ---------- catalog_lookup ---------- */

type ThemeRow = { id: string; name: string; group?: string; side?: string };
type ArticleRow = { slug: string; title: string; subtitle?: string; traditions?: string[] };

export function catalogLookup(input: ToolInput<"catalog_lookup">): ToolOutcome {
  const q = lc(input.query);
  const has = (s: string | undefined) => !!s && lc(s).includes(q);
  const out: string[] = [];
  const pages = new Map<string, Source>(); // a result line → the theme or article page it names
  const page = (line: string, kind: "theme" | "article", label: string, href: string) => {
    out.push(line);
    if (safeInternalPath(href)) pages.set(line, { kind, label: label.slice(0, 120), href });
  };
  for (const r of catalog.religions) {
    const works = [...new Set(r.collections.flatMap((c) => c.items.map((i) => i.work).filter((w): w is string => !!w && onThisSite(w))))];
    if (works.length && has(r.name)) out.push(`Tradition: ${r.name}; works: ${works.map((w) => `${catalog.works.find((x) => x.id === w)?.name ?? w} (${w})`).join(", ")}`);
  }
  for (const w of WORKS)
    if (w.id === q || has(w.name)) {
      const vs = versionsForWork(w.id);
      const disputed = workAuthenticity(w.id);
      out.push(`Work: ${w.name} (${w.id}), ${booksOfWork(w.id).length} books; versions: ${vs.slice(0, 10).map((v) => `${v.abbr}=${v.id} (${getLanguage(v.language).name})`).join(", ")}${vs.length > 10 ? ` and ${vs.length - 10} more` : ""}${disputed ? `; ${AUTHENTICITY_LABEL}: ${disputed.note}` : ""}`);
    }
  for (const v of catalog.versions)
    if (onThisSite(v.work) && (lc(v.abbr) === q || v.id === q || has(v.name) || lc(getLanguage(v.language).name) === q))
      out.push(`Version: ${v.abbr} (${v.id}), ${getLanguage(v.language).name}, ${cut(v.name, 70)}; work ${v.work}${v.authenticity === "disputed" && v.authenticityNote ? `; ${AUTHENTICITY_LABEL}: ${v.authenticityNote}` : ""}`);
  for (const w of WORKS)
    for (const b of booksOfWork(w.id)) if (lc(b.name) === q || (q.length > 3 && has(b.name))) out.push(`Book: ${b.name} (work ${w.id}, book ${b.id}), ${b.chapters} chapters`);
  for (const t of themes as ThemeRow[]) if ((t.side ?? "scriptures") === SITE_SIDE && (has(t.name) || has(t.group))) page(`Theme: ${t.name} → /themes/${t.id}`, "theme", `Theme: ${t.name}`, `/themes/${t.id}`);
  if (SITE_SIDE === "scriptures")
    for (const a of articles as ArticleRow[]) if (has(a.title) || has(a.subtitle) || a.traditions?.some(has)) page(`Article: ${a.title} → /articles/${a.slug}`, "article", a.title, `/articles/${a.slug}`);
  if (!out.length) return { text: `Nothing on this site matches "${input.query}". Try a shorter or different word.`, status: "Looking it up…" };
  const shown = [...new Set(out)];
  // Sources (sources.ts): only the themes and articles among the lines sent, and only if the answer links them. A work,
  // version or book line is a fact about it, not a page.
  const text = cut(shown.slice(0, 15).join("\n") + (shown.length > 15 ? `\n(${shown.length - 15} more; ask more precisely)` : ""), MAX_RESULT);
  const citable = shown.slice(0, 15).flatMap((l) => (text.includes(l) ? (pages.get(l) ?? []) : [])); // a line cut off wasn't sent
  return { text, status: "Looking it up…", ...(citable.length ? { citable } : {}) };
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
  notifications: "Notifications",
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
    // Simple mode shows only the first version (mode-versions.ts simpleVersions): never say the others are beside it.
    // The address still carries them all, so switching to Advanced shows them side by side.
    if (page?.mode === "simple" && versions.length > 1) {
      const shown = versions[0];
      const hidden = versions.slice(1).map((id) => `${abbr(id)} (${getLanguage(getVersion(id)?.language ?? "en").name})`);
      const action: HelperAction = { kind: "open_passage", ref, ...(input.verse ? { verse: input.verse } : {}), versions };
      const line = `Opened ${refLabel(ref, input.verse)} in ${abbr(shown)} (Simple mode shows one version)`;
      return {
        action,
        line,
        text:
          `Done on the reader's screen: ${line}. The reader is in Simple mode, which shows one version at a time, so only ${abbr(shown)} is showing now; ${hidden.join(", ")} is NOT beside it. ` +
          `Tell the reader that plainly in one short sentence (never say the other versions are showing), and that Advanced mode shows versions side by side. ` +
          `If they want that, call propose_settings with mode "advanced" (a card they apply with one tap; the chapter then shows them side by side), or they can pick ${abbr(versions[1])} instead from the versions chip.`,
      };
    }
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

/** A plan to preview (nothing is saved here or by the helper: the reader taps Save). Stays inside the reader's scriptures. */
export function proposePlan(input: ToolInput<"propose_study_plan">, page?: PageContext | null): ToolOutcome {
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
  if (bad.length) return { text: `These references aren't chapters on this site: ${[...new Set(bad)].slice(0, 8).join(", ")}. Fix them and call propose_study_plan again.`, isError: true };
  // the reader's chosen scriptures (canon, add-ons): books outside them only when the reader asked for them
  const allowed = input.anywhere ? null : allowedBooks(page?.scope);
  if (allowed) {
    const out = [...new Set(days.flatMap((d) => d.refs).filter((r) => !allowed.has(`${r.work}/${r.book}`)).map((r) => refLabel(r)))];
    if (out.length)
      return {
        text: `Outside the reader's scriptures (${page?.scope?.label}): ${out.slice(0, 8).join(", ")}. Use only books inside them and call propose_study_plan again; set anywhere true only if the reader asked for other books.`,
        isError: true,
      };
  }
  const n = days.length;
  return done({ kind: "propose_plan", title: input.title, days }, `Proposed the plan “${input.title}” (${n} day${n === 1 ? "" : "s"})`);
}

/** The tap-answer question: the app always adds "Not sure" and "Just set it up". Ends the model's turn (the answer comes as the next message). */
export const EXTRA_OPTIONS = ["Not sure", "Just set it up"] as const;
export const MAX_QUESTIONS = 4;
/** Questions already asked in this conversation (the history carries "[You asked the reader: …]", see ai-chat.ts historyText). */
export const askedBefore = (turns: { role: string; text: string }[]) => turns.filter((t) => t.role === "assistant").reduce((n, t) => n + (t.text.match(/\[You asked the reader:/g)?.length ?? 0), 0);
export function askChoice(input: ToolInput<"ask_choice">): ToolOutcome {
  const mine = [...new Set(input.options.map((o) => o.trim()))].slice(0, 5);
  const options = [...mine, ...EXTRA_OPTIONS.filter((e) => !mine.some((o) => o.toLowerCase() === e.toLowerCase()))];
  return {
    action: { kind: "ask_choice", question: input.question, options, ...(input.allow_other ? { allowOther: true } : {}) },
    line: `Asked: ${input.question}`,
    text: "The reader now sees these as buttons. Stop here and write nothing more; their tap arrives as their next message.",
    endTurn: true,
  };
}

/** Whitelisted setting changes as a confirm card (cleanChanges); nothing changes until the reader taps Apply. */
export function proposeSettings(input: unknown, page?: PageContext | null): ToolOutcome {
  const c = cleanChanges(input);
  if (!c.ok) return { text: c.error, isError: true };
  const v = c.value;
  const addons = [...(v.addons_on ?? []), ...(v.addons_off ?? [])];
  if (addons.length) {
    const preset = PRESETS.find((p) => p.id === v.preset);
    const trads = preset ? preset.scope.trads : (page?.scope?.trads ?? []);
    const stray = addons.filter((id) => !trads.includes(id.split(":")[0]));
    if (stray.length) return { text: `Add-ons only apply inside a chosen tradition (${stray.join(", ")}). Include the preset that chooses it, or leave the add-on out.`, isError: true };
  }
  const lines = describeChanges(v);
  return done({ kind: "propose_settings", changes: v }, `Suggested ${lines.length} change${lines.length === 1 ? "" : "s"}`);
}

export function highlightTarget(input: ToolInput<"highlight">): ToolOutcome {
  return done({ kind: "highlight", target: input.target }, `Showing ${TARGET_NAMES[input.target]}`);
}

/* ---------- reference_lookup (docs/knowledge-base-plan.md 7.1): our own entries, src/lib/ref.ts ---------- */

const REF_RESULT_MAX = 2500;
const lookups = new WeakMap<RefIndex, Map<string, string[]>>();
async function refIndex(readAsset: ReadAsset): Promise<{ index: RefIndex; lookup: Map<string, string[]> } | null> {
  const index = (await readAsset(REF_INDEX_PATH)) as RefIndex | null;
  if (!index?.rows) return null;
  let lookup = lookups.get(index);
  if (!lookup) lookups.set(index, (lookup = buildRefLookup(index)));
  return { index, lookup };
}
async function refEntry(slug: string, readAsset: ReadAsset): Promise<RefEntry | null> {
  const shard = (await readAsset(refShardPath(slug))) as RefShard | null;
  return shard?.[slug] ?? null;
}

/** One reference entry as a source: its page (/ref/slug). */
export const refSource = (e: RefEntry): Source => ({ kind: "ref", label: e.name.slice(0, 120), href: refHref(e.slug) });

/** One entry as tool text (or note text for the fallbacks), at most `room` characters. */
export function refEntryText(e: RefEntry, room: number): string {
  const L = e.links;
  const pages = [
    ...L.articles.slice(0, 2).map((l) => `article "${l.title}" ${l.href}`),
    ...L.themes.slice(0, 2).map((l) => `theme "${l.title}" ${l.href}`),
    ...L.paths.slice(0, 1).map((l) => `study path "${l.title}"`),
    ...L.doorways.slice(0, 2).map((l) => `doorway "${l.title}"`),
  ];
  const head = [
    `${e.name} (${REF_KIND_LABEL[e.kind].toLowerCase()}; ${e.tradition}). Page: ${refHref(e.slug)}`,
    `Line: ${e.line}.`,
    e.aka.length ? `Also called: ${e.aka.slice(0, 6).join(", ")}.` : "",
    e.facts.modern ? `Today: ${e.facts.modern} (identification ${CONFIDENCE_WORDS[e.facts.confidence ?? 0]}, per OpenBible.info).` : "",
    e.facts.dates ? `Dates: ${e.facts.dates}.` : "",
    e.refs.length ? `Key passages: ${e.refs.slice(0, 8).join(", ")}.` : "",
    L.versesTotal > e.refs.length && e.kind === "place" ? `Named in ${L.versesTotal} verses.` : "",
    pages.length ? `Our pages: ${pages.join("; ")}.` : "",
  ].filter(Boolean);
  const fixed = head.join("\n").length + 12;
  const summary = `Summary: ${cut(e.summary, Math.max(200, room - fixed))}`;
  return cut([head[0], head[1], summary, ...head.slice(2)].join("\n"), room);
}

export async function referenceLookup(input: ToolInput<"reference_lookup">, ctx: ToolCtx): Promise<ToolOutcome> {
  const status = `Looking up ${input.query}…`;
  const idx = await refIndex(ctx.readAsset);
  if (!idx) return { text: "The reference entries aren't available right now. Answer from what is widely agreed, marked as general knowledge.", status };
  const rows = findRefRows(idx.index, idx.lookup, input.query, input.kind, 3);
  if (!rows.length) {
    const close = closeRefNames(idx.index, input.query);
    return { text: `No reference entry for "${input.query}" yet.${close.length ? ` Close names we have: ${close.join(", ")}.` : ""}`, status };
  }
  const found = (await Promise.all(rows.map((r) => refEntry(r.s, ctx.readAsset)))).filter((e): e is RefEntry => !!e);
  if (!found.length) return { text: `No reference entry for "${input.query}" yet.`, status };
  const room = Math.floor(REF_RESULT_MAX / found.length) - 4;
  const text = found.map((e) => refEntryText(e, room)).join("\n\n");
  return { text: found.length > 1 ? `${found.length} entries match:\n\n${text}` : text, status, sources: found.map(refSource) };
}

/**
 * Pre-retrieval for the fallback services (route.ts fallbackSystem; plan 7.2 step 3): the entries whose names appear
 * in the reader's question, at most 3 and 3,000 characters in all. Short names (Ai, Dan, Ra), and other names under
 * six letters, count only as written names, with their capital; longer ones in any case and any language.
 */
export async function referenceNotes(question: string, readAsset: ReadAsset): Promise<string> {
  return (await referenceNotesWithSources(question, readAsset)).notes;
}

/** referenceNotes, and the entries in them as sources (the fallbacks' Sources row). */
export async function referenceNotesWithSources(question: string, readAsset: ReadAsset): Promise<{ notes: string; sources: Source[] }> {
  const none = { notes: "", sources: [] };
  const idx = await refIndex(readAsset);
  if (!idx || !question.trim()) return none;
  const q = ` ${refKey(question)} `;
  const hits: { at: number; slug: string }[] = [];
  for (const r of idx.index.rows) {
    let best = -1;
    const own = [r.n, r.n.replace(/\s*\([^)]*\)\s*$/, "")];
    for (const name of [...own, ...r.f]) {
      const k = refKey(name);
      if (!k) continue;
      // short or other names (Ai, Dan, Sion, Laish) only as written names, with their capital
      const plainAscii = /^[\x20-\x7e]*$/.test(name);
      const strict = k.length < 4 || (plainAscii && k.length < 6 && !own.includes(name));
      if (strict && !new RegExp(`(^|[^A-Za-z])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Za-z]|$)`).test(question)) continue;
      const at = q.indexOf(` ${k} `);
      if (at >= 0 && (best < 0 || at < best)) best = at;
    }
    if (best >= 0) hits.push({ at: best, slug: r.s });
  }
  hits.sort((a, b) => a.at - b.at);
  const entries = (await Promise.all(hits.slice(0, 3).map((h) => refEntry(h.slug, readAsset)))).filter((e): e is RefEntry => !!e);
  if (!entries.length) return none;
  const room = Math.floor(3000 / entries.length) - 4;
  return { notes: entries.map((e) => refEntryText(e, room)).join("\n\n"), sources: entries.map(refSource) };
}

/**
 * The chapter on the reader's screen as a source, for the fallbacks (its text was put into their prompt): from the
 * page context's ids, checked against the catalog. No ?v=: the versions are the reader's own. Null without a chapter
 * on this site.
 */
export function screenPassageSource(page?: PageContext | null): Source | null {
  if (!page?.work || !page.book || !page.chapter) return null;
  return passageSource({ work: page.work, book: page.book, chapter: page.chapter });
}

/** The verse the reader attached ("John 3:16", from the verse menu) as a source; null when it isn't a chapter here. */
export function attachedVerseSource(reference: string, preferWork?: string): Source | null {
  const ref = resolveRefText(reference, preferWork);
  if (!ref) return null;
  const verse = /:\s*(\d{1,4}(?:\s*[-\u2013]\s*\d{1,4})?)\s*$/.exec(reference)?.[1];
  return passageSource(ref, undefined, verse);
}
