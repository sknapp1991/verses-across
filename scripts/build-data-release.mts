/**
 * The assets of an open-data GitHub Release: our own work and open-licence data only, no NC / ND licence, no
 * third-party texts. It builds and checks; it publishes nothing.
 *
 *   npx tsx scripts/build-data-release.mts   → data/raw/release/ (git-ignored):
 *     strongs-tags.zip, versification.zip, ai-translations.zip, translation-notes.zip, word-links.zip, SHA256SUMS,
 *     RELEASE_NOTES.md
 *
 * Each zip has a README.md (licences) and FILES.tsv (one line per file). The run fails on a file without a licence,
 * an NC / ND licence, personal details, or a zip of 2 GiB or more. Licences follow LICENSES.md and
 * data/catalog.json: when either changes, check the rows below.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { unzipSync, zipSync, type Zippable } from "fflate";
import { compactNotes, fileProblems, type Note } from "../src/lib/translation-notes";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "data", "raw", "release");
const TAG = "data-2026-12-29";
const DATE = new Date("2026-12-29T12:00:00Z");
const REPO = "https://github.com/sknapp1991/verses-across";
const ISSUES = `${REPO}/issues`;
const AI_PAGE = "https://versesacross.com/about/ai-translations";
const CC0 = "CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/)";
const BY = "CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)";
const BY_SA = "CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)";
const SCOPE = "This covers only our work, not the underlying texts, which keep their own licenses";

type Version = {
  id: string; work: string; kind: string; name: string; language: string; license: string;
  licenseNote?: string; attribution?: string; translator?: string; sourceUrl?: string;
};
const catalog = JSON.parse(await readFile(path.join(ROOT, "data", "catalog.json"), "utf8")) as { versions: Version[] };
const licensesMd = (await readFile(path.join(ROOT, "LICENSES.md"), "utf8")).replace(/\r\n/g, "\n");
const version = (id: string): Version => {
  const v = catalog.versions.find((x) => x.id === id);
  if (!v) throw new Error(`not in catalog: ${id}`);
  return v;
};

/** The Open Scriptures attribution, word for word from LICENSES.md. */
const OSHB = (() => {
  const m = /^- \*\*Hebrew Old Testament tags\*\*[\s\S]*?(?=\n- \*\*)/m.exec(licensesMd);
  if (!m) throw new Error("LICENSES.md: the Hebrew Old Testament tags entry was not found");
  return m[0].replace(/^- /, "").trim();
})();

const json = async (file: string) => JSON.parse(await readFile(file, "utf8"));
const num = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });
const sorted = async (dir: string) => (await readdir(dir)).sort(num);

/** `match`: the zip paths a licence-table row covers. Every file must fall under exactly one row. */
type Row = { files: string; match: RegExp; license: string; source: string };
type Entries = Map<string, string | Uint8Array>;

const table = (rows: Row[]) =>
  ["| Files | Licence | Source and credit |", "|---|---|---|", ...rows.map((r) => `| ${r.files} | ${r.license} | ${r.source} |`)].join("\n");

const OWN = (name: string): Row => ({
  files: `\`${name}\``,
  match: new RegExp(`^${name.replace(".", "\\.")}$`),
  license: CC0,
  source: "Written by us for this release.",
});

/**
 * Personal details that must never ship. The names to look for are kept out of this public file: one regex
 * alternative per line in data/raw/release-private-patterns.txt (git-ignored); the build stops if it is missing.
 * The repository's own address is the one allowed use of the account name.
 */
const PRIVATE_FILE = path.join(ROOT, "data", "raw", "release-private-patterns.txt"); // match each name as a whole word: some appear inside ordinary words of the tagged texts
const privateNames = (await readFile(PRIVATE_FILE, "utf8").catch(() => {
  throw new Error(`${PRIVATE_FILE} is missing: it lists the personal names the release must not contain`);
}))
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"));
if (!privateNames.length) throw new Error(`${PRIVATE_FILE} is empty`);
const PERSONAL = new RegExp(
  [...privateNames, String.raw`\b[A-Z]:[\\/](?![\\/])`, String.raw`[\\/]Users[\\/]`, String.raw`[\w.+-]+@[\w-]+(?:\.[\w-]+)+`].join("|"),
  "gi",
);
function personal(where: string, text: string): string[] {
  const clean = text.replaceAll(REPO, "").replace(/[\w.+-]+@versesacross\.com/gi, "");
  return [...clean.matchAll(PERSONAL)].map((m) => `${where}: …${clean.slice(Math.max(0, m.index - 30), m.index + 40)}…`);
}

