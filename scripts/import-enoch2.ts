/**
 * Import 2 Enoch, "The Book of the Secrets of Enoch" (Skylar's OK in chat, Dec 20 2026), from The Forgotten Books of
 * Eden, ed. Rutherford H. Platt, Jr. (New York, 1926; public domain in the US), as transcribed by the Internet Sacred
 * Text Archive (archive.sacred-texts.com/bib/fbe/, pages fbe108-fbe175 = chapters I-LXVIII). The text is the English of
 * the Slavonic Enoch as Platt printed it; verse numbers are the book's. Each chapter's one-line summary (Platt's) becomes the chapter title. Left out: Platt's introduction and
 * page numbers, his two footnotes and his reading note above chapter I. Chapter I verse 1 is the book's opening ("There was a wise man"). The book's verse numbers are kept as printed (chapter 48 has no verse 2). (An OCR import of Morfill and Charles's 1896 edition was tried first and was too rough to publish.)
 *
 *   npx tsx scripts/import-enoch2.ts    (downloads into data/raw/enoch2/fbe, cached; one text, as the Sacred Texts terms ask)
 */
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { resetVersion, ROOT, writeChapter, type Verse } from "./lib/world";
import { namedEntity } from "./lib/sacred-texts";

const RAW = path.join(ROOT, "data", "raw", "enoch2", "fbe");
const exists = (p: string) => access(p).then(() => true, () => false);

async function page(n: number) {
  const name = `fbe${n}.htm`;
  const file = path.join(RAW, name);
  if (!(await exists(file))) {
    const res = await fetch(`https://archive.sacred-texts.com/bib/fbe/${name}`, { headers: { "user-agent": "Mozilla/5.0 VersesAcross-import" } });
    if (!res.ok) throw new Error(`download ${name}: ${res.status}`);
    await mkdir(RAW, { recursive: true });
    await writeFile(file, await res.text());
  }
  return readFile(file, "utf8");
}

/** Plain slips in the transcription (checked against the page). */
const FIX: [string, string][] = [
  ["do mot fear", "do not fear"], // 1:10
  ["in my, heart", "in my heart"], // 41:2
  ["which are the, appointment", "which are the appointment"], // 48:1
];

const ENT: Record<string, string> = { nbsp: " ", amp: "&", quot: '"', lt: "<", gt: ">", mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };
const text = (h: string) =>
  h
    .replace(/\[paragraph continues\]/gi, " ") // sacred-texts' page-break marker
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&(\w+);/g, (m, n: string) => ENT[n] ?? namedEntity(n) ?? m)
    .replace(/\s+/g, " ")
    .trim();

async function main() {
  await resetVersion("enoch2", "platt");
  let total = 0;
  const problems: string[] = [];
  for (let n = 108; n <= 175; n++) {
    const ch = n - 107;
    let h = await page(n);
    // The chapter sits between the green "… at sacred-texts.com" credit line and the "Next:" link.
    const start = h.search(/at sacred-texts\.com<\/FONT/i);
    h = h.slice(start);
    h = h.slice(h.indexOf("</P>") + 4);
    const end = h.search(/<H3 ALIGN="CENTER">Footnotes|<A HREF="fbe\d+\.htm">Next:|<nav /i);
    if (end > 0) h = h.slice(0, end);
    let title: string | undefined;
    // Platt's one-line summary: the paragraph after the chapter number, before the chapter's first words, which are
    // printed in capitals ("IT came to pass", "I COMMANDED"). Its markup varies (centred or not, italic or not).
    const after = h.slice(h.search(/<\/h3>/i));
    const [p1, p2] = [...after.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((m) => m);
    // (39 opens "Oh my children" without capitals.) In 30 and 53 that paragraph is part of the text (the end of the third day; a bracketed saying), not a summary.
    if (ch !== 1 && ch !== 30 && ch !== 53 && p1 && p2 && (/^(?:[A-Z]{2,}|I [A-Z]{2,}|A ND)\b/.test(text(p2[1])) || ch === 39)) {
      title = text(p1[1]).replace(/([(\[])\s+/g, "$1").replace(/\s+([,.;:!?\])])/g, "$1").replace(/\.$/, "").trim();
      h = h.replace(p1[0], " ");
    }
    const verses: Verse[] = [];
    for (const [, attrs, inner] of h.matchAll(/<p([^>]*)>([\s\S]*?)<\/p>/gi)) {
      if (/name="page_/i.test(inner)) continue; // page number
      if (ch === 1 && /^An account of the mechanism/.test(text(inner))) continue; // Platt's reading note on the whole book
      const t = text(inner.replace(/&nbsp;<A NAME="fr_\d+"><\/A><A HREF="#fn_\d+">[\s\S]*?<\/A>/gi, "")); // footnote marks (Platt's two notes are left out)
      if (!t) continue;
      if (/align="?center/i.test(attrs)) {
        if (!title && !/^CHAPTER\b/i.test(t)) title = t.replace(/\.$/, "");
        continue;
      }
      const m = /^(\d{1,3})\.?\s+(.*)$/.exec(t);
      const last = verses.length ? Number(verses[verses.length - 1].v) : 0;
      const expect = last + 1;
      // The book's own numbers are kept, even where it skips one (48 has no verse 2).
      if (m && Number(m[1]) > last && Number(m[1]) <= last + 2 && verses.length) verses.push({ v: m[1], t: m[2] });
      else if (!verses.length) verses.push({ v: "1", t }); // verse 1 is printed without its number
      else verses[verses.length - 1].t += " " + t; // a verse continued after a page break
      if (m && verses.length > 1 && Number(m[1]) !== expect && Number(m[1]) !== last) problems.push(`${ch}: number ${m[1]} where ${expect} was expected`);
    }
    for (const v of verses) {
      // The book prints the first word of each chapter in capitals ("ON the tenth Heaven").
      if (v.v === "1") {
        // The first word(s) are printed in capitals ("ON the", "I COMMANDED", "METHOSALAM"): first word capitalised, the rest lower case.
        v.t = v.t.replace(/^A ND\b/, "And"); // 14:1, a split in the source
        let first = true;
        v.t = v.t.replace(/^(?:[A-Z]+\b[ ,]*)+/, (run) => run.replace(/[A-Z]+/g, (w) => {
          const out = first ? (w === "I" ? w : w[0] + w.slice(1).toLowerCase()) : w === "I" ? w : w.toLowerCase();
          first = false;
          return out;
        }));
      }
      for (const [a, b] of FIX) v.t = v.t.replace(a, b);
      v.t = v.t.replace(/([(\[])\s+/g, "$1").replace(/\s+([,.;:!?\])])/g, "$1").trim();
      if (/\d/.test(v.t) && !/\b\d{2,}\b/.test(v.t)) problems.push(`${ch}:${v.v} has a digit: ${v.t.slice(0, 80)}`);
    }
    if (!verses.length) throw new Error(`chapter ${ch}: no verses`);
    await writeChapter("enoch2", "platt", "2en", ch, verses, undefined, title);
    total += verses.length;
  }
  console.log(`2 Enoch: 68 chapters, ${total} verses`);
  if (problems.length) console.log("Check:\n" + problems.join("\n"));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
