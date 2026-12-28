/**
 * Carmina Gadelica, vols 1-2: hymns, prayers, blessings and charms collected by Alexander Carmichael in the Highlands
 * and Islands of Scotland and translated by him (Edinburgh: printed for the author by T. and A. Constable, 1900; public
 * domain). Vols 3-6 (1940-71, edited by others) are NOT public domain and are not used.
 *
 *   npx tsx scripts/import-carmina-gadelica.ts            (writes the chapters)
 *   DUMP=1 npx tsx scripts/import-carmina-gadelica.ts     (also writes data/raw/carmina-gadelica/review-*.txt)
 *
 * The book faces Gaelic (left page) with Carmichael's English (right page), line for line. Only the English is taken:
 * the English poem lines of the right-hand pages. His notes about the reciters and the customs (set in smaller type
 * above the poems), his Introduction, the Notes of vol 2 and the Gaelic are left out.
 *
 * Sources: three archive.org scans of each volume of the 1900 printing (all "Printed for the author", 1900), read by
 * archive.org's OCR, and Windows' own OCR (scripts/winocr-lines.ps1; Python with Pillow makes the images) of two of
 * them, which reads this face's commas right where archive.org's OCR takes them for full stops. The base scan's
 * reading of each word is settled by a vote with the others (scripts/lib/ocr-settle.ts); what the vote leaves open is
 * listed in data/raw/carmina-gadelica/doubts.txt, and the places checked on the page images are fixed in
 * scripts/data/carmina-gadelica/read.txt. (carminagadelicah01carm and h02carm are the 1928 second edition, not used.)
 * Checks: scripts/test-carmina-gadelica.mts (ten pages as printed).
 *
 * Books: Carmichael's five sections (Invocations, Seasons, Labour; Incantations, Miscellaneous). Chapter = poem, in
 * his order within the section (his own running numbers, 1-216 across both volumes, are listed in the version note);
 * verse = stanza (lines kept with line breaks), as the Poetic Edda here.
 * → data/texts/carmina-gadelica/carmichael/<section>/<n>.json
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { alignTokens, englishVocab, keyOf, lev } from "./lib/ocr-merge";
import { applyRead, djvuLines, fill, settle, type DLine, type Witness } from "./lib/ocr-settle";
import { cached, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

const WORK = "carmina-gadelica";
const VERSION = "carmichael";
const RAW = path.join(ROOT, "data", "raw", WORK);
const IA_XML = (id: string) => cached(WORK, `${id}_djvu.xml`, `https://archive.org/download/${id}/${id}_djvu.xml`);

type Section = { book: string; en: string; ga: string };
const SECTIONS: Section[] = [
  { book: "invocations", en: "INVOCATIONS", ga: "ACHAINE" },
  { book: "seasons", en: "SEASONS", ga: "AIMSIRE" },
  { book: "labour", en: "LABOUR", ga: "OIBRE" },
  { book: "incantations", en: "INCANTATIONS", ga: "UIBE" },
  { book: "miscellaneous", en: "MISCELLANEOUS", ga: "MEASGAIN" },
];
/** Each volume: its scans (the first is the base) and the first and last poem numbers. */
const VOLUMES = [
  { vol: 1, scans: ["carminagadelicah03carm", "carminagadelicah10carm", "carminagadelicah01carm_0"], first: 1, last: 121 },
  { vol: 2, scans: ["carminagadelicah04carm", "carminagadelicah20carm", "carminagadelicah02carm_0"], first: 122, last: 216 },
];

type Kind = "head" | "title" | "num" | "prose" | "poem" | "mark";
type L = DLine & { right: number; kind: Kind };
type Page = { leaf: number; side: "en" | "ga" | "other"; section?: Section; lines: L[] };

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};
const letters = (t: string) => t.replace(/[^A-Za-z]/g, "");
const isCaps = (t: string) => {
  const l = letters(t);
  return l.length >= 3 && l.replace(/[^A-Z]/g, "").length / l.length >= 0.85;
};
/** The section a running head names (English or Gaelic), by letters, allowing OCR slips. */
function headSection(t: string): { s: Section; side: "en" | "ga" } | undefined {
  const words = t.toUpperCase().replace(/[^A-Z ]/g, " ").split(/\s+/).filter((w) => w.length >= 3);
  for (const w of words)
    for (const s of SECTIONS) {
      if (lev(w, s.en, 2) <= (s.en.length > 7 ? 2 : 1)) return { s, side: "en" };
      if (lev(w, s.ga, 2) <= (s.ga.length > 4 ? 1 : 2)) return { s, side: "ga" };
    }
  return undefined;
}

