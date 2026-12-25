/**
 * Checks for "Between the Testaments" (owner, Dec 15): src/lib/between.ts, the menu's derived view of Christianity.
 * Run: npx tsx scripts/test-between.mts
 * Also: the shared sheet-drag release rule (use-gestures.ts) and the bottom-tabs default (settings.ts, theme-script.ts).
 */
import { catalog } from "../src/lib/catalog";
import { christianityShelves } from "../src/lib/between";
import { PRESETS } from "../src/lib/my-scriptures";
import { layerGroups } from "../src/lib/library-layers";
import { shouldDismissDrag } from "../src/components/use-gestures";
import { THEME_INIT_SCRIPT } from "../src/lib/theme-script";

let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  if (JSON.stringify(got) === JSON.stringify(want)) passed++;
  else {
    failed++;
    console.error(`FAIL ${name}\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`);
  }
}

const chr = catalog.religions.find((r) => r.id === "christianity")!;
const offOf = (id: string) => PRESETS.find((p) => p.id === id)!.scope.off;
const view = (off: string[], cur: { work: string; book: string } | null = null, showAll = false) => christianityShelves(chr.collections, off, cur, showAll)!;
const between = (v: ReturnType<typeof view>) => v.find((c) => c.id === "between")?.items.map((i) => i.name);
const ids = (v: ReturnType<typeof view>) => v.map((c) => c.id);

