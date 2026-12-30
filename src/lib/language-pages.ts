/**
 * The languages' own pages (Dec 30, the owner's yes): /languages lists every language a site carries, and
 * /languages/<code> lists every version in that language, across works, with what it covers, its licence, where to
 * start reading and (where we may pass it on) its "Reuse this text" page. So someone searching for scripture in their
 * own language can find it. Pages: src/app/languages/page.tsx and src/app/languages/[code]/page.tsx; what each version
 * covers is read from its text files at build time (src/lib/language-scope-server.ts) and worded here (describeScope).
 *
 * Addresses use the catalog's language codes (src/lib/languages.ts) in lower case: /languages/vi, /languages/zh-hans,
 * /languages/dji. A code with a script subtag whose own language has no other page (Romanian in Cyrillic letters,
 * "ro-Cyrl") is shown on its language's page (/languages/ro), in a section for that script, so a later Latin-letter
 * Romanian joins the same page. "zh" here is Classical Chinese, so the modern Chinese Bibles (zh-Hans, zh-Hant) keep a
 * page each.
 *
 * Plain data, no Next.js imports: the sitemap (sitemap-parts.ts) and scripts/test-languages-pages.mts use it.
 */
import { booksOfWork, catalog, isLiteratureWork, sideOfWork, type BookEntry } from "./catalog";
import { getLanguage, LANGUAGES, type Language } from "./languages";
import type { Version } from "./schema";
import type { Side } from "./site";

/** The four-letter script subtags we use, in words (a section heading on a merged page). */
const SCRIPT_NAMES: Record<string, string> = { Cyrl: "Cyrillic letters", Latn: "Latin letters", Arab: "Arabic letters", Deva: "Devanagari", Hans: "Simplified characters", Hant: "Traditional characters" };

/** A merged page's own English and native name, where its base language isn't in LANGUAGES itself. */
const BASE_NAMES: Record<string, { name: string; native: string; dir: "ltr" | "rtl" }> = {
  ro: { name: "Romanian", native: "Română", dir: "ltr" },
};

export type LanguagePage = {
  /** The address part, lower case: /languages/<slug>. */
  slug: string;
  /** The code for the page's lang attributes (the base language: "ro"; else the catalog code). */
  lang: string;
  name: string;
  native: string;
  dir: "ltr" | "rtl";
  /** The catalog codes on this page, in LANGUAGES order (one, or a language's scripts). */
  codes: string[];
  /** This site's versions in these codes, in catalog order (gap fillers left out: they show inside another column). */
  versions: Version[];
};

/** "ro-Cyrl" → ["ro", "Cyrl"]; "zh-Hans" → ["zh", "Hans"]; "vi" → ["vi", null]. */
function splitCode(code: string): [string, string | null] {
  const m = /^([a-z]{2,3})-([A-Z][a-z]{3})$/.exec(code);
  return m ? [m[1], m[2]] : [code, null];
}

/** The page a catalog code is shown on (its slug). */
export function pageSlugOf(code: string): string {
  const [base, script] = splitCode(code);
  // a script variant joins its language's page, unless that code is a different language of its own ("zh": Classical Chinese)
  if (script && !LANGUAGES.some((l) => l.code === base)) return base.toLowerCase();
  return code.toLowerCase();
}

/** The script section's heading for a code on a merged page ("In Cyrillic letters"), or null. */
export function scriptLabel(code: string): string | null {
  const [, script] = splitCode(code);
  return script ? `In ${SCRIPT_NAMES[script] ?? `${script} script`}` : null;
}

const isShown = (v: Version) => !v.fillsGap;

/** Every language page of a site, alphabetical by English name. */
export function languagePages(side: Side): LanguagePage[] {
  const bySlug = new Map<string, LanguagePage>();
  const order = new Map(LANGUAGES.map((l, i) => [l.code, i]));
  for (const v of catalog.versions) {
    if (!isShown(v) || sideOfWork(v.work) !== side) continue;
    const slug = pageSlugOf(v.language);
    let p = bySlug.get(slug);
    if (!p) {
      const [base, script] = splitCode(v.language);
      const merged = script && slug === base.toLowerCase();
      const l: Language | { name: string; native: string; dir: "ltr" | "rtl" } = merged ? (BASE_NAMES[base] ?? { ...getLanguage(base) }) : getLanguage(v.language);
      p = { slug, lang: merged ? base : v.language, name: l.name, native: l.native, dir: l.dir, codes: [], versions: [] };
      bySlug.set(slug, p);
    }
    if (!p.codes.includes(v.language)) p.codes.push(v.language);
    p.versions.push(v);
  }
  for (const p of bySlug.values()) p.codes.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
  return [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name, "en"));
}

