/**
 * Echoes (study lab page /echoes; my brother's tickets 7a62bb28 and, for V2, 522af5d0): where later texts quote, echo
 * or retell earlier ones. Plan and sources: docs/echoes-v2.md.
 *
 *   1. Quotations: the New Testament's quotations of the Old, and its clearest allusions, each labelled which it is
 *      (data/echoes/quotations.json, hand-compiled and checked against the KJV, scripts/echoes/check-quotes.py);
 *   2. Across traditions: accounts and sayings told in more than one tradition, the Bible quoting books outside it,
 *      the Gospel of Thomas beside the Gospels, and the Bible repeating itself, each side by side with what is alike
 *      and what differs (data/echoes/stories-*.json); parallels, never claims of borrowing (a relationship between
 *      texts is given only as a scholarly view, in "scholars");
 *   3. the map: the Bible's books linked by closeness of meaning (public/echoes/<book>.json, scripts/build-echoes.mts)
 *      or by the hand-checked quotations, and a constellation of the works that share stories.
 *
 * The data ships as three static files built by scripts/build-echoes-v2.mts (public/echoes/v2/): quotations.json and
 * stories.json carry the texts of every verse they show (so the page never loads whole books), verses.json is the
 * small index the reader's verse menu reads to offer "Echoes". Nothing here imports the catalog, so the verse menu's
 * lazy import stays small.
 *
 * A reference is "work/book/chapter:verse", or "work/book/chapter:verse-verse" within one chapter.
 */

/** The 66 books in order, Old Testament first (the same ids as public/texts/bible). */
export const ECHO_BOOKS =
  "gen exo lev num deu jos jdg rut 1sa 2sa 1ki 2ki 1ch 2ch ezr neh est job psa pro ecc sng isa jer lam ezk dan hos jol amo oba jon mic nam hab zep hag zec mal mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev".split(
    " ",
  );
/** Index of Matthew: books before it are the Old Testament. */
export const NT_START = 39;

/** The version each work is shown in (scripts/echoes/show.py has the same list). */
export const ECHO_VERSION: Record<string, string> = {
  bible: "kjv",
  tanakh: "jps1917",
  quran: "pickthall",
  gilgamesh: "thompson",
  thomas: "mattison",
  enoch: "charles",
  "ot-pseudepigrapha": "charles-apot",
  "nt-apocrypha": "james-ant",
  "enuma-elish": "budge",
  hammurabi: "johns",
  analects: "legge-an",
  "tao-te-ching": "legge-ttc",
  mahabharata: "ganguli",
  phaenomena: "mair-ar",
  hadith: "hadith-en-ai",
  mishnah: "kulp",
  talmud: "davidson",
  dhammapada: "sujato",
  metamorphoses: "riley",
  "popol-vuh": "spence",
  kojiki: "chamberlain",
  "book-of-the-dead": "renouf",
  hesiod: "evelyn-white",
  jubilees: "charles-jub",
  "mesha-stele": "ginsburg",
  ptahhotep: "gunn",
  jataka: "rhys-davids",
  kural: "aiyar",
  gathas: "mills",
  "legends-jews": "ginzberg",
  mencius: "ai-men",
  zhuangzi: "giles",
  ggs: "khalsa",
  gita: "besant",
  upanishads: "muller",
  vedas: "griffith",
  edda: "bellows",
  "prose-edda": "anderson",
  apollodorus: "frazer-apd",
  lotus: "soothill",
  "hidden-words": "bahai-hw",
  jaina: "jacobi",
  "midrash-rabbah": "sefaria-midrash",
};
/** Versions that are our own AI translations: their texts carry a label wherever they are shown. */
export const AI_VERSIONS = new Set(["hadith-en-ai", "ai-men"]);

export type VerseRef = { work: string; book: string; chapter: number; verse: string; end?: string };
const REF_RE = /^([a-z0-9-]+)\/([a-z0-9-]+)\/(\d{1,3}):(\d{1,4})(?:-(\d{1,4}))?$/;
export const isRef = (s: string) => REF_RE.test(s);
export function parseVerse(s: string): VerseRef {
  const m = REF_RE.exec(s);
  if (!m) {
    const [work = "", book = "", cv = "0:0"] = s.split("/");
    const [c, v] = cv.split(":");
    return { work, book, chapter: Number(c), verse: v ?? "" };
  }
  return { work: m[1], book: m[2], chapter: Number(m[3]), verse: m[4], end: m[5] };
}
/** Every single verse a reference covers ("bible/mrk/1:2-3" → the two verses). */
export function expandRef(s: string): string[] {
  const r = parseVerse(s);
  if (!r.end) return [`${r.work}/${r.book}/${r.chapter}:${r.verse}`];
  const out: string[] = [];
  for (let v = Number(r.verse); v <= Number(r.end); v++) out.push(`${r.work}/${r.book}/${r.chapter}:${v}`);
  return out;
}
/** A verse's place in the 66-book order, for sorting (other works sort after, by name). */
export function bibleOrder(s: string): number {
  const r = parseVerse(s);
  const b = ECHO_BOOKS.indexOf(r.book);
  return r.work === "bible" && b >= 0 ? b * 1e6 + r.chapter * 1e3 + Number(r.verse) : 1e9;
}

