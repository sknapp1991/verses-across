/**
 * Genealogies: deep research for the private lab (my brother's ask, hub 5b66eaa8). Read by
 * src/components/genealogies-view.tsx.
 *
 * Adam to Noah and Shem to Abram with every age, Cain's line, the Table of Nations, the patriarchs and the twelve
 * tribes (birth order, tribe lists, census numbers, land), the line of David, the kings of Judah, the priests and high
 * priests, Jesus' two genealogies side by side, 1 Chronicles 1-9, the lists of returnees in Ezra 2 and Nehemiah 7, why
 * genealogies mattered, and every stated lifespan.
 *
 * A reference is a short string like covenants.ts: "gen 5:3", "gen 5:3-5", "jos 13-19". Book ids are the site's own.
 * Every age, number and quoted phrase was checked against the KJV on disk (public/texts/bible/kjv) with a throwaway
 * script on Nov 30; the sums (years after creation, census and returnee totals) are computed, not typed. People with
 * a character profile carry its id (src/lib/characters.ts). Views are attributed and never ranked.
 */
import { readHref, type BookRef } from "./catalog";

export type Ref = string;
/** A line of text with the passages it leans on. */
export type Line = { t: string; refs?: Ref[] };
export type View = { who: string; t: string; refs?: Ref[] };
/** A person: the KJV spelling, a character profile id if there is one, a short note. */
export type Person = { n: string; id?: string; note?: string; refs?: Ref[] };

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", lev: "Lev", num: "Num", deu: "Deut", jos: "Josh", jdg: "Judg", rut: "Ruth", "1sa": "1 Sam",
  "2sa": "2 Sam", "1ki": "1 Kgs", "2ki": "2 Kgs", "1ch": "1 Chr", "2ch": "2 Chr", ezr: "Ezra", neh: "Neh", job: "Job",
  psa: "Ps", jer: "Jer", lam: "Lam", amo: "Amos", hag: "Hag", zec: "Zech", mat: "Matt", luk: "Luke", jhn: "John",
  act: "Acts", rom: "Rom", "1ti": "1 Tim", tit: "Titus", heb: "Heb", rev: "Rev",
};

export type Parsed = { book: string; chapter: number; verse?: number; endChapter?: number; endVerse?: number };

/** "neh 7:6-73" → its parts; null if it isn't one. */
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

/** "Neh 7:6-73". */
export function refLabel(ref: Ref): string {
  const [b, rest] = ref.split(" ");
  return `${ABBR[b] ?? b} ${rest ?? ""}`.trim();
}

/** The reader's address for a reference (the chapter, at its first verse). */
export function refHref(ref: Ref): string {
  const p = parseRef(ref);
  if (!p) return "#";
  const r: BookRef = { work: "bible", book: p.book, chapter: p.chapter };
  return readHref(r, undefined, p.verse ? String(p.verse) : undefined);
}

/* ---------------- 1 and 4: Adam to Noah, Shem to Abram ---------------- */

/**
 * One generation with its ages, as Genesis gives them. `at`: the father's age when the named son was born; `after`:
 * the years he lived after; `total`: all his years. `refs`: the verses for at, after and total (in that order).
 * `computed` names the numbers the text doesn't state (they're worked out from the others).
 */
export type AgeRow = {
  n: string;
  id?: string;
  son: string;
  at: number;
  after: number;
  total: number;
  refs: [Ref, Ref, Ref];
  computed?: ("after" | "total")[];
  note?: string;
};

export const ADAM_TO_NOAH: AgeRow[] = [
  { n: "Adam", id: "adam", son: "Seth", at: 130, after: 800, total: 930, refs: ["gen 5:3", "gen 5:4", "gen 5:5"], note: "\"In his own likeness, after his image\"." },
  { n: "Seth", son: "Enos", at: 105, after: 807, total: 912, refs: ["gen 5:6", "gen 5:7", "gen 5:8"], note: "In Seth's son's days \"began men to call upon the name of the LORD\" (Gen 4:26)." },
  { n: "Enos", son: "Cainan", at: 90, after: 815, total: 905, refs: ["gen 5:9", "gen 5:10", "gen 5:11"] },
  { n: "Cainan", son: "Mahalaleel", at: 70, after: 840, total: 910, refs: ["gen 5:12", "gen 5:13", "gen 5:14"] },
  { n: "Mahalaleel", son: "Jared", at: 65, after: 830, total: 895, refs: ["gen 5:15", "gen 5:16", "gen 5:17"] },
  { n: "Jared", son: "Enoch", at: 162, after: 800, total: 962, refs: ["gen 5:18", "gen 5:19", "gen 5:20"] },
  { n: "Enoch", son: "Methuselah", at: 65, after: 300, total: 365, refs: ["gen 5:21", "gen 5:22", "gen 5:23"], note: "The only one without \"and he died\": \"he was not; for God took him\" (5:24). His 365 years match the days of a solar year, which many readers have noticed." },
  { n: "Methuselah", son: "Lamech", at: 187, after: 782, total: 969, refs: ["gen 5:25", "gen 5:26", "gen 5:27"], note: "The longest life in the Bible. By these numbers he dies in the year of the flood; the text doesn't say how." },
  { n: "Lamech", son: "Noah", at: 182, after: 595, total: 777, refs: ["gen 5:28", "gen 5:30", "gen 5:31"], note: "Not the Lamech of Cain's line. He names Noah: \"This same shall comfort us\" (5:29)." },
  {
    n: "Noah",
    id: "noah",
    son: "Shem, Ham and Japheth",
    at: 500,
    after: 450,
    total: 950,
    refs: ["gen 5:32", "gen 9:28", "gen 9:29"],
    computed: ["after"],
    note: "Genesis 5:32 gives 500 for the three sons together; he was 600 at the flood (7:6) and lived 350 years after it (9:28). The 450 after his sons is worked out.",
  },
];

export const SHEM_TO_ABRAM: AgeRow[] = [
  { n: "Shem", son: "Arphaxad", at: 100, after: 500, total: 600, refs: ["gen 11:10", "gen 11:11", "gen 11:11"], computed: ["total"], note: "\"Two years after the flood\" (11:10), so Shem was born when Noah was 502." },
  { n: "Arphaxad", son: "Salah", at: 35, after: 403, total: 438, refs: ["gen 11:12", "gen 11:13", "gen 11:13"], computed: ["total"], note: "Luke 3:36 puts a Cainan between Arphaxad and Sala (see below)." },
  { n: "Salah", son: "Eber", at: 30, after: 403, total: 433, refs: ["gen 11:14", "gen 11:15", "gen 11:15"], computed: ["total"] },
  { n: "Eber", son: "Peleg", at: 34, after: 430, total: 464, refs: ["gen 11:16", "gen 11:17", "gen 11:17"], computed: ["total"], note: "Shem is \"the father of all the children of Eber\" (10:21); the name is often linked with \"Hebrew\"." },
  { n: "Peleg", son: "Reu", at: 30, after: 209, total: 239, refs: ["gen 11:18", "gen 11:19", "gen 11:19"], computed: ["total"], note: "\"In his days was the earth divided\" (10:25): read as the scattering at Babel, or a division of the land." },
  { n: "Reu", son: "Serug", at: 32, after: 207, total: 239, refs: ["gen 11:20", "gen 11:21", "gen 11:21"], computed: ["total"] },
  { n: "Serug", son: "Nahor", at: 30, after: 200, total: 230, refs: ["gen 11:22", "gen 11:23", "gen 11:23"], computed: ["total"] },
  { n: "Nahor", son: "Terah", at: 29, after: 119, total: 148, refs: ["gen 11:24", "gen 11:25", "gen 11:25"], computed: ["total"] },
  {
    n: "Terah",
    son: "Abram, Nahor and Haran",
    at: 70,
    after: 135,
    total: 205,
    refs: ["gen 11:26", "gen 11:32", "gen 11:32"],
    computed: ["after"],
    note: "Genesis 11 states no \"after\" years for Terah, only his total (11:32). Abram left Haran at 75 (12:4) after Terah died (Acts 7:4), so many chronologies (Ussher's among them) put Abram's birth at Terah's 130th year, not his 70th.",
  },
];

/** Years after creation, by the Masoretic numbers the KJV follows: when each was born and died, and the flood. */
export type LifeBar = { n: string; id?: string; born: number; died: number; note?: string };
export function lifeBars(): { bars: LifeBar[]; flood: number } {
  const bars: LifeBar[] = [];
  let born = 0;
  for (const r of ADAM_TO_NOAH) {
    bars.push({ n: r.n, id: r.id, born, died: born + r.total });
    if (r.n !== "Noah") born += r.at;
  }
  const noahBorn = born;
  const flood = noahBorn + 600; // Gen 7:6
  born = noahBorn + 502; // Shem: 100 years old two years after the flood (Gen 11:10)
  for (const r of SHEM_TO_ABRAM) {
    bars.push({ n: r.n, id: r.id, born, died: born + r.total });
    born += r.at;
  }
  bars.push({ n: "Abram (Abraham)", id: "abraham", born, died: born + 175, note: "Born in Terah's 70th year here; 60 years later if Terah was 130 (see the note on Terah)." });
  return { bars, flood };
}

export const AGES_NOTES: Line[] = [
  {
    t: "These are the Masoretic (Hebrew) numbers, which the KJV follows: 1,656 years from Adam's creation to the flood. The Greek Septuagint gives most of the fathers 100 more years before the son is born (Adam 230 rather than 130), about 2,242 years in all; the Samaritan Pentateuch gives 1,307. Both differ again in Genesis 11, and the Septuagint adds a Cainan there.",
  },
  {
    t: "Read literally, the lists make a chronology: Archbishop James Ussher (1650) dated creation to 4004 BC from them, and the Hebrew calendar still counts its years from creation (the year 5787 began in September 2026), following the rabbinic chronology Seder Olam.",
  },
  {
    t: "Other readers take the ages differently. Some see deliberate number patterns (Enoch's 365, Lamech's 777) and read them as honour or symbol rather than arithmetic. Some note that a Mesopotamian king list gives the kings before its flood reigns of many thousands of years, and see Genesis answering that world with far shorter, human lives. Some think \"begat\" can skip generations, as Matthew's list does, so the sums are not a full timeline. Many Jewish and Christian readers take the ages as plain years.",
  },
  {
    t: "By these numbers Methuselah dies in the flood year. A rabbinic tradition (Talmud, Sanhedrin 108b, on Gen 7:10; Rashi on Gen 7:4) reads the \"seven days\" before the rain as mourning for him.",
    refs: ["gen 7:10"],
  },
  {
    t: "By the same numbers Shem outlives Abraham (if Abram was born in Terah's 70th year). Jewish tradition, in the Targums and the Talmud (Nedarim 32b), identifies Shem with Melchizedek, the priest-king who blessed Abram.",
    refs: ["gen 14:18-20"],
  },
];

