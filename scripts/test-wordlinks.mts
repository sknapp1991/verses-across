/**
 * Word links (docs/word-numbers-plan.md; scripts/wordlinks/run.mts): the AI-made links from a translation's words to the
 * source words (lemma + number). Checks the committed link files against today's texts and lexicons, that the reader's
 * derived tag files are up to date, that planted bad files are caught, and the reader-side helpers.
 *   npx tsx scripts/test-wordlinks.mts
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bookVerses, hash8, ID_RE, tokens, validate, verseTags, type LinkFile } from "./wordlinks/lib.mjs";
import { aiLinked, aiNote, AI_LINKED, AI_SOURCE, extendedNum, lexiconShard, linkedWords, spans, tagFolder, TAGGED, type LexEntry, type Tag, type VerseLinks } from "../src/lib/strongs";
import { numKind, numLabel, uniqNums, verseMarks } from "../src/lib/strongs-marks";
import { gapFillFor } from "../src/lib/catalog";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const json = <T,>(f: string) => JSON.parse(readFileSync(path.join(root, f), "utf8")) as T;
let checks = 0;
let fails = 0;
const ok = (cond: boolean, msg: string) => {
  checks++;
  if (!cond) {
    fails++;
    console.error(`FAIL ${msg}`);
  }
};
const eq = (got: unknown, want: unknown, msg: string) => ok(JSON.stringify(got) === JSON.stringify(want), `${msg}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);

/* ---- reader helpers ---- */
eq(lexiconShard("G3056"), "G15", "Strong's shard");
eq(lexiconShard("G20001"), "G100", "STEP extended shard");
eq(lexiconShard("VA-G0012"), "VA-G0", "our ids' shard");
eq(lexiconShard("X1"), null, "junk: no shard");
ok(!extendedNum("G3056") && extendedNum("G6202") && extendedNum("G20001") && extendedNum("VA-G0001"), "extendedNum: above G5624 or ours");
eq(uniqNums(["G3960", "VA-G0003", "VA-G0003", "Q1"]), ["G3960", "VA-G0003"], "uniqNums keeps our ids, once");
eq(numLabel(["G20001", "VA-G0003"]), "20001·va3", "labels");
eq(numKind(["VA-G0003"]), "G", "our Greek ids tint as Greek");
ok(ID_RE.test("VA-G0001") && ID_RE.test("G20001") && !ID_RE.test("VA-G1") && !ID_RE.test("G"), "id pattern");
eq(tagFolder("rvr1909", "1ma"), "rvr1909-ai-deut", "rvr1909's 1 Maccabees column reads the AI links");
eq(tagFolder("rvr1909", "tob"), "rvr1909", "a gap book without links: as before (no file there, so no numbers)");
eq(tagFolder("rvr1909", "gen"), "rvr1909", "the RVR's own books unchanged");
eq(tagFolder("lsg1910", "tob"), "lsg1910", "a gap book of another column without links: as before");
ok(!existsSync(path.join(root, "data/strongs/lsg1910/1ma.json")) && !existsSync(path.join(root, "data/strongs/rvr1909/tob.json")), "the human versions have no files for books they lack");
ok(aiLinked("rvr1909", "1ma") && !aiLinked("rvr1909", "gen"), "aiLinked");
for (const [col, books] of Object.entries(AI_LINKED)) {
  ok(TAGGED.has(col), `${col}: an AI-linked column is a tagged version (it gets the "#" switch)`);
  for (const [book, folder] of Object.entries(books)) {
    eq(gapFillFor(col, book)?.id, folder, `${col} ${book}: the links' folder is the gap filler the column shows`);
    // the reader draws a filled book's verses under the filler's own id (data-ver="lsg1910-ai-deut"): every lookup must
    // work under either id (the bug fixed in 5c8191eae: no numbers, and the card could not open)
    for (const id of [col, folder]) {
      eq(tagFolder(id, book), folder, `${id} ${book}: tags looked up in the links' folder`);
      ok(aiLinked(id, book), `${id} ${book}: marked AI-linked (card and tip say so)`);
      eq(aiNote(id), "AI-made, AI-checked word links; no person has checked them yet", `${id}: the translations' note`);
    }
    for (const f of [`${book}.json`, `${book}.links.json`]) ok(existsSync(path.join(root, "data", "strongs", folder, f)), `${folder}/${f}: built, so the reader's fetch finds it`);
    ok(existsSync(path.join(root, "data", "wordlinks", folder, `${book}.json`)), `${folder} ${book}: a link file stands behind the column`);
  }
}
// every link file is in the reader (a link file not in AI_LINKED is a language that has not passed: it must not exist)
for (const v of existsSync(path.join(root, "data", "wordlinks")) ? readdirSync(path.join(root, "data", "wordlinks")) : [])
  for (const b of readdirSync(path.join(root, "data", "wordlinks", v)).filter((x) => /^[a-z0-9]+\.json$/.test(x)).map((x) => x.slice(0, -5)))
    ok(Object.values(AI_LINKED).some((m) => m[b] === v), `data/wordlinks/${v}/${b}.json: shown in the reader (AI_LINKED), so it passed its bar`);

