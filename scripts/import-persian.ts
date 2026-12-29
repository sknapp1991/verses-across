/**
 * The classical Persian originals beside (or next to) the Sufi poets and Khayyam, from the proofread scan pages of
 * Persian Wikisource (fa.wikisource.org). The poems are medieval and public domain; the wiki's transcription is
 * offered under CC BY-SA 4.0. Footnotes (the editors' variant readings) are left out.
 *
 *   masnavi   version "nicholson-fa"   Rumi, Mathnawi Book I, R. A. Nicholson's text
 *   gulistan  version "forughi-gulistan"  Sa'di, Gulistan, M. A. Forughi's edition
 *   bustan-fa, divan-hafez, khayyam-fa: works of their own (Sa'di's Bustan; the ghazals of Hafiz in the
 *   Qazvini–Ghani edition; Khayyam's quatrains in the Forughi–Ghani edition), since the English here is a
 *   selection or a free rendering that does not line up.
 *
 *   npx tsx scripts/import-persian.ts            downloads once into data/raw/persian, writes data/texts
 *   npx tsx scripts/import-persian.ts --dump     also writes data/raw/persian/<name>.chapters.json for checking
 */
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

const API = "https://fa.wikisource.org/w/api.php?format=json&formatversion=2&action=query&prop=revisions&rvprop=content&rvslots=main";
const RAW = path.join(ROOT, "data", "raw", "persian");
const fa = (n: number) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
export const latin = (s: string) => s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type Page = { n: number; t: string };

/** The wikitext of scan pages `from`–`to` of one index, fifty to a request, cached. */
async function scanPages(slug: string, index: string, from: number, to: number): Promise<Page[]> {
  const file = path.join(RAW, `pages-${slug}.json`);
  if (!(await access(file).then(() => true, () => false))) {
    const out: Record<string, { t: string }> = {};
    for (let a = from; a <= to; a += 50) {
      const titles = Array.from({ length: Math.min(50, to - a + 1) }, (_, i) => `برگه:${index}/${fa(a + i)}`).join("|");
      const res = await fetch(`${API}&titles=${encodeURIComponent(titles)}`, { headers: { "user-agent": "VersesAcross-import/1.0 (https://versesacross.com)" } });
      if (!res.ok) throw new Error(`${slug} ${a}: ${res.status}`);
      const j = (await res.json()) as { continue?: unknown; query: { pages: { title: string; missing?: boolean; revisions?: { slots: { main: { content: string } } }[] }[] } };
      if (j.continue) throw new Error(`${slug} ${a}: cut short`);
      for (const p of j.query.pages) if (!p.missing) out[latin(p.title.split("/").pop()!)] = { t: p.revisions![0].slots.main.content };
      await sleep(3000);
    }
    await mkdir(RAW, { recursive: true });
    await writeFile(file, JSON.stringify(out));
  }
  const j = JSON.parse(await readFile(file, "utf8")) as Record<string, { t: string }>;
  return Object.keys(j)
    .map(Number)
    .filter((n) => n >= from && n <= to)
    .sort((a, b) => a - b)
    .map((n) => ({ n, t: j[n].t }));
}

/** `no` = the number the page gives it: a ghazal (ش=) on a couplet, a story on an anchored heading. */
export type Token = { kind: "beyt" | "half" | "prose" | "head" | "rule"; t: string; no?: number; printed?: number; page: number };

/** Split a template's body at its top-level pipes (not inside {{ }} or [[ ]]). */
function parts(body: string) {
  const out: string[] = [""];
  let depth = 0;
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2);
    if (two === "{{" || two === "[[") depth++;
    else if (two === "}}" || two === "]]") depth--;
    else if (body[i] === "|" && depth === 0) {
      out.push("");
      continue;
    } else {
      out[out.length - 1] += body[i];
      continue;
    }
    out[out.length - 1] += two;
    i++;
  }
  return out;
}

/** The end (exclusive) of the template that opens at `at`. */
function close(s: string, at: number) {
  let depth = 0;
  for (let i = at; i < s.length; i++) {
    const two = s.slice(i, i + 2);
    if (two === "{{") (depth++, i++);
    else if (two === "}}") {
      depth--;
      i++;
      if (!depth) return i + 1;
    }
  }
  throw new Error("unclosed template: " + s.slice(at, at + 80));
}