export const CAINAN_NOTE: Line = {
  t: "Luke 3:36 lists \"Cainan\" between Arphaxad and Sala, a name not in Genesis 11 or 1 Chronicles 1:24 in the Hebrew text. The Septuagint has him in Genesis 11 (with 130 years), and Luke follows the Greek list. Some think a copyist repeated the earlier Cainan (Luke 3:37); some early manuscripts of Luke lack him; others take the Greek list as preserving a real name.",
  refs: ["luk 3:36", "gen 11:12", "1ch 1:24"],
};

/* ---------------- 2: Cain's line ---------------- */

export const CAIN_LINE: Person[] = [
  { n: "Adam and Eve", id: "adam", refs: ["gen 4:1"] },
  { n: "Cain", id: "cain", note: "He builds a city and names it after his son.", refs: ["gen 4:17"] },
  { n: "Enoch", note: "The city's name. Not the Enoch who walked with God.", refs: ["gen 4:17"] },
  { n: "Irad", refs: ["gen 4:18"] },
  { n: "Mehujael", refs: ["gen 4:18"] },
  { n: "Methusael", refs: ["gen 4:18"] },
  { n: "Lamech", note: "The first man named with two wives, Adah and Zillah, and the boast \"seventy and sevenfold\".", refs: ["gen 4:19", "gen 4:23-24"] },
];

export const LAMECH_CHILDREN: { n: string; mother: string; q: string; ref: Ref; daughter?: boolean }[] = [
  { n: "Jabal", mother: "Adah", q: "the father of such as dwell in tents, and of such as have cattle", ref: "gen 4:20" },
  { n: "Jubal", mother: "Adah", q: "the father of all such as handle the harp and organ", ref: "gen 4:21" },
  { n: "Tubal-cain", mother: "Zillah", q: "an instructer of every artificer in brass and iron", ref: "gen 4:22" },
  { n: "Naamah", mother: "Zillah", q: "the sister of Tubal-cain was Naamah", ref: "gen 4:22", daughter: true },
];

export const CAIN_NOTES: Line[] = [
  { t: "Cain's line brings the first city, herding, music and metalwork, and ends with Lamech's song of revenge. Seth's line follows at once with \"then began men to call upon the name of the LORD\".", refs: ["gen 4:23-26"] },
  {
    t: "The two lists share or echo names: Enoch and Enos, Irad and Jared, Mehujael and Mahalaleel, Methusael and Methuselah, Lamech in both. Many scholars think they grew from one older list; many traditional readers see two lines deliberately set side by side, one building without God and one calling on him.",
  },
  { t: "No ages are given for Cain's line, and it stops before the flood.", refs: ["gen 4:17-24"] },
];

/* ---------------- 3: the Table of Nations ---------------- */

/**
 * One name in Genesis 10. `of`: the father's name in this list. `who`: what it is commonly proposed to be (always
 * hedged). `place`: an OpenBible id in public/places/index.json where the map can put it (approximate).
 */
export type Nation = { n: string; of: string; son: "japheth" | "ham" | "shem"; ref: Ref; who: string; place?: string };

export const NATIONS: Nation[] = [
  // Japheth (Gen 10:2-5)
  { n: "Gomer", of: "Japheth", son: "japheth", ref: "gen 10:2", who: "Usually the Cimmerians (Assyrian Gimirri), horsemen from north of the Black Sea who reached Anatolia.", place: "a80bf37/gomer" },
  { n: "Magog", of: "Japheth", son: "japheth", ref: "gen 10:2", who: "Uncertain. Josephus said the Scythians; others suggest Lydia. Ezekiel 38:2 speaks of \"Gog, the land of Magog\".", place: "ae3d487/magog" },
  { n: "Madai", of: "Japheth", son: "japheth", ref: "gen 10:2", who: "The Medes of north-western Iran (widely agreed: the same word is \"Media\" elsewhere).", place: "ad2fadf/media" },
  { n: "Javan", of: "Japheth", son: "japheth", ref: "gen 10:2", who: "The Ionians, the Greeks (widely agreed; the Hebrew of Daniel 8:21 has Javan where the KJV says \"Grecia\").", place: "a116c5c/javan" },
  { n: "Tubal", of: "Japheth", son: "japheth", ref: "gen 10:2", who: "Often Tabal, a land in central Anatolia in Assyrian records.", place: "aaaaead/tubal" },
  { n: "Meshech", of: "Japheth", son: "japheth", ref: "gen 10:2", who: "Often the Mushki of Anatolia, linked with the Phrygians.", place: "a5f9092/meshech" },
  { n: "Tiras", of: "Japheth", son: "japheth", ref: "gen 10:2", who: "Uncertain: Josephus said the Thracians; some suggest a sea people (the Tursha)." },
  { n: "Ashkenaz", of: "Gomer", son: "japheth", ref: "gen 10:3", who: "Often the Ashkuza, the Scythians of Assyrian texts. Much later, medieval Jews used the name for Germany.", place: "aec9225/ashkenaz" },
  { n: "Riphath", of: "Gomer", son: "japheth", ref: "gen 10:3", who: "Unknown (Diphath in the Hebrew of 1 Chr 1:6)." },
  { n: "Togarmah", of: "Gomer", son: "japheth", ref: "gen 10:3", who: "Often Tegarama in eastern Anatolia; Armenian tradition traces itself to him.", place: "a263e60/beth-togarmah" },
  { n: "Elishah", of: "Javan", son: "japheth", ref: "gen 10:4", who: "Often Alashiya, an old name for Cyprus or part of it; others suggest Sicily or southern Italy.", place: "a71d65f/elishah" },
  { n: "Tarshish", of: "Javan", son: "japheth", ref: "gen 10:4", who: "A far western port: often Tartessus in Spain; Sardinia and Tarsus have been suggested.", place: "a5f43dd/tarshish-1" },
  { n: "Kittim", of: "Javan", son: "japheth", ref: "gen 10:4", who: "Kition on Cyprus; later used for western peoples (Dan 11:30), and for the Romans in the Dead Sea Scrolls.", place: "aeb46a8/kittim" },
  { n: "Dodanim", of: "Javan", son: "japheth", ref: "gen 10:4", who: "Often Rhodes: 1 Chronicles 1:7 in Hebrew reads Rodanim (the d and r look alike in Hebrew)." },
  // Ham (Gen 10:6-20)
  { n: "Cush", of: "Ham", son: "ham", ref: "gen 10:6", who: "Kush, the Nile lands south of Egypt (Nubia, today's Sudan); the KJV often says \"Ethiopia\".", place: "ac5a1ec/cush-1" },
  { n: "Mizraim", of: "Ham", son: "ham", ref: "gen 10:6", who: "Egypt (the Hebrew name for Egypt).", place: "af301ca/egypt" },
  { n: "Phut", of: "Ham", son: "ham", ref: "gen 10:6", who: "Usually Libya, west of Egypt; some suggest Punt on the Red Sea.", place: "ad0520f/put" },
  { n: "Canaan", of: "Ham", son: "ham", ref: "gen 10:6", who: "The land west of the Jordan and the coast of Lebanon (its borders in 10:19).", place: "a581f0c/canaan" },
  { n: "Seba", of: "Cush", son: "ham", ref: "gen 10:7", who: "Uncertain: Africa or Arabia (Josephus placed it at Meroe)." },
  { n: "Havilah", of: "Cush", son: "ham", ref: "gen 10:7", who: "Somewhere in Arabia (also a son of Joktan, 10:29)." },
  { n: "Sabtah", of: "Cush", son: "ham", ref: "gen 10:7", who: "Arabia, uncertain." },
  { n: "Raamah", of: "Cush", son: "ham", ref: "gen 10:7", who: "Arabia, uncertain (a trading people in Ezek 27:22)." },
  { n: "Sabtecha", of: "Cush", son: "ham", ref: "gen 10:7", who: "Unknown." },
  { n: "Sheba", of: "Raamah", son: "ham", ref: "gen 10:7", who: "Saba in today's Yemen, the queen of Sheba's land (another Sheba is a son of Joktan).", place: "a81ab85/sheba-1" },
  { n: "Dedan", of: "Raamah", son: "ham", ref: "gen 10:7", who: "An oasis in north-western Arabia (al-Ula), known from inscriptions.", place: "a3a2a75/dedan" },
  { n: "Nimrod", of: "Cush", son: "ham", ref: "gen 10:8", who: "\"A mighty hunter before the LORD\": \"the beginning of his kingdom was Babel, and Erech, and Accad, and Calneh, in the land of Shinar\" (Erech is Uruk); from that land came Nineveh and Calah. No sure historical match: Sargon of Akkad, Tukulti-Ninurta I and others have been proposed.", place: "ab8fdbc/babel" },
  { n: "Ludim", of: "Mizraim", son: "ham", ref: "gen 10:13", who: "Uncertain (perhaps a people near Egypt; not the same as Shem's Lud)." },
  { n: "Anamim", of: "Mizraim", son: "ham", ref: "gen 10:13", who: "Unknown." },
  { n: "Lehabim", of: "Mizraim", son: "ham", ref: "gen 10:13", who: "Often the Libyans." },
  { n: "Naphtuhim", of: "Mizraim", son: "ham", ref: "gen 10:13", who: "Perhaps Lower (northern) Egypt; uncertain." },
  { n: "Pathrusim", of: "Mizraim", son: "ham", ref: "gen 10:14", who: "The people of Pathros, Upper (southern) Egypt.", place: "aab30ec/pathros" },
  { n: "Casluhim", of: "Mizraim", son: "ham", ref: "gen 10:14", who: "Unknown; \"out of whom came Philistim\", the Philistines." },
  { n: "Caphtorim", of: "Mizraim", son: "ham", ref: "gen 10:14", who: "Caphtor is usually Crete; Amos 9:7 brings the Philistines \"from Caphtor\".", place: "a329990/caphtor" },
  { n: "Sidon", of: "Canaan", son: "ham", ref: "gen 10:15", who: "\"His firstborn\": the Phoenician port city of Sidon.", place: "a98e4d7/sidon" },
  { n: "Heth", of: "Canaan", son: "ham", ref: "gen 10:15", who: "The \"sons of Heth\", Hittites of Abraham's Hebron; how they relate to the great Hittite empire of Anatolia is debated." },
  { n: "the Jebusite", of: "Canaan", son: "ham", ref: "gen 10:16", who: "The people of Jebus, Jerusalem.", place: "a403c45/jebus" },
  { n: "the Amorite", of: "Canaan", son: "ham", ref: "gen 10:16", who: "The Amurru, \"westerners\" of Syria and Canaan, known across the ancient Near East." },
  { n: "the Girgasite", of: "Canaan", son: "ham", ref: "gen 10:16", who: "Unknown." },
  { n: "the Hivite", of: "Canaan", son: "ham", ref: "gen 10:17", who: "Peoples of the hill country (Shechem, Gibeon); some link them with the Hurrians." },
  { n: "the Arkite", of: "Canaan", son: "ham", ref: "gen 10:17", who: "Arqa (Tell Arqa) in northern Lebanon." },
  { n: "the Sinite", of: "Canaan", son: "ham", ref: "gen 10:17", who: "Probably near Arqa; uncertain." },
  { n: "the Arvadite", of: "Canaan", son: "ham", ref: "gen 10:18", who: "The island city of Arvad (Arwad) off Syria.", place: "afbf1b5/arvad" },
  { n: "the Zemarite", of: "Canaan", son: "ham", ref: "gen 10:18", who: "Often Sumur on the Syrian coast." },
  { n: "the Hamathite", of: "Canaan", son: "ham", ref: "gen 10:18", who: "Hamath (Hama) on the Orontes in Syria.", place: "ac62cbc/hamath-1" },
  // Shem (Gen 10:21-31)
  { n: "Elam", of: "Shem", son: "shem", ref: "gen 10:22", who: "Elam in south-western Iran, around Susa (widely agreed).", place: "a7e3a59/elam" },
  { n: "Asshur", of: "Shem", son: "shem", ref: "gen 10:22", who: "Assyria, on the upper Tigris (widely agreed).", place: "a874951/asshur" },
  { n: "Arphaxad", of: "Shem", son: "shem", ref: "gen 10:22", who: "Uncertain; Abraham's ancestor. Some link the name with Chaldea or with Arrapha (near Kirkuk)." },
  { n: "Lud", of: "Shem", son: "shem", ref: "gen 10:22", who: "Often Lydia in western Anatolia; uncertain.", place: "a38776a/lud-1" },
  { n: "Aram", of: "Shem", son: "shem", ref: "gen 10:22", who: "The Arameans of Syria and upper Mesopotamia (the KJV often says \"Syria\").", place: "a3e66cd/aram" },
  { n: "Uz", of: "Aram", son: "shem", ref: "gen 10:23", who: "Job's land; Lamentations 4:21 links it with Edom. Uncertain.", place: "a324c4d/uz" },
  { n: "Hul", of: "Aram", son: "shem", ref: "gen 10:23", who: "Unknown." },
  { n: "Gether", of: "Aram", son: "shem", ref: "gen 10:23", who: "Unknown." },
  { n: "Mash", of: "Aram", son: "shem", ref: "gen 10:23", who: "Unknown (Meshech in 1 Chr 1:17)." },
  { n: "Salah", of: "Arphaxad", son: "shem", ref: "gen 10:24", who: "Abraham's ancestor (Gen 11:12-15)." },
  { n: "Eber", of: "Salah", son: "shem", ref: "gen 10:24", who: "Abraham's ancestor; the name is often linked with \"Hebrew\"." },
  { n: "Peleg", of: "Eber", son: "shem", ref: "gen 10:25", who: "\"Division\": \"in his days was the earth divided\". Abraham's ancestor." },
  { n: "Joktan", of: "Eber", son: "shem", ref: "gen 10:25", who: "Father of thirteen peoples, most of them placed in southern Arabia; Arab tradition knows him as Qahtan." },
  { n: "Almodad", of: "Joktan", son: "shem", ref: "gen 10:26", who: "Southern Arabia, unknown." },
  { n: "Sheleph", of: "Joktan", son: "shem", ref: "gen 10:26", who: "Southern Arabia (a Yemeni tribal name has been compared)." },
  { n: "Hazarmaveth", of: "Joktan", son: "shem", ref: "gen 10:26", who: "Hadramaut in southern Arabia (widely agreed)." },
  { n: "Jerah", of: "Joktan", son: "shem", ref: "gen 10:26", who: "Southern Arabia, unknown." },
  { n: "Hadoram", of: "Joktan", son: "shem", ref: "gen 10:27", who: "Southern Arabia, unknown." },
  { n: "Uzal", of: "Joktan", son: "shem", ref: "gen 10:27", who: "Arab tradition says the old name of Sanaa in Yemen." },
  { n: "Diklah", of: "Joktan", son: "shem", ref: "gen 10:27", who: "Unknown (the word means \"palm grove\")." },
  { n: "Obal", of: "Joktan", son: "shem", ref: "gen 10:28", who: "Southern Arabia, unknown (Ebal in 1 Chr 1:22)." },
  { n: "Abimael", of: "Joktan", son: "shem", ref: "gen 10:28", who: "Southern Arabia, unknown." },
  { n: "Sheba", of: "Joktan", son: "shem", ref: "gen 10:28", who: "Saba in Yemen again (Raamah's son shares the name)." },
  { n: "Ophir", of: "Joktan", son: "shem", ref: "gen 10:29", who: "The land of gold of Solomon's ships; Arabia, East Africa and India have all been proposed.", place: "a104820/ophir" },
  { n: "Havilah", of: "Joktan", son: "shem", ref: "gen 10:29", who: "Arabia (the name also appears under Cush, 10:7)." },
  { n: "Jobab", of: "Joktan", son: "shem", ref: "gen 10:29", who: "Unknown." },
];