async function zip(name: string, readme: string, rows: Row[], entries: Entries) {
  const all = [OWN("README.md"), OWN("FILES.tsv"), ...rows];
  entries.set("README.md", `${readme.trim()}\n\n## Licence of every file\n\n${table(all)}\n\n\`FILES.tsv\` lists each file with its licence.\n`);
  entries.set("FILES.tsv", "");
  const names = [...entries.keys()].sort(num);
  const listing = names.map((f) => {
    const hit = all.filter((r) => r.match.test(f));
    if (hit.length !== 1) throw new Error(`${name}: ${f} is covered by ${hit.length} licence rows`);
    if (/\b(NC|ND)\b|non-?commercial|no.?derivative/i.test(hit[0].license)) throw new Error(`${name}: ${f} is ${hit[0].license}`);
    return `${f}\t${hit[0].license}`;
  });
  for (const r of all) if (!names.some((f) => r.match.test(f))) throw new Error(`${name}: licence row with no file: ${r.files}`);
  entries.set("FILES.tsv", `file\tlicence\n${listing.join("\n")}\n`);

  const tree: Zippable = {};
  const found: string[] = [];
  for (const f of names) {
    const body = entries.get(f)!;
    const bytes = typeof body === "string" ? new TextEncoder().encode(body) : body;
    found.push(...personal(`${name}/${f}`, `${f}\n${new TextDecoder().decode(bytes)}`));
    tree[f] = [bytes, { level: 9, mtime: DATE }];
  }
  if (found.length) throw new Error(`personal details:\n${found.slice(0, 20).join("\n")}`);

  const out = zipSync(tree);
  if (out.length >= 2 ** 31) throw new Error(`${name} is ${out.length} bytes (2 GiB or more)`);
  // read the zip back: the same files, all listed
  const back = Object.keys(unzipSync(out)).sort(num);
  if (back.join("\n") !== names.join("\n")) throw new Error(`${name}: zip contents differ from the file list`);
  await writeFile(path.join(OUT, name), out);
  return { name, bytes: out.length, files: names.length, sha: createHash("sha256").update(out).digest("hex") };
}

// ------------------------------------------------------------------ original-word tags

type TagSet = { id: string; license: string; source: string };
const EBIBLE = (id: string) => `Tags from eBible.org's USFM of this public-domain text (https://ebible.org/Scriptures/details.php?id=${id}).`;
const OURS = `${CC0} (our alignment)`;
/** The Old Testament files of our alignments take their numbers from the OSHB lemmas (scripts/realign-strongs.ts, REFS). */
const OSHB_PART = `${BY} (Strong's numbers from the Open Scriptures Hebrew Bible; credit required)`;
const OT_BOOKS = (await readdir(path.join(ROOT, "data", "strongs", "hebrew"))).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
const ALIGNED = new Set(["web", "asv", "bbe", "lsg1910", "diodati", "synodal", "blivre"]);
const aligned = (id: string, more = "") =>
  `Our machine alignment of ${version(id).name}, a public-domain text.${more}`;

const TAGS: TagSet[] = [
  { id: "kjv", license: "Public domain (outside the UK)", source: `${EBIBLE("eng-kjv")} Printing the KJV in the UK needs permission (Crown letters patent).` },
  { id: "greek", license: "Public domain", source: `${EBIBLE("grctr")} Textus Receptus, New Testament only.` },
  { id: "rvr1909", license: "Public domain", source: EBIBLE("spaRV1909") },
  { id: "luther1912", license: "Public domain", source: EBIBLE("deu1912") },
  { id: "bsb", license: "Public domain", source: "BSB word tags: Strong's numbers for words of the Berean Standard Bible, made by us from the publisher's translation tables (https://bereanbible.com/bsb_tables.tsv, dedicated to the public domain), with the tables' marks taken off and some words left untagged. This is not the BSB text or an edition of it, and it is not the publisher's product." },
  { id: "web", license: OURS, source: aligned("web", " \"World English Bible\" is a trademark of eBible.org.") },
  { id: "asv", license: OURS, source: aligned("asv") },
  { id: "bbe", license: OURS, source: aligned("bbe", " The text is public domain in the US; its status elsewhere is less clear.") },
  { id: "lsg1910", license: OURS, source: aligned("lsg1910") },
  { id: "diodati", license: OURS, source: aligned("diodati") },
  { id: "synodal", license: OURS, source: aligned("synodal") },
  {
    id: "blivre",
    license: `${BY} (the Portuguese words); ${CC0} (our numbers)`,
    source: `Our machine alignment of Bíblia Livre. Credit the text when you share these files: ${(version("blivre").attribution ?? version("blivre").translator ?? "").replace(/\.+$/, "")}. Source: ${version("blivre").sourceUrl}.`,
  },
  { id: "hebrew", license: BY, source: "Open Scriptures Hebrew Bible, Old Testament only (attribution below)." },
];
// The catalog must still say what the rows assume.
for (const { id } of TAGS) {
  const l = version(id).license;
  if (id === "blivre" ? l !== "CC BY 4.0" : !l.startsWith("Public Domain")) throw new Error(`${id}: catalog licence is now ${l}`);
}

