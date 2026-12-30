/**
 * The download formats of "Reuse this text" (src/lib/reuse.ts), as plain functions over one book at a time, so the
 * Worker route (src/app/api/reuse/[work]/[file]/route.ts) can stream a whole version book by book and
 * scripts/test-reuse.mts can check them against data/texts without a server.
 *
 *   txt   one line per verse, "chapter:verse<TAB>text", under "# Book" and "## Chapter n" heads
 *   json  our own format: the version's credits, then each book as the site stores it ({ chapters: { "1": { verses } } })
 *   usfm  (Bibles only) one standard USFM file per book, in a zip: \v is the KJV-grid verse number the site lines
 *         versions up on, \vp the version's own number where it differs, "\v 25-26" a verse cell that covers two
 *
 * No newer web APIs than the Worker and Node 18 have (TextEncoder, CompressionStream).
 */
import type { Version } from "./schema";

/** A book as packed for the site (scripts/pack-texts.ts): public/texts/<work>/<version>/<book>.json. */
export type PackedVerse = { v: string; t: string; to?: string; n?: string; cont?: string; ins?: { at: number; t: string }[] };
export type PackedChapter = { verses: PackedVerse[]; note?: string; title?: string; head?: string };
export type PackedBook = { work: string; version: string; book: string; chapters: Record<string, PackedChapter> };
export type ExportBook = { id: string; name: string; data: PackedBook };

export type ExportMeta = { version: Version; credit: string; ours: string | null; site: string; url: string };

const chapterNums = (b: PackedBook) => Object.keys(b.chapters).map(Number).sort((x, y) => x - y);

const GRID_NOTE =
  "Verse numbers follow the KJV verse grid that Verses Across lines versions up on; where this version numbers a verse differently, its own number is kept as well.";

/* ---------- plain text ---------- */

export function textHeader(m: ExportMeta): string {
  const v = m.version;
  return [
    `${v.name} (${v.abbr})`,
    `Licence: ${v.license}`,
    `Credit: ${m.credit}`,
    ...(m.ours ? [`Optional extra line: ${m.ours}`] : []),
    `Downloaded from ${m.url}`,
    `One line per ${v.work === "bible" ? "verse" : "verse or paragraph"}: chapter:number, a tab, the text. "1:25-26" is one passage the version gives as one (its words cover both numbers).`,
    ...(v.work === "bible" ? [`${GRID_NOTE} (Those own numbers are in the JSON and USFM downloads.)`] : []),
    "",
  ].join("\n");
}

export function textBook(b: ExportBook): string {
  const out: string[] = [`# ${b.name}`, ""];
  for (const c of chapterNums(b.data)) {
    const ch = b.data.chapters[String(c)];
    out.push(`## Chapter ${c}${ch.title ? `: ${ch.title}` : ""}`);
    if (ch.head) out.push(ch.head);
    if (ch.note) out.push(`(${ch.note})`);
    for (const x of ch.verses) {
      if (x.cont) continue; // its words are in the cell it points to
      out.push(`${c}:${x.v}${x.to ? `-${x.to}` : ""}\t${x.t.split("\n").join("\n\t")}`);
    }
    out.push("");
  }
  return out.join("\n") + "\n";
}

/* ---------- JSON ---------- */

export function jsonHead(m: ExportMeta): string {
  const v = m.version;
  const version = {
    id: v.id,
    work: v.work,
    abbr: v.abbr,
    name: v.name,
    language: v.language,
    dir: v.dir,
    year: v.year,
    ...(v.yearNote ? { yearNote: v.yearNote } : {}),
    kind: v.kind,
    translator: v.translator,
    license: v.license,
    attribution: v.attribution,
    sourceUrl: v.sourceUrl,
    versification: v.versification,
  };
  const head = {
    format: "verses-across-text/1",
    about:
      "Each book's chapters as the site stores them. A verse: v = verse number (on the work's shared verse grid), t = text, n = the version's own number where it differs, to = this cell also covers verses up to here, cont = this verse's words are inside the cell at that chapter:verse (t is empty), ins = printed instructions shown with the verse (not part of its words; at = lines of t before it).",
    version,
    credit: m.credit,
    ...(m.ours ? { optionalCredit: m.ours } : {}),
    downloadedFrom: m.url,
  };
  const s = JSON.stringify(head);
  return `${s.slice(0, -1)},"books":[`;
}

export const jsonBook = (b: ExportBook, first: boolean) => `${first ? "" : ","}${JSON.stringify({ book: b.id, name: b.name, chapters: b.data.chapters })}`;
export const JSON_TAIL = "]}\n";

/* ---------- USFM ---------- */

/** USFM book code: our Bible book ids are USFM's, lowercased ("gen", "1ma", "man"). */
export const usfmCode = (id: string) => id.toUpperCase();

/**
 * Words safe inside USFM, where "\\" starts a marker, "//" is an optional line break and "~" a no-break space: a
 * backslash becomes "∖" (U+2216), a tilde "∼" (U+223C), and "//" gets a word joiner between its slashes. Said in each
 * file's notes; usfmUnsafe undoes it.
 */
