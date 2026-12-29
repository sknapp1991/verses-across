/**
 * Where each study-path reading comes from, on a real map (my brother, hub 4b59c69a, Dec 23: "make it realistic for each
 * religion and its particular region/starting point"). Plain data and maths: safe on the server, in the build script
 * (scripts/build-study-geo.mts) and in old Safari.
 *
 * - The projection: Web Mercator (shapes stay true wherever the map zooms: Iceland and Japan look like themselves),
 *   cropped to the part of the world the paths visit, from the Maya highlands to Japan. One unit is 1/500 radian.
 * - REGIONS: where a tradition began (the Levant, the Hejaz, the Ganges plain...), with a box for zooming.
 * - PLACES: real coordinates, rounded to about a hundred metres; compiled for this site from well-known public facts
 *   (where a city, temple or archaeological site is), several reused from src/lib/time-and-place-beyond.ts.
 * - Pins: which place a reading belongs to (by work, and by book where the book has a place of its own), with one line
 *   saying why and how sure that is: 2 well established, 1 traditional (what a tradition says, not proven), 0 approximate
 *   or unknown (a rough centre for a wide area, or a scholarly best guess). The map says so in words.
 *
 * Coordinates and lines are checked by scripts/test-study-map.mts.
 */

/* ---------------- the projection ---------------- */

export const GEO = { west: -100, east: 150, north: 71, south: -2, k: 500 };
const RAD = Math.PI / 180;
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));
const Y0 = mercY(GEO.north);

/** Longitude and latitude to map units (x east, y south), 0,0 at the north-west corner. */
export function project(lon: number, lat: number): [number, number] {
  return [(lon - GEO.west) * RAD * GEO.k, (Y0 - mercY(lat)) * GEO.k];
}
export const GEO_W = project(GEO.east, 0)[0];
export const GEO_H = project(0, GEO.south)[1];

/** [west, south, east, north] in degrees. */
export type BBox = [number, number, number, number];

/* ---------------- regions and places ---------------- */

export type Region = {
  id: string;
  name: string;
  /** Who began here, in a few words ("Judaism and Christianity"). */
  who: string;
  bbox: BBox;
};

export const REGIONS: Region[] = [
  { id: "levant", name: "The Levant", who: "Judaism and Christianity", bbox: [33.8, 29.4, 36.6, 33.6] },
  { id: "med", name: "The Mediterranean", who: "Greece, Rome and the early churches", bbox: [5, 29.5, 31, 43.5] },
  { id: "anatolia", name: "Anatolia", who: "Rumi and the Mevlevi Sufis", bbox: [30, 36, 36, 40.5] },
  { id: "iberia", name: "Spain and Portugal", who: "the Zohar, by most historians", bbox: [-9.5, 36, 3.4, 43.8] },
  { id: "danube", name: "The Danube frontier", who: "Marcus Aurelius", bbox: [14, 46.5, 20, 49.5] },
  { id: "tamil", name: "Tamilakam (South India)", who: "the Tirukkural", bbox: [76, 8, 81.5, 14] },
  { id: "egypt", name: "The Nile valley", who: "ancient Egypt", bbox: [29.5, 24.5, 33.5, 31] },
  { id: "hejaz", name: "The Hejaz", who: "Islam", bbox: [37, 19.5, 42, 26] },
  { id: "mesopotamia", name: "Mesopotamia", who: "Babylon and Sumer; Bahá'u'lláh's years in Baghdad", bbox: [40, 29.5, 48.5, 37.5] },
  { id: "iran", name: "The Iranian plateau and Central Asia", who: "Zoroastrianism", bbox: [50, 28, 72, 42] },
  { id: "punjab", name: "The Punjab", who: "the Vedas and Sikhism", bbox: [70, 28.5, 78, 34] },
  { id: "ganges", name: "The Ganges plain", who: "the Upanishads, Buddhism and Jainism", bbox: [77.5, 23.5, 88, 29] },
  { id: "china", name: "The Yellow River", who: "Taoism and Confucianism", bbox: [108, 32, 120, 38] },
  { id: "japan", name: "Yamato (Japan)", who: "Shinto", bbox: [131, 32, 141, 37.5] },
  { id: "maya", name: "The Maya highlands", who: "the K'iche' Maya", bbox: [-93, 13.5, -88, 17.5] },
  { id: "iceland", name: "Iceland", who: "the Norse myths", bbox: [-25, 63, -13, 67] },
  { id: "karelia", name: "Karelia", who: "the Finnish and Karelian songs", bbox: [26, 61, 36, 67] },
];

