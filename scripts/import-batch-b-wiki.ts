/**
 * Batch B of docs/texts-to-add.md (Skylar's OK in chat, Dec 3 2026), the Wikisource items. The pages were fetched with
 * the MediaWiki parse API (one request every 3-5 s) into data/raw/batch-b/<id>/ (git-ignored) and turned into text
 * blocks with `python -I scripts/wikisource-blocks.py <pages> <blocks>`; this script reads the blocks only.
 *
 *   summa   B2  Summa Theologiae, Supplement to the Third Part (QQ. 1-99), the English Dominican Fathers' translation
 *               (Benziger, 1920s), en.wikisource "Summa Theologiae/Supplement to the Third Part/Question N"
 *               → data/texts/summa/dominican/summa-supp/<question>.json, the same shape as scripts/import-summa.ts
 *   anf     B3  Ante-Nicene Fathers (American edition, 1885-86; Roberts, Donaldson and Coxe): Justin Martyr and
 *               Irenaeus (vol. I), Tertullian's Apology, Prescription against Heretics, Five Books against
 *               Marcion and Against Praxeas (vol. III; Praxeas added Dec 8 2026), the Didache (vol. VII)
 *               → data/texts/ante-nicene-fathers/anf/<book>/<chapter>.json
 *
 * Left out: Wikisource's header boxes, the tables of contents, the editors' introductory notes, "Elucidations" and
 * footnotes (and their marks); the translators' own chapter summaries in brackets are kept as the chapter title.
 *
 *   npx tsx scripts/import-batch-b-wiki.ts [summa|anf [<book>]]   (a book id rewrites that book only)
 */
import { readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, writeChapter, roman, type Verse } from "./lib/world";
import { clean as summaClean, titleCase } from "./import-summa";

const RAW = path.join(ROOT, "data", "raw", "batch-b");
type Block = { kind: "heading" | "note" | "poem" | "prose"; text: string };
const blocksOf = async (dir: string, file: string) => JSON.parse(await readFile(path.join(RAW, dir, file), "utf8")) as Block[];

/** The page's own text: no table of contents, no footnotes. */
function body(bs: Block[]) {
  let out = bs;
  if (out[0]?.kind === "heading" && out[0].text === "Contents") {
    const i = out.findIndex((b, k) => k > 0 && b.kind === "heading");
    out = out.slice(i);
  }
  const fn = out.findIndex((b) => b.kind === "heading" && /^(Footnotes|Notes|References)$/i.test(b.text));
  return fn >= 0 ? out.slice(0, fn) : out;
}

// ─────────────────────────────────────── Summa, Supplement ───────────────────────────────────────

const WORDS: Record<string, number> = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5, SIX: 6, SEVEN: 7, EIGHT: 8, NINE: 9, TEN: 10, ELEVEN: 11, TWELVE: 12, THIRTEEN: 13, FOURTEEN: 14, FIFTEEN: 15 };

