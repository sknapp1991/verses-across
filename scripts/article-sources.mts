/**
 * An article's "Sources" list (recs-articles-dec23 #5, my brother's "proceed with others", hub e81cf735): every work
 * the text cites, with the translation on this site that it quotes (translator and date from the catalog's version
 * credits). Built automatically, never typed by hand:
 * - every link the text makes to a chapter in our reader, /read/<work>/<book>/<chapter> (its ?v= names the version);
 * - references written in the running text ("Genesis 3:5", "Qur'an 17:81", "MN 10"), found by the same finder the
 *   reader uses to link them (src/lib/refs.ts); when a depth quotes the JPS Tanakh (links to it), its Hebrew Bible
 *   references count as the Tanakh's, not the King James Version's;
 * - books from data/articles/references.json that the article mentions and that have a "read" link on this site.
 * The version: the link's ?v=, else the English version the article's own AI note names ("Taylor's Pirkei Avot"),
 * else the work's first English default, else its first English version; only one that really has the cited book
 * (data/texts/<work>/<version>/<book>). Anything that can't be resolved is left out.
 * Books it names that are not on this site (references.json "books" without "read") are listed apart, as named only.
 *
 * Used by scripts/build-articles.mts (each depth gets its own list); checked by scripts/test-articles.mts.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { booksOfWork, catalog, defaultVersionIds, findBook, getVersion, versionsForWork } from "../src/lib/catalog";
import type { ArticleSource, StudyRef } from "../src/lib/articles";
import { findRefs } from "../src/lib/refs";

const ROOT = path.resolve(import.meta.dirname, "..");
const TEXTS = path.join(ROOT, "data", "texts");

/** Works whose books are not listed one by one (a reader knows "the Bible"; 20 book names would be noise). */
const NO_BOOK_LIST = new Set(["bible", "tanakh"]);
/** At most this many book names under one work. */
const BOOKS_MAX = 4;

