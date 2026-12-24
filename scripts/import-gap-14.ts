import { writeFileSync } from "node:fs";
import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { cached, ROOT, writeChapter, type Verse } from "./lib/world";
import { daggerNotes } from "./lib/charles-daggers";
import { alignTokens, englishVocab, keyOf } from "./lib/ocr-merge";
import { fill, hyphenRule, lineWords, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";

const RAW = "gap-14";
/** The scans' OCR files, downloaded for batch 10. */
const SCANS = "gap-10/scans";
type Chapter = { title?: string; verses: Verse[]; note?: string };
const rawPath = (...p: string[]) => path.join(ROOT, "data", "raw", RAW, ...p);

/** The hard checks every verse must pass before it is written. (The one "=" this print has in its text, "(= αἰών)" at 2 Baruch 56:3, is let through.) */
function check(where: string, t: string, oddQuotesOk = false, oddBracketsOk = false) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (!oddQuotesOk && (t.match(/"/g) ?? []).length % 2) throw new Error(`${where}: unbalanced double quotation marks: ${t.slice(0, 160)}`);
  if (/[“”‘’]/.test(t)) throw new Error(`${where}: curly quotation marks (the house writes straight ones): ${t.slice(0, 120)}`);
  if (/\[\d+\]|_|=|\{\{|<\/?[a-z]+(?:\s+[a-z-]+=|\s*\/?>)|&[a-z]+;|\^|¶|\\|•|■|[¢@®°§|~}{]/.test(t.replace("(= αἰών)", ""))) throw new Error(`${where}: markup or an OCR mark left: ${t.slice(0, 120)}`);
  // square brackets (interpolations), round ones (words supplied) and angle ones (restorations) must pair up
  if (!oddBracketsOk && (t.match(/\[/g) ?? []).length !== (t.match(/\]/g) ?? []).length) throw new Error(`${where}: unbalanced square brackets: ${t.slice(0, 160)}`);
  if ((t.match(/\(/g) ?? []).length !== (t.match(/\)/g) ?? []).length) throw new Error(`${where}: unbalanced round brackets: ${t.slice(0, 160)}`);
  if (!oddBracketsOk && (t.match(/[<⟨]/g) ?? []).length !== (t.match(/[>⟩]/g) ?? []).length) throw new Error(`${where}: unbalanced angle brackets: ${t.slice(0, 160)}`);
  // note figures or marks left glued to a word or a stop; the daggers, which are left out
  if (/[a-z][,;:.!?'"\])]?\d|\d[a-z]|[A-Za-z][,;:.][!?*†‡]|\*|†|‡/i.test(t.replace(/\b\d+(?:st|nd|rd|th)\b/g, ""))) throw new Error(`${where}: a figure or mark stuck to a word (a note mark? a dagger?): ${t.slice(0, 160)}`);
  // points of omission are always spaced in this print (". . ."): run together, they are the OCR's or a witness's
  if (/\.\.\.|\w\.\.(?!\.)/.test(t)) throw new Error(`${where}: unspaced points of omission: ${t.slice(0, 160)}`);
  // a lone figure left in a verse (a verse number the split did not take)
  if (/(?:^|\s)\(?\d{1,3}\)?(?=\s|,(?!\d{3})|$)/.test(t)) throw new Error(`${where}: a lone figure (a verse number left in the text?): ${t.slice(0, 160)}`);
  // (one blank line inside a verse is allowed: a paragraph break inside a verse; one line break: a line of verse)
  if (/ {2}|^\s|\s$| [,;:.!?]|\n\n\n|^\n|\n$| \n|\n /.test(t.replace(/ ?\.(?: \.)+(?: (?=[,;:.]))?/g, "."))) throw new Error(`${where}: spacing: ${JSON.stringify(t.slice(0, 120))}`);
}

async function writeBook(work: string, version: string, book: string, chapters: Chapter[], expect?: number, oddQuotes = new Set<string>(), oddBrackets = new Set<string>()) {
  if (expect !== undefined && chapters.length !== expect) throw new Error(`${work}/${book}: ${chapters.length} chapters, expected ${expect}`);
  for (const [i, c] of chapters.entries()) {
    if (!c.verses.length) throw new Error(`${work}/${book} ${i + 1}: empty`);
    for (const v of c.verses) check(`${work}/${book} ${i + 1}:${v.v}`, v.t, oddQuotes.has(`${book} ${i + 1}:${v.v}`), oddBrackets.has(`${book} ${i + 1}:${v.v}`));
  }
  // the allow-lists must themselves be true: every verse in them really is unbalanced
  for (const k of oddQuotes) {
    if (!k.startsWith(`${book} `)) continue;
    const [c, v] = k.split(" ")[1].split(":").map(Number);
    const x = chapters[c - 1]?.verses.find((y) => +y.v === v);
    if (!x || (x.t.match(/"/g) ?? []).length % 2 === 0) throw new Error(`${work}/${book} ${k}: listed as unbalanced in the print, but it is not`);
  }
  for (const k of oddBrackets) {
    if (!k.startsWith(`${book} `)) continue;
    const [c, v] = k.split(" ")[1].split(":").map(Number);
    const x = chapters[c - 1]?.verses.find((y) => +y.v === v);
    if (!x || ((x.t.match(/\[/g) ?? []).length === (x.t.match(/\]/g) ?? []).length && (x.t.match(/⟨/g) ?? []).length === (x.t.match(/⟩/g) ?? []).length)) throw new Error(`${work}/${book} ${k}: listed as unbalanced brackets, but it is not`);
  }
  for (const [i, c] of daggerNotes(book, chapters).entries()) await writeChapter(work, version, book, i + 1, c.verses, c.note, c.title);
  const words = chapters.reduce((n, c) => n + c.verses.reduce((m, v) => m + v.t.split(/\s+/).length, 0), 0);
  console.log(`${work.padEnd(22)} ${version.padEnd(14)} ${book.padEnd(26)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses ${String(words).padStart(7)} words`);
  return words;
}

// ───────────────────────────── scans ─────────────────────────────

const iaUrl = (id: string, file: string) => `https://archive.org/download/${id}/${encodeURIComponent(file)}`;
/** Scans whose archive.org files are not named after their id: the name they are cached under → [id, file stem]. */
const IA_ALIAS: Record<string, [string, string]> = {
  charles2: ["Charles_The-Apocrypha-of-the-Old-Testament-vol-2_1913", "charles2"],
};
const iaFile = (name: string, ext: string) => (IA_ALIAS[name] ? iaUrl(IA_ALIAS[name][0], `${IA_ALIAS[name][1]}${ext}`) : iaUrl(name, `${name}${ext}`));
const iaText = (name: string) => cached(SCANS, `${name}.txt`, iaFile(name, "_djvu.txt")).then((t) => t.replace(/\r/g, ""));

/**
 * Windows' built-in OCR of the base scan's page images (scripts/windows-ocr.ps1 over PyMuPDF renders at 300 dpi, grey,
 * data/raw/gap-11/img300; data/raw/gap-11/winocr-charles.txt: "### pdf page N", then "boxes<TAB>text" per line).
 */
const winocrText = (name: string) => readFile(rawPath(`${name}.txt`), "utf8").then((t) => t.replace(/\r/g, "").split("\n").filter((l) => !l.startsWith("###")).map((l) => l.replace(/^[^\t]*\t/, "")).join("\n"));

/** A line of the base, and its text's left edge (the first word that is no margin figure) and right edge. */
type PLine = DLine & { textX: number; right: number };

/** Windows' OCR as a base: its lines with their places, page by page. */
async function winocrLines(name: string): Promise<PLine[][]> {
  const pages: PLine[][] = [];
  let page = -1;
  for (const row of (await readFile(rawPath(`${name}.txt`), "utf8")).replace(/\r/g, "").split("\n")) {
    const m = /^### pdf page (\d+)/.exec(row);
    if (m) {
      page = +m[1];
      pages[page] = [];
      continue;
    }
    const [boxes, t] = row.split("\t");
    if (t === undefined || !t.trim()) continue;
    const bs = boxes.split(" ").map((b) => b.split(",").map(Number));
    const top = Math.min(...bs.map((b) => b[1]));
    const ws = t.trim().split(/\s+/);
    const first = ws.length === bs.length ? ws.findIndex((w) => !/^\(?[\d,.]+\)?$/.test(w)) : 0;
    pages[page].push({ page, x: bs[0][0], top, h: Math.max(...bs.map((b) => b[1] + b[3])) - top, t: t.trim(), boxes: bs, textX: bs[Math.max(0, first)][0], right: Math.max(...bs.map((b) => b[0] + b[2])) });
  }
  return pages;
}

/** What a dump shows for a verse's breaks: " / " a line break, " ¶ " a paragraph break. */
const shown = (t: string) => t.replace(/\n\n/g, " ¶ ").replace(/\n/g, " / ");

/**
 * Readings from the page images, one per line: "ref|as the vote has it|as printed" ("#" lines are notes; "\n" is a
 * line break, "\n\n" a paragraph break, "¦" a "|"). The old text must stand exactly once in the text; "ref|=|text"
 * replaces the whole of it. Every row must be used.
 */
function applyRead(name: string, table: string, verses: Map<string, string>, quiet = false) {
  let n = 0;
  const failed: string[] = [];
  for (const row of table.split("\n")) {
    if (!row.trim() || row.startsWith("#")) continue;
    const [ref, bad, good] = row.split("|").map((x) => x.replace(/\\n/g, "\n").replace(/¦/g, "|"));
    if (good === undefined) throw new Error(`${name}: bad row ${row}`);
    const t = verses.get(ref);
    if (t === undefined) {
      failed.push(`${name}: no verse ${ref}`);
      continue;
    }
    if (bad === "=") verses.set(ref, good);
    else {
      const at = t.indexOf(bad);
      if (at < 0 || t.indexOf(bad, at + 1) >= 0) {
        failed.push(`${name} ${ref}: "${bad}" ${at < 0 ? "not found" : "found twice"}`);
        continue;
      }
      verses.set(ref, t.slice(0, at) + good + t.slice(at + bad.length));
    }
    n++;
  }
  if (failed.length) throw new Error(`${failed.length} rows did not apply:\n${failed.join("\n")}`);
  if (!quiet) console.log(`${name}: ${n} readings from the page images`);
  writeFileSync(rawPath(`${name}-read.tsv`), [...verses].map(([ref, t]) => `${ref}\t${shown(t)}`).join("\n") + "\n");
}

/** A line of a text as the walkers leave it: its text (key), and how it joins the line before (a paragraph, a line of verse, or run on). */
type TLine = PLine & { key: string; join: "para" | "line" | "run" };

/**
 * The vote, the guards and the dumps, for one text: each word of the base settled by the witnesses; the texts (by key)
 * as the vote leaves them. `pre` mends a line's text before it is cut into words (base lines and witness texts alike);
 * `fixw` mends the OCR's habits with a word; `drop` is a token that is no word of the text.
 */
async function vote(name: string, lines: TLine[], wits: [string, number][], fixw: (w: string) => string, drop: (w: string) => boolean, pre: (t: string) => string = (t) => t) {
  const vocab = await englishVocab();
  const wtexts = (await Promise.all(wits.map(([w]) => (w.startsWith("winocr-") ? winocrText(w) : iaText(w))))).map(pre);
  lines = lines.map((l) => ({ ...l, t: pre(l.t) }));
  const join = hyphenRule(lines.map((l) => l.t).join("\n"), wtexts, vocab);
  const words = lineWords(lines.map((l) => ({ t: l.t, kind: l.key })), join, fixw).filter((x) => !drop(x.w));
  const witnesses: Witness[] = wits.map(([w, weight], k) => ({ name: w, weight, words: tokens(wtexts[k], join).map(fixw).filter((x) => !drop(x)) }));
  const r = settle(words.map((x) => x.w), words.map((x) => lines[x.line].page), witnesses, vocab);
  // A word at a page's edge (last before the turn, first after it) has no neighbour on its own page to hold the
  // witnesses' alignment, and they can pair it with a copy in the footnotes or the running head (Pss. 4:1 "the Lord,"
  // became the footnote's "the Lord..."): there the base's own reading stands, and each such change is listed
  // (<name>-edges.txt) for a look at the images.
  {
    const edges: string[] = [];
    words.forEach((x, i) => {
      const pg = lines[x.line].page;
      const edge = (i + 1 < words.length && lines[words[i + 1].line].page !== pg) || (i > 0 && lines[words[i - 1].line].page !== pg);
      const got = r.out[i].filter((w) => w !== '"');
      if (edge && got.join(" ") !== x.w.replace(/["“”]/g, "")) {
        edges.push(`pdf ${pg}\t${x.w} (vote: ${got.join(" ")})`);
        const q = r.out[i].filter((w) => w === '"');
        r.out[i] = [...(r.out[i][0] === '"' ? q.slice(0, 1) : []), x.w.replace(/["“”]/g, ""), ...(r.out[i].at(-1) === '"' && r.out[i].length > 1 ? q.slice(-1) : [])];
      }
    });
    await writeFile(rawPath(`${name}-edges.txt`), edges.join("\n") + "\n");
    console.log(`${name}: ${edges.length} changes at a page's edge undone (${name}-edges.txt)`);
  }
  console.log(`${name}: ${words.length} words; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  // the guard against lines lost from the text: every run of 5 or more words that two witnesses have between two of
  // the base's words on one page → <name>-gaps.txt, each read on the images
  {
    const gapRuns = new Map<number, string[]>();
    for (const w of witnesses) {
      const m = fill(alignTokens(words.map((x) => keyOf(x.w)), w.words.map(keyOf)));
      for (let i = 0; i + 1 < words.length; i++)
        if (m[i] >= 0 && m[i + 1] - m[i] > 5 && m[i + 1] - m[i] < 60 && lines[words[i].line].page === lines[words[i + 1].line].page) gapRuns.set(i, [...(gapRuns.get(i) ?? []), w.words.slice(m[i] + 1, m[i + 1]).join(" ")]);
    }
    const rows = [...gapRuns].filter(([, rs]) => rs.length >= 2).map(([i, rs]) => `${i}\tpdf ${lines[words[i].line].page}\t${words[i].w} | ${words[i + 1].w}\t${rs[0].slice(0, 300)}`);
    await writeFile(rawPath(`${name}-gaps.txt`), rows.join("\n") + "\n");
    console.log(`${name}: ${rows.length} runs of 5+ words in two witnesses that the base lacks (${name}-gaps.txt)`);
  }
  const around = (i: number) => words.slice(Math.max(0, i - 5), i + 6).map((x, k) => (k === Math.min(5, i) ? `[${x.w}]` : x.w)).join(" ");
  await writeFile(
    rawPath(`${name}-doubts.txt`),
    r.doubts.map((d) => `pdf ${lines[words[d.at].line].page}\t${d.kind}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n") + "\n",
  );
  for (let i = 0; i + 1 < words.length; i++) {
    const a = lines[words[i].line];
    const b = lines[words[i + 1].line];
    if (words[i].line !== words[i + 1].line && (a.key !== b.key || b.join !== "run") && /^["“”]/.test(words[i + 1].w) && r.out[i].at(-1) === '"') {
      r.out[i].pop();
      r.out[i + 1].unshift('"');
    }
  }
  const out = lines.map(() => [] as string[]);
  words.forEach((x, i) => out[x.line].push(...r.out[i]));
  // the settled text line by line, page by page, for the readers (who read it beside the page images)
  {
    const rows: string[] = [];
    let pg = -1;
    lines.forEach((l, i) => {
      if (l.page !== pg) rows.push(`=== pdf ${(pg = l.page)}`);
      rows.push(`${l.key.includes(":title") ? "head " : l.join === "para" ? "  ¶  " : l.join === "line" ? "  /  " : "     "}${out[i].join(" ").replace(/ +([,;:.!?])/g, "$1")}`);
    });
    await writeFile(rawPath(`${name}-pages.txt`), rows.join("\n") + "\n");
  }
  const verses = new Map<string, string>();
  const pageOf = new Map<string, number[]>();
  lines.forEach((l, i) => {
    const t = out[i].join(" ").replace(/ +([,;:.!?])/g, "$1").trim();
    if (!t) return;
    verses.set(l.key, verses.has(l.key) ? `${verses.get(l.key)}${l.join === "para" ? "\n\n" : l.join === "line" ? "\n" : " "}${t}` : t);
    pageOf.set(l.key, [...new Set([...(pageOf.get(l.key) ?? []), l.page])]);
  });
  for (const [k, t] of verses)
    verses.set(
      k,
      t
        .split("\n\n")
        .map((p) => p.split("\n").map((x) => x.replace(/ +([,;:.!?])/g, "$1").replace(/ {2,}/g, " ").trim()).join("\n"))
        .map((p) => quotes(p.replace(/\n/g, " \u0001 ")).replace(/ ?\u0001 ?/g, "\n").replace(/(["']) (?=["'](?:[\s—]|$))/g, "$1").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/ ?— ?/g, "—"))
        .join("\n\n"),
    );
  return { verses, pageOf, words, lines };
}

/** The dumps the readers work from: the text with its PDF pages, and what the hard checks would stop on. */
async function dumps(name: string, verses: Map<string, string>, odd: string[] = []) {
  await writeFile(rawPath(`${name}-text.tsv`), [...verses].map(([ref, t]) => `${ref}\t${shown(t)}`).join("\n") + "\n");
  const fails: string[] = [];
  for (const [k, t] of verses)
    try {
      check(k, t, odd.includes(k));
    } catch (e) {
      fails.push((e as Error).message.replace(/\n/g, " / "));
    }
  await writeFile(rawPath(`${name}-checks.txt`), fails.join("\n") + "\n");
  console.log(`${name}: ${fails.length} verses the hard checks would stop on (${name}-checks.txt)`);
}

// ───────────────────────────── Charles, APOT vol. 2 (1913) ─────────────────────────────

const BASE = "winocr-charles";
const BASE_SCAN = "apocryphapseudep0002rhch_w1w3";
const WITS: [string, number][] = [
  [BASE_SCAN, 1],
  ["charles2", 1],
  ["apocryphapseudep02charuoft", 0.5],
];

/** Where each page's footnotes begin (y in the 300 dpi render): everything below is cut. */
const CUT: Record<number, number> = {
  500: 1256,
  501: 1290,
  502: 1589,
  503: 1555,
  504: 1256,
  505: 2200,
  506: 1817,
  507: 871,
  508: 1898,
  509: 1628,
  510: 1253,
  511: 1763,
  512: 1437,
  513: 1253,
  514: 1420,
  515: 1402,
  516: 1167,
  517: 1283,
  518: 1613,
  519: 1813,
  520: 1584,
  521: 1480,
  522: 2050,
  523: 1850,
  524: 2030,
  525: 1703,
  526: 1832,
  527: 1764,
  528: 2055,
  529: 1849,
  530: 2140,
  531: 2122,
  532: 1835,
  533: 1817,
  534: 1876,
  535: 2142,
  536: 1885,
  537: 2130,
  538: 2000,
  539: 1928,
  540: 1903,
  541: 1751,
  542: 2630,
  543: 1850,
  544: 2145,
  545: 1120,
  552: 1389,
  553: 1218,
  554: 1243,
  555: 1625,
  556: 1162,
  557: 1648,
  558: 1360,
  559:1430,
  560: 1003,
};

/** (the fix table: every correction of the settled text, read against the page images) */
const FIXES = String.raw`
# pdf 500
500.1| i-ix.|
500.2|= B|
500.6|4sin.|sin.
500.9| 2:|
# pdf 501
501.5|presence,O|presence, O
501.9| g|
501.16|=|IV. 2-7. The heavenly Jerusalem.
501.16|HEAD
501.22|Moseson|Moses on
# pdf 502
502.1|HEAD
502.22|=|VI-VIII. Invasion of the Chaldeans and their Entrance into the City after the Sacred Vessels were hidden and the City's Walls overthrown by Angels.
502.22|HEAD
502.23|DEL
# pdf 503
503.7|JOIN|/
503.14|JOIN|/
503.15|say: "|say:
503.16|We have|"We have
503.16|JOIN|/
503.17|JOIN|/
503.18|And tye have seized the placet|And ye have seized the place
503.18|JOIN|/
503.22|JOIN|/
503.23|JOIN|/
503.24|JOIN|/
503.28|=|IX-XII. 4. First Fast of seven Days: Baruch to remain amid the Ruins of Jerusalem and Jeremiah to accompany the Exiles to Babylon. Baruch's Dirge over Jerusalem.
503.28|HEAD
503.29|DEL
# pdf 504
504.1| ix. xxv.|
504.2|days.,|days.
504.5| 4,|
504.9-25|JOIN|/
# pdf 505
505.1-32|JOIN|/
505.23|say: "|say:
505.24|Guard|"Guard
505.25|stewards. "|stewards."
505.33|JOIN|/
505.34-44|JOIN|/
# pdf 506
506.1-8|JOIN|/
506.9|=|"Blessed are ye more than we who live."'
506.9|JOIN|/
506.10-12|DEL
506.13|=|But I will say this as I think.\nAnd I will speak against thee, O land, which art prospering.\nThe noonday does not always burn.\nNor do the rays of the sun constantly give light.\nDo not expect [and hope] that thou wilt always be prosperous and rejoicing.\nAnd be not greatly uplifted and boastful.\nFor assuredly in its own season shall the (divine) wrath awake against thee.\nWhich now in long-suffering is held in as it were by reins.
506.13|JOIN|¶
506.14-32|DEL
506.33|=|XII. 5-XIII. Second Fast. Revelation as to the coming Judgement on the Heathen.
506.33|HEAD
506.34|=|And when I had said these things, I fasted seven days.
506.35-36|DEL
# pdf 507
507.1|=|And it came to pass after these things, that I, Baruch, was standing upon Mount Zion, and lo! a voice came from the height and said unto me: 'Stand upon thy feet, Baruch, and hear the word of the mighty God.'
507.1|JOIN|¶
507.2-12|DEL
# pdf 508
508.1|'(This is the evil) and|'⟨This is the evil⟩ and
508.4|them: "|them:
508.5|" Ye|"Ye
508.5-12|JOIN|/
508.13-14|DEL
508.15|=|But now, ye peoples and nations, ye are guilty\nBecause ye have always trodden down the earth,\nAnd used the creation unrighteously.\nFor I have always benefited you.\nAnd ye have always been ungrateful for the beneficence.
508.15|JOIN|/
508.16-25|DEL
508.26|=|XIV-XIX. The Righteousness of the Righteous has profited neither them nor their City; God's Judgements are incomprehensible; the World was made for the Righteous, yet they pass and the World remains (XIV). Answer--Man knows God's Judgements and has sinned willingly. This World is a Weariness to the Righteous but the next is theirs (XV), to be won through Character whether a Man's Time here be long or short (XVI-XVII). Final Weal or Woe—the supreme Question (XVIII-XIX).
508.26|HEAD
508.27-31|DEL
508.32|=|And I answered and said: 'Lo! Thou hast shown me the method of the times, and that which shall be after these things, and Thou hast said unto me, that the retribution, which has been spoken of by Thee, shall come upon the nations. And now I know that those who have sinned are many, and they have lived in prosperity, and departed from the world, but that few nations will be left in those times, to whom those words shall be said which Thou didst say. For what advantage is there in this, or what (evil), worse than what we have seen befall us, are we to expect to see?
508.32|JOIN|¶
508.33-36|DEL
509.1-23|DEL
# pdf 509
509.26|us life, "|us life,"
509.25|said to the dead: " Give|said to the dead: "Give
509.30|O LorD,|O LORD,
509.30|JOIN|/
509.33|JOIN|/
509.36|Foras|For as
509.36|JOIN|¶
# pdf 510
510.6|O Lorp,|O LORD,
510.16|said: " Man|said: "Man
510.16|judgement"— On|judgement"—On
510.18| 6ing.|
510.25|O Lorb,|O LORD,
# pdf 511
511.1|'And the|And the
511.11|J Ic|He
511.12|said: "|said:
511.13|Behold|"Behold
511.13|death, "|death,"
511.13|JOIN|/
511.14|JOIN|/
511.17-20|JOIN|/
511.30|HEAD
# pdf 512
512.9|XX 1-11.|XXI. 1-11.
512.9|HEAD
512.10|HEAD
512.21|findignationt.|indignation.
# pdf 513
513.3|HEAD
513.14|HEAD
513.21|usa|us a
# pdf 514
514.6|=|XXII-XXIII. God's Reply to Baruch's Prayer: He will fulfil His Promise: Time needed for its Accomplishment: Things must be judged in the Light of their Consummation (XXII). Till all Souls are born the End cannot come (XXIII).
514.6|HEAD
514.7-8|DEL
514.15|Ora|Or a
# pdf 515
515.1|=|XXIV. The coming Judgement.
515.1|HEAD
515.11|=|XXV-XXVI. 1. Sign of the coming Judgement.
515.11|HEAD
515.19| xxvi=|
515.21|=|XXVII-XXX. 1. The Twelve Woes that are to come upon the Earth: the Messiah and the temporary Messianic Kingdom.
515.21|HEAD
515.22|DEL
515.23| xxvii-xxx|
515.24| Al|
# pdf 516
516.11| xxviii. 4-5|
516.12| E|
516.20|this thisland|this land
# pdf 517
517.10|HEAD
517.11| 2—|
517.13| sumincy|
517.14| xxv.|
517.18|HEAD
517.21|JOIN|¶
517.22|JOIN|/
517.23|JOIN|/
# pdf 518
518.1|JOIN|/
518.2|JOIN|/
518.3-5|JOIN|/
518.6|pro- tect|pro-
518.7|you in|tect you in
518.15|said: Whither|said: 'Whither
518.19|said unto thee: " Look|said unto thee: "Look
518.19|tint|in
518.23|=|XXXIV-XXXV. Lament of Baruch.
518.23|HEAD
518.27| 851|
518.29|O that|'O that
518.29-32|JOIN|/
# pdf 519
519.1-5|JOIN|/
519.6|=|XXXVI-XXXVII. The Vision of the Forest, the Vine, the Fountain and the Cedar.
519.6|HEAD
519.7| xxxvi.-xl|
519.8|= A|
519.10|4a fountain|a fountain
519.30|=|XXXVIII-XL. Interpretation of the Vision.
519.30|HEAD
519.31|O Lorn,|O LORD,
519.32|wisdom guidance.|wisdom is right guidance.
519.32|life,and|life, and
519.33|Züf¯fiath|soul hath
# pdf 520
520.21|HEAD
520.22| xli-xlii|
520.23|= B?|
520.30|say— To|say—"To
# pdf 521
521.9|said to it: " Give|said to it: "Give
521.10|its time".|its time".'
521.11|=|XLIII. Baruch told of his Death and bidden to give his last Commands to the People.
521.11|HEAD
521.12-19|JOIN|/
521.13|DEL
521.20|JOIN|¶
521.22|=|XLIV. 1-8, XLV-XLVI. Baruch tells the Elders of his impending Death, but encourages them to expect the Consolation of Zion.
521.22|HEAD
521.23|DEL
521.26-27|JOIN|/
# pdf 522
522.1-36|JOIN|/
522.14| xliv. 8-15|
522.37| xlv-xlvi.|
522.38|=|teach them, ye will quicken them.'
522.38|JOIN|run
522.39|=|And my son and the elders of the people answered and said unto me: 'Has the Mighty One
522.40|=|humiliated us to such a degree
522.40|JOIN|run
522.41|JOIN|/
# pdf 523
523.1-12|JOIN|/
523.13| xlvi. 60-7|
523.14|=|But with regard to the word that I was to be taken I did not make (it) known to them or to my son.]
523.14|JOIN|run
523.17|=|had been spoken unto me, and I sat there, and fasted seven days.
523.17|JOIN|run
523.18|=|XLVIII. 1-47. Prayer of Baruch.
523.18|HEAD
523.20-31|JOIN|/
# pdf 524
524.1|fcr|for
524.23|parents, " Beget us, "|parents, "Beget us,"
524.24|say, " Receive us. "|say, "Receive us."
524.1-99|JOIN|/
# pdf 525
525.1-5|JOIN|/
525.8-13|JOIN|/
525.15|Therefore fore|Therefore
525.16|For. For,that|For that
525.20-35|JOIN|/
525.30|tAnd|And
525.33|" Where|"Where
525.34|itself? "|itself?"
# pdf 526
526.1-24|JOIN|/
526.25-29|JOIN|run
526.30|HEAD
526.31|But now|['But now
526.32-35|JOIN|/
# pdf 527
527.1|=|XLIX-LII. The Nature of the Resurrection Body: the final Destinies of the Righteous and the Wicked.
527.1|HEAD
527.2|DEL
527.5|" In|"In
527.5-19|JOIN|/
527.12|world?"' P "|world?"'
# pdf 528
528.1-14|JOIN|/
528.15-20|JOIN|run
528.21-43|JOIN|/
528.25|(not)|⟨not⟩
528.43|you.'] I|you.']
# pdf 529
529.1|=|LIII-LXXIV. The Messiah Apocalypse.
529.1|HEAD
529.2|=|LIII. The Vision of the Cloud with black and white Waters.
529.2|HEAD
529.3| liii— lxxiv|
529.4|= A|
529.8|like- ness|likeness
529.22|=|LIV-LV. Baruch's Prayer for an Interpretation of the Vision: Ramiel's advent for this Purpose.
529.22|HEAD
529.23|DEL
529.25-27|JOIN|/
529.28|JOIN|run
529.29-33|JOIN|/
529.30|(Thou)|⟨Thou⟩
529.32|(Thou)|⟨Thou⟩
529.32|tcomet|come
# pdf 530
530.1-99|JOIN|/
530.1|(Thou)|⟨Thou⟩
530.28|of lifet.|of life.
530.41|JOIN|run
# pdf 531
531.1-5|JOIN|/
531.6|JOIN|run
531.7-9|JOIN|/
531.9| 551|
531.17-20|JOIN|/
531.21|JOIN|run
531.22-23|JOIN|/
531.24|JOIN|run
531.25-26|JOIN|/
531.27|JOIN|run
531.28-29|JOIN|/
531.30|=|LVI-LXXIV. Interpretation of the Vision. The black and bright Waters symbolize the World's History from Adam to the Advent of the Messiah.
531.30|HEAD
531.31|DEL
531.38|world(= aiév)|world (= αἰών)
# pdf 532
532.1-12|JOIN|/
532.13| g|
532.18|14in|in
532.18|(no)|⟨no⟩
532.20| 571|
532.24-28|JOIN|/
532.28| 581|
# pdf 533
533.12|JOIN|¶
533.16|thcu|thou
533.18-31|JOIN|/
# pdf 534
534.5|(of God)|⟨of God⟩
534.11|4the|the
534.11|said: " Behold|said: "Behold
534.12|Zion. "|Zion."
534.13-14|JOIN|/
534.15|JOIN|¶
534.23| 641|
534.34|named " the impious",|named "the impious",
# pdf 535
535.10|fire,and|fire, and
535.20-34|JOIN|/
535.24|" She|"She
535.35|JOIN|run
535.36-40|JOIN|/
# pdf 536
536.10|4them.|them.
536.14|JOIN|¶
536.16-41|JOIN|/
536.37|JOIN|run
# pdf 537
537.4-5|JOIN|/
537.1|JOIN|¶
# pdf 538
538.1|=|LXXV. Baruch's Hymn on the Unsearchableness of God's Ways and on His Mercies through which the Faithful shall attain to a blessed Consummation.
538.1|HEAD
538.2|DEL
538.4-23|JOIN|/
538.24|=|LXXVI. Baruch bidden to instruct the People for forty days and then to hold himself ready for his Assumption on the Advent of the Messiah.
538.24|HEAD
538.25|DEL
538.26|JOIN|¶
# pdf 539
539.1|=|LXXVII. Baruch's Admonition to the People and his writing of two Letters—one to the nine and a half tribes in Assyria and the other to the two and a half in Babylon.
539.1|HEAD
539.2|DEL
539.4| lxxxii—|
539.8-27|JOIN|/
539.33-35|JOIN|/
# pdf 540
540.1-3|JOIN|/
540.2|{trees of the forest}|trees of the forest
540.5-11|JOIN|/
540.5|'Shepherds|'Shepherds
540.7|Iftherefore|If therefore
540.12|JOIN|¶
540.28|=|LXXVIII-LXXXVI. The Epistle of Baruch the Son of Neriah which he wrote to the Nine and a Half Tribes.
540.28|HEAD
540.29|DEL
# pdf 541
541.21|(the consolation of)|⟨the consolation of⟩
541.26-33|JOIN|/
541.34|JOIN|¶
# pdf 542
542.1-28|JOIN|/
542.22| lxxxiii—|
542.38-41|JOIN|/
542.42-56|DEL
# pdf 543
543.1-12|JOIN|/
543.13-14|JOIN|run
543.13|JOIN|/
543.14|JOIN|/
543.15| lxxxiv—|
543.19|JOIN|run
543.28|andthe|and the
543.34-36|JOIN|/
# pdf 544
544.1-13|JOIN|/
544.14|JOIN|¶
544.16-34|JOIN|/
544.25|toshame,|to shame,
544.35|JOIN|¶
544.37-43|JOIN|/
# pdf 545
545.1-12|JOIN|/
545.13|JOIN|¶
545.16|=|LXXXVII. The Dispatch of the Letter to the Nine and a Half Tribes.
545.16|HEAD
537.20-43|JOIN|/
537.26|judgements.|judgements,
537.8|Hear now also|'Hear now also
514.4|(when)|⟨when⟩
530.28|fof life|of life
501.17|Dost thou think|['Dost thou think
543.34|that lxxxv|that
523.11|these. things|these things
515.24|begin-|beginning
515.25|ning of commotions.|of commotions.
518.6|pro-|protect
518.7|tect you|you
531.11|2a tree|a tree
# 3 Baruch, pdf 552-560, every line read against the page image
552.3|river¢ Gel+|river Gel
552.13|4the Almighty|the Almighty
552.13|(the things)|⟨the things⟩
552.14|60f God|of God
553.1|=|The First Heaven.
553.1|HEAD
553.5|dorne|borne
553.12|(from North to South, so great)|⟨from North to South, so great⟩
553.16|HEAD
554.5|¢he|the
554.6|(whether)|⟨whether⟩
554.9|HEAD
554.12|(And I proceeded)|⟨And I proceeded⟩
554.14|4in length|in length
554.18|(does this happen)|⟨does this happen⟩
555.10|shall J do|shall I do
555.22|(no)|⟨no⟩
555.23|4zs brother|his brother
555.26|by it. 1,|by it.
555.29|(by)|⟨by⟩
555.32|(and)|⟨and⟩
555.33|(was)|⟨was⟩
555.34|this is the|This is the
556.5|/arge|large
556.6|me,Read|me, Read
556.8|said, Lord, what|I said, Lord, what
556.8|ishis|is his
556.9|(And I said)|⟨And I said⟩
556.10|12the dew|the dew
556.15|Light- giver|Light-giver
557.1|/ength|length
557.8|before z¢|before it
557.13|sorenewed|so renewed
557.13|wherefore fore|wherefore
557.28|(he said to me)|⟨he said to me⟩
557.28|been. written|been written
557.32|inthe|in the
558.1|HEAD
558.4|as great|as great as
558.10|(what)|⟨what⟩
558.13|(only)|⟨only⟩
558.16|HEAD
558.22|¢hem|them
559.4|God. 121|God.
559.7|(who)|⟨who⟩
559.10|(neither)|⟨neither⟩
559.16|2them|them
559.28|God. 1,|God.
560.4|deliver z¢|deliver it
560.7|Lord.|Lord.]
560.12|(and)|⟨and⟩
560.14|¢hem|them
# second proofread (every line of 2 and 3 Baruch against the page images): quotation marks, spacing, layout
504.6|days.|days.'
509.30|JOIN|run
510.26|measureless?|measureless?'
516.24|each(?)|each (?)
517.21|JOIN|run
518.14|you. And|you.' And
523.13|JOIN|/
526.2|themselves(?)|themselves (?)
535.1|And the bright|'And the bright
540.32|peace. I|peace.' I
544.15|JOIN|run
544.36|JOIN|run
537.17-19|JOIN|/
`;

/** A line of the body: the margin's figures taken off its front (kept in `figs`), its text's left edge. */
type BLine = PLine & { figs: string };
function bodyLines(ls0: PLine[], page: number) {
  const merged: PLine[] = [];
  for (const l of ls0.slice().sort((a, b) => a.top - b.top)) {
    const m = merged.find((x) => Math.abs(x.top - l.top) < 14);
    if (!m) {
      merged.push({ ...l });
      continue;
    }
    const [a, b] = m.x <= l.x ? [m, l] : [l, m];
    Object.assign(m, { x: a.x, top: Math.min(a.top, b.top), t: `${a.t} ${b.t}`, boxes: [...a.boxes, ...b.boxes], right: Math.max(a.right, b.right) });
  }
  let ls = merged.sort((a, b) => a.top - b.top).filter((l) => l.top < (CUT[page] ?? 2900));
  while (ls.length && ls[0].top < 200 && /BAR ?U ?CH|^\W*\d*\W*$/.test(ls[0].t)) ls = ls.slice(1);
  // the text's left edge on this page: the leftmost place where many lines' words begin
  const long = ls.filter((l) => l.boxes.length > 6);
  const word = (l: PLine) => {
    const ws = l.t.split(/\s+/);
    const i = ws.length === l.boxes.length ? ws.findIndex((w) => /[A-Za-z]{2}|^[AIO]$/.test(w)) : 0;
    return l.boxes[Math.max(0, i)][0];
  };
  const firsts = long.map(word).sort((a, b) => a - b);
  const left = firsts[Math.floor(firsts.length * 0.15)] ?? 300;
  return ls.map((l): BLine => {
    const ws = l.t.split(/\s+/);
    let k = 0;
    if (ws.length === l.boxes.length) while (k < ws.length && l.boxes[k][0] < left - 18) k++;
    const bs = l.boxes.slice(k);
    return { ...l, t: ws.slice(k).join(" "), figs: ws.slice(0, k).join(" "), boxes: bs, x: bs[0]?.[0] ?? l.x, textX: (bs[0]?.[0] ?? l.x) - left };
  }).filter((l) => l.t);
}

/** Charles's headings over the sections (italic, centred): their first words. */
const HEADING = /^(?:[IVXLl1 ]+[.,]? ?\d?\s?[—–-]+ ?[IVXLl1]+[.,]|[IVXLl1 ]+[.,] \d+\s?[—–-]+ ?\d+[.,]|[IVXLl1 ]+[.,] [A-Z]|[IVXLl1 ]+[—–-]+[IVXLl1 ]+[.,])/;

type Text = { key: string; from: [number, RegExp]; to: [number, RegExp] };
const TEXTS: Text[] = [
  { key: "2bar", from: [500, /^And it came\.? to pass in the twenty/], to: [545, /^HERE ENDS/] },
  { key: "3bar", from: [552, /^A narrative and revelation/], to: [560, /^$^/] },
];

function textLines(pages: PLine[][], key: string, notesOut: string[]) {
  const T = TEXTS.find((x) => x.key === key)!;
  const out: (TLine & { figs: string })[] = [];
  let on = false;
  let done = false;
  let title = 0;
  for (let p = T.from[0]; p <= T.to[0] && !done && pages[p]; p++) {
    const lines = bodyLines(pages[p], p);
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (p === T.to[0] && T.to[1].test(l.t)) {
        done = true;
        break;
      }
      if (!on && p === T.from[0] && T.from[1].test(l.t)) on = true;
      if (!on) continue;
      const prev = out.at(-1);
      // a heading: centred (set well in), beginning with the chapters it covers; its second line centred too
      const head = l.textX > 80 && HEADING.test(l.t);
      const more = prev?.key.includes(":title") && l.textX > 80 && !l.figs && /^(?:[a-z]|were |the |of |and [A-Za-z])/.test(l.t);
      if (head) {
        out.push({ ...l, key: `${key}:title:${++title}`, join: "para" });
        continue;
      }
      if (more) {
        out.push({ ...l, key: prev!.key, join: "run" });
        continue;
      }
      const ind = l.textX > 40;
      const turn = l.textX > 100;
      const next = lines[i + 1];
      const inPoem = prev && !prev.key.includes(":title") && prev.textX > 40 && prev.join === "line";
      const join = !prev || prev.key.includes(":title") ? "para" : turn && prev.textX > 40 ? "run" : ind && (inPoem || (next && next.textX > 40 && !HEADING.test(next.t))) ? "line" : ind ? "para" : "run";
      out.push({ ...l, key, join });
    }
    if (on) notesOut.push(`${key}\tpdf ${p}\t${CUT[p] ?? "-"}`);
  }
  if (!on) throw new Error(`${key}: start not found`);
  return out;
}

/** The OCR's habits with this type: specks at a line's edge read as "|", "}", "_", ">" or "~". */
const charlesPre = (t: string) => t.replace(/(^|\s)[|}_~>]+(?=\s)/g, "$1").replace(/\s[|}_>]+(?=\s|$)/g, "").replace(/_+/g, " ");
const charlesWord = (w: string) => w.replace(/^[|}_~]+|[|}_~>»©]+$/g, "");

async function settleAll() {
  const pages = await winocrLines(BASE);
  const notes: string[] = [];
  const lines = [...textLines(pages, "2bar", notes), ...textLines(pages, "3bar", notes)];
  await writeFile(rawPath("charles-notes-cut.txt"), notes.join("\n") + "\n");
  const drop = (w: string) => /^(?:[*†‡|}_~+]{1,3}|\d{1,2}[,.']?)$/.test(w);
  const r = await vote("charles", lines, WITS, charlesWord, drop, charlesPre);
  // the lines as they stand after the vote, each with its margin figures: what the page-by-page reading works from
  const rows: string[] = [];
  let pg = -1;
  const text = (await readFile(rawPath("charles-pages.txt"), "utf8")).split("\n").filter((x) => x && !x.startsWith("==="));
  lines.forEach((l, i) => {
    if (l.page !== pg) rows.push(`=== pdf ${(pg = l.page)}`);
    const mark = l.key.includes(":title") ? "H" : l.join === "para" ? "¶" : l.join === "line" ? "/" : " ";
    rows.push(`${mark} ${(l as BLine).figs.padEnd(6)}|${text[i].slice(5)}`);
  });
  await writeFile(rawPath("charles-lines.txt"), rows.join("\n") + "\n");
  let n = 0;
  return {
    lines: lines.map((l, i): OutLine => {
      n = i && lines[i - 1].page === l.page ? n + 1 : 1;
      return { ref: `${l.page}.${n}`, key: l.key.split(":")[0], join: l.join, figs: (l as BLine).figs, t: text[i].slice(5), head: l.key.includes(":title"), dead: false };
    }),
  };
}


// ───────────────────────────── the print's lines, fixed, and cut into verses ─────────────────────────────

type OutLine = { ref: string; key: string; join: "para" | "line" | "run"; figs: string; t: string; head: boolean; dead: boolean };

/**
 * The fix table: "page.line|old|new" (old must stand exactly once in that line), "page.line|=|new" (the whole line),
 * "page.line|DEL" (no part of the text: a margin note, a footnote, the Greek column), "page.line|HEAD" (one of the
 * editor's headings), "page.line|JOIN|¶, / or run" (how the line follows the one before). "a-b" is a run of lines.
 */
function applyFixes(lines: OutLine[]) {
  const by = new Map(lines.map((l) => [l.ref, l]));
  const failed: string[] = [];
  let n = 0;
  for (const row of FIXES.split("\n")) {
    if (!row.trim() || row.startsWith("#")) continue;
    const [ref, op, ...rest] = row.split("|").map((x) => x.replace(/\\n/g, "\n"));
    const m = /^(\d+)\.(\d+)(?:-(\d+))?$/.exec(ref);
    if (!m) throw new Error(`bad row ${row}`);
    const targets: OutLine[] = [];
    for (let k = +m[2]; k <= +(m[3] ?? m[2]); k++) {
      const l = by.get(`${m[1]}.${k}`);
      if (l) targets.push(l);
      else if (!m[3]) failed.push(`no line ${ref}`);
    }
    for (const l of targets) {
      if (op === "DEL") l.dead = true;
      else if (op === "HEAD") l.head = true;
      else if (op === "JOIN") l.join = rest[0] === "¶" ? "para" : rest[0] === "/" ? "line" : "run";
      else if (op === "=") l.t = rest[0];
      else {
        const at = l.t.indexOf(op);
        if (at < 0 || l.t.indexOf(op, at + 1) >= 0) failed.push(`${ref}: "${op}" ${at < 0 ? "not found" : "found twice"} in "${l.t}"`);
        else l.t = l.t.slice(0, at) + rest[0] + l.t.slice(at + op.length);
      }
    }
    n++;
  }
  if (failed.length) throw new Error(`${failed.length} rows did not apply:\n${failed.join("\n")}`);
  console.log(`${n} rows of the fix table applied`);
}

const tidy = (t: string) =>
  t
    .split("\n\n")
    .map((p) => p.split("\n").map((x) => x.replace(/ +([,;:.!?])/g, "$1").replace(/ {2,}/g, " ").trim()).filter(Boolean).join("\n"))
    .filter(Boolean)
    .map((p) => quotes(p.replace(/\n/g, " \u0001 ")).replace(/ ?\u0001 ?/g, "\n").replace(/(["']) (?=["'](?:[\s—]|$))/g, "$1").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/ ?— ?/g, "—"))
    .join("\n\n");

// ───────────────────────────── chapters and verses ─────────────────────────────

/** Text with the spaces and quotation marks taken out, and where each character of it stands in the text. */
function bare(t: string) {
  let s = "";
  const at: number[] = [];
  for (let i = 0; i < t.length; i++)
    if (!/[\s'"]/.test(t[i])) {
      s += t[i];
      at.push(i);
    }
  return { s, at };
}

/**
 * The print gives verse numbers in the margin, beside the line in which the verse starts, so where each verse starts
 * is a table (scripts/data/gap-14/verses-2bar.txt: "chapter|first words of verse 1|first words of verse 2|…"), checked
 * against the margin figures the OCR read: a figure with no such start in its line stops the run unless it is listed.
 */
async function assemble(lines: OutLine[], key: string) {
  const own = lines.filter((l) => !l.dead && l.key === key);
  const body = own.filter((l) => !l.head);
  const T = tidy(body.map((l, i) => (i ? (l.join === "para" ? "\n\n" : l.join === "line" ? "\n" : " ") : "") + l.t).join(""));
  const B = bare(T);
  // where each line starts
  const pos: number[] = [];
  let cur = 0;
  for (const l of body) {
    const k = bare(tidy(l.t)).s.slice(0, 18);
    const i = B.s.indexOf(k, cur);
    if (i < 0 || i - cur > (body[pos.length - 1]?.t.length ?? 0) + 40) throw new Error(`${key}: line ${l.ref} not placed: ${l.t}`);
    pos.push(B.at[i]);
    cur = i + 1;
  }
  const table = (await readFile(path.join(ROOT, "scripts", "data", "gap-14", `verses-${key}.txt`), "utf8")).replace(/\r/g, "").split("\n").filter(Boolean);
  const starts: { c: number; v: number; at: number }[] = [];
  cur = 0;
  const midSentence: string[] = [];
  for (const [ci, row] of table.entries()) {
    const [c, ...ps] = row.split("|");
    if (+c !== ci + 1) throw new Error(`${key}: table row ${c} out of order`);
    for (const [vi, phrase] of ps.entries()) {
      const k = bare(phrase).s;
      let i = B.s.indexOf(k, cur);
      // at a word's edge
      while (i > 0 && /[A-Za-z]/.test(T[B.at[i] - 1] ?? "")) i = B.s.indexOf(k, i + 1);
      if (i < 0) throw new Error(`${key} ${c}:${vi + 1}: start not found: ${phrase}`);
      let at = B.at[i];
      // marks that open the verse go with it
      while (at > 0 && (/[[(⟨]/.test(T[at - 1]) || (/['"]/.test(T[at - 1]) && (at === 1 || /[\s[(⟨]/.test(T[at - 2]))))) at--;
      if (starts.length && !/[.?!:;,'"\])—]$/.test(T.slice(0, at).trimEnd())) midSentence.push(`${c}:${vi + 1}`);
      starts.push({ c: +c, v: vi + 1, at });
      cur = i + k.length;
    }
  }
  if (starts[0].at !== 0) throw new Error(`${key}: text before 1:1`);
  // the margin figures against the table
  const figBad: string[] = [];
  let figGood = 0;
  body.forEach((l, i) => {
    const ns = (l.figs.match(/\d+/g) ?? []).map(Number);
    if (!ns.length) return;
    const here = starts.filter((s) => s.at >= pos[i] - 2 && s.at < (pos[i + 1] ?? T.length) - 2);
    for (const n of ns) {
      if (here.some((s) => s.v === n || (s.v === 1 && (s.c === n || s.c * 10 + 1 === n)))) figGood++;
      else figBad.push(`${l.ref} figs "${l.figs}" (starts here: ${here.map((s) => `${s.c}:${s.v}`).join(" ") || "none"}) ${l.t.slice(0, 70)}`);
    }
  });
  await writeFile(rawPath(`figs-${key}.txt`), figBad.join("\n") + "\n");
  console.log(`${key}: ${starts.length} verse starts; ${figGood} margin figures agree, ${figBad.length} do not (figs-${key}.txt); starts inside a sentence: ${midSentence.join(" ") || "none"}`);
  const chapters: Chapter[] = table.map(() => ({ verses: [] }));
  starts.forEach((s, i) => chapters[s.c - 1].verses.push({ v: String(s.v), t: T.slice(s.at, starts[i + 1]?.at ?? T.length).trim() }));
  // the editor's headings: at the head of a chapter its title; inside a chapter, a note that says where
  let n = 0;
  for (const l of own) {
    if (!l.head) {
      n++;
      continue;
    }
    const s = starts.find((x) => x.at >= pos[n] - 2)!;
    const h = tidy(l.t).replace(/--/g, "—");
    const c = chapters[s.c - 1];
    if (s.v === 1) c.title = c.title ? `${c.title} ${h}` : h;
    else c.note = [c.note, `Charles's heading before verse ${s.v}: ${h}`].filter(Boolean).join(" ");
  }
  await writeFile(rawPath(`${key}-read.txt`), chapters.map((c, i) => `## ${i + 1}${c.title ? `  [${c.title}]` : ""}${c.note ? `  {${c.note}}` : ""}\n${c.verses.map((v) => `${v.v}. ${shown(v.t)}`).join("\n")}`).join("\n") + "\n");
  return chapters;
}

const addNote = (c: Chapter, t: string) => (c.note = [t, c.note].filter(Boolean).join(" "));

async function main() {
  const { lines } = await settleAll();
  applyFixes(lines);
  await writeFile(rawPath("lines-fixed.tsv"), lines.filter((l) => !l.dead).map((l) => `${l.ref}\t${l.key}\t${l.head ? "H" : l.join === "para" ? "¶" : l.join === "line" ? "/" : " "}\t${l.figs}\t${tidy(l.t).replace(/\n/g, " / ")}`).join("\n") + "\n");

  const two = await assemble(lines, "2bar");
  // the first heading stands above the superscription, outside the lines taken as text
  two[0].title = "I—IV. 1. Announcement of the coming Destruction of Jerusalem to Baruch.";
  addNote(two[0], "Above this chapter the print has: [Translated from the Greek into Syriac.]");
  const greek = "Here the print sets a fragment of the Greek text from Oxyrhynchus, with Charles's English of it, in a column beside his translation of the Syriac. Only the translation of the Syriac is given here.";
  for (const c of [12, 13, 14]) addNote(two[c - 1], greek);
  addNote(two[86], "After the last verse the print has: Here ends the Book of Baruch the Son of Neriah.");
  await rm(path.join(ROOT, "data", "texts", "ot-pseudepigrapha", "charles-apot", "2bar"), { recursive: true, force: true });
  await writeBook("ot-pseudepigrapha", "charles-apot", "2bar", two, 87, ODD_QUOTES, ODD_BRACKETS);

  const three = await assemble(lines, "3bar");
  // the print's Prologue has verses 1-3 of its own, before chapter 1: they stand in chapter 1 as 0a, 0b, 0c
  three[0].verses = three[0].verses.map((x, i) => (i < 3 ? { v: `0${"abc"[i]}`, n: `Prologue ${i + 1}`, t: x.t } : { v: String(i - 2), t: x.t }));
  addNote(three[0], "The first three verses here are the print's Prologue, which it numbers 1-3 before chapter 1.");
  addNote(three[0], "The text is H. M. Hughes's translation of the Greek. The readings of the Slavonic version stand in the volume's footnotes and are not given here.");
  await rm(path.join(ROOT, "data", "texts", "ot-pseudepigrapha", "charles-apot", "3bar"), { recursive: true, force: true });
  await writeBook("ot-pseudepigrapha", "charles-apot", "3bar", three, 17, ODD_QUOTES, ODD_BRACKETS);
}

/** Verses in which the print itself leaves a quotation or a bracket open (it runs on into another verse). */
const ODD_QUOTES = new Set<string>(["2bar 49:2", "2bar 49:3"]);
const ODD_BRACKETS = new Set<string>(["2bar 4:2", "2bar 4:7", "2bar 28:4", "2bar 28:5", "2bar 32:2", "2bar 32:4", "2bar 46:6", "2bar 46:7", "2bar 48:48", "2bar 48:50", "2bar 52:4", "2bar 52:7", "2bar 54:16", "2bar 54:18", "2bar 83:1", "2bar 83:22", "2bar 85:1", "2bar 85:15", "3bar 4:9", "3bar 4:15"]);

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
