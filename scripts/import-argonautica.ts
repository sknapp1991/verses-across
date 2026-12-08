/**
 * Apollonius Rhodius, The Argonautica, translated by R. C. Seaton (Loeb Classical Library, London: Heinemann, 1912;
 * public domain), for the Verses Across Greek & Roman Mythology shelf. Asked for by the Astro Claude (section B of its
 * list: the voyage of Argo, whose ship, heroes and dragon became constellations); Skylar's OK in chat, Dec 8 2026.
 *
 * Text: Project Gutenberg #13977 (Distributed Proofreaders' transcription of the 1912 Loeb English), saved to
 * data/raw/argonautica-seaton/gutenberg/pg13977.txt (git-ignored). Gutenberg #830 is the same translation with a
 * modern editor's additions, so it is not used.
 *
 * Chapter = one of the four books; verse = paragraph. Seaton's summary of each book (with line numbers) is the
 * chapter note. His footnotes are gathered under "Notes" at the end of each chapter ("Note. …"); where Gutenberg's
 * proofreaders wrote a Greek word in Latin letters ("[Greek: ektothen]") that transliteration is kept, unbracketed.
 * Left out: Gutenberg's header and licence, the introduction, bibliography, the Stemma Medeae and the index.
 *
 *   npx tsx scripts/import-argonautica.ts
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

export const WORK = "argonautica";
export const BOOK = "argonautica";
export const VERSION = "seaton-arg";
const FILE = path.join(ROOT, "data", "raw", "argonautica-seaton", "gutenberg", "pg13977.txt");
const NAMES = ["I", "II", "III", "IV"];

/** Gutenberg markup → plain text: _italic_ marks out, "[Greek: x]" → x, "--" → "—", spaces tidied. */
const plain = (s: string) =>
  s
    .replace(/\[Greek:\s*([^\]]+)\]/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/--/g, "—")
    .replace(/\s+/g, " ")
    .trim();

async function main() {
  const raw = (await readFile(FILE, "utf8")).replace(/\r/g, "");
  const start = raw.indexOf("*** START OF THE PROJECT GUTENBERG EBOOK");
  const end = raw.indexOf("*** END OF THE PROJECT GUTENBERG EBOOK");
  if (start < 0 || end < 0) throw new Error("argonautica: Gutenberg start/end lines not found");
  const body = raw.slice(start, end);
  // Each book: "BOOK N" + "SUMMARY OF BOOK N" (indented summary) + "APOLLONIUS RHODIUS THE ARGONAUTICA" + "BOOK N" + text.
  await resetVersion(WORK, VERSION);
  let total = 0;
  for (let b = 0; b < 4; b++) {
    const sumAt = body.indexOf(`SUMMARY OF BOOK ${NAMES[b]}\n`);
    // Book I's text opens "APOLLONIUS RHODIUS THE ARGONAUTICA" + "BOOK I"; the others just "BOOK N"
    const textHead = `\nBOOK ${NAMES[b]}\n`;
    const textAt = body.indexOf(textHead, sumAt);
    if (sumAt < 0 || textAt < 0) throw new Error(`argonautica: book ${NAMES[b]} not found`);
    const nextAt = b < 3 ? body.indexOf(`\nBOOK ${NAMES[b + 1]}\n\n\nSUMMARY OF BOOK`, textAt) : body.indexOf("\nSTEMMA MEDEAE\n", textAt);
    if (nextAt < 0) throw new Error(`argonautica: end of book ${NAMES[b]} not found`);
    const summary = plain(body.slice(sumAt + `SUMMARY OF BOOK ${NAMES[b]}\n`.length, textAt).replace("APOLLONIUS RHODIUS THE ARGONAUTICA", ""));
    const paras: string[] = [];
    const notes: string[] = [];
    for (const block of body.slice(textAt + textHead.length, nextAt).split(/\n\s*\n/)) {
      const t = block.trim();
      if (!t) continue;
      const fn = /^\[Footnote \d+:\s*([\s\S]*)\]$/.exec(t);
      if (fn) {
        notes.push(`Note. ${plain(fn[1])}`);
        continue;
      }
      if (/^\[Footnote/.test(t)) throw new Error(`argonautica: footnote not closed: ${t.slice(0, 60)}`);
      // footnote marks "[1]" out (they are numbered per page; the notes keep their order)
      paras.push(plain(t.replace(/\[\d+\]/g, "")));
    }
    for (const p of paras) if (/\[|\]|_|^\d+$/.test(p) && !/\[[a-z]/i.test(p)) throw new Error(`argonautica: markup left: ${p.slice(0, 80)}`);
    const verses: Verse[] = [...paras, ...(notes.length ? ["Notes", ...notes] : [])].map((t, k) => ({ v: String(k + 1), t }));
    await writeChapter(WORK, VERSION, BOOK, b + 1, verses, summary, `Book ${NAMES[b]}`);
    total += verses.length;
    console.log(`Book ${NAMES[b]}: ${paras.length} paragraphs, ${notes.length} notes`);
  }
  console.log(`argonautica: 4 chapters, ${total} units`);
}

if (process.argv[1]?.endsWith("import-argonautica.ts"))
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
