/**
 * Gap list, batch 6 (docs/missing-texts-gap-list.md): public-domain texts from traditions the site holds thinly.
 *
 *   npx tsx scripts/import-gap-6.ts                (all)
 *   npx tsx scripts/import-gap-6.ts plotinus3      (some)
 *
 *   plotinus3 Plotinus, the Third Ennead (Stephen MacKenna, "Plotinus: Psychic and Physical Treatises; comprising the
 *             Second and Third Enneads", London: Philip Lee Warner, publisher to the Medici Society, 1921): the nine
 *             tractates of the Third Ennead (printed first in the volume, pp. 1-142), each verse one of MacKenna's
 *             numbered sections, his paragraphs kept inside it. Built as the Second Ennead is in scripts/import-gap-5.ts.
 *             Base: archive.org's OCR of the scan plotinuspsychicp00plotuoft, from its djvu.xml; each word settled by
 *             a vote of the OCR of two other scans of the 1921 printing; then every section read in full on the page
 *             images (PLOTINUS3_READ). The Second Ennead, the contents and the footnotes are left out.
 *   sallustius
 *             Sallustius, "On the Gods and the World" (Gilbert Murray's translation, the appendix to his "Four Stages of
 *             Greek Religion", New York: Columbia University Press, 1912, pp. 187-214): the 21 chapters, each chapter
 *             one chapter here under Murray's heading, each verse one printed paragraph. Base: archive.org's OCR of the
 *             scan fourstagesofgree00murruoft, from its djvu.xml; each word settled by a vote of the OCR of three other
 *             scans of the 1912 printing; then every paragraph read in full on the page images (SALLUSTIUS_READ).
 *             Murray's introduction and essays, the footnotes (with their Greek) and the note figures are left out.
 *
 * Raw downloads: data/raw/gap-6/ (scans/: the OCR files and base PDF; img/<key>/pNNN.png: the page images the readers
 * used; <name>-doubts.txt and <name>-text.tsv: what the readers worked from). The prints' own misprints are kept as
 * printed; only the OCR's departures from the print are corrected, and damaged type is read as intended (listed in the
 * READ tables).
 * → data/texts/<work>/<version>/<book>/<n>.json
 */