/** A scan's pages: running heads found, then each line of a poem page sorted into head, title, number, prose or verse. */
function readScan(xml: string): { pages: Page[]; s: number } {
  const raw = djvuLines(xml);
  const pages: Page[] = raw.map((ls, leaf) => {
    const lines: L[] = ls.map((l) => ({ ...l, right: Math.max(...l.boxes.map((b) => b[2])), kind: "poem" as Kind })).sort((a, b) => a.top - b.top);
    return { leaf, side: "other", lines };
  });
  // running heads: the topmost line(s), within a line's height of the first
  for (const p of pages) {
    if (!p.lines.length) continue;
    const top = p.lines[0].top;
    const heads = p.lines.filter((l) => l.top < top + p.lines[0].h);
    const hs = heads.map((l) => headSection(l.t)).find(Boolean);
    // (a section's title page: only its name, its number, and nothing else)
    if (hs && p.lines.length > 4) {
      p.side = hs.side;
      p.section = hs.s;
      for (const l of heads) l.kind = "head";
    }
  }
  // the scan's scale: verse lines are 63 units apart in the scan this was tuned on; the commonest gap between
  // lines on the poem pages (most of their lines are verse) is the scan's own
  const bins = new Map<number, number>();
  for (const p of pages)
    if (p.side !== "other") for (const [i, l] of p.lines.slice(1).entries()) {
      const g = Math.round((l.top - p.lines[i].top) / 2);
      bins.set(g, (bins.get(g) ?? 0) + 1);
    }
  const pitch = 2 * [...bins].filter(([g]) => g > 15).sort((x, y) => y[1] - x[1])[0][0];
  const s = pitch / 63;
  if (process.env.DUMP) console.log(`scale ${s.toFixed(3)}`);
  // pages whose head the OCR lost: the side opposite to the page before (pages alternate), same section, if the
  // page after agrees
  for (let i = 1; i + 1 < pages.length; i++) {
    const p = pages[i];
    if (p.side !== "other" || p.lines.length < 3) continue;
    const a = pages[i - 1];
    const b = pages[i + 1];
    if (a.side !== "other" && b.side !== "other" && a.side === b.side && a.section === b.section) {
      p.side = a.side === "en" ? "ga" : "en";
      p.section = a.section;
      const top = p.lines[0].top;
      for (const l of p.lines) if (l.top < top + 40 * s && (/^\d+$|^[ivxlc]+$/i.test(l.t.trim()) || headSection(l.t))) l.kind = "head";
      // a head the OCR read as nonsense: a short line at the very top, above a clear gap
      const first = p.lines.find((l) => l.kind !== "head");
      if (first && p.lines[0] === first && first.t.length <= 16 && p.lines[1] && p.lines[1].top - first.top > 80 * s) first.kind = "head";
    }
  }
  for (const p of pages) if (p.side !== "other") classify(p, s);
  return { pages, s };
}