const COVERAGE = [
  "- `hebrew/` and `greek/` hold nearly every word of the Old Testament (Hebrew, with its vowel points) and of the Greek New Testament.",
  "- `bsb/` holds most of the words of its text.",
  "- The other sets leave many words out (grammar words and words with no confident match); they are not the full texts.",
].join("\n");

async function strongs() {
  const entries: Entries = new Map();
  const rows: Row[] = [];
  for (const t of TAGS) {
    const dir = path.join(ROOT, "data", "strongs", t.id);
    // (the Greek column's books with AI word links, data/strongs/greek/1ma.json and .links.json, go in word-links.zip)
    const files = (await sorted(dir)).filter((f) => f.endsWith(".json") && !f.endsWith(".links.json") && !(t.id === "greek" && WORD_LINK_BOOKS.has(f.slice(0, -5))));
    if (files.length !== (t.id === "greek" ? 27 : t.id === "hebrew" ? 39 : 66)) throw new Error(`${t.id}: ${files.length} books`);
    for (const f of files) entries.set(`${t.id}/${f}`, await readFile(path.join(dir, f)));
    if (!ALIGNED.has(t.id)) {
      rows.push({ files: `\`${t.id}/*.json\` (${files.length} books)`, match: new RegExp(`^${t.id}/[a-z0-9]+\\.json$`), license: t.license, source: t.source });
      continue;
    }
    const books = files.map((f) => f.slice(0, -5));
    const nt = books.filter((b) => !OT_BOOKS.includes(b));
    if (nt.length !== 27) throw new Error(`${t.id}: ${nt.length} New Testament books`);
    const words = t.id === "blivre" ? `${BY} (the Portuguese words; credit required) + ` : "";
    const only = (list: string[]) => new RegExp(`^${t.id}/(${list.join("|")})\\.json$`);
    rows.push(
      { files: `\`${t.id}/\` Old Testament (39 books)`, match: only(OT_BOOKS), license: `${words}${OSHB_PART} + ${CC0} (our alignment)`, source: t.source },
      { files: `\`${t.id}/\` New Testament (27 books)`, match: only(nt), license: `${words}${CC0} (our alignment)`, source: t.source },
    );
  }
  const readme = `# Original-word (Strong's) number tags, ${TAG}

One folder per Bible version, one JSON file per book:

    { "<chapter>:<verse>": [["word as printed", "G3056"], ["word", "H853", "H7225"], ...] }

Each file lists the tagged words of each verse, in reading order. How much of the text that is differs by set:
${COVERAGE}
Verses are keyed to the KJV verse grid (see versification.zip), so numbering can differ from the printed edition's.

The alignments marked "our alignment" (and Bíblia Livre's numbers) were made by computer and can be off; they have not
been checked by a scholar.

${SCOPE}.

## Open Scriptures attribution

Credit is required for the files in \`hebrew/\` and for the Old Testament files of our alignments (${[...ALIGNED].join(", ")}).

${OSHB}

In our alignments only the Strong's numbers come from this data, matched by computer to each version's own words.

Report errors at ${ISSUES}`;
  return zip("strongs-tags.zip", readme, rows, entries);
}

// ------------------------------------------------------------------ word links (word numbers for our AI translations)

/** Books with AI word links (data/wordlinks/<version>/<book>.json; scripts/wordlinks/run.mts, docs/word-numbers-plan.md). */
const WL_DIR = path.join(ROOT, "data", "wordlinks");
const WORD_LINK_VERSIONS = (await readdir(WL_DIR)).sort(num);
const WORD_LINK_BOOKS = new Set<string>();
for (const v of WORD_LINK_VERSIONS) for (const f of await readdir(path.join(WL_DIR, v))) if (/^[a-z0-9]+\.json$/.test(f)) WORD_LINK_BOOKS.add(f.slice(0, -5));
const STEP_CREDIT =
  "STEPBible's TBESG (Translators Brief lexicon of Extended Strongs for Greek) by Tyndale House, Cambridge, and STEPBible.org (https://STEPBible.github.io/STEPBible-Data), CC BY 4.0: definitions from Abbott-Smith (1922), the Middle Liddell (1889) or STEPBible's own, as edited by STEPBible; our changes: HTML and verse-link markup removed, the (AS) / (ML) source tags kept as a field, sense letters folded into the base number with each sense listed";
