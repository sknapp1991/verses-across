/**
 * Import three openly licensed Jewish works from Sefaria's API (same approach as import-mishnah.ts / import-talmud.ts):
 *
 *   midrash-rabbah   sefaria-midrash  English, "The Sefaria Midrash Rabbah, 2022" (CC BY), all ten books
 *                    midrash-he       Hebrew/Aramaic, "Midrash Rabbah -- TE" (Torat Emet, CC BY-NC)
 *   yerushalmi       guggenheimer     English, Heinrich W. Guggenheimer (De Gruyter, 1999-2015; CC BY)
 *                    yerushalmi-he    Hebrew/Aramaic, his edition (CC BY)
 *   mishneh-torah    hyamson          English, Moses Hyamson 1937-1949 (public domain): Madda, Ahavah, introduction
 *                    glazer           English, Simon Glazer 1927 (public domain): Madda, introduction
 *                    touger           English, Eliyahu Touger, Moznaim (CC BY-NC): the one nearly complete English, so the default
 *                    mishneh-he       Hebrew, "Wikisource Mishneh Torah" (CC BY-SA)
 *
 * Layout: chapter = Sefaria's first level (parashah; the Bible chapter for Song of Songs and Ecclesiastes Rabbah;
 * the Mishnah chapter for the Jerusalem Talmud). Verses = paragraphs / halakhot. Where Sefaria has a third level the
 * segments are numbered in order and carry the traditional label ("1:2:3") in `n`. Every version of a work shares
 * the same numbering, so columns line up. Proems (Petichta) of Ruth, Esther and Lamentations Rabbah are their own
 * one-chapter book, so chapter numbers stay the traditional ones. Footnotes and all HTML are removed, as in the
 * Talmud import.
 *
 *   npx tsx scripts/import-sefaria-midrash.ts [midrash] [mishneh] [yerushalmi] [--all-yerushalmi]
 *     (downloads into data/raw/sefaria-<name>/, cached) → data/texts/<work>/... and data/raw/sefaria-<name>/books.json
 *     The Jerusalem Talmud is Berakhot only unless --all-yerushalmi is given.
 */
import { access, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { chapterSchema } from "../src/lib/schema";

const ROOT = path.resolve(__dirname, "..");
const rawDir = (name: string) => path.join(ROOT, "data", "raw", `sefaria-${name}`);
const exists = (p: string) => access(p).then(() => true, () => false);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const slug = (t: string) => t.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function getJson<T>(url: string, file: string): Promise<T> {
  if (await exists(file)) return JSON.parse(await readFile(file, "utf8")) as T;
  let res: Response | undefined;
  for (let attempt = 1; attempt <= 4; attempt++) {
    res = await fetch(url, { headers: { "user-agent": "VersesAcross-import/1.0 (https://versesacross.com)" } }).catch(() => undefined);
    await sleep(1100); // be gentle with Sefaria: at most one request a second
    if (res?.ok) break;
    await sleep(5000 * attempt);
  }
  if (!res?.ok) throw new Error(`${url}: ${res?.status ?? "no answer"}`);
  const text = await res.text();
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, text);
  return JSON.parse(text) as T;
}

type Spec = { id: string; lang: "english" | "hebrew"; title: string; license: string };
type Node = string | null | Node[];
type Fetched = { versions: { versionTitle: string; license?: string; text: Node }[] };

class LicenceError extends Error {}

/** The named versions of one ref; a version Sefaria doesn't have for it is simply missing from the result. */
async function texts(ref: string, specs: Spec[], file: string): Promise<Map<string, Node[]>> {
  const q = specs.map((s) => `version=${encodeURIComponent(`${s.lang}|${s.title}`)}`).join("&");
  const data = await getJson<Fetched>(`https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref.replace(/ /g, "_"))}?${q}`, file);
  const out = new Map<string, Node[]>();
  for (const s of specs) {
    const v = data.versions.find((x) => x.versionTitle === s.title);
    if (!v) continue;
    if (v.license !== s.license) throw new LicenceError(`${ref} / ${s.title}: licence is now "${v.license}", expected "${s.license}"`);
    if (Array.isArray(v.text)) out.set(s.id, v.text);
  }
  return out;
}

const ENTITIES: Record<string, string> = { nbsp: " ", thinsp: " ", ensp: " ", emsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", mdash: "—", ndash: "–", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", lrm: "", rlm: "" };

