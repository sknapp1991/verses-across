/**
 * Strong's numbers for the Berean Standard Bible (bsb), from the publisher's own translation tables: every Hebrew /
 * Greek word of the source text with its Strong's number and the BSB English that renders it, in English order.
 *
 *   npx tsx scripts/build-bsb-strongs.ts [--report]   data/raw/bsb-official/bsb_tables.tsv → data/strongs/bsb/<book>.json
 *   then: npx tsx scripts/test-strongs-key.mts --only bsb   (and `npm run pack` copies it to public/strongs)
 *
 * Source: https://bereanbible.com/bsb_tables.tsv (linked as "BSB Translation Tables" on https://berean.bible/downloads.htm,
 * fetched Dec 28 2026, 3rd printing). The terms page (https://berean.bible/terms.htm, "Clarification 12-1-26"): "All files
 * offered for download via BereanBible.com [...] are dedicated to the public domain. This includes (but is not limited
 * to) audio files, outlines, study resources, texts, ebooks, and translation tables."
 *
 * The tables are the publisher's tagging, not a machine alignment, so bsb is in TAGGED and not in APPROX
 * (src/lib/strongs.ts). Their English is checked word for word against our verse text (data/texts/bible/bsb, from the
 * same printing's bsb.txt); every tag is then placed with the reader's own spans() and the share placed is printed.
 *
 * How a table row becomes a tag ([surface, ...numbers], the format of scripts/build-strongs.ts):
 *   - the row's English ("BSB version") with the table's marks taken off: [supplied words] and {implied words} keep
 *     their words (our text shows them plainly), HTML and the Psalm verse-number links are dropped, and punctuation
 *     at either end is trimmed ("(that is" → "that is");
 *   - a leading "the", "a", "an" or "and" in a longer phrase is left off ("And God" → God, "the heavens" → heavens):
 *     Hebrew prefixes and the article have no number of their own, so the number belongs to the word after them;
 *   - a lone "the", "a" or "an", or the Greek article (G3588) rendered only by little words ("of the"), is left
 *     untagged, as in the KJV's tagging;
 *   - a lone English function word ("and", "to", "of", ...) keeps a number only if Strong's lists that word among the
 *     KJV's renderings of it (scripts/strongs-usage.ts);
 *   - H853, the object marker, never carries English (the tables give it the pronoun of its suffix, "them", or a
 *     supplied verb, Gen 1:16 "He made"; the KJV's tagging never uses it): those rows give no tag;
 *   - " - " (a word left untranslated) gives no tag;
 *   - " . . . " (a word whose sense is folded into the English before it: "separate . . ." for בֵּין) adds its number
 *     to the tag before it, but only if that tag is the English just before (not when a row in between was left
 *     untagged); "vvv" (a word whose English comes with the next one: μή + "shall not perish") adds its number to the
 *     very next English, or to nothing if that is left untagged. H853 and G3588 (the article) are never added this way.
 *     The row's own number always comes first.
 *   - every tag is then checked against the reader: each row's words are followed through our verse, and a tag that
 *     the reader's spans() would put on another occurrence of its word (spans() searches from the last tag, so after an
 *     untagged "for" or "you" a later tagged one can land on it) is left out; the build prints how many.
 * Numbers missing from our lexicon (data/lexicon/strongs.json) are left out and counted.
 */
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { spans, type Tag } from "../src/lib/strongs";
import { canon, STOP_WORDS, usageHeads } from "./strongs-usage";

const ROOT = path.resolve(import.meta.dirname, "..");
const TSV = path.join(ROOT, "data", "raw", "bsb-official", "bsb_tables.tsv");
const OUT = path.join(ROOT, "data", "strongs", "bsb");
const TEXTS = path.join(ROOT, "data", "texts", "bible", "bsb");
const LEX_FILE = path.join(ROOT, "data", "lexicon", "strongs.json");

/** The tables' book order (as bsb.txt; scripts/import-ebible.ts BSB_BOOKS). */
const BOOKS = (
  "gen exo lev num deu jos jdg rut 1sa 2sa 1ki 2ki 1ch 2ch ezr neh est job psa pro ecc sng isa jer lam ezk dan hos " +
  "jol amo oba jon mic nam hab zep hag zec mal mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit " +
  "phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev"
).split(" ");

/** Columns of bsb_tables.tsv (checked against the header row). */
const COL = { strHeb: 10, strGrk: 11, verseId: 12, eng: 18 } as const;
const HEADER = { 10: "Str Heb", 11: "Str Grk", 12: "VerseId", 18: " BSB version " } as Record<number, string>;