/* ---- the committed link files ---- */
const strongs = json<Record<string, LexEntry>>("data/lexicon/strongs.json");
const extFile = "data/lexicon/greek-extended.json";
const ext = existsSync(path.join(root, extFile)) ? json<Record<string, LexEntry>>(extFile) : {};
const known = (id: string) => !!strongs[id] || !!ext[id];
for (const [id, e] of Object.entries(ext)) {
  ok(!strongs[id], `${id}: extended entries never shadow Strong's`);
  ok(!!e.lemma && !!e.def && !!e.src, `${id}: lemma, definition and source`);
  ok((e.src === "VA") === id.startsWith("VA-"), `${id}: only our own ids carry our own notes (src ${e.src})`);
}

const dir = path.join(root, "data", "wordlinks");
const versions = existsSync(dir) ? readdirSync(dir) : [];
ok(versions.length > 0, "there are link files");
let sample = null as { f: LinkFile; target: Map<string, string>; source: Map<string, string> } | null;
for (const version of versions)
  for (const file of readdirSync(path.join(dir, version)).filter((x) => !x.endsWith(".check.json"))) {
    const f = json<LinkFile>(`data/wordlinks/${version}/${file}`);
    // the committed check results (no answer keys) and the link file's check line made from them
    const cf = `data/wordlinks/${version}/${file.replace(/\.json$/, ".check.json")}`;
    ok(existsSync(path.join(root, cf)), `${version}/${file}: check results committed (${cf})`);
    if (existsSync(path.join(root, cf))) {
      const c = json<{ bar: { frozenAt: string }; rounds: { round: string; wrong: number; n: number; pass: boolean; at: string }[] }>(cf);
      const raw = JSON.stringify(c);
      ok(!/"(was|now|missed|gi)"/.test(raw), `${cf}: no answer keys in it`);
      ok(c.rounds.every((r) => r.at > c.bar.frozenAt), `${cf}: every sample ruled after the bar was frozen`);
      for (const r of c.rounds) ok(f.check.includes(`${r.wrong} confirmed wrong in ${r.n} verses: ${r.pass ? "PASS" : "FAIL"}`), `${file}: check line gives the ${r.round} result`);
      ok(/no person has checked/.test(f.check) && !/not checked yet/.test(f.check), `${file}: check line says AI-only, and is filled`);
    }
    const target = bookVerses(f.target.version, f.book);
    const source = bookVerses(f.source.version, f.book);
    const errs = validate(f, target, source, known);
    ok(errs.length === 0, `${version}/${file}: ${errs.length} problems, e.g. ${errs.slice(0, 5).join("; ")}`);
    ok(Object.keys(f.verses).length === target.size, `${version}/${file}: every verse aligned (${Object.keys(f.verses).length} of ${target.size})`);
    if (!sample || version === "rvr1909-ai-deut") sample = { f, target, source }; // (the Spanish pilot: the word tests below are Spanish)
    if (version === "luther1912-ai-deut" && f.book === "1ma") {
      // a German word through the same path: 1 Macc 1:1 "geschlagen" (in "geschlagen hatte") renders πατάσσω
      const t = target.get("1:1")!;
      const { tags, src } = verseTags(t, "de", f.verses["1:1"]);
      const got = linkedWords(t, tags, { g: f.verses["1:1"].src, t: src }, t.indexOf("geschlagen") + 2).map((x) => x[1]);
      ok(got.includes("πατάσσω"), `German 1 Macc 1:1 "geschlagen" → πατάσσω (got ${got.join(",")})`);
    }
    if (version === "diodati-ai-deut" && f.book === "1ma") {
      // an Italian word through the same path: 1 Macc 1:1 "percosso" (in "ebbe percosso") renders πατάσσω
      const t = target.get("1:1")!;
      const { tags, src } = verseTags(t, "it", f.verses["1:1"]);
      const got = linkedWords(t, tags, { g: f.verses["1:1"].src, t: src }, t.indexOf("percosso") + 2).map((x) => x[1]);
      ok(got.includes("πατάσσω"), `Italian 1 Macc 1:1 "percosso" → πατάσσω (got ${got.join(",")})`);
    }
    if (version === "synodal-ai-deut" && f.book === "1ma") {
      // a Russian (Cyrillic) word through the same path: 1 Macc 1:1 "поразил" renders πατάσσω
      const t = target.get("1:1")!;
      const { tags, src } = verseTags(t, "ru", f.verses["1:1"]);
      const got = linkedWords(t, tags, { g: f.verses["1:1"].src, t: src }, t.indexOf("поразил") + 2).map((x) => x[1]);
      ok(got.includes("πατάσσω"), `Russian 1 Macc 1:1 "поразил" → πατάσσω (got ${got.join(",")})`);
    }
    // the reader's files are built from this one and up to date
    const tagsFile = `data/strongs/${version}/${f.book}.json`;
    const linksFile = `data/strongs/${version}/${f.book}.links.json`;
    ok(existsSync(path.join(root, tagsFile)) && existsSync(path.join(root, linksFile)), `${version}/${f.book}: built (run.mts build)`);
    if (!existsSync(path.join(root, tagsFile))) continue;
    const tags = json<Record<string, Tag[]>>(tagsFile);
    const links = json<Record<string, VerseLinks>>(linksFile);
    let verses = 0, placed = 0, total = 0, words = 0, linked = 0, numbered = 0;
    for (const [k, v] of Object.entries(f.verses)) {
      const t = target.get(k)!;
      words += v.src.length;
      linked += new Set(v.l.map(([i]) => i)).size;
      numbered += v.src.filter((s) => s[2]).length;
      const want = verseTags(t, f.target.lang, v);
      if (!want.tags.length) continue;
      verses++;
      eq(tags[k], want.tags, `${version} ${k}: tags up to date`);
      eq(links[k]?.t, want.src, `${version} ${k}: links up to date`);
      placed += spans(t, tags[k] ?? []).length;
      total += (tags[k] ?? []).length;
      ok(verseMarks(t, tags[k]).length > 0, `${version} ${k}: the verse shows numbers`);
    }
    eq(placed, total, `${version}/${f.book}: every tag is found in the verse text`);
    ok(verses >= Object.keys(f.verses).length * 0.99, `${version}/${f.book}: tags for nearly every verse (${verses})`);
    ok(numbered === words, `${version}/${f.book}: every source word has a number (${numbered} of ${words})`);
    console.log(`${version}/${f.book}: ${Object.keys(f.verses).length} verses, ${words} source words, ${numbered} numbered, ${linked} linked (${((linked / words) * 100).toFixed(1)}%), ${total} tags`);
  }

