/**
 * Word journeys V2, "Across traditions" (docs/word-journeys-v2.md): kindred words in several traditions' own languages,
 * each with verses quoted from the texts on this site. Reads the hand-written source data/word-journeys/motifs.json,
 * checks every verse against the texts on disk, and writes public/word-journeys/motifs.json (loaded only when someone
 * opens the "Across traditions" tab):
 *
 *   npx tsx scripts/build-word-motifs.mts
 *
 * Checks (the build stops on any failure):
 *  - each verse exists in the original-language text and in the English beside it;
 *  - the word is really in the verse: a Hebrew or Greek word is tagged with its Strong's number in that KJV verse
 *    (public/strongs/kjv); any other word's letters ("match", a regular expression) are in the original verse, compared
 *    without vowel marks (Arabic harakat, Uthmani signs, tatweel) so the Qur'an's text stays exactly as Tanzil gives it;
 *  - a Hebrew or Greek word has a Word journey (its concordance has places).
 * Counts: a Hebrew or Greek word's verses (the concordance), and, for the "lxx" pairs, in how many of a Hebrew word's
 * verses our Greek Septuagint has a word of the named Greek family (a word starting with one of the stems, accents and
 * breathings removed): a rough count by method, labelled as such on the page.
 * Data: STEP Bible (TAHOT/TAGNT, CC BY 4.0) for the concordance; texts and licences as in data/catalog.json.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chapterTitle, findBook } from "../src/lib/catalog";
import { OT_BOOKS } from "../src/lib/word-journeys";
import { bare, formsIn, quoteForms, stemHit, withoutHeading } from "../src/lib/word-motif-check";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "data", "word-journeys", "motifs.json");
const OUT = path.join(ROOT, "public", "word-journeys", "motifs.json");
const CONC = path.join(ROOT, ".cache-interlinear", "conc");

/** [work, book, chapter, verse, original version, English version, part of the original, part of the English] */
type VerseRef = [string, string, number, string, string?, string?, (string | null)?, (string | null)?];
type SrcEntry = {
  trad: string;
  article: string;
  lang: string;
  word: string;
  translit: string;
  strong?: string;
  match?: string;
  gloss: string;
  own: string;
  verses: VerseRef[];
};
type SrcMotif = {
  id: string;
  title: string;
  line: string;
  entries: SrcEntry[];
  compare: { kind: "related" | "unrelated" | "translation"; text: string }[];
  lxx?: { strong: string; keys?: string[]; sense?: string; stems: string[]; not?: string[]; greek: string }[];
};

const catalog = JSON.parse(readFileSync(path.join(ROOT, "data", "catalog.json"), "utf8")) as { versions: { id: string; work: string; abbr: string; name: string; attribution: string }[] };
const versionOf = (work: string, id: string) => {
  const v = catalog.versions.find((x) => x.id === id && x.work === work);
  if (!v) throw new Error(`no version ${work}/${id} in the catalog`);
  return v;
};

const chapters = new Map<string, { v: string; t: string }[] | null>();
function verseText(work: string, version: string, book: string, ch: number, v: string): string | null {
  const f = path.join(ROOT, "data", "texts", work, version, book, `${ch}.json`);
  let vs = chapters.get(f);
  if (vs === undefined) {
    vs = existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as { verses: { v: string; t: string }[] }).verses : null;
    chapters.set(f, vs);
  }
  return vs?.find((x) => x.v === v)?.t ?? null;
}

const tagCache = new Map<string, Record<string, string[][]>>();
function kjvTags(book: string) {
  let t = tagCache.get(book);
  if (!t) tagCache.set(book, (t = JSON.parse(readFileSync(path.join(ROOT, "public", "strongs", "kjv", `${book}.json`), "utf8"))));
  return t;
}
const plain = (n: string) => n.replace(/^([HG])0*(\d+).*$/, "$1$2");

type Conc = Record<string, { n: number; f: string[]; r: string[] }>;
const concCache = new Map<string, Conc>();
function concOf(strong: string): { key: string; e: { n: number; f: string[]; r: string[] } }[] {
  const shard = `${strong[0]}${Math.floor(parseInt(strong.slice(1, 5), 10) / 100)}`;
  let c = concCache.get(shard);
  if (!c) concCache.set(shard, (c = JSON.parse(readFileSync(path.join(CONC, `${shard}.json`), "utf8")) as Conc));
  return Object.entries(c)
    .filter(([k]) => k.slice(0, 5) === strong && /^[HG]\d{4}[A-Z]?$/.test(k))
    .map(([key, e]) => ({ key, e }));
}
/** A word's verses (lettered entries merged, a verse once), as "book ch:v" in the KJV's numbering. */
/** The forms a word takes in one verse (the concordance's spellings, every lettered entry). */
function strongForms(strong: string, book: string, ch: number, v: string): string[] {
  const at = `${book} ${ch}:${v}`;
  const out: string[] = [];
  for (const { e } of concOf(strong)) {
    const f = e.f;
    for (const r of e.r) {
      const [b, cv, fi] = r.split(" ");
      // (without the Hebrew text's paragraph marks, a closing ס or פ, or a trailing maqaf)
      const form = (f[+fi] ?? "").replace(/\s+[\u05E1\u05E4]$/, "").replace(/\u05BE$/, "");
      if (`${b} ${cv}` === at && form && out.indexOf(form) < 0) out.push(form);
    }
  }
  return out;
}
function placesOf(strong: string, keys?: string[]): string[] {
  const s = new Set<string>();
  for (const { key, e } of concOf(strong)) if (!keys || keys.includes(key)) for (const r of e.r) s.add(r.split(" ").slice(0, 2).join(" "));
  return [...s];
}

