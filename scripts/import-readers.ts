/**
 * Language readers (hub 78e33bc6): two public-domain school readers of children's stories and legends, one story per
 * chapter, on the Literature shelf's "Language Readers" collection (Library Across). The private learning paths
 * (src/lib/learning-paths.ts, src/lib/reader-guides.ts) link each story and give it a study guide.
 *
 *  - Spanish: E. C. Hills and Juan Cano, "Cuentos y leyendas, with exercises and vocabulary" (Boston: D. C. Heath, 1922;
 *    published in the US before 1930, so public domain there). Project Gutenberg doesn't have it; the Internet Archive
 *    has the University of Toronto copy (archive.org/details/cuentosyleyendas00hilluoft). Its OCR
 *    (cuentosyleyendas00hilluoft_djvu.txt, cached in data/raw/language-readers/, git-ignored) was cleaned up by a script
 *    and then proofread line by line against the page scans; the result is data/language-readers/cuentos-y-leyendas.es.txt
 *    ("## <n> <title>" per story, a blank line between paragraphs), which this script reads. The book's spelling and
 *    punctuation are kept; spacing is normalised (no space after ¡ ¿, none before ! ? ; : , .). Left out: running heads, page
 *    and margin line numbers, footnotes and their marks, illustration captions, the "Véase ..." notes, English glosses
 *    in brackets such as "(big)", and the Exercises and Vocabulary at the back.
 *  - French: H. A. Guerber, "Contes et légendes, 1re partie" (New York: American Book Company, 1895), Project Gutenberg
 *    #18873 (plain text, cached in data/raw/language-readers/pg18873.txt). Left out: Gutenberg's header and licence,
 *    the preface and table of contents, Guerber's English notes ("[Note 3: ...]") and their marks, and the Vocabulary.
 *    Gutenberg's "--" is printed as a dash "—", and one slip of its transcription is corrected
 *    against the 1895 printing (FR_FIXES); the French glosses Guerber put in the text, "(=parler)", stay.
 *
 * Chapter = story, verse = paragraph (a song keeps its line breaks).
 *
 *   npx tsx scripts/import-readers.ts
 *
 * → data/texts/cuentos-y-leyendas/hills-cano/cuentos-y-leyendas/<n>.json and
 *   data/texts/contes-et-legendes/guerber/contes-et-legendes/<n>.json. The works, versions and the shelf entries are in
 *   data/catalog.json and data/literature-catalog.json (refs), and this script checks they agree.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cached, gutenbergBody, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

export const ES = { work: "cuentos-y-leyendas", version: "hills-cano", book: "cuentos-y-leyendas" } as const;
export const FR = { work: "contes-et-legendes", version: "guerber", book: "contes-et-legendes" } as const;
const FR_URL = "https://www.gutenberg.org/cache/epub/18873/pg18873.txt";

export type Story = { title: string; paras: string[] };

/** The proofread Spanish transcription → stories in book order. */
export function parseSpanish(txt: string): Story[] {
  const parts = txt.replace(/\r\n/g, "\n").split(/^## /m).slice(1);
  return parts.map((p, i) => {
    const nl = p.indexOf("\n");
    const m = /^(\d+) (.+)$/.exec(p.slice(0, nl).trim());
    if (!m || Number(m[1]) !== i + 1) throw new Error(`cuentos: story heading ${i + 1} not found: ${p.slice(0, 40)}`);
    const paras = p
      .slice(nl + 1)
      .split(/\n\s*\n/)
      .map((x) => x.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    return { title: m[2], paras };
  });
}

/**
 * Slips in Gutenberg's transcription, each checked against the 1895 printing (archive.org contesetlgende00guer):
 * page 66 reads "si vous êtes assez gras." with no semicolon.
 */
export const FR_FIXES: [string, string][] = [["si vous êtes assez; gras.", "si vous êtes assez gras."]];

/** The Gutenberg file → Guerber's stories, titled as in the book's table of contents ("La Cabane au Toit de Fromage"). */
export function parseFrench(raw: string): Story[] {
  const body = gutenbergBody(raw);
  const toc = body.slice(body.indexOf("TABLE DES MATIERES"), body.indexOf("CONTES ET LÉGENDES.", body.indexOf("TABLE DES MATIERES")));
  const titles = toc
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !/^(TABLE DES|IÈRE PARTIE)/.test(l));
  const start = body.indexOf("LES TROIS OURS.[1]");
  const end = body.indexOf("\nVOCABULARY\n");
  if (start < 0 || end < 0) throw new Error("contes: text bounds not found");
  const text = body
    .slice(start, end)
    .replace(/\[Note \d+:[^\]]*\]\n?/g, "") // Guerber's English notes
    .replace(/\[\d+\]/g, "") // their marks
    .replace(/^\s*(\*\s+)+\*\s*$/gm, "")
    .replace(/--/g, "—");
  for (const [from] of FR_FIXES) if (!text.includes(from)) throw new Error(`contes: fix not found in the text: ${from}`);
  const fixed = FR_FIXES.reduce((t, [from, to]) => t.split(from).join(to), text);
  const chunks = fixed.split(/^([A-ZÀ-Ý][A-ZÀ-Ý' ,-]+)\.\s*$/m).slice(1);
  if (chunks.length / 2 !== titles.length) throw new Error(`contes: ${chunks.length / 2} stories, ${titles.length} in the contents`);
  const stories: Story[] = [];
  for (let k = 0; k < chunks.length; k += 2) {
    const heading = chunks[k].replace(/,/g, "").replace(/\s+/g, " ");
    const title = titles[k / 2];
    if (heading.toUpperCase() !== title.toUpperCase().replace(/,/g, "")) throw new Error(`contes: heading ${heading} where ${title} expected`);
    const paras = chunks[k + 1]
      .split(/\n\s*\n/)
      .filter((p) => p.trim())
      .map((p) =>
        /^ {3,}\S/.test(p.replace(/^\n+/, "")) // a song: keep its lines
          ? p.split("\n").map((l) => l.trim()).filter(Boolean).join("\n")
          : p.replace(/\s+/g, " ").trim(),
      );
    stories.push({ title, paras });
  }
  return stories;
}

/** What a story's text must never hold: Gutenberg's licence, the editors' notes, page furniture. */
export const NOT_STORY = /Project Gutenberg|Gutenberg|\[Note|Véase|Vocabulario|\(See\)|\(Note\)|\(big\)|EJERCICIO|CUENTOS Y LEYENDAS|\bebook\b/i;

async function main() {
  const lit = JSON.parse(await readFile(path.join(ROOT, "data", "literature-catalog.json"), "utf8")) as { refs: Record<string, { chapters: number }> };
  const cat = JSON.parse(await readFile(path.join(ROOT, "data", "catalog.json"), "utf8")) as { works: { id: string }[]; versions: { id: string; work: string }[] };

  const es = parseSpanish(await readFile(path.join(ROOT, "data", "language-readers", "cuentos-y-leyendas.es.txt"), "utf8"));
  const fr = parseFrench(await cached("language-readers", "pg18873.txt", FR_URL));

  for (const [ids, stories] of [
    [ES, es],
    [FR, fr],
  ] as const) {
    const ref = lit.refs[`ref:${ids.work}/${ids.book}`];
    if (!ref) throw new Error(`${ids.work}: no shelf entry in data/literature-catalog.json refs`);
    if (ref.chapters !== stories.length) throw new Error(`${ids.work}: ${stories.length} stories, the shelf says ${ref.chapters}`);
    if (!cat.works.some((w) => w.id === ids.work) || !cat.versions.some((v) => v.id === ids.version && v.work === ids.work)) throw new Error(`${ids.work}: work or version missing in data/catalog.json`);
    await resetVersion(ids.work, ids.version);
    let total = 0;
    for (let i = 0; i < stories.length; i++) {
      const s = stories[i];
      for (const p of s.paras) if (NOT_STORY.test(p)) throw new Error(`${ids.work} ${i + 1}: not story text: ${p.slice(0, 80)}`);
      const verses: Verse[] = s.paras.map((t, k) => ({ v: String(k + 1), t }));
      await writeChapter(ids.work, ids.version, ids.book, i + 1, verses, undefined, s.title);
      total += verses.length;
      console.log(`${ids.work} ${String(i + 1).padStart(2)} ${String(verses.length).padStart(4)} ¶  ${s.title}`);
    }
    console.log(`${ids.work}: ${stories.length} stories, ${total} paragraphs\n`);
  }
}

if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
