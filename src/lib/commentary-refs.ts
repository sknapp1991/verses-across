/**
 * Bible references inside the classic commentaries' notes (src/lib/commentary.ts), linked by the Commentary panel:
 * "see on …" cross-notes open that note in the panel, other references open the reader. Only the panel (loaded when
 * it first opens) imports this, so its abbreviation table isn't in a chapter's first script.
 */
/**
 * The abbreviations the commentaries use (Clarke: "Gen", "1Sam", "2Kgs", "Sol"; Barnes: "Mt", "Jn", "1Cor", "Ro",
 * plus his module's doubled-letter slips: "1Timm", "Gall", "Romm") → the site's book ids. Lower case, no spaces.
 */
const ABBR: Record<string, string> = {};
for (const [id, names] of Object.entries({
  gen: "gen ge genn genesis",
  exo: "exo ex exod exodus",
  lev: "lev le levv leviticus",
  num: "num nu numb numbers",
  deu: "deu de deut deuteronomy",
  jos: "jos josh joshua",
  jdg: "jdg jud judg judges",
  rut: "rut ru ruth",
  "1sa": "1sam 1sa 1samuel",
  "2sa": "2sam 2sa 2samuel",
  "1ki": "1kgs 1ki 1kin 1kings",
  "2ki": "2kgs 2ki 2kin 2kings",
  "1ch": "1chr 1ch 1chron 1chronicles",
  "2ch": "2chr 2ch 2chron 2chronicles",
  ezr: "ezr ezra",
  neh: "neh nehh nehemiah",
  est: "est esth esther",
  job: "job",
  psa: "psa ps pss psalm psalms",
  pro: "pro prov pr provo proverbs",
  ecc: "ecc eccl eccles ecclesiastes",
  sng: "sol song sng cant canticles songofsolomon songofsongs",
  isa: "isa is isaiah",
  jer: "jer je jeremiah",
  lam: "lam lamentations",
  ezk: "eze ezek ezk ezekiel",
  dan: "dan da daniel",
  hos: "hos hoss ho hosea",
  jol: "joe joel joell",
  amo: "amo am amos",
  oba: "oba ob obad obadiah",
  jon: "jon jonah",
  mic: "mic mi micah",
  nam: "nah nahh nahum",
  hab: "hab habakkuk",
  zep: "zep zeph zephaniah",
  hag: "hag haggai",
  zec: "zac zec zech zechariah",
  mal: "mal malachi",
  mat: "mat mt matt matthew",
  mrk: "mar mk mr mrk mark",
  luk: "luk lk lu lkke luke",
  jhn: "joh jn jnn jhn john",
  act: "act acts ac actst actsts",
  rom: "rom ro romm romans",
  "1co": "1cor 1co 1corinthians",
  "2co": "2cor 2co 2corinthians",
  gal: "gal ga gall galatians",
  eph: "eph ep ephesians",
  php: "phi php ph phil philippians",
  col: "col colossians",
  "1th": "1thes 1th 1thess 1thessalonians",
  "2th": "2thes 2th 2thess 2thessalonians",
  "1ti": "1tim 1ti 1timm 1timothy",
  "2ti": "2tim 2ti 2timm 2timothy",
  tit: "tit titus",
  phm: "plm phm philem philemon",
  heb: "heb he hebrews",
  jas: "jam jas james",
  "1pe": "1pet 1pe 1peter",
  "2pe": "2pet 2pe 2peter",
  "1jn": "1jn 1jo 1john",
  "2jn": "2jn 2jo 2john",
  "3jn": "3jn 3jo 3john",
  jud: "jde jude",
  rev: "rev re revv revelation",
}))
  for (const n of names.split(" ")) ABBR[n] = id;

/** The book id an abbreviation names ("1 Cor", "1Cor", "Ro"), if any. */
export const bookOfAbbr = (s: string) => ABBR[s.toLowerCase().replace(/[\s.]/g, "")];

export type NoteRef = { book: string; chapter: number; verse: number; to?: number };
/** A piece of a note's text: plain, or a reference (`note`: it points at the commentary's own note there, "see on …"). */
export type NoteSegment = string | { text: string; ref: NoteRef; note: boolean };

