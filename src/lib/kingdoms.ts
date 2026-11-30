/**
 * Rise and fall of kingdoms: research for the private lab (my brother, Nov 30: "Rise and fall of kingdoms, historical
 * impacts, reaches, role, inventions, timeliness, etc. This makes me think of Egypt, Canaan, Assyria, Persian medes,
 * Babylon, Greece, Rome, etc. Also any other suggestions you have."). Read by src/components/kingdoms-view.tsx.
 *
 * Dates are the usual scholarly ones, given as "c." ranges (Egypt and Mesopotamia before c. 900 BCE carry a few
 * decades of uncertainty; Mesopotamia here uses the "middle chronology"). Claims are kept conservative and mainstream;
 * readings are attributed ("many scholars", "traditional readers"), never ranked.
 *
 * Reach: `powers` reuses the rough outlines of src/lib/time-and-place-eras.ts; `shapes` are rough sketches made for
 * this page from the widely known general extent of each kingdom ([lon, lat], no outside boundary data copied), and
 * are always shown as approximate. Places: `place` is an OpenBible.info id in public/places/index.json, `geo` a
 * [lon, lat] for a site that isn't a Bible place.
 *
 * A reference is a short string: "2ki 17:6", "ezr 1:1-4", "2ki 25", "isa 13-23", "dan 2:4-7:28". Book ids are the
 * site's own. Every reference was checked against the KJV on disk on Nov 30.
 */
import { readHref, type BookRef } from "./catalog";

export type Ref = string;
export type Line = { t: string; refs?: Ref[] };
export type Pt = [number, number];

export type Region = "israel" | "levant" | "nile" | "mesopotamia" | "anatolia" | "iran" | "west" | "arabia";
export const REGION_LABEL: Record<Region, string> = {
  israel: "Israel and Judah",
  levant: "Neighbours in the Levant",
  nile: "Egypt and the Nile",
  mesopotamia: "Mesopotamia",
  anatolia: "Anatolia and the north",
  iran: "Iran",
  west: "Greece and Rome",
  arabia: "Arabia",
};

export type Kingdom = {
  id: string;
  name: string;
  also?: string;
  region: Region;
  /** Rise and fall for the timeline bar (negative = BCE). */
  span: [number, number];
  /** Shown when the bar runs past the end of the timeline. */
  after?: string;
  /** Rise and fall in words. */
  dates: string;
  /** A short entry (noted briefly). */
  brief?: boolean;
  /** A note that part of the story rests on tradition. */
  tradition?: string;
  short: string;
  capitals: { n: string; place?: string; geo?: Pt; note?: string }[];
  rulers: { n: string; years?: string; note?: string; refs?: Ref[] }[];
  reach: { when: string; powers?: string[]; shapes?: { label: string; pts: Pt[] }[]; note?: string };
  role: Line[];
  contributions: Line[];
  impact: string;
  fall: string;
  evidence: { n: string; t: string; refs?: Ref[] }[];
};

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", lev: "Lev", num: "Num", deu: "Deut", jos: "Josh", jdg: "Judg", rut: "Ruth", "1sa": "1 Sam", "2sa": "2 Sam",
  "1ki": "1 Kgs", "2ki": "2 Kgs", "1ch": "1 Chr", "2ch": "2 Chr", ezr: "Ezra", neh: "Neh", est: "Esth", psa: "Ps", isa: "Isa",
  jer: "Jer", lam: "Lam", ezk: "Ezek", dan: "Dan", hos: "Hos", jol: "Joel", amo: "Amos", oba: "Obad", jon: "Jonah", mic: "Mic",
  nam: "Nah", hab: "Hab", zep: "Zeph", hag: "Hag", zec: "Zech", mal: "Mal", mat: "Matt", mrk: "Mark", luk: "Luke", jhn: "John",
  act: "Acts", rom: "Rom", "2co": "2 Cor", gal: "Gal", php: "Phil", rev: "Rev", "1ma": "1 Macc", "2ma": "2 Macc",
};

export type Parsed = { book: string; chapter: number; verse?: number; endChapter?: number; endVerse?: number };

