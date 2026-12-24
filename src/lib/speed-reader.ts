/**
 * Speed reader helpers (study lab): split a chapter into the words flashed one at a time, where each word's focus
 * letter is, and how long each word stays on screen. Every word is a slice of the verse exactly as written (offsets
 * into the verse text), so the context view can show the verse untouched with the current word marked.
 */
import { booksOfWork, catalog, DEFAULT_VERSIONS, scriptureShelves, sideOfWork, versionsForWork } from "./catalog";
import type { Version } from "./schema";

export type Verse = { v: string; t: string; n?: string };

export type Token = {
  /** Index of the verse in the chapter's verse list. */
  verse: number;
  /** Start and end of this word inside the verse text. */
  s: number;
  e: number;
  /** How long it stays, as a multiple of one word's time at the chosen speed. */
  weight: number;
  /** A sentence (or a verse) starts here: where "back / forward a sentence" stop. */
  start: boolean;
  /** The pause after this word: 0 none, 1 a clause (comma, semicolon…), 2 a sentence or the end of a verse. */
  brk: 0 | 1 | 2;
};

// (Ge'ez, Dec 23 review: ። full stop; ፤ ፣ ፥ ፦ semicolon, comma, colon, preface colon)
const SENTENCE_END = new Set([".", "!", "?", "׃", "।", "॥", "。", "！", "？", "؟", "۔", "…", "።"]);
const CLAUSE_END = new Set([",", ";", ":", "،", "؛", "，", "、", "；", "：", "·", "—", "–", "·", ";", "፤", "፣", "፥", "፦"]);
/** Closing quotes and brackets after the punctuation that ends a word ("light." ’ or "said,)"). */
const CLOSERS = new Set(['"', "'", "’", "”", "»", "›", ")", "]", "}", "»", "」", "』", "）", "〕", "》", "〉"]);

/** Scripts whose letters join or combine into shapes (Arabic, Indic, Thai…): a word there is never cut into pieces. */
const JOINED = /[؀-ࣿऀ-෿฀-࿿က-႟᠀-᢯ﭐ-﷿ﹰ-﻿]/;
/** Han, kana and similar: written without spaces between words. */
const UNSPACED = /[぀-ヿ㐀-䶿一-鿿豈-﫿]/;
const HAS_LETTER = /[\p{L}\p{N}]/u;

/** User-perceived letters: a base letter with its vowel points, accents and cantillation marks. */
export function graphemes(word: string): string[] {
  return word.match(/\P{M}\p{M}*/gu) ?? [word];
}

/** The focus letter: about a third of the way in (1 letter → 1st, 2–5 → 2nd, 6–9 → 3rd, 10–13 → 4th, longer → 5th). */
export function focusIndex(len: number): number {
  return len <= 1 ? 0 : len <= 5 ? 1 : len <= 9 ? 2 : len <= 13 ? 3 : 4;
}

/** The word cut around its focus letter, or null for a joined script, which is always shown whole. */
export function splitWord(word: string): { before: string; focus: string; after: string } | null {
  if (JOINED.test(word)) return null;
  const g = graphemes(word);
  // The focus counts letters only: a leading quote or bracket doesn't push it along.
  let lead = 0;
  while (lead < g.length - 1 && !HAS_LETTER.test(g[lead])) lead++;
  let tail = g.length;
  while (tail > lead + 1 && !HAS_LETTER.test(g[tail - 1])) tail--;
  const i = lead + focusIndex(tail - lead);
  return { before: g.slice(0, i).join(""), focus: g[i] ?? "", after: g.slice(i + 1).join("") };
}

/**
 * The mark that ends a word: closing quotes and brackets are skipped, and so is any other mark that isn't a pause of
 * its own (a ¶ or § after "light."), so "light. ¶" still ends a sentence.
 */
function lastMark(word: string): string {
  const g = graphemes(word);
  const pause = (c: string) => SENTENCE_END.has(c) || CLAUSE_END.has(c) || (c.length > 1 && SENTENCE_END.has(c[0]));
  let i = g.length - 1;
  while (i > 0 && (CLOSERS.has(g[i]) || (!HAS_LETTER.test(g[i]) && !pause(g[i])))) i--;
  return g[i] ?? "";
}

function weightOf(word: string, verseEnd: boolean): { weight: number; ends: boolean; brk: 0 | 1 | 2 } {
  const mark = lastMark(word);
  const ends = SENTENCE_END.has(mark) || (mark.length > 1 && SENTENCE_END.has(mark[0]));
  const clause = CLAUSE_END.has(mark);
  let w = ends ? 2.5 : clause ? 1.6 : verseEnd ? 2 : 1;
  const len = graphemes(word).filter((c) => HAS_LETTER.test(c)).length;
  if (len > 8) w *= Math.min(1.5, 1 + (len - 8) * 0.06); // a little longer for long words
  return { weight: w, ends, brk: ends || verseEnd ? 2 : clause ? 1 : 0 };
}

