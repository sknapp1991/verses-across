/**
 * The interface's string tables (src/i18n; docs/i18n-es-glossary.md).
 *   npx tsx scripts/test-i18n.mts
 *
 * Fails when:
 *  - a key used in the code (t("…"), tr("…"), tNow("…"), <T k="…" />, a template key like t(`set.${id}`), or a key
 *    string kept in a list) is missing from the English table (en.ts, THE list);
 *  - a key is in two areas (src/i18n/strings/*.ts), or a Spanish line names a key English doesn't have;
 *  - a Spanish line's {placeholders} differ from the English line's (a missing {n} would show "{n}" or drop a number);
 *  - a Spanish line is empty, or is the English line unchanged where that can't be right (more than one word);
 *  - the English table drifts from the English it replaced in a lib that tests read (the front door's answers, Home's
 *    line, Go deeper's cards);
 *  - a Bible book in the catalog has no Spanish name (modern, mostly as in the Reina-Valera), or a known name is wrong.
 * Reports (never fails): the Spanish coverage, overall and per area, and English keys no code uses.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { en, AREAS, type MsgKey } from "../src/i18n/en";
import { es } from "../src/i18n/es";
import { translate, fill, bookItem, plural, t, groupLabel, languageLabel, sectionLabel, traditionLabel } from "../src/i18n";
import { BOOK_IDS_ES, bookNameEs, traditionNameEs } from "../src/i18n/books-es";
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
for (const k of Object.keys(ES)) {
  ok(k in EN, `es: ${k} is an English key`);
  const v = ES[k];
  if (!(k in EN) || v === undefined) continue;
  ok(v.trim().length > 0, `es: ${k} is not empty`);
  ok(vars(v) === vars(EN[k]), `es: ${k} has the same placeholders as English ({${vars(EN[k])}} vs {${vars(v)}})`);
  // the same words as English: fine for names and one-word labels (Zoom, Plan, Islam, chat), suspicious for a sentence
  if (v === EN[k] && EN[k].replace(/\{\w+\}/g, "").split(/[^A-Za-z]+/).filter((w) => w.length > 2).length > 1) ok(false, `es: ${k} is still the English sentence`);
}
for (const k of keys) ok(EN[k].trim().length > 0, `en: ${k} is not empty`);
// plurals: every .one has its .other, and the helper picks by count (one for 1 only, in English and Spanish)
for (const k of keys) if (k.endsWith(".one")) ok(k.replace(/\.one$/, ".other") in EN, `${k}: has its .other`);
ok(plural((k, v) => translate("es", k, v), "menu.new", 1) === "1 nuevo" && plural((k, v) => translate("es", k, v), "menu.new", 3) === "3 nuevos", "plural: 1 nuevo, 3 nuevos");
ok(plural((k, v) => translate("es", k, v), "home.readToday", 1) === "1 leyó hoy →" && plural((k, v) => translate("es", k, v), "home.readToday", 0) === "0 leyeron hoy →", "plural: 1 leyó, 0 leyeron");
ok(plural(t, "menu.new", 1) === "1 new" && plural(t, "menu.new", 2) === "2 new", "plural: English unchanged");
ok(fill("Day {n} of {total}", { n: 2, total: 7 }) === "Day 2 of 7", "fill: placeholders");
ok(fill("{n} new", {}) === "{n} new", "fill: a missing value stays visible (so it shows in testing)");
ok(translate("es", "bar.menu") === "Menú" && translate("en", "bar.menu") === "Menu", "translate: Spanish and English");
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

/* ---------- 4. Bible book names (modern Spanish, mostly as in the Reina-Valera) ---------- */
{
  const bible = new Set<string>();
  for (const r of catalog.religions) for (const c of r.collections) for (const it of c.items) if (it.work === "bible") bible.add(it.id);
  const lacking = [...bible].filter((id) => !BOOK_IDS_ES.includes(id));
  ok(lacking.length === 0, `every Bible book in the catalog has a Spanish name${lacking.length ? ` (lacking: ${lacking.join(", ")})` : ""}`);
  const KNOWN: Record<string, string> = { gen: "Génesis", psa: "Salmos", sng: "Cantares", ecc: "Eclesiastés", jhn: "Juan", act: "Hechos", jas: "Santiago", rev: "Apocalipsis", "1co": "1 Corintios", oba: "Abdías", jud: "Judas" };
  for (const [id, name] of Object.entries(KNOWN)) ok(bookNameEs(id, "") === name, `${id}: ${name}`);
  const john = { work: "bible", id: "jhn", name: "John" };
  ok(bookItem("es", john).name === "Juan" && bookItem("en", john) === john, "bookItem: Spanish names, English untouched");
  ok(bookItem("es", { work: "bible", id: "psa", name: "Psalms", chapterName: "Psalm" }).chapterName === "Salmo", "Psalm 23 is Salmo 23");
  ok(bookItem("es", { work: "quran", id: "quran", name: "Qur'an" }).name === "Qur'an", "other works keep their names");
}

/* ---------- 5. tradition, shelf and group names; language names beside a version ---------- */
{
  const lacking = catalog.religions.filter((r) => !traditionNameEs(r.id)).map((r) => r.id);
  ok(lacking.length === 0, `every tradition has a Spanish name${lacking.length ? ` (lacking: ${lacking.join(", ")})` : ""}`);
  const sections = new Set(catalog.religions.flatMap((r) => r.collections.flatMap((c) => (c.section && c.section !== "Mishneh Torah" ? [c.section] : []))));
  for (const s of sections) ok(groupLabel("es", s) !== s && groupLabel("en", s) === s, `group "${s}" in Spanish, English untouched`);
  ok(traditionLabel("es", "christianity", "Christianity") === "Cristianismo" && traditionLabel("en", "christianity", "Christianity") === "Christianity", "Christianity / Cristianismo");
  ok(traditionLabel("es", "european", "European Myths", true) === "Mitos europeos" && traditionLabel("es", "islam", "Islam", true) === "Islam", "the menu's short names");
  ok(sectionLabel("es", "nt", "New Testament") === "Nuevo Testamento" && sectionLabel("en", "nt", "New Testament") === "New Testament", "New Testament / Nuevo Testamento");
  ok(languageLabel("es", "en", "English") === "inglés" && languageLabel("es", "es", "Spanish") === "español" && languageLabel("en", "en", "English") === "English", "a version's language");
}

/* ---------- report ---------- */
const covered = keys.filter((k) => ES[k] !== undefined).length;
console.log(`\nSpanish coverage: ${covered}/${keys.length} keys (${((covered / keys.length) * 100).toFixed(1)}%)`);
for (const [area, table] of Object.entries(AREAS)) {
  const ks = Object.keys(table);
  const n = ks.filter((k) => ES[k] !== undefined).length;
  console.log(`  ${area.padEnd(9)} ${String(n).padStart(4)}/${String(ks.length).padEnd(4)} ${ks.length ? ((n / ks.length) * 100).toFixed(1) : "-"}%`);
}
const unused = keys.filter((k) => !used.has(k));
console.log(`English keys no code uses: ${unused.length}${unused.length ? ` (${unused.slice(0, 15).join(", ")}${unused.length > 15 ? "…" : ""})` : ""}`);
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
