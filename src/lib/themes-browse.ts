/**
 * Themes on the Study lab v3 layout (my brother, hub d8512f88: "Lets also update themes via a refresh";
 * docs/study-lab-design-v3.md 5.7): the plain logic behind the /themes word cloud and list, and the theme pages'
 * "next theme in this group". Plain data in, plain data out (no React): safe on the server, in the browser and in
 * scripts (scripts/test-themes-v3.mts). Safari 15.6: no Array.at, no lookbehind.
 */
import { ALL as JUMP_BOOKS, findJump } from "./ref-jump";
import { sideOfWork } from "./side";
import type { ThemeSummary } from "./themes";

/** The Themes painting (no new art: the trees study's "more trees" painting, threads tying many traditions together). */
export const THEMES_PAINTING = {
  src: "/lab-img/trees/more.webp",
  alt: "A great banyan tied with red threads, beside a seven-branched lampstand and a small evergreen in the snow",
};

/** "Love and mercy" -> "love-and-mercy" (the ?g= value of a group). */
export function groupSlug(group: string): string {
  return group
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** The groups in the order their first theme appears (the build's curated order), with their ids. */
export function themeGroups(themes: readonly ThemeSummary[]): { id: string; label: string }[] {
  const seen = new Set<string>();
  const out: { id: string; label: string }[] = [];
  for (const t of themes) {
    if (seen.has(t.group)) continue;
    seen.add(t.group);
    out.push({ id: groupSlug(t.group), label: t.group });
  }
  return out;
}

/** What a theme's size in the cloud stands for: traditions (scripture themes) or books (Library themes). */
export const themeWeight = (t: ThemeSummary) => ((t.side ?? "scriptures") === "library" ? t.books : t.traditions);

/** "17 traditions · 8 books · 81 passages" (the books: the Library's that echo it; a Library theme: "21 books · 40 passages"). */
export function themeCounts(t: ThemeSummary): string {
  const lib = (t.side ?? "scriptures") === "library";
  const books = `${t.books} ${t.books === 1 ? "book" : "books"}`;
  const trs = `${t.traditions} ${t.traditions === 1 ? "tradition" : "traditions"}`;
  return `${lib ? books : t.books ? `${trs} · ${books}` : trs} · ${t.passages} ${t.passages === 1 ? "passage" : "passages"}`;
}

/** The cloud's five sizes, 0 (smallest) to 4, spread over the list's own range (all the same: the middle size). */
export function cloudSizes(themes: readonly ThemeSummary[]): Map<string, number> {
  const ws = themes.map(themeWeight);
  const lo = Math.min(...ws);
  const hi = Math.max(...ws);
  const out = new Map<string, number>();
  for (const t of themes) {
    const w = themeWeight(t);
    out.set(t.id, hi === lo ? 2 : Math.min(4, Math.floor(((w - lo) / (hi - lo)) * 5)));
  }
  return out;
}

/**
 * The next theme in the same group, in the list's order, going round to the group's first after its last (undefined
 * when the group has only this one). Only the same site's themes (`all` may hold both sides).
 */
export function nextInGroup(all: readonly ThemeSummary[], id: string): ThemeSummary | undefined {
  const me = all.filter((t) => t.id === id)[0];
  if (!me) return undefined;
  const side = me.side ?? "scriptures";
  const same = all.filter((t) => t.group === me.group && (t.side ?? "scriptures") === side);
  if (same.length < 2) return undefined;
  const i = same.indexOf(me);
  return same[(i + 1) % same.length];
}

export type ThemesView = "cloud" | "list";

/** ?view=list or ?view=cloud; null when the address doesn't say (then the screen's width does). */
export function readThemesView(search: string): ThemesView | null {
  const v = new URLSearchParams(search).get("view");
  return v === "list" || v === "cloud" ? v : null;
}

/**
 * The query string with ?view= set or removed; every other parameter (and a #hash) kept as written. The list is always
 * written; the cloud only on a phone, where it isn't the default.
 */
export function writeThemesView(search: string, view: ThemesView, phone = false): string {
  const h = search.indexOf("#");
  const hash = h >= 0 ? search.slice(h) : "";
  const query = (h >= 0 ? search.slice(0, h) : search).replace(/^\?/, "");
  const kept = query.split("&").filter((part) => part !== "" && part.split("=")[0] !== "view");
  if (view === "list" || phone) kept.push(`view=${view}`);
  return (kept.length ? `?${kept.join("&")}` : "") + hash;
}

/**
 * The chapter a typed reference names ("John 15", "MN 10"), and whether the book has it: "MN 999" is MN with no such
 * chapter (`exists` false). Null when no book and chapter can be made out.
 */
export function findChapter(text: string) {
  const q = text.trim();
  const has = (chapter: number, chapters = 0) => chapter >= 1 && chapter <= chapters;
  const hit = findJump(q, "bible");
  if (hit && has(hit.chapter, hit.hit.item.chapters)) return { item: hit.hit.item, chapter: hit.chapter, exists: true };
  // the same words with 1 for the number: if that's a chapter, only the number was wrong ("SN 12.999", "John 99:3")
  for (const re of [/(\d+)$/, /(\d+)\s*:\s*\d+$/]) {
    const m = re.exec(q);
    const one = m && findJump(`${q.slice(0, m.index)}1`, "bible");
    if (m && one && !has(Number(m[1]), one.hit.item.chapters)) return { item: one.hit.item, chapter: Number(m[1]), exists: false };
  }
  return null;
}

/**
 * Round 3 (my brother, hub d8512f88: "make headers stand out more... some color, flair, maybe tiny graphics"): each
 * group's colour, one of the site's tradition tones (globals.css --t-*; each has a -soft and an -on, and every palette,
 * dark and light, has its own), set with data-thg (the "Themes" block in globals.css). Groups not listed take one by
 * their place in the list.
 */
export const GROUP_TONES: Record<string, string> = {
  // scriptures
  "love-and-mercy": "wine",
  "right-and-wrong": "blue",
  "life-and-death": "violet",
  "god-and-the-world": "ochre",
  "the-spiritual-life": "sky",
  "wisdom-and-knowledge": "olive",
  "people-together": "orange",
  "images-and-symbols": "magenta",
  // Library
  "growing-up": "green",
  "love-and-family": "wine",
  adventure: "sky",
  "crime-and-justice": "slate",
  society: "orange",
  "ideas-and-imagination": "violet",
  "dark-and-strange": "magenta",
  "the-inner-life": "blue",
};
const SPARE_TONES = ["wine", "blue", "green", "orange", "violet", "ochre", "sky", "olive", "magenta", "slate"];
/** A group's tone (its slug, or its label), for data-thg. */
export function groupTone(group: string, i = 0): string {
  const id = groupSlug(group);
  return GROUP_TONES[id] ?? SPARE_TONES[i % SPARE_TONES.length];
}

type Named = { id: string; name: string };
/**
 * The way on at a theme page's foot without saying anything twice (my brother: "at bottom related themes, prevent any
 * duplicates of text or buttons"): "next" goes when it is the next in the group (its pill says it), "previous" when it
 * is that too, and Related themes leaves out all three and any repeat, then keeps `k`.
 */
export function themeWayOn(related: readonly Named[], prev?: Named, next?: Named, nextGroup?: Named, k = 5) {
  const nx = next && nextGroup && next.id === nextGroup.id ? undefined : next;
  const pv = prev && nextGroup && prev.id === nextGroup.id ? undefined : prev;
  const used = new Set<string>();
  const names = new Set<string>();
  for (const x of [pv, nx, nextGroup]) {
    if (!x) continue;
    used.add(x.id);
    names.add(x.name.toLowerCase());
  }
  const out: Named[] = [];
  for (const r of related) {
    if (out.length >= k) break;
    if (used.has(r.id) || names.has(r.name.toLowerCase())) continue;
    used.add(r.id);
    names.add(r.name.toLowerCase());
    out.push(r);
  }
  return { related: out, prev: pv, next: nx, nextGroup };
}

/* ---------- round 4 (my brother, hub d8512f88: "make the search box at the bottom easier. what if i dont type in
   something correctly. or something like proverbs. or malachi. lets give that search box a easier make over") ---------- */

/** A book the finder can name: its work and id (for the reader and refs.json), its name and how many chapters. */
export type FinderBook = { work: string; id: string; name: string; chapters: number };

/** What the finder makes of what was typed. `typed` is set when the book was a guess from a misspelling. */
export type FinderAnswer =
  | { kind: "chapter"; book: FinderBook; chapter: number; exists: boolean; typed?: string }
  | { kind: "book"; book: FinderBook; typed?: string }
  | { kind: "choose"; options: FinderBook[] }
  | { kind: "none"; options: FinderBook[] };

type Side = "scriptures" | "library";
const asBook = (item: { work?: string; id: string; name: string; chapters?: number }): FinderBook => ({ work: item.work ?? "", id: item.id, name: item.name, chapters: item.chapters ?? 0 });

/** Common Bible short forms that aren't the start of the name ("jn 3" is John), and two names people say for a Bible book
 * ("Revelations", "Song of Songs") that another book on the site also answers to; the rest the catalog's matching knows. */
const SHORT: Record<string, string> = { jn: "jhn", jhn: "jhn", mt: "mat", mk: "mrk", mr: "mrk", lk: "luk", jas: "jas", phil: "php", php: "php", phm: "phm", ps: "psa", pss: "psa", sos: "sng", songofsongs: "sng", qoh: "ecc", eccl: "ecc", revelations: "rev" };

/** Letters only, lower case, no accents or spaces ("1 Cor." -> "1cor"). */
const squash = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** Edit distance with swapped neighbours counting once ("porverbs"). `max + 1` at once when the lengths alone differ by
 * more than `max` (no table worked out); otherwise the exact distance, which may be more than `max`. */
export function typoDistance(a: string, b: string, max = 9): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const rows: number[][] = [];
  for (let i = 0; i <= a.length; i++) {
    rows.push([i]);
    for (let j = 1; j <= b.length; j++) {
      if (i === 0) {
        rows[0].push(j);
        continue;
      }
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, rows[i - 2][j - 2] + 1);
      rows[i].push(d);
    }
  }
  return rows[a.length][b.length];
}

