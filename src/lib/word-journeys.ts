/**
 * Word journeys (hidden study page, /word-journeys): the data side. One original-language word (a Strong's number)
 * followed through the Hebrew Old Testament or the Greek New Testament, from the interlinear data (STEP Bible's
 * TAHOT / TAGNT and TBESH / TBESG lexicons, Tyndale House, Cambridge, CC BY 4.0) served by /api/interlinear:
 *   lex/<H|G><thousands>.json   { "<strong>": [lemma, transliteration, gloss, longer gloss] }
 *   conc/<H|G><hundreds>.json   { "<strong>": { n, f: [forms], g: [glosses], r: ["<book> <ch>:<v> <form> <gloss>", …] } }
 * STEP splits some numbers into separate entries with a letter (H2617A "kindness", H2617B "shame"; H7965G–L the
 * senses of shalom): a "word" here is the plain number, with its lettered entries as senses you can switch on and off.
 * Concordance counts are verses (a word twice in one verse is listed once), in the KJV's verse numbering.
 */
import { wordKey } from "./lexicon-key";
import { INTERLINEAR_V } from "./interlinear-version";

export const OT_BOOKS = (
  "gen exo lev num deu jos jdg rut 1sa 2sa 1ki 2ki 1ch 2ch ezr neh est job psa pro ecc sng isa jer lam ezk dan hos jol amo oba jon mic nam hab zep hag zec mal"
).split(" ");
export const NT_BOOKS = "mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev".split(" ");
/** The usual sections, for the strip under the chart (counts of books, in order). */
export const OT_GROUPS = [
  { name: "Torah", n: 5 },
  { name: "History", n: 12 },
  { name: "Wisdom & Poetry", n: 5 },
  { name: "Prophets", n: 17 },
];
export const NT_GROUPS = [
  { name: "Gospels", n: 4 },
  { name: "Acts", n: 1 },
  { name: "Letters", n: 21 },
  { name: "Revelation", n: 1 },
];

/**
 * Starting words, by theme (Word journeys V2, docs/word-journeys-v2.md): each one checked by
 * scripts/test-word-journeys.mts against the search index (it occurs, so it has a journey). The hints are short
 * plain-English pointers, not definitions; the journey shows the lexicon's own glosses.
 */
export const THEMES: { id: string; name: string; words: { id: string; name: string; hint: string }[] }[] = [
  {
    id: "love",
    name: "Love and mercy",
    words: [
      { id: "H2617", name: "chesed", hint: "loyal love" },
      { id: "H7356", name: "racham", hint: "compassion" },
      { id: "H0160", name: "ahavah", hint: "love" },
      { id: "H2580", name: "chen", hint: "favour, grace" },
      { id: "G0026", name: "agapē", hint: "love" },
      { id: "G1656", name: "eleos", hint: "mercy" },
      { id: "G5485", name: "charis", hint: "grace" },
    ],
  },
  {
    id: "peace",
    name: "Peace and life",
    words: [
      { id: "H7965", name: "shalom", hint: "peace" },
      { id: "H5315", name: "nephesh", hint: "soul, life" },
      { id: "G1515", name: "eirēnē", hint: "peace" },
      { id: "G2222", name: "zōē", hint: "life" },
      { id: "G5590", name: "psuchē", hint: "soul, life" },
    ],
  },
  {
    id: "god",
    name: "God and spirit",
    words: [
      { id: "H0430", name: "elohim", hint: "God" },
      { id: "H3068", name: "YHWH", hint: "the LORD" },
      { id: "H7307", name: "ruach", hint: "spirit, wind" },
      { id: "H6918", name: "qadosh", hint: "holy" },
      { id: "H3519", name: "kavod", hint: "glory" },
      { id: "G4151", name: "pneuma", hint: "spirit, breath" },
      { id: "G2962", name: "kurios", hint: "lord" },
      { id: "G0040", name: "hagios", hint: "holy" },
      { id: "G1391", name: "doxa", hint: "glory" },
    ],
  },
  {
    id: "word",
    name: "Word and teaching",
    words: [
      { id: "H8451", name: "torah", hint: "teaching, law" },
      { id: "H1697", name: "davar", hint: "word, thing" },
      { id: "H0571", name: "emet", hint: "truth" },
      { id: "G3056", name: "logos", hint: "word" },
      { id: "G4487", name: "rhēma", hint: "spoken word" },
      { id: "G2098", name: "euangelion", hint: "good news" },
      { id: "G0225", name: "alētheia", hint: "truth" },
    ],
  },
  {
    id: "faith",
    name: "Faith and hope",
    words: [
      { id: "H0530", name: "emunah", hint: "faithfulness" },
      { id: "H0539", name: "aman", hint: "to be firm, believe" },
      { id: "H0982", name: "batach", hint: "to trust" },
      { id: "G4102", name: "pistis", hint: "faith" },
      { id: "G1680", name: "elpis", hint: "hope" },
    ],
  },
  {
    id: "turning",
    name: "Sin and turning",
    words: [
      { id: "H2403", name: "chattaah", hint: "sin, sin offering" },
      { id: "H7725", name: "shuv", hint: "to turn, return" },
      { id: "H3722", name: "kipper", hint: "to atone, cover" },
      { id: "H6666", name: "tsedaqah", hint: "righteousness" },
      { id: "G0266", name: "hamartia", hint: "sin" },
      { id: "G3341", name: "metanoia", hint: "repentance" },
      { id: "G1343", name: "dikaiosunē", hint: "righteousness" },
    ],
  },
  {
    id: "light",
    name: "Light and the way",
    words: [
      { id: "H0216", name: "or", hint: "light" },
      { id: "H1870", name: "derekh", hint: "way, road" },
      { id: "G5457", name: "phōs", hint: "light" },
      { id: "G3598", name: "hodos", hint: "way, road" },
    ],
  },
  {
    id: "covenant",
    name: "Covenant and kingdom",
    words: [
      { id: "H1285", name: "berit", hint: "covenant" },
      { id: "H4899", name: "mashiach", hint: "anointed" },
      { id: "G1242", name: "diathēkē", hint: "covenant" },
      { id: "G0932", name: "basileia", hint: "kingdom" },
      { id: "G5547", name: "Christos", hint: "anointed, Christ" },
    ],
  },
];
/** Every starting word, in theme order. */
export const STARTERS: { id: string; name: string; hint: string }[] = THEMES.flatMap((t) => t.words);

