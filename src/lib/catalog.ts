/**
 * Catalog access (safe for client and server). The catalog is small static JSON;
 * scripture text itself is fetched per chapter as static files from /texts/...
 */
import raw from "../../data/catalog.json";
import lit from "../../data/literature-catalog.json";
import type { Catalog, CatalogItem, Collection, Religion, Version } from "./schema";
import { LIBRARY_SHELVES, ORIGINS, SITE_SIDE, type Side } from "./site";
import { litChapterTitle } from "./lit-labels";

type LitEdition = [gid: number, language: string, abbr: string, year: number, author: string, translator: string | null, yearNote: string | null];
type LitBook = [work: string, book: string, title: string, chapters: number, editions: LitEdition[]];
type LitCatalog = { books: LitBook[]; refs?: Record<string, CatalogItem>; shelves: { id: string; name: string; intro?: string; collections: { id: string; name: string; section?: string; about?: string; books: string[] }[] }[] };

/**
 * The scripture catalog, plus the Literature shelf (and its sections) expanded from its compact file
 * (data/literature-catalog.json): one work per book, one version per Gutenberg edition.
 */
function withLiterature(base: Catalog, l: LitCatalog): Catalog {
  const items = new Map<string, CatalogItem>();
  const works = [...base.works];
  const versions = [...base.versions];
  for (const [work, book, title, chapters, editions] of l.books) {
    works.push({ id: work, name: title, versification: work });
    items.set(work, { id: book, name: title, work, chapters, chapterName: title });
    for (const [gid, language, abbr, year, author, translator, yearNote] of editions) {
      const by = translator ? `${author}, translated by ${translator}` : author;
      versions.push({
        id: `pg${gid}`,
        work,
        abbr,
        name: `${title} (${by})`,
        language,
        kind: "native",
        dir: "ltr",
        year,
        ...(yearNote ? { yearNote } : {}),
        translator: translator ?? `${author} (written in ${language === "en" ? "English" : "the original language"})`,
        license: "Public Domain",
        attribution: `${by}, ${title}; public domain in the US; text from Project Gutenberg #${gid}.`,
        sourceUrl: `https://www.gutenberg.org/ebooks/${gid}`,
        licensed: false,
        versification: work,
      } as Version);
    }
  }
  // "ref:<work>/<book>": a book whose texts aren't a Gutenberg import (Paine's Age of Reason on Freethought).
  for (const [key, it] of Object.entries(l.refs ?? {})) items.set(key, it);
  const shelves: Religion[] = l.shelves.map((sh) => ({
    id: sh.id,
    name: sh.name,
    ...(sh.intro ? { intro: sh.intro } : {}),
    collections: sh.collections.map((c) => ({
      id: c.id,
      name: c.name,
      ...(c.section ? { section: c.section } : {}),
      ...(c.about ? { about: c.about } : {}),
      items: c.books.map((w) => items.get(w)!).filter(Boolean),
    })),
  }));
  return { ...base, works, versions, religions: [...base.religions, ...shelves] };
}

export const catalog = withLiterature(raw as unknown as Catalog, lit as unknown as LitCatalog);

export type BookRef = { work: string; book: string; chapter: number };

/** A short note shown under the chapter title of every chapter of a work (approved on the hub, 9c42a3b0, Nov 25). */
export const WORK_NOTES: Record<string, string> = {
  manu: "An ancient legal and religious text, presented as a historical source. Its rules on caste and on women reflect its time and are not endorsed here.",
};
export type BookEntry = CatalogItem & { religion: Religion; collection: Collection };

