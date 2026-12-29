/**
 * The interface's words (Dec 28, docs/multilingual-plan.md section 5). No library: string tables per language and a
 * tiny lookup, safe on the server and in the browser (and on Safari 15.6).
 *
 *   en.ts  every key, in English: THE list (tsc rejects a key that isn't in it).
 *   es.ts, pt.ts, fr.ts  Spanish, Portuguese (Brazil), French, key by key; a key one lacks shows in English
 *          (scripts/test-i18n.mts reports the coverage).
 *
 * In a client component: `const t = useT();` then `t("bar.menu")` (i18n/use-t.tsx; it follows the reader's
 * Interface language). In a server component: `<T k="bar.menu" />` from use-t.tsx (the words switch once the page is
 * in the browser), or `t()` from here for English-only places (metadata, server-only pages).
 * Placeholders are {name}: t("menu.level", { n: 3 }). Plurals: two keys, "x.one" and "x.other", picked by
 * `plural(t, "menu.new", n)`: "one" for 1 in English and Spanish (0 is "other": "0 new"), for 0 and 1 in Portuguese
 * (Brazil) and French ("0 nouveau"); "other" for the rest (pluralForm).
 */
import { en, type MsgKey } from "./en";
import { es } from "./es";
import { pt } from "./pt";
import { fr } from "./fr";
import type { UiLang } from "./ui-lang-flag";
import { bibleLanguageEs, bookNameEs, chapterNameEs, groupNameEs, languageNameEs, sectionNameEs, traditionNameEs } from "./books-es";
import { bibleLanguagePt, bookNamePt, chapterNamePt, groupNamePt, languageNamePt, sectionNamePt, traditionNamePt } from "./books-pt";
import { bibleLanguageFr, bookNameFr, chapterNameFr, groupNameFr, languageNameFr, sectionNameFr, traditionNameFr } from "./books-fr";
import { SHELVES } from "./shelves";

export type { MsgKey } from "./en";
export type { UiLang } from "./ui-lang-flag";
export type Vars = Record<string, string | number>;
export type Translate = (key: MsgKey, vars?: Vars) => string;

const TABLES: Record<UiLang, Partial<Record<MsgKey, string>>> = { en, es, pt, fr };

/** A plural's base key: "menu.new" for the pair "menu.new.one" / "menu.new.other". */
export type PluralBase = { [K in MsgKey]: K extends `${infer B}.one` ? (`${B}.other` extends MsgKey ? B : never) : never }[MsgKey];
/**
 * The plural form for a count (CLDR's rules for these languages, whole numbers): English and Spanish "one" for 1 only;
 * Portuguese (Brazil) and French "one" for 0 and 1 too ("0 nouveau", "1 nouveau", "2 nouveaux"); "other" for the rest.
 */
export const pluralForm = (n: number, lang: UiLang = "en"): "one" | "other" => (n === 1 || (n === 0 && (lang === "pt" || lang === "fr")) ? "one" : "other");
/** A translate function's language, where it carries one (translator() and use-t.tsx tNow set `uiLang`). */
const langOf = (tr: Translate): UiLang | undefined => (tr as Translate & { uiLang?: UiLang }).uiLang;
/**
 * A counted phrase in the right form: plural(t, "menu.new", 3) is "3 new"; `n` is passed as {n} with the other vars.
 * `tr` from translator()/useT()/tNow knows its language; any other function is taken as English (`lang` overrides).
 */
export function plural(tr: Translate, base: PluralBase, n: number, vars?: Vars, lang?: UiLang): string {
  return tr(`${base}.${pluralForm(n, lang ?? langOf(tr) ?? "en")}` as MsgKey, { n, ...vars });
}

/** {name} placeholders filled from `vars` (one missing stays as written, so it shows up in testing). */
export function fill(s: string, vars?: Vars): string {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all));
}

/** A key's words in `lang`, else in English. */
export function translate(lang: UiLang, key: MsgKey, vars?: Vars): string {
  return fill(TABLES[lang][key] ?? en[key] ?? key, vars);
}

/** English (the server's language, and everyone's until they pick another). */
export const t: Translate = (key, vars) => translate("en", key, vars);

const bound = new Map<UiLang, Translate>();
/** A translate function for one language (the same function each time, so it can sit in a dependency list). */
export function translator(lang: UiLang): Translate {
  let f = bound.get(lang);
  if (!f) {
    f = (key, vars) => translate(lang, key, vars);
    Object.defineProperty(f, "uiLang", { value: lang });
    bound.set(lang, f);
  }
  return f;
}

