/**
 * Gap list, batch 2 (docs/missing-texts-gap-list.md): more public-domain texts from traditions that are thin on the site.
 *
 *   npx tsx scripts/import-gap-2.ts                  (all)
 *   npx tsx scripts/import-gap-2.ts yezidi kogoshui  (some)
 *
 *   yezidi    Devil Worship: the Sacred Books and Traditions of the Yezidiz (Isya Joseph, Boston 1919), Gutenberg #60468
 *             (the HTML edition, which keeps the dotted and accented letters): the translation of the Arabic manuscript's
 *             two "sacred books", al-Jilwah and Mashaf Res, with the poem in praise of Sheikh Adi and the principal
 *             prayer; compared word by word with the OCR of two 1919 scans (archive.org devilworship00jose,
 *             devilworshipsacr00jose), doubts settled on the page images (YEZIDI_SLIPS)
 *   kogoshui  Inbe no Hironari, Kogoshui: Gleanings from Ancient Stories (Genchi Kato and Hikoshiro Hoshino, Tokyo 1924):
 *             Wikisource's proofread transcription of the 1924 scan (archive.org Kogoshui) with the book's own List of
 *             Errata, which the transcription marks; compared word by word with the OCR of the same scan and of the
 *             revised 1925 edition (dli.ernet.16216), doubts and 19 of the 37 pages read on the page images (KOGO_SIC,
 *             KOGO_SLIPS)
 *   tarjuman  Ibn Arabi, The Tarjumán al-Ashwáq: a Collection of Mystical Odes (R. A. Nicholson, Oriental Translation
 *             Fund, London 1911): Nicholson's literal version of the 61 odes, from Wikisource's transcription of the 1911
 *             scan (archive.org tarjumanalashwaq00ibnaiala; about half its pages not yet proofread there) with the book's
 *             Errata applied; compared word by word with the OCR of that scan and of a second 1911 scan
 *             (tarjumanalashwaq029354mbp), doubts and a 65-verse sample read on the page images (TARJ_SLIPS). Ibn Arabi's
 *             commentary (Nicholson's abridged translation of it), the Arabic text, the introduction and the notes are left out.
 *   bijak     Kabir, The Bijak (Ahmad Shah, Hamirpur 1917, from his Hindi text of 1911): archive.org's ABBYY reading of the
 *             1917 scan bijakofkabirtran00kabiuoft, settled word by word against the Namdhari eLibrary's OCR of the same scan
 *             (the-bijak-of-kabir) and Windows' OCR of its page images (bijak-winocr.txt); doubts, hymn and verse numbers
 *             both readings lost, and a 60-verse sample read on the page images (BIJAK_READ, BIJAK_NUMS, CHAUNTISI_HEADS).
 *             The preface, introduction, notes, glossary of the Ad-Mangal and list of proper names are left out.
 *
 * Raw downloads: data/raw/gap-2/. Footnotes, note marks, introductions and editors' notes are left out.
 * → data/texts/<work>/<version>/<book>/<n>.json
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { cached, decodeEntities, resetVersion, roman, ROOT, writeChapter, type Verse } from "./lib/world";
import { alignTokens, englishVocab, keyOf, lev } from "./lib/ocr-merge";
import { hyphenRule } from "./lib/ocr-settle";

const RAW = "gap-2";

type Chapter = { title: string; verses: Verse[] };
const numbered = (texts: string[]): Verse[] => texts.filter(Boolean).map((t, i) => ({ v: String(i + 1), t }));

async function writeBook(work: string, version: string, book: string, chapters: Chapter[], expect?: number) {
  if (expect !== undefined && chapters.length !== expect) throw new Error(`${work}/${book}: ${chapters.length} chapters, expected ${expect}`);
  for (const [i, c] of chapters.entries()) {
    if (!c.verses.length) throw new Error(`${work}/${book} ${i + 1}: empty`);
    for (const v of c.verses) {
      if (/\[\d+\]|_|\{\{|<|>|Footnote|&[a-z]+;/.test(v.t)) throw new Error(`${work}/${book} ${i + 1}:${v.v}: markup left: ${v.t.slice(0, 120)}`);
      if (/[\u0000-\u0009\u000b-\u001f]/.test(v.t)) throw new Error(`${work}/${book} ${i + 1}:${v.v}: control character`);
      if (/ {2}|^\s|\s$| [,;:.!?]/.test(v.t)) throw new Error(`${work}/${book} ${i + 1}:${v.v}: spacing: ${JSON.stringify(v.t.slice(0, 120))}`);
    }
    await writeChapter(work, version, book, i + 1, c.verses, undefined, c.title);
  }
  console.log(`${work.padEnd(22)} ${version.padEnd(14)} ${book.padEnd(20)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses`);
}

/** One HTML fragment → plain text: page numbers, note anchors and tags out, entities decoded, spaces collapsed. */
const htmlText = (s: string) =>
  decodeEntities(
    s
      .replace(/\r/g, "")
      .replace(/<span class="pagenum"[^>]*>[\s\S]*?<\/span>/g, "")
      .replace(/<a class="fnanchor[^>]*>[\s\S]*?<\/a>/g, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim();
/** The <p> paragraphs of an HTML fragment (page-number paragraphs dropped), each with its class. */
const htmlParas = (s: string) =>
  [...s.matchAll(/<p( class="[^"]*")?>([\s\S]*?)<\/p>/g)]
    .map((m) => ({ cls: (m[1] ?? "").replace(/^ class="|"$/g, ""), t: htmlText(m[2]).replace(/\n/g, " ") }))
    .filter((p) => p.t);

/** Sentences of a paragraph (for one-paragraph chapters): split after . ! ? followed by a capital; "i. e." kept whole. */
const sentences = (p: string) =>
  p
    .replace(/\bi\. e\./g, "i\u0000e\u0001")
    .split(/(?<=[.!?][”’]?) (?=[“‘]?[A-Z])/)
    .map((s) => s.replace(/\u0000/g, ". ").replace(/\u0001/g, ".").trim())
    .filter(Boolean);

/** cached(), waiting and trying again when Wikimedia says "too many requests" (429). */
async function patient(dir: string, name: string, url: string) {
  for (let k = 0; ; k++) {
    try {
      return await cached(dir, name, url);
    } catch (e) {
      if (k >= 5 || !/: 429$/.test(String((e as Error).message))) throw e;
      await new Promise((r) => setTimeout(r, 20000 * (k + 1)));
    }
  }
}

/** The Page: wikitext of a Wikisource scan, 50 pages per API call, cached as <prefix>-pages-NNN.json; [n] = page n. */
async function wikisourcePages(index: string, count: number, prefix: string): Promise<string[]> {
  const out: string[] = [];
  for (let a = 1; a <= count; a += 50) {
    const titles = Array.from({ length: Math.min(50, count - a + 1) }, (_, i) => `Page:${index}/${a + i}`);
    const url = `https://en.wikisource.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&titles=${encodeURIComponent(titles.join("|"))}`;
    const j = JSON.parse(await patient(RAW, `${prefix}-pages-${String(a).padStart(3, "0")}.json`, url)) as {
      query: { pages: { title: string; revisions?: { slots: { main: { content: string } } }[] }[] };
    };
    for (const p of j.query.pages) out[Number(p.title.split("/").pop())] = p.revisions?.[0].slots.main.content ?? "";
  }
  return out;
}

/**
 * Wikisource pages a..b → one text: running heads and page furniture (<noinclude>) out; a page joins the one before
 * with a space, with nothing after a word broken across the page ({{hws}}/{{hwe}}), or as a new paragraph after {{nop}}.
 */
function joinPages(pages: string[], a: number, b: number) {
  let t = "";
  for (let i = a; i <= b; i++) {
    const body = (pages[i] ?? "")
      .replace(/<noinclude>[\s\S]*?<\/noinclude>/g, "")
      .replace(/\{\{hws\|[^|{}]*\|([^{}]*)\}\}\s*$/, "$1\u0002")
      .replace(/^\s*\{\{hwe\|[^{}]*\}\}/, "")
      .replace(/\s+$/, "");
    if (!body.trim()) continue;
    if (!t) t = body;
    else if (t.endsWith("\u0002")) t = t.slice(0, -1) + body;
    else if (/\{\{nop\}\}$/.test(t)) t = `${t.replace(/\{\{nop\}\}$/, "")}\n\n${body}`;
    else t += ` ${body}`;
  }
  return t.replace(/\{\{nop\}\}/g, "");
}

// ───────────────────────────── Yezidi sacred books ─────────────────────────────

/** Slips of the e-text, checked against the 1919 scans and their page images: [book, bad, good]. */
const YEZIDI_SLIPS: [string, string, string][] = [
  ["mashaf-res", "(al-ḳuds)", "(al-Ḳuds)"], // p. 38
  ["mashaf-res", "before the sanjaḳas in", "before the sanjḳas in"], // p. 44: the print's own misprint "sanjḳas", kept (the e-text's "sanjaḳas" is neither)
  ["mashaf-res", "time he commanded Gabriel to bring two", "time he commaned Gabriel to bring two"], // p. 37: the print's own misprint, kept
  ["mashaf-res", "save the sect (Yezidis) from", "save the sect (Yezidis from"], // p. 47: the print's unclosed parenthesis, kept
  ["yezidi-hymns", "for all things are by my will.", "for all things are by my will,"], // p. 72
  ["yezidi-hymns", "Šeiḫ Bakr, ḳâdir ar-Raḥmân.", "Šeiḫ Bakr, Ḳâdir ar-Raḥmân."], // p. 73
];
/** The e-text sets the hamza as ´ ("Ṭâ´ûs"); the print has ’ ("Ṭâ’ûs"). */
const hamza = (s: string) => s.replace(/´/g, "’");

async function yezidi() {
  const html = await cached(RAW, "pg60468-images.html", "https://www.gutenberg.org/cache/epub/60468/pg60468-images.html");
  const cut = (a: string, b: string) => {
    const i = html.indexOf(a);
    const j = html.indexOf(b, i + 1);
    if (i < 0 || j < 0) throw new Error(`yezidi: bounds ${a} / ${b}`);
    return html.slice(i + a.length, j);
  };
  const used = new Set<string>();
  const fix = (book: string, t: string) => {
    t = hamza(t);
    for (const [b, bad, good] of YEZIDI_SLIPS)
      if (b === book && t.includes(bad)) {
        t = t.replace(bad, good);
        used.add(bad);
      }
    return t;
  };

  // al-Jilwah: a short prologue (verse 0 of chapter I), then five chapters of one paragraph each (verse = sentence);
  // chapter V ends with the copyist's "Thus endeth the book of Al-Jilwah…".
  const jilwah = cut('<p class="center">AL-JILWAH (THE REVELATION)</p>', "Mashaf Reš (The Black Book)");
  const parts = jilwah.split(/<h3 id="CHAPTER_([IV]+)">CHAPTER [IV]+<\/h3>/);
  const prologue = htmlParas(parts[0]);
  if (prologue.length !== 1) throw new Error(`yezidi: ${prologue.length} prologue paragraphs`);
  const jChapters: Chapter[] = [];
  for (let k = 1; k < parts.length; k += 2) {
    if (roman(parts[k]) !== jChapters.length + 1) throw new Error(`yezidi: jilwah chapter ${parts[k]}`);
    const ps = htmlParas(parts[k + 1].replace(/<h4>[\s\S]*$/, "")).map((p) => p.t);
    const verses = numbered(ps.flatMap(sentences).map((s) => fix("al-jilwah", s)));
    if (k === 1) verses.unshift({ v: "0", t: fix("al-jilwah", prologue[0].t) });
    jChapters.push({ title: `Chapter ${parts[k]}`, verses });
  }

  // Mashaf Res: verse = paragraph; the one line of song set apart ("Hallelujah to the jealous God.") stays a line of the
  // paragraph that introduces it.
  const res = cut("Mashaf Reš (The Black Book)</span></h4>", '<p class="half-title">APPENDIX TO PART I</p>');
  const resParas: string[] = [];
  for (const p of htmlParas(res)) {
    if (p.cls === "center") resParas[resParas.length - 1] += `\n${p.t}`;
    else resParas.push(p.t);
  }

  // The poem and the prayer: verse = printed line.
  const lines = (s: string) => [...s.matchAll(/<div class="verse">([\s\S]*?)<\/div>/g)].map((m) => htmlText(m[1]).replace(/\[\d+\]$/, ""));
  const poem = lines(cut('id="THE_POEM_IN_PRAISE_OF_SEIH_ADI"', 'id="THE_PRINCIPAL_PRAYER_OF_THE_YEZIDIS"'));
  const prayer = lines(cut('id="THE_PRINCIPAL_PRAYER_OF_THE_YEZIDIS"', 'id="SEVEN_CLASSES_OF_YEZIDIS"'));

  const resChapters: Chapter[] = [{ title: "Mashaf Res (The Black Book)", verses: numbered(resParas.map((t) => fix("mashaf-res", t))) }];
  const hymns: Chapter[] = [
    { title: "The Poem in Praise of Sheikh Adi", verses: numbered(poem.map((t) => fix("yezidi-hymns", t))) },
    { title: "The Principal Prayer of the Yezidis", verses: numbered(prayer.map((t) => fix("yezidi-hymns", t))) },
  ];
  for (const [, bad] of YEZIDI_SLIPS) if (!used.has(bad)) throw new Error(`yezidi: slip not found: ${bad}`);
  await resetVersion("yezidi-books", "joseph");
  await writeBook("yezidi-books", "joseph", "al-jilwah", jChapters, 5);
  await writeBook("yezidi-books", "joseph", "mashaf-res", resChapters, 1);
  await writeBook("yezidi-books", "joseph", "yezidi-hymns", hymns, 2);
}

// ───────────────────────────── Kogoshui ─────────────────────────────

/**
 * The transcription's {{SIC|print|suggestion}} marks, settled. House rule: the print's own misprints stay as printed;
 * only the transcription's departures from the print are corrected. One-word {{SIC|x}} marks (a stray comma, "falling to
 * a victim") keep the print too.
 */
const KOGO_SIC: Record<string, string> = {
  "? So": "?” So", // p. 28: the transcription's suggestion adds the closing quotation mark the transcription lost; "So" is the 1924 print
  Autummal: "Autummal", // p. 31: the print's misprint, kept
  alloted: "alloted", // p. 36: the print's spelling, kept (the revised 1925 edition keeps it too)
  ".": ".", // p. 41: the print's unclosed parenthesis, kept
  were: "were", // p. 43: "no matter how insignificant were," (the print; Wikisource suggests "they were")
  neverthelss: "neverthelss", // p. 44: the print's misprint, kept
  presnt: "presnt", // p. 49: the print's misprint, kept
};
/** Slips of the transcription, checked against the 1924 page images: [bad, good]. */
const KOGO_SLIPS: [string, string][] = [
  // a hyphen at a line end in the print, kept by the transcription in a name the book elsewhere prints whole
  ["Ame-no-Mura-kumo-no-Tsurugi", "Ame-no-Murakumo-no-Tsurugi"], // p. 23 (p. 24 "Ame-no-Murakumo")
  ["Yamato-take-no-Mikoto", "Yamatotake-no-Mikoto"], // p. 23 (p. 37 "Yamatotake")
  ["Iwatsu-tsu-me-no-Kami", "Iwatsutsu-me-no-Kami"], // p. 25 (the 1925 edition: "Iwatsutsume")
  ["Kotoshiro-nushi-no-Kami", "Kotoshironushi-no-Kami"], // p. 25 (p. 32 "Kotoshironushi")
  ["Hikosa-shiri-no-Mikoto", "Hikosashiri-no-Mikoto"], // p. 30 (the 1925 edition: "Hikosashiri")
  // punctuation, read on the page images
  ["men and animals; for example", "men and animals: for example"], // p. 24
  ["in an advanced condition. State ceremonies", "in an advanced condition, State ceremonies"], // p. 49
];

async function kogoshui() {
  const pages = await wikisourcePages("Kogoshui.djvu", 148, "kogoshui");
  // Part II, the text: book pages 15-51 = Wikisource pages 43-79
  let t = joinPages(pages, 43, 79);
  const head = "Sub-Fifth Court Rank}}}}}}";
  if (!t.includes(head)) throw new Error("kogoshui: no title block");
  t = t.slice(t.indexOf(head) + head.length);
  const sicUsed = new Set<string>();
  // innermost templates first: errata (the book's list) → the correction; note numbers → nothing
  for (let k = 0; k < 4; k++)
    t = t
      .replace(/\{\{errata\|[^|{}]*\|([^|{}]*)\|[^{}]*\}\}/g, "$1")
      .replace(/\s*\{\{nsl2\|\([^{}]*\)\|[^{}]*\}\}/g, "")
      .replace(/\{\{SIC\|([^|{}]*)\|([^{}]*)\}\}/g, (_, a: string, b: string) => {
        if (!(a in KOGO_SIC)) throw new Error(`kogoshui: unsettled SIC ${a} | ${b}`);
        sicUsed.add(a);
        return KOGO_SIC[a];
      })
      .replace(/\{\{SIC\|([^|{}]*)\}\}/g, "$1")
      .replace(/\{\{dent\|[^|{}]*\|[^|{}]*\|([^{}]*)\}\}/g, "\n\u0001$1")
      .replace(/\{\{(?:hi|bc)\|([^{}]*)\}\}/g, "$1")
      .replace(/\{\{(?:block center\/s|center block\/e|smallrefs\|group="errata"|dhr\|\d+|rule\|[^{}]*)\}\}/g, "");
  for (const a of Object.keys(KOGO_SIC)) if (!sicUsed.has(a)) throw new Error(`kogoshui: SIC ${a} not found`);
  if (/\{\{|\}\}/.test(t)) throw new Error(`kogoshui: template left: ${/[\s\S]{0,60}(\{\{|\}\})[\s\S]{0,60}/.exec(t)?.[0]}`);
  // a song (<poem>) or a set-off exclamation ({{dent}}) is a line of the paragraph before it
  t = t
    .replace(/<poem>([\s\S]*?)<\/poem>/g, (_, p: string) => `\n${p.trim().split("\n").map((l) => `\u0001${l.trim()}`).join("\n")}\n`)
    .replace(/''/g, "");
  const out: string[] = [];
  for (const para of t.split(/\n\s*\n/)) {
    const lines = para.split("\n").map((l) => l.trim()).filter(Boolean);
    for (const l of lines) {
      if (l.startsWith("\u0001")) {
        if (!out.length) throw new Error(`kogoshui: line before any paragraph: ${l}`);
        out[out.length - 1] += `\n${l.slice(1)}`;
      } else if (out.length && lines[0] !== l) out[out.length - 1] += ` ${l}`;
      else out.push(l);
    }
  }
  const used = new Set<string>();
  const verses = numbered(
    out.map((p) => {
      let x = decodeEntities(p).replace(/ {2,}/g, " ");
      for (const [bad, good] of KOGO_SLIPS) if (x.includes(bad)) (x = x.replace(bad, good)), used.add(bad);
      return x;
    }),
  );
  for (const [bad] of KOGO_SLIPS) if (!used.has(bad)) throw new Error(`kogoshui: slip not found: ${bad}`);
  await resetVersion("kogoshui", "kato-hoshino");
  await writeBook("kogoshui", "kato-hoshino", "kogoshui", [{ title: "A Scroll of Gleanings from Ancient Stories", verses }], 1);
}

// ───────────────────────────── Tarjuman al-Ashwaq ─────────────────────────────

/** Slips of the transcription, checked against the 1911 page images: [ode, verse, bad, good]. */
const TARJ_SLIPS: [number, number, string, string][] = [
  [7, 4, "Ráma and Jain and", "Ráma and Jamʿ and"], // p. 61 (so the OCR of both scans, and XI, 6 "Jamʿ")
  [12, 5, "of gazelles, that move", "of gazelles that move"], // p. 70 (the second scan shows no comma)
  [42, 11, "(with) Give and take'", "(with) 'Give and take'"], // p. 127
];

async function tarjuman() {
  const pages = await wikisourcePages("The Tarjumán al-ashwáq, a collection of mystical odes (IA tarjumanalashwaq00ibnaiala).pdf", 172, "tarjuman");
  const poems: Verse[][] = [];
  // "Translation and Commentary": Wikisource pages 60-161 (book pages 48-149)
  for (let n = 60; n <= 161; n++) {
    const t = (pages[n] ?? "")
      .replace(/<noinclude>[\s\S]*?<\/noinclude>/g, "")
      .replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, "")
      .replace(/<ref[^>]*\/>/g, "")
      .replace(/\{\{errata\|[^|{}]*\|([^|{}]*)\|[^{}]*\}\}/g, "$1"); // the book's Errata
    // the odes' numbers ({{ph/sub|XII}}, or "<> XII" inside a poem block) and the poem blocks, in page order
    for (const m of t.matchAll(/\{\{ph\/sub\|([IVXLC]+)\}\}|\{\{ppoem\|([\s\S]*?)\n\}\}/g)) {
      if (m[1]) {
        if (roman(m[1]) !== poems.length + 1) throw new Error(`tarjuman: ode ${m[1]} after ${poems.length}`);
        poems.push([]);
        continue;
      }
      if (/^lang=ar/.test(m[2])) continue; // an Arabic verse quoted in the commentary
      for (const raw of m[2].split("\n")) {
        const l = raw.replace(/^(?:(?:start|end)=[a-z-]+\|)+/, "").trim();
        if (!l) continue;
        const head = /^<> ([IVXLC]+)$/.exec(l);
        if (head) {
          if (roman(head[1]) !== poems.length + 1) throw new Error(`tarjuman: ode ${head[1]} after ${poems.length}`);
          poems.push([]);
          continue;
        }
        const cur = poems[poems.length - 1];
        if (!cur) throw new Error(`tarjuman p${n}: verse before any ode: ${l}`);
        const v = /^(\d+)\.\s*(?:<<<\s*)?(.*)$/.exec(l);
        if (v) {
          if (Number(v[1]) !== cur.length + 1) throw new Error(`tarjuman ${poems.length}: verse ${v[1]} after ${cur.length}`);
          cur.push({ v: v[1], t: v[2] });
        } else if (cur.length) cur[cur.length - 1].t += ` ${l}`; // the rest of a verse broken across a page
        else throw new Error(`tarjuman p${n}: run-on line with no verse: ${l}`);
      }
    }
  }
  if (poems.length !== 61) throw new Error(`tarjuman: ${poems.length} odes`);
  const used = new Set<string>();
  const chapters: Chapter[] = poems.map((vs, i) => ({
    title: `Ode ${roman2(i + 1)}`,
    verses: vs.map((v) => {
      let x = decodeEntities(v.t.replace(/\{\{'\}\}/g, "'").replace(/\{\{fqm\|([^{}]*)\}\}/g, "$1").replace(/'{2,3}/g, ""))
        .replace(/\s+/g, " ")
        .trim();
      for (const [p, n, bad, good] of TARJ_SLIPS)
        if (p === i + 1 && n === Number(v.v)) {
          if (!x.includes(bad)) throw new Error(`tarjuman ${p}:${n}: slip not found: ${bad}`);
          x = x.replace(bad, good);
          used.add(`${p}:${n}:${bad}`);
        }
      return { v: v.v, t: x };
    }),
  }));
  for (const [p, n, bad] of TARJ_SLIPS) if (!used.has(`${p}:${n}:${bad}`)) throw new Error(`tarjuman: slip ${p}:${n} not applied`);
  await resetVersion("tarjuman-al-ashwaq", "nicholson-tarjuman");
  await writeBook("tarjuman-al-ashwaq", "nicholson-tarjuman", "tarjuman-al-ashwaq", chapters, 61);
}

/** 12 → "XII" */
function roman2(n: number) {
  const r: [number, string][] = [[50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let s = "";
  for (const [v, c] of r) while (n >= v) (s += c), (n -= v);
  return s;
}

// ───────────────────────────── Bijak ─────────────────────────────

// The house method (scripts/lib/ocr-settle.ts), fitted to this book: archive.org's ABBYY reading of the 1917 scan
// (bijakofkabirtran00kabiuoft_abbyy.gz, which keeps every character's box) is the base, read line by line; running
// heads, footnotes (smaller type, low on the page) and the raised note figures (by their place above the baseline)
// are left out. Verse numbers come from it or from Windows' OCR of the page images (bijak-winocr.txt, made with
// scripts/windows-ocr.ps1 on n60-n244), whichever has the figure at the margin. A couplet's second half is the line
// after a short line or after a stop where the page sets it apart. Each word is then settled by a vote with the
// Namdhari eLibrary's OCR of the same scan (archive.org the-bijak-of-kabir) and the Windows reading; what the vote
// left unsettled was read on the page images (BIJAK_READ, with the page), as were the hymn and verse numbers both
// readings lost (BIJAK_BREAKS, BIJAK_NUMS) and the Chauntisi's letter heads (CHAUNTISI_HEADS).

const BIJAK_IA = "bijakofkabirtran00kabiuoft";

/** A raw file kept as bytes (cached() reads text). */
async function cachedBytes(name: string, url: string) {
  const file = path.join(ROOT, "data", "raw", RAW, name);
  if (existsSync(file)) return readFile(file);
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 VersesAcross-import" } });
  if (!res.ok) throw new Error(`download ${url}: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, buf);
  return buf;
}

type BCh = { c: string; l: number; t: number; r: number; b: number };
type BLine = { leaf: number; l: number; t: number; r: number; b: number; base: number; ch: BCh[]; xh: number };

const XLET = /[acemnorsuvwxz]/;
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};
const unent = (s: string) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** archive.org's ABBYY file → each leaf's text lines, with every character's box (the djvu.xml has only words'). */
function abbyyLeaves(xml: string): BLine[][] {
  return xml
    .split("<page ")
    .slice(1)
    .map((p, leaf) => {
      const out: BLine[] = [];
      for (const bl of p.matchAll(/<block blockType="(\w+)"[^>]*>([\s\S]*?)<\/block>/g)) {
        if (bl[1] !== "Text") continue;
        for (const m of bl[2].matchAll(/<line baseline="(\d+)" l="(\d+)" t="(\d+)" r="(\d+)" b="(\d+)">([\s\S]*?)<\/line>/g)) {
          const ch = [...m[6].matchAll(/<charParams l="(\d+)" t="(\d+)" r="(\d+)" b="(\d+)"[^>]*>([^<]*)<\/charParams>/g)].map((c) => ({ c: unent(c[5]) || " ", l: +c[1], t: +c[2], r: +c[3], b: +c[4] }));
          const xs = ch.filter((c) => XLET.test(c.c)).map((c) => c.b - c.t);
          out.push({ leaf, l: +m[2], t: +m[3], r: +m[4], b: +m[5], base: +m[1], ch, xh: xs.length >= 4 ? median(xs) : 0 });
        }
      }
      return out.sort((a, b) => a.t - b.t);
    });
}

const lineText = (l: BLine) => l.ch.map((c) => c.c).join("").replace(/\s+/g, " ").trim();

/**
 * A line's words, with the raised note figures taken out: a mark set above the line (its foot well above the
 * baseline, fitted through the letters' feet so a skewed line is measured fairly) after a word is a note figure; one
 * between letters is an apostrophe; one before a word opens a quotation. Closing quotation marks are told from note
 * figures later, by the open quotation before them. Returns the words, each with its raised tail ("^" if any).
 */
type BWord = { w: string; raisedTail: string; open: string; l: number; r?: number; openCand?: string };
function lineWords(l: BLine): BWord[] {
  const feet = l.ch.filter((c) => /[acemnorsuvwxzhklbdfit]/.test(c.c));
  // baseline: least squares through the letters' feet
  let a = 0;
  let k = l.base;
  if (feet.length >= 4) {
    const mx = feet.reduce((s, c) => s + (c.l + c.r) / 2, 0) / feet.length;
    const my = feet.reduce((s, c) => s + c.b, 0) / feet.length;
    let sxy = 0;
    let sxx = 0;
    for (const c of feet) {
      const x = (c.l + c.r) / 2 - mx;
      sxy += x * (c.b - my);
      sxx += x * x;
    }
    a = sxx ? sxy / sxx : 0;
    k = my - a * mx;
  }
  const xh = l.xh || 34;
  const raised = (c: BCh) => k + a * ((c.l + c.r) / 2) - c.b > xh * 0.42;
  const words: BWord[] = [];
  let cur: BCh[] = [];
  const flush = () => {
    if (!cur.length) return;
    const letters = cur.map((c, i) => (/[A-Za-z0-9]/.test(c.c) && !(/\d/.test(c.c) && raised(c)) ? i : -1)).filter((i) => i >= 0);
    // (an em dash read as "-" or "~" stays a mark of its own: "Sakhi:—Father")
    if (!letters.length) {
      // a word of marks only: a raised one is a note figure; others (":", ";", "—") are kept
      const kept = cur.filter((c) => !raised(c) || /[—-]/.test(c.c)).map((c) => c.c).join("");
      const tail = cur.filter((c) => raised(c)).map((c) => c.c).join("");
      words.push({ w: kept, raisedTail: tail, open: "", l: cur[0].l, r: cur[cur.length - 1].r });
      cur = [];
      return;
    }
    const f = letters[0];
    const z = letters[letters.length - 1];
    let w = "";
    let open = "";
    let tail = "";
    for (let i = 0; i < cur.length; i++) {
      const c = cur[i];
      const isLet = /[A-Za-z0-9]/.test(c.c) && !(/\d/.test(c.c) && raised(c));
      if (isLet) {
        w += c.c;
        continue;
      }
      if (i < f) {
        if (raised(c)) open += /["“”]/.test(c.c) || (i + 1 < f && raised(cur[i + 1])) ? '"' : "'";
        else w += c.c; // "(" and the like
        continue;
      }
      if (i < z) {
        // inside the word: an apostrophe (any raised mark before a final s, or in 'tis), a hyphen, a stop ("i.e.")
        if (raised(c)) w += "'";
        else w += c.c;
        continue;
      }
      // after the word: stops are kept, raised marks are note figures (or a closing quotation mark)
      if (raised(c) && !/[.,;:?!]/.test(c.c)) tail += c.c;
      else w += c.c;
    }
    words.push({ w: open ? open + w : w, raisedTail: tail, open, l: cur[0].l, r: cur[cur.length - 1].r });
    cur = [];
  };
  for (const c of l.ch) {
    if (c.c === " ") flush();
    else cur.push(c);
  }
  flush();
  // a raised mark standing on its own just before a word may open a quotation ("cries, “ Whither") or be a note
  // figure set apart ("weaver ¹ knows"): the place cannot tell them apart, so the word only carries the mark as a
  // candidate, and the quotation is opened later only where another reading opens one there too
  for (let i = 1; i < words.length; i++) {
    const m = words[i - 1];
    if (m.w === "" && m.raisedTail && /^[A-Za-z]/.test(words[i].w) && !words[i].open) words[i].openCand = /["“”]/.test(m.raisedTail) || m.raisedTail.length > 1 ? '"' : "'";
  }
  return words.filter((x) => x.w || x.raisedTail);
}

// ── the print's sections ──

type Sect = { id: string; name: string; head: RegExp; hymn: (n: number) => string; count: number; numbered: "arabic" | "roman" | "none" | "in-head" };
const BIJAK_SECTS: Sect[] = [
  { id: "bijak-ad-mangal", name: "Ad-Mangal", head: /^AD.MAN/, hymn: () => "Ad-Mangal", count: 1, numbered: "none" },
  { id: "bijak-ramaini", name: "Ramainis", head: /^RAMAINIS/, hymn: (n) => `Ramaini ${n}`, count: 84, numbered: "arabic" },
  { id: "bijak-shabda", name: "Shabdas", head: /^SHABDAS/, hymn: (n) => `Shabda ${n}`, count: 115, numbered: "arabic" },
  { id: "bijak-chauntisi", name: "Chauntisi", head: /^CHAUNTISI/, hymn: () => "Chauntisi", count: 1, numbered: "none" },
  { id: "bijak-bipramatisi", name: "Bipramatisi", head: /^BIPRAMATISI/, hymn: () => "Bipramatisi", count: 1, numbered: "none" },
  { id: "bijak-kahara", name: "Kaharas", head: /^KAHARA/, hymn: (n) => `Kahara ${roman2(n)}`, count: 12, numbered: "roman" },
  { id: "bijak-basant", name: "Basants", head: /^BASANT/, hymn: (n) => `Basant ${roman2(n)}`, count: 12, numbered: "roman" },
  { id: "bijak-chanchari", name: "Chancharis", head: /^CHANCHAR/, hymn: (n) => `Chanchari ${roman2(n)}`, count: 2, numbered: "in-head" },
  { id: "bijak-beli", name: "Belis", head: /^BELI/, hymn: (n) => `Beli ${roman2(n)}`, count: 2, numbered: "in-head" },
  { id: "bijak-birhuli", name: "Birhuli", head: /^BIRHULI/, hymn: () => "Birhuli", count: 1, numbered: "none" },
  { id: "bijak-hindola", name: "Hindolas", head: /^HINDOLA/, hymn: (n) => `Hindola ${roman2(n)}`, count: 3, numbered: "roman" },
  { id: "bijak-sakhi", name: "Sakhis", head: /^SAKHIS/, hymn: () => "Sakhis", count: 1, numbered: "none" },
  { id: "bijak-sayar-bijak-pad", name: "Sayar Bijak Pad", head: /^SAYAR/, hymn: () => "Sayar Bijak Pad", count: 1, numbered: "none" },
];

const romanVal = (t: string) => {
  const u = t.replace(/[.]/g, "").replace(/l/g, "I").toUpperCase();
  if (!/^[IVXL]+$/.test(u)) return NaN;
  const m: Record<string, number> = { I: 1, V: 5, X: 10, L: 50 };
  let n = 0;
  for (let i = 0; i < u.length; i++) n += m[u[i]] < (m[u[i + 1]] ?? 0) ? -m[u[i]] : m[u[i]];
  return n;
};
/** Leaves of the translation (0-based, as archive.org's page images): pp. 47-229. Page = leaf - 15 (leaves 60-61: - 13). */
const BIJAK_FIRST = 60;
const BIJAK_LAST = 244;

type Item =
  | { kind: "sect"; s: number; leaf: number; y: number; text: string }
  | { kind: "hymn"; leaf: number; y: number; text: string }
  | { kind: "line"; leaf: number; y: number; line: BLine; words: BWord[]; x: number };

/** The leaves → a stream of section heads, hymn numbers and text lines (running heads and footnotes left out). */
function bijakItems(leaves: BLine[][], win: WWord[][]) {
  const items: Item[] = [];
  const notes: string[] = [];
  for (let leaf = BIJAK_FIRST; leaf <= BIJAK_LAST; leaf++) {
    let ls = leaves[leaf].filter((l) => lineText(l).replace(/[^A-Za-z0-9]/g, "").length > 0);
    if (!ls.length) continue;
    if (leaf === 62) continue; // the key to the plate of Niranjan beside the Ad-Mangal: a glossary, left out
    // the running head (section name and page number) at the top
    // (a line or two in the band above the text: the section's name and the page number, read apart or together)
    let headB = 300;
    const mid0 = median(ls.filter((l) => l.xh > 0).map((l) => (l.l + l.r) / 2));
    const hymnNo = (l: BLine) => /^\W{0,2}\s*[\dlIOSVX]{1,4}\W{0,2}$/.test(lineText(l)) && Math.abs((l.l + l.r) / 2 - mid0) < 200;
    while (ls.length && ls[0].t < 400 && (ls[0].xh === 0 || /^[\d\s]+$/.test(lineText(ls[0]))) && !hymnNo(ls[0])) {
      headB = Math.max(headB, ls[0].b);
      ls = ls.slice(1);
    }
    // footnotes: from the first line, in the lower part of the page, set in the smaller type (x-height under 32 where the
    // body's is 33-37) and beginning with a raised note figure, or after a wider space; everything below goes with it
    const body = median(ls.filter((l) => l.xh > 0).map((l) => l.xh));
    const bodyCap = median(ls.filter((l) => l.xh > body - 2).flatMap((l) => l.ch.filter((c) => /[A-Zbdhklt]/.test(c.c)).map((c) => c.b - c.t)));
    for (let i = 1; i < ls.length; i++) {
      const l = ls[i];
      const rest = ls.slice(i).filter((x) => x.xh > 0).map((x) => x.xh);
      const lw = lineWords(l);
      const raisedFirst = lw.length > 0 && lw[0].w === "" && lw[0].raisedTail !== "";
      // (a line with few small letters: measured by its capitals and tall letters)
      const capH = median(l.ch.filter((c) => /[A-Zbdhklt]/.test(c.c)).map((c) => c.b - c.t));
      const small = (rest.length === 0 || median(rest) < body - 2.5) && (l.xh > 0 ? l.xh < body - 2.5 : raisedFirst || (capH > 0 && capH < bodyCap * 0.9));
      const gap = l.t - ls[i - 1].t;
      const first = l.ch.find((c) => c.c !== " ");
      const markFirst = first && !/[A-Za-z0-9(]/.test(first.c);
      if (small && l.t > 1800 && (markFirst || gap > 95 || /^[\d'"*^•■°>»«]/.test(lineText(l)))) {
        notes.push(...ls.slice(i).map((x) => `${leaf}\t${x.t}\t${lineText(x)}`));
        ls = ls.slice(0, i);
        break;
      }
    }
    const xs = ls.filter((l) => l.xh > 0).map((l) => l.l);
    const left = Math.min(...xs);
    const right = Math.max(...ls.filter((l) => l.xh > 0).map((l) => l.r));
    const mid = (left + right) / 2;
    const here: Item[] = [];
    for (const l of ls) {
      const t = lineText(l);
      const up = t.toUpperCase();
      const s = BIJAK_SECTS.findIndex((x) => x.head.test(up.replace(/[^A-Z .-]/g, "").trim()));
      const caps = l.xh === 0 && !/[a-z]{2}/.test(t);
      if (caps && s >= 0) {
        here.push({ kind: "sect", s, leaf, y: l.t, text: t });
        continue;
      }
      if (t === "THE BIJAK") continue;
      const centre = (l.l + l.r) / 2;
      if ((l.r - l.l < 260 && Math.abs(centre - mid) < 160 && /^\W{0,2}\s*[\dlIOSVX]{1,4}\W{0,2}$/.test(t)) || /^[«•»^*'\s]*\d{1,3}$/.test(t)) {
        here.push({ kind: "hymn", leaf, y: l.t, text: t });
        continue;
      }
      here.push({ kind: "line", leaf, y: l.t, line: l, words: lineWords(l), x: l.l - left });
    }
    // a verse number ABBYY set as a line of its own: put back at the head of the line beside it
    for (let k = here.length - 1; k >= 0; k--) {
      const it = here[k];
      if (it.kind !== "line" || !it.words.length || !it.words.every((w) => /^[^A-Za-z]*\d[^A-Za-z]*$/.test(w.w))) continue;
      let best: Item | undefined;
      const cy = (l: BLine) => (l.t + l.b) / 2;
      const d = (o: Item) => (o.kind === "line" ? Math.abs(cy(o.line) - cy(it.line)) : 1e9);
      for (const o of here) if (o !== it && o.kind === "line" && /[A-Za-z]{2}/.test(lineText(o.line)) && d(o) < 50 && (!best || d(o) < d(best))) best = o;
      if (!best || best.kind !== "line") continue;
      best.words.unshift(...it.words);
      best.x = Math.min(best.x, it.x);
      best.line = { ...best.line, l: Math.min(best.line.l, it.line.l) };
      here.splice(k, 1);
    }
    // hymn numbers ABBYY lost: a figure (or a Roman number) standing alone, centred, in the Windows reading
    const bottom = (ls.at(-1)?.b ?? 0) + 20;
    const ws = win[leaf] ?? [];
    for (const w of ws) {
      if (!/^(?:\d{1,3}|[IVXLivxl]{1,4})\.?$/.test(w.t) || w.y < headB + 40 || w.y > bottom || Math.abs(w.x + w.w / 2 - mid) > 200) continue;
      if (ws.some((o) => o !== w && Math.abs(o.y + o.h / 2 - (w.y + w.h / 2)) < 30)) continue;
      if (here.some((it) => it.kind !== "line" && Math.abs(it.y - w.y) < 60)) continue;
      // (ABBYY's reading of the same figure, set as a line of text: "V" for 7)
      for (let k = here.length - 1; k >= 0; k--) {
        const it = here[k];
        if (it.kind === "line" && Math.abs(it.y - w.y) < 40 && lineText(it.line).length < 5) here.splice(k, 1);
      }
      here.push({ kind: "hymn", leaf, y: w.y, text: `${w.t} (Windows)` });
    }
    items.push(...here.sort((a, b) => a.y - b.y));
  }
  return { items, notes };
}

/** Windows OCR (scripts/windows-ocr.ps1, run on archive.org's page images n60-n244) → each leaf's words with their boxes. */
type WWord = { x: number; y: number; w: number; h: number; t: string };
function winLeaves(txt: string) {
  const out: WWord[][] = [];
  let leaf = -1;
  for (const row of txt.replace(/\r/g, "").split("\n")) {
    const m = /^### pdf page (\d+)/.exec(row);
    if (m) {
      leaf = +m[1];
      out[leaf] = [];
      continue;
    }
    const [boxes, text] = row.split("\t");
    if (!text || leaf < 0) continue;
    const bs = boxes.split(" ").map((b) => b.split(",").map(Number));
    const ws = text.split(" ");
    if (bs.length !== ws.length) continue;
    ws.forEach((t, i) => out[leaf].push({ x: bs[i][0], y: bs[i][1], w: bs[i][2], h: bs[i][3], t }));
  }
  return out;
}

/** A verse number as OCR reads it ("12.", "1", and misreadings of a figure and its stop: "<J.", "^.", "S.", "!2."). */
const NUMTOK = /^(?:\d{1,3}\.?|[^A-Za-z\s]{0,2}[0-9lIJSOosr!\\^<(€«»\]]{1,2}[.,:]|\d{1,3}[.,:])$/;
const numVal = (t: string) => (/^\d{1,3}[.,:]?$/.test(t) ? parseInt(t, 10) : NaN);

/** Hymn numbers that neither reading has (read on the page images): [book, the first words of the hymn's verse 1]. */
const BIJAK_BREAKS: [string, string][] = [
  ["bijak-basant", "O Pandit, read the riddle"], // p. 170: "V" at the head of the page
];

/**
 * Verse numbers neither reading has, seen on the page images: [book, hymn, verse, the first word of its line as ABBYY
 * reads it, and whether that word is the number misread]. A figure only one reading saw, which the page does not have:
 * [book, hymn, first word].
 */
const BIJAK_NUMS: [string, number, number, string, boolean?][] = [
  ["bijak-shabda", 3, 1, "Iv", true], // p. 94: "1." read as "Iv"
  ["bijak-shabda", 16, 4, "Shoots"], // p. 103
  ["bijak-shabda", 52, 5, "Kabir"], // p. 120
  ["bijak-shabda", 62, 2, "I"], // p. 125 "I have tied"
  ["bijak-shabda", 63, 2, "The"], // p. 125 "The flower blossomed"
  ["bijak-shabda", 63, 3, "needs"], // p. 125 "It needs no ploughing" (ABBYY: "f needs")
  ["bijak-shabda", 63, 4, "It"], // p. 125 "It bears fair blossoms"
  ["bijak-shabda", 11, 4, "They"], // p. 100 "They deliver lectures"
  ["bijak-ramaini", 23, 5, "Because"], // p. 65: the print has no figure here; the 5 is supplied by us (the verse before is 4, the Sakhi after it 6)
  ["bijak-beli", 1, 13, "liJ.", true], // p. 179 "In bitter grief"
  ["bijak-beli", 2, 5, "Him"], // p. 180: "5." read as "'k"
  ["bijak-sakhi", 1, 206, "The"], // p. 204: the print has "6." for 206
];
/**
 * Readings from the page images: [verse ("ramaini 12:3"), the text as the vote left it, as printed]. "=" replaces the
 * whole verse, "+" puts in a verse the OCR lost, "-" drops one that is not the text (a footnote read as a verse).
 * The print's own slips are kept as printed, checked on the page images: "wil" (Sakhi 275), "iu" (Sakhi 313), a "fi" sort
 * for "fl" in "fiees" (Sakhi 127), "fiung" (Sakhi 322), "fiow" (Shabda 31:3) and "fiower" (Shabda 63:3), the stray
 * full stops in "again. revere" (Chauntisi, opening couplet), "destruction. whom" (Shabda 74:4) and "dry. tank" (Shabda
 * 101:4), the missing stop after "fell" (Shabda 52:1), and the quotation opened and never closed in "Says Kabir, 'All"
 * (Ramaini 27:8), and the full stops after "said." (Ad-Mangal 2) and "says." (Basant 4:1) where the print elsewhere has a
 * comma. Specks set higher than a stop ("it. knows", Shabda 40:3; "has. escaped", Shabda 90:1) are dropped.
 */
const BIJAK_READ: [string, string, string][] = [
  ["ad-mangal 1:8", "The breath Sonan sprang", "The breath Sohan sprang"], // p. 47
  ["ad-mangal 1:10", "mi'ghty", "mighty"], // p. 48
  ["ad-mangal 1:12", "andthe", "and the"], // p. 48
  ["ramaini 2:1", "beginning: was light", "beginning was light"], // p. 51
  ["ramaini 2:4", "three villages", "three villages."], // p. 52
  ["ramaini 3:3", "And, Find,", "And, Pind,"], // p. 52
  ["ramaini 4:6", "himdelf", "himself"], // p. 53
  ["ramaini 4:6", "=", "Sakhi:—Understand, and sing with understanding:\\nO fool, you did not understand the song:\\n\"Beginning and end, creation and destruction;\" He himself has clearly spoken it."], // p. 53
  ["ramaini 5:7", ", The earth", "The earth"], // p. 54
  ["ramaini 5:11", "Husband' met", "Husband met"], // p. 54
  ["ramaini 5:11", "but one pays", "but no one pays"], // p. 54
  ["ramaini 5:2", "to Hari Hara and", "to Hari, Hara and"], // p. 54
  ["ramaini 6:2", "Onkar nor", "Onkar, nor"], // p. 55
  ["ramaini 6:6", "self-existent. V", "self-existent."], // p. 55
  ["ramaini 10:7", "ICabirsays,", "Kabir says,"], // p. 57
  ["ramaini 10:3", "Olothed in power", "Clothed in power"], // p. 57
  ["ramaini 10:3", "three worlds alike,", "three worlds alike."], // p. 57
  ["ramaini 12:7", "=", "Sakhi:—The mouse and the cat are confederate:\\nhow can they live together?\\nO sants, behold a wonder:\\nthe elephant devours the lion."], // p. 58
  ["ramaini 18:1", "faith' is", "faith is"], // p. 62
  ["ramaini 17:6", "by one Pandit", "by one Pandit."], // p. 62
  ["ramaini 20:3", "Bhringikit", "Bhringi-kit"], // p. 63
  ["ramaini 20:2", "be burued:", "be burned:"], // p. 63
  ["ramaini 24:6", "I l)d you", "I bid you"], // p. 65
  ["ramaini 24:1", "chnhov:", "chakor:"], // p. 65
  ["ramaini 25:2", "Tiirough-wanderings and error man comes again to his house); (body):", "Through wanderings and error man comes again to his house (body):"], // p. 65
  ["ramaini 26:7", "Revealed' or", "Revealed or"], // p. 66
  ["ramaini 26:9", "true Artist.'", "true Artist."], // p. 66
  ["ramaini 28:3", "length ways:", "lengthways:"], // p. 67
  ["ramaini 27:8", "Says Kabir, All are", "Says Kabir, 'All are"], // p. 67
  ["ramaini 30:4", "Marna", "Marua"], // p. 68
  ["ramaini 34:4", "but' of his", "but of his"], // p. 69
  ["ramaini 40:3", "cried 'In the name of God 'V", "cried 'In the name of God'?"], // p. 72
  ["ramaini 42:4", "says I see all:", "says 'I see all':"], // p. 73
  ["ramaini 44:4", "Kabir lOudly.", "Kabir loudly."], // p. 74
  ["ramaini 46:5", "itinnis?", "munis?"], // p. 75
  ["ramaini 47:1", "by gme.", "by guile."], // p. 75
  ["ramaini 47:3", "Duryodhanwas lost", "Duryodhan was lost"], // p. 75
  ["ramaini 49:3", "Mjsalman:", "Masalman:"], // p. 76
  ["ramaini 47:6", "Conscious and Unconscious are", "'Conscious' and 'Unconscious' are"], // p. 76
  ["ramaini 48:2", "at Jhusi? I heard", "at Jhusi I heard"], // p. 76
  ["ramaini 51:3", "his way-", "his way."], // p. 77
  ["ramaini 50:1", "i have been", "I have been"], // p. 77
  ["ramaini 49:8", "please God V", "please God?"], // p. 77
  ["ramaini 49:7", "called Sayed;", "called Sayed:"], // p. 77
  ["ramaini 54:2", "the ten avatar.", "the ten avatars."], // p. 79
  ["ramaini 58:6", "Sam and Sadhu", "Sant and Sadhu"], // p. 81
  ["ramaini 60:3", "again fnto the world", "again into the world"], // p. 81
  ["ramaini 61:4", "is not quenched", "is not quenched."], // p. 82
  ["ramaini 63:3", "read the Vedas but", "read the Vedas, but"], // p. 82
  ["ramaini 64:3", "nuUlhi", "niddhi"], // p. 83
  ["ramaini 64:2", "a hundred thnes,", "a hundred times,"], // p. 83
  ["ramaini 71:5", "are one:, to him", "are one:\\nto him"], // p. 86
  ["ramaini 73:5", "Night andeday", "Night and day"], // p. 87
  ["ramaini 72:4", "AH pay", "All pay"], // p. 87
  ["ramaini 74:8", "no one considers:", "no one considers:"], // p. 88
  ["ramaini 75:5", "JSirnakusIi.", "Hirnakush."], // p. 88
  ["ramaini 77:1", "one KaP in", "one Kal in"], // p. 89
  ["ramaini 77:4", "in then).", "in them."], // p. 89
  ["ramaini 77:5", "=", "Sakhi:—Boundless, supreme, a form of many colours, innumerate.\\nLoudly Kabir proclaims—Call Him wonderful."], // p. 89
  ["ramaini 75:10", "Sakhi:—'.Loudly", "Sakhi:—Loudly"], // p. 89
  ["ramaini 78:2", "say He is our son:", "say 'He is our son':"], // p. 89
  ["ramaini 78:3", "says He is my husband:", "says 'He is my husband':"], // p. 89
  ["ramaini 78:10", "mutter always mine, mine.", "mutter always 'mine,' 'mine.'"], // p. 90
  ["ramaini 78:6", "says, I shall consume this body:", "says, 'I shall consume this body':"], // p. 90
  ["ramaini 78:7", "says, It will be mingled in me:", "says, 'It will be mingled in me':"], // p. 90
  ["ramaini 78:5", "vultures ever thinking", "vultures are ever thinking"], // p. 90
  ["ramaini 83:2", "theGuru", "the Guru"], // p. 91
  ["ramaini 84:3", "Saying mine and thine, all", "Saying 'mine' and 'thine,' all"], // p. 92
  ["ramaini 84:7", "in this mine and thine:", "in this 'mine' and 'thine':"], // p. 92
  ["shabda 1:4", "his chela,", "his chela."], // p. 93
  ["shabda 2:2", "sun's'8 orb", "sun's orb"], // p. 93
  ["shabda 1:4", "(Sat- Purush)", "(Sat-Purush)"], // p. 93
  ["shabda 4:7", "mutter Mantra and", "mutter Mantras and"], // p. 95
  ["shabda 4:6", "The Hindu says \"'Rama is my beloved:\" the Turk Rahman is mine.", "The Hindu says \"Rama is my beloved:\" the Turk \"Rahman is mine.\""], // p. 95
  ["shabda 6:2", "not' understood", "not understood"], // p. 96
  ["shabda 5:2", "one male but one female.", "one male, but one female."], // p. 96
  ["shabda 5:3", "on all the world.", "on all the world."], // p. 96
  ["shabda 6:3", "have plotted together:", "have plotted together:"], // p. 96
  ["shabda 7:1", "O Sants. if", "O Sants, if"], // p. 97
  ["shabda 8:8", "defeat is- His.", "defeat is His."], // p. 98
  ["shabda 9:2", "andlson", "and son"], // p. 98
  ["shabda 10:4", "by halal one", "by halal, one"], // p. 99
  ["shabda 10:5", "t' or Hindu", "For Hindu"], // p. 99
  ["shabda 10:5", "cry 'Rama cry 'Khuda: it", "cry 'Rama' cry 'Khuda': it"], // p. 99
  ["shabda 11:2", "the tilah on", "the tilak on"], // p. 100
  ["shabda 12:6", "Walls;", "Walis;"], // p. 101
  ["shabda 14:3", "ll read Smriti", "All read Smriti"], // p. 101
  ["shabda 12:6", "Says Kabir: Tis like", "Says Kabir: 'Tis like"], // p. 101
  ["shabda 17:4", "Bkadasi,", "Ekadasi,"], // p. 103
  ["shabda 19:2", "at 'war together", "at war together"], // p. 104
  ["shabda 20:3", "One' is far", "One is far"], // p. 105
  ["shabda 25:4", "Hear. O S;ii.f and,", "Hear, O Sants, and,"], // p. 107
  ["shabda 27:3", "mind,. of", "mind, of"], // p. 108
  ["shabda 26:1", "shall I say O brother;", "shall I say, O brother:"], // p. 108
  ["shabda 26:1", "O brother:", "O brother;"], // p. 108
  ["shabda 29:3", "\"wisdom,, wisdom:\"", "\"wisdom, wisdom\":"], // p. 110
  ["shabda 30:3", "Brahma is calieu Adam.", "Brahma is called Adam."], // p. 110
  ["shabda 29:2", "for intoxication nowhere tind content.", "for intoxication, nowhere find content."], // p. 110
  ["shabda 32:2", "make of it? V", "make of it?"], // p. 111
  ["shabda 31:3", "banks flow onwards", "banks fiow onwards"], // p. 111
  ["shabda 35:2", "I Ratan Peorlya Taking", "I Ratan Peoriya.\\nTaking"], // p. 112
  ["shabda 37:4", "tlit..,. wi air", "the form of air"], // p. 113
  ["shabda 38:1", "the one mre came", "the one snare came"], // p. 113
  ["shabda 36:1", "Ifriii t i.Mf.M'i robbed! the world:", "Hari as a robber has robbed the world:"], // p. 113
  ["shabda 36:2", "wife of whom Yama's", "wife of whom? Yama's"], // p. 113
  ["shabda 36:5", "the- robber the robbery ceased.:", "the robber the robbery ceased."], // p. 113
  ["shabda 36:5", "My. mind", "My mind"], // p. 113
  ["shabda 38:4", "Kabirsays,", "Kabir says,"], // p. 113
  ["shabda 38:3", "returned; l; that they", "returned; all that they"], // p. 113
  ["shabda 36:3", "of whom?\\nWho is it", "of whom? Who is it"], // p. 113
  ["shabda 36:4", "of all:\\nnone", "of all: none"], // p. 113
  ["shabda 40:1", "repeating \"sugar the mouth", "repeating \"sugar\" the mouth"], // p. 114
  ["shabda 40:2", "If by saying fire one's feet are burned, by saying \"water\" thirst", "If by saying \"fire\" one's feet are burned, by saying \"water\" thirst"], // p. 114
  ["shabda 40:2", "saying \"food hunger", "saying \"food\" hunger"], // p. 114
  ["shabda 40:4", "saying \"wealth, then", "saying \"wealth,\" then"], // p. 114
  ["shabda 39:1", "Garura(= Garuda).", "Garura (=Garuda)."], // p. 114
  ["shabda 40:3", "yet it. knows", "yet it knows"], // p. 114
  ["shabda 41:3", "sprinkling??", "sprinkling?"], // p. 115
  ["shabda 43:2", "nor Are:", "nor fire:"], // p. 115
  ["shabda 43:3", "There i neither", "There is neither"], // p. 115
  ["shabda 43:5", "Guru, I his chela", "Guru, I his chela"], // p. 116
  ["shabda 44:2", "chelV:", "cheli:"], // p. 116
  ["shabda 46:4", "fuiM(l lv few", "found by few"], // p. 117
  ["shabda 47:2", "flfty-six knts", "fifty-six kots"], // p. 117
  ["shabda 47:1", "mud-dwelling;,", "mud-dwelling,"], // p. 117
  ["shabda 48:2", "upon thd name", "upon the name"], // p. 118
  ["shabda 48:5", "Kabir says. Am", "Kabir says, Am"], // p. 118
  ["shabda 50:1", "is in-dwelt", "is indwelt"], // p. 118
  ["shabda 52:1", "drop of ater fell", "drop of water fell"], // p. 119
  ["shabda 52:1", "drop of water fell", "drop of water fell."], // p. 119
  ["shabda 52:2", "devoured the wolf\\nFrom", "devoured the wolf.\\nFrom"], // p. 119
  ["shabda 52:1", "drop of water fell.", "drop of water fell"], // p. 119
  ["shabda 54:4", "tlu; bride", "the bride"], // p. 121
  ["shabda 55:3", "wasiimg", "washing"], // p. 121
  ["shabda 55:3", "and says, I will attend the wedding party.", "and says, \"I will attend the wedding party.\""], // p. 121
  ["shabda 56:2", "prove( tyrant", "prove tyrant"], // p. 121
  ["shabda 57:4", "Crying The Infinite, the Infinite, the whole", "Crying \"The Infinite, the Infinite,\" the whole"], // p. 122
  ["shabda 58:4", "Deeming tiie life", "Deeming the life"], // p. 123
  ["shabda 59:3", "as Yogin!; in", "as Yogini; in"], // p. 123
  ["shabda 59:3", "house ofione as", "house of one as"], // p. 123
  ["shabda 59:4", "In the hhaHa's house as hhnktani,", "In the bhakta's house as bhaktani,"], // p. 123
  ["shabda 59:1", "r have known Maya as a great \"bandit.", "I have known Maya as a great bandit."], // p. 123
  ["shabda 58:3", "watchman' sleeps", "watchman sleeps"], // p. 123
  ["shabda 58:4", "By a eunuch' embrace", "By a eunuch's embrace"], // p. 123
  ["shabda 60:1", "Maya and Moil have", "Maya and Moh have"], // p. 124
  ["shabda 62:2", "I i)iirn the hair", "I burn the hair"], // p. 125
  ["shabda 62:3", "r kept five", "I kept five"], // p. 125
  ["shabda 63:3", "needs no ploughing", "It needs no ploughing"], // p. 125
  ["shabda 62:4", "See, J have", "See, I have"], // p. 125
  ["shabda 63:5", "by this lower.", "by this flower."], // p. 125
  ["shabda 63:3", "weeding.\\nWithout", "weeding. Without"], // p. 125
  ["shabda 63:3", "one flower withers", "one fiower withers"], // p. 125
  ["shabda 65:2", "-", ""], // p. 126
  ["shabda 64:2", "are the wiieel.", "are the wheel."], // p. 126
  ["shabda 65:1", "city' and has", "city and has"], // p. 126
  ["shabda 66:3", "body 'is visible", "body is visible"], // p. 127
  ["shabda 68:6", "O San ts:", "O Sants:"], // p. 128
  ["shabda 68:6", "lie who sees", "He who sees"], // p. 128
  ["shabda 68:2", "wed me to thself.", "wed me to thyself."], // p. 128
  ["shabda 68:4", "To the liouse", "To the house"], // p. 128
  ["shabda 69:2", "in thy hand..", "in thy hand."], // p. 128
  ["shabda 69:3", "the Sat- Guru", "the Sat-Guru"], // p. 128
  ["shabda 74:1", "Tlif Yogi", "The Yogi"], // p. 131
  ["shabda 76:1", "Iboking-glasses", "looking-glasses"], // p. 132
  ["shabda 80:3", "cruel.,", "cruel."], // p. 133
  ["shabda 79:1", "engaged.\\nWhose", "engaged. Whose"], // p. 133
  ["shabda 82:2", "fire sacrifice;", "fire sacrifice:"], // p. 134
  ["shabda 82:4", "this wonder? V", "this wonder?"], // p. 134
  ["shabda 84:2", "of itself? V", "of itself?"], // p. 135
  ["shabda 89:4", ". You who", "You who"], // p. 138
  ["shabda 90:1", "who has. escaped", "who has escaped"], // p. 138
  ["shabda 91:4", "He tu' u.i immiIiUmI, whe set", "He too was troubled, who set"], // p. 139
  ["shabda 92:2", "X \"\"M Ml:niha,", "Nama, Ambarisha,"], // p. 139
  ["shabda 90:5", "our sins:\" the Turks", "our sins\": the Turks"], // p. 139
  ["shabda 94:2", "If you say, He is light, He is light: tell", "If you say, \"He is light, He is light\": tell"], // p. 140
  ["shabda 95:4", "jackal They are", "jackal.\\nThey are"], // p. 141
  ["shabda 98:4", "in the world Fasting", "in the world.........Fasting"], // p. 142
  ["shabda 100:1", "kinship of Hri.", "kinship of Hari."], // p. 143
  ["shabda 100:4", "who onco dwelt", "who once dwelt"], // p. 143
  ["shabda 103:2", "Mai thai", "Maithal"], // p. 144
  ["shabda 103:1", "withHhe dust", "with the dust"], // p. 144
  ["shabda 107:2", "wife, sou, and", "wife, son, and"], // p. 146
  ["shabda 110:1", "his Karma- How", "his Karma.\\nHow"], // p. 147
  ["shabda 110:5", "Kabir says. All", "Kabir says, All"], // p. 147
  ["shabda 113:6", "bond' bond-slaves", "bond-slaves"], // p. 149
  ["shabda 114:5", "Oasting the angle", "Casting the angle"], // p. 149
  ["chauntisi 1:0", "then again. revere it", "then again, revere it"], // p. 151
  ["chauntisi 1:0", "again, revere", "again. revere"], // p. 151
  ["chauntisi 1:8", "burn your youths and", "burn your youth, and"], // p. 152
  ["chauntisi 1:15", "Countless Tatis", "Countless Jatis"], // p. 153
  ["chauntisi 1:16", "from thern keep", "from them keep"], // p. 153
  ["chauntisi 1:13", "stored in. fear.", "stored in fear."], // p. 153
  ["chauntisi 1:31", "Kba says,", "Kha says,"], // p. 155
  ["chauntisi 1:31", "All say \"True, True: by saying' \"'True will nothing be achieved.", "All say \"True,\" True: by saying \"True\" will nothing be achieved."], // p. 155
  ["chauntisi 1:33", "He is— 'none knows", "He is—none knows"], // p. 156
  ["chauntisi 1:33", "when \"He is, that That' is no more.", "when \"He\" is, that \"That\" is no more."], // p. 156
  ["bipramatisi 1:14", "\"Tis thus", "'Tis thus"], // p. 157
  ["bipramatisi 1:14", "be is of the hierarchy", "he is of the hierarchy"], // p. 157
  ["kahara 2:8", "Mahara's'8 measure", "Mahara's measure"], // p. 161
  ["kahara 2:5", "with the cows how can", "with the cows, how can"], // p. 161
  ["kahara 4:4", "unequal;", "unequal:"], // p. 162
  ["kahara 6:2", "the scmar tree", "the semar tree"], // p. 163
  ["kahara 7:3", "renown wil be", "renown will be"], // p. 164
  ["kahara 10:1", "fn all I am", "In all I am"], // p. 165
  ["kahara 11:3", "=", "My mother died and my father: the tank that was made vanished with them.\\nI died and so all died to me: my folk, my family, vanished together."], // p. 166
  ["basant 3:1", "O Mehtar have", "O Mehtar, have"], // p. 169
  ["basant 3:7", "Hari'8 feet", "Hari's feet"], // p. 169
  ["basant 4:1", "says. 'I am ever young: what woman so fair as I?'", "says. \"I am ever young: what woman so fair as I?\""], // p. 169
  ["basant 6:2", "dawn he rises", "At dawn he rises"], // p. 170
  ["basant 6:4", "apron strings;", "apron strings:"], // p. 170
  ["basant 11:1", "your own V The time", "your own? The time"], // p. 173
  ["basant 12:4", "Bacli claims", "Each claims"], // p. 173
  ["chanchari 1:6", "flUed", "filled"], // p. 174
  ["chanchari 2:3", "Tis but the model", "'Tis but the model"], // p. 176
  ["beli 1:1", "Swau,", "Swan,"], // p. 178
  ["beli 1:7", "\\nwarned, you", "\\nI warned, you"], // p. 178
  ["beli 1:9", "trading,,", "trading,"], // p. 179
  ["beli 1:11", "goods iive", "goods five"], // p. 179
  ["beli 1:13", "hi bitter grief", "In bitter grief"], // p. 179
  ["beli 1:13", "fellow,() Kama", "fellow, O Rama"], // p. 179
  ["beli 1:15", "Kabir,0 Sants", "Kabir, O Sants"], // p. 179
  ["birhuli 1:13", "fruit Ik; tasteth", "fruit he tasteth"], // p. 181
  ["hindola 3:1", "side' posts", "side-posts"], // p. 183
  ["hindola 3:3", "Kighty-four", "Eighty-four"], // p. 183
  ["hindola 3:3", "aeons", "æons"], // p. 183
  ["hindola 2:2", "ages,' yet", "ages, yet"], // p. 183
  ["sakhi 1:3", "the ghi'", "the ghi."], // p. 184
  ["sakhi 1:13", "that, Jhe secret", "that, the secret"], // p. 185
  ["sakhi 1:22", "it forthwith cried!, I.", "it forthwith cried \"I, I.\""], // p. 186
  ["sakhi 1:25", "word is thre as", "word is there as"], // p. 186
  ["sakhi 1:25", "Kabir says. But", "Kabir says, But"], // p. 186
  ["sakhi 1:23", "useless.,", "useless."], // p. 186
  ["sakhi 1:27", "The Guru's. word", "The Guru's word"], // p. 186
  ["sakhi 1:30", "Serve such a master on", "Serve such a master, on"], // p. 187
  ["sakhi 1:35", "the word:\" but", "the word\": but"], // p. 187
  ["sakhi 1:41", "The Ohdkor", "The Chakor"], // p. 188
  ["sakhi 1:40", "the Ohakor swallows", "the Chakor swallows"], // p. 188
  ["sakhi 1:52", "thought, Whither shall I go?", "thought, \"Whither shall I go?\""], // p. 189
  ["sakhi 1:70", "thought, whatever it be", "thought, whate'er it be"], // p. 191
  ["sakhi 1:79", "the salchi, but", "the sakhi, but"], // p. 191
  ["sakhi 1:79", "he does' not", "he does not"], // p. 191
  ["sakhi 1:80", "speaks so b swept", "speaks so be swept"], // p. 192
  ["sakhi 1:94", "instru ment", "instrument"], // p. 193
  ["sakhi 1:91", "As tbe bee", "As the bee"], // p. 193
  ["sakhi 1:119", "ctoiua,", "khowa,"], // p. 195
  ["sakhi 1:117", "only twojetters.", "only two letters."], // p. 195
  ["sakhi 1:127", "and flees from it", "and fiees from it"], // p. 196
  ["sakhi 1:138", "sadhu' faith", "sadhu's faith"], // p. 197
  ["sakhi 1:140", "castes are chautar,", "castes are chamar."], // p. 197
  ["sakhi 1:135", "be:;", "be:"], // p. 197
  ["sakhi 1:150", "Brahma, Vishnu Mahesha:", "Brahma, Vishnu, Mahesha:"], // p. 198
  ["sakhi 1:153", "the ghaV that", "the ghat that"], // p. 199
  ["sakhi 1:162", "Oharcoal cannot", "Charcoal cannot"], // p. 199
  ["sakhi 1:181", "for n, who", "for me, who"], // p. 201
  ["sakhi 1:174", "Kacli according", "Each according"], // p. 201
  ["sakhi 1:182", "All say 'Lord, Lord, but", "All say 'Lord, Lord,' but"], // p. 201
  ["sakhi 1:178", "straig'htway", "straightway"], // p. 201
  ["sakhi 1:176", "of creation\\nThat", "of creation.\\nThat"], // p. 201
  ["sakhi 1:189", "right' hand and the left", "right hand and the left."], // p. 202
  ["sakhi 1:193", "you die..", "you die."], // p. 202
  ["sakhi 1:198", "how often- I weep", "how often I weep"], // p. 203
  ["sakhi 1:202", "value: sois the", "value: so is the"], // p. 203
  ["sakhi 1:207", "will pieree them", "will pierce them"], // p. 204
  ["sakhi 1:223", "name of sidh when", "name of sidh, when"], // p. 205
  ["sakhi 1:234", "rope the- necks", "rope the necks"], // p. 206
  ["sakhi 1:253", "away the amrit,", "away the amrit."], // p. 208
  ["sakhi 1:247", "burning,,", "burning,"], // p. 208
  ["sakhi 1:255", "leagues. it flies.", "leagues it flies."], // p. 208
  ["sakhi 1:255", "doubt. sometimes", "doubt, sometimes"], // p. 208
  ["sakhi 1:264", "swan,,", "swan,"], // p. 209
  ["sakhi 1:269", "be burned yet again", "be burned, yet again"], // p. 210
  ["sakhi 1:284", "boast fulness", "boastfulness"], // p. 211
  ["sakhi 1:322", "directing others aim", "directing others' aim"], // p. 214
  ["sakhi 1:322", "took their aim no arrows", "took their aim: no arrows"], // p. 214
  ["sakhi 1:330", "lie who in this time", "He who in this time"], // p. 215
  ["sakhi 1:335", "=", "They renounced their households to become Yogi. Household the Yogi has none.\\nWithout understanding they wander astray, grasping but the shadow of the word."], // p. 216
  ["sakhi 1:336", "=", "The lion roams solitary in the forest: in a second of time he makes its circuit.\\nHis own, or the forest of another, each is alike to him."], // p. 216
  ["sakhi 1:337", "=", "He has entered within the body: there he sits to keep watch.\\nWhen he would choose a certain state, that special knowledge he imparts."], // p. 216
  ["sakhi 1:338", "+", "By his speech is revealed the nature of the thief, and of the honest.\\nAll actions of the heart within come forth by the way of the mouth."], // p. 216
  ["sakhi 1:339", "=", "I never knew a bosom friend: all I met were selfish.\\nKabir says, When the sky is torn how can a tailor mend it?"], // p. 216
  ["sakhi 1:340", "=", "I saw the whole world burning, each one in his own fire.\\nNever did I meet the man, to whom I might join myself."], // p. 216
  ["sakhi 1:341", "=", "Moulded and fashioned was man: but without wisdom he is shapeless.\\nWhat can one do with the rose, which has no fragrance?"], // p. 216
  ["sakhi 1:346", "One sits— 'a banya:", "One sits—a banya:"], // p. 217
  ["sakhi 1:346", "never sleeps a watchman", "never sleeps—a watchman"], // p. 217
  ["sakhi 1:348", "ven as a eat watches", "Even as a cat watches"], // p. 217
  ["sakhi 1:347", "the tire burns", "the fire burns"], // p. 217
  ["sakhi 1:360", "cries This \"and \"'That.", "cries \"This\" and \"That.\""], // p. 218
  ["sakhi 1:368", "\"devotion, devotion:\" but", "\"devotion, devotion\": but"], // p. 219
  ["sakhi 1:361", "the unseen I describe the seen", "the unseen. I describe the seen"], // p. 219
  ["sakhi 1:376", "my wisddm:", "my wisdom:"], // p. 220
  ["sakhi 1:380", "there is none else", "there is none else."], // p. 220
  ["sakhi 1:382", "you roam unsatisfied", "you roam unsatisfied."], // p. 221
  ["sakhi 1:384", "is Pnhhamla, and", "is Pakhanda, and"], // p. 221
  ["sakhi 1:389", "who destfoys the five", "who destroys the five"], // p. 221
  ["sakhi 1:382", "for the forest from age", "for the forest: from age"], // p. 221
  ["sakhi 1:410", "=", "Do quickly what thou hast to do: the flame has come close.\\nWhen the fire has caught the door, nothing can be carried out."], // p. 223
  ["sakhi 1:407", "one's' household", "one's household"], // p. 223
  ["sakhi 1:421", "=", "I made a cave of wisdom, but found no sadhak for it.\\nYogi and Jangam were swept away in death: without intention there is no devotion."], // p. 224
  ["sakhi 1:430", "When there is \"I,\" there is \"my:\" where", "When there is \"I,\" there is \"my\": where"], // p. 225
  ["sakhi 1:430", "there is He..", "there is He."], // p. 225
  ["sakhi 1:440", "they 'who are", "they who are"], // p. 226
  ["sakhi 1:439", "away.,", "away."], // p. 226
  ["sakhi 1:445", "with a snake. Jiva.", "with a snake."], // p. 227
  ["sayar-bijak-pad 1:5", "yet all say, That is our goal.", "yet all say, 'That is our goal.'"], // p. 228
  ["sayar-bijak-pad 1:6", "Some laid it down, He is Not-Being. One says", "Some laid it down, 'He is Not-Being.' One says"], // p. 228
];

/**
 * The Chauntisi's 34 letter heads as printed (pp. 151-156), each on a line of its own above its couplet: the OCR misreads
 * many ("Oha", "Jar", "'ra:-", "8a"), and the print marks the four retroflex letters with a dot below (11-14).
 */
const CHAUNTISI_HEADS = [
  "Ka:—", "Kha:—", "Ga:—", "Gha:—", "Na:—", "Cha:—", "Chha:—", "Ja:—", "Jha:", "Na:—", "Ṭa:—", "Ṭha:—", "Ḍa:—", "Ḍha:—", "Nana:—", "Ta:—", "Tha:",
  "Da:—", "Dha:—", "Na:—", "Pa:—", "Pha:—", "Ba:—", "Bha:—", "Ma:—", "Ya:—", "Ra:—", "La:—", "Wa:—", "Sha:—", "Kha:—", "Sa:—", "Ha:—", "Chha:—",
];

/** Numbers the print leaves out: Sakhis 279, 289 and 302 of the Hindi text repeat 212, 200 and 201 (the print's notes). */
const BIJAK_SKIPS: Record<string, number[]> = { "bijak-sakhi": [279, 289, 302] };
/** Where the count must jump to the print's figure (lines ABBYY lost before it, put back from BIJAK_READ): [book, hymn, first two words, number]. */
const BIJAK_RENUM: [string, number, string, number][] = [
  ["bijak-sakhi", 1, "I never", 339], // p. 216: Sakhis 337 and 338 are lost in ABBYY's reading of the page
];
const BIJAK_NOTNUM: [string, number, string][] = [
  ["bijak-shabda", 11, "They kill"], // p. 100: "They kill a soul" (the Windows reading's "1" is a speck)
];

type BVerse = { n: string; leaf: number; numX?: number; lines: { leaf: number; line: BLine; words: BWord[]; x: number }[] };
type BHymn = { s: number; n: number; verses: BVerse[]; log: string[] };

async function bijak() {
  await resetVersion("bijak", "ahmad-shah");
  const xml = gunzipSync(await cachedBytes("bijak-abbyy.gz", `https://archive.org/download/${BIJAK_IA}/${BIJAK_IA}_abbyy.gz`)).toString("utf8");
  const leaves = abbyyLeaves(xml);
  const win = winLeaves(await readFile(path.join(ROOT, "data", "raw", RAW, "bijak-winocr.txt"), "utf8"));
  const { items, notes } = bijakItems(leaves, win);
  const dbg = process.env.BIJAK_DEBUG;
  if (dbg) {
    await writeFile(path.join(dbg, "items.txt"), items.map((it) => (it.kind === "line" ? `${it.leaf}\t${it.x}\t${it.words.map((w) => w.w + (w.raisedTail ? `{${w.raisedTail}}` : "")).join(" ")}` : `${it.leaf}\t## ${it.kind} ${it.text}`)).join("\n"));
    await writeFile(path.join(dbg, "notes.txt"), notes.join("\n"));
  }
  // hymns and verses
  // the verse-number column of each page: where the Windows reading has clean figures ("12.") at the left of a line
  const numColOf = new Map<number, number>();
  for (let leaf = BIJAK_FIRST; leaf <= BIJAK_LAST; leaf++) {
    const xs = (win[leaf] ?? []).filter((w) => /^\d{1,3}\.$/.test(w.t) && w.y > 380).map((w) => w.x);
    const lefts = xs.filter((x) => x < median(xs) + 80);
    if (lefts.length >= 2) numColOf.set(leaf, median(lefts));
  }
  const hymns: BHymn[] = [];
  const used = new Set<unknown>();
  let sect = -1;
  let hymn: BHymn | undefined;
  let verse: BVerse | undefined;
  const log: string[] = [];
  for (const it of items) {
    if (it.kind === "sect") {
      if (BIJAK_SECTS[it.s] === BIJAK_SECTS[sect] && BIJAK_SECTS[sect].numbered !== "in-head") continue; // a running head read as a heading
      sect = it.s;
      hymn = { s: sect, n: hymns.filter((h) => h.s === sect).length + 1, verses: [], log: [] };
      hymns.push(hymn);
      verse = undefined;
      continue;
    }
    if (!hymn) continue;
    if (it.kind === "hymn") {
      const S = BIJAK_SECTS[sect];
      if (S.numbered === "arabic" || S.numbered === "roman") {
        const v = S.numbered === "roman" ? romanVal(it.text.replace(/ .*/, "")) : numVal(it.text.replace(/ .*/, ""));
        if (v !== hymn.n + (hymn.verses.length ? 1 : 0)) log.push(`${S.name}: hymn ${hymn.n + (hymn.verses.length ? 1 : 0)} numbered "${it.text}" (leaf ${it.leaf})`);
        if (hymn.verses.length) {
          hymn = { s: sect, n: hymn.n + 1, verses: [], log: [] };
          hymns.push(hymn);
        }
        verse = undefined;
      } else log.push(`stray hymn line ${it.leaf} ${it.text}`);
      continue;
    }
    // a verse number: at the start of the line in the ABBYY reading, or (where ABBYY lost it or read it as a mark) in the
    // Windows reading, as a word on the same line to the left of the text
    let num: string | undefined;
    // (the first real word: a figure, or a letter or two with a stop after it, at the head of the line is the number misread)
    const real = (t0: string) => {
      const t = t0.replace(/^['"(•*^]+/, "");
      return /^(?:O|I|A|a)[,!]?$/.test(t) || (/[A-Za-z]{2,}/.test(t) && !/\d/.test(t) && !/^[A-Za-z]{1,2}[.,;!{]$/.test(t));
    };
    const fi = it.words.findIndex((w) => real(w.w));
    const firstText = fi >= 0 ? it.words[fi] : undefined;
    const cy = (it.line.t + it.line.b) / 2;
    const col = numColOf.get(it.leaf);
    const atCol = (x: number) => col === undefined || Math.abs(x - col) < 70;
    const wn = (win[it.leaf] ?? []).filter((w) => Math.abs(w.y + w.h / 2 - cy) < 35 && firstText && w.x + w.w < firstText.l - 5 && w.x > it.line.l - 250 && atCol(w.x)).sort((a, b) => a.x - b.x)[0];
    const lead = it.words.slice(0, fi >= 0 ? fi : it.words.length);
    // (a garbled figure without a digit must stand before a capital: "it." alone on a line is a word)
    // ("1 have": the pronoun misread; a verse begins with a capital)
    const abNumAt = it.x < 140 && atCol(it.line.l) ? lead.findIndex((w, k) => /^\d{1,3}[.,]$/.test(w.w) || ((/\d/.test(w.w) || /[.,;!{]$/.test(w.w)) && /^['"(]?[A-Z0-9]/.test(it.words[k + 1]?.w ?? ""))) : -1;
    const abNum = abNumAt >= 0 ? lead[abNumAt].w : undefined;
    const wNum = wn && NUMTOK.test(wn.t) ? wn.t : undefined;
    const nextNo = verse ? Number(verse.n) + 1 : 1;
    const listed = BIJAK_NUMS.find(([b, c, n, w]) => b === BIJAK_SECTS[sect].id && c === hymn!.n && n === nextNo && firstText?.w === w);
    const two = fi >= 0 ? it.words.slice(fi, fi + 2).map((w) => w.w).join(" ") : "";
    const notNumAt = BIJAK_NOTNUM.find(([b, c, w]) => b === BIJAK_SECTS[sect].id && c === hymn!.n && two === w);
    const notNum = !!notNumAt;
    if (listed) used.add(listed);
    if (notNumAt) used.add(notNumAt);
    if (!notNum && (wNum || abNum || listed)) {
      num = listed ? "(image)" : (wNum ?? `${abNum}¤`);
      // the words that stand where the number stands (a word that begins right of it is text: "At", "In", "He,")
      let cut: number;
      if (listed) cut = (fi >= 0 ? fi : 0) + (listed[4] ? 1 : 0);
      else if (wNum) {
        cut = it.words.findIndex((w) => w.l >= wn!.x + wn!.w - 5);
        if (cut < 0) cut = it.words.length;
      } else cut = abNumAt + 1;
      it.words.splice(0, cut);
    } else if (lead.length) log.push(`leading marks kept: ${it.leaf} ${lead.map((w) => w.w).join(" ")} | ${wn?.t ?? ""} | ${it.words.map((w) => w.w).join(" ").slice(0, 50)}`);
    const S = BIJAK_SECTS[sect];
    const head = it.words.map((w) => w.w).join(" ");
    if (num !== undefined && verse && (S.numbered === "arabic" || S.numbered === "roman")) {
      // a hymn number lost by both readings: verse 1 read by both (or set in BIJAK_BREAKS from the page images)
      const both = numVal(wNum ?? "") === 1 && numVal(abNum ?? "") === 1;
      const listed = BIJAK_BREAKS.some(([b, start]) => b === S.id && head.startsWith(start));
      if (both || listed) {
        hymn = { s: sect, n: hymn.n + 1, verses: [], log: [] };
        hymns.push(hymn);
        log.push(`hymn ${S.hymn(hymn.n)} begins without its number (leaf ${it.leaf}${listed ? ", BIJAK_BREAKS" : ""})`);
        verse = undefined;
      } else if (numVal(wNum ?? "") === 1 || numVal(abNum ?? "") === 1) log.push(`? verse 1 by one reading: ${S.hymn(hymn.n)} after verse ${verse.n}, leaf ${it.leaf}: ${wNum} | ${abNum} | ${head.slice(0, 50)}`);
    }
    const renum = BIJAK_RENUM.find(([b, c, w, n]) => b === S.id && c === hymn!.n && two === w && n > Number(verse?.n ?? 0));
    if (renum) used.add(renum);
    if (num !== undefined) {
      let expect = (verse ? Number(verse.n) : 0) + 1;
      while (BIJAK_SKIPS[S.id]?.includes(expect)) expect++;
      if (renum) expect = renum[3];
      const val = numVal(num.replace("¤", ""));
      if (val !== expect) log.push(`${S.hymn(hymn.n)}: verse ${expect} read as "${num}" (leaf ${it.leaf})`);
      verse = { n: String(expect), leaf: it.leaf, numX: wNum ? wn!.x : it.line.l, lines: [] };
      // both readings with a clean figure other than the one counted: a number lost or misplaced before it
      const a1 = /^\d{1,3}\.$/.test(wNum ?? "") ? parseInt(wNum!, 10) : NaN;
      const a2 = /^\d{1,3}\.$/.test(abNum ?? "") ? parseInt(abNum!, 10) : NaN;
      if (a1 === a2 && a1 !== expect && !listed) log.push(`!! ${S.hymn(hymn.n)}: verse ${expect} read as ${a1} by both (leaf ${it.leaf})`);
      hymn.verses.push(verse);
    } else if (!verse) {
      // (lines before the first number: the Chauntisi's opening couplet, which the print leaves unnumbered; elsewhere
      // verse 1, its figure lost by both readings)
      if (S.id !== "bijak-chauntisi") log.push(`${S.hymn(hymn.n)}: verse 1 without its figure (leaf ${it.leaf})`);
      verse = { n: S.id === "bijak-chauntisi" ? "0" : "1", leaf: it.leaf, lines: [] };
      hymn.verses.push(verse);
    }
    verse.lines.push(it);
  }
  if (dbg) {
    await writeFile(path.join(dbg, "struct.txt"), hymns.map((h) => `## ${BIJAK_SECTS[h.s].hymn(h.n)}\n` + h.verses.map((v) => v.lines.map((l, i) => `${i ? "   " : v.n.padStart(3)} ${l.leaf} ${String(l.x).padStart(4)} ${l.words.map((w) => w.w).join(" ")}`).join("\n")).join("\n")).join("\n"));
    await writeFile(path.join(dbg, "log.txt"), log.join("\n"));
    await writeFile(path.join(dbg, "geo.tsv"), hymns.flatMap((h) => h.verses.flatMap((v) => v.lines.map((l, i) => [BIJAK_SECTS[h.s].id, h.n, v.n, i === 0 ? 1 : 0, l.leaf, l.line.t, l.line.b, l.words.find((w) => /[A-Za-z]/.test(w.w))?.l ?? l.line.l, l.words.map((w) => w.w).join(" ").slice(0, 40)].join("\t")))).join("\n"));
  }
  for (const x of [...BIJAK_NUMS, ...BIJAK_NOTNUM, ...BIJAK_RENUM]) if (!used.has(x)) throw new Error(`bijak: not used: ${x.join(" ")}`);
  for (const S of BIJAK_SECTS) {
    const n = hymns.filter((h) => BIJAK_SECTS[h.s] === S).length;
    if (n !== S.count) throw new Error(`bijak: ${n} ${S.name}, expected ${S.count}`);
  }
  // each verse → its words, with "\n" where the print begins the second half of a couplet on a new line
  const vocab0 = await englishVocab();
  // hyphened compounds of capitals the book prints whole on one line ("Sat-Guru", "Par-Brahma")
  const compounds = new Set<string>();
  for (const it of items) if (it.kind === "line") for (const w of it.words) if (/^[A-Z][a-z]+-[A-Z][a-z]+/.test(w.w)) compounds.add(keyOf(w.w.replace(/[^A-Za-z-]+$/, "")));
  const join = hyphenRule(items.flatMap((it) => (it.kind === "line" ? [it.words.map((w) => w.w).join(" ")] : [])).join("\n"), [], await englishVocab());
  const vs: { book: string; ch: number; v: string; leaf: number; toks: string[]; marks: boolean[]; oc: string[]; ct: boolean[]; pos: number[][]; halves: number }[] = [];
  // the page's measure (where a full line ends) and its verse-number column; a line after a full one is the next line of
  // the same half (a wrap) or the second half of the couplet: told apart by the indent where the page sets them apart
  const geo = new Map<number, { right: number; numCol: number; cut?: number }>();
  {
    const rs = new Map<number, number[]>();
    const ns = new Map<number, number[]>();
    for (const h of hymns)
      for (const v of h.verses) {
        for (const ln of v.lines) rs.set(ln.leaf, [...(rs.get(ln.leaf) ?? []), ln.line.r]);
        if (v.numX !== undefined) ns.set(v.leaf, [...(ns.get(v.leaf) ?? []), v.numX]);
      }
    for (const [leaf, r] of rs) {
      const top = [...r].sort((a, b) => b - a).slice(0, Math.max(3, Math.floor(r.length / 3)));
      geo.set(leaf, { right: median(top), numCol: median(ns.get(leaf) ?? [Math.min(...r)]) });
    }
    // indents of the lines after a full line, per page: two groups with a clear gap between them → a cut
    const rel = new Map<number, number[]>();
    for (const h of hymns)
      for (const v of h.verses)
        for (let k = 1; k < v.lines.length; k++) {
          const g = geo.get(v.lines[k].leaf)!;
          const pg = geo.get(v.lines[k - 1].leaf)!;
          if (v.lines[k - 1].line.r > pg.right - 110) rel.set(v.lines[k].leaf, [...(rel.get(v.lines[k].leaf) ?? []), v.lines[k].line.l - g.numCol]);
        }
    for (const [leaf, xs] of rel) {
      const u = [...xs].sort((a, b) => a - b);
      let best = 0;
      let at = -1;
      for (let i = 1; i < u.length; i++) if (u[i] - u[i - 1] > best && u[i - 1] > 60) (best = u[i] - u[i - 1]), (at = i);
      if (best >= 35) geo.get(leaf)!.cut = (u[at] + u[at - 1]) / 2;
    }
  }
  for (const h of hymns) {
    for (const v of h.verses) {
      // each line after the first: the second half of the couplet ("half"), or the next line of the same half ("wrap").
      // A line after a short line begins a half; a line after a full line that ends in mid-sentence is a wrap; after a
      // full line ending in a stop, it is either: the indent decides where the page sets halves and wraps apart, and
      // otherwise the couplet's two halves (a verse whose halves are already found has no more).
      const lw = v.lines.map((ln) => ln.words.filter((w) => w.w).map((w) => w.w));
      const kind: ("half" | "head" | "wrap" | "?")[] = v.lines.map((ln, k) => {
        if (k === 0) return "half";
        const prev = lw[k - 1].join(" ");
        const first = lw[k][0] ?? "";
        const pl = v.lines[k - 1];
        const pg = geo.get(pl.leaf)!;
        const g = geo.get(ln.leaf)!;
        if (k === 1 && /^[A-Z][a-z]{0,3}\s?:?[-—~'’]*$/.test(prev)) return "head"; // the Chauntisi's letter, on a line of its own
        if (/[A-Za-z][-‐¬]$/.test(prev)) return "wrap";
        if (pl.line.r < pg.right - 110) return "half";
        const punct = /[:;]['"]?$/.test(prev) || (/[.?!]['"]?$/.test(prev) && /^['"(]?[A-Z]/.test(first));
        if (!punct) return "wrap";
        return "?";
      });
      const sure = kind.filter((x) => x === "half").length;
      const open = kind.map((x, k) => (x === "?" ? k : -1)).filter((k) => k > 0);
      for (const k of open) {
        const ln = v.lines[k];
        const g = geo.get(ln.leaf)!;
        const byCut = g.cut !== undefined && v.lines[k - 1].leaf === ln.leaf ? (ln.line.l - g.numCol < g.cut ? "half" : "wrap") : undefined;
        // (the Basants are set as paragraphs: a line after a full one is never a new half there)
        kind[k] = sure >= 2 || BIJAK_SECTS[h.s].id === "bijak-basant" ? "wrap" : open.length === 1 ? "half" : (byCut ?? "wrap");
      }
      if (sure < 2 && open.length > 1) log.push(`halves unsure: ${BIJAK_SECTS[h.s].hymn(h.n)}:${v.n} (leaf ${v.leaf})`);
      const toks: string[] = [];
      const marks: boolean[] = [];
      // (per word: a raised mark set apart before it that may open a quotation, and a raised mark after it that may close one)
      const oc: string[] = [];
      const ct: boolean[] = [];
      const closer = (tail: string) => /["'”’*^]/.test(tail);
      const pos: number[][] = [];
      let quote = "";
      let halves = 1;
      for (const [k, ln] of v.lines.entries()) {
        // (a note figure standing apart from its word is put with the word before it)
        const ws: BWord[] = [];
        for (const w of ln.words) {
          if (w.w) ws.push({ ...w });
          else if (ws.length) ws[ws.length - 1].raisedTail += w.raisedTail;
          else if (marks.length) {
            marks[marks.length - 1] = true;
            ct[ct.length - 1] ||= closer(w.raisedTail);
          }
        }
        if (k > 0) {
          const prev = toks[toks.length - 1] ?? "";
          const first = ws[0]?.w ?? "";
          if (kind[k] === "half" || kind[k] === "head") {
            toks.push("\n");
            marks.push(false);
            oc.push("");
            ct.push(false);
            pos.push([ln.leaf, ln.line.t]);
            halves++;
          } else if (/[A-Za-z][-‐¬]$/.test(prev) && /^[a-z]/.test(first)) {
            // ("father-" + "in-law": the hyphen stays where the second part has one of its own)
            toks[toks.length - 1] = first.includes("-") ? `${prev.slice(0, -1)}-${first}` : join(prev.slice(0, -1), first);
            if (ws[0].raisedTail) marks[marks.length - 1] = true;
            ct[ct.length - 1] ||= closer(ws[0].raisedTail);
            ws.shift();
          } else if (/^[A-Z][a-z]*-$/.test(prev) && compounds.has(keyOf(prev + first.replace(/[^A-Za-z]+$/, "")))) {
            // ("Sat-" + "Guru": a compound broken at its own hyphen)
            toks[toks.length - 1] = prev + first;
            if (ws[0].raisedTail) marks[marks.length - 1] = true;
            ct[ct.length - 1] ||= closer(ws[0].raisedTail);
            ws.shift();
          }
        }
        for (const w of ws) {
          let t = w.w;
          if (/^["']/.test(t) && !quote && !/^'(?:tis|twas|twill|twixt)\b/i.test(t)) quote = t[0];
          if (quote && w.raisedTail && /["'”’]/.test(w.raisedTail) && !/^["']/.test(t)) {
            t += quote;
            quote = "";
          }
          if (!/[A-Za-z0-9]/.test(t) && toks.length && toks[toks.length - 1] !== "\n") {
            toks[toks.length - 1] += t;
            if (w.raisedTail) marks[marks.length - 1] = true;
            ct[ct.length - 1] ||= closer(w.raisedTail);
          } else {
            toks.push(t);
            marks.push(!!w.raisedTail);
            oc.push(w.openCand ?? "");
            ct.push(closer(w.raisedTail));
            pos.push([ln.leaf, ln.line.t]);
          }
        }
      }
      // a dash OCR read as a quotation mark, between two words ("wise'O", "Rama'in"): two words
      for (let k = toks.length - 1; k >= 0; k--) {
        const m = /^(.*[a-z][,;:]?)(?:['’"]{1,2}[—-]*|—+['’"]*)([A-Za-z][A-Za-z,.;:?!]*)$/.exec(toks[k]);
        if (!m || /^(?:s|t|d|m|n|ll|re|ve|em|tis|st|er)$/i.test(m[2].replace(/[^A-Za-z]/g, ""))) continue;
        if (!vocab0.has(keyOf(m[1])) || !vocab0.has(keyOf(m[2]))) continue;
        toks.splice(k, 1, `${m[1]}'`, m[2]);
        marks.splice(k, 1, marks[k], false);
        oc.splice(k, 1, oc[k], "");
        ct.splice(k, 1, false, ct[k]);
        pos.splice(k, 1, pos[k], pos[k]);
      }
      // "Sakhi:—" at the head of a verse (or of its closing couplet), however OCR read it: "Salchi:'Father", "Sakhi ':",
      // ".Sa/c/u*:", "Sakhii'ThroMgh"
      for (let k = 0; k < toks.length && BIJAK_SECTS[h.s].id !== "bijak-chauntisi"; k++) {
        if (k > 0 && toks[k - 1] !== "\n") continue;
        const m = /^\.?(S[A-Za-z/\\*«]{1,6})\s*([:;'’"*—~-][\s:;'’"*—~-]*|$)(?=[A-Z]|$)/.exec(toks[k]);
        if (!m || lev(keyOf(m[1]), "sakhi", 4) > 3) continue;
        if (!m[2] && !/^[:;'’"*—~-]/.test(toks[k + 1] ?? "")) continue;
        const rest = toks[k].slice(m[0].length);
        const tail = rest ? [rest] : [];
        // ("Sakhi" and ":" or "':" as tokens of their own)
        let drop = 0;
        if (!rest) while (k + 1 + drop < toks.length && /^[^A-Za-z]+$/.test(toks[k + 1 + drop])) drop++;
        toks.splice(k, 1 + drop, "Sakhi:—", ...tail);
        marks.splice(k, 1 + drop, false, ...tail.map(() => false));
        oc.splice(k, 1 + drop, "", ...tail.map(() => ""));
        ct.splice(k, 1 + drop, false, ...tail.map(() => false));
        pos.splice(k, 1 + drop, pos[k], ...tail.map(() => pos[k]));
        if (toks[k + 1]) toks[k + 1] = toks[k + 1].replace(/^[':;—~-]+(?=[A-Z])/, "");
      }
      if (marks.length !== toks.length || pos.length !== toks.length || oc.length !== toks.length || ct.length !== toks.length) throw new Error("bijak: marks out of step");
      vs.push({ book: BIJAK_SECTS[h.s].id, ch: h.n, v: v.n, leaf: v.leaf, toks, marks, oc, ct, pos, halves });
    }
  }
  if (dbg) await writeFile(path.join(dbg, "base.tsv"), vs.map((x) => `${x.book} ${x.ch}:${x.v}\t${x.toks.join(" ").replace(/ \n /g, "\\n")}`).join("\n"));

  // ── the vote: each word of the ABBYY reading against the Namdhari eLibrary's OCR of the same scan and the Windows
  // reading of archive.org's page images ──
  const vocab = await englishVocab();
  /** A witness's words: note figures and quotation marks out (they are not voted on), verse numbers dropped. */
  const opens: boolean[][] = [];
  const witnessWords = (text: string) => {
    const op: boolean[] = [];
    opens.push(op);
    const t = text
      .replace(/\r/g, "")
      .replace(/^.*(?:Satguru Jagjit|NamdhariElibrary).*$/gm, "")
      .replace(/([A-Za-z])[-‐¬]\s*\n\s*([a-z])/g, (_, a: string, b: string) => `${a}\u0001${b}`);
    const out: string[] = [];
    let pend = false;
    for (const w0 of t.replace(/([:;][—-]{1,2}|—|--)(?=[A-Z])/g, "$1 ").replace(/(?<=[a-z])['’-]*(?:—|--)[-—]*(?=[A-Za-z])/g, "— ").split(/\s+/)) {
      const w = w0
        .replace(/[’'][!?](?=[.,;:]?$)/, "") // a note figure read as "’!" or "’?"
        .replace(/[*®°•^■»«|“”"]/g, "")
        .replace(/(?<=[A-Za-z.,;:?!’'])\d+/g, "")
        .replace(/[’']+(?=[.,;:?!]*$)/, "")
        .replace(/’/g, "'");
      if (/^[“"‘'`]+$/.test(w0)) pend = true;
      if (!w) continue;
      if (keyOf(w) === "") {
        if (/\d/.test(w0)) {
          // a note figure set apart, with the stop after it ("folk 1 1,"); a verse number ("12.") says nothing
          if (/^\d+[,;:]$/.test(w0) && out.length) out[out.length - 1] += w0.slice(-1);
          continue;
        }
        if (out.length) out[out.length - 1] += w; // a stop set apart
        continue;
      }
      out.push(w);
      op.push(pend || (/^[‘“"']/.test(w0) && /[A-Za-z]/.test(w0.slice(1, 3))));
      pend = false;
    }
    // a word broken at a line's end: closed up as the base closes it
    return out.map((w) => (w.includes("\u0001") ? w.split("\u0001").reduce((a, b) => join(a, b)) : w));
  };
  const namTxt = await readFile(path.join(ROOT, "data", "raw", RAW, "bijak-ocr-the-bijak-of-kabir.txt"), "utf8");
  const W1 = witnessWords(namTxt.slice(namTxt.indexOf("AD-MANGAL."), namTxt.indexOf("PROPER NAMES MENTIONED")));
  const winTxt = (await readFile(path.join(ROOT, "data", "raw", RAW, "bijak-winocr.txt"), "utf8")).replace(/\r/g, "");
  const W2 = witnessWords(
    winTxt
      .split(/^### pdf page \d+$/m)
      .slice(1)
      .filter((_, i) => i + BIJAK_FIRST !== 62)
      .map((pg) => pg.split("\n").map((r) => r.split("\t")[1] ?? "").join("\n"))
      .join("\n"),
  );
  const flat: { vi: number; ti: number }[] = [];
  vs.forEach((x, vi) => x.toks.forEach((t, ti) => t !== "\n" && flat.push({ vi, ti })));
  const bw = flat.map((f) => vs[f.vi].toks[f.ti]);
  const bm = flat.map((f) => vs[f.vi].marks[f.ti]);
  const fixed = (w: string) => w === "Sakhi:—";
  const maps = [W1, W2].map((W) => alignTokens(bw.map(keyOf), W.map(keyOf)));
  // the word without its stops, quotation marks and note figures; and its stops
  const core = (w: string) => w.replace(/^[^A-Za-z]+/, "").replace(/[^A-Za-z]+$/, "");
  const stops = (w: string) => w.replace(/^.*[A-Za-z]/, "").replace(/[^.,;:?!—-]/g, "").replace(/-+/g, "—");
  const freq = (w: string) => vocab.get(keyOf(w)) ?? 0;
  const agreed = new Map<string, number>();
  for (const [i, w] of bw.entries()) if (maps.every((m, k) => m[i] >= 0 && core([W1, W2][k][m[i]]) === core(w))) agreed.set(core(w), (agreed.get(core(w)) ?? 0) + 1);
  const known = (w: string) => freq(w) > 0 || (agreed.get(w) ?? 0) >= 2;
  const doubts: string[] = [];
  const changes: string[] = [];
  const where = (i: number) => `${vs[flat[i].vi].book} ${vs[flat[i].vi].ch}:${vs[flat[i].vi].v}\t@${vs[flat[i].vi].pos[flat[i].ti].join(":")}`;
  const ctx = (i: number) => bw.slice(Math.max(0, i - 4), i + 5).map((x, k) => (k === Math.min(4, i) ? `[${x}]` : x)).join(" ");
  const out: string[] = [...bw];
  const markTail: string[] = [];
  const mended = new Set<number>();
  // a word broken at a line's end whose hyphen OCR lost ("re mains", "splen dours", "cod sider"): joined where the other
  // readings have it whole
  for (let i = 0; i + 1 < bw.length; i++) {
    if (flat[i].vi !== flat[i + 1].vi || fixed(bw[i]) || /[.,;:?!]$/.test(bw[i])) continue;
    const [p, q] = [core(bw[i]), core(bw[i + 1])];
    if (!/^[A-Za-z]+$/.test(p) || !/^[a-z]+$/.test(q)) continue;
    // (two common words stay two: "with a", "He is", where the other readings ran them together)
    if (freq(p) >= 200 && freq(q) >= 200) continue;
    const joined = (p + q).toLowerCase();
    const hits = maps.map((m, k) => {
      const r = [m[i], m[i + 1]].filter((x) => x >= 0).map((x) => [W1, W2][k][x]);
      return r.find((x) => {
        const c = core(x).toLowerCase();
        return c === joined || (joined.length > 6 && Math.abs(c.length - joined.length) <= 1 && !known(q) && lev(c, joined, 2) <= 2);
      });
    });
    if (!hits[0] || !hits[1] || core(hits[0]) !== core(hits[1]) || freq(core(hits[0])) < 3) continue;
    if (maps.every((m, k) => m[i] >= 0 && m[i + 1] >= 0 && core([W1, W2][k][m[i]]) === core(bw[i]))) continue; // two words in all
    out[i] = bw[i].replace(core(bw[i]), "") + bw[i + 1].replace(core(bw[i + 1]), core(hits[0]));
    out[i + 1] = "";
    mended.add(i);
    mended.add(i + 1);
    changes.push(`join\t${where(i)}\t${bw[i]} ${bw[i + 1]} → ${out[i]}\t(${hits.join(" | ")})`);
    i++;
  }
  // runs of base words no other reading pairs with (words run together, a line read as noise): where both other
  // readings have the same words between the same neighbours, theirs are taken
  for (let i = 0; i < bw.length; i++) {
    if (maps.some((m) => m[i] >= 0) || fixed(bw[i]) || mended.has(i)) continue;
    let j = i;
    while (j + 1 < bw.length && maps.every((m) => m[j + 1] < 0) && !fixed(bw[j + 1]) && !mended.has(j + 1)) j++;
    const a = i - 1;
    const z = j + 1;
    if (a < 0 || z >= bw.length || flat[a].vi !== flat[z].vi) {
      i = j;
      continue;
    }
    const runs = maps.map((m, k) => (m[a] >= 0 && m[z] > m[a] && m[z] - m[a] <= 30 ? [W1, W2][k].slice(m[a] + 1, m[z]) : undefined));
    const key = (r?: string[]) => (r ? r.map(core).join(" ") : "?");
    const base = bw.slice(i, j + 1);
    if (runs[0] && runs[1] && key(runs[0]) === key(runs[1]) && runs[0].length === 0) {
      // nothing there in either: a speck or a mark read as a letter goes; a word stays
      if (base.every((w) => core(w).length < 2 || !/[a-z]{2}/i.test(core(w))) && !base.some((w) => /^(?:a|I|O|A)$/.test(core(w)))) {
        for (let k = i; k <= j; k++) (out[k] = ""), mended.add(k);
        changes.push(`drop\t${where(i)}\t${base.join(" ")}\t`);
      } else doubts.push(`extra\t${where(i)}\t${base.join(" ")}\t${ctx(i)}`);
    } else if (runs[0] && runs[1] && key(runs[0]) === key(runs[1]) && runs[0].every((w) => known(core(w)) || !core(w))) {
      out[i] = runs[0].join(" ").replace(/[‘’]/g, "'");
      for (let k = i + 1; k <= j; k++) out[k] = "";
      for (let k = i; k <= j; k++) mended.add(k);
      changes.push(`mend\t${where(i)}\t${bw.slice(i, j + 1).join(" ")} → ${runs[0].join(" ")}\t(${runs[1].join(" ")})`);
    } else {
      // one other reading has the place as English words, where the base has none
      const ok = runs.filter((r): r is string[] => !!r && r.length > 0 && r.every((w) => freq(core(w)) >= 20 && (core(w).length > 1 || /^[IaAO]$/.test(core(w)))));
      if (ok.length === 1 && base.every((w) => !known(core(w))) && !runs.some((r) => r && r.length && !ok.includes(r) && r.some((w) => known(core(w))))) {
        out[i] = ok[0].join(" ").replace(/[‘’]/g, "'");
        for (let k = i + 1; k <= j; k++) out[k] = "";
        for (let k = i; k <= j; k++) mended.add(k);
        changes.push(`mend1\t${where(i)}\t${base.join(" ")} → ${out[i]}\t(${runs.map((r) => (r ? r.join(" ") : "-")).join(" | ")})`);
      } else doubts.push(`gap\t${where(i)}\t${bw.slice(i, j + 1).join(" ")} | ${runs.map((r) => (r ? r.join(" ") : "-")).join(" | ")}\t${ctx(i)}`);
    }
    i = j;
  }
  // the pronoun I read as a figure or a T, standing alone before a word
  for (let i = 0; i < bw.length; i++)
    if (/^[1Tl]$/.test(out[i]) && /^[a-z]/.test(out[i + 1] ?? "") && flat[i + 1]?.vi === flat[i].vi) {
      changes.push(`I\t${where(i)}\t${out[i]} → I\t`);
      out[i] = "I";
      mended.add(i);
    }
  // marks OCR made of specks and note figures inside a word ("Shabd/", "villages^", "it^")
  const tidyTok = (w: string) => w.replace(/[\\/^*#«»•■°<>|{}~_%&]|\](?=[:;,.]?$)/g, "").replace(/^[^A-Za-z'"(]+(?=[A-Za-z])/, "");
  for (let i = 0; i < bw.length; i++) {
    if (fixed(bw[i])) continue;
    if (dbg && /[A-Za-z][\\/^*#«»•■°<>|{}~_]+$/.test(out[i])) markTail.push(`${where(i)}\t${out[i]}\t${maps.map((m, k) => (m[i] >= 0 ? [W1, W2][k][m[i]] : "")).join(" | ")}`);
    out[i] = tidyTok(out[i]);
  }
  for (let i = 0; i < bw.length; i++) {
    const b = out[i];
    if (fixed(b) || mended.has(i) || !b) continue;
    const rs = maps.map((m, k) => (m[i] >= 0 ? [W1, W2][k][m[i]] : undefined));
    const cb = core(b);
    // (a note figure the other readings took for a letter: "Srutil", "beginnings")
    const cs = rs.map((r, k) => {
      if (r === undefined) return undefined;
      const c = core(r);
      if (bm[i] && c.length === cb.length + 1 && c.startsWith(cb) && /[sliItS1]$/.test(c)) return cb;
      // (the Windows reading runs a note figure into its word as a letter: "Srutil", "beginnings")
      if (k === 1 && bm[i] && /[sliItS1]$/.test(c) && known(c.slice(0, -1)) && rs[0] !== undefined && core(rs[0]) !== c) return c.slice(0, -1);
      return c;
    });
    let word = cb;
    let why = "";
    // (the others running two words together: "witha", "asa")
    const runTogether = (c?: string) => !!c && (c === cb + core(bw[i + 1] ?? "") || c === core(bw[i - 1] ?? "") + cb);
    // (a capital the others put on a word the base has in small letters is their misplacing, as the house rule has it)
    const capOnly = (c?: string) => !!c && c.toLowerCase() === cb.toLowerCase() && /^[a-z]/.test(cb) && /^[A-Z]/.test(c);
    if (cs[0] !== undefined && cs[0] === cs[1] && cs[0] !== cb && !runTogether(cs[0]) && !capOnly(cs[0])) {
      if ((known(cs[0]) && (freq(cs[0]) >= 3 || !known(cb))) || !known(cb)) (word = cs[0]), (why = "both");
      else doubts.push(`word\t${where(i)}\t${b} | ${rs.join(" | ")}\t${ctx(i)}`);
    } else if (cs.some((c) => c === cb)) {
      // the base and one other reading agree
    } else if (!known(cb) && cb) {
      const good = cs.filter((c): c is string => !!c && known(c) && lev(c.toLowerCase(), cb.toLowerCase(), 3) <= 3);
      if (good.length === 1 || (good.length === 2 && good[0] === good[1])) (word = good[0]), (why = "one");
      else doubts.push(`${good.length ? "word" : "unknown"}\t${where(i)}\t${b} | ${rs.join(" | ")}\t${ctx(i)}`);
    } else if (cs.some((c) => c !== undefined && c !== cb)) {
      // a rare word, against a common one a letter or two away ("ol" for "of")
      const w = cs.find((c) => c && freq(c) > 100 * Math.max(1, freq(cb)) && freq(cb) < 50 && lev(c, cb, 2) <= (cb.length > 3 ? 2 : 1));
      if (w) (word = w), (why = "rare");
      else if (cs.every((c) => c !== undefined && c.toLowerCase() !== cb.toLowerCase()) && cs[0] !== cs[1]) doubts.push(`split\t${where(i)}\t${b} | ${rs.join(" | ")}\t${ctx(i)}`);
    }
    if (word !== cb) {
      out[i] = b.replace(cb, word);
      changes.push(`${why}\t${where(i)}\t${b} → ${out[i]}\t(${rs.join(" | ")})`);
    }
    // stops: both other readings agree on others
    // (where all three have the same word: the stop after it, as the other two read it, is taken; ";" for ":" is ABBYY's
    // commonest slip in this face)
    const ps = rs.map((r) => (r === undefined ? undefined : stops(r)));
    if (ps[0] !== undefined && ps[0] === ps[1] && ps[0] !== stops(out[i])) {
      // (a stop is not taken away at the end of a line of the couplet, where the others lose it more often than the base adds one)
      const lastOfHalf = i + 1 >= flat.length || flat[i + 1].vi !== flat[i].vi || vs[flat[i].vi].toks[flat[i].ti + 1] === "\n";
      if (cs.every((c) => c === core(out[i])) && /^(?:[.,;:?!]|[:;]?—)?$/.test(ps[0]) && /^[.,;:?!]?$/.test(stops(out[i])) && !(ps[0] === "" && lastOfHalf)) {
        const before = out[i];
        out[i] = out[i].replace(/['"]?[.,;:?!]?(['"]?)$/, (m, q: string) => ps[0]! + (ps[0]!.endsWith("—") ? "" : q));
        if (out[i] !== before) changes.push(`stop\t${where(i)}\t${before} → ${out[i]}\t(${rs.join(" | ")})`);
      } else doubts.push(`stops\t${where(i)}\t${b} | ${rs.join(" | ")}\t${ctx(i)}`);
    } else if (bm[i] && stops(out[i]) === "" && ps.some((p) => p !== undefined && /^[.,;:?!]$/.test(p))) {
      // a stop beside a note figure, which one other reading has and the base lost
      doubts.push(`markstop\t${where(i)}\t${b} | ${rs.join(" | ")}\t${ctx(i)}`);
    } else if (/[;:]$/.test(out[i]) && ps.some((p) => p !== undefined && /[;:]$/.test(p) && p.slice(-1) !== out[i].slice(-1))) {
      // a colon against a semicolon, by one other reading only
      doubts.push(`colon\t${where(i)}\t${b} | ${rs.join(" | ")}\t${ctx(i)}`);
    }
  }
  // words both other readings have between two of the base's, which the base lacks (a word ABBYY lost)
  for (let i = 0; i + 1 < bw.length; i++) {
    if (flat[i].vi !== flat[i + 1].vi || !out[i]) continue;
    const runs = maps.map((m, k) => (m[i] >= 0 && m[i + 1] > m[i] + 1 && m[i + 1] - m[i] <= 4 ? [W1, W2][k].slice(m[i] + 1, m[i + 1]) : m[i] >= 0 && m[i + 1] === m[i] + 1 ? [] : undefined));
    if (!runs[0] || !runs[1] || !runs[0].length) continue;
    const key = (r: string[]) => r.map(core).join(" ");
    if (key(runs[0]) !== key(runs[1]) || !runs[0].every((w) => known(core(w)))) continue;
    // (not the next base word read twice, nor a figure)
    if (runs[0].some((w) => core(w) === core(out[i + 1] ?? "") || core(w) === core(out[i]))) continue;
    const add = runs[0].map((w) => w.replace(/[‘’]/g, "'")).join(" ");
    changes.push(`add\t${where(i)}\t${out[i]} [+${add}] ${out[i + 1]}\t(${runs.map((r) => r!.join(" ")).join(" | ")})`);
    out[i] = `${out[i]} ${add}`;
  }
  // double quotation marks the base set apart from their word: opened where the base has a raised mark standing before
  // the word and both other readings open a quotation there too; closed at the next raised mark after it in the verse
  const boc = flat.map((f) => vs[f.vi].oc[f.ti]);
  const bct = flat.map((f) => vs[f.vi].ct[f.ti]);
  // (both other readings must open it: they too read a note figure as "'" now and then; single marks, which a note
  // figure is most often read as, are left to the page images)
  const wOpen = (i: number) => maps[0][i] >= 0 && opens[0][maps[0][i]] && maps[1][i] >= 0 && opens[1][maps[1][i]];
  for (let i = 0; i < bw.length; i++) {
    const q = boc[i];
    if (q !== '"' || !out[i] || /^['"]/.test(out[i]) || /^(?:tis|twas|twill|twixt)$/i.test(core(out[i])) || !wOpen(i)) continue;
    // (not inside a quotation already open: there the mark closes it)
    let inside = 0;
    for (let k = i - 1; k >= 0 && flat[k].vi === flat[i].vi; k--) {
      const t = out[k] ?? "";
      inside += q === '"' ? (t.match(/"/g) ?? []).length : (/^'(?!(?:tis|twas|twill|twixt)\b)/i.test(t) ? 1 : 0) + (/[^s]'[.,;:?!]*$/.test(t) ? 1 : 0);
    }
    if (inside % 2) continue;
    out[i] = q + out[i];
    changes.push(`quote\t${where(i)}\topened: ${out[i]}`);
    for (let j = i; j < bw.length && flat[j].vi === flat[i].vi; j++) {
      if (j > i && boc[j] && wOpen(j)) break;
      if (!bct[j] || !out[j]) continue;
      if (!out[j].slice(1).includes(q)) out[j] += q;
      changes.push(`quote\t${where(j)}\tclosed: ${out[j]}`);
      break;
    }
  }
  if (dbg) await writeFile(path.join(dbg, "changes.txt"), changes.join("\n"));
  if (dbg) await writeFile(path.join(dbg, "marktail.txt"), markTail.join("\n"));
  // places where a reading opens a quotation (for the page images)
  if (dbg) {
    const q: string[] = [];
    for (let i = 0; i < bw.length; i++) {
      const o = [/^['"]/.test(bw[i]), maps[0][i] >= 0 && opens[0][maps[0][i]], maps[1][i] >= 0 && opens[1][maps[1][i]]];
      if (o.some(Boolean)) q.push(`${o.map((x) => (x ? 1 : 0)).join("")}\t${where(i)}\t${ctx(i)}`);
    }
    await writeFile(path.join(dbg, "quotes.txt"), q.join("\n"));
  }
  // the verses again
  const text = vs.map(() => [] as string[]);
  flat.forEach((f, i) => out[i] && text[f.vi].push(out[i]));
  const verses = vs.map((x, vi) => {
    const parts: string[][] = [[]];
    let i = 0;
    for (const t of x.toks) if (t === "\n") parts.push([]);
    // (rebuild the halves from the word positions)
    const halfOf: number[] = [];
    let h = 0;
    for (const t of x.toks) (t === "\n" ? h++ : halfOf.push(h));
    const ws = flat.map((f, k) => ({ f, k })).filter((o) => o.f.vi === vi);
    const hs: string[][] = Array.from({ length: h + 1 }, () => []);
    ws.forEach((o, n) => out[o.k] && hs[halfOf[n]].push(out[o.k]));
    void i;
    void parts;
    return hs
      .map((p) => p.join(" "))
      .filter(Boolean)
      .join("\n")
      .replace(/Sakhi:— /g, "Sakhi:—")
      .replace(/(\w)— (?=\w)/g, "$1—")
      .replace(/ +([,;:.?!])/g, "$1")
      .replace(/ {2,}/g, " ")
      .trim();
  });
  if (dbg) await writeFile(path.join(dbg, "voted.tsv"), vs.map((x, vi) => `${x.book} ${x.ch}:${x.v}\t${verses[vi].replace(/\n/g, "\\n")}`).join("\n"));

  // the readings from the page images
  const byRef = new Map<string, { book: string; ch: number; v: string; t: string }>();
  const order: string[] = [];
  vs.forEach((x, vi) => {
    const ref = `${x.book.replace(/^bijak-/, "")} ${x.ch}:${x.v}`;
    if (byRef.has(ref)) throw new Error(`bijak: two verses ${ref}`);
    byRef.set(ref, { book: x.book, ch: x.ch, v: x.v, t: verses[vi] });
    order.push(ref);
  });
  // the Chauntisi's letter heads
  for (let n = 1; n <= 34; n++) {
    const x = byRef.get(`chauntisi 1:${n}`);
    if (!x || !/^[^\n]{1,9}\n/.test(x.t)) throw new Error(`bijak: chauntisi ${n} has no letter head: ${x?.t.slice(0, 40)}`);
    x.t = CHAUNTISI_HEADS[n - 1] + x.t.slice(x.t.indexOf("\n"));
  }
  let nRead = 0;
  for (const [ref, old, neu] of BIJAK_READ) {
    const nl = neu.replace(/\\n/g, "\n");
    if (old === "+") {
      if (byRef.has(ref)) throw new Error(`bijak: ${ref} is there already`);
      const m = /^([a-z-]+) (\d+):(\d+)$/.exec(ref)!;
      byRef.set(ref, { book: `bijak-${m[1]}`, ch: +m[2], v: m[3], t: nl });
      // (after the verse before it)
      const prev = `${m[1]} ${m[2]}:${+m[3] - 1}`;
      order.splice(order.indexOf(prev) + 1, 0, ref);
    } else {
      const x = byRef.get(ref);
      if (!x) throw new Error(`bijak: no verse ${ref}`);
      if (old === "=") x.t = nl;
      else if (old === "-") {
        byRef.delete(ref);
        order.splice(order.indexOf(ref), 1);
      } else {
        const at = x.t.indexOf(old.replace(/\\n/g, "\n"));
        if (at < 0 || x.t.indexOf(old.replace(/\\n/g, "\n"), at + 1) >= 0) throw new Error(`bijak ${ref}: "${old}" ${at < 0 ? "not found" : "found twice"} in: ${x.t}`);
        x.t = x.t.slice(0, at) + nl + x.t.slice(at + old.replace(/\\n/g, "\n").length);
      }
    }
    nRead++;
  }
  console.log(`bijak: ${nRead} readings from the page images`);
  // every double quotation closed in its verse (Chauntisi 31's "True," True: is the print's own)
  const oddQuotes = order.filter((ref) => ref !== "chauntisi 1:31" && (byRef.get(ref)!.t.match(/"/g) ?? []).length % 2);
  if (oddQuotes.length) throw new Error(`bijak: unbalanced double quotation marks in ${oddQuotes.join(", ")}`);
  // books
  for (const S of BIJAK_SECTS) {
    const chs = new Map<number, Verse[]>();
    for (const ref of order) {
      const x = byRef.get(ref)!;
      if (x.book !== S.id) continue;
      const t = x.t
        .replace(/ +([,;:.?!])/g, "$1")
        .replace(/ {2,}/g, " ")
        .replace(/ ?\n ?/g, "\n")
        .trim();
      if (!chs.has(x.ch)) chs.set(x.ch, []);
      chs.get(x.ch)!.push({ v: x.v, t });
    }
    if (S.id === "bijak-sakhi" && chs.get(1)?.length !== 442) throw new Error(`bijak: ${chs.get(1)?.length} sakhis, expected 442 (the preface's count)`);
    const chapters: Chapter[] = [...chs.entries()].sort((a, b) => a[0] - b[0]).map(([n, verses]) => ({ title: S.hymn(n), verses }));
    await writeBook("bijak", "ahmad-shah", S.id, chapters, S.count);
  }
  if (dbg) {
    await writeFile(path.join(dbg, "doubts.txt"), doubts.join("\n"));
    await writeFile(path.join(dbg, "changes.txt"), changes.join("\n"));
  }
  console.log(`bijak: ${bw.length} words; ${changes.length} settled by the vote; ${doubts.length} doubts`);
}

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = { yezidi, kogoshui, tarjuman, bijak };

async function main() {
  const want = process.argv.slice(2);
  for (const w of want) if (!ALL[w]) throw new Error(`unknown job ${w}`);
  for (const [name, fn] of Object.entries(ALL)) if (!want.length || want.includes(name)) await fn();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