/** Versions shown when the user has not chosen any yet. */
export const DEFAULT_VERSIONS: Record<string, string[]> = {
  bible: ["kjv", "web", "rvr1909"],
  tanakh: ["jps1917", "mt"],
  "revelations-of-divine-love": ["warrack"],
  "practice-of-the-presence": ["revell"],
  "city-of-god": ["dods"],
  "westminster-standards": ["assembly"],
  "heidelberg-catechism": ["tiffin-1879"],
  "book-of-concord": ["triglotta"],
  "calvin-institutes": ["allen"],
  "book-of-common-prayer": ["us-1928"],
  "theologia-germanica": ["winkworth"],
  "interior-castle": ["stanbrook"],
  "dark-night-of-the-soul": ["lewis-zimmerman"],
  kural: ["aiyar"],
  "songs-of-kabir": ["tagore"],
  "shinran-psalms": ["yamabe-beck"],
  "kashf-al-mahjub": ["nicholson"],
  "yezidi-books": ["joseph"],
  kogoshui: ["kato-hoshino"],
  "tarjuman-al-ashwaq": ["nicholson-tarjuman"],
  "idea-of-the-holy": ["harvey-1925"],
  bijak: ["ahmad-shah"],
  "mysticism-underhill": ["underhill-1930"],
  "tamil-saivite-hymns": ["kingsbury-phillips"],
  "mandaean-john-book": ["mead"],
  vivekachudamani: ["madhavananda"],
  "alvar-hymns": ["hooper"],
  "plotinus-enneads": ["mackenna"],
  sallustius: ["murray"],
  siddur: ["singer"],
  "iamblichus-mysteries": ["taylor-iamblichus"],
  "porphyry-cave-nymphs": ["taylor-cave"],
  "porphyry-marcella": ["zimmern-marcella"],
  "porphyry-abstinence": ["taylor-abstinence"],
  "proclus-elements": ["taylor-elements"],
  hermetica: ["mead-hermes"],
  "awakening-of-faith": ["suzuki-awakening"],
  "bardo-thodol": ["evans-wentz-1927"],
  "sukhavati-smaller": ["muller-sukhavati"],
  "sukhavati-larger": ["muller-sukhavati-larger"],
  "heart-sutra": ["muller-heart"],
  amitayurdhyana: ["takakusu-amitayus"],
  "origin-of-man": ["nukariya-origin"],
  philo: ["yonge-philo"],
  "nt-apocrypha": ["james-ant"],
  "ot-pseudepigrapha": ["charles-apot"],
  "amazulu-unkulunkulu": ["callaway"],
  "amazulu-amatongo": ["callaway-amatongo"],
  "amazulu-diviners": ["callaway-diviners"],
  "amazulu-abatakati": ["callaway-abatakati"],
  "rig-veda-americanus": ["brinton", "nahuatl"],
  dhammapada: ["sujato", "pli"],
  tipitaka: ["sc-en", "sc-pli"],
  abhidhamma: ["abh-pli"],
  gita: ["besant", "sanskrit"],
  hyp: ["sinh"],
  enoch: ["charles"],
  thomas: ["mattison"],
  jubilees: ["charles-jub"],
  enoch2: ["platt"],
  enoch3: ["odeberg"],
  "testament-of-our-lord": ["cooper-maclean"],
  "epistle-apostles": ["james-epap"],
  meqabyan: ["ai-meq", "geez-meq"],
  didascalia: ["harden"],
  sinodos: ["ai-sin", "geez-sin"],
  galilee: ["ai-gal", "guerrier-gal"],
  qalementos: ["ai-qal", "grebaut-qal"],
  mishnah: ["kulp", "mishnah-he"],
  talmud: ["davidson", "talmud-he"],
  yerushalmi: ["guggenheimer", "yerushalmi-he"],
  "midrash-rabbah": ["sefaria-midrash", "midrash-he"],
  // Touger, not the public-domain Hyamson: it has nearly every treatise, so a first visit isn't an empty column.
  "mishneh-torah": ["touger", "mishneh-he"],
  hadith: ["hadith-ar"],
  upanishads: ["muller"],
  ramayana: ["griffith-ry"],
  ramcharitmanas: ["growse-rcm"],
  "vishnu-purana": ["wilson-vp"],
  vedas: ["griffith"],
  mahabharata: ["ganguli"],
  quran: ["pickthall", "tanzil"],
  "yoga-sutras": ["johnston"],
  "tao-te-ching": ["legge-ttc", "ttc-zh"],
  analects: ["legge-an", "analects-zh"],
  australian: ["parker"],
  "hidden-words": ["bahai-hw"],
  aqdas: ["bahai-aqdas"],
  ggs: ["khalsa", "ggs-gurmukhi"],
  lucretius: ["leonard"],
  meditations: ["long"],
  enchiridion: ["higginson"],
  "hume-dialogues": ["hume"],
  "age-of-reason": ["paine"],
  kojiki: ["chamberlain"],
  nihongi: ["aston"],
  jaina: ["jacobi"],
  "chinese-myths": ["werner"],
  yoruba: ["ogumefu"],
  zhuangzi: ["giles"],
  navaho: ["matthews"],
  sioux: ["mclaughlin"],
  gathas: ["mills"],
  mencius: ["ai-men", "mencius-zh"],
  huainanzi: ["ai-hnz", "huainanzi-zh"],
  "great-learning": ["legge-gl", "great-learning-zh"],
  "i-ching": ["legge-ic", "i-ching-zh"],
  mean: ["legge-mean", "mean-zh"],
  vendidad: ["darmesteter"],
  "kant-groundwork": ["abbott-gw"],
  "kant-practical": ["abbott-cpr"],
  "kant-pure": ["meiklejohn"],
  "perpetual-peace": ["campbell-smith"],
  yashts: ["darmesteter-yt"],
  yasna: ["mills-yasna"],
  "popol-vuh": ["spence"],
  "popol-vuh-full": ["ai-popol", "ximenez"],
  iliad: ["butler-il"],
  odyssey: ["butler-od"],
  hesiod: ["evelyn-white"],
  edda: ["bellows"],
  "prose-edda": ["anderson"],
  "ynglinga-saga": ["laing-ynglinga"],
  kalevala: ["kirby"],
  "book-of-the-dead": ["renouf"],
  lotus: ["soothill"],
  "lotus-kern": ["kern"],
  jataka: ["rhys-davids"],
  masnavi: ["redhouse"],
  "diamond-sutra": ["gemmell"],
  "art-of-war": ["giles-aow"],
  "golden-verses": ["redfield"],
  rubaiyat: ["fitzgerald"],
  hafiz: ["bell"],
  "legends-jews": ["ginzberg"],
  "guide-perplexed": ["friedlander"],
  "trent-catechism": ["mchugh-callan"],
  "carmina-gadelica": ["carmichael"],
  mabinogion: ["guest"],
  "voyage-of-bran": ["meyer-bran"],
  saxo: ["elton"],
  "russian-songs": ["ralston"],
  "cath-maige-tuired": ["stokes-moytura"],
  bustan: ["edwards"],
  josephus: ["whiston"],
  aesop: ["townsend"],
  ghazali: ["field"],
  sophocles: ["campbell"],
  aeschylus: ["morshead"],
  euripides: ["buckley"],
  epictetus: ["long-epictetus"],
  "cloud-of-unknowing": ["underhill"],
  "sepher-yetzirah": ["westcott"],
  zohar: ["mathers-idra", "demanhar"],
  "tomer-devorah": ["nataf-td"],
  kuzari: ["hirschfeld"],
  manu: ["buhler"],
  "kebra-nagast": ["budge-kn"],
  "surya-siddhanta": ["burgess-ss"],
  panchasiddhantika: ["thibaut-ps"],
  gilgamesh: ["thompson"],
  "enuma-elish": ["budge"],
  hammurabi: ["johns"],
  ptahhotep: ["gunn"],
  "shu-king": ["legge-shu"],
  "shih-king": ["legge-shih"],
  "hsiao-king": ["legge-hsiao"],
  aeneid: ["dryden"],
  metamorphoses: ["riley"],
  republic: ["jowett-rep"],
  nicomachean: ["chase"],
  metaphysics: ["ross-meta"],
  "star-names": ["allen-sn"],
  tetrabiblos: ["ashmand-tb"],
  argonautica: ["seaton-arg"],
  apollodorus: ["frazer-apd"],
  pausanias: ["jones-paus"],
  diodorus: ["oldfather-diod"],
  astronomica: ["creech-man"],
  "ptolemy-catalogue": ["peters-knobel"],
  hippocrates: ["jones-hipp"],
  callimachus: ["mair-call"],
  alexandra: ["mair-lyc"],
  phaenomena: ["mair-ar"],
  pindar: ["sandys-pin"],
  fasti: ["riley-fasti"],
  "seneca-morals": ["lestrange"],
  montaigne: ["cotton"],
  pensees: ["trotter"],
  "discourse-method": ["veitch"],
  "spinoza-ethics": ["elwes"],
  "emerson-essays": ["emerson"],
  "on-liberty": ["mill"],
  "wisdom-of-life": ["saunders"],
  zarathustra: ["common"],
  "beyond-good-evil": ["zimmern"],
  "russell-problems": ["russell"],
  varieties: ["james"],
  "freud-intro": ["hall"],
  "jung-unconscious": ["hinkle"],
  "the-crowd": ["le-bon"],
  "plato-dialogues": ["jowett-dial"],
  confessions: ["pusey"],
  imitation: ["benham"],
  leviathan: ["hobbes"],
  "second-treatise": ["locke"],
  "social-contract": ["cole"],
};

