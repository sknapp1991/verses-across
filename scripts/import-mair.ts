/**
 * A. W. Mair & G. R. Mair, "Callimachus, Hymns and Epigrams; Lycophron; Aratus" (Loeb Classical Library, London:
 * Heinemann / New York: Putnam, 1921; public domain in the US): the English translations only, as three works.
 *
 *   callimachus / mair-call  Hymns I–VI (a chapter each), then the Epigrams (one chapter, verse = epigram)
 *   alexandra   / mair-lyc   Lycophron's Alexandra, chapters of ~125 lines at paragraph breaks; Mair's one-line
 *                            preface ("The speaker is a slave …") is verse 1 of chapter 1, unlabelled
 *   phaenomena  / mair-ar    Aratus' Phaenomena, the same; the weather signs (line 733 on) start a new chapter
 *
 * Source: the archive.org scan callimachuslycop00calluoft (University of Toronto copy), data/raw/aratus-mair/ (git-
 * ignored). The text is the scan's own OCR layer, read with PyMuPDF so that every line keeps its place on the page:
 * Loeb sets the Greek on the left page and the English on the right, so only the right-hand (English) pages are read,
 * and the place of a line tells running head, paragraph indent and footnote apart. Left out: the Greek, the
 * introductions, the fragments (the Aitia, Hecale, Iambi etc. are scraps quoted by later writers, not continuous
 * text), the index, running heads, page numbers, and the translators' footnotes (they run across both pages of a
 * spread, mixed with the Greek apparatus and Greek quotations, so they could not be separated reliably) with their
 * marks in the text.
 *
 * Verse = paragraph (Callimachus' hymns, Alexandra, Phaenomena) or epigram. In the Alexandra and the Phaenomena each
 * paragraph is labelled (Verse `n`) with the Greek line it starts at: the Greek lines on the facing left pages are
 * counted and checked against the printed line numbers in their margin, and Loeb starts a paragraph in the English
 * where it starts one in the Greek, so the paragraph starts of the two sides are paired in order (see `label`).
 *
 * Cleaning: line-break hyphens resolved against the book's own words and a word list; the note marks (read by the OCR
 * as almost any sign, a digit, a Greek letter, a quote or a stop) taken out by rule, with the doubtful kinds settled
 * case by case on the page images (APOS, MARK_Q, quotes); OCR slips in RAW_FIXES / FIXES, each checked on the image
 * and each required to match. Every unknown word is listed with --report; nothing is written unless all checks pass.
 *
 *   npx tsx scripts/import-mair.ts [--lines saved-lines.json] [--report report.txt] [--align]
 */
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

const RAW = path.join(ROOT, "data", "raw", "aratus-mair");
const PDF = path.join(RAW, "callimachuslycop00calluoft.pdf");

/** [x0, x1, y0, height, text] — one text line of the scan's OCR layer, as PyMuPDF reports it. */
type Line = [number, number, number, number, string];

/**
 * The scan's text layer, page by page (PDF page index → lines). PyMuPDF does the reading; this is the only Python,
 * run isolated (-I) since the PDF is downloaded data. `--lines <file>` reuses a saved copy (the read takes ~40 s).
 */
