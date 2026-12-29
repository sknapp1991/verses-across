/**
 * Bible book names for the Portuguese (Brazil) interface: as in the Bíblia Livre (2018, an update of Almeida 1819), the
 * Portuguese Bible we carry (compared with the book list eBible.org shows for it, Dec 28), keyed by the catalog's book ids. The
 * Deuterocanon (not in the Bíblia Livre) takes the usual Brazilian Catholic names. Chrome only (menu, titles): the text of
 * a Portuguese version keeps its own headings. docs/i18n-pt-glossary.md.
 */
const BOOKS: Record<string, string> = {
  gen: "Gênesis",
  exo: "Êxodo",
  lev: "Levítico",
  num: "Números",
  deu: "Deuteronômio",
  jos: "Josué",
  jdg: "Juízes",
  rut: "Rute",
  "1sa": "1 Samuel",
  "2sa": "2 Samuel",
  "1ki": "1 Reis",
  "2ki": "2 Reis",
  "1ch": "1 Crônicas",
  "2ch": "2 Crônicas",
  ezr: "Esdras",
  neh: "Neemias",
  est: "Ester",
  job: "Jó",
  psa: "Salmos",
  pro: "Provérbios",
  ecc: "Eclesiastes",
  sng: "Cantares",
  isa: "Isaías",
  jer: "Jeremias",
  lam: "Lamentações",
  ezk: "Ezequiel",
  dan: "Daniel",
  hos: "Oseias",
  jol: "Joel",
  amo: "Amós",
  oba: "Obadias",
  jon: "Jonas",
  mic: "Miqueias",
  nam: "Naum",
  hab: "Habacuque",
  zep: "Sofonias",
  hag: "Ageu",
  zec: "Zacarias",
  mal: "Malaquias",
  mat: "Mateus",
  mrk: "Marcos",
  luk: "Lucas",
  jhn: "João",
  act: "Atos",
  rom: "Romanos",
  "1co": "1 Coríntios",
  "2co": "2 Coríntios",
  gal: "Gálatas",
  eph: "Efésios",
  php: "Filipenses",
  col: "Colossenses",
  "1th": "1 Tessalonicenses",
  "2th": "2 Tessalonicenses",
  "1ti": "1 Timóteo",
  "2ti": "2 Timóteo",
  tit: "Tito",
  phm: "Filemom",
  heb: "Hebreus",
  jas: "Tiago",
  "1pe": "1 Pedro",
  "2pe": "2 Pedro",
  "1jn": "1 João",
  "2jn": "2 João",
  "3jn": "3 João",
  jud: "Judas",
  rev: "Apocalipse",
  // Deuterocanon (usual Brazilian Catholic names)
  tob: "Tobias",
  jdt: "Judite",
  wis: "Sabedoria",
  sir: "Eclesiástico",
  bar: "Baruc",
  "1ma": "1 Macabeus",
  "2ma": "2 Macabeus",
  "3ma": "3 Macabeus",
  "4ma": "4 Macabeus",
  "1es": "1 Esdras",
  "2es": "2 Esdras",
  man: "Oração de Manassés",
  sus: "Susana",
  bel: "Bel e o Dragão",
};

/** The Portuguese name of a Bible book, or `fallback` for one not in the list. */
export const bookNamePt = (id: string, fallback: string): string => BOOKS[id] ?? fallback;
/** A chapter's heading name where it differs from the book's ("Salmo 23", like "Psalm 23"). */
export const chapterNamePt = (id: string): string | undefined => (id === "psa" ? "Salmo" : undefined);
/** Every book id with a Portuguese name (tests). */
export const BOOK_IDS_PT = Object.keys(BOOKS);