/** Where a first visit opens: Genesis 1 on Verses Across, Pride and Prejudice on Library Across. */
export const DEFAULT_LOCATION: BookRef =
  SITE_SIDE === "library" ? { work: "lit-pride-and-prejudice", book: "pride-and-prejudice", chapter: 1 } : { work: "bible", book: "gen", chapter: 1 };

/** The versions a reader can pick for a work (gap fillers are shown only inside the column they fill, see gapFillFor). */
export function versionsForWork(work: string): Version[] {
  return catalog.versions.filter((v) => v.work === work && !v.fillsGap);
}

/** Roadmap row AX: our AI translation of `book` for version `id`, which lacks that book (e.g. Tobit for RVR 1909). */
export function gapFillFor(id: string, book: string): Version | undefined {
  return catalog.versions.find((v) => v.fillsGap?.of === id && v.fillsGap.books.includes(book));
}

/**
 * The version whose text a column actually shows: the AI gap filler `gap` when the column shows it in place of a book
 * `column` lacks (chapter-store's ok entry `gap`), else `column`. Credits, copy/share, Ask and feedback use this, so AI
 * text is never credited to the human version whose column it sits in.
 */
export function shownVersion(column: Version, gap?: string): Version {
  const g = gap ? getVersion(gap) : undefined;
  return g && g.fillsGap?.of === column.id ? g : column;
}