const DEUTERO = ["Tobit", "Judith", "Wisdom of Solomon", "Sirach", "Baruch", "Susanna", "Bel and the Dragon", "1 Maccabees", "2 Maccabees"];
const protestant = view(offOf("protestant"));
check("Protestant: no Between shelf, just the Testaments", ids(protestant), ["ot", "nt"]);
const catholic = view(offOf("catholic"));
check("Catholic: Old Testament, Between, New Testament", ids(catholic), ["ot", "between", "nt"]);
check("Catholic: Between", between(catholic), DEUTERO);
const orthodox = view(offOf("orthodox"));
check("Ethiopian add-on: Between adds the Orthodox and Ethiopian books once each", between(orthodox), [...DEUTERO, "3 Ezra (1 Esdras)", "4 Ezra (2 Esdras)", "Prayer of Manasseh", "1 Enoch", "Jubilees", "1 Meqabyan", "2 Meqabyan", "3 Meqabyan"]);
check("Ethiopian add-on: church writings beyond the canon, Early writings not shown", ids(orthodox).slice(3), ["ethiopian-writings"]);
check("Ethiopian writings hold the Sinodos to Kebra Nagast", view(offOf("orthodox")).find((c) => c.id === "ethiopian-writings")!.items.length, 12);
// The counts come from the catalog, so importing books doesn't break them: Between is every book of the add-ons' shelves
// (the Catholic Old Testament only for its Deuterocanon) but the early Christian works, which go to Early writings.
const EARLY_WORKS = ["thomas", "pistis-sophia", "nt-apocrypha"];
const itemsOf = (id: string) => chr.collections.find((c) => c.id === id)!.items;
const isEarly = (i: { work?: string }) => EARLY_WORKS.includes(i.work ?? "");
const earlyIds = itemsOf("apocrypha").filter(isEarly).map((i) => i.id);
const apocBetween = itemsOf("apocrypha").filter((i) => !isEarly(i)).map((i) => `${i.work}/${i.id}`);
const deutero = itemsOf("catholic-ot").filter((i) => DEUTERO.includes(i.name) || ["sus", "bel"].includes(i.id)).map((i) => `${i.work}/${i.id}`);
const fullBetween = new Set([...apocBetween, ...deutero, ...itemsOf("ethiopian-ot").map((i) => `${i.work}/${i.id}`)]).size;
check("the catalog has books to sort", [deutero.length, apocBetween.length > 0, earlyIds.length >= 2], [DEUTERO.length, true, true]);
// the apocrypha add-on alone (Deuterocanon and Ethiopian off)
const apoc = view(["christianity:deuterocanon", "christianity:ethiopian", "christianity:latter-day-saint", "christianity:writings"]);
check("Apocrypha add-on: biblical apocrypha Between, Thomas and Pistis Sophia in Early writings", [between(apoc)?.length, ids(apoc), apoc.find((c) => c.id === "early-writings")?.items.map((i) => i.id)], [apocBetween.length, ["ot", "between", "nt", "early-writings"], earlyIds]);
check("New Testament apocrypha are Early writings, never Between", [view([]).find((c) => c.id === "early-writings")!.items.filter((i) => i.work === "nt-apocrypha").length, view([]).find((c) => c.id === "between")!.items.some((i) => i.work === "nt-apocrypha")], [itemsOf("apocrypha").filter((i) => i.work === "nt-apocrypha").length, false]);
check("Apocrypha add-on: 1 Enoch is Between, Thomas is not", [between(apoc)?.includes("1 Enoch"), between(apoc)?.includes("Gospel of Thomas")], [true, false]);
const all = view([]);
check("Everything: Between is the full union, each book once", [between(all)?.length, new Set(between(all)).size], [fullBetween, fullBetween]);
// (the Latter-day Saint shelves and the newer movements, once the catalog has them: data/raw/nrm/catalog-proposal.json)
const present = (xs: string[]) => xs.filter((id) => chr.collections.some((c) => c.id === id));
check("Everything: layers in order", layerGroups("christianity", all).map((g) => [g.layer, g.cols.map((c) => c.id)]), [
  ["scripture", ["ot", "between", "nt", ...present(["lds-book-of-mormon", "lds-doctrine-and-covenants", "lds-pearl-of-great-price"])]],
  ["beyond", ["ethiopian-writings", "early-writings"]],
  ["teaching", ["early-church", "christian-classics", "catholic-theology", "christian-mystics", "protestant-confessions", ...present(["christian-science", "new-church"])]],
]);
check("the Catholic 48-book shelves are not in the menu", ids(all).some((i) => i.startsWith("catholic-o") || i === "catholic-nt"), false);
check("Genesis shows once", all.filter((c) => c.items.some((i) => i.id === "gen")).map((c) => c.id), ["ot"]);
// every readable book of the catalog's Christianity shelves is still in the menu somewhere
const inMenu = new Set(all.flatMap((c) => c.items.map((i) => `${i.work}/${i.id}`)));
check("nothing lost", chr.collections.flatMap((c) => c.items).filter((i) => i.work).every((i) => inMenu.has(`${i.work}/${i.id}`)), true);
// the shelf holding the book on screen stays, even with its add-on off
const holdsEnoch = view(offOf("protestant"), { work: "enoch", book: "1en" });
check("Protestant reading 1 Enoch: Between keeps it", between(holdsEnoch)?.includes("1 Enoch"), true);
const holdsThomas = view(offOf("protestant"), { work: "thomas", book: "gth" });
check("Protestant reading Thomas: Early writings only", [between(holdsThomas), ids(holdsThomas)], [undefined, ["ot", "nt", "early-writings"]]);
check("reading Genesis (also on the Catholic shelf) adds nothing", ids(view(offOf("protestant"), { work: "bible", book: "gen" })), ["ot", "nt"]);
check("Show all keeps every group", between(view(offOf("protestant"), null, true))?.length, fullBetween);
check("items keep their real ids", all.find((c) => c.id === "between")!.items.find((i) => i.name === "Tobit")!.id, "tob");
check("no Testaments, no view", christianityShelves([{ id: "x", name: "x", items: [] }], [], null), null);

