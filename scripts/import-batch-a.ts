/**
 * Batch A of docs/texts-to-add.md (Skylar's OK in chat, Dec 1 2026): clean public-domain texts from Project Gutenberg's
 * mirror (gutenberg.pglaf.org) and avesta.org. One function per text:
 *
 *   avot        Pirkei Avot, J. I. Gorfinkle (1913), Gutenberg #8547 → a version of the Mishnah work (tractate Avot only)
 *   apostolic   The Apostolic Fathers, Roberts, Donaldson & Crombie (ANCL vol. 1, 1867/1870), Gutenberg #77576
 *   pistis      Pistis Sophia, G. Horner (1924), Gutenberg #76266
 *   baltimore   The Baltimore Catechism Nos. 1-3 and Kinkead's Explanation (No. 4), Gutenberg #14551-14554
 *   gulistan    Sa'di's Gulistan, James Ross (1823; "Persian Literature" vol. 2, 1900), Gutenberg #13060
 *   pahlavi     The Bundahishn (SBE 5) and the Dadestan-i Denig chs. 1-41 (SBE 18), E. W. West, from Joseph H. Peterson's
 *               avesta.org e-texts (avesta.org/mp/bundahis.html, avesta.org/mp/dd.htm). Chapters 42-94 come from the
 *               second page (dd42.htm, batch C): run `npx tsx scripts/import-ia-batch-c.ts pahlavi` after this one.
 *
 * The downloads are kept in data/raw/<name>/ (git-ignored) and are only read as text here (this script does not
 * download). Gutenberg headers and licence, the translators' prefaces, introductions, notes, indexes and footnote markers
 * are left out; the translations' own headings are kept as chapter titles (or as a verse's `n` label).
 *
 *   npx tsx scripts/import-batch-a.ts [avot|apostolic|pistis|baltimore|gulistan|pahlavi]   (no argument: all)
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, roman, writeChapter, type Verse } from "./lib/world";
import { namedEntity } from "./lib/sacred-texts";

const RAW = path.join(ROOT, "data", "raw");
const read = async (rel: string, enc: BufferEncoding = "utf8") =>
  (await readFile(path.join(RAW, rel), enc)).replace(/^﻿/, "").replace(/\r\n?/g, "\n");

/** The text between Gutenberg's START and END lines. */
function body(txt: string) {
  const a = txt.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG[^\n]*\n/);
  const b = txt.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG/);
  return txt.slice(a >= 0 ? txt.indexOf("\n", a) + 1 : 0, b >= 0 ? b : undefined);
}