/**
 * Deuterocanonical books whose AI translation into a version's language is planned but not made yet (says "coming").
 * Empty since Dec 28 2026: all five (Spanish, French, German, Italian, Russian) are made. Kept, with the reader's
 * "is coming" line, for a future planned language: add `{ versionId: "Language" }` here.
 */
const DEUTEROCANON = ["tob", "jdt", "wis", "sir", "bar", "1ma", "2ma"];
const GAP_PLANNED: Record<string, string> = {};
export function gapFillPlanned(id: string, book: string): string | undefined {
  return DEUTEROCANON.includes(book) ? GAP_PLANNED[id] : undefined;
}

export function getVersion(id: string): Version | undefined {
  return catalog.versions.find((v) => v.id === id);
}

/**
 * The Literature shelf (Project Gutenberg books; Fiction, Poetry, Drama… are sections inside it, and "fiction" was its own
 * shelf until Nov 8, kept here so old ids still count as books) sits in the library beside the religions but isn't a religion:
 * it stays out of the verse of the day, "traditions" counts and badges, reference links and cross-reference
 * targets. A book can be on several of its shelves (Frankenstein: Gothic, Horror, Science Fiction…).
 */
export const BOOK_SHELVES = new Set(["literature", "fiction", "freethought", "psychology"]); // = LIBRARY_SHELVES (site.ts)
export const isLiteratureWork = (work: string) => work.startsWith("lit-");
export const scriptureShelves = catalog.religions.filter((r) => !BOOK_SHELVES.has(r.id));

