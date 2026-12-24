/**
 * Checks for the library layers (Skylar, Dec 2): src/lib/library-layers.ts and the placements in data/catalog.json.
 * Run: npx tsx scripts/test-layers.mts
 *
 *  - grouping (layer order, catalog order kept, empty layers left out, scripture-only traditions show no layers)
 *  - counts (shelves; readable books, a book on two shelves once, "coming soon" not counted) and the count line
 *  - labels (defaults and a tradition's own)
 *  - which layer rows are open (Scripture; the book being read always; Advanced's "Show all layers open"; Simple)
 *  - opening another book reopens its layer; the canon hook (overrides)
 *  - the Catholic canon shelves (46 + 27 books, every one a readable book) and "Which Bible do you read?" (each canon's
 *    menu, nothing lost, the Douay-Rheims for a Catholic reader with no saved versions)
 *  - the catalog: every scripture tradition's placements as agreed, and Library Across's shelves have no layers
 */
import { CANONS, canonOverrides, canonVersions, countLine, flatLayer, forgetForBook, hasLayers, isCanon, layerCount, layerGroups, layerId, layerLabel, layerOf, layerOpen, LAYERS, shownCols, soleBook } from "../src/lib/library-layers";
import { booksOfWork, DEFAULT_VERSIONS, findBook, versionsForWork } from "../src/lib/catalog";
import { catalog } from "../src/lib/catalog";
import { LIBRARY_SHELVES } from "../src/lib/site";

let failed = 0;
let passed = 0;
function check(name: string, got: unknown, want: unknown) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) passed++;
  else {
    failed++;
    console.error(`FAIL ${name}\n  got:  ${JSON.stringify(got)}\n  want: ${JSON.stringify(want)}`);
  }
}

const rel = (id: string) => catalog.religions.find((r) => r.id === id)!;
const groupsOf = (id: string) => layerGroups(id, rel(id).collections).map((g) => [g.layer, g.cols.map((c) => c.id)]);

/* ---- grouping, on made-up shelves ---- */
const it = (id: string, work = "w", extra: object = {}) => ({ id, work, chapters: 3, ...extra });
const cols = [
  { id: "a", items: [it("a1")] },
  { id: "t", layer: "teaching" as const, items: [it("t1")] },
  { id: "b", layer: "beyond" as const, items: [it("b1"), it("b2")] },
  { id: "c", layer: "scripture" as const, items: [it("c1")] },
];
check("layer order, catalog order inside", layerGroups("x", cols).map((g) => [g.layer, g.cols.map((c) => c.id)]), [
  ["scripture", ["a", "c"]],
  ["beyond", ["b"]],
  ["teaching", ["t"]],
]);
check("no layer = scripture", layerOf("x", { id: "a", items: [] }), "scripture");
check("empty layers left out", layerGroups("x", [cols[0], cols[1]]).map((g) => g.layer), ["scripture", "teaching"]);
check("only scripture: no layer rows", hasLayers(layerGroups("x", [cols[0], cols[3]])), false);
check("any other layer: layer rows", hasLayers(layerGroups("x", cols)), true);
check("only a teaching layer still shows its row", hasLayers(layerGroups("x", [cols[1]])), true);
check("LAYERS order", LAYERS, ["scripture", "beyond", "teaching"]);

/* ---- the canon hook ---- */
check("override moves a shelf", layerOf("x", cols[2], { "x/b": "scripture" }), "scripture");
check("override is per tradition", layerOf("y", cols[2], { "x/b": "scripture" }), "beyond");
check("override regroups", layerGroups("x", cols, { "x/b": "scripture" }).map((g) => g.layer), ["scripture", "teaching"]);
check("a hidden shelf is in no layer", layerGroups("x", cols, { "x/b": "hidden" }).flatMap((g) => g.cols.map((c) => c.id)), ["a", "c", "t"]);
check("shown shelves: layer by layer", shownCols("x", cols).map((c) => c.id), ["a", "c", "b", "t"]);