async function summa() {
  const dir = "b2-blocks";
  await rm(path.join(ROOT, "data", "texts", "summa", "dominican", "summa-supp"), { recursive: true, force: true }); // only this part
  const files = (await readdir(path.join(RAW, dir))).filter((f) => /Question \d+\.json$/.test(f));
  const problems: string[] = [];
  let articles = 0;
  const qs: number[] = [];
  for (const f of files) {
    const n = Number(/Question (\d+)\.json$/.exec(f)![1]);
    const bs = body(await blocksOf(dir, f));
    // "Question. 1 - OF THE PARTS OF PENANCE … (THREE ARTICLES)"; three pages print the title without "Question. N -",
    // and Q. 29 heads the treatise ("EXTREME UNCTION (QQ[29]-33)") with the question's own title in the next line.
    const COUNT = /^(?:Question\.?\s*(\d+)\s*[-–—]\s*)?(.+?)\*?\s*\(([A-Z]+|\d+) ARTICLES?\)[\s=*]*$/i;
    let qh = bs.findIndex((b) => b.kind === "heading" && COUNT.test(b.text));
    if (qh < 0) qh = bs.findIndex((b, i) => i > 0 && b.kind === "prose" && COUNT.test(b.text) && bs[i - 1].kind === "heading");
    if (qh < 0) throw new Error(`Q. ${n}: no question heading`);
    const m = COUNT.exec(bs[qh].text);
    if (!m || (m[1] && Number(m[1]) !== n)) throw new Error(`Q. ${n}: heading "${bs[qh].text}"`);
    const declared = WORDS[m[3].toUpperCase()] ?? Number(m[3]);
    const note: string[] = [];
    const arts: { title: string; paras: string[] }[] = [];
    // The prologue's points of inquiry, "(3) Whether …?", stand in for a title the page leaves out.
    const points = new Map<number, string>();
    // Wikisource's pages are uneven: some articles lack their "Art. N -" heading (Q. 28, 55, 79), Q. 39 gives the
    // titles as plain lines, and a few headings carry a wrong number (Q. 21, 83). So an article starts at an "Art."
    // heading, at a plain "Whether …?" line, or at an "Objection 1" that has no heading before it; articles are
    // numbered in order, and the count is checked against the question's heading.
    for (const b of bs.slice(qh + 1)) {
      const a = b.kind === "heading" ? /^Art\.?\s*(\d+)\s*[-–—]\s*(.+)$/.exec(b.text) : null;
      const cur = arts[arts.length - 1];
      const pt = /^\((\d+)\)\s*(.+)$/.exec(b.text);
      if (!arts.length && pt && b.kind === "prose") points.set(Number(pt[1]), pt[2]);
      if (a) arts.push({ title: a[2].trim(), paras: [] });
      else if (b.kind === "heading") problems.push(`Q. ${n}: heading "${b.text.slice(0, 60)}"`);
      else if (points.size && /^Whether\b.{5,250}\?$/.test(b.text) && (!cur || cur.paras.length)) arts.push({ title: b.text, paras: [] });
      else if (/^Objection 1\b/.test(b.text) && (!cur || cur.paras.some((p) => /^Objection 1\b/.test(p)))) {
        arts.push({ title: points.get(arts.length + 1) ?? "", paras: [b.text] });
        problems.push(`  (Q. ${n}: article ${arts.length} had no heading; title from the prologue: "${arts[arts.length - 1].title.slice(0, 50)}")`);
      } else if (cur) cur.paras.push(b.text);
      else note.push(b.text);
    }
    if (arts.length !== declared) problems.push(`Q. ${n}: ${arts.length} articles, heading says ${declared}`);
    // "Art. 3 - suffrages performed by sinners profit the dead?" (Q. 71): a title that lost its first word.
    for (const [i, a] of arts.entries()) if (!/^Whether\b/.test(a.title) && points.get(i + 1)) a.title = points.get(i + 1)!;
    const verses: Verse[] = arts.map((a, i) => ({ v: String(i + 1), t: [summaClean(a.title), ...a.paras.map(summaClean)].filter(Boolean).join("\n") }));
    // The prologue lists the points of inquiry one per line: "(1) Whether…?"; joined as in the other parts.
    await writeChapter("summa", "dominican", "summa-supp", n, verses, note.map(summaClean).filter(Boolean).join(" ") || undefined, titleCase(m[2]));
    articles += verses.length;
    qs.push(n);
  }
  qs.sort((a, b) => a - b);
  qs.forEach((q, i) => q !== i + 1 && problems.push(`question ${i + 1} missing`));
  console.log(`summa-supp: ${qs.length} questions, ${articles} articles`);
  for (const p of problems) console.log(`  ! ${p}`);
}

// ─────────────────────────────────────── Ante-Nicene Fathers ───────────────────────────────────────