export type Place = {
  id: string;
  name: string;
  region: string;
  lon: number;
  lat: number;
  /** A wide area, so the dot is a rough centre (drawn as a soft ring). */
  area?: 1;
  /** A starting point of the region's tradition, shown as a small dot even when no reading of the path is pinned here. */
  start?: string;
};

export const PLACES: Place[] = [
  // the Levant
  { id: "jerusalem", name: "Jerusalem", region: "levant", lon: 35.235, lat: 31.778, start: "the Temple city" },
  { id: "capernaum", name: "Capernaum", region: "levant", lon: 35.575, lat: 32.881, start: "Jesus' home in Galilee" },
  { id: "sepphoris", name: "Sepphoris", region: "levant", lon: 35.279, lat: 32.753 },
  { id: "bethlehem", name: "Bethlehem", region: "levant", lon: 35.207, lat: 31.704, start: "birthplace of Jesus (Luke 2)" },
  // the Mediterranean
  { id: "rome", name: "Rome", region: "med", lon: 12.483, lat: 41.893 },
  { id: "athens", name: "Athens", region: "med", lon: 23.727, lat: 37.972 },
  { id: "delphi", name: "Delphi", region: "med", lon: 22.501, lat: 38.482, start: "Apollo's oracle" },
  { id: "alexandria", name: "Alexandria", region: "med", lon: 29.92, lat: 31.2 },
  { id: "hippo", name: "Hippo Regius (Annaba)", region: "med", lon: 7.752, lat: 36.882 },
  { id: "patmos", name: "Patmos", region: "med", lon: 26.545, lat: 37.32 },
  { id: "colossae", name: "Colossae", region: "med", lon: 29.261, lat: 37.788 },
  { id: "ephesus", name: "Ephesus", region: "med", lon: 27.341, lat: 37.941 },
  { id: "thebes", name: "Thebes (Luxor)", region: "egypt", lon: 32.61, lat: 25.72 },
  { id: "memphis", name: "Memphis", region: "egypt", lon: 31.25, lat: 29.845 },
  { id: "nicopolis", name: "Nicopolis", region: "med", lon: 20.733, lat: 39.01 },
  { id: "konya", name: "Konya", region: "anatolia", lon: 32.505, lat: 37.871, start: "Rumi's tomb" },
  { id: "guadalajara", name: "Guadalajara (Castile)", region: "iberia", lon: -3.167, lat: 40.633 },
  { id: "carnuntum", name: "Carnuntum", region: "danube", lon: 16.864, lat: 48.113 },
  { id: "mylapore", name: "Mylapore (Chennai)", region: "tamil", lon: 80.27, lat: 13.034 },
  // the Hejaz
  { id: "mecca", name: "Mecca", region: "hejaz", lon: 39.826, lat: 21.4225, start: "the Kaaba; the first revelations" },
  { id: "medina", name: "Medina", region: "hejaz", lon: 39.611, lat: 24.467, start: "the first Muslim community" },
  // Mesopotamia
  { id: "babylon", name: "Babylon", region: "mesopotamia", lon: 44.421, lat: 32.536 },
  { id: "uruk", name: "Uruk", region: "mesopotamia", lon: 45.636, lat: 31.322 },
  { id: "baghdad", name: "Baghdad", region: "mesopotamia", lon: 44.366, lat: 33.315 },
  // the Iranian plateau
  { id: "balkh", name: "Balkh (Bactria)", region: "iran", lon: 66.898, lat: 36.758, area: 1 },
  // the Punjab
  { id: "sapta-sindhu", name: "Land of the Seven Rivers", region: "punjab", lon: 74.5, lat: 31.0, area: 1 },
  { id: "kurukshetra", name: "Kurukshetra", region: "punjab", lon: 76.837, lat: 29.964 },
  { id: "amritsar", name: "Amritsar", region: "punjab", lon: 74.877, lat: 31.62, start: "the Harmandir Sahib" },
  { id: "nankana", name: "Nankana Sahib", region: "punjab", lon: 73.707, lat: 31.45, start: "birthplace of Guru Nanak" },
  // the Ganges plain
  { id: "kuru-panchala", name: "Kuru and Panchala", region: "ganges", lon: 78.6, lat: 28.0, area: 1 },
  { id: "janakpur", name: "Janakpur (Videha)", region: "ganges", lon: 85.925, lat: 26.73 },
  { id: "lumbini", name: "Lumbini", region: "ganges", lon: 83.276, lat: 27.484, start: "birthplace of the Buddha" },
  { id: "bodh-gaya", name: "Bodh Gaya", region: "ganges", lon: 84.991, lat: 24.696, start: "the Buddha's awakening" },
  { id: "sarnath", name: "Sarnath", region: "ganges", lon: 83.023, lat: 25.381, start: "the first teaching" },
  { id: "varanasi", name: "Varanasi", region: "ganges", lon: 83.01, lat: 25.318 },
  { id: "shravasti", name: "Shravasti", region: "ganges", lon: 82.05, lat: 27.52 },
  { id: "vaishali", name: "Vaishali", region: "ganges", lon: 85.13, lat: 25.988, start: "near Mahavira's birthplace, by tradition" },
  // the Yellow River
  { id: "luoyang", name: "Luoyang", region: "china", lon: 112.454, lat: 34.62 },
  { id: "qufu", name: "Qufu", region: "china", lon: 116.987, lat: 35.597, start: "Confucius' home town" },
  // Japan
  { id: "nara", name: "Nara", region: "japan", lon: 135.796, lat: 34.691 },
  { id: "ise", name: "Ise", region: "japan", lon: 136.725, lat: 34.455, start: "the Grand Shrine of Amaterasu" },
  { id: "izumo", name: "Izumo", region: "japan", lon: 132.685, lat: 35.402, start: "Izumo Taisha" },
  // the Maya highlands
  { id: "qumarkaj", name: "Q'umarkaj (Utatlán)", region: "maya", lon: -91.172, lat: 15.025 },
  { id: "chichicastenango", name: "Chichicastenango", region: "maya", lon: -91.111, lat: 14.943 },
  // Iceland and Karelia
  { id: "reykholt", name: "Reykholt", region: "iceland", lon: -21.292, lat: 64.665 },
  { id: "uhtua", name: "Uhtua (Kalevala)", region: "karelia", lon: 31.16, lat: 65.2 },
];

