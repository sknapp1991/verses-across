/**
 * Pausanias, Description of Greece, Books I–V, translated by W. H. S. Jones (with H. A. Ormerod for vol. II), Loeb
 * Classical Library, London: Heinemann, vol. I 1918 (Books I–II), vol. II 1926 (Books III–V): public domain in the US.
 * For the Library Across science/reference shelf: asked for by the Astro Claude (temples, cults and star-myth sites);
 * Skylar's OK in chat, Dec 8 2026.
 *
 * Books VI–X are left out on purpose: they are in Jones's vols. III (1933) and IV (1935), which are not yet clearly
 * public domain in the US. Add them only after that is checked.
 *
 * Text: the Perseus Digital Library's TEI of Jones's translation (PerseusDL/canonical-greekLit on GitHub,
 * tlg0525.tlg001.perseus-eng2.xml; the encoding is CC BY-SA 4.0, credited in LICENSES.md), saved to
 * data/raw/pausanias-jones/perseus/ (git-ignored).
 *
 * Chapter = one of Pausanias's chapters ("Book I (Attica), Chapter 1"); verse = his numbered section, labelled
 * "1.1.1". The translators' notes are left out.
 *
 *   npx tsx scripts/import-pausanias.ts
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { sections } from "./lib/perseus-tei";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

export const WORK = "pausanias";
export const BOOK = "pausanias";
export const VERSION = "jones-paus";
const FILE = path.join(ROOT, "data", "raw", "pausanias-jones", "perseus", "tlg0525.tlg001.perseus-eng2.xml");
const BOOKS = ["I (Attica)", "II (Corinth)", "III (Laconia)", "IV (Messenia)", "V (Elis I)"];

async function main() {
  const all = sections(await readFile(FILE, "utf8"), true);
  const keep = all.filter((s) => Number(s.book) <= BOOKS.length);
  if (!keep.length || keep.some((s) => !/^\d+$/.test(s.book))) throw new Error("pausanias: book numbers not as expected");
  // Perseus typed the oracle's "O Asclepius" (2.26.7) with a zero.
  const s2267 = keep.find((s) => s.book === "2" && s.chapter === "26" && s.section === "7");
  if (!s2267?.text.includes("\n0 Asclepius")) throw new Error("pausanias: 2.26.7 fix no longer matches");
  s2267.text = s2267.text.replace("\n0 Asclepius", "\nO Asclepius");
  // Two more Perseus typing slips: "bout" for "About" (5.27.9), capital I in "Gorgon-kilIer" (2.21.7).
  for (const [from, to] of [["bout the offering", "About the offering"], ["Gorgon-kilIer", "Gorgon-killer"]]) {
    const s = keep.find((x) => x.text.includes(from));
    if (!s) throw new Error(`pausanias: fix no longer matches: ${from}`);
    s.text = s.text.replace(from, to);
  }
  for (const s of keep) {
    if (!s.text) throw new Error(`pausanias: empty section ${s.book}.${s.chapter}.${s.section}`);
    if (/�|<|>|[Ͱ-Ͽἀ-῿]/.test(s.text)) throw new Error(`pausanias: bad text in ${s.book}.${s.chapter}.${s.section}: ${s.text.slice(0, 80)}`);
  }
  await resetVersion(WORK, VERSION);
  const groups: { title: string; secs: typeof keep }[] = [];
  for (const s of keep) {
    const title = `Book ${BOOKS[Number(s.book) - 1]}, Chapter ${s.chapter}`;
    if (groups[groups.length - 1]?.title !== title) groups.push({ title, secs: [] });
    groups[groups.length - 1].secs.push(s);
  }
  let ch = 0;
  for (const g of groups) {
    const verses: Verse[] = g.secs.map((s, k) => ({ v: String(k + 1), t: s.text, n: `${s.book}.${s.chapter}.${s.section}` }));
    await writeChapter(WORK, VERSION, BOOK, ++ch, verses, undefined, g.title);
  }
  const perBook = BOOKS.map((_, b) => groups.filter((g) => g.secs[0].book === String(b + 1)).length);
  console.log(`pausanias: ${ch} chapters (${perBook.join(" + ")}), ${keep.length} sections; left out ${all.length - keep.length} sections of Books VI–X`);
}

if (process.argv[1]?.endsWith("import-pausanias.ts"))
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
