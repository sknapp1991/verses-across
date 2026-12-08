/**
 * Diodorus Siculus, The Library of History, Books I–V, translated by C. H. Oldfather (Loeb Classical Library,
 * Cambridge, Mass.: Harvard University Press / London: Heinemann; vol. I 1933 = Books I–II.34, vol. II 1935 =
 * II.35–IV.58, vol. III 1939 = IV.59–V). Public domain in the US: the copyright was not renewed (Bill Thayer's
 * copyright note on the LacusCurtius home page, which names the renewal years for vols. I–III). For Library Across
 * (Non-fiction › Science), as a reference the Astro Claude cites; Skylar's OK for this source in chat, Dec 8 2026.
 *
 * Text: Bill Thayer's proofread transcription on LacusCurtius (penelope.uchicago.edu/Thayer/E/Roman/Texts/
 * Diodorus_Siculus/home.html), 19 pages (1A … 5D), fetched once into data/raw/diodorus-oldfather/lacuscurtius/
 * (git-ignored; home.html is the home page with its table of contents). Only Oldfather's text and notes are taken.
 * Left out, as Thayer's own work: his notes ("Thayer's Note", lettered marks, his notes section), his "º" comment
 * marks, metric conversions and added links, his links to the Greek, the Loeb page numbers. Where Thayer corrected a
 * slip of the printed Loeb (his "º"/slip/emend marks), his corrected reading is kept and listed in CORRECTED below.
 * Each book's ancient table of contents (printed before chapter 1) is left out too, with the notes that belong only
 * to it. Greek is kept as printed. Small normalizations: Thayer's non-breaking hyphens become "-", his "p17"/"n4"
 * in the notes become the Loeb's "p. 17"/"n. 4", edition numbers in superscript become "²" etc., a fraction "5⁄19".
 *
 * Chapter = one of Diodorus's chapters, numbered straight through Books I–V ("Book I, 1" … "Book V, 84"); verse =
 * Oldfather's section number, labelled "1.1.1" (a chapter's first section, where the Loeb prints no "1", is 1).
 * Poems keep their line breaks. Oldfather's footnotes follow each chapter's text after a verse "Notes", one verse
 * each, as "Note. 1.21.2. <text>" (the section the note is marked in; the marks are taken out of the text).
 *
 * Checks: chapters per book as in the home page's table of contents, page by page; sections 1, 2, 3 … with no gap
 * or repeat; every note mark has its note; no tags, entities, double spaces, page numbers or site text left.
 *
 *   npx tsx scripts/import-diodorus-oldfather.ts
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { decodeEntities, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

export const WORK = "diodorus";
export const BOOK = "diodorus";
export const VERSION = "oldfather-diod";
const RAW = path.join(ROOT, "data", "raw", "diodorus-oldfather", "lacuscurtius");
const ROMAN = ["I", "II", "III", "IV", "V"];

/** A tag, quote-aware: Thayer's onMouseOver attributes hold "<BR>" and "</SPAN>" inside quotes. */
const TAG = /<(?:[^>"]|"[^"]*")*>/g;

/**
 * Thayer's marks where his page departs from the printed Loeb on purpose (a "º" correction mark, a "slip", or an
 * "emend" span: his corrected reading is shown, the Loeb's in the popup), in the text and in Oldfather's notes. His
 * reading is kept in each case. The list must match exactly, so a changed page stops the import.
 */
const CORRECTED = [
  // the text
  `1A: emend "of" + mark: The Loeb edition omits of`,
  `1C: emend "s"`,
  `3C: mark: These`,
  `4B: slip "fruitful land": fruitfull and`,
  `4D: slip "sacrificed": sacrified`,
  `5B: mark: The printed edition has Britains`,
  `5B: slip "practice": practise`,
  `5B: slip "unbelievably": unbelievedly`,
  `5D: emend ","`,
  `5D: mark: Methyma`,
  // Oldfather's notes
  `1B: emend ")"`,
  `1D: emend "."`,
  `1D: emend "."`,
  `2A: mark: sic Loeb!`,
  `2B: mark: The printed edition has 16.21`,
  `2B: mark: The printed edition has 16.42`,
  `3A: mark: say`,
  `3B: emend """`,
  `4A: mark: 2.62.5`,
  `4A: emend ","`,
  `4B: mark: 5.45`,
  `5A: emend "."`,
];

/**
 * Oldfather's own numbering quirks: sections that skip or repeat in the Loeb (checked on Thayer's page, which
 * follows the printed numbers). "book.chapter": the section labels as printed, in order. None found: the one gap on
 * Thayer's page (IV.79, 3 then 5) is a lost anchor, put back below. Compared with the Perseus Greek, 393 of the 401
 * chapters have the same sections; eight differ without a gap (II.47, II.60, III.25, III.38, V.23, V.35, V.53 have
 * one section fewer, IV.45 has 8 to the Greek's 5). V.53 plainly divides differently; for the others a missing last
 * number on Thayer's page can't be ruled out without the printed Loeb. Thayer's numbers are kept.
 */
const SECTION_QUIRKS: Record<string, string[]> = {};

/**
 * Section numbers missing on Thayer's page, put back where the Greek text the Loeb follows (Vogel's, in the Perseus
 * TEI tlg0060.tlg001.perseus-grc5) starts the section: "book.chapter.section" → the words that begin it.
 */
const MISSING_SECTIONS: Record<string, string> = {
  "4.79.4": "but in more recent times, after the city of the Acragantini had been founded", // Greek: κατὰ δὲ τοὺς νεωτέρους καιροὺς
};
const restored = new Set<string>();

/** Thayer's section anchors with a typo in their NAME (the visible number is right): "page NAME" → chapter.section. */
const ANCHOR_TYPOS: Record<string, string> = { "3A 11=2.4": "12.4", "3A 2.5": "12.5", "4B 3434.3": "34.3", "5C 4242.3": "42.3" };
const typos = new Set<string>();

type Sec = { label: string; text: string; notes: string[] };
type Chap = { book: number; ch: number; secs: Sec[] };

/** HTML → text: block tags become spaces, inline tags go without one ("Book 12.36</A>." → "Book 12.36."). */
const plain = (h: string) =>
  decodeEntities(
    h
      .replace(/&frasl;/g, "⁄")
      .replace(/<SPAN CLASS="superscript">(\d+)<\/SPAN>/gi, (_, d: string) => [...d].map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)]).join("")) // edition numbers
      .replace(/<\/?(P|BR|DIV|TD|TR|TABLE|TH|HR|H\d|UL|OL|LI|BLOCKQUOTE)\b(?:[^>"]|"[^"]*")*>/gi, " ")
      .replace(TAG, ""),
  )
    .replace(/&shy;|­/g, "")
    .replace(/⁠/g, "")
    .replace(/‑/g, "-"); // Thayer's non-breaking hyphens ("1.21‑2", "pp320‑1")

/** A popup's text ("The Loeb edition<BR>omits '+SearchF+'of'+CloseF+'"), for the list of corrections. */
const popup = (s: string) =>
  plain(s.replace(/<BR>/gi, " "))
    .replace(/^return Ebox\(|(,WIDTH,\d+)?\)$/g, "")
    .replace(/'\+\w+\+'|^\w+\+'|'$|^'/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Whole page: comments, Thayer's own notes section and the site footer out; then his marks inside Oldfather's text and
 * notes (corrections recorded, his reading kept; comments, unit conversions and added links dropped), popups, and the
 * Loeb page numbers.
 */
function prep(raw: string, page: string, marks: string[]) {
  let html = raw.replace(/<!--[\s\S]*?-->/g, "");
  const cut = html.search(/<HR CLASS="endnotes"><A ID="endnotes_T">|<TABLE CLASS="footer"/i);
  if (cut < 0) throw new Error(`diodorus: ${page}: page end not found`);
  html = html.slice(0, cut);
  return (
    html
      // Thayer's own notes: the boxes in the text and notes, his lettered note marks and their "•" joiners
      .replace(/<DIV CLASS="mynote">[\s\S]*?<\/DIV>/gi, (m) => {
        if (/<DIV\b/i.test(m.slice(4))) throw new Error(`diodorus: nested DIV in a Thayer note on ${page}`);
        return " ";
      })
      .replace(/<A CLASS="ref"[^>]*?HREF="[^"]*"\s*onMouseOver="return Ebox\(INARRAY,MyNote[^"]*"\s*onMouseOut="nd\(\);"\s*>[^<]*<\/A>/gi, "")
      .replace(/<(SPAN|A) CLASS="ref">•<\/(SPAN|A)>/gi, "")
      .replace(/<A CLASS="(comment|conversion)"\s*onMouseOver="[^"]*"\s*onMouseOut="nd\(\);"\s*>[º•]<\/A>/gi, "")
      .replace(/<SPAN CLASS="added_link">[\s\S]*?\]\s*<\/SPAN>/gi, "")
      // his corrections: the corrected reading stays, the mark goes
      .replace(/<SPAN CLASS="emend">([^<]*)<\/SPAN>(\s*<A CLASS="correction"\s*onMouseOver="([^"]*)"\s*onMouseOut="nd\(\);"\s*>º<\/A>)?/gi, (_, t: string, m?: string, pop?: string) => {
        marks.push(`${page}: emend "${t}"${m ? ` + mark: ${popup(pop ?? "")}` : ""}`);
        return t;
      })
      .replace(/<A CLASS="correction"\s*onMouseOver="([^"]*)"\s*onMouseOut="nd\(\);"\s*>º<\/A>/gi, (_, pop: string) => {
        marks.push(`${page}: mark: ${popup(pop)}`);
        return "";
      })
      .replace(/<INS CLASS="slip"\s*onMouseOver="([^"]*)"\s*onMouseOut="nd\(\);"\s*>([\s\S]*?)<\/INS>/gi, (_, pop: string, t: string) => {
        marks.push(`${page}: slip "${plain(t).trim()}": ${popup(pop)}`);
        return t;
      })
      .replace(/\s*onMouseOver="[^"]*"/gi, "")
      .replace(/\s*onMouseOut="[^"]*"/gi, "")
      // Loeb page numbers
      .replace(/<A ID="p\d+[a-z]?"\s*>\s*<SPAN CLASS="pagenum">[\s\S]*?<\/SPAN>\s*<\/A>/gi, " ")
      .replace(/<SPAN CLASS="pagenum">[\s\S]*?<\/SPAN>/gi, " ")
      .replace(/<A ID="p\d+[a-z]?"\s*><\/A>/gi, "")
  );
}

