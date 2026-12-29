/**
 * Our own pages for the names Ask AI marks (roadmap OL, step 1; my brother, hub 8c87ee80: "get rid of anything that
 * links to external websites"). When a marked name, [[Wikipedia title|shown text]], is something we have a page for,
 * its card opens OUR page and Wikipedia is only the fallback (src/components/entity-link.tsx).
 *
 * This map is public: the 22 tradition landing pages and books in our library whose title is the name itself. The
 * private lab's pages (Councils and creeds, Sacred trees) are in own-pages-lab.ts, loaded only on a founder's device
 * (founder-gate.tsx useLabPageIndex), so no public bundle names them or the lab's address.
 *
 * Matching: the marked title first, then the shown text, both normalised (case, accents, apostrophes, dashes and a
 * leading "the" don't matter). Only names that clearly mean the whole tradition or that exact book are listed: a
 * branch (Theravada) or a person who shares a book's name (Mencius, Zhuangzi) stays a Wikipedia card.
 */
import { findBook, readHref, sideOfWork } from "./catalog";
import { ORIGINS, SITE_NAMES, SITE_SIDE } from "./site";
import { TRADITION_PAGE_IDS, traditionHref, type TraditionPageId } from "./tradition-ids";

/** A page of ours a name opens: where it is and what the card shows first. */
export type OwnPage = {
  key: string;
  /** the page's own title (a tradition's comes with its text, see ownPageText) */
  title: string;
  href: string;
  /** "Verses Across" or "Library Across": the site the page is on */
  site: string;
  /** a page of the private lab (founders only) */
  lab?: boolean;
  /** a short line under the title */
  description?: string;
  /** the opening text from our own data */
  extract?: string;
};

