/**
 * The Ynglinga saga, the first saga of Snorri Sturluson's Heimskringla, with Snorri's Preface, for the Pre-Christian
 * Europe shelf (religion "european", collection "norse", beside the Eddas), in Samuel Laing's translation:
 *
 *   Samuel Laing, The Heimskringla; or, Chronicle of the Kings of Norway, translated from the Icelandic of Snorro
 *   Sturleson, vol. 1 (London: Longman, Brown, Green and Longmans, 1844), pp. 211-261 (Preface pp. 211-215, Ynglinga
 *   Saga pp. 216-261). Public domain (1844; Laing died 1868).
 *
 *   npx tsx scripts/import-ynglinga.ts
 *
 * Why not Project Gutenberg: PG #598 (Laing's Heimskringla, "Produced by Douglas B. Killings") starts at Halfdan the
 * Black; it has no Ynglinga saga, and it follows the 1889 edition revised by R. B. Anderson (its "--Ed." remarks), not
 * the 1844 printing. So the 1844 printing is used, as Wikisource's transcription of it: Index "The Heimskringla; or,
 * Chronicle of the Kings of Norway Vol 1.djvu" (from archive.org b29324920_0001, the Wellcome Collection's copy), djvu
 * pages 225-275, every page proofread and validated by a second reader (the importer refuses a page below
 * "proofread"). Each Page's own wikitext is read (action=raw), so the page boundaries and Laing's notes are visible.
 * Validated is not flawless: 25 slips were still found (FIXES, TITLE_FIXES).
 *
 * What is taken off: Laing's footnotes (<ref>), the running heads, Wikisource's layout templates. Laing's chapter
 * numbers (his 55, which split some of Snorri's chapters: modern editions count 50) and his chapter headings are kept:
 * chapter = Laing's chapter, its heading the chapter's title; verse = paragraph; each stanza of the skaldic verse is
 * its own verse with its lines kept. Laing's verse renderings are free rhymed paraphrases, not line-for-line.
 *
 * Checks (house way for transcriptions, see the digitise-and-proofread notes):
 *  - witnesses: archive.org's own OCR of two scans of the 1844 printing, the Wellcome copy (b29324920_0001, the
 *    scan Wikisource used, but OCR'd by archive.org, not by the Wikisource readers) and the National Library of
 *    Iceland's copy (TheHeimskringlao000365908v1SnorReyk). Where BOTH read a word (or its stop) otherwise than the
 *    text after FIXES, the place is listed in data/raw/ynglinga/doubts.txt and must be answered: mended in FIXES, or
 *    found right on the page image and listed in READ_OK. The witnesses change nothing by themselves.
 *  - hard checks before writing: no wiki markup or note marks left, brackets and double quotes balanced, spacing.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { cached, resetVersion, writeChapter, ROOT, type Verse } from "./lib/world";
import { alignTokens, keyOf } from "./lib/ocr-merge";

const WORK = "ynglinga-saga";
const VERSION = "laing-ynglinga";
const RAW = path.join(ROOT, "data", "raw", "ynglinga");
const INDEX = "The Heimskringla; or, Chronicle of the Kings of Norway Vol 1.djvu";
const FIRST = 225; // Preface of Snorro Sturleson
const LAST = 275; // the end of chapter LV
/** archive.org scans of the 1844 printing and their OCR text files */
const SCANS = [
  ["b29324920_0001", "b29324920_0001_djvu.txt"],
  ["TheHeimskringlao000365908v1SnorReyk", "TheHeimskringlao000365908v1SnorReyk_orig_djvu.txt"],
];
export const CHAPTERS = 55;

// ───────────────────────────── the pages ─────────────────────────────

const pageUrl = (n: number) =>
  `https://en.wikisource.org/w/index.php?title=${encodeURIComponent(`Page:${INDEX}/${n}`).replace(/%20/g, "_")}&action=raw`;