/**
 * The divine name gets no "Say it" respelling (Fable, Dec 23): Jewish reading tradition doesn't pronounce it, and
 * Strong's respelling ("yeh-ho-vaw'") is a 19th-century reading of the vowels of Adonai. Say how it is read instead.
 */
export const DIVINE_NAME: Record<string, string> = {
  H3068: "The divine name (YHWH). Traditionally read aloud as Adonai, \u201cmy Lord\u201d; the KJV prints it LORD.",
  H3069: "The divine name (YHWH), here written after Adonai. Traditionally read aloud as Elohim, \u201cGod\u201d; the KJV prints it GOD.",
  H3050: "Yah, a short form of the divine name (as in hallelu-yah). How it is said aloud differs between traditions.",
};

/**
 * How the divine name is written wherever the page would show a transliteration (headings, the word card, search
 * results, the word family, a verse's word by word): the letters, not a pronunciation (Fable, Dec 24). The KJV's own
 * renderings of these keep its capitals (LORD, GOD) instead of being lowercased.
 */
export const DIVINE_SHOWN: Record<string, string> = { H3068: "YHWH", H3069: "YHWH", H3050: "Yah" };
/** A transliteration to show: the divine name's own spelling for those numbers, else the lexicon's. */
export const shownTranslit = (base: string, translit: string) => DIVINE_SHOWN[base] ?? translit;

/**
 * The Hebrew and Greek words that are part of an "Across traditions" set (public/word-journeys/motifs.json), so a
 * journey can point there without loading the sets. scripts/test-word-journeys.mts checks it matches the built file.
 */
export const MOTIF_OF: Record<string, { id: string; title: string }> = {
  H2617: { id: "mercy", title: "Mercy and compassion" },
  H7356: { id: "mercy", title: "Mercy and compassion" },
  G1656: { id: "mercy", title: "Mercy and compassion" },
  H0160: { id: "love", title: "Love" },
  G0026: { id: "love", title: "Love" },
  H7965: { id: "peace", title: "Peace" },
  G1515: { id: "peace", title: "Peace" },
  H7307: { id: "spirit", title: "Spirit and breath" },
  G4151: { id: "spirit", title: "Spirit and breath" },
  H1697: { id: "word", title: "Word" },
  G3056: { id: "word", title: "Word" },
  H0216: { id: "light", title: "Light" },
  G5457: { id: "light", title: "Light" },
  H1870: { id: "way", title: "The way" },
  G3598: { id: "way", title: "The way" },
};

