/**
 * Tulsidas, Ramcharitmanas (16th century, Awadhi), in F. S. Growse's English prose: The Ramayana of Tulsi Das,
 * 6th edition, revised and corrected (Allahabad: Ram Narain Lal, 1914). Growse (1836-1893) published it in parts from 1876 and
 * revised it; public domain. docs/missing-texts-gap-list.md row 12.
 *
 *   npx tsx scripts/import-ramcharitmanas.ts              (every book set up in BOOKS)
 *   npx tsx scripts/import-ramcharitmanas.ts prep book1   (only write the page texts to be read against the images)
 *
 * Base: Windows' OCR (scripts/windows-ocr.ps1) of 300 dpi grey renders of archive.org's scan rmyanaoftuls00tulauoft
 * (data/raw/ramcharitmanas/<book>-winocr.txt). The footnotes are cut at the print's rule
 * (scripts/data/ramcharitmanas/<book>.cuts). Witnesses (archive.org's OCR): that scan, two other scans of the 6th
 * edition and one of the 5th (1891), which is set line for line the same. A word no dictionary knows takes their
 * reading when at least three agree; every other place where two agree against the base is listed
 * (data/raw/ramcharitmanas/<book>-doubts.txt). Every page is read against the page images; the readings are rows in
 * scripts/data/ramcharitmanas/<book>.read ("pdf page|as the page text has it|as printed", "\n" a line break),
 * applied to that page's text (the text "prep" writes). In it "¶ " starts a paragraph, "# " is one of the print's
 * centred heads (Chaupái 3, Dohá 4, Chhand 1, Sorathá 2); under a Chhand head "/ " starts a line of verse and a
 * line without it is that line turned over.
 *
 * Division: the book is the kanda. A chapter is one of Growse's numbered Chaupáis with everything that follows it up
 * to the next one (its closing Dohá, any Chhand or Sorathá): the chapter number is the Chaupái number, and the chapter
 * is titled by its Dohá number(s), the way the poem is usually cited. What stands before Chaupái 1 (the Sanskrit
 * invocation and Sorathá 1) opens chapter 1. A verse is the text under one head; the head itself is kept as the print
 * has it, apart from the words (ins).
 *
 * To add a later book (docs/ramcharitmanas-plan.md): scripts/ramcharitmanas/render.py, ocr.ps1 and footnote-rules.py
 * on its pages, add a BOOKS entry with its witnesses, run "prep", read the pages into <book>.read, run.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import path from "node:path";
import { ROOT, writeChapter, type Verse } from "./lib/world";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { hyphenRule } from "./lib/ocr-settle";

const WORK = "ramcharitmanas";
const VERSION = "growse-rcm";
const RAW = path.join(ROOT, "data", "raw", WORK);
const rawPath = (...p: string[]) => path.join(RAW, ...p);
const dataPath = (f: string) => path.join(ROOT, "scripts", "data", WORK, f);
const readData = (f: string) => (existsSync(dataPath(f)) ? readFileSync(dataPath(f), "utf8").replace(/\r/g, "") : "");

type Book = {
  id: string;
  /** PDF pages (from 0) of the scan. */
  from: number;
  to: number;
  /** The Chhands are printed as prose (Books VI and VII): no "/ " line marks. */
  prose?: boolean;
  /** Compounds broken at a line end which the print gives no other chance to judge: the hyphen is kept. */
  hyphens?: string[];
  /**
   * The print's own slips in numbering its heads (each checked on the page image), "pdf page head" → the number that
   * was due, or the printed one itself where the print simply jumps. The heads are kept as printed.
   */
  oddNumbers: Record<string, number>;
  /** Books whose Chaupáis are unnumbered and whose Chhands are printed as prose. */
  plainHeads?: boolean;
  /**
   * Other OCR readings of this book: data/raw/ramcharitmanas/scans/<id>.txt, each cut from the line `from` finds to
   * the line `to` finds (to the end of the file where it finds none). The OCR spells these heads in its own ways, so
   * check each witness's share of aligned words in the output.
   */
  witnesses: { id: string; from: RegExp; to: RegExp }[];
};