const ARTICLE = new Set(["the", "a", "an"]);
const LEADING = new Set(["the", "a", "an", "and"]);

type Row = { eng: string; num: string | null };

/** The English of a row, the table's marks taken off; "" if it has no words. */
export function cleanEnglish(raw: string): string {
  let s = raw
    .replace(/<span class=\|reftext\|>[\s\S]*?<\/span>/g, " ") // Psalm titles: the link that numbers verse 1
    .replace(/<[^>]*>/g, " ")
    .replace(/\bvvv\b/g, " ")
    .replace(/[[\]{}]/g, "")
    .replace(/\s+/g, " ")
    // the tables space punctuation off the words ("No, ” he said", "he — Jerubbaal"); our text closes it up
    .replace(/\s+([,;:.!?”’)—–])/g, "$1")
    .replace(/([“‘(—–])\s+/g, "$1")
    .trim();
  s = s.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  const words = s.split(" ");
  while (words.length > 1 && LEADING.has(words[0].toLowerCase())) words.shift();
  return words.join(" ").replace(/^[^\p{L}\p{N}]+/u, ""); // "and “Praise" → Praise
}

/** Numbers with no English of their own: never added to another word's tag (H853 the object marker, G3588 the article). */
const PARTICLES = new Set(["H853", "G3588"]);
const DOTS = /^[^\p{L}\p{N}]*\.\s?\.\s?\.[^\p{L}\p{N}]*$/u;

/** One verse's rows → tags (see the header), and for each tag the index of the row it came from. */
export function verseTags(rows: Row[], lex: Record<string, { kjv?: string }>, unknown: Map<string, number>): { tags: Tag[]; rowOf: number[] } {
  const out: Tag[] = [];
  const rowOf: number[] = [];
  let carry: string[] = []; // "vvv" numbers waiting for the very next English
  let lastRow = -1; // the row the last tag came from
  let gap = false; // a row with English has been left untagged since that tag (". . ." must not jump it)
  const known = (n: string | null) => {
    if (!n) return null;
    if (lex[n]) return n;
    unknown.set(n, (unknown.get(n) ?? 0) + 1);
    return null;
  };
  rows.forEach((r, i) => {
    const raw = r.eng.trim();
    if (raw === "-" || raw === "") return; // an untranslated word, or a blank row: no English moves
    const num = known(r.num);
    if (DOTS.test(raw)) {
      // folded into the English just before: only if that English is the last tag
      if (num && !PARTICLES.has(num) && lastRow >= 0 && !gap && !out[out.length - 1].includes(num)) out[out.length - 1].push(num);
      return;
    }
    const surface = cleanEnglish(raw);
    if (!surface) {
      carry = num && /\bvvv\b/.test(raw) && !PARTICLES.has(num) ? [...carry, num] : carry;
      return;
    }
    const waiting = carry;
    carry = []; // a "vvv" number goes to this English or nowhere
    const keep = (() => {
      if (!num || num === "H853") return null; // H853 has no English of its own (the KJV never tags it either)
      const lone = surface.includes(" ") ? null : surface.toLowerCase();
      let nums = [num, ...waiting.filter((n) => n !== num)];
      if (lone && ARTICLE.has(lone)) return null;
      // the Greek article rendered only by little words ("of the", "to the"): untagged, like a lone "the"
      if (num === "G3588" && surface.toLowerCase().split(" ").every((w) => ARTICLE.has(w) || STOP_WORDS.includes(w))) return null;
      if (lone && STOP_WORDS.includes(lone)) {
        nums = nums.filter((n) => usageHeads(n, lex).has(canon(lone)));
        if (!nums.length) return null;
      }
      return nums;
    })();
    if (!keep) {
      gap = true;
      return;
    }
    out.push([surface, ...keep] as Tag);
    rowOf.push(i);
    lastRow = i;
    gap = false;
  });
  return { tags: out, rowOf };
}

/** Words and where each starts (letters and digits; "God’s" is God + s), the tokens both sides are compared in. */
export function tokens(t: string) {
  return [...t.matchAll(/[\p{L}\p{N}]+/gu)].map((m) => ({ w: m[0].toLowerCase(), at: m.index! }));
}

/** A row's English words, the table's marks taken off (no leading-word trim). */
const rowWords = (eng: string) => {
  const e = eng.trim();
  if (!e || e === "-" || DOTS.test(e)) return [];
  return tokens(e.replace(/<span class=\|reftext\|>[\s\S]*?<\/span>/g, " ").replace(/<[^>]*>/g, " ").replace(/\bvvv\b/g, " ")).map((x) => x.w);
};