type AnfBook = { id: string; pages: RegExp; chapters: number; numbered?: "paras" | "inline"; prefaceToNote?: boolean };
const V1 = "Ante-Nicene Fathers_Volume I_";
const V3 = "Ante-Nicene Fathers_Volume III_";
const V7 = "Ante-Nicene Fathers_Volume VII_";
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const ANF_BOOKS: AnfBook[] = [
  { id: "didache", pages: new RegExp(`^${esc(V7)}The Teaching of the Twelve Apostles_The Teaching of the Twelve Apostles_Chapter [IVX]+\\.json$`), chapters: 16, numbered: "inline" },
  { id: "justin-1-apology", pages: new RegExp(`^${esc(V1)}The First Apology\\.json$`), chapters: 68 },
  { id: "justin-2-apology", pages: new RegExp(`^${esc(V1)}The Second Apology\\.json$`), chapters: 15 },
  { id: "justin-trypho", pages: new RegExp(`^${esc(V1)}Dialogue with Trypho\\.json$`), chapters: 142 },
  ...["I", "II", "III", "IV", "V"].map((b, i) => ({
    id: `irenaeus-${i + 1}`,
    pages: new RegExp(`^${esc(V1)}IRENAEUS_Against Heresies_ Book ${b}\\.json$`),
    chapters: [31, 35, 25, 41, 36][i],
    numbered: "paras" as const,
    prefaceToNote: true,
  })),
  { id: "tertullian-apology", pages: new RegExp(`^${esc(V3)}Apologetic_Apology(_Chapter [IVXL]+)?\\.json$`), chapters: 50 },
  { id: "tertullian-prescription", pages: new RegExp(`^${esc(V3)}Anti-Marcion_The Prescription Against Heretics_Chapter [IVXL]+\\.json$`), chapters: 44 },
  ...["I", "II", "III", "IV", "V"].map((b, i) => ({
    id: `tertullian-marcion-${i + 1}`,
    pages: new RegExp(`^${esc(V3)}Anti-Marcion_The Five Books Against Marcion_Book ${b}_[IVXL]+\\.json$`),
    chapters: [29, 29, 24, 43, 21][i],
  })),
  { id: "tertullian-praxeas", pages: new RegExp(`^${esc(V3)}Anti-Marcion_Against Praxeas_[IVXL]+\.json$`), chapters: 31 },
];

const pageOrder = (f: string) => {
  const m = /_(?:Chapter )?([IVXL]+)\.json$/.exec(f);
  return m ? roman(m[1]) : 0;
};