/* ---- counts ---- */
check("count: shelves and books", layerCount(cols), { shelves: 4, books: 5 });
check(
  "count: a book on two shelves once, coming soon not counted",
  layerCount([
    { id: "p", items: [it("x"), it("y"), { id: "soon", status: "coming-soon" }] },
    { id: "q", items: [it("x"), it("z", "other")] },
  ]),
  { shelves: 2, books: 3 },
);
check(
  "count: shelves under one section count once (as the menu shows them)",
  layerCount([
    { id: "p", items: [it("x")] },
    { id: "q", section: "S", items: [it("y")] },
    { id: "r", section: "S", items: [it("z")] },
  ]).shelves,
  2,
);
check("count line, many", countLine({ shelves: 3, books: 21 }), "3 shelves, 21 books");
check("count line, one shelf", countLine({ shelves: 1, books: 9 }), "9 books");
check("count line, one book", countLine({ shelves: 1, books: 1 }), "1 book");
check("flat: one shelf of several books", flatLayer([cols[2]]), true);
check("not flat: one book (it shows as the book)", flatLayer([cols[1]]), false);
check("not flat: two shelves", flatLayer([cols[1], cols[2]]), false);
check("not flat: a section", flatLayer([{ ...cols[2], section: "S" }]), false);
check("sole book: one shelf of one book", soleBook([cols[1]]), true);
check("not a sole book: one shelf of several", soleBook([cols[2]]), false);
check("not a sole book: two shelves", soleBook([cols[0], cols[1]]), false);
check("not a sole book: a section", soleBook([{ ...cols[1], section: "S" }]), false);

/* ---- labels ---- */
check("default labels", LAYERS.map((l) => layerLabel({}, l)), ["Scripture", "Beyond the canon", "Teaching & commentary"]);
check("Judaism: Oral Torah, commentary & later writings", layerLabel(rel("judaism"), "teaching"), "Oral Torah, commentary & later writings");
check("Islam: Hadith", layerLabel(rel("islam"), "beyond"), "Hadith");
check("Islam's teaching keeps the default", layerLabel(rel("islam"), "teaching"), "Teaching & commentary");
check("Christianity: its own middle row", layerLabel(rel("christianity"), "beyond"), "Deuterocanon / Apocrypha");
// Latter-day Saint scripture (Dec 23) is never filed under that label: its shelves are Scripture, in their own section
// (checked once the catalog has them; data/raw/nrm/catalog-proposal.json)
{
  const lds = rel("christianity").collections.filter((c) => c.id.startsWith("lds-"));
  if (lds.length) check("Latter-day Saint shelves: Scripture, one section, never beyond", lds.map((c) => [c.layer ?? "scripture", c.section]), lds.map(() => ["scripture", "Latter-day Saint scripture"]));
}
check("Christianity's teaching keeps the default", layerLabel(rel("christianity"), "teaching"), "Teaching & commentary");
check("Confucianism: Other classics", layerLabel(rel("confucianism"), "beyond"), "Other classics");
check("Hinduism: Epics, Puranas & law", layerLabel(rel("hinduism"), "beyond"), "Epics, Puranas & law");

/* ---- open or closed ---- */
const open = (o: Partial<Parameters<typeof layerOpen>[0]>) => layerOpen({ layer: "beyond", holdsCurrent: false, simple: true, allOpen: false, ...o });
check("Scripture: open", open({ layer: "scripture" }), true);
check("Simple: Beyond closed", open({}), false);
check("Simple: Teaching closed", open({ layer: "teaching" }), false);
check("Simple ignores Show all layers open", open({ allOpen: true }), false);
check("Advanced: closed by default", open({ simple: false }), false);
check("Advanced + Show all layers open: open", open({ simple: false, allOpen: true }), true);
check("the book being read opens its layer (Simple)", open({ holdsCurrent: true }), true);
check("the book being read opens its layer (Advanced)", open({ holdsCurrent: true, simple: false }), true);
check("a tap wins: opened", open({ toggled: true }), true);
check("a tap wins: closed", open({ simple: false, allOpen: true, toggled: false }), false);
check("layer id", layerId("christianity", "beyond"), "l:christianity/beyond");
{
  const t = { "l:christianity/beyond": false, "l:islam/teaching": false, "c:christianity/apocrypha": true };
  check(
    "another book: its layer's earlier tap is forgotten, nothing else",
    forgetForBook(t, ["r:christianity", "l:christianity/beyond", "c:christianity/apocrypha", "b:bible/tob"]),
    { "l:islam/teaching": false, "c:christianity/apocrypha": true },
  );
  check("nothing to forget: the same object", forgetForBook(t, ["r:judaism", "l:judaism/scripture"]) === t, true);
}