/* ---- the Greek column's own numbers (lib/strongs.ts AI_SOURCE), from the shared Greek analysis ---- */
for (const [ver, books] of Object.entries(AI_SOURCE))
  for (const book of books) {
    eq(tagFolder(ver, book), ver, `${ver} ${book}: its own folder`);
    ok(aiLinked(ver, book) && /AI-given dictionary forms/.test(aiNote(ver)), `${ver} ${book}: the card says the forms are AI-given`);
    const linkFiles = versions.filter((v) => existsSync(path.join(root, "data", "wordlinks", v, `${book}.json`)));
    ok(linkFiles.length > 0, `${ver} ${book}: there is a Greek analysis to take the numbers from`);
    if (!linkFiles.length) continue;
    const base = json<LinkFile>(`data/wordlinks/${linkFiles[0]}/${book}.json`);
    const gtags = json<Record<string, Tag[]>>(`data/strongs/${ver}/${book}.json`);
    const glinks = json<Record<string, VerseLinks>>(`data/strongs/${ver}/${book}.links.json`);
    const gtext = bookVerses(ver, book);
    let n = 0, placed = 0;
    for (const [k, v] of Object.entries(base.verses)) {
      const want = v.src.filter((s) => s[2]).map((s) => [s[0], s[2]]);
      eq(gtags[k], want, `${ver} ${book} ${k}: Greek tags = the analysis (run.mts build)`);
      eq(glinks[k]?.g, v.src, `${ver} ${book} ${k}: the card's source words`);
      n += want.length;
      placed += spans(gtext.get(k) ?? "", gtags[k] ?? []).length;
    }
    eq(placed, n, `${ver} ${book}: every Greek tag is found in the Greek text`);
    // one Greek analysis per book: every language's link file has the same lemmas and numbers
    for (const v of linkFiles.slice(1)) {
      const g = json<LinkFile>(`data/wordlinks/${v}/${book}.json`);
      const diff = Object.keys(base.verses).filter((k) => JSON.stringify(g.verses[k]?.src) !== JSON.stringify(base.verses[k].src));
      ok(diff.length === 0, `${v}/${book}: the same Greek analysis as ${linkFiles[0]} (differs in ${diff.slice(0, 5).join(" ")})`);
    }
  }