const PY = `
import fitz,sys,json
d=fitz.open(sys.argv[1])
out={}
for i in range(46,630):
  L=[]
  for b in d[i].get_text('dict')['blocks']:
    for l in b.get('lines',[]):
      s=' '.join(x['text'].strip() for x in l['spans'] if x['text'].strip())
      if s: L.append([round(l['bbox'][0],1),round(l['bbox'][2],1),round(l['bbox'][1],1),round(l['bbox'][3]-l['bbox'][1],1),s])
  out[i]=L
sys.stdout.buffer.write(json.dumps(out,ensure_ascii=False).encode('utf-8'))
`;
function loadLines(): Record<string, Line[]> {
  const at = process.argv.indexOf("--lines");
  if (at > 0) return JSON.parse(readFileSync(process.argv[at + 1], "utf8"));
  const r = spawnSync("python", ["-I", "-W", "ignore", "-c", PY, PDF], { maxBuffer: 64 << 20, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`mair: python failed: ${r.stderr}`);
  return JSON.parse(r.stdout);
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Page layout                                                                                                        */
/* ------------------------------------------------------------------------------------------------------------------ */

/** One printed line: the OCR pieces at the same height joined left to right. */
type Row = { x: number; x1: number; y: number; h: number; t: string };
function rows(lines: Line[], keepMargin = false): Row[] {
  const out: (Row & { parts: Line[] })[] = [];
  // Lines under 6 points high are the OCR's reading of Greek accents; specks in the right margin (x >= 243) go too.
  for (const l of [...lines].filter((l) => l[3] >= 6 && (keepMargin || l[0] < 243)).sort((a, b) => a[2] - b[2] || a[0] - b[0])) {
    const last = out[out.length - 1];
    if (last && Math.abs(last.y - l[2]) < 3.5) last.parts.push(l);
    else out.push({ x: 0, x1: 0, y: l[2], h: 0, t: "", parts: [l] });
  }
  return out.map((r) => {
    r.parts.sort((a, b) => a[0] - b[0]);
    return { x: r.parts[0][0], x1: Math.max(...r.parts.map((p) => p[1])), y: r.y, h: Math.max(...r.parts.map((p) => p[3])), t: r.parts.map((p) => p[4]).join(" ") };
  });
}

/**
 * Where the notes begin, for the pages where the measure in `body` is wrong (each checked on the page image): the
 * first note row's opening words, or "" for a page with no notes.
 */
/** Pages whose note cut is close under the text at a row with no note mark (see `body`), checked on the image. */
const CUT_READ = new Set<number>([48, 118, 436, 606]);

const FOOT: Record<number, string> = {
  112: "They became rebellious",
  142: "~ Ὁ Unknown",
  // Phaenomena 832 f.: a short row ("often fade …") after a wide step looked like the start of the notes.
  458: "Fervere.",
  // The epigrams: short pieces between wide gaps fool the measure, so every page is set here.
  148: "was called Hyrrhadius",
  150: "« Quoted Diog",
  152: "water. Then it turns over",
  154: "« Strabo xiv. 638",
  156: "may perhaps infer",
  158: "3. Others, taking",
  160: "known as βόες",
  162: "« Cp. A.P. vii. 496",
  164: "@ A.P. vii. 471",
  166: "quoted from",
  168: "Echo is the companion",
  170: "> Of. Theocr. ii. 89",
  172: "@ Proverbial",
  174: "πρῶτος διατάξαι",
  176: "kal μή; ibid.",
  178: "of love has burnt out",
  180: "Panemos occurs",
  182: "(2) Since Bernhardy",
  184: "84. 2, Suid.",
  186: "Idylls is supported",
  188: "So she is called Inachis",
  190: "retation was given",
  192: "α This is a",
  402: "est fabricarier",
  // A blank space, then the margin title "WEATHER SIGNS" (the second part of the poem begins); no notes.
  448: "",
};

/** Titles over the text on a work's or a hymn's first page, and running heads (the epigram numbers stay). */
const TITLE = /HYMN|[.,]\s*[—-]+\s*(TO|Τὸ|ON)\s|PHAENOMENA|LYCOPHRON|ALEXANDRA|EPIGRAMS|CALLIMACHUS/;

/**
 * An English page → its translation rows. Cut away: the running head and any titles over the text; the page number;
 * the footnotes at the foot. The notes are set in smaller type, closer together: they start after a gap of 1.08+ times
 * the page's line pitch P, and at least two of the next three line steps are under 0.885 P (a last text row above the
 * notes also sees close rows below it, but its own next step is wide). A gap of 1.5 P low on the page also starts the
 * notes. FOOT overrides. `indent` = the row starts a paragraph (set in from the page's margin).
 */
type BodyRow = Row & { indent: boolean; page: number };
/** For the djvu check (`checkDjvu`): the rows cut as running heads, and each page's first note row. */
const rowKey = (t: string) => t.normalize("NFD").toLowerCase().replace(/[^a-z]/g, "").slice(0, 24);
const offRows = new Set<string>();
const noteStarts = new Map<string, [number, string]>();
function body(page: number, all: Record<string, Line[]>): BodyRow[] {
  // The page number ("103", OCR noise before it as in "2G 449") is the last row, at the foot.
  const R = rows(all[page]).filter((r, k, a) => !(k === a.length - 1 && r.y > 360 && /^\S{0,3} ?\d+$/.test(r.t.trim())));
  let start = 0;
  while (start < R.length && start < 4 && TITLE.test(R[start].t) && !/[a-z]/.test(R[start].t)) start++;
  const sp = R.slice(start + 1).filter((r) => r.y < 250).map((r, j, a) => (j ? r.y - a[j - 1].y : 0)).slice(1).sort((x, y) => x - y);
  const P = sp.length > 4 ? sp[Math.floor(sp.length / 2)] : 9.7;
  let end = R.length;
  const cut = FOOT[page];
  if (cut !== undefined) {
    end = cut === "" ? R.length : R.findIndex((r) => r.t.startsWith(cut));
    if (end < 0) throw new Error(`mair: FOOT row not found on page ${page}: ${cut}`);
  } else
    for (let k = start + 1; k < R.length; k++) {
      const gap = R[k].y - R[k - 1].y;
      if (gap < 1.08 * P) continue;
      const next = R.slice(k, k + 4).map((r, j, a) => (j ? r.y - a[j - 1].y : 0)).slice(1);
      const tight = next.filter((x) => x < 0.885 * P).length;
      const close = next.length >= 3 ? tight >= 2 : next.length === 2 ? next[0] + next[1] < 1.77 * P : next.length === 1 && next[0] < 0.85 * P;
      if (close && next[0] >= 1.08 * P) continue;
      if (close || (gap >= 1.5 * P && R[k].y > 280) || (next.length === 0 && R[k].h <= 8.5)) {
        end = k;
        break;
      }
    }
  const B = R.slice(start, end);
  for (const r of R.slice(0, start)) offRows.add(rowKey(r.t));
  if (end < R.length) {
    const first = R.slice(end).find((r) => rowKey(r.t)) ?? R[end];
    noteStarts.set(rowKey(first.t), [page, first.t]);
    // A note cut close under the text, on a row with no note mark in front, could be text: each such page is read.
    const step = (R[end].y - R[end - 1].y) / P;
    if (cut === undefined && step < 1.3 && !/^\S{1,2}\s|^[^A-Za-z]/.test(R[end].t) && !CUT_READ.has(page))
      errors.push(`mair: page ${page}: notes cut ${step.toFixed(2)} lines under the text at an unmarked row: ${R[end].t.slice(0, 50)}`);
  }
  const xs = B.map((r) => r.x).sort((a, b) => a - b);
  const margin = xs[Math.floor(xs.length / 4)] ?? 0;
  return B.map((r, k) => {
    // A paragraph indent is ~12 points. A row set in only 4–8 points starts one when the OCR put a speck before its
    // first letter ("_These things …") and the row before ends a sentence (a note mark after it aside).
    const lead = /^[_‘'"“.,~\-|]\s?[A-Z“‘]/.test(r.t) && k > 0 && /[.!?:;”’]$/.test(B[k - 1].t.trim().replace(/[/*®¢@™°%|«»~#¥\d\s]+$/, ""));
    return { ...r, page, indent: r.x >= margin + 8 || (lead && r.x >= margin + 4) };
  });
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Paragraphs                                                                                                         */
/* ------------------------------------------------------------------------------------------------------------------ */

/** A paragraph as printed: its rows (text still raw), the page and height where it starts. */
type Para = { rows: string[]; page: number; y: number; head?: string };

/**
 * The English pages from..to (step 2) → paragraphs. A non-indented first row on a page continues the paragraph from
 * the page before. `epigrams`: a short centred row (x > 80) is an epigram's number (kept as `head` of the paragraph
 * after it); a lone mark under it ("4" beside "XIV.") is dropped.
 */
function paragraphs(all: Record<string, Line[]>, from: number, to: number, epigrams = false): Para[] {
  const out: Para[] = [];
  let head: string | undefined;
  for (let p = from; p <= to; p += 2)
    for (const r of body(p, all)) {
      if (epigrams && r.x > 80 && r.t.length <= 12) {
        if (r.x > 150 && r.t.length <= 3) continue;
        head = r.t;
        continue;
      }
      if (r.indent || !out.length || head) {
        out.push({ rows: [r.t], page: p, y: r.y, ...(head ? { head } : {}) });
        head = undefined;
      } else out[out.length - 1].rows.push(r.t);
    }
  return out;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Words: line-break hyphens, footnote marks                                                                         */
/* ------------------------------------------------------------------------------------------------------------------ */

/** English words: wordfreq's list (data/raw/words/wordfreq/en.tsv), and every word of the scan's English pages. */
let DICT: Set<string>;
const seen = new Map<string, number>();
const report: string[] = [];
/** Problems found on the way; reported (with --report) before the run fails. */
const errors: string[] = [];

/**
 * Line-break hyphens: "com-" + "panions" → "companions". A word broken at its own hyphen ("sea-" + "wheeling") keeps
 * it: the hyphen stays when the hyphenated form is printed elsewhere in the book (mid-line) and the joined form is
 * not, or when the joined form is no English word but both halves are; HYPHEN_KEEP / HYPHEN_JOIN settle the rest.
 */
const HYPHEN_KEEP = new Set<string>(["star-enwrought"]);
const HYPHEN_JOIN = new Set<string>([]);
function hyphen(a: string, b: string): string {
  const wa = /([A-Za-z]+)-$/.exec(a)?.[1] ?? "";
  const wb = /^[A-Za-z]+/.exec(b)?.[0] ?? "";
  const joined = (wa + wb).toLowerCase();
  const hyph = `${wa}-${wb}`.toLowerCase();
  let keep: boolean;
  if (HYPHEN_KEEP.has(hyph)) keep = true;
  else if (HYPHEN_JOIN.has(hyph)) keep = false;
  else if ((seen.get(hyph) ?? 0) > 0 && !(seen.get(joined) ?? 0)) keep = true;
  else if ((seen.get(joined) ?? 0) > 0 || DICT.has(joined)) keep = false;
  else if (DICT.has(wa.toLowerCase()) && DICT.has(wb.toLowerCase()) && wa.length > 2 && wb.length > 2) {
    keep = true;
    report.push(`HYPHEN kept (guess): ${wa}-${wb}`);
  } else {
    keep = false;
    report.push(`HYPHEN joined (guess): ${wa}${wb}`);
  }
  return keep ? `${a}${b}` : `${a.slice(0, -1)}${b}`;
}

/** Rows → one string: line-break hyphens resolved, rows joined by a space. */
function joinRows(rs: string[]): string {
  let s = "";
  for (const raw of rs) {
    const r = raw.trim();
    if (!s) s = r;
    else if (/[A-Za-z]-$/.test(s) && /^[a-z]/.test(r)) s = hyphen(s, r);
    else s += ` ${r}`;
  }
  return s;
}

/**
 * Footnote marks. Loeb marks a note with a small raised italic letter (a, b, c …) after the word; the OCR reads it as
 * almost anything: ® ¢ * @ ™ ° % / | « » ~ #, a digit, a Greek letter (ὁ ὃ ἢ ὦ α), a quotation mark, “?” or “!”.
 * Out go: those signs after a word or standing alone; a “ after a word (an opening quote cannot end a word); a ” or "
 * with no “ open in the paragraph; a ’ with no ‘ open, after a word not ending in s (after an s it may be a plural's
 * apostrophe: APOS decides); a ? (not a !) followed by a small letter, MARK_Q
 * excepted; a ? or ! after the word's own stop. Everything
 * removed is listed in --report.
 */
const JUNK = /[®©¢*@™°%/|«»~#¥<>§^+Ͱ-Ͽἀ-῿0-9]/g;
/** "word’ next" contexts (as OCR'd, marks before them already out) where ’ is a plural's apostrophe, not a mark. */
const APOS = new Set<string>([
  "gods’ own", "Muses’ birds,", "maidens’ quarters,", "horses’ necks,", "parents’ many", "lovers’ oaths", "Graces’ sake,",
  "Battus’ son", "days’ interval", "Atlas’ daughter’s®", "Tymphrestus’ crag", "Onchestus’ seat", "Tethys’ son,",
  "Cronos’ Sickle’s", "Linos’ hilly", "Fishes’ tails", "Ophiuchus’ bright",
]);
/**
 * Before a small letter, "!" is the translator's own (“also! thy”, “frying-pan! of”) and "?" is a mark; here the other
 * way round: a real question (“See’st thou not? the Delian palm”) or a mark read as "!" (“son! of Sisyphus”). Checked on
 * the page images.
 */
const MARK_Q = new Set<string>(["not? the", "are? and", "you? he", "come? how", "son! of"]);
const aposUsed = new Set<string>();
const qUsed = new Set<string>();

function unmark(s: string): string {
  // Dashes stand apart so that a mark before one ("Thenae'—for") ends its own token.
  const toks = s.replace(/—/g, " — ").split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let dq = 0;
  let sq = 0;
  for (let i = 0; i < toks.length; i++) {
    let w = toks[i];
    const next = toks[i + 1] ?? "";
    if (!/[A-Za-z]/.test(w)) {
      // no word: keep only real punctuation ("—", "“", ";", "("), drop the rest
      // The OCR read a few English words as Greek or digits: a lone "1" is "I" ("will 1 dwell", "if 1,"), a lone "Ὁ" or
      // "0" the vocative "O" ("“Ὁ youths", "Whom, Ὁ Saviour Zeus"); each such token was checked on the page image.
      if (/^(“?)(1|Ὁ|0)(,?)$/.test(w)) {
        const o = w.replace(/1/, "I").replace(/[Ὁ0]/, "O");
        report.push(`WORD read: ${w} → ${o} [${out.slice(-3).join(" ")} _ ${toks.slice(i + 1, i + 3).join(" ")}]`);
        w = o;
        out.push(w);
        if (w.startsWith("“")) dq++;
        continue;
      }
      const k = w.replace(JUNK, "").replace(/_/g, "").replace(/^\(\)$/, "");
      if (k !== w) report.push(`MARK alone: ${w} [${out.slice(-3).join(" ")} _ ${toks.slice(i + 1, i + 3).join(" ")}]`);
      if (!k) continue;
      w = k;
    } else {
      const m = /^([^A-Za-z]*)(.*[A-Za-zéëïöü])([^A-Za-zéëïöü]*)$/.exec(w)!;
      const [, pre1, core, sufRaw] = m;
      let pre = pre1;
      let suf = sufRaw;
      const pre0 = pre;
      pre = pre.replace(JUNK, "").replace(/_/g, "");
      if (pre !== pre0) report.push(`MARK before: ${w}`);
      const suf0 = suf;
      // "?!" is a mark read as "?" before the translator's "!" ("progeny?!"), "??" a mark after his "?"
      suf = suf.replace(JUNK, "").replace(/[“‘_]/g, "").replace(/\?!/g, "!").replace(/\?\?/g, "?");
      // ” / " closing nothing; ’ / ' closing nothing
      let s2 = "";
      for (const c of suf) {
        if (c === "”" || c === '"') {
          if (dq > 0) {
            dq--;
            s2 += "”";
          }
        } else if (c === "’" || c === "'") {
          if (sq > 0) {
            sq--;
            s2 += "’";
          } else if (!s2 && /s$/i.test(core)) {
            const ctx = `${core}’ ${next}`;
            if (APOS.has(ctx)) {
              aposUsed.add(ctx);
              s2 += "’";
            } else report.push(`APOS dropped: ${ctx} [${out.slice(-4).join(" ")}]`);
          }
        } else if (c === "?" || c === "!") {
          const ctx = `${core}${c} ${next}`;
          const small = /^[a-z]/.test(next);
          let keep: boolean;
          if (/[,.;:!?]$/.test(s2)) keep = false; // after the word's own stop ("Prophantus,? Lord")
          else if (!small) keep = true;
          else if (MARK_Q.has(ctx)) {
            keep = c !== "!";
            qUsed.add(ctx);
          }
          else keep = c === "!";
          if (keep) s2 += c;
          else report.push(`Q dropped: ${ctx} [${out.slice(-9).join(" ")}]`);
        } else s2 += c;
      }
      if (s2 !== suf0) report.push(`MARK after: ${w} → ${pre}${core}${s2}`);
      suf = s2;
      w = pre + core + suf;
    }
    // opening quotes counted as they come
    for (const c of w) {
      if (c === "“") dq++;
      if (c === "‘") sq++;
    }
    if (/^"/.test(w)) dq++;
    out.push(w);
  }
  return out.join(" ").replace(/ — /g, "—").replace(/ —$/, "—");
}

/** Typesetting spaces out: "upon the race ;" → "upon the race;", "“ Dear" → "“Dear". */
const tidy = (s: string) =>
  s
    .replace(/'/g, "’") // the OCR's straight apostrophe ("sister's"), as elsewhere
    .replace(/\s+([;:!?,.])/g, "$1")
    // specks and marks read as stops or letters beside the translator's own stops
    .replace(/([,;:.])\d+(?=[A-Za-z])/g, "$1 ") // "punisher,4that"
    .replace(/([,;:])[a-z](?=\s)/g, "$1") // "Tropaea,f and"
    .replace(/([A-Za-z])[~_*/]+-?(?=[a-z])/g, "$1 ") // a mark with the spaces lost: "at*him", "Curetes*-a war-dance"
    .replace(/([a-z])\.(?=[a-z])/g, "$1 ") // "not.be", "his.nine"
    .replace(/([,;:?!])\.(?=\s*[A-Za-z“‘])/g, "$1 ") // "lair;.and", "haven?.What", "Sterope,. Taygete", "lie?. “Cretans"
    .replace(/(?<=[a-z]{2})\.\s+(?=[a-z]{2})/g, " ") // a mark at a row's end read as a stop: "to. him the minstrel"
    .replace(/[,;:]\.$/, ".") // "the Danaans,." at the end
    .replace(/\.[,:;]/g, ".") // "jaws.:"
    .replace(/(?<!\.)\.\.(?!\.)/g, ".") // "Neriton.."
    .replace(/ [b-hj-z]$/, "") // a mark after the last word ("raindrops. g")
    .replace(/^[.,]\s*/, "") // a speck before the first word (".O, me unhappy")
    .replace(/([“‘(\[])\s+/g, "$1")
    .replace(/\s+([”’)\]])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();

/**
 * OCR slips, [as OCR'd (after marks and spacing are tidied), as printed], each checked against the page images.
 * Applied to the paragraph text; each must be used.
 */
const FIXES: [string, string][] = [
  // note marks read as signs the rules cannot tell from print: "Twinsᵇ;" → "Twins?;", "Lusaᵗ to" → "Lusa’ to"
  ["Phrygian’ oak", "Phrygian oak"],
  ["Lusa’ to", "Lusa to"],
  ["Charioteer’ and", "Charioteer and"],
  ["one’ of the pair", "one of the pair"],
  ["in: the low meadows", "in the low meadows"],
  ["cycles of, the bright", "cycles of the bright"],
  ["but: they all", "but they all"],
  ["Twins?;", "Twins;"],
  ["mother?: self-hurled", "mother: self-hurled"],
  ["a! new month", "a new month"],
  ["and-every one", "and every one"],
  ["or-if someone", "or if someone"],
  ["it is-to look", "it is to look"],
  ["space in-the white", "space in the white"],
  ["exits-of the mesh", "exits of the mesh"],
  // a stop and its mark read as one sign (".ᶠ" → "," or nothing)
  ["dread snake And", "dread snake. And"],
  ["to the eyes Yet", "to the eyes. Yet"],
  ["of the Bow For", "of the Bow. For"],
  ["of the scales But", "of the scales. But"],
  ["fare together at their rising", "fare together at their rising."],
  ["the other horn, the East,", "the other horn, the East."],
  ["brothels of barbarians,", "brothels of barbarians."],
  // the closing quote after "corn." (OCR ’’ / ’, dropped as unopened)
  ["of corn. As the Basket", "of corn.” As the Basket"],
  ["of corn. And as the four", "of corn.” And as the four"],
  // the "?" lost to the mark rule (only the stray "." after "shalt" was a mark)
  ["this grievous way hence shalt thou", "this grievous way? hence shalt thou"],
  // the large first letters of a poem, misread
  ["Art libations to Zeus", "At libations to Zeus"],
  ["Wuart time or when", "What time or when"],
  ["Aut ye that are companions", "All ye that are companions"],
  ["Aut will I tell truly", "All will I tell truly"],
  ["QTo thee, O Lord", "To thee, O Lord"],
  // diaereses (ë, ö, ü) that the OCR read as other letters; Mair's English prints no acute accents (é is made ë below)
  ["Boëtes", "Boötes"],
  ["Bodtes", "Boötes"],
  ["Hydrochous", "Hydrochoüs"],
  ["Ptoën", "Ptoön"],
  ["Pto6n", "Ptoön"],
  ["Coeiis", "Coeüs"],
  ["Hydrochoiis", "Hydrochoüs"],
  ["Hëtion of Amphipolis", "Eëtion of Amphipolis"],
  ["Hzë Paeëon", "Hië Paeëon"],
  ["Mië, Hië, Paeëon", "Hië, Hië, Paeëon"],
  ["Say ye Hie! Hië!", "Say ye Hië! Hië!"],
  ["bëen", "been"],
  ["grëy", "grey"],
  ["thëir", "their"],
  ["thë ", "the "],
  // letters and words
  ["Hileithyia", "Eileithyia"],
  ["EKuryampus", "Euryampus"],
  ["D»ymnius", "Drymnius"],
  ["MHyrrhas", "Hyrrhas"],
  ["What haven? Whatcity?", "What haven? What city?"],
  ["Triopas-and", "Triopas and"],
  ["bya brazensword", "by a brazen sword"],
  ["thefend of the earth a is", "the end of the earth is"],
  ["travailof-untimely=birth", "travail of untimely birth"],
  ["which, x marked", "which, if marked"],
  ["when cast-.out", "when cast out"],
  ["Give us goodness and weal,", "Give us goodness and weal."],
  ["shall come Get us", "shall come upon us"],
  ["this image Bites Do", "this image here. Do"],
  ["shipwrecked stranger Leontichus", "shipwrecked stranger? Leontichus"], // "?c" read as "ὃ"
  ["{All about my grave", "[All about my grave"],
  ["\"Tis the tomb", "’Tis the tomb"],
  ["even ‘archon and Tyrsenus", "even Tarchon and Tyrsenus"],
  ["or he hath had a fall from his ear, or “he is", "or “he hath had a fall from his car,” or “he is"], // ” lost, "ear"
  ["in winter. “Three parts", "in winter. Three parts"],
  ["when he ‘brings from", "when he brings from"],
  ["two ‘shrines", "two shrines"],
  ["the great serpent” dead", "the great serpent dead"],
  ["bear vans” full of gold", "bear vans full of gold"],
  ["the light o’love", "the light o’ love"],
  ["but,thou sittest", "but thou sittest"],
  ["of’Temenus", "of Temenus"],
  ["many Aristaeus P—", "many Aristaeus?—"],
  ["sullen bul! that", "sullen bull that"],
  ["fire-breathing bulis", "fire-breathing bulls"],
  ["own brothei", "own brother"],
  ["which catries many", "which carries many"],
  ["the eape of Aegilon", "the cape of Aegilon"],
  ["keel that earried off", "keel that carried off"],
  ["shall elutch", "shall clutch"],
  ["gold fiowed", "gold flowed"],
  ["homeward fliglft", "homeward flight"],
  ["of the haleyon’s", "of the halcyon’s"],
  ["yearly honeur", "yearly honour"],
  ["are immovyable", "are immovable"],
  ["those ofethe third", "those of the third"],
  ["thinketh onthem", "thinketh on them"],
  ["into orichale", "into orichalc"],
  ["of the ruiers", "of the rulers"],
  ["dared toswear", "dared to swear"],
  ["sister’s yeil", "sister’s veil"],
  ["in adream", "in a dream"],
  ["even ina dream", "even in a dream"],
  ["name Haleyone", "name Halcyone"],
  ["Sean closely", "Scan closely"],
  ["the reat year", "the great year"],
  ["the signs equa throughout", "the signs together throughout"], // "together" read as "equa"
  ["greet jt, ye women", "greet it, ye women"], // the "i" of the type broken, as if "j"
  ["without aname", "without a name"],
  ["Moon with wEaTHE slender", "Moon with slender"], // the margin title WEATHER SIGNS run into the line
];
const fixUsed = new Set<string>();
function fix(s: string): string {
  s = s.replace(/é/g, "ë");
  for (const [a, b] of FIXES)
    if (s.includes(a)) {
      s = s.split(a).join(b);
      fixUsed.add(a);
    }
  return s;
}

/** Every word of the output not in the word list, with where it is (for --report). */
const unknown = new Map<string, string[]>();
/**
 * Words the OCR read as Greek letters or digits, fixed before the marks are taken out: [as OCR'd, as printed], each
 * checked against the page image; each must be used.
 */
const RAW_FIXES: [string, string][] = [
  ["number as the 568. ὦ", "number as the sea.” ὦ"],
  ["shoot ἰδῇ the city", "shoot at the city"],
  ["[5 it the tale", "Is it the tale"],
  ["lady? [5 such", "lady? Is such"],
  ["firebrand 7 ὍΠΗ to seize", "firebrand rushing to seize"],
  ["the land of the βοὴ 5 of the", "the land of the son of the"],
  ["50 ὦ much she spake", "So ὦ much she spake"],
  ["Simon, the light ο᾽ love", "Simon, the light o’love"], // joined for now, parted again in FIXES (a lone ’ is read as a mark)
];
const rawUsed = new Set<string>();
function rawFix(s: string): string {
  for (const [a, b] of RAW_FIXES)
    if (s.includes(a)) {
      s = s.split(a).join(b);
      rawUsed.add(a);
    }
  return s;
}

/**
 * An opening quote that nothing closes is a note mark the OCR read as one ("Theiodamas “at the plough", "two ‘shrines"):
 * out, unless it opens the paragraph or a “ opens a sentence (Loeb opens each paragraph of a long speech again and
 * closes only the last).
 */
function strayQuotes(t: string): string {
  const out = [...t];
  for (const [open, close] of [["“", "”"], ["‘", "’"]] as const)
    for (let i = 1; i < out.length; i++) {
      // a “ before a capital starts a speech that may run on into the next paragraphs; a ‘ unclosed is always a mark
      if (out[i] !== open || (open === "“" && /[A-Z]/.test(out[i + 1] ?? ""))) continue;
      // a “ between two words in small letters is a mark ("Others “shall wander"), but after a word of saying
      const before = /([A-Za-z]+) $/.exec(out.slice(Math.max(0, i - 20), i).join(""))?.[1] ?? "";
      const midWord = open === "“" && /[a-z]/.test(out[i + 1] ?? "") && before && !QUOTE_AFTER.has(before);
      let closed = false;
      for (let j = i + 1; j < out.length && out[j] !== open; j++)
        if (out[j] === close && !(close === "’" && /[A-Za-z]/.test(out[j + 1] ?? ""))) closed = true;
      if (!closed || midWord) {
        report.push(`QUOTE dropped: ${t.slice(Math.max(0, i - 30), i + 25)}`);
        out[i] = "";
      }
    }
  // a ” with no “ open before it is a mark too ("the serpent” whom"), or the partner of a mark dropped above
  let open = false;
  for (let i = 0; i < out.length; i++) {
    if (out[i] === "“") open = true;
    else if (out[i] === "”") {
      if (!open) {
        report.push(`QUOTE dropped: ${out.slice(Math.max(0, i - 30), i + 25).join("")}`);
        out[i] = "";
      }
      open = false;
    }
  }
  return out.join("").replace(/\s{2,}/g, " ");
}
/** Words after which a “ before a small letter opens a real quotation ("or “he hath had a fall", "said me “no.”"). */
const QUOTE_AFTER = new Set(["or", "me", "not", "repeating", "say", "saying", "said", "cried", "called"]);

const text = (p: Para) => {
  const t = fix(strayQuotes(tidy(unmark(rawFix(joinRows(p.rows)))))).trim();
  for (const w of t.match(/[A-Za-zéëïöüæœ’'-]+/g) ?? []) {
    const k = w.replace(/^['’-]+|['’-]+$/g, "").replace(/’s$/, "");
    if (!k || DICT.has(k.toLowerCase()) || k.split("-").every((x) => DICT.has(x.toLowerCase()))) continue;
    unknown.set(k, [...(unknown.get(k) ?? []), `${p.page}`]);
  }
  return t;
};

/* ------------------------------------------------------------------------------------------------------------------ */
/* Greek line numbers                                                                                                 */
/* ------------------------------------------------------------------------------------------------------------------ */

/**
 * The Greek (left) pages from..to → the line number of every Greek line, and where the paragraphs start. Every row of
 * Greek text is one verse line; rows are counted from the start, and the printed margin numbers (every fifth line,
 * often misread) re-anchor the count: on each page, a margin number that fits the running count (±2) sets the line of
 * its row, and the rows between take their numbers from the nearest such anchor. A Greek paragraph starts at a row
 * set in 10–35 points (wider is a broken-off line end).
 */
type GStart = { line: number; pos: number; t?: string };
function greekStarts(all: Record<string, Line[]>, from: number, to: number, report: string[]): GStart[] {
  const out: GStart[] = [];
  let line = 1;
  for (let p = from; p <= to; p += 2) {
    const lines = all[p];
    // margin numbers: alone at x >= 245, or run into the end of a Greek line by the OCR ("… ἀπορρὼξ 45")
    const nums = lines
      .map((l) => ({ y: l[2], m: l[0] >= 245 ? /^(\d{1,4})\.?$/.exec(l[4].trim()) : l[1] > 255 ? /\s(\d{2,4})$/.exec(l[4].trim()) : null }))
      .filter((x) => x.m)
      .map((x) => ({ y: x.y, n: parseInt(x.m![1], 10) }));
    // The Greek text ends where the notes begin: after a gap of 1.1+ line pitches, two rows in the notes' smaller type
    // (under 9 points high; a verse line is sometimes squeezed that small too), the gap 1.4+ pitches or the rows after
    // it closer set (two of the next three steps under 0.885 pitch). Left out: margin titles at the far left ("ΔΙο-")
    // and pieces with no letter ("|").
    const R = rows(lines.filter((l) => !(l[0] < 30 && l[1] < 40) && /\p{L}/u.test(l[4]))).filter((r) => r.h >= 6.5);
    const sp = R.map((r, j) => (j ? r.y - R[j - 1].y : 0)).slice(1).sort((a, b) => a - b);
    const P = sp[Math.floor(sp.length / 2)] ?? 10.4;
    let end = R.length;
    for (let k = 1; k < R.length; k++) {
      if (R[k].y - R[k - 1].y < 1.1 * P || R[k].y < 120) continue;
      const next = R.slice(k, k + 4).map((r, j, a) => (j ? r.y - a[j - 1].y : 0)).slice(1);
      const small = R[k].h < 9.5 && (k + 1 >= R.length || R[k + 1].h < 9);
      if (small && (R[k].y - R[k - 1].y >= 1.4 * P || next.filter((x) => x < 0.885 * P).length >= 2)) {
        end = k;
        break;
      }
    }
    const B = R.slice(0, end);
    // A long line's last word or two may go to a row of their own, set in ("ἐαγὼς"): no line of its own.
    // the running head ("ARATUS") sits higher; titles ("APATOY ®AINOMENA") have no small letter
    const G0 = B.filter((r) => r.y > 40 && /[a-zα-ωά-ώἀ-ῷ]/.test(r.t));
    const widths = G0.map((r) => r.x1 - r.x).sort((a, b) => a - b);
    const G = G0.filter((r) => r.x1 - r.x >= 0.45 * (widths[Math.floor(widths.length / 2)] ?? 0));
    const lineOf = G.map((_, i) => line + i);
    // anchors: the margin numbers on Greek rows that agree with each other (same number − row), the group nearest the
    // running count and within 12 of it (the weather signs, 733 on, carry a second, smaller series too: ignored)
    const cand: [number, number][] = [];
    for (const { y, n } of nums) {
      if (n % 5) continue;
      let j = -1;
      for (let i = 0; i < G.length; i++) if (Math.abs(G[i].y - y) < 5 && (j < 0 || Math.abs(G[i].y - y) < Math.abs(G[j].y - y))) j = i;
      if (j >= 0) cand.push([j, n]);
    }
    const offs = [...new Set(cand.map(([j, n]) => n - j))].filter((o) => Math.abs(o - line) <= 12);
    const best = offs.sort((a, b) => cand.filter(([j, n]) => n - j === b).length - cand.filter(([j, n]) => n - j === a).length || Math.abs(a - line) - Math.abs(b - line))[0];
    // a number standing alone against the count by 2 or more is a misread or a misplaced one ("600" on page 555)
    const anchors = cand.filter(([j, n]) => n - j === best && (Math.abs(best - line) <= 1 || cand.filter(([j2, n2]) => n2 - j2 === best).length >= 2));
    for (let i = 0; i < G.length; i++) {
      if (!anchors.length) break;
      const [j, n] = anchors.reduce((a, b) => (Math.abs(b[0] - i) < Math.abs(a[0] - i) ? b : a));
      lineOf[i] = n + (i - j);
    }
    if (anchors.some(([j, n]) => n !== line + j)) report.push(`GREEK page ${p}: count ${line + anchors[0][0]} re-anchored to ${anchors[0][1]}`);
    const xs = G.map((r) => r.x).sort((a, b) => a - b);
    const m = xs[Math.floor(xs.length / 4)] ?? 0;
    G.forEach((r, i) => {
      if (r.x >= m + 10 && r.x < m + 35) out.push({ line: lineOf[i], pos: p + (r.y - 45) / 300, t: r.t.slice(0, 30) });
    });
    line = G.length ? lineOf[G.length - 1] + 1 : line;
  }
  return out;
}

/**
 * English paragraphs (pos = page + height) paired with Greek paragraph starts in order, by least cost: a pair costs
 * 4 × the gap in position (in spreads), a Greek start left over costs 3 (the OCR sees an indent that is not one), an
 * English paragraph left over is an error. GREEK_ADD / GREEK_DROP mend the Greek starts the layout misreads (each
 * checked on the page image); GREEK_SET gives an English paragraph's line outright.
 */
function label(name: string, eng: { pos: number; t: string }[], gs: GStart[], add: GStart[], drop: Set<number>, set: Record<string, number>): number[] {
  const G = [...gs.filter((g) => !drop.has(g.line)), ...add].sort((a, b) => a.line - b.line);
  // the first paragraph starts at line 1 (the Greek's first line is not set in)
  if (G[0]?.line !== 1) G.unshift({ line: 1, pos: eng[0].pos });
  if (process.argv.includes("--align"))
    report.push(...[...G.map((g) => [g.pos, `  G ${g.line} ${g.t ?? ""}`] as const), ...eng.map((e) => [e.pos, `E ${e.t.slice(0, 50)}`] as const)].sort((a, b) => a[0] - b[0]).map(([p, t]) => `${name} ${p.toFixed(2)} ${t}`));
  for (const d of drop) if (!gs.some((g) => g.line === d)) throw new Error(`${name}: GREEK_DROP ${d} is no start`);
  const n = G.length;
  const m = eng.length;
  const D = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(Infinity));
  const BK = Array.from({ length: n + 1 }, () => new Array<string>(m + 1).fill(""));
  D[0][0] = 0;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const c = D[i][j];
      if (c === Infinity) continue;
      if (i < n && c + 3 < D[i + 1][j]) {
        D[i + 1][j] = c + 3;
        BK[i + 1][j] = "G";
      }
      if (j < m && c + 1000 < D[i][j + 1]) {
        D[i][j + 1] = c + 1000;
        BK[i][j + 1] = "E";
      }
      if (i < n && j < m) {
        const d = Math.abs(G[i].pos - eng[j].pos) / 2;
        if (d <= 1.2 && c + 4 * d < D[i + 1][j + 1]) {
          D[i + 1][j + 1] = c + 4 * d;
          BK[i + 1][j + 1] = "M";
        }
      }
    }
  const lines = new Array<number>(m).fill(0);
  let i = n;
  let j = m;
  while (i || j) {
    const k = BK[i][j];
    if (k === "M") {
      lines[j - 1] = G[i - 1].line;
      // a pair more than a third of a spread apart means a start was missed on one side
      if (Math.abs(G[i - 1].pos - eng[j - 1].pos) > 0.33) errors.push(`${name}: far pair ${G[i - 1].line} ↔ ${eng[j - 1].t.slice(0, 40)}`);
      i--;
      j--;
    } else if (k === "G") {
      report.push(`${name}: Greek start ${G[i - 1].line} unpaired`);
      i--;
    } else {
      report.push(`${name}: English paragraph unpaired: ${eng[j - 1].t.slice(0, 50)}`);
      j--;
    }
  }
  for (const [start, l] of Object.entries(set)) {
    const k = eng.findIndex((e) => e.t.startsWith(start));
    if (k < 0) throw new Error(`${name}: GREEK_SET paragraph not found: ${start}`);
    lines[k] = l;
  }
  for (let k = 0; k < m; k++) {
    if (!lines[k]) errors.push(`${name}: no line for paragraph: ${eng[k].t.slice(0, 60)}`);
    else if (k && lines[k] <= lines[k - 1]) errors.push(`${name}: lines out of order at ${lines[k]}: ${eng[k].t.slice(0, 60)}`);
  }
  return lines;
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* Works                                                                                                              */
/* ------------------------------------------------------------------------------------------------------------------ */

/** The six hymns: English pages (PDF page index) and titles, as Loeb heads them. */
const HYMNS: [number, number, string][] = [
  [48, 58, "Hymn I: To Zeus"],
  [60, 70, "Hymn II: To Apollo"],
  [72, 94, "Hymn III: To Artemis"],
  [96, 122, "Hymn IV: To Delos"],
  [124, 134, "Hymn V: On the Bath of Pallas"],
  [136, 146, "Hymn VI: To Demeter"],
];
const EPIGRAMS: [number, number] = [148, 192];
const PHAENOMENA: [number, number] = [392, 484];
const ALEXANDRA: [number, number] = [506, 628];

/**
 * Paragraphs → chapters of about 125 lines: each part between forced breaks (the weather signs) is cut into
 * round(lines / 125) chapters of near-equal length, each cut at the paragraph start nearest its target line.
 */
const SPAN = 125;
function chapters(lines: number[], total: number, breaks: number[] = []): number[][] {
  const out: number[][] = [];
  const parts: number[][] = [[]];
  lines.forEach((l, k) => {
    if (k && breaks.includes(l)) parts.push([]);
    parts[parts.length - 1].push(k);
  });
  for (const [pi, ks] of parts.entries()) {
    const from = pi ? lines[ks[0]] : 1;
    const to = pi + 1 < parts.length ? lines[parts[pi + 1][0]] - 1 : total;
    const n = Math.max(1, Math.round((to - from + 1) / SPAN));
    const cuts = new Set<number>();
    for (let i = 1; i < n; i++) {
      const target = from + ((to - from + 1) * i) / n;
      cuts.add(ks.slice(1).reduce((a, b) => (Math.abs(lines[b] - target) < Math.abs(lines[a] - target) ? b : a), ks[1]));
    }
    for (const k of ks) {
      if (cuts.has(k) || k === ks[0]) out.push([]);
      out[out.length - 1].push(k);
    }
  }
  return out;
}

/** Paragraph starts whose first letter (a large initial) the OCR lost, so the row seems set in too far: line, page, y. */
const greekAt = (line: number, page: number, y: number): GStart => ({ line, pos: page + (y - 45) / 300 });
const GREEK_ADD: Record<string, GStart[]> = {
  alexandra: [
    greekAt(877, 577, 213), // "[Ἄλλ]ους δὲ θῖνες οἵ τε Ταυχείρων πέλας"
    greekAt(911, 581, 67), // "[Τὸν δ᾽] Αἰσάρου τε ῥεῖθρα"
  ],
  phaenomena: [greekAt(342, 417, 321)], // "[Ἀργὼ δὲ] Κυνὸς μεγάλοιο κατ᾽ οὐρὴν ἕλκεται"
};
const GREEK_DROP: Record<string, Set<number>> = { alexandra: new Set(), phaenomena: new Set() };
const GREEK_SET: Record<string, Record<string, number>> = {
  alexandra: {},
  // The Greek runs on here (no indent), the English starts a paragraph: line 24 (page 393, margin numbers 20 and 25).
  phaenomena: { "On either side the Axis ends in two Poles": 24 },
};

/** A chapter to write once every check has passed: [work, version, chapter, verses, title]. */
type Out = [string, string, number, Verse[], string];

/**
 * The checks on what is written: every chapter has verses and none is empty; no Greek letter, running head, note mark
 * or other OCR sign is left; the line labels rise and stay inside the poem.
 */
function check([work, , c, verses, title]: Out, total?: number) {
  const where = `${work} ${c} (${title})`;
  if (!verses.length) errors.push(`${where}: no verses`);
  let last = 0;
  for (const v of verses) {
    if (!v.t.trim()) errors.push(`${where} ${v.v}: empty`);
    const bad = /[\u0370-\u03ff\u1f00-\u1fff]|[®©¢*@™°%|«»~#¥<>§^{}=_+\\/\d]|\b(HYMN|CALLIMACHUS|LYCOPHRON|ALEXANDRA|ARATUS|PHAENOMENA|EPIGRAMS)\b/.exec(v.t);
    if (bad) errors.push(`${where} ${v.v}: "${bad[0]}" in ${v.t.slice(Math.max(0, bad.index - 30), bad.index + 20)}`);
    for (const [what, rx] of MARKS)
      for (const m of v.t.matchAll(rx)) {
        const at = v.t.slice(Math.max(0, m.index - 30), m.index + m[0].length + 20);
        if (!MARKS_OK.some((ok) => at.includes(ok))) errors.push(`${where} ${v.v}: ${what} "${m[0]}" in ${at}`);
      }
    if (v.n) {
      const n = Number(v.n);
      if (!(n > last && n <= (total ?? Infinity))) errors.push(`${where} ${v.v}: line ${v.n} after ${last}`);
      last = n;
    }
  }
}

/**
 * Nothing of the English is lost: the output against the scan's own plain-text OCR (the archive.org _djvu.txt, the
 * same OCR as the PDF's text layer but read straight through, notes, Greek and all). Words are lowercased letters only;
 * 4-word runs found exactly once in each are anchors, kept in order (longest increasing run). Every stretch of 5+ djvu
 * words between two anchors with nothing in the output must start on a row that is no English text: a page's first
 * note row (as cut by `body`), a running head, or a row of a Greek page. Every first note row is listed in the report
 * (NOTES), so the cuts themselves can be read through.
 */
function checkDjvu(all: Record<string, Line[]>, out: Out[]) {
  const norm = (w: string) => w.normalize("NFD").toLowerCase().replace(/[^a-z]/g, "");
  const raw = readFileSync(path.join(RAW, "callimachuslycop00calluoft_djvu.txt"), "utf8");
  const dw: string[] = [];
  const dLine: number[] = [];
  const dLines = raw.split("\n");
  dLines.forEach((l, k) => {
    for (const t of l.split(/[\s—-]+/)) {
      const w = norm(t);
      if (w) {
        dw.push(w);
        dLine.push(k);
      }
    }
  });
  const greek = new Set<string>();
  for (let p = 47; p <= 627; p += 2) for (const r of rows(all[p] ?? [], true)) greek.add(rowKey(r.t));
  const order = ["callimachus", "phaenomena", "alexandra"];
  const ow: string[] = [];
  const oWhere: string[] = [];
  for (const [work, , c, verses] of [...out].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]) || a[2] - b[2]))
    for (const v of verses)
      for (const t of v.t.split(/[\s—-]+/)) {
        const w = norm(t);
        if (w) {
          ow.push(w);
          oWhere.push(`${work} ${c}:${v.v}`);
        }
      }
  const K = 4;
  const grams = (ws: string[]) => {
    const g = new Map<string, number>();
    for (let i = 0; i + K <= ws.length; i++) {
      const k = ws.slice(i, i + K).join(" ");
      g.set(k, g.has(k) ? -1 : i);
    }
    return g;
  };
  const gd = grams(dw);
  const go = grams(ow);
  const anchors: [number, number][] = [];
  for (const [k, a] of gd) {
    const b = go.get(k);
    if (a >= 0 && b !== undefined && b >= 0) anchors.push([a, b]);
  }
  anchors.sort((x, y) => x[0] - y[0]);
  // longest run of anchors rising in both texts
  const tails: number[] = [];
  const tailAt: number[] = [];
  const prev = new Array<number>(anchors.length).fill(-1);
  anchors.forEach(([, b], i) => {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < b) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = b;
    tailAt[lo] = i;
    prev[i] = lo ? tailAt[lo - 1] : -1;
  });
  const seq: [number, number][] = [];
  for (let i = tailAt[tails.length - 1] ?? -1; i >= 0; i = prev[i]) seq.unshift(anchors[i]);
  let gaps = 0;
  for (let k = 1; k < seq.length; k++) {
    // the words matching on from either anchor are no gap
    let [a1, b1] = seq[k - 1];
    let [a2, b2] = seq[k];
    a1 += K;
    b1 += K;
    while (a1 < a2 && b1 < b2 && dw[a1] === ow[b1]) {
      a1++;
      b1++;
    }
    while (a2 > a1 && b2 > b1 && dw[a2 - 1] === ow[b2 - 1]) {
      a2--;
      b2--;
    }
    if (a2 - a1 - (b2 - b1) < 5) continue;
    gaps++;
    // the stretch starts on a row of its own, or (the last word of a row: a word broken over the notes) on the next
    const at = dLine[a1];
    const keys = [rowKey(dLines[at]), ...(dLine[a1 + 1] !== at ? [rowKey(dLines[dLine[a1 + 1]])] : [])];
    if (keys.some((key) => noteStarts.has(key) || offRows.has(key) || greek.has(key))) continue;
    errors.push(`mair: ${a2 - a1 - (b2 - b1)} words of the scan missing after ${oWhere[b1 - 1]} ("${ow.slice(b1 - 4, b1).join(" ")}"): ${dw.slice(a1, a1 + 12).join(" ")} …`);
  }
  report.push(`DJVU ${seq.length} anchors, ${gaps} stretches missing (notes, Greek pages, heads)`);
  for (const [p, t] of [...noteStarts.values()].sort((a, b) => a[0] - b[0])) report.push(`NOTES ${p}: ${t.slice(0, 70)}`);
}

/** Note marks the cleaning can leave, read as print: [what, pattern]; MARKS_OK lists the contexts that are print. */
const MARKS: [string, RegExp][] = [
  ["stop inside a sentence", /[a-z]\.\s+[a-z]/g], // "to. him the minstrel"
  ["stop after ? or !", /[?!][;:,.]/g], // "Twins?;", "mother?:"
  ["mark after a one-letter word", /(?<![\w’])[a-z][!?](?=\s)/g], // "a! new month"
  ["stop after a word that cannot end a clause", /\b(of|the|an?|in|by|from|with|thy|my)[,;:](?=\s)|\bbut[;:](?=\s)/g], // "of, the", "but: they"
  ["hyphen joining a short word", /\b(and|or|is|in|of|the|if)-[a-z]+|[a-z]+-(of|is|if|the|and|or)\b/g], // "or-if", "is-to"
  ["apostrophe after a word", /[A-Za-z][a-rt-z]’(?=[\s,;.:]|$)/g], // "Charioteer’ and"
  ["no stop before a capital", /[a-z] (And|But|Yet|For|Nor|Then|Now|So|Thus)\b/g], // "scales But" (".ᶠ" read as nothing)
  ["paragraph not ended", /[^.!?”’—:]$/gm], // "barbarians," (".ᵏ" read as ",")
];
const MARKS_OK = ["Geraestus...", "go thou by;", "black-and-white", "unheard-of", "father-in-law"];

async function main() {
  const all = loadLines();
  const out: Out[] = [];
  DICT = new Set(
    readFileSync(path.join(ROOT, "data", "raw", "words", "wordfreq", "en.tsv"), "utf8")
      .split("\n")
      .map((l) => l.split("\t")[0]),
  );
  // every word printed mid-line on the English pages, text and notes (for the hyphen test)
  for (let p = 48; p <= 628; p += 2)
    for (const l of all[p] ?? []) for (const w of l[4].toLowerCase().match(/[a-z]+(?:-[a-z]+)*/g) ?? []) seen.set(w, (seen.get(w) ?? 0) + 1);

  /* Callimachus */
  const hymnCount: number[] = [];
  for (const [k, [a, b, title]] of HYMNS.entries()) {
    const ps = paragraphs(all, a, b);
    const verses: Verse[] = ps.map((p, i) => ({ v: String(i + 1), t: text(p) }));
    out.push(["callimachus", "mair-call", k + 1, verses, title]);
    hymnCount.push(verses.length);
  }
  const eps = paragraphs(all, EPIGRAMS[0], EPIGRAMS[1], true);
  const epigrams: string[] = [];
  for (const p of eps) {
    if (p.head || !epigrams.length) epigrams.push(text(p));
    else epigrams[epigrams.length - 1] += `\n${text(p)}`;
  }
  if (epigrams.length !== 64) throw new Error(`callimachus: ${epigrams.length} epigrams, want 64`);
  out.push(["callimachus", "mair-call", 7, epigrams.map((t, i) => ({ v: String(i + 1), t })), "Epigrams"]);
  console.log(`callimachus: hymns ${hymnCount.join(", ")} paragraphs; ${epigrams.length} epigrams`);

  /* Alexandra and Phaenomena */
  for (const [work, version, [a, b], total, breaks] of [
    ["alexandra", "mair-lyc", ALEXANDRA, 1474, []],
    ["phaenomena", "mair-ar", PHAENOMENA, 1154, [733]],
  ] as [string, string, [number, number], number, number[]][]) {
    const ps = paragraphs(all, a, b);
    let preface: string | undefined;
    if (work === "alexandra") {
      // Mair's italic line over the text ("The speaker is a slave … He addresses Priam."): two rows, both set in (so
      // read as two paragraphs), then line 1 ("All will I tell …"), not set in, run on after them.
      const [p0, p1] = ps;
      preface = tidy(joinRows([...p0.rows, p1.rows[0]]));
      if (!/^The speaker is a slave .* He addresses Priam\.$/.test(preface)) throw new Error(`alexandra: preface not found: ${preface}`);
      ps.splice(0, 2, { ...p1, rows: p1.rows.slice(1) });
    }
    const texts = ps.map(text);
    const gs = greekStarts(all, a - 1, b - 1, report);
    const lines = label(
      work,
      ps.map((p, i) => ({ pos: p.page - 1 + (p.y - 45) / 300, t: texts[i] })),
      gs,
      GREEK_ADD[work],
      GREEK_DROP[work],
      GREEK_SET[work],
    );
    const chs = chapters(lines, total, breaks);
    let total2 = 0;
    for (const [c, ks] of chs.entries()) {
      const last = c + 1 < chs.length ? lines[chs[c + 1][0]] - 1 : total;
      const title = `Lines ${lines[ks[0]]}–${last}`;
      const verses: Verse[] = ks.map((k, i) => ({ v: String(i + 1), t: texts[k], n: String(lines[k]) }));
      if (c === 0 && preface) verses.unshift({ v: "0", t: preface });
      // verse numbers from 1 (the preface, if any, is verse 1)
      verses.forEach((v, i) => (v.v = String(i + 1)));
      out.push([work, version, c + 1, verses, title]);
      check(out[out.length - 1], total);
      total2 += verses.length;
    }
    console.log(`${work}: ${chs.length} chapters, ${total2} paragraphs; ${chs.map((ks) => lines[ks[0]]).join(" ")}`);
  }

  for (const o of out) if (o[0] === "callimachus") check(o);
  checkDjvu(all, out);
  for (const [a] of FIXES) if (!fixUsed.has(a)) errors.push(`mair: fix not found: ${a}`);
  for (const [a] of RAW_FIXES) if (!rawUsed.has(a)) errors.push(`mair: raw fix not found: ${a}`);
  for (const a of APOS) if (!aposUsed.has(a)) errors.push(`mair: APOS context not found: ${a}`);
  for (const a of MARK_Q) if (!qUsed.has(a)) errors.push(`mair: MARK_Q context not found: ${a}`);
  const at = process.argv.indexOf("--report");
  const unk = [...unknown].sort((a, b) => a[0].localeCompare(b[0])).map(([w, ps]) => `UNKNOWN ${w} x${ps.length} p${ps[0]}`);
  if (at > 0) writeFileSync(process.argv[at + 1], [...errors.map((e) => `ERROR ${e}`), ...report, ...unk].join("\n"));
  if (errors.length) throw new Error(`mair: ${errors.length} problems (nothing written):\n${errors.join("\n")}`);
  for (const [work, version] of [...new Set(out.map(([w, v]) => `${w}/${v}`))].map((x) => x.split("/"))) await resetVersion(work, version);
  for (const [work, version, c, verses, title] of out) await writeChapter(work, version, work, c, verses, undefined, title);
  console.log(`written: ${out.length} chapters`);
}

if (process.argv[1]?.endsWith("import-mair.ts"))
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
