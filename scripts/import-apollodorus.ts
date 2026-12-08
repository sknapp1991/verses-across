/**
 * Apollodorus, The Library (with the Epitome), translated by Sir James George Frazer (Loeb Classical Library, London:
 * Heinemann, 1921, 2 vols; public domain in the US), for the Verses Across Greek & Roman Mythology shelf. Asked for by
 * the Astro Claude (section B: the handbook of Greek myth behind the constellation stories); Skylar's OK in chat,
 * Dec 8 2026.
 *
 * Text: the Perseus Digital Library's TEI of Frazer's translation (PerseusDL/canonical-greekLit on GitHub,
 * tlg0548.tlg001.perseus-eng2.xml = Library, tlg0548.tlg002.perseus-eng2.xml = Epitome; the encoding is CC BY-SA 4.0,
 * credited in LICENSES.md), saved to data/raw/apollodorus-frazer/perseus/ (git-ignored).
 *
 * Chapter = one of Frazer's chapters (Library I.1 … III.16, then Epitome 1–7); verse = his numbered section, labelled
 * "1.1.1" / "E 1.1". Frazer's notes (long scholarly commentary, much of it references) are left out; a gap the
 * editors mark as lost is shown as "…". Greek words he quotes in the text are kept.
 *
 *   npx tsx scripts/import-apollodorus.ts
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { sections, type Section } from "./lib/perseus-tei";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

export const WORK = "apollodorus";
export const BOOK = "apollodorus";
export const VERSION = "frazer-apd";
const RAW = path.join(ROOT, "data", "raw", "apollodorus-frazer", "perseus");
const ROMAN = ["I", "II", "III"];

async function main() {
  const lib = sections(await readFile(path.join(RAW, "tlg0548.tlg001.perseus-eng2.xml"), "utf8"), true);
  const epi = sections(await readFile(path.join(RAW, "tlg0548.tlg002.perseus-eng2.xml"), "utf8"), false);
  // Perseus encodes Epitome 2.15 (Frazer's prose, from a scholiast he quotes) as <l> verse lines: run it on as prose.
  const e215 = epi.find((s) => s.chapter === "2" && s.section === "15");
  if (!e215?.text.includes("\n")) throw new Error("apollodorus: E 2.15 line-break fix no longer needed?");
  e215.text = e215.text.replace(/\n/g, " ");
  // A stray "0" before a paragraph mark in Perseus's 2.4.6 ("…whom he had sent for. 0 Amphitryon went…").
  const s246 = lib.find((s) => s.book === "2" && s.chapter === "4" && s.section === "6");
  if (!s246?.text.includes("sent for. 0 Amphitryon")) throw new Error("apollodorus: 2.4.6 fix no longer matches");
  s246.text = s246.text.replace("sent for. 0 Amphitryon", "sent for. Amphitryon");
  for (const s of [...lib, ...epi]) {
    if (!s.text) throw new Error(`apollodorus: empty section ${s.book}.${s.chapter}.${s.section}`);
    if (/�|<|>/.test(s.text)) throw new Error(`apollodorus: bad text in ${s.book}.${s.chapter}.${s.section}: ${s.text.slice(0, 80)}`);
  }
  await resetVersion(WORK, VERSION);
  let ch = 0;
  let total = 0;
  const groups: { title: string; label: (s: Section) => string; secs: Section[] }[] = [];
  for (const s of lib) {
    const key = `Book ${ROMAN[Number(s.book) - 1]}, Chapter ${s.chapter}`;
    if (groups[groups.length - 1]?.title !== key) groups.push({ title: key, label: (x) => `${x.book}.${x.chapter}.${x.section}`, secs: [] });
    groups[groups.length - 1].secs.push(s);
  }
  for (const s of epi) {
    const key = `Epitome, Chapter ${s.chapter}`;
    if (groups[groups.length - 1]?.title !== key) groups.push({ title: key, label: (x) => `E ${x.chapter}.${x.section}`, secs: [] });
    groups[groups.length - 1].secs.push(s);
  }
  for (const g of groups) {
    const verses: Verse[] = g.secs.map((s, k) => ({ v: String(k + 1), t: s.text, n: g.label(s) }));
    await writeChapter(WORK, VERSION, BOOK, ++ch, verses, undefined, g.title);
    total += verses.length;
  }
  console.log(`apollodorus: ${ch} chapters (${groups.filter((g) => g.title.startsWith("Book")).length} Library + ${groups.filter((g) => g.title.startsWith("Epitome")).length} Epitome), ${total} sections`);
}

if (process.argv[1]?.endsWith("import-apollodorus.ts"))
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