const bookCache = new Map<string, BookEntry[]>();
/** Available books of a work, in reading order. */
export function booksOfWork(work: string): BookEntry[] {
  let list = bookCache.get(work);
  if (!list) {
    list = [];
    for (const religion of catalog.religions)
      for (const collection of religion.collections)
        for (const it of collection.items)
          if (it.work === work && it.chapters && it.status !== "coming-soon" && !list.some((b) => b.id === it.id))
            list.push({ ...it, religion, collection }); // once, even when the book is on several shelves
    bookCache.set(work, list);
  }
  return list;
}

export function findBook(work: string, book: string): BookEntry | undefined {
  return booksOfWork(work).find((b) => b.id === book);
}

/** The books on Library Across (the Literature, Freethought and Psychology shelves); every other work is on Verses Across. */
const LIBRARY_WORKS = new Set(
  catalog.religions.filter((r) => LIBRARY_SHELVES.has(r.id)).flatMap((r) => r.collections.flatMap((c) => c.items.map((i) => i.work).filter(Boolean) as string[])),
);
/** A work's site: the Library for the books on its shelves (Paine's Age of Reason too, though also listed under Philosophy). */
export const sideOfWork = (work: string): Side => (LIBRARY_WORKS.has(work) ? "library" : "scriptures");
/**
 * The works on Verses Across' shelves (~110 ids), and whether a saved tab's work belongs to this site by that list:
 * the open-books tab bar (tabs.tsx) and the script that keeps its space before the first paint (layout.tsx) use the
 * same test, so they always agree (an unknown or renamed id counts as a Library book on both).
 */
export const SCRIPTURE_WORK_IDS = [
  ...new Set(
    catalog.religions
      .filter((r) => !LIBRARY_SHELVES.has(r.id))
      .flatMap((r) => r.collections.flatMap((c) => c.items.map((i) => i.work).filter((w): w is string => !!w && !LIBRARY_WORKS.has(w)))),
  ),
];
const SCRIPTURE_WORKS = new Set(SCRIPTURE_WORK_IDS);
export const tabOnThisSite = (work: string) => SCRIPTURE_WORKS.has(work) === (SITE_SIDE === "scriptures");

/**
 * Simple mode (src/lib/mode.ts) sets this on the client: a chapter link leaves ?v= off when it would only name the
 * first saved version (lib/mode-versions.ts). Shared addresses (fullReadHref) keep their versions.
 */
let linkVersions: ((work: string, versions: string[] | undefined) => string[] | undefined) | null = null;
export const setLinkVersions = (f: typeof linkVersions) => void (linkVersions = f);

/** The versions an address without ?v= shows a first visit (and search engines): the defaults, in display order. */
export function defaultVersionIds(work: string): string[] {
  return sortVersions(DEFAULT_VERSIONS[work] ?? versionsForWork(work).slice(0, 1).map((v) => v.id));
}

const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * A link's ?v= is left off when it names exactly what the bare address shows anyway (`bare`: the saved versions, else
 * the defaults), in the same order. Links then point at the chapter's main address (its canonical), so search engines
 * don't crawl a ?v= copy of every chapter (docs/seo-plan.md, 1.3).
 */
export const bareLinkVersions = (versions: string[] | undefined, bare: readonly string[]) =>
  versions && bare.length && sameList(versions, bare) ? undefined : versions;

