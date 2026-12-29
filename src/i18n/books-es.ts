/**
 * Bible book names for the Spanish interface: modern Spanish names, mostly as in the Reina-Valera (docs/i18n-es-glossary.md),
 * keyed by the catalog's book ids. Where the 1909 printing spells a name the older way (Ruth, Esther, Haggeo, Nahum) the
 * modern form is used (Rut, Ester, Hageo, Nahúm), as later Reina-Valera revisions do. The Deuterocanon follows the usual
 * Spanish Catholic names (the RVR 1909 has no such books).
 * Chrome only (menu, titles): the text of a Spanish version keeps its own headings.
 */
const BOOKS: Record<string, string> = {
  gen: "Génesis",
  exo: "Éxodo",
  lev: "Levítico",
  num: "Números",
  deu: "Deuteronomio",
  jos: "Josué",
  jdg: "Jueces",
  rut: "Rut",
  "1sa": "1 Samuel",
  "2sa": "2 Samuel",
  "1ki": "1 Reyes",
  "2ki": "2 Reyes",
  "1ch": "1 Crónicas",
  "2ch": "2 Crónicas",
  ezr: "Esdras",
  neh: "Nehemías",
  est: "Ester",
  job: "Job",
  psa: "Salmos",
  pro: "Proverbios",
  ecc: "Eclesiastés",
  sng: "Cantares",
  isa: "Isaías",
  jer: "Jeremías",
  lam: "Lamentaciones",
  ezk: "Ezequiel",
  dan: "Daniel",
  hos: "Oseas",
  jol: "Joel",
  amo: "Amós",
  oba: "Abdías",
  jon: "Jonás",
  mic: "Miqueas",
  nam: "Nahúm",
  hab: "Habacuc",
  zep: "Sofonías",
  hag: "Hageo",
  zec: "Zacarías",
  mal: "Malaquías",
  mat: "Mateo",
  mrk: "Marcos",
  luk: "Lucas",
  jhn: "Juan",
  act: "Hechos",
  rom: "Romanos",
  "1co": "1 Corintios",
  "2co": "2 Corintios",
  gal: "Gálatas",
  eph: "Efesios",
  php: "Filipenses",
  col: "Colosenses",
  "1th": "1 Tesalonicenses",
  "2th": "2 Tesalonicenses",
  "1ti": "1 Timoteo",
  "2ti": "2 Timoteo",
  tit: "Tito",
  phm: "Filemón",
  heb: "Hebreos",
  jas: "Santiago",
  "1pe": "1 Pedro",
  "2pe": "2 Pedro",
  "1jn": "1 Juan",
  "2jn": "2 Juan",
  "3jn": "3 Juan",
  jud: "Judas",
  rev: "Apocalipsis",
  // Deuterocanon (usual Spanish Catholic names)
  tob: "Tobías",
  jdt: "Judit",
  wis: "Sabiduría",
  sir: "Eclesiástico",
  bar: "Baruc",
  "1ma": "1 Macabeos",
  "2ma": "2 Macabeos",
  "3ma": "3 Macabeos",
  "4ma": "4 Macabeos",
  "1es": "1 Esdras",
  "2es": "2 Esdras",
  man: "Oración de Manasés",
  sus: "Susana",
  bel: "Bel y el Dragón",
};

/** The Spanish name of a Bible book, or `fallback` for one not in the list. */
export const bookNameEs = (id: string, fallback: string): string => BOOKS[id] ?? fallback;
/** A chapter's heading name where it differs from the book's ("Salmo 23", like "Psalm 23"). */
export const chapterNameEs = (id: string): string | undefined => (id === "psa" ? "Salmo" : undefined);
/** Every book id with a Spanish name (tests). */
export const BOOK_IDS_ES = Object.keys(BOOKS);