/* ---- linkedWords on a real verse: "herido" in 1 Macc 1:1 renders πατάσσω ---- */
if (sample && sample.f.book === "1ma") {
  const k = "1:1";
  const t = sample.target.get(k)!;
  const { tags, src } = verseTags(t, "es", sample.f.verses[k]);
  const links: VerseLinks = { g: sample.f.verses[k].src, t: src };
  const got = linkedWords(t, tags, links, t.indexOf("herido") + 2).map((x) => x[1]);
  ok(got.includes("πατάσσω"), `1 Macc 1:1 "herido" → πατάσσω (got ${got.join(",")})`);
  eq(linkedWords(t, tags, links, -5), [], "no tag at the offset: nothing");
}

/* ---- planted bad files: each must be caught ---- */
if (sample) {
  const { f, target, source } = sample;
  const k = Object.keys(f.verses).find((x) => f.verses[x].l.length > 3)!;
  const one = (c: LinkFile) => ({ ...c, verses: { [k]: c.verses[k] } });
  const bad = (name: string, edit: (c: LinkFile) => void) => {
    const c: LinkFile = one(JSON.parse(JSON.stringify(f)));
    edit(c);
    ok(validate(c, target, source, known).length > 0, `planted: ${name} is caught`);
  };
  ok(validate(one(f), target, source, known).length === 0, "the unplanted verse passes");
  bad("text changed since aligning", (c) => (c.verses[k].h = hash8("other")));
  bad("source changed", (c) => (c.verses[k].sh = hash8("other")));
  bad("a source word dropped", (c) => void c.verses[k].src.pop());
  bad("a made-up number", (c) => (c.verses[k].src.find((s) => s[2])![2] = "G99999"));
  bad("a malformed id", (c) => (c.verses[k].src.find((s) => s[2])![2] = "VA-7"));
  bad("a number without a lemma", (c) => (c.verses[k].src.find((s) => s[2])![1] = ""));
  bad("a link to a source word that isn't there", (c) => (c.verses[k].l[0][0] = 999));
  bad("a span cutting a word", (c) => (c.verses[k].l[0][2] -= 1));
  bad("a span with no end", (c) => void c.verses[k].l[0].pop());
  bad("a verse that doesn't exist", (c) => (c.verses["99:99"] = c.verses[k]));
  ok(tokens("ἀντʼ αὐτοῦ", "grc")[0].w === "ἀντʼ", "Greek elision stays on its word");
}

console.log(`${checks - fails}/${checks} checks passed`);
if (fails) process.exit(1);