const WL_LICENSE = `${CC0} (our links, lemmas and VA-G numbers) + ${BY} (STEPBible's extended numbers, G6000 and up; credit required)`;

async function wordLinks() {
  const entries: Entries = new Map();
  const list: { version: string; book: string; verses: number; result: string }[] = [];
  if (WORD_LINK_VERSIONS.includes("greek")) throw new Error("data/wordlinks/greek would clash with the greek/ folder");
  for (const v of WORD_LINK_VERSIONS)
    for (const f of (await sorted(path.join(WL_DIR, v))).filter((x) => x.endsWith(".json"))) {
      // a held language keeps only its check results in the repository (no link file): not released
      if (f.endsWith(".check.json") && !(await readdir(path.join(WL_DIR, v))).includes(f.replace(/\.check\.json$/, ".json"))) continue;
      entries.set(`${v}/${f}`, await readFile(path.join(WL_DIR, v, f)));
      if (f.endsWith(".check.json")) continue;
      const lf = await json(path.join(WL_DIR, v, f));
      const c = await json(path.join(WL_DIR, v, f.replace(/\.json$/, ".check.json")));
      const last = c.rounds[c.rounds.length - 1];
      if (!last?.pass) throw new Error(`${v}/${f}: its last sample did not pass; a held language is not released`);
      list.push({ version: v, book: lf.book, verses: Object.keys(lf.verses).length, result: c.rounds.map((r: { round: string; wrong: number; n: number; pass: boolean }) => `${/^final\d*$/.test(r.round) ? "" : "added check, a new sample: "}${r.wrong} in ${r.n} (${r.pass ? "pass" : "fail"})`).join(", then ") });
    }
  for (const b of WORD_LINK_BOOKS) entries.set(`greek/${b}.json`, await readFile(path.join(ROOT, "data", "strongs", "greek", `${b}.json`)));
  // the lexicon entries the links use that Strong's lacks: STEPBible's (CC BY 4.0) and ours (CC0), in two files
  const ext: Record<string, { src?: string }> = await json(path.join(ROOT, "data", "lexicon", "greek-extended.json"));
  entries.set("lexicon/step-extended.json", JSON.stringify(Object.fromEntries(Object.entries(ext).filter(([, e]) => e.src !== "VA")), null, 1) + "\n");
  entries.set("lexicon/va-greek.json", JSON.stringify(Object.fromEntries(Object.entries(ext).filter(([, e]) => e.src === "VA")), null, 1) + "\n");
  const rows: Row[] = [
    { files: "`<version>/<book>.json` (link files)", match: /^[a-z0-9-]+-ai-[a-z0-9-]+\/[a-z0-9]+\.json$/, license: WL_LICENSE, source: "Our work (Verses Across), made by AI and checked by AI. The Greek words as printed are Brenton's Septuagint (public domain); the translated text is our CC0 AI translation." },
    { files: "`<version>/<book>.check.json`", match: /^[a-z0-9-]+\/[a-z0-9]+\.check\.json$/, license: CC0, source: "Our work: the check results (no answer keys)." },
    { files: "`greek/<book>.json`", match: /^greek\/[a-z0-9]+\.json$/, license: WL_LICENSE, source: "Our work: the same Greek analysis as Strong's-style tags of Brenton's Greek (public domain)." },
    { files: "`lexicon/step-extended.json`", match: /^lexicon\/step-extended\.json$/, license: BY, source: STEP_CREDIT },
    { files: "`lexicon/va-greek.json`", match: /^lexicon\/va-greek\.json$/, license: CC0, source: "Our work: our own numbers (VA-G) with a one-line note written by AI." },
  ];
  const readme = `# Word links (word numbers) for our AI translations, ${TAG}

Which Greek word each word of our AI translations renders, with that Greek word's dictionary form (lemma) and a number:
Strong's where the word has one, STEPBible's extended Strong's numbers (G6000 and up) where it has one, our own VA-G
numbers for the rest. **Made by AI and checked by AI (all Claude, one model family); no person who reads Greek has
checked them.** How they were made and checked, with each book's frozen pass bar and every round's result:
${AI_PAGE}#word-links and docs/wordlinks-<version>-<book>.md in ${REPO}.

| Translation | Book | Verses | Random 100-verse samples: confirmed wrong links |
|---|---|---|---|
${list.map((x) => `| ${version(x.version).name} | ${x.book} | ${x.verses} | ${x.result} |`).join("\n")}

Link file shape (\`<version>/<book>.json\`): per verse, \`src\` lists every Greek word as \`[as printed, lemma, number]\`
and \`l\` the links as \`[Greek word index, then start, end character offsets in the translated verse, ...]\`. \`h\` and \`sh\`
are short hashes of the translated and Greek verse texts the links were made on. All languages of a book share one Greek
analysis. \`greek/<book>.json\` gives that analysis as tags of the Greek text, \`[["word", "G3960"], ...]\`.

${SCOPE}.

## STEPBible attribution

The numbers above G5624 and the entries in \`lexicon/step-extended.json\` come from ${STEP_CREDIT}.

Report errors at ${ISSUES}`;
  return { ...(await zip("word-links.zip", readme, rows, entries)), list };
}

