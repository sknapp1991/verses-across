/**
 * Batch C of docs/texts-to-add.md (Skylar's OK in chat, Dec 3 2026). The Internet Archive OCR (`_djvu.txt`) files are
 * downloaded by scripts/ia-batch-c-sources.ts into data/raw/batch-c/<item>/ (git-ignored), the avesta.org pages by hand
 * into data/raw/batch-c/c6-avesta/; this script only reads them.
 *
 *   pahlavi    C6  Dadestan-i Denig chs. 42-94 (completes West's SBE 18 version on the site) and the Selections of
 *                  Zadspram (SBE 5 and 47), from Joseph H. Peterson's avesta.org e-texts (CC BY 4.0)
 *   woods      C8  The Yoga-System of Patanjali, tr. J. H. Woods (1914): the sutras → yoga-sutras/woods
 *   jataka     C1  HELD, not on the site: The Jataka, ed. E. B. Cowell (6 vols, 1895-1907), Jatakas 1-547 → work
 *                  jataka-cowell. The OCR proved too rough in review; run only by name, for experiments (its output
 *                  folder data/texts/jataka-cowell is not in the catalog and must not be committed).
 *
 * Held (reasons in LICENSES.md "Batch C texts"): C1 and the rest of C3-C8.
 *
 *   npx tsx scripts/import-ia-batch-c.ts [pahlavi|woods|jataka]   (no argument: pahlavi and woods)
 *   npx tsx scripts/check-ia-batch-c.ts                              (words of every verse found in the source, in order)
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { RAW_C } from "./ia-batch-c-sources";

const lines = async (rel: string) => (await readFile(path.join(RAW_C, rel), "utf8")).replace(/\r\n?/g, "\n").split("\n");

let vocab: Set<string> | undefined;
/** Modern English word list (data/words/freq-en.json): for deciding whether a line-break hyphen stays. */
async function loadVocab() {
  vocab ??= new Set(Object.keys(JSON.parse(await readFile(path.join(ROOT, "data", "words", "freq-en.json"), "utf8"))));
  return vocab;
}

/** Join a paragraph's lines, resolving line-break hyphens ("fol-" + "lows" → "follows"; "self-" + "control" stays). As batch B. */
function joinLines(ls: string[], v: Set<string>, sep = " ") {
  let out = "";
  for (const raw of ls) {
    const l = raw.replace(/\s+/g, " ").trim();
    if (!l) continue;
    const m = /([A-Za-z]+)-$/.exec(out);
    const n = /^([A-Za-z]+)/.exec(l);
    if (m && n && sep === " ") {
      const joined = (m[1] + n[1]).toLowerCase();
      const keep = /^[A-Z]/.test(n[1]) || (!v.has(joined) && v.has(m[1].toLowerCase()) && v.has(n[1].toLowerCase()));
      out = keep ? out + l : out.slice(0, -1) + l;
    } else out = out ? `${out}${sep}${l}` : l;
  }
  return out;
}

const tidy = (s: string) =>
  s
    .replace(/[ \t]+([,.;:!?])/g, "$1")
    .replace(/[ \t]*—[ \t]*/g, "—")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .trim();

// ─────────────────────────────────────────── Jataka (Cowell) ───────────────────────────────────────────

/**
 * The Cambridge translation of the Jataka, ed. E. B. Cowell: vol. 1 tr. Robert Chalmers (1895), vol. 2 W. H. D. Rouse
 * (1895), vol. 3 H. T. Francis and R. A. Neil (1897), vol. 4 Rouse (1901), vol. 5 Francis (1905), vol. 6 Cowell and
 * Rouse (1907). One chapter per Jataka, numbered as the edition numbers them (1-547); verse = paragraph, a stanza's
 * lines kept as lines. Left out: running heads and page numbers, the Pali-text page numbers in brackets ("[95]"),
 * footnotes and their marks, the translators' bracketed notes after a story ("[Note. …]"), prefaces and indexes.
 */