const WRAP = /^(بزرگتر[۰-۹0-9]*|کوچکتر[۰-۹0-9]*|نستعلیق|براکت|اندازه قلم|سخ|کذا|چپ‌چین|ک۱)$/;

/** A template's own words (formatting wrappers kept as their content; page furniture dropped). */
function inline(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; ) {
    if (s.startsWith("{{", i)) {
      const end = close(s, i);
      const [name, ...args] = parts(s.slice(i + 2, end - 2));
      const k = name.trim();
      if (k === "لنگر+") out += inline(args[1] ?? "");
      else if (k === "لنگر") out += "";
      else if (k === "براکت") out += `[${inline(args[0] ?? "")}]`;
      else if (WRAP.test(k)) out += inline(args.at(-1) ?? "");
      else if (k === "=") out += "=";
      else if (k === "غلط") out += inline(args[0] ?? "");
      else if (k === "فاصله") out += " ";
      else throw new Error("unknown inline template: " + k);
      i = end;
    } else out += s[i++];
  }
  return out;
}

export const tidy = (s: string) =>
  s
    .replace(/'{2,}/g, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/<\/?(span|big|small|center|div|sup|sub|br|b|i|p|poem|u)\b[^>]*>/gi, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/[‎‏﻿]/g, "")
    .replace(/[ \t\r\n ]+/g, " ")
    .trim();

/** The pages' wikitext → couplets, half-lines, prose and headings, in print order. */
export function tokens(pages: Page[]): Token[] {
  const out: Token[] = [];
  let text = "";
  const starts: [number, number][] = [];
  for (const p of pages) {
    const body = p.t
      .replace(/<noinclude>[\s\S]*?<\/noinclude>/g, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<ref[^>]*\/>/g, "")
      .replace(/<ref(?:\s[^>]*)?>[\s\S]*?<\/ref>/g, "")
      .replace(/<section[^>]*\/>/g, "")
      .trim();
    starts.push([text.length, p.n]);
    text += body + "\n";
  }
  const pageAt = (i: number) => starts.filter(([a]) => a <= i).at(-1)![1];
  let prose = "";
  let proseAt = 0;
  const flush = () => {
    for (const para of prose.split(/\n[ \t]*\n/)) {
      const t = tidy(para);
      if (t && !/^[|}{\s]*$/.test(t)) out.push({ kind: "prose", t, page: pageAt(proseAt) });
    }
    prose = "";
  };
  for (let i = 0; i < text.length; ) {
    if (!text.startsWith("{{", i)) {
      if (!prose.trim()) proseAt = i;
      prose += text[i++];
      continue;
    }
    const end = close(text, i);
    const [name, ...args] = parts(text.slice(i + 2, end - 2));
    const k = name.trim();
    const page = pageAt(i);
    // A bare number as an argument is the margin number typed without its "ش=": it is not part of the line.
    const margin = args.find((a) => /^\s*[۰-۹]+\s*$/.test(a) && (k === "ب" || k === "ب۱"));
    const pos = args.filter((a) => a !== margin && !/^\s*(ش|شچ)\s*=/.test(a));
    // Hafiz marks a ghazal's opening with ش=; the Masnavi prints every fifth couplet's number as ش= or شچ=.
    const num = args.find((a) => /^\s*ش\s*=/.test(a));
    const tenth = args.find((a) => /^\s*شچ\s*=/.test(a));
    const no = num ? Number(latin(num.split("=")[1]).trim()) || undefined : undefined;
    const printed = Number(latin((num ?? tenth)?.split("=")[1] ?? margin ?? "").trim()) || undefined;
    if (k === "ب" || k === "ب۱") {
      flush();
      const half = pos.map((a) => tidy(inline(a))).filter(Boolean);
      if (half.length !== 2) out.push({ kind: "half", t: half.join(" "), page, ...(no ? { no } : {}), ...(printed ? { printed } : {}) });
      else out.push({ kind: "beyt", t: half.join("\n"), page, ...(no ? { no } : {}), ...(printed ? { printed } : {}) });
    } else if (k === "م") {
      flush();
      for (const a of pos) if (tidy(inline(a))) out.push({ kind: "half", t: tidy(inline(a)), page });
    } else if (k === "و" || k === "ود") {
      flush();
      const raw = pos.join(" ");
      const anchor = /\{\{لنگر\+?\|[^|}]*?([۰-۹0-9]+)\s*[|}]/.exec(raw);
      const t = tidy(inline(raw));
      if (t) out.push({ kind: "head", t, page, ...(anchor ? { no: Number(latin(anchor[1])) } : {}) });
    } else if (k === "شعر" || k === "پایان شعر") {
      // A poem block the page itself opens or closes (one carried over a page break sits in <noinclude>).
      flush();
      out.push({ kind: "rule", t: "", page });
    } else if (/^(پایان|خطکش|خطکش-پانویس-کوچک|پانویس-کوچک|سصم|فمخ|TOCstyle|ts|nopt|ته)$/.test(k)) {
      flush();
    } else if (k === "***") {
      flush();
      out.push({ kind: "rule", t: "***", page });
    } else prose += inline(text.slice(i, end));
    i = end;
  }
  flush();
  // Two half-lines one under the other are one couplet (printed centred, as at the end of a ghazal).
  const merged: Token[] = [];
  for (const x of out) {
    const last = merged.at(-1);
    if (x.kind === "half" && last?.kind === "half" && !last.t.includes("\n")) merged[merged.length - 1] = { ...last, kind: "beyt", t: `${last.t}\n${x.t}` };
    else merged.push(x);
  }
  return merged;
}

export type Chap = { title?: string; verses: Verse[] };

const poetry = (x: Token) => x.kind === "beyt" || x.kind === "half";
const numberedUp = (ts: string[]): Verse[] => ts.map((t, i) => ({ v: String(i + 1), t }));
const BAB = /^باب (اول|دوم|سوم|چهارم|پنجم|ششم|هفتم|هشتم|نهم|دهم)$/;

/** Hafiz: every ghazal is its own poem block (and most open with their number); where the edition's page gives a number it must agree. */
export function ghazals(tk: Token[]): Chap[] {
  const out: Chap[] = [];
  let open = true;
  let misnumbered = 0;
  for (const x of tk) {
    if (x.kind === "rule") open = true;
    else if (x.kind === "head") {
      if (x.t.startsWith("ایضاً") && out.length === 495) break;
    } else {
      if (!poetry(x)) throw new Error(`hafiz p${x.page}: prose in the divan: ${x.t.slice(0, 40)}`);
      if (open || x.no) out.push({ verses: [] });
      open = false;
      const c = out.at(-1)!;
      if (x.no && x.no !== out.length) {
        misnumbered++;
        console.warn(`hafiz: ghazal ${out.length} is marked ${x.no} (p${x.page}): ${x.t.slice(0, 40)}`);
      }
      c.verses.push({ v: String(c.verses.length + 1), t: x.t });
    }
  }
  // Slips on the wiki (ghazal 252 is marked 253, and one more): the order of the edition is what counts.
  if (out.length !== 495 || misnumbered > 2) throw new Error(`hafiz: ${out.length} ghazals, ${misnumbered} numbers disagree`);
  return out;
}

export function quatrains(tk: Token[]): Chap[] {
  const out: string[] = [];
  for (const x of tk) {
    if (x.kind === "head") {
      const n = Number(latin(x.t));
      if (n !== out.length + 1) throw new Error(`khayyam: quatrain ${x.t} after ${out.length}`);
      out.push("");
    } else if (x.kind === "beyt" && out.length) out[out.length - 1] += (out.at(-1) ? "\n" : "") + x.t;
  }
  if (out.length !== 178 || out.some((q) => q.split("\n").length !== 4)) throw new Error(`khayyam: ${out.length} quatrains, ${out.filter((q) => q.split("\n").length !== 4).length} odd`);
  return [{ verses: numberedUp(out) }];
}

/** Bustan: the opening (dibacha) and Sa'di's ten chapters; a verse is a couplet. */
export function bustan(tk: Token[]): Chap[] {
  const out: { title: string; verses: string[] }[] = [{ title: "دیباچه", verses: [] }];
  for (let i = 0; i < tk.length; i++) {
    const x = tk[i];
    if (x.kind === "head" && BAB.test(x.t)) {
      out.push({ title: `${x.t}: ${tk[i + 1].t}`, verses: [] });
      i++;
    } else if (poetry(x)) out.at(-1)!.verses.push(x.t);
    else if (x.kind === "prose") throw new Error(`bustan p${x.page}: prose: ${x.t.slice(0, 60)}`);
  }
  if (out.length !== 11) throw new Error("bustan: " + out.length);
  return out.map((c) => ({ title: c.title, verses: numberedUp(c.verses) }));
}

/**
 * Nicholson's number for each couplet, from the numbers printed beside every fifth one (`marks`: couplet position from
 * 1 → printed number). A couplet gets a number only where the print makes it certain: between two marks that are as far
 * apart as the couplets are. Where they disagree, and after the last mark, there is none.
 */
export function nicholsonNumbers(count: number, marks: [number, number][]): (number | undefined)[] {
  const out: (number | undefined)[] = new Array(count).fill(undefined);
  let [at, no] = [0, 0];
  for (const [k, n] of marks) {
    if (n <= no) continue; // a mistyped mark that goes backwards
    out[k - 1] = n;
    if (k - at === n - no) for (let x = at + 1; x < k; x++) out[x - 1] = no + (x - at);
    [at, no] = [k, n];
  }
  return out;
}

/** Masnavi Book I: a chapter for each of the edition's headings; a verse is a couplet, `n` Nicholson's number. */
export function masnavi(tk: Token[]): Chap[] {
  const out: { title: string; verses: string[] }[] = [{ title: "نی‌نامه", verses: [] }];
  const marks: [number, number][] = [];
  let count = 0;
  for (const x of tk) {
    if (x.kind === "head") {
      if (x.t.startsWith("تم المجلد")) break;
      if (x.t.startsWith("بسم الله")) continue;
      const last = out.at(-1)!;
      if (!last.verses.length) last.title += ` ${x.t}`;
      else out.push({ title: x.t.replace(/متن پررنگ$/, ""), verses: [] });
    } else if (poetry(x)) {
      // Three couplets came with both halves in one argument and the margin number in the other's place.
      const t = x.kind === "half" ? (JOINED.find(([a, b]) => x.t === `${a} ${b}`)?.join("\n") ?? x.t) : x.t;
      out.at(-1)!.verses.push(t);
      count++;
      if (x.printed) marks.push([count, x.printed]);
    } else if (x.kind === "prose") throw new Error(`masnavi p${x.page}: prose: ${x.t.slice(0, 60)}`);
  }
  const nos = nicholsonNumbers(count, marks);
  let k = 0;
  return out.map((c) => ({ title: c.title, verses: c.verses.map((t, i) => { const n = nos[k++]; return { v: String(i + 1), t, ...(n ? { n: String(n) } : {}) }; }) }));
}

export type Story = { n: number; lines: string[] };
export type Bab = { title: string; head: string[]; stories: Story[] };

/** Gulistan: the preface, then the eight chapters; a story (or, in chapter 8, a saying) is one block. */
export function gulistan(tk: Token[]): Bab[] {
  const out: Bab[] = [{ title: "دیباچه", head: [], stories: [{ n: 0, lines: [] }] }];
  for (let i = 0; i < tk.length; i++) {
    const x = tk[i];
    const bab = out.at(-1)!;
    if (x.kind === "head" && BAB.test(x.t)) {
      out.push({ title: `${x.t}: ${tk[i + 1].t}`, head: [], stories: [{ n: 0, lines: [] }] });
      i++;
    } else if (x.kind === "head" && (x.no || x.t.startsWith("جدال سعدی"))) {
      bab.stories.push({ n: x.no ?? bab.stories.at(-1)!.n + 1, lines: x.no ? [] : [x.t] });
    }
    else if (x.kind === "rule") {
      // "***" separates the sayings of chapter 8; a poem block opening ("") is nothing here.
      if (x.t === "***" && bab.stories.at(-1)!.lines.length) bab.stories.push({ n: 0, lines: [] });
    } else if (x.kind === "head") bab.stories.at(-1)!.lines.push(x.t);
    else bab.stories.at(-1)!.lines.push(x.t.replace(/^تورفتگی=\S+ /, ""));
  }
  if (out.length !== 9) throw new Error("gulistan: " + out.length);
  for (const b of out) b.stories = b.stories.filter((s) => s.lines.length);
  return out;
}

/** Masnavi couplets typed as one half-line, split as printed. */
const JOINED: [string, string][] = [
  ["شیر را در قعر پیدا شد که بود", "نقش او آنکش دگر کس مینمود"],
  ["دید قومی در نظر آراسته", "قوم دیگر منتظر بر خاسته"],
  ["حاجت او فهمشان شد بی مقال", "کار ایشان بُد عطا پیش از سؤال"],
];

/**
 * Typing slips on the wiki, checked against its page images (KoliyatSaadiForoughi.pdf, pages 208 and 226). The third
 * word looked at, "حدف" (page 227), is so in the print and stays.
 */
const SLIPS: [string, string][] = [
  ["برین دو بین اقتصار", "برین دو بیت اقتصار"],
  ["بدر گفت ای پسر", "پدر گفت ای پسر"],
];
export function mendSlips(babs: Bab[]) {
  for (const [wrong, right] of SLIPS) {
    let found = 0;
    for (const b of babs)
      for (const st of b.stories)
        st.lines = st.lines.map((l) => (l.includes(wrong) ? (found++, l.replace(wrong, right)) : l));
    if (found !== 1) throw new Error(`gulistan: "${wrong}" found ${found} times`);
  }
  return babs;
}

export const SOURCES = {
  hafiz: ["hafiz", "حافظ قزوینی غنی.pdf", 132, 484],
  gulistan: ["gulistan", "KoliyatSaadiForoughi.pdf", 115, 321],
  bustan: ["bustan", "KoliyatSaadiForoughi.pdf", 341, 587],
  masnavi: ["masnavi", "DowreKamelMasnavi.pdf", 9, 207],
  khayyam: ["khayyam", "RobaiyatKhayyamForoughi.pdf", 73, 117],
} as const;

export async function load() {
  const read = async ([slug, index, from, to]: readonly [string, string, number, number]) => tokens(await scanPages(slug, index, from, to));
  return {
    hafiz: ghazals(await read(SOURCES.hafiz)),
    khayyam: quatrains(await read(SOURCES.khayyam)),
    bustan: bustan(await read(SOURCES.bustan)),
    masnavi: masnavi(await read(SOURCES.masnavi)),
    gulistan: mendSlips(gulistan(await read(SOURCES.gulistan))),
  };
}

// ───────────────────────────────────── Gulistan beside Ross ─────────────────────────────────────

/**
 * For each story (chapter 8: saying) of Forughi's text, in order, Ross's number for it: "-" = not in Ross, "a-b" =
 * the one block holds his a to b. Made by reading the two side by side. His numbers have gaps because this reprint
 * leaves stories out, and in chapter 2 his run one behind from the 10th to the 31st.
 */
const ROSS: string[] = [
  "1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41",
  "1 2 3 4 5 6 7 - - - 10 11 12 13 14 15 16 - 18 - 20 21 22 23 24 25 26 27-28 29 - 30 - 33 34 35 36 37 - 39 40 41 42 - 44 45 - - 48",
  "1 2 3 4-5 6 7 8 - 11 12 13 - 15 16 17 18 - 19 20 21 22 - 24 25 26 27 - 29",
  "1 2 3 4 - 6 7 8 9 10 - 12 13 14",
  "1 - 3 4 5 - 7 8 9 10 - - 12 13 14 15 16 17 - - 20",
  "1 - 3 4 5 6 7 - -",
  "1 2 3 4 - 6 7 8 9-10 - - 13 14 15 16 17 18 19 - 21",
  "1 2 3 4 5 6 7 8 9 10 11 - 13 14-15 16 17 18 - 20 21 22-23 - - 26 - 28 29 30 31 32 33 36 37 38 39 40 41-42 - - - 46 47 48 49 51-52 - 55 56 - 57 - 60 61-62 63-65 66-67 - 69 - - - 74 75 76 77 78 - - 81 82 83-85 86 - - 89 90-91 92 93 - - 96 - 98 99 - 101 102 103 104 105 106 107 108 109 110 111 112-113 114 115-116 117 118 119 - 121 122",
];

/** Forughi's stories of one chapter as verses numbered so that each stands in Ross's row. */
export function besideRoss(chapter: number, stories: Story[], map: string[], ross: Set<number>): Verse[] {
  if (map.length !== stories.length) throw new Error(`gulistan ${chapter}: ${stories.length} stories, ${map.length} in the map`);
  let last = 0;
  let suffix = 0;
  return stories.map((s, i) => {
    const t = s.lines.join("\n");
    const own = String(i + 1);
    if (map[i] !== "-") {
      const [a, b] = map[i].split("-").map(Number);
      if (a <= last) throw new Error(`gulistan ${chapter}: ${map[i]} is out of order`);
      last = b ?? a;
      suffix = 0;
      return { v: String(a), t, ...(b ? { to: String(b) } : {}), ...(own !== map[i] ? { n: own } : {}) };
    }
    // Not in Ross: a free number where there is one, otherwise a letter after the number before (sorts in place).
    const later = map.slice(i + 1).find((m) => m !== "-");
    const k = i + 1;
    if (k > last && !ross.has(k) && (!later || k < parseInt(later))) {
      last = k;
      suffix = 0;
      return { v: String(k), t };
    }
    return { v: `${last}${String.fromCharCode(97 + suffix++)}`, t, n: own };
  });
}

/** The closing words stand at the end of chapter 8 in Forughi; Ross makes them his chapter 9. */
export function conclusion(last: Story[]) {
  const i = last.findIndex((s) => s.lines.some((l) => l.startsWith("تمام شد کتاب گلستان")));
  if (i !== last.length - 1) throw new Error("gulistan: no conclusion");
  return { sayings: last.slice(0, i), end: last[i].lines.join("\n") };
}

// ───────────────────────────────────── Masnavi beside Redhouse ─────────────────────────────────────

/** Where each of Redhouse's eighteen divisions begins in Nicholson's text (couplet number of Book I, from 1). */
const RH_STARTS = [1, 36, 247, 324, 739, 900, 1373, 1547, 1916, 2255, 2938, 3017, 3154, 3232, 3431, 3505, 3726, 3996];

/** Persian words and the English Redhouse uses for them: shared pairs tell which couplet translates which. */
const WORDS: [RegExp, RegExp][] = (
  [
    ["شیر", "lion|milk"], ["خرگوش", "hare"], ["گرگ", "wolf"], ["روب", "fox"], ["طوط", "parrot"], ["بازرگان", "merchant"],
    ["شاه|پادشا|ملک", "king|prince|monarch|sovereign|royal"], ["وزیر", "vizier|vazīr|minister"], ["خلیف", "caliph|khal"],
    ["موس", "moses"], ["عیس|مسیح", "jesus|messiah|christ"], ["فرعون", "pharaoh"], ["آدم", "adam"], ["ابلیس|دیو|شیطان", "devil|satan|iblis|demon|fiend"],
    ["نوح", "noah"], ["ابراهیم|خلیل", "abraham"], ["یوسف", "joseph"], ["سلیمان", "solomon"], ["هدهد", "hoopoe|lapwing"], ["زاغ", "crow"],
    ["علی(?![مش])", "‘alī|'alī|ali"], ["عمر", "‘umar|‘umer|umar"], ["مصطف|احمد|محمد|رسول|پیغامبر|نبی", "prophet|mustafa|muhammad|ahmed|apostle"],
    ["خدا|حق|ایزد|الله", "god|lord|truth|almighty"], ["جان|روح", "soul|life|spirit"], ["دل", "heart"], ["عشق|عاشق", "love|lover"],
    ["چشم|دیده", "eye|sight|see"], ["گوش", "ear|hear"], ["آب", "water"], ["آتش|نار", "fire|flame"], ["باد", "wind|breeze"], ["خاک", "earth|dust|clay|soil"],
    ["آسمان|فلک|گردون", "heaven|sky|sphere"], ["زمین", "earth|ground"], ["آفتاب|خورشید|شمس", "sun"], ["ماه|قمر", "moon"],
    ["دریا|بحر", "sea|ocean"], ["کوه", "mountain|hill"], ["نور", "light"], ["ظلمت|تاریک", "dark"], ["شب", "night"], ["روز", "day"],
    ["مرگ|مرد(?:ه|ن)", "death|die|dead"], ["درد|رنج", "pain|grief|suffer|ache|woe"], ["طبیب|حکیم", "physician|doctor|sage|wise"],
    ["کنیز", "maid|damsel|handmaid|girl"], ["زرگر", "goldsmith"], ["زر(?![گدد])", "gold"], ["سیم", "silver"], ["بقال", "oil|grocer"], ["روغن", "oil"],
    ["نصار|ترسا", "christian|nazarene"], ["جهود", "jew"], ["کافر", "infidel|unbeliev"], ["مومن|ممن", "believer|faithful"],
    ["صوف", "s[uū]f"], ["درویش|فقیر|فقر", "poor|dervish|pover|beggar"], ["اعراب|عرب", "arab"], ["سبو|کوزه", "pitcher|jar|pot"],
    ["زن(?![دگ])", "wife|woman"], ["مرد(?![هنگ])", "man|husband"], ["طفل|کودک", "child|babe|infant|boy"], ["مادر", "mother"], ["پدر", "father|sire"],
    ["دشمن|خصم|عدو", "foe|enemy"], ["دوست|یار", "friend|beloved"], ["نفس", "self|flesh|lust|breath|carnal"], ["عقل|خرد", "reason|mind|intellect|wisdom"],
    ["علم|دانش", "knowledge|science|learn"], ["توکل", "trust|rely|reliance"], ["جهد|کسب", "effort|exert|toil|labou?r|work"], ["قضا", "fate|destiny|decree"],
    ["چاه", "well|pit"], ["دام", "snare|trap|net"], ["مرغ", "bird|fowl"], ["قفص", "cage"], ["چنگ", "harp|lyre|minstrel"], ["گور", "grave|tomb"],
    ["باران", "rain"], ["گل", "rose|flower|clay"], ["باغ|بستان", "garden"], ["آینه|آیینه", "mirror|glass"], ["نقش", "picture|form|image|paint"],
    ["رنگ", "colou?r|hue|dye"], ["رومی", "rom|greek"], ["چینی", "chin"], ["مست|می(?![ ‌])|باده", "drunk|wine|intoxicat"], ["کاتب|نساخ|وحی", "scribe|inspiration|revelation"],
    ["خواب", "sleep|dream"], ["دست", "hand"], ["پا[یش ]", "foot|feet"], ["سر(?![ِّ])", "head"], ["جهان|عالم|دنیا", "world"],
  ] as [string, string][]
).map(([f, e]) => [new RegExp(`(?:^|[\\s\u200c])(?:${f})`), new RegExp(`\\b(?:${e})`, "i")]);

const bag = (t: string, side: 0 | 1) => WORDS.flatMap((w, i) => (w[side].test(t) ? [i] : []));

export type Bead = { i: number; j: number; a: number; b: number };

/** Pair `fa` couplets with `en` couplets, in order: mostly one to one, a few of his added or two run together. */
export function alignCouplets(faLines: string[], enLines: string[]): Bead[] {
  const F = faLines.map((t) => bag(t.replace(/\n/g, " "), 0));
  const E = enLines.map((t) => bag(t.replace(/\n/g, " "), 1));
  const df = new Array(WORDS.length).fill(1);
  for (const x of [...F, ...E]) for (const w of x) df[w]++;
  const weight = df.map((n) => Math.log((F.length + E.length + 2) / n));
  const m = F.length;
  const n = E.length;
  // [Persian couplets, English couplets, cost]
  const BEADS: [number, number, number][] = [[1, 1, 0], [0, 1, 2.2], [1, 0, 2.2], [1, 2, 3], [2, 1, 3]];
  const cost = Array.from({ length: m + 1 }, () => new Float64Array(n + 1).fill(Infinity));
  const back: (Bead | undefined)[][] = Array.from({ length: m + 1 }, () => new Array(n + 1));
  cost[0][0] = 0;
  for (let i = 0; i <= m; i++)
    for (let j = 0; j <= n; j++) {
      if (cost[i][j] === Infinity) continue;
      for (const [a, b, c] of BEADS) {
        if (i + a > m || j + b > n) continue;
        const ew = new Set(E.slice(j, j + b).flat());
        const shared = [...new Set(F.slice(i, i + a).flat())].filter((w) => ew.has(w));
        const total = cost[i][j] + c - (a && b ? shared.reduce((s, w) => s + weight[w], 0) / Math.max(a, b) : 0);
        if (total < cost[i + a][j + b]) {
          cost[i + a][j + b] = total;
          back[i + a][j + b] = { i, j, a, b };
        }
      }
    }
  const out: Bead[] = [];
  for (let i = m, j = n; i > 0 || j > 0; ) {
    const bd = back[i][j]!;
    out.push(bd);
    i = bd.i;
    j = bd.j;
  }
  return out.reverse();
}

/** One division of Book I in Redhouse's rows: `n` is Nicholson's own couplet number, where the text makes it certain. */
export function besideRedhouse(beyts: Verse[], en: { v: string; t: string }[]): Verse[] {
  const couplets = beyts.map((b) => b.t);
  const out: Verse[] = [];
  let extra = 0;
  let last = "0";
  for (const bd of alignCouplets(couplets, en.map((x) => x.t))) {
    if (!bd.a) continue; // a couplet only his text has: the row stays empty on the Persian side
    const t = couplets.slice(bd.i, bd.i + bd.a).join("\n");
    const [from, to] = [beyts[bd.i].n, beyts[bd.i + bd.a - 1].n];
    const number = from && to ? (bd.a > 1 ? `${from}–${to}` : from) : undefined;
    const n = number ? { n: number } : {};
    if (bd.b) {
      const v = en[bd.j].v;
      out.push({ v, t, ...(bd.b > 1 ? { to: en[bd.j + bd.b - 1].v } : {}), ...n });
      last = en[bd.j + bd.b - 1].v;
      extra = 0;
    } else out.push({ v: `${last}${String.fromCharCode(97 + extra++)}`, t, ...n });
  }
  return out;
}

async function english(work: string, version: string, book: string, chapter: number) {
  return (JSON.parse(await readFile(path.join(ROOT, "data", "texts", work, version, book, `${chapter}.json`), "utf8")) as { title?: string; verses: Verse[] });
}

async function write(work: string, version: string, book: string, chapters: Chap[]) {
  await resetVersion(work, version);
  for (let i = 0; i < chapters.length; i++) await writeChapter(work, version, book, i + 1, chapters[i].verses, undefined, chapters[i].title);
  console.log(`${work}/${version}: ${chapters.length} chapters, ${chapters.reduce((s, c) => s + c.verses.length, 0)} verses`);
}

async function main() {
  const d = await load();
  if (process.argv.includes("--dump")) await writeFile(path.join(RAW, "chapters.json"), JSON.stringify(d));

  await write("divan-hafez", "qazvini-hafez", "divan-hafez", d.hafiz);
  await write("khayyam-fa", "forughi-khayyam", "khayyam-fa", d.khayyam);
  await write("bustan-fa", "forughi-bustan", "bustan-fa", d.bustan);

  const all = d.masnavi.flatMap((c) => c.verses);
  const masnaviChapters: Chap[] = [];
  for (let c = 0; c < 18; c++) {
    const from = RH_STARTS[c] - 1;
    const couplets = all.slice(from, c < 17 ? RH_STARTS[c + 1] - 1 : all.length);
    const en = await english("masnavi", "redhouse", "masnavi-1", c + 1);
    masnaviChapters.push({ verses: besideRedhouse(couplets, en.verses) });
  }
  await write("masnavi", "nicholson-fa", "masnavi-1", masnaviChapters);

  const { sayings, end } = conclusion(d.gulistan[8].stories);
  const chapters: Chap[] = [];
  for (let c = 1; c <= 8; c++) {
    const en = await english("gulistan", "ross", "gulistan", c);
    const stories = c === 8 ? sayings : d.gulistan[c].stories;
    chapters.push({ title: d.gulistan[c].title, verses: besideRoss(c, stories, ROSS[c - 1].split(" "), new Set(en.verses.map((v) => parseInt(v.v)))) });
  }
  const ross9 = await english("gulistan", "ross", "gulistan", 9);
  chapters.push({ title: "خاتمهٔ کتاب", verses: [{ v: "1", t: end, to: ross9.verses.at(-1)!.v }] });
  await write("gulistan", "forughi-gulistan", "gulistan", chapters);
}
if (process.argv[1]?.includes("import-persian")) main();