// "Gen 1:1", "1Sam 31:11", "1 Cor 13:4-7", "3 John 1:4", "Song of Solomon 2:1", "Ro. 3:4" (no lookbehind: Safari 15.6)
const NAMED = /\b([1-3]\s?)?([A-Z][a-z]{0,13}(?:\sof\s(?:Solomon|Songs))?)\.?\s(\d{1,3}):(\d{1,3})(?:\s?[-–]\s?(\d{1,3}))?/g;
// ", 5:3" / "; 8:2" / ", and 6:1" after a reference: the same book
const MORE = /^(\s*[,;]\s*(?:and\s+)?)(\d{1,3}):(\d{1,3})(?:\s?[-–]\s?(\d{1,3}))?/;
// "see on", "see the note on", "see the notes on", "Note on", "Notes at", "See Barnes "…" — just before a reference
const SEE_ON = /(?:\bsee\s+(?:also\s+)?(?:the\s+)?(?:notes?\s+(?:on|at)|on|barnes)|\bnotes?\s+(?:on|at))\s*["“]?\s*$/i;
const NOTE_AFTER = /^["”]?\s*\(note\)/;
const BETWEEN = /^["”]?\s*(?:\(note\))?\s*[,;]?\s*(?:and\s+)?$/;

/**
 * Splits a note's text into plain text and Bible references. A reference right after "see on" / "see the note on" /
 * "Notes on" (or followed by "(note)", Clarke's way) is a cross-note: it points at what the commentary says there;
 * references listed straight after one ("see on 1Sam 31:11, 1Sam 31:12" / "Lk 4:20, 5:3") are too.
 * `chapters`: a book's number of chapters, to skip impossible ones ("Gen 99:1"); unknown books are left as text.
 */
export function noteSegments(text: string, chapters: (book: string) => number | undefined): NoteSegment[] {
  type Hit = { start: number; end: number; ref: NoteRef };
  const hits: Hit[] = [];
  const valid = (book: string, c: number, v: number) => c >= 1 && v >= 1 && c <= (chapters(book) ?? 0);
  for (const m of text.matchAll(NAMED)) {
    // "1Sam" / "1 Cor"; a number before a name that isn't a numbered book is not part of it
    const numbered = m[1] ? bookOfAbbr(`${m[1]}${m[2]}`) : undefined;
    const book = numbered ?? bookOfAbbr(m[2]);
    if (!book) continue;
    const start = m.index! + (m[1] && !numbered ? m[1].length : 0);
    const c = Number(m[3]);
    const v = Number(m[4]);
    let end = m.index! + m[0].length;
    if (!valid(book, c, v)) continue;
    hits.push({ start, end, ref: { book, chapter: c, verse: v, ...(m[5] && Number(m[5]) > v ? { to: Number(m[5]) } : {}) } });
    // the references listed after it, without a book
    for (;;) {
      const more = MORE.exec(text.slice(end));
      if (!more) break;
      const mc = Number(more[2]);
      const mv = Number(more[3]);
      if (!valid(book, mc, mv)) break;
      const s = end + more[1].length;
      end += more[0].length;
      hits.push({ start: s, end, ref: { book, chapter: mc, verse: mv, ...(more[4] && Number(more[4]) > mv ? { to: Number(more[4]) } : {}) } });
    }
  }
  hits.sort((a, b) => a.start - b.start);
  const out: NoteSegment[] = [];
  let at = 0;
  let lastNote = false;
  let lastEnd = -1;
  for (const h of hits) {
    if (h.start < at) continue; // (overlapping matches: the first wins)
    const before = text.slice(Math.max(0, h.start - 48), h.start);
    const chained: boolean = lastEnd >= 0 && lastNote && BETWEEN.test(text.slice(lastEnd, h.start));
    const note: boolean = chained || SEE_ON.test(before) || NOTE_AFTER.test(text.slice(h.end));
    if (h.start > at) out.push(text.slice(at, h.start));
    out.push({ text: text.slice(h.start, h.end), ref: h.ref, note });
    at = h.end;
    lastEnd = h.end;
    lastNote = note;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}
