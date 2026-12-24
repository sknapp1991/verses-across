/**
 * Word journeys V2 (docs/word-journeys-v2.md): data integrity and links.
 *
 *  - starting words: every theme word occurs (has a journey), ids are unique, the old ten are still there;
 *  - Across traditions (public/word-journeys/motifs.json): built from data/word-journeys/motifs.json with the same
 *    words and verses; every quoted verse is exactly the text on disk (the Qur'an verbatim, as Tanzil requires); the
 *    word is really in each verse (Strong's tag in the KJV for Hebrew and Greek, the letters in the original for the
 *    rest); Hebrew and Greek counts match the concordance; MOTIF_OF agrees with the file; every "About this
 *    tradition" article exists; every book is in the catalog; at least four words per idea;
 *  - the Septuagint counts can fail: an unrelated Greek family scores low for the same Hebrew word (a control);
 *  - Word family (public/word-journeys/family): every listed word has a journey, and Strong's own derivation of the
 *    child names the parent (before any "compare"); chesed is built from chasad;
 *  - the page: Safari 15.6 (no lookbehind, .at(, structuredClone, :has(), labels for AI-written notes, gematria
 *    Advanced only, no private-lab imports.
 *
 *   npx tsx scripts/test-word-journeys.mts
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { hasJourney } from "../src/lib/journey-words";
import { DIVINE_NAME, MOTIF_OF, OT_BOOKS, STARTERS, THEMES, derivParts, type Motif } from "../src/lib/word-journeys";
import { bare, formsIn, stemHit, withoutHeading } from "../src/lib/word-motif-check";
import { findBook, readHref } from "../src/lib/catalog";
import { LAB_TRY } from "../src/lib/study-lab";

let fails = 0;
let checks = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const root = path.join(import.meta.dirname, "..");
const read = (f: string) => readFileSync(path.join(root, f), "utf8");
const json = <T,>(f: string) => JSON.parse(read(f)) as T;

/* ---------- starting words ---------- */
ok(THEMES.length >= 6, `at least six themes (${THEMES.length})`);
ok(new Set(STARTERS.map((s) => s.id)).size === STARTERS.length, "starting words are unique");
for (const s of STARTERS) {
  ok(/^[HG]\d{4}$/.test(s.id), `${s.name}: a four-digit Strong's number`);
  ok(hasJourney(s.id), `${s.name} (${s.id}) has a journey`);
  ok(s.name.length > 1 && s.hint.length > 1 && s.hint.length <= 24, `${s.name}: a name and a short hint`);
}
for (const id of ["H2617", "H7965", "H7307", "H0430", "H8451", "G3056", "G0026", "G5485", "G4102", "G1515"])
  ok(STARTERS.some((s) => s.id === id), `the first ten starting words stay (${id})`);
const index = new Map<string, [string, string, string, string, number]>();
for (const l of ["H", "G"]) for (const r of json<[string, string, string, string, number][]>(`public/word-journeys/${l}.json`)) index.set(r[0], r);
for (const t of THEMES) ok(t.words.some((w) => w.id[0] === "H") && t.words.some((w) => w.id[0] === "G"), `${t.name}: Hebrew and Greek words`);

/* ---------- Across traditions ---------- */
type SrcEntry = { trad: string; article: string; lang: string; word: string; translit: string; strong?: string; match?: string; verses: [string, string, number, string, string?, string?, (string | null)?, (string | null)?][] };
const src = json<{ motifs: { id: string; title: string; entries: SrcEntry[] }[] }>("data/word-journeys/motifs.json");
const built = json<{ motifs: Motif[]; credits: string[] }>("public/word-journeys/motifs.json");
ok(built.motifs.map((m) => m.id).join() === src.motifs.map((m) => m.id).join(), "motifs.json is built from the source (same ideas, same order): re-run scripts/build-word-motifs.mts");

