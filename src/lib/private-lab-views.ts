/**
 * The private lab index's views (my brother, hub f2aa834b: "Separate View cards for now. lets do all 8 suggestions."):
 * the pages as a graph (ids, short labels, links) and the per-page metadata each picture view places them by.
 * Plain data, safe on the server, in scripts and in old Safari. Keys must match the ids of PRIVATE_PAGES (the last
 * part of each page's address); scripts/test-lab-views.mts checks that.
 */
import { PRIVATE_PAGES } from "./private-lab";
import { LAB_EDGES } from "./private-lab-web";

/* ---------------- the views ---------------- */

export const VIEWS = [
  { id: "cards", name: "Cards", hint: "" },
  { id: "web", name: "Web", hint: "The pages as a web, joined where they link." },
  { id: "constellation", name: "Constellation", hint: "Pages as stars in a night sky, grouped into theme constellations. Bigger stars have more links." },
  { id: "orbit", name: "Orbit", hint: "One page is the sun, its linked pages circle close by, the rest further out. Pick a page to make it the sun." },
  { id: "river", name: "Timeline river", hint: "The story as a river from creation to Revelation: each page sits by the era it mostly covers." },
  { id: "map", name: "Map", hint: "Each page floats near the place its story mostly happens (a dot marks the spot). Pages that belong everywhere sit in the strip. Places: OpenBible.info (CC BY 4.0)." },
  { id: "tree", name: "Tree of life", hint: "Roots, trunk and branches: the foundations below, the big stories in the trunk, the themes on the branches." },
  { id: "clouds", name: "Theme clouds", hint: "Pages float inside the cloud of their theme." },
  { id: "shelf", name: "Bookshelf", hint: "The pages as books on a shelf, grouped by theme. With Morph on they fly out into a web and come back." },
  { id: "bloom", name: "Bloom", hint: "A flower with a petal for each theme. Tap the centre to open or close it." },
] as const;
export type ViewId = (typeof VIEWS)[number]["id"];
/** The views drawn on the canvas (every view except the plain card list). */
export type CanvasView = Exclude<ViewId, "cards">;
export const isViewId = (v: string | null): v is ViewId => !!v && VIEWS.some((x) => x.id === v);

/* ---------------- the pages as a graph ---------------- */

const SHORT: Record<string, string> = {
  garland: "Garland",
  covenants: "Covenants",
  music: "Music",
  kingdoms: "Kingdoms",
  sin: "Sin",
  visions: "Visions",
  characters: "People",
  feasts: "Feasts",
  temples: "Temples",
  names: "Names of God",
  genealogies: "Genealogies",
  women: "Women",
  parables: "Parables",
  angels: "Angels",
  miracles: "Miracles",
  "daily-life": "Daily life",
  numbers: "Numbers",
  battles: "Battles",
  art: "Sacred art",
  "sacred-music": "Sacred music",
  learning: "Learning paths",
  people: "Article people",
  today: "Today",
  councils: "Councils",
  trees: "Sacred trees",
};

/** The game among the study pages: drawn as a flower in every view and placed apart. */
export const GAME = "garland";
export const PAGES = PRIVATE_PAGES.map((p) => {
  const id = p.href.slice(p.href.lastIndexOf("/") + 1);
  const short = SHORT[id] ?? p.title;
  return { ...p, id, short, label: id === GAME ? `${short} (game)` : short };
});
export const N = PAGES.length;
export const INDEX = new Map(PAGES.map((p, i) => [p.id, i]));
export const EDGES = LAB_EDGES.filter((e) => INDEX.has(e.a) && INDEX.has(e.b)).map((e) => ({ ...e, i: INDEX.get(e.a)!, j: INDEX.get(e.b)! }));
export const NEIGHBOURS = PAGES.map((_, n) => new Set(EDGES.filter((e) => e.i === n || e.j === n).map((e) => (e.i === n ? e.j : e.i))));
export const DEGREE = NEIGHBOURS.map((s) => s.size);
export const GAME_I = INDEX.get(GAME) ?? -1;
/** The most linked page (the Orbit view's first sun). */
export const MOST_LINKED = DEGREE.reduce((best, d, i) => (d > DEGREE[best] ? i : best), 0);

/* ---------------- per-page metadata ---------------- */

export type Theme = "people" | "history" | "worship" | "teaching" | "symbols" | "game";
export const THEMES: { id: Theme; name: string }[] = [
  { id: "people", name: "People" },
  { id: "history", name: "Places and history" },
  { id: "worship", name: "Worship" },
  { id: "teaching", name: "Teaching" },
  { id: "symbols", name: "Symbols and numbers" },
  { id: "game", name: "The game" },
];

export const ERAS = [
  { id: "creation", name: "Creation" },
  { id: "patriarchs", name: "Patriarchs" },
  { id: "exodus", name: "Exodus" },
  { id: "judges", name: "Judges" },
  { id: "kingdom", name: "Kingdom" },
  { id: "exile", name: "Exile" },
  { id: "return", name: "Return" },
  { id: "jesus", name: "Jesus" },
  { id: "church", name: "Church" },
  { id: "end", name: "End" },
] as const;
export type Era = (typeof ERAS)[number]["id"];

