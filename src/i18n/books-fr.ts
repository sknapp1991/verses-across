/**
 * Bible book names for the French interface: as in the Louis Segond 1910, the French Bible we carry (compared with the
 * short book list eBible.org shows for it, Dec 28, which gives "Cantique"; here the book's full title, "Cantique des
 * cantiques"), keyed by the catalog's book ids.
 * The Deuterocanon (not in the Segond) takes the usual French Catholic names, as our own AI French Deuterocanon in
 * Segond's style does. Chrome only (menu, titles): the text of a French version keeps its own headings.
 * docs/i18n-fr-glossary.md.
 */
const BOOKS: Record<string, string> = {
  gen: "Genèse",
  exo: "Exode",
  lev: "Lévitique",
  num: "Nombres",
  deu: "Deutéronome",
  jos: "Josué",
  jdg: "Juges",
  rut: "Ruth",
  "1sa": "1 Samuel",
  "2sa": "2 Samuel",
  "1ki": "1 Rois",
  "2ki": "2 Rois",
  "1ch": "1 Chroniques",
  "2ch": "2 Chroniques",
  ezr: "Esdras",
  neh: "Néhémie",
  est: "Esther",
  job: "Job",
  psa: "Psaumes",
  pro: "Proverbes",
  ecc: "Ecclésiaste",
  sng: "Cantique des cantiques",
  isa: "Ésaïe",
  jer: "Jérémie",
  lam: "Lamentations",
  ezk: "Ézéchiel",
  dan: "Daniel",
  hos: "Osée",
  jol: "Joël",
  amo: "Amos",
  oba: "Abdias",
  jon: "Jonas",
  mic: "Michée",
  nam: "Nahum",
  hab: "Habacuc",
  zep: "Sophonie",
  hag: "Aggée",
  zec: "Zacharie",
  mal: "Malachie",
  mat: "Matthieu",
  mrk: "Marc",
  luk: "Luc",
  jhn: "Jean",
  act: "Actes",
  rom: "Romains",
  "1co": "1 Corinthiens",
  "2co": "2 Corinthiens",
  gal: "Galates",
  eph: "Éphésiens",
  php: "Philippiens",
  col: "Colossiens",
  "1th": "1 Thessaloniciens",
  "2th": "2 Thessaloniciens",
  "1ti": "1 Timothée",
  "2ti": "2 Timothée",
  tit: "Tite",
  phm: "Philémon",
  heb: "Hébreux",
  jas: "Jacques",
  "1pe": "1 Pierre",
  "2pe": "2 Pierre",
  "1jn": "1 Jean",
  "2jn": "2 Jean",
  "3jn": "3 Jean",
  jud: "Jude",
  rev: "Apocalypse",
  // Deuterocanon (usual French Catholic names)
  tob: "Tobie",
  jdt: "Judith",
  wis: "Sagesse",
  sir: "Siracide",
  bar: "Baruch",
  "1ma": "1 Maccabées",
  "2ma": "2 Maccabées",
  "3ma": "3 Maccabées",
  "4ma": "4 Maccabées",
  "1es": "1 Esdras",
  "2es": "2 Esdras",
  man: "Prière de Manassé",
  sus: "Suzanne",
  bel: "Bel et le Dragon",
};

/** The French name of a Bible book, or `fallback` for one not in the list. */
export const bookNameFr = (id: string, fallback: string): string => BOOKS[id] ?? fallback;
/** A chapter's heading name where it differs from the book's ("Psaume 23", like "Psalm 23"). */
export const chapterNameFr = (id: string): string | undefined => (id === "psa" ? "Psaume" : undefined);
/** Every book id with a French name (tests). */
export const BOOK_IDS_FR = Object.keys(BOOKS);

