/**
 * Batch B9 of docs/texts-to-add.md (Skylar's OK in chat, Dec 3 2026): H. B. Swete's Septuagint, The Old Testament in
 * Greek according to the Septuagint (Cambridge, 1887-94), from github.com/nathans/lxx-swete (Nathan Smith's plain-text
 * build of the Open Greek and Latin Project's First1KGreek TEI, CC BY-SA 4.0). The repo zip was downloaded by hand and
 * unzipped into data/raw/batch-b/b9-swete/x/ (git-ignored); this script only reads it.
 *
 * Swete numbers chapters and verses as the Septuagint does (Joel 3 chapters, Malachi 4, Psalms by the LXX count, extra
 * verses "35a"…, Esther's prologue, Ecclesiasticus's prologue as chapter 0, 3 Kingdoms' own order). The site shows every
 * Bible version on the KJV grid, so each Swete verse is placed by aligning it, book by book, with the site's other Greek
 * Old Testament (the `greek` version: the Septuagint as printed in Brenton's edition, already mapped onto the KJV grid
 * and reviewed): a monotone alignment by shared words (Greek without accents), 1:1, 1:2, 2:1 or a verse with no
 * counterpart. The result is written as
 *   data/raw/swete-lxx_vpl.zip           the text as eBible-style VPL lines ("GEN 1:1 …", Swete's own numbers)
 *   data/versification/swete.json        Swete verse → KJV-grid slot (reviewed sample printed by this script)
 * and scripts/import-ebible.ts swete then writes data/texts/bible/swete/ as for every other version.
 *
 * Used: Daniel, Susanna and Bel in Theodotion's version (the one the churches read; Swete prints the Old Greek beside
 * it). Esdras B is split into Ezra (1-10) and Nehemiah (11-23). Left out: the Odes and the Psalms of Solomon (no
 * place on the site's shelves yet), Psalm 151 (set aside as in the other Greek), and the chapters the `greek` version
 * also leaves out because the Septuagint orders them differently (Exodus 35-40, 3 Kingdoms 20-21, Proverbs 24-31,
 * Jeremiah 25-52). Ecclesiastes is not in the source (First1KGreek has no Swete Ecclesiastes).
 *
 *   npx tsx scripts/import-swete.mts && npx tsx scripts/import-ebible.ts swete   (needs a `swete` version in the catalog)
 *
 * HELD (Dec 3 2026): not in data/catalog.json. The First1KGreek text is uncorrected OCR of Swete's pages: ~450 of
 * 29,300 verses hold Latin letters read for Greek capitals or glued chapter numerals ("IXκαὶ", "KAI", "Tt"), and the
 * alignment finds ~240 verses under 60% of the Brenton Greek's length, many of them OCR losses (Exodus 2:12 is
 * "πεαὐτὸν ἐν τῇ ἄμμῳ.", Exodus 20:1 is only "XX", Genesis 29:20 ends "ἑπτὰ ἣ."). Also: no Ecclesiastes in the source,
 * and the data's licence is CC BY-SA 4.0 (not MIT, which covers only the repo's code). The alignment and the map
 * are kept so that a corrected text can go straight in.
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { strToU8, zipSync } from "fflate";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "data", "raw", "batch-b", "b9-swete", "x", "lxx-swete-master", "data");
const GREEK = path.join(ROOT, "data", "texts", "bible", "greek");

/** Swete file → site book id (Esdras B and Epistle of Jeremiah are handled below). */
const FILES: Record<string, string> = {
  "01": "gen", "02": "exo", "03": "lev", "04": "num", "05": "deu", "06": "jos", "08": "jdg", "10": "rut",
  "11": "1sa", "12": "2sa", "13": "1ki", "14": "2ki", "15": "1ch", "16": "2ch", "17": "1es", "18": "ezr", "19": "est",
  "20": "jdt", "21": "tob", "23": "1ma", "24": "2ma", "25": "3ma", "26": "4ma", "27": "psa", "29": "pro", "31": "sng",
  "32": "job", "33": "wis", "34": "sir", "36": "hos", "37": "amo", "38": "mic", "39": "jol", "40": "oba", "41": "jon",
  "42": "nam", "43": "hab", "44": "zep", "45": "hag", "46": "zec", "47": "mal", "48": "isa", "49": "jer", "50": "bar",
  "51": "lam", "52": "bar", "53": "ezk", "55": "sus", "57": "dan", "59": "bel",
};
/** Chapters left out, as in the `greek` version (the LXX orders them differently from the KJV grid). */
const SKIP: { book: string; from: number; to?: number }[] = [
  { book: "exo", from: 35 },
  { book: "1ki", from: 20, to: 21 },
  { book: "pro", from: 24 },
  { book: "jer", from: 25 },
  { book: "psa", from: 151 },
];

type V = { book: string; ch: number; v: string; t: string };