/* ---- the catalog's placements ---- */
// the Latter-day Saint shelves (Scripture, after the Ethiopian canon in the catalog) and the newer movements (Teaching,
// at the end), once the catalog has them (data/raw/nrm/catalog-proposal.json)
const present = (ids: string[]) => ids.filter((id) => rel("christianity").collections.some((c) => c.id === id));
const L = present(["lds-book-of-mormon", "lds-doctrine-and-covenants", "lds-pearl-of-great-price"]);
const N = present(["christian-science", "new-church"]);
const TEACH = ["early-church", "christian-classics", "christian-mystics", "protestant-confessions", "ethiopian-tradition", "catholic-theology", ...N];
check("Christianity", groupsOf("christianity"), [
  ["scripture", ["ot", "nt", ...L]],
  ["beyond", ["apocrypha", "catholic-ot", "catholic-nt", "ethiopian-ot", "ethiopian-nt"]],
  ["teaching", TEACH],
]);
// (the Catholic canon is one more row; its books are on the Testaments' shelves too, and count once)
check("Christianity: Beyond the canon counts", countLine(layerCount(layerGroups("christianity", rel("christianity").collections)[1].cols)), "3 shelves, 121 books"); // +2 Enoch (Dec 20), +3 Enoch (Dec 22), +4 James NT Apocrypha (Dec 23, gap batch 10), +2 Charles OT Pseudepigrapha (Dec 23, gap batch 11)
check(
  "Judaism",
  groupsOf("judaism").map(([l, c]) => [l, (c as string[]).length]),
  [
    ["scripture", 3],
    ["teaching", 38], // +21: Jerusalem Talmud (5 orders), Midrash Rabbah, 15 Mishneh Torah shelves; +1 Siddur (Dec 24)
  ],
);
check("Islam", groupsOf("islam"), [
  ["scripture", ["quran"]],
  ["beyond", ["hadith"]],
  ["teaching", ["tafsir", "sufi", "islamic-thought"]],
]);
check("Islam: Hadith shows its books under the row", flatLayer(layerGroups("islam", rel("islam").collections)[1].cols), true);
check("Hinduism", groupsOf("hinduism"), [
  ["scripture", ["gita", "upanishads", "rigveda", "samaveda", "yajurveda", "atharvaveda"]],
  ["beyond", ["mahabharata", "ramayana", "ramcharitmanas", "puranas", "tamil", "vedanta", "bhakti", "dharmashastra"]],
  ["teaching", ["jyotisha"]],
]);
check("Yoga", groupsOf("yoga"), [["scripture", ["yoga-sutras"]], ["teaching", ["hyp"]]]);
check("Yoga: the teaching layer is one book, shown as the book", soleBook(layerGroups("yoga", rel("yoga").collections)[1].cols), true);
check("Zoroastrianism", groupsOf("zoroastrianism"), [["scripture", ["avesta"]], ["teaching", ["pahlavi"]]]);
check("Taoism", groupsOf("taoism"), [["scripture", ["taoist"]], ["teaching", ["folk"]]]);
check("Confucianism", groupsOf("confucianism"), [["scripture", ["four-books", "five-classics"]], ["beyond", ["other-classics"]]]);
for (const id of ["buddhism", "sikhism", "jainism", "bahai", "shinto", "african", "indigenous", "secular", "greco-roman", "european", "ancient-near-east", "psychology"])
  check(`${id}: one layer, looks as before`, hasLayers(layerGroups(id, rel(id).collections)), false);
check("every scripture tradition has scripture first", catalog.religions.filter((r) => !LIBRARY_SHELVES.has(r.id)).every((r) => layerGroups(r.id, r.collections)[0]?.layer === "scripture"), true);
check("Library Across: no layers", catalog.religions.filter((r) => LIBRARY_SHELVES.has(r.id)).some((r) => hasLayers(layerGroups(r.id, r.collections))), false);
check(
  "every Beyond the canon book in Christianity says whose scripture it is",
  layerGroups("christianity", rel("christianity").collections)[1].cols.every((c) => !!c.note || c.items.every((i) => !!i.note)),
  true,
);