export const NATIONS_NOTES: Line[] = [
  {
    t: "Counting each name once (Nimrod in, the Philistines in their brackets out) gives seventy, the number Jewish tradition gives the nations of the world. The Greek Septuagint's list is a little longer and is often counted as 72.",
    refs: ["gen 10:32"],
  },
  { t: "The list is arranged \"after their families, after their tongues, in their lands\": by language, land and politics as much as by descent. Canaan, for example, stands under Ham, though its language is close to Hebrew.", refs: ["gen 10:5", "gen 10:20", "gen 10:31"] },
  { t: "Shem comes last though he is Abraham's ancestor, so the story can go straight on to his line in chapter 11. Babel (11:1-9) is told after the list it explains.", refs: ["gen 10:21", "gen 11:9"] },
  { t: "The identifications are proposals from ancient writers (Josephus, Antiquities 1.6) and from names found in Assyrian, Egyptian and other records. Most are uncertain; the map dots show where the site's place data puts each name, not borders." },
  { t: "Through history the table was used to sort peoples into races, and \"the curse of Ham\" (really a curse on Canaan, Gen 9:25) was misused to justify slavery. Jewish and Christian scholars today reject that reading.", refs: ["gen 9:25"] },
];

/** The places Nimrod founded or that came from his land (Gen 10:10-12), for the map. */
export const NIMROD_CITIES: { n: string; place: string; ref: Ref }[] = [
  { n: "Erech (Uruk)", place: "a5db1a6/erech", ref: "gen 10:10" },
  { n: "Accad", place: "a8b7a6b/accad", ref: "gen 10:10" },
  { n: "Nineveh", place: "a70fd5d/nineveh", ref: "gen 10:11" },
  { n: "Calah (Nimrud)", place: "ae1f807/calah", ref: "gen 10:11" },
];

/* ---------------- 5: the patriarchs and the twelve tribes ---------------- */

export const PATRIARCHS: Line[] = [
  { t: "Terah begat Abram, Nahor and Haran; Haran begat Lot, and died in Ur before his father.", refs: ["gen 11:27-28"] },
  { t: "Abraham's sons: Ishmael by Hagar, Isaac by Sarah, and six by Keturah (Zimran, Jokshan, Medan, Midian, Ishbak, Shuah).", refs: ["gen 16:15", "gen 21:2-3", "gen 25:1-2"] },
  { t: "Ishmael's twelve sons became \"twelve princes according to their nations\", beginning with Nebajoth and Kedar.", refs: ["gen 25:13-16"] },
  { t: "Isaac's twins: Esau first, then Jacob holding his heel. Esau \"is Edom\", and his line fills Genesis 36.", refs: ["gen 25:25-26", "gen 36:1"] },
  { t: "Jacob, renamed Israel, had twelve sons and a daughter, Dinah, by four mothers: seventy souls of his house came into Egypt.", refs: ["gen 32:28", "gen 35:22-26", "gen 46:27"] },
];

export const PATRIARCH_IDS: [string, string][] = [
  ["Abraham", "abraham"],
  ["Sarah", "sarah"],
  ["Hagar", "hagar"],
  ["Ishmael", "ishmael"],
  ["Lot", "lot"],
  ["Isaac", "isaac"],
  ["Rebekah", "rebekah"],
  ["Esau", "esau"],
  ["Jacob", "jacob"],
  ["Leah", "leah"],
  ["Rachel", "rachel"],
  ["Joseph", "joseph"],
  ["Judah", "judah"],
];