/** The same name however it is written: case, accents, apostrophes, dashes, underscores and a leading "the". */
export function normName(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['\u2018\u2019\u02bc`]/g, "")
    .replace(/[_\u2010-\u2015-]/g, " ")
    .replace(/[.,:;!?"\u201c\u201d]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^the /, "");
}

/** Names that mean the whole tradition (each tradition page's own name is listed first). */
export const TRADITION_NAMES: Record<TraditionPageId, readonly string[]> = {
  christianity: ["Christianity", "Christian faith"],
  judaism: ["Judaism"],
  islam: ["Islam"],
  hinduism: ["Hinduism", "Sanatana Dharma"],
  yoga: ["Yoga", "Yoga (philosophy)", "Yoga philosophy"],
  buddhism: ["Buddhism"],
  sikhism: ["Sikhism", "Sikhi"],
  jainism: ["Jainism", "Jain dharma"],
  zoroastrianism: ["Zoroastrianism", "Mazdayasna"],
  yezidi: ["Yezidi Faith", "Yazidis", "Yezidis", "Yazidi", "Yezidi", "Yazidism", "Yezidism", "Ezidis"],
  mandaean: ["Mandaean Faith", "Mandaeans", "Mandaean", "Mandaeism", "Mandaean religion"],
  bahai: ["Bahá'í Faith", "Bahaism"],
  taoism: ["Taoism", "Daoism"],
  confucianism: ["Confucianism"],
  shinto: ["Shinto", "Shintoism"],
  african: ["Traditional African religions", "Traditional African religion", "African traditional religion", "African traditional religions", "African diaspora religions"],
  indigenous: ["Indigenous religion", "Indigenous religions"],
  secular: ["Secular philosophy"],
  "greco-roman": ["Greek mythology", "Roman mythology", "Ancient Greek religion", "Ancient Roman religion", "Religion in ancient Rome", "Classical mythology", "Greco-Roman mythology"],
  european: ["European mythology", "Norse mythology", "Finnish mythology", "Welsh mythology", "Irish mythology"],
  "ancient-near-east": ["Ancient Egyptian religion", "Egyptian mythology", "Ancient Mesopotamian religion", "Mesopotamian religion", "Mesopotamian mythology", "Religions of the ancient Near East", "Ancient Near Eastern religion"],
  psychology: ["Psychology"],
};

/** Books in our library whose title is the name: the card opens the first chapter. */
export const BOOK_NAMES: readonly { work: string; book: string; names: readonly string[] }[] = [
  { work: "quran", book: "quran", names: ["Quran", "Qur'an", "Koran", "Holy Quran"] },
  { work: "gita", book: "gita", names: ["Bhagavad Gita", "Bhagavadgita", "Bhagavad-gītā"] },
  { work: "tao-te-ching", book: "ttc", names: ["Tao Te Ching", "Daodejing", "Dao De Jing"] },
  { work: "dhammapada", book: "dhp", names: ["Dhammapada"] },
  { work: "enoch", book: "1en", names: ["Book of Enoch", "1 Enoch", "First Book of Enoch", "Ethiopic Book of Enoch"] },
  { work: "jubilees", book: "jub", names: ["Book of Jubilees", "Jubilees"] },
  { work: "enoch2", book: "2en", names: ["2 Enoch", "Second Book of Enoch", "Slavonic Enoch", "Book of the Secrets of Enoch", "Secrets of Enoch"] },
  { work: "enoch3", book: "3en", names: ["3 Enoch", "Third Book of Enoch", "Hebrew Enoch", "Hebrew Book of Enoch", "Sefer Hekhalot"] },
  { work: "thomas", book: "gth", names: ["Gospel of Thomas"] },
  { work: "kebra-nagast", book: "kebra-nagast", names: ["Kebra Nagast"] },
  { work: "sepher-yetzirah", book: "sepher-yetzirah", names: ["Sefer Yetzirah", "Sepher Yetzirah"] },
  { work: "tomer-devorah", book: "tomer-devorah", names: ["Tomer Devorah", "Tomer Dvorah"] },
  { work: "gilgamesh", book: "gilgamesh", names: ["Epic of Gilgamesh"] },
  { work: "enuma-elish", book: "enuma-elish", names: ["Enuma Elish", "Enūma Eliš"] },
  { work: "hammurabi", book: "hammurabi", names: ["Code of Hammurabi"] },
  { work: "book-of-the-dead", book: "book-of-the-dead", names: ["Book of the Dead", "Egyptian Book of the Dead"] },
  { work: "mesha-stele", book: "mesha-stele", names: ["Mesha Stele", "Moabite Stone"] },
  { work: "ptahhotep", book: "ptahhotep", names: ["The Maxims of Ptahhotep", "Instruction of Ptahhotep"] },
  { work: "yoga-sutras", book: "ys", names: ["Yoga Sutras of Patanjali", "Yoga Sutras"] },
  { work: "hyp", book: "hyp", names: ["Hatha Yoga Pradipika"] },
  { work: "manu", book: "manu", names: ["Manusmriti", "Laws of Manu"] },
  { work: "diamond-sutra", book: "diamond-sutra", names: ["Diamond Sutra"] },
  { work: "lotus-kern", book: "lotus-kern", names: ["Lotus Sutra"] },
  { work: "analects", book: "analects", names: ["Analects", "Analects of Confucius"] },
  { work: "i-ching", book: "i-ching", names: ["I Ching", "Yijing", "Book of Changes"] },
  { work: "kojiki", book: "kojiki", names: ["Kojiki"] },
  { work: "nihongi", book: "nihongi", names: ["Nihon Shoki", "Nihongi"] },
  { work: "gathas", book: "gathas", names: ["Gathas"] },
  { work: "aqdas", book: "aqdas", names: ["Kitáb-i-Aqdas", "Kitab-i-Aqdas"] },
  { work: "hidden-words", book: "hw", names: ["The Hidden Words"] },
  { work: "edda", book: "poetic-edda", names: ["Poetic Edda"] },
  { work: "prose-edda", book: "prologue", names: ["Prose Edda"] },
  { work: "ynglinga-saga", book: "ynglinga-saga", names: ["Ynglinga saga"] },
  { work: "kalevala", book: "kalevala", names: ["Kalevala"] },
  { work: "carmina-gadelica", book: "invocations", names: ["Carmina Gadelica"] },
  { work: "mabinogion", book: "mabinogion", names: ["Mabinogion"] },
  { work: "voyage-of-bran", book: "voyage-of-bran", names: ["Voyage of Bran", "Imram Brain"] },
  { work: "saxo", book: "saxo-1", names: ["Gesta Danorum"] },
  { work: "russian-songs", book: "ralston-1", names: ["The Songs of the Russian People"] },
  { work: "cath-maige-tuired", book: "cath-maige-tuired", names: ["Cath Maige Tuired", "Second Battle of Moytura", "Second Battle of Mag Tuired"] },
  { work: "popol-vuh-full", book: "popol-vuh-full", names: ["Popol Vuh"] },
  { work: "iliad", book: "iliad", names: ["Iliad"] },
  { work: "odyssey", book: "odyssey", names: ["Odyssey"] },
  { work: "aeneid", book: "aeneid", names: ["Aeneid"] },
  { work: "hesiod", book: "theogony", names: ["Theogony"] },
  { work: "hesiod", book: "works-days", names: ["Works and Days"] },
  { work: "hesiod", book: "homeric-hymns", names: ["Homeric Hymns"] },
  { work: "aesop", book: "aesop", names: ["Aesop's Fables"] },
  { work: "confessions", book: "confessions", names: ["Confessions (Augustine)"] },
  { work: "imitation", book: "imitation-1", names: ["The Imitation of Christ"] },
];

const pages = new Map<string, () => OwnPage>();
const tradHref = (id: string) => (SITE_SIDE === "scriptures" ? traditionHref(id) : ORIGINS.scriptures + traditionHref(id));
for (const id of TRADITION_PAGE_IDS)
  for (const n of TRADITION_NAMES[id])
    pages.set(normName(n), () => ({ key: `tradition:${id}`, title: TRADITION_NAMES[id][0], href: tradHref(id), site: SITE_NAMES.scriptures }));
for (const b of BOOK_NAMES)
  for (const n of b.names)
    pages.set(normName(n), () => {
      const e = findBook(b.work, b.book);
      return {
        key: `book:${b.work}/${b.book}`,
        title: e?.name ?? b.names[0],
        href: readHref({ work: b.work, book: b.book, chapter: 1 }),
        site: SITE_NAMES[sideOfWork(b.work)],
        description: e ? `${e.religion.name}: ${e.collection.name}` : undefined,
        extract: e ? e.note ?? e.collection.about : undefined,
      };
    });

/** Founder-only names (own-pages-lab.ts): normalised name to its page. */
export type LabPageIndex = Record<string, OwnPage>;

/** The public page a name means, if we have one (title first, then the shown text). */
export const publicOwnPage = (title: string, text = title): OwnPage | null => (pages.get(normName(title)) ?? pages.get(normName(text)))?.() ?? null;

/** Our page for a marked name: the title in the public map, then in the founder map, then the shown text the same way. */
export function ownPage(title: string, text: string, lab?: LabPageIndex | null): OwnPage | null {
  for (const s of [title, text]) {
    const k = normName(s);
    const p = pages.get(k)?.() ?? (lab && Object.prototype.hasOwnProperty.call(lab, k) ? lab[k] : undefined);
    if (p) return p;
  }
  return null;
}

/** How many names each public map holds (scripts/outside-links.mts). */
export const ownPageCounts = () => ({
  traditions: TRADITION_PAGE_IDS.length,
  traditionNames: TRADITION_PAGE_IDS.reduce((n, id) => n + TRADITION_NAMES[id].length, 0),
  books: BOOK_NAMES.length,
  bookNames: BOOK_NAMES.reduce((n, b) => n + b.names.length, 0),
  keys: pages.size,
});

type TradText = { name: string; tagline: string; intro: string };
/** Each tradition page's text, loaded only when its card opens (the pages' text stays out of the app's bundle). */
const TRADITION_TEXT: Record<TraditionPageId, () => Promise<{ default: unknown }>> = {
  christianity: () => import("../../data/traditions/christianity.json"),
  judaism: () => import("../../data/traditions/judaism.json"),
  islam: () => import("../../data/traditions/islam.json"),
  hinduism: () => import("../../data/traditions/hinduism.json"),
  yoga: () => import("../../data/traditions/yoga.json"),
  buddhism: () => import("../../data/traditions/buddhism.json"),
  sikhism: () => import("../../data/traditions/sikhism.json"),
  jainism: () => import("../../data/traditions/jainism.json"),
  zoroastrianism: () => import("../../data/traditions/zoroastrianism.json"),
  yezidi: () => import("../../data/traditions/yezidi.json"),
  mandaean: () => import("../../data/traditions/mandaean.json"),
  bahai: () => import("../../data/traditions/bahai.json"),
  taoism: () => import("../../data/traditions/taoism.json"),
  confucianism: () => import("../../data/traditions/confucianism.json"),
  shinto: () => import("../../data/traditions/shinto.json"),
  african: () => import("../../data/traditions/african.json"),
  indigenous: () => import("../../data/traditions/indigenous.json"),
  secular: () => import("../../data/traditions/secular.json"),
  "greco-roman": () => import("../../data/traditions/greco-roman.json"),
  european: () => import("../../data/traditions/european.json"),
  "ancient-near-east": () => import("../../data/traditions/ancient-near-east.json"),
  psychology: () => import("../../data/traditions/psychology.json"),
};

/** The page with its text filled in: a tradition's name, tagline and intro load here; the rest already have theirs. */
export function ownPageText(p: OwnPage): Promise<OwnPage> {
  const id = p.key.startsWith("tradition:") ? (p.key.slice(10) as TraditionPageId) : null;
  if (!id || !TRADITION_TEXT[id]) return Promise.resolve(p);
  return TRADITION_TEXT[id]()
    .then((m) => {
      const t = m.default as TradText;
      return { ...p, title: t.name || p.title, description: t.tagline, extract: t.intro };
    })
    .catch(() => p);
}