/* ---- the Catholic canon ---- */
{
  const chr = rel("christianity");
  const col = (id: string) => chr.collections.find((c) => c.id === id)!;
  const ids = (id: string) => col(id).items.map((i) => i.id);
  // Susanna and Bel and the Dragon are Daniel 13 and 14 in Catholic Bibles: listed after Daniel, not counted as books
  const PARTS_OF_DANIEL = ["sus", "bel"];
  const books = (id: string) => ids(id).filter((x) => !PARTS_OF_DANIEL.includes(x));
  check("Catholic Old Testament: 46 books in Catholic order", books("catholic-ot"), [
    "gen", "exo", "lev", "num", "deu", "jos", "jdg", "rut", "1sa", "2sa", "1ki", "2ki", "1ch", "2ch", "ezr", "neh", "tob", "jdt", "est", "1ma", "2ma",
    "job", "psa", "pro", "ecc", "sng", "wis", "sir", "isa", "jer", "lam", "bar", "ezk", "dan", "hos", "jol", "amo", "oba", "jon", "mic", "nam", "hab",
    "zep", "hag", "zec", "mal",
  ]);
  check("Catholic Old Testament: Daniel 13 and 14 right after Daniel", ids("catholic-ot").slice(ids("catholic-ot").indexOf("dan"), ids("catholic-ot").indexOf("dan") + 3), ["dan", "sus", "bel"]);
  check("Catholic New Testament: the 27 books", ids("catholic-nt"), ids("nt"));
  check("Catholic canon: 73 = 46 + 27", books("catholic-ot").length + books("catholic-nt").length, 73);
  check("Catholic canon: 39 + 7 deuterocanonical", books("catholic-ot").filter((x) => !ids("ot").includes(x)), ["tob", "jdt", "1ma", "2ma", "wis", "sir", "bar"]);
  check("Catholic canon: every Old Testament book is in it", ids("ot").every((x) => ids("catholic-ot").includes(x)), true);
  check("Catholic canon: one section, beyond the canon", ["catholic-ot", "catholic-nt"].map((id) => [col(id).section, col(id).layer]), [["Catholic canon", "beyond"], ["Catholic canon", "beyond"]]);
  const bad: string[] = [];
  for (const id of ["catholic-ot", "catholic-nt"])
    for (const it of col(id).items) {
      // each book is an existing Bible book with the same chapters, readable in the Douay-Rheims
      const b = it.work === "bible" ? findBook("bible", it.id) : undefined;
      if (!b || b.chapters !== it.chapters || it.status === "coming-soon") bad.push(`${id}/${it.id}`);
    }
  check("Catholic canon: every book exists and reads", bad, []);
  check("Catholic canon: no new books (a book on two shelves counts once)", booksOfWork("bible").length, new Set(["ot", "nt", "apocrypha", "ethiopian-ot"].flatMap((id) => col(id).items.filter((i) => i.work === "bible").map((i) => i.id))).size);
  check("the Douay-Rheims is a Bible version", versionsForWork("bible").some((v) => v.id === "dra"), true);
}