/* ---------------- the data ---------------- */

export type EchoKind = "quote" | "allusion";
/** A New Testament verse (or few) and the Old Testament verse(s) it quotes or alludes to; full references. */
export type Quote = { id: string; nt: string; ot: string[]; kind: EchoKind; note?: string };
export type QuotesFile = { texts: Record<string, string>; items: Quote[] };

export type StoryGroup = "quran" | "traditions" | "beyond" | "thomas" | "repeats";
export const STORY_GROUPS: { id: StoryGroup; name: string; about: string }[] = [
  { id: "quran", name: "Bible and Quran", about: "Accounts the Bible and the Quran both tell, each in its own words, and a few the Quran shares with early Christian writings outside the Bible." },
  { id: "traditions", name: "Across traditions", about: "Stories and sayings found in traditions far apart: the flood, creation, the golden rule and more." },
  { id: "beyond", name: "Other books quoted", about: "Places where the New Testament quotes or echoes books outside the Hebrew Bible, some of them scripture for some churches." },
  { id: "thomas", name: "Thomas and the Gospels", about: "Sayings of Jesus in the Gospel of Thomas beside the same sayings in the Gospels." },
  { id: "repeats", name: "The Bible repeats itself", about: "Passages the Old Testament gives twice, word for word or nearly." },
];
/** One work's telling: where it is, where "Read" opens, and a few of its own verses to read here. */
export type Telling = { work: string; where: string; read: string; verses: string[] };
export type Story = {
  id: string;
  title: string;
  group: StoryGroup;
  kind: "story" | "saying" | "law" | "history";
  summary: string;
  tellings: Telling[];
  alike: string;
  differ: string;
  /** Only where a relationship between the texts is discussed, as scholars' views. */
  scholars?: string;
};
export type StoriesFile = { texts: Record<string, { t: string; n?: string }>; items: Story[] };
/** verse → 1 (in a quotation), 2 (in a story), 3 (both) */
export type EchoIndex = Record<string, number>;

function loader<T>(url: string) {
  let p: Promise<T> | null = null;
  return () => {
    if (!p) {
      p = fetch(url).then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<T>;
      });
      p.catch(() => {
        p = null;
      });
    }
    return p;
  };
}
export const loadQuotes = loader<QuotesFile>("/echoes/v2/quotations.json");
export const loadStories = loader<StoriesFile>("/echoes/v2/stories.json");
export const loadEchoIndex = loader<EchoIndex>("/echoes/v2/verses.json");

/** The quotations and stories a verse is part of (either side, inside ranges too). */
export function echoesIn(ref: string, quotes: Quote[], stories: Story[]): { quotes: Quote[]; stories: Story[] } {
  const has = (r: string) => expandRef(r).indexOf(ref) >= 0;
  return {
    quotes: quotes.filter((q) => has(q.nt) || q.ot.some(has)),
    stories: stories.filter((s) => s.tellings.some((t) => t.verses.some(has))),
  };
}

/** The Echoes page opened on a verse (/echoes?v=bible/isa/7:14). */
export const echoesHrefOf = (ref: string) => `/echoes?v=${ref}`;
/** The verse menu's link: the page opened on this verse, or null when it has no echoes. */
export function echoesLink(ref: string): Promise<string | null> {
  return loadEchoIndex().then(
    (ix) => (ix[ref] ? echoesHrefOf(ref) : null),
    () => null,
  );
}

/* ---------------- the page's list and address (Study lab v3, docs/study-lab-design-v3.md 5.5) ---------------- */

