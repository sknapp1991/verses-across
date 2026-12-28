/**
 * Import public-domain Jewish translations of the Tanakh in other languages from Sefaria's API
 * (docs/multilingual-plan.md, step 6). Work "tanakh", Hebrew verse numbering, like jps1917:
 *
 *   zunz-1838      German   Unter der Redaction von Dr. Zunz (Berlin, 1838)          all 39 books
 *   rabbinat-1899  French   Bible du Rabbinat, under Zadoc Kahn (1899-1906)          HELD, see below
 *   luzzatto       Italian  Samuel David Luzzatto (1872)                             Genesis, Exodus, Esther
 *   cylkow         Polish   Izaak Cylkow (1883-1914)                                 34 books
 *   yehoyesh       Yiddish  Yehoyash (Solomon Blumgarten)                            all 39 books
 *
 * HELD: rabbinat-1899 (Wikisource text not matched to the 1899 print: the pages are not proofread there and some words
 * and names differ from the facsimile, so it may follow a later printing). Made only with --held; it has no catalog
 * entry and must not get one until the text is matched to the print.
 *
 * Luzzatto's Leviticus is left out (Sefaria has 5 of its 27 chapters) and so are his Numbers, Jonah, Obadiah and
 * Haggai (Sefaria's licence field says "unknown"). Each response's licence field is checked against what was read on
 * Dec 28 2026; anything else stops the run.
 *
 * Numbering: Sefaria's is the one jps1917 uses (Exodus 20 has 23 verses, Deuteronomy 5 has 30), so it is kept as it is.
 * A verse the source leaves empty stays absent. In the Yiddish transcription a few verses carry the next ones inside
 * them with their number ("15. ..."), or the first verse of the next chapter; they are split there. Others are joined with no mark and stay joined.
 *
 *   npx tsx scripts/import-sefaria-tanakh.ts [--held]      (downloads cached in data/raw/sefaria-tanakh-l10n/)
 *
 * Output: data/texts/tanakh/<version>/<book>/<chapter>.json
 */