const verseOnDisk = (work: string, version: string, book: string, ch: number, v: string) => {
  const f = path.join(root, "data", "texts", work, version, book, `${ch}.json`);
  if (!existsSync(f)) return null;
  return (JSON.parse(readFileSync(f, "utf8")) as { verses: { v: string; t: string }[] }).verses.find((x) => x.v === v)?.t ?? null;
};
const tags = new Map<string, Record<string, string[][]>>();
const kjvTags = (book: string) => {
  if (!tags.has(book)) tags.set(book, json(`public/strongs/kjv/${book}.json`));
  return tags.get(book)!;
};
const plain = (n: string) => n.replace(/^([HG])0*(\d+).*$/, "$1$2");
const concDir = path.join(root, ".cache-interlinear", "conc");
const haveConc = existsSync(concDir);
const placesOf = (strong: string, keys?: string[]) => {
  const shard = json<Record<string, { r: string[] }>>(`.cache-interlinear/conc/${strong[0]}${Math.floor(parseInt(strong.slice(1), 10) / 100)}.json`);
  const s = new Set<string>();
  for (const [k, e] of Object.entries(shard)) if (k.slice(0, 5) === strong && (!keys || keys.includes(k))) for (const r of e.r) s.add(r.split(" ").slice(0, 2).join(" "));
  return [...s];
};

let verses = 0;
for (const sm of src.motifs) {
  const m = built.motifs.find((x) => x.id === sm.id);
  if (!m) continue;
  ok(m.entries.length >= 4 && new Set(m.entries.map((e) => e.trad)).size >= 4, `${m.id}: four or more traditions`);
  ok(m.compare.length >= 1 && m.compare.every((c) => ["related", "unrelated", "translation"].includes(c.kind) && c.text.length > 20), `${m.id}: labelled comparison notes`);
  ok(m.entries.length === sm.entries.length, `${m.id}: same words as the source`);
  sm.entries.forEach((se, i) => {
    const e = m.entries[i];
    if (!e) return;
    ok(e.word === se.word && e.translit === se.translit && e.strong === se.strong, `${m.id}/${se.translit}: built entry matches the source`);
    ok(existsSync(path.join(root, "data", "articles", se.article)), `${m.id}/${se.translit}: article ${se.article} exists`);
    ok(e.gloss.length > 2 && e.own.length > 10, `${m.id}/${se.translit}: a meaning and a note`);
    if (se.strong) {
      ok(hasJourney(se.strong), `${m.id}/${se.translit}: ${se.strong} has a journey`);
      ok(MOTIF_OF[se.strong]?.id === m.id && MOTIF_OF[se.strong]?.title === m.title, `MOTIF_OF[${se.strong}] → ${m.id} "${m.title}"`);
      if (haveConc) ok(e.count === placesOf(se.strong).length, `${m.id}/${se.translit}: count ${e.count} = the concordance's verses`);
      ok(index.get(se.strong)?.[1] !== undefined, `${m.id}/${se.translit}: in the search index`);
    }
    ok(e.verses.length === se.verses.length, `${m.id}/${se.translit}: same verses as the source`);
    se.verses.forEach(([work, book, ch, v, origV, enV, origPart, enPart], j) => {
      const bv = e.verses[j];
      if (!bv) return;
      verses++;
      const orig = origV ?? (OT_BOOKS.includes(book) ? "hebrew" : "greek");
      const en = enV ?? "kjv";
      const where = `${m.id}/${se.translit} ${book} ${ch}:${v}`;
      ok(bv.work === work && bv.book === book && bv.ch === ch && bv.v === v, `${where}: the built reference`);
      const o = verseOnDisk(work, orig, book, ch, v);
      const t = verseOnDisk(work, en, book, ch, v);
      const oQuoted = o === null ? null : withoutHeading(work, orig, o);
      ok(!!oQuoted && (origPart ? bv.orig.text === origPart && oQuoted.indexOf(origPart) >= 0 && bv.orig.part === true : bv.orig.text === oQuoted && !bv.orig.part), `${where}: the original is exactly the text on disk, or a marked part of it (${orig})`);
      ok(!!t && (enPart ? bv.en.text === enPart && t.indexOf(enPart) >= 0 && bv.en.part === true : bv.en.text === t && !bv.en.part), `${where}: the English is exactly the text on disk, or a marked part of it (${en})`);
      if (work === "quran") ok(bv.orig.text === o && !bv.orig.part, `${where}: the Qur'an is quoted whole (Tanzil: verbatim)`);
      if (work === "dhammapada" && orig === "pli") ok(!/vatthu\s/.test(bv.orig.text.split(" ")[0] + " "), `${where}: no story heading in the Pali quote`);
      ok(bv.forms.length > 0 && bv.forms.every((f) => bv.orig.text.indexOf(f) >= 0), `${where}: "In this verse" forms are written exactly as in the quote (${bv.forms.join(", ")})`);
      if (!se.strong) ok(bv.forms.every((f) => new RegExp(se.match!, "iu").test(bare(f))) && bv.forms.join() === formsIn(bv.orig.text, se.match!, se.lang).join(), `${where}: the forms shown are the matching words`);
      if (se.strong) ok((kjvTags(book)[`${ch}:${v}`] ?? []).some((x) => x.slice(1).some((n) => plain(n) === plain(se.strong!))), `${where}: KJV tags mark ${se.strong}`);
      else ok(!!o && new RegExp(se.match!, "iu").test(bare(o)), `${where}: "${se.match}" is in the original`);
      ok(!!findBook(work, book), `${where}: the book is in the catalog`);
      ok(readHref({ work, book, chapter: ch }, [orig, en], v).includes(`/read/${work}/${book}/${ch}`), `${where}: a reader link`);
    });
  });
}
ok(verses >= 60, `verses checked (${verses})`);
for (const [strong, x] of Object.entries(MOTIF_OF))
  ok(built.motifs.some((m) => m.id === x.id && m.entries.some((e) => e.strong === strong)), `MOTIF_OF ${strong}: in its idea's words`);