// ------------------------------------------------------------------ versification maps

/** Left out: Swete's Septuagint is held back (LICENSES.md) and its text is CC BY-SA. */
const HELD_MAPS = new Set(["swete.json"]);

async function versification() {
  const dir = path.join(ROOT, "data", "versification");
  const entries: Entries = new Map();
  // committed maps only: a new one still being worked on belongs to a text that hasn't shipped
  const tracked = new Set(execFileSync("git", ["ls-files", "data/versification"], { cwd: ROOT, encoding: "utf8" }).split("\n"));
  for (const sub of ["", "overrides"])
    for (const f of (await sorted(path.join(dir, sub))).filter((f) => f.endsWith(".json") && tracked.has(path.posix.join("data/versification", sub, f)) && !(sub === "" && HELD_MAPS.has(f)))) {
      const bytes = await readFile(path.join(dir, sub, f));
      const map = JSON.parse(bytes.toString("utf8")).map as Record<string, unknown>;
      // references only: no verse text may ride along
      for (const v of Object.values(map))
        if (typeof v !== "string" || v.length > 30) throw new Error(`versification/${sub}/${f}: not a verse reference: ${JSON.stringify(v).slice(0, 80)}`);
      entries.set(sub ? `${sub}/${f}` : f, bytes);
    }
  const count = [...entries.keys()].filter((f) => !f.includes("/")).length;
  const readme = `# Versification maps, ${TAG}

${count} maps from a Bible edition's own verse numbering onto the KJV verse grid, plus individually reviewed overrides in
\`overrides/\`. Each file has a \`$comment\` saying how it was made. They hold verse references only, no text.

    { "map": { "<book c:v in the edition>": "<book c:v>" or "<book c:v-w>" (on the KJV grid), ... } }

A verse that is not listed keeps its number. In \`overrides/\`, keys may be ranges and "(apocrypha)" means the verses
are set apart from the KJV grid.

Our work, dedicated to the public domain under CC0 1.0. ${SCOPE}.

Report errors at ${ISSUES}`;
  const rows: Row[] = [
    { files: `\`*.json\` (${count} maps)`, match: /^[a-z0-9-]+\.json$/, license: CC0, source: "Our work (Verses Across)." },
    { files: `\`overrides/*.json\` (${entries.size - count})`, match: /^overrides\/[a-z0-9-]+\.json$/, license: CC0, source: "Our work (Verses Across)." },
  ];
  return { ...(await zip("versification.zip", readme, rows, entries)), maps: count };
}

// ------------------------------------------------------------------ AI translations

const DEUT = ["tob", "jdt", "wis", "sir", "bar", "1ma", "2ma"];
const BOOK_NAMES: Record<string, string> = {
  tob: "Tobit", jdt: "Judith", wis: "Wisdom", sir: "Sirach", bar: "Baruch", "1ma": "1 Maccabees", "2ma": "2 Maccabees",
  "1mq": "1 Meqabyan", "2mq": "2 Meqabyan", "3mq": "3 Meqabyan",
  "sin-asc": "Canons after the Ascension", "sin-56": "The 56 Apostolic Canons", "sin-abt": "The Abṭǝlis",
  gal: "The Testament in Galilee", "qal-1": "Qalēmentos, Book 1", "qal-2": "Qalēmentos, Book 2", "qal-3": "Qalēmentos, Book 3",
  mencius: "Mencius", "popol-vuh-full": "Popol Vuh", huainanzi: "Huainanzi",
};
/** id → licence (LICENSES.md, "Our AI translations"). The hadith trial is not offered for reuse, so it is not here. */
const AI: Record<string, "CC0" | "BY-SA"> = {
  "rvr1909-ai-deut": "CC0", "lsg1910-ai-deut": "CC0", "luther1912-ai-deut": "CC0", "diodati-ai-deut": "CC0", "synodal-ai-deut": "CC0",
  "ai-meq": "BY-SA", "ai-sin": "BY-SA", "ai-gal": "CC0", "ai-qal": "CC0", "ai-men": "CC0", "ai-popol": "CC0", "ai-hnz": "BY-SA",
};
const NOT_OFFERED = new Set(["hadith-en-ai"]);
const LABEL = "AI translation, no human translator checked it";

