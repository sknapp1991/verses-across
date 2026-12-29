/**
 * The interface's words (Dec 28, docs/multilingual-plan.md section 5). No library: string tables per language and a
 * tiny lookup, safe on the server and in the browser (and on Safari 15.6).
 *
 *   en.ts  every key, in English: THE list (tsc rejects a key that isn't in it).
 *   es.ts  Spanish, key by key; a key it lacks shows in English (scripts/test-i18n.mts reports the coverage).
 *
 * In a client component: `const t = useT();` then `t("bar.menu")` (i18n/use-t.tsx; it follows the reader's
 * Interface language). In a server component: `<T k="bar.menu" />` from use-t.tsx (the words switch once the page is
 * in the browser), or `t()` from here for English-only places (metadata, server-only pages).
 * Placeholders are {name}: t("menu.level", { n: 3 }). Plurals: two keys, "x.one" and "x.other", picked by
 * `plural(t, "menu.new", n)` (English and Spanish both use one for 1 and other for everything else, 0 included).
 */
import { en, type MsgKey } from "./en";
import { es } from "./es";
import type { UiLang } from "./ui-lang-flag";
import { bibleLanguageEs, bookNameEs, chapterNameEs, groupNameEs, languageNameEs, sectionNameEs, traditionNameEs } from "./books-es";

export type { MsgKey } from "./en";
export type { UiLang } from "./ui-lang-flag";
export type Vars = Record<string, string | number>;
export type Translate = (key: MsgKey, vars?: Vars) => string;

const TABLES: Record<UiLang, Partial<Record<MsgKey, string>>> = { en, es };

/** A plural's base key: "menu.new" for the pair "menu.new.one" / "menu.new.other". */
export type PluralBase = { [K in MsgKey]: K extends `${infer B}.one` ? (`${B}.other` extends MsgKey ? B : never) : never }[MsgKey];
/** The plural form for a count: "one" for 1, "other" for the rest (the rule English and Spanish share). */
export const pluralForm = (n: number): "one" | "other" => (n === 1 ? "one" : "other");
/** A counted phrase in the right form: plural(t, "menu.new", 3) is "3 new"; `n` is passed as {n} with the other vars. */
export function plural(tr: Translate, base: PluralBase, n: number, vars?: Vars): string {
  return tr(`${base}.${pluralForm(n)}` as MsgKey, { n, ...vars });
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
    bound.set(lang, f);
  }
  return f;
}

/**
 * A Bible book's name in the interface language (for Spanish, modern names mostly as in the Reina-Valera: books-es.ts), for chrome only
 * (the menu, titles); any other work keeps its catalog name. `work`/`id` as in the catalog ("bible", "jhn").
 */
export function bookLabel(lang: UiLang, work: string | undefined, id: string | undefined, name: string): string {
  if (lang === "es" && work === "bible" && id) return bookNameEs(id, name);
  return name;
}

/**
 * A catalog book entry with its names in the interface language (for chapterTitle: "Juan 3", "Salmo 23"); any other
 * work, or English, is the entry itself.
 */
export function bookItem<T extends { work?: string; id: string; name: string; chapterName?: string }>(lang: UiLang, item: T): T {
  if (lang !== "es" || item.work !== "bible") return item;
  return { ...item, name: bookNameEs(item.id, item.name), chapterName: chapterNameEs(item.id) ?? (item.chapterName ? bookNameEs(item.id, item.chapterName) : undefined) };
}

/** A language's name in the interface language (`name`: its English name, kept in English). */
export function languageLabel(lang: UiLang, code: string, name: string): string {
  return lang === "es" ? languageNameEs(code, name) : name;
}
/** A Bible's language as the interface language says it beside "Bible" (English: the name itself). */
export function bibleLanguageLabel(lang: UiLang, code: string, name: string): string {
  return lang === "es" ? bibleLanguageEs(code, name) : name;
}

/** A menu section's name (Old Testament...) in the interface language; others keep the catalog's. */
export function sectionLabel(lang: UiLang, id: string, name: string): string {
  return lang === "es" ? (sectionNameEs(id) ?? name) : name;
}

/** A tradition's name in the interface language (`short`: the menu's short name where there is one). */
export function traditionLabel(lang: UiLang, id: string, name: string, short = false): string {
  return lang === "es" ? (traditionNameEs(id, short) ?? name) : name;
}
/** A menu group's or layer's name ("Catholic canon", "Beyond the canon") in the interface language. */
export function groupLabel(lang: UiLang, name: string): string {
  return lang === "es" ? groupNameEs(name) : name;
}