// Latter-day Saint scripture (Dec 23) and the newer movements: tested on a copy of the shelves with them added (as
// data/raw/nrm/catalog-proposal.json places them), so this holds before and after the catalog has them
{
  const sec = "Latter-day Saint scripture";
  const ldsCol = (id: string, work: string, book: string) => ({ id, name: id, layer: "scripture" as const, section: sec, note: "Scripture for Latter-day Saints, beside the Bible", items: [{ id: book, name: book, work, chapters: 1 }] });
  const newer = (id: string, work: string) => ({ id, name: id, layer: "teaching" as const, section: "Newer movements", items: [{ id: work, name: work, work, chapters: 1 }] });
  const base = chr.collections.filter((c) => !["lds-book-of-mormon", "lds-doctrine-and-covenants", "lds-pearl-of-great-price", "christian-science", "new-church"].includes(c.id));
  const at = base.findIndex((c) => c.id === "nt") + 1;
  const cols = [...base.slice(0, at), ldsCol("lds-book-of-mormon", "book-of-mormon", "1-nephi"), ldsCol("lds-doctrine-and-covenants", "doctrine-and-covenants", "dc"), ldsCol("lds-pearl-of-great-price", "pearl-of-great-price", "moses"), ...base.slice(at), newer("christian-science", "science-and-health"), newer("new-church", "heaven-and-hell")] as typeof chr.collections;
  const v = (off: readonly string[], cur: { work: string; book: string } | null = null) => christianityShelves(cols, off, cur)!;
  const groups = (x: ReturnType<typeof v>) => layerGroups("christianity", x).map((g) => [g.layer, g.cols.map((c) => c.id)]);
  const LDS = ["lds-book-of-mormon", "lds-doctrine-and-covenants", "lds-pearl-of-great-price"];
  check("LDS: Everything puts them in Scripture right after the New Testament", groups(v([]))[0], ["scripture", ["ot", "between", "nt", ...LDS]]);
  check("LDS: never beyond the canon", groups(v([])).filter((g) => g[0] !== "scripture").flatMap((g) => g[1] as string[]).some((id) => LDS.includes(id)), false);
  check("LDS: their section and note are kept", v([]).filter((c) => LDS.includes(c.id)).map((c) => [c.section, c.note]), LDS.map(() => [sec, "Scripture for Latter-day Saints, beside the Bible"]));
  check("LDS preset: the Testaments and the three books, nothing between", groups(v(offOf("latter-day-saint")))[0], ["scripture", ["ot", "nt", ...LDS]]);
  for (const id of ["protestant", "catholic", "orthodox"]) check(`${id} preset: no Latter-day Saint shelves, no newer movements`, v(offOf(id)).some((c) => LDS.includes(c.id) || c.id === "christian-science" || c.id === "new-church"), false);
  check("Protestant reading the Book of Mormon: its shelf stays", ids(v(offOf("protestant"), { work: "book-of-mormon", book: "1-nephi" })), ["ot", "nt", "lds-book-of-mormon"]);
  check("newer movements: in Teaching & commentary after the Protestant confessions", groups(v([])).find((g) => g[0] === "teaching")![1].slice(-3), ["protestant-confessions", "christian-science", "new-church"]);
  check("LDS: nothing lost", cols.flatMap((c) => c.items).filter((i) => i.work).every((i) => v([]).some((c) => c.items.some((x) => x.work === i.work && x.id === i.id))), true);
}

// sheet release: close past a quarter of the height or on a flick, else snap back
check("small slow drag snaps back", shouldDismissDrag(100, 600, 0.1), false);
check("drag past 25% closes", shouldDismissDrag(160, 600, 0.1), true);
check("short flick closes", shouldDismissDrag(40, 600, 0.8), true);
check("upward never closes", shouldDismissDrag(-300, 600, 0.9), false);

// bottom tabs: on unless saved settings say false (pre-paint script)
function btabs(saved: unknown, host = "versesacross.com") {
  const attrs: Record<string, string> = {};
  const el = { classList: { toggle() {} }, setAttribute: (k: string, v: string) => (attrs[k] = v), style: { setProperty() {} } };
  const g = globalThis as unknown as Record<string, unknown>;
  g.location = { hostname: host, pathname: "/", search: "", hash: "", replace() {} };
  g.localStorage = { getItem: (k: string) => (k === "gs:settings:v1" && saved !== undefined ? JSON.stringify(saved) : null) };
  g.matchMedia = () => ({ matches: true });
  g.document = { documentElement: el, querySelector: () => null, head: { appendChild() {} }, createElement: () => ({}), getElementById: () => null };
  g.screen = { width: 390 };
  g.innerWidth = 390;
  new Function(THEME_INIT_SCRIPT)();
  return attrs["data-btabs"] === "1";
}
check("new visitor: bottom tabs on", btabs(undefined), true);
check("saved settings without the key: on", btabs({ theme: "light" }), true);
check("explicit false stays off", btabs({ bottomTabs: false }), false);
check("explicit true on", btabs({ bottomTabs: true }), true);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