/** Slips in Sefaria's markup that would swallow body text or leak a footnote into it. */
const SOURCE_FIXES: [RegExp, string][] = [
  [/(which literally means\s+“he\.”)(?!<\/i>)/, "$1</i>"], // Vayikra Rabbah 11:7, a footnote never closed
  [/<i class="footnote">i>\s*<\/i>/g, '<i class="footnote">'], // Bereshit Rabbah 17:6, a footnote closed as it opens
  [/<(?=The question arises: Venus)/, "("], // Bereshit Rabbah 10:4, a gloss opened with "<" and closed with ")"
  [/(referred to as the tail\.)\*/, "$1"], // Touger, Sanctification of the New Month 16:1, a stray asterisk
  [/(“he who hears prayer\.”)(?=<sup class="footnote-marker">109)/, "$1&gt;"], // Yerushalmi Taanit 2:2, "<…" never closed
  [/sup&gt;118(?=<i class="footnote">)/, ""], // Yerushalmi Terumot 7:3, a broken note marker
  [/1<sup class="footnote-marker">00<\/sup>/, ""], // Yerushalmi Shekalim 7:3, note number 100 split in two
];

/**
 * Real markup only: a known tag name, bare or with attributes. Sefaria's translators also write editorial insertions in
 * angle brackets ("<variant reading: frolicking>"), which are text and are kept, as ⟨…⟩.
 */
