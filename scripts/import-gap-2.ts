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
 *
 * Raw downloads: data/raw/gap-2/. Footnotes, note marks, introductions and editors' notes are left out.
 * → data/texts/<work>/<version>/<book>/<n>.json
 */
import { cached, decodeEntities, resetVersion, roman, writeChapter, type Verse } from "./lib/world";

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

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = { yezidi, kogoshui, tarjuman };

async function main() {
  const want = process.argv.slice(2);
  for (const w of want) if (!ALL[w]) throw new Error(`unknown job ${w}`);
  for (const [name, fn] of Object.entries(ALL)) if (!want.length || want.includes(name)) await fn();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