let booksCache: { side: Side; list: (FinderBook & { key: string; bible: boolean })[] } | null = null;
/** This site's books with chapters (Verses Across: the scriptures'; Library Across: the library's), Bible first. */
function finderBooks(side: Side) {
  if (booksCache && booksCache.side === side) return booksCache.list;
  const seen = new Set<string>();
  const list: (FinderBook & { key: string; bible: boolean })[] = [];
  const hits = JUMP_BOOKS.filter((h) => h.item.work && h.item.chapters && h.item.status !== "coming-soon" && sideOfWork(h.item.work) === side);
  // the Bible's books first, so "Psalms" is the Bible's when Tanakh has one too
  for (const h of [...hits.filter((x) => x.item.work === "bible"), ...hits.filter((x) => x.item.work !== "bible")]) {
    // (Tanakh's "Proverbs · Mishlei" is the same book by name as the Bible's: one entry)
    const key = squash(h.item.name.split(" · ")[0]);
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({ ...asBook(h.item), key, bible: h.item.work === "bible" });
  }
  booksCache = { side, list };
  return list;
}

/**
 * Books whose names come closest to `name` (a misspelling, or the start of one: "provrbs", "malach"), best first, each
 * with its distance. Only near ones: one slip in a short word, two in a longer one, three in a long one.
 */