async function anf(onlyBook?: string) {
  const dir = "b3-blocks";
  const all = await readdir(path.join(RAW, dir));
  // One book only (`anf <book>`): rewrite just its folder, so the other books' raw pages needn't be on disk.
  if (onlyBook) {
    if (!ANF_BOOKS.some((b) => b.id === onlyBook)) throw new Error(`no ANF book "${onlyBook}"`);
    await rm(path.join(ROOT, "data", "texts", "ante-nicene-fathers", "anf", onlyBook), { recursive: true, force: true });
  } else await resetVersion("ante-nicene-fathers", "anf");
  const problems: string[] = [];
  for (const book of ANF_BOOKS.filter((b) => !onlyBook || b.id === onlyBook)) {
    const files = all.filter((f) => book.pages.test(f)).sort((a, b) => pageOrder(a) - pageOrder(b));
    if (!files.length) throw new Error(`${book.id}: no pages`);
    const stream: Block[] = [];
    for (const f of files) stream.push(...body(await blocksOf(dir, f)));
    type Ch = { n: number; title?: string; paras: string[] };
    const chapters: Ch[] = [];
    let preface: string[] | null = null;
    let dupe = false;
    for (let i = 0; i < stream.length; i++) {
      const b = stream[i];
      const t = b.text.trim();
      // "Chapter I.—Address." (prose), "Chapter II." (prose), or a "Chapter I" heading with its summary below it.
      const cm = /^Chapter ([IVXLC]+)\.?(?:\s*[—–-]\s*(.+?))?\.?$/.exec(t);
      if (cm && (b.kind === "heading" || cm[2] !== undefined || /^Chapter [IVXLC]+\.$/.test(t))) {
        const n = roman(cm[1]);
        let title = cm[2]?.trim();
        if (!title && b.kind === "heading" && stream[i + 1]?.kind === "prose" && !/^\d+\.\s/.test(stream[i + 1].text)) title = stream[++i].text.trim().replace(/\.$/, "");
        dupe = chapters.length > 0 && chapters[chapters.length - 1].n === n; // Trypho 116 is on the page twice
        if (dupe) problems.push(`  (${book.id}: chapter ${n} appears twice on the page; the copy is left out)`);
        else chapters.push({ n, title, paras: [] });
        continue;
      }
      if (dupe) continue;
      if (b.kind === "heading" && /^Preface$/i.test(t)) {
        preface = [];
        continue;
      }
      // Rules, the translator's line, and a table of contents left mid-page ("Chapter II", "Elucidations").
      if (/^[—–-]{3,}$/.test(t) || /^\[Translated by/.test(t) || b.kind === "heading" || /^(Chapter [IVXLC]+|Elucidations?|[IVXLC]+)$/.test(t)) continue;
      if (chapters.length) chapters[chapters.length - 1].paras.push(t);
      else if (preface) preface.push(t);
    }
    chapters.forEach((c, i) => c.n !== i + 1 && problems.push(`${book.id}: chapter ${i + 1} is numbered ${c.n}`));
    if (chapters.length !== book.chapters) problems.push(`${book.id}: ${chapters.length} chapters, expected ${book.chapters}`);
    let verses = 0;
    for (const c of chapters) {
      let vs: Verse[];
      if (book.numbered === "paras") {
        // Irenaeus numbers his paragraphs: "1. They maintain…"; an unnumbered paragraph continues the one before.
        vs = [];
        for (const p of c.paras) {
          const m = /^(\d+)\.\s+([\s\S]*)$/.exec(p);
          if (m && Number(m[1]) === vs.length + 1) vs.push({ v: m[1], t: m[2] });
          else if (vs.length) vs[vs.length - 1].t += `\n${p}`;
          else vs.push({ v: "1", t: p });
        }
      } else if (book.numbered === "inline") {
        // The Didache's verses run on in one paragraph: "1. There are two ways… 2. The way of life…".
        const text = c.paras.join(" ");
        vs = [];
        let next = 1;
        let last = 0;
        let lastN = 0;
        for (const m of text.matchAll(/(?:^|\s)(\d{1,2})\.\s+(?=\S)/g)) {
          if (Number(m[1]) !== next) continue;
          if (lastN) vs.push({ v: String(lastN), t: text.slice(last, m.index).trim() });
          last = m.index! + m[0].length;
          lastN = next++;
        }
        if (lastN) vs.push({ v: String(lastN), t: text.slice(last).trim() });
        else vs = [{ v: "1", t: text }];
      } else vs = c.paras.map((t, k) => ({ v: String(k + 1), t }));
      vs = vs.filter((x) => x.t);
      if (!vs.length) {
        problems.push(`${book.id} ${c.n}: empty`);
        continue;
      }
      const note = book.prefaceToNote && c.n === 1 && preface?.length ? `Preface: ${preface.join(" ")}` : undefined;
      await writeChapter("ante-nicene-fathers", "anf", book.id, c.n, vs, note, c.title);
      verses += vs.length;
    }
    console.log(`  ${book.id}: ${files.length} page(s), ${chapters.length} chapters, ${verses} verses`);
  }
  for (const p of problems) console.log(`  ! ${p}`);
}

const only = process.argv[2];
(async () => {
  if (!only || only === "summa") await summa();
  if (!only || only === "anf") await anf(process.argv[3]);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
export { body, blocksOf, roman };
