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
import { DEFAULT_WORD, DIVINE_NAME, MOTIF_LIST, MOTIF_OF, NT_BOOKS, OT_BOOKS, STARTERS, THEMES, counterpartOf, derivParts, readJourneyAddress, writeJourneyAddress, type Motif } from "../src/lib/word-journeys";
import { beadRadius, threadLayout, threadPath } from "../src/lib/word-thread";
import { journeyHref } from "../src/lib/journey-words";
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
{
  const { DIVINE_SHOWN, shownTranslit } = await import("../src/lib/word-journeys");
  ok(Object.keys(DIVINE_SHOWN).sort().join() === Object.keys(DIVINE_NAME).sort().join(), "every divine-name number has its shown spelling");
  ok(shownTranslit("H3068", "yehovah") === "YHWH" && DIVINE_SHOWN.H3068 === STARTERS.find((x) => x.id === "H3068")?.name && shownTranslit("H2617", "chesed") === "chesed", "the divine name shows as YHWH (the starting word's name), never the lexicon's yehovah; other words keep theirs");
  const p = read("src/components/word-journeys.tsx");
  ok(/translit: nameOf\(base, head\.lex\?\.\[1\] \?\? ""\)/.test(p) && /familyWord\(base\)\?\.name \?\? shownTranslit\(base, translit\)/.test(p), "the card, the heading, \"More about…\" and Ask AI use the shown spelling");
  ok(/nameOf\(f\.base, f\.translit\)/.test(p) && /nameOf\(num, translit\)/.test(p) && (p.match(/shownTranslit\(base, w\[1\]\)/g) ?? []).length === 2, "search results, the word family and a verse's word by word use the shown spelling");
  ok(/\(DIVINE_NAME\[base\] \? t\[0\] : t\[0\]\.toLowerCase\(\)\)/.test(p) && /\(DIVINE_NAME\[base\] \? t\[0\] : t\[0\]\.toLowerCase\(\)\)/.test(read("scripts/build-word-journeys-kjv.mts")), "the KJV count keeps the divine name's capitals, on the page and in the build");
}
ok(!/Genesis to Malachi"|Matthew to Revelation"/.test(read("src/components/word-journeys.tsx").replace(/\? "A Hebrew word lives[^\n]*/, "")) && /from \$\{bookName\(places\[0\]\.book\)\} to \$\{bookName\(places\[places\.length - 1\]\.book\)\}/.test(read("src/components/word-journeys.tsx")), "the heading names the real first and last books");
ok(/<span dir="ltr" className="[^"]*whitespace-nowrap[^"]*overflow-x-auto|<span dir="ltr" className="[^"]*overflow-x-auto[^"]*whitespace-nowrap/.test(read("src/components/word-journeys.tsx")) && /<bdi lang=/.test(read("src/components/word-journeys.tsx")), "the letter-value sum: one line, left to right, each letter isolated");
ok(/aria-disabled=\{k \? undefined : true\}/.test(read("src/components/word-journeys.tsx")) && !/disabled=\{!k\}/.test(read("src/components/word-journeys.tsx")), "empty beads are reachable (aria-disabled), saying \"not in this book\"");

/* ---------- the page ---------- */
const files = ["src/components/word-journeys.tsx", "src/components/word-motifs.tsx", "src/lib/word-journeys.ts", "src/lib/word-thread.ts", "src/lib/word-families.ts"];
for (const f of files) {
  const code = read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  ok(!/\(\?<[=!]/.test(code), `${f}: no lookbehind (Safari 15.6)`);
  ok(!/\.at\(/.test(code) && !/structuredClone/.test(code) && !/:has\(/.test(code) && !/findLast/.test(code), `${f}: no .at(), structuredClone, findLast or :has() (Safari 15.6)`);
  ok(!/\b(bg|text|border|ring|from|to|via|fill|stroke)-[a-z]+(-\d+)?\/\d+/.test(code), `${f}: no Tailwind /NN colour opacity (color-mix, Safari 15.6)`);
  ok(!/private-lab|\[lab\]/.test(code), `${f}: nothing from the private lab`);
}
const page = read("src/components/word-journeys.tsx");
const motifsView = read("src/components/word-motifs.tsx");
ok(/written with AI help/.test(motifsView), "Across traditions: the AI-written notes are labelled");
ok(/It doesn&rsquo;t check grammar or meaning/.test(motifsView) && /In this verse/.test(motifsView), "Across traditions: the footer says exactly what the check covers");
ok(/href="https:\/\/tanzil\.net"/.test(motifsView), "Across traditions: Tanzil is credited with a link");
ok(/doesn&rsquo;t show that one\s+translates the other/.test(motifsView), "Septuagint count: same verse, not a translation claim");
ok(/hasFamily && \(/.test(page) && /const hasFamily = !!dict\?\.deriv\?\.trim\(\) \|\| !!kids\?\.length/.test(page), "Word family shows only when there is a family");
ok(/Not related by origin/.test(motifsView) && /Related by origin/.test(motifsView), "Across traditions: comparisons say related or not");
ok(/A rough count/.test(motifsView), "Across traditions: the Septuagint count says how it was made");
ok(/\{v\.orig\.text\}/.test(motifsView), "Across traditions: the original verse is shown as it is (Tanzil: verbatim)");
ok(/className=\{`\$\{ADV\} text-sm text-muted`\}/.test(page), "gematria is Advanced only (Simple stays uncluttered)");
ok(/Strong&rsquo;s dictionary \(1890\)/.test(page) && /Modern dictionaries sometimes/.test(page), "Word family: says where the derivations come from");
ok(/readJourneyAddress\(window\.location\.search\)/.test(page) && /get\("m"\)/.test(read("src/lib/word-journeys.ts")) && /"view"\) === "across"/.test(read("src/lib/word-journeys.ts")), "the page opens ?w=, ?m= and ?view=across (lib readJourneyAddress)");
ok(/loadMotifs\(\)/.test(motifsView) && !/from "\.\.\/\.\.\/public/.test(motifsView), "the sets load when the tab opens (not bundled)");

/* ---------- Study lab v3 (docs/study-lab-design-v3.md 5.3, hub be41a263) ---------- */
// it opens on chesed, not an empty picker; the opening word doesn't earn a badge by itself
ok(DEFAULT_WORD === "H2617" && STARTERS.some((x) => x.id === DEFAULT_WORD && x.hint === "loyal love"), "opens on chesed (loyal love), a starting word");
ok(/useState\(DEFAULT_WORD\)/.test(page), "the page's first word is DEFAULT_WORD");
ok(/if \(chosen\) noteLab\("journeys", base\)/.test(page), "badges: only a word someone chose counts, not the opening one");
ok(/\["journey", "The journey"\],\s*\["verses", "The verses"\],\s*\["pick", "Other words"\],\s*\["across", "Across traditions"\]/.test(page), "the stepper: journey, verses, other words, and across traditions");
ok(/<ToolShell[\s\S]*inside[\s\S]*asideRail/.test(page) && !/\ssteps=\{|\ssections=\{/.test(page) && /<ItemBrowser/.test(page) && /pageAll/.test(page), "on ToolShell (inside LabPage, the word card a right rail from 1024px) with the verses in ItemBrowser pages");
for (const id of ["wj-journey", "wj-verses", "wj-pick", "wj-across"]) ok(page.includes(`id="${id}"`), `step panel ${id}`);
ok((page.match(/id="wj-journey-title"/g) ?? []).length === 0 && /<h2 id="wj-word"/.test(page), "the word banner: its own heading id (FlowSection owns wj-journey-title)");
ok(/useState<Step>\("journey"\)/.test(page) && /setStep\("across"\)/.test(page) && /setStep\("verses"\)/.test(page), "opens on the journey; ?view=across / ?m= and ?g= open their own step");
ok(/href="\/word-journeys\?view=across"/.test(page), "Across traditions is a real link");
ok(!/scrollIntoView/.test(page.replace(/\/\/.*$/gm, "")), "no scrollIntoView on the page (it moved the boxes around the scroller and clipped the top bar)");
ok(!/railExtra=\{/.test(page), "the order menu is above the list, not under the sticky book rail (it slid over it)");

/* ---------- families of words and section colours ---------- */
{
  const { FAMILIES, SECTION_HUE, familyOf } = await import("../src/lib/word-families");
  const { OT_GROUPS, NT_GROUPS } = await import("../src/lib/word-journeys");
  ok(FAMILIES.length >= 6 && new Set(FAMILIES.map((f) => f.id)).size === FAMILIES.length, `families (${FAMILIES.length}), ids unique`);
  for (const f of FAMILIES) {
    ok(/^#[0-9a-f]{6}$/.test(f.hue) && f.words.length >= 4 && new Set(f.words.map((x) => x.id)).size === f.words.length, `${f.name}: a colour and four or more words, none twice`);
    for (const x of f.words) {
      ok(hasJourney(x.id), `${f.name}: ${x.name} (${x.id}) has a journey`);
      ok(index.get(x.id)?.[1].normalize("NFC") === x.script.normalize("NFC"), `${f.name}: ${x.name} is written as the index writes it (${index.get(x.id)?.[1]})`);
      ok(x.meaning.length > 1 && x.line.length > 10, `${f.name}: ${x.name} has a meaning and a line`);
    }
  }
  const love = FAMILIES.find((f) => f.id === "love")!;
  for (const id of ["H0160", "H2617", "H7356", "G0026", "G5368"]) ok(love.words.some((x) => x.id === id), `love: ${id}`);
  ok(!love.words.some((x) => /^(storg|er[oō]s)/i.test(x.name)) && /Neither word is in the New Testament/.test(love.note ?? ""), "love: storgē and erōs are not listed as New Testament words");
  // one spelling per word: the family's name is shown everywhere; these are the only places it differs from the index
  const differs: Record<string, [string, string]> = { H7999: ["shalam", "salem"], H5771: ["avon", "avan"], H6588: ["pesha", "pesah"] };
  for (const x of FAMILIES.flatMap((f) => f.words)) {
    const ix = index.get(x.id)?.[2];
    const d = differs[x.id];
    ok(d ? x.name === d[0] && ix === d[1] : x.name === ix, `${x.id}: family name "${x.name}" and the index's "${ix}" (a new difference goes in the list on purpose)`);
    const st = STARTERS.find((y) => y.id === x.id);
    ok(!st || st.name === x.name, `${x.id}: the starting word and the family spell it the same`);
  }
  ok(/const bannerName = known\?\.name \|\| facts\?\.translit/.test(page), "the banner uses the family's spelling first");
  ok(familyOf("H2617")?.id === "love" && familyOf("H0430") === null, "familyOf: the first family; none for elohim");
  ok([...OT_GROUPS, ...NT_GROUPS].every((g) => !!SECTION_HUE[g.name]), "every section has a colour");
}
ok(/<details>[\s\S]{0,400}Sources, credits and every starting word/.test(page), "the sources and credits fold into one line (still in the first HTML)");
ok(/pageSize=\{size\}/.test(page) && /const PHONE_PAGE = 10;/.test(page), "phones: 10 verses a page");
ok(/written with AI help;/.test(motifsView.replace(/<details>[\s\S]*?<\/details>/g, "")), "Across traditions: the AI label stays visible outside the fold");
ok(/<span>\{s\.hint\}<\/span>[\s\S]{0,200}\{s\.name\}/.test(page), "word chips put the English first (loyal love · chesed)");
ok(/href=\{hrefOf\(s\.id\)\}/.test(page) && /href=\{`\/word-journeys\?m=\$\{m\.id\}`\}/.test(page) && /<details>/.test(page), "crawlable: every starting word and idea is a real link (chips and the folded list)");
ok(/href=\{`\/word-journeys\?m=\$\{x\.id\}`\}/.test(motifsView), "crawlable: the idea chips are links");
// the licence and credit lines, and the divine name, exactly as reviewed
{
  // STEP's terms: credit "STEP Bible" linked to STEPBible.org, the licence, and say what was changed (Fable, Dec 24)
  const flat = page.replace(/\s+/g, " ");
  const step = (flat.match(/<a href="https:\/\/www\.STEPBible\.org"[^>]*> STEP Bible <\/a>/g) ?? []).length;
  const cc = (flat.match(/<a href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/"[^>]*> CC BY 4\.0 <\/a>/g) ?? []).length;
  ok(step === 2 && cc === 2, `STEP credit: "STEP Bible" linked to STEPBible.org and "CC BY 4.0" to the licence, in the visible line and the folded text (${step}, ${cc})`);
  ok(flat.includes('href="https://github.com/STEPBible/STEPBible-Data"') && flat.includes("Tyndale House, Cambridge"), "STEP credit: the GitHub data link stays");
  ok(flat.includes(". Hebrew: the Leningrad Codex. Greek: the Textus Receptus words as tagged by STEP. Verse numbers follow the KJV. Changes: STEP&rsquo;s tagged texts and lexicons are reshaped here into per-word files, verse counts and a KJV tally, and their glosses are shortened."), "STEP credit (folded): the editions and the changes made");
  ok(flat.includes(", reshaped here into per-word files, counts and a KJV tally · KJV and Strong&rsquo;s: public domain"), "STEP credit (visible line): the changes made");
}
ok(page.includes("King James Version and its Strong&rsquo;s word tags (eBible.org): public domain.") && page.includes('href="https://github.com/openscriptures/strongs"'), "the KJV and Strong's credit is unchanged");
ok(/\{DIVINE_NAME\[base\] \? \(\s*<p className="text-sm text-muted">\{DIVINE_NAME\[base\]\}<\/p>\s*\) : \(\s*dict\?\.pron &&/.test(page), "the divine name: its note instead of a \"Say it\" respelling");
// the thread's geometry: a row of its own for each section, left to right, 44px beads, a path inside its box
{
  const { OT_GROUPS, NT_GROUPS } = await import("../src/lib/word-journeys");
  for (const groups of [OT_GROUPS, NT_GROUPS])
    for (const width of [358, 768, 1100, 0]) {
      const sizes = groups.map((g) => g.n);
      const n = sizes.reduce((a, b) => a + b, 0);
      const { cols, rows, cells } = threadLayout(sizes, width);
      const what = `thread ${n} beads at ${width}px (${rows} rows of ${cols})`;
      ok(cells.length === n && new Set(cells.map((c) => `${c.row},${c.col}`)).size === n, `${what}: every bead has its own place`);
      if (width) ok(width / cols >= 44, `${what}: 44px targets`);
      let at = 0;
      for (const size of sizes) {
        ok(cells[at].col === 0 && (at === 0 || cells[at].row === cells[at - 1].row + 1), `${what}: a section starts its own row`);
        at += size;
      }
      for (let i = 1; i < n; i++) {
        const [a, b] = [cells[i - 1], cells[i]];
        ok(a.row === b.row ? b.col === a.col + 1 : b.row === a.row + 1 && b.col === 0, `${what}: bead ${i} reads left to right`);
      }
      const d = threadPath(cells);
      const nums = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
      const xs = nums.filter((_, i) => i % 2 === 0);
      ok(/^M/.test(d) && (d.match(/C/g) ?? []).length === (rows - 1) * 2, `${what}: one move and a way down between rows`);
      ok(xs.every((x) => x >= -0.5 && x <= cols + 0.5) && nums.every((x) => Number.isFinite(x) && Math.abs(Math.round(x * 100) - x * 100) < 1e-6), `${what}: x inside the box, numbers rounded`);
    }
  ok(threadLayout(OT_GROUPS.map((g) => g.n), 900).rows <= 5 && threadLayout(NT_GROUPS.map((g) => g.n), 900).rows <= 5, "thread: a computer shows a testament in 5 rows or fewer");
}
ok(beadRadius(0, 100, 4, 17) === 0 && beadRadius(100, 100, 4, 17) === 17 && beadRadius(1, 100, 4, 17) >= 4 && beadRadius(25, 100, 4, 17) < beadRadius(50, 100, 4, 17), "beads: none is 0, the most is the largest, bigger with more");
ok(beadRadius(7, 9, 4, 17) * 2 === Math.round(beadRadius(7, 9, 4, 17) * 2), "beads: radius rounded to half a pixel (no hydration drift)");
ok(OT_BOOKS.length === 39 && NT_BOOKS.length === 27, "the thread's books: 39 + 27 = 66");
ok(counterpartOf("H2617") === "G1656" && counterpartOf("G0026") === "H0160" && counterpartOf("H0430") === null, "the other testament's word: chesed → eleos, agapē → ahavah, none for elohim");
// across traditions: the ideas in the first HTML match the file; 3-5 columns side by side
ok(MOTIF_LIST.map((m) => m.id).join() === built.motifs.map((m) => m.id).join() && MOTIF_LIST.every((m) => built.motifs.some((x) => x.id === m.id && x.title === m.title)), "MOTIF_LIST: every idea in motifs.json, same order and titles");
{
  const { motifCols } = await import("../src/components/word-motifs");
  for (const m of built.motifs) {
    const c = motifCols(m.entries.length);
    const most = Math.max(...(c.match(/(?:lg|xl):grid-cols-(\d)/g) ?? ["x-1"]).map((x) => Number(x.slice(-1))));
    ok(most >= 3 && most <= 5, `${m.id}: ${m.entries.length} words in ${most} columns on a computer`);
  }
}
// the deep links: every address the site writes still opens its word or idea
for (const [q, want] of [
  ["?w=H2617", { word: "H2617", motif: null, across: false }],
  ["?w=h2617a", { word: "H2617", motif: null, across: false }],
  ["?w=G26", { word: "G0026", motif: null, across: false }],
  ["?w=H430", { word: "H0430", motif: null, across: false }],
  ["?m=mercy", { word: null, motif: "mercy", across: true }],
  ["?view=across", { word: null, motif: null, across: true }],
  ["?m=%3Cscript%3E", { word: null, motif: null, across: false }],
  ["?w=nonsense", { word: null, motif: null, across: false }],
  ["", { word: null, motif: null, across: false }],
] as const) {
  const a = readJourneyAddress(q);
  ok(a.word === want.word && a.motif === want.motif && a.across === want.across, `address "${q}" → ${JSON.stringify(want)} (got ${JSON.stringify({ word: a.word, motif: a.motif, across: a.across })})`);
}
{
  const a = readJourneyAddress("?w=H2617&g=psa&p=3");
  ok(a.group === "psa" && a.page === 3, "address: ?g=psa&p=3 is the verse list's book and page");
  const b = readJourneyAddress("?g=../x&p=-2");
  ok(b.group === null && b.page === 1, "address: a bad book or page falls back");
}
for (const s of STARTERS) ok(readJourneyAddress(new URL(journeyHref(s.id), "https://x").search).word === s.id, `journeyHref(${s.id}) (the Interlinear's and the drawer's link) opens ${s.name}`);
for (const tag of ["H2617A", "H3068", "G0026", "H0430G", "G5547"]) ok(readJourneyAddress(new URL(journeyHref(tag), "https://x").search).word === tag.slice(0, 5), `journeyHref(${tag}) opens ${tag.slice(0, 5)}`);
for (const x of LAB_TRY["/word-journeys"] ?? []) {
  const a = readJourneyAddress(new URL(x.href, "https://x").search);
  ok(!!a.word || (!!a.motif && MOTIF_LIST.some((m) => m.id === a.motif)), `Try this: "${x.label}" reads as a word or a known idea`);
}
ok(writeJourneyAddress("?view=across&utm=x#top", { word: "H2617", motif: null, group: "all", page: 1 }) === "?utm=x&w=H2617#top", "write: drops ?view=, keeps others and the hash, short form, no g=all or p=1");
ok(writeJourneyAddress("?w=H7965&m=peace", { word: "G0026", motif: "love", group: "jhn", page: 2, across: true }) === "?w=G26&m=love&g=jhn&p=2", "write: the word, the idea and the list place");
ok(writeJourneyAddress("?m=peace", { word: null, motif: "peace", group: "all", page: 1, across: false }) === "", "write: back in One word, no ?m=");
ok(writeJourneyAddress("", { word: null, motif: null, across: true }) === "?view=across", "write: the Across view without a chosen idea is ?view=across");
ok(writeJourneyAddress("", { word: null, motif: null, group: "all", page: 1 }) === "", "write: the opening state is the bare address");
for (const t of ["?w=H2617", "?m=mercy", "?w=G26&g=jhn&p=2"]) {
  const a = readJourneyAddress(t);
  ok(writeJourneyAddress("", { word: a.word, motif: a.motif, group: a.group, page: a.page, across: a.across }) === t, `round trip ${t}`);
}
ok(writeJourneyAddress("", { ...readJourneyAddress("?view=across"), across: readJourneyAddress("?view=across").across }) === "?view=across", "round trip ?view=across");
// the KJV's renderings, counted ahead of time (scripts/build-word-journeys-kjv.mts)
{
  const { KJV_TOP } = await import("../src/lib/word-journeys-kjv");
  const src = read("src/lib/word-journeys-kjv.ts");
  ok(Buffer.byteLength(src) < 20000, `word-journeys-kjv.ts is small (${Buffer.byteLength(src)} bytes)`);
  for (const st of STARTERS) {
    const e = KJV_TOP[st.id];
    ok(!!e && e[0] > 0 && e[1] >= 0 && e[1] <= e[0] && /^[^|]+ \d+(\|[^|]+ \d+)*(\|\+\d+)?$/.test(e[2]), `KJV renderings for ${st.name} (${st.id})`);
    if (e && haveConc) ok(e[0] === placesOf(st.id).length, `KJV renderings for ${st.name}: over all ${e[0]} verses (the concordance's)`);
  }
  ok(/^mercy 136\|kindness 37\|lovingkindness 26/.test(KJV_TOP.H2617?.[2] ?? ""), "chesed in the KJV: mercy, kindness, lovingkindness first");
  ok(/^LORD \d+\|LORD’s \d+\|GOD \d+/.test(KJV_TOP.H3068?.[2] ?? ""), "the divine name in the KJV keeps its capitals (LORD, GOD), not lowercased");
  ok(/kjvTop=\{off\.length === 0 \? KJV_TOP\[base\] : undefined\}/.test(page), "the card shows them only with every entry on (they count all entries)");
  ok(/build-word-journeys-kjv\.mts/.test(read("scripts/build-journey-words.mts")), "built with the journey words (same concordance input)");
}

console.log(`${checks - fails}/${checks} word journey checks passed`);
if (fails) process.exit(1);
process.exit(0); // the imported modules leave a channel open (lib/study.ts BroadcastChannel)
