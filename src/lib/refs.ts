/**
 * Find scripture references in free text (AI answers) and resolve them to a place in the library:
 * "John 3:16", "1 Cor 13:4–7", "Rom. 6:4", "Genesis 1", "Surah 2:255", "Quran 2:255", "Gita 2.47",
 * "MN 10", "SN 12.2", "AN 4.170", "Dhp 183". Book names match by full name or an unambiguous prefix;
 * books of the scripture being read win when a name exists in several (Genesis: Bible vs Tanakh).
 */
import { scriptureShelves, type BookRef } from "./catalog";

/** toChapter: a chapter range ("Genesis 2–3") runs from ref.chapter to this chapter. */
export type FoundRef = { start: number; end: number; ref: BookRef; verse?: string; to?: string; toChapter?: number; label: string };

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[.’']/g, "")
    .replace(/\s+/g, " ")
    .trim();

type Book = { work: string; id: string; name: string; chapters: number };
const BOOKS: Book[] = scriptureShelves.flatMap((r) =>
  r.collections.flatMap((c) =>
    c.items.flatMap((i) => (i.work && i.chapters && i.status !== "coming-soon" ? [{ work: i.work, id: i.id, name: i.name, chapters: i.chapters }] : [])),
  ),
);
const ALIASES: Record<string, { work: string; book: string }> = {
  surah: { work: "quran", book: "quran" },
  sura: { work: "quran", book: "quran" },
  quran: { work: "quran", book: "quran" },
  koran: { work: "quran", book: "quran" },
  "bhagavad gita": { work: "gita", book: "gita" },
  gita: { work: "gita", book: "gita" },
  bg: { work: "gita", book: "gita" },
  dhammapada: { work: "dhammapada", book: "dhp" },
  dhp: { work: "dhammapada", book: "dhp" },
  "yoga sutras": { work: "yoga-sutras", book: "ys" },
  ys: { work: "yoga-sutras", book: "ys" },
  psalm: { work: "bible", book: "psa" },
  ps: { work: "bible", book: "psa" },
  song: { work: "bible", book: "sng" },
  "song of songs": { work: "bible", book: "sng" },
  jn: { work: "bible", book: "jhn" },
  mt: { work: "bible", book: "mat" },
  mk: { work: "bible", book: "mrk" },
  lk: { work: "bible", book: "luk" },
  // short forms whose prefix also starts a Midrash Rabbah title ("Deuteronomy Rabbah") or is too short to be a prefix
  // (Fable, Dec 28); in the Tanakh the Tanakh's book of the same id is used. "Is" only with chapter:verse (findRefs).
  deut: { work: "bible", book: "deu" },
  dt: { work: "bible", book: "deu" },
  exod: { work: "bible", book: "exo" },
  ex: { work: "bible", book: "exo" },
  prov: { work: "bible", book: "pro" },
  ro: { work: "bible", book: "rom" },
  is: { work: "bible", book: "isa" },
  joh: { work: "bible", book: "jhn" },
  eze: { work: "bible", book: "ezk" },
};

/** Ordinary words that would otherwise prefix-match a book title ("Chapters (Khandhaka)", "Long Discourses"). */
const STOP = new Set([
  "chapter", "chapters", "verse", "verses", "book", "books", "part", "rule", "section", "page", "long", "middle", "short", "monks", "nuns", "the", "in", "see", "and",
  // Plain English that starts a sentence before a number ("Over 2,500 years" once linked to Mishneh Torah's "Overview",
  // "On 5 January" to "One Who Injures", "Catechism No. 2" to "Noah").
  "a", "an", "about", "above", "after", "again", "against", "ago", "all", "almost", "also", "among", "any", "around", "as", "at",
  "before", "below", "between", "but", "by", "cf", "compare", "day", "days", "during", "each", "even", "every", "for", "from",
  "here", "his", "her", "how", "if", "into", "it", "its", "just", "like", "line", "lines", "many", "more", "most", "much", "nearly",
  "no", "not", "note", "now", "number", "of", "on", "one", "only", "or", "other", "our", "over", "since", "some", "still", "than",
  "that", "then", "there", "these", "this", "those", "through", "to", "under", "until", "up", "upon", "volume", "vol", "was",
  "were", "what", "when", "where", "which", "while", "with", "year", "years", "you", "your", "step", "steps", "stage", "week",
  "weeks", "month", "months", "hour", "hours", "age", "ages", "level", "table", "figure", "fig", "item", "tablet", "tablets",
  "stanza", "canto", "hymn", "hymns", "ai", "chap",
  // A genre word, not a book: "Sutra 2.30" in an article about the Yoga Sutras once linked to the Jain Sutrakritanga.
  "sutra", "sutras",
]);

/** Whether a short name may stand for the longer book it starts: 4+ letters, or an abbreviation with a period ("Gen."). */
function prefixOk(n: string, raw: string): boolean {
  return n.length >= 4 || (n.length >= 3 && raw.trim().endsWith("."));
}

/** A book's name without its second name or note: "1 Samuel · Shmuel I" and "1 Samuel" are one name. */
const baseName = (name: string) => norm(name.split(/ · | \(/)[0]);

function findBook(name: string, preferWork?: string): Book | undefined {
  const n = norm(name);
  if (STOP.has(n)) return undefined;
  const alias = ALIASES[n];
  if (alias) {
    // A Bible alias read while in the Tanakh: use the Tanakh's book of the same id when there is one.
    const same = preferWork && BOOKS.find((b) => b.work === preferWork && b.id === alias.book);
    return same || BOOKS.find((b) => b.work === alias.work && b.id === alias.book);
  }
  const rank = (b: Book) => (b.work === preferWork ? 0 : b.work === "bible" ? 1 : 2);
  const exact = BOOKS.filter((b) => norm(b.name) === n || b.id === n.replace(/\s/g, "")).sort((a, b) => rank(a) - rank(b));
  if (exact[0]) return exact[0];
  if (!prefixOk(n, name)) return undefined;
  const prefix = BOOKS.filter((b) => norm(b.name).startsWith(n));
  const names = new Set(prefix.map((b) => baseName(b.name)));
  if (names.size !== 1) return undefined; // ambiguous ("J") or unknown
  return prefix.sort((a, b) => rank(a) - rank(b))[0];
}

// Book name (optionally "1 "/"2 "/"3 " first), chapter, optional verse(s).
const NAMED = /\b((?:[1-3]\s?)?[A-Z][a-zA-Z’']+\.?(?:\s(?:of\s)?[A-Z][a-zA-Z’']+)?)\s(\d{1,3})(?:\s?[:.]\s?(\d{1,3})(?:\s?[-–—‐‑‒]\s?(\d{1,3}))?|\s?[-–—‐‑‒]\s?(\d{1,3})(?!\s?[A-Z]|\s?[:.]\d))?\b/g; // "Genesis 2–3": group 5 is a range of chapters (not "John 3 – 1 John 4" or "Genesis 1–2:3"). Any dash: AI models also write — or the non-breaking ‑
// Pali canon: DN 2, MN 10, SN 12.2, AN 4.170
const NIKAYA = /\b(DN|MN|SN|AN)\s?(\d{1,2})(?:\.(\d{1,4}))?\b/g;

export function findRefs(text: string, preferWork?: string): FoundRef[] {
  const out: FoundRef[] = [];
  for (const m of text.matchAll(NIKAYA)) {
    const nik = m[1].toLowerCase();
    let book: string;
    let chapter: number;
    if (nik === "dn" || nik === "mn") {
      book = nik;
      chapter = Number(m[2]);
    } else {
      if (!m[3]) continue;
      book = `${nik}${m[2]}`;
      chapter = Number(m[3]);
    }
    const b = BOOKS.find((x) => x.work === "tipitaka" && x.id === book);
    if (b && chapter >= 1 && chapter <= b.chapters)
      out.push({ start: m.index!, end: m.index! + m[0].length, ref: { work: "tipitaka", book, chapter }, label: m[0] });
  }
  for (const m of text.matchAll(NAMED)) {
    if (out.some((o) => m.index! < o.end && m.index! + m[0].length > o.start)) continue;
    let name = m[1];
    let start = m.index!;
    // "In John 3:16" → the name is "John": drop a leading capitalised word that isn't a book.
    let b = findBook(name, preferWork);
    if (!b && name.includes(" ")) {
      const rest = name.slice(name.indexOf(" ") + 1);
      b = findBook(rest, preferWork);
      if (b) {
        start += name.length - rest.length;
        name = rest;
      }
    }
    if (!b) continue;
    if (norm(name) === "is" && !m[3]) continue; // "Is 53:5", never "is 3 times"
    const chapter = Number(m[2]);
    if (chapter < 1 || chapter > b.chapters) continue;
    // A bare "Genesis 1" is a reference; "Chapter 1" or "Verse 3" is not (no such book anyway).
    // "Genesis 2–3": a range of chapters (ticket b6bd30ae); a range that runs backwards or past the book stops at the first.
    const toCh = m[5] ? Number(m[5]) : undefined;
    const range = toCh !== undefined && toCh > chapter && toCh <= b.chapters;
    let end = m.index! + (m[5] && !range ? m[0].search(/\s?[-–—‐‑‒]\s?\d+$/) : m[0].length);
    let to = m[4];
    // "Psalm 115:5,8" / "Micah 6:6, 8": later verses of the same chapter listed after a comma → show the span from the
    // first to the last (hub e9965564). Only rising verse numbers, and not ", 4:2" (another chapter's reference).
    if (m[3] && !to) {
      // Whole numbers only (not the "2" of ", 23:1"), not a chapter ("4:2"), not a word or a book after it ("5 times",
      // "2 Corinthians"); each one higher than the one before, so "5:3, 1, 9" stays verse 3.
      const more = /^(?:\s?,\s?\d{1,3}(?!\d)(?![:.]\d)(?!\s?[A-Za-z]))+/.exec(text.slice(end));
      const nums = more ? more[0].match(/\d+/g)!.map(Number) : [];
      const rising = nums.length > 0 && nums.every((n, i) => n > (i ? nums[i - 1] : Number(m[3])));
      if (more && rising && nums[nums.length - 1] - Number(m[3]) <= 40) {
        to = String(nums[nums.length - 1]);
        end += more[0].length;
      }
    }
    out.push({ start, end, ref: { work: b.work, book: b.id, chapter }, verse: m[3], to, ...(range ? { toChapter: toCh } : {}), label: text.slice(start, end) });
  }
  return out.sort((a, b) => a.start - b.start);
}