export const PLACE_BY_ID: Record<string, Place> = Object.fromEntries(PLACES.map((p) => [p.id, p]));
export const REGION_BY_ID: Record<string, Region> = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

/* ---------------- pins: a reading's place ---------------- */

/** 2 well established, 1 traditional, 0 approximate or unknown. */
export type Sure = 0 | 1 | 2;
export type Pin = { place: string; why: string; sure: Sure };
export const SURE_WORD = ["approximate", "by tradition", ""] as const;

const pin = (place: string, sure: Sure, why: string): Pin => ({ place, why, sure });

const HEBREW_BIBLE = pin("jerusalem", 2, "Judah's capital and Temple city, at the heart of the Hebrew Bible.");
const CHURCH = pin("jerusalem", 2, "Where Jesus died and rose, by the Gospels, and where the first church began (Acts 2).");
/** A New Testament book with no place of its own here. */
const NEW_TESTAMENT = pin("jerusalem", 0, "A book of the New Testament; shown at Jerusalem, where the church began. Its own place is not marked here.");
/** A book of the Apocrypha / Deuterocanon (in some Bibles, not the Hebrew Bible) with no place of its own here. */
const SECOND_TEMPLE = pin("jerusalem", 0, "A Jewish book of the Second Temple era, kept in many Christian Bibles; shown at Jerusalem. Its own place is not marked here.");
const NT_BOOKS = new Set("mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev".split(" "));
const OT_BOOKS = new Set(
  "gen exo lev num deu jos jdg rut 1sa 2sa 1ki 2ki 1ch 2ch ezr neh est job psa pro ecc sng isa jer lam ezk dan hos jol amo oba jon mic nam hab zep hag zec mal".split(" "),
);
const GOSPELS = pin("capernaum", 2, "Jesus' home in Galilee, where much of his teaching is set (Mark 2:1).");