ok(built.credits.length >= 8 && built.credits.some((c) => /Tanzil/.test(c)) && built.credits.some((c) => /Septuagint/.test(c)), "credits name every text, Tanzil and the Septuagint included");

/* ---------- Septuagint counts: plausible, and a control that must score low ---------- */
const rate = (strong: string, stems: string[], keys?: string[]) => {
  let of = 0;
  let hit = 0;
  for (const p of placesOf(strong, keys)) {
    const [book, cv] = p.split(" ");
    const [ch, v0] = cv.split(":");
    const g = verseOnDisk("bible", "greek", book, Number(ch), v0 === "0" ? "1" : v0);
    if (!g) continue;
    of++;
    if (stemHit(g, stems)) hit++;
  }
  return hit / Math.max(1, of);
};
for (const m of built.motifs) for (const l of m.lxx) ok(l.of > 20 && l.hit <= l.of && l.hit / l.of > 0.5, `${m.id}: ${l.strong} Septuagint count is plausible (${l.hit}/${l.of})`);
if (haveConc) {
  ok(rate("H2617", ["πνευ"], ["H2617A"]) < 0.1, "control: chesed verses rarely have pneuma (the count can fail)");
  ok(rate("H0216", ["ειρην"]) < 0.15, "control: light verses rarely have eirēnē");
  ok(rate("H7307", ["πνευ"]) > 0.6, "planted positive: ruach verses mostly have pneuma");
}

ok(!stemHit("ὀδόντας", ["hοδ"]) && stemHit("ὁδόν", ["hοδ"]) && stemHit("Ὁδὸς", ["hοδ"]), "stems: hodos needs its rough breathing (ὀδούς, tooth, is left out)");
ok(!stemHit("Ἐλεάζαρ", ["ελε"], ["ελευ", "ελεγ", "ελεαζ", "ελεφ", "ελελ"]) && stemHit("ἔλεος", ["ελε"], ["ελεαζ"]), "stems: Eleazar isn't eleos");
for (const m of built.motifs)
  for (const l of m.lxx) {
    const e = m.entries.find((x) => x.strong === l.strong);
    ok(!!e && l.total >= l.of && (l.sense ? true : l.total === e.count), `${m.id}: Septuagint totals line up with the word's count (${l.total} / ${e?.count})`);
  }