export const languagePath = (slug: string) => `/languages/${slug}`;
export const LANGUAGES_PATH = "/languages";

/** The page for a version's language (its address), for links from a version's other pages. */
export const languagePathOf = (v: Pick<Version, "language">) => languagePath(pageSlugOf(v.language));

/** The native name, when it says something the English name doesn't (Hausa's native name repeats the English one). */
export const nativeShown = (p: Pick<LanguagePage, "name" | "native">) => (p.native.trim().toLowerCase() !== p.name.trim().toLowerCase() ? p.native : null);

/**
 * A page whose texts are all in a script the language isn't usually written in (Romanian, here only in Cyrillic
 * letters): "in Cyrillic letters", for its title and description; null otherwise. (A merged page always gathers
 * script variants of a language whose own code isn't in the catalog, so one script there is the unusual one.)
 */
export function scriptNote(p: Pick<LanguagePage, "codes" | "lang">): string | null {
  if (p.codes.length !== 1 || p.codes[0] === p.lang) return null;
  const [, script] = splitCode(p.codes[0]);
  return script ? `in ${SCRIPT_NAMES[script] ?? `${script} script`}` : null;
}

export const hasBible = (p: LanguagePage) => p.versions.some((v) => v.work === "bible");
const n = (x: number) => x.toLocaleString("en-US");

/** "1 Bible translation", "2 Bible translations · 4 other texts", "3 texts" (the list's count for a language). */
export function countLine(p: LanguagePage): string {
  const bibles = p.versions.filter((v) => v.work === "bible").length;
  const other = p.versions.length - bibles;
  const parts: string[] = [];
  if (bibles) parts.push(`${n(bibles)} ${bibles === 1 ? "Bible translation" : "Bible translations"}`);
  if (other) parts.push(`${n(other)} ${bibles ? "other " : ""}${other === 1 ? "text" : "texts"}`);
  return parts.join(" · ");
}

/**
 * How much of the Bible the page's best Bible covers (from describeScope: language-scope-server.ts at build time):
 * "whole" (a whole Bible, Old or New Testament), "portions", or null (no Bible, or not known).
 */
export type BibleReach = "whole" | "portions" | null;
export const bibleReach = (scopes: readonly Scope[]): BibleReach => (scopes.some((s) => s.whole) ? "whole" : scopes.length ? "portions" : null);

/**
 * The page's <title> (the layout adds the site's name). "Bible" only when a Bible is here, and "Bible portions" when
 * no version has a whole Bible or Testament; the other works are "texts" (a page may hold poetry or philosophy, so
 * never "scripture" for all of it). The native name after a dash when it differs from the English one.
 */
export function languageTitle(p: LanguagePage, side: Side, reach: BibleReach = "whole"): string {
  const bible = hasBible(p);
  const others = p.versions.some((v) => v.work !== "bible");
  const b = reach === "portions" ? "Bible portions" : "Bible";
  const what = side === "library" ? "books" : bible ? (others ? `${b} and other texts` : b) : "texts";
  const native = nativeShown(p);
  const sn = scriptNote(p);
  return `${p.name} ${what}${sn ? ` ${sn}` : ""}${native ? ` — ${native}` : ""}`;
}

/**
 * The meta description: what is here, in plain words, free to read. `best`: the best Bible's scope (a whole Bible or
 * Testament said so; else its line, "2 books of the New Testament: …", as it is).
 */
export function languageDescription(p: LanguagePage, side: Side, siteName: string, best?: Pick<Scope, "whole" | "line">): string {
  const works = [...new Set(p.versions.map((v) => v.work))];
  const native = nativeShown(p);
  const sn = scriptNote(p);
  const head = `${countLine(p)} in ${p.name}${native ? ` (${native})` : ""}${sn ? `, ${sn}` : ""}, free to read on ${siteName}`;
  const cut = (t: string, max: number) => (t.length > max ? `${t.slice(0, max).replace(/[,;:\s]+[^,;:\s]*$/, "")}…` : t);
  const WHOLE = { bible: "the whole Bible", nt: "the New Testament", ot: "the Old Testament" } as const;
  const bible = best?.whole ? ` Includes ${WHOLE[best.whole]}.` : best?.line ? ` Bible portions: ${cut(best.line, 110)}${/…$/.test(cut(best.line, 110)) ? "" : "."}` : "";
  const tail = side === "library" ? " Each opens at its first chapter." : ` Each with its licence and where to start reading${works.length > 1 ? `, across ${n(works.length)} works` : ""}.`;
  return `${head}.${bible}${tail}`;
}