async function readSwete(): Promise<V[]> {
  const out: V[] = [];
  for (const f of (await readdir(SRC)).sort()) {
    const book = FILES[f.slice(0, 2)];
    if (!book) continue;
    const verses = new Map<string, V>();
    for (const line of (await readFile(path.join(SRC, f), "utf8")).split(/\r?\n/)) {
      if (!line.trim()) continue;
      const sp = line.indexOf(" ");
      const [, chS, v] = line.slice(0, sp).split(".");
      const word = line.slice(sp + 1).trim();
      let b = book;
      let ch = chS === "prologue" ? 0 : Number(chS);
      if (Number.isNaN(ch)) throw new Error(`${f}: chapter "${chS}"`);
      if (f.startsWith("18") && ch > 10) {
        b = "neh"; // Esdras B 11-23 = Nehemiah 1-13
        ch -= 10;
      }
      if (f.startsWith("52")) ch = 6; // the Epistle of Jeremiah = Baruch 6
      const k = `${b} ${ch}:${v}`;
      const cur = verses.get(k);
      if (cur) cur.t += ` ${word}`;
      else verses.set(k, { book: b, ch, v, t: word });
    }
    out.push(...verses.values());
  }
  return out.filter((x) => !SKIP.some((s) => s.book === x.book && x.ch >= s.from && x.ch <= (s.to ?? 999)));
}

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ς/g, "σ")
    .replace(/[^\p{L}]+/gu, " ")
    .trim();
const words = (s: string) => new Set(norm(s).split(" ").filter((w) => w.length > 2));
function sim(a: Set<string>, b: Set<string>) {
  let c = 0;
  for (const w of a) if (b.has(w)) c++;
  return (2 * c) / (a.size + b.size || 1);
}

type Cell = { ref: string; ch: number; v: string; to?: string; ws: Set<string>; t: string };
async function greekCells(book: string): Promise<Cell[]> {
  const dir = path.join(GREEK, book);
  let files: string[];
  try {
    files = await readdir(dir);
  } catch {
    return [];
  }
  const out: Cell[] = [];
  for (const f of files.sort((a, b) => parseInt(a) - parseInt(b))) {
    const c = JSON.parse(await readFile(path.join(dir, f), "utf8")) as { chapter: number; verses: { v: string; t: string; to?: string }[] };
    for (const x of c.verses)
      if (x.t) out.push({ ref: `${book} ${c.chapter}:${x.v}${x.to ? `-${x.to}` : ""}`, ch: c.chapter, v: x.v, to: x.to, ws: words(x.t), t: x.t });
  }
  return out;
}

/** Monotone alignment (beads 1:1, 1:2, 2:1, 1:0, 0:1) of Swete's verses with the Greek cells, in a band. */
function align(a: Set<string>[], b: Set<string>[]) {
  const n = a.length, m = b.length;
  const band = Math.max(60, Math.abs(n - m) + 40);
  const key = (i: number, j: number) => i * (m + 1) + j;
  const f = new Map<number, number>();
  const bk = new Map<number, [number, number]>();
  f.set(0, 0);
  const merge = (xs: Set<string>[]) => new Set(xs.flatMap((x) => [...x]));
  for (let i = 0; i <= n; i++) {
    const center = Math.round((i * m) / (n || 1));
    for (let j = Math.max(0, center - band); j <= Math.min(m, center + band); j++) {
      const cur = f.get(key(i, j));
      if (cur === undefined) continue;
      const steps: [number, number, number][] = [
        [1, 1, i < n && j < m ? sim(a[i], b[j]) : -1],
        [1, 2, i < n && j + 1 < m ? sim(a[i], merge([b[j], b[j + 1]])) - 0.15 : -1],
        [2, 1, i + 1 < n && j < m ? sim(merge([a[i], a[i + 1]]), b[j]) - 0.15 : -1],
        [1, 0, i < n ? -0.05 : -1],
        [0, 1, j < m ? -0.05 : -1],
      ];
      for (const [da, db, s] of steps) {
        if (s === -1) continue;
        const k2 = key(i + da, j + db);
        if ((f.get(k2) ?? -Infinity) < cur + s) {
          f.set(k2, cur + s);
          bk.set(k2, [da, db]);
        }
      }
    }
  }
  if (!f.has(key(n, m))) throw new Error("alignment failed");
  const beads: { a: number[]; b: number[] }[] = [];
  for (let i = n, j = m; i > 0 || j > 0; ) {
    const [da, db] = bk.get(key(i, j))!;
    beads.unshift({ a: Array.from({ length: da }, (_, k) => i - da + k), b: Array.from({ length: db }, (_, k) => j - db + k) });
    i -= da;
    j -= db;
  }
  return beads;
}