/** A whole work's pin; `books` overrides it for a book with a place of its own. */
const WORKS: Record<string, { pin: Pin; books?: Record<string, Pin> }> = {
  tanakh: { pin: HEBREW_BIBLE },
  mishnah: { pin: pin("sepphoris", 1, "Rabbi Judah the Prince, who edited the Mishnah around 200 CE, lived and taught at Sepphoris in Galilee.") },
  bible: {
    pin: HEBREW_BIBLE,
    books: {
      mat: GOSPELS,
      mrk: GOSPELS,
      luk: GOSPELS,
      jhn: pin("ephesus", 1, "Early church tradition says John wrote his Gospel at Ephesus."),
      act: CHURCH,
      jas: pin("jerusalem", 1, "Traditionally by James, who led the church in Jerusalem."),
      heb: pin("jerusalem", 0, "The letter's author and first readers are not known; shown at Jerusalem, where the church began."),
      col: pin("colossae", 2, "Written to the church at Colossae, in what is now western Turkey (Colossians 1:2)."),
      rev: pin("patmos", 2, "John saw his visions \"in the isle that is called Patmos\" (Revelation 1:9)."),
      wis: pin("alexandria", 0, "Most scholars place it among the Greek-speaking Jews of Alexandria; the book does not say."),
    },
  },
  confessions: { pin: pin("hippo", 2, "Augustine wrote it as bishop of Hippo, in North Africa, around 397 to 400.") },
  quran: { pin: pin("mecca", 2, "Revealed to Muhammad in Mecca and later Medina, from about 610 to 632.") },
  "book-of-the-dead": { pin: pin("thebes", 2, "Many of its best-known papyri, such as the Papyrus of Ani, come from tombs at Thebes.") },
  ptahhotep: { pin: pin("memphis", 1, "Its sayings are given to Ptahhotep, vizier at the old capital of Memphis; when it was written is debated.") },
  "enuma-elish": { pin: pin("babylon", 2, "The creation epic of Babylon, recited at its New Year festival.") },
  gilgamesh: { pin: pin("uruk", 2, "Gilgamesh was king of Uruk; the epic opens and closes on its walls.") },
  "hidden-words": { pin: pin("baghdad", 2, "Bahá'u'lláh wrote the Hidden Words in Baghdad around 1857 to 1858, by tradition while walking beside the Tigris.") },
  gathas: {
    pin: pin(
      "balkh",
      0,
      "Where Zarathustra lived is not known: scholars place him on the eastern Iranian plateau or in Central Asia, and later tradition ties him to Balkh.",
    ),
  },
  vedas: { pin: pin("sapta-sindhu", 0, "Scholars place the Rig Veda's hymns in the land of the seven rivers, the Punjab, around 1500 to 1000 BCE.") },
  upanishads: {
    pin: pin("kuru-panchala", 0, "Scholars place the early Upanishads in the kingdoms of the upper Ganges plain; their exact places are not known."),
    books: {
      brihadaranyaka: pin("janakpur", 1, "Its great debates are set at the court of King Janaka of Videha, by tradition at Janakpur."),
    },
  },
  gita: { pin: pin("kurukshetra", 1, "The Gita is spoken on the battlefield of Kurukshetra, the traditional site north of Delhi.") },
  tipitaka: { pin: pin("sarnath", 2, "The Buddha first taught at Sarnath; the suttas are set across the kingdoms of the Ganges plain.") },
  dhammapada: { pin: pin("shravasti", 1, "Tradition sets most of the verses' stories at the Jetavana monastery in Shravasti.") },
  jaina: { pin: pin("vaishali", 1, "Mahavira was born at Kundagrama near Vaishali, by tradition, and taught across the Ganges plain.") },
  ggs: { pin: pin("amritsar", 2, "The Adi Granth was first installed in the Harmandir Sahib at Amritsar in 1604.") },
  "tao-te-ching": {
    pin: pin("luoyang", 1, "By tradition Laozi kept the archives of the Zhou court at Luoyang; little about him is certain."),
  },
  zohar: {
    pin: pin(
      "guadalajara",
      0,
      "Most historians think the Zohar was composed in Castile in the late 1200s, largely by Moses de León, who lived at Guadalajara; tradition gives its teaching to Rabbi Shimon bar Yochai of second-century Galilee.",
    ),
  },
  analects: { pin: pin("qufu", 2, "Confucius was from Qufu, in the state of Lu, where his family temple still stands.") },
  kojiki: { pin: pin("nara", 2, "Compiled at the court in Nara and presented to the Empress Genmei in 712.") },
  "popol-vuh-full": {
    pin: pin("qumarkaj", 2, "Q'umarkaj was the capital of the K'iche' Maya, whose lords the book honours; its only surviving copy was made at Chichicastenango."),
  },
  "prose-edda": { pin: pin("reykholt", 0, "Snorri Sturluson lived at his farm in Reykholt when he most likely wrote the Prose Edda, around 1220.") },
  kalevala: { pin: pin("uhtua", 2, "Elias Lönnrot gathered many of its songs from singers in Viena Karelia, around Uhtua.") },
  metamorphoses: { pin: pin("rome", 2, "Ovid finished the Metamorphoses in Rome, around 8 CE, before his exile.") },
  lucretius: { pin: pin("rome", 0, "Lucretius wrote in Latin for a Roman reader, Memmius; little is known of his life.") },
  enchiridion: { pin: pin("nicopolis", 2, "Epictetus taught at Nicopolis, in Epirus; his student Arrian wrote down the Handbook from his talks.") },
  meditations: {
    pin: pin("carnuntum", 2, "Marcus Aurelius wrote much of it on campaign by the Danube; a note between Books 2 and 3 reads \"At Carnuntum\"."),
  },
  masnavi: { pin: pin("konya", 2, "Rumi composed the Masnavi in Konya, dictating it to his student Husam al-Din, from about 1258.") },
  "songs-of-kabir": { pin: pin("varanasi", 1, "By tradition Kabir was a weaver of Varanasi, on the Ganges, in the 1400s.") },
  kural: { pin: pin("mylapore", 1, "By tradition Thiruvalluvar lived at Mylapore, now in Chennai; when and where the Kural was written is not known.") },
  nicomachean: { pin: pin("athens", 2, "Aristotle taught at his school in Athens, the Lyceum; scholars take the Ethics to come from his lectures there.") },
  apollodorus: { pin: pin("athens", 0, "The Library's author is unknown; it gathers myths told all over Greece, shown here at Athens.") },
};