export type Mother = "Leah" | "Bilhah" | "Zilpah" | "Rachel";
/** Jacob's children in the order of their births, with the reason given for each name (quoted from the KJV). */
export const JACOB_CHILDREN: { n: string; id?: string; mother: Mother; q: string; ref: Ref; daughter?: boolean }[] = [
  { n: "Reuben", mother: "Leah", q: "Surely the LORD hath looked upon my affliction", ref: "gen 29:32" },
  { n: "Simeon", mother: "Leah", q: "the LORD hath heard that I was hated", ref: "gen 29:33" },
  { n: "Levi", mother: "Leah", q: "Now this time will my husband be joined unto me", ref: "gen 29:34" },
  { n: "Judah", id: "judah", mother: "Leah", q: "Now will I praise the LORD", ref: "gen 29:35" },
  { n: "Dan", mother: "Bilhah", q: "God hath judged me", ref: "gen 30:6" },
  { n: "Naphtali", mother: "Bilhah", q: "With great wrestlings have I wrestled with my sister", ref: "gen 30:8" },
  { n: "Gad", mother: "Zilpah", q: "A troop cometh", ref: "gen 30:11" },
  { n: "Asher", mother: "Zilpah", q: "Happy am I", ref: "gen 30:13" },
  { n: "Issachar", mother: "Leah", q: "God hath given me my hire", ref: "gen 30:18" },
  { n: "Zebulun", mother: "Leah", q: "God hath endued me with a good dowry", ref: "gen 30:20" },
  { n: "Dinah", mother: "Leah", q: "afterwards she bare a daughter", ref: "gen 30:21", daughter: true },
  { n: "Joseph", id: "joseph", mother: "Rachel", q: "The LORD shall add to me another son", ref: "gen 30:24" },
  { n: "Benjamin", mother: "Rachel", q: "she called his name Ben-oni: but his father called him Benjamin", ref: "gen 35:18" },
];

export const MOTHERS: { n: Mother; id?: string; t: string; ref: Ref }[] = [
  { n: "Leah", id: "leah", t: "Jacob's first wife: six sons and Dinah.", ref: "gen 35:23" },
  { n: "Rachel", id: "rachel", t: "The wife he loved: Joseph and Benjamin. She died giving birth to Benjamin.", ref: "gen 35:24" },
  { n: "Bilhah", t: "Rachel's handmaid: Dan and Naphtali.", ref: "gen 35:25" },
  { n: "Zilpah", t: "Leah's handmaid: Gad and Asher.", ref: "gen 35:26" },
];

export const JOSEPH_SONS: Line[] = [
  { t: "Joseph's sons by Asenath in Egypt: Manasseh (\"God ... hath made me forget all my toil\") and Ephraim (\"God hath caused me to be fruitful\").", refs: ["gen 41:50-52"] },
  { t: "Jacob adopts them as his own: \"as Reuben and Simeon, they shall be mine\", and sets the younger, Ephraim, before Manasseh.", refs: ["gen 48:5", "gen 48:20"] },
  { t: "So Joseph becomes two tribes, Reuben's birthright passes to Joseph's sons, and the count stays at twelve once Levi, the priestly tribe, receives no land.", refs: ["jos 14:4", "1ch 5:1-2", "jos 13:33"] },
];

/** One list of the tribes: where it is and who is in it, in its own order. */
export type TribeList = { id: string; label: string; ref: Ref; order: string[]; note: string };

/** The names used in the comparison (KJV spellings in Revelation differ: Juda, Aser, Nepthalim, Manasses, Zabulon). */
export const TRIBE_NAMES = ["Reuben", "Simeon", "Levi", "Judah", "Dan", "Naphtali", "Gad", "Asher", "Issachar", "Zebulun", "Joseph", "Ephraim", "Manasseh", "Benjamin"];

export const TRIBE_LISTS: TribeList[] = [
  { id: "birth", label: "Births", ref: "gen 29:32-30:24", order: ["Reuben", "Simeon", "Levi", "Judah", "Dan", "Naphtali", "Gad", "Asher", "Issachar", "Zebulun", "Joseph", "Benjamin"], note: "Benjamin is born later, in Canaan (35:18)." },
  { id: "gen49", label: "Gen 49", ref: "gen 49:3-27", order: ["Reuben", "Simeon", "Levi", "Judah", "Zebulun", "Issachar", "Dan", "Gad", "Asher", "Naphtali", "Joseph", "Benjamin"], note: "Jacob's blessings: Leah's sons, the handmaids' sons, then Rachel's. \"All these are the twelve tribes of Israel\" (49:28)." },
  { id: "num1", label: "Num 1", ref: "num 1:20-43", order: ["Reuben", "Simeon", "Gad", "Judah", "Issachar", "Zebulun", "Ephraim", "Manasseh", "Benjamin", "Dan", "Asher", "Naphtali"], note: "The first census. Levi is not counted (1:47-49); Joseph counts twice, as Ephraim and Manasseh." },
  { id: "num26", label: "Num 26", ref: "num 26:5-50", order: ["Reuben", "Simeon", "Gad", "Judah", "Issachar", "Zebulun", "Manasseh", "Ephraim", "Benjamin", "Dan", "Asher", "Naphtali"], note: "The second census, a generation later; now Manasseh comes before Ephraim. Levi is counted apart (26:62)." },
  { id: "deu33", label: "Deut 33", ref: "deu 33:6-24", order: ["Reuben", "Judah", "Levi", "Benjamin", "Joseph", "Zebulun", "Issachar", "Gad", "Dan", "Naphtali", "Asher"], note: "Moses' blessing. Simeon is missing; Joseph's blessing names Ephraim's and Manasseh's thousands (33:17)." },
  { id: "rev7", label: "Rev 7", ref: "rev 7:4-8", order: ["Judah", "Reuben", "Gad", "Asher", "Naphtali", "Manasseh", "Simeon", "Levi", "Issachar", "Zebulun", "Joseph", "Benjamin"], note: "Twelve thousand sealed from each, 144,000. Judah comes first; Dan and Ephraim are missing; Levi, Joseph and Manasseh are all named." },
];

export const DAN_NOTE: View[] = [
  { who: "Idolatry", t: "Dan set up a graven image and kept its own priests (Judg 18:30), and Jeroboam put a golden calf at Dan (1 Kgs 12:29). Many read the omission in Revelation as judgement on that.", refs: ["jdg 18:30", "1ki 12:29"] },
  { who: "Irenaeus (2nd century)", t: "Suggested the Antichrist would come from Dan, citing Jeremiah 8:16 (\"from Dan\"); later writers repeated the idea.", refs: ["jer 8:16"] },
  { who: "Making room", t: "With Levi included and Joseph and Manasseh both named, one name has to go to keep twelve; Ephraim is also absent, perhaps counted under Joseph." },
  { who: "A different list", t: "Some think John used a list from his own day, or that the list is symbolic of the whole people of God, so its make-up is not meant to be pressed." },
];

/** The two censuses (men of twenty and over, able to go to war). */
export const CENSUS: { tribe: string; n1: number; r1: Ref; n26: number; r26: Ref }[] = [
  { tribe: "Reuben", n1: 46500, r1: "num 1:21", n26: 43730, r26: "num 26:7" },
  { tribe: "Simeon", n1: 59300, r1: "num 1:23", n26: 22200, r26: "num 26:14" },
  { tribe: "Gad", n1: 45650, r1: "num 1:25", n26: 40500, r26: "num 26:18" },
  { tribe: "Judah", n1: 74600, r1: "num 1:27", n26: 76500, r26: "num 26:22" },
  { tribe: "Issachar", n1: 54400, r1: "num 1:29", n26: 64300, r26: "num 26:25" },
  { tribe: "Zebulun", n1: 57400, r1: "num 1:31", n26: 60500, r26: "num 26:27" },
  { tribe: "Ephraim", n1: 40500, r1: "num 1:33", n26: 32500, r26: "num 26:37" },
  { tribe: "Manasseh", n1: 32200, r1: "num 1:35", n26: 52700, r26: "num 26:34" },
  { tribe: "Benjamin", n1: 35400, r1: "num 1:37", n26: 45600, r26: "num 26:41" },
  { tribe: "Dan", n1: 62700, r1: "num 1:39", n26: 64400, r26: "num 26:43" },
  { tribe: "Asher", n1: 41500, r1: "num 1:41", n26: 53400, r26: "num 26:47" },
  { tribe: "Naphtali", n1: 53400, r1: "num 1:43", n26: 45400, r26: "num 26:50" },
];
/** The totals the text itself gives (the script checks the rows add up to them). */
export const CENSUS_TOTALS = { n1: 603550, r1: "num 1:46", n26: 601730, r26: "num 26:51", levites: 23000, rLevites: "num 26:62" };

/**
 * The land (Josh 13-19). `town`: one town the allotment names, as a map marker (not a capital, not a border).
 * `place`: its OpenBible id in public/places/index.json.
 */
export const ALLOTMENTS: { tribe: string; refs: Ref[]; town: string; townRef: Ref; place: string; t: string }[] = [
  { tribe: "Reuben", refs: ["jos 13:15-23"], town: "Dibon", townRef: "jos 13:17", place: "a0d784a/dibon-1", t: "East of the Dead Sea, given by Moses: the plain from the Arnon to Heshbon." },
  { tribe: "Gad", refs: ["jos 13:24-28"], town: "Jazer", townRef: "jos 13:25", place: "a095b6e/jazer", t: "East of the Jordan: Jazer, the cities of Gilead, half the land of Ammon." },
  { tribe: "Manasseh (east)", refs: ["jos 13:29-31"], town: "Edrei", townRef: "jos 13:31", place: "aaa6f7a/edrei-1", t: "Half the tribe east of the Jordan: Bashan, Og's old kingdom, and half of Gilead, for Machir's sons." },
  { tribe: "Judah", refs: ["jos 15:1-63"], town: "Hebron", townRef: "jos 15:54", place: "a85151a/hebron", t: "The largest lot, from Edom's border to Jerusalem's hills; Judah could not drive out the Jebusites (15:63)." },
  { tribe: "Ephraim", refs: ["jos 16:5-10"], town: "Tappuah", townRef: "jos 16:8", place: "a03be2e/tappuah-1", t: "The central hills north of Benjamin, with some cities inside Manasseh's land (16:9)." },
  { tribe: "Manasseh (west)", refs: ["jos 17:1-13"], town: "Shechem", townRef: "jos 17:7", place: "adf74d4/shechem", t: "The northern hills to the Jezreel valley; Zelophehad's daughters receive land among their brothers (17:3-6)." },
  { tribe: "Benjamin", refs: ["jos 18:11-28"], town: "Jericho", townRef: "jos 18:21", place: "a231f80/jericho-1", t: "A narrow lot between Judah and Joseph, including Jericho and \"Jebusi, which is Jerusalem\" (18:28)." },
  { tribe: "Simeon", refs: ["jos 19:1-9"], town: "Beer-sheba", townRef: "jos 19:2", place: "ad2f6c2/beersheba-1", t: "Inside Judah's land, \"for the part of the children of Judah was too much for them\" (19:9)." },
  { tribe: "Zebulun", refs: ["jos 19:10-16"], town: "Gittah-hepher", townRef: "jos 19:13", place: "ac51cec/gath-hepher", t: "Lower Galilee; Gath-hepher was later the prophet Jonah's home (2 Kgs 14:25)." },
  { tribe: "Issachar", refs: ["jos 19:17-23"], town: "Jezreel", townRef: "jos 19:18", place: "ae0bf4a/jezreel-2", t: "The fertile Jezreel valley and its edges." },
  { tribe: "Asher", refs: ["jos 19:24-31"], town: "Achzib", townRef: "jos 19:29", place: "ad0d82f/achzib-2", t: "The northern coast, reaching toward Tyre and Sidon." },
  { tribe: "Naphtali", refs: ["jos 19:32-39"], town: "Kedesh", townRef: "jos 19:37", place: "a662eed/kedesh-5", t: "Upper Galilee, west of the Sea of Galilee and the upper Jordan." },
  { tribe: "Dan", refs: ["jos 19:40-48"], town: "Zorah", townRef: "jos 19:41", place: "a08174b/zorah", t: "First on the slopes west of Benjamin (Samson's Zorah); the coast was \"too little for them\", so they took Leshem in the far north and called it Dan (19:47; Judg 18:29)." },
];