const unwrap = (s: string) =>
  s
    .replace(/\s+/g, " ")
    .replace(/(^|[\s(“"‘'[—-])_(?=\S)|(?<=\S)_(?=[\s.,;:!?)”"’'\]—-]|$)/g, "$1") // _italics_
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();

/** Paragraphs (blank-line separated), unwrapped. */
const paras = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map(unwrap)
    .filter(Boolean);

const titleCase = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|[\s("‘“-]|(?<![a-z])')([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())
    .replace(/(?<=\S\s)(The|And|Of|A|An|In|To|On|At|By|With|From|For|As|Or|Is|Its|His|Her|Their|Concerning)\b/g, (w) => w.toLowerCase());

/** Sentence case for an all-capitals heading ("THE EPISTLE OF BARNABAS" → "The Epistle of Barnabas"). */
const headingCase = (s: string) => (/[a-z]/.test(s) ? s : titleCase(s));

export function seq(name: string, nums: number[]) {
  const bad = nums.filter((n, i) => n !== (i ? nums[i - 1] + 1 : nums[0]));
  if (bad.length) console.warn(`  ${name}: numbering not consecutive at ${bad.slice(0, 8).join(", ")}`);
}

const STOP = new Set("that this with from have which their there they them thou thee thine thy shall will would unto upon said says saying used were what when whom whose than then into also even more such these those every other being been very hath doth hast your yours ours about after before because against only like said, him his her hers its was are and the for not but all who man men one say".split(" "));
const words = (s: string) => new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !STOP.has(w)).map((w) => w.slice(0, 6)));
/** Monotone alignment of two lists of passages (beads of 1-3 against 1-3), by shared words with a length prior. */
export function alignUnits(a: string[], b: string[]) {
  const sim = (x: string, y: string) => {
    const A = words(x);
    const B = words(y);
    let c = 0;
    for (const w of A) if (B.has(w)) c++;
    const lenA = x.length;
    const lenB = y.length;
    const ratio = Math.min(lenA, lenB) / Math.max(lenA, lenB);
    return (2 * c) / (A.size + B.size || 1) + 0.3 * ratio;
  };
  const n = a.length;
  const m = b.length;
  const f: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(-Infinity));
  const bk: [number, number][][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill([0, 0]));
  f[0][0] = 0;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      if (f[i][j] === -Infinity) continue;
      for (let da = 1; da <= 4; da++)
        for (let db = 1; db <= 3; db++) {
          if (i + da > n || j + db > m || (da > 1 && db > 1)) continue;
          const s = sim(a.slice(i, i + da).join(" "), b.slice(j, j + db).join(" ")) - 0.15 * (da + db - 2);
          if (f[i][j] + s > f[i + da][j + db]) {
            f[i + da][j + db] = f[i][j] + s;
            bk[i + da][j + db] = [da, db];
          }
        }
    }
  if (f[n][m] === -Infinity) throw new Error("alignment failed");
  const out: { a0: number; a1: number; b0: number; b1: number }[] = [];
  for (let i = n, j = m; i > 0 || j > 0; ) {
    const [da, db] = bk[i][j];
    out.unshift({ a0: i - da, a1: i, b0: j - db, b1: j });
    i -= da;
    j -= db;
  }
  return out;
}

// ─────────────────────────────────────────── Pirkei Avot (Gorfinkle) ───────────────────────────────────────────

async function avot() {
  const txt = body(await read("pirkei-avot/8547.txt"));
  const start = txt.indexOf("\nSAYINGS OF THE FATHERS\n");
  const end = txt.indexOf("TRANSCRIPTION NOTES", start);
  let s = txt.slice(start, end).replace(/_+\s*$/, "");
  // Footnotes: indented blocks after the paragraph they belong to (six spaces).
  s = s.replace(/\n(?: {4,}[^\n]*\n?)+/g, "\n");
  s = s.replace(/^\s*SAYINGS OF THE FATHERS\s*/, "");
  const parts = s.split(/\nCHAPTER ([IVX]+)\n/);
  const opening = paras(parts[0]).filter((p) => !/^One of the following chapters is read/.test(p));
  await resetVersion("mishnah", "gorfinkle");
  let total = 0;
  for (let i = 1; i < parts.length; i += 2) {
    const ch = roman(parts[i]);
    let t = parts[i + 1].replace(/\n/g, " ");
    // Remove footnote markers "(12)" (never used for anything else in the text: the source's own brackets hold words).
    t = t.replace(/\s?\((\d{1,3})\)/g, "").replace(/\?\./g, "?"); // "what am I? (33)." → "what am I?"
    t = t.replace("drawing them night to the", "drawing them nigh to the"); // 1:12, a misprint
    t = unwrap(t);
    // R. Chanania's saying closes each chapter; it is recited, not numbered.
    let closing = "";
    const ci = t.search(/Rabbi Chanania, the son of Akashia, said/);
    if (ci > 0) {
      closing = t.slice(ci).trim();
      t = t.slice(0, ci).trim();
    }
    // "THE ACQUISITION OF THE TORAH" heads chapter 6.
    let title: string | undefined;
    const tm = /^([A-Z][A-Z ]{6,}[A-Z])\s+(?=[A-Z][a-z])/.exec(t);
    if (tm) {
      title = titleCase(tm[1]);
      t = t.slice(tm[0].length);
    }
    // Split on "N. " in sequence (numbers also appear inline, after the previous sentence).
    let next = 1;
    const re = /(?:^|\s)(\d{1,2})\.\s+(?=[A-Z"'“‘(])/g;
    const cuts: { n: number; at: number; from: number }[] = [];
    for (const m of t.matchAll(re)) {
      const n = Number(m[1]);
      if (n >= next && n <= next + 2) {
        cuts.push({ n, at: m.index!, from: m.index! + m[0].length });
        next = n + 1;
      }
    }
    if (!cuts.length) throw new Error(`Avot ${ch}: no mishnayot`);
    // "All Israel have a portion…" is said before each chapter (printed before chapters 2-6; before chapter 1, above it).
    const before = t.slice(0, cuts[0].at).trim();
    if (before && !/^All Israel/.test(before)) throw new Error(`Avot ${ch}: text before the first mishnah: ${before.slice(0, 80)}`);
    const units = cuts.map((c, k) => ({ n: c.n, t: t.slice(c.from, k + 1 < cuts.length ? cuts[k + 1].at : undefined).trim() }));
    seq(`Avot ${ch}`, units.map((u) => u.n));
    // Gorfinkle numbers the sayings as the prayer-books do (more, smaller units than the Mishnah's). The site's Mishnah
    // numbering is Kulp's / the Vilna edition's, so each of his sayings is placed under the mishnah it belongs to, by
    // aligning his text with Kulp's (names of the sages and other shared words); his own numbers are kept as `n`.
    const kulp = JSON.parse(await readFile(path.join(ROOT, "data", "texts", "mishnah", "kulp", "pirkei-avot", `${ch}.json`), "utf8")).verses as Verse[];
    const beads = alignUnits(units.map((u) => u.t), kulp.map((k) => k.t));
    const verses: Verse[] = beads.map((b) => {
      const g = units.slice(b.a0, b.a1);
      const k = kulp.slice(b.b0, b.b1);
      const label = g.length > 1 ? `${g[0].n}–${g[g.length - 1].n}` : String(g[0].n);
      const v: Verse = { v: k[0].v, t: g.map((x) => x.t).join("\n") };
      if (k.length > 1) v.to = k[k.length - 1].v;
      if (label !== v.v) v.n = label;
      return v;
    });
    const note = [
      ...(ch === 1 && opening.length ? [`Said before the chapter: ${opening.join(" ").replace(/\s?\(\d+\)/g, "")}`] : before ? [`Said before the chapter: ${before}`] : []),
      ...(closing ? [`Said after the chapter: ${closing}`] : []),
    ].join("\n");
    await writeChapter("mishnah", "gorfinkle", "pirkei-avot", ch, verses, note || undefined, title);
    total += units.length;
    console.log(`  Avot ${ch}: ${units.length} sayings of Gorfinkle → ${verses.length} cells over ${kulp.length} mishnayot; ${beads.map((b) => `${b.a1 - b.a0}:${b.b1 - b.b0}`).join(" ")}`);
  }
  console.log(`mishnah/gorfinkle/pirkei-avot: ${total} sayings`);
}

// ─────────────────────────────────────────── Gulistan (Ross) ───────────────────────────────────────────

async function gulistan() {
  const txt = body(await read("gulistan/13060-0.txt"));
  const start = txt.search(/\nCHAPTER I\n/);
  const end = txt.indexOf("\nTHE CONCLUSION OF THE BOOK\n");
  const main = txt.slice(start, end);
  const conclusion = txt.slice(end).replace(/^\s*THE CONCLUSION OF THE BOOK\s*/, "");
  const parts = main.split(/\nCHAPTER ([IVX]+)\n/);
  await resetVersion("gulistan", "ross");
  let total = 0;
  for (let i = 1; i < parts.length; i += 2) {
    const ch = roman(parts[i]);
    const [titleLine, ...rest] = parts[i + 1].trim().split("\n");
    const stories = rest.join("\n").split(/\n\s*\n([IVXLC]+)\n\s*\n/);
    const verses: Verse[] = [];
    const nums: number[] = [];
    if (unwrap(stories[0])) throw new Error(`Gulistan ${ch}: text before story I: ${stories[0].slice(0, 80)}`);
    for (let k = 1; k < stories.length; k += 2) {
      const n = roman(stories[k]);
      nums.push(n);
      // "* * * * *" closes some stories in this printing (where it leaves out the next one); not text.
      verses.push({ v: String(n), t: paras(stories[k + 1]).filter((p) => !/^[*\s]+$/.test(p)).join("\n") });
    }
    seq(`Gulistan ${ch}`, nums);
    await writeChapter("gulistan", "ross", "gulistan", ch, verses, undefined, unwrap(titleLine));
    total += verses.length;
  }
  const concl = paras(conclusion);
  await writeChapter("gulistan", "ross", "gulistan", 9, concl.map((t, i) => ({ v: String(i + 1), t })), undefined, "The Conclusion of the Book");
  console.log(`gulistan/ross: 8 chapters + conclusion, ${total} stories, ${concl.length} closing paragraphs`);
}

// ─────────────────────────────────────────── Baltimore Catechism ───────────────────────────────────────────

const ORD = ["FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH", "SIXTH", "SEVENTH", "EIGHTH", "NINTH", "TENTH", "ELEVENTH", "TWELFTH", "THIRTEENTH", "FOURTEENTH", "FIFTEENTH", "SIXTEENTH", "SEVENTEENTH", "EIGHTEENTH", "NINETEENTH", "TWENTIETH"];
function ordinal(s: string): number {
  const w = s.toUpperCase().replace(/\.$/, "").replace("NINTEENTH", "NINETEENTH"); // a misprint in No. 1
  const tens: Record<string, number> = { TWENTY: 20, THIRTY: 30 };
  if (w === "THIRTIETH") return 30;
  const m = /^(TWENTY|THIRTY)-(\w+)$/.exec(w);
  if (m) return tens[m[1]] + ORD.indexOf(m[2]) + 1;
  const i = ORD.indexOf(w);
  if (i < 0) throw new Error(`ordinal ${s}`);
  return i + 1;
}

/** Q/A pairs: "6. Q. Why …? A. …" (Nos. 1-2), "Q. 6. Why …" (No. 3), "*6 Q. Why …" (Kinkead). */
function qa(block: string, style: "n-q" | "q-n" | "kinkead", log: string[]): { intro: string[]; qs: Verse[] } {
  const head = style === "n-q" ? /^(\d+)\. Q\. / : style === "q-n" ? /^Q\. (\d+)\.? / : /^\*?(\d+) Q\. /;
  const ps = block.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const intro: string[] = [];
  const qs: Verse[] = [];
  for (const p of ps) {
    const m = head.exec(p);
    if (m) {
      let t = p.slice(m[0].length);
      t = t.replace(/\{\d+\}\s*/g, ""); // No. 3: the question's number in No. 2
      let [q, ...a] = t.split(/\nA\. /);
      if (!a.length) {
        // An answer printed without "A." (No. 3, Q. 630): the question ends at the first "?" at a line end.
        const qe = q.search(/\?\n/);
        if (qe > 0) [q, a] = [q.slice(0, qe + 1), [q.slice(qe + 2)]];
        else log.push(`no answer: ${m[1]} ${q.slice(0, 60)}`);
      }
      qs.push({ v: m[1], t: `Q. ${unwrap(q)}${a.length ? `\nA. ${unwrap(a.join(" A. "))}` : ""}` });
    } else if (qs.length) {
      if (/^\{T\.N\./.test(p)) continue;
      qs[qs.length - 1].t += `\n${unwrap(p)}`;
    } else intro.push(unwrap(p));
  }
  return { intro, qs };
}

async function baltimore() {
  await resetVersion("baltimore-catechism", "baltimore");
  const log: string[] = [];
  // Nos. 1 and 2: "LESSON FIRST\nON THE END OF MAN" … up to the prayers and hymns that follow the lessons.
  for (const [book, file] of [
    ["no-1", "14551-0.txt"],
    ["no-2", "14552-0.txt"],
  ] as const) {
    let txt = body(await read(`baltimore-catechism/${file}`));
    txt = txt.slice(txt.indexOf("\nLESSON FIRST"));
    const parts = txt.split(/\nLESSON ([A-Z-]+)\.?\n/);
    let verses = 0;
    const nums: number[] = [];
    for (let i = 1; i < parts.length; i += 2) {
      const ch = ordinal(parts[i]);
      const lines = parts[i + 1].replace(/^\s+/, "").split("\n");
      const title = titleCase(lines[0].replace(/\.$/, ""));
      let rest = lines.slice(1).join("\n");
      // After the last lesson: prayers, hymns and the transcriber's notes (in capitals, or "{…}").
      if (i + 2 >= parts.length) {
        const cut = rest.search(/\n\s*\n(?:[A-Z][A-Z ,.'-]{8,}|\{)/);
        if (cut > 0) rest = rest.slice(0, cut);
      }
      const { intro, qs } = qa(rest, "n-q", log);
      if (intro.length) log.push(`${book} lesson ${ch}: text before the first question: ${intro.join(" ").slice(0, 80)}`);
      nums.push(...qs.map((q) => Number(q.v)));
      await writeChapter("baltimore-catechism", "baltimore", book, ch, qs, undefined, title);
      verses += qs.length;
    }
    console.log(`baltimore-catechism/baltimore/${book}: ${(parts.length - 1) / 2} lessons, ${verses} questions (Q. ${nums[0]}–${nums[nums.length - 1]})`);
  }
  // No. 3: the questions on the prayers come first (Q. 1-…), then Lessons 1-37.
  {
    let txt = body(await read("baltimore-catechism/14553-0.txt"));
    const c = txt.search(/\nCATECHISM\n\n+THE LORD'S PRAYER\./);
    txt = txt.slice(c);
    const parts = txt.split(/\nLESSON ([A-Z-]+)\.\n/);
    const prayers = "\n" + parts[0].replace(/^\s*CATECHISM\s*/, "");
    // The prayer sections (THE LORD'S PRAYER., …) become `n` labels on their first question.
    const secs = prayers.split(/\n([A-Z][A-Z' ,.]+)\.\n/);
    const pv: Verse[] = [];
    for (let k = 1; k < secs.length; k += 2) {
      const { qs } = qa(secs[k + 1], "q-n", log);
      if (qs.length) qs[0].n = titleCase(secs[k].trim());
      pv.push(...qs);
    }
    let verses = pv.length;
    const last = parts.length;
    for (let i = 1; i < last; i += 2) {
      const ch = ordinal(parts[i]);
      const lines = parts[i + 1].replace(/^\s+/, "").split("\n");
      let tl = 0;
      const title: string[] = [];
      while (tl < lines.length && lines[tl].trim() && !/^Q\. /.test(lines[tl])) title.push(lines[tl++].trim());
      let rest = lines.slice(tl).join("\n");
      if (i + 2 >= last) {
        const cut = rest.search(/\n\s*\n(?:[A-Z][A-Z ,.'-]{8,}\n|\{)/);
        if (cut > 0) rest = rest.slice(0, cut);
      }
      const { intro, qs } = qa(rest, "q-n", log);
      if (intro.length) log.push(`no-3 lesson ${ch}: text before the first question: ${intro.join(" ").slice(0, 80)}`);
      await writeChapter("baltimore-catechism", "baltimore", "no-3", ch, qs, undefined, titleCase(title.join(" ").replace(/\.$/, "")));
      verses += qs.length;
    }
    await writeChapter("baltimore-catechism", "baltimore", "no-3", 38, pv, undefined, "On the Prayers (printed before Lesson 1)");
    console.log(`baltimore-catechism/baltimore/no-3: ${(last - 1) / 2} lessons + the prayers, ${verses} questions`);
  }
  // No. 4: Kinkead's Explanation. "Lesson 1\nON THE END OF MAN", the lesson's introduction, then "1 Q. …" with explanations.
  {
    let txt = body(await read("baltimore-catechism/14554-0.txt"));
    const a = txt.indexOf("\nLesson 1\nON THE END OF MAN");
    const b = txt.indexOf("\nQUESTIONS ON THE EXPLANATIONS");
    txt = txt.slice(a, b);
    const parts = txt.split(/\nLesson (\d+)\n/);
    let verses = 0;
    const nums: number[] = [];
    for (let i = 1; i < parts.length; i += 2) {
      const ch = Number(parts[i]);
      const lines = parts[i + 1].split("\n");
      const title: string[] = [];
      let tl = 0;
      while (tl < lines.length && lines[tl].trim()) title.push(lines[tl++].trim());
      const { intro, qs } = qa(lines.slice(tl).join("\n"), "kinkead", log);
      nums.push(...qs.map((q) => Number(q.v)));
      await writeChapter("baltimore-catechism", "baltimore", "no-4", ch, qs, intro.length ? intro.join("\n") : undefined, titleCase(title.join(" ")));
      verses += qs.length;
    }
    seq("Kinkead", nums);
    console.log(`baltimore-catechism/baltimore/no-4: ${(parts.length - 1) / 2} lessons, ${verses} questions`);
  }
  if (log.length) console.warn(log.map((l) => `  ${l}`).join("\n"));
}

// ─────────────────────────────────────────── Pahlavi texts (avesta.org) ───────────────────────────────────────────

const decodeHtml = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&(\w+);/g, (m, n: string) => ({ nbsp: " ", amp: "&", quot: '"', lt: "<", gt: ">", mdash: "—" })[n] ?? namedEntity(n) ?? m);

/** One avesta.org page: chapters "CHAPTER n." with inline verse numbers "n." → verses. */
export function pahlaviChapters(html: string, name: string) {
  html = html.replace(/<!--[\s\S]*?-->/g, " ");
  html = html.slice(0, html.lastIndexOf('<div id="menu">')); // the menu and licence at the foot of the page
  // West's footnotes, printed beside the text in a second column.
  html = html.replace(/<TD CLASS="NOTE">[\s\S]*?<\/TD>/gi, " ");
  const titles = new Map<number, string>();
  // Contents table: <A HREF="#chapter2">Chapter 2.</A></TD><TD …> Why a righteous man is better …
  for (const m of html.matchAll(/<A HREF="[^"]*#chap(?:ter)?(\d+)">Chapter \d+\.<\/A><\/TD><TD[^>]*>([\s\S]*?)<\/TD>/gi))
    titles.set(Number(m[1]), unwrap(decodeHtml(m[2].replace(/<[^>]+>/g, " "))));
  const out: { ch: number; title?: string; verses: Verse[] }[] = [];
  const heads = [...html.matchAll(/<H3[^>]*>(?:<A NAME="chap(?:ter)?(\d+)"><\/A>|<\/A>)?\s*CHAPTER (\d+)\.\s*([^<]*)<\/H3>/gi)];
  for (let i = 0; i < heads.length; i++) {
    const ch = Number(heads[i][2]);
    const own = unwrap(decodeHtml(heads[i][3])).replace(/^\[|\]$/g, "");
    let h = html.slice(heads[i].index! + heads[i][0].length, i + 1 < heads.length ? heads[i + 1].index : undefined);
    h = h.replace(/<A NAME="p\d+"><\/A>/gi, " ").replace(/<FONT COLOR=blue SIZE=2>\[\d+\]<\/FONT>/gi, " "); // page numbers
    h = h.replace(/<SUP>\d+<\/SUP>/gi, ""); // footnote markers
    h = h.replace(/<\/?(?:I|EM|B|FONT)[^>]*>/gi, "").replace(/<(?:P|BR)[^>]*>/gi, " ").replace(/<[^>]+>/g, " ");
    const t = unwrap(decodeHtml(h)).replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
    const verses: Verse[] = [];
    let next = 0;
    const cuts: { n: number; at: number; from: number; open?: boolean }[] = [];
    // "12." (and in a few chapters "(2)") start verses; take them only in sequence.
    for (const m of t.matchAll(/(?:^|(?<=[\s.;:,'")\]?!]))(\[?)(?:(\d{1,3})([.,]?)|\((\d{1,3})\))\s+(?=[A-Z'"(‘“\[])/g)) {
      const n = Number(m[2] ?? m[4]);
      // Slips in the e-text ("2," or "24" for "2." / "24."): only where that number is the next verse.
      if (m[2] && m[3] !== "." && n !== next) continue;
      if ((n === next || n === next + 1 || (next === 0 && n === 1)) && (cuts.length === 0 || n > cuts[cuts.length - 1].n)) {
        cuts.push({ n, at: m.index!, from: m.index! + m[0].length, open: m[1] === "[" });
        next = n + 1;
      }
    }
    if (!cuts.length) throw new Error(`${name} ${ch}: no verses`);
    if (cuts[0].at > 0) console.warn(`  ${name} ${ch}: text before verse ${cuts[0].n}: ${t.slice(0, cuts[0].at).slice(0, 100)}`);
    for (let k = 0; k < cuts.length; k++) verses.push({ v: String(cuts[k].n), t: (cuts[k].open ? "[" : "") + t.slice(cuts[k].from, k + 1 < cuts.length ? cuts[k + 1].at : undefined).trim() });
    out.push({ ch, title: titles.get(ch) || own || undefined, verses });
  }
  return out;
}

async function pahlavi() {
  for (const [work, version, book, file, name] of [
    ["bundahishn", "west-bd", "bundahishn", "pahlavi/bundahis.html", "Bundahishn"],
    ["dadestan-i-denig", "west-dd", "dadestan-i-denig", "pahlavi/dd.htm", "Dadestan-i Denig"],
  ] as const) {
    const html = await read(file, "latin1");
    const chs = pahlaviChapters(html, name);
    await resetVersion(work, version);
    let verses = 0;
    seq(name, chs.map((c) => c.ch));
    for (const c of chs) {
      await writeChapter(work, version, book, c.ch, c.verses, undefined, c.title);
      verses += c.verses.length;
      const nums = c.verses.map((v) => Number(v.v));
      seq(`${name} ${c.ch}`, nums);
    }
    console.log(`${work}/${version}: ${chs.length} chapters, ${verses} verses`);
  }
}

// ─────────────────────────────────────────── Apostolic Fathers (ANCL vol. 1) ───────────────────────────────────────────

/** Remove "Footnote N:" blocks and "[N]" markers; keep the editors' own [bracketed words]. */
function stripFootnotes(s: string) {
  return s
    // The note's lines are indented by two spaces (or four, for a quotation); a centred heading has many more.
    .replace(/^Footnote \d+:\s*\n(?:\n| {2,6}(?! )[^\n]*\n)*/gm, "\n")
    .replace(/\[\d+\]/g, "");
}

/** Split a writing into chapters at "CHAP. I.—_Title._" headings (the heading may wrap and be centred). */
function chaps(s: string): { pre: string[]; chapters: { n: number; title: string; paras: string[] }[] } {
  const re = /\n\s*CHAP(?:TER)?\.? ([IVXLC]+)\.(?:—|-)?([^\n]*(?:\n(?!\s*\n)[^\n]*)*)/g;
  const ms = [...s.matchAll(re)];
  // Headings in capitals before chapter 1 (the writing's title) are not text.
  const pre = paras(s.slice(0, ms.length ? ms[0].index : undefined)).filter((p) => /[a-z]/.test(p));
  const chapters = ms.map((m, i) => ({
    n: roman(m[1]),
    title: unwrap(m[2]).replace(/^[—-]\s*/, "").replace(/\.$/, ""),
    paras: paras(s.slice(m.index! + m[0].length, i + 1 < ms.length ? ms[i + 1].index : undefined)),
  }));
  return { pre, chapters };
}

async function apostolic() {
  let txt = body(await read("apostolic-fathers/77576-0.txt"));
  txt = stripFootnotes(txt);
  const at = (re: RegExp, from = 0) => {
    const i = txt.slice(from).search(re);
    if (i < 0) throw new Error(`not found: ${re}`);
    return from + i;
  };
  await resetVersion("apostolic-fathers", "ancl");
  await resetVersion("apostolic-fathers", "ancl-longer");
  const log: string[] = [];
  let books = 0;
  let verses = 0;

  async function write(version: string, book: string, chapters: { n: number; title?: string; paras: string[]; note?: string }[]) {
    for (const c of chapters) {
      const vs = c.paras.map((t, i) => ({ v: String(i + 1), t }));
      await writeChapter("apostolic-fathers", version, book, c.n, vs, c.note, c.title || undefined);
      verses += vs.length;
    }
    seq(`${version}/${book}`, chapters.map((c) => c.n));
    books++;
  }
  /** A writing that starts at its title heading (after its "INTRODUCTORY NOTICE") and ends before `endRe`. */
  function slice(titleRe: RegExp, endRe: RegExp, from = 0) {
    const a = at(titleRe, from);
    const s = txt.slice(a, at(endRe, a + 10));
    return s.slice(s.indexOf("\n", 1)); // drop the title line
  }

  // 1 Clement … Barnabas: each "INTRODUCTORY NOTICE" is followed by the writing's title heading.
  const simple: [string, RegExp, RegExp][] = [
    ["1-clement", /\n\s+THE FIRST EPISTLE OF CLEMENT TO THE CORINTHIANS\./, /\n\s+THE SECOND EPISTLE OF CLEMENT\.\n/],
    ["2-clement", /\n\s+THE SECOND EPISTLE OF CLEMENT\.?\[?\d*\]?\n(?![\s\S]{0,200}INTRODUCTORY NOTICE)/, /\n\s+THE EPISTLE OF POLYCARP\.\n/],
    ["polycarp", /\n\s+THE EPISTLE OF POLYCARP TO THE PHILIPPIANS\./, /\n\s+THE MARTYRDOM OF POLYCARP\.\n/],
    ["martyrdom-polycarp", /\n\s+THE ENCYCLICAL EPISTLE OF THE CHURCH AT SMYRNA/, /\n\s+THE EPISTLE OF BARNABAS\.\n/],
    ["barnabas", /\n\s+THE EPISTLE OF BARNABAS\.\n(?![\s\S]{0,200}INTRODUCTORY NOTICE)/, /\n\s+THE EPISTLES OF IGNATIUS\.\n/],
  ];
  for (const [book, a, b] of simple) {
    const s = slice(a, b);
    const { pre, chapters } = chaps(s);
    if (pre.length) log.push(`${book}: before chapter 1: ${pre.join(" | ").slice(0, 120)}`);
    // A salutation before chapter 1 (Polycarp, the Smyrnaeans) opens chapter 1.
    if (pre.length && chapters[0]) chapters[0].paras.unshift(...pre);
    await write("ancl", book, chapters);
  }

  // Ignatius: seven epistles, each chapter printed in two forms (SHORTER, LONGER) one after the other.
  const ign: [string, RegExp][] = [
    ["ignatius-ephesians", /\n\s+THE EPISTLE OF IGNATIUS TO THE EPHESIANS\.\n/],
    ["ignatius-magnesians", /\n\s+THE EPISTLE OF IGNATIUS TO THE MAGNESIANS\.\n/],
    ["ignatius-trallians", /\n\s+THE EPISTLE OF IGNATIUS TO THE TRALLIANS\.\n/],
    ["ignatius-romans", /\n\s+THE EPISTLE OF IGNATIUS TO THE ROMANS\.\n/],
    ["ignatius-philadelphians", /\n\s+THE EPISTLE OF IGNATIUS TO THE PHILADELPHIANS\.\n/],
    ["ignatius-smyrnaeans", /\n\s+THE EPISTLE OF IGNATIUS TO THE SMYRN(?:Æ|AE)ANS\.\n/],
    ["ignatius-polycarp", /\n\s+THE EPISTLE OF IGNATIUS TO POLYCARP\.\n/],
  ];
  const ignStart = at(/\n\s+THE EPISTLE OF IGNATIUS TO THE EPHESIANS\.\n/);
  const ignEnd = at(/\n\s+THE EPISTLES OF IGNATIUS AFTER THE SYRIAC VERSION\.\n/, ignStart);
  for (let k = 0; k < ign.length; k++) {
    const a = at(ign[k][1], ignStart);
    const b = k + 1 < ign.length ? at(ign[k + 1][1], a + 10) : ignEnd;
    const s = txt.slice(a, b).slice(txt.slice(a, b).indexOf("\n", 1));
    const { pre, chapters } = chaps(s);
    const split = (ps: string[]) => {
      const short: string[] = [];
      const long: string[] = [];
      let cur: string[] | null = null;
      for (const p of ps) {
        if (p === "SHORTER.") cur = short;
        else if (p === "LONGER.") cur = long;
        else if (cur) cur.push(p);
        else {
          short.push(p);
          long.push(p);
        }
      }
      return { short, long };
    };
    const head = split(pre);
    const sh: { n: number; title: string; paras: string[] }[] = [];
    const lo: { n: number; title: string; paras: string[] }[] = [];
    for (const c of chapters) {
      // A chapter whose two forms differ in title is printed twice: "CHAP. XX.—Title.—SHORTER." / "…—LONGER."
      const only = /[.—\s]*(SHORTER|LONGER)$/.exec(c.title);
      if (only) {
        const title = c.title.slice(0, only.index).replace(/\.$/, "");
        (only[1] === "SHORTER" ? sh : lo).push({ n: c.n, title, paras: c.paras.map((p) => p.replace(/^(SHORTER|LONGER)\.\s*/, "")).filter(Boolean) });
        continue;
      }
      const { short, long } = split(c.paras);
      if (short.length) sh.push({ n: c.n, title: c.title, paras: short });
      if (long.length) lo.push({ n: c.n, title: c.title, paras: long });
    }
    // The salutation opens chapter 1.
    if (sh[0] && sh[0].n === 1) sh[0].paras.unshift(...head.short);
    if (lo[0] && lo[0].n === 1) lo[0].paras.unshift(...head.long);
    const missing = chapters.filter((c) => !sh.some((x) => x.n === c.n)).map((c) => c.n);
    if (missing.length) log.push(`${ign[k][0]}: chapters only in the longer form: ${missing.join(", ")}`);
    await write("ancl", ign[k][0], sh);
    await write("ancl-longer", ign[k][0], lo);
  }

  // The Martyrdom of Ignatius, the Epistle to Diognetus (both after their notices).
  {
    const a = at(/\n\s+THE MARTYRDOM OF IGNATIUS\.\n/, at(/\n\s+THE MARTYRDOM OF IGNATIUS\.\n/, ignEnd) + 10);
    const s = txt.slice(a, at(/\n\s+THE EPISTLE TO DIOGNETUS\.\n/, a)).replace(/^\s*[^\n]*\n/, "");
    const { pre, chapters } = chaps(s);
    if (pre.length) log.push(`martyrdom-ignatius: before chapter 1: ${pre.join(" | ").slice(0, 120)}`);
    await write("ancl", "martyrdom-ignatius", chapters);
  }
  {
    const first = at(/\n\s+THE EPISTLE TO DIOGNETUS\.\n/, ignEnd);
    const a = at(/\n\s+THE EPISTLE TO DIOGNETUS\.\n/, first + 10);
    const s = txt.slice(a, at(/\n\s+THE PASTOR OF HERMAS\.\n/, a)).replace(/^\s*[^\n]*\n/, "");
    const { pre, chapters } = chaps(s);
    if (pre.length) log.push(`diognetus: before chapter 1: ${pre.join(" | ").slice(0, 120)}`);
    await write("ancl", "diognetus", chapters);
  }

  // Hermas: three books (Visions, Commandments, Similitudes); chapter = vision/commandment/similitude, verse = paragraph,
  // the inner "CHAP. II." divisions labelled with `n` ("2.1" style is not available, so the label shows the chapter).
  {
    const hs = at(/\n\s+BOOK FIRST\.—VISIONS\.\n/);
    const he = at(/\n\s+FRAGMENTS OF PAPIAS\.\n/, hs);
    const herm = txt.slice(hs, he);
    const bookAt = (re: RegExp) => herm.search(re);
    const parts: [string, string, number, number][] = [
      ["hermas-visions", "VISION", bookAt(/\n\s+VISION FIRST\.\n/), bookAt(/\n\s+BOOK SECOND\.—COMMANDMENTS\.\n/)],
      ["hermas-commandments", "COMMANDMENT", bookAt(/\n\s+COMMANDMENT FIRST\.\n/), bookAt(/\n\s+BOOK THIRD\.—SIMILITUDES\.\n/)],
      ["hermas-similitudes", "SIMILITUDE", bookAt(/\n\s+SIMILITUDE FIRST\.\n/), herm.length],
    ];
    const ORDS = ["FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH", "SIXTH", "SEVENTH", "EIGHTH", "NINTH", "TENTH", "ELEVENTH", "TWELFTH"];
    for (const [book, word, a, b] of parts) {
      const s = herm.slice(a, b);
      const re = new RegExp(`\\n\\s+${word} (${ORDS.join("|")})\\.\\n((?:[ \\t]+[A-Z][^\\n]*\\n)*)`, "g");
      const ms = [...s.matchAll(re)];
      const chapters: { n: number; title?: string; paras: string[] }[] = [];
      for (let i = 0; i < ms.length; i++) {
        const n = ORDS.indexOf(ms[i][1]) + 1;
        const title = ms[i][2].trim() ? headingCase(unwrap(ms[i][2])).replace(/\.$/, "") : undefined;
        const inner = s.slice(ms[i].index! + ms[i][0].length, i + 1 < ms.length ? ms[i + 1].index : undefined);
        const { pre, chapters: cs } = chaps(inner);
        const ps: string[] = [...pre];
        const vs: Verse[] = pre.map((t, j) => ({ v: String(j + 1), t }));
        for (const c of cs) {
          c.paras.forEach((t, j) => {
            vs.push({ v: String(vs.length + 1), t, ...(j === 0 ? { n: `Chapter ${c.n}${c.title ? `: ${c.title}` : ""}` } : {}) });
            ps.push(t);
          });
        }
        if (vs.length && cs.length && pre.length) vs[0].n = "Chapter 1";
        await writeChapter("apostolic-fathers", "ancl", book, n, vs, undefined, title);
        verses += vs.length;
        chapters.push({ n, title, paras: ps });
      }
      seq(book, chapters.map((c) => c.n));
      books++;
    }
  }

  // Papias: the fragments, after the notice; each "I." … numbered fragment is a chapter.
  {
    const a = at(/\n\s+FRAGMENTS OF PAPIAS\.\n/);
    let s = txt.slice(a, at(/\n\s+APPENDIX\.\n/, a));
    s = s.slice(s.search(/\n\s*I\.\n/) >= 0 ? s.search(/\n\s*I\.\n/) : 0);
    const ms = [...s.matchAll(/\n\s*([IVXL]+)\.\n/g)];
    const chapters = ms.map((m, i) => {
      const ps = paras(s.slice(m.index! + m[0].length, i + 1 < ms.length ? ms[i + 1].index : undefined));
      // "From the Exposition of the Oracles of the Lord." heads the first fragment.
      const title = ps.length > 1 && /^From the [^.]{5,80}\.$/.test(ps[0]) ? ps.shift()!.replace(/\.$/, "") : undefined;
      // A whole paragraph in brackets before the fragment is the translators' introduction (from Eusebius): the note.
      const note = ps.length > 1 && /^\[[^\]]*(\[[^\]]*\][^\]]*)*\]$/.test(ps[0]) ? `Translators' introduction: ${ps.shift()}` : undefined;
      return { n: roman(m[1]), title, paras: ps, note };
    });
    await write("ancl", "papias", chapters);
  }
  if (log.length) console.warn(log.map((l) => `  ${l}`).join("\n"));
  console.log(`apostolic-fathers: ${books} books, ${verses} verses (both versions)`);
}

// ─────────────────────────────────────────── Pistis Sophia (Horner) ───────────────────────────────────────────

async function pistis() {
  const txt = stripFootnotes(body(await read("pistis-sophia/76266-0.txt")));
  const a = txt.indexOf("LITERAL TRANSLATION OF PISTIS SOPHIA");
  const b = txt.indexOf("INDEX OF PSALMS AND ODES", a);
  const s = txt.slice(a, b);
  const docs = s.split(/\n\s+THE (FIRST|SECOND|THIRD|FOURTH|FIFTH) DOCUMENT\n/);
  const NAMES = ["FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH"];
  await resetVersion("pistis-sophia", "horner");
  let verses = 0;
  for (let i = 1; i < docs.length; i += 2) {
    const n = NAMES.indexOf(docs[i]) + 1;
    let d = docs[i + 1];
    // A sub-title line in capitals ("THE SECOND TOME OF THE PISTIS SOPHIA", "A PART OF THE BOOKS OF THE SAVIOUR").
    let title = `The ${titleCase(docs[i])} Document`;
    const sub = /^\s+([A-Z][A-Z ,'.]+)\n/.exec(d);
    if (sub) {
      title += `: ${titleCase(sub[1].trim())}`;
      d = d.slice(sub[0].length);
    }
    const ps = paras(d)
      .map((p) => p.replace(/\s?\[\d+\^[ab]\]\s?/g, " ").replace(/\s+/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim()) // MS page marks
      .filter((p) => p && !/^[*\s]+$/.test(p)); // "* * * * *" section breaks
    await writeChapter("pistis-sophia", "horner", "pistis-sophia", n, ps.map((t, k) => ({ v: String(k + 1), t })), undefined, title);
    verses += ps.length;
  }
  console.log(`pistis-sophia/horner: ${(docs.length - 1) / 2} documents, ${verses} paragraphs`);
}

const ALL: Record<string, () => Promise<void>> = { avot, gulistan, baltimore, pahlavi, apostolic, pistis };

async function main() {
  const which = process.argv.slice(2);
  for (const k of which.length ? which : Object.keys(ALL)) {
    if (!ALL[k]) throw new Error(`unknown: ${k}`);
    await ALL[k]();
  }
}

// Run only as a script (scripts/import-ia-batch-c.ts imports pahlaviChapters from here).
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