/** Language names in French (lowercase, as French writes them): [the language, a Bible in it ("la Bible anglaise")]. */
const LANGS: Record<string, [string, string]> = {
  en: ["anglais", "anglaise"],
  es: ["espagnol", "espagnole"],
  fr: ["français", "française"],
  it: ["italien", "italienne"],
  pt: ["portugais", "portugaise"],
  de: ["allemand", "allemande"],
  ru: ["russe", "russe"],
  fi: ["finnois", "finnoise"],
  la: ["latin", "latine"],
  el: ["grec", "grecque"],
  he: ["hébreu", "hébraïque"],
  ar: ["arabe", "arabe"],
};
/** A language's French name ("anglais"), or `fallback`. */
export const languageNameFr = (code: string, fallback: string): string => LANGS[code]?.[0] ?? fallback;
/** A Bible's language as a French adjective ("anglaise"), or `fallback`. */
export const bibleLanguageFr = (code: string, fallback: string): string => LANGS[code]?.[1] ?? fallback;

const SECTIONS: Record<string, string> = {
  ot: "Ancien Testament",
  nt: "Nouveau Testament",
  "catholic-ot": "Ancien Testament",
  "catholic-nt": "Nouveau Testament",
  "ethiopian-ot": "Ancien Testament",
  "ethiopian-nt": "Nouveau Testament",
  apocrypha: "Apocryphes et deutérocanoniques",
  between: "Entre les Testaments",
};
/** The French name of a Bible menu section (collection id), if it has one (other shelves: shelves.ts). */
export const sectionNameFr = (id: string): string | undefined => SECTIONS[id];

/** Traditions' names in French, by catalog religion id: [the name, the menu's short name where the catalog has one]. */
const TRADITIONS: Record<string, [string, string?]> = {
  christianity: ["Christianisme"],
  judaism: ["Judaïsme"],
  islam: ["Islam"],
  hinduism: ["Hindouisme"],
  yoga: ["Yoga"],
  buddhism: ["Bouddhisme"],
  sikhism: ["Sikhisme"],
  jainism: ["Jaïnisme"],
  zoroastrianism: ["Zoroastrisme"],
  yezidi: ["Foi yézidie", "Yézidis"],
  mandaean: ["Foi mandéenne", "Mandéens"],
  bahai: ["Foi bahá’íe"],
  taoism: ["Taoïsme et religion populaire chinoise", "Taoïsme et folklore"],
  confucianism: ["Confucianisme"],
  shinto: ["Shintoïsme"],
  african: ["Traditions africaines et de la diaspora", "Afrique et diaspora"],
  indigenous: ["Traditions autochtones et chamaniques", "Autochtones"],
  secular: ["Philosophie et pensée laïque", "Philosophie"],
  "greco-roman": ["Mythologie grecque et romaine", "Grèce et Rome"],
  european: ["Mythologie européenne", "Mythes européens"],
  "ancient-near-east": ["Égypte ancienne et Proche-Orient", "Proche-Orient ancien"],
  psychology: ["Psychologie"],
  literature: ["Littérature"],
  freethought: ["Libre pensée"],
};
/** A tradition's French name (`short`: the menu's short one), if it has one. */
export const traditionNameFr = (id: string, short = false): string | undefined => TRADITIONS[id]?.[short && TRADITIONS[id][1] ? 1 : 0];

/** The menu's group and layer rows (a shelf's `section`, library-layers.ts labels), by their English words. */
const GROUPS: Record<string, string> = {
  "Catholic canon": "Canon catholique",
  "Ethiopian canon": "Canon éthiopien",
  "Latter-day Saint scripture": "Écritures des saints des derniers jours",
  "Newer movements": "Mouvements plus récents",
  Fiction: "Fiction",
  "Non-fiction": "Non-fiction",
  Scripture: "Écritures",
  "Beyond the canon": "Hors du canon",
  "Deuterocanon / Apocrypha": "Deutérocanoniques / Apocryphes",
  "Teaching & commentary": "Enseignement et commentaire",
};
export const groupNameFr = (name: string): string => GROUPS[name] ?? name;