/** Book I in any of the scans: from its head to the head of Book II. */
const bookOne = (id: string) => ({ id, from: /^\s*BOOK\s+I\.?\s*$/m, to: /^\s*BOOK\s+(II|Il)\b|^\s*AYODHY\S{1,2}\s*$/im });
/** Books III to V: one pair of patterns for all their witnesses (the 5th ed. volume held has Book I's volume only). */
const later = (from: RegExp, to: RegExp) => ["rmyanaoftuls00tulauoft", "ramayanaoftulsid0000unse", "in.ernet.dli.2015.125813", "in.ernet.dli.2015.131627"].map((id) => ({ id, from, to }));
const BOOKS: Record<string, Book> = {
  book1: {
    id: "rcm1",
    from: 30,
    to: 255,
    oddNumbers: {
      "89 Dohá 98": 96,
      "104 Chaupái 121": 114,
      "107 Chaupái 188": 118,
      // no Sorathá 17
      "125 Sorathá 18": 18,
      // no Chhand 22 or 23
      "151 Chhand 24–27": 24,
      "161 Dohá 200": 220,
      "230 Chaupái 229": 329,
    },
    witnesses: ["rmyanaoftuls00tulauoft", "ramayanaoftulsid0000unse", "in.ernet.dli.2015.125813", "in.ernet.dli.2015.103982"].map(bookOne),
  },
  book2: {
    id: "rcm2",
    from: 257,
    to: 443,
    oddNumbers: {
      "284 Dohá 54": 44,
      // Chhand 4 twice, and Sorathá 4 after an unnumbered Sorathá
      "328 Chhand 4": 4,
      "328 Sorathá 4": 4,
      // Sorathá 7 twice, then 9
      "384 Sorathá 7": 8,
    },
    plainHeads: true, prose: true,
    witnesses: later(/^\s*(BOOK\s+(II|Il)\b|AYODHY\S{1,2}\s*$)/m, /^\s*(BOOK\s+(III|Ill)\b|THE\s+FOREST\.)/m),
  },
  book3: {
    id: "rcm3",
    from: 446,
    to: 485,
    oddNumbers: {},
    witnesses: later(/^\s*(BOOK\s+(III|Ill)\b|THE\s+FOREST\.)/m, /^\s*(I\s+)?(BOOK\s+IV\b|KISHKINDH)/m),
  },
  book4: {
    id: "rcm4",
    from: 488,
    to: 509,
    oddNumbers: {},
    witnesses: later(/^\s*(I\s+)?(BOOK\s+IV\b|KISHKINDH)/m, /^\s*(BOOK\s+V\b|THE\s+BEAUTIFUL)/m),
  },
  book5: {
    id: "rcm5",
    from: 512,
    to: 549,
    // Chhand 1–2 follows Chhand 1, and then comes Chhand 8
    oddNumbers: { "534 Chhand 1–2": 1, "549 Chhand 8": 8 },
    witnesses: later(/^\s*(BOOK\s+V\b|THE\s+BEAUTIFUL)/m, /^\s*(BOOK\s+VI\b|LANK)/m),
  },
  book6: {
    id: "rcm6",
    hyphens: ["hundred-fold", "dust-storm", "Sanat-kumára"],
    prose: true,
    from: 552,
    to: 643,
    oddNumbers: {
      // no Chhand 36
      "635 Chhand Tomar 37": 37,
    },
    // (the fourth scan spells the head "LANXA"; it breaks off early in Book VII)
    witnesses: later(/^\s*(BOOK\s+VI\b|LAN[KX])/m, /^\s*(BOOK\s+VII\b|THE\s+SEQUEL)/m),
  },
  book7: {
    id: "rcm7",
    hyphens: ["conch-shell", "maid-servants", "fire-flies"],
    prose: true,
    from: 646,
    to: 743,
    oddNumbers: {
      // Sorathá 5 stands where 2 was due (3, 4 and 5 follow); no Sorathá 6
      "692 Sorathá 5": 2,
      "708 Sorathá 7": 7,
      // the first Sloká so headed is 4; Chhand 12 comes after the unnumbered and Bhujanga metres have had their turns
      "720 Sloká 4": 4,
      "742 Chhand 12": 12,
    },
    witnesses: later(/^\s*(BOOK\s+VII\b|THE\s+SEQUEL)/m, /^\s*\[?\s*THE\s+END/m).filter((w) => w.id !== "in.ernet.dli.2015.131627"),
  },
};

function witnessText({ id, from, to }: Book["witnesses"][number]) {
  const t = readFileSync(rawPath("scans", `${id}.txt`), "utf8").replace(/\r/g, "");
  const at = t.search(from);
  if (at < 0) throw new Error(`${id}: the start of the book not found`);
  const rest = t.slice(at);
  // (past the book's own head and opening, which may match `to`)
  const end = rest.slice(2000).search(to);
  return end < 0 ? rest : rest.slice(0, end + 2000);
}

/** The OCR's habits, mended before the readings. */
function mend(t: string) {
  return (
    t
      // the print's only accents are acute; the OCR reads them as rings
      .replace(/[åä]/g, "á")
      .replace(/Å/g, "Á")
      .replace(/[‘’`]/g, "'")
      .replace(/[“”«»]/g, '"')
      .replace(/(?<![\d])0(?![\d])/g, "O")
      .replace(/(^|["'—] ?)l (?=[a-z])/g, "$1I ")
      // the print's thin spaces before stops and inside quotation marks
      .replace(/ +([,;:?!])/g, "$1")
      .replace(/(^|[\s([—])(['"]) (?=\S)/g, "$1$2")
      .replace(/(?<=[.,;:?!]) (['"])(?=\s|$)/g, "$1")
      // note figures
      .replace(/(?<=[A-Za-zá-ú][.,;:!?'"]*)[1-9](?=\s|$|[,;:.!?])/g, "")
      .replace(/ {2,}/g, " ")
      .trim()
  );
}

const HEAD_WORDS: [RegExp, string][] = [
  [/oh[áàaâd(]|^D[o0]/, "Dohá"],
  [/[o0](rath|arth)/i, "Sorathá"],
  [/hh?an[da]/i, "Chhand"],
  // (Books VI and VII)
  [/^S[l1I][o0ó]k/, "Sloká"],
  [/(au|at|ou|uu|ttp).{0,3}(p|rá)/i, "Chaupái"],
];

type Page = { page: number; t: string };

function basePages(name: string, B: Book): Page[] {
  const cuts = new Map(readData(`${name}.cuts`).split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split("\t").map(Number) as [number, number]));
  const raw = readFileSync(rawPath(`${name}-winocr.txt`), "utf8").replace(/\r/g, "").replace(/^\ufeff/, "");
  const pages: Page[] = [];
  // under a Chhand head (which may run over a page)
  let chhand = false;
  for (const block of raw.split(/^### pdf page /m).slice(1)) {
    const [first, ...rows] = block.split("\n");
    const page = +first;
    if (page < B.from || page > B.to) continue;
    const cut = cuts.get(page);
    if (cut === undefined) throw new Error(`no cut for pdf ${page}`);
    const lines = rows
      .filter((r) => r.includes("\t"))
      .map((r) => {
        const [boxes, t] = r.split("\t");
        const bs = boxes.split(" ").map((b) => b.split(",").map(Number));
        const mids = bs.map((b) => b[1] + b[3] / 2).sort((a, b) => a - b);
        return { x: bs[0][0], y: mids[mids.length >> 1], t: t.trim() };
      })
      .filter((l) => l.y < cut - 8)
      // the printer's signature marks at the foot ("R—19")
      .filter((l) => !(l.y > 1850 && /^\W{0,2}[A-Z1l]{1,2}\s*[—–-]+\s*\d{1,3}\W*$/.test(l.t)))
      .sort((a, b) => a.y - b.y);
    const rowsOf: (typeof lines)[] = [];
    for (const l of lines) {
      const last = rowsOf.at(-1);
      if (last && l.y - last.at(-1)!.y < 30) last.push(l);
      else rowsOf.push([l]);
    }
    const whole = rowsOf.map((r) => {
      r.sort((a, b) => a.x - b.x);
      return { x: r[0].x, y: r[0].y, t: r.map((l) => l.t).join(" ") };
    });
    // the running head: the first row of every page after the title page
    if (page > B.from && whole[0] && whole[0].y < 270 && whole[0].t.length < 32 && !/^\W*(Do|So|Chh?au|Chha)/.test(whole[0].t)) whole.shift();
    const isHead = (l: (typeof whole)[number], i: number) => l.x - Math.min(...whole.slice(Math.max(0, i - 6), i + 7).map((w) => w.x)) > 180 && l.t.length < 30;
    // the left edge of a stretch of verse: its turned-over lines hang further in
    const edge = (i: number) => {
      let a = i;
      let b = i;
      while (a > 0 && !isHead(whole[a - 1], a - 1)) a--;
      while (b + 1 < whole.length && !isHead(whole[b + 1], b + 1)) b++;
      return Math.min(...whole.slice(a, b + 1).map((w) => w.x));
    };
    const out = whole.map((l, i) => {
      const near = whole.slice(Math.max(0, i - 6), i + 7).map((w) => w.x);
      const indent = l.x - Math.min(...near);
      const t = B.plainHeads ? mend(l.t).replace(/\|/g, "I") : mend(l.t);
      if (indent > 180 && t.length < 30) {
        const m = /^([^\d]*?)[\s.'"]*(\d{1,3}(?:\s*[-—–]+\s*\d{1,3})?)(?!\d).{0,7}$/.exec(t);
        const kind = m && HEAD_WORDS.find(([re]) => re.test(m[1]))?.[1];
        if (m && kind) {
          chhand = kind === "Chhand" && !B.plainHeads;
          return `# ${kind} ${m[2].replace(/\s*[-—–]+\s*/, "–")}`;
        }
        if (B.plainHeads && /^Ch.{3,7}[.,;]$/.test(t)) return "# Chaupái";
        // (a short turned-over line of verse)
        if (chhand && !/\d/.test(t)) return t;
        return `# ? ${t}`;
      }
      if (chhand && !B.prose) return `${l.x - edge(i) > 30 ? "" : "/ "}${t}`;
      return `${indent > 35 ? "¶ " : ""}${t}`;
    });
    pages.push({ page, t: out.join("\n") });
  }
  if (pages.length !== B.to - B.from + 1) throw new Error(`pages ${B.from}-${B.to}: ${pages.length} found`);
  return pages;
}

