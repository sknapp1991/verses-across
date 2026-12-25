/**
 * "Between the Testaments" (owner, Dec 15: extra books in one place between the Old and New Testament like many printed
 * Bibles; Enoch was hard to find under the Ethiopian shelves). A derived view of Christianity's shelves for the
 * menu only: nothing moves in data/catalog.json and every book keeps its work and book id, so /read/bible/<book>/…
 * links are unchanged. Plain functions (no React, no storage), checked by scripts/test-between.mts.
 *
 * The menu's Scripture layer reads Old Testament, Between the Testaments, New Testament. Between lists the extra books
 * of the add-ons that are on (my-scriptures.ts ADDONS, off = the add-ons switched off), each book once, in a
 * traditional order. Beyond the canon then holds "Ethiopian church writings" (the Sinodos, Book of the Covenant,
 * Qalementos, Didascalia, Kebra Nagast) and "Early writings" (the Gospel of Thomas, Pistis Sophia, New
 * Testament apocrypha); the Church Fathers,
 * classics and Catholic theology stay in Teaching & commentary. New Testament apocrypha are Early writings too. The Catholic 48-book Old Testament and its New
 * Testament repeat books found here, so the menu leaves them out (the reader's canon no longer moves shelves around).
 *
 * Latter-day Saint scripture (Dec 23): the Book of Mormon, the Doctrine and Covenants and the Pearl of Great Price
 * follow the New Testament in Scripture, as their own section ("Latter-day Saint scripture", its note saying whose
 * scripture it is), when their add-on is on (my-scriptures.ts: on for "Everything" and the Latter-day Saint preset,
 * off in the Protestant, Catholic and Orthodox presets). Latter-day Saints read them as scripture beside the Bible and
 * call themselves Christian, so they are never put beyond the canon, beside the Apocrypha or the early writings.
 */
import { hiddenShelves, LDS_SHELVES, NEWER_SHELVES } from "./my-scriptures";

export const BETWEEN_ID = "between";
export const BETWEEN_NAME = "Between the Testaments";
export const BETWEEN_LINE = "Books some Bibles include between the Testaments: Catholic, Orthodox and Ethiopian.";

type Item = { work?: string; id: string; name: string };
type Shelf = { id: string; name: string; layer?: "scripture" | "beyond" | "teaching"; section?: string; note?: string; about?: string; items: Item[] };

const key = (i: { work?: string; id: string }) => `${i.work}/${i.id}`;
/** The Deuterocanon the Catholic Old Testament adds (Susanna and Bel are Daniel 13-14 there). */
const DEUTERO = ["bible/tob", "bible/jdt", "bible/wis", "bible/sir", "bible/bar", "bible/sus", "bible/bel", "bible/1ma", "bible/2ma"];
/** Between's order: the Deuterocanon, then the Orthodox extras, then Enoch, Jubilees and the Meqabyan. */
const ORDER = [...DEUTERO, "bible/1es", "bible/2es", "bible/man", "bible/3ma", "bible/4ma", "enoch/1en", "enoch2/2en", "enoch3/3en", "jubilees/jub", "meqabyan/1mq", "meqabyan/2mq", "meqabyan/3mq"];
/** Works on the Apocrypha shelf that are early Christian writings, not between-the-testaments books (by work, so a
 * book added to one later, such as another New Testament apocryphon, is sorted the same way). */
const EARLY_WORKS = new Set(["thomas", "pistis-sophia", "nt-apocrypha"]);
const isEarly = (i: Item) => EARLY_WORKS.has(i.work ?? "");
const NAMES: Record<string, string> = { "bible/sus": "Susanna", "bible/bel": "Bel and the Dragon" };

/**
 * Christianity's shelves as the menu shows them, or null when the catalog lacks the Testaments (then the caller keeps
 * the plain shelves). `off`: add-ons switched off; `showAll`: "Show all scriptures"; `current`: the book on screen,
 * whose group stays even when its add-on is off (the chapter being read always has its place).
 */