/** The body of one poem page: title, poem number, prose (the notes, in smaller type, set closer) and verse. */
function classify(p: Page, s: number) {
  const body = p.lines.filter((l) => l.kind !== "head");
  const pageH = Math.max(...p.lines.map((l) => l.top + l.h));
  const isNum = (l: L) => /^\[\s*[\dIlOoSs]{1,3}\s*\]?$/.test(l.t.trim()) || /^\[?\s*\d{1,3}\s*\]$/.test(l.t.trim());
  for (const [k, l] of body.entries()) {
    if (isNum(l)) {
      l.kind = "num";
      continue;
    }
    // a printer's signature mark at the foot ("R", "2u", "VOL. II.")
    if (/^vo[lr]\.? ?[IH]/i.test(l.t.trim()) && l.t.length < 14) {
      l.kind = "mark";
      continue;
    }
    const sig = l.t.length <= 4 || (l.t.split(" ").length <= 4 && /\b(VOL|VOI|vol|vor)\b|\\a\)L|\b(11|II|n)\.?(\s|$)/i.test(l.t));
    if (k === body.length - 1 && sig && l.top > pageH * 0.8 && (body[k - 1] ? l.top - body[k - 1].top > 55 * s : true)) {
      l.kind = "mark";
      continue;
    }
    const prev = body.slice(0, k).reverse().find((x) => !isNum(x));
    const next = body.slice(k + 1).find((x) => !isNum(x));
    // (a title opens the page's body, or stands mid-page with a wide gap above it: a second poem on the page)
    const titleBefore = !prev || prev.kind === "title" || l.top - prev.top > 150 * s;
    // ("THE CONSECRATION OF THE CLOTH (continued)": a running title over a poem's later pages)
    if (/\(?contin/i.test(l.t) && isCaps(l.t.replace(/\(?contin\w*\)?/i, ""))) {
      l.kind = "head";
      continue;
    }
    if (isCaps(l.t) && l.t.trim().split(/\s+/).length <= 9 && titleBefore && (!next || next.top - l.top > 60 * s || isCaps(next.t))) {
      l.kind = "title";
      continue;
    }
  }
  // prose (the notes, in smaller type): lines set to the full measure (justified to the right margin), and the lines
  // set close to them (a paragraph's last line, verse quoted in a note); verse is ragged and set wider apart (63
  // units in the scan this was tuned on, prose 47), and a refrain in small type ("Amen.") stays with its verse
  const rest = body.filter((l) => l.kind === "poem");
  const R = Math.max(...rest.filter((l) => l.t.length > 40).map((l) => l.right), 0);
  const close = (a: L, b: L) => Math.abs(a.top - b.top) < 54.5 * s;
  const prose = rest.map((l, i) => R > 0 && l.right >= R - 18 * s && l.t.length > 55 && ((i > 0 && close(rest[i - 1], l)) || (i + 1 < rest.length && close(rest[i + 1], l))));
  // a block of three or more lines at the prose pitch: verse quoted in a note, set in the note's small type
  const tight = (a: L, b: L) => Math.abs(a.top - b.top) < 50 * s;
  // (two lines that close are both small type; OCR may set one line's words as two lines at the same height)
  for (let i = 0; i + 1 < rest.length; i++) if (tight(rest[i], rest[i + 1]) && rest[i + 1].top - rest[i].top > 20 * s) prose[i] = prose[i + 1] = true;
  // a line in two columns, Gaelic and English side by side: quoted in a note
  for (const [i, l] of rest.entries()) {
    const gaps = l.boxes.slice(1).map((b, k) => b[0] - l.boxes[k][2]);
    const words = l.t.split(" ");
    if (words.length !== l.boxes.length) continue;
    if (gaps.some((g, k) => g > 70 * s && k >= 1 && !/^\[/.test(words[k + 1]))) prose[i] = true;
  }
  for (let changed = true; changed; ) {
    changed = false;
    for (const [i, l] of rest.entries()) {
      if (prose[i]) continue;
      if ((i > 0 && prose[i - 1] && close(rest[i - 1], l)) || (i + 1 < rest.length && prose[i + 1] && close(rest[i + 1], l))) prose[i] = changed = true;
    }
  }
  // verse quoted in a note (lines in both languages, a couplet): a run of four lines or fewer with the note's prose
  // above and below it on the page
  let run = 0;
  let seen = false;
  for (let i = 0; i < rest.length; i++) {
    if (prose[i]) {
      if (seen && run <= 4) for (let j = i - run; j < i; j++) prose[j] = true;
      seen = true;
      run = 0;
    } else run++;
  }
  // (and at the top of a poem's first page, above the note's first line there: the note began on the left-hand page)
  const title = body.findIndex((l) => l.kind === "title");
  if (title >= 0) {
    const after = rest.map((l, i) => i).filter((i) => rest[i].top > body[title].top);
    const k = after.findIndex((i) => prose[i]);
    if (k > 0 && k <= 4) for (const i of after.slice(0, k)) prose[i] = true;
  }
  for (const [i, l] of rest.entries())
    if (!prose[i] && i > 0 && prose[i - 1] && /^['‘"]/.test(l.t.trim()) && /['’"]\s*$/.test(l.t.trim()) && l.top - rest[i - 1].top < 100 * s) prose[i] = true;
  rest.forEach((l, i) => prose[i] && (l.kind = "prose"));
}

type Poem = { title: L[]; lines: L[]; book?: string };
/** A scan's poems, one side (English or Gaelic): each title starts one; its verse lines follow, page after page. */
function poems(pages: Page[], side: "en" | "ga"): Poem[] {
  const out: Poem[] = [];
  for (const p of pages) {
    if (p.side !== side) continue;
    for (const l of p.lines) {
      if (l.kind === "title") {
        const last = out[out.length - 1];
        // (a title set on two lines)
        if (last && !last.lines.length && last.title[last.title.length - 1].page === l.page) last.title.push(l);
        else out.push({ title: [l], lines: [], book: p.section?.book });
      } else if (l.kind === "poem" && out.length) out[out.length - 1].lines.push(l);
    }
  }
  return out;
}

/** DUMP=1: each scan's pages as sorted, and the poems whose English and Gaelic line counts differ (a check on the sorting). */
async function diagnose() {
  const dump = true;
  for (const V of VOLUMES) {
    for (const id of V.scans) {
      const { pages } = readScan(await IA_XML(id));
      const en = poems(pages, "en");
      const ga = poems(pages, "ga");
      const n = V.last - V.first + 1;
      console.log(`${id}: ${en.length} English poems, ${ga.length} Gaelic (expected ${n})`);
      if (dump) {
        const rows: string[] = [];
        // the Gaelic poem facing an English one: on the page before, in the same place among that page's titles
        const rank = (ps: Poem[], x: Poem) => ps.filter((y) => y.title[0].page === x.title[0].page).indexOf(x);
        en.forEach((e, i) => {
          const g = ga.find((y) => y.title[0].page === e.title[0].page - 1 && rank(ga, y) === rank(en, e));
          if (!g || e.lines.length !== g.lines.length) rows.push(`${V.first + i}\t${e.title.map((l) => l.t).join(" ")}\ten ${e.lines.length} ga ${g?.lines.length}\tleaf ${e.title[0].page}`);
        });
        if (process.env.SHOW) {
          const want = process.env.SHOW.split(",").map(Number);
          en.forEach((e, i) => {
            if (!want.includes(V.first + i)) return;
            const g = ga.find((y) => y.title[0].page === e.title[0].page - 1 && rank(ga, y) === rank(en, e));
            console.log(`--- ${V.first + i}`);
            const n = Math.max(e.lines.length, g?.lines.length ?? 0);
            for (let k = 0; k < n; k++) console.log(`${(g?.lines[k]?.t ?? "").slice(0, 45).padEnd(46)}| ${e.lines[k]?.t ?? ""}`);
          });
        }
        console.log(`  ${rows.length} poems whose English and Gaelic verse line counts differ`);
        await writeFile(path.join(RAW, `counts-${id}.txt`), rows.join("\n") + "\n");
      }
      if (dump) {
        const out: string[] = [];
        for (const p of pages) {
          if (p.side === "other") {
            out.push(`=== ${p.leaf} other: ${p.lines.slice(0, 2).map((l) => l.t).join(" / ").slice(0, 60)}`);
            continue;
          }
          out.push(`=== ${p.leaf} ${p.side} ${p.section?.book}`);
          for (const l of p.lines) out.push(`${l.kind.padEnd(5)} ${String(l.x).padStart(4)} ${String(l.top).padStart(4)} ${String(l.h).padStart(3)} ${l.t}`);
        }
        await writeFile(path.join(RAW, `review-${id}.txt`), out.join("\n") + "\n");
      }
    }
  }
}

/** One English verse line as read from a scan: its words (with a gloss set in the right margin, "[Blessed", and a
 *  speaker's name in the left, "Helmsman", kept apart), and where it stands. */
type VLine = { page: number; top: number; x: number; words: string[]; gloss: string[]; label: string[]; stanza: boolean; first: boolean; turn?: boolean };
type EnPoem = { book: string; title: string; lines: VLine[] };

function englishPoems(id: string, pages: Page[], s: number, vocab: Map<string, number>): EnPoem[] {
  const out: EnPoem[] = [];
  for (const P of poems(pages, "en")) {
    const lines: VLine[] = [];
    for (const [k, l] of P.lines.entries()) {
      let words = l.t.split(" ");
      let boxes = l.boxes;
      if (words.length !== boxes.length) throw new Error(`${id} leaf ${l.page}: words and boxes differ: ${l.t}`);
      let gloss: string[] = [];
      let label: string[] = [];
      // a gloss: from a word opening with "[" set well apart from the word before
      const g = words.findIndex((w, i) => i > 0 && /^[\[{(]/.test(w) && boxes[i][0] - boxes[i - 1][2] > 45 * s);
      if (g > 0) {
        gloss = words.slice(g);
        words = words.slice(0, g);
      }
      // a speaker's name: a word or two at the left margin, far from the verse
      const lb = words.findIndex((w, i) => i > 0 && i <= 3 && boxes[i][0] - boxes[i - 1][2] > 80 * s);
      if (lb > 0) {
        label = words.slice(0, lb);
        words = words.slice(lb);
      }
      // a hyphen the OCR set apart from its word ("fairy -darts", "sea- weed"): the parts joined again
      for (let i = words.length - 1; i > 0; i--)
        if ((/^-\w/.test(words[i]) || (/\w-$/.test(words[i - 1]) && /^[a-z]/.test(words[i]))) && [words[i - 1], words[i]].every((w) => vocab.has(keyOf(w)))) {
          words.splice(i - 1, 2, words[i - 1] + words[i]);
          boxes = [...boxes.slice(0, i - 1), [boxes[i - 1][0], boxes[i - 1][1], boxes[i][2], boxes[i][3]], ...boxes.slice(i + 1)];
        }
      words = smallCaps(words);
      const prev = P.lines[k - 1];
      const pitch = 63 * s;
      const samePage = prev && prev.page === l.page;
      // a long line run over: its end set on the next line, in small letters
      if (samePage && /^[a-z]/.test(words[0] ?? "") && l.top - prev.top < pitch * 1.25 && lines.length) {
        const ws = lines[lines.length - 1].words;
        if (/\w-$/.test(ws[ws.length - 1])) ws[ws.length - 1] += words.shift();
        ws.push(...words);
        continue;
      }
      const prevT = lines.length ? lines[lines.length - 1].words.join(" ") : "";
      // (at a page turn: the line before ends a sentence, or is set in, as this book sets a stanza's last line)
      const leftX = median(P.lines.map((x) => x.x));
      const stanza = !prev ? false : samePage ? l.top - prev.top > pitch * 1.2 : /[.!?]['’"]*$/.test(prevT) || prev.x > leftX + 30 * s;
      lines.push({ page: l.page, top: l.top, x: l.x, words, gloss, label, stanza, first: !prev, turn: !!prev && !samePage });
    }
    // a page turn: a stanza ends there if the line before ends a sentence, unless the poem has no stanzas on its
    // pages, or its stanzas are of one length and the turn falls inside one
    const within = lines.filter((l) => l.stanza && !l.turn).length;
    const sizes: number[] = [];
    lines.forEach((l, i) => (i === 0 || l.stanza ? sizes.push(1) : sizes[sizes.length - 1]++));
    for (const [i, l] of lines.entries()) {
      if (!l.turn || !l.stanza) continue;
      if (!within) {
        l.stanza = false;
        continue;
      }
      // the stanzas whole on one page: their lengths
      const runs: number[] = [];
      let start = 0;
      for (let k = 1; k <= lines.length; k++)
        if (k === lines.length || lines[k].stanza) {
          if (!lines.slice(start + 1, k).some((x) => x.turn) && !(k < lines.length && lines[k].turn)) runs.push(k - start);
          start = k;
        }
      const common = runs.length ? [...new Set(runs)].sort((x, y) => runs.filter((n) => n === y).length - runs.filter((n) => n === x).length)[0] : 0;
      const mode = runs.length >= 2 && runs.filter((n) => n === common).length >= runs.length * 0.6 ? common : 0;
      if (mode) {
        let a = i - 1;
        while (a > 0 && !lines[a].stanza) a--;
        let b = i + 1;
        while (b < lines.length && !lines[b].stanza) b++;
        if (i - a !== mode && b - a === mode) l.stanza = false;
      }
    }
    out.push({ book: P.book!, title: P.title.map((l) => l.t).join(" "), lines });
  }
  return out;
}

/**
 * Small capitals opening a verse ("I AM bending", "I WILL pluck", "CoLUMBA will"; Windows' OCR reads them as capitals):
 * the first word as a capital and small letters, the rest in small letters, as a transcription sets them.
 */
function smallCaps(words: string[]): string[] {
  const caps = (w: string) => {
    const l = w.replace(/[^A-Za-z]/g, "");
    return l.length >= 2 && l.slice(1).replace(/[^A-Z]/g, "").length >= Math.max(1, (l.length - 1) * 0.6) && (l.length > 2 || /^[A-Z]+$/.test(l));
  };
  const out = [...words];
  if (!out.slice(1).some((w) => /[a-z]{2}/.test(w) && !caps(w))) return out;
  let i = 0;
  if (/^['‘]?(I|O)$/.test(out[0]) && out.length > 1 && caps(out[1])) i = 1;
  for (let first = true; i < out.length && caps(out[i]); i++, first = false) {
    const low = out[i].toLowerCase();
    out[i] = first && i === 0 ? low.replace(/[a-z]/, (c) => c.toUpperCase()) : low;
  }
  return out;
}

/**
 * A second, independent OCR: Windows' own engine (scripts/winocr-lines.ps1) over the scan's page images, which reads
 * this face's commas far better than archive.org's OCR (which takes many for full stops, in all three scans alike).
 * Page images (archive.org's /page/n<leaf>.jpg, the image the djvu.xml coordinates are in) are kept in the temp
 * folder, the lines found in data/raw/carmina-gadelica/winocr/<scan>/<leaf>.json, in the scan's own coordinates.
 */
type WLine = [number, number, number, number, string];
async function winOcr(id: string, leaves: number[]): Promise<Map<number, WLine[]>> {
  const dir = path.join(RAW, "winocr", id);
  const img = path.join(os.tmpdir(), `carmina-gadelica-${id}`);
  mkdirSync(dir, { recursive: true });
  mkdirSync(img, { recursive: true });
  const out = new Map<number, WLine[]>();
  const todo = leaves.filter((l) => !existsSync(path.join(dir, `${l}.json`)));
  // download the page images, a few at a time
  for (let i = 0; i < todo.length; i += 6) {
    await Promise.all(
      todo.slice(i, i + 6).map(async (l) => {
        const f = path.join(img, `${l}.jpg`);
        if (existsSync(f)) return;
        for (let tries = 0; ; tries++) {
          const res = await fetch(`https://archive.org/download/${id}/page/n${l}.jpg`, { headers: { "user-agent": "Mozilla/5.0 VersesAcross-import" } });
          if (res.ok) {
            writeFileSync(f, Buffer.from(await res.arrayBuffer()));
            return;
          }
          if (tries >= 3) throw new Error(`${id} page ${l}: ${res.status}`);
          await new Promise((r) => setTimeout(r, 2000));
        }
      }),
    );
    process.stderr.write(`${id}: ${Math.min(i + 6, todo.length)}/${todo.length} page images\r`);
  }
  // grey, and a tenth smaller (Windows OCR reads images up to 2,600 pixels high)
  const SCALE = 0.9;
  for (let i = 0; i < todo.length; i += 40) {
    const batch = todo.slice(i, i + 40);
    const py = ["from PIL import Image", "import sys", "for a in sys.argv[2:]:", "    im = Image.open(a + '.jpg').convert('L')", "    im.resize((round(im.size[0] * float(sys.argv[1])), round(im.size[1] * float(sys.argv[1])))).save(a + '.png')"].join("\n");
    execFileSync("python", ["-I", "-c", py, String(SCALE), ...batch.map(String)], { cwd: img });
    const list = path.join(img, "list.txt");
    writeFileSync(list, batch.map((l) => path.join(img, `${l}.png`)).join("\n"), "utf8");
    const raw = execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", path.join(ROOT, "scripts", "winocr-lines.ps1"), "-List", list], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }).replace(/^\uFEFF/, "");
    const res = JSON.parse(raw) as { img: string; lines: WLine[] }[];
    const arr = Array.isArray(res) ? res : [res];
    batch.forEach((l, k) => {
      const ls = (arr[k]?.lines ?? []).map(([x0, y0, x1, y1, t]) => [x0 / SCALE, y0 / SCALE, x1 / SCALE, y1 / SCALE, t] as WLine);
      writeFileSync(path.join(dir, `${l}.json`), JSON.stringify(ls));
    });
    process.stderr.write(`${id}: ${Math.min(i + 40, todo.length)}/${todo.length} pages read by Windows OCR\r`);
  }
  for (const l of leaves) out.set(l, JSON.parse(readFileSync(path.join(dir, `${l}.json`), "utf8")) as WLine[]);
  return out;
}

/** The Windows reading of each verse line: the Windows line(s) standing at its height on the page. */
function winWords(ps: EnPoem[], win: Map<number, WLine[]>, s: number): string[] {
  const out: string[] = [];
  for (const p of ps)
    for (const l of p.lines) {
      const ws = (win.get(l.page) ?? []).filter(([, y0, , y1]) => Math.abs(y0 - l.top) < 22 * s || (y0 < l.top + 10 * s && y1 > l.top + 25 * s));
      for (const w of ws) out.push(...smallCaps(w[4].split(/\s+/).filter(Boolean)));
    }
  return out;
}

const SMALL = new Set(["a", "an", "and", "as", "at", "by", "for", "from", "in", "into", "of", "on", "or", "the", "to", "with"]);
/** Titles all three scans misread alike (checked on the page image). */
const TITLES: Record<number, string> = { 122: "CHARM FOR ROSE" };

async function main() {
  if (process.env.DUMP) await diagnose();
  const vocab = await englishVocab();
  await resetVersion(WORK, VERSION);
  const all: { book: string; title: string; verses: string[]; num: number }[] = [];
  const doubts: string[] = [];
  for (const V of VOLUMES) {
    const scans = await Promise.all(
      V.scans.map(async (id) => {
        const { pages, s } = readScan(await IA_XML(id));
        const ps = englishPoems(id, pages, s, vocab);
        if (ps.length !== V.last - V.first + 1) throw new Error(`${id}: ${ps.length} English poems, expected ${V.last - V.first + 1}`);
        // Windows OCR of the first two scans
        const win = V.scans.indexOf(id) < 2 ? winWords(ps, await winOcr(id, [...new Set(ps.flatMap((p) => p.lines.map((l) => l.page)))]), s) : undefined;
        return { ps, win };
      }),
    );
    const base = scans[0].ps;
    const wits = scans.slice(1).map((x) => x.ps);
    // the words of every verse line (and gloss), in order; the vote runs over the whole volume
    type W = { w: string; poem: number; line: number; part: "words" | "gloss" | "label" };
    const flat = (ps: EnPoem[]) => {
      const ws: W[] = [];
      ps.forEach((p, pi) => p.lines.forEach((l, li) => (["label", "words", "gloss"] as const).forEach((part) => l[part].forEach((w) => ws.push({ w: w.replace(/[‘’]/g, "'").replace(/[“”]/g, '"'), poem: pi, line: li, part })))));
      return ws;
    };
    const B = flat(base);
    const witnesses: Witness[] = wits.map((ps, k) => ({ name: V.scans[k + 1], words: flat(ps).map((x) => x.w) }));
    const winW: Witness[] = scans.filter((x) => x.win).map((x, k) => ({ name: `${V.scans[k]} (Windows OCR)`, words: x.win!.map((w) => w.replace(/[‘’]/g, "'").replace(/[“”]/g, '"')) }));
    const r = settle(
      B.map((x) => x.w),
      B.map((x) => base[x.poem].lines[x.line].page),
      [...witnesses, ...winW],
      vocab,
    );
    // the stop after a word: this face's comma is read as a full stop by archive.org's OCR again and again, the same
    // way in all three scans, so their votes are not independent; Windows' OCR reads it right. Where both Windows
    // readings (of two scans) agree on the stop and the archive.org readings do not all hold the other, theirs is
    // taken; else the archive.org majority.
    let stops = 0;
    let stopVotes = 0;
    const stopLog: string[] = [];
    {
      const align = (ws: Witness[]) => ws.map((w) => fill(alignTokens(B.map((x) => keyOf(x.w)), w.words.map(keyOf))));
      const ia = align(witnesses);
      const wm = align(winW);
      const stop = (w: string) => /[.,;:!?]*['’"]*$/.exec(w.replace(/[‘’]/g, "'"))![0].replace(/['"]/g, "");
      const near = (a: string, b: string) => lev(keyOf(a), keyOf(b), 2) <= Math.max(1, Math.floor(keyOf(a).length / 4));
      B.forEach((x, i) => {
        const out = r.out[i];
        const k = out.map((w) => /[A-Za-z]/.test(w)).lastIndexOf(true);
        if (k < 0 || !/[A-Za-z]/.test(x.w)) return;
        const cur = stop(out[k]);
        if (!/^[.,;:]?$/.test(cur)) return;
        const iaStops = [stop(x.w), ...ia.map((m, j) => (m[i] >= 0 ? stop(witnesses[j].words[m[i]]) : undefined))].filter((v): v is string => v !== undefined);
        const wins = wm.map((m, j) => (m[i] >= 0 && near(winW[j].words[m[i]], out[k]) ? stop(winW[j].words[m[i]]) : undefined));
        let best: string | undefined;
        if (wins.length === 2 && wins[0] !== undefined && wins[0] === wins[1] && /^[.,;:]$/.test(wins[0])) best = wins[0];
        else {
          const votes = new Map<string, number>();
          for (const v of iaStops) votes.set(v, (votes.get(v) ?? 0) + 1);
          const top = [...votes].sort((a, b) => b[1] - a[1])[0];
          if (top && top[1] >= 2) best = top[0];
          if (best !== undefined) stopVotes++;
        }
        if (best === undefined || best === cur || !/^[.,;:]$/.test(best)) return;
        const m = /^(.*?[A-Za-z\]\)'])([.,;:!?]*)(['’"]*)$/.exec(out[k]);
        if (m && m[2] === cur) {
          stopLog.push(`${V.first + x.poem}\t${out[k]} → ${m[1] + best + m[3]}\t(${iaStops.join(" ")} | win ${wins.join(" ")})`);
          out[k] = m[1] + best + m[3];
          stops++;
        }
      });
    }
    await writeFile(path.join(RAW, `stops-vol${V.vol}.txt`), stopLog.join("\n") + "\n");
    console.log(`vol ${V.vol}: ${B.length} words; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts; ${stops} stops settled by their own vote`);
    for (const d of r.doubts) {
      const x = B[d.at];
      const around = B.slice(Math.max(0, d.at - 4), d.at + 5).map((y, k) => (k === Math.min(4, d.at) ? `[${y.w}]` : y.w)).join(" ");
      doubts.push(`${d.kind}\tvol ${V.vol} leaf ${base[x.poem].lines[x.line].page} top ${base[x.poem].lines[x.line].top}\tpoem ${V.first + x.poem}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around}`);
    }
    // titles: each scan's reading, the commonest (by letters) wins
    base.forEach((p, pi) => {
      const lines = p.lines.map(() => ({ words: [] as string[], gloss: [] as string[], label: [] as string[] }));
      B.forEach((x, i) => x.poem === pi && lines[x.line][x.part].push(...r.out[i]));
      const titles = scans.map(({ ps }) => ps[pi].title.replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim());
      const title = titles.find((t) => titles.filter((u) => keyOf(u) === keyOf(t)).length >= 2) ?? titles[0];
      const verses: string[] = [];
      p.lines.forEach((l, li) => {
        const L = lines[li];
        let t = L.words.join(" ");
        if (L.label.length) t = `${L.label.join(" ")}: ${t}`;
        // (a gloss in the margin, printed with its opening bracket only: closed here)
        if (L.gloss.length) t += ` ${L.gloss.join(" ").replace(/[\]}),.;:]*$/, "")}]`;
        if (!verses.length || l.stanza) verses.push(t);
        else verses[verses.length - 1] += "\n" + t;
      });
      all.push({ book: p.book, title: TITLES[V.first + pi] ?? title, verses, num: V.first + pi });
    });
  }
  await writeFile(path.join(RAW, "doubts.txt"), doubts.join("\n") + "\n");
  console.log(`${doubts.length} doubts listed in data/raw/${WORK}/doubts.txt`);
  for (const p of all) p.verses = p.verses.map(tidy);
  // readings settled on the page images
  applyRead("carmina-gadelica", await readFile(path.join(ROOT, "scripts", "data", "carmina-gadelica", "read.txt"), "utf8"), (ref) => {
    const [n, v] = ref.split(":").map(Number);
    const p = all.find((x) => x.num === n);
    if (!p || !p.verses[v - 1]) return undefined;
    return { t: p.verses[v - 1], set: (t) => (p.verses[v - 1] = t) };
  });
  const byBook = new Map<string, typeof all>();
  for (const p of all) byBook.set(p.book, [...(byBook.get(p.book) ?? []), p]);
  for (const [book, ps] of byBook) {
    for (const [i, p] of ps.entries()) {
      const vs: Verse[] = p.verses.map((t, k) => ({ v: String(k + 1), t }));
      await writeChapter(WORK, VERSION, book, i + 1, vs, undefined, titleCase(p.title));
    }
    console.log(`${book}: ${ps.length} poems (${ps[0].num}-${ps[ps.length - 1].num})`);
  }
}

/** The print's spacing before stops ("heaven ;", "Oh !") closed up; dashes set close. */
function tidy(t: string) {
  return t
    .split("\n")
    // ("0 God", "1 cannot": the OCR's figures for the letters O and I, standing alone)
    .map((l) => l.replace(/(^|\s)0(?=\s+[A-Za-z!])/g, "$1O").replace(/(^|\s)1(?=\s+[a-z])/g, "$1I"))
    .map((l) => l.replace(/ +([;:!?])/g, "$1").replace(/ ?— ?/g, "—").replace(/\s+/g, " ").trim())
    .map(singleQuotes)
    // (a gloss in the margin is printed with its opening bracket only)
    .map((l, i, all) => {
      if (l.split("[").length <= l.split("]").length) return l;
      // (a bracket over several lines closes on a later one: "[God be with us / On this Thy night, / Amen.]")
      const later = all.slice(i + 1).find((x) => x.includes("[") || x.includes("]"));
      return later && /^[^[]*\]/.test(later) ? l : `${l}]`;
    })
    .join("\n");
}
/**
 * A quotation mark the print sets apart from its word ("the ' rath ' of", "' Saw ye pass"): put with its word. It
 * opens when it starts the line or a closing mark follows on the line; else it closes.
 */
function singleQuotes(line: string) {
  const ws = line.split(" ");
  const out: string[] = [];
  for (let i = 0; i < ws.length; i++) {
    if (ws[i] !== "'" && ws[i] !== '"') {
      out.push(ws[i]);
      continue;
    }
    const rest = ws.slice(i + 1);
    const opens = i + 1 < ws.length && (out.length === 0 || rest.some((w, k) => (w === ws[i] && k > 0) || (w.length > 1 && w.endsWith(ws[i]))));
    if (opens) ws[i + 1] = ws[i] + ws[i + 1];
    else if (out.length) out[out.length - 1] += ws[i];
    else out.push(ws[i]);
  }
  return out.join(" ");
}
function titleCase(t: string) {
  return singleQuotes(t.replace(/\s*-\s*$/, ""))
    .toLowerCase()
    .split(" ")
    .map((w, i) => (i === 0 || !SMALL.has(w) ? w.replace(/^(['(]?)([a-z])/, (_, a: string, b: string) => a + b.toUpperCase()) : w))
    .join(" ");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