async function pages() {
  const out: { n: number; level: number; body: string }[] = [];
  for (let n = FIRST; n <= LAST; n++) {
    const raw = (await cached("ynglinga", `page-${n}.wiki`, pageUrl(n))).replace(/\r/g, "");
    const level = +(/<pagequality level="(\d)"/.exec(raw)?.[1] ?? 0);
    if (level < 3) throw new Error(`page ${n}: not proofread on Wikisource (level ${level})`);
    out.push({ n, level, body: raw.replace(/<noinclude>[\s\S]*?<\/noinclude>/g, "") });
  }
  return out;
}

/** Laing's footnotes and Wikisource's layout off; what is left is the printed text, with ¶-free paragraphs. */
export function clean(s: string) {
  let t = s
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "")
    .replace(/\{\{hws\|s=([^|}]*)\|e=([^|}]*)\}\}/gi, "$1$2")
    .replace(/\{\{hwe\|[^}]*\}\}/gi, "")
    .replace(/\{\{SIC\|([^|}]*)\|[^}]*\}\}/g, "$1")
    .replace(/\{\{fqm(?:\|([^}]*))?\}\} ?/gi, (_, q?: string) => q ?? '"')
    .replace(/\{\{(?:anchor|nop|rule|rvh|smallrefs|sideheadered-page|center block\/[se]|smaller block\/[se])(?:\|[^{}]*)?\}\}/gi, "");
  // wrappers, innermost first
  for (let i = 0; i < 6; i++) t = t.replace(/\{\{(?:smallcaps|smaller|larger|xx-larger|center|smaller block|center block)\|([^{}]*)\}\}/gi, "$1");
  t = t.replace(/'''?/g, "").replace(/’/g, "'");
  return t;
}

type Part = { kind: "preface" } | { kind: "chapter"; n: number; title: string };

/** The pages, joined as Wikisource transcludes them, cut into the Preface and Laing's chapters, each a list of verses. */
export function assemble(bodies: string[]) {
  // join: a page that ends inside a poem goes on with the next page's lines (the next page opens the poem again)
  let all = "";
  let brk = false; // the page before ended with {{nop}}: Wikisource's mark that its last paragraph ends there
  for (const b0 of bodies) {
    let b = b0.trim();
    const nop = /\{\{nop\}\}$/.test(b);
    const open = (all.match(/<poem>/g) ?? []).length > (all.match(/<\/poem>/g) ?? []).length;
    if (open) {
      if (!/^(?:\{\{[^{}]*\}\})*<poem>/.test(b)) throw new Error(`a poem left open at a page's foot is not reopened: ${b.slice(0, 80)}`);
      b = b.replace(/^(?:\{\{[^{}]*\}\})*<poem>/, "");
      all += "\n" + b;
    } else if (/[a-z]-$/.test(all) && /^[a-z]/.test(b)) {
      // a word broken over the page turn ("expe-" / "ditions"): Wikisource joins it, so do we
      all = all.slice(0, -1) + b;
    } else all += (all ? (brk ? "\n\n" : " ") : "") + b;
    brk = nop;
  }
  // the saga's own title above chapter I ("I. YNGLINGA SAGA, OR THE STORY OF THE YNGLING FAMILY…"): taken off here,
  // so it can never be glued to the Preface's last paragraph
  const title = /\{\{center\|\{\{larger\|I\.<br ?\/?>YNGLINGA SAGA,\}\}<br ?\/?>OR THE STORY OF THE YNGLING FAMILY FROM ODIN TO HALFDAN THE BLACK\.\}\}/;
  all = all.replace(title, "\n\n");
  // chapter heads: {{Smaller block|{{Smallcaps|Chapter XX.}}<br />'''Of ...'''}}
  all = all.replace(/\{\{smaller block\|\{\{smallcaps\|Chapter\.? ([IVXL]+)\.\}\}<br ?\/?>'''(.+?)'''\}\}/gi, (_, r: string, title: string) => `\n\n@@${roman(r)}|${title.trim()}\n\n`);
  // poems: each stanza its own paragraph, lines kept (marked with a leading "/ ")
  all = all.replace(/<poem>([\s\S]*?)<\/poem>/g, (_, p: string) => "\n\n" + p.split(/\n\s*\n/).map((st) => st.split("\n").map((l) => `/ ${l.trim()}`).filter((l) => l !== "/ ").join("\n")).join("\n\n") + "\n\n");
  all = clean(all).replace(/<br ?\/?>/g, " ");
  // Wikisource's own titles above the Preface and the saga (the book's title page, "I. YNGLINGA SAGA, OR THE STORY…")
  const parts: { part: Part; verses: string[] }[] = [];
  let cur: { part: Part; verses: string[] } | undefined;
  for (const para0 of all.split(/\n\s*\n/)) {
    const para = para0.trim();
    if (!para) continue;
    const h = /^@@(\d+)\|(.+)$/.exec(para);
    if (h) {
      cur = { part: { kind: "chapter", n: +h[1], title: h[2].replace(/\.$/, "") }, verses: [] };
      parts.push(cur);
      continue;
    }
    if (/^PREFACE OF SNORRO STURLESON\.$/.test(para)) {
      cur = { part: { kind: "preface" }, verses: [] };
      parts.push(cur);
      continue;
    }
    // the title page above the Preface; the saga's title above chapter I
    if (!cur) {
      if (!/^(THE|HEIMSKRINGLA;|OR,|CHRONICLE OF THE KINGS OF NORWAY,)$/.test(para)) throw new Error(`text before the Preface: ${para.slice(0, 80)}`);
      continue;
    }
    if (/YNGLINGA SAGA/.test(para)) throw new Error(`the saga's title left in the text: ${para.slice(-160)}`);
    const lines = para.split("\n").map((l) => l.trim());
    const verse = lines.every((l) => l.startsWith("/ "))
      ? lines.map((l) => l.slice(2).trim()).join("\n")
      : lines.join(" ");
    if (lines.some((l) => l.startsWith("/ ")) && !lines.every((l) => l.startsWith("/ "))) throw new Error(`prose and verse in one paragraph: ${para.slice(0, 120)}`);
    cur.verses.push(verse.replace(/[ \t]+/g, " ").replace(/ ([,;:.!?])/g, "$1").trim());
  }
  return parts;
}

function roman(s: string) {
  const v: Record<string, number> = { I: 1, V: 5, X: 10, L: 50 };
  let n = 0;
  for (let i = 0; i < s.length; i++) n += v[s[i]] < (v[s[i + 1]] ?? 0) ? -v[s[i]] : v[s[i]];
  return n;
}

// ───────────────────────────── the witnesses ─────────────────────────────

/**
 * Slips in the Wikisource transcription, each read on the page image of the 1844 printing (archive.org
 * b29324920_0001, the scan Wikisource itself used): "where|as Wikisource has it|as printed". Where = "P:<verse>" or
 * "<chapter>:<verse>"; the old text must stand exactly once in that verse. Most were found by the witnesses below.
 */
export const FIXES = `
# the Preface's one sub-heading (small capitals in the print), set as a line of its own: "FRODE", not "ERODE"
P:6|OF THE PRIEST ARE HINN ERODE.|Of the Priest Are hinn Frode.
# a space lost where a footnote stood (Mikillati‡ had)
P:5|Mikillatihad|Mikillati had
9:3|Mannheim, hut|Mannheim, but
# stanzas whose opening quotation mark was not transcribed
17:2|Have the fire-dogs'|"Have the fire-dogs'
30:2|The fair-haired son|"The fair-haired son
20:2|Dyggve the Brave.,|Dyggve the Brave,
# a speck of ink between the words, not a stop
24:2|How. wretched|How wretched
28:2|Jorund has travelled far and wide.|Jorund has travelled far and wide,
33:1|coming to Adds,|coming to Adils,
34:1|King Adds' son|King Adils' son
38:1|heart of a Avolf|heart of a wolf
39:2|Jonkur's sons.|Jonkur's sons,
41:1|King Granular heard|King Granmar heard
42:1|King Ingaild collected|King Ingiald collected
42:1|King Grammar,|King Granmar,
43:1|with Sayre,|with Savre,
21:2|the king's men;|the king's men,
29:1|How came Ole the Bold|Now came Ole the Bold
29:1|mound at Upsal, Since|mound at Upsal. Since
P:3|mentions Saiming,|mentions Sæming,
9:2|Seeming, who dyed|Sæming, who dyed
25:1|King Hugieilds army|King Hugleik's army
42:1|West Gotland, Henke,|West Gotland, Nerike,
51:1|in Itaumarige and|in Raumarige and
# words broken at a line's end, joined as the print spells them where they stand whole (north-east, forefathers)
1:1|towards the northeast|towards the north-east
5:1|from northeast to|from north-east to
45:1|their fore-fathers|their forefathers
`;

/** Slips in Laing's side-note headings (the chapter titles), read on the page images: chapter → [old, new]. */
export const TITLE_FIXES: Record<number, [string, string]> = { 43: ["Hirovard", "Hiorvard"] };

/**
 * Places where both OCRs agree with each other and differ from the text (after FIXES), read on the page image and
 * found right as the text has it: the two OCRs share a slip ("Erode" for "Frode", "Yanland" for "Vanland"). Keys as
 * printed in data/raw/ynglinga/doubts.txt.
 */
export const READ_OK = new Set<string>([
  // the OCRs' slips: a note mark read as a letter (Upsalf, lagmenf, MikillatiJ), letters misread (foi, Nonvay, Mord,
  // Yanland, Ague, Erode/ERODE, Adds for Adils, YngvaFs), a word broken at the line's end read in part (pectedly,
  // (litions, rasses, trict), hyphens of words broken at the line's end dropped (burial-mound, pre-destined,
  // blood-sacrifices, men-at-arms, braga-bowl, son-in-law, Stifle-sound: each read on the image), stops after a note
  // mark lost (Great†, spear*, Reidgotaland‡, shore*), "Alf 's" set with a space, "Avenged" mended into "wenged"
  "P:2 for ~ foi",
  "1:1 north-east, ~ northeast,", // broken at the line's end (see FIXES)
  "5:1 north-east ~ north-",
  "P:4 Upsal, ~ Upsalf,",
  "P:5 Mikillati ~ MikillatiJ",
  "P:5 burial-mound, ~ burialmound,",
  "P:6 Frode. ~ ERODE.",
  "P:7 lagmen, ~ lagmenf,",
  "P:7 Norway. ~ Nonvay.",
  "P:7 fall. ~ fall.f",
  "1:1 Great, ~ Great",
  "1:1 land; ~ landj;",
  "5:1 possessions. ~ consessions.",
  "5:1 Saxland. ~ Saxland.f",
  "7:1 wide ~ mde",
  "7:1 pre-destined ~ predestined",
  "10:1 spear, ~ spear",
  "11:1 Niord ~ Mord",
  "13:1 blood-sacrifices. ~ bloodsacrifices.",
  "14:1 was ~ AA^as",
  "15:1 Vanland. ~ Yanland.",
  "20:3 Ynglinger. ~ Ynglinger.f",
  "21:1 Reidgotaland, ~ Reidgotaland",
  "22:1 Agne ~ Ague",
  "22:2 Avenged ~ Avenged",
  "25:1 Alf's ~ Alf",
  "25:1 men-at-arms. ~ menat-arms.",
  "29:1 Frode ~ Erode",
  "29:1 twenty-five ~ twenty",
  "30:1 unexpectedly, ~ pectedly,",
  "30:1 Frode ~ Erode",
  "31:1 Frode, ~ Erode,",
  "31:1 Frode ~ Erode",
  "32:1 Adils ~ Adds",
  "32:1 expeditions. ~ (litions.",
  "33:1 Disa ~ Disaf",
  "35:1 Lofönd. ~ Lofond.f",
  "36:2 strand, ~ strand^",
  "37:1 morasses, ~ rasses,",
  "38:1 Yngvar's ~ YngvaFs",
  "39:1 him. ~ him.f",
  "40:1 Agne, ~ Ague,",
  "40:1 braga-bowl ~ bragabowl",
  "43:1 son-in-law ~ son-inlaw",
  "49:1 Skiringsall. ~ Skiringsall.f",
  "53:1 Stifle-sound, ~ Stiflesound,",
  "53:1 shore, ~ shore",
  "54:1 district. ~ trict.",
  "55:1 Olaf's ~ Olaf",
  // (Dec 28, a wider pass: both OCRs reading a word otherwise, even differently) the OCRs' slips again, the doubtful
  // ones read on the image (Varva. with its full stop; Sæming; filled; mid-winter)
  "3:1 Ve, ~ e,",
  "5:1 Ve ~ Ye",
  "9:1 Sæming; ~ Særning",
  "9:2 Sæming, ~ Særaing^",
  "15:2 Sækmime's ~ Sækmime’s'l'",
  "21:1 Varva. ~ Yarva,",
  "21:4 Was ~ FYas",
  "26:1 Stromöness, ~ Strornö-",
  "28:1 saw ~ saiv",
  "28:2 Horva's ~ Horva’sj\"",
  "30:1 people, ~ eople,",
  "31:1 Lymfiord; ~ Lymiiord",
  "31:1 Vätte ~ Yatte",
  "37:1 Roadmaker, ~ Eoadmaker,",
  "38:1 mid-winter ~ winter",
  "41:1 filled ~ tilled",
  "44:1 Ræning ~ inRæning^,",
  "51:2 Lokke, ~ Lokkej\",",
  "53:1 Now ~ Kow",
  "53:1 Redbeard. ~ Bedbeard.",
]);

/** A word's comparison key: letters only, accents off (Odinsö = Odinso), the OCRs' "Av" for w mended. */
const wkey = (w: string) => keyOf(w.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
const ocrKey = (w: string) => wkey(w.replace(/AA\^/g, "W").replace(/Av(?=[a-z])/g, "w").replace(/(?<=[a-z])Av/g, "w"));
/** Its stops: what is left without the letters. */
const punct = (w: string) =>
  w
    .replace(/[A-Za-zÀ-ÿ]+/g, "a")
    // what the two OCRs lose or misread the same way in this face: the marks set off by a thin space (; : ? !), the
    // quotation marks and apostrophes, note marks; and they read the small type's commas as full stops
    .replace(/[;:?!"'‘’`“”*†‡^]/g, "")
    .replace(/,/g, ".");
const toks = (t: string) => t.replace(/—/g, " — ").split(/\s+/).filter((w) => wkey(w));

async function witnesses(parts: ReturnType<typeof assemble>) {
  const mine: { where: string; w: string; key: string; eol?: boolean }[] = [];
  for (const p of parts)
    p.verses.forEach((v, i) => {
      for (const line of v.split("\n")) {
        const ws = toks(line);
        ws.forEach((w, k) => mine.push({ where: `${p.part.kind === "preface" ? "P" : p.part.n}:${i + 1}`, w, key: wkey(w), eol: k === ws.length - 1 && v.includes("\n") }));
      }
    });
  const wits: string[][] = [];
  for (const [id, file] of SCANS) {
    const t = (await cached("ynglinga", file, `https://archive.org/download/${id}/${file}`)).replace(/\r/g, "");
    // only the Preface and the saga: from the Preface's first words to Halfdan the Black's saga
    const a = t.search(/have\s+had\s+old\s+stories/);
    const b = t.search(/HALFDAN\s+THE\s+BLACK.S\s+SAGA/);
    if (a < 0 || b < a) throw new Error(`${id}: Preface or Halfdan's saga not found in the OCR`);
    wits.push(toks(t.slice(a, b).replace(/([A-Za-z])[-¬]\s*\n\s*(?=[a-z])/g, "$1")));
  }
  const maps = wits.map((w) => alignTokens(mine.map((x) => x.key), w.map(ocrKey)));
  const doubts: string[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < mine.length; i++) {
    const got = maps.map((mp, k) => (mp[i] >= 0 ? wits[k][mp[i]] : ""));
    if (!got[0] || !got[1]) continue;
    // letters: both OCRs read the word otherwise than we do, even if not the same way ("Now" and "Kow" for "How")
    const letters = ocrKey(got[0]) !== mine[i].key && ocrKey(got[1]) !== mine[i].key;
    const stops = ocrKey(got[0]) === mine[i].key && ocrKey(got[1]) === mine[i].key && punct(got[0]) === punct(got[1]) && punct(got[0]) !== punct(mine[i].w);
    // the print sets ; : ? ! off by a thin space, so the OCRs give them as a word of their own: a word of ours
    // ending in one where an OCR has a comma or full stop stuck to the word is a doubt too
    const semi = /[;:]["']?$/.test(mine[i].w) && got.some((g) => ocrKey(g) === mine[i].key && /[.,]["'”’]?$/.test(g));
    // a comma against a full stop (punct() makes them one, as the OCRs confuse them in the small type): where both
    // OCRs end the word with the other one and the next word's capital agrees with them, it is a doubt
    const next = mine[i + 1]?.w ?? "";
    const endsWith = (w: string, c: string) => new RegExp(`\\${c}["'”’]?$`).test(w);
    const commaStop =
      !mine[i].eol && ocrKey(got[0]) === mine[i].key && ocrKey(got[1]) === mine[i].key &&
      ((endsWith(mine[i].w, ",") && got.every((g) => endsWith(g, ".")) && /^["']?[A-Z]/.test(next)) ||
        (endsWith(mine[i].w, ".") && got.every((g) => endsWith(g, ",")) && /^["']?[a-z]/.test(next)));
    if (!letters && !stops && !semi && !commaStop) continue;
    const ctx = mine.slice(Math.max(0, i - 2), i + 3).map((x) => (x === mine[i] ? `[${x.w}]` : x.w)).join(" ");
    const key = `${mine[i].where} ${mine[i].w} ~ ${got[0]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    doubts.push(`${key}\t${ctx}`);
  }
  mkdirSync(RAW, { recursive: true });
  writeFileSync(path.join(RAW, "doubts.txt"), doubts.join("\n") + "\n");
  const aligned = maps.map((mp) => mp.filter((x) => x >= 0).length / mine.length);
  console.log(`witnesses: ${aligned.map((a) => `${(a * 100).toFixed(1)}%`).join(", ")} of the words aligned; ${doubts.length} places both read otherwise (data/raw/ynglinga/doubts.txt)`);
  return doubts.map((d) => d.split("\t")[0]);
}

// ───────────────────────────── checks and writing ─────────────────────────────

/** The hard checks every verse must pass before it is written. */
export function check(where: string, t: string) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (/\{\{|\}\}|\[\[|\]\]|<\/?[a-z]+|''|@@|&[a-z]+;|\|/i.test(t)) throw new Error(`${where}: wiki markup left: ${t.slice(0, 160)}`);
  if (/[“”‘’]/.test(t)) throw new Error(`${where}: curly quotation marks: ${t.slice(0, 120)}`);
  for (const [a, b] of [["[", "]"], ["(", ")"]]) if (t.split(a).length !== t.split(b).length) throw new Error(`${where}: unbalanced ${a}${b}: ${t.slice(0, 200)}`);
  if (/[A-Za-z][,;:.!?'")\]]?\d|\d[A-Za-z]/.test(t)) throw new Error(`${where}: a figure stuck to a word (a note mark?): ${t.slice(0, 160)}`);
  if (/[*†‡§¶]/.test(t)) throw new Error(`${where}: a note mark: ${t.slice(0, 160)}`);
  if (/ {2}|^\s|\s$| [,;:!?]| \.(?!\.)|\n\n| \n|\n /.test(t)) throw new Error(`${where}: spacing: ${JSON.stringify(t.slice(0, 160))}`);
}

/**
 * Laing's double quotation marks across a run of verses: a speech or a poem of several stanzas opens each stanza
 * again ("…) and closes only at its end, so a stanza may open without closing; but a mark may never close what was
 * not opened, and every run ends closed by the end of its chapter.
 */
export function checkQuotes(where: string, verses: string[]) {
  let open = false;
  for (const [i, v] of verses.entries()) {
    let s = v;
    if (open && s.startsWith('"')) s = s.slice(1);
    for (const m of s.matchAll(/"/g)) {
      const prev = m.index ? s[m.index - 1] : " ";
      const opening = /[\s(—\-]/.test(prev);
      if (opening === open) throw new Error(`${where}:${i + 1}: ${opening ? "a quotation opened twice" : "a quotation closed that was not open"}: ${v.slice(0, 160)}`);
      open = opening;
    }
  }
  if (open) throw new Error(`${where}: a quotation never closed`);
}

async function run() {
  const pg = await pages();
  const parts = assemble(pg.map((p) => p.body));
  const chapters = parts.filter((p) => p.part.kind === "chapter");
  if (parts[0]?.part.kind !== "preface" || parts.filter((p) => p.part.kind === "preface").length !== 1) throw new Error("the Preface must come first, once");
  chapters.forEach((c, i) => {
    if (c.part.kind === "chapter" && c.part.n !== i + 1) throw new Error(`chapter ${c.part.n} where ${i + 1} was expected`);
  });
  if (chapters.length !== CHAPTERS) throw new Error(`${chapters.length} chapters, expected ${CHAPTERS}`);
  // the readings: the transcription's slips, read on the page images
  let fixes = 0;
  const failed: string[] = [];
  for (const row of FIXES.split("\n")) {
    if (!row.trim() || row.startsWith("#")) continue;
    const [where, bad, good] = row.split("|").map((x) => x.replace(/\\n/g, "\n"));
    const [p, v] = where.split(":");
    const part = p === "P" ? parts[0] : chapters[+p - 1];
    const t = part?.verses[+v - 1];
    const at = t ? t.indexOf(bad) : -1;
    if (!t || at < 0 || t.indexOf(bad, at + 1) >= 0) {
      failed.push(`${where}: "${bad}" ${!t ? "no such verse" : at < 0 ? "not found" : "found twice"}`);
      continue;
    }
    part.verses[+v - 1] = t.slice(0, at) + good + t.slice(at + bad.length);
    fixes++;
  }
  for (const [n, [bad, good]] of Object.entries(TITLE_FIXES)) {
    const c = chapters[+n - 1];
    if (c?.part.kind !== "chapter" || !c.part.title.includes(bad)) failed.push(`title ${n}: "${bad}" not found`);
    else {
      c.part.title = c.part.title.replace(bad, good);
      fixes++;
    }
  }
  if (failed.length) throw new Error(`${failed.length} fixes did not apply:\n${failed.join("\n")}`);
  const doubts = await witnesses(parts);
  const unread = doubts.filter((d) => !READ_OK.has(d));
  for (const d of unread) console.log(`  not yet read: ${d}`);
  for (const p of parts) {
    const where = p.part.kind === "preface" ? "Preface" : `chapter ${p.part.n}`;
    p.verses.forEach((v, i) => check(`${where}:${i + 1}`, v));
    checkQuotes(where, p.verses);
  }
  if (unread.length) throw new Error(`${unread.length} witness doubts not read yet`);
  writeFileSync(path.join(RAW, "text.tsv"), parts.flatMap((p) => p.verses.map((v, i) => `${p.part.kind === "preface" ? "P" : p.part.n}:${i + 1}\t${v.replace(/\n/g, " / ")}`)).join("\n") + "\n");
  await resetVersion(WORK, VERSION);
  const verses = (vs: string[]): Verse[] => vs.map((t, i) => ({ v: String(i + 1), t }));
  await writeChapter(WORK, VERSION, "heimskringla-preface", 1, verses(parts[0].verses), undefined, "Preface of Snorro Sturleson");
  for (const c of chapters) if (c.part.kind === "chapter") await writeChapter(WORK, VERSION, "ynglinga-saga", c.part.n, verses(c.verses), undefined, c.part.title);
  const words = parts.reduce((n, p) => n + p.verses.join(" ").split(/\s+/).length, 0);
  const stanzas = parts.reduce((n, p) => n + p.verses.filter((v) => v.includes("\n")).length, 0);
  console.log(`${WORK}/${VERSION}: Preface + ${chapters.length} chapters, ${parts.reduce((n, p) => n + p.verses.length, 0)} verses (${stanzas} stanzas), ${words} words, ${fixes} readings mended (slips and line-break joins); pages ${pg.filter((p) => p.level === 4).length} validated, ${pg.filter((p) => p.level === 3).length} proofread once`);
}

if (/import-ynglinga\.ts$/.test(process.argv[1] ?? ""))
  run().catch((e) => {
    console.error(e.message ?? e);
    process.exit(1);
  });