export function nearBooks(name: string, side: Side = "scriptures", k = 4): (FinderBook & { d: number })[] {
  const q = squash(name);
  if (q.length < 3) return [];
  const allow = q.length <= 4 ? 1 : q.length <= 8 ? 2 : 3;
  const out: (FinderBook & { d: number; bible: boolean })[] = [];
  for (const b of finderBooks(side)) {
    const whole = typoDistance(q, b.key, allow);
    // the start of a longer name, typed with a slip ("provrb" for Proverbs; "ecclesiastic" for Ecclesiasticus): a
    // little worse than the whole name
    const start = b.key.length > q.length ? typoDistance(q, b.key.slice(0, q.length), allow) + 0.5 : whole;
    const d = Math.min(whole, start);
    if (d <= allow) out.push({ work: b.work, id: b.id, name: b.name, chapters: b.chapters, d, bible: b.bible });
  }
  out.sort((x, y) => x.d - y.d || Number(y.bible) - Number(x.bible) || x.name.length - y.name.length);
  return out.slice(0, k).map(({ work, id, name, chapters, d }) => ({ work, id, name, chapters, d }));
}

/** Book names starting with what's typed (Bible first), then near ones: the finder's chips while typing. */
export function suggestBooks(text: string, side: Side = "scriptures", k = 5): FinderBook[] {
  // (the book's part: "1 cor 13" -> "1 cor")
  const q = squash(text.replace(/\s+\d+(?:\s*[:.]\s*\d+)?\s*$/, ""));
  if (q.length < 2) return [];
  const starts = finderBooks(side).filter((b) => b.key.indexOf(q) === 0);
  const near = nearBooks(q, side, k).filter((b) => !starts.some((s) => s.name === b.name));
  return [...starts.slice(0, k), ...near].slice(0, k).map((b) => ({ work: b.work, id: b.id, name: b.name, chapters: b.chapters }));
}