/* ---------- what a version covers ---------- */

/** A book a version has text in; `full`: every chapter has text (null: not known, the work has no verse index). */
export type BookHas = { full: boolean | null };
export type Coverage = Map<string, BookHas>;

export type Scope = {
  /** The line shown ("Whole Bible", "New Testament", "3 books of the New Testament: …"), or "" (nothing to say). */
  line: string;
  /** Claims a whole Bible / testament: set only when every book of it has every chapter. */
  whole: "bible" | "ot" | "nt" | null;
  /** Some book is missing or only in part. */
  partial: boolean;
};

const BIBLE_GROUPS = (() => {
  const books = booksOfWork("bible");
  const of = (id: string) => books.filter((b) => b.collection.id === id);
  return { ot: of("ot"), nt: of("nt"), apo: of("apocrypha") };
})();

const plural = (x: number, one: string, many = `${one}s`) => `${n(x)} ${x === 1 ? one : many}`;
const nameOf = (b: BookEntry, has: Coverage) => `${b.name}${has.get(b.id)?.full === false ? " (in part)" : ""}`;

/** One testament's phrase, or null when the version has none of it. */
function testament(label: string, books: readonly BookEntry[], has: Coverage): { text: string; full: boolean } | null {
  const present = books.filter((b) => has.has(b.id));
  if (!present.length) return null;
  const inPart = present.filter((b) => has.get(b.id)?.full !== true);
  if (present.length === books.length && !inPart.length) return { text: label, full: true };
  if (present.length === books.length) return { text: `${label}, some books in part: ${inPart.map((b) => b.name).join(", ")}`, full: false };
  return { text: `${plural(present.length, "book")} of the ${label}: ${present.map((b) => nameOf(b, has)).join(", ")}`, full: false };
}

/** What a version covers, in words, from the books it has text in (null: its files couldn't be read). */
export function describeScope(v: Pick<Version, "work">, has: Coverage | null): Scope {
  if (!has || !has.size) return { line: "", whole: null, partial: false };
  if (v.work === "bible") {
    const ot = testament("Old Testament", BIBLE_GROUPS.ot, has);
    const nt = testament("New Testament", BIBLE_GROUPS.nt, has);
    const apo = BIBLE_GROUPS.apo.filter((b) => has.has(b.id));
    const apoText = apo.length ? `${plural(apo.length, "book")} of the Apocrypha & Deuterocanon: ${apo.map((b) => nameOf(b, has)).join(", ")}` : "";
    const partial = !(ot?.full && nt?.full);
    if (ot?.full && nt?.full) return { line: `Whole Bible${apoText ? `, with ${apoText}` : ""}`, whole: "bible", partial: false };
    const parts = [nt, ot].filter((x): x is { text: string; full: boolean } => !!x).map((x) => x.text);
    if (apoText) parts.push(apoText);
    return { line: parts.join("; "), whole: nt?.full ? "nt" : ot?.full ? "ot" : null, partial };
  }
  // Library books: one book each; nothing to add to its title
  if (isLiteratureWork(v.work)) return { line: "", whole: null, partial: false };
  const books = booksOfWork(v.work);
  if (books.length < 2) return { line: "", whole: null, partial: false };
  const present = books.filter((b) => has.has(b.id));
  // without a verse index we know which books have text, not whether every chapter does: "has text in", no "whole"
  if (present.length === books.length) return { line: `Has text in all ${n(books.length)} of its books`, whole: null, partial: false };
  const list = present.length <= 12 ? `: ${present.map((b) => nameOf(b, has)).join(", ")}` : "";
  return { line: `Has text in ${n(present.length)} of its ${n(books.length)} books${list}`, whole: null, partial: true };
}

/** Where "Start reading" opens: Genesis 1 for a Bible with the Old Testament whole, Matthew 1 for a New Testament, else the first chapter with text. */
export function startBook(v: Pick<Version, "work">, has: Coverage | null, scope: Scope): string | null {
  if (v.work === "bible" && (scope.whole === "bible" || scope.whole === "ot")) return "gen";
  if (v.work === "bible" && scope.whole === "nt") return "mat";
  const books = booksOfWork(v.work);
  if (!has) return books[0]?.id ?? null;
  return books.find((b) => has.has(b.id))?.id ?? null;
}