const TAG = /(<\/?(?:i|b|u|a|em|br|p|div|sup|sub|small|big|strong|span|img)(?:\s+[a-zA-Z-]+="[^"]*")*\s*\/?>)/;

/**
 * A <sup> is a note marker when a footnote follows it, or when it is only a number or sign; otherwise it is text
 * ("y<sup>e</sup>utu", "15<sup>th</sup>", the numerator of a fraction, a full stop typed high).
 */
function superscript(all: string, x: string, at: number, html: string) {
  const next = html.slice(at + all.length);
  if (/^\s*<i class="footnote">/.test(next)) return "";
  if (next.startsWith("/<sub")) return (/(\p{L}|<\/i>)$/u.test(html.slice(0, at)) ? " " : "") + x;
  if (/^(G|\d+[a-z]|\\\d*)$/.test(x)) return ""; // note numbers (and a manuscript siglum) that have no note
  if (/^[a-z]{2}\d+$/.test(x)) return x.slice(0, 2); // "22<sup>nd24</sup>"
  if (/\p{L}/u.test(x)) return x;
  return /^[.,]$/.test(x) ? x : (/[”’]$/.exec(x)?.[0] ?? "");
}

/** Sefaria HTML → plain text. Footnotes (which nest their own <i>…</i>) and their markers are removed whole. */
function clean(html: string) {
  let out = "";
  let skip = "";
  let depth = 0;
  let afterNote = false; // a footnote was just removed: "passed.<note>If" needs its space back
  for (const [from, to] of SOURCE_FIXES) html = html.replace(from, to);
  html = html.replace(/<sup[^<>]*>([^<]*)<\/sup>/g, superscript);
  for (const tok of html.split(TAG)) {
    const m = TAG.test(tok) ? /^<(\/?)([a-z]+)([^<>]*)>$/.exec(tok) : null;
    if (!m) {
      if (skip || !tok) continue;
      if (afterNote && /[.,;:!?”]$/.test(out) && /^[\p{L}“(]/u.test(tok)) out += " ";
      afterNote = false;
      out += tok;
      continue;
    }
    const [, close, name, attrs] = m;
    const selfClosing = attrs.trimEnd().endsWith("/") || name === "br" || name === "img";
    if (skip) {
      if (name === skip && !selfClosing) depth += close ? -1 : 1;
      if (depth === 0) [skip, afterNote] = ["", true];
      continue;
    }
    if (!close && !selfClosing && /class="footnote"/.test(attrs)) {
      skip = name;
      depth = 1;
      continue;
    }
    if (name === "br" || name === "p" || name === "div") out += " ";
    if (name === "img") out += "[figure]"; // Hyamson's one drawing (the tefillin block), not reproduced; Guggenheimer's plans sit in footnotes
  }
  if (skip) throw new Error(`unclosed footnote: ${html.slice(0, 200)}`);
  return out
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (all, e: string) => ENTITIES[e.toLowerCase()] ?? all)
    .replace(/</g, "⟨")
    .replace(/>/g, "⟩")
    .replace(/[\u200b\u200e\u200f\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Apply a change to every string under a node. */
const mapText = (node: Node, f: (s: string) => string): Node => (Array.isArray(node) ? node.map((c) => mapText(c, f)) : node && f(node));

/** Every non-empty string under a node, with its 1-based index path. */
function leaves(node: Node | undefined, at: number[] = []): { at: number[]; t: string }[] {
  if (Array.isArray(node)) return node.flatMap((c, i) => leaves(c, [...at, i + 1]));
  const t = node ? clean(node) : "";
  return t ? [{ at, t }] : [];
}

type Verse = { v: string; t: string; n?: string };

/**
 * Write one book of one work. `chapters[i]` of each version is that chapter's segments; numbering is taken from the
 * union of all versions so parallel columns share verse numbers. Versions with no text at all write nothing.
 */
async function writeBook(work: string, book: string, versions: Map<string, Node[]>, all: string[]) {
  const chapters = Math.max(0, ...[...versions.values()].map((t) => t.length));
  const has = new Set([...versions].filter(([, t]) => leaves(t).length).map(([id]) => id));
  for (const id of all) await rm(path.join(ROOT, "data", "texts", work, id, book), { recursive: true, force: true });
  for (let ch = 1; ch <= chapters; ch++) {
    const perVersion = new Map([...has].map((id) => [id, leaves(versions.get(id)![ch - 1])] as const));
    const paths = [...new Map([...perVersion.values()].flat().map((l) => [l.at.join(":"), l.at])).values()].sort((a, b) => {
      for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0);
      return 0;
    });
    const nested = paths.some((p) => p.length > 1);
    const number = new Map(paths.map((p, i) => [p.join(":"), nested ? i + 1 : p[0]]));
    for (const [id, found] of perVersion) {
      const verses: Verse[] = found.map((l) => {
        const key = l.at.join(":");
        return { v: String(number.get(key)), t: l.t, ...(nested ? { n: `${ch}:${key}` } : {}) };
      });
      const note = verses.length ? undefined : "Not in this edition.";
      const data = chapterSchema.parse({ work, version: id, book, chapter: ch, verses, ...(note ? { note } : {}) });
      const dir = path.join(ROOT, "data", "texts", work, id, book);
      await mkdir(dir, { recursive: true });
      await writeFile(
        path.join(dir, `${ch}.json`),
        `{"work":"${work}","version":"${id}","book":"${book}","chapter":${ch}${data.note ? `,"note":${JSON.stringify(data.note)}` : ""},"verses":[\n${data.verses.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`,
      );
    }
  }
  return { chapters, versions: [...has] };
}

type Book = { id: string; name: string; work: string; collection: string; collectionName: string; chapters: number; chapterName: string; versions: string[]; sefaria: string };

/** Sefaria's own chapter/segment counts, kept beside the downloads for checking. */
const shape = (name: string, ref: string, id: string) =>
  getJson(`https://www.sefaria.org/api/shape/${encodeURIComponent(ref.replace(/ /g, "_"))}`, path.join(rawDir(name), `${id}-shape.json`));

const saveBooks = (name: string, books: Book[]) => writeFile(path.join(rawDir(name), "books.json"), JSON.stringify(books, null, 1) + "\n");

// ---------------------------------------------------------------------------------------------------------------- Midrash

const MIDRASH: Spec[] = [
  { id: "sefaria-midrash", lang: "english", title: "The Sefaria Midrash Rabbah, 2022", license: "CC-BY" },
  { id: "midrash-he", lang: "hebrew", title: "Midrash Rabbah -- TE", license: "CC-BY-NC" },
];
// [Sefaria title, our book name, chapter word, has a separate Petichta (proems) node]
const RABBAH: [string, string, string, boolean][] = [
  ["Bereshit Rabbah", "Genesis Rabbah · Bereshit Rabbah", "Parashah", false],
  ["Shemot Rabbah", "Exodus Rabbah · Shemot Rabbah", "Parashah", false],
  ["Vayikra Rabbah", "Leviticus Rabbah · Vayikra Rabbah", "Parashah", false],
  ["Bamidbar Rabbah", "Numbers Rabbah · Bamidbar Rabbah", "Parashah", false],
  ["Devarim Rabbah", "Deuteronomy Rabbah · Devarim Rabbah", "Parashah", false],
  ["Shir HaShirim Rabbah", "Song of Songs Rabbah · Shir HaShirim Rabbah", "Chapter", false],
  ["Ruth Rabbah", "Ruth Rabbah", "Parashah", true],
  ["Eikhah Rabbah", "Lamentations Rabbah · Eikhah Rabbah", "Chapter", true],
  ["Kohelet Rabbah", "Ecclesiastes Rabbah · Kohelet Rabbah", "Chapter", false],
  ["Esther Rabbah", "Esther Rabbah", "Parashah", true],
];

async function midrash() {
  const books: Book[] = [];
  const all = MIDRASH.map((s) => s.id);
  for (const [title, name, chapterName, proems] of RABBAH) {
    const id = slug(title);
    await shape("midrash", title, id);
    const nodes: [string, string, string, string, boolean][] = [];
    if (proems) nodes.push([`${title}, Petichta`, `${id}-petichta`, `${name.split(" · ")[0]}: Proems (Petichta)`, "Proems", true]);
    nodes.push([title, id, name, chapterName, false]);
    for (const [ref, book, bookName, word, flat] of nodes) {
      const got = await texts(ref, MIDRASH, path.join(rawDir("midrash"), `${book}.json`));
      // A proem node is one level (its paragraphs): wrap it as the book's only chapter.
      if (flat) for (const [k, v] of got) got.set(k, [v]);
      const done = await writeBook("midrash-rabbah", book, got, all);
      books.push({ id: book, name: bookName, work: "midrash-rabbah", collection: "midrash-rabbah", collectionName: "Midrash Rabbah", chapterName: word, sefaria: ref, ...done });
      console.log(`${book.padEnd(30)} ${done.chapters} chapters  [${done.versions.join(", ")}]`);
    }
  }
  await saveBooks("midrash", books);
}

// ------------------------------------------------------------------------------------------------------------- Yerushalmi

const GUG = "The Jerusalem Talmud, translation and commentary by Heinrich W. Guggenheimer. Berlin, De Gruyter, 1999-2015";
const YERUSHALMI: Spec[] = [
  { id: "guggenheimer", lang: "english", title: GUG, license: "CC-BY" },
  { id: "yerushalmi-he", lang: "hebrew", title: "The Jerusalem Talmud, edition by Heinrich W. Guggenheimer. Berlin, De Gruyter, 1999-2015", license: "CC-BY" },
];

type IndexNode = { category?: string; title?: string; contents?: IndexNode[] };
const sefariaIndex = (name: string) => getJson<IndexNode[]>("https://www.sefaria.org/api/index", path.join(rawDir(name), "index.json"));
const child = (nodes: IndexNode[], category: string) => {
  const found = nodes.find((c) => c.category === category);
  if (!found?.contents) throw new Error(`no category ${category}`);
  return found.contents;
};
const ORDERS: [string, string, string][] = [
  ["Seder Zeraim", "zeraim", "Zeraim (Seeds)"],
  ["Seder Moed", "moed", "Moed (Appointed Times)"],
  ["Seder Nashim", "nashim", "Nashim (Women)"],
  ["Seder Nezikin", "nezikin", "Nezikin (Damages)"],
  ["Seder Tahorot", "tahorot", "Tahorot (Purities)"],
];

async function yerushalmi(everything: boolean) {
  const top = child(child(await sefariaIndex("yerushalmi"), "Talmud"), "Yerushalmi");
  const books: Book[] = [];
  const all = YERUSHALMI.map((s) => s.id);
  for (const [cat, colId, colName] of ORDERS) {
    for (const t of child(top, cat)) {
      const title = t.title!;
      if (!everything && title !== "Jerusalem Talmud Berakhot") continue;
      const tractate = title.replace(/^Jerusalem Talmud /, "");
      const id = slug(tractate);
      await shape("yerushalmi", title, id);
      let got: Map<string, Node[]>;
      try {
        got = await texts(title, YERUSHALMI, path.join(rawDir("yerushalmi"), `${id}.json`));
      } catch (e) {
        if (!(e instanceof LicenceError)) throw e;
        console.log(`SKIPPED ${e.message}`);
        continue;
      }
      if (got.size < YERUSHALMI.length) console.log(`MISSING a version: ${title} has only [${[...got.keys()].join(", ")}]`);
      const done = await writeBook("yerushalmi", id, got, all);
      books.push({ id, name: tractate, work: "yerushalmi", collection: `yerushalmi-${colId}`, collectionName: `Jerusalem Talmud · ${colName}`, chapterName: "Chapter", sefaria: title, ...done });
      console.log(`${id.padEnd(30)} ${done.chapters} chapters  [${done.versions.join(", ")}]`);
    }
  }
  await saveBooks("yerushalmi", books);
}

// ---------------------------------------------------------------------------------------------------------- Mishneh Torah

const MT_HE: Spec = { id: "mishneh-he", lang: "hebrew", title: "Wikisource Mishneh Torah", license: "CC-BY-SA" };
const MT_PD: Spec[] = [
  { id: "hyamson", lang: "english", title: "The Mishneh Torah by Maimonides. trans. by Moses Hyamson, 1937-1949", license: "Public Domain" },
  { id: "glazer", lang: "english", title: "Mishnah Torah, Yod ha-hazakah, trans. by Simon Glazer, 1927", license: "Public Domain" },
];
const MT_TOUGER: Spec = { id: "touger", lang: "english", title: "Mishneh Torah, trans. by Eliyahu Touger. Jerusalem, Moznaim Pub. c1986-c2007", license: "CC-BY-NC" };
const SEFARIM: Record<string, string> = {
  Introduction: "Introduction", "Sefer Madda": "Knowledge", "Sefer Ahavah": "Love", "Sefer Zemanim": "Seasons", "Sefer Nashim": "Women",
  "Sefer Kedushah": "Holiness", "Sefer Haflaah": "Vows", "Sefer Zeraim": "Seeds", "Sefer Avodah": "Temple Service", "Sefer Korbanot": "Offerings",
  "Sefer Taharah": "Purity", "Sefer Nezikim": "Damages", "Sefer Kinyan": "Acquisition", "Sefer Mishpatim": "Civil Laws", "Sefer Shoftim": "Judges",
};

async function mishneh() {
  const top = child(child(await sefariaIndex("mishneh-torah"), "Halakhah"), "Mishneh Torah");
  const books: Book[] = [];
  const all = [...MT_PD.map((s) => s.id), MT_TOUGER.id, MT_HE.id];
  for (const [sefer, meaning] of Object.entries(SEFARIM)) {
    for (const t of child(top, sefer).filter((x) => x.title?.startsWith("Mishneh Torah, "))) {
      const title = t.title!;
      const name = title.replace(/^Mishneh Torah, /, "");
      const id = slug(name);
      const raw = rawDir("mishneh-torah");
      await shape("mishneh-torah", title, id);
      const got = await texts(title, [MT_HE, ...MT_PD], path.join(raw, `${id}.json`));
      // Touger (non-commercial) is asked for separately (it is large): the one English for nearly every treatise.
      for (const [k, v] of await texts(title, [MT_TOUGER], path.join(raw, `${id}-touger.json`))) got.set(k, v);
      // Wikisource's asterisks are its own note marks.
      const he = got.get(MT_HE.id);
      if (he) got.set(MT_HE.id, he.map((c) => mapText(c, (x) => x.replace(/\*/g, ""))));
      // The introductory pieces are one level (paragraphs): one chapter.
      for (const [k, v] of got) if (v.every((x) => !Array.isArray(x))) got.set(k, [v]);
      const done = await writeBook("mishneh-torah", id, got, all);
      const collection = sefer === "Introduction" ? "mt-introduction" : `mt-${slug(sefer.replace(/^Sefer /, ""))}`;
      const collectionName = sefer === "Introduction" ? "Mishneh Torah · Introduction" : `Mishneh Torah · ${sefer} (${meaning})`;
      books.push({ id, name, work: "mishneh-torah", collection, collectionName, chapterName: "Chapter", sefaria: title, ...done });
      console.log(`${id.padEnd(56)} ${done.chapters} ch  [${done.versions.join(", ")}]`);
    }
  }
  await saveBooks("mishneh-torah", books);
}

async function main() {
  const args = process.argv.slice(2);
  const want = (x: string) => !args.some((a) => !a.startsWith("--")) || args.includes(x);
  if (want("midrash")) await midrash();
  if (want("mishneh")) await mishneh();
  if (want("yerushalmi")) await yerushalmi(args.includes("--all-yerushalmi"));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