export const LEVI_LAND: Line = {
  t: "Levi received no territory: \"the LORD God of Israel was their inheritance\". Instead the Levites got forty-eight cities with their pasture lands, scattered through the other tribes.",
  refs: ["jos 13:33", "jos 21:41"],
};

/* ---------------- 6: David, the kings of Judah, the priests ---------------- */

export const RUTH_LINE: Person[] = [
  { n: "Pharez", note: "Judah's son by Tamar, the twin of \"How hast thou broken forth?\"", refs: ["gen 38:29", "rut 4:18"] },
  { n: "Hezron", refs: ["rut 4:18"] },
  { n: "Ram", note: "\"Aram\" in Matthew and Luke (KJV).", refs: ["rut 4:19"] },
  { n: "Amminadab", note: "His daughter Elisheba married Aaron (Ex 6:23).", refs: ["rut 4:19", "exo 6:23"] },
  { n: "Nahshon", note: "Prince of Judah in the wilderness.", refs: ["rut 4:20", "num 1:7"] },
  { n: "Salmon", note: "Matthew names his wife as Rahab (\"Booz of Rachab\").", refs: ["rut 4:20", "mat 1:5"] },
  { n: "Boaz", id: "boaz", note: "Married Ruth the Moabitess.", refs: ["rut 4:21", "rut 4:13"] },
  { n: "Obed", note: "\"There is a son born to Naomi\".", refs: ["rut 4:21", "rut 4:17"] },
  { n: "Jesse", refs: ["rut 4:22"] },
  { n: "David", id: "david", note: "The seventh son of Jesse in 1 Chronicles 2:15.", refs: ["rut 4:22", "1ch 2:15"] },
];

export const RUTH_NOTES: Line[] = [
  { t: "Ten generations from Pharez to David, the same names as 1 Chronicles 2:5-15. The book that began with a famine and three funerals ends with a king's family tree.", refs: ["rut 4:18-22", "1ch 2:5-15"] },
  { t: "Only about four generations (Salmon to David) span the time from Joshua to Saul, so many think the list skips names, as ancient genealogies often did." },
];

/**
 * The kings of Judah after the split. `age`: age when he began to reign, `reign`: how long, both as the text says.
 * `from`: the year he began (BCE) in one widely used reckoning (Edwin Thiele's, with co-regencies), approximate.
 */
export type King = { n: string; id?: string; also?: string; age?: number; reign: string; months?: boolean; years: number; ref: Ref; from: number; note?: string; refs?: Ref[] };

export const UNITED: King[] = [
  { n: "David", id: "david", age: 30, reign: "40 years", years: 40, ref: "2sa 5:4", from: 1010, note: "Seven and a half years in Hebron over Judah, 33 in Jerusalem over all Israel and Judah (2 Sam 5:5).", refs: ["2sa 5:5"] },
  { n: "Solomon", id: "solomon", reign: "40 years", years: 40, ref: "1ki 11:42", from: 970, note: "After him the kingdom split: ten tribes followed Jeroboam." },
];

export const KINGS_OF_JUDAH: King[] = [
  { n: "Rehoboam", id: "rehoboam", age: 41, reign: "17 years", years: 17, ref: "1ki 14:21", from: 931 },
  { n: "Abijam", also: "Abijah; Abia in Matthew", reign: "3 years", years: 3, ref: "1ki 15:2", from: 913 },
  { n: "Asa", reign: "41 years", years: 41, ref: "1ki 15:10", from: 911 },
  { n: "Jehoshaphat", also: "Josaphat", age: 35, reign: "25 years", years: 25, ref: "1ki 22:42", from: 872 },
  { n: "Jehoram", also: "Joram", age: 32, reign: "8 years", years: 8, ref: "2ki 8:17", from: 853 },
  { n: "Ahaziah", age: 22, reign: "1 year", years: 1, ref: "2ki 8:26", from: 841, note: "2 Chronicles 22:2 in the Hebrew and the KJV says \"forty and two years old\"; many take 22 as right and 42 as a copying slip.", refs: ["2ch 22:2"] },
  { n: "Athaliah (queen)", reign: "6 years", years: 6, ref: "2ki 11:3", from: 841, note: "Of Ahab's house (his daughter, 2 Kgs 8:18); she seized the throne and killed the royal heirs, all but the baby Joash. Not of David's line." },
  { n: "Joash", also: "Jehoash", age: 7, reign: "40 years", years: 40, ref: "2ki 12:1", from: 835, note: "His age is in 2 Kings 11:21.", refs: ["2ki 11:21"] },
  { n: "Amaziah", age: 25, reign: "29 years", years: 29, ref: "2ki 14:2", from: 796 },
  { n: "Azariah", also: "Uzziah; Ozias in Matthew", age: 16, reign: "52 years", years: 52, ref: "2ki 15:2", from: 792, refs: ["2ch 26:1"] },
  { n: "Jotham", also: "Joatham", age: 25, reign: "16 years", years: 16, ref: "2ki 15:33", from: 750 },
  { n: "Ahaz", also: "Achaz", age: 20, reign: "16 years", years: 16, ref: "2ki 16:2", from: 735 },
  { n: "Hezekiah", id: "hezekiah", also: "Ezekias", age: 25, reign: "29 years", years: 29, ref: "2ki 18:2", from: 716 },
  { n: "Manasseh", also: "Manasses", age: 12, reign: "55 years", years: 55, ref: "2ki 21:1", from: 697, note: "The longest reign of any king of Judah or Israel." },
  { n: "Amon", age: 22, reign: "2 years", years: 2, ref: "2ki 21:19", from: 643 },
  { n: "Josiah", id: "josiah", also: "Josias", age: 8, reign: "31 years", years: 31, ref: "2ki 22:1", from: 641 },
  { n: "Jehoahaz", age: 23, reign: "3 months", months: true, years: 0.25, ref: "2ki 23:31", from: 609 },
  { n: "Jehoiakim", also: "Eliakim", age: 25, reign: "11 years", years: 11, ref: "2ki 23:36", from: 609, note: "Pharaoh made him king and changed his name from Eliakim (2 Kgs 23:34).", refs: ["2ki 23:34"] },
  { n: "Jehoiachin", also: "Jeconiah, Coniah; Jechonias in Matthew", age: 18, reign: "3 months", months: true, years: 0.25, ref: "2ki 24:8", from: 598, note: "2 Chronicles 36:9 says eight years old, and \"three months and ten days\". Taken to Babylon.", refs: ["2ch 36:9"] },
  { n: "Zedekiah", age: 21, reign: "11 years", years: 11, ref: "2ki 24:18", from: 597, note: "Josiah's son, Jehoiachin's uncle. Jerusalem fell in 587 or 586 BCE." },
];

/** Levi's family: 1 Chronicles 6:1-3. */
export const LEVI_FAMILY: Line[] = [
  { t: "Levi's three sons, Gershon, Kohath and Merari, gave the three Levite clans who carried the tabernacle.", refs: ["1ch 6:1", "num 3:17"] },
  { t: "Kohath's sons: Amram, Izhar, Hebron and Uzziel. Amram's children: Aaron, Moses and Miriam.", refs: ["1ch 6:2-3", "exo 6:20"] },
  { t: "Aaron's sons: Nadab and Abihu (who died offering \"strange fire\"), Eleazar and Ithamar. The priesthood ran through Eleazar and Ithamar.", refs: ["1ch 6:3", "lev 10:1-2", "1ch 24:2"] },
  { t: "David's singers came from all three clans: Heman (Kohath), Asaph (Gershon) and Ethan (Merari).", refs: ["1ch 6:33", "1ch 6:39", "1ch 6:44"] },
];

/** Aaron to the exile through Eleazar: 1 Chronicles 6:3-15. */
export const PRIESTS: Person[] = [
  { n: "Aaron", id: "aaron", refs: ["1ch 6:3"] },
  { n: "Eleazar", refs: ["1ch 6:4"], note: "High priest after Aaron (Num 20:28)." },
  { n: "Phinehas", refs: ["1ch 6:4"], note: "Given \"the covenant of an everlasting priesthood\" (Num 25:13)." },
  { n: "Abishua", refs: ["1ch 6:4"] },
  { n: "Bukki", refs: ["1ch 6:5"] },
  { n: "Uzzi", refs: ["1ch 6:5"] },
  { n: "Zerahiah", refs: ["1ch 6:6"] },
  { n: "Meraioth", refs: ["1ch 6:6"] },
  { n: "Amariah", refs: ["1ch 6:7"] },
  { n: "Ahitub", refs: ["1ch 6:7"] },
  { n: "Zadok", refs: ["1ch 6:8"], note: "David's priest; Solomon put him \"in the room of Abiathar\" (1 Kgs 2:35)." },
  { n: "Ahimaaz", refs: ["1ch 6:8"] },
  { n: "Azariah", refs: ["1ch 6:9"] },
  { n: "Johanan", refs: ["1ch 6:9"] },
  { n: "Azariah", refs: ["1ch 6:10"], note: "\"He it is that executed the priest's office in the temple that Solomon built\"." },
  { n: "Amariah", refs: ["1ch 6:11"] },
  { n: "Ahitub", refs: ["1ch 6:11"] },
  { n: "Zadok", refs: ["1ch 6:12"] },
  { n: "Shallum", refs: ["1ch 6:12"] },
  { n: "Hilkiah", refs: ["1ch 6:13"], note: "Found the book of the law in Josiah's day (2 Kgs 22:8)." },
  { n: "Azariah", refs: ["1ch 6:13"] },
  { n: "Seraiah", refs: ["1ch 6:14"], note: "\"The chief priest\", executed by the Babylonians at Riblah (2 Kgs 25:18-21)." },
  { n: "Jehozadak", refs: ["1ch 6:14-15"], note: "\"Went into captivity\"; father of Jeshua (Joshua), the high priest of the return." },
];

