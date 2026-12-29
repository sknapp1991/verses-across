/**
 * The interface's string tables (src/i18n; docs/i18n-es-glossary.md).
 *   npx tsx scripts/test-i18n.mts
 *
 * Fails when:
 *  - a key used in the code (t("…"), tr("…"), tNow("…"), <T k="…" />, a template key like t(`set.${id}`), or a key
 *    string kept in a list) is missing from the English table (en.ts, THE list);
 *  - a key is in two areas (src/i18n/strings/*.ts), or a Spanish, Portuguese or French line names a key English
 *    doesn't have;
 *  - a translated line's {placeholders} differ from the English line's (a missing {n} would show "{n}" or drop a number);
 *  - a translated line is empty, or is the English line unchanged where that can't be right (more than one word);
 *  - Portuguese or French lacks a key (both are at 100%: a new English key needs its pt and fr lines too);
 *  - the plural rule is wrong (French and Portuguese take the singular for 0 and 1);
 *  - the English table drifts from the English it replaced in a lib that tests read (the front door's answers, Home's
 *    line, Go deeper's cards);
 *  - a Bible book in the catalog has no Spanish (modern, mostly Reina-Valera), Portuguese (Bíblia Livre) or French
 *    (Louis Segond 1910) name, or a known name is wrong; a tradition has no name in one of them.
 * Reports (never fails): each language's coverage, overall and per area; shelves with no translated name; English keys
 * no code uses.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { en, AREAS, type MsgKey } from "../src/i18n/en";
import { es } from "../src/i18n/es";
import { pt } from "../src/i18n/pt";
import { fr } from "../src/i18n/fr";
import { translate, translator, fill, bookItem, bookLabel, plural, pluralForm, t, groupLabel, languageHeading, languageLabel, sectionLabel, traditionLabel, bibleLanguageLabel } from "../src/i18n";
import { BOOK_IDS_ES, bookNameEs, traditionNameEs } from "../src/i18n/books-es";
import { BOOK_IDS_PT, bookNamePt, traditionNamePt } from "../src/i18n/books-pt";
import { BOOK_IDS_FR, bookNameFr, traditionNameFr } from "../src/i18n/books-fr";
import { SHELVES } from "../src/i18n/shelves";
import { HINT_TEXT } from "../src/lib/helper-showcase";
import { DOOR_CHOICES, bibleHint } from "../src/lib/front-door";
import { homeLine } from "../src/lib/simple-home";
import { catalog } from "../src/lib/catalog";
import { ACCENT_NAMES, PALETTE_PREVIEW } from "../src/lib/palette";
import { SPACING_NAMES } from "../src/lib/text-spacing";
import { STREAK_VIEWS } from "../src/lib/streak-view";

let pass = 0;
let fail = 0;
const ok = (c: boolean, what: string) => {
  if (c) pass++;
  else {
    fail++;
    console.log("FAIL", what);
  }
};

const EN = en as Record<string, string>;
const ES = es as Record<string, string | undefined>;
const TABLES = { es, pt, fr } as Record<"es" | "pt" | "fr", Record<string, string | undefined>>;
const keys = Object.keys(EN);

/* ---------- 1. every key the code uses is in English ---------- */
function walk(dir: string, out: string[] = []) {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|mts)$/.test(f)) out.push(p);
  }
  return out;
}
const files = walk("src").filter((f) => !f.replace(/\\/g, "/").startsWith("src/i18n/strings/"));
const PREFIXES = [...new Set(keys.map((k) => k.split(".")[0]))];
const keyLike = new RegExp(`^(?:${PREFIXES.join("|")})\\.[\\w.-]+$`);
const used = new Set<string>();
const templates: { file: string; tpl: string }[] = [];
const missing: string[] = [];
let callSites = 0;
for (const f of files) {
  const src = readFileSync(f, "utf8");
  if (!/@\/i18n|\.\.\/i18n|from "\.\/index"|from "\.\/en"/.test(src) && !f.replace(/\\/g, "/").startsWith("src/i18n/")) continue;
  // plural(t, "menu.new", n): a base with its .one and .other
  for (const m of src.matchAll(/\bplural\(\s*\w+,\s*"([^"]+)"/g)) {
    callSites++;
    for (const f2 of ["one", "other"]) {
      used.add(`${m[1]}.${f2}`);
      if (!(`${m[1]}.${f2}` in EN)) missing.push(`${f}: ${m[1]}.${f2}`);
    }
  }
  // calls with a plain key
  for (const m of src.matchAll(/\b(?:t|tr|tNow|translate\([^,]+,)\(\s*"([^"]+)"/g)) {
    callSites++;
    used.add(m[1]);
    if (!(m[1] in EN)) missing.push(`${f}: ${m[1]}`);
  }
  for (const m of src.matchAll(/<T k="([^"]+)"/g)) {
    callSites++;
    used.add(m[1]);
    if (!(m[1] in EN)) missing.push(`${f}: ${m[1]}`);
  }
  // template keys, in a call or kept for one (t(`set.${id}`), `set.${id}.hint`): each must match at least one key
  callSites += [...src.matchAll(/\b(?:t|tr|tNow)\(\s*`([^`]+)`/g)].length;
  for (const m of src.matchAll(/`([a-z][\w-]*\.[^`\s]*\$\{[^`\s]*)`/g)) if (PREFIXES.includes(m[1].split(".")[0])) templates.push({ file: f, tpl: m[1] });
  // key strings kept in lists or ternaries (["ctl.columns", ...], t(cond ? "a.b" : "c.d")): any quoted string shaped like a key
  for (const m of src.matchAll(/"([a-z][\w-]*\.[\w.-]+)"/g))
    if (keyLike.test(m[1]) && !/\.(tsx?|json|webp|png|svg|com|org|css|mts)$/.test(m[1]) && !(`${m[1]}.one` in EN && `${m[1]}.other` in EN)) {
      used.add(m[1]);
      if (!(m[1] in EN)) missing.push(`${f}: ${m[1]}`);
    }
}
for (const { file, tpl } of templates) {
  const re = new RegExp(`^${tpl.replace(/[.*+?^()|[\]\\]/g, "\\$&").replace(/\$\{[^}]+\}/g, "[\\w-]+")}$`);
  const hits = keys.filter((k) => re.test(k));
  hits.forEach((k) => used.add(k));
  if (!hits.length) missing.push(`${file}: \`${tpl}\` (no key matches)`);
}
ok(callSites > 400, `the code calls t() (${callSites} call sites found: the scan works)`);
ok(missing.length === 0, `every key used is in en.ts${missing.length ? `: ${missing.slice(0, 20).join("; ")}` : ""}`);
// planted: the scan would catch a missing key
{
  const planted = 'const x = t("bar.noSuchKey");';
  const m = /\b(?:t|tr|tNow)\(\s*"([^"]+)"/.exec(planted);
  ok(!!m && !(m[1] in EN), "planted: a t() call with an unknown key is caught");
}