async function aiTranslations() {
  // a new AI version in the catalog must be decided on here, not silently left out
  for (const v of catalog.versions)
    if (v.kind === "ai" && !AI[v.id] && !NOT_OFFERED.has(v.id)) throw new Error(`new AI version, decide whether it ships: ${v.id}`);
  const entries: Entries = new Map();
  const rows: Row[] = [];
  const list: { id: string; name: string; license: string; verses: number }[] = [];
  for (const [id, key] of Object.entries(AI)) {
    const v = version(id);
    const license = key === "CC0" ? CC0 : BY_SA;
    if (v.kind !== "ai" || !v.license.startsWith(key === "CC0" ? "CC0 1.0" : "CC BY-SA 4.0")) throw new Error(`${id}: catalog says ${v.kind}, ${v.license}`);
    const dir = v.work === "bible" ? path.join(ROOT, "data", "texts", "bible", id) : path.join(ROOT, "data", "texts", v.work, id);
    const order = v.work === "bible" ? DEUT : v.work === "sinodos" ? ["sin-asc", "sin-56", "sin-abt"] : await sorted(dir);
    const found = await sorted(dir);
    if ([...order].sort(num).join() !== found.join()) throw new Error(`${id}: books on disk are ${found.join()}`);
    let verses = 0;
    const books = [];
    const text = [v.name, LABEL, `Licence: ${license}`, v.attribution ?? "", AI_PAGE, ""];
    for (const book of order) {
      if (!BOOK_NAMES[book]) throw new Error(`no name for ${book}`);
      const chapters = [];
      text.push("", `== ${BOOK_NAMES[book]} ==`);
      for (const f of (await sorted(path.join(dir, book))).filter((f) => f.endsWith(".json"))) {
        const c = await json(path.join(dir, book, f));
        const extra = Object.keys(c).filter((k) => !["work", "version", "book", "chapter", "title", "note", "verses"].includes(k));
        if (extra.length) throw new Error(`${id} ${book} ${f}: field not carried into the release: ${extra.join()}`);
        chapters.push({ chapter: c.chapter, title: c.title, note: c.note, verses: c.verses });
        text.push("", `-- ${BOOK_NAMES[book]} ${c.chapter}${c.title ? `: ${c.title}` : ""} --`);
        if (c.note) text.push(`[Note: ${c.note}]`);
        for (const x of c.verses) text.push(`${c.chapter}:${x.v} ${x.t}`);
        verses += c.verses.length;
      }
      books.push({ id: book, name: BOOK_NAMES[book], chapters });
    }
    const meta = { id, name: v.name, language: v.language, label: LABEL, license, attribution: v.attribution, source: v.sourceUrl, about: AI_PAGE };
    entries.set(`${id}/${id}.json`, `${JSON.stringify({ ...meta, books }, null, 1)}\n`);
    entries.set(`${id}/${id}.txt`, `${text.join("\n")}\n`);
    entries.set(
      `${id}/README.md`,
      `# ${v.name}\n\n**${LABEL}.**\n\n- Licence: ${license}\n- Source: ${v.sourceUrl}\n- Attribution: ${v.attribution}\n- How it was made and checked: ${AI_PAGE}\n\n${v.licenseNote ?? ""}\n\nReport errors at ${ISSUES}\n`,
    );
    rows.push({
      files: `\`${id}/\` (.json, .txt, README.md)`,
      match: new RegExp(`^${id}/(${id}\\.(json|txt)|README\\.md)$`),
      license,
      source: `${v.attribution} Source: ${v.sourceUrl}`,
    });
    list.push({ id, name: v.name, license: key === "CC0" ? "CC0 1.0" : "CC BY-SA 4.0", verses });
  }
  const readme = `# Our AI translations, ${TAG}

**Every text here is an ${LABEL}.** Machine translations can be wrong: compare with the source. Canon status differs
by church and is described in each folder's README.

One folder per translation: plain text, the same text as JSON (books, chapters, chapter notes, verses) and a README
with its source, attribution and licence. How they were made and checked: ${AI_PAGE}

CC0 translations: no rights reserved. We ask, but do not require, that you keep the label "AI translation" and credit
Verses Across. CC BY-SA 4.0 translations (from share-alike sources): credit and share alike.

${SCOPE}.

Report errors at ${ISSUES}`;
  return { ...(await zip("ai-translations.zip", readme, rows, entries)), list };
}

// ------------------------------------------------------------------ translator's notes

/**
 * The translator's notes on the AI translations above (data/translation-notes, src/lib/translation-notes.ts): the
 * real choices made while drafting and reviewing. Licence follows the translation (the notes quote it): CC0 where the
 * translation is CC0, CC BY-SA 4.0 where it is. Notes that fail the schema or point at no verse are left out, as on
 * the site.
 */