const bare = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "");

/** As scripts/import-gap-16.ts: the vote settles only non-words, with a guard; everything else is listed. */
async function doubts(name: string, B: Book, pages: Page[]) {
  const wits = B.witnesses.map(witnessText).map((t) => bare(t.replace(/([A-Za-z]) ?-\s*\n\s*(?=[a-z])/g, "$1")).split(/\s+/).filter((w) => keyOf(w)));
  const mine: { w: string; page: number }[] = [];
  for (const p of pages) for (const w of p.t.replace(/([A-Za-z])-\n(?=[a-z])/g, "$1").replace(/(^|\n)(¶ |\/ |# .*)/g, "$1").split(/\s+/)) if (keyOf(bare(w))) mine.push({ w, page: p.page });
  const loose = (w: string) => bare(w).replace(/[‘’]/g, "'").replace(/[“”«»]/g, '"').replace(/[^A-Za-z.,;:?!'"()[\]—-]/g, "");
  const found = new Map<number, string[]>();
  const vocab = await englishVocab();
  const voted: { page: number; from: string; to: string }[] = [];
  const maps = wits.map((w) => alignTokens(mine.map((x) => keyOf(bare(x.w))), w.map(keyOf)));
  console.log(`${name}: witnesses aligned on ${maps.map((m) => `${Math.round((100 * m.filter((j) => j >= 0).length) / mine.length)}%`).join(", ")} of ${mine.length} words`);
  for (let i = 0; i < mine.length; i++) {
    const got = maps.map((m, k) => (m[i] >= 0 ? loose(wits[k][m[i]]) : "")).filter(Boolean);
    const other = got.filter((g) => keyOf(g) !== keyOf(bare(mine[i].w)));
    const tally = new Map<string, number>();
    for (const g of other) tally.set(keyOf(g), (tally.get(keyOf(g)) ?? 0) + 1);
    const best = [...tally].sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] >= 2 && !got.some((g) => keyOf(g) === keyOf(bare(mine[i].w)))) {
      const to = other.find((g) => keyOf(g) === best[0])!;
      const core = (w: string) => w.replace(/^[^A-Za-z\u00c0-\u00ff]+|[^A-Za-z\u00c0-\u00ff]+$/g, "");
      const from = core(mine[i].w);
      const more = from.length > core(to).length && from.toLowerCase().includes(core(to).toLowerCase());
      const settles = from && bare(from) === from && !vocab.has(keyOf(from)) && /^[A-Za-z]+$/.test(core(to)) && vocab.has(keyOf(core(to)));
      if (!more && best[1] >= 3 && settles) {
        voted.push({ page: mine[i].page, from, to: core(to) });
        continue;
      }
      const list = found.get(mine[i].page) ?? [];
      list.push(`${mine[i - 1]?.w ?? ""} [${mine[i].w} ~ ${to}]`);
      found.set(mine[i].page, list);
    }
  }
  for (const v of voted) {
    const p = pages.find((x) => x.page === v.page)!;
    p.t = p.t.replace(new RegExp(`(?<![A-Za-z\\u00c0-\\u00ff])${v.from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z\\u00c0-\\u00ff])`), v.to);
  }
  // words two witnesses have between two neighbouring base words: a lost word or line
  const lost = new Map<string, number>();
  maps.forEach((m, k) => {
    for (let i = 0; i + 1 < mine.length; i++) {
      const n = m[i + 1] - m[i] - 1;
      if (m[i] >= 0 && n >= 1 && n <= 40 && mine[i].page === mine[i + 1].page) {
        const key = `p${mine[i].page}: ${mine[i].w} [+] ${mine[i + 1].w}`;
        if (/[A-Za-z]{2}/.test(wits[k].slice(m[i] + 1, m[i + 1]).join(" "))) lost.set(key, (lost.get(key) ?? 0) + 1);
      }
    }
  });
  writeFileSync(rawPath(`${name}-gaps.txt`), [...lost].filter(([, n]) => n >= 2).map(([k]) => k).join("\n") + "\n");
  writeFileSync(rawPath(`${name}-voted.txt`), voted.map((v) => `p${v.page}: ${v.from} -> ${v.to}`).join("\n") + "\n");
  writeFileSync(rawPath(`${name}-doubts.txt`), [...found].map(([p, l]) => `p${p}: ${l.join(" | ")}`).join("\n") + "\n");
  console.log(`${name}: ${voted.length} words settled by the vote, ${[...found.values()].reduce((n, l) => n + l.length, 0)} places listed`);
  return found;
}

/** "pdf page|old|new": old must stand exactly once in that page's text; every row must apply. */
function applyRows(name: string, table: string, pages: Page[]) {
  const byPage = new Map(pages.map((p) => [String(p.page), p]));
  let n = 0;
  const failed: string[] = [];
  for (const row of table.split("\n")) {
    if (!row.trim() || row.startsWith("//")) continue;
    const [place, bad, good] = row.split("|").map((x) => x.replace(/\\n/g, "\n"));
    const p = byPage.get(place);
    if (good === undefined || !p || !bad) {
      failed.push(`bad row or no such page: ${row}`);
      continue;
    }
    const at = p.t.indexOf(bad);
    if (at < 0 || p.t.indexOf(bad, at + 1) >= 0) {
      failed.push(`${place}: ${JSON.stringify(bad)} ${at < 0 ? "not found" : "found twice"}`);
      continue;
    }
    p.t = p.t.slice(0, at) + good + p.t.slice(at + bad.length);
    n++;
  }
  if (failed.length) throw new Error(`${name}: ${failed.length} rows did not apply:\n${failed.join("\n")}`);
  console.log(`${name}: ${n} readings from the page images`);
}

/** A head of the print, its paragraphs, and the print's centred notes within it (before paragraph k). */
type Block = { page: number; head: string; paras: string[]; notes: { k: number; t: string }[] };

function blocks(name: string, pages: Page[], join: (a: string, b: string) => string, prose = false): Block[] {
  const out: Block[] = [];
  // after a centred note the text starts a new paragraph
  let fresh = false;
  for (const p of pages)
    for (const line of p.t.split("\n")) {
      if (!line.trim()) continue;
      if (line.startsWith("# ")) {
        const head = line.slice(2);
        // "# @ …": a centred note of the print ("An interpolation."), kept apart from the words
        if (head.startsWith("@ ")) {
          const b = out.at(-1);
          if (!b) throw new Error(`${name} p${p.page}: a note before the first head`);
          b.notes.push({ k: b.paras.length, t: head.slice(2) });
          fresh = true;
          continue;
        }
        fresh = false;
        if (!/^(Sanskrit Invocation|(Chaupái|Dohá|Chhand|Sorathá|Sloká|Totaká|Chhand Tomar|Chhand Tomara|Chhand Bhujanga-prayát)( \d{1,3}(–\d{1,3})?)?)$/.test(head)) throw new Error(`${name} p${p.page}: unread head "${head}"`);
        out.push({ page: p.page, head, paras: [], notes: [] });
        continue;
      }
      const b = out.at(-1);
      if (!b) throw new Error(`${name} p${p.page}: text before the first head: ${line}`);
      // (where the Chhands are prose, they keep their paragraphs like any other text)
      const verse = b.head.startsWith("Chhand") && !prose;
      const para = verse ? line.startsWith("/ ") : line.startsWith("¶ ");
      const text = line.replace(/^(¶ |\/ )/, "");
      const at = b.paras.length - 1;
      if (at < 0 || fresh || (para && !verse)) {
        fresh = false;
        b.paras.push(text);
        continue;
      }
      const m = /([A-Za-zá-ú]+)-$/.exec(b.paras[at]);
      const n = /^([a-zá-ú]+)/.exec(text);
      if (m && n) b.paras[at] = b.paras[at].slice(0, -m[0].length) + join(m[1], n[1]) + text.slice(n[1].length);
      else b.paras[at] += verse && para ? `\n${text}` : /[—-]$/.test(b.paras[at]) || text.startsWith("—") ? text : ` ${text}`;
    }
  return out;
}

/** The print's numbering of each kind of head must run on by one, but for its listed slips. */
function checkNumbers(name: string, B: Book, bs: Block[]) {
  const last: Record<string, number> = {};
  const bad: string[] = [];
  const used = new Set<string>();
  for (const b of bs) {
    // a head the print leaves unnumbered counts as the one that was due
    if (/^(Chaupái|Dohá|Chhand|Sorathá|Sloká|Totaká|Chhand Tomar|Chhand Tomara|Chhand Bhujanga-prayát)$/.test(b.head)) {
      const kind = b.head.startsWith("Chhand") ? "Chhand" : b.head;
      last[kind] = (last[kind] ?? 0) + 1;
      continue;
    }
    // (Books VI and VII: a Chhand in another metre, "Chhand Tomar 37", takes its turn among the Chhands)
    const m = /^(\S+) (\d+)(?:–(\d+))?$/.exec(b.head.replace(/^Chhand (Tomara?|Bhujanga-prayát)/, "Chhand"));
    if (!m) continue;
    const key = `${b.page} ${b.head}`;
    const due = (last[m[1]] ?? 0) + 1;
    let first = +m[2];
    if (key in B.oddNumbers) {
      used.add(key);
      first = B.oddNumbers[key];
      // a head listed with its own printed number is a jump the print makes
      if (first !== +m[2] && first !== due) bad.push(`${key}: ${due} was due, listed as ${first}`);
    } else if (first !== due) bad.push(`${key}: after ${m[1]} ${last[m[1]] ?? 0}`);
    // ("Dohá 355–56", "Dohá 163–4": the print shortens a range's end)
    let end = first;
    if (m[3]) end = m[3].length < m[2].length ? +(m[2].slice(0, m[2].length - m[3].length) + m[3]) : +m[3];
    last[m[1]] = end;
  }
  for (const k of Object.keys(B.oddNumbers)) if (!used.has(k)) bad.push(`${k}: listed as a slip, but no such head`);
  if (bad.length) throw new Error(`${name}: numbering:\n${bad.join("\n")}`);
}

/** Words the print sets with a grave accent (each seen on the page image). */
const PRINTED_GRAVES = /Bràhmans|Ràma|Umà|Nàrad|Jámbavàn|Trijatà|Hanumàn|Sùrpa|Raghurài|Kàla|Jàmbaván|Lokpàls|Raghunàth|Kausalyà/g;

/** The figures the print has in the text of the poem (checked on the page images). */
const FIGURES = /(?<![\d,])(84|87,000|320|4,00,000|1,00,000|25,000|10,000|1631|9th|14(?= years))(?!\d|,\d)/g;

function check(where: string, t: string) {
  const fail = (what: string) => `${where}: ${what}: ${JSON.stringify(t.slice(0, 200))}`;
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) return fail("control or stray character");
  if (/[“”‘’«»]/.test(t)) return fail("curly or angle quotes");
  if (/\[\d+\]|_|=|\{|\}|<|>|&[a-z]+;|\^|¶|#|\\|•|■|[¢@®°|~$%*†‡/]|[åäàâ]/.test(t.replace(PRINTED_GRAVES, ""))) return fail("markup or an OCR mark");
  if ((t.match(/\(/g) ?? []).length !== (t.match(/\)/g) ?? []).length) return fail("unbalanced round brackets");
  if (/\[|\]/.test(t) && (t.match(/\[/g) ?? []).length !== (t.match(/\]/g) ?? []).length) return fail("unbalanced square brackets");
  if (/\d/.test(t.replace(FIGURES, ""))) return fail("a figure");
  if (/ {2}|^\s|\s$| [,;:.!?](?!\.)|\n\n\n| \n|\n /.test(t.replace(/(?: \.){2,}/g, ""))) return fail("spacing");
  if (/(^|\s)["'](?=\s|$)/.test(t)) return fail("a quotation mark standing alone");
  if (/[a-zá-ú][A-ZÁ]|[a-z][.,;:?!][A-Za-z]|[,;:][.,;:]|\.,|(?<!\.)\.\.(?!\.)/.test(t.replace(/(i\. ?e|viz)\.,/g, ""))) return fail("stray mark or capital inside a word");
  if (/(^|\s)(l|1|0)(\s|$)/.test(t)) return fail("a lone l");
  return "";
}

/**
 * Quotation marks, along the whole book: speeches run over paragraphs and heads, and the narrators' speeches hold
 * others inside them in the same kind of mark. A paragraph that opens again with the mark of a speech already open is
 * the continuation; every other mark must pair. Returns the marks that do not: "closes nothing", or "never closed".
 */
function quoteFaults(paras: { at: string; t: string }[]) {
  const bad: string[] = [];
  const open: { c: string; where: string }[] = [];
  for (const { at, t } of paras) {
    // an apostrophe inside a word is not a quotation mark; nor is the one before "'midst" and the like
    const q = t.replace(/(?<=\p{L})'(?=\p{L})/gu, "").replace(/'(?=(midst|mid|mongst|gainst|tis|twas|neath)\b)/gi, "");
    for (const m of q.matchAll(/["']/g)) {
      const i = m.index!;
      const c = m[0];
      const before = q[i - 1] ?? " ";
      const after = q[i + 1] ?? " ";
      const where = `${at} …${q.slice(Math.max(0, i - 50), i + 30)}…`;
      const opens = /[\s([—\-"']/.test(before) && /[^\s,;:.!?)\]]/.test(after) && !(/["']/.test(before) && open.at(-1)?.c === c && !/\p{L}/u.test(after));
      if (opens) {
        if (!q.slice(0, i).trim() && open.some((o) => o.c === c)) {
          // passed over as a speech carried on: shown with what stands open, to be checked against the image
          console.log(`quote passed over at ${where}${open.map((o) => `\n    open: ${o.c} from ${o.where}`).join("")}`);
          continue;
        }
        open.push({ c, where });
        continue;
      }
      const k = open.map((o) => o.c).lastIndexOf(c);
      if (k >= 0) open.splice(k, 1);
      // (a plural possessive)
      else if (!(c === "'" && /s/i.test(before) && /\s/.test(after))) bad.push(`${c} closes nothing at ${where}`);
    }
  }
  for (const o of open) bad.push(`${o.c} never closed from ${o.where}`);
  return bad;
}

/** Clear one book only, so the books already in stay as they are. */
const resetBook = (book: string) => rm(path.join(ROOT, "data", "texts", WORK, VERSION, book), { recursive: true, force: true });

async function run(name: string, prep: boolean) {
  const B = BOOKS[name];
  const pages = basePages(name, B);
  const found = await doubts(name, B, pages);
  mkdirSync(rawPath("pages"), { recursive: true });
  for (const p of pages) writeFileSync(rawPath("pages", `p${String(p.page).padStart(3, "0")}.txt`), p.t + "\n");
  writeFileSync(rawPath(`${name}-base.txt`), pages.map((p) => `### ${p.page}\n${p.t}${found.has(p.page) ? `\n// doubts: ${found.get(p.page)!.join(" | ")}` : ""}`).join("\n") + "\n");
  if (prep) return;

  applyRows(name, readData(`${name}.read`), pages);
  writeFileSync(rawPath(`${name}-read.txt`), pages.map((p) => `### ${p.page}\n${p.t}`).join("\n") + "\n");
  const all = pages.map((p) => p.t).join("\n");
  const joinWord = hyphenRule(all, B.witnesses.map(witnessText), await englishVocab());
  // a line-end hyphen is a real one before "like", or where the print more often has the hyphen in mid line
  const midLine = (w: string) => (all.match(new RegExp(`(?<![\\p{L}-])${w}(?![\\p{L}-])`, "gu")) ?? []).length;
  const join: typeof joinWord = (a, b) => (B.hyphens?.includes(`${a}-${b}`) || (b === "like" && a.length > 2) || midLine(`${a}-${b}`) > midLine(a + b) ? `${a}-${b}` : joinWord(a, b));
  const bs = blocks(name, pages, join, B.prose);
  checkNumbers(name, B, bs);

  type Chapter = { title: string; verses: Verse[] };
  const chapters: Chapter[] = [];
  let pending: Block[] = [];
  for (const b of bs) {
    const m = /^Chaupái( \d+)?$/.exec(b.head);
    if (m) chapters.push({ title: "", verses: [] });
    if (!chapters.length) {
      pending.push(b);
      continue;
    }
    const c = chapters.at(-1)!;
    for (const x of [...pending, b]) {
      if (!x.paras.length) throw new Error(`${name}: nothing under ${x.head}`);
      const ins = [{ at: 0, t: x.head === "Sanskrit Invocation" ? "Sanskrit Invocation." : `${x.head}.` }];
      for (const n of x.notes) ins.push({ at: n.k ? x.paras.slice(0, n.k).join("\n\n").split("\n").length + (n.k < x.paras.length ? 1 : 0) : 0, t: n.t });
      c.verses.push({ v: String(c.verses.length + 1), t: x.paras.join("\n\n"), ins });
    }
    pending = [];
  }
  for (const [i, c] of chapters.entries()) {
    const d = c.verses.flatMap((v) => /^Dohá (.*)\.$/.exec(v.ins![0].t)?.[1] ?? []);
    c.title = d.length ? `Dohá ${d.join(", ")}` : `Chaupái ${i + 1}`;
  }

  const faults: string[] = [];
  for (const [i, c] of chapters.entries())
    for (const v of c.verses) {
      const f = check(`${B.id} ${i + 1}:${v.v} (${v.ins![0].t})`, v.t);
      if (f) faults.push(f);
    }
  const quotes = quoteFaults(chapters.flatMap((c, i) => c.verses.flatMap((v) => v.t.split("\n").map((t) => ({ at: `${i + 1}:${v.v}`, t })))));
  const allowed = readData(`${name}.quotes`).split("\n").filter((l) => l && !l.startsWith("#"));
  for (const q of quotes) if (!allowed.some((a) => q.startsWith(a.split("\t")[0]))) faults.push(`quotes ${q}`);
  // the allow-list must itself be true
  for (const a of allowed) if (!quotes.some((q) => q.startsWith(a.split("\t")[0]))) faults.push(`${name}.quotes: listed, but it balances: ${a}`);
  writeFileSync(rawPath(`${name}-faults.txt`), faults.join("\n") + "\n");
  writeFileSync(rawPath(`${name}-text.tsv`), chapters.flatMap((c, i) => c.verses.map((v) => `${i + 1}:${v.v}\t${v.ins![0].t}\t${v.t.replace(/\n\n/g, " ¶ ").replace(/\n/g, " / ")}`)).join("\n") + "\n");
  if (faults.length) throw new Error(`${name}: ${faults.length} faults (data/raw/${WORK}/${name}-faults.txt)\n${faults.slice(0, 40).join("\n")}`);

  await resetBook(B.id);
  for (const [i, c] of chapters.entries()) await writeChapter(WORK, VERSION, B.id, i + 1, c.verses, undefined, c.title);
  const words = chapters.reduce((n, c) => n + c.verses.reduce((m, v) => m + v.t.split(/\s+/).length, 0), 0);
  console.log(`${B.id}: ${chapters.length} chapters, ${chapters.reduce((n, c) => n + c.verses.length, 0)} verses, ${words} words`);
}

async function main() {
  const args = process.argv.slice(2);
  const prep = args[0] === "prep";
  const want = args.slice(prep ? 1 : 0);
  for (const w of want) if (!BOOKS[w]) throw new Error(`unknown book ${w}`);
  for (const name of want.length ? want : Object.keys(BOOKS)) await run(name, prep);
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
