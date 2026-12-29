/**
 * W. R. S. Ralston, The Songs of the Russian People, as Illustrative of Slavonic Mythology and Russian Social Life
 * (2nd edition, London: Ellis & Green, 1872), public domain (Ralston died 1889). For the Pre-Christian Europe shelf (religion
 * "european", collection "slavic").
 *
 *   npx tsx scripts/import-ralston.ts          (writes the chapters; lists in data/raw/ralston/)
 *
 * Taken: Ralston's Preface (without its list of Russian books) and Chapters I-VI with the Conclusion. Left out: the
 * footnotes, the appendices, the contents pages and the index; the print's stress accents are not kept (the OCR drops most and misreads
 * the rest as other letters, which are put right).
 *
 * How the text is made, the house way for scans:
 *  - base: archive.org's OCR (djvu.xml, with word boxes) of the University of Toronto's scan of the 1872 second edition.
 *    The box places take off the running heads and footnotes, set the songs apart (indented, set closer) with their
 *    lines kept, and start paragraphs. What was cut from each page is printed to data/raw/ralston/cuts.txt.
 *  - witnesses: archive.org's OCR of three more scans (Cornell, National Library of Scotland, and Google's scan of the
 *    1970 Haskell House facsimile), each weighing 1; each word is settled by their vote (scripts/lib/ocr-settle.ts).
 *    What the vote leaves open is in data/raw/ralston/doubts.txt; where its dictionary rules went against the
 *    readings, the readings are kept (reverted.txt).
 *  - readings: places read on the page images (https://archive.org/details/songsofrussianpe00ralsuoft) are rows in
 *    scripts/data/ralston/read.txt ("book:paragraph|as the vote left it|as printed"); each must match exactly once.
 *  - hard checks before writing (check()).
 *
 * Books: the Preface, then Chapters I-VI (ralston-preface, ralston-1 ... ralston-6). A chapter here is one of the
 * topics Ralston's contents pages list under his chapter, with his wording; verse = paragraph, or one song (or stanza
 * set apart) with its lines kept.
 * → data/texts/russian-songs/ralston/<book>/<n>.json
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { applyRead, djvuLines, fill, hyphenRule, quotes, settle, type DLine, type Witness } from "./lib/ocr-settle";
import { cached, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

const WORK = "russian-songs";
const VERSION = "ralston";
const RAW = path.join(ROOT, "data", "raw", "ralston");
const DATA = path.join(ROOT, "scripts", "data", "ralston");
const BASE = "songsofrussianpe00ralsuoft";
const SCANS = [BASE, "cu31924026606446", "songsofrussianpe00rals", "songsrussianpeo00ralsgoog"];

const xml = (id: string) => cached("ralston", `${id}_djvu.xml`, `https://archive.org/download/${id}/${id}_djvu.xml`);

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

export type Block = { poem: boolean; page: number; leaf: number; lines: string[]; at: { leaf: number; x: number; r: number; top: number; h: number }[]; book: number };
type L = { x: number; r: number; top: number; h: number; t: string; cw: number };
/** The width of a letter on a line: the words' boxes over their letters (the justified spaces left out). */
const charWidth = (l: DLine) => l.boxes.reduce((n, b) => n + b[2] - b[0], 0) / Math.max(1, l.t.replace(/ /g, "").length);

/** A chapter's opening heading: "CHAPTER III." (the OCR's "CHAPTEE", "CHAPTER TIL", "ly."). */
const isChapterHead = (t: string) => /^\W*CHAPT[EBF][RBKE]?\b.{0,9}$/.test(t.trim());
/** A line all in capitals: a heading ("MYTHOLOGY.", "SECTION I.—THE OLD GODS.", "CONCLUSION.") or a running head. */
const isCaps = (t: string) => {
  const a = t.replace(/[^A-Za-z]/g, "");
  return a.length >= 3 && a.replace(/[^A-Z]/g, "").length / a.length > 0.75;
};

/**
 * One page: running head, headings and footnotes off; what is left, each line marked as song or prose, with breaks.
 * Returns the lines in order.
 */
