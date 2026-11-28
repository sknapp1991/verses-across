/**
 * Beyond the Bible (Time and place, study lab): places from the lives and stories behind other scriptures on the site,
 * on a second map from Arabia to Bengal, and the regions shown on the Globe.
 *
 * Coordinates are compiled for this site from well-known public facts (where a city, temple or archaeological site
 * is), rounded to about a kilometre; no outside dataset copied. Each place says what its location rests on, and says
 * plainly when an identification is traditional or uncertain. Sets are listed in no order of importance.
 */
import { readHref } from "./catalog";

/** A plain equirectangular map like PROJ, squeezed east-west for 24° N. One unit is about a kilometre. */
export const BEYOND_PROJ = {
  bbox: [30, 4, 100, 40] as number[],
  k: 100,
  cos: Math.cos((24 * Math.PI) / 180),
};

export function beyondProject(lon: number, lat: number): [number, number] {
  return [Math.round((lon - BEYOND_PROJ.bbox[0]) * BEYOND_PROJ.k * BEYOND_PROJ.cos), Math.round((BEYOND_PROJ.bbox[3] - lat) * BEYOND_PROJ.k)];
}

export const BEYOND_SIZE = (() => {
  const [w, h] = beyondProject(BEYOND_PROJ.bbox[2], BEYOND_PROJ.bbox[1]);
  return { w, h };
})();

/** public/places/globe.json: Natural Earth 1:110m land rings as flat [lon, lat, lon, lat, …] lists. */
export type GlobeFile = { land: number[][] };

export type BeyondPlace = {
  id: string;
  n: string;
  lon: number;
  lat: number;
  /** 2 well established, 1 traditional identification, 0 uncertain or approximate. */
  c: 0 | 1 | 2;
  /** A wider area, so the dot is a rough centre. */
  a?: 1;
  /** What happened here, in one line. */
  note: string;
  /** What the location rests on. */
  basis: string;
  /** Passages on the site that mention it. */
  read?: { label: string; href: string }[];
};

export type BeyondSet = {
  id: string;
  title: string;
  short: string;
  intro: string;
  /** What to keep in mind about this set's places. */
  caution: string;
  places: BeyondPlace[];
  routes?: { id: string; label: string; pts: [number, number][] }[];
  /** On the globe: the rough centre of the set. */
  globe: [number, number];
};

export const BEYOND_SURE = ["Uncertain or approximate", "Traditional identification", "Well established"];

const quran = (ch: number, v: number) => ({
  label: `Quran ${ch}:${v}`,
  href: readHref({ work: "quran", book: "quran", chapter: ch }, ["pickthall"], String(v)),
});
const pali = (book: string, n: number, label: string) => ({ label, href: readHref({ work: "tipitaka", book, chapter: n }) });