export const usfmSafe = (s: string) => s.replace(/\\/g, "∖").replace(/~/g, "∼").replace(/\/\//g, "/\u2060/");
export const usfmUnsafe = (s: string) => s.replace(/\/\u2060\//g, "//").replace(/∼/g, "~").replace(/∖/g, "\\");

export function usfmBook(b: ExportBook, m: ExportMeta): string {
  const v = m.version;
  // header and note lines: one line, no backslash (their URLs keep their "//"); words shown as text: usfmSafe
  const one = (s: string) => s.replace(/\s*\n\s*/g, " ").replace(/\\/g, "∖");
  const words = (s: string) => usfmSafe(one(s));
  const out = [
    `\\id ${usfmCode(b.id)} ${one(`${v.name} (${v.abbr}), from ${m.site}`)}`,
    "\\usfm 3.0",
    "\\ide UTF-8",
    `\\rem Licence: ${one(v.license)}`,
    `\\rem Credit: ${one(m.credit)}`,
    ...(m.ours ? [`\\rem Optional extra line: ${one(m.ours)}`] : []),
    `\\rem Downloaded from ${m.url}`,
    `\\rem ${GRID_NOTE} \\v is the grid number, \\vp the version's own (or the span of a passage that runs into the next chapter).`,
    "\\rem In the words, a backslash is written ∖, a tilde ∼, and // with a word joiner between the slashes, so they aren't read as USFM.",
    `\\h ${one(b.name)}`,
    `\\toc1 ${one(b.name)}`,
    `\\toc2 ${one(b.name)}`,
    `\\mt1 ${one(b.name)}`,
  ];
  for (const c of chapterNums(b.data)) {
    const ch = b.data.chapters[String(c)];
    out.push(`\\c ${c}`);
    if (ch.title) out.push(`\\cd ${words(ch.title)}`);
    if (ch.note) out.push(`\\rem ${one(ch.note)}`);
    if (ch.head) out.push(`\\d ${words(ch.head)}`);
    const verses = ch.verses.filter((x) => !x.cont);
    if (!verses.length) continue;
    out.push("\\p");
    for (const x of verses) {
      const range = x.to && !x.to.includes(":") ? `-${x.to}` : "";
      // a cell that runs into the next chapter ("to": "40:5") can't be a \v range: its span goes in \vp
      const vp = x.n ?? (x.to?.includes(":") ? `${c}:${x.v}-${x.to}` : undefined);
      const own = vp ? ` \\vp ${one(vp)}\\vp*` : "";
      out.push(`\\v ${x.v}${range}${own} ${usfmSafe(x.t).split("\n").join("\n\\q2 ")}`);
    }
  }
  return out.join("\n") + "\n";
}

/** The file name of a book inside the USFM zip: its canon position and code, as Paratext-style folders sort them. */
export const usfmFileName = (index: number, id: string) => `${String(index + 1).padStart(2, "0")}-${usfmCode(id)}.usfm`;

/* ---------- a small zip writer (deflate, one entry at a time) ---------- */

let CRC_TABLE: Uint32Array | null = null;
export function crc32(data: Uint8Array): number {
  if (!CRC_TABLE) {
    CRC_TABLE = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      CRC_TABLE[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

async function deflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const cs = new CompressionStream("deflate-raw");
  const res = new Response(new Blob([data as BlobPart]).stream().pipeThrough(cs));
  return new Uint8Array(await res.arrayBuffer());
}

export type ZipRecord = { name: Uint8Array; crc: number; size: number; csize: number; offset: number };

/**
 * One zip entry (local header + deflated data) and its record for the central directory. `offset` = bytes written
 * before it. Dates are left at 1980-01-01 (no clock in the file: the same text gives the same zip).
 */
export async function zipEntry(name: string, data: Uint8Array, offset: number): Promise<{ bytes: Uint8Array; rec: ZipRecord }> {
  const nm = new TextEncoder().encode(name);
  const comp = await deflateRaw(data);
  const crc = crc32(data);
  const h = new DataView(new ArrayBuffer(30));
  h.setUint32(0, 0x04034b50, true);
  h.setUint16(4, 20, true); // version needed
  h.setUint16(6, 0x0800, true); // UTF-8 names
  h.setUint16(8, 8, true); // deflate
  h.setUint16(10, 0, true);
  h.setUint16(12, 0x21, true); // 1980-01-01
  h.setUint32(14, crc, true);
  h.setUint32(18, comp.length, true);
  h.setUint32(22, data.length, true);
  h.setUint16(26, nm.length, true);
  h.setUint16(28, 0, true);
  const bytes = new Uint8Array(30 + nm.length + comp.length);
  bytes.set(new Uint8Array(h.buffer), 0);
  bytes.set(nm, 30);
  bytes.set(comp, 30 + nm.length);
  return { bytes, rec: { name: nm, crc, size: data.length, csize: comp.length, offset } };
}

/** The central directory and end record, after every entry (`offset` = bytes of all entries). */
export function zipEnd(recs: ZipRecord[], offset: number): Uint8Array {
  const parts: Uint8Array[] = [];
  let size = 0;
  for (const r of recs) {
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, 0x0800, true);
    c.setUint16(10, 8, true);
    c.setUint16(12, 0, true);
    c.setUint16(14, 0x21, true);
    c.setUint32(16, r.crc, true);
    c.setUint32(20, r.csize, true);
    c.setUint32(24, r.size, true);
    c.setUint16(28, r.name.length, true);
    c.setUint32(42, r.offset, true);
    const b = new Uint8Array(46 + r.name.length);
    b.set(new Uint8Array(c.buffer), 0);
    b.set(r.name, 46);
    parts.push(b);
    size += b.length;
  }
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, recs.length, true);
  e.setUint16(10, recs.length, true);
  e.setUint32(12, size, true);
  e.setUint32(16, offset, true);
  const out = new Uint8Array(size + 22);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  out.set(new Uint8Array(e.buffer), at);
  return out;
}