/**
 * Where each tag truly belongs in our verse (from its row's own words, followed through the verse in order), against
 * where the reader's spans() puts it. Returns, per tag, the true start (or -1 if its row can't be followed) and spans()'s
 * start (or -1 if not placed). spans() searches each surface from the end of the last one, so after a row left
 * untagged ("and" = H853) a later tag with the same word can land on the earlier one.
 */
export function placement(text: string, rows: Row[], tags: Tag[], rowOf: number[]) {
  const ours = tokens(text);
  const startOfRow = new Map<number, number[]>(); // row → indexes of its words in ours
  let j = 0;
  rows.forEach((r, i) => {
    const idx: number[] = [];
    for (const w of rowWords(r.eng)) {
      let k = j;
      while (k < ours.length && ours[k].w !== w) k++;
      if (k === ours.length) return; // not followable (the two verses that differ)
      idx.push(k);
      j = k + 1;
    }
    startOfRow.set(i, idx);
  });
  const truth = tags.map((t, n) => {
    const idx = startOfRow.get(rowOf[n]);
    const k = tokens(t[0]).length;
    if (!idx || idx.length < k) return -1;
    return ours[idx[idx.length - k]].at;
  });
  const got: number[] = [];
  let pos = 0;
  for (let n = 0; n < tags.length; n++) {
    // spans() on the prefix, one tag at a time (the reader's own matching)
    const s = spans(text, tags.slice(0, n + 1));
    const last = s[s.length - 1];
    if (s.length && last.end > pos && (n === 0 || s.length > got.filter((g) => g >= 0).length)) {
      got.push(last.start);
      pos = last.end;
    } else got.push(-1);
  }
  return { truth, got };
}