/* ---------- 2. the tables are sound ---------- */
{
  const seen = new Map<string, string>();
  for (const [area, table] of Object.entries(AREAS))
    for (const k of Object.keys(table)) {
      ok(!seen.has(k), `${k}: in one area only (${seen.get(k) ?? ""} ${area})`);
      seen.set(k, area);
    }
  ok(seen.size === keys.length, "en.ts is exactly the areas' keys");
}
const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
for (const [lang, TABLE] of Object.entries(TABLES))
  for (const k of Object.keys(TABLE)) {
    ok(k in EN, `${lang}: ${k} is an English key`);
    const v = TABLE[k];
    if (!(k in EN) || v === undefined) continue;
    ok(v.trim().length > 0, `${lang}: ${k} is not empty`);
    ok(vars(v) === vars(EN[k]), `${lang}: ${k} has the same placeholders as English ({${vars(EN[k])}} vs {${vars(v)}})`);
    // the same words as English: fine for names and one-word labels (Zoom, Plan, Islam, chat), suspicious for a sentence
    if (v === EN[k] && EN[k].replace(/\{\w+\}/g, "").split(/[^A-Za-z]+/).filter((w) => w.length > 2).length > 1) ok(false, `${lang}: ${k} is still the English sentence`);
  }
// Portuguese and French: every key (a new English key needs its lines in both)
for (const lang of ["pt", "fr"] as const) {
  const lacking = keys.filter((k) => TABLES[lang][k] === undefined);
  ok(lacking.length === 0, `${lang}: every key translated${lacking.length ? ` (lacking: ${lacking.slice(0, 15).join(", ")})` : ""}`);
}
// French typography: a no-break space before : ; ? ! (never a plain space, never none after a word)
for (const k of Object.keys(fr)) {
  const v = TABLES.fr[k] ?? "";
  ok(!/ [:;?!]/.test(v), `fr: ${k} has a no-break space (not a plain one) before : ; ? !`);
  ok(!/[\p{L}\d)»][;?!]/u.test(v) && !/[\p{L})»][:](?!\/)/u.test(v), `fr: ${k} has a space before : ; ? !`);
}
for (const k of keys) ok(EN[k].trim().length > 0, `en: ${k} is not empty`);
// plurals: every .one has its .other, and the helper picks by count (one for 1 only, in English and Spanish)
for (const k of keys) if (k.endsWith(".one")) ok(k.replace(/\.one$/, ".other") in EN, `${k}: has its .other`);
ok(plural((k, v) => translate("es", k, v), "menu.new", 1) === "1 nuevo" && plural((k, v) => translate("es", k, v), "menu.new", 3) === "3 nuevos", "plural: 1 nuevo, 3 nuevos");
ok(plural((k, v) => translate("es", k, v), "home.readToday", 1) === "1 leyó hoy →" && plural((k, v) => translate("es", k, v), "home.readToday", 0) === "0 leyeron hoy →", "plural: 1 leyó, 0 leyeron");
ok(plural(t, "menu.new", 1) === "1 new" && plural(t, "menu.new", 2) === "2 new", "plural: English unchanged");
// CLDR: English and Spanish "one" for 1 only; French and Portuguese (Brazil) "one" for 0 and 1
ok(["en", "es", "pt", "fr"].map((l) => [0, 1, 2, 5].map((n) => pluralForm(n, l as "en")).join()).join("|") === "other,one,other,other|other,one,other,other|one,one,other,other|one,one,other,other", "pluralForm: 0 is singular in French and Portuguese only");
ok(plural(translator("fr"), "menu.new", 0) === translate("fr", "menu.new.one", { n: 0 }) && plural(translator("fr"), "menu.new", 2) === translate("fr", "menu.new.other", { n: 2 }), "plural: French 0 takes .one, 2 takes .other");
ok(plural(translator("pt"), "menu.new", 0) === translate("pt", "menu.new.one", { n: 0 }) && plural(translator("es"), "menu.new", 0) === "0 nuevos", "plural: Portuguese 0 takes .one, Spanish 0 still .other");
ok(plural(translator("fr"), "menu.new", 0, undefined, "en") === translate("fr", "menu.new.other", { n: 0 }), "plural: an explicit language wins");
ok(fill("Day {n} of {total}", { n: 2, total: 7 }) === "Day 2 of 7", "fill: placeholders");
ok(fill("{n} new", {}) === "{n} new", "fill: a missing value stays visible (so it shows in testing)");
ok(translate("es", "bar.menu") === "Menú" && translate("en", "bar.menu") === "Menu", "translate: Spanish and English");
ok(EN["ask.hint"] === HINT_TEXT, "the Ask bubble: same English as helper-showcase.ts HINT_TEXT");
{
  const k = keys.find((x) => ES[x] === undefined);
  if (k) ok(translate("es", k as MsgKey) === EN[k], `a key Spanish lacks (${k}) shows in English`);
}