/** By the tradition's name (the catalog's), for a work not listed above: where that tradition began. */
const TRADITIONS: Record<string, Pin> = (() => {
  const at = (place: string, where: string) => pin(place, 0, `Shown at ${where}. This text's own place is not marked here.`);
  return {
    Judaism: at("jerusalem", "Jerusalem, at the heart of Judaism's story"),
    Christianity: at("jerusalem", "Jerusalem, where Christianity began"),
    Islam: at("mecca", "Mecca, where Islam began"),
    Hinduism: at("kuru-panchala", "the upper Ganges plain, where scholars place Hinduism's early scriptures"),
    Buddhism: at("bodh-gaya", "Bodh Gaya, where the Buddha's awakening began Buddhism"),
    Jainism: at("vaishali", "Vaishali, near Mahavira's birthplace by tradition"),
    Sikhism: at("nankana", "Nankana Sahib, Guru Nanak's birthplace in the Punjab, where Sikhism began"),
    Confucianism: at("qufu", "Qufu, Confucius' home town"),
    "Taoism & Chinese Folk Religion": at("luoyang", "Luoyang, the Zhou capital, in whose time Taoism's early texts took shape"),
    Shinto: at("nara", "Nara, where Japan's oldest chronicles were compiled"),
    Zoroastrianism: at("balkh", "Balkh, which later tradition ties to Zarathustra"),
    "Bahá'í Faith": at("baghdad", "Baghdad, where Bahá'u'lláh declared his mission in 1863"),
    "Ancient Egypt & Near East": at("babylon", "Babylon, one centre of the ancient Near East"),
    "Greek & Roman Mythology": at("athens", "Athens, one centre of the Greek world"),
  };
})();