export function christianityShelves<C extends Shelf>(cols: readonly C[], off: readonly string[], current: { work?: string; book?: string } | null, showAll = false): C[] | null {
  const byId = new Map(cols.map((c) => [c.id, c]));
  const ot = byId.get("ot");
  const nt = byId.get("nt");
  if (!ot || !nt) return null;
  const cur = current?.work && current.book ? `${current.work}/${current.book}` : "";
  const hide = showAll ? new Set<string>() : hiddenShelves("christianity", cols.map((c) => c.id), off);
  // the items of a shelf that pass `pred`; a switched-off shelf gives them only when one is the book being read
  const take = (shelf: string, pred: (i: Item) => boolean = () => true): Item[] => {
    const c = byId.get(shelf);
    const items = c ? c.items.filter(pred) : [];
    return hide.has(shelf) && !items.some((i) => key(i) === cur) ? [] : items;
  };

  const seen = new Set<string>();
  const between: Item[] = [];
  for (const i of [...take("apocrypha", (x) => !isEarly(x)), ...take("catholic-ot", (x) => DEUTERO.includes(key(x))), ...take("ethiopian-ot")]) {
    if (seen.has(key(i))) continue;
    seen.add(key(i));
    between.push({ ...i, name: NAMES[key(i)] ?? i.name });
  }
  const rank = (i: Item) => {
    const r = ORDER.indexOf(key(i));
    return r < 0 ? ORDER.length : r;
  };
  between.sort((a, b) => rank(a) - rank(b)); // (stable: unknown books keep the catalog's order, after the rest)

  const virtual = (id: string, name: string, layer: "scripture" | "beyond", items: Item[], about?: string): C[] =>
    items.length ? [{ ...ot, id, name, layer, section: undefined, note: undefined, about, items } as C] : [];
  const whole = (id: string): C[] => {
    const c = byId.get(id);
    return c && take(id).length ? [{ ...c, layer: c.layer ?? "teaching" }] : [];
  };
  // Latter-day Saint scripture: its shelves as the catalog has them (section and note kept), in Scripture
  const lds: C[] = LDS_SHELVES.flatMap((id) => {
    const c = byId.get(id);
    return c && take(id).length ? [{ ...c, layer: "scripture" as const }] : [];
  });
  const known = new Set([...LDS_SHELVES, ...NEWER_SHELVES, "ot", "nt", "apocrypha", "catholic-ot", "catholic-nt", "ethiopian-ot", "ethiopian-nt", "ethiopian-tradition", "early-church", "christian-classics", "catholic-theology", "christian-mystics", "protestant-confessions"]);
  return [
    { ...ot, layer: "scripture" as const },
    ...virtual(BETWEEN_ID, BETWEEN_NAME, "scripture", between, BETWEEN_LINE),
    { ...nt, layer: "scripture" as const },
    ...lds,
    ...virtual("ethiopian-writings", "Ethiopian church writings", "beyond", [...take("ethiopian-nt"), ...take("ethiopian-tradition")], "The Ethiopian Orthodox church's other writings: the Sinodos, the Books of the Covenant, Qalementos, the Didascalia and the Kebra Nagast."),
    ...virtual("early-writings", "Early writings", "beyond", take("apocrypha", isEarly), "Early Christian texts outside the Bibles above: the Gospel of Thomas, Pistis Sophia and New Testament apocrypha such as the Protevangelium of James."),
    ...whole("early-church"),
    ...whole("christian-classics"),
    ...whole("catholic-theology"),
    ...whole("christian-mystics"),
    ...whole("protestant-confessions"),
    ...NEWER_SHELVES.flatMap(whole), // (Christian Science, the New Church: "Newer movements", with the other writings)
    ...cols.filter((c) => !known.has(c.id)), // (a shelf added later keeps its own place)
  ];
}

/** Whether a shelf is the derived Between shelf. */
export const isBetween = (c: { id: string }) => c.id === BETWEEN_ID;