export const BEYOND: BeyondSet[] = [
  {
    id: "buddha",
    title: "The Buddha's life",
    short: "The Buddha",
    intro:
      "Where the Buddha was born, awoke, first taught and passed away, and some of the towns where he often stayed, along the Ganges plain of north India and southern Nepal.",
    caution:
      "The main sites were identified in the 1800s from ancient pilgrims' accounts and inscriptions, such as Emperor Ashoka's pillar at Lumbini. Scholars date the Buddha's life to about the 5th century BCE, with some debate.",
    globe: [83.5, 26],
    places: [
      {
        id: "lumbini",
        n: "Lumbini",
        lon: 83.276,
        lat: 27.484,
        c: 2,
        note: "Where the Buddha was born, as Siddhattha Gotama.",
        basis: "UNESCO World Heritage site; an Ashokan pillar here names the birthplace.",
      },
      {
        id: "bodh-gaya",
        n: "Bodh Gaya",
        lon: 84.991,
        lat: 24.696,
        c: 2,
        note: "Where he sat under the Bodhi tree and awoke (Uruvelā in the Pali texts).",
        basis: "UNESCO World Heritage site (the Mahabodhi Temple).",
        read: [pali("mn", 26, "Middle Discourses 26: the noble search")],
      },
      {
        id: "sarnath",
        n: "Sarnath",
        lon: 83.023,
        lat: 25.381,
        c: 2,
        note: "The deer park near Varanasi (Isipatana) where he first taught.",
        basis: "Archaeological site with Ashokan remains and the Dhamek Stupa.",
        read: [pali("sn56", 11, "Linked Discourses 56.11: the first teaching")],
      },
      {
        id: "kushinagar",
        n: "Kushinagar",
        lon: 83.888,
        lat: 26.74,
        c: 2,
        note: "Kusinārā, where he passed away (the parinibbāna).",
        basis: "Archaeological identification from the 1800s, widely accepted.",
        read: [pali("dn", 16, "Long Discourses 16: the last days")],
      },
      {
        id: "rajgir",
        n: "Rajgir",
        lon: 85.421,
        lat: 25.027,
        c: 2,
        note: "Rājagaha, capital of Magadha; Vulture's Peak, where many talks are set.",
        basis: "A continuing town with ancient walls; widely agreed.",
        read: [pali("dn", 16, "Long Discourses 16, which opens here")],
      },
      {
        id: "vaishali",
        n: "Vaishali",
        lon: 85.13,
        lat: 25.988,
        c: 2,
        note: "Vesālī, a city he visited often, including on his last journey.",
        basis: "Archaeological site with an Ashokan pillar; widely agreed.",
        read: [pali("dn", 16, "Long Discourses 16")],
      },
      {
        id: "shravasti",
        n: "Shravasti",
        lon: 82.05,
        lat: 27.52,
        c: 2,
        note: "Sāvatthī and Jeta's Grove, where he spent many rainy seasons.",
        basis: "Archaeological site (Saheth-Maheth); widely agreed.",
        read: [pali("mn", 2, "Middle Discourses 2, set at Sāvatthī")],
      },
      {
        id: "sankassa",
        n: "Sankassa",
        lon: 79.27,
        lat: 27.333,
        c: 1,
        note: "Where, in later tradition, he came down after teaching in a heaven realm.",
        basis: "Traditional identification with the village of Sankisa; Ashokan remains.",
      },
    ],
  },
  {
    id: "quran",
    title: "The Quran's story",
    short: "The Quran",
    intro:
      "Places in the life of the Prophet Muhammad as Islamic tradition tells it: Mecca, the emigration (the Hijra, 622 CE) to Medina, and the battles of Badr and Uhud.",
    caution:
      "The Quran names Mecca, Medina (Yathrib), Badr and Hunayn, but most of the story is known from later histories and traditions. The Hijra line is the usual traditional route drawn roughly, not a surveyed path.",
    globe: [39.7, 23],
    places: [
      {
        id: "mecca",
        n: "Mecca",
        lon: 39.826,
        lat: 21.4225,
        c: 2,
        note: "The Prophet's birthplace and the Kaaba, which the Quran calls the first house of worship.",
        basis: "A continuing city; the Kaaba's site is not in doubt.",
        read: [quran(3, 96), quran(48, 24)],
      },
      {
        id: "thawr",
        n: "Cave of Thawr",
        lon: 39.85,
        lat: 21.377,
        c: 1,
        note: "Where the Prophet and Abu Bakr hid at the start of the Hijra, as tradition tells it.",
        basis: "Traditional identification (Jabal Thawr, south of Mecca).",
        read: [quran(9, 40)],
      },
      {
        id: "medina",
        n: "Medina",
        lon: 39.611,
        lat: 24.467,
        c: 2,
        note: "Yathrib, where he settled after the Hijra; his mosque and tomb are here.",
        basis: "A continuing city.",
        read: [quran(33, 13), quran(9, 101)],
      },
      {
        id: "badr",
        n: "Badr",
        lon: 38.775,
        lat: 23.735,
        c: 2,
        note: "The first major battle, in 624 CE.",
        basis: "The town of Badr keeps the name; the battlefield beside it is traditional.",
        read: [quran(3, 123)],
      },
      {
        id: "uhud",
        n: "Mount Uhud",
        lon: 39.613,
        lat: 24.503,
        c: 2,
        note: "The battle of 625 CE, just north of Medina.",
        basis: "A named mountain. Quran 3:121 and the verses after it are usually read as about this battle.",
        read: [quran(3, 121)],
      },
      {
        id: "taif",
        n: "Ta'if",
        lon: 40.416,
        lat: 21.27,
        c: 2,
        note: "The town in the hills where he went to preach before the Hijra and was turned away.",
        basis: "A continuing city. The Quran doesn't name it; the visit is from the histories.",
      },
      {
        id: "jerusalem",
        n: "Jerusalem",
        lon: 35.236,
        lat: 31.776,
        c: 1,
        note: "The Night Journey: tradition identifies the Quran's \"Far Distant Place of Worship\" with al-Aqsa in Jerusalem.",
        basis: "Traditional identification (the Quran doesn't name the city).",
        read: [quran(17, 1)],
      },
    ],
    routes: [
      {
        id: "hijra",
        label: "The Hijra (traditional route, approximate)",
        pts: [
          [39.826, 21.4225],
          [39.85, 21.377],
          [39.45, 21.62],
          [39.1, 22.1],
          [39.05, 22.75],
          [39.0, 23.4],
          [39.3, 24.0],
          [39.617, 24.44],
          [39.611, 24.467],
        ],
      },
    ],
  },
  {
    id: "gita",
    title: "The Bhagavad Gita and the Mahabharata",
    short: "Gita and Mahabharata",
    intro:
      "The Gita is a conversation on the battlefield of Kurukshetra at the heart of the Mahabharata. These are the places the epic's story turns on, as Indian tradition places them.",
    caution:
      "These are traditional identifications. Excavations at some of these sites found old settlements, but historians debate how far the epic reflects real events and when.",
    globe: [76.5, 26.5],
    places: [
      {
        id: "kurukshetra",
        n: "Kurukshetra",
        lon: 76.837,
        lat: 29.964,
        c: 1,
        note: "The field of the great battle, where Krishna speaks the Gita to Arjuna.",
        basis: "Traditional identification, long a place of pilgrimage (the Gita opens by naming it).",
        read: [{ label: "Bhagavad Gita 1", href: readHref({ work: "gita", book: "gita", chapter: 1 }) }],
      },
      {
        id: "hastinapura",
        n: "Hastinapura",
        lon: 78.01,
        lat: 29.16,
        c: 1,
        note: "The Kuru capital, home of both the Pandavas and the Kauravas.",
        basis: "Traditional identification with an excavated mound near Meerut.",
        read: [{ label: "Mahabharata, Adi Parva", href: readHref({ work: "mahabharata", book: "mbh1", chapter: 1 }) }],
      },
      {
        id: "indraprastha",
        n: "Indraprastha",
        lon: 77.244,
        lat: 28.61,
        c: 0,
        note: "The Pandavas' city; tradition places it in what is now Delhi.",
        basis: "Traditional, often linked with the Purana Qila; uncertain.",
      },
      {
        id: "dwarka",
        n: "Dwarka",
        lon: 68.967,
        lat: 22.238,
        c: 0,
        note: "Krishna's city by the sea.",
        basis: "Traditional identification with today's Dwarka on the Gujarat coast; uncertain.",
      },
    ],
  },
  {
    id: "nanak",
    title: "Guru Nanak's journeys",
    short: "Guru Nanak",
    intro:
      "Guru Nanak (1469 to 1539), the first Sikh Guru, whose hymns open the Guru Granth Sahib. Sikh tradition tells of four long journeys (the udasis) to the east, south, north and west.",
    caution:
      "His birthplace, Sultanpur Lodhi and Kartarpur are well established. The journeys come from the janamsakhis, life stories written down after his time; their routes are drawn here only roughly and the far destinations are traditional.",
    globe: [75, 28],
    places: [
      {
        id: "talwandi",
        n: "Nankana Sahib (Talwandi)",
        lon: 73.707,
        lat: 31.45,
        c: 2,
        note: "Where Guru Nanak was born in 1469.",
        basis: "A continuing town (Gurdwara Janam Asthan).",
        read: [{ label: "Japji, his best-known hymn", href: readHref({ work: "ggs", book: "opening-banis-japji-so-dar-sohila", chapter: 1 }) }],
      },
      {
        id: "sultanpur",
        n: "Sultanpur Lodhi",
        lon: 75.196,
        lat: 31.215,
        c: 2,
        note: "Where he worked as a young man and, as tradition tells, had his calling at the Bein river.",
        basis: "A continuing town; the calling is from the tradition.",
      },
      {
        id: "kartarpur",
        n: "Kartarpur",
        lon: 75.018,
        lat: 32.087,
        c: 2,
        note: "The town he founded and lived in for his last years; he died here in 1539.",
        basis: "A continuing site (Gurdwara Darbar Sahib Kartarpur).",
      },
      {
        id: "haridwar",
        n: "Haridwar",
        lon: 78.164,
        lat: 29.946,
        c: 1,
        note: "A stop on the first (east) journey in the janamsakhis.",
        basis: "A continuing city; the visit is from the tradition.",
      },
      {
        id: "varanasi",
        n: "Varanasi",
        lon: 83.0,
        lat: 25.318,
        c: 1,
        note: "A stop on the first (east) journey in the janamsakhis.",
        basis: "A continuing city; the visit is from the tradition.",
      },
      {
        id: "kamrup",
        n: "Kamrup (Assam)",
        lon: 91.74,
        lat: 26.15,
        c: 0,
        a: 1,
        note: "A stop on the first (east) journey in the janamsakhis.",
        basis: "A wide region, so the dot is a rough centre; the visit is from the tradition.",
      },
      {
        id: "puri",
        n: "Puri",
        lon: 85.818,
        lat: 19.805,
        c: 1,
        note: "A stop on the first (east) journey in the janamsakhis, at the Jagannath temple.",
        basis: "A continuing city; the visit is from the tradition.",
      },
      {
        id: "lanka",
        n: "Sri Lanka",
        lon: 80.7,
        lat: 7.9,
        c: 0,
        a: 1,
        note: "The goal of the second (south) journey in the janamsakhis.",
        basis: "The visit is from the tradition; where exactly on the island is uncertain, so the dot is a rough centre.",
      },
      {
        id: "kailash",
        n: "Mount Kailash",
        lon: 81.312,
        lat: 31.067,
        c: 0,
        note: "The third (north) journey in the janamsakhis goes to the Himalaya, to the Sumer mountain of the stories.",
        basis: "A real mountain; its identification with Sumer and the visit are from the tradition, so uncertain.",
      },
      {
        id: "nanak-mecca",
        n: "Mecca",
        lon: 39.826,
        lat: 21.4225,
        c: 1,
        note: "A stop on the fourth (west) journey in the janamsakhis.",
        basis: "A continuing city; the visit is from the tradition.",
      },
      {
        id: "baghdad",
        n: "Baghdad",
        lon: 44.366,
        lat: 33.315,
        c: 1,
        note: "A stop on the fourth (west) journey in the janamsakhis.",
        basis: "A continuing city; the visit is from the tradition (an old inscription there is often linked to it).",
      },
    ],
    routes: [
      {
        id: "east",
        label: "East (approximate)",
        pts: [
          [75.196, 31.215],
          [78.164, 29.946],
          [83.0, 25.318],
          [88.0, 25.0],
          [91.74, 26.15],
          [88.5, 22.5],
          [85.818, 19.805],
          [82.5, 23.0],
          [78.0, 27.5],
          [75.196, 31.215],
        ],
      },
      {
        id: "south",
        label: "South (approximate)",
        pts: [
          [75.196, 31.215],
          [75.8, 26.9],
          [73.0, 19.0],
          [77.5, 13.0],
          [79.3, 9.3],
          [80.7, 7.9],
        ],
      },
      {
        id: "north",
        label: "North (approximate)",
        pts: [
          [75.196, 31.215],
          [77.2, 31.8],
          [79.5, 31.5],
          [81.312, 31.067],
        ],
      },
      {
        id: "west",
        label: "West (approximate)",
        pts: [
          [73.707, 31.45],
          [67.0, 27.5],
          [60.0, 25.5],
          [50.0, 25.0],
          [39.826, 21.4225],
          [44.366, 33.315],
          [58.0, 35.0],
          [69.0, 34.5],
          [75.018, 32.087],
        ],
      },
    ],
  },
];

