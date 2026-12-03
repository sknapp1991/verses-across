/**
 * Batch B of docs/texts-to-add.md (Skylar's OK in chat, Dec 3 2026): the Internet Archive items, read from the
 * archive's OCR text (`_djvu.txt`), each downloaded by hand into its own folder under data/raw/batch-b/ (git-ignored);
 * this script only reads them.
 *
 *   raja-yoga    B7  Patanjali's Yoga Aphorisms, tr. Swami Vivekananda (Raja Yoga, 1896), with his commentary
 *   dhammapada   B7  The Dhammapada, tr. F. Max Müller (Sacred Books of the East 10, part 1, 1881)
 *                    archive.org thedhammapada00unknuoft → a version of the Dhammapada (verses 1-423).
 *                    HELD (Dec 3 2026), not run by default and not in the catalog: the OCR loses verse numbers (31 of
 *                    423 not readable as "N.") and scrambles page order (verse 15 breaks off after "and he", the rest
 *                    of the page and verse 16's opening are missing), with the notes interleaved; even with gap-skipping
 *                    only a fraction of the verses come out in order. A clean copy (Gutenberg #2017 for the verses,
 *                    sacred-texts bud/sbe10 for the notes) is the way to add it.
 *
 * Müller's verses are numbered 1-423 through the book; his notes, printed below the verses in smaller type, carry the
 * number of the verse they explain, so a numbered paragraph is a verse only when it has the next verse number, and
 * an unnumbered paragraph continues a verse only when that verse has not yet ended (a verse broken by a page). The
 * notes, the running heads, page numbers and the margin marks the OCR picked up ("v^'.") are left out; line-break
 * hyphens are joined. Chapters follow the site's Dhammapada (the same 26 chapters, by verse number).
 *
 *   npx tsx scripts/import-ia-batch-b.ts [dhammapada]
 *   npx tsx scripts/check-ia-batch-b.ts   (words of every verse found in the OCR, in order; OCR junk counts)
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

const RAW = path.join(ROOT, "data", "raw", "batch-b");
const lines = async (rel: string) => (await readFile(path.join(RAW, rel), "utf8")).replace(/\r\n?/g, "\n").split("\n");

let vocab: Set<string> | undefined;
/** Modern English word list (data/words/freq-en.json): for deciding whether a line-break hyphen stays. */
async function loadVocab() {
  vocab ??= new Set(Object.keys(JSON.parse(await readFile(path.join(ROOT, "data", "words", "freq-en.json"), "utf8"))));
  return vocab;
}
/** Join a paragraph's lines, resolving line-break hyphens ("fol-" + "lows" → "follows"; "self-" + "control" stays). */
export function joinLines(ls: string[], v: Set<string>) {
  let out = "";
  for (const raw of ls) {
    const l = raw.replace(/\s+/g, " ").trim();
    if (!l) continue;
    const m = /([A-Za-z]+)-$/.exec(out);
    const n = /^([A-Za-z]+)/.exec(l);
    if (m && n) {
      const joined = (m[1] + n[1]).toLowerCase();
      // A capital after the break is a name's own hyphen ("Ashtar-" + "Chemosh", "RAMESSU-" + "MERIAMEN").
      const keep = /^[A-Z]/.test(n[1]) || (!v.has(joined) && v.has(m[1].toLowerCase()) && v.has(n[1].toLowerCase()));
      out = keep ? out + l : out.slice(0, -1) + l;
    } else if (n && /([A-Za-z]+)$/.test(out)) {
      // The OCR sometimes loses the hyphen itself: "the wheel fol" + "lows", "con" + "ditions", "brother" + "hood".
      const a = /([A-Za-z]+)$/.exec(out)![1];
      const joined = (a + n[1]).toLowerCase();
      const glue = v.has(joined) && (!v.has(a.toLowerCase()) || !v.has(n[1].toLowerCase()) || joined.length >= 9 || /^(fol|pro|con|com|tem|dis)$/.test(a));
      out = glue ? out + l : `${out} ${l}`;
    } else out = out ? `${out} ${l}` : l;
  }
  return out;
}
const tidy = (s: string) =>
  s
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/'\s+(?=[A-Z])/g, "'")
    .replace(/(\w)\s+'(?=\s|$|[,.;:!?—])/g, "$1'")
    .replace(/\/(?=\s|$)/g, "'") // the OCR reads a closing quote as "/"
    .replace(/\s*—\s*/g, "—")
    .replace(/\s{2,}/g, " ")
    .trim();

// ─────────────────────────────────────────── Dhammapada (Müller) ───────────────────────────────────────────

async function dhammapada() {
  const v = await loadVocab();
  const all = await lines("b7-dhammapada/thedhammapada00unknuoft_djvu.txt");
  const start = all.findIndex((l, i) => /^\s*CHAPTER\s+I\.\s*$/.test(l) && i > 2000);
  const src = all.slice(start, all.findIndex((l, i) => i > start && /^\s*THE\s+SUTTA-NIPATA\s*$/.test(l)));
  // The site's chapters: verse numbers per chapter, from the Sujato version.
  const sujato = path.join(ROOT, "data", "texts", "dhammapada", "sujato", "dhp");
  const chapterOf = new Map<number, number>();
  for (const f of await readdir(sujato)) {
    const c = JSON.parse(await readFile(path.join(sujato, f), "utf8")) as { chapter: number; verses: { v: string }[] };
    for (const x of c.verses) for (const n of x.v.split("-").map(Number)) chapterOf.set(n, c.chapter);
  }
  const titles = new Map<number, string>();
  // Paragraphs: blank-line separated; running heads ("DHAMMAPADA. CHAP. I.", "TWIN-VERSES.", "22 DHAMMAPADA.") mark
  // a page break.
  type Para = { ls: string[]; page: boolean };
  const paras: Para[] = [];
  let cur: string[] = [];
  let page = false;
  const flush = () => {
    if (cur.length) paras.push({ ls: cur, page });
    if (cur.length) page = false;
    cur = [];
  };
  let chapterNo = 0;
  for (let i = 0; i < src.length; i++) {
    const l = src[i].replace(/\s+/g, " ").trim();
    if (!l) {
      flush();
      continue;
    }
    const ch = /^CHAPTER\s+([IVXL]+)\.?$/.exec(l);
    if (ch) {
      flush();
      chapterNo++;
      const t = src.slice(i + 1, i + 4).map((x) => x.trim()).find(Boolean);
      if (t && /^[A-Z][A-Z \-,'.]+$/.test(t)) titles.set(chapterNo, t);
      continue;
    }
    if (/^(\d+\s+)?(DHAMMAPADA\.?(\s+CHAP\.\s*[IVXL]+\.?)?|[A-Z][A-Z \-,']{3,}\.)(\s+\d+)?$/.test(l) || /^\d{1,3}$/.test(l)) {
      flush();
      page = true;
      continue;
    }
    // Margin marks the OCR put at the end of a line: "v^'.", "V-", "'.", "^".
    cur.push(l.replace(/(\s+(?:[^A-Za-z0-9\s]{1,4}|[A-Za-z]?\^\S*|[A-Za-z]-|,\.\s*,))+$/, ""));
  }
  flush();

  const verses = new Map<number, string[]>();
  let next = 1;
  let mode: "verse" | "note" = "note";
  for (const p of paras) {
    const first = p.ls[0];
    // "1 8." and "I 22." are the OCR's 18 and 122; "i." is 1.
    const m = /^((?:\d|[Il](?=\s?\d))(?:\s?\d){0,2}|i)\.\s+(.*)$/.exec(first);
    const num = m ? (m[1] === "i" ? 1 : Number(m[1].replace(/[Il]/g, "1").replace(/\s/g, ""))) : NaN;
    // A verse whose number the OCR lost leaves a gap: the next number up to three ahead still starts a verse when it
    // comes where a verse is expected (mode "verse", or at a page's top).
    if (num > next && num <= next + 3 && (mode === "verse" || p.page)) next = num;
    if (num === next) {
      verses.set(num, [m![2], ...p.ls.slice(1)]);
      next++;
      mode = "verse";
      continue;
    }
    if (m) {
      mode = "note";
      continue;
    }
    // Unnumbered: the rest of a verse broken by a page or a column, if that verse has not ended.
    const last = verses.get(next - 1);
    if (mode === "verse" && last && !/[.!?'"’”]\s*$/.test(last[last.length - 1])) last.push(...p.ls);
    else mode = "note";
  }
  await resetVersion("dhammapada", "muller");
  const byChapter = new Map<number, Verse[]>();
  for (const [n, ls] of verses) {
    const c = chapterOf.get(n);
    if (!c) throw new Error(`verse ${n}: no chapter`);
    const list = byChapter.get(c) ?? [];
    list.push({ v: String(n), t: tidy(joinLines(ls, v)) });
    byChapter.set(c, list);
  }
  const tc = (s: string) => s.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase()).replace(/\.$/, "").replace(/\b(Of|The|And|In)\b(?!$)/g, (w, _a, at: number) => (at ? w.toLowerCase() : w));
  for (const [c, list] of byChapter) await writeChapter("dhammapada", "muller", "dhp", c, list, undefined, titles.get(c) ? tc(titles.get(c)!) : undefined);
  const missing = Array.from({ length: 423 }, (_, i) => i + 1).filter((n) => !verses.has(n));
  console.log(`dhammapada/muller: ${verses.size} of 423 verses in ${byChapter.size} chapters${missing.length ? `; missing ${missing.join(", ")}` : ""}; ${titles.size} chapter titles`);
}

// ─────────────────────────────────────────── Raja Yoga (Vivekananda) ───────────────────────────────────────────

/**
 * Patanjali's Yoga Aphorisms with Vivekananda's commentary, the second part of his Raja Yoga (1896). The archive's
 * copy (RajaYogaAndPatanjalisYogaAphorisms) is a 2014 e-book made from Wikisource ("Swami Vivekananda Quotes",
 * CC BY 4.0), so its text layer is clean; only its page furniture ("Easy navigation" bars, page numbers) and the
 * Devanagari sutra lines (unreadable in the text layer) are dropped.
 *   → data/texts/yoga-sutras/vivekananda/ys/<1-4>.json   (the aphorisms, Vivekananda's translation)
 *   → data/commentary/vivekananda-ys/ys.json              ({ chapters: { "1": [{ verses: "2", text }, …] } }, his
 *                                                           commentary on each aphorism, as data/commentary/<id> above)
 */
async function rajaYoga() {
  const v = await loadVocab();
  const all = await lines("b7-raja-yoga/raja-yoga_djvu.txt");
  const start = all.findIndex((l, i) => i > 2100 && /^Chapter I\s*$/.test(l.trim()));
  const end = all.findIndex((l, i) => i > start && /^Appendix\s*$/.test(l.trim()));
  const src = all.slice(start, end);
  // Page furniture: the navigation bar (two or three lines) and bare page numbers.
  const clean: string[] = [];
  for (let i = 0; i < src.length; i++) {
    const l = src[i].trim();
    if (/^Easy navigation$/.test(l)) {
      while (i + 1 < src.length && /^(Title page|Book 1|Book 2)\b/.test(src[i + 1].trim())) i++;
      clean.push("\u0000"); // a page break
      continue;
    }
    if (/^\d{1,3}$/.test(l)) continue;
    clean.push(l);
  }
  // Paragraphs; one broken by a page (the next starts in lower case, or the last did not end) is joined again.
  const paras: string[] = [];
  let cur: string[] = [];
  let pageBreak = false;
  let inSutra = false;
  const flush = () => {
    if (!cur.length) return;
    const t = cur.join(" ").replace(/\s+/g, " ").trim();
    const prev = paras[paras.length - 1];
    if (pageBreak && prev && (/^[a-z(]/.test(t) || !/[.!?:"”’)]$/.test(prev))) paras[paras.length - 1] = `${prev} ${t}`;
    else paras.push(t);
    cur = [];
    pageBreak = false;
  };
  for (const l of clean) {
    if (l === "\u0000") {
      flush();
      pageBreak = true;
      continue;
    }
    if (!l) {
      flush();
      continue;
    }
    // The Devanagari line of each aphorism is unreadable here ("3m «tf|J||<H9l|<H <H<H II ? II").
    if (/\bII\s*\S{0,3}\s*II\s*$/.test(l) || ((l.match(/[A-Za-z]/g)?.length ?? 0) < 0.6 * l.replace(/\s/g, "").length && l.length < 120)) continue;
    // …or read as Latin letters ("WcMjim wmm irisii"): a short line with hardly any English words.
    const ws = l.match(/[A-Za-z]+/g) ?? [];
    if (l.length < 90 && !/^\d/.test(l) && ws.length >= 2 && ws.filter((w) => v.has(w.toLowerCase())).length < 0.3 * ws.length) continue;
    if (l.length < 90 && !/^\d/.test(l) && ((l.match(/[\^<>|«»§°+]/g)?.length ?? 0) >= 2 || /[a-z][A-Z]{2,}[a-z]/.test(l))) continue;
    // An aphorism ("31. …", OCR "3 1 . …") is its own paragraph, ending with its first full stop at a line's end;
    // the commentary often follows on the next line without a blank line.
    if (/^\d\s?\d?\s?\.\s+\S/.test(l)) {
      flush();
      inSutra = true;
    }
    const line = inSutra ? l.replace(/(?<=[.?!)])\s+\d$/, "") : l; // a footnote mark after an aphorism ("(isolation). 6")
    cur.push(line.replace(/^(\d)\s?(\d)?\s?\.\s+/, "$1$2. "));
    if (inSutra && /[.?!]["”’)]?$/.test(line)) {
      flush();
      inSutra = false;
    }
  }
  flush();
  // Chapters ("Chapter I" + its title) and aphorisms ("N. text" with the next number).
  const sutras = new Map<number, { v: number; t: string; notes: string[] }[]>();
  const titles = new Map<number, string>();
  const intros = new Map<number, string[]>();
  let ch = 0;
  let next = 1;
  const problems: string[] = [];
  for (let i = 0; i < paras.length; i++) {
    const p = paras[i];
    const c = /^Chapter ([IV]+)\b\s*(.*)$/.exec(p);
    if (c && c[2].length < 60) {
      ch = ["I", "II", "III", "IV"].indexOf(c[1]) + 1;
      next = 1;
      sutras.set(ch, []);
      titles.set(ch, c[2] || paras[++i]);
      continue;
    }
    const m = /^(\d{1,2})\s?\.\s+(.+)$/.exec(p);
    const list = sutras.get(ch);
    if (!list) continue;
    if (m && Number(m[1]) === next) {
      list.push({ v: next, t: m[2], notes: [] });
      next++;
    } else if (m && Number(m[1]) > next && Number(m[1]) <= next + 2) {
      problems.push(`chapter ${ch}: aphorism ${next}${Number(m[1]) > next + 1 ? `-${Number(m[1]) - 1}` : ""} not found`);
      next = Number(m[1]);
      list.push({ v: next, t: m[2], notes: [] });
      next++;
    } else if (list.length) {
      // Devanagari read as Latin letters that slipped past the line filter: a paragraph with few English words or
      // several stray symbols ("3icfldl«HMIci W^Mdls^T?^cil^<H r |U||<H^ WWW", "o <s o").
      const ws = p.match(/[A-Za-z]+/g) ?? [];
      const junk = (p.match(/[\^<>|«»§°*]/g)?.length ?? 0) >= 2 || ws.filter((w) => v.has(w.toLowerCase())).length < 0.6 * ws.length || ws.length < 4 || p.length < 20;
      if (!junk) list[list.length - 1].notes.push(p);
    }
    else intros.set(ch, [...(intros.get(ch) ?? []), p]); // the chapter's opening words (chapter III)
  }
  // 1:3 is kept as the e-book has it. Its parenthesis ("After all waves have finished. This is nothing to take with
  // concentration") looks like a later reader's remark; to be checked against a scan of the 1896 book, not fixed here.
  await resetVersion("yoga-sutras", "vivekananda");
  const commentary: Record<string, { verses: string; text: string }[]> = {};
  for (const [c, list] of sutras) {
    await writeChapter("yoga-sutras", "vivekananda", "ys", c, list.map((s) => ({ v: String(s.v), t: s.t })), undefined, titles.get(c));
    const intro = intros.get(c)?.filter((p) => (p.match(/[A-Za-z]+/g) ?? []).filter((w) => v.has(w.toLowerCase())).length > 5);
    commentary[String(c)] = [
      ...(intro?.length ? [{ verses: "", text: intro.join("\n\n") }] : []),
      ...list.filter((s) => s.notes.length).map((s) => ({ verses: String(s.v), text: s.notes.join("\n\n") })),
    ];
    console.log(`  chapter ${c} (${titles.get(c)}): ${list.length} aphorisms, ${commentary[String(c)].length} with commentary`);
  }
  const { mkdir, writeFile } = await import("node:fs/promises");
  await mkdir(path.join(ROOT, "data", "commentary", "vivekananda-ys"), { recursive: true });
  await writeFile(path.join(ROOT, "data", "commentary", "vivekananda-ys", "ys.json"), JSON.stringify({ chapters: commentary }) + "\n");
  for (const p of problems) console.log(`  ! ${p}`);
}

// ─────────────────────────────────────────── Records of the Past ───────────────────────────────────────────

/**
 * Two inscriptions from Records of the Past (Society of Biblical Archaeology, ed. S. Birch, 1873-81):
 *   treaty  The Treaty of Peace between Rameses II and the Hittites, tr. C. W. Goodwin (vol. IV, 1875, pp. 25-32)
 *           archive.org recordsofthepast04unknuoft
 *   mesha   The Moabite Stone (the Mesha Stele), tr. Christian D. Ginsburg (vol. XI, 1878, pp. 163-168)
 *           archive.org recordsofpastbei11unse
 * → data/texts/<egypt-hittite-treaty/goodwin|mesha-stele/ginsburg>/…/1.json, one verse per line of the inscription, numbered
 * as the translators number them (a word the stone breaks between two lines stays broken: "reign- / ed").
 * Left out: the editors' introductions, the footnotes and their marks, running heads and page numbers.
 */
async function records() {
  const v = await loadVocab();
  type Spec = { book: string; version: string; file: string; from: RegExp; to: RegExp; lines: number };
  const specs: Spec[] = [
    { book: "egypt-hittite-treaty", version: "goodwin", file: "b10-records/recordsofthepast04unknuoft_djvu.txt", from: /^\s*TREATY\s+OF\s+PEACE\.\s*$/, to: /^\s*THE\s+TABLET\s+OF\s+400\s+YEARS/, lines: 37 },
    { book: "mesha-stele", version: "ginsburg", file: "b10-records/recordsofpastbei11unse_djvu.txt", from: /^\s*THE\s+MOABITE\s+STONE\.\s*$/, to: /^\s*SAMUEL\s+BAGSTER/, lines: 34 },
  ];
  for (const s of specs) {
    const all = await lines(s.file);
    // The second heading of that name starts the text (the first heads the editor's introduction).
    await resetVersion(s.book, s.version);
    const by = all.findIndex((l) => (s.version === "goodwin" ? /GOODWIN/ : /GINSBURG/).test(l));
    const heads = all.map((l, i) => (s.from.test(l) && i > by ? i : -1)).filter((i) => i >= 0);
    const start = heads[0];
    const end = all.findIndex((l, i) => i > start && s.to.test(l));
    const src = all.slice(start + 1, end);
    // Paragraphs; running heads ("26 RECORDS OF THE PAST.", "TREATY OF PEACE. 29", "i66") are dropped.
    const paras: string[][] = [];
    let cur: string[] = [];
    for (const raw of src) {
      const l = raw.replace(/\s+/g, " ").trim();
      if (/^(\S{1,4}\s+)?RECORDS\s+OF\s+THE\s+PAST\.?(\s+\S{1,4})?$/.test(l) || /^(TREATY OF PEACE|THE MOABITE STONE)\.?\s*\d*$/.test(l) || /^[\dilo]{2,3}$/.test(l)) {
        if (cur.length) paras.push(cur);
        cur = [];
        continue;
      }
      if (!l) {
        if (cur.length) paras.push(cur);
        cur = [];
        continue;
      }
      // An inscription line number also starts a paragraph when no blank line comes before it.
      if (cur.length && /^\d{1,2}\s{1,2}(?=\S)/.test(l) && !/^\d+\s+(Lit\.|The |A |Its |Mesha |Nebo |Dibon |Bezer |Beth-|Ashtar|Should )/.test(l)) {
        paras.push(cur);
        cur = [];
      }
      cur.push(l);
    }
    if (cur.length) paras.push(cur);
    const verses: Verse[] = [];
    let next = 1;
    // "1 1", "1 5", "3 1" (a split number), "io" (10), "i x" (11), "t I," (1, before Mesha's "I").
    const numOf = (tok: string) => Number(tok.replace(/\s/g, "").replace(/[il]/g, "1").replace(/[ox]/g, (c) => (c === "o" ? "0" : "1")).replace(/^t$/, "1"));
    for (const p of paras) {
      const m = /^((?:\d|[il](?=\s?[\dox]))\s?[\dox]?|io|i x|t(?= I,))\s+(.*)$/.exec(p[0]);
      const n = m ? numOf(m[1]) : NaN;
      const erased = /^\(Lines? (\d+)(?: and (\d+))? (?:are|is) (?:nearly )?erased\.\)$/.exec(p.join(" "));
      if (n === next) {
        verses.push({ v: String(n), t: joinLines([m![2], ...p.slice(1)], v) });
        next++;
      } else if (m && /^\d/.test(m[1])) continue; // a footnote ("1 The fifth month.")
      else if (erased) {
        // "(Lines 20 and 21 are nearly erased.)": the translator's own words, given as those lines.
        const a = Number(erased[1]), b = Number(erased[2] ?? erased[1]);
        if (a !== next) throw new Error(`${s.book}: erased lines ${a}-${b} where line ${next} is expected`);
        verses.push({ v: String(a), ...(b > a ? { to: String(b) } : {}), t: p.join(" ") });
        next = b + 1;
      } else if (/^(J|\*|\d)\s+(Lit\.|Should)/.test(p[0])) continue; // footnotes
      else if (verses.length) verses[verses.length - 1].t = joinLines([verses[verses.length - 1].t, ...p], v); // continued over a page
    }
    for (const x of verses)
      x.t = x.t
        .replace(/(?<=[A-Za-z.,;:)'’])\d(\s\d)?(?=[\s,.;:]|$)/g, "") // footnote marks: "Tybi,1", "Mesha,1 2", "Chief1"
        .replace(/(?<=[A-Za-z,])\s?\*(?=[\s,.;:]|$)/g, "")
        .replace(/\s+([,.;:!?])/g, "$1")
        .replace(/\s{2,}/g, " ")
        .replace(/hiS\b/g, "his")
        .replace("good con ditions", "good conditions")
        .replace(/\bitr\b/g, "in")
        .trim();
    // "(Lines 20 and 21 are nearly erased.)": the translator's own words, kept after line 19.
    const covered = verses.reduce((k, x) => k + (x.to ? Number(x.to) - Number(x.v) + 1 : 1), 0);
    if (covered !== s.lines) console.log(`  ! ${s.book}: ${covered} lines, expected ${s.lines}`);
    const title = s.version === "goodwin" ? "The Treaty of Peace between Rameses II and the Hittites" : "The Moabite Stone (the Mesha Stele)";
    await writeChapter(s.book, s.version, s.book, 1, verses, undefined, title);
    console.log(`${s.book}/${s.version}: ${verses.length} cells`);
  }
}

const only = process.argv[2];
(async () => {
  if (only === "dhammapada") await dhammapada(); // HELD: see the note above dhammapada()
  if (!only || only === "raja-yoga") await rajaYoga();
  if (!only || only === "records") await records();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
