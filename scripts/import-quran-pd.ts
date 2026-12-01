/**
 * Two public-domain English Qur'ans as new versions of the Quran work (roadmap QR (4), batch A5 + A6 of
 * docs/texts-to-add.md, downloads approved by Skylar on Nov 30):
 *
 *   rodwell  J. M. Rodwell, The Koran (1861; Everyman ed.), Project Gutenberg #2800 (gutenberg.pglaf.org mirror)
 *   sale     George Sale, The Koran (1734), Project Gutenberg #7440
 *
 * The downloads are kept in data/raw/quran-rodwell/2800.txt and data/raw/quran-sale/7440.txt (git-ignored, Latin-1)
 * and are only read as text here; this script does not download.
 *
 *   npx tsx scripts/import-quran-pd.ts [rodwell|sale]   (no argument: both)
 *
 * Neither file numbers the verses the way the site does (Hafs / Kufan count, as in Pickthall and the Tanzil Arabic):
 * - Rodwell prints one verse per paragraph, without numbers, in his chronological order of the suras (re-sorted here to
 *   the standard order). His verse division follows Flügel's edition; each sura's header gives his count ("19 Verses"),
 *   which is used to check the paragraph split.
 * - Sale prints one verse per indented line group, numbering every tenth; his division also differs from Hafs in places.
 * So each sura is aligned to Pickthall's verses (the reference for sura:ayah) with a monotone dynamic-programming
 * alignment: the cost of pairing a run of 1–3 source verses with a run of 1–3 ayat is a Gale–Church length cost (in
 * characters, scaled by the sura's length ratio) plus a prior for the bead shape, minus a lexical score (shared content
 * words, "Allah" read as "God"). A source verse covering several ayat becomes one cell with `to`; several source verses
 * for one ayah are joined. Sale's own verse number is kept in `n` where it differs; Rodwell's paragraph number likewise
 * where his paragraph count matches his printed count.
 *
 * Left out: the Gutenberg header and licence, the introductions, Sale's Preliminary Discourse, all notes and note
 * markers (Rodwell's digits "RECITE3", Sale's letters "corruptlyk", matched against each sura's/chapter's own note list
 * in order), and the Bismillah heading of each sura except sura 1, where Pickthall (and the Hafs count) number it 1:1.
 * Sale's small capitals (GOD, LORD) and Rodwell's large-type title words (RECITE, CLOTS OF BLOOD) are set in normal case.
 *
 * Writes data/texts/quran/{rodwell,sale}/quran/<sura>.json and an alignment report for scripts/check-quran-pd.ts at
 * data/raw/quran-pd/alignment.json.
 */
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { chapterSchema } from "../src/lib/schema";

const ROOT = path.resolve(__dirname, "..");
const RAW = path.join(ROOT, "data", "raw");
const OUT = path.join(ROOT, "data", "texts", "quran");

type Verse = { v: string; t: string; to?: string; n?: string };
/** One source verse: its text and its own number in the translator's count. */
type Unit = { t: string; own: number };
type Sura = { sura: number; title?: string; units: Unit[]; printed?: number; marks?: { own: number; at: number }[] };

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 };
const roman = (r: string) => [...r.toUpperCase()].reduce((acc, c, i, a) => (ROMAN[c] < (ROMAN[a[i + 1]] ?? 0) ? acc - ROMAN[c] : acc + ROMAN[c]), 0);