/** "h2617", "G26", "g0026a" → "H2617" / "G0026" (the plain number, four digits); null if it isn't one. */
export function normStrong(s: string): string | null {
  const m = /^\s*([hg])\s*0*(\d{1,4})\s*[a-z]?\s*$/i.exec(s);
  if (!m || m[2] === "") return null;
  return m[1].toUpperCase() + m[2].padStart(4, "0");
}
/** "H0430" → "H430", as Strong's (and the KJV's tags) write it. */
export const shortStrong = (base: string) => base.replace(/^([HG])0*/, "$1");
/** The entry key a tag stands for ("H2617A", "G0026"), or null. */
export const keyOf = (tag: string) => {
  const m = /^([HG]\d{4}[A-Z]?)/.exec(tag ?? "");
  return m ? m[1] : null;
};
const belongs = (key: string, base: string) => key.slice(0, 5) === base && /^[HG]\d{4}[A-Z]?$/.test(key);

const cache = new Map<string, Promise<unknown>>();
/** A JSON file, fetched once per page (and kept by the browser's cache between visits); null if it can't be had. */
export function getJson<T>(url: string): Promise<T | null> {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url).then(
      (r) => (r.ok ? r.json() : null),
      () => null,
    );
    cache.set(url, p);
    void p.then((d) => {
      if (d === null) cache.delete(url); // a failed load isn't kept: the next look tries again
    });
  }
  return p as Promise<T | null>;
}

export type Lex = [string, string, string, string];
export type ConcEntry = { n: number; f: string[]; g: string[]; r: string[] };
export type Sense = { key: string; lex: Lex | null; conc: ConcEntry | null };

// ?v (scripts/build-interlinear.mts): a new build's files are never mixed with last week's cached ones
const lexShard = (base: string) => `/api/interlinear/lex/${base[0]}${Math.floor(parseInt(base.slice(1, 5), 10) / 1000)}.json?v=${INTERLINEAR_V}`;
const concShard = (base: string) => `/api/interlinear/conc/${base[0]}${Math.floor(parseInt(base.slice(1, 5), 10) / 100)}.json?v=${INTERLINEAR_V}`;

/** Every lettered entry of one number, with its lexicon line and its places. null: the data couldn't be loaded. */
export async function loadWord(base: string): Promise<Sense[] | null> {
  const [lex, conc] = await Promise.all([getJson<Record<string, Lex>>(lexShard(base)), getJson<Record<string, ConcEntry>>(concShard(base))]);
  if (!lex && !conc) return null;
  const keys = new Set<string>();
  for (const k of Object.keys(lex ?? {})) if (belongs(k, base)) keys.add(k);
  for (const k of Object.keys(conc ?? {})) if (belongs(k, base)) keys.add(k);
  return [...keys]
    .map((key) => ({ key, lex: lex?.[key] ?? null, conc: conc?.[key] ?? null }))
    .sort((a, b) => (b.conc?.n ?? 0) - (a.conc?.n ?? 0) || (a.key < b.key ? -1 : 1));
}

export type Place = { book: string; bi: number; ch: number; v: string; form: string; gloss: string; keys: string[] };

/** The places of the chosen senses, merged into canonical order (a verse with two senses is one place). */
export function placesOf(senses: Sense[], on: Set<string>): Place[] {
  const books = senses[0]?.key[0] === "G" ? NT_BOOKS : OT_BOOKS;
  const byVerse = new Map<string, Place>();
  for (const s of senses) {
    if (!on.has(s.key) || !s.conc) continue;
    for (const x of s.conc.r) {
      const [book, cv, fi, gi] = x.split(" ");
      const id = `${book} ${cv}`;
      const had = byVerse.get(id);
      if (had) {
        if (had.keys.indexOf(s.key) < 0) had.keys.push(s.key);
        continue;
      }
      const [ch, v] = cv.split(":");
      byVerse.set(id, { book, bi: books.indexOf(book), ch: parseInt(ch, 10), v, form: s.conc.f[+fi] ?? "", gloss: s.conc.g[+gi] ?? "", keys: [s.key] });
    }
  }
  return [...byVerse.values()].sort((a, b) => a.bi - b.bi || a.ch - b.ch || parseInt(a.v, 10) - parseInt(b.v, 10));
}

/* ---------- search: by transliteration, Hebrew / Greek letters, or English gloss ---------- */

export type Found = { base: string; lemma: string; translit: string; glosses: string[]; verses: number };
type Row = Found & { tkey: string; lemmaKey: string; gl: string[] };