export type TreeSlot = "root" | "trunk" | "worship" | "teaching" | "people" | "life" | "crown";
export const TREE_NAMES: Record<TreeSlot, string> = {
  root: "the roots",
  trunk: "the trunk",
  worship: "the worship branch",
  teaching: "the teaching branch",
  people: "the people branch",
  life: "the life branch",
  crown: "the crown (fruit and leaves)",
};

export type Sky = "harp" | "ark" | "shepherd" | "crown" | "lamp" | "wings" | "garland";
export const SKIES: { id: Sky; name: string }[] = [
  { id: "harp", name: "The Harp" },
  { id: "ark", name: "The Ark" },
  { id: "shepherd", name: "The Shepherd" },
  { id: "crown", name: "The Crown" },
  { id: "lamp", name: "The Lamp" },
  { id: "wings", name: "The Wings" },
  { id: "garland", name: "The Garland" },
];

export type PageMeta = {
  /** its theme (Theme clouds, Bloom petals, Bookshelf order) */
  theme: Theme;
  /** the era it mostly covers (Timeline river); null = not on the timeline (the game) */
  era: Era | null;
  /** the eras it reaches, first to last (for reference; the river places by `era`) */
  span: [Era, Era] | null;
  /** where its story mostly happens: a key of PLACES, or null for the "everywhere" strip (Map) */
  place: string | null;
  /** why it sits there, when the place stands for something bigger (shown in the preview) */
  placeNote?: string;
  /** where it grows on the Tree of life */
  tree: TreeSlot;
  /** its constellation (Constellation) */
  sky: Sky;
};

export const PAGE_META: Record<string, PageMeta> = {
  // the game: apart in every view
  garland: { theme: "game", era: null, span: null, place: null, tree: "crown", sky: "garland" },
  // Sinai is the covenant's mountain; Abraham's covenant puts its centre among the patriarchs
  covenants: { theme: "worship", era: "patriarchs", span: ["creation", "church"], place: "sinai", tree: "root", sky: "ark" },
  // David's singers and the Psalms; not one place
  music: { theme: "worship", era: "kingdom", span: ["exodus", "church"], place: null, tree: "worship", sky: "harp" },
  // Egypt to Rome: the empires that ruled after the return; Babylon is the centre of the exile story
  kingdoms: { theme: "history", era: "return", span: ["patriarchs", "jesus"], place: "babylon", tree: "trunk", sky: "crown" },
  // from the fall to the end; Nineveh for repentance (Jonah 3)
  sin: { theme: "teaching", era: "creation", span: ["creation", "end"], place: "nineveh", placeNote: "linked to Nineveh (Jonah's call to repent)", tree: "life", sky: "lamp" },
  // Daniel and Ezekiel in exile; Patmos for Revelation
  visions: { theme: "teaching", era: "exile", span: ["patriarchs", "end"], place: "patmos", tree: "teaching", sky: "wings" },
  // a hundred people; Abraham at Hebron starts the line of the patriarchs
  characters: { theme: "people", era: "patriarchs", span: ["creation", "church"], place: "hebron", tree: "trunk", sky: "shepherd" },
  // Leviticus 23; the yearly feast at Shiloh (1 Samuel 1)
  feasts: { theme: "worship", era: "exodus", span: ["exodus", "church"], place: "shiloh", tree: "worship", sky: "harp" },
  // Solomon's Temple in Jerusalem
  temples: { theme: "worship", era: "kingdom", span: ["exodus", "jesus"], place: "jerusalem", tree: "worship", sky: "harp" },
  // "I AM" at the bush (Exodus 3) and Exodus 34; everywhere on the map
  names: { theme: "symbols", era: "exodus", span: ["creation", "end"], place: null, tree: "root", sky: "ark" },
  // Adam to Noah first; Abram came from Ur
  genealogies: { theme: "people", era: "creation", span: ["creation", "jesus"], place: "ur", tree: "trunk", sky: "shepherd" },
  // Deborah and Ruth in the judges' days; Ruth and Naomi at Bethlehem
  women: { theme: "people", era: "judges", span: ["creation", "church"], place: "bethlehem", tree: "people", sky: "shepherd" },
  // Jesus' parables by the Sea of Galilee
  parables: { theme: "teaching", era: "jesus", span: ["judges", "jesus"], place: "capernaum", tree: "teaching", sky: "lamp" },
  // the angels of Acts (5, 8, 10, 12); Jacob's ladder at Bethel
  angels: { theme: "people", era: "church", span: ["creation", "end"], place: "bethel", tree: "people", sky: "wings" },
  // the Gospels' cluster; the Exodus plagues for the map (Rameses in Goshen)
  miracles: { theme: "teaching", era: "jesus", span: ["exodus", "church"], place: "rameses", placeNote: "linked to Egypt (the plagues)", tree: "teaching", sky: "lamp" },
  // gleaning in Ruth's day; a Galilean village (Nazareth) for the map
  "daily-life": { theme: "history", era: "judges", span: ["patriarchs", "church"], place: "nazareth", tree: "life", sky: "crown" },
  // the sevens of Genesis and Revelation; 666 puts its weight at the end
  numbers: { theme: "symbols", era: "end", span: ["creation", "end"], place: null, tree: "crown", sky: "ark" },
  // David's wars and the sieges; Megiddo (Armageddon)
  battles: { theme: "history", era: "kingdom", span: ["patriarchs", "jesus"], place: "megiddo", tree: "life", sky: "crown" },
  // the art the stories inspired, across the whole Bible and beyond; most of its works show Gospel scenes
  art: { theme: "history", era: "jesus", span: ["creation", "end"], place: null, tree: "crown", sky: "lamp" },
  // the songs of worship from the Temple psalms on; Temple psalmody is its first Bible-era note
  "sacred-music": { theme: "worship", era: "kingdom", span: ["kingdom", "church"], place: null, tree: "worship", sky: "harp" },
  // not a Bible page: personal learning, downstream on the river where life carries on; everywhere on the map
  learning: { theme: "teaching", era: "church", span: ["church", "church"], place: null, tree: "teaching", sky: "lamp" },
  // the people the articles name: thinkers, writers and figures of many traditions, most after the Bible's days
  people: { theme: "people", era: "church", span: ["kingdom", "church"], place: null, tree: "people", sky: "shepherd" },
  // not a Bible page: the reader's own day (paths, plans, tasks), beside the learning paths downstream on the river
  today: { theme: "teaching", era: "church", span: ["church", "church"], place: null, tree: "teaching", sky: "lamp" },
  // from the Jerusalem council of Acts 15 to today; the creeds are foundations, so the roots of the tree
  councils: { theme: "history", era: "church", span: ["church", "church"], place: "jerusalem", placeNote: "the council of Acts 15", tree: "root", sky: "crown" },
  // Eden's two trees to the tree of life in Revelation, and trees of many faiths; everywhere on the map
  trees: { theme: "symbols", era: "creation", span: ["creation", "end"], place: null, tree: "crown", sky: "ark" },
};