/** Language names in Portuguese (lowercase, as Portuguese writes them): [the language, a Bible in it ("a Bíblia francesa")]. */
const LANGS: Record<string, [string, string]> = {
  en: ["inglês", "inglesa"],
  es: ["espanhol", "espanhola"],
  fr: ["francês", "francesa"],
  it: ["italiano", "italiana"],
  pt: ["português", "portuguesa"],
  de: ["alemão", "alemã"],
  ru: ["russo", "russa"],
  fi: ["finlandês", "finlandesa"],
  la: ["latim", "latina"],
  el: ["grego", "grega"],
  he: ["hebraico", "hebraica"],
  ar: ["árabe", "árabe"],
};
/** A language's Portuguese name ("francês"), or `fallback`. */
export const languageNamePt = (code: string, fallback: string): string => LANGS[code]?.[0] ?? fallback;
/** A Bible's language as a Portuguese adjective ("francesa"), or `fallback`. */
export const bibleLanguagePt = (code: string, fallback: string): string => LANGS[code]?.[1] ?? fallback;

const SECTIONS: Record<string, string> = {
  ot: "Antigo Testamento",
  nt: "Novo Testamento",
  "catholic-ot": "Antigo Testamento",
  "catholic-nt": "Novo Testamento",
  "ethiopian-ot": "Antigo Testamento",
  "ethiopian-nt": "Novo Testamento",
  apocrypha: "Apócrifos e deuterocanônicos",
  between: "Entre os Testamentos",
};
/** The Portuguese name of a Bible menu section (collection id), if it has one (other shelves: shelves.ts). */
export const sectionNamePt = (id: string): string | undefined => SECTIONS[id];

/** Traditions' names in Portuguese, by catalog religion id: [the name, the menu's short name where the catalog has one]. */
const TRADITIONS: Record<string, [string, string?]> = {
  christianity: ["Cristianismo"],
  judaism: ["Judaísmo"],
  islam: ["Islã"],
  hinduism: ["Hinduísmo"],
  yoga: ["Ioga"],
  buddhism: ["Budismo"],
  sikhism: ["Siquismo"],
  jainism: ["Jainismo"],
  zoroastrianism: ["Zoroastrismo"],
  yezidi: ["Fé yazidi", "Yazidi"],
  mandaean: ["Fé mandeia", "Mandeia"],
  bahai: ["Fé bahá’í"],
  taoism: ["Taoísmo e religião popular chinesa", "Taoísmo e folclore"],
  confucianism: ["Confucionismo"],
  shinto: ["Xintoísmo"],
  african: ["Tradições africanas e da diáspora", "África e diáspora"],
  indigenous: ["Tradições indígenas e xamânicas", "Indígenas"],
  secular: ["Filosofia e pensamento laico", "Filosofia"],
  "greco-roman": ["Mitologia grega e romana", "Grécia e Roma"],
  european: ["Mitologia europeia", "Mitos europeus"],
  "ancient-near-east": ["Antigo Egito e Oriente Próximo", "Oriente Próximo antigo"],
  psychology: ["Psicologia"],
  literature: ["Literatura"],
  freethought: ["Livre-pensamento"],
};
/** A tradition's Portuguese name (`short`: the menu's short one), if it has one. */
export const traditionNamePt = (id: string, short = false): string | undefined => TRADITIONS[id]?.[short && TRADITIONS[id][1] ? 1 : 0];

/** The menu's group and layer rows (a shelf's `section`, library-layers.ts labels), by their English words. */
const GROUPS: Record<string, string> = {
  "Catholic canon": "Cânon católico",
  "Ethiopian canon": "Cânon etíope",
  "Latter-day Saint scripture": "Escrituras dos Santos dos Últimos Dias",
  "Newer movements": "Movimentos mais recentes",
  Fiction: "Ficção",
  "Non-fiction": "Não ficção",
  Scripture: "Escrituras",
  "Beyond the canon": "Fora do cânon",
  "Deuterocanon / Apocrypha": "Deuterocanônicos / Apócrifos",
  "Teaching & commentary": "Ensino e comentário",
};
export const groupNamePt = (name: string): string => GROUPS[name] ?? name;