/** Each interface language's names for the chrome (Bible books, languages, sections, traditions, groups). */
type Names = {
  book: (id: string, fallback: string) => string;
  chapter: (id: string) => string | undefined;
  language: (code: string, fallback: string) => string;
  bibleLanguage: (code: string, fallback: string) => string;
  section: (id: string) => string | undefined;
  tradition: (id: string, short?: boolean) => string | undefined;
  group: (name: string) => string;
  /** its column in shelves.ts */
  shelf: 0 | 1 | 2;
};
const NAMES: Partial<Record<UiLang, Names>> = {
  es: { book: bookNameEs, chapter: chapterNameEs, language: languageNameEs, bibleLanguage: bibleLanguageEs, section: sectionNameEs, tradition: traditionNameEs, group: groupNameEs, shelf: 0 },
  pt: { book: bookNamePt, chapter: chapterNamePt, language: languageNamePt, bibleLanguage: bibleLanguagePt, section: sectionNamePt, tradition: traditionNamePt, group: groupNamePt, shelf: 1 },
  fr: { book: bookNameFr, chapter: chapterNameFr, language: languageNameFr, bibleLanguage: bibleLanguageFr, section: sectionNameFr, tradition: traditionNameFr, group: groupNameFr, shelf: 2 },
};

/**
 * A Bible book's name in the interface language (Spanish: modern names, mostly as in the Reina-Valera, books-es.ts;
 * Portuguese: as in the Bíblia Livre, books-pt.ts; French: as in the Louis Segond 1910, books-fr.ts), for chrome only
 * (the menu, titles); any other work keeps its catalog name. `work`/`id` as in the catalog ("bible", "jhn").
 */
export function bookLabel(lang: UiLang, work: string | undefined, id: string | undefined, name: string): string {
  const n = NAMES[lang];
  return n && work === "bible" && id ? n.book(id, name) : name;
}

/**
 * A catalog book entry with its names in the interface language (for chapterTitle: "Juan 3", "Salmo 23", "Psaume 23");
 * any other work, or English, is the entry itself.
 */
export function bookItem<T extends { work?: string; id: string; name: string; chapterName?: string }>(lang: UiLang, item: T): T {
  const n = NAMES[lang];
  if (!n || item.work !== "bible") return item;
  return { ...item, name: n.book(item.id, item.name), chapterName: n.chapter(item.id) ?? (item.chapterName ? n.book(item.id, item.chapterName) : undefined) };
}

// Language names the tables don't have, from the browser (Intl.DisplayNames: Safari 14.1+), lowercase as these
// languages write them; anything it can't name keeps its English name.
const display = new Map<UiLang, Intl.DisplayNames | null>();
function displayName(lang: UiLang, code: string): string | undefined {
  let d = display.get(lang);
  if (d === undefined) {
    try {
      d = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames([lang === "pt" ? "pt-BR" : lang], { type: "language", fallback: "none" }) : null;
    } catch {
      d = null;
    }
    display.set(lang, d);
  }
  if (!d) return undefined;
  try {
    const s = d.of(code);
    return s && s.toLowerCase() !== code.toLowerCase() ? s.toLocaleLowerCase(lang) : undefined;
  } catch {
    return undefined;
  }
}

/** A language's name in the interface language (`name`: its English name, kept in English), lowercase outside English. */
export function languageLabel(lang: UiLang, code: string, name: string): string {
  const n = NAMES[lang];
  if (!n) return name;
  const own = n.language(code, "");
  return own || displayName(lang, code) || name;
}
/** A language's name as a heading or list label: languageLabel with a capital first letter ("Francés", "Anglais"). */
export function languageHeading(lang: UiLang, code: string, name: string): string {
  const s = languageLabel(lang, code, name);
  return lang === "en" ? s : s.charAt(0).toLocaleUpperCase(lang) + s.slice(1);
}
/** A Bible's language as the interface language says it beside "Bible" (English: the name itself). */
export function bibleLanguageLabel(lang: UiLang, code: string, name: string): string {
  const n = NAMES[lang];
  return n ? n.bibleLanguage(code, name) : name;
}

/** A menu section's or shelf's name (Old Testament, Torah...) in the interface language; one without keeps the catalog's. */
export function sectionLabel(lang: UiLang, id: string, name: string): string {
  const n = NAMES[lang];
  return n ? (n.section(id) ?? SHELVES[id]?.[n.shelf] ?? name) : name;
}

/** A tradition's name in the interface language (`short`: the menu's short name where there is one). */
export function traditionLabel(lang: UiLang, id: string, name: string, short = false): string {
  const n = NAMES[lang];
  return n ? (n.tradition(id, short) ?? name) : name;
}
/** A menu group's or layer's name ("Catholic canon", "Beyond the canon") in the interface language. */
export function groupLabel(lang: UiLang, name: string): string {
  const n = NAMES[lang];
  return n ? n.group(name) : name;
}