const JATAKA_VOLS = [
  { file: "c1-jataka/jatakaorstoriesofb01cowe_djvu.txt", from: 1, to: 150 },
  { file: "c1-jataka/jatakaorstoriesofb02cowe_djvu.txt", from: 151, to: 300 },
  { file: "c1-jataka/jatakaorstoriesofb03cowe_djvu.txt", from: 301, to: 438 },
  { file: "c1-jataka/jatakaorstorieso0000whdr_djvu.txt", from: 439, to: 510 },
  { file: "c1-jataka/cup-jataka-vol-5-francis-cowell-1905_djvu.txt", from: 511, to: 537 },
  { file: "c1-jataka/jatakaorstorieso06cowe_djvu.txt", from: 538, to: 547 },
];

/** "No. 12." / "No.  1  2." / "No. 4391." / "[460] No. 128." / ": No. 529." (OCR) → digits, or null. */
function storyNo(l: string) {
  const m = /^\W{0,2}\s*(?:\[\d{1,3}\]\s*)?N[oO0]\s*[.,]?\s*((?:[\dIlOoSi]\s?){1,4})(?!\d)/.exec(l);
  if (!m) return null;
  const d = m[1].replace(/\s/g, "").replace(/[Il]/g, "1").replace(/[Oo]/g, "0").replace(/S/g, "5").replace(/i/g, "1");
  return /^\d+$/.test(d) ? d : null;
}
/** A bare "No. N." line (a story's first line), not a running head "No. N. 117". */
const isNoLine = (l: string) => storyNo(l) !== null && l.trim().length < 26 && !/^\W{0,2}\s*(\[\d+\]\s*)?N[oO0]\s*[.,]?\s*\d+\s*[.,]?\s+\d{1,3}\s*$/.test(l.trim());
/** A title line without a Pali page number or a speck before it ("[497] KAKA- JATAKA.", "2 BHADDA-SALA-JATAKA?."). */
const cleanTitle = (l: string) => l.replace(/\s+/g, " ").trim().replace(/^\[\d{1,3}\]\s*/, "").replace(/^\d\s?(?=[A-Z])/, "");
const strongTitle = (l: string) => /j\s?[aâáàā]\s?t\s?[aâáàā]\s?k\s?\S?\s?[.,]?\s*\S{0,4}$/i.test(cleanTitle(l));
/**
 * A story's title line: "APANNAKA-JATAKA.", "bhojajaniya-jAtaka.", "ROHINi-JATAKxV.", "S ASA- J ATARAX",
 * "SABBASAMHARAKA-PANHA,": short, and ends in -jataka / -panha or is mostly capitals.
 */
