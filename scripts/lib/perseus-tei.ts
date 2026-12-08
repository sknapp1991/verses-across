/**
 * Perseus Digital Library TEI (PerseusDL/canonical-*Lit on GitHub) → plain sections. Used by the Apollodorus,
 * Pausanias and Hippocrates importers. The encoding is CC BY-SA 4.0 (credit Perseus in LICENSES.md); the translations are public domain.
 */

/** TEI fragment → plain text: notes out, lost gaps "…", verse lines on their own lines, tags out, entities decoded. */
export function plain(x: string): string {
  return x
    .replace(/<note\b[\s\S]*?<\/note>/g, "")
    // inline <bibl> outside notes = Perseus editors' source references ("Hom. Od. 21.15"); the Loeb prints them as footnotes
    // (a "." right after one belongs to the reference, not the text: "<bibl>Unknown</bibl>.")
    .replace(/<bibl\b[^>]*>[\s\S]*?<\/bibl>\.?/g, " ")
    // an editor's correction: keep the corrected reading only
    .replace(/<sic\b[^>]*>[\s\S]*?<\/sic>/g, "")
    .replace(/<gap\b[^>]*\/>|<gap\b[^>]*>\s*<\/gap>/g, " … ")
    .replace(/<(milestone|pb|lb|p|\/p)\b[^>]*>/g, " ") // paragraph/page marks can follow "birds." with no space
    .replace(/<l\b[^>]*>/g, "\u0001") // a quoted verse line starts a new line (marker survives the squeeze below)
    .replace(/<\/l>/g, "\u0001") // … and prose after the last line starts afresh
    .replace(/<[^>]+>/g, "")
    // angle brackets mark words the translator supplied; shown as ⟨ ⟩ so they can't be taken for markup
    .replace(/&lt; ?/g, "⟨")
    .replace(/ ?&gt;/g, "⟩")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ") // the XML's own line breaks are layout only
    .replace(/(\w)⟨/g, "$1 ⟨")
    .replace(/ ([,.;:!?])/g, "$1")
    .replace(/([[“]) /g, "$1") // Perseus spacing: "[ But" / "“ But" / "kibisis. ”"
    .replace(/ ([\]”])/g, "$1")
    .replace(/(\s*\u0001\s*)+/g, "\n")
    .trim();
}

export type Section = { book: string; chapter: string; section: string; text: string };

/** Walk the divs in order: book (if any), chapter, section; a section's text is everything inside it. */
export function sections(xml: string, hasBooks: boolean): Section[] {
  const body = xml.slice(xml.indexOf('<div type="translation"') >= 0 ? xml.indexOf('<div type="translation"') : xml.search(/<div n="urn:cts/));
  const out: Section[] = [];
  let book = "";
  let chapter = "";
  const re = /<div\b([^>]*)>|<\/div>/g;
  let open: { n: string; from: number } | null = null;
  for (let m = re.exec(body); m; m = re.exec(body)) {
    if (m[0] === "</div>") {
      if (open) {
        out.push({ book, chapter, section: open.n, text: plain(body.slice(open.from, m.index)) });
        open = null;
      }
      continue;
    }
    const attrs = m[1];
    const sub = /subtype="(\w+)"/.exec(attrs)?.[1];
    const n = /\bn="([^"]+)"/.exec(attrs)?.[1] ?? "";
    if (sub === "book") book = n;
    else if (sub === "chapter") chapter = n;
    else if (sub === "section") {
      if (open) throw new Error(`perseus-tei: nested section at ${chapter}.${n}`);
      open = { n, from: m.index + m[0].length };
    }
  }
  if (hasBooks && out.some((s) => !s.book)) throw new Error("perseus-tei: section outside a book");
  return out;
}