/** One quotation as the page's list shows it (no texts: those load with the file). Passed from the server. */
export type QuoteRow = { id: string; nt: string; ot: string[]; kind: EchoKind };
/** One story as the gallery shows it: its works in order of telling. */
export type StoryRow = { id: string; title: string; group: StoryGroup; kind: Story["kind"]; works: string[] };
export const quoteRows = (items: readonly Quote[]): QuoteRow[] => items.map((q) => ({ id: q.id, nt: q.nt, ot: q.ot, kind: q.kind }));
export const storyRows = (items: readonly Story[]): StoryRow[] =>
  items.map((s) => ({ id: s.id, title: s.title, group: s.group, kind: s.kind, works: s.tellings.map((t) => t.work).filter((w, i, a) => a.indexOf(w) === i) }));

export type EchoSection = "quotes" | "stories" | "maps";
/** What an address asks the page for (every parameter the page has ever read, plus ?kind= and ?p= from v3). */
export type EchoesAsk = {
  verse?: string;
  story?: string;
  /** the New Testament book quoting (the list's group) */
  book?: string;
  /** the Old Testament book quoted (a filter) */
  from?: string;
  kind?: EchoKind;
  /** the list's page (1 when absent) */
  page: number;
  /** a story group (the gallery's group) */
  group?: StoryGroup;
  /** a tradition's work the stories are told in (a filter) */
  work?: string;
  /** where the page should open: the older ?tab= (quotes | stories | map), or what the other parameters point at */
  section?: EchoSection;
};

export function readEchoesAddress(search: string): EchoesAsk {
  const q = new URLSearchParams(search);
  const get = (k: string) => q.get(k) ?? "";
  const out: EchoesAsk = { page: 1 };
  const v = get("v");
  const story = get("story");
  const book = get("book");
  const from = get("from");
  const kind = get("kind");
  const group = get("group");
  const work = get("work");
  const p = Number(get("p") || "1");
  if (isRef(v)) out.verse = v;
  if (/^[a-z0-9-]{1,40}$/.test(story)) out.story = story;
  if (ECHO_BOOKS.indexOf(book) >= NT_START) out.book = book;
  const f = ECHO_BOOKS.indexOf(from);
  if (f >= 0 && f < NT_START) out.from = from;
  if (kind === "quote" || kind === "allusion") out.kind = kind;
  if (STORY_GROUPS.some((g) => g.id === group)) out.group = group as StoryGroup;
  if (/^[a-z0-9-]{1,40}$/.test(work)) out.work = work;
  if (Number.isFinite(p) && p >= 1) out.page = Math.floor(p);
  const tab = get("tab");
  if (tab === "quotes" || tab === "stories") out.section = tab;
  else if (tab === "map") out.section = "maps";
  else if (out.story || out.group || out.work || (out.verse && parseVerse(out.verse).work !== "bible")) out.section = "stories";
  else if (out.verse || out.book || out.from || out.kind || out.page > 1) out.section = "quotes";
  return out;
}

/** The quotation a verse opens: the first that quotes from it in the New Testament, else the first that quotes it. */
export function pairFor(verse: string, quotes: readonly { id: string; nt: string; ot: string[] }[]): string | undefined {
  const has = (r: string) => expandRef(r).indexOf(verse) >= 0;
  const nt = quotes.filter((q) => has(q.nt))[0];
  if (nt) return nt.id;
  const ot = quotes.filter((q) => q.ot.some(has))[0];
  return ot ? ot.id : undefined;
}

/**
 * The parameters the page keeps in its address; anything else (others' parameters) is kept as written. ?v= and ?tab= are
 * read once and then dropped (Fable, Dec 24): a reload keeps the book and page the reader went on to, rather than
 * jumping back to the verse's quotation.
 */
const OWN = ["v", "tab", "book", "from", "kind", "p", "group", "work", "story"];
export type EchoesPlace = { book?: string; from?: string; kind?: EchoKind; page?: number; group?: string; work?: string; story?: string };
export function writeEchoesAddress(search: string, at: EchoesPlace): string {
  const h = search.indexOf("#");
  const hash = h >= 0 ? search.slice(h) : "";
  const query = (h >= 0 ? search.slice(0, h) : search).replace(/^\?/, "");
  const kept = query.split("&").filter((part) => part !== "" && OWN.indexOf(part.split("=")[0]) < 0);
  const add = (k: string, val: string | number | undefined) => {
    if (val !== undefined && val !== "") kept.push(`${k}=${encodeURIComponent(String(val))}`);
  };
  add("book", at.book);
  add("from", at.from);
  add("kind", at.kind);
  if (at.page && at.page > 1) add("p", Math.floor(at.page));
  add("group", at.group);
  add("work", at.work);
  add("story", at.story);
  return (kept.length ? `?${kept.join("&")}` : "") + hash;
}
