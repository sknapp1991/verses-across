/**
 * The 23 tradition doorway articles (Kabbalah's inside Judaism) (data/articles/tradition-*), set apart as "Start here: the world's traditions"
 * (my brother, hub 70070689): the list on the Articles page and at /traditions, the first row of a search for a
 * tradition's name, and the "New to …? Start here" links. In the library menu's order (tradition-ids.ts).
 * A small plain table (no page text), so the search panel can carry it. Safari 15.6 safe.
 */
import { words } from "./search-text";
import { ORIGINS, type Side } from "./site";
import type { TraditionPageId } from "./tradition-ids";

export const START_HERE_PATH = "/traditions";
export const START_HERE_TITLE = "Start here: the world\u2019s traditions";

export type TraditionDoorway = {
  /** the tradition's page id (tradition-ids.ts; its colour: data-trad) */
  id: TraditionPageId;
  /** data/articles/<slug> */
  slug: string;
  name: string;
  /** "New to <newTo>? Start here" */
  newTo: string;
  /** what people type to find it, besides the name */
  also: string[];
};

const d = (id: TraditionPageId, slug: string, name: string, also: string[], newTo = name): TraditionDoorway => ({ id, slug: `tradition-${slug}`, name, newTo, also });

export const TRADITION_DOORWAYS: readonly TraditionDoorway[] = [
  d("christianity", "christianity", "Christianity", ["christian", "christians"]),
  d("judaism", "judaism", "Judaism", ["jewish", "jew", "jews"]),
  // (Kabbalah sits inside Judaism: its colour and its tradition page are Judaism's; the owner asked for it, Dec 28)
  d("judaism", "kabbalah", "Kabbalah", ["kabbala", "kabala", "cabala", "qabalah", "kabbalist", "jewish mysticism"]),
  d("islam", "islam", "Islam", ["islamic", "muslim", "muslims"]),
  d("hinduism", "hinduism", "Hinduism", ["hindu", "hindus"]),
  d("yoga", "yoga", "Yoga", ["yogic"]),
  d("buddhism", "buddhism", "Buddhism", ["buddhist", "buddhists"]),
  d("sikhism", "sikhism", "Sikhism", ["sikh", "sikhs", "sikhi"]),
  d("jainism", "jainism", "Jainism", ["jain", "jains"]),
  d("zoroastrianism", "zoroastrianism", "Zoroastrianism", ["zoroastrian", "zoroastrians", "parsi", "parsis"]),
  d("yezidi", "yezidi", "Yezidi Faith", ["yezidi", "yezidis", "yazidi", "yazidis", "ezidi", "ezidis", "yezidism", "yazidism"], "the Yezidi faith"),
  d("mandaean", "mandaean", "Mandaean Faith", ["mandaean", "mandaeans", "mandaeism", "mandean", "mandeans"], "the Mandaean faith"),
  d("bahai", "bahai", "Bah\u00e1\u2019\u00ed Faith", ["bahai", "bahais", "baha'i", "baha'is"], "the Bah\u00e1\u2019\u00ed Faith"),
  d("taoism", "taoism", "Taoism", ["taoist", "taoists", "daoism", "daoist", "daoists", "tao", "dao"]),
  d("confucianism", "confucianism", "Confucianism", ["confucian", "confucians"]),
  d("shinto", "shinto", "Shinto", ["shintoism"]),
  d("african", "african-diaspora", "African and diaspora traditions", ["african", "african diaspora", "african traditional", "yoruba"], "African and diaspora traditions"),
  d("indigenous", "indigenous", "Indigenous traditions", ["indigenous", "native american"]),
  d("secular", "philosophy-secular", "Philosophy and secular thought", ["philosophy", "secular", "secular thought"], "philosophy"),
  d("greco-roman", "greek-roman", "Greek and Roman religion", ["greco roman", "greek roman", "greek religion", "roman religion", "greek mythology", "roman mythology"]),
  d("european", "european", "Pre-Christian Europe", ["norse", "celtic", "norse mythology", "celtic mythology"]),
  d("ancient-near-east", "egypt-near-east", "Ancient Egypt and the Near East", ["ancient egypt", "egyptian religion", "near east", "mesopotamian", "mesopotamia", "canaanite", "egyptian mythology"]),
  d("psychology", "psychology", "Psychology and meaning", ["psychology"], "psychology"),
];

/** A doorway's name in the Articles page's slim strip (hub e81cf735): the long ones shortened, the rest as they are. */
const SHORT: Partial<Record<TraditionPageId, string>> = {
  bahai: "Bah\u00e1\u2019\u00ed",
  african: "African & diaspora",
  indigenous: "Indigenous",
  secular: "Philosophy",
  "greco-roman": "Greek & Roman",
  european: "Pre-Christian Europe",
  "ancient-near-east": "Egypt & Near East",
  psychology: "Psychology",
};
export const doorwayShortName = (t: TraditionDoorway) => SHORT[t.id] ?? t.name;

const SLUGS = new Set(TRADITION_DOORWAYS.map((t) => t.slug));
export const isTraditionDoorway = (slug: string) => SLUGS.has(slug);

export const doorwayOfTradition = (id: string) => TRADITION_DOORWAYS.find((t) => t.id === id);

/** The doorway's address (articles are Verses Across's: absolute from Library Across). */
export const doorwayHref = (t: TraditionDoorway, side: Side) => `${side === "scriptures" ? "" : ORIGINS.scriptures}/articles/${t.slug}`;

/** Words that may stand around a tradition's name: "the Sikh religion", "what is Islam". */
const FILLER = new Set("a about an faith intro introduction is new of religion religions religious the to tradition traditions what".split(" "));
/** (the modifier apostrophes of "Bah\u00e1\u02bc\u00ed" are letters to words(): taken out first) */
const plain = (s: string) => words(s.replace(/[\u02bb\u02bc]/g, ""));
const key = (s: string) => plain(s).filter((w) => !FILLER.has(w)).join(" ");
/** Names matched with every word kept: "greek" alone is too wide, "Greek religion" is not; "Baha'is" isn't "baha". */
const WHOLE = new Set(["greek religion", "roman religion", "egyptian religion", "baha'is"]);
const BY_NAME = new Map<string, TraditionDoorway>();
for (const t of TRADITION_DOORWAYS) for (const n of [t.name, ...t.also]) BY_NAME.set(WHOLE.has(n) ? plain(n).join(" ") : key(n), t);

/** The doorway a search names (the whole search is the tradition's name), else nothing: "Buddhism", "sikh religion". */
export const doorwayForQuery = (query: string): TraditionDoorway | undefined => BY_NAME.get(plain(query).join(" ")) ?? BY_NAME.get(key(query));