export const PRIEST_NOTES: Line[] = [
  { t: "Ezra's own line in Ezra 7:1-5 runs back through the same names to Aaron but skips six of them (Amariah to Johanan), a sign that ancient lists could shorten freely.", refs: ["ezr 7:1-5"] },
  { t: "Several high priests of the narratives are not in this list: Eli and his house at Shiloh, Ahimelech and Abiathar (of Ithamar's line, in David's day), Jehoiada who crowned Joash, the Azariah who stood up to Uzziah, and Urijah who built Ahaz's altar. It is a line of descent, not a list of office-holders.", refs: ["1sa 1:9", "1sa 22:20", "1ch 24:3", "2ki 11:4", "2ch 26:17", "2ki 16:11"] },
];

/** High priests after the exile (Neh 12:10-11) and in the Gospels. */
export const AFTER_EXILE_PRIESTS: Person[] = [
  { n: "Jeshua (Joshua), son of Jozadak", refs: ["ezr 3:2", "hag 1:1", "zec 3:1"], note: "With Zerubbabel he rebuilt the altar and the temple." },
  { n: "Joiakim", refs: ["neh 12:10"] },
  { n: "Eliashib", refs: ["neh 12:10", "neh 3:1"], note: "Rebuilt the sheep gate in Nehemiah's day." },
  { n: "Joiada", refs: ["neh 12:10"] },
  { n: "Jonathan", refs: ["neh 12:11"] },
  { n: "Jaddua", refs: ["neh 12:11"], note: "Josephus says he was high priest when Alexander the Great came (Antiquities 11.8)." },
  { n: "Annas and Caiaphas", id: "caiaphas", refs: ["luk 3:2", "jhn 18:13"], note: "In the Gospels: Annas, and his son-in-law Caiaphas \"the high priest that same year\". By then Rome and Herod appointed the high priests." },
];

/* ---------------- 7: Jesus' genealogies ---------------- */

/** Matthew 1:2-16, in order (KJV spellings). */
export const MATTHEW: string[] = [
  "Abraham", "Isaac", "Jacob", "Judas", "Phares", "Esrom", "Aram", "Aminadab", "Naasson", "Salmon", "Booz", "Obed", "Jesse", "David",
  "Solomon", "Roboam", "Abia", "Asa", "Josaphat", "Joram", "Ozias", "Joatham", "Achaz", "Ezekias", "Manasses", "Amon", "Josias", "Jechonias",
  "Salathiel", "Zorobabel", "Abiud", "Eliakim", "Azor", "Sadoc", "Achim", "Eliud", "Eleazar", "Matthan", "Jacob", "Joseph", "Jesus",
];

/** Luke 3:23-38, from Jesus back to God (KJV spellings). */
export const LUKE: string[] = [
  "Jesus", "Joseph", "Heli", "Matthat", "Levi", "Melchi", "Janna", "Joseph", "Mattathias", "Amos", "Naum", "Esli", "Nagge", "Maath",
  "Mattathias", "Semei", "Joseph", "Juda", "Joanna", "Rhesa", "Zorobabel", "Salathiel", "Neri", "Melchi", "Addi", "Cosam", "Elmodam",
  "Er", "Jose", "Eliezer", "Jorim", "Matthat", "Levi", "Simeon", "Juda", "Joseph", "Jonan", "Eliakim", "Melea", "Menan", "Mattatha",
  "Nathan", "David", "Jesse", "Obed", "Booz", "Salmon", "Naasson", "Aminadab", "Aram", "Esrom", "Phares", "Juda", "Jacob", "Isaac",
  "Abraham", "Thara", "Nachor", "Saruch", "Ragau", "Phalec", "Heber", "Sala", "Cainan", "Arphaxad", "Sem", "Noe", "Lamech", "Mathusala",
  "Enoch", "Jared", "Maleleel", "Cainan", "Enos", "Seth", "Adam", "God",
];

/**
 * The two lists side by side, in stretches. `matt` and `luke` are slices of the lists above, written forwards
 * (oldest first). `same`: whether the two agree here.
 */
export type Stretch = {
  label: string;
  matt: string[];
  luke: string[];
  same: boolean;
  note: string;
  refs?: Ref[];
  /** Names in this stretch that have a character profile (only where it is surely that person: Luke has other Judas and Josephs). */
  ids?: Record<string, string>;
};

export const STRETCHES: Stretch[] = [
  {
    label: "Adam to Abraham",
    matt: [],
    luke: ["God", "Adam", "Seth", "Enos", "Cainan", "Maleleel", "Jared", "Enoch", "Mathusala", "Lamech", "Noe", "Sem", "Arphaxad", "Cainan", "Sala", "Heber", "Phalec", "Ragau", "Saruch", "Nachor", "Thara"],
    same: false,
    note: "Only Luke goes back before Abraham, through Genesis 5 and 11 to \"Adam, which was the son of God\": Jesus as one of all humanity. Matthew starts with Abraham, the father of Israel.",
    refs: ["luk 3:34-38", "mat 1:1"],
    ids: { Adam: "adam", Noe: "noah" },
  },
  {
    label: "Abraham to David",
    matt: ["Abraham", "Isaac", "Jacob", "Judas", "Phares", "Esrom", "Aram", "Aminadab", "Naasson", "Salmon", "Booz", "Obed", "Jesse", "David"],
    luke: ["Abraham", "Isaac", "Jacob", "Juda", "Phares", "Esrom", "Aram", "Aminadab", "Naasson", "Salmon", "Booz", "Obed", "Jesse", "David"],
    same: true,
    note: "The two agree, name for name, with Ruth 4 and 1 Chronicles 2. (Where the KJV's Luke has \"Aminadab, which was the son of Aram\", many modern editions follow manuscripts that read Admin and Arni.)",
    refs: ["mat 1:2-6", "luk 3:31-34", "rut 4:18-22"],
    ids: { Abraham: "abraham", Isaac: "isaac", Jacob: "jacob", Judas: "judah", Juda: "judah", Booz: "boaz", David: "david" },
  },
  {
    label: "David to the exile",
    matt: ["Solomon", "Roboam", "Abia", "Asa", "Josaphat", "Joram", "Ozias", "Joatham", "Achaz", "Ezekias", "Manasses", "Amon", "Josias", "Jechonias"],
    luke: ["Nathan", "Mattatha", "Menan", "Melea", "Eliakim", "Jonan", "Joseph", "Juda", "Simeon", "Levi", "Matthat", "Jorim", "Eliezer", "Jose", "Er", "Elmodam", "Cosam", "Addi", "Melchi", "Neri"],
    same: false,
    note: "Here they part. Matthew follows the kings through Solomon; Luke follows another son of David, Nathan (2 Sam 5:14; 1 Chr 3:5), through names otherwise unknown.",
    refs: ["mat 1:6-11", "luk 3:27-31", "2sa 5:14"],
    ids: { Solomon: "solomon", Roboam: "rehoboam", Ezekias: "hezekiah", Josias: "josiah" },
  },
  {
    label: "The exile",
    matt: ["Salathiel", "Zorobabel"],
    luke: ["Salathiel", "Zorobabel"],
    same: true,
    note: "They meet again at Salathiel (Shealtiel) and Zorobabel (Zerubbabel), the governor of the return. But Salathiel's father is Jechonias in Matthew (and 1 Chr 3:17) and Neri in Luke, and 1 Chronicles 3:19 makes Zerubbabel the son of Pedaiah, Salathiel's brother, while Ezra and Haggai call him \"the son of Shealtiel\".",
    refs: ["mat 1:12", "luk 3:27", "1ch 3:17-19", "ezr 3:2", "hag 1:1"],
  },
  {
    label: "After Zerubbabel",
    matt: ["Abiud", "Eliakim", "Azor", "Sadoc", "Achim", "Eliud", "Eleazar", "Matthan", "Jacob"],
    luke: ["Rhesa", "Joanna", "Juda", "Joseph", "Semei", "Mattathias", "Maath", "Nagge", "Esli", "Naum", "Amos", "Mattathias", "Joseph", "Janna", "Melchi", "Levi", "Matthat", "Heli"],
    same: false,
    note: "They part again: Abiud in Matthew, Rhesa in Luke, neither found in the Old Testament. Matthew has 9 generations here and Luke 18 for the same five centuries or so.",
    refs: ["mat 1:13-16", "luk 3:23-27"],
  },
  {
    label: "Joseph and Jesus",
    matt: ["Joseph", "Jesus"],
    luke: ["Joseph", "Jesus"],
    same: true,
    note: "Joseph's father is Jacob in Matthew, Heli in Luke. Both are careful about Jesus' birth: Matthew says \"Joseph the husband of Mary, of whom was born Jesus\", Luke \"being (as was supposed) the son of Joseph\".",
    refs: ["mat 1:16", "luk 3:23"],
    ids: { Joseph: "joseph-nazareth", Jesus: "jesus" },
  },
];

export const FIVE_WOMEN: { n: string; id?: string; q: string; ref: Ref; story: Ref; t: string }[] = [
  { n: "Tamar", q: "Zara of Thamar", ref: "mat 1:3", story: "gen 38:6", t: "Judah's daughter-in-law, who bore Pharez and Zarah to Judah himself (Genesis 38)." },
  { n: "Rahab", id: "rahab", q: "Booz of Rachab", ref: "mat 1:5", story: "jos 2:1", t: "The woman of Jericho who hid the spies. Only Matthew makes her Boaz's mother." },
  { n: "Ruth", id: "ruth", q: "Obed of Ruth", ref: "mat 1:5", story: "rut 1:4", t: "The Moabitess, great-grandmother of David." },
  { n: "Bathsheba", id: "bathsheba", q: "her that had been the wife of Urias", ref: "mat 1:6", story: "2sa 11:3", t: "Not named, but called by her first husband, Uriah the Hittite." },
  { n: "Mary", id: "mary", q: "Joseph the husband of Mary, of whom was born Jesus", ref: "mat 1:16", story: "luk 1:27", t: "The list changes its pattern for her: not \"Joseph begat\", but \"of whom was born\"." },
];