const rows = new Map<"H" | "G", Promise<Row[]>>();
/**
 * One language's word list (public/word-journeys/<H|G>.json, built by scripts/build-word-journeys-index.mts: only
 * words that occur, with short glosses; about 150 KB / 100 KB gzipped), loaded only when someone searches it.
 */
function wordList(lang: "H" | "G"): Promise<Row[]> {
  let p = rows.get(lang);
  if (!p) {
    p = getJson<[string, string, string, string, number][]>(`/word-journeys/${lang}.json`).then((list) =>
      (list ?? []).map(([base, lemma, translit, glosses, verses]) => {
        const gs = glosses ? glosses.split("|") : [];
        return { base, lemma, translit, glosses: gs, verses, tkey: wordKey(translit), lemmaKey: wordKey(lemma), gl: gs.map((g) => g.toLowerCase()) };
      }),
    );
    rows.set(lang, p);
    void p.then((list) => {
      if (!list.length) rows.delete(lang); // nothing loaded (offline): try again next time
    });
  }
  return p;
}

/** Best matches first: the exact spelling or meaning, then words starting with it, then words containing it. */
export async function searchWords(q: string, langs: ("H" | "G")[]): Promise<Found[]> {
  const text = q.trim().toLowerCase();
  if (text.length < 2) return [];
  const key = wordKey(text);
  const lists = await Promise.all(langs.map(wordList));
  const whole = new RegExp(`(^|[\\s:;,(/-])${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[\\s:;,)/-])`);
  const hits: { r: Row; score: number }[] = [];
  for (const list of lists)
    for (const r of list) {
      let score = 99;
      if (key && (r.tkey === key || r.lemmaKey === key)) score = 0;
      for (const g of r.gl) {
        if (g === text) score = Math.min(score, 1);
        else if (whole.test(g)) score = Math.min(score, 2);
      }
      if (score > 3 && key.length >= 2 && (r.tkey.indexOf(key) === 0 || r.lemmaKey.indexOf(key) === 0)) score = 3;
      if (score > 4) for (const g of r.gl) if (g.indexOf(text) >= 0) score = Math.min(score, text.length >= 3 ? 4 : 99);
      if (score < 99) hits.push({ r, score });
    }
  // within a score: the most used words first
  hits.sort((a, b) => a.score - b.score || b.r.verses - a.r.verses);
  return hits.slice(0, 30).map(({ r }) => ({ base: r.base, lemma: r.lemma, translit: r.translit, glosses: r.glosses, verses: r.verses }));
}

/* ---------- verse texts ---------- */

export type BookText = { chapters: Record<string, { verses: { v: string; t: string }[] }> };
/** Interlinear words of a chapter: [original, transliteration, gloss, strong, grammar]. */
export type IWord = [string, string, string, string, number];

export const kjvBook = (book: string) => getJson<BookText>(`/texts/bible/kjv/${book}.json`);
export const interChapter = (book: string, ch: number) => getJson<Record<string, IWord[]>>(`/api/interlinear/${book}/${ch}.json?v=${INTERLINEAR_V}`);

/* ---------- the word family (Strong's derivations) and the sets across traditions ---------- */

/** A word Strong's says is built from this one: [plain number, lemma, transliteration, gloss, verses]. */
export type Kin = [string, string, string, string, number];
/** The words built from a word (scripts/build-word-family.mts); [] when none (a shard with no parents has no file). */
export async function childrenOf(base: string): Promise<Kin[]> {
  const shard = `${base[0]}${Math.floor(parseInt(base.slice(1, 5), 10) / 200)}`;
  const s = await getJson<Record<string, Kin[]>>(`/word-journeys/family/${shard}.json`);
  if (s === null) return [];
  return s[base] ?? [];
}
/** The parts of a Strong's derivation note: plain text, and the numbers it names (as plain four-digit numbers). */
export function derivParts(deriv: string): { t: string; num?: string }[] {
  const out: { t: string; num?: string }[] = [];
  const re = /([HG])(\d{1,4})/g;
  let at = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(deriv))) {
    if (m.index > at) out.push({ t: deriv.slice(at, m.index) });
    out.push({ t: m[0], num: m[1] + m[2].padStart(4, "0") });
    at = m.index + m[0].length;
  }
  if (at < deriv.length) out.push({ t: deriv.slice(at) });
  return out;
}

