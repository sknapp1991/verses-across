/**
 * Aristotle's Metaphysics, W. D. Ross's translation, from the Internet Classics Archive
 * (classics.mit.edu/Aristotle/metaphysics.html; plain text metaphysics.mb.txt, cached in data/raw/metaphysics/,
 * git-ignored). The Archive's text is Ross's revised second edition (Oxford, Clarendon Press, 1928: checked
 * against the archive.org scan worksofaristotle0008wdro_z2x3, e.g. "we prefer seeing (one might say) to
 * everything else", where the 1908 first edition reads "we prefer sight to almost everything else"). Published
 * before 1931, so public domain in the US. Project Gutenberg has no Metaphysics; Wikisource's 1908 transcription
 * is incomplete (Books 7-9 and 11-14 mostly unproofread, Book 10 copied from this same Archive text).
 *
 * Chapter = Ross's Book (I-XIV: Alpha, Little Alpha, Beta ... Nu); verse = paragraph. Left out: the "Part n"
 * chapter numbers and the Archive's stray quotation marks (it opens every paragraph with `"` and closes the
 * paragraph before a quoted verse with ` "`); each book's first word loses its capitals. A few typing slips of
 * the Archive's text are corrected (FIXES), each checked against the 1928 scan. The Archive prints Ross's dashes
 * as hyphens ("fevers-this" for "fevers,—this"); they are kept as the Archive has them.
 *
 *   npx tsx scripts/import-metaphysics.ts
 */
import { cached, resetVersion, writeChapter, type Verse } from "./lib/world";

const WORK = "metaphysics";
const VERSION = "ross-meta";
const URL = "https://classics.mit.edu/Aristotle/metaphysics.mb.txt";
const GREEK = ["Alpha", "Little Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta", "Eta", "Theta", "Iota", "Kappa", "Lambda", "Mu", "Nu"];
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"];

/** The Archive's typing slips → the 1928 printed text. */
const FIXES: [string, string][] = [
  ["our opponnts", "our opponents"],
  ["had pecullarities", "had peculiarities"],
  ["various spccies", "various species"],
  ["by themselvess", "by themselves"],
  ["physical theorics", "physical theories"],
  ["not divisiable", "not divisible"],
  ["of the diferentia", "of the differentia"],
  ["the slee ing", "the sleeping"],
  ["his precessors", "his predecessors"],
  ["the clements proper", "the elements proper"],
  ["their contraricties", "their contrarieties"],
  ["this remans", "this remains"],
  ["one anothers-I", "one another-I"],
  ["but falses-and", "but false-and"],
];
/** Each book opens with its first word in capitals (the printed small capitals): "WE must" → "We must". */
const openingCaps = (t: string) => t.replace(/^('?)([A-Z])([A-Z]+)\b/, (_, q: string, a: string, b: string) => q + a + b.toLowerCase());

async function main() {
  const raw = (await cached("metaphysics", "mit-metaphysics.txt", URL)).replace(/\r\n/g, "\n");
  const start = raw.indexOf("BOOK I\n");
  const end = raw.indexOf("\nTHE END");
  if (start < 0 || end < 0) throw new Error("metaphysics: text bounds not found");
  const body = raw.slice(start, end).replace(/\n-{20,}\n/g, "\n\n");
  const books = body.split(/^BOOK ([IVX]+)\s*$/m).slice(1);
  if (books.length !== 28) throw new Error(`metaphysics: ${books.length / 2} books, expected 14`);
  await resetVersion(WORK, VERSION);
  let total = 0;
  const used = new Set<string>();
  for (let k = 0; k < 14; k++) {
    if (books[2 * k] !== ROMAN[k]) throw new Error(`metaphysics: book ${books[2 * k]} where ${ROMAN[k]} expected`);
    const paras = books[2 * k + 1]
      .split(/\n\s*\n/)
      .map((p) => p.replace(/\s+/g, " ").trim())
      .filter((p) => !/^Part \d+\s*"?$/.test(p))
      .map((p) => p.replace(/^"\s*/, "").replace(/\s*"$/, "").trim())
      .filter(Boolean)
      .map((p) => FIXES.reduce((s, [a, b]) => (s.includes(a) ? (used.add(a), s.split(a).join(b)) : s), p))
      .map((p, i) => (i === 0 ? openingCaps(p) : p));
    for (const p of paras) if (/^(Part \d|BOOK )/.test(p)) throw new Error(`metaphysics: heading left in text: ${p.slice(0, 60)}`);
    const verses: Verse[] = paras.map((t, i) => ({ v: String(i + 1), t }));
    await writeChapter(WORK, VERSION, WORK, k + 1, verses, undefined, `Book ${k + 1} (${GREEK[k]})`);
    total += verses.length;
    console.log(`Book ${ROMAN[k].padEnd(5)} ${String(verses.length).padStart(4)} paragraphs   ${verses[0].t.slice(0, 50)}`);
  }
  for (const [a] of FIXES) if (!used.has(a)) throw new Error(`metaphysics: fix not found in the text: ${a}`);
  console.log(`metaphysics: 14 books, ${total} paragraphs`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