export function parseRef(ref: Ref): Parsed | null {
  const m = /^([0-9a-z]+) (\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$/.exec(ref);
  if (!m || !ABBR[m[1]]) return null;
  const chapter = Number(m[2]);
  const verse = m[3] ? Number(m[3]) : undefined;
  let endChapter: number | undefined;
  let endVerse: number | undefined;
  if (m[4]) {
    if (m[5]) {
      endChapter = Number(m[4]);
      endVerse = Number(m[5]);
    } else if (verse) endVerse = Number(m[4]);
    else endChapter = Number(m[4]);
  }
  return { book: m[1], chapter, verse, endChapter, endVerse };
}

/** "2 Kgs 17:6", "Isa 13-23". */
export function refLabel(ref: Ref): string {
  const i = ref.indexOf(" ");
  return `${ABBR[ref.slice(0, i)] ?? ref.slice(0, i)} ${ref.slice(i + 1)}`;
}

/** The reader's address for a reference (the chapter, at its first verse), in the KJV. */
export function refHref(ref: Ref): string {
  const p = parseRef(ref);
  if (!p) return "#";
  const r: BookRef = { work: "bible", book: p.book, chapter: p.chapter };
  return readHref(r, undefined, p.verse ? String(p.verse) : undefined);
}

/* ---------------- the timeline's range ---------------- */

export const TIMELINE_START = -3100;
export const TIMELINE_END = 150;

/* ---------------- the kingdoms ---------------- */

export const KINGDOMS: Kingdom[] = [
  {
    id: "sumer",
    name: "Sumer and Akkad",
    also: "the Sumerian city-states, the Akkadian empire and Ur's Third Dynasty",
    region: "mesopotamia",
    span: [-3000, -2004],
    dates:
      "Sumerian city-states from c. 3000 BCE (writing a little earlier); the Akkadian empire c. 2334–2154 BCE; Ur's Third Dynasty c. 2112–2004 BCE, when Elam sacked Ur.",
    short: "The first cities and the first writing: the world behind Abraham's Ur.",
    capitals: [
      { n: "Ur", place: "a6cf75c/ur-1", note: "Ur's Third Dynasty" },
      { n: "Uruk (Erech)", place: "a5db1a6/erech" },
      { n: "Akkad (Accad)", place: "a8b7a6b/accad", note: "its site hasn't been found for certain" },
    ],
    rulers: [
      { n: "Sargon of Akkad", years: "c. 2334–2279 BCE", note: "often called the first empire builder" },
      { n: "Naram-Sin", years: "c. 2254–2218 BCE" },
      { n: "Ur-Nammu", years: "c. 2112–2095 BCE", note: "founder of Ur's Third Dynasty; a law code bears his name" },
      { n: "Shulgi", years: "c. 2094–2047 BCE" },
    ],
    reach: {
      when: "the Akkadian empire at its height, c. 2250 BCE",
      shapes: [
        {
          label: "Akkad",
          pts: [[38, 36.5], [40.5, 37.3], [43, 36.9], [45, 35.5], [46.5, 33.8], [48.5, 32], [48.5, 30.2], [47.5, 29.9], [46, 30.6], [44, 32], [42, 33.6], [40, 34.6], [38.3, 35.2]],
        },
      ],
    },
    role: [
      { t: "Genesis names Erech and Accad among the first cities of Nimrod's kingdom in the land of Shinar.", refs: ["gen 10:10"] },
      { t: "Babel and its tower are set in Shinar, southern Mesopotamia.", refs: ["gen 11:1-9"] },
      {
        t: "Abraham's family sets out from \"Ur of the Chaldees\". Most scholars identify it with Ur in southern Iraq; the Chaldeans are a later people, so many read the name as the one familiar to later readers.",
        refs: ["gen 11:28", "gen 11:31", "gen 15:7"],
      },
    ],
    contributions: [
      { t: "Cuneiform, among the earliest writing systems (Uruk, c. 3200 BCE): first for accounts, later for law, letters and literature." },
      { t: "Ur-Nammu's laws, the oldest law code that survives (c. 2100 BCE), three centuries before Hammurabi." },
      { t: "Counting in sixties (still in our 60 minutes and 360 degrees), early wheeled vehicles, irrigation and the ziggurat temple tower." },
      { t: "Sumerian stories of a great flood and of Gilgamesh, later retold in Babylonian, which scholars often compare with Genesis 6 to 9." },
    ],
    impact:
      "Mesopotamia's way of life (cities, scribes, kings, written law, temple towers) set the pattern for every empire that followed in the region, and Sumerian lived on as a learned language for two thousand years.",
    fall: "Akkad fell c. 2154 BCE amid revolts, raids from the Zagros (the Gutians) and, many argue, a drought. Ur's Third Dynasty fell when the Elamites sacked Ur c. 2004 BCE; Amorite kings rose in its place.",
    evidence: [
      { n: "The Royal Tombs of Ur", t: "Excavated by Leonard Woolley in the 1920s and 30s: rich burials of c. 2600 BCE." },
      { n: "The Ziggurat of Ur", t: "Built under Ur-Nammu and Shulgi; its lower stages still stand." },
      { n: "The Sumerian King List", t: "A list of kings and cities, part legend, part history." },
      { n: "The Victory Stele of Naram-Sin", t: "Now in the Louvre; carried off to Susa by an Elamite king a thousand years later." },
    ],
  },
  {
    id: "egypt-old",
    name: "Egypt: the Old Kingdom",
    region: "nile",
    span: [-2686, -2181],
    dates: "c. 2686–2181 BCE (Dynasties 3 to 6), after the unification of Egypt c. 3100 BCE.",
    short: "The age of the pyramids, already ancient by Abraham's day.",
    capitals: [{ n: "Memphis", place: "a8ec269/memphis" }],
    rulers: [
      { n: "Djoser", years: "c. 2670 BCE", note: "the Step Pyramid, designed by Imhotep" },
      { n: "Khufu", years: "c. 2589–2566 BCE", note: "the Great Pyramid of Giza" },
      { n: "Khafre and Menkaure", years: "c. 2558–2503 BCE" },
      { n: "Pepi II", years: "c. 2278–2184 BCE", note: "one of the longest reigns in history" },
    ],
    reach: { when: "the Nile valley and delta", powers: ["egypt"] },
    role: [
      { t: "Egypt (Mizraim) appears in the table of nations as a son of Ham.", refs: ["gen 10:6"] },
      { t: "This age lies before the Bible's story begins. By any dating the pyramids were centuries old when Genesis has Abraham go down into Egypt.", refs: ["gen 12:10"] },
    ],
    contributions: [
      { t: "Hieroglyphic writing (from c. 3200 BCE), papyrus and ink." },
      { t: "A 365-day civil calendar, which lies behind the calendar Julius Caesar later adopted." },
      { t: "Building in cut stone on a vast scale, with the surveying, mathematics and labour organisation it took." },
      { t: "A strong central state run by scribes, with a king seen as divine." },
    ],
    impact: "The Old Kingdom fixed the image of Egypt for the rest of antiquity: pharaoh, pyramid, scribe and the Nile's yearly flood.",
    fall: "Royal power weakened as provincial governors grew strong, and low Nile floods (a drier climate around 2200 BCE) brought famine. Egypt split into rival centres: the First Intermediate Period.",
    evidence: [
      { n: "The pyramids of Giza and Saqqara", t: "With the workers' town at Giza, which shows a paid, organised workforce." },
      { n: "The Pyramid Texts", t: "The oldest known religious texts of Egypt, carved inside pyramids from c. 2350 BCE." },
      { n: "The Palermo Stone", t: "A royal annal of the early kings." },
    ],
  },
  {
    id: "egypt-middle",
    name: "Egypt: the Middle Kingdom",
    region: "nile",
    span: [-2055, -1650],
    dates: "c. 2055–1650 BCE (Dynasties 11 to 13).",
    short: "Egypt reunited; Semitic traders and settlers come down into the delta.",
    capitals: [
      { n: "Thebes", place: "a9674fc/thebes" },
      { n: "Itjtawy", geo: [31.23, 29.57], note: "near el-Lisht; site not yet found" },
    ],
    rulers: [
      { n: "Mentuhotep II", years: "c. 2055–2004 BCE", note: "reunited Egypt" },
      { n: "Amenemhat I", years: "c. 1985–1956 BCE" },
      { n: "Senusret III", years: "c. 1870–1831 BCE", note: "fortresses deep into Nubia" },
      { n: "Amenemhat III", years: "c. 1831–1786 BCE" },
    ],
    reach: { when: "the Nile valley and delta, with forts in Lower Nubia", powers: ["egypt"] },
    role: [
      {
        t: "Readers who date the patriarchs early place Abraham's stay in Egypt, and sometimes Joseph, in this period. The texts name no pharaoh, so this can't be tested directly.",
        refs: ["gen 12:10-20", "gen 41:41-43"],
      },
      { t: "Genesis pictures Egypt as the granary of the region in famine, which fits Egypt in every age.", refs: ["gen 42:1-3"] },
    ],
    contributions: [
      { t: "The classical age of Egyptian literature, including the Story of Sinuhe, an Egyptian official who flees to Canaan and describes life there." },
      { t: "Large irrigation works in the Faiyum." },
      { t: "The \"Execration Texts\": curse figurines naming foreign rulers and towns, among them names often read as Jerusalem and Shechem." },
    ],
    impact: "A golden age of Egyptian writing and art, and the first lasting contact between Egypt and the peoples of Canaan, many of whom settled in the delta.",
    fall: "Weak kings in the 13th Dynasty, while Semitic-speaking settlers grew strong in the delta. By c. 1650 BCE the Hyksos ruled the north.",
    evidence: [
      {
        n: "The Beni Hasan painting",
        t: "In the tomb of Khnumhotep II (c. 1890 BCE): a group of Asiatic people in bright clothes coming to Egypt, often compared with the world of Genesis.",
      },
      { n: "Papyrus Brooklyn 35.1446", t: "A household list (c. 1740 BCE) with many servants bearing Semitic names." },
      { n: "The Nubian forts", t: "Buhen and others, at the Second Cataract." },
    ],
  },
  {
    id: "hyksos",
    name: "The Hyksos",
    also: "\"rulers of foreign lands\", Egypt's 15th Dynasty",
    region: "nile",
    span: [-1650, -1550],
    dates: "c. 1650–1550 BCE, until Ahmose I took Avaris.",
    short: "Semitic-speaking kings who ruled northern Egypt from the delta.",
    capitals: [{ n: "Avaris (Tell el-Dab'a)", geo: [31.82, 30.79], note: "in the eastern delta, near the later Pi-Ramesses" }],
    rulers: [
      { n: "Khyan", note: "objects with his name were found as far as Crete and Baghdad" },
      { n: "Apepi (Apophis)", note: "a long reign, c. 1580s–1540s BCE" },
    ],
    reach: {
      when: "the delta and Middle Egypt, c. 1600 BCE",
      shapes: [
        {
          label: "Hyksos",
          pts: [[29.8, 31.2], [30.3, 31.55], [32.3, 31.3], [32.6, 30.7], [32, 30], [31.3, 29.3], [31, 28], [30.6, 27.4], [30.6, 28.6], [30.4, 29.8], [29.9, 30.4]],
        },
      ],
    },
    role: [
      {
        t: "Josephus, quoting the Egyptian historian Manetho, linked the Hyksos to Israel's time in Egypt. Most scholars today don't equate them, but this period shows Semitic people living, and even ruling, in the eastern delta, where Genesis places Goshen.",
        refs: ["gen 47:27", "exo 1:8"],
      },
    ],
    contributions: [
      { t: "The horse-drawn chariot and the composite bow became common in Egypt in this period." },
      { t: "New bronze-working and weapons, and close trade links with Canaan, Cyprus and the Aegean." },
    ],
    impact: "Egypt's shock at being ruled by foreigners pushed the New Kingdom outward into Canaan and Syria, to keep danger far from the Nile.",
    fall: "Theban kings fought back; Ahmose I took Avaris c. 1550 BCE and chased the Hyksos into southern Canaan (Sharuhen).",
    evidence: [
      { n: "Tell el-Dab'a (Avaris)", t: "Excavated by Manfred Bietak: a Canaanite-style city in Egypt, with Canaanite houses, burials and temples." },
      { n: "The tomb of Ahmose son of Ebana", t: "A soldier's own account of the taking of Avaris." },
      { n: "The Kamose stelae", t: "A Theban king's account of his war on Apepi." },
    ],
  },
  {
    id: "egypt-new",
    name: "Egypt: the New Kingdom",
    region: "nile",
    span: [-1550, -1069],
    dates: "c. 1550–1069 BCE (Dynasties 18 to 20).",
    short: "Egypt's empire years: Canaan under its rule, the Amarna letters, Ramesses II.",
    capitals: [
      { n: "Thebes", place: "a9674fc/thebes" },
      { n: "Memphis", place: "a8ec269/memphis" },
      { n: "Akhetaten (Amarna)", geo: [30.9, 27.65], note: "under Akhenaten only" },
      { n: "Pi-Ramesses (Rameses)", place: "a079b21/rameses", note: "under Ramesses II" },
    ],
    rulers: [
      { n: "Ahmose I", years: "c. 1550–1525 BCE" },
      { n: "Hatshepsut", years: "c. 1479–1458 BCE" },
      { n: "Thutmose III", years: "c. 1479–1425 BCE", note: "won at Megiddo, c. 1457 BCE; reached the Euphrates" },
      { n: "Akhenaten", years: "c. 1353–1336 BCE", note: "worship of the Aten" },
      { n: "Tutankhamun", years: "c. 1332–1323 BCE" },
      { n: "Ramesses II", years: "c. 1279–1213 BCE", note: "the battle of Kadesh, c. 1274 BCE" },
      { n: "Merneptah", years: "c. 1213–1203 BCE" },
      { n: "Ramesses III", years: "c. 1186–1155 BCE", note: "fought the Sea Peoples" },
    ],
    reach: {
      when: "at its widest, c. 1450–1250 BCE",
      powers: ["egypt"],
      shapes: [
        { label: "Nubia", pts: [[31.4, 22], [33, 22], [33.6, 20], [32.6, 18.5], [31.5, 18.4], [30.6, 19.8], [31, 21]] },
        {
          label: "Canaan under Egypt",
          pts: [[34.2, 31.3], [34.9, 32.7], [35.5, 33.9], [35.9, 34.8], [36.7, 35], [37, 34], [36.5, 32.5], [35.8, 31], [35, 29.6], [34.4, 30.2]],
        },
      ],
      note: "Egyptian control of Canaan and Syria rose and fell with each reign.",
    },
    role: [
      {
        t: "Most readers who date the Exodus place it here: c. 1446 BCE from the \"480 years\" of 1 Kings 6:1, or in the 13th century from the store city named Raamses. The texts name no pharaoh and Egyptian records don't mention the Exodus, so the date stays debated.",
        refs: ["exo 1:8-11", "exo 12:40-41", "1ki 6:1"],
      },
      { t: "In this age Canaan's city-states were Egypt's vassals, which is the world the books of Joshua and Judges step into." },
    ],
    contributions: [
      { t: "Great temples (Karnak, Luxor, Abu Simbel) and the royal tombs of the Valley of the Kings." },
      { t: "International diplomacy in cuneiform: the Amarna letters between Egypt, Babylon, Mitanni, the Hittites and the kings of Canaan." },
      { t: "The peace treaty with the Hittites after Kadesh (c. 1259 BCE), one of the earliest treaties to survive in both sides' copies." },
      { t: "Glass-making as an industry, and fine work in gold, faience and linen." },
    ],
    impact: "For three centuries Egypt ruled Canaan through local kings and garrisons. The Bible's memory of Egypt as the great house of bondage, and as a place of refuge, both belong to a land that dominated Israel's world.",
    fall: "The Late Bronze Age collapse (c. 1200–1150 BCE): the Sea Peoples, failing trade, drought and unrest. Egypt lost Canaan, and after Ramesses XI power split between Tanis in the north and the priests of Amun at Thebes.",
    evidence: [
      {
        n: "The Merneptah Stele",
        t: "c. 1208 BCE: \"Israel is laid waste, his seed is not\". The earliest certain mention of Israel outside the Bible, as a people in Canaan.",
      },
      { n: "The Amarna letters", t: "c. 1360–1335 BCE, including six or more from Abdi-Heba, king of Jerusalem, asking Pharaoh for help against the 'Apiru." },
      { n: "Medinet Habu", t: "Ramesses III's temple reliefs of the Sea Peoples, among them the Peleset (Philistines)." },
    ],
  },
  {
    id: "egypt-late",
    name: "Egypt: the later dynasties",
    also: "the Third Intermediate and Late Periods",
    region: "nile",
    span: [-1069, -332],
    dates: "c. 1069–332 BCE: divided rule, Libyan and Kushite kings, a Saite revival, then Persian rule (525 BCE) until Alexander.",
    brief: true,
    short: "The pharaohs of the Kings books: Shishak, Tirhakah, Necho, Hophra.",
    capitals: [
      { n: "Tanis (Zoan)", place: "ac31fee/zoan" },
      { n: "Sais", geo: [30.77, 30.97] },
      { n: "Memphis", place: "a8ec269/memphis" },
    ],
    rulers: [
      { n: "Shoshenq I (Shishak)", years: "c. 943–922 BCE", note: "widely identified with Shishak", refs: ["1ki 14:25-26"] },
      { n: "Taharqa (Tirhakah)", years: "690–664 BCE", note: "a Kushite pharaoh", refs: ["2ki 19:9"] },
      { n: "Necho II", years: "610–595 BCE", refs: ["2ki 23:29", "jer 46:2"] },
      { n: "Apries (Hophra)", years: "589–570 BCE", refs: ["jer 44:30"] },
    ],
    reach: { when: "the Nile valley and delta", powers: ["egypt"] },
    role: [
      { t: "Shishak raids Judah in Rehoboam's fifth year and carries off the temple treasures.", refs: ["1ki 14:25-26"] },
      { t: "Assyria's envoy mocks Judah for leaning on Egypt, \"this broken reed\", and the prophets warn against it too.", refs: ["isa 36:6", "2ki 18:21", "isa 30:1-3", "isa 31:1"] },
      { t: "Necho kills Josiah at Megiddo, then loses to Nebuchadnezzar at Carchemish (605 BCE).", refs: ["2ki 23:29", "jer 46:2"] },
      { t: "After Jerusalem falls, Judeans flee to Egypt, taking Jeremiah with them.", refs: ["jer 43:5-7"] },
    ],
    contributions: [{ t: "Demotic script; the Saite revival of old styles; a Nile to Red Sea canal begun by Necho and finished under Darius I." }],
    impact: "A lesser power that still tipped the balance in Canaan: the ally Judah kept reaching for against Assyria and Babylon.",
    fall: "Persia (Cambyses) conquered Egypt in 525 BCE; it broke free c. 404 and was retaken in 343. Alexander took it in 332 BCE.",
    evidence: [
      { n: "The Bubastite Portal at Karnak", t: "Shoshenq I's list of towns he claims to have taken in Canaan, many in Israel and the Negev." },
      { n: "The Elephantine papyri", t: "5th-century BCE letters of a Jewish garrison on the Nile under Persian rule." },
    ],
  },
  {
    id: "kush",
    name: "Kush",
    also: "\"Ethiopia\" in the KJV: the Nile kingdoms of Napata and Meroë in today's Sudan",
    region: "nile",
    span: [-1070, 350],
    after: "to c. 350 CE",
    dates: "An independent kingdom from c. 1070 BCE (older Kerma before it); ruled Egypt as the 25th Dynasty c. 744–656 BCE; Meroë lasted to c. 350 CE.",
    short: "Black pharaohs who ruled Egypt and faced Assyria; the queen of Acts 8.",
    capitals: [
      { n: "Napata", geo: [31.83, 18.54] },
      { n: "Meroë", place: "ab45bd3/ethiopia" },
    ],
    rulers: [
      { n: "Piye", years: "c. 744–714 BCE", note: "conquered Egypt c. 728 BCE" },
      { n: "Shebitku and Shabaka", years: "c. 714–690 BCE", note: "their order is debated" },
      { n: "Taharqa (Tirhakah)", years: "690–664 BCE", refs: ["2ki 19:9", "isa 37:9"] },
      { n: "Kandake (Candace)", note: "a title of the ruling queens of Meroë, not a personal name", refs: ["act 8:27"] },
    ],
    reach: {
      when: "Kush itself, with Egypt under its rule c. 744–656 BCE",
      powers: ["egypt"],
      shapes: [{ label: "Kush", pts: [[31.4, 22], [33, 22], [33.8, 20.5], [34.5, 18], [35, 15.5], [33.5, 14], [32, 15], [31.6, 17], [30.4, 19], [30.4, 20.8]] }],
    },
    role: [
      { t: "Tirhakah king of Ethiopia marches against Sennacherib while Assyria besieges Judah.", refs: ["2ki 19:9"] },
      { t: "Isaiah speaks to the land \"beyond the rivers of Ethiopia\".", refs: ["isa 18:1-7", "isa 20:3-5"] },
      { t: "Ebed-melech the Ethiopian rescues Jeremiah from the cistern.", refs: ["jer 38:7-13"] },
      { t: "Philip meets an official of Candace, queen of the Ethiopians, on the Gaza road.", refs: ["act 8:26-39"] },
    ],
    contributions: [
      { t: "More pyramids than Egypt: steep royal pyramids at Napata and Meroë." },
      { t: "The Meroitic script (readable, but the language is still only partly understood) and a large iron industry at Meroë." },
      { t: "Ruling queens (the Kandakes) who led armies and dealt with Rome." },
    ],
    impact: "Kush ruled the whole Nile valley for nearly a century and stood with Judah against Assyria. In the Bible it is the far edge of the known world.",
    fall: "Assyria drove the Kushite pharaohs out of Egypt (671–663 BCE). Meroë declined in the 4th century CE as trade shifted and Aksum (in today's Ethiopia) rose.",
    evidence: [
      { n: "The Victory Stela of Piye", t: "A long account of his conquest of Egypt (c. 728 BCE)." },
      { n: "Assyrian records", t: "Esarhaddon's stela at Zincirli shows Taharqa's son as a captive." },
      { n: "The pyramids of Meroë", t: "Over 200 pyramids at the sites of Kush." },
    ],
  },
  {
    id: "canaan",
    name: "The Canaanite city-states",
    region: "levant",
    span: [-2000, -1150],
    dates: "City-states through the Middle and Late Bronze Ages, c. 2000–1150 BCE; many lasted on into the Iron Age.",
    short: "Walled cities with their own kings, under Egypt's thumb: the land the patriarchs walked.",
    capitals: [
      { n: "Hazor", place: "a6f33c5/hazor-1", note: "the largest" },
      { n: "Megiddo", place: "a8554e3/megiddo" },
      { n: "Shechem", place: "adf74d4/shechem" },
      { n: "Jerusalem", place: "a15257a/jerusalem" },
      { n: "Lachish", place: "a3cc590/lachish" },
      { n: "Ugarit", geo: [35.78, 35.6], note: "a related kingdom on the Syrian coast" },
    ],
    rulers: [
      { n: "Melchizedek, king of Salem", note: "known only from the Bible", refs: ["gen 14:18"] },
      { n: "Abdi-Heba of Jerusalem", years: "c. 1350 BCE", note: "known from the Amarna letters" },
      { n: "Labayu of Shechem", years: "c. 1350 BCE", note: "Amarna letters" },
      { n: "Adoni-zedek of Jerusalem", refs: ["jos 10:1"] },
      { n: "Jabin of Hazor", refs: ["jos 11:1", "jdg 4:2"] },
    ],
    reach: {
      when: "the land of the city-states, c. 1400 BCE",
      shapes: [
        {
          label: "Canaan",
          pts: [[34.25, 31.2], [34.9, 32.7], [35.1, 33.1], [35.5, 33.9], [35.9, 34.6], [36.4, 34.5], [36, 33.3], [35.65, 32.6], [35.55, 31.75], [35.4, 31], [34.9, 30.9]],
        },
      ],
    },
    role: [
      { t: "\"The Canaanite was then in the land\" when Abraham arrives.", refs: ["gen 12:5-6"] },
      { t: "The promise names the peoples of the land: Kenites, Hittites, Perizzites, Amorites, Canaanites and others.", refs: ["gen 15:18-21", "deu 7:1"] },
      { t: "Hazor \"beforetime was the head of all those kingdoms\".", refs: ["jos 11:10"] },
      { t: "Judges shows Canaanite cities holding on alongside the tribes for generations.", refs: ["jdg 1:27-33"] },
    ],
    contributions: [
      {
        t: "The alphabet's first steps: the Proto-Sinaitic script (c. 1900–1700 BCE), letters made from pictures by Semitic speakers, probably Canaanites working in Egypt's turquoise mines and beyond.",
      },
      { t: "At Ugarit, a 30-letter alphabet in cuneiform and a rich literature about El, Baal and Asherah, which helps readers understand the gods the prophets opposed." },
      { t: "Walled cities with water systems, and trade in wine, oil, purple cloth and cedar." },
    ],
    impact: "Canaanite language, script and culture are Israel's own background: Hebrew is a Canaanite language, and much of the Bible's poetry shares its forms.",
    fall: "Centuries of Egyptian rule, then the Late Bronze Age collapse c. 1200 BCE. Hazor was burned in the 13th century BCE; who destroyed it (Israelites, rival cities or rebels) is debated. Israelites, Philistines and Phoenicians grew up in the gaps.",
    evidence: [
      { n: "The Amarna letters", t: "Letters from Canaanite kings to Pharaoh, c. 1360–1335 BCE." },
      { n: "Hazor", t: "Excavated by Yigael Yadin and Amnon Ben-Tor: a vast Bronze Age city, destroyed by fire." },
      { n: "Ugarit (Ras Shamra)", t: "Thousands of tablets found from 1929 on." },
      { n: "Serabit el-Khadim and Wadi el-Hol", t: "The earliest alphabetic inscriptions." },
    ],
  },
  {
    id: "old-babylon",
    name: "Old Babylon",
    also: "Hammurabi's Babylon",
    region: "mesopotamia",
    span: [-1894, -1595],
    dates: "c. 1894–1595 BCE, ended by a Hittite raid.",
    brief: true,
    short: "Hammurabi and his law code.",
    capitals: [{ n: "Babylon", place: "a217d18/babylon-1" }],
    rulers: [{ n: "Hammurabi", years: "c. 1792–1750 BCE" }],
    reach: {
      when: "under Hammurabi, c. 1750 BCE",
      shapes: [
        {
          label: "Babylon",
          pts: [[40.5, 34.8], [42.2, 36.4], [44, 36], [45.5, 34], [47.5, 31.5], [47.8, 30.2], [46.4, 30.2], [44.5, 31.5], [42.3, 33.6], [40.8, 34.2]],
        },
      ],
    },
    role: [
      {
        t: "On a traditional early dating, the patriarchs lived in this age. Scholars compare Hammurabi's laws with the covenant laws of Exodus: an eye for an eye, and the goring ox.",
        refs: ["exo 21:23-25", "exo 21:28-32"],
      },
    ],
    contributions: [
      { t: "The Code of Hammurabi: about 280 laws on a stone stele, framed as given by the god of justice." },
      { t: "Advanced mathematics (the Plimpton 322 tablet) and the Babylonian versions of the flood story (Atrahasis)." },
    ],
    impact: "Hammurabi made Babylon the centre of southern Mesopotamia, which it remained in name for 1,500 years.",
    fall: "The Hittite king Mursili I sacked Babylon c. 1595 BCE; the Kassites then ruled for over four centuries.",
    evidence: [
      { n: "The Hammurabi stele", t: "Found at Susa in 1901, where an Elamite king had carried it; now in the Louvre." },
      { n: "The Mari letters", t: "Thousands of letters from a city on the Euphrates, including reports of prophets speaking for the gods." },
    ],
  },
  {
    id: "hittites",
    name: "The Hittites",
    region: "anatolia",
    span: [-1650, -1180],
    dates: "c. 1650–1180 BCE in central Anatolia (an empire from c. 1400); smaller \"Neo-Hittite\" kingdoms in Syria (Carchemish, Hamath) lasted to c. 700 BCE.",
    short: "An Anatolian empire that rivalled Egypt; known for centuries mainly from the Bible.",
    capitals: [
      { n: "Hattusa", geo: [34.61, 40.02] },
      { n: "Carchemish", place: "af6c730/carchemish", note: "later Neo-Hittite centre" },
    ],
    rulers: [
      { n: "Hattusili I", years: "c. 1650 BCE" },
      { n: "Mursili I", years: "c. 1620–1590 BCE", note: "sacked Babylon" },
      { n: "Suppiluliuma I", years: "c. 1350–1322 BCE" },
      { n: "Muwatalli II", years: "c. 1295–1272 BCE", note: "fought Ramesses II at Kadesh" },
      { n: "Hattusili III", years: "c. 1267–1237 BCE", note: "the treaty with Egypt" },
    ],
    reach: {
      when: "the empire c. 1300 BCE",
      shapes: [
        {
          label: "Hatti",
          pts: [[29.5, 38.5], [31, 40.5], [33.5, 41.3], [36.5, 41], [38.8, 39.8], [39.5, 38.3], [38.8, 36.6], [38.6, 35.2], [36.6, 34.5], [35.9, 35.2], [36, 36.4], [34, 36.3], [31.5, 36.9], [29.8, 37]],
        },
      ],
    },
    role: [
      { t: "Abraham buys the cave of Machpelah from Ephron the Hittite, of the \"children of Heth\".", refs: ["gen 23:10-20"] },
      { t: "Uriah the Hittite serves in David's army.", refs: ["2sa 11:3"] },
      { t: "Solomon trades horses and chariots with \"the kings of the Hittites\".", refs: ["1ki 10:29", "2ki 7:6"] },
      {
        t: "Whether the Bible's Hittites are the Anatolian empire, the later Neo-Hittite states of Syria, or a separate local people of Canaan is debated.",
      },
    ],
    contributions: [
      {
        t: "Treaties between a great king and his vassals with a set pattern (history, terms, witnesses, blessings and curses). Scholars such as George Mendenhall and Kenneth Kitchen compared this pattern with covenant passages like Deuteronomy. Others see closer parallels in 7th-century Assyrian treaties.",
      },
      { t: "Early iron-working. Iron spread slowly across the region; the old idea of a Hittite monopoly on iron is now doubted." },
      { t: "Written laws, and the archives that preserve eight languages." },
    ],
    impact: "A balance-of-power rival to Egypt for two centuries, and the source of the treaty forms that shaped ancient diplomacy.",
    fall: "Hattusa was abandoned and burned c. 1180 BCE in the Late Bronze Age collapse: famine, raids, unrest and the movements of the Sea Peoples all played a part.",
    evidence: [
      { n: "The Hattusa archives (Boğazköy)", t: "About 30,000 tablets and fragments." },
      { n: "The Kadesh treaty", t: "The Hittite copy is in Istanbul; the Egyptian version is carved at Karnak." },
      { n: "Rediscovery", t: "Before excavations in the late 1800s and early 1900s, the Hittites were known almost only from the Bible." },
    ],
  },
  {
    id: "philistia",
    name: "Philistia",
    also: "the five cities of the Philistines",
    region: "levant",
    span: [-1175, -604],
    dates: "c. 1175–604 BCE, from their settlement on the coast to Nebuchadnezzar's campaign.",
    short: "Aegean newcomers on the coast: Samson, the ark, Goliath.",
    capitals: [
      { n: "Gaza", place: "aa8edd2/gaza" },
      { n: "Ashkelon", place: "ac87d4c/ashkelon" },
      { n: "Ashdod", place: "a30c937/ashdod" },
      { n: "Ekron", place: "a3fc47a/ekron" },
      { n: "Gath", place: "a18873f/gath-1" },
    ],
    rulers: [
      { n: "Achish of Gath", years: "c. 1000 BCE", refs: ["1sa 21:10", "1sa 27:2"] },
      { n: "Padi of Ekron", years: "c. 700 BCE", note: "named in Sennacherib's annals" },
      { n: "Ikausu (Achish) of Ekron", years: "7th century BCE", note: "named in the Ekron inscription" },
    ],
    reach: {
      when: "the five cities on the southern coast",
      shapes: [{ label: "Philistia", pts: [[34.2, 31.25], [34.6, 31.95], [34.95, 31.85], [34.9, 31.4], [34.5, 31.15]] }],
    },
    role: [
      { t: "The five lords of the Philistines: Gaza, Ashdod, Ashkelon, Gath and Ekron.", refs: ["jos 13:3", "1sa 6:17"] },
      { t: "Samson's story.", refs: ["jdg 13-16"] },
      { t: "The ark is captured and returned; David fights Goliath of Gath; Saul dies on Gilboa.", refs: ["1sa 4-6", "1sa 17", "1sa 31"] },
      { t: "\"There was no smith found throughout all the land of Israel\": the Philistines control metal-working.", refs: ["1sa 13:19-21"] },
      { t: "Amos and Jeremiah say the Philistines came from Caphtor, usually taken as Crete or the Aegean.", refs: ["amo 9:7", "jer 47:4"] },
    ],
    contributions: [
      { t: "Aegean-style painted pottery, hearths and building styles, and a diet that included pork, all markers archaeologists use to trace them." },
      { t: "At Ekron, one of the largest olive-oil industries known from the ancient world (over 100 presses, 7th century BCE)." },
    ],
    impact: "The Philistine threat is the backdrop to Israel's call for a king. Their name lived on: Greek writers called the whole coast \"Palaistine\", the root of \"Palestine\".",
    fall: "They became Assyrian vassals; Nebuchadnezzar destroyed Ashkelon in 604 BCE and deported its people, and the Philistines disappear from history as a people.",
    evidence: [
      { n: "Medinet Habu reliefs", t: "The Peleset among the Sea Peoples who fought Ramesses III." },
      { n: "The Ekron inscription", t: "Names Ikausu son of Padi, king of Ekron (Achish is the same name)." },
      { n: "Ashkelon DNA study (2019)", t: "Early Iron Age burials show new ancestry from southern Europe that faded over generations." },
    ],
  },
  {
    id: "phoenicia",
    name: "Phoenicia",
    also: "Tyre, Sidon and Byblos",
    region: "levant",
    span: [-1200, -332],
    dates: "c. 1200 BCE until Alexander took Tyre in 332 BCE; the cities went on under Greek and Roman rule.",
    short: "Sailors and traders of the coast: Hiram's cedar, Jezebel, the alphabet carried west.",
    capitals: [
      { n: "Tyre", place: "a160272/tyre" },
      { n: "Sidon", place: "a98e4d7/sidon" },
      { n: "Byblos (Gebal)", geo: [35.65, 34.12] },
    ],
    rulers: [
      { n: "Hiram I of Tyre", years: "c. 980–947 BCE", refs: ["1ki 5:1"] },
      { n: "Ethbaal (Ittobaal I)", years: "c. 887–856 BCE", note: "Jezebel's father", refs: ["1ki 16:31"] },
      { n: "Pygmalion", years: "c. 831–785 BCE", note: "in tradition, Carthage was founded in his reign" },
    ],
    reach: {
      when: "the coastal cities, c. 900 BCE (with colonies across the Mediterranean, not drawn)",
      shapes: [
        {
          label: "Phoenicia",
          pts: [[35, 32.85], [35.15, 33.1], [35.2, 33.4], [35.4, 33.6], [35.6, 34.1], [35.8, 34.5], [35.85, 34.9], [36.05, 34.85], [35.9, 34.4], [35.75, 34], [35.55, 33.5], [35.4, 33.1], [35.2, 32.85]],
        },
      ],
    },
    role: [
      { t: "Hiram sends cedar, cypress and craftsmen for David's house and Solomon's temple.", refs: ["2sa 5:11", "1ki 5:1-12"] },
      { t: "Hiram's sailors and Solomon's go to Ophir for gold.", refs: ["1ki 9:26-28"] },
      { t: "Ahab marries Jezebel, daughter of Ethbaal king of the Sidonians, and Baal worship comes to Samaria.", refs: ["1ki 16:31-33"] },
      { t: "Prophets lament the pride and wealth of Tyre.", refs: ["isa 23", "ezk 26-28"] },
      { t: "Jesus goes into the region of Tyre and Sidon.", refs: ["mrk 7:24-31"] },
    ],
    contributions: [
      { t: "The alphabet carried abroad: the 22-letter Phoenician script was adopted by the Greeks (who added vowels) and through them reached Latin and today's alphabets. Aramaic script, and from it the square Hebrew letters, came from it too." },
      { t: "Tyrian purple dye made from murex sea snails, said to be worth its weight in silver." },
      { t: "Long-distance sailing and colonies: Carthage, Cádiz and others." },
    ],
    impact: "Phoenician trade tied the eastern Mediterranean together, and the letters on this page descend from theirs.",
    fall: "Tribute to Assyria; a long Babylonian siege of Tyre (Josephus says thirteen years); service under Persia (they were its navy). Alexander took island Tyre in 332 BCE by building a causeway to it.",
    evidence: [
      { n: "The Ahiram sarcophagus", t: "From Byblos, c. 1000 BCE: one of the earliest long inscriptions in the Phoenician alphabet." },
      { n: "Assyrian tribute lists", t: "Tyre and Sidon pay tribute on the Black Obelisk and elsewhere." },
      { n: "Alexander's causeway", t: "Silt has gathered on it, and Tyre is now joined to the land." },
    ],
  },
  {
    id: "united",
    name: "United Israel",
    also: "the united monarchy",
    region: "israel",
    span: [-1050, -930],
    dates: "c. 1050–930 BCE: Saul, David and Solomon.",
    short: "Israel asks for a king: Saul, David and Solomon; Jerusalem and the temple.",
    capitals: [
      { n: "Gibeah", place: "ac24f5f/gibeah-1", note: "Saul's home" },
      { n: "Hebron", place: "a85151a/hebron", note: "David's first seven years" },
      { n: "Jerusalem", place: "a15257a/jerusalem" },
    ],
    rulers: [
      { n: "Saul", years: "c. 1050–1010 BCE", refs: ["1sa 10:1"] },
      { n: "David", years: "c. 1010–970 BCE", refs: ["2sa 5:4-5"] },
      { n: "Solomon", years: "c. 970–930 BCE", refs: ["1ki 11:42"] },
    ],
    reach: {
      when: "the heartland, c. 970 BCE",
      shapes: [
        {
          label: "Israel",
          pts: [[34.5, 31.2], [34.85, 32.8], [35.15, 33.1], [35.65, 33.3], [36, 33.1], [36.3, 32.5], [36.1, 31.8], [35.55, 31.6], [35.4, 30.9], [34.9, 30.85]],
        },
      ],
      note: "1 Kings 4:21 describes Solomon's rule over kingdoms from the Euphrates to Egypt. How large and how built-up the kingdom was is one of the most debated questions in biblical archaeology; the shape shows only the heartland.",
    },
    role: [
      { t: "The people ask Samuel for a king \"like all the nations\".", refs: ["1sa 8:4-22"] },
      { t: "David takes Jerusalem and makes it his capital.", refs: ["2sa 5:6-9"] },
      { t: "The promise of a lasting house for David.", refs: ["2sa 7:12-16"] },
      { t: "Solomon builds the temple and reigns over the kingdoms around.", refs: ["1ki 4:21", "1ki 6:1"] },
      { t: "The kingdom splits under Rehoboam.", refs: ["1ki 12:16-20"] },
    ],
    contributions: [
      { t: "A capital and a temple in Jerusalem, the centre of Israel's worship and hope for the rest of the Bible." },
      { t: "The royal line of David, and the hope of a king from it." },
      { t: "In tradition, the Psalms of David and the wisdom of Solomon." },
      { t: "Early Hebrew writing (the Gezer calendar, 10th century BCE, though some read it as Phoenician)." },
    ],
    impact: "Every later king of Judah ruled as David's heir, and the hope of a son of David runs through the prophets into the Gospels.",
    fall: "After Solomon, the northern tribes rejected Rehoboam's heavy burdens and made Jeroboam king, c. 930 BCE.",
    evidence: [
      { n: "The Tel Dan Stele", t: "9th century BCE: most scholars read \"house of David\", the earliest mention of David outside the Bible." },
      { n: "Khirbet Qeiyafa", t: "A fortified town of c. 1000 BCE above the Elah valley; who built it (Judah or others) is debated." },
      {
        n: "The gates of Hazor, Megiddo and Gezer",
        t: "Yigael Yadin linked them to Solomon (1 Kings 9:15); their dating is debated.",
        refs: ["1ki 9:15"],
      },
    ],
  },
  {
    id: "israel",
    name: "Israel (the north)",
    also: "the kingdom of Samaria, the house of Omri",
    region: "israel",
    span: [-930, -722],
    dates: "c. 930–722 BCE, until Assyria took Samaria.",
    short: "The larger, richer northern kingdom: Omri, Ahab and Jezebel, Elijah, Jeroboam II, then exile.",
    capitals: [
      { n: "Shechem", place: "adf74d4/shechem" },
      { n: "Tirzah", place: "a80d317/tirzah" },
      { n: "Samaria", place: "a041bb3/samaria-1", note: "from Omri" },
    ],
    rulers: [
      { n: "Jeroboam I", years: "c. 930–909 BCE", refs: ["1ki 12:20"] },
      { n: "Omri", years: "c. 885–874 BCE", refs: ["1ki 16:23-24"] },
      { n: "Ahab", years: "c. 874–853 BCE", refs: ["1ki 16:29-33"] },
      { n: "Jehu", years: "c. 841–814 BCE", refs: ["2ki 9:1-13"] },
      { n: "Jeroboam II", years: "c. 793–753 BCE", refs: ["2ki 14:23-25"] },
      { n: "Hoshea", years: "c. 732–722 BCE", refs: ["2ki 17:1-6"] },
    ],
    reach: {
      when: "c. 850 BCE",
      shapes: [
        {
          label: "Israel",
          pts: [[34.75, 32], [34.95, 32.85], [35.15, 33.1], [35.65, 33.3], [35.9, 33], [36.2, 32.6], [36, 32], [35.6, 31.75], [35.25, 31.9]],
        },
      ],
    },
    role: [
      { t: "Jeroboam sets up golden calves at Bethel and Dan.", refs: ["1ki 12:28-29"] },
      { t: "Elijah and Elisha in the days of Ahab and his sons.", refs: ["1ki 17:1", "1ki 18:17-40"] },
      { t: "Amos and Hosea speak to the north's wealth and worship.", refs: ["amo 6:1-6", "hos 1:1"] },
      { t: "Samaria falls and Israel is carried away to Assyria.", refs: ["2ki 17:5-6", "2ki 17:22-24"] },
    ],
    contributions: [
      { t: "Ivory-inlaid palaces (\"the ivory house which he made\").", refs: ["1ki 22:39", "amo 3:15"] },
      { t: "Royal record-keeping (the Samaria ostraca) and large fortified cities built in the Omride style." },
    ],
    impact: "Omri's house was well known abroad: for over a century Assyria called Israel \"the house of Omri\". Its fall became the great warning in the Kings books.",
    fall: "Revolt against Assyria. Shalmaneser V besieged Samaria for three years; it fell in 722 BCE, and Sargon II deported its people and brought in settlers from elsewhere.",
    evidence: [
      { n: "The Kurkh Monolith", t: "Shalmaneser III lists \"Ahab the Israelite\" with 2,000 chariots at the battle of Qarqar, 853 BCE." },
      { n: "The Black Obelisk", t: "c. 825 BCE: Jehu (\"son of Omri\") or his envoy bows before Shalmaneser III, the only known picture of a king of Israel or Judah." },
      { n: "The Mesha Stele", t: "Names Omri, who \"oppressed Moab many days\"." },
      { n: "Sargon II's inscriptions", t: "He claims to have carried off 27,290 people from Samaria." },
    ],
  },
  {
    id: "judah",
    name: "Judah (the south)",
    region: "israel",
    span: [-930, -586],
    dates: "c. 930–586 BCE, until Babylon destroyed Jerusalem.",
    short: "David's line in Jerusalem: Hezekiah, Josiah, and the fall to Babylon.",
    capitals: [{ n: "Jerusalem", place: "a15257a/jerusalem" }],
    rulers: [
      { n: "Rehoboam", years: "c. 930–913 BCE", refs: ["1ki 14:21"] },
      { n: "Jehoshaphat", years: "c. 870–848 BCE", refs: ["1ki 22:41-43"] },
      { n: "Uzziah (Azariah)", years: "c. 792–740 BCE", refs: ["2ch 26:1-5"] },
      { n: "Ahaz", years: "c. 735–715 BCE", refs: ["2ki 16:7-9"] },
      { n: "Hezekiah", years: "c. 715–686 BCE", refs: ["2ki 18:1-7"] },
      { n: "Manasseh", years: "c. 697–642 BCE", refs: ["2ki 21:1"] },
      { n: "Josiah", years: "c. 640–609 BCE", refs: ["2ki 22:1-2"] },
      { n: "Jehoiakim", years: "609–598 BCE", refs: ["2ki 23:36"] },
      { n: "Jehoiachin", years: "598–597 BCE", refs: ["2ki 24:8-12"] },
      { n: "Zedekiah", years: "597–586 BCE", refs: ["2ki 24:17-18"] },
    ],
    reach: {
      when: "c. 700 BCE",
      shapes: [{ label: "Judah", pts: [[34.8, 31.9], [35.25, 31.9], [35.5, 31.8], [35.42, 31.2], [35.35, 30.85], [34.85, 30.9], [34.7, 31.3]] }],
    },
    role: [
      { t: "Hezekiah's reform, and Sennacherib's invasion: Jerusalem is spared.", refs: ["2ki 18:13-16", "2ki 19:32-36"] },
      { t: "Josiah's reform after the book of the law is found in the temple.", refs: ["2ki 22:8-13", "2ki 23:1-25"] },
      { t: "Jerusalem falls, the temple burns, and the people go into exile.", refs: ["2ki 25:1-21"] },
      { t: "Isaiah, Micah, Jeremiah, Zephaniah and Habakkuk speak in Judah's last two centuries.", refs: ["isa 1:1", "jer 1:1-3"] },
    ],
    contributions: [
      { t: "Hezekiah's Tunnel: 533 metres through rock to bring the Gihon spring inside the walls.", refs: ["2ki 20:20", "2ch 32:30"] },
      { t: "A royal administration with stamped jars (the \"lmlk\" handles, \"belonging to the king\") and hundreds of clay seal impressions." },
      { t: "The collecting and copying of Israel's scriptures; many scholars date major stages of that work to Hezekiah's and Josiah's reigns." },
    ],
    impact: "Judah outlived Israel by 136 years. Its people, the Judeans (\"Jews\"), carried the scriptures and the hope of David's line through exile.",
    fall: "Rebellion against Babylon, against Jeremiah's advice. Nebuchadnezzar took Jerusalem in 597 BCE and destroyed it in 587 or 586 BCE (scholars differ by a year).",
    evidence: [
      { n: "The Siloam Inscription", t: "Carved inside Hezekiah's Tunnel, describing the two teams of diggers meeting." },
      { n: "Sennacherib's Prism and the Lachish reliefs", t: "Assyria's own account of the 701 BCE campaign (see Assyria)." },
      { n: "The Lachish letters", t: "Ostraca from c. 588 BCE, written as Babylon closed in." },
      { n: "The Ketef Hinnom amulets", t: "Two tiny silver scrolls (c. 600 BCE) with the priestly blessing: the oldest known text of Bible verses.", refs: ["num 6:24-26"] },
      { n: "Hezekiah's seal impression", t: "Excavated in Jerusalem in 2009 and announced in 2015: \"Belonging to Hezekiah, son of Ahaz, king of Judah\"." },
    ],
  },
  {
    id: "aram",
    name: "Aram-Damascus",
    also: "\"Syria\" in the KJV",
    region: "levant",
    span: [-950, -732],
    dates: "From c. 950 BCE (Rezon) to 732 BCE, when Assyria took Damascus.",
    short: "Israel's rival to the north-east: Ben-hadad, Hazael, Naaman, Rezin.",
    capitals: [{ n: "Damascus", place: "a69c1d4/damascus" }],
    rulers: [
      { n: "Rezon", years: "c. 950 BCE", refs: ["1ki 11:23-25"] },
      { n: "Ben-hadad I", refs: ["1ki 15:18-20"] },
      { n: "Hadadezer (Adad-idri)", years: "c. 853 BCE", note: "fought Assyria at Qarqar beside Ahab" },
      { n: "Hazael", years: "c. 842–800 BCE", refs: ["2ki 8:7-15", "2ki 10:32"] },
      { n: "Rezin", years: "d. 732 BCE", refs: ["2ki 16:5-9"] },
    ],
    reach: {
      when: "under Hazael, c. 830 BCE (he also raided deep into Israel and Philistia)",
      shapes: [{ label: "Aram", pts: [[35.8, 32.6], [35.7, 33.3], [36, 33.9], [36.5, 34.3], [37.2, 34], [37.2, 33.2], [36.6, 32.5], [36, 32.3]] }],
    },
    role: [
      { t: "Wars with Israel for over a century.", refs: ["1ki 20:1", "2ki 6:24"] },
      { t: "Naaman, captain of the host of the king of Syria, is healed in the Jordan.", refs: ["2ki 5:1-14"] },
      { t: "Rezin and Pekah attack Judah; Isaiah tells Ahaz not to fear them.", refs: ["isa 7:1-9"] },
      { t: "Ahaz calls on Assyria, which takes Damascus and kills Rezin.", refs: ["2ki 16:7-9"] },
    ],
    contributions: [
      {
        t: "The Aramaic language and script, which became the common language of the Assyrian and Persian empires. Parts of Daniel and Ezra are in Aramaic, and it was Jesus's everyday language.",
        refs: ["2ki 18:26", "ezr 4:7", "dan 2:4"],
      },
    ],
    impact: "Aram's kingdom fell, but its language won: Aramaic was spoken across the Near East for a thousand years.",
    fall: "Tiglath-pileser III took Damascus in 732 BCE, killed Rezin and deported its people.",
    evidence: [
      { n: "The Tel Dan Stele", t: "An Aramaic victory inscription, usually credited to Hazael, mentioning a king of Israel and the \"house of David\"." },
      { n: "The Kurkh Monolith", t: "Adad-idri of Damascus heads the coalition at Qarqar." },
      { n: "Hazael's ivories and horse trappings", t: "Inscribed booty \"for our lord Hazael\", found in Assyria and Greece." },
    ],
  },
  {
    id: "transjordan",
    name: "Moab, Ammon and Edom",
    also: "the kingdoms east and south of the Dead Sea",
    region: "levant",
    span: [-1200, -582],
    dates: "Tribal kingdoms from the Iron Age (c. 1200 BCE; Edom's monarchy may be later) to the Babylonian period (c. 582 BCE).",
    short: "Israel's kin across the Jordan: Ruth, Mesha, Edom's pride.",
    capitals: [
      { n: "Dibon and Kir-hareseth (Moab)", place: "a0d784a/dibon-1" },
      { n: "Rabbah (Ammon), today's Amman", place: "ae067b5/rabbah-1" },
      { n: "Bozrah (Edom)", place: "a871210/bozrah-1" },
    ],
    rulers: [
      { n: "Eglon of Moab", refs: ["jdg 3:12-14"] },
      { n: "Nahash of Ammon", refs: ["1sa 11:1"] },
      { n: "Mesha of Moab", years: "c. 840 BCE", refs: ["2ki 3:4-5"] },
      { n: "Baalis of Ammon", years: "c. 586 BCE", refs: ["jer 40:14"] },
    ],
    reach: {
      when: "c. 850 BCE",
      shapes: [
        { label: "Ammon", pts: [[35.75, 31.75], [35.75, 32.25], [36.05, 32.3], [36.3, 32.05], [36.2, 31.7]] },
        { label: "Moab", pts: [[35.55, 31.05], [35.6, 31.7], [35.95, 31.75], [36.15, 31.35], [36.05, 31.05]] },
        { label: "Edom", pts: [[35.3, 30.95], [35.7, 31.0], [35.9, 30.4], [35.6, 29.6], [35.05, 29.5], [35.1, 30.3]] },
      ],
    },
    role: [
      { t: "Genesis traces Moab and Ammon to Lot, and Edom to Esau.", refs: ["gen 19:36-38", "gen 36:1", "gen 36:31"] },
      { t: "Edom refuses Israel passage on the king's highway.", refs: ["num 20:14-21"] },
      { t: "Ruth the Moabitess, great-grandmother of David.", refs: ["rut 1:4", "rut 4:13-17"] },
      { t: "David subdues all three.", refs: ["2sa 8:2", "2sa 8:14", "2sa 12:26-31"] },
      { t: "Mesha rebels after Ahab's death.", refs: ["2ki 3:4-27"] },
      { t: "Edom cheers the fall of Jerusalem, and the prophets answer.", refs: ["psa 137:7", "oba 1:10-14"] },
    ],
    contributions: [
      { t: "Copper mining and smelting on a large scale in the Faynan and Timna region (10th century BCE and earlier); who ran it, Edomites or others, is debated." },
      { t: "Control of the King's Highway, the inland trade road from the Gulf of Aqaba to Damascus.", refs: ["num 20:17"] },
    ],
    impact: "Close neighbours and close rivals: they appear in the Bible's story from Genesis to the exile, and Edom's later descendants, the Idumeans, produced Herod.",
    fall: "Assyrian vassals, then Babylonian (Josephus says Nebuchadnezzar subdued Ammon and Moab in 582 BCE). Edomites moved west into southern Judah (Idumea) as Arab tribes and the Nabataeans took their land.",
    evidence: [
      { n: "The Mesha Stele (Moabite Stone)", t: "c. 840 BCE: Mesha's own account of throwing off Israel; names Omri and the God of Israel. Some scholars also read \"house of David\" in a damaged line." },
      { n: "The Deir Alla inscription", t: "c. 800 BCE, from the Jordan valley: a vision of \"Balaam son of Beor\", the seer of Numbers 22.", refs: ["num 22:5"] },
      { n: "The Amman Citadel inscription", t: "One of the few Ammonite texts." },
    ],
  },
  {
    id: "assyria",
    name: "Assyria",
    also: "the Neo-Assyrian empire",
    region: "mesopotamia",
    span: [-911, -609],
    dates: "911–609 BCE (Assyria itself is much older): Nineveh fell in 612 BCE, the last Assyrian king at Harran in 609.",
    short: "The largest empire the Near East had yet seen: it took Samaria and besieged Jerusalem.",
    capitals: [
      { n: "Ashur", geo: [43.26, 35.46] },
      { n: "Calah (Nimrud)", place: "ae1f807/calah" },
      { n: "Dur-Sharrukin (Khorsabad)", geo: [43.23, 36.51] },
      { n: "Nineveh", place: "a70fd5d/nineveh" },
    ],
    rulers: [
      { n: "Ashurnasirpal II", years: "883–859 BCE" },
      { n: "Shalmaneser III", years: "859–824 BCE" },
      { n: "Tiglath-pileser III (Pul)", years: "745–727 BCE", refs: ["2ki 15:19", "2ki 15:29"] },
      { n: "Shalmaneser V", years: "727–722 BCE", refs: ["2ki 17:3"] },
      { n: "Sargon II", years: "722–705 BCE", refs: ["isa 20:1"] },
      { n: "Sennacherib", years: "705–681 BCE", refs: ["2ki 18:13"] },
      { n: "Esarhaddon", years: "681–669 BCE", refs: ["2ki 19:37"] },
      { n: "Ashurbanipal", years: "669–c. 631 BCE", note: "often identified with \"Asnappar\"", refs: ["ezr 4:10"] },
    ],
    reach: { when: "at its height, c. 670 BCE", powers: ["assyria"] },
    role: [
      { t: "Israel pays tribute to Pul; Tiglath-pileser takes Galilee and deports its people.", refs: ["2ki 15:19-20", "2ki 15:29"] },
      { t: "Samaria falls and Israel is carried away to Halah, Habor and the cities of the Medes.", refs: ["2ki 17:6"] },
      { t: "Sennacherib takes Judah's fortified cities and besieges Jerusalem; the city is spared.", refs: ["2ki 18:13-19:37"] },
      { t: "Isaiah calls Assyria \"the rod of mine anger\", a tool that will itself be judged.", refs: ["isa 10:5-19"] },
      { t: "Jonah preaches in Nineveh; Nahum foretells its fall.", refs: ["jon 3:1-10", "nam 3:1-7"] },
    ],
    contributions: [
      { t: "Among the first empires run through provinces with governors, tribute quotas and a standing army." },
      { t: "Mass deportation as a policy, moving whole peoples to break resistance." },
      { t: "Royal roads with relay stations for messengers, later built on by Persia." },
      { t: "The Library of Ashurbanipal at Nineveh: thousands of tablets, including the Gilgamesh epic with its flood story." },
      { t: "Siege engines and ramps; one of the earliest aqueducts (Jerwan, under Sennacherib)." },
      { t: "Lists of yearly officials (eponyms) tied to a solar eclipse in 763 BCE: the anchor for dating the kings of Israel and Judah." },
    ],
    impact: "Assyria ended the northern kingdom, reshaped the peoples of the region by deportation, and spread Aramaic as a common tongue. Its eponym lists are why so many Bible dates after 900 BCE can be fixed to within a year or two.",
    fall: "Civil war after Ashurbanipal and an empire stretched too thin. The Babylonians (Nabopolassar) and the Medes (Cyaxares) took Nineveh in 612 BCE. Egypt marched to help Assyria's last king at Harran, and Josiah died trying to stop it (2 Kgs 23:29; the KJV says \"against\", but the Babylonian Chronicle shows Egypt went to support Assyria).",
    evidence: [
      { n: "The Black Obelisk of Shalmaneser III", t: "c. 825 BCE: Jehu of Israel bringing tribute." },
      { n: "Sennacherib's Prism", t: "Sennacherib says he shut Hezekiah in Jerusalem \"like a bird in a cage\" and took 46 walled towns; it doesn't claim to have taken Jerusalem.", refs: ["2ki 18:13"] },
      { n: "The Lachish reliefs", t: "From Sennacherib's palace at Nineveh (British Museum): the siege of Lachish in 701 BCE.", refs: ["2ki 18:14"] },
      { n: "The eponym lists", t: "Including the eclipse of June 763 BCE." },
    ],
  },
  {
    id: "urartu",
    name: "Urartu",
    also: "the biblical Ararat",
    region: "anatolia",
    span: [-860, -590],
    dates: "c. 860–590 BCE, in the mountains around Lake Van.",
    brief: true,
    short: "The mountain kingdom whose name the Bible gives as Ararat.",
    capitals: [{ n: "Tushpa (Van)", geo: [43.34, 38.5] }],
    rulers: [
      { n: "Menua", years: "c. 810–786 BCE", note: "his canal still carries water" },
      { n: "Argishti I", years: "c. 786–764 BCE", note: "founded Erebuni (today's Yerevan) in 782 BCE" },
    ],
    reach: {
      when: "c. 750 BCE",
      shapes: [{ label: "Urartu", pts: [[40.5, 39.8], [42.5, 41], [44.8, 41.2], [46.5, 39.8], [46.8, 37.5], [45.2, 36.8], [43, 37.6], [41, 38.4]] }],
    },
    role: [
      { t: "The ark comes to rest \"upon the mountains of Ararat\", that is, in the land of Urartu (the region, not a single named peak).", refs: ["gen 8:4"] },
      { t: "Sennacherib's sons flee \"into the land of Armenia\" (Hebrew: Ararat).", refs: ["2ki 19:37"] },
      { t: "Jeremiah summons the kingdoms of Ararat against Babylon.", refs: ["jer 51:27"] },
    ],
    contributions: [{ t: "Mountain fortresses, irrigation canals and fine bronze work; Assyria's long rival in the north." }],
    impact: "Urartu held Assyria back in the north for two centuries.",
    fall: "Weakened by Assyria, Cimmerians and Scythians, it disappears c. 600–590 BCE, probably at the hands of the Medes; the details are unclear.",
    evidence: [{ n: "Urartian inscriptions", t: "In cuneiform, including the founding text of Erebuni." }],
  },
  {
    id: "babylon",
    name: "Babylon",
    also: "the Neo-Babylonian (Chaldean) empire",
    region: "mesopotamia",
    span: [-626, -539],
    dates: "626–539 BCE.",
    short: "Nebuchadnezzar's empire: Jerusalem destroyed, Judah in exile, Daniel at court.",
    capitals: [{ n: "Babylon", place: "a217d18/babylon-1" }],
    rulers: [
      { n: "Nabopolassar", years: "626–605 BCE" },
      { n: "Nebuchadnezzar II", years: "605–562 BCE", refs: ["2ki 24:1", "dan 1:1"] },
      { n: "Amel-Marduk (Evil-merodach)", years: "562–560 BCE", refs: ["2ki 25:27"] },
      { n: "Neriglissar", years: "560–556 BCE", note: "often identified with Nergal-sharezer", refs: ["jer 39:3"] },
      { n: "Nabonidus", years: "556–539 BCE" },
      { n: "Belshazzar", note: "Nabonidus's son, ruling in Babylon while his father stayed in Arabia", refs: ["dan 5:1"] },
    ],
    reach: { when: "c. 580 BCE", powers: ["babylon"] },
    role: [
      { t: "Habakkuk: God is raising up the Chaldeans.", refs: ["hab 1:6"] },
      { t: "Jehoiachin and the first exiles taken in 597 BCE.", refs: ["2ki 24:10-16"] },
      { t: "Jerusalem and the temple destroyed.", refs: ["2ki 25:8-11"] },
      { t: "Jeremiah's seventy years.", refs: ["jer 25:11-12", "jer 29:10"] },
      { t: "Daniel and his friends at Nebuchadnezzar's court; the writing on the wall.", refs: ["dan 1:1-7", "dan 5:25-31"] },
      { t: "\"By the rivers of Babylon, there we sat down.\"", refs: ["psa 137:1"] },
    ],
    contributions: [
      { t: "The rebuilt city of Babylon: the Ishtar Gate, the Processional Way and the great ziggurat Etemenanki, often linked with the tower of Babel tradition." },
      { t: "Systematic astronomy: nightly \"astronomical diaries\" kept for centuries, the basis of later Greek astronomy." },
      { t: "The Hanging Gardens, famous in Greek writers; no trace has been found at Babylon, and some scholars think they were at Nineveh." },
    ],
    impact: "The exile reshaped Israel's faith: synagogue-style gatherings, a focus on the written law, and much of the Hebrew Bible's final shaping are often traced to these years.",
    fall: "Nabonidus alienated Babylon's priests by favouring the moon god and staying away for ten years. Cyrus of Persia won at Opis and took Babylon in October 539 BCE, by Persian and Babylonian accounts without a battle in the city.",
    evidence: [
      { n: "The Babylonian Chronicles", t: "Year-by-year records; one dates the capture of Jerusalem to 2 Adar (16 March) 597 BCE." },
      { n: "The Jehoiachin ration tablets", t: "Oil rations for \"Ya'u-kinu, king of Judah\" and his sons in Babylon.", refs: ["2ki 25:29-30"] },
      { n: "The Nabonidus Cylinder", t: "Names Belshazzar as Nabonidus's son. Before cuneiform texts like this were read, Belshazzar was known only from Daniel." },
      { n: "The Ishtar Gate", t: "Rebuilt in the Pergamon Museum, Berlin." },
    ],
  },
  {
    id: "elam",
    name: "Elam",
    region: "iran",
    span: [-2700, -646],
    dates: "c. 2700 BCE (with long gaps) until Ashurbanipal sacked Susa c. 646 BCE.",
    brief: true,
    short: "An old kingdom of south-west Iran: Chedorlaomer, Shushan, and Elamites at Pentecost.",
    capitals: [
      { n: "Susa (Shushan)", place: "a033b84/susa" },
      { n: "Anshan", geo: [52.4, 29.98] },
    ],
    rulers: [
      { n: "Chedorlaomer", note: "known only from Genesis", refs: ["gen 14:1-9"] },
      { n: "Shutruk-Nakhunte", years: "c. 1185–1155 BCE", note: "carried Hammurabi's stele to Susa" },
    ],
    reach: {
      when: "c. 1200 BCE",
      shapes: [
        { label: "Elam", pts: [[47.3, 33.5], [48.5, 34.2], [50, 33], [52.8, 31.2], [54, 29.5], [53, 28.6], [51, 29.3], [49.5, 30], [48.2, 30.4], [47.4, 31.4]] },
      ],
    },
    role: [
      { t: "Chedorlaomer king of Elam leads the eastern kings against the cities of the plain.", refs: ["gen 14:1-9"] },
      { t: "Daniel's vision at Shushan, \"in the province of Elam\", by the river Ulai.", refs: ["dan 8:2"] },
      { t: "Jeremiah's oracle on Elam; Elamites are in the crowd at Pentecost.", refs: ["jer 49:34-39", "act 2:9"] },
    ],
    contributions: [{ t: "Linear Elamite writing (largely deciphered only in the 2020s, still debated) and the ziggurat of Chogha Zanbil." }],
    impact: "Elam's land became the heart of Persia, and Susa a Persian royal city, the setting of Esther and Nehemiah.",
    fall: "Ashurbanipal sacked Susa c. 646 BCE; the Persians later absorbed the region.",
    evidence: [{ n: "Chogha Zanbil", t: "One of the best-preserved ziggurats (13th century BCE)." }],
  },
  {
    id: "medes",
    name: "The Medes",
    region: "iran",
    span: [-700, -550],
    dates: "A kingdom from c. 700 BCE; Cyrus overthrew Astyages c. 550 BCE.",
    short: "Babylon's partner against Nineveh, then Persia's partner: \"the laws of the Medes and Persians\".",
    capitals: [{ n: "Ecbatana (Achmetha)", place: "a212ef7/ecbatana" }],
    rulers: [
      { n: "Cyaxares", years: "c. 625–585 BCE", note: "with Babylon, took Nineveh" },
      { n: "Astyages", years: "c. 585–550 BCE", note: "Cyrus's grandfather, Herodotus says" },
      { n: "\"Darius the Median\"", note: "known only from Daniel", refs: ["dan 5:31", "dan 9:1"] },
    ],
    reach: {
      when: "c. 585 BCE, as Herodotus pictures it",
      shapes: [
        {
          label: "Media",
          pts: [[40.5, 39.8], [44, 40.8], [49.5, 38.5], [53.5, 37], [56, 35.5], [54, 32.8], [50.5, 32.8], [48, 33.2], [46, 34.8], [44.5, 36.5], [42.5, 37.4], [38.5, 39.2], [34.5, 40.5], [35, 41.6], [37, 41.2]],
        },
      ],
      note: "How organised the Median \"empire\" really was is debated; some historians think it was a looser league of chiefs.",
    },
    role: [
      { t: "Israel's exiles are settled \"in the cities of the Medes\".", refs: ["2ki 17:6"] },
      { t: "God stirs up the Medes against Babylon.", refs: ["isa 13:17", "jer 51:11"] },
      { t: "\"Peres; thy kingdom is divided, and given to the Medes and Persians.\"", refs: ["dan 5:28"] },
      { t: "\"Darius the Median\" takes the kingdom. Historians haven't found him in other sources; suggestions include Cyrus's general Gubaru, Cyrus himself, or a figure of the storyteller's.", refs: ["dan 5:31", "dan 6:28"] },
      { t: "The law \"of the Medes and Persians, which altereth not\".", refs: ["dan 6:8", "est 1:19"] },
    ],
    contributions: [{ t: "Partners in ending Assyria; Median officials, dress and court customs carried over into the Persian empire. Herodotus says the Magi were a Median tribe." }],
    impact: "The Medes and Persians appear side by side so often that the Bible and Greek writers treat them as one people under two names.",
    fall: "Astyages's army went over to Cyrus c. 550 BCE, and Ecbatana became a Persian capital.",
    evidence: [
      { n: "The Nabonidus Chronicle", t: "Astyages's troops seized him and handed him to Cyrus, who took Ecbatana." },
      { n: "Assyrian records", t: "Many Median chiefs paying tribute in the 8th and 7th centuries BCE." },
    ],
  },
  {
    id: "lydia",
    name: "Lydia",
    region: "anatolia",
    span: [-680, -546],
    dates: "c. 680 BCE until Cyrus took Sardis in 546 BCE.",
    brief: true,
    short: "The kingdom of Croesus, where coins were first struck.",
    capitals: [{ n: "Sardis", place: "aab4a5f/sardis" }],
    rulers: [
      { n: "Gyges", years: "c. 680–644 BCE" },
      { n: "Croesus", years: "c. 560–546 BCE", note: "rich as Croesus" },
    ],
    reach: {
      when: "under Croesus, c. 550 BCE",
      shapes: [{ label: "Lydia", pts: [[26.2, 38], [26.5, 40], [27.5, 40.8], [30, 41.2], [33, 41.8], [34.6, 41.6], [34.8, 39.5], [33.8, 38], [31.5, 37], [29, 36.6], [27.4, 36.9]] }],
    },
    role: [
      { t: "Many scholars link Lud in the table of nations with Lydia (debated).", refs: ["gen 10:22"] },
      { t: "Sardis, its old capital, receives one of the letters of Revelation.", refs: ["rev 3:1-6"] },
    ],
    contributions: [{ t: "Coinage: the first stamped coins, of electrum (gold and silver), c. 630–600 BCE; Croesus struck coins of pure gold and pure silver. Persia's daric followed." }],
    impact: "Money as we know it spread from Lydia through the Greek and Persian worlds.",
    fall: "Croesus attacked Persia and lost; Cyrus took Sardis in 546 BCE.",
    evidence: [{ n: "Lydian electrum coins", t: "Found in the foundations of the temple of Artemis at Ephesus." }],
  },
  {
    id: "persia",
    name: "Persia",
    also: "the Achaemenid empire",
    region: "iran",
    span: [-550, -330],
    dates: "c. 550–330 BCE, from Cyrus to the death of Darius III.",
    short: "The largest empire yet: Cyrus's decree, the return, the second temple, Esther and Nehemiah.",
    capitals: [
      { n: "Pasargadae", geo: [53.17, 30.19] },
      { n: "Susa (Shushan)", place: "a033b84/susa" },
      { n: "Persepolis", geo: [52.89, 29.94] },
      { n: "Ecbatana (Achmetha)", place: "a212ef7/ecbatana" },
      { n: "Babylon", place: "a217d18/babylon-1" },
    ],
    rulers: [
      { n: "Cyrus II, the Great", years: "559–530 BCE", refs: ["isa 45:1", "ezr 1:1"] },
      { n: "Cambyses II", years: "530–522 BCE", note: "conquered Egypt" },
      { n: "Darius I", years: "522–486 BCE", refs: ["ezr 6:1", "hag 1:1"] },
      { n: "Xerxes I", years: "486–465 BCE", note: "widely identified with Ahasuerus of Esther", refs: ["est 1:1"] },
      { n: "Artaxerxes I", years: "465–424 BCE", refs: ["ezr 7:1", "neh 2:1"] },
      { n: "Darius III", years: "336–330 BCE", note: "defeated by Alexander" },
    ],
    reach: { when: "at its widest, c. 500 BCE", powers: ["persia"] },
    role: [
      { t: "Isaiah names Cyrus as the LORD's \"anointed\" and shepherd.", refs: ["isa 44:28", "isa 45:1"] },
      { t: "Cyrus's decree: build the house of the LORD in Jerusalem.", refs: ["ezr 1:1-4", "2ch 36:22-23"] },
      { t: "The temple is finished in Darius's sixth year (515 BCE).", refs: ["ezr 6:14-15"] },
      { t: "Esther at the court of Ahasuerus in Shushan.", refs: ["est 1:1-2", "est 4:14"] },
      { t: "Ezra and Nehemiah go up under Artaxerxes.", refs: ["ezr 7:6-8", "neh 2:1-8"] },
      { t: "Daniel in the lions' den under Darius.", refs: ["dan 6:25-28"] },
    ],
    contributions: [
      { t: "The Royal Road from Sardis to Susa (about 2,700 km), with stations and relays of mounted couriers. Herodotus's praise of them is the source of the post-office motto \"neither snow nor rain\"." },
      { t: "Satrapies: provinces under governors, with local peoples keeping their own laws and temples." },
      { t: "The gold daric coin (named in Ezra and Chronicles as \"drams\").", refs: ["ezr 2:69", "1ch 29:7"] },
      { t: "Imperial Aramaic as the language of government from Egypt to India; letters in it are quoted in Ezra.", refs: ["ezr 4:7-11"] },
      { t: "Qanats (underground water channels) and the canal from the Nile to the Red Sea." },
    ],
    impact: "Persian policy let Judeans return and rebuild, and Judah (Yehud) lived as a small temple province for two centuries. Many scholars date the final shaping of much of the Hebrew Bible to this period.",
    fall: "Alexander the Great: the Granicus (334), Issus (333) and Gaugamela (331 BCE). Darius III was killed by his own men in 330 BCE, and Persepolis burned.",
    evidence: [
      {
        n: "The Cyrus Cylinder",
        t: "539 BCE: Cyrus says he returned peoples and their gods to their homes. It speaks of Mesopotamian cities and doesn't name Judah, but fits the policy Ezra describes.",
        refs: ["ezr 1:1-4"],
      },
      { n: "The Behistun Inscription", t: "Darius I's account in three languages: the key to reading cuneiform." },
      { n: "The Elephantine papyri", t: "Letters from a Jewish garrison in Egypt (c. 407 BCE) naming Sanballat governor of Samaria and Johanan the high priest.", refs: ["neh 2:10", "neh 12:22"] },
      { n: "The Al-Yahudu tablets", t: "From \"the town of Judah\" in Babylonia (572–477 BCE): the daily life of Judean exiles and their children." },
    ],
  },
  {
    id: "greece",
    name: "Greece",
    also: "the Greek city-states (Javan in the Hebrew Bible)",
    region: "west",
    span: [-800, -338],
    dates: "The city-states from c. 800 BCE until Philip II of Macedon won at Chaeronea in 338 BCE.",
    short: "Athens and Sparta: the alphabet with vowels, philosophy, and wars with Persia.",
    capitals: [
      { n: "Athens", geo: [23.73, 37.98] },
      { n: "Sparta", geo: [22.43, 37.08] },
    ],
    rulers: [
      { n: "Cleisthenes", years: "508 BCE", note: "democratic reforms at Athens" },
      { n: "Pericles", years: "c. 461–429 BCE", note: "Athens at its height" },
    ],
    reach: {
      when: "the Greek Aegean, c. 450 BCE (with colonies around the Mediterranean and Black Sea, not drawn)",
      shapes: [
        { label: "Greece", pts: [[19.5, 40], [20.8, 39], [21.4, 37.8], [22, 36.5], [23.2, 36.4], [24.5, 37.5], [26.8, 37], [27.4, 38.5], [26.5, 39.8], [26, 40.9], [24, 40.9], [22.6, 40.6], [21.3, 40.8], [20, 40.8]] },
      ],
    },
    role: [
      { t: "Javan, the Hebrew name for the Greeks (Ionians), in the table of nations.", refs: ["gen 10:2-4"] },
      { t: "The prophets know the Greeks as traders, even in slaves from Judah.", refs: ["ezk 27:13", "jol 3:6"] },
      { t: "Zechariah sets the sons of Zion against the sons of Greece.", refs: ["zec 9:13"] },
      { t: "The fourth Persian king \"shall stir up all against the realm of Grecia\", often read as Xerxes.", refs: ["dan 11:2"] },
    ],
    contributions: [
      { t: "The alphabet with vowels, adapted from the Phoenician letters c. 800 BCE." },
      { t: "Democracy at Athens, history-writing (Herodotus, Thucydides), drama, philosophy (Socrates, Plato, Aristotle) and geometry." },
    ],
    impact: "The Greeks beat back Persia at Marathon (490 BCE) and again at Salamis (480 BCE) against Xerxes, the king many identify with Esther's Ahasuerus, and Greek ideas went on to shape the world the New Testament was written in.",
    fall: "Wars between the cities wore them down; Philip II of Macedon won at Chaeronea in 338 BCE.",
    evidence: [{ n: "Herodotus's Histories", t: "Our main source for the Persian wars, and for much about Persia, Babylon and Egypt." }],
  },
  {
    id: "alexander",
    name: "Alexander's empire",
    also: "Macedon",
    region: "west",
    span: [-336, -323],
    dates: "336–323 BCE: Alexander's reign, from Macedon to the Indus.",
    short: "Thirteen years that carried Greek language and culture to the whole Near East.",
    capitals: [
      { n: "Pella", geo: [22.52, 40.76] },
      { n: "Babylon", place: "a217d18/babylon-1", note: "where he died" },
    ],
    rulers: [
      { n: "Philip II", years: "359–336 BCE" },
      { n: "Alexander III, the Great", years: "336–323 BCE", refs: ["dan 8:21"] },
    ],
    reach: {
      when: "at his death, 323 BCE (it reached past the edge of this map to the Indus)",
      shapes: [
        {
          label: "Alexander",
          pts: [
            [19.5, 40], [21, 42], [24, 41.5], [26, 41], [29, 41.2], [32, 41.8], [36, 41.6], [40.5, 41.2], [44, 41.5], [48, 41.5], [52, 40], [56, 38.8], [60, 40], [64, 41], [68, 40.5], [70, 37], [70, 25], [63, 25.2], [57.5, 25.8], [52, 27.8], [50.2, 29.4], [48, 30], [44, 31], [40, 32], [38, 30.5], [36, 29], [34.4, 28], [33.6, 24.5], [31.5, 24.2], [30.5, 27.7], [29, 29.5], [25.2, 30.6], [24.5, 32], [29.3, 31.2], [32.3, 31.3], [34.4, 31.6], [35.6, 34.6], [35.8, 36.2], [30, 36.3], [27.3, 36.8], [22, 36.4], [21.3, 37.8], [20, 39.4],
          ],
        },
      ],
    },
    role: [
      { t: "Daniel's he-goat with the great horn, named as \"the king of Grecia\", that breaks the ram of Media and Persia; the horn is broken and four rise in its place.", refs: ["dan 8:5-8", "dan 8:20-22"] },
      { t: "A mighty king whose kingdom is divided toward the four winds.", refs: ["dan 11:3-4"] },
      { t: "Josephus tells of Alexander visiting Jerusalem and honouring the high priest; most historians think the story is legend." },
    ],
    contributions: [
      { t: "Greek as the shared language of the east (Koine, \"common\" Greek): the language of the Septuagint and the New Testament." },
      { t: "New Greek cities, above all Alexandria in Egypt (331 BCE)." },
    ],
    impact: "The \"Hellenistic\" age he began, Greek culture mixed with eastern, is the world of the Maccabees, Philo, the Septuagint and Paul.",
    fall: "He died in Babylon in June 323 BCE, aged 32. His generals (the Successors) fought for forty years and split the empire; the battle of Ipsus (301 BCE) settled the main lines.",
    evidence: [
      { n: "A Babylonian astronomical diary", t: "Records the battle of Gaugamela, and another records his death in Babylon." },
      { n: "The Alexander Mosaic", t: "From Pompeii: Alexander and Darius III in battle (a Roman copy of a Greek painting)." },
    ],
  },
  {
    id: "ptolemies",
    name: "The Ptolemies",
    also: "Greek kings of Egypt",
    region: "nile",
    span: [-305, -30],
    dates: "305–30 BCE, from Ptolemy I to Cleopatra VII.",
    short: "Greek Egypt: Alexandria's library, the Septuagint, and Judea under Egyptian rule for a century.",
    capitals: [{ n: "Alexandria", place: "aee7248/alexandria" }],
    rulers: [
      { n: "Ptolemy I Soter", years: "305–282 BCE" },
      { n: "Ptolemy II Philadelphus", years: "284–246 BCE", note: "tradition sets the Greek translation of the Torah in his reign" },
      { n: "Ptolemy V", years: "204–180 BCE", note: "lost Judea; the Rosetta Stone is his decree" },
      { n: "Cleopatra VII", years: "51–30 BCE" },
    ],
    reach: { when: "c. 250 BCE", powers: ["ptolemies"] },
    role: [
      { t: "Judea was ruled from Alexandria c. 301–200 BCE." },
      {
        t: "Many readers, traditional and critical, read \"the king of the south\" in Daniel 11 as the Ptolemies, and \"the king of the north\" as the Seleucids.",
        refs: ["dan 11:5-20"],
      },
    ],
    contributions: [
      { t: "The Septuagint: the Torah translated into Greek in Alexandria in the 3rd century BCE (the rest followed later), the Bible of the early church." },
      { t: "The Library and Museum of Alexandria, the Pharos lighthouse, Euclid's geometry, and Eratosthenes measuring the earth." },
      { t: "The Rosetta Stone (196 BCE), which unlocked hieroglyphs." },
    ],
    impact: "Alexandria became the largest Jewish city outside Judea, and the Greek Bible made Israel's scriptures readable across the Mediterranean.",
    fall: "Dynastic quarrels and growing dependence on Rome; after Actium (31 BCE) Cleopatra died, and Egypt became Rome's in 30 BCE.",
    evidence: [
      { n: "The Zenon papyri", t: "c. 259 BCE: a Ptolemaic agent's travels in Judea and his dealings with Tobias of Ammon." },
      { n: "The Rosetta Stone", t: "A decree of Ptolemy V in hieroglyphs, Demotic and Greek." },
    ],
  },
  {
    id: "seleucids",
    name: "The Seleucids",
    also: "Greek kings of Syria and the east",
    region: "mesopotamia",
    span: [-312, -63],
    dates: "312–64/63 BCE, until Pompey made Syria a Roman province.",
    short: "Antiochus IV and the Maccabean revolt: the background of Hanukkah.",
    capitals: [
      { n: "Seleucia on the Tigris", geo: [44.52, 33.1] },
      { n: "Antioch", place: "ae41ab4/antioch-1" },
    ],
    rulers: [
      { n: "Seleucus I Nicator", years: "312–281 BCE" },
      { n: "Antiochus III, the Great", years: "222–187 BCE", note: "took Judea at Panium, 200 BCE" },
      { n: "Antiochus IV Epiphanes", years: "175–164 BCE", refs: ["1ma 1:10"] },
    ],
    reach: { when: "c. 250 BCE", powers: ["seleucids"] },
    role: [
      { t: "Antiochus IV forbids Jewish practice and sets up \"the abomination of desolation\" in the temple (167 BCE). Many readers see this event in Daniel 11.", refs: ["1ma 1:54", "dan 11:31"] },
      { t: "Judas Maccabeus retakes and rededicates the temple (164 BCE), the origin of Hanukkah.", refs: ["1ma 4:52-59"] },
      { t: "Jesus at the temple at \"the feast of the dedication\".", refs: ["jhn 10:22-23"] },
      { t: "In Antioch, their old capital, the disciples were first called Christians.", refs: ["act 11:26"] },
    ],
    contributions: [
      { t: "Greek cities across Syria and Mesopotamia." },
      { t: "The Seleucid era, a year count from 312/311 BCE, used in the Near East for over a thousand years (1 Maccabees dates by it)." },
    ],
    impact: "The clash over Greek ways, and Antiochus's attack on the temple, gave rise to the Maccabean revolt, the Hasmonean state, and the apocalyptic hopes of the following centuries.",
    fall: "Rome cut it back after 190 BCE, Parthia took the east, and dynastic wars did the rest. Pompey ended it in 64/63 BCE.",
    evidence: [
      { n: "Coins of Antiochus IV", t: "\"King Antiochus, God Manifest\" (Theos Epiphanes)." },
      { n: "The Heliodorus Stele", t: "178 BCE: a royal order to Heliodorus, the official who in 2 Maccabees tries to seize the temple treasury.", refs: ["2ma 3:7"] },
    ],
  },
  {
    id: "parthia",
    name: "Parthia",
    also: "the Arsacid empire",
    region: "iran",
    span: [-247, 224],
    after: "to 224 CE",
    dates: "c. 247 BCE to 224 CE, when the Sasanians replaced them.",
    brief: true,
    short: "Rome's great rival in the east; Parthians at Pentecost.",
    capitals: [{ n: "Ctesiphon", geo: [44.58, 33.09] }],
    rulers: [
      { n: "Mithridates I", years: "c. 171–132 BCE", note: "took Mesopotamia from the Seleucids" },
      { n: "Orodes II", years: "c. 57–37 BCE", note: "beat Rome at Carrhae, 53 BCE" },
    ],
    reach: {
      when: "c. 1 CE (it reached past the edge of this map)",
      shapes: [
        {
          label: "Parthia",
          pts: [[38.5, 37.5], [41, 37.8], [44.5, 38], [47, 39.5], [50, 37.5], [53, 37.6], [56, 38.2], [60, 37.6], [64, 37.5], [68, 36], [70, 34], [66, 30], [62, 26], [57.5, 25.8], [52, 27.8], [50.2, 29.4], [48, 30], [46, 30.4], [44, 31.2], [41.5, 33.2], [40.4, 34.5], [39.5, 35.8]],
        },
      ],
    },
    role: [
      { t: "\"Parthians, and Medes, and Elamites\" hear the apostles in their own tongues.", refs: ["act 2:9"] },
      { t: "In 40 BCE the Parthians invaded Judea and made Antigonus, the last Hasmonean, king; Herod fled to Rome." },
      { t: "Some interpreters suggest the Magi came from the Parthian realm; the Gospel says only \"from the east\".", refs: ["mat 2:1"] },
    ],
    contributions: [{ t: "Mounted archers (the \"Parthian shot\") and control of the Silk Road trade between Rome and China." }],
    impact: "Parthia kept Rome's border at the Euphrates and sheltered the large Jewish community of Babylonia, home of the later Babylonian Talmud.",
    fall: "Ardashir I, the first Sasanian king, overthrew the last Parthian king in 224 CE.",
    evidence: [{ n: "Parthian coins and the Nisa ostraca", t: "Wine-store records from an early Parthian capital." }],
  },
  {
    id: "hasmoneans",
    name: "The Hasmonean kingdom",
    also: "the Maccabees",
    region: "israel",
    span: [-140, -37],
    dates: "Revolt from 167 BCE; independent from c. 140 BCE; under Roman control from 63 BCE; ended 37 BCE.",
    short: "A Jewish kingdom again, for about eighty years: priests who became kings.",
    capitals: [{ n: "Jerusalem", place: "a15257a/jerusalem" }],
    rulers: [
      { n: "Judas Maccabeus", years: "166–160 BCE", note: "leader of the revolt", refs: ["1ma 3:1"] },
      { n: "Simon", years: "142–134 BCE", note: "\"the yoke of the heathen was taken away\"", refs: ["1ma 13:41-42"] },
      { n: "John Hyrcanus I", years: "134–104 BCE", note: "conquered Idumea and Samaria" },
      { n: "Alexander Jannaeus", years: "103–76 BCE", note: "the kingdom at its largest" },
      { n: "Salome Alexandra", years: "76–67 BCE" },
      { n: "Antigonus", years: "40–37 BCE", note: "the last, set up by Parthia" },
    ],
    reach: {
      when: "under Alexander Jannaeus, c. 80 BCE",
      shapes: [
        {
          label: "Hasmonean Judea",
          pts: [[34.3, 31.3], [34.9, 32.8], [35.1, 33.15], [35.65, 33.25], [35.95, 32.9], [36, 32.2], [35.85, 31.45], [35.55, 31.05], [35.1, 30.95], [34.6, 30.9]],
        },
      ],
    },
    role: [
      { t: "The books of the Maccabees (in the Apocrypha) tell the story.", refs: ["1ma 2:1-28", "1ma 4:36-59"] },
      { t: "Many readers see the faithful who \"shall be strong, and do exploits\" in Daniel 11 as this time.", refs: ["dan 11:32-35"] },
      { t: "The feast of the dedication (Hanukkah).", refs: ["jhn 10:22"] },
    ],
    contributions: [
      { t: "Hanukkah." },
      { t: "The rise of the Pharisees and Sadducees as parties, both first seen in Josephus's account of this era; the community behind many of the Dead Sea Scrolls also began around this time." },
      { t: "Jewish coins with Hebrew inscriptions." },
    ],
    impact: "The Jewish state of the New Testament's parents and grandparents. Its forced conversion of the Idumeans and Itureans brought Herod's family into Judaism.",
    fall: "The brothers Hyrcanus II and Aristobulus II fought over the throne; both appealed to Rome, and Pompey took Jerusalem in 63 BCE. Herod, backed by Rome, took Jerusalem from Antigonus in 37 BCE.",
    evidence: [
      { n: "Hasmonean coins", t: "\"Yehohanan the high priest and the council of the Jews\"." },
      { n: "The Hasmonean palaces at Jericho", t: "With pools and ritual baths." },
    ],
  },
  {
    id: "nabataeans",
    name: "The Nabataeans",
    region: "arabia",
    span: [-312, 106],
    dates: "First mentioned in 312 BCE; a kingdom from the 2nd century BCE; annexed by Rome in 106 CE.",
    short: "Desert traders of Petra; King Aretas and Paul's escape from Damascus.",
    capitals: [{ n: "Petra", geo: [35.44, 30.33] }],
    rulers: [
      { n: "Aretas III", years: "c. 87–62 BCE" },
      { n: "Aretas IV", years: "9 BCE–40 CE", refs: ["2co 11:32"] },
      { n: "Rabbel II", years: "70–106 CE", note: "the last king" },
    ],
    reach: {
      when: "c. 1 CE",
      shapes: [
        {
          label: "Nabataea",
          pts: [[35.4, 31], [35.6, 31.1], [35.9, 31.6], [36.2, 32], [36.4, 32.8], [36.9, 32.9], [37.6, 32], [37.8, 30.5], [38.6, 28.5], [38.3, 26.2], [37.4, 26], [36.5, 27.6], [35, 29], [34.4, 29.8], [34.5, 30.8], [35.1, 30.9]],
        },
      ],
    },
    role: [
      { t: "\"In Damascus the governor under Aretas the king\" guards the city to catch Paul, who escapes in a basket.", refs: ["2co 11:32-33"] },
      { t: "Paul goes \"into Arabia\" after his conversion, probably Nabataean land.", refs: ["gal 1:17"] },
      { t: "Aretas IV's daughter married Herod Antipas, who divorced her for Herodias (Josephus), leading to war.", refs: ["mrk 6:17"] },
    ],
    contributions: [
      { t: "Desert water engineering: cisterns, dams and channels that let a city thrive in the desert." },
      { t: "Control of the incense road from South Arabia." },
      { t: "Petra's rock-cut tombs and temples; the Nabataean script, the ancestor of Arabic writing." },
    ],
    impact: "They took over old Edom's land and the incense trade, and their script lives on in the Arabic alphabet.",
    fall: "Rome annexed the kingdom in 106 CE as the province of Arabia.",
    evidence: [
      { n: "Petra", t: "The Treasury (Khazneh) and hundreds of tombs." },
      { n: "Coins of Aretas IV", t: "Some with his queen beside him." },
    ],
  },
  {
    id: "sheba",
    name: "Sheba",
    also: "the Sabaean kingdom of South Arabia",
    region: "arabia",
    span: [-800, 275],
    after: "to c. 275 CE",
    dates: "Known from inscriptions from c. 800 BCE (some argue earlier) to the Himyarite conquest c. 275 CE.",
    brief: true,
    tradition:
      "The queen of Sheba is known only from the Bible and from later traditions: Ethiopian (the Kebra Nagast calls her Makeda, mother of Menelik) and Islamic (the Qur'an's queen, named Bilqis in later tradition). No inscription names her.",
    short: "The land of incense and the queen who visited Solomon.",
    capitals: [{ n: "Marib", geo: [45.33, 15.42] }],
    rulers: [
      { n: "The queen of Sheba", years: "c. 950 BCE in the biblical story", refs: ["1ki 10:1"] },
      { n: "Yitha'amar", years: "c. 715 BCE", note: "\"It'amra the Sabaean\" pays tribute to Sargon II" },
      { n: "Karib'il Watar", years: "early 7th century BCE" },
    ],
    reach: {
      when: "c. 700 BCE",
      shapes: [{ label: "Saba", pts: [[43, 14.5], [43.6, 16.5], [44.5, 17], [46.5, 16.6], [47.8, 15.6], [47.5, 14.3], [46, 13.5], [44.5, 13], [43.3, 12.8]] }],
    },
    role: [
      { t: "The queen of Sheba visits Solomon with spices, gold and hard questions.", refs: ["1ki 10:1-13"] },
      { t: "Gold and incense from Sheba.", refs: ["isa 60:6", "jer 6:20", "psa 72:10"] },
      { t: "Jesus: \"The queen of the south shall rise up in the judgment\".", refs: ["mat 12:42"] },
    ],
    contributions: [{ t: "The frankincense and myrrh trade; the great Marib Dam; the South Arabian script." }],
    impact: "South Arabian incense perfumed temples across the ancient world, and Sheba became a byword for distant wealth.",
    fall: "Conquered by Himyar c. 275 CE.",
    evidence: [
      { n: "The Marib Dam", t: "Remains of one of the great dams of the ancient world." },
      { n: "The Awwam temple (Mahram Bilqis)", t: "A Sabaean temple near Marib." },
    ],
  },
  {
    id: "rome",
    name: "Rome",
    also: "from Republic to Empire",
    region: "west",
    span: [-509, 476],
    after: "to 476 CE in the west",
    dates: "The Republic from 509 BCE (traditional); the Empire from Augustus, 27 BCE; the West fell in 476 CE, the East (Byzantium) in 1453.",
    short: "The empire of the New Testament: Augustus's decree, Pilate, Paul's appeal to Caesar.",
    capitals: [{ n: "Rome", place: "afc8e7a/rome" }],
    rulers: [
      { n: "Pompey", years: "took Jerusalem in 63 BCE", note: "a general of the Republic" },
      { n: "Julius Caesar", years: "d. 44 BCE" },
      { n: "Augustus", years: "27 BCE–14 CE", refs: ["luk 2:1"] },
      { n: "Tiberius", years: "14–37 CE", refs: ["luk 3:1"] },
      { n: "Pontius Pilate", years: "prefect of Judea 26–36 CE", refs: ["mat 27:2"] },
      { n: "Claudius", years: "41–54 CE", refs: ["act 11:28", "act 18:2"] },
      { n: "Nero", years: "54–68 CE", note: "the Caesar Paul appealed to", refs: ["act 25:11"] },
      { n: "Vespasian and Titus", years: "69–81 CE", note: "Titus took Jerusalem in 70 CE" },
      { n: "Hadrian", years: "117–138 CE", note: "crushed the Bar Kokhba revolt, 132–135" },
    ],
    reach: { when: "c. 50 CE", powers: ["rome"] },
    role: [
      { t: "Augustus's decree that all the world should be taxed.", refs: ["luk 2:1-5"] },
      { t: "\"Render therefore unto Cæsar the things which are Cæsar’s.\"", refs: ["mat 22:17-21"] },
      { t: "Jesus is tried before Pilate and crucified, a Roman punishment.", refs: ["jhn 19:10-16"] },
      { t: "Paul uses his Roman citizenship and appeals to Caesar.", refs: ["act 22:25-29", "act 25:11"] },
      { t: "\"Let every soul be subject unto the higher powers.\"", refs: ["rom 13:1"] },
      { t: "Jesus foretells Jerusalem surrounded by armies (fulfilled in 70 CE, in the reading of many Christians).", refs: ["luk 21:20-24"] },
    ],
    contributions: [
      { t: "Roads: a network of many tens of thousands of kilometres of paved roads, and safe sea lanes, which carried the gospel too." },
      { t: "Roman law: written law from the Twelve Tables (c. 450 BCE), citizens' rights such as the right of appeal, which Paul used." },
      { t: "Concrete, arches and aqueducts; the Julian calendar (46 BCE); Latin." },
      { t: "The Pax Romana: two centuries of relative peace that made travel across the Mediterranean possible." },
    ],
    impact: "The gospel spread along Roman roads in a Greek-speaking Roman world; within three centuries the empire itself became Christian (Constantine, 312; Theodosius made it the state religion, 380).",
    fall: "In the West, a long decline: civil wars, money troubles, plague and pressure on the borders; the last western emperor was deposed in 476 CE. Historians weigh the causes very differently. The East lasted until 1453.",
    evidence: [
      { n: "The Pilate Stone", t: "Found at Caesarea in 1961: \"Pontius Pilatus, Prefect of Judea\"." },
      { n: "The Arch of Titus", t: "In Rome: the temple's menorah carried in triumph after 70 CE." },
      { n: "The Gallio inscription", t: "At Delphi: dates Gallio's term in Corinth to c. 51–52 CE, a fixed point for Paul's journeys.", refs: ["act 18:12"] },
      { n: "Tacitus, Annals 15.44", t: "\"Christus ... suffered the extreme penalty during the reign of Tiberius at the hands of ... Pontius Pilatus\"." },
    ],
  },
  {
    id: "herodians",
    name: "The Herodian kingdom",
    also: "Herod and his sons, Rome's client kings",
    region: "israel",
    span: [-37, 92],
    dates: "37 BCE to the death of Agrippa II (c. 92–100 CE); Judea itself was a Roman province from 6 CE (except 41–44 CE).",
    short: "Herod the Great and his heirs: the world of the Gospels and Acts.",
    capitals: [
      { n: "Jerusalem", place: "a15257a/jerusalem" },
      { n: "Caesarea", place: "a58735e/caesarea", note: "Herod's new port" },
    ],
    rulers: [
      { n: "Herod the Great", years: "37–4 BCE (traditionally 4 BCE; some argue 1 BCE)", refs: ["mat 2:1"] },
      { n: "Archelaus", years: "4 BCE–6 CE, Judea", refs: ["mat 2:22"] },
      { n: "Herod Antipas", years: "4 BCE–39 CE, Galilee and Perea", refs: ["luk 3:1", "luk 23:7-12"] },
      { n: "Philip", years: "4 BCE–34 CE, the north-east", refs: ["luk 3:1"] },
      { n: "Agrippa I", years: "41–44 CE, king of all Judea", refs: ["act 12:1-3", "act 12:21-23"] },
      { n: "Agrippa II", years: "c. 50–92/100 CE", refs: ["act 25:13", "act 26:28"] },
    ],
    reach: {
      when: "under Herod the Great, c. 4 BCE",
      shapes: [
        {
          label: "Herod's kingdom",
          pts: [[34.3, 31.3], [34.9, 32.8], [35.1, 33.15], [35.6, 33.3], [36.1, 33.4], [36.7, 33.15], [36.7, 32.65], [36, 32.25], [35.85, 31.45], [35.55, 31.05], [35.1, 30.85], [34.5, 30.9]],
        },
      ],
    },
    role: [
      { t: "Jesus is born in the days of Herod the king; the wise men and the flight to Egypt.", refs: ["mat 2:1-16"] },
      { t: "Antipas beheads John the Baptist; Jesus calls him \"that fox\".", refs: ["mrk 6:17-29", "luk 13:31-32"] },
      { t: "Agrippa I kills James and imprisons Peter.", refs: ["act 12:1-4"] },
      { t: "Paul speaks before Agrippa II and Bernice.", refs: ["act 26:1-29"] },
    ],
    contributions: [
      { t: "Herod's temple: the vast Temple Mount platform, still standing in its retaining walls (the Western Wall). \"Forty and six years was this temple in building.\"", refs: ["jhn 2:20"] },
      { t: "Caesarea's artificial harbour, built with concrete that set under water; Masada; the Herodium." },
    ],
    impact: "The Herods ruled the land of the Gospels for Rome. Herod's temple was the one Jesus taught in, and its fall in 70 CE changed Judaism and Christianity for good.",
    fall: "Rome took direct rule of Judea in 6 CE and again after 44 CE; the revolt of 66–70 CE ended with the temple's destruction. The line died out with Agrippa II.",
    evidence: [
      { n: "The Western Wall and the Temple Mount platform", t: "Herod's masonry." },
      { n: "The Herodium", t: "Ehud Netzer found what he identified as Herod's tomb in 2007; many accept it; some doubt (challenged in 2013)." },
      { n: "Caesarea", t: "Herod's harbour, theatre and palace." },
    ],
  },
];

/* ---------------- who ruled the land of Israel ---------------- */

export type Rule = { span: [number, number]; who: string; id: string; note: string };

export const ISRAEL_RULE: Rule[] = [
  { span: [-2000, -1550], who: "Canaanite cities", id: "canaan", note: "Independent city-states, trading with Egypt." },
  { span: [-1550, -1150], who: "Egypt", id: "egypt-new", note: "Canaan's kings are Pharaoh's vassals, with Egyptian garrisons." },
  { span: [-1150, -1050], who: "Tribes and cities", id: "philistia", note: "Israel's tribes in the hills, Philistines on the coast, Canaanite cities between: the age of the judges." },
  { span: [-1050, -930], who: "United Israel", id: "united", note: "Saul, David and Solomon." },
  { span: [-930, -732], who: "Israel and Judah", id: "israel", note: "Two kingdoms, with Aram and Assyria pressing in." },
  { span: [-732, -609], who: "Assyria", id: "assyria", note: "The north becomes Assyrian provinces (from 722); Judah pays tribute." },
  { span: [-609, -605], who: "Egypt", id: "egypt-late", note: "Necho II, briefly, after Josiah's death." },
  { span: [-605, -539], who: "Babylon", id: "babylon", note: "Jerusalem destroyed (586); exile." },
  { span: [-539, -332], who: "Persia", id: "persia", note: "The province of Yehud; the second temple." },
  { span: [-332, -301], who: "Alexander", id: "alexander", note: "Alexander, then his generals fight over the land." },
  { span: [-301, -200], who: "Ptolemies", id: "ptolemies", note: "Ruled from Alexandria." },
  { span: [-200, -140], who: "Seleucids", id: "seleucids", note: "Antiochus IV; the Maccabean revolt (167)." },
  { span: [-140, -63], who: "Hasmoneans", id: "hasmoneans", note: "An independent Jewish kingdom." },
  { span: [-63, -37], who: "Rome", id: "rome", note: "Hasmonean rulers under Roman control (Parthia briefly, 40–37)." },
  { span: [-37, 6], who: "Herod", id: "herodians", note: "Herod the Great, then his sons." },
  { span: [6, 135], who: "Rome", id: "rome", note: "A Roman province (Agrippa I as king 41–44); the temple destroyed in 70." },
];

/* ---------------- Daniel's kingdoms ---------------- */

export const DANIEL = {
  intro:
    "Daniel 2 and 7 describe a sequence of four kingdoms, followed by a kingdom God sets up that will never be destroyed. Daniel names only some of them himself: Babylon is the head of gold (2:38), and in chapter 8 the ram is \"the kings of Media and Persia\" and the goat \"the king of Grecia\" (8:20-21). Who the rest are has been read in two main ways.",
  introRefs: ["dan 2:38", "dan 8:20-21"] as Ref[],
  rows: [
    { n: 1, statue: "Head of gold", beast: "A lion with eagle's wings", traditional: "Babylon", critical: "Babylon" },
    { n: 2, statue: "Breast and arms of silver", beast: "A bear raised on one side", traditional: "Media-Persia", critical: "Media" },
    { n: 3, statue: "Belly and thighs of brass", beast: "A leopard with four heads", traditional: "Greece (Alexander and the four kingdoms after him)", critical: "Persia" },
    { n: 4, statue: "Legs of iron, feet of iron and clay", beast: "A terrible beast with iron teeth and ten horns", traditional: "Rome", critical: "Greece: Alexander and his successors, above all the Seleucids" },
  ],
  passages: ["dan 2:31-45", "dan 7:1-28", "dan 8:1-27"] as Ref[],
  views: [
    {
      who: "The traditional reading",
      t: "Babylon, Medo-Persia, Greece, Rome. Held by most early church writers (Jerome among them) and many Christian interpreters since, and in Jewish tradition the fourth kingdom was often identified with Rome (\"Edom\"). On this reading the stone \"cut out without hands\" is God's kingdom coming in or after Roman times; Christians often see it in Christ. The book is taken as written by Daniel in the 6th century BCE. Its readers note that Daniel pairs the Medes and Persians as one power (5:28; 6:8; the one ram of 8:20).",
      refs: ["dan 2:34-35", "dan 2:44", "dan 5:28", "dan 6:8", "dan 8:20"] as Ref[],
    },
    {
      who: "The critical reading",
      t: "Babylon, Media, Persia, Greece. Held by most modern critical scholars, who note that Daniel treats Media as a kingdom of its own (\"Darius the Median\", 5:31, before Cyrus the Persian) and that the vision of chapter 11 ends in detail with Antiochus IV. On this reading the \"little horn\" is Antiochus IV and the visions in their final form date from c. 167–164 BCE.",
      refs: ["dan 5:31", "dan 7:8", "dan 11:21-45"] as Ref[],
    },
  ],
  note: "Both readings agree on the first kingdom and on the point of the visions: earthly empires rise and fall, and God's kingdom outlasts them all.",
  pointRefs: ["dan 2:21", "dan 4:17"] as Ref[],
};

/* ---------------- prophets speaking to empires ---------------- */

export const PROPHETS: { book: string; refs: Ref[]; to: string; t: string; kingdoms: string[] }[] = [
  { book: "Isaiah", refs: ["isa 10:5-19"], to: "Assyria", t: "\"O Assyrian, the rod of mine anger\": the empire is God's tool, and will answer for its pride.", kingdoms: ["assyria"] },
  {
    book: "Isaiah",
    refs: ["isa 13-23"],
    to: "The nations",
    t: "Burdens on Babylon (13–14, 21), Moab (15–16), Damascus (17), Ethiopia (18), Egypt (19–20), Edom (Dumah) and Arabia (21), and Tyre (23).",
    kingdoms: ["babylon", "transjordan", "aram", "kush", "egypt-late", "phoenicia"],
  },
  { book: "Isaiah", refs: ["isa 44:28-45:7"], to: "Persia", t: "Cyrus named as the LORD's shepherd and anointed.", kingdoms: ["persia"] },
  {
    book: "Jeremiah",
    refs: ["jer 46-51"],
    to: "The nations",
    t: "Egypt and the battle of Carchemish (46), the Philistines (47), Moab (48), Ammon, Edom, Damascus, Kedar, Hazor and Elam (49), and Babylon at length (50–51).",
    kingdoms: ["egypt-late", "philistia", "transjordan", "aram", "elam", "babylon"],
  },
  { book: "Jeremiah", refs: ["jer 25:8-14"], to: "Babylon", t: "Nebuchadnezzar \"my servant\"; seventy years, then Babylon itself judged.", kingdoms: ["babylon"] },
  {
    book: "Ezekiel",
    refs: ["ezk 25-32"],
    to: "The nations",
    t: "Ammon, Moab, Edom and Philistia (25), Tyre (26–28, with the lament for its ships), Sidon (28), and Egypt (29–32).",
    kingdoms: ["transjordan", "philistia", "phoenicia", "egypt-late"],
  },
  { book: "Amos", refs: ["amo 1:3-2:3"], to: "The neighbours", t: "\"For three transgressions ... and for four\": Damascus, Gaza, Tyre, Edom, Ammon and Moab.", kingdoms: ["aram", "philistia", "phoenicia", "transjordan"] },
  { book: "Jonah", refs: ["jon 3:1-10"], to: "Nineveh", t: "Nineveh repents at Jonah's preaching, and is spared.", kingdoms: ["assyria"] },
  { book: "Nahum", refs: ["nam 1:1", "nam 3:1-7"], to: "Nineveh", t: "\"Woe to the bloody city!\": the fall of Nineveh (612 BCE).", kingdoms: ["assyria"] },
  { book: "Zephaniah", refs: ["zep 2:4-15"], to: "Philistia, Moab, Ammon, Ethiopia, Assyria", t: "Nineveh will be \"a desolation, and dry like a wilderness\".", kingdoms: ["philistia", "transjordan", "kush", "assyria"] },
  { book: "Habakkuk", refs: ["hab 1:5-11", "hab 2:6-8"], to: "Babylon", t: "The Chaldeans raised up as a scourge; then the woes against the plunderer.", kingdoms: ["babylon"] },
  { book: "Obadiah", refs: ["oba 1:1-21"], to: "Edom", t: "Edom's pride, and its gloating on Jerusalem's day of disaster.", kingdoms: ["transjordan"] },
];

/* ---------------- exile and return ---------------- */

export const EXILE: { year: string; t: string; refs: Ref[]; kind: "out" | "back" | "other"; kingdoms: string[] }[] = [
  { year: "c. 733–732 BCE", kind: "out", t: "Tiglath-pileser III takes Galilee and Gilead and deports their people.", refs: ["2ki 15:29", "1ch 5:26"], kingdoms: ["assyria", "israel"] },
  {
    year: "722–720 BCE",
    kind: "out",
    t: "Samaria falls. Israelites are taken to Halah, the Habor, and the cities of the Medes; people from Babylon, Hamath and elsewhere are settled in Samaria.",
    refs: ["2ki 17:6", "2ki 17:24"],
    kingdoms: ["assyria", "israel"],
  },
  { year: "701 BCE", kind: "out", t: "Sennacherib takes Judah's walled towns. His prism claims 200,150 people as spoil (a number many think inflated).", refs: ["2ki 18:13"], kingdoms: ["assyria", "judah"] },
  { year: "605 BCE", kind: "out", t: "After Carchemish, Nebuchadnezzar takes young nobles to Babylon, Daniel among them (Daniel dates it to Jehoiakim's third year).", refs: ["dan 1:1-6"], kingdoms: ["babylon", "judah"] },
  { year: "597 BCE", kind: "out", t: "Jehoiachin, the court, craftsmen and 10,000 captives go to Babylon; Ezekiel is among them.", refs: ["2ki 24:10-16", "ezk 1:1-3"], kingdoms: ["babylon", "judah"] },
  { year: "587/586 BCE", kind: "out", t: "Jerusalem and the temple are burned; more are carried away. Jeremiah 52 lists 3,023, 832 and 745 people in three deportations.", refs: ["2ki 25:8-11", "jer 52:28-30"], kingdoms: ["babylon", "judah"] },
  { year: "c. 582 BCE", kind: "other", t: "After Gedaliah is murdered, many flee to Egypt, taking Jeremiah; a third deportation follows.", refs: ["jer 41:1-3", "jer 43:4-7", "jer 52:30"], kingdoms: ["egypt-late", "babylon"] },
  { year: "c. 561 BCE", kind: "other", t: "Evil-merodach releases Jehoiachin from prison and feeds him at the king's table.", refs: ["2ki 25:27-30"], kingdoms: ["babylon"] },
  { year: "539–538 BCE", kind: "back", t: "Cyrus takes Babylon and issues his decree. Exiles return with Sheshbazzar and Zerubbabel: 42,360 in Ezra's list, besides servants.", refs: ["ezr 1:1-4", "ezr 2:64-65"], kingdoms: ["persia"] },
  { year: "c. 537 BCE", kind: "back", t: "The altar is rebuilt and the temple's foundation laid, then work stops.", refs: ["ezr 3:1-11", "ezr 4:24"], kingdoms: ["persia"] },
  { year: "520–515 BCE", kind: "back", t: "Haggai and Zechariah stir the people; the temple is finished in Darius's sixth year.", refs: ["hag 1:1-8", "ezr 6:14-15"], kingdoms: ["persia"] },
  {
    year: "458 BCE",
    kind: "back",
    t: "Ezra comes with a second group in the seventh year of Artaxerxes (most date this to Artaxerxes I; some to Artaxerxes II, 398 BCE).",
    refs: ["ezr 7:6-9"],
    kingdoms: ["persia"],
  },
  { year: "445 BCE", kind: "back", t: "Nehemiah comes as governor and the walls are rebuilt in fifty-two days.", refs: ["neh 2:1-8", "neh 6:15"], kingdoms: ["persia"] },
  { year: "70 CE", kind: "out", t: "Rome destroys Jerusalem and the temple; many are killed or enslaved. Bar Kokhba's revolt (132–135) brings a second expulsion.", refs: ["luk 21:20-24"], kingdoms: ["rome"] },
];

/** Every reference in this file (for the checking script). */
export function allRefs(): Ref[] {
  const out: Ref[] = [];
  const add = (rs?: Ref[]) => rs && out.push(...rs);
  for (const k of KINGDOMS) {
    k.rulers.forEach((r) => add(r.refs));
    k.role.forEach((l) => add(l.refs));
    k.contributions.forEach((l) => add(l.refs));
    k.evidence.forEach((e) => add(e.refs));
  }
  add(DANIEL.introRefs);
  add(DANIEL.passages);
  add(DANIEL.pointRefs);
  DANIEL.views.forEach((v) => add(v.refs));
  PROPHETS.forEach((p) => add(p.refs));
  EXILE.forEach((e) => add(e.refs));
  return out;
}
