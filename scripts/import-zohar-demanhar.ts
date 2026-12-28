/**
 * The Zohar, from its opening to the end of Lekh Lekha, in Nurho de Manhar's English ("The Sepher ha-Zohar, or Book of
 * Light"), first printed as a serial in The Word (ed. H. W. Percival; New York: Theosophical Publishing Co.); the end of
 * Lekh Lekha is in vol. 17 (1913). Public domain (published before 1931). A second version of the `zohar` work, beside
 * Mathers' Idras.
 *
 *   npx tsx scripts/import-zohar-demanhar.ts          (all)
 *   npx tsx scripts/import-zohar-demanhar.ts check    (also compare with archive.org's OCR of The Word, vols 11, 14-17:
 *                                                      exact matches only; every other word is listed for reading)
 *   ZDM_NO_READINGS=1 …                               (without the reading rows, to measure a proofreading method)
 *
 * Source: the Internet Sacred Text Archive's transcription (archive.sacred-texts.com/jud/zdm/, J. B. Hare, 2005),
 * scanned from and proofed against the Wizard's Bookshelf reprint (San Diego, 1980), a photographic reproduction of the
 * magazine articles. Pages are downloaded once into data/raw/zohar-demanhar/html (honest user agent, a pause between
 * pages, as robots.txt allows) and read from there.
 *
 * What is taken: de Manhar's text, his headings and his "Explanatory notes and remarks" (printed in the body, in smaller
 * type). Left out: his Preface (an essay on the Kabbalah, not translation), his footnotes, and everything sacred-texts
 * added: page numbers, the Zohar folio and Bible references in the margin, "[paragraph continues]". Hare's errata
 * (spelling fixes, marked as links to errata.htm) are put back to what the print has, as the other imports here follow
 * the print; each is listed in scripts/data/zohar-demanhar/errata-kept.txt.
 *
 * Books follow the Zohar's Torah portions (only Lekh Lekha is shipped for now: see BOOKS): the Introduction
 * (Hakdamah), Bereshith (Hare's chapters I-XL), Noah (XLI-LXXIX; the portion opens at folio 59b, inside his chapter XLI, whose first paragraphs are the last of Bereshith)
 * and Lekh Lekha (LXXX-CI). The Roman chapter numbers are not de Manhar's or the Zohar's: the transcriber (Hare) added
 * them "solely as placeholders" at breaks in the text, "not ... for citation". Chapter = one of his breaks, titled with
 * his number and de Manhar's heading; verse = paragraph.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cached, decodeEntities, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

const WORK = "zohar";
const VERSION = "demanhar";
const RAW = path.join(ROOT, "data", "raw", "zohar-demanhar");
const html = (f: string) => readFileSync(path.join(RAW, "html", f), "utf8");

/** pages (zdmNNN) of each book; the Introduction's chapter titles come from the index. */
/**
 * `ship`: written to data/texts. The transcription has OCR damage (real-word slips such as "he" for "be", "eves" for
 * "eyes", "Tune" for "Time"), so only what could be read against scans of the magazine is shipped: Lekh Lekha (The Word,
 * vols 14-17). The other books are still built into data/raw/zohar-demanhar/text.tsv for proofreading, but held back
 * until a scan of their volumes (The Word, vols 3-13) is found; Noah 1-15 and 33-39 are checked (vols 11, 14), 16-32 not.
 */
const BOOKS = [
  { book: "introduction", from: 2, to: 9, ship: false },
  { book: "bereshith", from: 10, to: 49, ship: false },
  { book: "noah", from: 50, to: 88, ship: false },
  { book: "lekh-lekha", from: 89, to: 110, ship: true },
];
const page = (n: number) => `zdm${String(n).padStart(3, "0")}.htm`;

/** Hare's errata, by anchor number: [as printed, as corrected]. */
function errata() {
  const out = new Map<string, [string, string]>();
  for (const m of html("errata.htm").matchAll(/<A NAME="(\d+)"><\/A>page \d+: '(.*?)'->'(.*?)'<\/P>/g)) out.set(m[1], [decodeEntities(m[2]), decodeEntities(m[3])]);
  return out;
}

/** The index's chapter names: "Chapter XL. Traditions Concerning Noah" for each page. */
function indexNames() {
  const out = new Map<string, string>();
  for (const m of html("index.htm").matchAll(/<A HREF="(zdm\d+\.htm)">([^<]+)<\/A>/g)) out.set(m[1], m[2].replace(/\s+/g, " ").trim());
  return out;
}