import { access, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { catalogSchema, chapterSchema } from "../src/lib/schema";

const ROOT = path.resolve(__dirname, "..");
const RAW = path.join(ROOT, "data", "raw", "sefaria-tanakh-l10n");
const OUT = path.join(ROOT, "data", "texts", "tanakh");

const BOOKS: Record<string, string> = {
  gen: "Genesis", exo: "Exodus", lev: "Leviticus", num: "Numbers", deu: "Deuteronomy", jos: "Joshua", jdg: "Judges",
  "1sa": "I Samuel", "2sa": "II Samuel", "1ki": "I Kings", "2ki": "II Kings", isa: "Isaiah", jer: "Jeremiah",
  ezk: "Ezekiel", hos: "Hosea", jol: "Joel", amo: "Amos", oba: "Obadiah", jon: "Jonah", mic: "Micah", nam: "Nahum",
  hab: "Habakkuk", zep: "Zephaniah", hag: "Haggai", zec: "Zechariah", mal: "Malachi", psa: "Psalms", pro: "Proverbs",
  job: "Job", sng: "Song of Songs", rut: "Ruth", lam: "Lamentations", ecc: "Ecclesiastes", est: "Esther",
  dan: "Daniel", ezr: "Ezra", neh: "Nehemiah", "1ch": "I Chronicles", "2ch": "II Chronicles",
};
const ALL = Object.keys(BOOKS);
const NOT_CYLKOW = new Set(["dan", "ezr", "neh", "1ch", "2ch"]);

/** One Sefaria version: the title to ask for, the licences it may carry, and the books taken from it. */
type Source = { id: string; language: string; title: string; licenses: string[]; books: string[] };
const PD = ["Public Domain"];
const SOURCES: Source[] = [
  { id: "zunz-1838", language: "german", licenses: PD, books: ALL, title: "Die vier und zwanzig Bücher der Heiligen Schrift. Unter der Redaction von Dr. Zunz übersetzt von H. Arnheim, Dr. Julius Fürst, Dr. M. Sachs. Berlin 1838 [de]" },
  { id: "rabbinat-1899", language: "french", licenses: PD, books: ALL, title: "Bible du Rabbinat 1899 [fr]" },
  { id: "luzzatto", language: "italian", licenses: PD, books: ["gen", "exo"], title: "Il Pentateuco. Traduzione italiana di Samuel David Luzzatto, 1872 [it]" },
  { id: "luzzatto", language: "italian", licenses: PD, books: ["est"], title: "Ester. Traduzione italiana di Samuel David Luzzatto, 1872 [it]" },
  { id: "cylkow", language: "polish", licenses: PD, books: ALL.filter((b) => !NOT_CYLKOW.has(b)), title: "Bible in Polish, trans. Izaak Cylkow, 1841 - 1908 [pl]" },
  { id: "yehoyesh", language: "yiddish", licenses: ["CC0", "Public Domain"], books: ALL, title: "Yehoyesh's Yiddish Tanakh Translation [yi]" },
];

/** Versions held back (see the top of this file): skipped unless --held is given. */
const HELD = new Set(["rabbinat-1899"]);
const WITH_HELD = process.argv.includes("--held");
const wanted = (id: string) => WITH_HELD || !HELD.has(id);

/** Plain slips in Sefaria's copy, each read in place. [version, book, chapter, verse, from, to] */
const FIXES: [string, string, number, number, string, string][] = [
  ["yehoyesh", "jdg", 6, 39, "מאָל :", "מאָל:"], // a stray space before the colon
  ["rabbinat-1899", "exo", 5, 6, " ז", ""], // a stray Hebrew letter after the colon
  ["rabbinat-1899", "jos", 16, 10, "0n n’expulsa", "On n’expulsa"],
  ["rabbinat-1899", "ezk", 5, 12, "dispersera`", "disperserai"],
];

/**
 * Zunz: transcription slips in Sefaria's copy (letters misread, as R for N or j for z, and words broken in two), found
 * by comparing with the OCR of the 1848 printing and a word-list pass; only clear ones. [book, chapter, verse, from, to].
 * Jos 21:35-36: the bracket opening the added verses belongs to the second. The transcription is not fully proofread.
 */
const ZUNZ_FIXES: [string, number, number, string, string][] = [
  ["gen", 1, 11, "hervorspriegen", "hervorsprießen"], ["gen", 1, 28, "fület", "füllet"],
  ["gen", 1, 28, "zu ihren:", "zu ihnen:"], ["gen", 34, 23, "sepn", "seyn"], ["gen", 36, 17, "Rachat", "Nachat"],
  ["gen", 37, 25, "Mijrajim", "Mizrajim"], ["gen", 41, 36, "Mijrajim", "Mizrajim"],
  ["gen", 41, 46, "durchjog", "durchzog"], ["exo", 25, 6, "Spejereien", "Spezereien"],
  ["exo", 39, 43, "und sehe,", "und siehe,"], ["lev", 1, 17, "Holje", "Holze"],
  ["lev", 19, 13, "Rächsten", "Nächsten"], ["lev", 24, 19, "Rächsten", "Nächsten"],
  ["lev", 25, 15, "Rächsten", "Nächsten"], ["num", 3, 19, "Gechlechtern", "Geschlechtern"],
  ["num", 3, 20, "Gechlechtern", "Geschlechtern"], ["num", 8, 19, "Senche", "Seuche"],
  ["num", 15, 41, "Mijrajim", "Mizrajim"], ["num", 26, 12, "Gechlechtern", "Geschlechtern"],
  ["num", 26, 60, "Radab", "Nadab"], ["num", 26, 61, "Radab", "Nadab"], ["num", 29, 13, "sepn", "seyn"],
  ["num", 33, 1, "Mijrajim", "Mizrajim"], ["num", 33, 38, "Mijrajim", "Mizrajim"], ["num", 36, 11, "Roah", "Noah"],
  ["deu", 12, 3, "jertrümmert", "zertrümmert"], ["deu", 14, 23, "las sen", "lassen"],
  ["deu", 23, 14, "draufsen", "draußen"], ["deu", 25, 5, "aufserhalb", "außerhalb"],
  ["deu", 25, 7, "Mamen", "Namen"], ["jos", 12, 24, "Tirjah", "Tirzah"], ["jos", 21, 35, " Städte. [", " Städte."],
  ["jos", 21, 36, "Und vom", "[Und vom"], ["jdg", 16, 2, "umstell ten", "umstellten"],
  ["jdg", 19, 6, "sepn", "seyn"], ["jdg", 19, 8, "Reige", "Neige"], ["jdg", 19, 9, "sepn", "seyn"],
  ["1sa", 14, 39, "ganjen", "ganzen"], ["2sa", 13, 27, "die Sohne des", "die Söhne des"],
  ["2sa", 15, 27, "Achimaaj", "Achimaaz"], ["2sa", 23, 36, "Matan", "Natan"], ["1ki", 10, 25, "Gewürje", "Gewürze"],
  ["1ki", 11, 3, "sie benhundert", "siebenhundert"], ["2ki", 9, 7, "Jsebel", "Isebel"],
  ["2ki", 9, 10, "Jsebel", "Isebel"], ["2ki", 9, 14, "Ioram", "Joram"], ["2ki", 9, 30, "Jsebel", "Isebel"],
  ["2ki", 15, 3, "Amajjahu", "Amazjahu"], ["2ki", 17, 34, "Ramen", "Namen"],
  ["2ki", 23, 24, "Schensale", "Scheusale"], ["2ki", 24, 1, "Rebuchadnezar", "Nebuchadnezar"],
  ["2ki", 24, 2, "Streifchaaren", "Streifschaaren"], ["isa", 8, 3, "Renne", "Nenne"],
  ["isa", 35, 7, "Wasserquelen", "Wasserquellen"], ["isa", 52, 12, "fortzie hen", "fortziehen"],
  ["jer", 3, 14, "Eis nen", "Einen"], ["jer", 11, 16, "Delbaum", "Oelbaum"], ["jer", 20, 9, "Ramen", "Namen"],
  ["jer", 29, 11, "Un glücks", "Unglücks"], ["jer", 29, 23, "Mamen", "Namen"], ["jer", 52, 4, "banten", "bauten"],
  ["ezk", 16, 52, "schame", "schäme"], ["ezk", 23, 10, "ihre Sohne", "ihre Söhne"],
  ["ezk", 29, 6, "Miz rajim", "Mizrajim"], ["ezk", 29, 13, "Mijrajim", "Mizrajim"], ["ezk", 32, 14, "Del", "Oel"],
  ["ezk", 38, 13, "Kauflente", "Kaufleute"], ["ezk", 43, 7, "Ramen", "Namen"], ["ezk", 43, 27, "ächten", "achten"],
  ["ezk", 46, 21, "äusfern", "äußern"], ["hos", 2, 7, "Del", "Oel"], ["hos", 7, 11, "Mijrajim", "Mizrajim"],
  ["hos", 10, 8, "Diteln", "Disteln"], ["jol", 1, 11, "henlet", "heulet"], ["hab", 1, 8, "ausbreilen", "ausbreiten"],
  ["psa", 28, 3, "Rächsten", "Nächsten"], ["psa", 48, 3, "ganjen", "ganzen"],
  ["psa", 78, 33, "Richtigkeit", "Nichtigkeit"], ["psa", 94, 13, "Frever", "Frevler"],
  ["psa", 105, 32, "Feuerslammen", "Feuerflammen"], ["psa", 105, 44, "Rationen", "Nationen"],
  ["psa", 140, 3, "ganjen", "ganzen"], ["pro", 3, 5, "ganjen", "ganzen"], ["pro", 8, 22, "Urjeit", "Urzeit"],
  ["pro", 11, 10, "jauchjet", "jauchzet"], ["pro", 19, 5, "ungetraft", "ungestraft"],
  ["pro", 19, 9, "ungetraft", "ungestraft"], ["rut", 4, 7, "Bel einer", "Bei einer"],
  ["lam", 3, 30, "Schlager", "Schläger"], ["ecc", 3, 19, "Vorjug", "Vorzug"], ["est", 1, 12, "braunte", "brannte"],
  ["dan", 2, 41, "Eiens", "Eisens"], ["ezr", 2, 41, "cht", "acht"], ["ezr", 8, 13, "Elifeet", "Elifelet"],
  ["1ch", 2, 16, "Afahel", "Asahel"], ["1ch", 6, 48, "Gechlechtern", "Geschlechtern"],
  ["1ch", 11, 6, "Zernjah's", "Zerujah's"], ["1ch", 16, 5, "Benajahn", "Benajahu"], ["1ch", 17, 4, "Richt", "Nicht"],
  ["1ch", 22, 19, "Mamen", "Namen"], ["1ch", 23, 31, "Reumonden", "Neumonden"], ["1ch", 27, 1, "Bögte", "Vögte"],
  ["2ch", 4, 12, "Knaufe", "Knäufe"], ["2ch", 6, 10, "Ramen", "Namen"], ["2ch", 6, 15, "verheisfen", "verheißen"],
  ["2ch", 9, 4, "Söler", "Söller"], ["2ch", 20, 10, "Mijrajim", "Mizrajim"], ["2ch", 24, 1, "Mut ter", "Mutter"],
  ["2ch", 26, 8, "Usijahn", "Usijahu"], ["2ch", 26, 11, "Usijahn", "Usijahu"],
];

type Fetched = { versions: { versionTitle: string; license?: string; text: unknown }[] };
const exists = (p: string) => access(p).then(() => true, () => false);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchBook(book: string): Promise<Fetched> {
  const file = path.join(RAW, `${book}.json`);
  if (await exists(file)) return JSON.parse(await readFile(file, "utf8")) as Fetched;
  const q = SOURCES.map((s) => `version=${encodeURIComponent(`${s.language}|${s.title}`)}`).join("&");
  const url = `https://www.sefaria.org/api/v3/texts/${encodeURIComponent(BOOKS[book].replace(/ /g, "_"))}?${q}`;
  const res = await fetch(url, { headers: { "user-agent": "VersesAcross-import/1.0 (https://versesacross.com)" } });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const text = await res.text();
  await mkdir(RAW, { recursive: true });
  await writeFile(file, text);
  await sleep(1100); // be gentle with Sefaria: at most one request a second
  return JSON.parse(text) as Fetched;
}

/** The sources are plain text already: collapse spaces and no-break spaces, drop the Yiddish transcriber's {…?} queries. */
function clean(t: string, where: string) {
  const out = t.replace(/\{[^{}]*\}/g, "").replace(/[\u200b\u200e\u200f\ufeff]/g, "").replace(/\s+/g, " ").trim();
  if (/<\/?[a-z][^>]*>|&#?\w+;/i.test(out)) throw new Error(`${where}: markup in the text: ${out.slice(0, 100)}`);
  return out;
}

/** Yiddish only: move text that starts at an inline verse number into that verse's (empty or missing) slot. */
function splitNumbered(verses: string[], next: string[] | undefined, where: string) {
  for (let i = 0; i < verses.length; i++) {
    const m = /(?<!\d)(\d+)[.\s]*(?=\p{Script=Hebrew})/u.exec(verses[i] ?? "");
    if (!m) continue;
    const n = Number(m[1]);
    const moved = verses[i].slice(m.index + m[0].length).trim();
    // (2 Kings 23:37) a "1" at the end of a chapter opens the next one
    if (n === 1 && i === verses.length - 1 && next && !next[0]?.trim()) {
      next[0] = moved;
      verses[i] = verses[i].slice(0, m.index).trim();
      continue;
    }
    // the slot is empty, or (Judges 6:26) already holds the same words, which are then only cut from here
    if (n <= i + 1 || n > i + 6 || (verses[n - 1] && verses[n - 1] !== moved)) throw new Error(`${where}:${i + 1}: unexpected number ${n}`);
    verses[n - 1] = moved;
    verses[i] = verses[i].slice(0, m.index).trim();
  }
  return verses;
}

/** Yiddish Numbers 14, no number to go by: verse 31 holds verse 32 too, and verse 33 sits in the place of 32. */
function splitNumbers14(verses: string[], where: string) {
  const at = verses[30].indexOf("אָבער איר");
  if (at < 0 || verses[32] || !verses[31].startsWith("און אײַערע קינדער")) throw new Error(`${where}: the 31-33 fix no longer applies`);
  verses[32] = verses[31];
  verses[31] = verses[30].slice(at);
  verses[30] = verses[30].slice(0, at).trim();
}

async function main() {
  const catalog = catalogSchema.parse(JSON.parse(await readFile(path.join(ROOT, "data", "catalog.json"), "utf8")));
  const chaptersOf = new Map<string, number>();
  for (const r of catalog.religions) for (const c of r.collections) for (const it of c.items) if (it.work === "tanakh" && it.chapters) chaptersOf.set(it.id, it.chapters);

  for (const id of new Set(SOURCES.map((s) => s.id).filter(wanted))) await rm(path.join(OUT, id), { recursive: true, force: true });
  const count = new Map<string, { books: number; chapters: number; verses: number }>();
  const fixes: typeof FIXES = [...FIXES, ...ZUNZ_FIXES.map(([b, c, v, from, to]): (typeof FIXES)[number] => ["zunz-1838", b, c, v, from, to])];
  const used = new Set<(typeof FIXES)[number]>();

  for (const book of ALL) {
    const data = await fetchBook(book);
    for (const s of SOURCES) {
      if (!wanted(s.id) || !s.books.includes(book)) continue;
      const v = data.versions.find((x) => x.versionTitle === s.title);
      if (!v) throw new Error(`${s.id} ${book}: version not in Sefaria's answer`);
      if (!s.licenses.includes(v.license ?? "")) throw new Error(`${s.id} ${book}: licence is now "${v.license}"`);
      // a one-chapter book (Obadiah) may come as a flat list of verses
      const text = v.text as (string | string[])[];
      const chapters = (typeof text[0] === "string" ? [text] : text) as string[][];
      if (chapters.length !== chaptersOf.get(book)) throw new Error(`${s.id} ${book}: ${chapters.length} chapters, the grid has ${chaptersOf.get(book)}`);
      const tally = count.get(s.id) ?? { books: 0, chapters: 0, verses: 0 };
      count.set(s.id, tally);
      tally.books++;
      for (let c = 1; c <= chapters.length; c++) {
        const where = `${s.id} ${book} ${c}`;
        let verses = chapters[c - 1].map((t) => clean(t || "", where));
        for (const f of fixes) {
          const [id, b, ch, n, from, to] = f;
          if (id !== s.id || b !== book || ch !== c) continue;
          if (!verses[n - 1]?.includes(from)) throw new Error(`${where}:${n}: fix no longer applies`);
          verses[n - 1] = verses[n - 1].replace(from, to);
          used.add(f);
        }
        // the print's apostrophe is the curly one throughout; Sefaria's copy mixes in straight ones
        if (s.id === "luzzatto") verses = verses.map((t) => t.replace(/(?<=\p{L})'/gu, "’"));
        if (s.id === "yehoyesh") verses = splitNumbered(verses, chapters[c], where);
        if (s.id === "yehoyesh" && book === "num" && c === 14) splitNumbers14(verses, where);
        const out = [...verses].map((t, i) => ({ v: String(i + 1), t })).filter((x) => x.t);
        const chapter = chapterSchema.parse({ work: "tanakh", version: s.id, book, chapter: c, verses: out });
        await mkdir(path.join(OUT, s.id, book), { recursive: true });
        await writeFile(path.join(OUT, s.id, book, `${c}.json`), `{"work":"tanakh","version":"${s.id}","book":"${book}","chapter":${c},"verses":[\n${chapter.verses.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
        tally.chapters++;
        tally.verses += chapter.verses.length;
      }
    }
  }
  if (used.size !== fixes.filter(([id]) => wanted(id)).length) throw new Error("a fix was not used");
  for (const [id, t] of count) console.log(`${id}: ${t.books} books, ${t.chapters} chapters, ${t.verses} verses`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