async function main() {
  const swete = await readSwete();
  const books = [...new Set(swete.map((x) => x.book))];
  const map: Record<string, string> = {};
  const vpl: string[] = [];
  const report: string[] = [];
  let low = 0;
  let shortV = 0;
  const shortList: string[] = [];
  for (const book of books) {
    const sv = swete.filter((x) => x.book === book);
    for (const x of sv) vpl.push(`${book.toUpperCase()} ${x.ch}:${x.v} ${x.t}`);
    const cells = (await greekCells(book)).filter((c) => !(book === "bar" && c.ch === 6));
    const sw = book === "bar" ? sv.filter((x) => x.ch !== 6) : sv;
    if (book === "bar") {
      // The Epistle of Jeremiah (Baruch 6): the `greek` version has no copy to align with; Swete's verses 1-72 are the
      // KJV-grid verses 2-73 (the grid's verse 1 is the letter's heading, which Swete prints as its title).
      for (const x of sv.filter((y) => y.ch === 6)) map[`bar 6:${x.v}`] = `bar 6:${Number(x.v) + 1}`;
    }
    if (!cells.length) {
      report.push(`${book}: no Greek cells to align with; Swete's own numbers kept`);
      continue;
    }
    const beads = align(sw.map((x) => words(x.t)), cells.map((c) => c.ws));
    let prev = "";
    let same = 0, moved = 0, extra = 0, gaps = 0, weak = 0;
    for (const bead of beads) {
      if (!bead.a.length) {
        gaps += bead.b.length;
        continue;
      }
      const src = bead.a.map((i) => sw[i]);
      if (!bead.b.length) {
        // A Swete verse with no counterpart: an extra row after the slot before it.
        const p = /^(\S+) (\d+):(\d+)[a-z]*(?:-(?:\d+:)?(\d+))?$/.exec(prev);
        const target = p ? `${p[1]} ${p[2]}:${p[4] ?? p[3]}+` : `${book} ${src[0].ch}:${parseInt(src[0].v) || 1}+`;
        for (const x of src) map[`${book} ${x.ch}:${x.v}`] = target;
        extra += src.length;
        continue;
      }
      const tc = bead.b.map((j) => cells[j]);
      const lenS = src.reduce((n, x) => n + norm(x.t).length, 0), lenG = tc.reduce((n, c) => n + norm(c.t).length, 0);
      if (lenS < 0.6 * lenG && lenG > 30) {
        shortV++;
        if (shortList.length < 40) shortList.push(`${book} ${src[0].ch}:${src[0].v} (${lenS}/${lenG}): ${src.map((x) => x.t).join(" ").slice(0, 80)}`);
      }
      const s = sim(new Set(src.flatMap((x) => [...words(x.t)])), new Set(tc.flatMap((c) => [...c.ws])));
      if (s < 0.3) {
        weak++;
        if (low++ < 25) report.push(`  weak ${s.toFixed(2)}: ${src.map((x) => `${book} ${x.ch}:${x.v}`).join("+")} → ${tc.map((c) => c.ref).join("+")}\n      S: ${src.map((x) => x.t).join(" ").slice(0, 110)}\n      G: ${tc.map((c) => c.t).join(" ").slice(0, 110)}`);
      }
      // Target: the cell's slot, or a span over two cells of one chapter.
      let target = tc[0].ref;
      if (tc.length > 1) {
        const last = tc[tc.length - 1];
        const lastV = last.to ?? last.v;
        target = last.ch === tc[0].ch && /^\d+$/.test(tc[0].v) && /^\d+$/.test(lastV) ? `${book} ${tc[0].ch}:${tc[0].v}-${lastV}` : tc[0].ref;
      }
      for (const x of src) {
        const k = `${book} ${x.ch}:${x.v}`;
        map[k] = target;
        if (target === k) same++;
        else moved++;
      }
      prev = target;
    }
    report.push(`${book}: ${sw.length} Swete verses, ${cells.length} Greek cells; ${same} same slot, ${moved} moved, ${extra} extra rows, ${gaps} cells with no Swete verse, ${weak} weak matches`);
  }
  // Identity entries are left out of the map file (the importer keeps a verse's own slot when it has no entry), except
  // where a mapped book's chapter would otherwise be set aside.
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(map)) if (k !== v) out[k] = v;
  await writeFile(
    path.join(ROOT, "data", "versification", "swete.json"),
    JSON.stringify(
      {
        $comment:
          "Swete's Septuagint verse → the KJV grid. Generated by scripts/import-swete.mts: each Swete verse aligned by shared Greek words with the site's `greek` Old Testament (Brenton's LXX, already mapped onto the KJV grid and reviewed). Verses not listed keep their own slot. \"book c:v+\" = an extra row after c:v. Baruch 6 (Epistle of Jeremiah): Swete 1-72 = grid 2-73.",
        reference: "kjv",
        map: out,
      },
      null,
      1,
    ) + "\n",
  );
  const zip = zipSync({ "swete-lxx_vpl.txt": strToU8(vpl.join("\n") + "\n") });
  await writeFile(path.join(ROOT, "data", "raw", "swete-lxx_vpl.zip"), zip);
  console.log(report.join("\n"));
  console.log(`${shortV} Swete verses under 60% of the Greek cell's length:\n  ${shortList.join("\n  ")}`);
  console.log(`${swete.length} verses; ${Object.keys(out).length} mapped away from their own number; VPL ${(zip.length / 1e6).toFixed(1)} MB zipped`);
}

await main();
