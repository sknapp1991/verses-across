/**
 * Checks for the library layers (Skylar, Dec 2): src/lib/library-layers.ts and the placements in data/catalog.json.
 * Run: npx tsx scripts/test-layers.mts
 *
 *  - grouping (layer order, catalog order kept, empty layers left out, scripture-only traditions show no layers)
 *  - counts (shelves; readable books, a book on two shelves once, "coming soon" not counted) and the count line
 *  - labels (defaults and a tradition's own)
 *  - which layer rows are open (Scripture; the book being read always; Advanced's "Show all layers open"; Simple)
 *  - opening another book reopens its layer; the canon hook (overrides)
 *  - the catalog: every scripture tradition's placements as agreed, and Library Across's shelves have no layers
 */
import { countLine, flatLayer, forgetForBook, hasLayers, layerCount, layerGroups, layerId, layerLabel, layerOf, layerOpen, LAYERS, soleBook } from "../src/lib/library-layers";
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
check("Christianity", groupsOf("christianity"), [
  ["scripture", ["ot", "nt"]],
  ["beyond", ["apocrypha", "ethiopian-ot", "ethiopian-nt"]],
  ["teaching", ["early-church", "christian-classics", "ethiopian-tradition", "catholic-theology"]],
]);
check("Christianity: Beyond the canon counts", countLine(layerCount(layerGroups("christianity", rel("christianity").collections)[1].cols)), "2 shelves, 32 books");
check(
  "Judaism",
  groupsOf("judaism").map(([l, c]) => [l, (c as string[]).length]),
  [
    ["scripture", 3],
    ["teaching", 16],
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
  ["beyond", ["mahabharata", "ramayana", "puranas", "dharmashastra"]],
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

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