function pageLines(ls0: DLine[], P: number, C: number, cuts: string[], tag: string) {
  let ls: L[] = [...ls0].sort((a, b) => a.top - b.top).map((l) => ({ x: l.x, r: Math.max(...l.boxes.map((b) => b[2])), top: l.top, h: l.h, t: l.t, cw: charWidth(l) }));
  // specks
  ls = ls.filter((l) => l.t.replace(/[^A-Za-z]/g, "").length >= 2 || (/\w/.test(l.t) && l.r - l.x > 0.7 * P));
  // a signature mark at the foot ("B 2", "F f 2")
  while (ls.length && /^\W*[A-Za-z]{1,2}\s?[A-Za-z\d]?\W*$/.test(ls.at(-1)!.t) && ls.at(-1)!.x > ls[0].x + 4 * P) ls.pop();
  if (!ls.length) return [];
  // the running head: the top line, when it is mostly capitals or a number
  while (ls.length && ls[0].top < 7 * P && (isCaps(ls[0].t) || /^\W*[\dxivlXIVL]{1,5}\W*$/.test(ls[0].t) || /(SONGS?\s+O[FP]|RUSSIAN\s+PEOPLE)/i.test(ls[0].t))) ls.shift();
  if (!ls.length) return [];
  // footnotes: after a gap, to the foot of the page, in smaller type (a narrower letter: width per character)
  let cut = -1;
  const cw = (l: L) => l.cw;
  for (let i = 1; i < ls.length; i++) {
    const gap = ls[i].top - ls[i - 1].top;
    // (more than the text's leading here: the Preface is set wider than the rest)
    const lead = i > 2 ? median(ls.slice(1, i).map((x, j) => x.top - ls[j].top)) : P;
    const rest = ls.slice(i);
    // (a line that plainly opens a reference note, in the notes' smaller type, needs less)
    const plain = /^[^A-Za-z(]{0,3}([a-z] )?(Sakharof|Tereshchenko|Shein|Afanasief|Ruibnikof)\b.{0,12}\d/i.test(rest[0].t) && rest[0].h <= 0.85 * median(ls.slice(0, i).map((x) => x.h));
    if (gap < 1.15 * Math.max(P, lead) && !plain) continue;
    const long = rest.filter((x) => x.t.length >= 14);
    const small = long.filter((x) => cw(x) < 0.89 * C).length;
    let note = long.length > 0 && small >= long.length - Math.floor(long.length / 6) && cw(long[0]) < 0.89 * C;
    // (a reference alone, or two: "1 IV. 136.", "* Afanasief, P. V. S. I. 23.")
    if (!note && rest.length <= 2) {
      const ha = median(ls.slice(0, i).map((x) => x.h));
      note = median(rest.map((x) => x.h)) <= ha * 0.92 && /\b[ivxIVX]+\b\.? ?\d|^\W*(Ibid|Loc)\b|Afanasief|Sakharof|Tereshchenko|Shein|Ruibnikof/.test(rest[0].t);
    }
    if (!note && plain) note = true;
    // (a note's mark, and the notes' lower letters)
    if (!note && /^\W{1,2}\s?[A-Z\d]|^\d\s/.test(rest[0].t) && !/^["'(\[]/.test(rest[0].t)) note = median(rest.map((x) => x.h)) <= 0.87 * median(ls.slice(0, i).map((x) => x.h));
    // (and the notes are leaded close: a narrow-set line of the text keeps the text's leading)
    const gaps = rest.slice(1).map((x, j) => x.top - rest[j].top);
    if (gaps.length && median(gaps) > 0.92 * P) note = false;
    if (note && rest.length === 2 && !/^\W|^\d|^[rcfabT] /.test(rest[0].t) && gaps[0] > 0.86 * P) note = false;
    // (a single line at the foot is a note only with a note's mark or a reference)
    if (note && rest.length === 1 && !/^[^A-Za-z(\[]|^[a-z] |\b[ivxIVX]+\. ?\d/.test(rest[0].t)) note = false;
    if (note) {
      cut = i;
      break;
    }
  }
  // (a signature mark: "K 2")
  while (ls.length && /^[A-Z]{1,2} ?\d$/.test(ls.at(-1)!.t.trim())) ls.pop();
  // (two notes the measures miss, read on the page images)
  const known = ls.findIndex((l) => /^\W*Quoted\s+from\s+Dashk?of\s+by|^.{0,3}Afanasief,\s*P\.\s*V\.\s*S.{0,8}114/.test(l.t));
  if (known >= 0 && (cut < 0 || known < cut)) cut = known;
  // (a foot note that runs on from the page before has no mark: small close lines at the foot, after a gap)
  cuts.push(`${tag}: first cut: ${cut < 0 ? "(none)" : ls[cut].t} (${cut < 0 ? 0 : ls.length - cut} lines); last kept: ${ls[(cut < 0 ? ls.length : cut) - 1]?.t}`);
  if (cut >= 0) ls = ls.slice(0, cut);
  return ls;
}

/** The pages of a scan → blocks (a prose paragraph, or a song's lines), from the first page to the index. */
export function blocks(pages: DLine[][], cuts: string[] = []): Block[] {
  // the line pitch of the scan: the commonest gap between prose lines (the scans differ in size)
  const bins = new Map<number, number>();
  for (const p of pages) {
    const s = [...p].sort((a, b) => a.top - b.top);
    for (let i = 1; i < s.length; i++) {
      const g = Math.round((s[i].top - s[i - 1].top) / 3) * 3;
      if (g > 30) bins.set(g, (bins.get(g) ?? 0) + 1);
    }
  }
  const P = [...bins].sort((a, b) => b[1] - a[1])[0][0];
  // and the body type's width per character
  const C = median(pages.flat().filter((l) => l.t.length > 35).map(charWidth));
  // the span of the text: the leaf with the Preface's first line to the leaf before the appendices (the second
  // edition) or the index
  const first = pages.findIndex((p) => p.some((l) => /present\s+volume\s+was|volume\s+was\s+originally|originally\s+planned/.test(l.t)));
  const conts = pages.findIndex((p, i) => i > first && p.some((l) => /^\W*CONTENTS\W*$/.test(l.t.trim())));
  const body = pages.findIndex((p, i) => i > first && p.some((l) => /institutions\s+of\s+R|choral\s+dance|[Ww]hence\s+were\s+derived|blended\s+dance|circling\s+dances/.test(l.t)));
  let end = pages.findIndex((p, i) => i > 300 && p.some((l) => /^\W*APPENDIX\s+A\W*$/.test(l.t.trim())));
  for (let i = pages.length - 1; i > first && end < 0; i--) if (pages[i].some((l) => /uir,?\s+the\s+White\s+Stone|Ancestral\s+Worship/.test(l.t))) end = i;
  if (first < 0 || end < 0 || conts < 0 || body < 0) throw new Error(`span not found: ${first} ${conts} ${body} ${end}`);
  // (the leaf that opens Chapter I stands a leaf before "institutions of Russia")
  const start = body - 1;
  const last = [0, 1].map(() => ({ left: (_: number) => 3 * P, right: (_: number) => 21 * P }));
  const out: Block[] = [];
  let book = 0;
  let cur: Block | null = null;
  let printed = 0;
  for (let leaf = first; leaf < end; leaf++) {
    if (leaf >= conts && leaf < start) continue;
    if (leaf >= start) printed++;
    let ls = pageLines(pages[leaf], P, C, cuts, `leaf ${leaf}`);
    if (!ls.length) continue;
    // chapter headings, and the capitals that follow them
    const h = ls.findIndex((l) => isChapterHead(l.t));
    if (h >= 0 && leaf >= start) {
      book++;
      ls = ls.slice(h + 1);
      cur = null;
    }
    const kept = ls.filter((l) => !(isCaps(l.t) && l.r - l.x < 15 * P));
    if (kept.length < ls.length) cur = null;
    ls = kept;
    if (!ls.length) continue;
    // the measure: where full lines begin and end (the pages lie a little askew, so a line's margin is fitted by its
    // height on the page); a page with no full prose lines takes the last such page of the same side
    const full = ls.filter((l) => l.r - l.x > 14 * P);
    let fit = last[leaf % 2];
    if (full.length >= 4) {
      const line = (get: (l: L) => number, q: number) => {
        const slopes: number[] = [];
        for (let i = 0; i < full.length; i++)
          for (let j = i + 1; j < full.length; j++) if (Math.abs(full[j].top - full[i].top) > 3 * P) slopes.push((get(full[j]) - get(full[i])) / (full[j].top - full[i].top));
        const m = Math.max(-0.04, Math.min(0.04, median(slopes)));
        const res = full.map((l) => get(l) - m * l.top).sort((a, c) => a - c);
        const c = res[Math.floor((res.length - 1) * q)];
        return (top: number) => c + m * top;
      };
      fit = last[leaf % 2] = { left: line((l) => l.x, 0.2), right: line((l) => l.r, 0.7) };
    }
    const left = ls.map((l) => fit.left(l.top));
    const ind = ls.map((l, i) => l.x - left[i] > 0.5 * P);
    const short = ls.map((l) => l.r < fit.right(l.top) - 0.4 * P);
    // songs are leaded closer than the prose (most are set in, a few stand at the margin); a single line of song is
    // set well in and stops short
    const tight = (i: number, j: number) => j >= 0 && j < ls.length && Math.abs(ls[j].top - ls[i].top) < 0.89 * P;
    const poem = ls.map((l, i) => tight(i, i - 1) || tight(i, i + 1) || (l.x - left[i] > 1.4 * P && short[i] && !/^[a-z]/.test(l.t)));
    // a passage set close whose lines run on one into the next (small letters, not set further in) is quoted prose, a
    // story or a spell, not a song
    const quote = ls.map(() => false);
    for (let i = 0; i < ls.length; ) {
      let j = i + 1;
      while (j < ls.length && poem[i] && poem[j] && tight(j, j - 1)) j++;
      if (poem[i] && j - i > 1) {
        let on = 0;
        for (let k = i + 1; k < j; k++) if (!short[k - 1] && /^[a-z]/.test(ls[k].t.trim()) && ls[k].x - ls[k - 1].x < 0.35 * P) on++;
        if (on >= (j - i - 1) * 0.45) for (let k = i; k < j; k++) ((poem[k] = false), (quote[k] = true));
      }
      i = j;
    }
    // (a lone line set in but running to the measure's end is prose whose first word's box the OCR misplaced)
    ls.forEach((l, i) => {
      const gap = i ? l.top - ls[i - 1].top : 0;
      const t = l.t.trim();
      if (poem[i]) {
        const turned = cur?.poem && /^[a-z]/.test(t) && l.x - ls[Math.max(0, i - 1)].x > 0.35 * P && i > 0;
        if (!cur || !cur.poem || (i > 0 && gap > 1.25 * P && !turned)) {
          cur = { poem: true, page: printed, leaf, lines: [], at: [], book };
          out.push(cur);
        }
        const runOn = i > 0 && poem[i - 1] && !short[i - 1] && /^[a-z]/.test(t) && cur.lines.length > 0 && l.x - ls[i - 1].x < 0.35 * P;
        if (turned || runOn) cur.lines[cur.lines.length - 1] += ` ${t}`;
        else {
          cur.lines.push(t);
          cur.at.push({ leaf, x: l.x, r: l.r, top: l.top, h: l.h });
        }
      } else {
        const d = (l.x - left[i]) / P;
        // (a paragraph's first line is set in about 0.8 of a line; a box misplaced by the OCR falls elsewhere)
        const opens = quote[i] !== (i > 0 ? quote[i - 1] : quote[i]);
        const indented = opens || (!quote[i] && ((d > 0.55 && d < 1.15) || (d > 0.4 && d <= 2.5 && i > 0 && short[i - 1]))) || (quote[i] && i > 0 && short[i - 1] && ls[i].x - ls[i - 1].x > 0.4 * P);
        if (!cur || cur.poem || indented) {
          cur = { poem: false, page: printed, leaf, lines: [], at: [], book };
          out.push(cur);
        }
        cur.lines.push(t);
        cur.at.push({ leaf, x: l.x, r: l.r, top: l.top, h: l.h });
      }
    });
    // (a song does not run on to the next page unless the next page opens with indented lines: it then goes on)
  }
  // places where the layout misleads, looked at on the base scan's page images: prose lines taken for a song, and
  // the tails of footnotes (leaf, first words of the block as the OCR read them)
  const is = (b: Block, list: [number, string][]) => list.some(([leaf, first]) => b.leaf === leaf && b.lines[0].replace(/\s+/g, " ").replace(/^[^A-Za-z]+/, "").startsWith(first));
  const joined: Block[] = [];
  for (const b of out) {
    if (is(b, NOTES)) continue;
    if (is(b, PROSE)) b.poem = false;
    const p = joined.at(-1);
    const small = /^[a-z]/.test(b.lines[0]);
    // a paragraph that opens in small letters, or follows one broken off mid-sentence, goes on from it
    if (p && !b.poem && !p.poem && b.book === p.book && (small || !/[.!?:;—"')\]\d]$/.test(p.lines.at(-1)!.trim()))) {
      p.lines.push(...b.lines);
      p.at.push(...b.at);
    } else if (p && !b.poem && p.poem && b.lines.length === 1 && small && !b.lines[0].trim().includes(" ")) {
      // (a song line's last word, carried to a line of its own)
      p.lines[p.lines.length - 1] += ` ${b.lines[0].trim()}`;
    } else joined.push(b);
  }
  return joined;
}

const PROSE: [number, string][] = [
  [27, "In the Mur"],
  [57, "snow"],
  [86, "appeared at"],
  [134, "After death the"],
  [229, "In every Sla"],
  [267, "age"],
  [384, "or,"],
  [401, "reasons"],
];
const NOTES: [number, string][] = [
  [202, "p."],
  [416, "Orest"],
  [357, "The lur"],
];

/** A word's own marks mended: straight quotation marks, a note figure or sign stuck to a word. */
export const mend = (w: string) =>
  w
    // ("O" read as a nought)
    .replace(/^(["'(]*)0(?=[,!'"]*$)/, "$1O")
    .replace(/[‘’`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/''/g, '"')
    .replace(/[\^*†‡§®°■•¹²³]+/g, "")
    .replace(/(?<=[A-Za-z][.,;:!?'")\]]?)\d{1,2}(?=[.,;:!?'")\]]*$)/, "")
    .replace(/(?<=[.,;:!?])'+(?="*$)/, "")
    .replace(/(?<=[a-z])'(?=[.,;:!?]+"*$)/, "");

const flat = (bs: Block[], join: (a: string, b: string) => string) => {
  type W = { w: string; block: number; page: number; line: number };
  const out: W[] = [];
  bs.forEach((b, bi) => {
    b.lines.forEach((line, li) => {
      const ws = line
        .replace(/([A-Za-z]) ?- (?=[a-z])/g, "$1-")
        .replace(/ +([-‐¬])$/, "$1")
        .replace(/—/g, " — ")
        .split(/\s+/)
        .filter(Boolean)
        .map(mend)
        .filter(Boolean);
      ws.forEach((w, j) => {
        const prev = out.at(-1);
        // a word broken at a line's end
        if (j === 0 && prev && /[A-Za-z][-‐¬]$/.test(prev.w) && /^[a-z]/.test(w)) {
          prev.w = join(prev.w.slice(0, -1), w);
          return;
        }
        // a lone stop or dash goes with the word before it, a lone opening mark with the word after
        if (keyOf(w) === "" && !/\d/.test(w) && !/^["'(\[]+$/.test(w) && prev && prev.block === bi) {
          prev.w += w;
          return;
        }
        out.push({ w, block: bi, page: b.page, line: li });
      });
    });
  });
  for (let i = out.length - 2; i >= 0; i--)
    if (/^["'(\[]+$/.test(out[i].w) && out[i + 1].block === out[i].block) {
      out[i + 1].w = out[i].w + out[i + 1].w;
      out[i + 1].line = Math.min(out[i].line, out[i + 1].line);
      out.splice(i, 1);
    }
  return out;
};

const OPENS = /^[[(]*(["\u201c]|''|\u2018\u2018|``|'[G6]|c')/;
const CLOSES = /(["\u201d]|''|\u2019\u2019)[\d\]).,;:!?*\u00b9\u00b2\u00b3]*$/;

/**
 * The words with each loose mark ('"') joined to the word it belongs to: the one before it (closing) or after it
 * (opening), as most scans have it; where no scan says, it closes what is open and otherwise opens.
 */
export function attachQuotes(ws: { block: number; line: string; out: string[]; reads: string[] }[]) {
  const toks = ws.flatMap((w, i) => w.out.map((t) => ({ t, i })));
  const out: string[][] = ws.map(() => []);
  const lead: string[] = ws.map(() => "");
  const tail: string[] = ws.map(() => "");
  let open = false;
  for (let k = 0; k < toks.length; k++) {
    const { t, i } = toks[k];
    if (k > 0 && ws[toks[k - 1].i].block !== ws[i].block && t !== '"') open = false;
    if (t !== '"') {
      if (t.startsWith('"')) open = true;
      if (t.length > 1 && /"[\d\]).,;:!?]*$/.test(t)) open = false;
      continue;
    }
    let p = k - 1;
    while (p >= 0 && toks[p].t === '"') p--;
    let n = k + 1;
    while (n < toks.length && toks[n].t === '"') n++;
    const P = p >= 0 ? toks[p].i : -1;
    const N = n < toks.length ? toks[n].i : -1;
    const closes = P < 0 ? 0 : ws[P].reads.filter((w) => CLOSES.test(w)).length;
    const opens = N < 0 ? 0 : ws[N].reads.filter((w) => OPENS.test(w)).length;
    // (between two lines of a song or two paragraphs the scans say which; inside one, a mark closes what is open,
    // and their spacing is not to be trusted)
    let back: boolean;
    if (N < 0) back = true;
    else if (P < 0) back = false;
    // (two marks in such a gap: the first closes, the second opens)
    else if (ws[P].line !== ws[N].line && toks[k + 1]?.t === '"') back = true;
    else if (ws[P].line !== ws[N].line && toks[k - 1]?.t === '"') back = false;
    else if (ws[P].line !== ws[N].line) back = closes !== opens ? closes > opens : open;
    else back = open || (closes > 0 && opens === 0);
    if (back) tail[P] += '"';
    else lead[N] += '"';
    open = !back;
  }
  ws.forEach((w, i) => {
    const words = w.out.filter((t) => t !== '"');
    if (words.length) {
      words[0] = lead[i] + words[0];
      words[words.length - 1] += tail[i];
      out[i] = words;
    } else if (lead[i] || tail[i]) out[i] = [lead[i] + tail[i]];
  });
  return out;
}

export function tidy(t: string, pair = true) {
  return (pair ? quotes(t) : t)
    // (a compound broken at a line's end: "White- Russia")
    .replace(/([A-Za-z])- (?=[A-Z])/g, "$1-")
    // (an italic word's opening bracket, read as a backslash: "\\_Lyes]")
    .replace(/\\[_j]?(?=[A-Za-z0-9][^\[\]]*\])/g, "[")
    .replace(/ ?— ?/g, "—")
    .replace(/ +([,;:!?])/g, "$1")
    .replace(/ \.(?!\.)/g, ".")
    // (a possessive set apart by the scan: "Lyeshy' s")
    .replace(/([a-z])' s\b/g, "$1's")
    .replace(/ {2,}/g, " ")
    .trim();
}

async function main() {
  mkdirSync(RAW, { recursive: true });
  const vocab = await englishVocab();
  const scans = await Promise.all(
    SCANS.map(async (id) => {
      const cuts: string[] = [];
      const bs = blocks(djvuLines(await xml(id)), cuts);
      if (id === BASE) writeFileSync(path.join(RAW, "cuts.txt"), cuts.join("\n") + "\n");
      return { id, bs };
    }),
  );
  const text = (bs: Block[]) => bs.map((b) => b.lines.join("\n")).join("\n");
  const join = hyphenRule(text(scans[0].bs), scans.slice(1).map((s) => text(s.bs)), vocab);
  const per = scans.map((s) => flat(s.bs, join));
  const B = per[0];
  const base = scans[0].bs;
  const witnesses: Witness[] = per.slice(1).map((ws, k) => ({ name: SCANS[k + 1], words: ws.map((x) => x.w) }));
  const r = settle(B.map((x) => x.w), B.map((x) => x.page), witnesses, vocab);
  console.log(`base ${B.length} words in ${base.length} blocks; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  const around = (i: number) => B.slice(Math.max(0, i - 5), i + 6).map((y, k) => (k === Math.min(5, i) ? `[${y.w}]` : y.w)).join(" ");
  const maps = per.slice(1).map((ws) => fill(alignTokens(B.map((x) => keyOf(x.w)), ws.map((x) => keyOf(x.w)))));
  // a footnote number that goes leaves its stop behind: "will 7." is "will." (words the other scans simply miss
  // are put back from the page images, in read.txt)
  B.forEach((x, i) => {
    if (r.out[i].some((t) => t !== '"')) return;
    const stop = /^['"]*(?:\d{1,2}([.,;:!?])|l(\.))['"]*$/.exec(x.w);
    if (!stop) return;
    for (let k = i - 1; k >= 0 && B[k].block === x.block; k--) {
      const prev = r.out[k];
      let j = prev.length - 1;
      while (j >= 0 && prev[j] === '"') j--;
      if (j < 0) continue;
      if (!/[.,;:!?]["')\]]*$/.test(prev[j])) prev[j] += stop[1] ?? stop[2];
      break;
    }
  });
  // the vote's dictionary rules suit plain prose, not a book of Russian names: where the readings favour the base's
  // letters, the base's word is kept
  {
    const reverted: string[] = [];
    B.forEach((x, i) => {
      const o = r.out[i];
      const j = i === 0 ? o.findIndex((t) => t !== '"') : 0;
      if (j < 0 || !o[j] || o[j] === '"') return;
      const k0 = keyOf(x.w);
      if (!k0 || keyOf(o[j]) === k0) return;
      const tally = new Map<string, number>([[k0, 1]]);
      maps.forEach((m, k) => m[i] >= 0 && tally.set(keyOf(per[k + 1][m[i]].w), (tally.get(keyOf(per[k + 1][m[i]].w)) ?? 0) + 1));
      const chosen = tally.get(keyOf(o[j])) ?? 0;
      const core = /^[("'[]*([A-Za-z][a-z]*(?:-[A-Za-z][a-z]*)*)[^A-Za-z]*$/.exec(x.w)?.[1];
      const clean = !!core && (/^[A-Z]/.test(core) || (vocab.get(keyOf(core)) ?? 0) >= 3);
      // (nor may a dictionary word give way to a string that is none: "life" to "hfe")
      const known = !!core && (vocab.get(keyOf(core)) ?? 0) >= 3 && (vocab.get(k0) ?? 0) >= 3 && !o[j].split(/[^A-Za-z']+/).some((w) => w && (vocab.get(keyOf(w)) ?? 0) >= 3);
      if ((clean && tally.get(k0)! > chosen) || known) {
        reverted.push(`p${x.page}: ${o[j]} → ${x.w}\t(${[...tally].map(([w, n]) => `${w} ${n}`).join(", ")})\t${around(i)}`);
        o[j] = x.w.replace(/"/g, "");
      }
    });
    writeFileSync(path.join(RAW, "reverted.txt"), reverted.join("\n") + "\n");
    console.log(`${reverted.length} words the vote's dictionary rules changed against the readings, kept as read`);
  }
  writeFileSync(path.join(RAW, "doubts.txt"), r.doubts.map((d) => `${d.kind}\tp${B[d.at].page} leaf ${base[B[d.at].block].leaf}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n") + "\n");

  // (every word the vote left other than the base read it, to be looked through)
  writeFileSync(path.join(RAW, "changed.txt"), B.flatMap((x, i) => (r.out[i].join(" ") === x.w ? [] : [`${x.w}\t${r.out[i].join(" ")}\tleaf ${base[x.block].leaf}\t${around(i)}`])).join("\n") + "\n");

  // stops the scans read differently. A majority of the other scans is not enough here (two of them read the
  // print's small commas as full stops, some 200 times), so every such place was read on the page images; the
  // corrections are scripts/data/ralston/stops.txt ("word number|as voted|as printed"). The places are listed in
  // data/raw/ralston/punct.json ("voted": two other scans agree against ours).
  {
    const TAIL = /["')\]\d]+$/;
    const end = (t: string) => t.replace(TAIL, "").match(/[.,;:!?]+$/)?.[0] ?? "";
    const stopsFile = path.join(DATA, "stops.txt");
    const stops = new Map((existsSync(stopsFile) ? readFileSync(stopsFile, "utf8").split(/\r?\n/) : []).filter((l) => l && !l.startsWith("#")).map((l) => [Number(l.split("|")[0]), l.split("|").slice(1)] as const));
    const pages = djvuLines(await xml(BASE));
    const list: object[] = [];
    B.forEach((x, i) => {
      const at = r.out[i].findIndex((t) => t !== '"');
      if (at < 0) return;
      const got = r.out[i][at];
      const reads = maps.map((m, k) => (m[i] >= 0 && keyOf(per[k + 1][m[i]].w) === keyOf(got) ? per[k + 1][m[i]].w : ""));
      const ours = end(got);
      const ends = reads.filter(Boolean).map(end);
      if (ends.some((e) => e !== ours)) {
        const two = ends.find((e) => e !== ours && ends.filter((f) => f === e).length >= 2);
        const same = ends.filter((e) => e === ours).length;
        const kind = two === undefined ? (same >= 2 ? "kept" : "split") : two ? "voted" : "stopless";
        const b = base[x.block];
        const where = b.at[x.line];
        list.push({ i, kind, was: got, majority: two, reads, leaf: where.leaf, top: where.top, word: x.w, context: around(i), song: b.poem });
      }
      const fix = stops.get(i);
      if (fix) {
        if (r.out[i][at] !== fix[0]) throw new Error(`stops.txt ${i}: "${fix[0]}" is not what the vote left ("${r.out[i][at]}")`);
        r.out[i][at] = fix[1];
        stops.delete(i);
      }
    });
    if (stops.size) throw new Error(`stops.txt: ${[...stops.keys()].join(", ")} not found`);
    writeFileSync(path.join(RAW, "punct.json"), JSON.stringify(list));
  }

  // which side of a gap each quotation mark stands on is taken from the scans' own words. Pairing them in order cannot
  // do it: the print opens a speech again at every line of a song and at every paragraph, and closes it only once
  const marked = attachQuotes(
    B.map((x, i) => ({ block: x.block, line: `${x.block}:${base[x.block].poem ? x.line : 0}`, out: r.out[i], reads: [x.w, ...maps.map((m, k) => (m[i] >= 0 ? per[k + 1][m[i]].w : ""))] })),
  );
  // assemble: each block's words, a song's lines kept
  const parts: string[][][] = base.map((b) => b.lines.map(() => []));
  B.forEach((x, i) => parts[x.block][base[x.block].poem ? x.line : 0].push(...marked[i]));
  let texts = base.map((b, k) => {
    const ls = parts[k].filter((l) => l.length).map((l) => l.join(" "));
    if (!b.poem) return tidy(ls.join(" "), false);
    // (where a speech follows a speech, the scan leaves the new line's first words on the line above)
    return ls.map((l) => tidy(l, false)).filter(Boolean).join("\n").replace(/" "([^"\n]{1,14}?)\n/g, '"\n"$1 ').replace(/([.!?,]") ([A-Z][a-z]*)\n(?=[a-z])/g, "$1\n$2 ");
  });
  const meta = base.map((b, k) => ({ block: k, book: b.book, page: b.page, leaf: b.leaf, poem: b.poem }));
  // a paragraph broken by a page's turn: the next page's first block goes on without an indent (made one block already);
  // empty blocks dropped
  const rows = texts.map((t, k) => ({ t, ...meta[k] })).filter((x) => x.t);
  const byBook: (typeof rows)[] = [0, 1, 2, 3, 4, 5, 6].map((n) => rows.filter((x) => x.book === n));
  const ref = (b: number, k: number) => `${b}:${k + 1}`;
  writeFileSync(path.join(RAW, "text-vote.tsv"), byBook.flatMap((ps, b) => ps.map((p, k) => `${ref(b, k)}\tp${p.page} leaf ${p.leaf}\t${p.poem ? "S" : "P"}\t${p.t.replace(/\n/g, " / ")}`)).join("\n") + "\n");
  writeFileSync(path.join(RAW, "text-before.json"), JSON.stringify(Object.fromEntries(byBook.flatMap((ps, b) => ps.map((p, k) => [ref(b, k), p.t])))));
  // Russian words in italics the scans misread the same way every time: the accented a as "d", the k of "kosa" as "h"
  const ITALIC: [RegExp, string][] = [[/\bzagdd(ki|ka)\b/g, "zagad$1"], [/\bzaryd\b/g, "zarya"], [/\bhosd\b/g, "kosa"], [/\bvolkodldk\b/g, "volkodlak"], [/\b(Sakharof|Ruibnikof|Afanasief) s\b/g, "$1's"], [/\bKhorovod s\b/g, "Khorovods"]];
  for (const p of byBook.flat()) for (const [re, to] of ITALIC) p.t = p.t.replace(re, to);
  const readFile = path.join(DATA, "read.txt");
  if (existsSync(readFile)) {
    applyRead("ralston", readFileSync(readFile, "utf8").replace(/\r/g, ""), (r2) => {
      const [b, k] = r2.split(":").map(Number);
      const p = byBook[b]?.[k - 1];
      return p && { t: p.t, set: (t: string) => void (p.t = t) };
    });
  }
  // the second preface's heading stands inside the block that ends the first: cut there, the heading left out
  const head = " PREFACE TO THE SECOND EDITION. ";
  const joined = byBook[0].findIndex((p) => p.t.includes(head));
  if (joined < 0) throw new Error("ralston: the second preface's heading not found");
  const [before, after] = byBook[0][joined].t.split(head);
  // (the first preface's date stands on a line of its own, which the scan's reading passes over)
  byBook[0].splice(joined, 1, { ...byBook[0][joined], t: before }, { ...byBook[0][joined], t: "January, 1872." }, { ...byBook[0][joined], t: after });
  // the blocks do not follow the print everywhere: a lead-in set at the head of the song it introduces goes back to
  // the paragraph before it, and a paragraph cut in two is joined (last first, so the earlier numbers hold)
  for (const [b, k] of [[1, 23], [1, 30], [3, 68], [4, 52], [6, 132]]) {
    const [lead, ...rest] = byBook[b][k - 1].t.split("\n");
    byBook[b][k - 2].t += ` ${lead}`;
    byBook[b][k - 1].t = rest.join("\n");
  }
  for (const [b, k] of [[3, 61], [2, 59], [1, 13]]) {
    const [first, second] = byBook[b].slice(k - 1, k + 1);
    byBook[b].splice(k - 1, 2, { ...second, page: first.page, leaf: first.leaf, poem: false, t: `${first.t} ${second.t}` });
  }
  // (the print sets an equals sign off on both sides)
  for (const p of byBook.flat()) p.t = p.t.replace(/(?<=\S) ?= ?(?=\S)/g, " = ");
  texts = [];
  // (for the look at the page images: where each verse's words stand)
  writeFileSync(path.join(RAW, "index.json"), JSON.stringify(byBook.flatMap((ps, b) => ps.map((p, k) => ({ ref: ref(b, k), t: p.t, lines: base[p.block].at.map((a, li) => ({ ...a, w: B.flatMap((x, i) => (x.block === p.block && x.line === li ? [r.out[i].join(" ")] : [])) })) })))));
  writeFileSync(path.join(RAW, "text.tsv"), byBook.flatMap((ps, b) => ps.map((p, k) => `${ref(b, k)}\tp${p.page} leaf ${p.leaf}\t${p.poem ? "S" : "P"}\t${p.t.replace(/\n/g, " / ")}`)).join("\n") + "\n");
  const errors: string[] = bookFaults(byBook.flat().map((p) => p.t));
  const common = smallWords(byBook.flat().map((p) => p.t));
  byBook.forEach((ps, b) => ps.forEach((p, k) => errors.push(...check(ref(b, k), p.t, ps[k + 1]?.t, common))));
  writeFileSync(path.join(RAW, "check-errors.txt"), errors.join("\n") + "\n");
  console.log(`books: ${byBook.map((x) => x.length).join(", ")}; songs: ${rows.filter((x) => x.poem).length}; ${errors.length} check errors`);
  if (errors.length) throw new Error(`${errors.length} paragraphs fail the checks (data/raw/ralston/check-errors.txt)`);

  await resetVersion(WORK, VERSION);
  let words = 0;
  for (const [b, book] of BOOK_IDS.entries()) {
    const ps = byBook[b];
    const chs = CHAPTERS[book];
    if (!chs?.length) throw new Error(`${book}: chapters not set`);
    const starts = chs.map(([first, title]) => {
      const hits = ps.flatMap((p, k) => (p.t.startsWith(first) ? [k] : []));
      if (hits.length !== 1) throw new Error(`${book}: chapter "${title}" start "${first}" found ${hits.length} times`);
      return hits[0];
    });
    if (starts[0] !== 0 || starts.some((s, i) => i > 0 && s <= starts[i - 1])) throw new Error(`${book}: chapters out of order: ${starts.join(",")}`);
    for (const [i, [, title]] of chs.entries()) {
      const to = i + 1 < starts.length ? starts[i + 1] : ps.length;
      const verses: Verse[] = ps.slice(starts[i], to).map((p, j) => ({ v: String(j + 1), t: p.t }));
      await writeChapter(WORK, VERSION, book, i + 1, verses, undefined, title);
    }
    words += ps.reduce((n, p) => n + p.t.split(/\s+/).length, 0);
    console.log(`${book}: ${chs.length} chapters, ${ps.length} paragraphs and songs`);
  }
  console.log(`${WORK}/${VERSION}: ${words} words`);
}

export const BOOK_IDS = ["ralston-preface", "ralston-1", "ralston-2", "ralston-3", "ralston-4", "ralston-5", "ralston-6"];
export const CHAPTERS: Record<string, [string, string][]> = {
  "ralston-preface": [
    ["When the prese", "Preface"],
    ["A WORK has", "Preface to the Second Edition"],
  ],
  "ralston-1": [
    ["Before enterin", "The Khorovod, or Choral Songs"],
    ["During the sum", "The Posidyelka, or Social Gathering"],
    ["Of the Besyeda", "The Besyeda"],
    ["The songs whic", "Divisions of Songs"],
    ["Of the Cossack", "Cossack and Robber Songs"],
    ["Of the Soldier", "Soldier Songs"],
    ["In the year 18", "The Builinas, or Metrical Romances"],
    ["As a specimen of the m", "The Story of Svyatogor"],
    ["As a specimen of the r", "The Story of Sukhman"],
    ["In the course ", "Ruibnikof's Researches"],
  ],
  "ralston-2": [
    ["At some remote", "Old Slavonic Mythology"],
    ["We now come to", "Perun"],
    ["On the other d", "Other Slavonic Deities"],
    ["In common with", "Ideas about the Soul"],
    ["Since the intr", "The Domovoy, or House-spirit"],
    ["Allusion has a", "House-changing Ceremonies"],
    ["In certain dis", "The Rusalka, or Naiad"],
    ["The traditions", "The Vodyany, or Water-sprite"],
    ["As the Vodyany", "The Lyeshy, or Wood-demon"],
    ["Of these appar", "The Baba Yaga, or Ogress"],
    ["Another strang", "Koshchei the Immortal"],
    ["Closely connec", "The Witch"],
    ["The three embo", "The Snake"],
    ["In one of the Buil", "The Water-King"],
    ["In one of the pros", "Swan Maidens"],
    ["The bear [Medv", "Tom Thumb"],
  ],
  "ralston-3": [
    ["Each season of", "Kolyadki, or Christmas Songs"],
    ["It is chiefly ", "Gadaniya, or Guessings"],
    ["Ideas of this ", "Ovsen and New Year Songs"],
    ["On the feast o", "The Feast of the Epiphany"],
    ["In some parts of Russia th", "The Death of Winter"],
    ["In many parts ", "The Reception of the Spring"],
    ["The cuckoo, al", "The Cuckoo Christening"],
    ["Even on Good F", "Eastertide"],
    ["With the first", "The Krasnaya Gorka"],
    ["The spring rai", "The Dodola Songs"],
    ["The 23rd of Ap", "St. George Songs"],
    ["On the Thursda", "Semik and Whitsuntide Songs"],
    ["On the banks o", "Midsummer Rites"],
    ["Even at the pr", "Kupalo"],
    ["A similar cust", "The Funeral of Kostroma, or Yarilo"],
    ["During the har", "Harvest Rites"],
    ["Volos in olden", "Volos, the Cattle-God"],
    ["The 1st of Sep", "September Customs"],
    ["With September", "The Ovin, or Corn-kiln"],
    ["The 8th of Sep", "Dmitry's Saturday"],
  ],
  "ralston-4": [
    ["Having formed ", "A Modern Peasant Wedding"],
    ["This sketch of", "Old Slavonian Ideas about Marriage"],
    ["The first chor", "The Purchase of the Bride"],
    ["In the olden d", "The Bride's Sorrow at Leaving her Home"],
    ["Sometimes thes", "Her Affection for her Parents"],
    ["Sometimes a gi", "Love Songs"],
    ["The right of c", "A Bride's Complaint"],
    ["It must not be", "Songs of Married Life"],
    ["In the olden t", "Mythical Wedding Guests"],
  ],
  "ralston-5": [
    ["From the gaiet", "Death Weddings"],
    ["This seems dou", "The Radunitsa"],
    ["Before speakin", "Modern Funeral Rites"],
    ["Among the Serv", "Funeral Banquets"],
    ["The customs of", "Ghost Banquets"],
    ["From these int", "Ancient Funeral Rites"],
    ["Together with ", "Human Sacrifices"],
    ["Among most of ", "Strava and Trizna"],
    ["And now let us", "The Lament of Orphans"],
    ["After the body", "A Widow's Lament"],
    ["It is chiefly ", "Wailings at Graves"],
  ],
  "ralston-6": [
    ["The ideas whic", "Zagadkas, or Enigmas"],
    ["The zagadka h", "Zagovors, or Spells"],
    ["We will now re", "Buyan, the Elysian Isle"],
    ["On Buyan is fo", "The Stone Alatuir"],
    ["But a little t", "Wizards and Witches"],
    ["To a wizard wh", "Amulets"],
    ["Russian cows h", "Cattle-spells"],
    ["Besides destro", "Poisoners and Cattle-plague Spells"],
    ["The rites whic", "Cholera and Small-pox"],
    ["Connected with", "Werewolves"],
    ["More terrible ", "Vampires"],
    ["It has been me", "The History of Russian Witchcraft"],
    ["From the drear", "Mythological Explanations"],
    ["Whether these ", "Conclusion"],
  ],
};

/** Paragraphs whose quotation marks do not pair in the print itself (seen on the page images). */
const AS_PRINTED = new Set(["1:186", "1:217", "3:50", "4:97", "6:159", "6:181"]);
/** The one- and two-letter words the book has; any other is a signature mark, a lost apostrophe or a broken word. */
const SHORT = new Set("a i o of to in is it he be as at by or on an so we my me no up us do go if am oh ye mr st dr ah lo ho oo oi ai io ox de et pi av va u v".split(" "));

/**
 * What is wrong with a paragraph's quotation marks. A speech opens again at each line of a song and at each paragraph,
 * and closes once: so a mark may open again only at a line's start, and may be left open only when the next opens.
 */
export function quoteFaults(t: string, next = ""): string[] {
  const out: string[] = [];
  let open = false;
  for (const line of t.split("\n")) {
    for (let i = 0; i < line.length; i++) {
      if (line[i] !== '"') continue;
      const before = line[i - 1] ?? " ";
      const after = line[i + 1] ?? " ";
      const opening = after !== " " && (" ([-".includes(before) || before === "—");
      if (opening && open && i > 0) out.push("a quotation opened twice");
      if (!opening && !open) out.push("a quotation closed that was not open");
      open = opening;
    }
  }
  if (open && !next.startsWith('"')) out.push("a quotation left open");
  return out;
}

/** One-word lines the print's songs really have (speakers' names, refrains, the word between two songs). */
const ONE_WORD = new Set(["Chorus.", "Father-in-Law.", "Mother-in-Law.", "or—", "Glory!", "Kolyada!"]);
/** Capitalised after a comma in the print, though the same word also stands elsewhere in small letters. */
const CAPITALS = new Set(("Princes Merchants Death Father Orthodox Mother Fire Lada Rai Nava Master Love Sister Dawn Glory Heaven Smith Stars Willow " +
  "St King Did Oaks Birch Lado The White Little Lyuba Lyub Bishop Angels Kings Alatuir Son Zarya Prince").split(" "));
/** Hyphenated in the print inside a line (seen on the images), though the book also writes the word solid. */
const HYPHENED = new Set("folk-lore mid-day thunder-storm sea-side ice-hole head-dress sun-beams corn-fields corn-field good-will farm-yard pine-wood common-place birth-place spring-tide grave-yard cloud-land".split(" "));
/** Paragraphs that run on into the song after them with no stop. */
const LEAD_INS = /(how when|attributed to|list of|there may be|, begins|such as|, etc\.)$/;

/** The words the book writes in small letters (a capital on one of these after a comma wants a look). */
export const smallWords = (texts: string[]) => new Set(texts.join("\n").match(/(?<![\p{L}-])[a-z]+(?![\p{L}-])/gu));

/** What only the whole book can show: a word left broken where the print's line ended ("free-dom"). */
export function bookFaults(texts: string[]): string[] {
  const all = texts.join("\n");
  const words = new Set(all.toLowerCase().match(/[a-z]+/g));
  return [...new Set(all.match(/\b[a-z]+-[a-z]+\b/g))].filter((w) => !HYPHENED.has(w) && words.has(w.replace("-", ""))).map((w) => `a word broken at a line's end: ${w}`);
}

/** The hard checks every paragraph and song must pass before it is written (`next`: the one that follows it). */
export function check(where: string, t: string, next = "", common = new Set<string>()): string[] {
  const out: string[] = [];
  // what the print itself has: ordinals ("26th"), "i. e.", "o. s.", and a gloss's equals sign ("golos= voice")
  const seen = t
    .replace(/\b\d+(st|nd|rd|th)\b/g, "Nth")
    .replace(/\b\d+[ls]\./g, "N.")
    .replace(/\[† /g, "[died ")
    .replace(/\b(i\. ?e|o\. s|e\. g|ch|ver|dim|etc)\./g, "Abbr")
    .replace(/ ?= ?(?=\p{L})/gu, " is ");
  const fail = (what: string, re: RegExp, seen_ = seen) => {
    const m = re.exec(seen_);
    if (m) out.push(`${where}\t${what}\t…${seen_.slice(Math.max(0, m.index - 50), m.index + m[0].length + 50).replace(/\n/g, " / ")}…`);
  };
  const low = (w: string) => !CAPITALS.has(w) && common.has(w.toLowerCase());
  for (const m of t.matchAll(/, ([A-Z][a-z]+)/g)) if (low(m[1])) out.push(`${where}\ta stop read as a comma\t…${t.slice(Math.max(0, m.index - 40), m.index + 40)}…`);
  fail("dash read as a hyphen", /\p{L}-($|\n| )/u);
  fail("equals sign not set off", /\S=|=\S/, t);
  fail("closing mark with no stop", /[a-z]["']$/);
  if (!t.includes("\n") && !LEAD_INS.test(t) && /[a-z]$/.test(t)) out.push(`${where}\tno stop at the end\t…${t.slice(-60)}`);
  for (const line of t.includes("\n") ? t.split("\n") : []) if (!/\s/.test(line) && !ONE_WORD.has(line)) out.push(`${where}\ta line of one word\t${line}`);
  fail("stray character", /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/);
  fail("OCR mark", /_|=|\{|\}|<|>|&[a-z]+;|\^|¶|\\|•|■|[¢@®°|~$%#*†‡«»/]/);
  fail("figure stuck to a word", /[A-Za-z][,;:.!?'"\])]?\d|\d[A-Za-z]/);
  fail("spacing", /  |^\s|\s$| [,;:!?]| \.(?!\.)| \n|\n /);
  fail("mark standing alone", /(^|\s)['"](?=\s|$)/);
  fail("stray stop or case", /[a-z]\. [a-z]|\w- \w|\?;|[a-z][A-Z]/);
  fail("short word the book does not have", new RegExp(`(?<![\\p{L}\\d'.\\[=-])(?!(?:${[...SHORT].join("|")})(?!\\p{L}))\\p{L}{1,2}(?![\\p{L}\\d'.=-])`, "iu"));
  fail("stray letter before a stop", / [b-hj-np-uwyz][.!?]($|\n)/);
  fail("quotation garble at the end", /[!?] [A-Z]"?$/);
  fail("word split at its apostrophe", /[a-z]' (s|st|d|ll|t|re|ve)\b/);
  fail("doubled punctuation", /([,;:!?])\1|,\.|:—-|;,|,;|[^.]\.\.(?!\.)/);
  fail("note figure left behind", /[.!?'"] \d+\.?($|\n)|[a-z]'\.(?<!parit'\.)/);
  fail("letters no word has", /dd[ck]|Jc|ld[ck]h|[bcdfghjkmnpqvwxz]{5}|£/);
  if (!AS_PRINTED.has(where)) for (const what of quoteFaults(t, next)) out.push(`${where}\t${what}\t${t.slice(0, 150)}`);
  // (one bracketed aside of the print runs over two paragraphs)
  for (const [a, b] of [["[", "]"], ["(", ")"]]) if (!(a === "[" && (where === "4:70" || where === "4:71")) && t.split(a).length !== t.split(b).length) out.push(`${where}\tunbalanced ${a}${b}\t${t.slice(0, 150)}`);
  return out;
}

if (/import-ralston\.ts$/.test(process.argv[1] ?? ""))
  main().catch((e) => {
    console.error(e.message ?? e);
    process.exit(1);
  });