const words = (t: string) => (t.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(" ");

async function main() {
  const lex: Record<string, { kjv?: string }> = JSON.parse(await readFile(LEX_FILE, "utf8"));
  const lines = (await readFile(TSV, "utf8")).split("\n");
  const head = lines[0].replace(/\r$/, "").split("\t");
  for (const [i, name] of Object.entries(HEADER))
    if (head[Number(i)] !== name) throw new Error(`bsb_tables.tsv: column ${i} is "${head[Number(i)]}", expected "${name}" (has the layout changed?)`);

  // Rows by verse, in the tables' (English) order.
  const names: string[] = [];
  const verses = new Map<string, { book: string; key: string; rows: Row[] }>();
  let cur: { book: string; key: string; rows: Row[] } | null = null;
  for (const line of lines.slice(1)) {
    const f = line.replace(/\r$/, "").split("\t");
    if (f.length < 23) continue;
    if (f[COL.verseId]) {
      const m = /^(.+) (\d+):(\d+)$/.exec(f[COL.verseId]);
      if (!m) throw new Error(`bsb_tables.tsv: bad verse id "${f[COL.verseId]}"`);
      if (names[names.length - 1] !== m[1]) names.push(m[1]);
      const book = BOOKS[names.length - 1];
      if (!book) throw new Error(`bsb_tables.tsv: more than ${BOOKS.length} books`);
      cur = { book, key: `${m[2]}:${m[3]}`, rows: [] };
      verses.set(`${book} ${cur.key}`, cur);
    }
    if (!cur) continue;
    const h = f[COL.strHeb].trim();
    const g = f[COL.strGrk].trim();
    cur.rows.push({ eng: f[COL.eng], num: h ? `H${Number(h)}` : g ? `G${Number(g)}` : null });
  }
  if (names.length !== 66 || names[0] !== "Genesis" || names[65] !== "Revelation") throw new Error(`bsb_tables.tsv: ${names.length} books (${names[0]}–${names[names.length - 1]})`);

  // Our text, for the word-for-word check and the placement measure.
  const text = new Map<string, string>();
  for (const book of BOOKS)
    for (const f of await readdir(path.join(TEXTS, book))) {
      const c = JSON.parse(await readFile(path.join(TEXTS, book, f), "utf8")) as { chapter: number; verses: { v: string; t: string }[] };
      for (const v of c.verses) if (v.t) text.set(`${book} ${c.chapter}:${v.v}`, v.t);
    }

  const unknown = new Map<string, number>();
  const byBook = new Map<string, [string, Tag[]][]>();
  let same = 0, differ = 0, notOurs = 0, tags = 0, placed = 0, tableWords = 0, tableWordsFound = 0;
  const differing: string[] = [];
  const unplaced: string[] = [];
  let wrongPlace = 0, unfollowed = 0, dropped = 0;
  const droppedPlaces: string[] = [];
  const wrongPlaces: string[] = [];
  for (const [id, v] of verses) {
    const ours = text.get(id);
    if (ours === undefined) {
      notOurs++; // a verse the translation leaves out (Matthew 17:21 ...): a gap in our text
      continue;
    }
    // Word-for-word: the tables' English, in order, against our verse.
    const theirs = v.rows.map((r) => r.eng.trim()).filter((e) => e && e !== "-" && !/^\.\s?\.\s?\.$/.test(e) && e !== "vvv").map((e) => e.replace(/<span class=\|reftext\|>[\s\S]*?<\/span>/g, " ").replace(/<[^>]*>/g, " ").replace(/\bvvv\b/g, " ")).join(" ");
    const tw = words(theirs).split(" ").filter(Boolean);
    const ow = words(ours).split(" ").filter(Boolean);
    if (tw.join(" ") === ow.join(" ")) same++;
    else {
      differ++;
      differing.push(id);
    }
    // words of the tables found in order in ours (a word-level match rate)
    let j = 0;
    for (const w of tw) {
      const k = ow.indexOf(w, j);
      if (k >= 0) {
        tableWordsFound++;
        j = k + 1;
      }
    }
    tableWords += tw.length;

    const { tags: list, rowOf } = verseTags(v.rows, lex, unknown);
    // A tag the reader would put on the wrong occurrence of its word is left out (rare: after an untagged row with
    // the same word); then the rest are checked again, since leaving one out can move the next.
    for (let round = 0; round < 5; round++) {
      const pl = placement(ours, v.rows, list, rowOf);
      const bad = pl.truth.map((t, n) => (t >= 0 && pl.got[n] !== t ? n : -1)).filter((n) => n >= 0);
      if (!bad.length) break;
      for (const n of bad.reverse()) {
        if (droppedPlaces.length < 12) droppedPlaces.push(`${id} “${list[n][0]}”`);
        dropped++;
        list.splice(n, 1);
        rowOf.splice(n, 1);
      }
    }
    tags += list.length;
    const pl = placement(ours, v.rows, list, rowOf);
    const got = pl.got.filter((g) => g >= 0).length;
    placed += got;
    if (got < list.length && unplaced.length < 40) unplaced.push(`${id} (${got}/${list.length})`);
    pl.truth.forEach((t, n) => {
      if (t < 0) unfollowed++;
      else if (pl.got[n] !== t) {
        wrongPlace++;
        if (wrongPlaces.length < 12) wrongPlaces.push(`${id} “${list[n][0]}” at ${pl.got[n]} not ${t}`);
      }
    });
    const b = byBook.get(v.book) ?? [];
    b.push([v.key, list]);
    byBook.set(v.book, b);
  }

  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  for (const [book, list] of byBook) {
    const body = list.filter(([, t]) => t.length).map(([k, t]) => `${JSON.stringify(k)}:${JSON.stringify(t)}`);
    await writeFile(path.join(OUT, `${book}.json`), `{\n${body.join(",\n")}\n}\n`);
  }

  const pct = (a: number, b: number) => `${((100 * a) / Math.max(1, b)).toFixed(2)}%`;
  console.log(`bsb: ${verses.size} verses in the tables, ${text.size} in our text (${notOurs} table verses are gaps in ours)`);
  console.log(`  word for word: ${same} of ${same + differ} verses identical (${pct(same, same + differ)}); table words found in order in ours ${tableWordsFound}/${tableWords} (${pct(tableWordsFound, tableWords)})`);
  if (differing.length) console.log(`  verses that differ: ${differing.join(", ")}`);
  console.log(`  ${tags} tags; placed in our text by spans(): ${placed} (${pct(placed, tags)})`);
  console.log(`  left out because the reader would put them on another occurrence of their word: ${dropped}${droppedPlaces.length ? ` (${droppedPlaces.join(", ")})` : ""}`);
  console.log(`  placed on the wrong occurrence of their word: ${wrongPlace}${wrongPlaces.length ? ` (e.g. ${wrongPlaces.join("; ")})` : ""}; rows not followable ${unfollowed}`);
  if (unplaced.length && process.argv.includes("--report")) console.log(`  not all placed: ${unplaced.join(", ")}`);
  if (unknown.size) console.log(`  numbers not in the lexicon (left out): ${[...unknown].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([n, c]) => `${n}×${c}`).join(" ")}`);
  console.log(`wrote ${path.relative(ROOT, OUT)}/ (${byBook.size} books)`);
}

const isMain = !!process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename ?? "");
if (isMain)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
