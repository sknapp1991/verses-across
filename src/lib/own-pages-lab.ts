/**
 * The private lab's pages for the names Ask AI marks (roadmap OL, step 1): Councils and creeds and Sacred trees. Founders
 * only: loaded with import() after the founder check (founder-gate.tsx useLabPageIndex), never imported statically by a
 * public component, since it names the lab's address (scripts/test-own-pages.mts checks this).
 *
 * Each entry is found by its own name and by the names Wikipedia gives it ("Council of Chalcedon", "Nicene Creed").
 */
import { ENTRIES, KINDS } from "./councils";
import { normName, type LabPageIndex, type OwnPage } from "./own-pages";
import { COUNCILS_PATH, TREES_PATH } from "./private-lab";
import { SITE_NAMES } from "./site";
import { GROUPS } from "./trees";

/** More names for a council or creed (id in councils.ts), beyond its own. */
export const COUNCIL_NAMES: Record<string, readonly string[]> = {
  jerusalem: ["Council of Jerusalem", "Apostolic Council", "Jerusalem Council"],
  "rule-of-faith": ["Rule of faith", "Regula fidei"],
  "apostles-creed": ["Apostles' Creed"],
  "nicaea-1": ["First Council of Nicaea", "Council of Nicaea", "Council of Nicea", "First Council of Nicea", "Nicaea I"],
  "carthage-397": ["Synod of Hippo", "Council of Hippo", "Councils of Carthage", "Council of Carthage (397)", "Synod of Hippo Regius"],
  "constantinople-1": ["First Council of Constantinople"],
  "niceno-constantinopolitan": ["Nicene Creed", "Niceno-Constantinopolitan Creed"],
  "seleucia-410": ["Council of Seleucia-Ctesiphon", "Synod of Seleucia-Ctesiphon", "Synod of Isaac"],
  ephesus: ["Council of Ephesus", "First Council of Ephesus"],
  chalcedon: ["Council of Chalcedon", "Chalcedonian Definition", "Chalcedonian Creed"],
  athanasian: ["Athanasian Creed", "Quicunque vult"],
  orange: ["Second Council of Orange", "Council of Orange (529)"],
  "constantinople-2": ["Second Council of Constantinople"],
  "toledo-3": ["Third Council of Toledo"],
  whitby: ["Synod of Whitby"],
  "constantinople-3": ["Third Council of Constantinople"],
  trullo: ["Quinisext Council", "Council in Trullo"],
  "nicaea-2": ["Second Council of Nicaea", "Second Council of Nicea"],
  photian: ["Fourth Council of Constantinople", "Fourth Council of Constantinople (Roman Catholic)", "Fourth Council of Constantinople (Eastern Orthodox)"],
  "schism-1054": ["Excommunications of 1054"],
  "lateran-4": ["Fourth Council of the Lateran", "Fourth Lateran Council"],
  "lyon-2": ["Second Council of Lyon"],
  constance: ["Council of Constance"],
  florence: ["Council of Florence", "Council of Basel-Ferrara-Florence", "Council of Ferrara-Florence"],
  schleitheim: ["Schleitheim Confession"],
  augsburg: ["Augsburg Confession", "Confessio Augustana"],
  trent: ["Council of Trent"],
  "thirty-nine": ["Thirty-nine Articles", "Thirty-Nine Articles of Religion"],
  heidelberg: ["Heidelberg Catechism"],
  dort: ["Synod of Dort", "Synod of Dordrecht", "Canons of Dort"],
  westminster: ["Westminster Assembly", "Westminster Assembly of Divines", "Westminster Confession of Faith", "Westminster Confession"],
  "jerusalem-1672": ["Synod of Jerusalem (1672)", "Confession of Dositheus"],
  "vatican-1": ["First Vatican Council", "Vatican I"],
  barmen: ["Barmen Declaration", "Theological Declaration of Barmen"],
  "vatican-2": ["Second Vatican Council", "Vatican II"],
  lausanne: ["Lausanne Covenant"],
  chambesy: [],
  "christological-1994": ["Common Christological Declaration"],
  jddj: ["Joint Declaration on the Doctrine of Justification"],
  "nicaea-1700": [],
};

/** More names for a sacred tree (id in trees.ts), beyond its own. */
export const TREE_NAMES: Record<string, readonly string[]> = {
  yggdrasil: ["Yggdrasil"],
  ashvattha: ["Ashvattha"],
  sefirot: ["Sefirot", "Tree of life (Kabbalah)"],
  eden: ["Tree of the knowledge of good and evil"],
  assyrian: ["Assyrian sacred tree"],
  huluppu: ["Huluppu tree", "Huluppu"],
  bodhi: ["Bodhi Tree", "Bodhi tree"],
  mamre: ["Oak of Mamre", "Oaks of Mamre"],
  rood: ["The Dream of the Rood", "Dream of the Rood"],
  sidra: ["Sidrat al-Muntaha"],
  ridwan: ["Pledge of the Tree", "Bay'at al-Ridwan"],
  zaqqum: ["Zaqqum"],
  tuba: ["Tuba (Islam)"],
  "great-white-pine": ["Great Tree of Peace", "Tree of Peace"],
  shinboku: ["Shinboku", "Sakaki"],
  devrai: ["Sacred groves of India"],
  mustard: ["Parable of the Mustard Seed"],
  fig: ["Cursing of the fig tree", "Parable of the barren fig tree"],
  jotham: ["Jotham's fable", "Jotham's parable"],
  kalpavriksha: ["Kalpavriksha", "Kalpataru"],
  jesse: ["Tree of Jesse", "Jesse Tree"],
  "christmas-tree": ["Christmas tree"],
};

let built: LabPageIndex | null = null;

/** Normalised name to its lab page; built once. */
export function labPageIndex(): LabPageIndex {
  if (built) return built;
  const idx: LabPageIndex = {};
  const add = (names: readonly string[], page: OwnPage) => {
    for (const n of names) {
      const k = normName(n);
      if (k && !Object.prototype.hasOwnProperty.call(idx, k)) idx[k] = page;
    }
  };
  for (const e of ENTRIES)
    add([e.name, ...(COUNCIL_NAMES[e.id] ?? [])], {
      key: `council:${e.id}`,
      title: e.name,
      href: `${COUNCILS_PATH}#c-${e.id}`,
      site: SITE_NAMES.scriptures,
      lab: true,
      description: `${KINDS[e.kind]}, ${e.date}. ${e.place}`,
      extract: `${e.question} ${e.outcome}`,
    });
  for (const g of GROUPS)
    for (const t of g.trees)
      add([t.name, ...(TREE_NAMES[t.id] ?? [])], {
        key: `tree:${t.id}`,
        title: t.name,
        href: `${TREES_PATH}#t-${t.id}`,
        site: SITE_NAMES.scriptures,
        lab: true,
        description: `Sacred trees: ${t.from}`,
        extract: t.story,
      });
  built = idx;
  return idx;
}