/** Medinan suras, by the standard Cairo (1924) order; the rest are Meccan. Scholars debate a few. */
const MEDINAN = new Set([2, 3, 4, 5, 8, 9, 13, 22, 24, 33, 47, 48, 49, 55, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 76, 98, 99, 110]);

/** The pin for a reading: its book's, its work's, else its tradition's. Null only for a tradition the map doesn't know. */
export function pinOf(work: string, book: string, chapter?: number, tradition?: string): Pin | null {
  if (work === "quran" && chapter) {
    return MEDINAN.has(chapter)
      ? pin("medina", 2, `Sura ${chapter} is from Medina, after the move there in 622 (by the standard Cairo order).`)
      : pin("mecca", 2, `Sura ${chapter} is from Mecca, before the move to Medina in 622 (by the standard Cairo order).`);
  }
  const w = WORKS[work];
  if (w && work === "bible" && !w.books?.[book]) return NT_BOOKS.has(book) ? NEW_TESTAMENT : OT_BOOKS.has(book) ? HEBREW_BIBLE : SECOND_TEMPLE;
  if (w) return w.books?.[book] ?? w.pin;
  return (tradition && TRADITIONS[tradition]) || null;
}

/** Every work the map has its own pin for (the tests check each is a real place in its region). */
export const PINNED_WORKS = Object.keys(WORKS);
export const allPins = (): Pin[] => [
  ...Object.values(WORKS).flatMap((w) => [w.pin, ...Object.values(w.books ?? {})]),
  ...Object.values(TRADITIONS),
];

/* ---------------- a path's stops ---------------- */

type ReadingLike = { label: string; tradition: string; parts: { work: string; book: string; chapter: number } };
type PathLike = { weeks: { days: { title: string; readings: ReadingLike[] }[] }[] };

/** One reading, placed. */
export type Placed = { label: string; tradition: string; pin: Pin; place: Place; region: Region };

export function placeReading(r: ReadingLike): Placed | null {
  const p = pinOf(r.parts.work, r.parts.book, r.parts.chapter, r.tradition);
  const place = p && PLACE_BY_ID[p.place];
  if (!p || !place) return null;
  return { label: r.label, tradition: r.tradition, pin: p, place, region: REGION_BY_ID[place.region] };
}

/** A lesson's places, each once, in the order its readings come. */
export function lessonPlaces(readings: ReadingLike[]): { place: Place; readings: Placed[] }[] {
  const out: { place: Place; readings: Placed[] }[] = [];
  for (const r of readings) {
    const x = placeReading(r);
    if (!x) continue;
    const at = out.find((o) => o.place.id === x.place.id);
    if (at) at.readings.push(x);
    else out.push({ place: x.place, readings: [x] });
  }
  return out;
}

/** A place on a path: the lessons (numbered from 1) that read something from it, and its traditions. */
export type Stop = { place: Place; lessons: number[]; traditions: string[]; /** each different reason once */ pins: Pin[] };

/** Every place a path visits, in the order the path first reaches it; and each lesson's first place (its "stop"). */
export function pathStops(path: PathLike): { stops: Stop[]; lessonStop: (string | null)[] } {
  const stops: Stop[] = [];
  const lessonStop: (string | null)[] = [];
  let n = 0;
  for (const w of path.weeks)
    for (const d of w.days) {
      n++;
      const here = lessonPlaces(d.readings);
      lessonStop.push(here[0]?.place.id ?? null);
      for (const h of here) {
        let s = stops.find((x) => x.place.id === h.place.id);
        if (!s) stops.push((s = { place: h.place, lessons: [], traditions: [], pins: [] }));
        if (!s.lessons.includes(n)) s.lessons.push(n);
        for (const r of h.readings) {
          if (!s.traditions.includes(r.tradition)) s.traditions.push(r.tradition);
          if (!s.pins.some((x) => x.why === r.pin.why)) s.pins.push(r.pin);
        }
      }
    }
  return { stops, lessonStop };
}

/* ---------------- boxes for zooming ---------------- */

export type Box = { x: number; y: number; w: number; h: number };