async function translationNotes() {
  const dir = path.join(ROOT, "data", "translation-notes");
  const entries: Entries = new Map();
  const groups: Record<"CC0" | "BY-SA", string[]> = { CC0: [], "BY-SA": [] };
  const list: { id: string; name: string; license: string; notes: number }[] = [];
  for (const [id, key] of Object.entries(AI)) {
    const raw = await readFile(path.join(dir, `${id}.json`), "utf8").catch(() => null);
    if (raw === null) continue; // no notes for this translation yet
    const data = JSON.parse(raw) as { notes: unknown[] } & Record<string, unknown>;
    const head = fileProblems({ ...data, notes: [] }, id);
    if (head.length || !Array.isArray(data.notes)) throw new Error(`translation-notes/${id}.json: ${head.join("; ") || "notes is not a list"}`);
    const v = version(id);
    const textDir = path.join(ROOT, "data", "texts", v.work, id);
    const { skipped } = compactNotes(data.notes, (book, ch, verse) => {
      let c: { note?: string; verses: { v: string }[] };
      try {
        c = JSON.parse(readFileSync(path.join(textDir, book, `${ch}.json`), "utf8"));
      } catch {
        return false;
      }
      return verse === "note" ? !!c.note : c.verses.some((x) => x.v === verse);
    }, data.schema as number);
    const out = new Set(skipped.map((s) => s.i));
    if (out.size) console.log(`translation-notes: ${id}: ${out.size} note(s) left out (schema or reference)`);
    const notes = data.notes.filter((_, i) => !out.has(i)) as Note[];
    if (!notes.length) continue; // nothing to share yet
    const license = key === "CC0" ? CC0 : BY_SA;
    entries.set(`${id}.json`, `${JSON.stringify({ ...data, name: v.name, label: "Translator's notes made by AI, not checked by a human translator", license, notes }, null, 1)}\n`);
    groups[key].push(id);
    list.push({ id, name: v.name, license: key === "CC0" ? "CC0 1.0" : "CC BY-SA 4.0", notes: notes.length });
  }
  if (!list.length) throw new Error("translation-notes: no notes files");
  const rows: Row[] = (["CC0", "BY-SA"] as const)
    .filter((k) => groups[k].length)
    .map((k) => ({
      files: groups[k].map((id) => `\`${id}.json\``).join(", "),
      match: new RegExp(`^(${groups[k].join("|")})\\.json$`),
      license: k === "CC0" ? CC0 : `${BY_SA} (the notes quote a CC BY-SA translation)`,
      source:
        k === "CC0"
          ? "Our work (Verses Across): notes on our CC0 AI translations."
          : "Our work (Verses Across), on AI translations made from share-alike sources: credit and share alike.",
    }));
  const readme = `# Translator's notes on our AI translations, ${TAG}

The real choices made while our AI translations were drafted and reviewed: another reading of the source, a correction,
a ruling, a key term, a note on the source. One JSON file per translation (the translations are in ai-translations.zip):

    { "schema": 1, "version", "work", "generated", "about", "name", "label", "license", "notes": [
      { "book", "chapter", "verse" ("note" = the chapter's note), "source" (the source words), "chosen" (what we wrote),
        "alternatives" (other ways to render it; "" = leave it out), "why", "kind" (variant | correction | ruling |
        key-term | source-note; in schema 1 a correction's "alternatives" are its earlier drafts), "stage" (draft | review | ruling | xfam), "from" (the log in our repository it came from); schema 2 adds "verses" (every verse the note
        covers, "verse" being the first), "earlier" (the earlier draft's words, "" unless a correction) and may name the
        "model"; "chosen" and "earlier" are spans with "…" where cut } ] }

**Made by AI while drafting and reviewing (Claude, unless a note or file names another model); no human translator has checked them.** How the translations were
made and checked: ${AI_PAGE}

Notes on a CC0 translation are CC0 1.0. Notes on a CC BY-SA 4.0 translation quote it, so they are CC BY-SA 4.0 too.
${SCOPE}.

Report errors at ${ISSUES}`;
  return { ...(await zip("translation-notes.zip", readme, rows, entries)), list };
}

// ------------------------------------------------------------------ run

await mkdir(OUT, { recursive: true });
for (const f of ["strongs-tags.zip", "versification.zip", "ai-translations.zip", "translation-notes.zip", "word-links.zip", "SHA256SUMS", "RELEASE_NOTES.md"])
  await rm(path.join(OUT, f), { force: true });