import { writeFileSync } from "node:fs";
import { rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { cached, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { englishVocab, keyOf } from "./lib/ocr-merge";
import { djvuLines, hyphenRule, lineWords, quotes, settle, tokens, type DLine, type Witness } from "./lib/ocr-settle";

const RAW = "gap-6";
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const rightOf = (l: DLine) => Math.max(...l.boxes.map((b) => b[2]));
type Chapter = { title: string; verses: Verse[]; note?: string };

/** The hard checks every verse must pass before it is written. */
function check(where: string, t: string, oddQuotesOk = false) {
  if (/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\ufeff\ufffd]/.test(t)) throw new Error(`${where}: control or stray character: ${JSON.stringify(t.slice(0, 120))}`);
  if (!oddQuotesOk && (t.match(/"/g) ?? []).length % 2) throw new Error(`${where}: unbalanced double quotation marks: ${t.slice(0, 160)}`);
  if (!oddQuotesOk && /[“”]/.test(t) && (t.match(/“/g) ?? []).length !== (t.match(/”/g) ?? []).length) throw new Error(`${where}: unbalanced curly double quotation marks: ${t.slice(0, 160)}`);
  if (/\[\d+\]|_|\{\{|<\/?[a-z]+(?:\s+[a-z-]+=|\s*\/?>)|&[a-z]+;|\^|¶/.test(t)) throw new Error(`${where}: markup left: ${t.slice(0, 120)}`);
  // note figures left glued to a word or a stop
  if (/[a-z][,;:.!?'"]?\d|\d[a-z]/i.test(t.replace(/\b\d+(?:st|nd|rd|th)\b/g, ""))) throw new Error(`${where}: a figure stuck to a word (a note mark?): ${t.slice(0, 160)}`);
  // (one blank line inside a verse is allowed: a paragraph break inside a section)
  // (the print's spaced points of omission, ". . .", are not a stop set apart)
  if (/ {2}|^\s|\s$| [,;:.!?]|\n\n\n|^\n|\n$| \n|\n /.test(t.replace(/ ?\.(?: \.)+(?: (?=[,;:.]))?/g, "."))) throw new Error(`${where}: spacing: ${JSON.stringify(t.slice(0, 120))}`);
}

async function writeBook(work: string, version: string, book: string, chapters: Chapter[], expect?: number, oddQuotes = new Set<string>()) {
  if (expect !== undefined && chapters.length !== expect) throw new Error(`${work}/${book}: ${chapters.length} chapters, expected ${expect}`);
  for (const [i, c] of chapters.entries()) {
    if (!c.verses.length) throw new Error(`${work}/${book} ${i + 1}: empty`);
    for (const v of c.verses) check(`${work}/${book} ${i + 1}:${v.v}`, v.t, oddQuotes.has(`${i + 1}:${v.v}`));
  }
  // the allow-list must itself be true: every verse in it really is unbalanced
  for (const k of oddQuotes) {
    const [c, v] = k.split(":").map(Number);
    const x = chapters[c - 1]?.verses.find((y) => +y.v === v);
    if (!x || (x.t.match(/"/g) ?? []).length % 2 === 0) throw new Error(`${work}/${book} ${k}: listed as unbalanced in the print, but it is not`);
  }
  for (const [i, c] of chapters.entries()) await writeChapter(work, version, book, i + 1, c.verses, c.note, c.title);
  const words = chapters.reduce((n, c) => n + c.verses.reduce((m, v) => m + v.t.split(/\s+/).length, 0), 0);
  console.log(`${work.padEnd(22)} ${version.padEnd(18)} ${book.padEnd(20)} ${String(chapters.length).padStart(3)} chapters ${String(chapters.reduce((n, c) => n + c.verses.length, 0)).padStart(5)} verses ${String(words).padStart(7)} words`);
}

// ───────────────────────────── scans ─────────────────────────────

const iaUrl = (id: string, file: string) => `https://archive.org/download/${id}/${encodeURIComponent(file)}`;
const iaText = (id: string, file: string) => cached(`${RAW}/scans`, `${id}.txt`, iaUrl(id, file)).then((t) => t.replace(/\r/g, ""));
const iaXml = (id: string, file: string) => cached(`${RAW}/scans`, `${id}_djvu.xml`, iaUrl(id, file));
const rawPath = (...p: string[]) => path.join(ROOT, "data", "raw", RAW, ...p);

/** A line of the base reading that belongs to a verse: its key, and what joins it to the line before in that verse. */
type VLine = DLine & { key: string; sep?: string };

/** The base's lines settled word by word by the witnesses (scripts/lib/ocr-settle.ts); the unsettled → <name>-doubts.txt. */
async function settleLines(name: string, lines: VLine[], wits: { id: string; file: string; weight?: number; text?: string }[], lostHyphens = false) {
  const vocab = await englishVocab();
  const wtexts = await Promise.all(wits.map((w) => w.text ?? iaText(w.id, w.file)));
  if (lostHyphens) {
    // a word broken at a line's end whose hyphen the base OCR lost ("Unku" / "lunkulu"): put back where the joined
    // word stands whole in a witness or the dictionary
    const whole = new Set(wtexts.flatMap((t) => t.replace(/([A-Za-z])[-‐¬]\s*\n\s*(?=[a-z])/g, "$1").split(/\s+/).map(keyOf)));
    let n = 0;
    lines = lines.map((l, i) => {
      const nx = lines[i + 1];
      const a = /([A-Za-z]+)$/.exec(l.t)?.[1];
      const b = nx && nx.key === l.key ? /^([a-z]+)/.exec(nx.t)?.[1] : undefined;
      if (!a || !b || /[-‐¬]$/.test(l.t)) return l;
      const j = keyOf(a + b);
      if (whole.has(j) || (vocab.has(j) && !(vocab.has(keyOf(a)) && vocab.has(keyOf(b))))) {
        n++;
        return { ...l, t: `${l.t}-` };
      }
      return l;
    });
    console.log(`${name}: ${n} lost line-end hyphens put back`);
  }
  const join = hyphenRule(lines.map((l) => l.t).join("\n"), wtexts, vocab);
  const words = lineWords(lines.map((l) => ({ t: l.t, kind: l.key })), join);
  const witnesses: Witness[] = wits.map((w, k) => ({ name: w.id, words: tokens(wtexts[k], join), weight: w.weight }));
  const r = settle(words.map((x) => x.w), words.map((x) => lines[x.line].page), witnesses, vocab);
  console.log(`${name}: ${words.length} words; ${r.changed} settled by the vote, ${r.added} put in, ${r.dropped} left out, ${r.doubts.length} doubts`);
  const around = (i: number) => words.slice(Math.max(0, i - 5), i + 6).map((x, k) => (k === Math.min(5, i) ? `[${x.w}]` : x.w)).join(" ");
  await writeFile(
    rawPath(`${name}-doubts.txt`),
    r.doubts.map((d) => `${lines[words[d.at].line].key}\tpdf ${lines[words[d.at].line].page}\t${d.kind}\t${d.base} → ${d.chosen || "(left out)"}\t(${d.readings.join(" | ")})\t${around(d.at)}`).join("\n") + "\n",
  );
  const out = lines.map(() => [] as string[]);
  words.forEach((x, i) => out[x.line].push(...r.out[i]));
  return lines.map((l, i) => ({ ...l, t: out[i].join(" ").replace(/ +([,;:.!?])/g, "$1").trim() }));
}

/** Settled lines → verses (each line joined to the one before by its sep), with the pages each verse stands on. */
function gather(settled: VLine[], tidy: (t: string) => string) {
  const verses = new Map<string, string>();
  const pages = new Map<string, number[]>();
  for (const l of settled) {
    if (!l.t) continue;
    verses.set(l.key, verses.has(l.key) ? `${verses.get(l.key)}${l.sep ?? " "}${l.t}` : l.t);
    pages.set(l.key, [...(pages.get(l.key) ?? []), l.page]);
  }
  // a section or stanza number the vote put in from a witness, at a paragraph's end (the readers check every verse)
  let cut = 0;
  for (const [k, t] of verses)
    verses.set(
      k,
      tidy(t)
        .split("\n\n")
        .map((x) => x.replace(/ [\dIl]{1,2}[.,;:]$/, () => (cut++, "")))
        .join("\n\n"),
    );
  if (cut) console.log(`(${cut} stray section or stanza numbers taken off paragraph ends)`);
  return { verses, pages };
}
const tidyProse = (t: string) =>
  t
    .split("\n")
    .map((x) => quotes(x).replace(/ +([,;:.!?])/g, "$1").replace(/ ?— ?/g, "—").replace(/ {2,}/g, " ").trim())
    .join("\n");

/** What a dump shows for a verse's breaks: " / " a line break, " ¶ " a paragraph break. */
const shown = (t: string) => t.replace(/\n\n/g, " ¶ ").replace(/\n/g, " / ");

/**
 * Readings from the page images, one per line: "ref|as the vote left it|as printed" ("#" lines are notes; "\n" is a
 * line break, "\n\n" a paragraph break, "¦" a "|"). The old text must stand exactly once in the verse; "ref|=|text"
 * replaces the whole verse, "ref|-|" deletes it. Every row must be used.
 */
function applyRead(name: string, table: string, verses: Map<string, string>) {
  let n = 0;
  const failed: string[] = [];
  for (const row of table.split("\n")) {
    if (!row.trim() || row.startsWith("#")) continue;
    const [ref, bad, good] = row.split("|").map((x) => x.replace(/\\n/g, "\n").replace(/¦/g, "|"));
    if (good === undefined) throw new Error(`${name}: bad row ${row}`);
    if (bad === "+") {
      // a verse the parse missed, put in after the one named before the "+" (e.g. 9:3+1 after 9:3)
      if (verses.has(ref) || !ref.includes("+")) throw new Error(`${name}: bad insertion ${ref}`);
      const after = ref.replace(/\+\d+$/, (x) => (+x.slice(1) > 1 ? `+${+x.slice(1) - 1}` : ""));
      if (!verses.has(after)) throw new Error(`${name}: ${ref}: no verse ${after} to follow`);
      const all = [...verses];
      all.splice(all.findIndex(([k]) => k === after) + 1, 0, [ref, good]);
      verses.clear();
      for (const [k2, v2] of all) verses.set(k2, v2);
      n++;
      continue;
    }
    const t = verses.get(ref);
    if (t === undefined) throw new Error(`${name}: no verse ${ref}`);
    if (bad === "=") verses.set(ref, good);
    else if (bad === "-") {
      if (good) throw new Error(`${name} ${ref}: a deletion row has text`);
      verses.delete(ref);
    } else {
      const at = t.indexOf(bad);
      if (at < 0 || t.indexOf(bad, at + 1) >= 0) {
        failed.push(`${name} ${ref}: "${bad}" ${at < 0 ? "not found" : "found twice"} in: ${shown(t)}`);
        continue;
      }
      verses.set(ref, t.slice(0, at) + good + t.slice(at + bad.length));
    }
    n++;
  }
  if (failed.length) throw new Error(`${failed.length} rows did not apply:\n${failed.join("\n")}`);
  console.log(`${name}: ${n} readings from the page images`);
  writeFileSync(rawPath(`${name}-read.tsv`), [...verses].map(([ref, t]) => `${ref}\t${shown(t)}`).join("\n") + "\n");
}

/** A text dump for the readers: ref, PDF page(s), text. */
async function dump(name: string, verses: Map<string, string>, pages: Map<string, number[]>) {
  await writeFile(rawPath(`${name}-text.tsv`), [...verses].map(([ref, t]) => `${ref}\tpdf ${[...new Set(pages.get(ref) ?? [])].join(",")}\t${shown(t)}`).join("\n") + "\n");
}

/** Before the readers' table is filled, an import only writes the dumps. */
const unread = (table: string) => !table.split("\n").some((r) => r.trim() && !r.startsWith("#"));

/** Line spacing of the body type (median gap between neighbouring lines within the given band). */
const stepOf = (pages: DLine[][], lo: number, hi: number) =>
  median(pages.flatMap((ls) => { const s = ls.slice().sort((a, b) => a.top - b.top); return s.slice(1).map((l, k) => l.top - s[k].top); }).filter((d) => d > lo && d < hi));

/**
 * A page's lines in blocks (split where the space is over 1.25 lines); a block of two or more lines set closer than
 * the body type (median gap under 0.88 of it) is small type: notes, comments, footnotes.
 */
function smallType(ls: DLine[], step: number) {
  const small = new Set<DLine>();
  let block: DLine[] = [];
  const close = () => {
    if (block.length >= 2 && median(block.slice(1).map((l, k) => l.top - block[k].top)) < step * 0.88) for (const l of block) small.add(l);
    block = [];
  };
  for (const [k, l] of ls.entries()) {
    if (k > 0 && l.top - ls[k - 1].top > step * 1.25) close();
    block.push(l);
  }
  close();
  return small;
}


// ───────────────────────────── Plotinus, the Third Ennead (MacKenna) ─────────────────────────────

const PLOTINUS_BASE = { id: "plotinuspsychicp00plotuoft", xml: "plotinuspsychicp00plotuoft_djvu.xml" };
/** Other scans of the 1921 printing (the 1930 one-volume issue is not used). */
const PLOTINUS_WITS = [
  { id: "plotinustranslat02burkuoft", file: "plotinustranslat02burkuoft_djvu.txt" },
  { id: "plotinustranslat00plot", file: "plotinustranslat00plot_djvu.txt" },
];
const ORD = ["FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH", "SIXTH", "SEVENTH", "EIGHTH", "NINTH"];
/** The tractates: MacKenna's titles, and the number of sections he prints in each (his own numbering: III. 5, 8 and 9 differ from later editions). */
const PLOTINUS3_TRACTATES: [string, number][] = [
  ["III. 1. Fate", 10],
  ["III. 2. Providence: First Treatise", 18],
  ["III. 3. On Providence: Second Treatise", 7],
  ["III. 4. Our Tutelary Spirit", 6],
  ["III. 5. On Love", 10],
  ["III. 6. The Impassivity of the Unembodied", 19],
  ["III. 7. Time and Eternity", 13],
  ["III. 8. Nature Contemplation and the One", 10],
  ["III. 9. Detached Considerations", 3],
];
/** Section numbers the base OCR lost (set alone above the section; read on the page images): [tractate, section, first words]. */
const PLOTINUS3_SECTIONS: [number, number, RegExp, "skip"?][] = [
  [1, 2, /^But\s+to\s+halt\s+at\s+these/],
  [3, 5, /^There\s+is,\s+then,\s+a\s+Providence/],
];
const PLOTINUS3_READ = String.raw`
# Every section read in full on the page images of plotinuspsychicp00plotuoft by eight readers (pdf 12-30, 30-50, 50-69,
# 69-92, 92-109, 109-125, 125-139, 139-152). Section numbers the vote left on paragraph ends ("4-"), a page number and
# stray quotation marks are taken out.
# ── band 1 (pdf 12-30), REFs 1:1-2:6: one reader. Kept as printed: "descending claim of causes" (1:4), "Archtype" (2:1), "sovran" (2:2). The "2" in 1:1 is the page number of p. 2. Paragraph breaks added: 1:5 "None the less", 2:3 "No: this", "But there". ──
1:1|willed 2 within|willed—within
1:2|their turn. "|their turn.
1:3|Atoms "or" elements "—it|"Atoms" or "elements"—it
1:3|Principle. 4-|Principle.
1:4|We are no "We nothing|We are no "We": nothing
1:5|of the mind. None the less|of the mind.\n\nNone the less
1:5|placed parents yet how|placed parents"; yet how
1:7|Reason- Forms|Reason-Forms
2:3|Thersites. No: this|Thersites.\n\nNo: this
2:3|judge inanimate. But there|judge inanimate.\n\nBut there
2:4|Heavens-how|Heavens—how
2:5|the ordination and|the co-ordination and
# ── band 2 (pdf 30-50), REFs 2:7-3:3: one reader. Kept as printed: "for those that pray, The harvest" (2:8, a comma), "stage by stage of the process There is" (3:3, no stop), "plant and animal and, their maker" (3:3), "rôle" with its circumflex (2:15, 2:17). Broken type read as intended: "wil]" (2:7) read "will". ──
2:7|which wil] open|which will open
2:8|for those that pray.|for those that pray,
2:10|leave us powerless less:|leave us powerless:
2:10|inevitably completed but|inevitably completed; but
2:13|(the Inevadable Retribution) for|(the Inevadable Retribution); for
2:14|in the Over- World|in the Over-World
2:15|in a new role.|in a new rôle.
2:16|(the Reason- Principle of the Universe)|(the Reason-Principle of the Universe)
2:16|to its sub j ect.|to its subject.
2:16|manifestation of a Reason- Principle.|manifestation of a Reason-Principle.
2:17|simply, their role is|simply, their rôle is
2:17|excuse lies with the Reason- Principle—and the Reason- Principle does|excuse lies with the Reason-Principle—and the Reason-Principle does
2:17|more serious roles|more serious rôles
2:17|its entire role—|its entire rôle—
2:17|fit into the Reason- Principle of the Universe|fit into the Reason-Principle of the Universe
2:17|any other instrument ment:|any other instrument:
2:18|all its representatives Would|all its representatives? Would
3:1|the one Kind of the "non-living if we choose to go further yet, living and non-living may be included under the one Kind," Beings, "and, further still|the one Kind of the "non-living"; if we choose to go further yet, living and non-living may be included under the one Kind, "Beings," and, further still
# ── band 3 (pdf 50-69), REFs 3:4-5:3: one reader. Kept as printed: "an absolute possession to all men" (3:4), "Spirit, God; This in act" (4:3), "casual circumstances" (4:5), "some thing" (4:5, 4:6), "Thus; there is" (5:3), "Heaven, (Ouranos) the father" (5:2). Loose type "Real- Being" (5:3) read "Real-Being". Eleven paragraph breaks restored in 4:6 (pdf 62). No footnote on pdf 57 (the OCR's "*" after the title of III. 4 is a speck). ──
3:4|Over- World|Over-World
3:4|function. "\n\nBut, "it will be said," what reason|function.\n\n"But," it will be said, "what reason
3:4|absence? "|absence?"
3:6|the Reason- Principle and yet|the Reason-Principle and yet
3:6|it is the pre prerogative|it is the prerogative
4:2|read "All Soul has care for the Soulless though|read "All Soul has care for the Soulless"—though
4:2|continues—" Soul passes|continues—"Soul passes
4:2|variety of place "—the sensitive|variety of place"—the sensitive
4:2|in each" place "the phase|in each "place" the phase
4:5|The Timseus indicates|The Timæus indicates
4:6|phase of the Soul. It does not suffice|phase of the Soul.\n\nIt does not suffice
4:6|the very Divinity. But this exalts|the very Divinity.\n\nBut this exalts
4:6|he now is? The failure|he now is?\n\nThe failure
4:6|out towards its own. An instinct|out towards its own.\n\nAn instinct
4:6|in every respect? Not in every respect|in every respect?\n\nNot in every respect
4:6|among which it acts. The presiding|among which it acts.\n\nThe presiding
4:6|former state of life. But, meanwhile, what happens to it? From the passage (in the Phaedo)|former state of life.\n\nBut, meanwhile, what happens to it?\n\nFrom the passage (in the Phædo)
4:6|as of expiation. But the Souls|as of expiation.\n\nBut the Souls
4:6|a foolish one. And the Souls that attain to the highest? Of these|a foolish one.\n\nAnd the Souls that attain to the highest?\n\nOf these
4:6|magnitudes tudes;|magnitudes;
5:3|from a Real -Being|from a Real-Being
# ── band 4 (pdf 69-92), REFs 5:4-6:9: one reader. Kept as printed: "every splendour become manifest" (5:10), "sovereignity" (6:5), "Phaedrus" without the ligature (5:8). Broken type: "Maiter" (6:8) read "Matter" (already so). ──
5:5|within it-involves|within it—involves
5:7|perversion sion:|perversion:
5:9|realm of Being. "|realm of Being.
5:10|Our way of speaking for myths|"Our way of speaking"—for myths
5:10|Love—'born at the banquet of the gods "—has|Love—"born at the banquet of the gods"—has
6:2|Reason- Principle|Reason-Principle
6:6|denning|defining
6:6|Authentic. 7-|Authentic.
6:7|withdraw-not|withdraw—not
# ── band 5 (pdf 92-109), REFs 6:10-7:2: one reader. Kept as printed: "Intellectual Reason Principle" (6:19), "an Ideal form" (6:12). Loose "( =Idea" set "(=Idea". ──
6:11|Real Exist ents "entering and passing out these|Real Existents "entering and passing out": these
6:12|of water this blunts the expressions" becoming wet, becoming inflamed "; once|of water": this blunts the expressions "becoming wet, becoming inflamed"; once
6:12|the expression" becoming inflamed "is not|the expression "becoming inflamed" is not
6:12|bronze (and" statufies it). "|bronze (and "statufies" it).
6:13|all change. "\n\nReceptacle "and" nurse then it "retains|all change.\n\n"Receptacle" and "nurse"; then it "retains
6:13|Reason- Principles|Reason-Principles
6:14|something perplexing we are|something perplexing; we are
6:16|pattern or magnitude tude;|pattern or magnitude;
6:18|Intellection Idea, Noesis)|Intellection (=Idea, Noesis)
6:18|a Kind(= Matter)|a Kind (=Matter)
6:18|source of Magnitude is primal "Magnitude")|source of Magnitude (=is primal "Magnitude")
6:18|upon that(= Matter)|upon that (=Matter)
7:1|in our own Universe and, by|in our own Universe"; and, by
7:2|Above- World|Above-World
7:2|"is eternal we cancel|"is eternal"—we cancel
# ── band 6 (pdf 109-125), REFs 7:3-7:11: one reader. Kept as printed: "farther" (7:5), "instalments" (7:6). Broken type read as intended: "exposition", "movement.", "answered", "magnitude", "case", "Principle" (pdf 116-123). ──
7:4|eliminate, futurity|eliminate futurity
7:5|Ever- Existent|Ever-Existent
7:5|Ever- All-Existent|Ever-All-Existent
7:6|thus "always used|thus "always"—used
7:6|speak of" Being, "without|speak of "Being," without
7:6|painlessness|partlessness
7:8|Movement movement of things|Movement (=movement of things
7:8|Movement ment;|Movement;
7:8|something outside it. "|something outside it.
7:9|A Number, a Measure, belonging to Movement? "|"A Number, a Measure, belonging to Movement?"
7:9|Movement ment?|Movement?
7:9|movement ment:|movement:
7:9|may be either if Time|may be either—if Time
7:9|number apply|number apply to it?
7:9|statement ment?|statement?
7:9|number was applied|number was applied to it.
7:10|All- Movement|All-Movement
# ── band 7 (pdf 125-139), REFs 7:12-8:7: one reader. Kept as printed: "a Natural-Principle—Time—" (7:12), "communicates something to the underlie, Matter" (8:2), "another a clearer" (8:4), "Ideal-forms", "Idea-Form" (8:7). Broken type read as intended: "possible" (7:13), "He was" (7:13), "remains" (8:5), "stranger" (8:6). Paragraph breaks restored in 8:4 (pdf 134-135). ──
7:12|of a Principle—Time—|of a Natural-Principle—Time—
7:12|has inaugurated let|has inaugurated; let
7:12|This is how "Time as we read—" came into Being simultaneously "with this All:|This is how "Time"—as we read—"came into Being simultaneously" with this All:
7:12|we read also of" the orbit of the Stars being Times but do not forget|we read also of "the orbit of the Stars being Times": but do not forget
7:12|What is this "I Obviously|What is this "I"? Obviously
7:12|measure Time-in so far|measure Time—in so far
7:13|Being taneously|Being simultaneously
7:13|say "He was" or "He will be for the existence indicated by the" was and will be "can have|say "He was" or "He will be": for the existence indicated by the "was and will be" can have
7:13|the unext ended:|the unextended:
7:13|the Soul of the All. "|the Soul of the All.
7:13|Is Time, then, within ourselves as well? "|"Is Time, then, within ourselves as well?"
8:2|identical with the Reason- Principle;|identical with the Reason-Principle;
8:2|Nature is a Reason- Principle producing|Nature is a Reason-Principle producing
8:3|any part in Contemplation tion?|any part in Contemplation?
8:3|Taking the Reason- Principle, the Logos|Taking the Reason-Principle, the Logos
8:3|being itself the Nature- Principle.|being itself the Nature-Principle.
8:3|spring from a contemplation tion?|spring from a contemplation?
8:3|since it is a Reason- Principle, is to be|since it is a Reason-Principle, is to be
8:3|simply being a CONTEMPLATION|simply being a contemplation.
8:4|to speak:—"|to speak:—
8:4|It would have been more becoming|"It would have been more becoming
8:4|and I am born. "Now what does this tell us? It tells:|and I am born."\n\nNow what does this tell us?\n\nIt tells:
8:4|no further aim. Of course, while it may be convenient to speak of" understanding "or" perception "in the|no further aim.\n\nOf course, while it may be convenient to speak of "understanding" or "perception" in the
8:4|from the wake. For the Vision|from the wake.\n\nFor the Vision
8:5|in the Phaedrus Myth|in the Phædrus Myth
8:7|that the Reason- Principles within|that the Reason-Principles within
8:7|pursuit of Ideal- Form.|pursuit of Ideal-Form.
# ── band 8 (pdf 139-152), REFs 8:8-9:3: one reader. Kept as printed: "with Which motion and rest begin" (9:3, capital W). One paragraph break added: 9:2 before "As long as it remains" (pdf 150, shallow indent after a short line). ──
8:8|a figure, a face, a circumference|a figure, a surface, a circumference
8:8|Whence-followed-by-a- Whither|Whence-followed-by-a-Whither
8:8|it will be a position of non-Intellectuals|it will be a juxtaposition of non-Intellectuals
8:9|The Intellectual- Principle is a number|The Intellectual-Principle is a number
8:9|neither the Intellectual-Principle Principle nor|neither the Intellectual-Principle nor
8:9|against this omni present Being|against this omnipresent Being
8:9|engendered the Intellectual- Principle must|engendered the Intellectual-Principle must
8:10|this Intellectual- Principle, this lovely|this Intellectual-Principle, this lovely
8:10|it is—The Good. "|it is—The Good.
9:1|The Intellectual-Principle "(=the Divine Mind)—we read (in the Timaeus)—" looks upon the Ideas indwelling in that Being which is the Essentially Living according to Plotinus, the Intellectual Realm), and then "—the text proceeds—" the Creator judged that all the content of that essentially living Being must find place in this lower universe also. "|"The Intellectual-Principle" (=the Divine Mind)—we read (in the Timæus)—"looks upon the Ideas indwelling in that Being which is the Essentially Living (=according to Plotinus, the Intellectual Realm), and then"—the text proceeds—"the Creator judged that all the content of that essentially living Being must find place in this lower universe also."
9:1|is not the Intellectual- Principle but|is not the Intellectual-Principle but
9:1|(of the Timaeus)|(of the Timæus)
9:1|no function of the lectual-Principle|no function of the Intellectual-Principle
9:2|... For in any one science|. . . For in any one science
9:2|from Authentic Being. As long as it remains|from Authentic Being.\n\nAs long as it remains
9:3|(A)... How, then|(A) . . . How, then
9:3|with the Intellectual- Principle as the object|with the Intellectual-Principle as the object
9:3|not composite(= never touched|not composite (=never touched
9:3|existence is eternal.... There is|existence is eternal. . . . There is
9:3|(F)... But the First|(F) . . . But the First
9:3|to know itself.... But intellection|to know itself. . . . But intellection
`;
const PLOTINUS3_ODD: string[] = [];

async function plotinus3() {
  const pages = djvuLines(await iaXml(PLOTINUS_BASE.id, PLOTINUS_BASE.xml));
  const first = pages.findIndex((ls) => ls.some((l) => /^THE\s+THIRD\s+ENNEAD/.test(l.t.trim())));
  if (first < 0) throw new Error("plotinus3: no Third Ennead");
  const step = stepOf(pages.slice(first, first + 30), 40, 95);
  const lines: VLine[] = [];
  let tr = 0;
  let sec = 0;
  let title = false; // the tractate's title lines (centred), after its heading
  let done = false;
  for (let p = first; p < pages.length && !done; p++) {
    // (a printed line the OCR split in two at a wide space is put together again)
    const rows: DLine[] = [];
    for (const l of pages[p].slice().sort((a, b) => a.top - b.top || a.x - b.x)) {
      const r = rows.at(-1);
      if (r && Math.abs(l.top - r.top) < Math.min(l.h, r.h) / 2) {
        const [a, b] = l.x < r.x ? [l, r] : [r, l];
        rows[rows.length - 1] = { ...a, t: `${a.t} ${b.t}`, boxes: [...a.boxes, ...b.boxes] };
      } else rows.push(l);
    }
    let ls = rows.filter((l) => /[A-Za-z]{3}/.test(l.t) || /^[\dIilnoOS.,\-–]{1,5}$/.test(l.t.trim()));
    if (ls.some((l) => /^THE\s+SECOND\s+ENNEAD/.test(l.t.trim()))) break;
    if (ls.length && (/\d/.test(ls[0].t) || /PLOTINUS/.test(ls[0].t)) && ls[0].t.length < 70 && (ls[1] ? ls[1].top - ls[0].top > step * 1.2 : true)) ls = ls.slice(1);
    if (ls.length && /^\d+$/.test(ls.at(-1)!.t.trim())) ls = ls.slice(0, -1);
    if (!ls.some((l) => /[a-z]{3} [a-z]{2,} [a-z]{2,}/.test(l.t))) {
      if (tr) done = true;
      continue;
    }
    const small = smallType(ls, step);
    const body = ls.filter((l) => rightOf(l) - l.x > 1000);
    const left = median(body.map((l) => l.x));
    const right = median(body.map(rightOf));
    for (const [k, l] of ls.entries()) {
      const t = l.t.trim();
      if (/^THE\s+THIRD\s+ENNEAD/.test(t)) continue;
      const head = new RegExp(`^${ORD[tr] ?? "NONE"}\\s+TRACTATE`).exec(t);
      if (head) {
        tr++;
        sec = 0;
        title = true;
        continue;
      }
      if (!tr) continue;
      const gapBefore = k > 0 ? l.top - ls[k - 1].top : step * 2;
      const lone = rightOf(l) - l.x < 160 && t.length <= 5 && l.x - left < 80 && (gapBefore > step * 1.3 || title);
      if (title) {
        const centred = Math.abs((l.x + rightOf(l)) / 2 - (left + right) / 2) < 80 && l.x - left > 100;
        // (III. 4's title carries a footnote mark, which moves its centre)
        if ((centred || /^Our\s+Tutelary\s+Spirit/.test(t)) && !lone) continue;
        title = false;
      }
      if (small.has(l) && process.env.SHOW) console.log(`plotinus3: small type (kept; a note?): pdf ${p} ${t.slice(0, 70)}`);
      const lost = PLOTINUS3_SECTIONS.find(([a, b, re]) => a === tr && b === sec + 1 && re.test(t));
      if (lone || lost) {
        sec++;
        if (process.env.SHOW) console.log(`section ${tr}:${sec} pdf ${p} "${t}"`);
        if (lone || lost?.[3]) continue;
      }
      if (!sec) sec = 1; // (a first section whose number the OCR lost)
      const para = l.x - left > 70 && !/^[a-z]/.test(t); // (a line that opens with the second half of a broken word can carry a wrong place)
      lines.push({ ...l, key: `${tr}:${sec}`, sep: para ? "\n\n" : " " });
    }
  }
  const got = new Map<number, number>();
  for (const l of lines) got.set(+l.key.split(":")[0], Math.max(got.get(+l.key.split(":")[0]) ?? 0, +l.key.split(":")[1]));
  const off = PLOTINUS3_TRACTATES.map(([, n], i) => (got.get(i + 1) === n ? "" : `III.${i + 1}: ${got.get(i + 1)} sections, expected ${n}`)).filter(Boolean);
  if (off.length) console.log(`plotinus3: SECTION COUNTS OFF:\n${off.join("\n")}`);
  const settled = await settleLines("plotinus3", lines, PLOTINUS_WITS);
  const { verses, pages: pageOf } = gather(settled, (t) => t.split("\n\n").map(tidyProse).join("\n\n"));
  await dump("plotinus3", verses, pageOf);
  if (off.length) throw new Error("plotinus3: section counts off");
  if (unread(PLOTINUS3_READ)) return console.log("plotinus3: not read yet, dump only");
  applyRead("plotinus3", PLOTINUS3_READ, verses);
  const chapters: Chapter[] = PLOTINUS3_TRACTATES.map(([title], i) => ({
    title,
    verses: [...verses].filter(([k]) => k.startsWith(`${i + 1}:`)).map(([k, t]) => ({ v: k.split(":")[1], t })),
  }));
  // (the version also holds the First and Second Enneads, scripts/import-gap-4.ts and import-gap-5.ts: only this book is cleared)
  await rm(path.join(ROOT, "data", "texts", "plotinus-enneads", "mackenna", "third-ennead"), { recursive: true, force: true });
  await writeBook("plotinus-enneads", "mackenna", "third-ennead", chapters, 9, new Set(PLOTINUS3_ODD));
}

// ───────────────────────────── Sallustius, On the Gods and the World (Murray) ─────────────────────────────

const SALLUSTIUS_BASE = { id: "fourstagesofgree00murruoft", xml: "fourstagesofgree00murruoft_djvu.xml" };
/** Other scans of the 1912 printing (Columbia University Press). */
const SALLUSTIUS_WITS = [
  { id: "fourstagesofgree00murr", file: "fourstagesofgree00murr_djvu.txt" },
  { id: "fourstagesofgrees00murr", file: "fourstagesofgrees00murr_djvu.txt" },
  { id: "fourstagesgreek00murrgoog", file: "fourstagesgreek00murrgoog_djvu.txt" },
];
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];
/** Murray's chapter headings, as printed (read on the page images). */
const SALLUSTIUS_TITLES: string[] = [
  "I. What the Disciple should be; and concerning Common Conceptions.",
  "II. That God is unchanging, un-begotten, eternal, incorporeal, and not in space.",
  "III. Concerning myths; that they are divine and why.",
  "IV. That the species of Myth are five, with examples of each.",
  "V. On the First Cause.",
  "VI. On Gods Cosmic and Hypercosmic.",
  "VII. On the Nature of the World and its Eternity.",
  "VIII. On Mind and Soul, and that the latter is immortal.",
  "IX. On Providence, Fate, and Fortune.",
  "X. Concerning Virtue and Vice.",
  "XI. Concerning right and wrong Social Organization.",
  "XII. The origin of evil things; and that there is no positive evil.",
  "XIII. How things eternal are said to 'be made' (γίγνεσθαι).",
  "XIV. In what sense, though the Gods never change, they are said to be made angry and appeased.",
  "XV. Why we give worship to the Gods when they need nothing.",
  "XVI. Concerning sacrifices and other worships, that we benefit man by them, but not the gods.",
  "XVII. That the World is by nature Eternal.",
  "XVIII. Why there are rejections of God, and that God is not injured.",
  "XIX. Why sinners are not punished at once.",
  "XX. On Transmigration of Souls, and how Souls are said to migrate into brute beasts.",
  "XXI. That the Good are happy, both living and dead.",
];
const SALLUSTIUS_READ = String.raw`
# Every paragraph read in full on the page images of fourstagesofgree00murruoft by two readers (pdf 192-207, 207-219).
# Running heads, page numbers and signatures the vote left in the text, and the chapter VI heading, are taken out;
# Murray's single quotation marks are closed up to their words as printed. Murray's angle brackets (his supplements)
# are written ⟨ ⟩. Kept as printed: "un-begotten" (title II), "hyper-cosmic" (4:6) beside "Hypercosmic", "nature, for
# instance and soul" (17:2).
# ── band 1 (pdf 192-207), chapters I-X: one reader. 6:8 ("N 2 196") is a signature and a page number. ──
3:5|mystery? I90 SALLUSTIUS|mystery?
4:5|called the Sun\|called 'the Sun'.
4:8|crowned him with 192 SALLUSTIUS her cap|crowned him with her cap
4:11|Rape of Kore,|Rape of Korê,
5:4|things simply were without being good|things simply were, without being good
5:4|orders of the Gods. VI. On Gods Cosmic and Hypercosmic,|orders of the Gods.
6:1|of the world. Cosmic, and|of the world, Cosmic, and
6:2|make the World be others animate it|make the World be, others animate it
6:8|-|
7:1|a chaos... it|a chaos . . . it
7:4|=|And since the Cosmos is a sphere—the zodiac proves that—and in every sphere 'down' means 'towards the centre', for the centre is furthest distant from every point, and heavy things fall 'down' and fall to the earth ⟨it follows that the Earth is in the centre of the Cosmos⟩.
9:4|Heimarmene,|Heimarmenê,
9:4|science of Mathematic 'has been discovered.|science of 'Mathematic' has been discovered.
# ── band 2 (pdf 207-219), chapters XI-XXI: one reader. 17:6-7 are one printed paragraph across pdf 214-215 (with the signature "P. P. 648 O" between). ──
12:2|a 'bad mind 'he means|a 'bad mind' he means
13:2|were 'made 'by the first|were 'made' by the first
13:4|they do not make it be they make it be such as it is|they do not make it be, they make it be such as it is
16:1|1 think it well|I think it well
16:1|gifts of (hair and) adornment|gifts of ⟨hair and⟩ adornment
17:6|=|Again, everything destroyed is destroyed either in form or matter. (Form is the shape of a thing, matter the body.) Now if the form is destroyed and the matter remains, we see other things come into being. If matter is destroyed, how is it that the supply has not failed in all these years?
17:7|-|
17:10|that matter (will become) formless|that matter ⟨will become⟩ formless
18:1|some parts o 2 212 may partake|some parts may partake
`;
const SALLUSTIUS_ODD: string[] = [];

/** Murray's single quotation marks, which the OCR sets apart ("' World '"): closed up to the word they belong to. */
function singleQuotes(t: string) {
  let open = false;
  return t
    .replace(/[‘’]/g, "'")
    .replace(/(^| )'(?= |$)/g, (m, sp: string, at: number, all: string) => {
      const after = all.slice(at + m.length + 1, at + m.length + 2);
      const closing = /[,.;:?!)\]—]/.test(after) || open;
      open = !closing;
      return closing ? "'" : `${sp}'`;
    })
    .replace(/' (?=[A-Za-z(])/g, (m, at: number, all: string) => (all[at - 1] === " " || at === 0 ? "'" : m));
}

async function sallustius() {
  const pages = djvuLines(await iaXml(SALLUSTIUS_BASE.id, SALLUSTIUS_BASE.xml));
  const first = pages.findIndex((ls) => ls.some((l) => /^I\.\s+What\s+the\s+Disciple/.test(l.t.trim())));
  if (first < 0) throw new Error("sallustius: no chapter I");
  const step = stepOf(pages.slice(first, first + 20), 60, 100);
  const lines: VLine[] = [];
  const heads: string[] = [];
  let ch = 0;
  let para = 0;
  let head = false;
  let marks = 0;
  for (let p = first; p < pages.length; p++) {
    let ls = pages[p].slice().sort((a, b) => a.top - b.top);
    if (ls.some((l) => /^INDEX\b/.test(l.t.trim()))) break;
    // the running head
    if (ls.length && /SALLUSTIUS|GODS AND THE WORLD/.test(ls[0].t)) ls = ls.slice(1);
    // the footnotes: a run at the foot of the page, set closer than the text, that opens with a note figure
    let cut = ls.length;
    for (let k = ls.length - 1; k > 0; k--) {
      if (k < ls.length - 1 && ls[k + 1].top - ls[k].top > step * 0.92) break;
      if (/^[1-9*†]\s/.test(ls[k].t.trim()) && ls[k].top - ls[k - 1].top > step * 1.1) {
        cut = k;
        break;
      }
    }
    ls = ls.slice(0, cut);
    const body = ls.filter((l) => rightOf(l) - l.x > 1200);
    const left = median(body.map((l) => l.x));
    const right = median(body.map(rightOf));
    for (const [k, l] of ls.entries()) {
      let t = l.t.trim();
      const h = new RegExp(`^${ROMAN[ch] ?? "NONE"}\\.\\s+\\S`).test(t);
      // (a heading stands after a space, or at the head of a page)
      if (h && (k === 0 || l.top - ls[k - 1].top > step * 1.3)) {
        ch++;
        para = 0;
        head = true;
        heads.push(t.replace(new RegExp(`^${ROMAN[ch - 1]}\\.\\s+`), ""));
        continue;
      }
      if (head && l.x - left > 80 && right - rightOf(l) > 80) {
        heads[ch - 1] += ` ${t}`;
        continue;
      }
      head = false;
      if (!ch) continue;
      // note figures set after a word or a stop ("happy,1")
      t = t.replace(/(?<=[A-Za-z.,;:'’!?)\]])[1-9](?= |$)/g, () => (marks++, ""));
      if (l.x - left > 40 && !/^[a-z]/.test(t)) para++;
      if (!para) para = 1;
      lines.push({ ...l, t, key: `${ch}:${para}` });
    }
  }
  console.log(`sallustius: ${ch} chapters; ${marks} note figures taken out`);
  await writeFile(rawPath("sallustius-heads.tsv"), heads.map((h, i) => `${ROMAN[i]}\t${h}`).join("\n") + "\n");
  if (ch !== 21) throw new Error(`sallustius: ${ch} chapters, expected 21`);
  const settled = await settleLines("sallustius", lines, SALLUSTIUS_WITS);
  const { verses, pages: pageOf } = gather(settled, (t) => singleQuotes(tidyProse(t)));
  await dump("sallustius", verses, pageOf);
  if (unread(SALLUSTIUS_READ)) return console.log("sallustius: not read yet, dump only");
  applyRead("sallustius", SALLUSTIUS_READ, verses);
  if (SALLUSTIUS_TITLES.length !== 21) throw new Error("sallustius: titles");
  // (verse = the printed paragraph's place in its chapter, counted after the readers' splits and deletions)
  const chapters: Chapter[] = SALLUSTIUS_TITLES.map((title, i) => ({
    title,
    verses: [...verses].filter(([k]) => k.startsWith(`${i + 1}:`)).map(([, t], j) => ({ v: String(j + 1), t })),
  }));
  await resetVersion("sallustius", "murray");
  await writeBook("sallustius", "murray", "on-the-gods", chapters, 21, new Set(SALLUSTIUS_ODD));
}

// ───────────────────────────── main ─────────────────────────────

const ALL: Record<string, () => Promise<void>> = {
  plotinus3,
  sallustius,
};

async function main() {
  const want = process.argv.slice(2);
  for (const w of want) if (!ALL[w]) throw new Error(`unknown job ${w}`);
  for (const [name, fn] of Object.entries(ALL)) if (!want.length || want.includes(name)) await fn();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