/** Cut a run of unspaced text (Chinese) into short pieces: clauses at punctuation, then two or three characters each. */
function unspacedPieces(run: string, base: number): [number, number][] {
  const out: [number, number][] = [];
  const chars = graphemes(run);
  let pos = 0;
  let clause: { s: number; e: number }[] = [];
  const flush = () => {
    let i = 0;
    while (i < clause.length) {
      const left = clause.length - i;
      const take = left === 3 ? 3 : Math.min(2, left);
      out.push([clause[i].s, clause[i + take - 1].e]);
      i += take;
    }
    clause = [];
  };
  for (const c of chars) {
    const span = { s: base + pos, e: base + pos + c.length };
    pos += c.length;
    if (!HAS_LETTER.test(c)) {
      // Punctuation stays with the piece before it.
      if (clause.length) {
        clause[clause.length - 1].e = span.e;
        flush();
      } else if (out.length) out[out.length - 1][1] = span.e;
      else clause.push(span);
      continue;
    }
    clause.push(span);
  }
  flush();
  return out;
}

/** All the words of a chapter, in reading order. Empty verse slots (text kept in a neighbouring verse) are skipped. */
export function tokenize(verses: Verse[]): Token[] {
  const tokens: Token[] = [];
  let sentenceNext = true;
  verses.forEach((verse, vi) => {
    const text = verse.t ?? "";
    const spans: [number, number][] = [];
    for (const m of text.matchAll(/\S+/g)) {
      const s = m.index ?? 0;
      const e = s + m[0].length;
      if (UNSPACED.test(m[0]) && graphemes(m[0]).length > 3) {
        spans.push(...unspacedPieces(m[0], s));
        continue;
      }
      // A mark on its own ("॥", "—", "¶") joins the word before it, so it is never flashed alone.
      if (!HAS_LETTER.test(m[0]) && spans.length) spans[spans.length - 1][1] = e;
      else spans.push([s, e]);
    }
    // A verse that starts with a lone mark keeps it with its first word.
    if (spans.length > 1 && !HAS_LETTER.test(text.slice(spans[0][0], spans[0][1]))) {
      spans[1][0] = spans[0][0];
      spans.shift();
    }
    spans.forEach(([s, e], i) => {
      const last = i === spans.length - 1;
      const { weight, ends, brk } = weightOf(text.slice(s, e), last);
      tokens.push({ verse: vi, s, e, weight, start: sentenceNext, brk });
      sentenceNext = ends || last;
    });
  });
  return tokens;
}

/** Milliseconds a word stays at this speed. */
export const delayOf = (t: Token, wpm: number) => Math.round((60000 / wpm) * t.weight);

/** Start of the sentence holding word i (or of the one before, when already at its first words). */
export function sentenceBack(tokens: Token[], i: number): number {
  let j = i;
  while (j > 0 && !tokens[j].start) j--;
  if (i - j <= 1 && j > 0) {
    j--;
    while (j > 0 && !tokens[j].start) j--;
  }
  return j;
}

export function sentenceForward(tokens: Token[], i: number): number {
  let j = i + 1;
  while (j < tokens.length && !tokens[j].start) j++;
  return Math.min(j, tokens.length - 1);
}

/* ---------------- pacing (the Dec 23 refresh, hub 2b39107e) ---------------- */

/**
 * A gentle start: the first words after Play (or after a pause) stay a little longer, so the eye finds the place
 * before the chosen speed takes over (1.6x, 1.4x, 1.25x, 1.1x, then the speed itself).
 */
export const RAMP = [1.6, 1.4, 1.25, 1.1] as const;
export const rampFactor = (shownSincePlay: number) => RAMP[shownSincePlay] ?? 1;

/** Phrases, for the still (non-flashing) way of reading: at most this many words lit at once. */
export const PHRASE_MAX = 4;

/**
 * The last word of the phrase that starts at word i: it runs to a clause or sentence end, the end of the verse, or
 * PHRASE_MAX words, whichever comes first. Never crosses into the next verse.
 */
export function phraseEnd(tokens: Token[], i: number, max = PHRASE_MAX): number {
  if (i < 0 || i >= tokens.length) return i;
  let j = i;
  while (j - i + 1 < max && !tokens[j].brk && j + 1 < tokens.length && tokens[j + 1].verse === tokens[i].verse) j++;
  return j;
}