const src = JSON.parse(readFileSync(SRC, "utf8")) as { motifs: SrcMotif[] };
const errors: string[] = [];
const used = new Map<string, string>(); // "work/version" → attribution
const out = src.motifs.map((m) => {
  const entries = m.entries.map((e) => {
    if (!!e.strong === !!e.match) errors.push(`${m.id}/${e.translit}: give exactly one of strong or match`);
    let verses = 0;
    if (e.strong) {
      if (!/^[HG]\d{4}$/.test(e.strong)) errors.push(`${m.id}/${e.translit}: strong ${e.strong} isn't H/G + 4 digits`);
      verses = placesOf(e.strong).length;
      if (!verses) errors.push(`${m.id}/${e.translit}: ${e.strong} has no places (no Word journey)`);
    }
    const vs = e.verses.map(([work, book, ch, v, origV, enV, origPart, enPart]) => {
      const hebrew = work === "bible" && OT_BOOKS.includes(book);
      const orig = origV ?? (work === "bible" ? (hebrew ? "hebrew" : "greek") : "");
      const en = enV ?? (work === "bible" ? "kjv" : "");
      const oFull = verseText(work, orig, book, ch, v);
      const tFull = verseText(work, en, book, ch, v);
      const oText = oFull === null ? null : withoutHeading(work, orig, oFull);
      if (origPart && oText && oText.indexOf(origPart) < 0) errors.push(`${m.id}/${e.translit} ${book} ${ch}:${v}: the original part isn't in the verse`);
      if (enPart && tFull && tFull.indexOf(enPart) < 0) errors.push(`${m.id}/${e.translit} ${book} ${ch}:${v}: the English part isn't in the verse`);
      if (origPart && work === "quran") errors.push(`${m.id}/${e.translit} ${book} ${ch}:${v}: the Qur'an is quoted whole (Tanzil: verbatim)`);
      const o = origPart && oText ? origPart : oText;
      const t = enPart && tFull ? enPart : tFull;
      const where = `${m.id}/${e.translit} ${work}/${book} ${ch}:${v}`;
      if (!o) errors.push(`${where}: no ${orig} text`);
      if (!t) errors.push(`${where}: no ${en} text`);
      if (e.strong) {
        const tags = (kjvTags(book) ?? {})[`${ch}:${v}`] ?? [];
        if (!tags.some((x) => x.slice(1).some((n) => plain(n) === plain(e.strong!)))) errors.push(`${where}: the KJV's tags don't mark ${e.strong} here`);
      } else if (o && !new RegExp(e.match!, "iu").test(bare(o))) errors.push(`${where}: "${e.match}" isn't in the original`);
      const forms = e.strong ? (o ? quoteForms(o, strongForms(e.strong, book, ch, v)) : []) : o ? formsIn(o, e.match!, e.lang) : [];
      if (!forms.length) errors.push(`${where}: no form of the word found to show`);
      const bookEntry = findBook(work, book);
      if (!bookEntry) errors.push(`${where}: no such book in the catalog`);
      for (const id of [orig, en]) {
        const ver = versionOf(work, id);
        used.set(`${work}/${id}`, `${ver.name}: ${ver.attribution}`);
      }
      return {
        ref: `${chapterTitle(bookEntry, ch, book)}:${v}`,
        work,
        book,
        ch,
        v,
        forms,
        orig: { version: orig, abbr: versionOf(work, orig).abbr, text: o ?? "", ...(origPart ? { part: true } : {}) },
        en: { version: en, abbr: versionOf(work, en).abbr, text: t ?? "", ...(enPart ? { part: true } : {}) },
      };
    });
    const { verses: _v, match: _m, ...rest } = e;
    void _v;
    void _m;
    return { ...rest, ...(e.strong ? { count: verses } : {}), verses: vs };
  });
  const lxx = (m.lxx ?? []).map((x) => {
    const places = placesOf(x.strong, x.keys);
    let of = 0;
    let hit = 0;
    for (const p of places) {
      const [book, cv] = p.split(" ");
      const [ch, v0] = cv.split(":");
      const v = v0 === "0" ? "1" : v0;
      const g = verseText("bible", "greek", book, Number(ch), v);
      if (!g) continue;
      of++;
      if (stemHit(g, x.stems, x.not)) hit++;
    }
    if (of < places.length * 0.8) errors.push(`${m.id}: only ${of} of ${places.length} verses of ${x.strong} have Septuagint text`);
    return { strong: x.strong, greek: x.greek, ...(x.sense ? { sense: x.sense } : {}), total: places.length, of, hit };
  });
  if (m.entries.length < 4) errors.push(`${m.id}: fewer than four words`);
  return { id: m.id, title: m.title, line: m.line, entries, compare: m.compare, lxx };
});
used.set("bible/greek-lxx", `${versionOf("bible", "greek").name}: ${versionOf("bible", "greek").attribution}`);

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
const body = JSON.stringify({ motifs: out, credits: [...new Set(used.values())].sort() });
writeFileSync(OUT, body);
console.log(`motifs: ${out.length}, words: ${out.reduce((n, m) => n + m.entries.length, 0)}, ${(body.length / 1024).toFixed(1)} KB → ${path.relative(ROOT, OUT)}`);
for (const m of out) for (const l of m.lxx) console.log(`  ${m.id}: ${l.strong} → ${l.greek}: ${l.hit} of ${l.of} verses (${Math.round((l.hit / l.of) * 100)}%)`);