/** Regions on the globe: where the site's scriptures come from (rough centres). `set` opens a Beyond the Bible set. */
/** side: put the label on the left (Punjab, so it never sits on North India). */
export const GLOBE_REGIONS: { id: string; label: string; works: string; lon: number; lat: number; set?: string; side?: "left" }[] = [
  { id: "bible", label: "Bible lands", works: "Bible, Tanakh, Mishnah, Talmud", lon: 35.5, lat: 31.5 },
  { id: "arabia", label: "Arabia", works: "Quran, Hadith", lon: 39.7, lat: 23, set: "quran" },
  { id: "ganges", label: "Ganges plain", works: "Pali Canon, Dhammapada", lon: 84, lat: 25.8, set: "buddha" },
  { id: "kuru", label: "North India", works: "Bhagavad Gita, Mahabharata, Vedas, Upanishads", lon: 78, lat: 27.8, set: "gita" },
  { id: "punjab", label: "Punjab", works: "Guru Granth Sahib", lon: 74.5, lat: 31.4, set: "nanak", side: "left" },
  { id: "iran", label: "Iran", works: "Avesta (Gathas, Yasna)", lon: 56, lat: 33 },
  { id: "china", label: "China", works: "Analects, Tao Te Ching, Zhuangzi, I Ching", lon: 115, lat: 35 },
  { id: "japan", label: "Japan", works: "Kojiki, Nihongi", lon: 135.8, lat: 34.7 },
  { id: "maya", label: "Maya lands", works: "Popol Vuh", lon: -91, lat: 15 },
  { id: "iceland", label: "Iceland", works: "Eddas", lon: -19, lat: 64.9 },
  { id: "yoruba", label: "Yorubaland", works: "Yoruba stories", lon: 4.5, lat: 7.6 },
];