/**
 * The rule with no saved settings (the server, the browser before anything is saved): no ?v= for the defaults, in
 * display order or as DEFAULT_VERSIONS writes them (a few works list them in another order; the bare address shows
 * the same versions, in display order).
 */
export const plainLinkVersions = (work: string, versions: string[] | undefined) =>
  bareLinkVersions(bareLinkVersions(versions, defaultVersionIds(work)), DEFAULT_VERSIONS[work] ?? []);

/** A chapter's address; a book of the other site gets that site's full address (libraryacross.com / versesacross.com). */
export function readHref(ref: BookRef, versions?: string[], verse?: string) {
  return hrefOf(ref, linkVersions ? linkVersions(ref.work, versions) : plainLinkVersions(ref.work, versions), verse);
}
/**
 * readHref as the server writes it (no Simple-mode trimming, no saved settings): for server-rendered links that must
 * match on hydration. The defaults still get no ?v=.
 */
export function serverReadHref(ref: BookRef, versions?: string[], verse?: string) {
  return hrefOf(ref, plainLinkVersions(ref.work, versions), verse);
}
function hrefOf(ref: BookRef, versions?: string[], verse?: string) {
  const q = versions?.length ? `?v=${versions.join(",")}` : "";
  const path = `/read/${ref.work}/${ref.book}/${ref.chapter}${q}${verse ? `#v${verse}` : ""}`;
  const side = sideOfWork(ref.work);
  return side === SITE_SIDE ? path : ORIGINS[side] + path;
}

/** A chapter's full address, for sharing and copying: here on this site, or the other site's address as it is. */
export function fullReadHref(ref: BookRef, versions?: string[], verse?: string) {
  const href = hrefOf(ref, versions, verse);
  return /^https?:\/\//.test(href) ? href : window.location.origin + href;
}

/** Previous / next chapter, crossing book boundaries (Malachi 4 → Matthew 1). */
export function adjacentChapters(ref: BookRef): { prev?: BookRef; next?: BookRef } {
  const books = booksOfWork(ref.work);
  const i = books.findIndex((b) => b.id === ref.book);
  if (i < 0) return {};
  const b = books[i];
  const prev =
    ref.chapter > 1
      ? { ...ref, chapter: ref.chapter - 1 }
      : i > 0
        ? { work: ref.work, book: books[i - 1].id, chapter: books[i - 1].chapters! }
        : undefined;
  const next =
    ref.chapter < b.chapters!
      ? { ...ref, chapter: ref.chapter + 1 }
      : i < books.length - 1
        ? { work: ref.work, book: books[i + 1].id, chapter: 1 }
        : undefined;
  return { prev, next };
}

/** Parse ?v=kjv,web against the catalog; drops unknown ids, keeps order, de-dupes. */
export function parseVersionParam(work: string, param: string | null | undefined): string[] {
  if (!param) return [];
  const valid = new Set(versionsForWork(work).map((v) => v.id));
  return [...new Set(param.split(",").map((s) => s.trim()).filter((s) => valid.has(s)))];
}

/** Sort selected versions into display order: catalog order (English first, then languages). */
export function sortVersions(ids: string[]): string[] {
  const order = new Map(catalog.versions.map((v, i) => [v.id, i]));
  return [...ids].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
}

/** "Genesis 1", "Psalm 23" (uses the book's singular chapterName when it has one). */
export function chapterTitle(book: CatalogItem | undefined, chapter: number, fallback = ""): string {
  const name = book?.chapterName ?? book?.name ?? fallback;
  // a Library book: its own label ("Frankenstein, Chapter 1" for file 5; the address keeps the file number)
  const own = book?.work && isLiteratureWork(book.work) ? litChapterTitle(book.work, name, chapter) : undefined;
  if (own) return own;
  return name.endsWith(".") ? `${name}${chapter}` : `${name} ${chapter}`; // "SN 12." + 2 → "SN 12.2"
}