/** Inline HTML → one line of text; \u0004 marks a line break in a poem. */
function text(h: string) {
  return plain(h)
    .replace(/[ \t\r\n\u00a0]+/g, " ")
    .replace(/ ?\u0004[ \u0004]*/g, "\u0004")
    .trim();
}

/** The page's text, as a marked string: \u0001C:n\u0001 chapter, \u0001S:c.s:label\u0001 section, \u0002id\u0002 note. */
function body(html: string, page: string) {
  const hb = html.search(/CLASS="headerbox"/i);
  const rel = html.slice(hb).search(/<A CLASS="chapter" NAME="?\d+"?>|<A NAME="1\.1"><\/A>/i);
  const end = html.search(/<HR[^>]*><A ID="endnotes"><\/A>/i);
  if (hb < 0 || rel < 0 || end < 0) throw new Error(`diodorus: text not found on ${page}`);
  const start = hb + rel;
  // nothing of Oldfather's in the first paragraph before its first anchor (only the page number, a Greek link)
  const before = html.slice(html.lastIndexOf("<P", start), start);
  if (text(before)) throw new Error(`diodorus: text before the first chapter on ${page}: ${text(before).slice(0, 80)}`);
  const out = html
    .slice(start, end)
    .replace(/<(TABLE|DIV) CLASS="verse"[^>]*>([\s\S]*?)<\/\1>/gi, (_, _a: string, h: string) => `\u0004${h.replace(/<P\b[^>]*>/gi, "\u0004")}\u0004`)
    .replace(/<A CLASS="chapter" NAME="?(\d+)"?>\d+<\/A>/gi, (_, n: string) => `\u0001C:${n}\u0001`)
    .replace(/<A CLASS="sec" NAME="([^"]*)">([^<]*)<\/A>/gi, (_, n: string, l: string) => `\u0001S:${n}:${l.trim()}\u0001`)
    .replace(/<A NAME="1\.1"><\/A>/gi, "\u0001S:1.1:1\u0001")
    .replace(/<A CLASS="ref" ID="ref\w*" HREF="\s*E\/Roman\/Texts\/Diodorus_Siculus\/\w+\*\.html#note(\w+)\s*"[^>]*>[^<]*<\/A>/gi, (_, id: string) => `\u0002${id}\u0002`);
  const left = /<A CLASS="(chapter|sec|ref|note)"|<A NAME="\d+\.\d+">/i.exec(out);
  if (left) throw new Error(`diodorus: ${page}: anchor not read: ${out.slice(left.index, left.index + 120)}`);
  return out;
}