function isTitle(l: string) {
  const t = cleanTitle(l);
  if (!t || t.length > 70 || /^[\d(\["'“‘]/.test(t)) return false;
  if (/(j\s?[aâáàā]\s?t\s?[aâáàā]\s?k\s?\S?|p\s?[aâáàā]\s?[nñ]\s?h\s?[aâáàā])\s?[.,]?\s*\S{0,4}$/i.test(t)) return true;
  const letters = t.match(/\p{L}/gu) ?? [];
  return letters.length >= 6 && letters.filter((c) => c === c.toUpperCase()).length >= 0.7 * letters.length;
}

/** Running heads: "The Jataka. Book I.", "10 The Jataha. Book I.", "No. 1. 3", "No. 440. f". */
const isRunningHead = (l: string) =>
  /^\s*(\d{1,3}\s+)?\S{2,5}\s+J\S{2,8}\.?\s*[-,.;]?\s*B[o0]{2}\S{0,2}\.?\s+[IVXLl1]+\.?.{0,5}$/i.test(l) ||
  (/^\W{0,2}\s*(\[\d{1,3}\]\s*)?N[oO0]\s*[.,]?\s*[\dIlOoSi]/.test(l) && l.trim().length < 30) ||
  /^\s*\d{1,3}\s*$/.test(l);

async function jataka() {
  const v = await loadVocab();
  await resetVersion("jataka-cowell", "cowell");
  let total = 0;
  const problems: string[] = [];
  for (const vol of JATAKA_VOLS) {
    const all = await lines(vol.file);
    const lens = all.map((l) => l.replace(/\s+/g, " ").trim().length).filter((n) => n > 30).sort((a, b) => a - b);
    const measure = lens[Math.floor(lens.length * 0.8)]; // the full line's width
    // 1. Each story starts with a bare "No. N." line and its title "…-JATAKA." on the next line or two (one story, No.
    //    198, was printed without a title: there the catchword in quotation marks follows). The order is certain, so
    //    the number is the expected one; a readable number a little ahead means stories were missed.
    const starts: { n: number; at: number; title?: string; body: number }[] = [];
    const toc = contents(all);
    let expect = vol.from;
    for (let i = 0; i < all.length && expect <= vol.to; i++) {
      if (!isNoLine(all[i])) continue;
      const j = [i + 1, i + 2, i + 3, i + 4, i + 5, i + 6].find((k) => k < all.length && all[k].trim().length > 2);
      if (j === undefined) continue;
      const read = Number(storyNo(all[i]));
      const titled = isTitle(all[j]);
      if (!titled && !(read === expect && /^\s*(\[\d{1,3}\]\s*)?["'“‘^]/.test(all[j]))) continue;
      if (read === expect - 1 && starts.length && strongTitle(all[j]) && cleanTitle(all[j]) !== starts[starts.length - 1].title) {
        problems.push(`vol ${vol.from}: "${all[i].trim()}" (misprint) taken as No. ${expect}`); // No. 267 is printed "No. 266."
      } else if (read !== expect) {
        if (read > expect && read <= expect + 3 && starts.length) {
          problems.push(`vol ${vol.from}: No. ${expect}${read - 1 > expect ? `-${read - 1}` : ""} not found`);
          expect = read;
        } else if (read > 999 && String(read).startsWith(String(expect))) problems.push(`vol ${vol.from}: "${all[i].trim()}" taken as No. ${expect}`);
        else continue;
      }
      starts.push({ n: expect, at: i, title: titled ? cleanTitle(all[j]) : undefined, body: titled ? j + 1 : j });
      expect++;
    }
    if (expect <= vol.to) problems.push(`vol ${vol.from}-${vol.to}: stories from ${expect} not found`);
    // The last story ends at the index / the end of the book.
    const endAt = all.findIndex((l, i) => i > starts[starts.length - 1].at && /^\s*INDEX\b[A-Z .,]{0,40}$/.test(l));
    for (let k = 0; k < starts.length; k++) {
      const s = starts[k];
      const src = all.slice(s.body, k + 1 < starts.length ? starts[k + 1].at : endAt > 0 ? endAt : undefined);
      const verses = jatakaStory(src, v, measure);
      if (!verses.length) {
        problems.push(`No. ${s.n}: empty`);
        continue;
      }
      const fromToc = toc.get(s.n);
      const title = TITLE_FIX[s.n] ?? (s.title && normTitle(s.title)) ?? (fromToc && normTitle(fromToc)) ?? undefined;
      if (!title) problems.push(`No. ${s.n}: title "${s.title}" not readable`);
      await writeChapter("jataka-cowell", "cowell", "jataka-cowell", s.n, verses, undefined, title);
      total += verses.length;
    }
    console.log(`  vol ${vol.from}-${vol.to}: ${starts.length} stories`);
  }
  console.log(`jataka-cowell/cowell: ${total} paragraphs`);
  for (const p of problems) console.log(`  ! ${p}`);
}

/** Titles the OCR lost or the edition did not print (vol. 2's corrigenda: "p. 92, No. 198, insert title: Radha-jataka"). */
const TITLE_FIX: Record<number, string> = { 198: "Radha-Jataka", 341: "Kandari-Jataka" };

/**
 * A title as the OCR read it → "Serivanija-Jataka". The OCR spaces out accented capitals ("S Erivanija", "K H Adi Ra>; Gara"),
 * reads Ú as "tJ" ("MtJGA") and garbles the ending ("J ATARAX"): spaces and specks go, and the last word becomes
 * "Jataka" (or "Panha"). Returns null when the result still does not look like a title.
 */
function normTitle(t: string): string | null {
  let u = t.replace(/^\[\d{1,3}\]\s*/, "").replace(/^\d\s?/, "").replace(/^the\s+/i, "THE ").replace(/tJ|tj/g, "U");
  const the = /^THE /.test(u);
  u = u.replace(/^THE /, "").replace(/[^\p{L}-]/gu, "").replace(/-+/g, "-");
  const m = /^(.*?)-?(J[^-]*|P[AÂÁÀĀ]N[^-]*)$/i.exec(u);
  if (!m || m[1].length < 2) return null;
  const end = /^P/i.test(m[2]) && !/^J/i.test(m[2]) ? "Panha" : "Jataka";
  const name = m[1]
    .split("-")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
    .join("-");
  if (!/^[A-Z][a-zà-ſ]+(-[A-Z][a-zà-ſ]+)*$/.test(name)) return null;
  return `${the ? "The " : ""}${name}-${end}`;
}
/** The volume's contents ("205. GANGEYYA-JATAKA 104") → number → title: the fallback when a heading is garbled. */
function contents(all: string[]) {
  const map = new Map<number, string>();
  for (const l of all.slice(0, 1500)) {
    const m = /^\s*(\d{1,3})\s*[.,]\s+(.+?J\s?\S\s?T\s?\S\s?K\s?\S|.+?P\s?\S\s?N\s?H\s?\S)\b/.exec(l);
    if (m && !map.has(Number(m[1]))) map.set(Number(m[1]), m[2]);
  }
  return map;
}

/** One story's lines (after its "No. N.") → paragraphs. */
function jatakaStory(src: string[], v: Set<string>, measure: number): Verse[] {
  // Pages: running heads split them; the footnotes sit at a page's foot.
  const pages: string[][][] = [[]];
  let cur: string[] = [];
  const flush = () => {
    if (cur.length) pages[pages.length - 1].push(cur);
    cur = [];
  };
  for (const raw of src) {
    const l = raw.replace(/\s+/g, " ").trim();
    if (isRunningHead(l) || /^BOOK\s+[IVXL]+\.?/.test(l) || /^[A-Z]?\s*[-.]?\s*C\s*J\.?\s*\d*\s*$/.test(l)) {
      flush();
      if (isRunningHead(l)) pages.push([]);
      continue;
    }
    if (!l) {
      flush();
      continue;
    }
    cur.push(raw.replace(/\s+$/, ""));
  }
  flush();
  // Footnotes: from the first paragraph on a page that starts with a note mark ("1 The canonical…", "■* This is…",
  // "^ See…") to the page's end.
  const markRe = /^([1-9]|[*†‡§^]{1,2}|■\*)\s+(\S+)/;
  // A note starts with its mark; not a stanza (short lines), not "* * *", and not "1 will adopt…" (the OCR's "I").
  const isNote = (p: string[]) => {
    const m = markRe.exec(p[0].trim());
    if (!m || /^\*\s+\*/.test(p[0].trim())) return false;
    if (p.length >= 2 && Math.max(...p.map((l) => l.replace(/\s+/g, " ").trim().length)) < 0.72 * measure) return false;
    const w = m[2].replace(/[^A-Za-z]/g, "");
    return !(/^[1lI]$/.test(m[1]) && /^[a-z]/.test(m[2]) && v.has(w));
  };
  const paras: { ls: string[]; pageTop: boolean }[] = [];
  for (const pg of pages) {
    let cut = pg.findIndex((p, i) => i > 0 && isNote(p));
    // A page's notes are a few lines at its foot; much more than that means a running head was missed (or the OCR
    // put a note mid-page): then only the paragraphs that start with a note mark are dropped.
    // Body text after the cut (a Pali page number "[136]", a stanza, a quotation) means the same.
    const bodyAfter = (ps: string[][]) =>
      ps.some((p) => !isNote(p) && (/\[\d{1,3}\]/.test(p.join(" ")) || /^["'“‘]/.test(p[0].trim()) || (p.length >= 2 && Math.max(...p.map((l) => l.replace(/\s+/g, " ").trim().length)) < 0.72 * measure)));
    if (cut >= 0 && (pg.slice(cut).reduce((k, p) => k + p.length, 0) > 30 || bodyAfter(pg.slice(cut + 1)))) {
      const keep = pg.filter((p, i) => !(i >= cut && isNote(p)));
      keep.forEach((ls, i) => paras.push({ ls, pageTop: i === 0 }));
      continue;
    }
    pg.slice(0, cut < 0 ? undefined : cut).forEach((ls, i) => paras.push({ ls, pageTop: i === 0 }));
  }
  // The translators' bracketed notes after a story: "[Note. See …]" to the closing bracket.
  const out: string[] = [];
  const kinds: ("prose" | "verse")[] = [];
  let inNote = false;
  // Some scans have no blank line between paragraphs (or before a stanza): a short line ends a prose paragraph
  // (when the line before it is full) or a stanza (when the line after it is full).
  const short = (l: string) => l.replace(/\s+/g, " ").trim().length < 0.72 * measure;
  const split: typeof paras = [];
  for (const p of paras) {
    let from = 0;
    for (let k = 0; k < p.ls.length - 1; k++) {
      if (!short(p.ls[k])) continue;
      const prevFull = k > 0 && !short(p.ls[k - 1]);
      const nextFull = !short(p.ls[k + 1]);
      if ((prevFull && /[.?!:"”’']\s*$/.test(p.ls[k].trim())) || nextFull) {
        split.push({ ls: p.ls.slice(from, k + 1), pageTop: p.pageTop && from === 0 });
        from = k + 1;
      }
    }
    split.push({ ls: p.ls.slice(from), pageTop: p.pageTop && from === 0 });
  }
  for (const p of split) {
    const first = p.ls[0].trim();
    if (!inNote && /^[[{(\_|^]{1,3}\s*[NniIJ]\S{0,2}ote\b|^\[\s*[A-Z][a-z]+\s+(No\.|Vol\.|Jataka|cf\.|See)/.test(first)) inNote = true;
    if (inNote) {
      if (/\]\s*$/.test(p.ls[p.ls.length - 1].trim())) inNote = false;
      continue;
    }
    // Stanzas: short lines (prose lines run to the measure, ~70+ characters).
    const lens = p.ls.map((l) => l.replace(/\s+/g, " ").trim().length);
    const verse = p.ls.length >= 2 && Math.max(...lens) < 0.72 * measure;
    let t = joinLines(p.ls, v, verse ? "\n" : " ");
    t = cleanJataka(t);
    if (!t || !/[A-Za-z]{2}/.test(t) || /^END OF THE \w+ BOOK/i.test(t)) continue;
    // A note that slipped through (its mark misread): a mark, then a reference or a note's usual opening.
    if (!verse && /^[!?^\-–»®=\\]\s/.test(t)) continue;
    if (/^[^\sA-Za-z"“]{1,2}\s?\S/.test(t) && /\b(p\.\s?\d|[Vv]ol\.|[Cc]f\.|Cp\.|Childers|[Ss]cholia?st|i\.\s?e\.|Dhammapada|Nikaya|Nikdya|Vinaya|Cullavagga|Mahavagga|Jataka-?[Mm]al)/.test(t)) continue;
    if (/^(\S{0,2}\s)?(See|Cf\.|Cp\.|Compare|Vol\.|Lit\.|Reading|Apparently|I omit|i\.e\.|The [Ss]cholia?st|Schol\.|These lines|This line|No\.\s?\d|p\.\s?\d)/.test(t) && !/^["'“‘]\s?[A-Z][a-z]+[,!]/.test(t)) continue;
    const prev = out.length - 1;
    // A paragraph broken by a page: a page's first paragraph starting in lower case continues the last one.
    if (p.pageTop && prev >= 0 && (/^[a-z]/.test(t) || (kinds[prev] === "prose" && !/[.?!:;"'’”)\]—]$/.test(out[prev]))) && !verse) {
      out[prev] = joinLines([out[prev], t], v);
      continue;
    }
    out.push(t);
    kinds.push(verse ? "verse" : "prose");
  }
  return out.map((t, i) => ({ v: String(i + 1), t: tidy(t) }));
}

/** Pali page numbers, footnote marks and OCR specks inside a paragraph. */
function cleanJataka(t: string) {
  return t
    .replace(/\[\s*\d{1,3}\s*\.?\s*\]/g, " ") // [95.] [101]
    .replace(/(?<=[A-Za-z,;:.!?'"’”)\]])\s?[\^*†‡§■]+\d?(?=[\s,.;:!?'"’”)—-]|$)/g, "") // "Bliss ^." "Anatha-pindika'*"
    .replace(/(?<=[A-Za-z,;:!?'"’”)\]]|[a-z]\.)\s\d(?=[\s,.;:!?'"’”)—]|$)/g, "") // "This 2 discourse", "Brotherhood 1,"
    .replace(/(?<=[a-z,;:!?'"’”)])\d(?=[\s,.;:!?—]|$)/g, "") // "sophists3."
    .replace(/^[\^'"‘“■]*[■^][\^'"‘“■]*\s*(?=[A-Za-z])/, '"') // a story's opening quotation: ''■Befriend, ^^ From, ^'■How
    .replace(/(?<=[a-z])\^(?=[a-z])/g, "") // w^as
    .replace(/(?<=[a-z])flf(?=[a-z]|\b)/g, "ff") // the ff ligature: "chaflf", "oflfence"
    .replace(/\s*■\s*/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

// ─────────────────────────────────────────── Pahlavi texts (avesta.org) ───────────────────────────────────────────

/**
 * Joseph H. Peterson's avesta.org e-texts of E. W. West's translations, both licensed CC BY 4.0 on the page, read with
 * the batch A parser (scripts/import-batch-a.ts):
 *   dd42.htm      Dadestan-i Denig chs. 42-94 (SBE 18, 1882): added to the west-dd version (chs. 1-41 from batch A)
 *   zadspram.html Selections of Zadspram chs. 1-25 (SBE 5, 1880: chs. 1-11; SBE 47, 1897: chs. 12-25). Chapter 34
 *                 on that page is from R. C. Zaehner's Zurvan (1955), not West, and is left out.
 * The other West texts on avesta.org (Menog-i Khrad, Shkand-gumanig Vizar, Denkard 5, 7, 8, 9) carry no licence.
 */
async function pahlavi() {
  const { pahlaviChapters, seq } = await import("./import-batch-a");
  const read = async (f: string) => (await readFile(path.join(RAW_C, "c6-avesta", f), "latin1")).replace(/\r\n?/g, "\n");
  // Dadestan-i Denig 42-94: the chapters are written over the batch A version's (no reset: 1-41 stay).
  // The chapter titles are in the first page's contents table (links to dd42.htm#chap43 …): parsed together.
  const first = (await readFile(path.join(ROOT, "data", "raw", "pahlavi", "dd.htm"), "latin1")).replace(/\r\n?/g, "\n");
  const contentsOnly = first.slice(0, first.search(/<H3[^>]*>(?:<A NAME="chap(?:ter)?1"><\/A>)?\s*CHAPTER 1\./i));
  const dd = pahlaviChapters(contentsOnly + (await read("dd42.htm")), "Dadestan-i Denig").filter((c) => c.ch >= 42);
  seq("Dadestan-i Denig", dd.map((c) => c.ch));
  let n = 0;
  for (const c of dd) {
    seq(`Dadestan-i Denig ${c.ch}`, c.verses.map((x) => Number(x.v)));
    // Chapter 42's contents link has no anchor: its title is read from the table row.
    const row = c.title ? null : new RegExp(`Chapter ${c.ch}\\.</A></TD><TD[^>]*>([\\s\\S]*?)</TD>`, "i").exec(first);
    if (row) c.title = row[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    await writeChapter("dadestan-i-denig", "west-dd", "dadestan-i-denig", c.ch, c.verses, undefined, c.title);
    n += c.verses.length;
  }
  console.log(`dadestan-i-denig/west-dd: chapters ${dd[0].ch}-${dd[dd.length - 1].ch} (${dd.length}), ${n} verses`);
  const z = pahlaviChapters(await read("zadspram.html"), "Zadspram").filter((c) => c.ch <= 25);
  seq("Zadspram", z.map((c) => c.ch));
  await resetVersion("zadspram", "west-zs");
  n = 0;
  for (const c of z) {
    seq(`Zadspram ${c.ch}`, c.verses.map((x) => Number(x.v)));
    // The e-text's [[kusti]] (Peterson's added Pahlavi word) becomes [kusti] like West's own brackets; its editor's
    // note "[Chapters 26-33 not included in West's translation.]" at the end of 25 goes to the catalog note instead.
    for (const x of c.verses)
      x.t = x.t.replace(/\[\[([^\]]*)\]\]/g, "[$1]").replace(/\s*\[Chapters \d+-\d+ not included in West's translation\.\]/, "").trim();
    await writeChapter("zadspram", "west-zs", "zadspram", c.ch, c.verses, undefined, c.title);
    n += c.verses.length;
  }
  console.log(`zadspram/west-zs: ${z.length} chapters, ${n} verses`);
}

// ─────────────────────────────────────────── Yoga Sutras (Woods) ───────────────────────────────────────────

/**
 * J. H. Woods, The Yoga-System of Patanjali (Harvard Oriental Series 17, 1914). The book prints the sutras alone,
 * in groups with the translator's headings and summaries, before the full text with Vyasa's comment and Vachaspati
 * Misra's explanation ("Translation of the Yoga-sutras without the Comment or the Explanation", pp. xxix-xl).
 * Only that list is used: the aphorisms, "i. 1" … "iv. 34" (51 + 55 + 55 + 34), in Woods' numbering, which is the
 * standard one. Left out: the group headings and summaries ("i. 1-4. Yoga is the concentration …"), the running heads.
 * The comment and the explanation are not imported (in the OCR the two cannot be told apart from each other or from
 * the two-column footnotes).
 */
/** OCR slips in the sutra list, checked against the page images (Woods writes ç for ś: Içvara, çuddha). */
const WOODS_FIX: [RegExp, string][] = [
  [/\b[Il][cg9p$]vara\b/g, "Içvara"], // Icvara, l9vara (ii. 32)
  [/\(gum\)/g, "(guna)"], // iv. 32
  [/considerations such, as/g, "considerations such as"], // ii. 34: no comma in the full text (p. 187)
  [/\bpiddha\b/g, "çuddha"],
  [/\bKepetition\b/g, "Repetition"],
  [/\bEain-cloud\b/g, "Rain-cloud"],
  [/\bpassionless-ness\b/g, "passionlessness"],
  [/subliminalimpressions/g, "subliminal-impressions"],
  [/subconsciousimpressions/g, "subconscious-impressions"],
  [/\btimeforms\b/g, "time-forms"],
  [/\bmindstuffs\b/g, "mind-stuffs"],
  [/intendedohject/g, "intended-object"],
  [/highplaces/g, "high-places"],
  [/supernalJ-/g, "supernal]-"],
  [/balanced -state/g, "balanced-state"],
  [/\] -(?=[a-z])/g, "]-"],
  [/\]- (?=[a-z])/g, "]-"],
  [/organ- of-/g, "organ-of-"],
  [/(?<=[a-z])- (?=[a-z])/g, "-"], // "balanced- state": a hyphen at a line end
  [/(?<=[a-z]) -(?=[a-z])/g, "-"], // "subliminal -impressions"
];

async function woods() {
  const v = await loadVocab();
  const all = await lines("c8-woods/yogasystemofpata00wooduoft_djvu.txt");
  const head = all.findIndex((l) => /TRANSLATION\s+OF\s+THE\s+YOGA-SUT\S*\s+WITHOUT/.test(l));
  const start = all.findIndex((l, i) => i > head && /^\s*BOOK\s+FIRST/.test(l));
  const end = all.findIndex((l, i) => i > start && /^\s*I?\s*\[h\.o\.s\.\s*17/i.test(l));
  const src = all.slice(start, end);
  // Paragraphs; group headings (a short line on its own: "Goal of Concentration"), group summaries (a paragraph
  // starting "i. 1-4."), book headings and running heads ("xxxi] Translation of the Yoga-sutras") are dropped.
  const paras: string[][] = [];
  let cur: string[] = [];
  const flush = () => {
    if (cur.length) paras.push(cur);
    cur = [];
  };
  for (const raw of src) {
    const l = raw.replace(/\s+/g, " ").trim();
    if (!l) {
      flush();
      continue;
    }
    if (/^BOOK\s+[A-Z]+/.test(l) || /Translation\s+of\s+the\s+Yoga-sutras|without\s+the\s+Comment\s+or\s+the\s+Explanation/i.test(l) || /^[xvil]{2,6}$/.test(l) || /\[h\.o\.s\.\s*17/i.test(l)) {
      flush();
      continue;
    }
    // A group heading on its own line ("Karma", "Second direct aid : vii. Contemplation"): short, no full stop.
    if (l.length < 60 && !/^(iv|i{1,3})\.\s+\d/.test(l) && !/[.,;:?!)\]]$/.test(l) && /^[A-Z]/.test(l)) {
      flush();
      continue;
    }
    cur.push(l);
  }
  flush();
  const body = paras
    .filter((p) => !(p.length === 1 && p[0].length < 60 && !/^[iv]{1,3}\.\s+\d/.test(p[0]))) // group headings
    .map((p) => joinLines(p, v))
    .join(" ");
  // Sutras: "i. 12 The restriction …" up to the next marker (the OCR often reads the full stop before it as a comma).
  const book = ["i", "ii", "iii", "iv"];
  const found = new Map<number, Verse[]>();
  // A group summary has the same marker as the sutra after it ("iii. 2. A two-term relation …" then "iii. 2 Focusedness
  // …") or a range ("i. 5-11."): its text is skipped with it.
  // (A summary's marker is bold and is sometimes read in capitals: "I. 48-51.")
  const every = [...body.matchAll(/(?:^|\s)(iv|i{1,3}|IV|I{1,3})\.\s+(\d{1,2})(\s*-\s*\d{1,2})?\.?\s+(?=[[A-Z(])/g)];
  const marks = every.filter((m, k) => !m[3] && /^[iv]+$/.test(m[1]) && !(k + 1 < every.length && every[k + 1][1] === m[1] && every[k + 1][2] === m[2]));
  const skip = every.filter((m) => !marks.includes(m));
  const expect = [51, 55, 55, 34];
  for (let k = 0; k < marks.length; k++) {
    const b = book.indexOf(marks[k][1]) + 1;
    const n = Number(marks[k][2]);
    const list = found.get(b) ?? [];
    if (n !== list.length + 1) {
      console.log(`  ! ${marks[k][1]}. ${n} out of order (after ${list.length})`);
      continue;
    }
    const stop = [marks[k + 1]?.index, ...skip.map((m) => m.index)].filter((x): x is number => x !== undefined && x > marks[k].index!);
    let t = body.slice(marks[k].index! + marks[k][0].length, stop.length ? Math.min(...stop) : undefined).trim();
    t = t.replace(/\s*$/, "").replace(/(?<![?!])[,.;]?$/, ".").replace(/\{(\w+)\)/g, "($1)").replace(/\s+([,.;:])/g, "$1");
    for (const [a, b] of WOODS_FIX) t = t.replace(a, b);
    list.push({ v: String(n), t });
    found.set(b, list);
  }
  await resetVersion("yoga-sutras", "woods");
  const titles = ["Concentration", "Means of Attainment", "Supernormal Powers", "Isolation"];
  for (let b = 1; b <= 4; b++) {
    const list = found.get(b) ?? [];
    if (list.length !== expect[b - 1]) console.log(`  ! book ${b}: ${list.length} of ${expect[b - 1]} sutras`);
    await writeChapter("yoga-sutras", "woods", "ys", b, list, undefined, titles[b - 1]);
  }
  console.log(`yoga-sutras/woods: ${[...found.values()].reduce((k, l) => k + l.length, 0)} sutras`);
}

// ─────────────────────────────────────────── main ───────────────────────────────────────────

const ALL: Record<string, () => Promise<void>> = { jataka, pahlavi, woods };

(async () => {
  const which = process.argv.slice(2);
  for (const k of which.length ? which : ["pahlavi", "woods"]) {
    if (!ALL[k]) throw new Error(`unknown: ${k}`);
    await ALL[k]();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