export const WOMEN_VIEWS: View[] = [
  { who: "Outsiders brought in", t: "Many interpreters note that the first four are, or were married to, foreigners (Rahab a Canaanite, Ruth a Moabite, Bathsheba the wife of a Hittite, and Tamar probably a Canaanite), a hint at the Gentiles Matthew's Gospel ends by reaching (Matt 28:19).", refs: ["mat 28:19"] },
  { who: "Unexpected unions", t: "Each came into the line in an irregular or scandalous way that God still used; many see them preparing the reader for Mary's unexpected motherhood." },
  { who: "Grace to sinners", t: "Jerome (4th century) read them as sinners, showing that Christ came for sinners. Others push back that Ruth and Tamar are presented in the text as righteous (Gen 38:26).", refs: ["gen 38:26"] },
];

export const OMITTED: Line[] = [
  {
    t: "\"Joram begat Ozias\" (Matt 1:8) leaves out three kings, Ahaziah, Joash and Amaziah, who stand between them in 1 Chronicles 3:11-12. Ozias is Uzziah (Azariah).",
    refs: ["mat 1:8", "1ch 3:11-12"],
  },
  { t: "\"Josias begat Jechonias\" (Matt 1:11) leaves out Jehoiakim, Josiah's son and Jechonias' father.", refs: ["mat 1:11", "1ch 3:15-16"] },
  {
    t: "\"Begat\" in a Hebrew-style genealogy can mean \"was the ancestor of\", so skipping is not an error by the standards of the time. Suggested reasons: to fit three fourteens; or, an old suggestion, that the three descendants of Athaliah, Ahab's daughter, were dropped under \"the third and fourth generation\" of Exodus 20:5.",
    refs: ["exo 20:5"],
  },
];

export const FOURTEENS: Line[] = [
  { t: "Matthew counts \"fourteen generations\" three times: Abraham to David, David to the exile, the exile to Christ.", refs: ["mat 1:17"] },
  {
    t: "Counted from the list, the first group has 14 names (Abraham to David) and the second 14 (Solomon to Jechonias), but the third only 13 (Salathiel to Jesus) unless Jechonias or David is counted twice. Readers have explained this many ways, from counting Jechonias at both ends to reading two different men (Jehoiakim and Jehoiachin) behind the one Greek name.",
  },
  { t: "Many point out that the letters of David's name in Hebrew (D-W-D, 4 + 6 + 4) add up to 14, and that the list's three fourteens are also six sevens: Jesus begins the seventh seven. These are readers' observations; Matthew does not say so." },
];

export const EXPLANATIONS: View[] = [
  {
    who: "Levirate marriage (Julius Africanus, about 220, quoted by Eusebius, Church History 1.7)",
    t: "Matthan (Matthew's line) and Melchi (Luke's) married the same woman one after the other, so Jacob and Heli were half-brothers. Heli died childless; Jacob married his widow to raise up a son for his brother (Deut 25:5-6), so Joseph was Jacob's son by birth and Heli's by law. Africanus said he had it from the family of Jesus. His version makes Melchi Heli's father; the Luke text we have puts Matthat and Levi between them.",
    refs: ["deu 25:5-6"],
  },
  {
    who: "Mary's line in Luke",
    t: "Many interpreters, especially since the late Middle Ages and among many Protestant writers, take Luke's list as Mary's: Heli was her father and Joseph his son-in-law, with \"as was supposed\" marking Joseph as Jesus' legal, not natural, father. Others reply that Luke's Greek most naturally makes it Joseph's line, and that ancient genealogies rarely ran through a mother.",
    refs: ["luk 3:23", "luk 1:27"],
  },
  {
    who: "Legal line and natural line",
    t: "Some (J. Gresham Machen among them) take Matthew as the royal succession, who was heir to David's throne, and Luke as Joseph's actual descent; others reverse the two. Either way the lines could cross where a line died out, as at Salathiel.",
  },
  {
    who: "Two independent compositions",
    t: "Many historical-critical scholars (for example Raymond Brown, The Birth of the Messiah, 1977) think each evangelist drew on a different tradition and shaped it to his purpose, Matthew around David and the kings, Luke reaching to Adam, and doubt they can be harmonised.",
  },
  {
    who: "Jeconiah's curse",
    t: "Jeremiah said of Coniah (Jechonias) \"no man of his seed shall prosper, sitting upon the throne of David\". Jewish critics have raised this against Matthew's line; some Christian interpreters answer that Luke's line through Nathan avoids it, others that the word was limited to his own days, or later reversed when God called his grandson Zerubbabel \"a signet\".",
    refs: ["jer 22:30", "jer 22:24", "hag 2:23"],
  },
];

/* ---------------- 8: 1 Chronicles 1-9, Ezra 2 and Nehemiah 7 ---------------- */

export const CHRONICLES: { ch: string; title: string; t: string; refs: Ref[] }[] = [
  { ch: "1", title: "Adam to Esau and Israel", t: "Adam to Noah and the nations in bare names (\"Adam, Sheth, Enosh\"), Shem to Abraham, Ishmael's and Keturah's sons, Esau's line and the kings of Edom \"before any king reigned over the children of Israel\".", refs: ["1ch 1:1-4", "1ch 1:34", "1ch 1:43"] },
  { ch: "2", title: "Judah", t: "Israel's twelve sons, then Judah first: Er, Onan and Shelah, Pharez and Zerah, down to Jesse and his seven sons, \"David the seventh\".", refs: ["1ch 2:1-3", "1ch 2:13-15"] },
  { ch: "3", title: "David's house", t: "David's sons born in Hebron and Jerusalem, the kings of Judah from Solomon to Zedekiah, and the royal line after the exile through Jeconiah and Zerubbabel.", refs: ["1ch 3:1", "1ch 3:10", "1ch 3:17-19"] },
  { ch: "4", title: "More of Judah, and Simeon", t: "Clans of Judah, with the short prayer of Jabez set in the middle of the names, then Simeon's families.", refs: ["1ch 4:9-10", "1ch 4:24"] },
  { ch: "5", title: "East of the Jordan", t: "Reuben (whose birthright \"was given unto the sons of Joseph\"), Gad and half Manasseh, carried away by the kings of Assyria.", refs: ["1ch 5:1-2", "1ch 5:26"] },
  { ch: "6", title: "Levi", t: "The priests from Aaron to the exile, the singers Heman, Asaph and Ethan, and the Levites' cities.", refs: ["1ch 6:3-15", "1ch 6:31-33"] },
  { ch: "7", title: "The northern tribes", t: "Issachar, Benjamin, Naphtali, Manasseh, Ephraim (down to Joshua, \"Jehoshua his son\") and Asher. Zebulun and Dan have no section in chapters 4-7.", refs: ["1ch 7:1", "1ch 7:27", "1ch 7:30"] },
  { ch: "8", title: "Benjamin and Saul", t: "Benjamin again, ending with Saul's family to many generations.", refs: ["1ch 8:1", "1ch 8:33"] },
  { ch: "9", title: "After the exile", t: "\"So all Israel were reckoned by genealogies\": those who lived in Jerusalem again, the priests, Levites, gatekeepers and singers, then Saul's line once more, leading into his death in chapter 10.", refs: ["1ch 9:1-3", "1ch 9:35"] },
];

export const CHRONICLES_NOTES: Line[] = [
  { t: "Nine chapters of names open the Chronicler's history, written for a people back from exile: who they were, which land was theirs, who could serve as priest. All Israel is there, north as well as south, with Judah, David and Levi given the most space." },
  { t: "The KJV spells many names differently here than in Genesis (Sheth, Enosh, Kenan, Jered, Henoch), though the Hebrew names are the same.", refs: ["1ch 1:1-3"] },
];

/**
 * Ezra 2 beside Nehemiah 7: the people who came back with Zerubbabel. A row with one side missing is in only one list.
 * The numbers are as the KJV has them (the script checks each against the verse).
 */
export type Returnee = { n: string; group: "people" | "places" | "priests" | "levites" | "others"; ezra?: [Ref, number]; neh?: [Ref, number]; note?: string };