/** The Loeb editor's notes of a page, by the id of the mark they go back to ("12" for "#ref12"; one note has a stray
 *  NAME instead of its ID, so the back link is used); Thayer's notes section is not read. */
function notesOf(html: string, page: string) {
  const a = html.search(/<A ID="endnotes"><\/A>/i);
  if (a < 0) return new Map<string, string>();
  const rest = html.slice(a);
  const b = rest.search(/<HR CLASS="endnotes"><A ID="endnotes_T">|<TABLE CLASS="footer"/i);
  const block = rest.slice(0, b < 0 ? undefined : b).replace(/<H2>[\s\S]*?<\/H2>/i, "").replace(/<P CLASS="ivy">❦<\/P>/gi, " ");
  const out = new Map<string, string>();
  let backs = 0;
  const all = block.match(/<A CLASS="note"/gi)?.length ?? 0;
  for (const m of block.matchAll(/<A CLASS="note"[^>]*HREF="[^"]*#ref(\w+)\s*"[^>]*>\s*(\w+)\s*<\/A>([\s\S]*?)(?=<A CLASS="note"|$)/gi)) {
    if (m[1] !== m[2]) throw new Error(`diodorus: note ${m[2]} goes back to ref${m[1]} on ${page}`);
    // a note marked in two places has two back links, "1a" and "1b", both marks pointing to "#note1"
    const id = m[1].replace(/^(\d+)[a-z]$/, "$1");
    const t = text(m[3]);
    if (!t) {
      if (!/^\d+a$/.test(m[1])) throw new Error(`diodorus: empty note ${m[1]} on ${page}`);
      backs++;
      continue;
    }
    if (out.has(id)) throw new Error(`diodorus: note ${id} twice on ${page}`);
    out.set(id, t.replace(/\b(pp?|n)(\d)/g, "$1. $2")); // Thayer writes the Loeb's "p. 17", "n. 4" as "p17", "n4"
  }
  if (out.size + backs !== all) throw new Error(`diodorus: ${all} notes on ${page}, ${out.size} read`);
  return out;
}