/** The box around some places, padded, at least `minW` wide, with the aspect `aspect` (w / h). */
export function fitPlaces(ps: { lon: number; lat: number }[], aspect: number, minW = 90): Box {
  if (!ps.length) return { x: 0, y: 0, w: GEO_W, h: GEO_H };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of ps) {
    const [x, y] = project(p.lon, p.lat);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const pad = Math.max(minW * 0.3, (x1 - x0) * 0.16, (y1 - y0) * 0.22);
  let w = Math.max(minW, x1 - x0 + pad * 2);
  let h = y1 - y0 + pad * 2;
  if (w / h < aspect) w = h * aspect;
  else h = w / aspect;
  return { x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h };
}

/** A box moved (and if need be shrunk, keeping its aspect) to stay inside the map, so no edge of the crop shows. */
export function insideMap(b: Box): Box {
  const k = Math.min(1, GEO_W / b.w, GEO_H / b.h);
  const w = b.w * k, h = b.h * k;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const x = Math.max(0, Math.min(GEO_W - w, cx - w / 2));
  const y = Math.max(0, Math.min(GEO_H - h, cy - h / 2));
  return { x, y, w, h };
}

/**
 * The detailed coastline's boxes (degrees): the regions the lesson maps zoom into, drawn from Natural Earth at a finer
 * level (public/study-map/detail.json). Outside them the world level (world.json) is enough.
 */
export const DETAIL_BOXES: BBox[] = [
  [24, 19, 50, 38.5], // Egypt and the Aegean to Mesopotamia: the Levant, the Hejaz, Patmos, Colossae
  [-6, 34, 24, 46], // Rome, Greece, North Africa
  [12, 46, 22, 50], // the Danube at Carnuntum
  [76, 8, 82, 14], // Tamil Nadu
  [66, 22, 90, 35.5], // the Punjab and the Ganges plain
  [106, 30, 123, 39], // the Yellow River
  [129, 31, 142, 38.5], // Japan
  [-94, 13, -87, 18.5], // the Maya highlands
  [-25, 62.8, -12.5, 67], // Iceland
  [20, 59, 37, 67.5], // Karelia
];

/** public/study-map/world.json and detail.json (scripts/build-study-geo.mts): SVG path data in map units. */
export type GeoFile = {
  /** Land to fill (closed rings). */
  land: string;
  /** The coastline to ink (open runs: no edges along a crop line). */
  coast: string;
  lakes: string;
  rivers: string;
  /** detail.json: its boxes in map units, for clipping and for masking the world level. */
  boxes?: Box[];
};

/** Sea and river names for the world view (degrees). */
export const SEA_LABELS: { n: string; lon: number; lat: number; k: "sea" | "ocean" | "river" }[] = [
  { n: "Atlantic Ocean", lon: -40, lat: 32, k: "ocean" },
  { n: "Pacific Ocean", lon: 146, lat: 22, k: "ocean" },
  { n: "Indian Ocean", lon: 72, lat: 6, k: "ocean" },
  { n: "Mediterranean Sea", lon: 18.5, lat: 34.2, k: "sea" },
  { n: "Arabian Sea", lon: 63, lat: 15, k: "sea" },
  { n: "Bay of Bengal", lon: 89, lat: 15, k: "sea" },
  { n: "Red Sea", lon: 38.4, lat: 20.3, k: "sea" },
  { n: "Persian Gulf", lon: 51.3, lat: 27.3, k: "sea" },
  { n: "Caspian Sea", lon: 50.5, lat: 41.5, k: "sea" },
  { n: "Black Sea", lon: 34, lat: 43.2, k: "sea" },
  { n: "Caribbean Sea", lon: -78, lat: 15, k: "sea" },
  { n: "Gulf of Mexico", lon: -90, lat: 25, k: "sea" },
  { n: "Nile", lon: 31.3, lat: 26.5, k: "river" },
  { n: "Euphrates", lon: 42.4, lat: 34.9, k: "river" },
  { n: "Tigris", lon: 44.2, lat: 35.1, k: "river" },
  { n: "Jordan", lon: 35.62, lat: 32.25, k: "river" },
  { n: "Indus", lon: 69.3, lat: 27.3, k: "river" },
  { n: "Ganges", lon: 84.5, lat: 25.45, k: "river" },
  { n: "Yellow River", lon: 115.5, lat: 36.4, k: "river" },
  { n: "Yangtze", lon: 113, lat: 30.1, k: "river" },
];