const SMALL = new Set(["of", "the", "and", "in", "to", "a", "an", "or", "on", "with", "from", "by", "into", "for", "at", "its", "his"]);
const titleCase = (t: string) =>
  t
    .replace(/[.:]$/, "")
    .toLowerCase()
    .replace(/[\p{L}']+/gu, (w, i: number) => (i && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1)))
    .replace(/'S\b/g, "'s");

type Block = { kind: "p" | "h"; t: string; afterPage: boolean; cont: boolean };

/** A page's body → headings and paragraphs, sacred-texts' additions taken off. */
function blocks(file: string, err: Map<string, [string, string]>, restored: string[]): Block[] {
  let b = html(file);
  b = b.slice(b.search(/<BODY>/i));
  b = b.slice(b.indexOf("<HR>") + 4);
  const end = [b.search(/<H3 ALIGN="CENTER">Footnotes<\/H3>/i), b.search(/<nav /i), b.search(/<HR>\s*<CENTER>/i)].filter((x) => x >= 0);
  b = b.slice(0, Math.min(...end));
  // a printed table (Lekh Lekha 1: "1. The One Absolute, above all = The sublime Kether…"): one line per row, one verse
  b = b.replace(/<table border="0">([\s\S]*?)<\/table>/gi, (_, inner: string) => {
    const rows = [...inner.matchAll(/<tr>([\s\S]*?)<\/tr>/gi)].map((r) =>
      [...r[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => c[1].replace(/<\/?p>/gi, " ").trim()).join(" "),
    );
    return `<p>${rows.join("<br>")}</p>`;
  });
  for (const [f, from, to] of READINGS) {
    if (f !== file || process.env.ZDM_NO_READINGS) continue;
    if (b.split(from).length !== 2) throw new Error(`${file}: reading "${from}" found ${b.split(from).length - 1} times`);
    b = b.replace(from, to);
  }
  b = b
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    // margin notes: Zohar folios and Bible references (sacred-texts')
    .replace(/<span class="margnote">[\s\S]*?<\/span>/gi, "")
    // footnote marks
    .replace(/<A HREF="#fn_\d+"><FONT SIZE="1">\d+<\/FONT><\/A>/gi, "")
    // errata: back to the print
    .replace(/<A HREF="errata\.htm#(\d+)">([\s\S]*?)<\/A>/gi, (_, n: string, shown: string) => {
      const e = err.get(n);
      if (!e) throw new Error(`${file}: errata #${n} not in the list`);
      if (decodeEntities(shown).trim() !== e[1].replace(/\u00a0/g, " ").trim() && !(e[1] === "\u00a0" && !shown.replace(/&nbsp;|\s/g, ""))) throw new Error(`${file}: errata #${n} shows "${shown}", the list says "${e[1]}"`);
      restored.push(`${file} | ${n} | ${e[0]} | ${e[1].replace(/\u00a0/g, "(nothing)")}`);
      return e[0];
    })
    .replace(/<A NAME="page_\w+"><FONT SIZE=1 COLOR=GREEN>p\. \w+<\/FONT><\/A>/gi, "\u0001");
  const out: Block[] = [];
  let afterPage = false;
  for (const m of b.matchAll(/<(h[1-6])[^>]*>([\s\S]*?)<\/\1>|<p[^>]*>([\s\S]*?)(?=<p[\s>]|<h[1-6][\s>]|$)/gi)) {
    const isHead = !!m[1];
    let raw = (isHead ? m[2] : m[3]) ?? "";
    const pageMark = raw.includes("\u0001");
    const cont = /<span class="contnote">/i.test(raw);
    raw = raw.replace(/<span class="contnote">[\s\S]*?<\/span>/gi, "");
    const t = decodeEntities(
      raw
        // (a line end in the HTML is a space; only <br> breaks a line)
        .replace(/\s*[\r\n]+\s*/g, " ")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/?DIR>/gi, "")
        .replace(/<[^>]+>/g, ""),
    )
      .replace(/\u0001/g, " ")
      // the print's dashes, typed "--" in the transcription
      .replace(/ ?-- ?/g, "—")
      .replace(/\( (?![\u0591-\u05c7])/g, "(")
      // (direction marks around the Hebrew letters)
      .replace(/[\u200e\u200f]/g, "")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t\r]+/g, " ")
      // (a removed note mark or a line end can leave a space before a comma)
      .replace(/ +([,;:!?])(?=[\s"')\]—]|$)/g, "$1")
      .replace(/ *\n */g, "\n")
      .replace(/\n{2,}/g, "\n")
      .trim();
    if (!t) {
      if (pageMark) afterPage = true;
      continue;
    }
    // (a page number inside a paragraph, mid-line: the paragraph runs on, nothing to note)
    out.push({ kind: isHead ? "h" : "p", t, afterPage: afterPage || (pageMark && !t), cont });
    afterPage = false;
  }
  return out;
}

/**
 * Where the transcription differs from the magazine (read on the scans of The Word, vols 14-17: "check"): page, as
 * transcribed, as printed. Each must stand exactly once on its page.
 */
const READINGS: [file: string, from: string, to: string][] = [
  ["zdm105.htm", "forsaken thy covenant a,'", "forsaken thy covenant * * *'"],
  ["zdm106.htm", "(2 Sam. XII. II)", "(2 Sam. XII. 11)"],
  ["zdm110.htm", "sitting in The presence", "sitting in the presence"],
  ["zdm089.htm", "= The individual<br>", "= The individual.<br>"],
  // punctuation, read on the scans after the punctuation comparison (word-punct.txt; every Lekh Lekha difference read)
  ["zdm089.htm", "thy tabernacles; oh Lord", "thy tabernacles, oh Lord"],
  ["zdm094.htm", "divine and higher life, It", "divine and higher life. It"],
  ["zdm097.htm", "in this world and in. the world", "in this world and in the world"],
  ["zdm106.htm", "confirmed in. this", "confirmed in this"],
  ["zdm106.htm", "idolatrous nations' Because", "idolatrous nations? Because"],
  ["zdm106.htm", "token of God, that is. the", "token of God, that is, the"],
  ["zdm108.htm", "accomplish in man, If", "accomplish in man. If"],
  ["zdm107.htm", "thy house.: 'Through", "thy house.' 'Through"],
  ["zdm107.htm", "world, he. made", "world, he made"],
  ["zdm107.htm", "the full-divine name", "the full divine name"],
  ["zdm098.htm", "(Deut. 1V.4)", "(Deut. IV.4)"],
  ["zdm099.htm", "CXXVIII. 3) .", "CXXVIII. 3)."],
  ["zdm109.htm", "XXXII. 9) . 'And", "XXXII. 9). 'And"],
  ["zdm109.htm", "choicest vine.' 'Which words", "choicest vine.' Which words"],
  ["zdm105.htm", "XXXII. 6).,", "XXXII. 6),"],
  // Hare's silent changes the scans show: the print's spelling and misprint kept, like his marked errata
  ["zdm099.htm", "learned of Lot's apostasy", "learned of Lot's apostacy"],
  ["zdm106.htm", "who have become joined unto", "who have become poined unto"],
  // read on the scans after an exact-match comparison with their OCR (every word that differs was looked at)
  ["zdm050.htm", "inherit the laud forever", "inherit the land forever"],
  ["zdm050.htm", "of which qualifies than to live", "of which qualifies them to live"],
  ["zdm051.htm", "who causes it to now into", "who causes it to flow into"],
  ["zdm052.htm", "he must not he beaten", "he must not be beaten"],
  ["zdm052.htm", "Furthermore, whose lives impurely", "Furthermore, whoso lives impurely"],
  ["zdm052.htm", "the lion (laich)", "the lion (laish)"],
  ["zdm052.htm", "on his own laud or property", "on his own land or property"],
  ["zdm053.htm", "amulets that made then impervious", "amulets that made them impervious"],
  ["zdm054.htm", "on may way", "on my way"],
  ["zdm057.htm", "unable to acid to", "unable to add to"],
  ["zdm061.htm", "similar to that which time just", "similar to that which the just"],
  ["zdm062.htm", "vayiqadshou (they were deified)", "vayiqadshou (they were defiled)"],
  ["zdm064.htm", "For He lath founded", "For He hath founded"],
  ["zdm082.htm", "words to asiph", "words lo asiph"],
  ["zdm082.htm", "into the eves, excites", "into the eyes, excites"],
  ["zdm089.htm", "may he justly applied", "may be justly applied"],
  ["zdm089.htm", "(Is. XLV III. 22.)", "(Is. XLVIII. 22.)"],
  ["zdm089.htm", "above thy fellows.' (Ps. XLI. 8.)", "above thy fellows.' (Ps. XLV. 8.)"],
  ["zdm089.htm", "Abraham 'my friends?'", "Abraham 'my friend?'"],
  ["zdm089.htm", "When is heard a great voice", "Then is heard a great voice"],
  ["zdm089.htm", "respecting the tour quarters", "respecting the four quarters"],
  ["zdm091.htm", "thou shalt he a blessing", "thou shalt be a blessing"],
  ["zdm091.htm", "withdrawn and withholder.", "withdrawn and withholden."],
  ["zdm099.htm", "do I hot fill", "do I not fill"],
  ["zdm104.htm", "blessed he the Lord who", "blessed be the Lord who"],
  ["zdm105.htm", "(Troy. X. 25)", "(Prov. X. 25)"],
  ["zdm106.htm", "in the eves of the Lord", "in the eyes of the Lord"],
  ["zdm106.htm", "make me to sec his sign", "make me to see his sign"],
  ["zdm106.htm", "Nov he who lives", "Now he who lives"],
  ["zdm107.htm", "let hem shout", "let them shout"],
  ["zdm107.htm", "covenant. who will never", "covenant who will never"],
  ["zdm108.htm", "united with teeth (H)", "united with heth (H)"],
  ["zdm108.htm", "thou gayest grace", "thou gavest grace"],
  // (no closing mark in the print; the transcription adds one)
  ["zdm082.htm", 'Where residest thou, my child?"', "Where residest thou, my child?"],
];

/** The masthead each instalment repeats, and lines that belong to the edition, not the text. */
const MASTHEAD = /^(THE SEPHER HA-ZOHAR[.;]?|OR,?|THE BOOK OF LIGHT\.|BY NURHO DE MANHAR\.|INTRODUCTION\.|SECTION I\. GENESIS\. \(CREATION\))$/;
// ("Peace to all beings." after the end of Lekh Lekha is not in The Word, vol. 17: the reprint's or the transcriber's)
const DROP_P = /^Containing the doctrines of (the )?Kabbalah|^Peace to all beings\.$/;

/**
 * Paragraphs: a paragraph that a page break cut (sacred-texts' "[paragraph continues]", or a page break after text that
 * does not end a sentence, or before a lower-case word) is joined again.
 */
function assemble(file: string, bs: Block[]) {
  const items: { head?: string; t: string }[] = [];
  let head = "";
  const joined: string[] = [];
  for (const [i, x] of bs.entries()) {
    if (x.kind === "h") {
      if (MASTHEAD.test(x.t)) continue;
      head += `${x.t}\n`;
      continue;
    }
    if (DROP_P.test(x.t)) continue;
    // a new instalment repeats the heading with "(Continued.)": the magazine's, not the text's
    if (/^\(Continued\.?\)$/.test(x.t)) {
      head = "";
      continue;
    }
    const last = items.at(-1);
    const prevEndsOpen = last && !head && !/[.?!:;"')\]—-]$/.test(last.t);
    const startsLower = /^[a-z]/.test(x.t);
    if (last && !head && (x.cont || (bs[i - 1]?.kind === "p" && x.afterPage && (prevEndsOpen || startsLower)))) {
      joined.push(`${file}: …${last.t.slice(-30)} + ${x.t.slice(0, 30)}…${x.cont ? " (contnote)" : ""}`);
      last.t = /-$/.test(last.t) && startsLower ? last.t + x.t : `${last.t} ${x.t}`;
      continue;
    }
    items.push({ head: head ? head.trim() : undefined, t: x.t });
    head = "";
  }
  if (head) items.push({ head: head.trim(), t: "" });
  return { items, joined };
}

function check(where: string, t: string) {
  const bad = /.{0,30}[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd].{0,10}/.exec(t);
  if (bad) throw new Error(`${where}: control or stray character: ${JSON.stringify(bad[0])}`);
  const mark = /.{0,40}(?:<|>|&[a-z]+;|&#\d+;|\[paragraph continues\]|\bp\. \d+\b|\{|\}|\\|•|■|[@®|~$%#*†‡]).{0,30}/.exec(t.replace(/ ?\* \* \*/g, ""));
  if (mark) throw new Error(`${where}: markup or a mark left: ${mark[0]}`);
  // ("* * *" is printed so, where a passage is held back)
  // a folio reference from the margin glued to a word ("blessed59a")
  const fig = /.{0,30}(?:[A-Za-z]\d+[ab]\b|\b\d+[ab]-\d+[ab]\b).{0,30}/.exec(t);
  if (fig) throw new Error(`${where}: a margin folio left: ${fig[0]}`);
  const sp = /.{0,30}(?: {2}|^\s|\s$| [,;:!?](?!\.)| \n|\n |\( (?![\u0591-\u05c7])|-{2}).{0,30}/.exec(t);
  if (sp) throw new Error(`${where}: spacing: ${JSON.stringify(sp[0])}`);
}

/** The Word, vols 11 (1910) and 14-17 (1912-13), Google's scans on archive.org: the later instalments' second reading. */
const WORD = ["word01unkngoog", "word04percgoog", "word00percgoog", "word02percgoog", "word00unkngoog"];

async function compare(text: Map<string, string>) {
  const { alignTokens, keyOf } = await import("./lib/ocr-merge");
  const ocr = (await Promise.all(WORD.map((id) => cached("zohar-demanhar/word", `${id}.txt`, `https://archive.org/download/${id}/${id}_djvu.txt`))))
    .join("\n")
    .replace(/\r/g, "")
    .replace(/([A-Za-z])-\s*\n\s*(?=[a-z])/g, "$1");
  const rawB = ocr.split(/\s+/).filter((w) => keyOf(w));
  const B = rawB.map(keyOf);
  // where a passage stands in the scans: the most common offset of its 4-word runs that occur once there
  const grams = new Map<string, number>();
  for (let j = 0; j + 4 <= B.length; j++) {
    const g = B.slice(j, j + 4).join(" ");
    grams.set(g, grams.has(g) ? -1 : j);
  }
  const out: string[] = [];
  let covered = 0;
  let same = 0;
  let total = 0;
  let passages = 0;
  const found: string[] = [];
  const punct: string[] = [];
  for (const [ref, t] of text) {
    const rawA = t.split(/[\s—]+/).filter((w) => keyOf(w));
    const A = rawA.map(keyOf);
    if (A.length < 8) continue;
    total += A.length;
    const votes = new Map<number, number>();
    for (let i = 0; i + 4 <= A.length; i++) {
      const j = grams.get(A.slice(i, i + 4).join(" "));
      if (j !== undefined && j >= 0) votes.set(Math.round((j - i) / 20), (votes.get(Math.round((j - i) / 20)) ?? 0) + 1);
    }
    const best = [...votes].sort((x, y) => y[1] - x[1])[0];
    if (!best || best[1] < 3) continue;
    const from = Math.max(0, best[0] * 20 - 60);
    const W = B.slice(from, from + A.length + 200);
    const map = alignTokens(A, W);
    // (alignTokens also pairs words that are merely alike, eyes/eves: only exact matches count as agreeing)
    const hit = [...map].filter((x) => x >= 0).length;
    const exact = [...map].filter((x, i) => x >= 0 && W[x] === A[i]).length;
    // a passage is "in" the magazine scans when most of its words line up in order
    if (hit / A.length < 0.6 || exact / A.length < 0.8) continue;
    passages++;
    found.push(ref);
    covered += A.length;
    same += exact;
    // punctuation: where the words agree, the marks around them should too (quotation marks straightened; the OCR's
    // stray marks such as ^ * are ignored); every difference is listed for reading on the scans
    const marks = (w: string) => w.replace(/[‘’`]/g, "'").replace(/[“”]/g, '"').replace(/[A-Za-z\u00c0-\u024f]+/g, "w").replace(/[^w.,;:?!'"()\[\]0-9-]/g, "");
    for (let i = 0; i < A.length; i++) {
      if (map[i] < 0 || W[map[i]] !== A[i]) continue;
      const o = rawB[from + map[i]];
      if (marks(rawA[i]) !== marks(o)) punct.push(`${ref}\t${rawA[i]}\t${o}\t${rawA.slice(Math.max(0, i - 4), i + 4).join(" ")}`);
    }
    for (let i = 0; i < A.length; i++) {
      if (map[i] >= 0 && W[map[i]] === A[i]) continue;
      const ocrWord = map[i] >= 0 ? rawB[from + map[i]] : "";
      out.push(`${ref}\t${A[i]}\t${ocrWord || "(none)"}\t${A.slice(Math.max(0, i - 4), i).join(" ")} [${A[i]}] ${A.slice(i + 1, i + 5).join(" ")}`);
    }
  }
  writeFileSync(path.join(RAW, "word-compare.txt"), out.join("\n") + "\n");
  writeFileSync(path.join(RAW, "word-found.txt"), found.join("\n") + "\n");
  writeFileSync(path.join(RAW, "word-punct.txt"), punct.join("\n") + "\n");
  console.log(`${punct.length} words whose punctuation differs from the scans' OCR (word-punct.txt)`);
  console.log(`The Word OCR: ${passages} passages, ${covered} of ${total} words, found in the scans; ${same} of those match the scans' OCR exactly (${((100 * same) / Math.max(1, covered)).toFixed(2)}%); every other word, with the OCR's reading, in word-compare.txt`);
}

async function main() {
  const err = errata();
  const names = indexNames();
  const restored: string[] = [];
  const joinedAll: string[] = [];
  const tsv: string[] = [];
  const flat = new Map<string, string>();
  await resetVersion(WORK, VERSION);
  for (const b of BOOKS) {
    let words = 0;
    let verses = 0;
    for (let n = b.from; n <= b.to; n++) {
      const file = page(n);
      const { items, joined } = assemble(file, blocks(file, err, restored));
      joinedAll.push(...joined);
      const name = names.get(file);
      if (!name) throw new Error(`${file}: not in the index`);
      // The chapter's title: the index's name (the Introduction's pieces), or "Chapter XL" with its name
      const m = /^Chapter ([IVXLC]+)\.?\s*(.*)$/.exec(name);
      // (the index capitalises every word, "Of The": cased as the headings are; a trailing ". . ." dropped)
      const title = m ? `Chapter ${m[1]}${m[2] ? `: ${titleCase(m[2].replace(/[ .]+$/, ""))}` : ""}` : name;
      // the chapter's own heading opens its first verse: it is the title already
      if (items[0]?.head && m?.[2]) {
        const lines = items[0].head.split("\n");
        const own = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
        if (own(lines[0]).startsWith(own(m[2]).slice(0, 12)) || own(m[2]).startsWith(own(lines[0]).slice(0, 12))) lines.shift();
        items[0].head = lines.join("\n") || undefined;
      }
      if (!m && items[0]?.head && titleCase(items[0].head.split("\n")[0]).toLowerCase().replace(/[^a-z]/g, "").startsWith(name.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10))) {
        const lines = items[0].head.split("\n").slice(1);
        items[0].head = lines.join("\n") || undefined;
      }
      const vs: Verse[] = items
        .filter((x) => x.t)
        .map((x, i) => ({ v: String(i + 1), t: `${x.head ? `${x.head.split("\n").map((h) => titleCase(h.replace(/^"|"$/g, ""))).join("\n")}\n\n` : ""}${x.t}` }));
      if (items.at(-1) && !items.at(-1)!.t) throw new Error(`${file}: a heading with nothing under it: ${items.at(-1)!.head}`);
      const chapter = n - b.from + 1;
      for (const v of vs) {
        check(`${b.book} ${chapter}:${v.v}`, v.t);
        tsv.push(`${b.book} ${chapter}:${v.v}\t${v.t.replace(/\n/g, " ¶ ")}`);
        flat.set(`${b.book} ${chapter}:${v.v}`, v.t);
        words += v.t.split(/\s+/).length;
      }
      verses += vs.length;
      if (b.ship) await writeChapter(WORK, VERSION, b.book, chapter, vs, undefined, title);
    }
    console.log(`${b.book.padEnd(14)} ${b.to - b.from + 1} chapters ${verses} verses ${words} words${b.ship ? "" : " (held back, not written)"}`);
  }
  writeFileSync(path.join(RAW, "text.tsv"), tsv.join("\n") + "\n");
  // the misprints kept, listed for readers of the repository (LICENSES.md points here)
  writeFileSync(
    path.join(ROOT, "scripts", "data", "zohar-demanhar", "errata-kept.txt"),
    [
      "# de Manhar's Zohar: the print's misprints kept (Hare's errata at archive.sacred-texts.com/jud/zdm/errata.htm, put back to the print).",
      "# Written by scripts/import-zohar-demanhar.ts. page | errata number | as printed (kept) | as Hare corrected it",
      "# Only pages zdm089-zdm110 (Lekh Lekha) are shipped; the rest belong to the books held back.",
      ...restored,
    ].join("\n") + "\n",
  );
  writeFileSync(path.join(RAW, "joined.txt"), joinedAll.join("\n") + "\n");
  console.log(`${restored.length} errata put back to the print; ${joinedAll.length} paragraphs joined across page breaks (joined.txt)`);
  if (restored.length !== err.size) console.log(`note: ${err.size} errata listed, ${restored.length} found in the chapters taken (the rest: 4 in the Preface, 1 in a footnote)`);
  if (process.argv.includes("check")) await compare(flat);
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