/** The home page's table of contents for Books I–V: the 19 pages in order, each with its chapter range. */
function contents(home: string) {
  const h = home.replace(/<!--[\s\S]*?-->/g, "");
  const pages = [...new Set([...h.matchAll(/E\/Roman\/Texts\/Diodorus_Siculus\/([1-5][A-E])\*\.html/g)].map((m) => m[1]))];
  const t = text(h.slice(h.search(/Quick Synopsis/i)));
  const ranges = [...t.slice(0, t.search(/\b6 Fragments/)).matchAll(/\b([1-5])\. ?(\d+)-(\d+)\b/g)].map((m) => ({ book: Number(m[1]), from: Number(m[2]), to: Number(m[3]) }));
  if (pages.length !== 19 || ranges.length !== 19) throw new Error(`diodorus: contents: ${pages.length} pages, ${ranges.length} ranges`);
  return pages.map((p, i) => {
    if (Number(p[0]) !== ranges[i].book) throw new Error(`diodorus: contents: page ${p} is not Book ${ranges[i].book}`);
    return { page: p, ...ranges[i] };
  });
}

async function main() {
  const toc = contents(await readFile(path.join(RAW, "home.html"), "utf8"));
  const marks: string[] = [];
  const chapters: Chap[] = [];
  let implicit = 0;
  let unusedNotes = 0;
  for (const { page, book, from, to } of toc) {
    const html = prep(await readFile(path.join(RAW, `${page}.html`), "utf8"), page, marks);
    if (!/published in Vol\. (I|II|III) of the Loeb Classical Library edition, (1933|1935|1939) The text is in the public domain\./.test(text(html.slice(0, html.search(/CLASS="start/)))))
      throw new Error(`diodorus: ${page}: Thayer's "public domain" line not found`);
    const notes = notesOf(html, page);
    const used = new Set<string>();
    let cur: Chap | undefined;
    for (const piece of body(html, page).split(/(?=\u0001[CS]:)/)) {
      const m = /^\u0001([CS]):([^\u0001]*)\u0001/.exec(piece);
      const rest = m ? piece.slice(m[0].length) : piece;
      if (m?.[1] === "C") {
        const n = Number(m[2]);
        const want = cur ? cur.ch + 1 : from;
        if (n !== want) throw new Error(`diodorus: ${page}: chapter ${n}, expected ${want}`);
        cur = { book, ch: n, secs: [] };
        chapters.push(cur);
      } else if (m?.[1] === "S") {
        const [, name, label] = /^([^:]*):(.*)$/.exec(m[2]) ?? [];
        if (!cur && name === `${from}.1`) {
          cur = { book, ch: from, secs: [] };
          chapters.push(cur);
          implicit++;
        }
        const want = cur ? `${cur.ch}.${label}` : "";
        if (cur && name !== want && ANCHOR_TYPOS[`${page} ${name}`] === want) typos.add(`${page} ${name}`);
        else if (!cur || name !== want || !/^\d+$/.test(label)) throw new Error(`diodorus: ${page}: section ${m[2]} in chapter ${cur?.ch}`);
        cur.secs.push({ label, text: "", notes: [] });
      }
      if (!text(rest)) continue;
      if (!cur) throw new Error(`diodorus: ${page}: text before chapter ${from}: ${text(rest).slice(0, 60)}`);
      if (!cur.secs.length) {
        cur.secs.push({ label: "1", text: "", notes: [] });
        implicit++;
      }
      const s = cur.secs[cur.secs.length - 1];
      s.text += ` ${rest}`;
    }
    // each section: missing section numbers put back, note marks out, notes collected
    for (const c of chapters.filter((x) => x.book === book && x.ch >= from && x.ch <= to)) {
      for (const [id, words] of Object.entries(MISSING_SECTIONS)) {
        const [b, ch, sec] = id.split(".").map(Number);
        if (b !== book || ch !== c.ch) continue;
        const k = c.secs.findIndex((s) => s.label === String(sec - 1));
        const at = k < 0 ? -1 : c.secs[k].text.indexOf(words);
        if (at < 0 || c.secs.some((s) => s.label === String(sec))) throw new Error(`diodorus: cannot put back section ${id}`);
        c.secs.splice(k + 1, 0, { label: String(sec), text: c.secs[k].text.slice(at), notes: [] });
        c.secs[k].text = c.secs[k].text.slice(0, at);
        restored.add(id);
      }
      for (const s of c.secs) {
        s.text = text(
          s.text.replace(/\u0002(\w+)\u0002/g, (_, id: string) => {
            const n = notes.get(id);
            if (!n) throw new Error(`diodorus: ${page}: note mark ${id} without a note`);
            if (used.has(id)) throw new Error(`diodorus: ${page}: note ${id} marked twice`);
            used.add(id);
            s.notes.push(n);
            return "";
          }),
        )
          .replace(/\u0004/g, "\n")
          .trim();
      }
    }
    const last = chapters[chapters.length - 1];
    if (last.book !== book || last.ch !== to) throw new Error(`diodorus: ${page}: ends at chapter ${last.ch}, contents say ${to}`);
    for (const id of notes.keys()) if (!used.has(id)) unusedNotes++;
    console.log(`${page}: Book ${ROMAN[book - 1]} ${from}–${to}, ${notes.size} notes${notes.size - used.size ? ` (${notes.size - used.size} on the book's contents list, left out)` : ""}`);
  }

  // checks
  const total: number[] = [0, 0, 0, 0, 0];
  const secCount: number[] = [0, 0, 0, 0, 0];
  for (const c of chapters) {
    const where = `${c.book}.${c.ch}`;
    const labels = c.secs.map((s) => s.label);
    const quirk = SECTION_QUIRKS[where];
    const want = quirk ?? labels.map((_, k) => String(k + 1));
    if (labels.join(",") !== want.join(",")) throw new Error(`diodorus: sections of ${where}: ${labels.join(",")}`);
    for (const s of c.secs) {
      const id = `${where}.${s.label}`;
      for (const t of [s.text, ...s.notes]) {
        if (!t) throw new Error(`diodorus: empty section ${id}`);
        if (/[<>]|&[#\w]+;|[\u0001-\u0004]|\u00ad|\u2060/.test(t)) throw new Error(`diodorus: markup left in ${id}: ${t.slice(0, 120)}`);
        if (/  |^ | $| \n|\n /.test(t)) throw new Error(`diodorus: double space in ${id}: ${t.slice(0, 120)}`);
        if (/\bp ?\d+[a-z]?\b(?! ?[A-Za-z])|pagenum|❦/.test(t) && t === s.text) throw new Error(`diodorus: page marker left in ${id}: ${t.slice(0, 120)}`);
        if (/LacusCurtius|Thayer|onMouse|HREF|Ebox|º/i.test(t)) throw new Error(`diodorus: site text left in ${id}: ${t.slice(0, 120)}`);
      }
    }
    total[c.book - 1]++;
    secCount[c.book - 1] += c.secs.length;
  }
  for (let b = 1; b <= 5; b++) {
    const want = Math.max(...toc.filter((x) => x.book === b).map((x) => x.to));
    if (total[b - 1] !== want) throw new Error(`diodorus: Book ${ROMAN[b - 1]} has ${total[b - 1]} chapters, contents say ${want}`);
  }
  for (const t of Object.keys(ANCHOR_TYPOS)) if (!typos.has(t)) throw new Error(`diodorus: anchor typo not met: ${t}`);
  for (const t of Object.keys(MISSING_SECTIONS)) if (!restored.has(t)) throw new Error(`diodorus: missing section not put back: ${t}`);
  if ([...marks].sort().join("\n") !== [...CORRECTED].sort().join("\n")) throw new Error(`diodorus: Thayer's correction marks differ from CORRECTED:\n${marks.join("\n")}`);

  await resetVersion(WORK, VERSION);
  let k = 0;
  let noteCount = 0;
  for (const c of chapters) {
    const verses: Verse[] = c.secs.map((s) => ({ v: s.label, t: s.text, n: `${c.book}.${c.ch}.${s.label}` }));
    const notes = c.secs.flatMap((s) => s.notes.map((n) => `Note. ${c.book}.${c.ch}.${s.label}. ${n}`));
    let v = Number(c.secs[c.secs.length - 1].label);
    if (notes.length) verses.push({ v: String(++v), t: "Notes" }, ...notes.map((t) => ({ v: String(++v), t })));
    noteCount += notes.length;
    await writeChapter(WORK, VERSION, BOOK, ++k, verses, undefined, `Book ${ROMAN[c.book - 1]}, ${c.ch}`);
  }
  for (const m of marks) console.log(`  kept Thayer's correction: ${m}`);
  console.log(
    `diodorus: ${k} chapters (${total.join(" + ")}), ${secCount.reduce((a, b) => a + b)} sections (${secCount.join(" + ")}), ${noteCount} notes; ${implicit} unmarked first sections; ${unusedNotes} notes on contents lists left out`,
  );
}

if (process.argv[1]?.endsWith("import-diodorus-oldfather.ts"))
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