/**
 * The finder's reading of what was typed: a chapter ("John 15", "mal 3", "1 cor 13", "MN 10"), a book alone
 * ("Proverbs", "malachi", "1 cor"), a guess at a misspelt book ("provrbs", "malachy 3"), several close names to choose
 * from, or nothing (with a few books to try). This site's books only.
 */
export function readFinder(text: string, side: Side = "scriptures"): FinderAnswer {
  const q = text.trim().replace(/\s+/g, " ");
  const mine = (work?: string) => !!work && sideOfWork(work) === side;
  const none = (): FinderAnswer => ({ kind: "none", options: FINDER_TRY.map((n) => finderBooks(side).filter((b) => b.name === n)[0]).filter((b): b is FinderBook & { key: string; bible: boolean } => !!b).map(asBook) });
  if (!q) return none();
  // the name and the number typed ("provrbs 3", "1 cor 13:4", "malachi")
  const m = /^(.*?[^\d\s:.].*?)\s*(\d+)?(?:\s*[:.]\s*\d+)?$/.exec(q);
  const name = (m ? m[1] : q).trim();
  const num = m && m[2] ? Number(m[2]) : 0;
  const at = (book: FinderBook, typed?: string): FinderAnswer =>
    num ? { kind: "chapter", book, chapter: num, exists: num >= 1 && num <= book.chapters, typed } : { kind: "book", book, typed };
  // 1. a short form ("jn 3"), or a name people say for a Bible book ("Revelations")
  const short = SHORT[squash(name)];
  if (short && side === "scriptures") {
    const b = finderBooks(side).filter((x) => x.work === "bible" && x.id === short)[0];
    if (b) return at(asBook(b));
  }
  // 2. a chapter, as the reader's own search box reads it
  const ch = findChapter(q);
  if (ch && mine(ch.item.work)) return { kind: "chapter", book: asBook(ch.item), chapter: ch.chapter, exists: ch.exists };
  // 3. a book alone: what the catalog makes of it as chapter 1 ("Proverbs", "mal", "1 cor", "psalm")
  if (!num) {
    const one = findJump(`${name} 1`, "bible");
    if (one && mine(one.hit.item.work)) return at(asBook(one.hit.item));
  }
  // 4. near names: one clearly closest is shown ("Did you mean Proverbs?"); a tie is offered as a choice
  const near = nearBooks(name, side);
  if (!near.length) return none();
  if (near.length === 1 || near[1].d > near[0].d) return at({ work: near[0].work, id: near[0].id, name: near[0].name, chapters: near[0].chapters }, q);
  return { kind: "choose", options: near.filter((b) => b.d === near[0].d).map(({ work, id, name, chapters }) => ({ work, id, name, chapters })) };
}

/** Books to try when nothing matched (the ones people ask for). */
export const FINDER_TRY = ["Proverbs", "Psalms", "John", "Genesis", "Malachi"];

/* ---------- a chapter's themes, from outside the page (the verse menu; hub af30dc19) ---------- */

/** The chapter a /themes address asks the finder for (?ch=bible/jhn/3: chapter-themes.ts chapterThemesHref), or null. Only a plain work/book/number. */
export function readChapterParam(search: string): { work: string; book: string; chapter: number } | null {
  let raw: string | null = null;
  try {
    raw = new URLSearchParams(search).get("ch");
  } catch {
    return null;
  }
  const m = raw ? /^([a-z0-9-]{1,40})\/([a-z0-9-]{1,40})\/(\d{1,4})$/.exec(raw) : null;
  if (!m || Number(m[3]) < 1) return null;
  return { work: m[1], book: m[2], chapter: Number(m[3]) };
}

/** The finder's book for a work and book id ("tanakh", "pro": the Tanakh's own Proverbs, not the Bible's), on this
 * side's shelves, or null. */
export function finderBookFor(work: string, book: string, side: Side = "scriptures"): FinderBook | null {
  const hit = JUMP_BOOKS.filter((h) => h.item.work === work && h.item.id === book && !!h.item.chapters && sideOfWork(work) === side)[0];
  return hit ? asBook(hit.item) : null;
}