/**
 * The Map view's anchor places: name, the places index id (public/places/index.json, OpenBible.info, CC BY 4.0) and its
 * map units (src/lib/time-and-place.ts `project`). Copied here so the view needn't load the 200 KB index;
 * scripts/test-lab-views.mts checks them against the index.
 */
export const PLACES: Record<string, { n: string; id: string; x: number; y: number }> = {
  sinai: { n: "Mount Sinai", id: "abfba2a/mount-sinai", x: 3729, y: 1846 },
  babylon: { n: "Babylon", id: "a217d18/babylon-1", x: 4615, y: 1446 },
  nineveh: { n: "Nineveh", id: "a70fd5d/nineveh", x: 4508, y: 1064 },
  patmos: { n: "Patmos", id: "a8f60f3/patmos", x: 3099, y: 967 },
  hebron: { n: "Hebron", id: "a85151a/hebron", x: 3825, y: 1547 },
  shiloh: { n: "Shiloh", id: "aa4680a/shiloh", x: 3841, y: 1494 },
  jerusalem: { n: "Jerusalem", id: "a15257a/jerusalem", x: 3836, y: 1522 },
  ur: { n: "Ur", id: "a6cf75c/ur-1", x: 4758, y: 1604 },
  bethlehem: { n: "Bethlehem", id: "a112427/bethlehem-1", x: 3834, y: 1530 },
  capernaum: { n: "Capernaum", id: "af2161c/capernaum", x: 3865, y: 1412 },
  bethel: { n: "Bethel", id: "a64f355/bethel-1", x: 3837, y: 1508 },
  rameses: { n: "Rameses", id: "a079b21/rameses", x: 3548, y: 1620 },
  nazareth: { n: "Nazareth", id: "af5884f/nazareth", x: 3841, y: 1430 },
  megiddo: { n: "Megiddo", id: "a8554e3/megiddo", x: 3832, y: 1441 },
};

/** Arrays by page index, for the layouts. */
export const META = PAGES.map((p) => PAGE_META[p.id]);

/** One line for the preview panel: where this view put the page. */
export function placedLine(view: CanvasView, i: number): string | null {
  const m = META[i];
  if (!m) return null;
  switch (view) {
    case "constellation":
      return `In ${SKIES.find((s) => s.id === m.sky)?.name ?? m.sky}`;
    case "river":
      return m.era ? `Mostly ${ERAS.find((e) => e.id === m.era)?.name}${m.span ? ` (from ${ERAS.find((e) => e.id === m.span![0])?.name} to ${ERAS.find((e) => e.id === m.span![1])?.name})` : ""}` : "Not on the timeline";
    case "map":
      return m.place ? (m.placeNote ? `Placed at ${PLACES[m.place]?.n}: ${m.placeNote}` : `Placed at ${PLACES[m.place]?.n}`) : "Everywhere";
    case "tree":
      return `On ${TREE_NAMES[m.tree]}`;
    case "clouds":
    case "bloom":
    case "shelf":
      return THEMES.find((t) => t.id === m.theme)?.name ?? null;
    default:
      return null;
  }
}