/* ---------- 3. English stays the English it replaced ---------- */
for (const c of DOOR_CHOICES) ok(EN[`door.${c.id}.title`] === c.title && EN[`door.${c.id}.line`] === c.line, `front door ${c.id}: same English as front-door.ts`);
ok(EN["home.line.library"] === homeLine(true, true) && EN["home.line.simple"] === homeLine(false, true) && EN["home.line.adv"] === homeLine(false, false), "Home's line: same English as simple-home.ts homeLine (the server's Home)");
{
  const src = readFileSync("src/components/home-page.tsx", "utf8");
  for (const m of src.matchAll(/\{ href: "[^"]+", title: "([^"]+)", line: "([^"]+)",[^}]*k: "(\w+)" \}/g))
    ok(EN[`home.deep.${m[3]}.title`] === m[1] && EN[`home.deep.${m[3]}.line`] === m[2], `Go deeper ${m[3]}: same English as GO_DEEPER`);
}
// the AI gap-fill offers (catalog.json fillsGap.offer) read as the interface's English line does
for (const v of catalog.versions as { language: string; fillsGap?: { offer: string } }[])
  if (v.fillsGap) {
    const { getLanguage } = await import("../src/lib/languages");
    ok(translate("en", "gap.offer", { lang: getLanguage(v.language).name }) === v.fillsGap.offer, `gap offer (${v.language}): same English as the catalog`);
  }
// the looks, accents, spacing steps and streak choices (their English lives in the libs too)
for (const [id, p] of Object.entries(PALETTE_PREVIEW)) ok(EN[`ctl.pal.${id}`] === p.name && EN[`ctl.pal.${id}Hint`] === p.hint, `look ${id}: same English as palette.ts`);
for (const [id, name] of Object.entries(ACCENT_NAMES)) ok(EN[id === "auto" ? "ctl.auto" : `ctl.acc.${id}`] === name, `accent ${id}: same English as palette.ts`);
ok(["ctl.off", "ctl.aLittle", "ctl.more", "ctl.most"].map((k) => EN[k]).join() === SPACING_NAMES.join(), "spacing steps: same English as text-spacing.ts");
for (const v of STREAK_VIEWS) ok(EN[`set.streak.${v.id}`] === v.label && EN[`set.streak.${v.id}.hint`] === v.hint, `streak ${v.id}: same English as streak-view.ts`);
{
  const src = readFileSync("src/components/home-page.tsx", "utf8");
  for (const m of src.matchAll(/\{ trad: "(\w+)", name: "([^"]+)", sub: "([^"]+)"/g))
    ok(EN[`home.trad.${m[1]}`] === m[2] && EN[`home.trad.${m[1]}.sub`] === m[3], `Explore ${m[1]}: same English as EXPLORE`);
}
for (const simple of [true, false])
  for (const desk of [true, false])
    for (const touch of [true, false]) {
      const h = bibleHint({ simple, desk, touch });
      const s = bibleHint({ simple, desk, touch }, (k, v) => translate("es", k, v));
      ok(h.steps[0].startsWith(touch ? "Tap " : "Click ") && s.steps.every((x) => !/^(Tap|Click) /.test(x)), `the Bible hint in English and Spanish (${simple}, ${desk}, ${touch})`);
    }

/* ---------- 4. Bible book names (Spanish: modern, mostly Reina-Valera; Portuguese: Bíblia Livre; French: Segond 1910) ---------- */
{
  const bible = new Set<string>();
  for (const r of catalog.religions) for (const c of r.collections) for (const it of c.items) if (it.work === "bible") bible.add(it.id);
  for (const [lang, ids] of [["Spanish", BOOK_IDS_ES], ["Portuguese", BOOK_IDS_PT], ["French", BOOK_IDS_FR]] as const) {
    const lacking = [...bible].filter((id) => !ids.includes(id));
    ok(lacking.length === 0, `every Bible book in the catalog has a ${lang} name${lacking.length ? ` (lacking: ${lacking.join(", ")})` : ""}`);
  }
  const KNOWN: Record<string, string> = { gen: "Génesis", psa: "Salmos", sng: "Cantares", ecc: "Eclesiastés", jhn: "Juan", act: "Hechos", jas: "Santiago", rev: "Apocalipsis", "1co": "1 Corintios", oba: "Abdías", jud: "Judas" };
  for (const [id, name] of Object.entries(KNOWN)) ok(bookNameEs(id, "") === name, `${id}: ${name}`);
  // as printed in the Bíblia Livre and the Louis Segond 1910 (their book lists on eBible.org)
  const KNOWN_PT: Record<string, string> = { gen: "Gênesis", deu: "Deuteronômio", "1ch": "1 Crônicas", job: "Jó", sng: "Cantares", oba: "Obadias", hab: "Habacuque", hag: "Ageu", jhn: "João", act: "Atos", phm: "Filemom", jas: "Tiago", rev: "Apocalipse" };
  for (const [id, name] of Object.entries(KNOWN_PT)) ok(bookNamePt(id, "") === name, `pt ${id}: ${name}`);
  const KNOWN_FR: Record<string, string> = { gen: "Genèse", isa: "Ésaïe", ezk: "Ézéchiel", hag: "Aggée", oba: "Abdias", sng: "Cantique des cantiques", jhn: "Jean", act: "Actes", jas: "Jacques", jud: "Jude", rev: "Apocalypse", sir: "Siracide" };
  for (const [id, name] of Object.entries(KNOWN_FR)) ok(bookNameFr(id, "") === name, `fr ${id}: ${name}`);
  const john = { work: "bible", id: "jhn", name: "John" };
  ok(bookItem("es", john).name === "Juan" && bookItem("pt", john).name === "João" && bookItem("fr", john).name === "Jean" && bookItem("en", john) === john, "bookItem: names in each language, English untouched");
  const psalms = { work: "bible", id: "psa", name: "Psalms", chapterName: "Psalm" };
  ok([bookItem("es", psalms).chapterName, bookItem("pt", psalms).chapterName, bookItem("fr", psalms).chapterName].join() === "Salmo,Salmo,Psaume", "Psalm 23 is Salmo 23 / Salmo 23 / Psaume 23");
  ok(bookItem("fr", { work: "quran", id: "quran", name: "Qur'an" }).name === "Qur'an" && bookLabel("pt", "quran", "quran", "Qur'an") === "Qur'an", "other works keep their names");
}

/* ---------- 5. tradition, shelf and group names; language names beside a version ---------- */
{
  for (const [lang, fn] of [["Spanish", traditionNameEs], ["Portuguese", traditionNamePt], ["French", traditionNameFr]] as const) {
    const lacking = catalog.religions.filter((r) => !fn(r.id)).map((r) => r.id);
    ok(lacking.length === 0, `every tradition has a ${lang} name${lacking.length ? ` (lacking: ${lacking.join(", ")})` : ""}`);
  }
  const sections = new Set(catalog.religions.flatMap((r) => r.collections.flatMap((c) => (c.section && c.section !== "Mishneh Torah" ? [c.section] : []))));
  for (const s of sections) ok(groupLabel("es", s) !== s && groupLabel("pt", s) !== s && (groupLabel("fr", s) !== s || s === "Fiction" || s === "Non-fiction") && groupLabel("en", s) === s, `group "${s}" in Spanish, Portuguese, French; English untouched`);
  ok(traditionLabel("es", "christianity", "Christianity") === "Cristianismo" && traditionLabel("pt", "christianity", "Christianity") === "Cristianismo" && traditionLabel("fr", "christianity", "Christianity") === "Christianisme" && traditionLabel("en", "christianity", "Christianity") === "Christianity", "Christianity in each language");
  ok(traditionLabel("es", "european", "European Myths", true) === "Mitos europeos" && traditionLabel("fr", "european", "European Myths", true) === "Mythes européens" && traditionLabel("es", "islam", "Islam", true) === "Islam", "the menu's short names");
  ok(sectionLabel("es", "nt", "New Testament") === "Nuevo Testamento" && sectionLabel("pt", "nt", "New Testament") === "Novo Testamento" && sectionLabel("fr", "nt", "New Testament") === "Nouveau Testament" && sectionLabel("en", "nt", "New Testament") === "New Testament", "New Testament in each language");
  // shelves beyond the Bible's (shelves.ts)
  ok(sectionLabel("es", "torah", "Torah (Pentateuch)") === "Torá (Pentateuco)" && sectionLabel("fr", "quran", "Quran") === "Coran" && sectionLabel("pt", "homer", "Homer") === "Homero" && sectionLabel("en", "quran", "Quran") === "Quran", "shelves: Torá, Coran, Homero; English untouched");
  const ids = new Set(catalog.religions.flatMap((r) => r.collections.map((c) => c.id)));
  for (const id of Object.keys(SHELVES)) ok(ids.has(id), `shelves.ts: ${id} is a catalog shelf`);
  for (const [id, names] of Object.entries(SHELVES)) ok(names.every((n) => n.trim().length > 0), `shelves.ts: ${id} has three names`);
  ok(languageLabel("es", "en", "English") === "inglés" && languageLabel("es", "es", "Spanish") === "español" && languageLabel("en", "en", "English") === "English", "a version's language");
  ok(languageLabel("pt", "fr", "French") === "francês" && languageLabel("fr", "en", "English") === "anglais" && bibleLanguageLabel("fr", "el", "Greek") === "grecque" && bibleLanguageLabel("pt", "de", "German") === "alemã", "Portuguese and French language names");
  ok(languageHeading("fr", "en", "English") === "Anglais" && languageHeading("es", "fr", "French") === "Francés" && languageHeading("en", "fr", "French") === "French", "language headings: a capital first letter, English as is");
  // a language the tables don't have: the runtime's name for it (Intl.DisplayNames), else English
  const ko = languageLabel("fr", "ko", "Korean");
  ok(ko === "coréen" || ko === "Korean", `a language beyond the tables (${ko})`);
  ok(languageLabel("pt", "zz-nothing", "Nothing") === "Nothing", "a code nobody can name keeps its English name");
  const lackingShelf = [...ids].filter((id) => sectionLabel("fr", id, "\u0000") === "\u0000");
  console.log(`Shelves with no translated name: ${lackingShelf.length}${lackingShelf.length ? ` (${lackingShelf.join(", ")})` : ""}`);
}

/* ---------- report ---------- */
for (const [lang, TABLE] of Object.entries(TABLES)) {
  const covered = keys.filter((k) => TABLE[k] !== undefined).length;
  console.log(`\n${lang} coverage: ${covered}/${keys.length} keys (${((covered / keys.length) * 100).toFixed(1)}%)`);
  for (const [area, table] of Object.entries(AREAS)) {
    const ks = Object.keys(table);
    const n = ks.filter((k) => TABLE[k] !== undefined).length;
    console.log(`  ${area.padEnd(9)} ${String(n).padStart(4)}/${String(ks.length).padEnd(4)} ${ks.length ? ((n / ks.length) * 100).toFixed(1) : "-"}%`);
  }
}
const unused = keys.filter((k) => !used.has(k));
console.log(`English keys no code uses: ${unused.length}${unused.length ? ` (${unused.slice(0, 15).join(", ")}${unused.length > 15 ? "…" : ""})` : ""}`);
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