/* ---- Which Bible do you read? ---- */
{
  const chr = rel("christianity");
  const menu = (canon: Parameters<typeof canonOverrides>[0]) => layerGroups("christianity", chr.collections, canonOverrides(canon)).map((g) => [g.layer, g.cols.map((c) => c.id)]);
  const readable = (cols: typeof chr.collections) => new Set(cols.flatMap((c) => c.items.filter((i) => i.work && i.chapters && i.status !== "coming-soon").map((i) => `${i.work}/${i.id}`)));
  const all = readable(chr.collections);
  check("canons: five, Any first", CANONS.map((c) => c.id), ["any", "protestant", "catholic", "orthodox", "ethiopian"]);
  check("canon labels", CANONS.map((c) => c.label), ["Any / show all", "Protestant (66 books)", "Catholic (73 books)", "Orthodox", "Ethiopian Orthodox"]);
  check("isCanon", [isCanon("catholic"), isCanon("anglican"), isCanon(undefined)], [true, false, false]);
  check("Any: the menu as the catalog places it", menu("any"), groupsOf("christianity"));
  check("Protestant", menu("protestant"), [
    ["scripture", ["ot", "nt", ...L]],
    ["beyond", ["apocrypha", "ethiopian-ot", "ethiopian-nt"]],
    ["teaching", TEACH],
  ]);
  check("Catholic: the Catholic Bible is Scripture", menu("catholic"), [
    ["scripture", ["catholic-ot", "catholic-nt", ...L]],
    ["beyond", ["apocrypha", "ethiopian-ot", "ethiopian-nt"]],
    ["teaching", TEACH],
  ]);
  // (not the whole Apocrypha shelf: it holds books no church reads as Scripture, like the Gospel of Thomas)
  check("Orthodox: the shared 73 as Scripture, the extra Orthodox books beyond", menu("orthodox"), [
    ["scripture", ["catholic-ot", "catholic-nt", ...L]],
    ["beyond", ["apocrypha", "ethiopian-ot", "ethiopian-nt"]],
    ["teaching", TEACH],
  ]);
  check("Ethiopian: the Ethiopian canon into Scripture", menu("ethiopian"), [
    ["scripture", ["ot", "nt", "ethiopian-ot", "ethiopian-nt", ...L]],
    ["beyond", ["apocrypha"]],
    ["teaching", TEACH],
  ]);
  for (const c of CANONS) {
    const shown = layerGroups("christianity", chr.collections, canonOverrides(c.id)).flatMap((g) => g.cols);
    check(`${c.id}: nothing lost (every book still on a shelf)`, readable(shown).size, all.size);
    check(`${c.id}: Scripture first`, layerGroups("christianity", chr.collections, canonOverrides(c.id))[0].layer, "scripture");
    check(`${c.id}: only Christianity changes`, Object.keys(canonOverrides(c.id)).every((k) => k.startsWith("christianity/")), true);
  }
  // (the Bible's books: the Latter-day Saint shelves follow in Scripture when the catalog has them; my-scriptures.ts
  // sets them aside with the Bible presets)
  check("Catholic: Scripture holds 73 books, Susanna and Bel with Daniel", layerCount(layerGroups("christianity", chr.collections, canonOverrides("catholic"))[0].cols.filter((c) => !L.includes(c.id))).books, 75);
  // the menu finds a book on its first shelf as shown: Genesis in Scripture whichever canon
  const firstShelf = (canon: Parameters<typeof canonOverrides>[0], book: string) => shownCols("christianity", chr.collections, canonOverrides(canon)).find((c) => c.items.some((i) => i.work === "bible" && i.id === book))?.id;
  check("Genesis: the Old Testament (Any)", firstShelf("any", "gen"), "ot");
  check("Genesis: the Catholic canon (Catholic)", firstShelf("catholic", "gen"), "catholic-ot");
  check("Tobit: the Apocrypha (Any)", firstShelf("any", "tob"), "apocrypha");
  check("Tobit: the Catholic canon (Catholic)", firstShelf("catholic", "tob"), "catholic-ot");
  check("2 Esdras: the Apocrypha (Catholic)", firstShelf("catholic", "2es"), "apocrypha");
  // the version: the Douay-Rheims only when nothing is saved, in the first default's place
  const d = DEFAULT_VERSIONS.bible;
  check("Catholic, nothing saved: DRA first", canonVersions("catholic", undefined, d), ["dra", ...d.slice(1)]);
  check("Catholic, nothing saved: as many columns", canonVersions("catholic", [], d)?.length, d.length);
  check("Catholic, versions saved: left as they are", canonVersions("catholic", ["kjv"], d), null);
  check("other canons: no version change", ["any", "protestant", "orthodox", "ethiopian"].map((c) => canonVersions(c as "any", undefined, d)), [null, null, null, null]);
}

// the "Beyond the canon" count leaves out books already shown above it (the Catholic canon repeats the shared 66)
{
  const groups = layerGroups("christianity", catalog.religions.find((r) => r.id === "christianity")!.collections);
  const scripture = groups.find((g) => g.layer === "scripture")!.cols;
  const beyond = groups.find((g) => g.layer === "beyond")!.cols;
  const n = layerCount(beyond, scripture).books;
  check("Beyond the canon counts only books not shown in Scripture", n < 66, true);
}

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);