/**
 * How long words from..to (inclusive) stay on screen, in ms: each word its share of the chosen speed (scaled by the
 * chapter's mean weight, so the average pace is the speed asked for), never under `floor`, times the gentle-start
 * factor for the step.
 */
export function stepMs(tokens: Token[], from: number, to: number, wpm: number, mean: number, floor: number, ramp = 1): number {
  let ms = 0;
  for (let k = from; k <= to && k < tokens.length; k++) ms += Math.max(floor, delayOf(tokens[k], wpm) / (mean || 1));
  return ms * ramp;
}

/** Speed steps for the − and + buttons (and the ↓ ↑ keys): 25 at a time up to 600, then 50. */
export function stepWpm(wpm: number, dir: 1 | -1, min = 60, max = 1500): number {
  const size = (dir > 0 ? wpm >= 600 : wpm > 600) ? 50 : 25;
  const next = dir > 0 ? Math.floor(wpm / size) * size + size : Math.ceil(wpm / size) * size - size;
  return Math.max(min, Math.min(max, next));
}

/** The first word of a verse (by its place in the chapter's verse list), or 0 when it has no words. */
export function verseStartIndex(tokens: Token[], verse: number): number {
  const i = tokens.findIndex((t) => t.verse >= verse);
  return i < 0 ? 0 : i;
}

/* ---------------- links in (the reader's "Speed read this chapter") ---------------- */

export type SpeedPick = { work: string; version: string; book: string; chapter: number; verse?: string };

/** /speed-reader?r=<work>/<version>/<book>/<chapter> (and &at=<verse>): a chapter in a given version. */
export function speedReadHref(p: SpeedPick): string {
  const at = p.verse ? `&at=${encodeURIComponent(p.verse)}` : "";
  return `/speed-reader?r=${p.work}/${p.version}/${p.book}/${p.chapter}${at}`;
}

const ID = "[0-9a-z][0-9a-z_-]{0,99}";
const R_RULE = new RegExp(`^(${ID})/(${ID})/(${ID})/(\\d{1,4})$`);

/**
 * The page's own address: ?r=work/version/book/chapter (&at=verse), or the older ?ch=book.chapter (a Bible chapter,
 * Study lab "Try this"). Only the shape is checked here; the page checks the catalog. Null when neither is there.
 */
export function parseSpeedRead(search: string): SpeedPick | null {
  const q = new URLSearchParams(search);
  const r = R_RULE.exec(q.get("r") ?? "");
  const at = q.get("at");
  const verse = at && /^[0-9a-z.:-]{1,12}$/i.test(at) ? at : undefined;
  if (r) return { work: r[1], version: r[2], book: r[3], chapter: Number(r[4]), ...(verse ? { verse } : {}) };
  const ch = /^([0-9a-z]{3})\.(\d{1,3})$/.exec(q.get("ch") ?? "");
  if (ch) return { work: "bible", version: "", book: ch[1], chapter: Number(ch[2]) };
  return null;
}

let readable: Set<string> | null = null;
/** A work the Speed reader can show (on this site, with chapters and a version): where the reader offers it. */
export function speedReadable(work: string): boolean {
  if (!readable) readable = new Set(workGroups().flatMap((g) => g.works.map((w) => w.id)));
  return readable.has(work);
}

export type WorkGroup = { shelf: string; works: { id: string; name: string; collection: string }[] };

/** The works on this site that have chapters to read, grouped by tradition like the library shelves. */
export function workGroups(): WorkGroup[] {
  const names = new Map(catalog.works.map((w) => [w.id, w.name]));
  const seen = new Set<string>();
  const groups: WorkGroup[] = [];
  for (const r of scriptureShelves) {
    const g: WorkGroup = { shelf: r.name, works: [] };
    for (const c of r.collections)
      for (const it of c.items) {
        const w = it.work;
        if (!w || seen.has(w) || !it.chapters || it.status === "coming-soon" || sideOfWork(w) !== "scriptures") continue;
        if (!booksOfWork(w).length || !versionsForWork(w).length) continue;
        seen.add(w);
        g.works.push({ id: w, name: names.get(w) ?? it.name, collection: c.name });
      }
    if (g.works.length) groups.push(g);
  }
  return groups;
}

/** A work's versions, its usual ones first. */
export function versionsInOrder(work: string): Version[] {
  const all = versionsForWork(work);
  const first = DEFAULT_VERSIONS[work] ?? [];
  const rank = (v: Version) => {
    const i = first.indexOf(v.id);
    return i < 0 ? first.length : i;
  };
  return all.map((v, i) => ({ v, i })).sort((a, b) => rank(a.v) - rank(b.v) || a.i - b.i).map((x) => x.v);
}
