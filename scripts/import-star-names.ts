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
      .replace(/&frasl;/g, "⁄") // Allen's fractions ("11⁄12"): an entity decodeEntities does not know
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<A\s+CLASS="added_link"[^>]*>\s*\[[\s\S]{0,300}?\]\s*(<\/A>|(?=<\/SPAN>))/gi, "") // only a link that is just "[…]"
      .replace(/<A\s+CLASS="ref"[\s\S]*?<\/A>/gi, "")
      .replace(/<A\s+ID="p\d+[a-z]?"\s*>\s*<SPAN CLASS="pagenum">[\s\S]*?<\/SPAN>\s*<\/A>/gi, "")
      .replace(/<SPAN CLASS="pagenum">[\s\S]*?<\/SPAN>/gi, "")
      .replace(/<BR\s*\/?>/gi, "\n")
      .replace(TAG, ""),
  )
    .replace(/&shy;|­/g, "")
    .replace(/⁠/g, "")
    .replace(/[ \t\r ]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/ ([,.;:!?])/g, "$1")
    .trim();
}

const prose = (h: string) => inline(h).replace(/\s*\n\s*/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim();

/** A poem's lines (one per <P>); a "signature" line names the source ("— Milton's Paradise Lost."); a "start"
 *  paragraph after the first begins a new stanza (blank line). */
function poemLines(h: string): string {
  const parts = h.split(/(?=<P\b)/i);
  const out: string[] = [];
  for (const p of parts) {
    const attrs = /^<P\b([^>]*)>/i.exec(p)?.[1] ?? "";
    const t = prose(p);
    if (!t) continue;
    if (/signature/i.test(attrs)) out.push(`— ${t}`);
    else {
      if (out.length && /\bstart|halfstart/i.test(attrs)) out.push("");
      out.push(t);
    }
  }
  return out.join("\n").trim();
}

/**
 * A page → its units in order. Nothing is captured by pattern: the whole body is turned into text, block tags
 * becoming paragraph breaks, so no text of Allen's outside a <P> (after a table, in a table cell) is lost.
 * Poems (verse DIVs and verse/exergue tables) and data tables become one unit each, kept line by line; an H2 or H3
 * that runs on into the next paragraph ("Ophiuchus vel Serpentarius, the Serpent-holder," / "γ, 4.3," then "has been
 * called …") is joined to it. Thayer's "★" separators are dropped.
 */
let pageJoins = 0;
function units(body: string): string[] {
  const blocks: string[] = [];
  const hold = (t: string) => (t ? `\n\n\u0001${blocks.push(t) - 1}\u0001\n\n` : "\n\n");
  body = body
    .replace(/<TABLE[^>]*CLASS="[^"]*\bimage\b[^"]*"[\s\S]*?<\/TABLE>/gi, "") // Thayer's pictures and captions
    .replace(/<TABLE[^>]*CLASS="(?:verse|exergue)"[^>]*>([\s\S]*?)<\/TABLE>/gi, (_, h: string) => hold(poemLines(h)))
    .replace(/<DIV[^>]*CLASS="[^"]*\bverse\b[^"]*"[^>]*>([\s\S]*?)<\/DIV>/gi, (_, h: string) => hold(poemLines(h)))
    // the Introduction's closing epigraphs: each one with its source (a "right" paragraph) as "— source"
    .replace(/<TABLE[^>]*CLASS="caps"[^>]*>([\s\S]*?)<\/TABLE>/gi, (_, h: string) => {
      const lines: string[] = [];
      for (const p of h.split(/(?=<P\b)/i)) {
        const t = prose(p);
        if (!t) continue;
        if (/^<P\b[^>]*\bright\b/i.test(p) && lines.length) lines[lines.length - 1] += `\n— ${t}`;
        else lines.push(t);
      }
      return lines.map(hold).join("");
    })
    .replace(/<TABLE\b[^>]*>([\s\S]*?)<\/TABLE>/gi, (_, h: string) =>
      /\u0001/.test(h) ? `\n\n${h.replace(/<\/?(TR|TD|TH|TBODY)\b[^>]*>/gi, "\n\n")}\n\n` : // a layout table around a poem
      hold(
        h
          .split(/<TR\b[^>]*>/i)
          .map((row) => row.split(/<T[DH]\b[^>]*>/i).map(prose).filter(Boolean).join("  "))
          .filter(Boolean)
          .join("\n"),
      ),
    )
    .replace(/<H[23]\b[^>]*>([\s\S]*?)<\/H[23]>/gi, (_, h: string) => `\n\n\u0003${prose(h)}\n\n`)
    .replace(/<\/?(P|DIV|BLOCKQUOTE|UL|OL|LI|HR|CENTER)\b[^>]*>/gi, "\n\n");
  const out: string[] = [];
  const kept = new Set<number>(); // units that were held blocks (poems, tables, epigraphs): never joined
  let heading = "";
  for (const chunk of body.split(/\n\s*\n/)) {
    const held = /^\s*\u0001(\d+)\u0001\s*$/.exec(chunk);
    let t = held ? blocks[Number(held[1])] : prose(chunk);
    if (!t || /^[★*·\s]+$/.test(t)) continue;
    if (t.startsWith("\u0003")) {
      if (heading) out.push(heading);
      heading = t.slice(1);
      continue;
    }
    if (heading) {
      if (!held && (/[,;:—-]$/.test(heading) || /^[a-z]/.test(t))) t = `${heading} ${t}`;
      else out.push(heading);
      heading = "";
    }
    // a paragraph the transcription broke at a page break (no closing stop, next part lower case): joined again
    const k = out.length - 1;
    if (!held && k >= 0 && !kept.has(k) && !/[.!?:;"'”’)\]—]$/.test(out[k]) && /^[a-z]/.test(t)) {
      out[k] = `${out[k]} ${t}`;
      pageJoins++;
      continue;
    }
    if (held) kept.add(out.length);
    out.push(t);
  }
  if (heading) out.push(heading);
  for (const t of out) if (/[\u0001\u0003]|<[A-Za-z/]/.test(t)) throw new Error(`star-names: markup left: ${t.slice(0, 80)}`);
  return out;
}

/**
 * Typing slips in the transcription → the 1899 printing (each checked in the scan's text). Found by a word check
 * against the scan and by review; the transcription was not read through line by line against the scan.
 */
const FIXES: [string, string][] = [
  ["published at Venetian in", "published at Venice in"],
  ["is not greatly about three thousand", "is not greatly above three thousand"],
  ["obligations for this useful suggestions", "obligations for useful suggestions"],
  ["690  1500  , —", "690  1500,—"],
  ["our dictionaries, without exception, are singularly", "our dictionaries are, without exception, singularly"],
  ["thus stimulating obstructs more", "thus stimulating others more"],
  ["I have as been aided", "I have also been aided"],
  ["Al Razi, are his birthplace", "Al Razi, from his birthplace"],
  ["was collaborator was his noted fellow-countryman Nasssr", "was collaborator with his noted fellow-countryman Nasr"],
  ["opinions of the ac philosophers", "opinions of the ancient philosophers"],
  ["tennyson's", "Tennyson's"],
  ["Some of these letters maybe from", "Some of these letters may be from"],
  ["Ita variability", "Its variability"],
  ["Tune oritur", "Tunc oritur"],
  ["Someone, however, has", "Some one, however, has"],
  ["came across anyone of them", "came across any one of them"],
  ["the maps of today", "the maps of to-day"],
];
const fixUsed = new Set<string>();
const fix = (t: string) => FIXES.reduce((s, [a, b]) => (s.includes(a) ? (fixUsed.add(a), s.split(a).join(b)) : s), t);

/** Whole page, before splitting: Thayer's popups carry HTML ("<P CLASS=center>sic") inside their attributes. */
const prep = (html: string) =>
  html
    .replace(/<!--\s*<A CLASS="added_link"[\s\S]*?-->\s*\[[\s\S]*?\]\s*<!--[\s\S]*?-->/gi, "") // a disabled added link, bracket still shown
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<A\s+HREF="[^"]*"[^>]*>\s*\[(?:(?!<\/A>)[\s\S]){0,200}?\]\s*<\/A>/gi, "") // an added "[I.32]" link without its class
    .replace(/<A\s+CLASS="(comment|correction)"[\s\S]*?nd\(\);"\s*>[\s\S]*?<\/A>/gi, "") // Thayer's "º" marks (sic …)
    .replace(/<SPAN CLASS="added_link">[\s\S]{0,3000}?\]\s*(<\/A>\s*)?<\/SPAN>/gi, "") // his added "[Hdt. I.131]" links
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
          const t = prose(m[2].replace(/<A CLASS="note"[\s\S]*$/i, "")).replace(/\s*★\s*/g, " ").trim();
          if (t) notes.push(`Note ${m[1]}. ${t}`);
        }
      }
    }
    for (const t of text) if (/LacusCurtius|Bill Thayer|Thayer's Note|public domain ONLY|onMouse|HREF=/i.test(t)) throw new Error(`star-names: site text left in ${name}: ${t.slice(Math.max(0, t.search(/LacusCurtius|Bill Thayer|Thayer.s Note|public domain ONLY|onMouse|HREF=/i) - 150), t.search(/LacusCurtius|Bill Thayer|Thayer.s Note|public domain ONLY|onMouse|HREF=/i) + 80)}`);
    const verses: Verse[] = [...text, ...(notes.length ? ["The Author's Notes", ...notes] : [])].map((t, k) => ({ v: String(k + 1), t: fix(t) }));
    await writeChapter(WORK, VERSION, BOOK, i + 1, verses, undefined, title);
    total += verses.length;
    console.log(`${String(i + 1).padStart(3)} ${title.padEnd(28)} ${String(text.length).padStart(4)} paras ${String(notes.length).padStart(3)} notes`);
  }
  for (const [a] of FIXES) if (!fixUsed.has(a)) throw new Error(`star-names: fix not found: ${a}`);
  console.log(`star-names: ${names.length} chapters, ${total} units, ${pageJoins} paragraphs joined across page breaks`);
}

if (process.argv[1]?.endsWith("import-star-names.ts")) main().catch((e) => {
  console.error(e);
  process.exit(1);
});