export const RETURNEES: Returnee[] = [
  { n: "Parosh", group: "people", ezra: ["ezr 2:3", 2172], neh: ["neh 7:8", 2172] },
  { n: "Shephatiah", group: "people", ezra: ["ezr 2:4", 372], neh: ["neh 7:9", 372] },
  { n: "Arah", group: "people", ezra: ["ezr 2:5", 775], neh: ["neh 7:10", 652] },
  { n: "Pahath-moab", group: "people", ezra: ["ezr 2:6", 2812], neh: ["neh 7:11", 2818] },
  { n: "Elam", group: "people", ezra: ["ezr 2:7", 1254], neh: ["neh 7:12", 1254] },
  { n: "Zattu", group: "people", ezra: ["ezr 2:8", 945], neh: ["neh 7:13", 845] },
  { n: "Zaccai", group: "people", ezra: ["ezr 2:9", 760], neh: ["neh 7:14", 760] },
  { n: "Bani", group: "people", ezra: ["ezr 2:10", 642], neh: ["neh 7:15", 648], note: "Binnui in Nehemiah." },
  { n: "Bebai", group: "people", ezra: ["ezr 2:11", 623], neh: ["neh 7:16", 628] },
  { n: "Azgad", group: "people", ezra: ["ezr 2:12", 1222], neh: ["neh 7:17", 2322] },
  { n: "Adonikam", group: "people", ezra: ["ezr 2:13", 666], neh: ["neh 7:18", 667] },
  { n: "Bigvai", group: "people", ezra: ["ezr 2:14", 2056], neh: ["neh 7:19", 2067] },
  { n: "Adin", group: "people", ezra: ["ezr 2:15", 454], neh: ["neh 7:20", 655] },
  { n: "Ater of Hezekiah", group: "people", ezra: ["ezr 2:16", 98], neh: ["neh 7:21", 98] },
  { n: "Bezai", group: "people", ezra: ["ezr 2:17", 323], neh: ["neh 7:23", 324] },
  { n: "Jorah", group: "people", ezra: ["ezr 2:18", 112], neh: ["neh 7:24", 112], note: "Hariph in Nehemiah." },
  { n: "Hashum", group: "people", ezra: ["ezr 2:19", 223], neh: ["neh 7:22", 328] },
  { n: "Gibbar", group: "people", ezra: ["ezr 2:20", 95], neh: ["neh 7:25", 95], note: "Gibeon in Nehemiah." },
  { n: "Beth-lehem", group: "places", ezra: ["ezr 2:21", 123], neh: ["neh 7:26", 188], note: "Nehemiah counts Beth-lehem and Netophah together." },
  { n: "Netophah", group: "places", ezra: ["ezr 2:22", 56], note: "In Nehemiah, inside the Beth-lehem line." },
  { n: "Anathoth", group: "places", ezra: ["ezr 2:23", 128], neh: ["neh 7:27", 128] },
  { n: "Azmaveth", group: "places", ezra: ["ezr 2:24", 42], neh: ["neh 7:28", 42], note: "Beth-azmaveth in Nehemiah." },
  { n: "Kirjath-arim, Chephirah and Beeroth", group: "places", ezra: ["ezr 2:25", 743], neh: ["neh 7:29", 743] },
  { n: "Ramah and Gaba", group: "places", ezra: ["ezr 2:26", 621], neh: ["neh 7:30", 621] },
  { n: "Michmas", group: "places", ezra: ["ezr 2:27", 122], neh: ["neh 7:31", 122] },
  { n: "Beth-el and Ai", group: "places", ezra: ["ezr 2:28", 223], neh: ["neh 7:32", 123] },
  { n: "Nebo", group: "places", ezra: ["ezr 2:29", 52], neh: ["neh 7:33", 52] },
  { n: "Magbish", group: "places", ezra: ["ezr 2:30", 156], note: "Not in Nehemiah." },
  { n: "the other Elam", group: "people", ezra: ["ezr 2:31", 1254], neh: ["neh 7:34", 1254] },
  { n: "Harim", group: "people", ezra: ["ezr 2:32", 320], neh: ["neh 7:35", 320] },
  { n: "Lod, Hadid and Ono", group: "places", ezra: ["ezr 2:33", 725], neh: ["neh 7:37", 721] },
  { n: "Jericho", group: "places", ezra: ["ezr 2:34", 345], neh: ["neh 7:36", 345] },
  { n: "Senaah", group: "places", ezra: ["ezr 2:35", 3630], neh: ["neh 7:38", 3930] },
  { n: "Priests: Jedaiah", group: "priests", ezra: ["ezr 2:36", 973], neh: ["neh 7:39", 973] },
  { n: "Priests: Immer", group: "priests", ezra: ["ezr 2:37", 1052], neh: ["neh 7:40", 1052] },
  { n: "Priests: Pashur", group: "priests", ezra: ["ezr 2:38", 1247], neh: ["neh 7:41", 1247] },
  { n: "Priests: Harim", group: "priests", ezra: ["ezr 2:39", 1017], neh: ["neh 7:42", 1017] },
  { n: "Levites", group: "levites", ezra: ["ezr 2:40", 74], neh: ["neh 7:43", 74] },
  { n: "Singers (Asaph)", group: "levites", ezra: ["ezr 2:41", 128], neh: ["neh 7:44", 148] },
  { n: "Porters", group: "levites", ezra: ["ezr 2:42", 139], neh: ["neh 7:45", 138] },
  { n: "Nethinims and Solomon's servants", group: "others", ezra: ["ezr 2:58", 392], neh: ["neh 7:60", 392] },
  { n: "Those who could not show their descent", group: "others", ezra: ["ezr 2:60", 652], neh: ["neh 7:62", 642] },
];

export const RETURN_TOTALS = {
  whole: 42360,
  wholeRefs: ["ezr 2:64", "neh 7:66"] as Ref[],
  servants: 7337,
  singersEzra: 200,
  singersNeh: 245,
  servantRefs: ["ezr 2:65", "neh 7:67"] as Ref[],
};

export const RETURN_NOTES: Line[] = [
  { t: "Both lists give the same grand total, 42,360, but their own lines add up to less (the sums are shown above), and many of the lines differ by small amounts. Common explanations: the total includes people not listed by family (women, or members of other tribes); the two lists record the roll at different times (a list drawn up at the start and revised later); and copying slips with numbers, which were easy to miscopy." },
  { t: "Priests who \"sought their register among those that were reckoned by genealogy, but they were not found\" were barred from the priesthood until a priest could ask the Urim and Thummim. A family tree could decide who served at the altar.", refs: ["ezr 2:61-63", "neh 7:63-65"] },
  { t: "Nehemiah says he found this register \"of them which came up at the first\" when he wanted the people \"reckoned by genealogy\" to repopulate Jerusalem.", refs: ["neh 7:5"] },
];

/* ---------------- 9: why they matter, long lives, questions ---------------- */

export const WHY: { name: string; t: string; refs: Ref[] }[] = [
  { name: "Land", t: "The land was divided by tribe and family, and a family's share stayed in the family. Zelophehad's daughters went to Moses so their father's name would not be \"done away from among his family\".", refs: ["num 26:53-55", "num 27:4", "num 36:7"] },
  { name: "Priesthood", t: "Only Aaron's descendants could be priests, and only Levites could serve at the sanctuary, so descent decided who could serve; after the exile, priests without a record were set aside.", refs: ["num 3:10", "ezr 2:62"] },
  { name: "Kingship", t: "God promised David a son on his throne \"for ever\". Every later king, and the hope of a coming Messiah, was traced to David.", refs: ["2sa 7:12", "2sa 7:16", "rom 1:3"] },
  { name: "Identity after exile", t: "Back from Babylon, a people without a land of their own rebuilt their identity on their family records: \"all Israel were reckoned by genealogies\".", refs: ["1ch 9:1", "neh 7:5"] },
  { name: "The shape of Genesis", t: "Genesis is built on the phrase \"these are the generations of\" (toledot): of the heavens and the earth, Adam, Noah, Noah's sons, Shem, Terah, Ishmael, Isaac, Esau and Jacob.", refs: ["gen 2:4", "gen 5:1", "gen 6:9", "gen 10:1", "gen 11:10", "gen 11:27", "gen 25:12", "gen 25:19", "gen 36:1", "gen 37:2"] },
  { name: "Jesus' claim", t: "The New Testament opens with \"the book of the generation of Jesus Christ, the son of David, the son of Abraham\". Hebrews draws on genealogy too: Jesus is of Judah, not Levi, and Melchizedek is a priest \"without descent\".", refs: ["mat 1:1", "heb 7:3", "heb 7:14"] },
];

export const WARNINGS: View[] = [
  { who: "1 Timothy 1:4", t: "\"Neither give heed to fables and endless genealogies, which minister questions, rather than godly edifying ...\"", refs: ["1ti 1:4"] },
  { who: "Titus 3:9", t: "\"Avoid foolish questions, and genealogies, and contentions, and strivings about the law; for they are unprofitable and vain.\"", refs: ["tit 3:9"] },
  { who: "How they are read", t: "Many Christian interpreters think Paul is warning against speculative stories spun from the lists (of the kind found in some Jewish and later Gnostic writings), not against the Bible's genealogies themselves. In Jewish life, descent still matters for some things: a kohen (priest) is one by family tradition, and Jewish identity passes through the family." },
];

/** Every lifespan the Bible states, plus those worked out from Genesis 11 (marked). */
export const OTHER_LIVES: { n: string; id?: string; age: number; ref: Ref; note?: string }[] = [
  { n: "Abraham", id: "abraham", age: 175, ref: "gen 25:7" },
  { n: "Sarah", id: "sarah", age: 127, ref: "gen 23:1", note: "The only woman whose age at death is given." },
  { n: "Ishmael", id: "ishmael", age: 137, ref: "gen 25:17" },
  { n: "Isaac", id: "isaac", age: 180, ref: "gen 35:28" },
  { n: "Jacob", id: "jacob", age: 147, ref: "gen 47:28" },
  { n: "Levi", age: 137, ref: "exo 6:16" },
  { n: "Joseph", id: "joseph", age: 110, ref: "gen 50:26" },
  { n: "Kohath", age: 133, ref: "exo 6:18" },
  { n: "Amram", age: 137, ref: "exo 6:20" },
  { n: "Aaron", id: "aaron", age: 123, ref: "num 33:39" },
  { n: "Moses", id: "moses", age: 120, ref: "deu 34:7", note: "\"His eye was not dim, nor his natural force abated.\"" },
  { n: "Joshua", id: "joshua", age: 110, ref: "jos 24:29" },
  { n: "Eli", id: "eli", age: 98, ref: "1sa 4:15", note: "His age on the day he died (1 Sam 4:18)." },
  { n: "Jehoiada", age: 130, ref: "2ch 24:15", note: "The priest who crowned Joash." },
];

export const LIVES_NOTES: Line[] = [
  { t: "The ages fall in steps: nine centuries before the flood, a few centuries after it, under two centuries for the patriarchs, and about 120 by Moses. Many read Genesis 6:3 (\"his days shall be an hundred and twenty years\") as a limit on human life; others read it as 120 years until the flood.", refs: ["gen 6:3"] },
  { t: "Psalm 90, titled \"A Prayer of Moses\", sets the ordinary span at \"threescore years and ten; and if by reason of strength they be fourscore years\".", refs: ["psa 90:10"] },
  { t: "Job's total is not given, only that he lived 140 years after his trials.", refs: ["job 42:16"] },
];

export const QUESTIONS: string[] = [
  "Genesis 5 says \"and he died\" eight times; only Enoch breaks the pattern. What does that one break do to the list?",
  "Cain's line invents cities, music and tools; Seth's line \"call[s] upon the name of the LORD\". Is Genesis saying something about progress without God?",
  "The Table of Nations comes before Babel, though Babel explains it. Why might the writer put the many nations first?",
  "Jacob's sons are named out of a rivalry between two sisters. What does it mean that the tribes of Israel carry those names?",
  "Matthew names four women before Mary, each with a complicated story. Why do you think he made room for them?",
  "Matthew's and Luke's lists part ways at David's sons. Which explanation of the two lists seems strongest to you, and why?",
  "After the exile, priests without a family record were set aside. What does it mean to belong when you can't prove where you came from?",
  "Paul warns against \"endless genealogies\", yet the Bible keeps them. What makes a family tree build faith rather than arguments?",
];