/* ---------- Word family ---------- */
const lex: Record<string, { deriv?: string }> = {};
for (const f of readdirSync(path.join(root, "public", "lexicon"))) Object.assign(lex, json(`public/lexicon/${f}`));
const short = (n: string) => n.replace(/^([HG])0*/, "$1");
let links = 0;
for (const f of readdirSync(path.join(root, "public", "word-journeys", "family"))) {
  const shard = json<Record<string, [string, string, string, string, number][]>>(`public/word-journeys/family/${f}`);
  for (const [parent, kids] of Object.entries(shard)) {
    ok(f === `${parent[0]}${Math.floor(parseInt(parent.slice(1), 10) / 200)}.json`, `family: ${parent} is in the right shard (${f})`);
    for (const [child, , , , n] of kids) {
      links++;
      if (!hasJourney(child)) ok(false, `family: ${child} (under ${parent}) has a journey`);
      const head = (lex[short(child)]?.deriv ?? "").split(/\bcompare\b/i)[0];
      if (!derivParts(head).some((x) => x.num === parent)) ok(false, `family: Strong's derivation of ${child} names ${parent}`);
      if (!(n > 0)) ok(false, `family: ${child} has verses`);
    }
  }
}
ok(links > 5000, `family links checked (${links})`);
ok(json<Record<string, string[][]>>("public/word-journeys/family/H13.json").H2616?.some((k) => k[0] === "H2617"), "family: chesed (H2617) is built from chasad (H2616)");
ok(json<Record<string, string[][]>>("public/word-journeys/family/G0.json").G0025?.some((k) => k[0] === "G0026"), "family: agapē (G26) is built from agapaō (G25)");
ok(
  derivParts("from H2616 (חָסַד); compare G25").map((x) => x.num ?? "").join() === ",H2616,,G0025",
  "derivParts finds the numbers (four digits) and keeps the text between",
);

/* ---------- the Study lab's "Try this" examples open something real ---------- */
for (const x of LAB_TRY["/word-journeys"] ?? []) {
  const q = new URL(x.href, "https://versesacross.com").searchParams;
  const m = q.get("m");
  const w = q.get("w");
  ok(m ? built.motifs.some((y) => y.id === m) : !!w && hasJourney(`${w[0]}${w.slice(1).padStart(4, "0")}`), `Try this: "${x.label}" opens a real word or idea`);
}

/* ---------- the divine name: no "Say it" respelling ---------- */
for (const n of ["H3068", "H3069", "H3050"]) ok(!!DIVINE_NAME[n], `${n}: the divine name gets a note instead of a respelling`);
ok(/Adonai/.test(DIVINE_NAME.H3068 ?? ""), "H3068: traditionally read aloud as Adonai");

/* ---------- the page ---------- */
const files = ["src/components/word-journeys.tsx", "src/components/word-motifs.tsx", "src/lib/word-journeys.ts"];
for (const f of files) {
  const code = read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  ok(!/\(\?<[=!]/.test(code), `${f}: no lookbehind (Safari 15.6)`);
  ok(!/\.at\(/.test(code) && !/structuredClone/.test(code) && !/:has\(/.test(code), `${f}: no .at(), structuredClone or :has() (Safari 15.6)`);
  ok(!/private-lab|\[lab\]/.test(code), `${f}: nothing from the private lab`);
}
const page = read("src/components/word-journeys.tsx");
const motifsView = read("src/components/word-motifs.tsx");
ok(/written with AI help/.test(motifsView), "Across traditions: the AI-written notes are labelled");
ok(/It doesn&rsquo;t check grammar or meaning/.test(motifsView) && /In this verse/.test(motifsView), "Across traditions: the footer says exactly what the check covers");
ok(/href="https:\/\/tanzil\.net"/.test(motifsView), "Across traditions: Tanzil is credited with a link");
ok(/doesn&rsquo;t show that one\s+translates the other/.test(motifsView), "Septuagint count: same verse, not a translation claim");
ok(/id !== "wj-family" \|\| /.test(page), "the Family jump only when there is a family");
ok(/Not related by origin/.test(motifsView) && /Related by origin/.test(motifsView), "Across traditions: comparisons say related or not");
ok(/A rough count/.test(motifsView), "Across traditions: the Septuagint count says how it was made");
ok(/\{v\.orig\.text\}/.test(motifsView), "Across traditions: the original verse is shown as it is (Tanzil: verbatim)");
ok(/className=\{`\$\{ADV\} text-sm text-muted`\}/.test(page), "gematria is Advanced only (Simple stays uncluttered)");
ok(/Strong&rsquo;s dictionary \(1890\)/.test(page) && /Modern dictionaries sometimes/.test(page), "Word family: says where the derivations come from");
ok(/get\("m"\)/.test(page) && /view=across/.test(page), "the page opens ?m= and ?view=across");
ok(/loadMotifs\(\)/.test(motifsView) && !/from "\.\.\/\.\.\/public/.test(motifsView), "the sets load when the tab opens (not bundled)");

console.log(`${checks - fails}/${checks} word journey checks passed`);
if (fails) process.exit(1);