/** The running text the reader scans for references: links and headings left out, as there (article-reader.tsx). */
const plain = (html: string) =>
  html
    .replace(/<(a|h[1-3])\b[^>]*>[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');

/** Does version `v` of `work` have `book`? (No text folder for the version at all: trust the catalog.) */
function hasBook(work: string, v: string, book: string) {
  const dir = path.join(TEXTS, work, v);
  return !existsSync(dir) || existsSync(path.join(dir, book));
}

/** The words that name a version in an AI note: its translator's surname ("Pickthall's Qur'an") or its name ("King James Version"). */
const namesOf = (v: { name: string; translator: string }) => {
  const sur = /([A-ZÀ-Ý][\p{L}'-]{2,})\s*(?:[,(;]|$)/u.exec(v.translator.replace(/\s*\(.*$/, ""))?.[1];
  return [sur, v.name.replace(/\s*\(.*$/, "")].filter((x): x is string => !!x && x.length >= 3);
};

/**
 * The version a citation of work/book quotes: its ?v= (first one); a link without one: the translation that link
 * opens (the first English default), so the credit names what the reader will see. A reference written in the text
 * (no link): an English version the article's AI note names ("Taylor's Pirkei Avot"; several named: the default among
 * them first); else the first English default; else the first English version. Only one that has the book.
 */
export function versionFor(work: string, book: string, asked?: string, note = "", link = false) {
  const english = (id: string) => getVersion(id)?.language === "en";
  const all = versionsForWork(work).filter((v) => v.language === "en");
  const defaults = defaultVersionIds(work).filter(english);
  const named = link ? [] : all.filter((v) => namesOf(v).some((n) => note.includes(n))).map((v) => v.id);
  const rank = (id: string) => (defaults.includes(id) ? defaults.indexOf(id) : defaults.length);
  const order = [
    ...(asked ? asked.split(",").filter(Boolean) : []),
    ...named.sort((x, y) => rank(x) - rank(y)),
    ...defaults,
    ...all.map((v) => v.id),
  ];
  for (const id of order) {
    const v = getVersion(id);
    if (v && v.work === work && v.language === "en" && hasBook(work, id, book)) return v;
  }
  return undefined;
}

/** "tr. Marmaduke Pickthall", "by William James", "AI translation (Claude, Anthropic) from the Arabic", or the version's name. */
export function creditOf(v: { name: string; translator: string; kind: string; credit?: string }) {
  // the catalog's own line when "tr." would be wrong or too long ("retold by Lewis Spence", "collected by K. Langloh
  // Parker, as told by the Noongahburrah (Yuwaalaraay) people")
  if (v.credit) return v.credit;
  const t = v.translator.trim();
  if (v.kind === "ai" || /^AI translation/i.test(t)) return t;
  const own = /^(.*?)\s*\(written in English\)$/.exec(t);
  if (own) return `by ${own[1]}`;
  // a committee, a series or a note ("Translators commissioned by…", "Various, as…"): the version's own name says it better
  // (a long list of names is kept whole: shortening it lost who told the stories, and the version's name repeats the title)
  if (/^(Translators|Various|Authorized|Anonymous|Original|Arabic|Hebrew|The )/.test(t)) return v.name;
  return `tr. ${t}`;
}

/** "1930", or the catalog's note when it holds the year ("1611 translation, 1769 Oxford standard text"). */
export function yearOf(v: { year: number; yearNote?: string }) {
  if (v.yearNote && v.yearNote.length <= 50 && v.yearNote.includes(String(v.year))) return v.yearNote;
  return v.year > 0 ? String(v.year) : "";
}

/** The chapter in our reader, with ?v= only when the bare address would open another translation first. */
function hrefFor(c: { work: string; book: string; chapter: number }, v: string) {
  const first = defaultVersionIds(c.work).find((id) => getVersion(id)?.language === "en");
  return `/read/${c.work}/${c.book}/${c.chapter}${v === first ? "" : `?v=${v}`}`;
}

/** `link`: the article links it (the reader opens the link's translation); else a reference written in the text. */
type Cite = { work: string; book: string; chapter: number; v?: string; href: string; link?: boolean };

/** Every chapter the HTML links to in our reader, in order. */
export function linkedCites(html: string): Cite[] {
  const out: Cite[] = [];
  for (const m of html.matchAll(/href="(\/read\/([a-z0-9-]+)\/([a-z0-9-]+)\/(\d{1,4})([?#][^"]*)?)"/g)) {
    const [, , work, book, ch, rest = ""] = m;
    const v = /[?&]v=([^&#]+)/.exec(rest)?.[1];
    out.push({ work, book, chapter: Number(ch), v: v ? decodeURIComponent(v) : undefined, href: `/read/${work}/${book}/${ch}${v ? `?v=${v}` : ""}`, link: true });
  }
  return out;
}

/**
 * The sources of one depth: its HTML (after the study marks) and the study refs found in it. `named`: books it
 * mentions that are not on this site ("Purity and Danger (Mary Douglas)").
 */
export function articleSources(html: string, study: StudyRef[] = [], note = ""): { sources: ArticleSource[]; named: string[] } {
  const cites = linkedCites(html);
  const tanakh = cites.some((c) => c.work === "tanakh");
  for (const r of findRefs(plain(html))) {
    // (a two-letter word that only looks like a book: "Mark III No 11" is not Noah; "MN 10", "Ps 23" are kept)
    const name = r.label.replace(/\s?\d.*$/, "").replace(/\.$/, "");
    if (name.length < 3 && name !== name.toUpperCase() && !/^(Ps|Mt|Mk|Lk|Jn)$/.test(name)) continue;
    const { book, chapter } = r.ref;
    const work = r.ref.work === "bible" && tanakh && findBook("tanakh", book) ? "tanakh" : r.ref.work;
    cites.push({ work, book, chapter, href: `/read/${work}/${book}/${chapter}` });
  }
  // books the study guide found (references.json): those on this site count as cited
  const named: string[] = [];
  for (const r of study) {
    if (r.kind !== "book") continue;
    const c = r.read ? linkedCites(`href="${r.read}"`)[0] : undefined;
    if (c) cites.push(c);
    else named.push(r.by ? `${r.label} (${r.by})` : r.label);
  }
  const byKey = new Map<string, ArticleSource>();
  const count = new Map<string, number>();
  for (const c of cites) {
    if (!findBook(c.work, c.book)) continue; // a book the catalog doesn't have (a typo, a Library book): left out
    const v = versionFor(c.work, c.book, c.v, note, c.link);
    if (!v) continue;
    const key = `${c.work}|${v.id}`;
    let s = byKey.get(key);
    if (!s) {
      const work = catalog.works.find((w) => w.id === c.work);
      if (!work) continue;
      s = { work: c.work, title: work.name, version: v.id, credit: creditOf(v), year: yearOf(v), href: hrefFor(c, v.id), ...(v.kind === "ai" ? { ai: true } : {}) };
      byKey.set(key, s);
    }
    count.set(key, (count.get(key) ?? 0) + 1);
    if (!NO_BOOK_LIST.has(c.work) && booksOfWork(c.work).length > 1) {
      const name = findBook(c.work, c.book)!.name;
      if (name !== s.title && !(s.books ?? []).includes(name)) s.books = [...(s.books ?? []), name];
    }
  }
  // the most cited first (then in the order the article first cites them: the sort is stable)
  const sources = [...byKey]
    .sort((a, b) => (count.get(b[0]) ?? 0) - (count.get(a[0]) ?? 0))
    .map(([, s]) => (s.books && s.books.length > BOOKS_MAX ? { ...s, books: s.books.slice(0, BOOKS_MAX), more: s.books.length - BOOKS_MAX } : s));
  return { sources, named: [...new Set(named)] };
}