export type MotifVerse = {
  ref: string;
  work: string;
  book: string;
  ch: number;
  v: string;
  /** The word as this verse writes it (checked by the build). */
  forms: string[];
  /** part: the quote is a marked part of the verse. */
  orig: { version: string; abbr: string; text: string; part?: boolean };
  en: { version: string; abbr: string; text: string; part?: boolean };
};
export type MotifEntry = {
  trad: string;
  article: string;
  lang: string;
  word: string;
  translit: string;
  strong?: string;
  count?: number;
  gloss: string;
  own: string;
  verses: MotifVerse[];
};
export type Motif = {
  id: string;
  title: string;
  line: string;
  entries: MotifEntry[];
  compare: { kind: "related" | "unrelated" | "translation"; text: string }[];
  /** total: the Hebrew word's verses (in the sense, if given); of: those with Septuagint text lined up; hit: with the Greek family. */
  lxx: { strong: string; greek: string; sense?: string; total: number; of: number; hit: number }[];
};
/** The sets across traditions (scripts/build-word-motifs.mts), loaded when the tab opens; null if it couldn't be had. */
export const loadMotifs = () => getJson<{ motifs: Motif[]; credits: string[] }>("/word-journeys/motifs.json");

/* ---------- Study lab v3 (docs/study-lab-design-v3.md 5.3): the opening word, the ideas, the address ---------- */

/** The word the page opens on when the address names none: chesed, loyal love (my brother, hub be41a263). */
export const DEFAULT_WORD = "H2617";

/** The ideas across traditions, in the file's order (the chips are in the first HTML, before motifs.json loads). */
export const MOTIF_LIST: { id: string; title: string }[] = Object.values(MOTIF_OF).filter((m, i, a) => a.findIndex((x) => x.id === m.id) === i);

/** The same idea's word in the other testament (chesed → eleos), for the thread's "the New Testament is Greek" line. */
export function counterpartOf(base: string): string | null {
  const m = MOTIF_OF[base];
  if (!m) return null;
  for (const k of Object.keys(MOTIF_OF)) if (k[0] !== base[0] && MOTIF_OF[k].id === m.id) return k;
  return null;
}

export type JourneyAddress = {
  /** ?w=H2617 / ?w=h2617 / ?w=H2617A: the plain number, four digits. */
  word: string | null;
  /** ?m=mercy: that idea across traditions (an id-shaped value; the page checks it against the ideas). */
  motif: string | null;
  /** ?m= or the old tab address ?view=across: go to Across traditions. */
  across: boolean;
  /** ?g=psa: the verse list's book (ItemBrowser's group); ?p=2 its page. */
  group: string | null;
  page: number;
};

/** Every address the page has had (?w=, ?m=, ?view=across) and the new list place (?g=, ?p=). */
export function readJourneyAddress(search: string): JourneyAddress {
  const q = new URLSearchParams(search);
  const w = q.get("w");
  const m = q.get("m");
  const g = q.get("g");
  const p = Number(q.get("p") ?? "1");
  const motif = m && /^[a-z-]{2,30}$/.test(m) ? m : null;
  return {
    word: w ? normStrong(w) : null,
    motif,
    across: !!motif || q.get("view") === "across",
    group: g && /^[0-9a-z]{3}$/.test(g) ? g : null,
    page: Number.isFinite(p) && p >= 1 ? Math.floor(p) : 1,
  };
}

/**
 * The query string for the page as it is: ?w= (only when a word was chosen), the list's ?g=/?p=, and in the Across
 * traditions view ?m= (an idea someone chose) or else ?view=across. Every other parameter and the #hash are kept as
 * written.
 */
export function writeJourneyAddress(search: string, s: { word?: string | null; motif?: string | null; group?: string | null; page?: number; across?: boolean }): string {
  const h = search.indexOf("#");
  const hash = h >= 0 ? search.slice(h) : "";
  const query = (h >= 0 ? search.slice(0, h) : search).replace(/^\?/, "");
  const ours = ["w", "m", "view", "g", "p"];
  const kept = query.split("&").filter((part) => {
    if (!part) return false;
    let k = part.split("=")[0].replace(/\+/g, " ");
    try {
      k = decodeURIComponent(k);
    } catch {
      /* (kept as written) */
    }
    return ours.indexOf(k) < 0;
  });
  if (s.word) kept.push(`w=${shortStrong(s.word)}`);
  if (s.across && s.motif) kept.push(`m=${encodeURIComponent(s.motif)}`);
  else if (s.across) kept.push("view=across");
  if (s.group && s.group !== "all") kept.push(`g=${encodeURIComponent(s.group)}`);
  if (s.page && s.page > 1) kept.push(`p=${Math.floor(s.page)}`);
  return (kept.length ? `?${kept.join("&")}` : "") + hash;
}