const tags = await strongs();
const maps = await versification();
const ai = await aiTranslations();
const tn = await translationNotes();
const wl = await wordLinks();
const assets = [tags, maps, ai, tn, wl];

const notes = `# Open data, ${TAG}

The first data release from Verses Across (https://versesacross.com). Five zips, each with a README giving the licence
of every file, and SHA256SUMS to check the downloads.

## strongs-tags.zip

Original-word (Strong's) numbers for ${TAGS.length} texts, as JSON by book: which word in a verse goes with which Hebrew or Greek
word.

${COVERAGE}

| Version | How tagged | Licence |
|---|---|---|
| KJV, Greek Textus Receptus (NT), Reina-Valera 1909, Luther 1912 | from eBible.org's tagged files of public-domain texts | public domain (KJV: outside the UK) |
| BSB word tags (not the BSB text) | by us, from the publisher's own tables | public domain |
| WEB, ASV, Louis Segond 1910, Diodati, Russian Synodal | our machine alignment | Old Testament: CC BY 4.0 (OSHB numbers, credit required) + CC0 1.0 (our alignment). New Testament: CC0 1.0 |
| BBE (the text is public domain in the US; its status elsewhere is less clear) | our machine alignment | as the row above |
| Bíblia Livre | our machine alignment | as WEB, and the Portuguese words are CC BY 4.0 (credit Bíblia Livre required) |
| Hebrew Old Testament | Open Scriptures Hebrew Bible | CC BY 4.0 (credit required) |

The machine alignments can be off by a word. They have not been checked by a scholar.

${OSHB}

The Old Testament numbers in our machine alignments come from that data too: credit is required when you use those files.

## versification.zip

${maps.maps} maps from different editions' verse numbering onto the KJV grid, plus individually reviewed overrides. Our work, CC0 1.0.

## ai-translations.zip

${ai.list.length} translations as plain text and JSON. **Each is an ${LABEL}.** How they were made and checked: ${AI_PAGE}

| Translation | Verses / paragraphs | Licence |
|---|---|---|
${ai.list.map((a) => `| ${a.name} | ${a.verses.toLocaleString("en-US")} | ${a.license} |`).join("\n")}

Where the source is not divided into verses, the count is of numbered paragraphs or canons (the Galilee discourse's 16 are
paragraphs).

## translation-notes.zip

Translator's notes on ${tn.list.length} of those translations: the real choices made while drafting and reviewing (another reading, a
correction, a ruling, a key term), as JSON, one file per translation. **Made by AI, not checked by a human
translator.** Licence follows the translation: CC0 1.0, or CC BY-SA 4.0 where the translation is.

| Translation | Notes | Licence |
|---|---|---|
${tn.list.map((a) => `| ${a.name} | ${a.notes.toLocaleString("en-US")} | ${a.license} |`).join("\n")}

## word-links.zip

Word links (word numbers) for ${wl.list.length} of our AI translations' books: each word linked to the Greek word it renders, with
that word's dictionary form and a number (Strong's, STEPBible's extended numbers, or ours). **Made by AI and checked by
AI (Claude, one model family); no person who reads Greek has checked them.** Each book passed a pass bar written down before
any check: ${AI_PAGE}#word-links. The Spanish file changed after its own final sample: 11 Greek words in it now carry the
number for Judah (the land) instead of a town's, a change made in the French check (3 ruled, 8 made to match them without
a ruling); the Spanish was not sampled again. All languages of a book share one Greek analysis.

| Translation | Book | Random 100-verse samples: confirmed wrong links |
|---|---|---|
${wl.list.map((x) => `| ${version(x.version).name} | ${x.book} | ${x.result} |`).join("\n")}

Our links, lemmas and VA-G numbers: CC0 1.0. STEPBible's extended numbers and their entries: CC BY 4.0 (credit
STEPBible.org / Tyndale House, as the zip's README says).

## Licences

${SCOPE}. Nothing here is under a non-commercial or no-derivatives licence.

Not in this release: the Bible texts as readable texts (the Hebrew and Greek tag files do carry nearly every word of those texts, which are public domain or CC BY 4.0 as listed above), and other people's texts.

Report errors at ${ISSUES}
`;
const bad = personal("RELEASE_NOTES.md", notes);
if (bad.length) throw new Error(`personal details:\n${bad.join("\n")}`);
await writeFile(path.join(OUT, "RELEASE_NOTES.md"), notes);
await writeFile(path.join(OUT, "SHA256SUMS"), assets.map((a) => `${a.sha}  ${a.name}\n`).join(""));
for (const a of assets) console.log(`${a.name}\t${a.bytes} bytes\t${a.files} files\t${a.sha.slice(0, 12)}`);
console.log(`OK: ${path.relative(ROOT, OUT)}`);
