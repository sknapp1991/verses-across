/**
 * Richard Hinckley Allen, Star-Names and Their Meanings (New York: G. E. Stechert, 1899; public domain in the US),
 * for Library Across (Non-fiction › Science). Asked for by the Astro Claude (SkiesAcross cites it for most star
 * stories); Skylar's OK in chat, Dec 8 2026.
 *
 * Text: Bill Thayer's proofread transcription on LacusCurtius (penelope.uchicago.edu/Thayer/E/Gazetteer/Topics/
 * astronomy/_Texts/secondary/ALLSTA/home.html). His rule: a page whose URL has ONE asterisk is public domain (every
 * chapter page here), so only Allen's 1899 text is taken. Left out, as Thayer's own work: his lettered notes
 * ("Thayer's Notes") and their marks, the pictures and their captions, his added links ("[Phaen. 205]"), page numbers.
 * Allen's own numbered footnotes ("The Author's Notes") are kept, at the end of each chapter, marks removed from the text.
 * Checked against the archive.org scan of the 1899 printing (starnamesandthe00allegoog), also in data/raw/star-names/.
 *
 * Pages are fetched once into data/raw/star-names/lacuscurtius/ (git-ignored; _pages.txt = the home page's order).
 * Chapter = one page of the home page (Introduction, the constellations A–Z, Lunar Mansions, Zodiac, Galaxy …);
 * verse = paragraph, star heading or poem (poems keep their line breaks).
 *
 *   npx tsx scripts/import-star-names.ts
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { decodeEntities, resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";

export const WORK = "star-names";
export const BOOK = "star-names";
export const VERSION = "allen-sn";
const RAW = path.join(ROOT, "data", "raw", "star-names", "lacuscurtius");

/** A tag, quote-aware: Thayer's onMouseOver attributes hold "<\/SPAN>" and ">" inside quotes. */
const TAG = /<(?:[^>"]|"[^"]*")*>/g;

/** Inline HTML → text: tags, comments, page numbers and note marks out; Thayer's added links out. */
function inline(h: string): string {
  return decodeEntities(
    h
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<A\s+CLASS="added_link"[\s\S]*?<\/A>/gi, "")
      .replace(/<A\s+CLASS="ref"[\s\S]*?<\/A>/gi, "")
      .replace(/<A\s+ID="p\d+[a-z]?"\s*>\s*<SPAN CLASS="pagenum">[\s\S]*?<\/SPAN>\s*<\/A>/gi, "")
      .replace(/<SPAN CLASS="pagenum">[\s\S]*?<\/SPAN>/gi, "")
      .replace(/<BR\s*\/?>/gi, "\n")
      .replace(TAG, ""),
  )
    .replace(/&shy;|­/g, "")
    .replace(/⁠/g, "")
    .replace(/[ \t\r]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/ ([,.;:!?])/g, "$1")
    .trim();
}

/** A page → its units in order: paragraphs, star headings (H3) and poems (TABLE CLASS="verse"). */
function units(body: string): string[] {
  const out: string[] = [];
  // Thayer's pictures: <TABLE … CLASS="… image" …> … </TABLE> (no nested tables inside).
  body = body.replace(/<TABLE[^>]*CLASS="[^"]*\bimage\b[^"]*"[\s\S]*?<\/TABLE>/gi, "");
  const re =
    /<TABLE[^>]*CLASS="(?:verse|exergue)"[^>]*>([\s\S]*?)<\/TABLE>|<H3[^>]*>([\s\S]*?)<\/H3>|<H2[^>]*>([\s\S]*?)<\/H2>|<P\b[^>]*>([\s\S]*?)(?=<P\b|<\/DIV>|<H[23]|<TABLE|<HR|$)/gi;
  let heading = ""; // an H2 that opens Allen's first sentence ("Ophiuchus vel Serpentarius, the Serpent-holder,") joins it
  for (const m of body.matchAll(re)) {
    if (m[1] !== undefined) {
      // A poem, or an epigraph whose last line (P CLASS="signature") names its source.
      const lines = [...m[1].matchAll(/<P\b([^>]*)>([\s\S]*?)(?=<P\b|<\/TD>|<\/DIV>|$)/gi)]
        .map((x) => (/signature/i.test(x[1]) ? "— " : "") + inline(x[2]).replace(/\n/g, " "))
        .filter((l) => l && l !== "— ");
      if (lines.length) out.push(lines.join("\n"));
    } else if (m[3] !== undefined) {
      heading = inline(m[3]).replace(/\n/g, " ");
    } else {
      let t = inline(m[2] ?? m[4]).replace(/\n/g, " ");
      if (heading) {
        t = /[,;:—-]$/.test(heading) || /^[a-z]/.test(t) ? `${heading} ${t}` : (out.push(heading), t);
        heading = "";
      }
      if (t) out.push(t);
    }
  }
  if (heading) out.push(heading);
  return out;
}

/** Whole page, before splitting: Thayer's popups carry HTML ("<P CLASS=center>sic") inside their attributes. */
const prep = (html: string) =>
  html
    .replace(/<!--\s*<A CLASS="added_link"[\s\S]*?-->\s*\[[\s\S]*?\]\s*<!--[\s\S]*?-->/gi, "") // a disabled added link, bracket still shown
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<A\s+CLASS="(comment|correction)"[\s\S]*?nd\(\);"\s*>[\s\S]*?<\/A>/gi, "") // Thayer's "º" marks (sic …)
    .replace(/<SPAN CLASS="added_link">\s*\[[\s\S]*?\]\s*(<\/A>\s*)?<\/SPAN>/gi, "") // his added "[Hdt. I.131]" links
    .replace(/\sonMouseOver="[\s\S]*?"\s*onMouseOut="nd\(\);"/gi, ""); // other popups: keep the link text

async function main() {
  const pages = [...new Set((await readFile(path.join(RAW, "_pages.txt"), "utf8")).split(/\r?\n/).map((s) => s.trim()).filter(Boolean))];
  // _pages.txt is sorted; take the home page's own order (its first link, a Virgo picture in the header, skipped).
  const home = (await readFile(path.join(RAW, "_home.html"), "utf8")).replace(/\s+/g, " ");
  const all = [...home.matchAll(/ALLSTA\/([A-Za-z_]+)\*\.html/g)].map((m) => m[1]);
  const order = all.slice(all.indexOf("Introduction")).filter((n, i, a) => a.indexOf(n) === i);
  const names = order.filter((n) => pages.some((p) => p.includes(`/${n}*.html`)));
  if (names.length !== pages.length) throw new Error(`star-names: ${names.length} pages in home order, ${pages.length} fetched`);

  await resetVersion(WORK, VERSION);
  let total = 0;
  for (const [i, name] of names.entries()) {
    const html = prep(await readFile(path.join(RAW, `${name}.html`), "utf8"));
    const title = inline(/<TITLE>([\s\S]*?)<\/TITLE>/i.exec(html)?.[1] ?? name).replace(/^LacusCurtius • Allen's Star Names\s*—\s*/, "");
    // The text runs from the first paragraph after the page header to the end-notes rule.
    const endAt = html.search(/<HR CLASS="endnotes">/i);
    const hb = html.search(/CLASS="headerbox"/i);
    const first = html.slice(hb).search(/<DIV CLASS="start|<TABLE CLASS="exergue"|<H2|<DIV CLASS="prose"|<P CLASS="justify"/i);
    if (hb < 0 || first < 0) throw new Error(`star-names: no text found in ${name}`);
    const startAt = hb + first;
    const body = html.slice(startAt, endAt > 0 ? endAt : html.search(/<TABLE CLASS="footer"/i));
    const text = units(body).filter((t) => !/^Thayer's Note/i.test(t));

    // Allen's notes: from "The Author's Notes" to "Thayer's Notes" (or the end).
    const notes: string[] = [];
    if (endAt > 0) {
      const tail = html.slice(endAt);
      const a = tail.search(/The Author's Notes?:/i);
      const thayer = tail.search(/Thayer's Notes?:/i);
      const b = thayer >= 0 ? thayer : tail.search(/<TABLE CLASS="footer"/i);
      if (a >= 0) {
        const block = tail.slice(a, b > a ? b : undefined);
        for (const m of block.matchAll(/<A CLASS="note" ID="note(\d+)"[\s\S]*?<\/A>([\s\S]*?)(?=<A CLASS="note" ID="note\d|<\/BODY>|<HR|<H2|$)/gi)) {
          const t = inline(m[2].replace(/<A CLASS="note"[\s\S]*$/i, "")).replace(/\n/g, " ");
          if (t) notes.push(`Note ${m[1]}. ${t}`);
        }
      }
    }
    for (const t of text) if (/LacusCurtius|Bill Thayer|Thayer's Note|public domain ONLY|onMouse|HREF=/i.test(t)) throw new Error(`star-names: site text left in ${name}: ${t.slice(Math.max(0, t.search(/LacusCurtius|Bill Thayer|Thayer.s Note|public domain ONLY|onMouse|HREF=/i) - 150), t.search(/LacusCurtius|Bill Thayer|Thayer.s Note|public domain ONLY|onMouse|HREF=/i) + 80)}`);
    const verses: Verse[] = [...text, ...(notes.length ? ["The Author's Notes", ...notes] : [])].map((t, k) => ({ v: String(k + 1), t }));
    await writeChapter(WORK, VERSION, BOOK, i + 1, verses, undefined, title);
    total += verses.length;
    console.log(`${String(i + 1).padStart(3)} ${title.padEnd(28)} ${String(text.length).padStart(4)} paras ${String(notes.length).padStart(3)} notes`);
  }
  console.log(`star-names: ${names.length} chapters, ${total} units`);
}

if (process.argv[1]?.endsWith("import-star-names.ts")) main().catch((e) => {
  console.error(e);
  process.exit(1);
});