/** Language names in Spanish (lowercase, as Spanish writes them): [the language, a Bible in it ("la Biblia francesa")]. */
const LANGS: Record<string, [string, string]> = {
  en: ["inglés", "inglesa"],
  es: ["español", "española"],
  fr: ["francés", "francesa"],
  it: ["italiano", "italiana"],
  pt: ["portugués", "portuguesa"],
  de: ["alemán", "alemana"],
  ru: ["ruso", "rusa"],
  fi: ["finés", "finesa"],
  la: ["latín", "latina"],
  el: ["griego", "griega"],
  he: ["hebreo", "hebrea"],
  ar: ["árabe", "árabe"],
};
/** A language's Spanish name ("francés"), or `fallback`. */
export const languageNameEs = (code: string, fallback: string): string => LANGS[code]?.[0] ?? fallback;
/** A Bible's language as a Spanish adjective ("francesa"), or `fallback`. */
export const bibleLanguageEs = (code: string, fallback: string): string => LANGS[code]?.[1] ?? fallback;

const SECTIONS: Record<string, string> = {
  ot: "Antiguo Testamento",
  nt: "Nuevo Testamento",
  "catholic-ot": "Antiguo Testamento",
  "catholic-nt": "Nuevo Testamento",
  "ethiopian-ot": "Antiguo Testamento",
  "ethiopian-nt": "Nuevo Testamento",
  apocrypha: "Apócrifos y deuterocanónicos",
  between: "Entre los Testamentos",
};
/** The Spanish name of a menu section (collection id), if it has one. */
export const sectionNameEs = (id: string): string | undefined => SECTIONS[id];

/** Traditions' names in Spanish, by catalog religion id: [the name, the menu's short name where the catalog has one]. */
const TRADITIONS: Record<string, [string, string?]> = {
  christianity: ["Cristianismo"],
  judaism: ["Judaísmo"],
  islam: ["Islam"],
  hinduism: ["Hinduismo"],
  yoga: ["Yoga"],
  buddhism: ["Budismo"],
  sikhism: ["Sijismo"],
  jainism: ["Jainismo"],
  zoroastrianism: ["Zoroastrismo"],
  yezidi: ["Fe yazidí", "Yazidí"],
  mandaean: ["Fe mandea", "Mandea"],
  bahai: ["Fe bahá’í"],
  taoism: ["Taoísmo y religión popular china", "Taoísmo y folclore"],
  confucianism: ["Confucianismo"],
  shinto: ["Sintoísmo"],
  african: ["Tradiciones africanas y de la diáspora", "África y diáspora"],
  indigenous: ["Tradiciones indígenas y chamánicas", "Indígenas"],
  secular: ["Filosofía y pensamiento laico", "Filosofía"],
  "greco-roman": ["Mitología griega y romana", "Grecia y Roma"],
  european: ["Mitología europea", "Mitos europeos"],
  "ancient-near-east": ["Antiguo Egipto y Cercano Oriente", "Cercano Oriente antiguo"],
  psychology: ["Psicología"],
  literature: ["Literatura"],
  freethought: ["Libre pensamiento"],
};
/** A tradition's Spanish name (`short`: the menu's short one), if it has one. */
export const traditionNameEs = (id: string, short = false): string | undefined => TRADITIONS[id]?.[short && TRADITIONS[id][1] ? 1 : 0];

/** The menu's group and layer rows (a shelf's `section`, library-layers.ts labels), by their English words. */
const GROUPS: Record<string, string> = {
  "Catholic canon": "Canon católico",
  "Ethiopian canon": "Canon etíope",
  "Latter-day Saint scripture": "Escrituras de los Santos de los Últimos Días",
  "Newer movements": "Movimientos más recientes",
  Fiction: "Ficción",
  "Non-fiction": "No ficción",
  Scripture: "Escrituras",
  "Beyond the canon": "Fuera del canon",
  "Deuterocanon / Apocrypha": "Deuterocanónicos / Apócrifos",
  "Teaching & commentary": "Enseñanza y comentario",
};
export const groupNameEs = (name: string): string => GROUPS[name] ?? name;