const tidy = (s: string) =>
  s
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?)\]])/g, "$1")
    .replace(/([([])\s+/g, "$1")
    .trim();

// ───────────────────────────────────────────── vocabulary ─────────────────────────────────────────────

let english: Map<string, number>;
/** Modern English word frequencies (Zipf) plus the KJV's and Pickthall's words. */
async function loadVocab() {
  english = new Map(Object.entries(JSON.parse(await readFile(path.join(ROOT, "data", "words", "freq-en.json"), "utf8")) as Record<string, number>));
  const add = (t: string) => {
    for (const m of t.matchAll(/[A-Za-z]+/g)) {
      const w = m[0].toLowerCase();
      if (!english.has(w)) english.set(w, 3);
    }
  };
  for (const dir of [path.join(ROOT, "data", "texts", "bible", "kjv"), path.join(OUT, "pickthall")])
    for (const book of await readdir(dir)) {
      if (book.endsWith(".json")) continue;
      for (const f of await readdir(path.join(dir, book))) add(JSON.parse(await readFile(path.join(dir, book, f), "utf8")).verses.map((x: { t: string }) => x.t).join(" "));
    }
}
const known = (w: string) => english.has(w.toLowerCase());

/** All-capital words → normal case: capitalised where the text itself mostly writes the word so (names), else lower. */
function makeCaser(body: string) {
  const cap = new Map<string, [number, number]>();
  for (const m of body.matchAll(/\b[A-Za-z][a-z]+\b/g)) {
    const w = m[0].toLowerCase();
    const e = cap.get(w) ?? [0, 0];
    e[/^[A-Z]/.test(m[0]) ? 0 : 1]++;
    cap.set(w, e);
  }
  const fixed: Record<string, string> = { god: "God", lord: "Lord", koran: "Koran", allah: "Allah" };
  return (t: string) => {
    let out = t.replace(/\b[A-Z][A-Z]+(?:'S\b)?/g, (w: string, at: number) => {
      if (/^(I|O|A|L|M|R|S|K|H|T|N|Y|II|III|IV)$/.test(w)) return w;
      const lw = w.toLowerCase();
      const base = lw.replace(/'s$/, "");
      const fix = fixed[base];
      if (fix) return fix + lw.slice(base.length);
      const [c, l] = cap.get(base) ?? [0, 0];
      const word = c > l ? lw[0].toUpperCase() + lw.slice(1) : lw;
      // at the start of the verse or of a sentence
      return at === 0 || /[.!?]["”’']?\s+$|^["“‘'(]+$/.test(t.slice(Math.max(0, at - 3), at)) ? word[0].toUpperCase() + word.slice(1) : word;
    });
    // "O ye UNBELIEVERS" leaves "O ye unbelievers"; a verse's first letter is a capital
    out = out.replace(/^([“"‘'(]*)([a-z])/, (_, a: string, b: string) => a + b.toUpperCase());
    return out;
  };
}

// ───────────────────────────────────────────── Rodwell ─────────────────────────────────────────────

async function rodwell(log: string[]): Promise<Sura[]> {
  // Latin-1 with a few Windows-1252 quotes and dashes
  const CP: Record<string, string> = { "\x82": ",", "\x89": "‰", "\x8b": "‹", "\x8c": "Œ", "\x91": "‘", "\x92": "’", "\x93": "“", "\x94": "”" };
  const raw = (await readFile(path.join(RAW, "quran-rodwell", "2800.txt"), "latin1")).replace(/\r\n/g, "\n").replace(/[\x80-\x9f]/g, (c) => CP[c] ?? c);
  const end = raw.indexOf("*** END OF THE PROJECT GUTENBERG");
  const body = raw.slice(raw.search(/^SURA/m), end);
  const blocks = body.split(/^(?=SURA)/m);
  const caseOf = makeCaser(body.replace(/^SURA.*$/gm, ""));
  const out: Sura[] = [];
  for (const b of blocks) {
    const [head, ...rest] = b.split("\n");
    const m = /^SURA\d*[\s-]+([IVXLC]+)\.\d*\s*-?\s*(.*?)\s*\[[IVXLC]+\.\]\s*$/.exec(head);
    if (!m) throw new Error(`Rodwell: bad sura heading ${head}`);
    const sura = roman(m[1]);
    let text = rest.join("\n");
    // 55:50 and its refrain are missing from the transcription (Rodwell: "In each two fountains flowing: Which, etc.").
    if (sura === 55) {
      const at = "With o'erbranching trees in each:\n\nWhich, etc.\n";
      if (!text.includes(at)) throw new Error("Rodwell 55: anchor for 55:50 not found");
      text = text.replace(at, `${at}\nIn each two fountains flowing:\n\nWhich, etc.\n`);
    }
    const sep = text.search(/^_{5,}/m);
    // the sura's notes, numbered 1, 2, 3… (a line starting with the next number)
    const labels: number[] = [];
    if (sep >= 0) {
      for (const l of text.slice(sep).split("\n")) {
        const nm = /^(\d+)\s/.exec(l);
        if (nm && Number(nm[1]) === labels.length + 1) labels.push(Number(nm[1]));
      }
      text = text.slice(0, sep);
    }
    const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    const place = paras.shift()!;
    const pm = /([\dI]+)\s+Vers[eu]s/i.exec(place.replace(/-(?=[I\d])/, " "));
    if (!/^(MECCA|MEDINA)/i.test(place) || !pm) throw new Error(`Rodwell ${sura}: place line ${place}`);
    const printed = Number(pm[1].replace(/I/g, "1")); // "III Verses" is a misprint of 111
    if (/^In the Name of God/i.test(paras[0])) {
      const bism = paras.shift()!;
      if (sura === 1) paras.unshift(bism.replace(/\d+$/, "") + ".");
    } else if (sura !== 9) log.push(`rodwell ${sura}: no Bismillah line`);
    // Note markers, in order: digits glued to a word or punctuation ("RECITE3", "astray.3") or standing alone
    // ("those 24 who"); the heading's own marker ("SURA1") is not in the text, so a number may be skipped.
    let joined = paras.map((p, k) => `\u0001${k}\u0001 ${tidy(p.replace(/\n/g, " "))}`).join(" ");
    let pos = 0;
    let missed = 0;
    for (const lab of labels) {
      const re = new RegExp(`(?<=[A-Za-z.,;:!?'")\\]-])${lab}(?=[^\\d]|$)|(?<=[A-Za-z.,;:!?'")\\]-]) ${lab}(?= [a-z]|[.,;:!?)]|$)(?! (years|days|months|nights|thousand|hundred|times|men|cubits))`, "g");
      re.lastIndex = pos;
      const mm = re.exec(joined);
      if (mm && mm.index - pos < 6000) {
        joined = joined.slice(0, mm.index) + joined.slice(mm.index + mm[0].length);
        pos = mm.index;
      } else missed++;
    }
    if (missed > 1) log.push(`rodwell ${sura}: ${missed} of ${labels.length} note markers not found`);
    const units = joined.split(/\u0001\d+\u0001/).slice(1).map((p, i) => {
      let t = tidy(p);
      // any marker left glued to a word or to punctuation
      t = t.replace(/(?<=[A-Za-z.,;:!?'"”’)\]-])\d{1,3}(?=[\s.,;:!?'")\]-]|$)/g, "");
      t = t.replace(/(?<=[A-Za-z]);-|:-|,-/g, (s) => s[0] + "—").replace(/(?<=[a-z!?.,;:])-(?=\s|$)/g, "—");
      return { t: tidy(caseOf(t)), own: sura === 1 ? i : i + 1 };
    });
    if (/\d/.test(units.map((u) => u.t).join(" "))) for (const u of units) if (/\d/.test(u.t)) log.push(`rodwell ${sura}: digit left: ${u.t.slice(0, 120)}`);
    const count = sura === 1 ? units.length - 1 : units.length;
    if (count !== printed) log.push(`rodwell ${sura}: ${count} paragraphs, ${printed} printed verses`);
    const title = tidy(m[2].replace(/\d+$/, "").replace(/[.\s]+$/, ""));
    out.push({ sura, title: title ? titleCase(title) : undefined, units, printed });
  }
  return out.sort((a, b) => a.sura - b.sura);
}

const SMALL = new Set(["of", "or", "the", "and", "in", "to", "a", "an", "on", "at", "by", "with", "who", "from"]);
const titleCase = (s: string) =>
  s
    .toLowerCase()
    .split(" ")
    .map((w, i) => (i > 0 && SMALL.has(w) ? w : w.replace(/^(["'‘“(]*)([a-z])/, (_, a: string, b: string) => a + b.toUpperCase())))
    .join(" ");

// ───────────────────────────────────────────── Sale ─────────────────────────────────────────────

async function sale(log: string[]): Promise<Sura[]> {
  const raw = (await readFile(path.join(RAW, "quran-sale", "7440.txt"), "latin1")).replace(/\r\n/g, "\n");
  const start = raw.search(/^AL KORAN\.\s*$/m);
  const end = raw.indexOf("*** END OF THE PROJECT GUTENBERG");
  const body = raw.slice(start, end);
  const chapters = body.split(/^(?=[ \t]*CHAPTER [IVXLC]+\.?[ \t]*$)/m).slice(1);
  const out: Sura[] = [];
  const allVerse: string[] = [];
  const parsed: { sura: number; title?: string; units: string[]; labels: { lab: string; at: number }[]; marks: { own: number; at: number }[]; bism?: string; ent: string }[] = [];
  for (const c of chapters) {
    const lines = c.split("\n");
    const sura = roman(/^\s*CHAPTER ([IVXLC]+)/.exec(lines[0])![1]);
    let i = 1;
    while (i < lines.length && !lines[i].trim()) i++;
    // "ENTITLED, THE COW;d REVEALED PARTLY AT MECCA, AND PARTLY AT MEDINA." (may wrap)
    let ent = "";
    while (i < lines.length && lines[i].trim()) ent += " " + lines[i++].trim();
    const em = /ENTITLED,?\s*(.*?)(?:[;:]|,?\s+REVEALED\b|\s+WHERE\b|\.?\s*$)/.exec(ent);
    if (!/ENTITLED/.test(ent)) throw new Error(`Sale ${sura}: no ENTITLED line`);
    const title = em ? titleCase(em[1].replace(/(?<=[A-Z'.,])[a-z]+$/, "").replace(/[;,:.\s]+$/, "")).replace(/\bGod'S\b/, "God's").replace(/^((?:[A-Z]\. )*[A-Z])$/, "$1.") : undefined;
    let bism: string | undefined;
    const units: string[] = [];
    const labels: { lab: string; at: number }[] = [];
    const marks: { own: number; at: number }[] = [];
    let mode: "verse" | "note" | "none" = "none";
    let blank = false;
    for (; i < lines.length; i++) {
      const l = lines[i];
      if (!l.trim()) {
        blank = true;
        continue;
      }
      if (/^\s*_{3,}\s*$/.test(l) || /^\s*AL KORAN\.?\s*$/.test(l)) {
        mode = "none";
        continue;
      }
      if (/^IN THE NAME OF THE MOST MERCIFUL GOD/.test(l)) {
        bism = l.trim();
        mode = "none";
        blank = false;
        continue;
      }
      const vm = /^(?: {5}|(\d+)\t)(?=\S)(.*)$/.exec(l);
      if (/^\t/.test(l)) {
        mode = "note";
        const lm = /^\t([a-z]{1,2})\s{2}/.exec(l);
        if (lm) labels.push({ lab: lm[1], at: units.length });
      } else if (vm) {
        units.push(vm[2]);
        if (vm[1]) marks.push({ own: Number(vm[1]), at: units.length });
        mode = "verse";
      } else if (/^\s*\d+ {2}/.test(l) || blank) {
        // source references, or (after a blank line) a note continued from the page before: never verse text
        mode = "note";
      } else if (mode === "verse") units[units.length - 1] += "\n" + l;
      else if (mode === "none") log.push(`sale ${sura}: stray line ${l.slice(0, 80)}`);
      blank = false;
    }
    // a misprint in the transcription (112:3; Sale 1734: "He begetteth not")
    if (sura === 112) units[2] = units[2].replace(/^be begetteth/, "He begetteth");
    for (let k = 0; k < units.length; k++) units[k] = units[k].replace(/Israeli/g, "Israel"); // 2:40, a stray letter
    for (let k = 0; k < units.length; k++)
      units[k] = units[k]
        // note letters on names that occur only here (15:78, 30:41, 37:123)
        .replace(/\bMidianf\b/, "Midian")
        .replace(/\bCorruptiong\b/, "Corruption")
        .replace(/\bEliasz\b/, "Elias")
        .replace(/(?<=[a-z])-[ \t]*\n[ \t]*(?=[a-z])/g, "-"); // a compound split at a line end ("self-\nsufficient")
    for (const u of units) allVerse.push(u);
    parsed.push({ sura, title, units, labels, marks, bism, ent });
  }
  const caseOf = makeCaser(allVerse.join(" "));
  // token counts over all of Sale's verse text, to tell "corruptlyk" (once) from real words
  const freq = new Map<string, number>();
  for (const m of allVerse.join(" ").matchAll(/[A-Za-z]+/g)) freq.set(m[0].toLowerCase(), (freq.get(m[0].toLowerCase()) ?? 0) + 1);
  const capFreq = new Map<string, number>(); // capitalised tokens as written (names)
  for (const m of allVerse.join(" ").matchAll(/\b[A-Z][a-z]+\b/g)) capFreq.set(m[0], (capFreq.get(m[0]) ?? 0) + 1);
  let stripped = 0;
  let missed = 0;
  for (const p of parsed) {
    // Remove the note markers in order: each chapter's notes are lettered a, b, c… (several runs).
    // the title line carries the first note marker or two; it is searched too, then dropped
    let text = p.ent + " " + p.units.map((u, k) => `\u0001${k}\u0001 ${u.replace(/\n/g, " ")}`).join(" ");
    let pos = 0;
    const unmatched: string[] = [];
    // A note is printed at the foot of the page after the verses it annotates: its marker lies between the start of
    // the verse before the previous page's notes and the end of the last verse before its own note.
    const unitAt = (k: number) => (k <= 0 ? 0 : k >= p.units.length ? text.length : text.indexOf(`\u0001${k}\u0001`));
    let blockAt = -1;
    let prevAt = 0;
    for (const { lab, at } of p.labels) {
      if (at !== blockAt) {
        prevAt = blockAt < 0 ? 0 : blockAt;
        blockAt = at;
      }
      const winStart = unitAt(prevAt - 1);
      const winEnd = unitAt(at);
      if (pos < winStart || pos > winEnd) pos = winStart;
      const re = new RegExp(`(?<=[A-Za-z.,;:!?'")\\]])${lab}(?=[\\s.,;:!?'")\\]\\u0001]|$)`, "g");
      re.lastIndex = pos;
      let found = -1;
      let mm: RegExpExecArray | null;
      while ((mm = re.exec(text))) {
        if (mm.index >= winEnd) break;
        const before = /([A-Za-z]+)$/.exec(text.slice(0, mm.index))?.[1] ?? "";
        const prev = text[mm.index - 1];
        if (prev === "'") continue; // "God's", "don't": an apostrophe, not a marker after a closing quote
        if (/[.,;:!?")\]]/.test(prev)) {
          found = mm.index;
          break;
        }
        const whole = (before + lab).toLowerCase();
        const stem = before.toLowerCase();
        const stemOk = known(stem) || (freq.get(stem) ?? 0) >= 1;
        const wholeRare = (freq.get(whole) ?? 0) <= 2 && !(english.get(whole)! >= 2.5);
        if (/^[A-Z]{2,}$/.test(before) || (stemOk && wholeRare && !/^[A-Z][a-z]/.test(before))) {
          found = mm.index;
          break;
        }
      }
      if (found >= 0) {
        text = text.slice(0, found) + text.slice(found + lab.length);
        pos = found;
        stripped++;
      } else {
        unmatched.push(lab);
      }
    }
    // Second pass for the markers the in-order search lost (its place in the sequence was taken by a false match or
    // the marker sits in a note): an unknown word that is a known word plus one of this chapter's unmatched letters.
    // Not "s" or "y", nor "d"/"r"/"n" after "e" (plurals and inflections: "belongs", "wider", "risen").
    for (const lab of [...unmatched]) {
      const re = new RegExp(`\\b([A-Za-z]{3,})${lab}\\b`, "g");
      let done = false;
      text = text.replace(re, (all, stem: string) => {
        if (done || /^[A-Z][a-z]/.test(stem) || lab === "s" || lab === "y" || (/e$/.test(stem) && /^[drn]$/.test(lab))) return all;
        const whole = all.toLowerCase();
        if (known(whole) || (freq.get(whole) ?? 0) > 2) return all;
        if (!(known(stem) || (freq.get(stem.toLowerCase()) ?? 0) >= 3)) return all;
        done = true;
        return stem;
      });
      if (done) {
        stripped++;
        unmatched.splice(unmatched.indexOf(lab), 1);
      }
    }
    // Last pass: any word found nowhere else that is a known word plus one letter ("councilr", "SWEARn"); some notes
    // are printed a page later, in the next chapter, so the chapter's own list can't account for every marker.
    text = text.replace(/\b([A-Za-z]{3,})([a-z])\b/g, (all, stem: string, lab: string) => {
      if (lab === "s" || lab === "y" || (/e$/i.test(stem) && /^[drn]$/.test(lab))) return all;
      if (/^[A-Z]+$/.test(stem) && stem.length >= 2) {
        stripped++;
        return stem;
      }
      // A name with a marker glued on ("Abrahami", "Pharaohd", "Thamude"): the name is common, the glued form unique.
      if (/^[A-Z][a-z]{3,}$/.test(stem) && (freq.get(all.toLowerCase()) ?? 0) <= 2 && (capFreq.get(stem) ?? 0) >= 2 && !known(all.toLowerCase())) {
        log.push(`sale ${p.sura}: last pass "${all}" → "${stem}"`);
        stripped++;
        return stem;
      }
      if (/^[A-Z]/.test(stem) || (lab === "t" && /es$/.test(stem))) return all; // names ("Safa", "Irem"), "humblest"
      const whole = all.toLowerCase();
      if (known(whole) || (freq.get(whole) ?? 0) > 2) return all;
      const ls = stem.toLowerCase();
      if (!(known(ls) || known(ls.replace(/e?s$/, "")) || (freq.get(ls) ?? 0) >= 3)) return all;
      log.push(`sale ${p.sura}: last pass "${all}" → "${stem}"`);
      stripped++;
      return stem;
    });
    if (unmatched.length) log.push(`sale ${p.sura}: ${unmatched.length} of ${p.labels.length} note markers not found (${unmatched.join(" ")})`);
    missed += unmatched.length;
    const units = text
      .split(/\u0001\d+\u0001/)
      .slice(1)
      // Note letters left glued to punctuation ("rotten?a", "tree,b", "gardens:q", "green.r").
      .map((t) => t.replace(/(?<=[A-Za-z][?,:;.!)])[a-z]{1,2}(?=[\s"”’]|$)/g, ""))
      .map((t) => tidy(caseOf(tidy(t))));
    if (p.sura === 1 && p.bism) units.unshift("In the name of the most merciful God.");
    for (const mk of p.marks) if (mk.own !== mk.at) log.push(`sale ${p.sura}: printed verse ${mk.own} is our verse ${mk.at}`);
    // Sale's own numbers: our count, re-synchronised at each number he prints (every tenth verse), since in a few
    // chapters two of his verses run together in the transcription.
    const shift = p.sura === 1 ? 1 : 0;
    let offset = 0;
    const own = units.map((_, k) => {
      const mk = p.marks.find((m) => m.at === k + 1 - shift);
      if (mk) offset = mk.own - mk.at;
      return k + 1 - shift + offset;
    });
    out.push({ sura: p.sura, title: p.title, units: units.map((t, k) => ({ t, own: own[k] })), marks: p.marks });
  }
  log.push(`sale: ${stripped} note markers removed, ${missed} not found`);
  return out.sort((a, b) => a.sura - b.sura);
}

// ───────────────────────────────────────────── alignment ─────────────────────────────────────────────

const STOP = new Set(
  "the and of to that in he is it for they which was with them his be as not have unto ye thou thee thy who are but will shall we our from by on all their there this when him what or then hath were those an i me my if had at your you so do one no nor say said verily lo did us these such any into upon would should may can her she its out up been o thine yea also every more than men man after before let make made doth hast art come came".split(
    " ",
  ),
);
const stem = (w: string) => {
  w = w.toLowerCase();
  if (w === "allah") w = "god";
  w = w.replace(/(eth|est|ing|ed|es|s|ly)$/, "");
  return w.slice(0, 6);
};
const bag = (t: string) => new Set([...t.matchAll(/[A-Za-z]+/g)].map((m) => m[0]).filter((w) => w.length > 2 && !STOP.has(w.toLowerCase())).map(stem));

function dice(a: Set<string>, b: Set<string>) {
  if (!a.size || !b.size) return 0;
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return (2 * n) / (a.size + b.size);
}

// standard normal tail
function pnorm(z: number) {
  const t = 1 / (1 + 0.2316419 * z);
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  return d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
}
const BEADS: [number, number, number][] = [
  [1, 1, 0.8],
  [1, 2, 0.07],
  [2, 1, 0.07],
  [1, 3, 0.012],
  [3, 1, 0.012],
  [2, 2, 0.01],
  [2, 3, 0.002],
  [3, 2, 0.002],
  [1, 4, 0.002],
  [4, 1, 0.002],
];

type Bead = { a: number; b: number; i: number; j: number; lex: number };

function align(src: Unit[], ref: { v: string; t: string }[]): Bead[] {
  const m = src.length;
  const n = ref.length;
  // Sura 55's refrain ("Which then of the bounties of your Lord will ye twain deny?"), which Rodwell shortens to
  // "Which, etc.": counted at its full length and matched as one token, so each refrain finds its own ayah.
  const srcRefrain = (t: string) => /^Which(,? etc\.|,? then of the bounties)/.test(t);
  const refRefrain = (t: string) => /^Which is it, of the favours of your Lord/.test(t);
  const sl = src.map((u) => (srcRefrain(u.t) ? 58 : u.t.length));
  const rl = ref.map((r) => r.t.length);
  const c = rl.reduce((x, y) => x + y, 0) / Math.max(1, sl.reduce((x, y) => x + y, 0));
  const sb = src.map((u) => (srcRefrain(u.t) ? new Set(["\u0001refrain"]) : bag(u.t)));
  const rb = ref.map((r) => (refRefrain(r.t) ? new Set(["\u0001refrain"]) : bag(r.t)));
  const cost = Array.from({ length: m + 1 }, () => new Float64Array(n + 1).fill(Infinity));
  const back: (Bead | undefined)[][] = Array.from({ length: m + 1 }, () => new Array(n + 1));
  cost[0][0] = 0;
  const S2 = 6.8;
  const W = 6; // weight of the lexical score
  for (let i = 0; i <= m; i++)
    for (let j = 0; j <= n; j++) {
      if (cost[i][j] === Infinity) continue;
      for (const [a, b, p] of BEADS) {
        if (i + a > m || j + b > n) continue;
        let ls = 0;
        let lr = 0;
        const A = new Set<string>();
        const B = new Set<string>();
        for (let k = 0; k < a; k++) {
          ls += sl[i + k];
          for (const x of sb[i + k]) A.add(x);
        }
        for (let k = 0; k < b; k++) {
          lr += rl[j + k];
          for (const x of rb[j + k]) B.add(x);
        }
        const mean = (ls * c + lr) / 2;
        const delta = (lr - ls * c) / Math.sqrt(S2 * Math.max(mean, 1));
        const lenCost = -Math.log(Math.max(1e-12, 2 * pnorm(Math.abs(delta))));
        const lex = dice(A, B);
        const total = cost[i][j] + lenCost - Math.log(p) - W * lex;
        if (total < cost[i + a][j + b]) {
          cost[i + a][j + b] = total;
          back[i + a][j + b] = { a, b, i, j, lex };
        }
      }
    }
  if (cost[m][n] === Infinity) throw new Error("no alignment");
  const beads: Bead[] = [];
  for (let i = m, j = n; i > 0 || j > 0; ) {
    const bd = back[i][j]!;
    beads.push(bd);
    i = bd.i;
    j = bd.j;
  }
  return beads.reverse();
}

// ───────────────────────────────────────────── output ─────────────────────────────────────────────

async function build(version: "rodwell" | "sale", suras: Sura[], report: Record<string, unknown>, log: string[]) {
  if (suras.length !== 114) throw new Error(`${version}: ${suras.length} suras`);
  await rm(path.join(OUT, version), { recursive: true, force: true });
  const dir = path.join(OUT, version, "quran");
  await mkdir(dir, { recursive: true });
  const stats: { sura: number; beads: { a: number; b: number; v: string; to?: string; lex: number; own: string }[] }[] = [];
  let cells = 0;
  for (const s of suras) {
    const ref = JSON.parse(await readFile(path.join(OUT, "pickthall", "quran", `${s.sura}.json`), "utf8")).verses as { v: string; t: string }[];
    const beads = align(s.units, ref);
    // Own numbers only where the translator's count is trustworthy: Rodwell, when his count matches his header. Not Sale
    // (review, Dec 1): the 1734 edition printed no verse numbers; the transcription's every-tenth numbers are later.
    const ownOk = version === "rodwell" && s.units.length - (s.sura === 1 ? 1 : 0) === s.printed;
    const verses: Verse[] = beads.map((bd) => {
      const t = s.units
        .slice(bd.i, bd.i + bd.a)
        .map((u) => u.t)
        .join(" ");
      const v = ref[bd.j].v;
      const to = bd.b > 1 ? ref[bd.j + bd.b - 1].v : undefined;
      const o1 = s.units[bd.i].own;
      const o2 = s.units[bd.i + bd.a - 1].own;
      const own = o1 === o2 ? String(o1) : `${o1}–${o2}`;
      const canon = to ? `${v}–${to}` : v;
      const cell: Verse = { v, t, ...(to ? { to } : {}) };
      if (ownOk && own !== canon && o1 > 0) cell.n = own;
      return cell;
    });
    const data = chapterSchema.parse({ work: "quran", version, book: "quran", chapter: s.sura, ...(s.title ? { title: s.title } : {}), verses });
    const head = { work: "quran", version, book: "quran", chapter: s.sura, ...(data.title ? { title: data.title } : {}) };
    await writeFile(path.join(dir, `${s.sura}.json`), `${JSON.stringify(head).slice(0, -1)},"verses":[\n${data.verses.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
    cells += verses.length;
    stats.push({
      sura: s.sura,
      beads: beads.map((bd, k) => ({ a: bd.a, b: bd.b, v: verses[k].v, ...(verses[k].to ? { to: verses[k].to } : {}), lex: Math.round(bd.lex * 100) / 100, own: `${s.units[bd.i].own}${bd.a > 1 ? "–" + s.units[bd.i + bd.a - 1].own : ""}` })),
    });
  }
  const all = stats.flatMap((s) => s.beads);
  const one = all.filter((b) => b.a === 1 && b.b === 1).length;
  console.log(`quran/${version}: 114 suras, ${cells} cells, ${suras.reduce((x, s) => x + s.units.length, 0)} source verses; 1-1 beads ${((100 * one) / all.length).toFixed(1)}%, mean lexical ${(all.reduce((x, b) => x + b.lex, 0) / all.length).toFixed(3)}`);
  report[version] = { units: Object.fromEntries(suras.map((s) => [s.sura, s.units.map((u) => u.t)])), stats };
  void log;
}

async function main() {
  const which = process.argv[2];
  await loadVocab();
  const log: string[] = [];
  const reportFile = path.join(RAW, "quran-pd", "alignment.json");
  await mkdir(path.dirname(reportFile), { recursive: true });
  let report: Record<string, unknown> = {};
  try {
    report = JSON.parse(await readFile(reportFile, "utf8"));
  } catch {}
  if (!which || which === "rodwell") await build("rodwell", await rodwell(log), report, log);
  if (!which || which === "sale") await build("sale", await sale(log), report, log);
  await writeFile(reportFile, JSON.stringify(report));
  await writeFile(path.join(RAW, "quran-pd", "import-log.txt"), log.join("\n") + "\n");
  console.log(`${log.length} log lines → data/raw/quran-pd/import-log.txt`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
