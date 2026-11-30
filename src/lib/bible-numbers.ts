/**
 * Numbers and symbols: research for the private lab (my brother, Nov 30, hub 5b66eaa8). Read by
 * src/components/bible-numbers-view.tsx.
 *
 * A reference is a short string: "gen 1:31", "rev 8:2-11:15", "rev 16", or "q 112:1" for the Qur'an. Book ids are the
 * site's own (data/catalog.json). Every reference and every count was checked against the KJV on disk on Nov 30
 * (66 books, no Apocrypha; whole words, any case). Meanings are attributed ("many Christian interpreters", "in Jewish
 * tradition", a named writer), never ranked, and the page says plainly that most of them are later interpretation.
 */
import { readHref, type BookRef } from "./catalog";
import { COVENANTS_PATH, FEASTS_PATH, GENEALOGIES_PATH, TEMPLES_PATH, VISIONS_PATH } from "./private-lab";

export type Ref = string;
export type Line = { t: string; refs?: Ref[] };
export type View = { who: string; t: string; refs?: Ref[] };
export type SeeAlso = { href: string; label: string };

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", lev: "Lev", num: "Num", deu: "Deut", jos: "Josh", jdg: "Judg", rut: "Ruth", "1sa": "1 Sam", "2sa": "2 Sam",
  "1ki": "1 Kgs", "2ki": "2 Kgs", "1ch": "1 Chr", "2ch": "2 Chr", ezr: "Ezra", neh: "Neh", est: "Esth", job: "Job", psa: "Ps", pro: "Prov",
  ecc: "Eccl", sng: "Song", isa: "Isa", jer: "Jer", lam: "Lam", ezk: "Ezek", dan: "Dan", hos: "Hos", jol: "Joel", amo: "Amos", oba: "Obad",
  jon: "Jonah", mic: "Mic", nam: "Nah", hab: "Hab", zep: "Zeph", hag: "Hag", zec: "Zech", mal: "Mal", mat: "Matt", mrk: "Mark", luk: "Luke",
  jhn: "John", act: "Acts", rom: "Rom", "1co": "1 Cor", "2co": "2 Cor", gal: "Gal", eph: "Eph", php: "Phil", col: "Col", "1th": "1 Thess",
  "2th": "2 Thess", "1ti": "1 Tim", "2ti": "2 Tim", tit: "Titus", phm: "Phlm", heb: "Heb", jas: "Jas", "1pe": "1 Pet", "2pe": "2 Pet",
  "1jn": "1 John", "2jn": "2 John", "3jn": "3 John", jud: "Jude", rev: "Rev", q: "Qur'an",
};

export type Parsed = { book: string; work: "bible" | "quran"; chapter: number; verse?: number; endChapter?: number; endVerse?: number };

/** "rev 8:2-11:15" → its parts. Throws on a malformed reference or an unknown book id (never a silent dead link). */
export function parseRef(ref: Ref): Parsed {
  const m = /^([0-9a-z]+) (\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$/.exec(ref);
  if (!m) throw new Error(`bible-numbers: malformed reference "${ref}"`);
  if (!ABBR[m[1]]) throw new Error(`bible-numbers: unknown book id "${m[1]}" in "${ref}"`);
  const quran = m[1] === "q";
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
  return { book: quran ? "quran" : m[1], work: quran ? "quran" : "bible", chapter, verse, endChapter, endVerse };
}

/** "Rev 8:2-11:15", "Qur'an 112:1". */
export function refLabel(ref: Ref): string {
  parseRef(ref);
  const i = ref.indexOf(" ");
  return `${ABBR[ref.slice(0, i)]} ${ref.slice(i + 1)}`;
}

/** The reader's address for a reference (the chapter, at its first verse). */
export function refHref(ref: Ref): string {
  const p = parseRef(ref);
  const r: BookRef = { work: p.work, book: p.book, chapter: p.chapter };
  return readHref(r, undefined, p.verse ? String(p.verse) : undefined);
}

/** The public "Letters as numbers" page (gematria, isopsephy, abjad): linked, not rebuilt. */
export const LETTERS_AS_NUMBERS_PATH = "/aleph-alpha-alif";

/* ---------------- counts (KJV on disk, Nov 30) ---------------- */

/**
 * How often each number's words appear in the KJV (66 books), whole words, any case. Every use counts, including
 * inside bigger numbers ("seven hundred", "forty and two") and plain counting, so this measures how often the number is
 * spoken of, not how often it is symbolic. "One" and "first" (2,395) are left off the chart: most are not counting.
 */
export type Count = { n: string; total: number; verses: number; forms: [string, number][] };
export const COUNTS: Count[] = [
  { n: "2", total: 1037, verses: 890, forms: [["two", 835], ["second", 168], ["twain", 17], ["twice", 17]] },
  { n: "3", total: 682, verses: 595, forms: [["three", 485], ["third", 182], ["thrice", 15]] },
  { n: "4", total: 424, verses: 368, forms: [["four", 328], ["fourth", 84], ["foursquare", 10], ["fourfold", 2]] },
  { n: "5", total: 406, verses: 329, forms: [["five", 345], ["fifth", 61]] },
  { n: "6", total: 249, verses: 233, forms: [["six", 202], ["sixth", 47]] },
  { n: "7", total: 591, verses: 495, forms: [["seven", 463], ["seventh", 120], ["sevenfold", 6], ["sevens", 2]] },
  { n: "8", total: 119, verses: 117, forms: [["eight", 80], ["eighth", 39]] },
  { n: "10", total: 330, verses: 290, forms: [["ten", 249], ["tenth", 81]] },
  { n: "12", total: 212, verses: 183, forms: [["twelve", 189], ["twelfth", 23]] },
  { n: "14", total: 51, verses: 48, forms: [["fourteen", 26], ["fourteenth", 25]] },
  { n: "40", total: 162, verses: 149, forms: [["forty", 158], ["fortieth", 4]] },
  { n: "50", total: 161, verses: 142, forms: [["fifty", 157], ["fiftieth", 4]] },
  { n: "70", total: 84, verses: 83, forms: [["seventy", 61], ["threescore and ten", 22], ["threescore years and ten", 1]] },
  { n: "1,000", total: 583, verses: 440, forms: [["thousand", 521], ["thousands", 62]] },
];

/* ---------------- the numbers ---------------- */

export type BibleNumber = {
  id: string;
  n: string;
  name: string;
  short: string;
  /** What was counted in the KJV, in words. */
  counted?: string;
  /** One verse quoted on the card, exactly as the KJV has it. */
  keyVerse: Ref;
  appears: Line[];
  views: View[];
  /** For 153, 666 and 1,000: the main explanations, attributed and not endorsed. */
  proposals?: View[];
  caution: string;
  see?: SeeAlso[];
};

const LATER = "Most of these meanings come from later readers. The text itself rarely says what a number signifies.";

export const NUMBERS: BibleNumber[] = [
  {
    id: "1",
    n: "1",
    name: "One",
    short: "The oneness of God, and of the people bound to him.",
    counted: "\"one\" 1,966 times and \"first\" 429 times, nearly all of them ordinary counting or a pronoun (\"one of them\").",
    keyVerse: "deu 6:4",
    appears: [
      { t: "The Shema: \"The LORD our God is one LORD\".", refs: ["deu 6:4"] },
      { t: "Man and wife \"shall be one flesh\".", refs: ["gen 2:24"] },
      { t: "\"In that day shall there be one LORD, and his name one\".", refs: ["zec 14:9"] },
      { t: "\"I and my Father are one\"; Jesus prays \"that they all may be one\".", refs: ["jhn 10:30", "jhn 17:21"] },
      { t: "\"One body, and one Spirit ... One Lord, one faith, one baptism, One God and Father of all\".", refs: ["eph 4:4-6"] },
    ],
    views: [
      { who: "Jewish tradition", t: "The Shema is said morning and evening as the heart of faith: God is one and unique. Maimonides made God's unity one of his thirteen principles.", refs: ["deu 6:4-9"] },
      { who: "Christian traditions", t: "Hold God's oneness together with the Trinity, as the creeds put it, and read \"one body\" as the unity of the church.", refs: ["mrk 12:29", "eph 4:4-6"] },
      { who: "Islam", t: "Tawhid, God's absolute oneness, is the centre of the faith.", refs: ["q 112:1"] },
    ],
    caution: "\"One\" is usually just counting. Its weight comes from where it stands, as in the Shema.",
  },
  {
    id: "2",
    n: "2",
    name: "Two",
    short: "Witness, pairing and partnership.",
    counted: "\"two\", \"second\", \"twain\" and \"twice\": 1,037 times in 890 verses.",
    keyVerse: "deu 19:15",
    appears: [
      { t: "A matter is settled \"at the mouth of two witnesses, or at the mouth of three\"; Jesus and Paul repeat the rule.", refs: ["deu 17:6", "deu 19:15", "mat 18:16", "2co 13:1", "jhn 8:17"] },
      { t: "The animals go into the ark \"two and two\".", refs: ["gen 7:9"] },
      { t: "The law is given on \"two tables of testimony\".", refs: ["exo 31:18"] },
      { t: "Jesus sends out the twelve, and later the seventy, \"two and two\".", refs: ["mrk 6:7", "luk 10:1"] },
      { t: "Pharaoh's dream comes twice \"because the thing is established by God\".", refs: ["gen 41:32"] },
      { t: "\"Two are better than one\"; the two witnesses of Revelation.", refs: ["ecc 4:9", "rev 11:3"] },
    ],
    views: [
      { who: "Many interpreters", t: "Two stands for confirmation and witness, since the law needs two voices to establish a fact. That meaning is grounded in the text itself.", refs: ["deu 19:15"] },
      { who: "Some later interpreters", t: "Also read two as division (two kingdoms, two ways) or as partnership; these are readings, not statements of the text.", refs: ["mat 7:13-14"] },
    ],
    caution: LATER,
  },
  {
    id: "3",
    n: "3",
    name: "Three",
    short: "The third day of turning; threefold praise and blessing.",
    counted: "\"three\", \"third\" and \"thrice\": 682 times in 595 verses. \"The third day\" 52 times; \"three days\" 63 times.",
    keyVerse: "hos 6:2",
    appears: [
      { t: "Abraham sees Moriah \"on the third day\"; at Sinai \"the third day the LORD will come down\".", refs: ["gen 22:4", "exo 19:11"] },
      { t: "Esther's fast of three days; Jonah three days and three nights in the fish.", refs: ["est 4:16", "jon 1:17"] },
      { t: "\"In the third day he will raise us up\".", refs: ["hos 6:2"] },
      { t: "Jesus \"rose again the third day according to the scriptures\".", refs: ["mat 16:21", "1co 15:4"] },
      { t: "\"Holy, holy, holy\"; the threefold priestly blessing; \"a threefold cord\".", refs: ["isa 6:3", "num 6:24-26", "ecc 4:12"] },
      { t: "Peter denies Jesus three times and is asked three times, \"lovest thou me?\"", refs: ["mat 26:34", "jhn 21:17"] },
      { t: "Baptism \"in the name of the Father, and of the Son, and of the Holy Ghost\".", refs: ["mat 28:19"] },
    ],
    views: [
      { who: "Many scholars", t: "\"The third day\" works as a set phrase for the day things turn, often of rescue, which is how many read Hosea 6:2 and Paul's \"according to the scriptures\".", refs: ["hos 6:2", "1co 15:4"] },
      { who: "Christian traditions", t: "Often link threes to the Trinity. The word Trinity is not in the Bible; the doctrine was set out in the 4th-century creeds.", refs: ["mat 28:19", "2co 13:14"] },
      { who: "Jewish liturgy", t: "\"Holy, holy, holy\" (the Kedushah) and the threefold priestly blessing are said in synagogue prayer.", refs: ["isa 6:3", "num 6:24-26"] },
      { who: "Textual scholars", t: "The KJV's \"three that bear record in heaven\" (the Johannine Comma) is missing from every early Greek manuscript; it appears in only a few late ones (none before about the 14th century) and came in from the Latin. Most modern translations leave it out.", refs: ["1jn 5:7"] },
    ],
    caution: LATER,
  },
  {
    id: "4",
    n: "4",
    name: "Four",
    short: "The whole earth: four winds, four corners, four living creatures.",
    counted: "\"four\", \"fourth\", \"fourfold\" and \"foursquare\": 424 times in 368 verses.",
    keyVerse: "rev 7:1",
    appears: [
      { t: "The river of Eden parts into \"four heads\".", refs: ["gen 2:10"] },
      { t: "Ezekiel's four living creatures with four faces; the four beasts round the throne.", refs: ["ezk 1:5-10", "rev 4:6-7"] },
      { t: "\"The four corners of the earth\", \"the four winds\".", refs: ["isa 11:12", "rev 7:1", "jer 49:36"] },
      { t: "Daniel's four beasts from the sea; Zechariah's four chariots.", refs: ["dan 7:2-3", "zec 6:1-5"] },
      { t: "The four horsemen; the city \"lieth foursquare\".", refs: ["rev 6:1-8", "rev 21:16"] },
    ],
    views: [
      { who: "Many interpreters", t: "Four stands for the whole world in every direction, which fits the \"four winds\" and \"four corners\".", refs: ["rev 7:1"] },
      { who: "Irenaeus (2nd century)", t: "Argued there are four Gospels as there are four winds and four living creatures. Later writers paired the creatures with the Gospels in different ways.", refs: ["ezk 1:10", "rev 4:7"] },
    ],
    caution: LATER,
  },
  {
    id: "5",
    n: "5",
    name: "Five",
    short: "Five books of Moses, five books of Psalms, five loaves.",
    counted: "\"five\" and \"fifth\": 406 times in 329 verses.",
    keyVerse: "1sa 17:40",
    appears: [
      { t: "David chooses \"five smooth stones\".", refs: ["1sa 17:40"] },
      { t: "Five loaves for the five thousand.", refs: ["mat 14:17-21", "mat 16:9"] },
      { t: "Five wise and five foolish virgins.", refs: ["mat 25:2"] },
      { t: "\"Five of you shall chase an hundred\".", refs: ["lev 26:8"] },
      { t: "Tabernacle curtains coupled in fives.", refs: ["exo 26:3"] },
    ],
    views: [
      { who: "Jewish tradition", t: "The Torah is the five books of Moses (the Pentateuch, \"five scrolls\"), and the Psalms are arranged as five books (1-41, 42-72, 73-89, 90-106, 107-150), each closing with a blessing; the rabbis compared them to the five books of Moses.", refs: ["psa 41:13", "psa 72:19", "psa 89:52", "psa 106:48"] },
      { who: "Some modern Christian writers", t: "Call five the number of grace. That has little support in the text and is a recent reading.", refs: [] },
    ],
    caution: LATER,
  },
  {
    id: "6",
    n: "6",
    name: "Six",
    short: "The sixth day of work, when humans were made.",
    counted: "\"six\" and \"sixth\": 249 times in 233 verses.",
    keyVerse: "exo 20:9",
    appears: [
      { t: "Humans are made on the sixth day.", refs: ["gen 1:26-31"] },
      { t: "\"Six days shalt thou labour\"; a Hebrew servant serves six years.", refs: ["exo 20:9", "exo 21:2"] },
      { t: "The seraphim have six wings each.", refs: ["isa 6:2"] },
      { t: "Goliath is \"six cubits and a span\"; Nebuchadnezzar's image is sixty by six cubits.", refs: ["1sa 17:4", "dan 3:1"] },
      { t: "Six waterpots at Cana.", refs: ["jhn 2:6"] },
      { t: "\"His number is Six hundred threescore and six\".", refs: ["rev 13:18"] },
    ],
    views: [
      { who: "Many interpreters", t: "Six is the number of human work and of humanity, from the sixth day and the six working days.", refs: ["gen 1:31", "exo 20:9"] },
      { who: "Some interpreters", t: "Read six as falling one short of seven, and so as incompleteness, especially behind 666. This is a later reading.", refs: ["rev 13:18"] },
    ],
    caution: LATER,
  },
  {
    id: "7",
    n: "7",
    name: "Seven",
    short: "Completion and rest: the seventh day, sevens of years, the sevens of Revelation.",
    counted: "\"seven\" 463, \"seventh\" 120 and \"sevenfold\" 6 times (589), plus \"by sevens\" twice: 591 in 495 verses. In Revelation alone, \"seven\" 54 times and \"seventh\" 5 times, in 36 verses.",
    keyVerse: "gen 2:3",
    appears: [
      { t: "God rests and blesses \"the seventh day\".", refs: ["gen 2:2-3"] },
      { t: "Clean animals go into the ark \"by sevens\".", refs: ["gen 7:2"] },
      { t: "Beersheba: seven ewe lambs as witness to an oath. In Hebrew, \"swear\" (shava) sounds like \"seven\" (sheva).", refs: ["gen 21:28-31"] },
      { t: "Seven fat and seven lean cows, which Joseph says are seven years.", refs: ["gen 41:26-27"] },
      { t: "The sabbath year and the seven sabbaths of years.", refs: ["lev 25:4", "lev 25:8"] },
      { t: "Jericho: seven priests, seven trumpets, seven days, seven times round on the seventh.", refs: ["jos 6:4"] },
      { t: "Naaman washes seven times; words \"purified seven times\".", refs: ["2ki 5:10", "psa 12:6"] },
      { t: "Zechariah's lampstand of seven lamps, \"the eyes of the LORD\".", refs: ["zec 4:2", "zec 4:10"] },
      { t: "Forgive \"Until seventy times seven\".", refs: ["mat 18:21-22"] },
      { t: "Seven churches, seals, trumpets and vials in Revelation (see Patterns).", refs: ["rev 1:11"] },
    ],
    views: [
      { who: "Jewish and Christian interpreters", t: "Widely read seven as completeness or fullness, rooted in the seven days of creation and the Sabbath.", refs: ["gen 2:2-3", "exo 20:11"] },
      { who: "Scholars of the ancient Near East", t: "Note that seven marked a full set across the region, for example in Ugaritic poems where things happen over seven days.", refs: [] },
      { who: "Hebrew", t: "Strong's gives sheva the sense \"the sacred full one\", which is itself an old interpretation printed in a dictionary.", refs: [] },
    ],
    caution: "Seven often just counts (seven sons, seven years). The \"completeness\" reading is strongest where the text builds on the creation week.",
    see: [
      { href: `${FEASTS_PATH}#calendar`, label: "Feasts: the sacred calendar of sevens" },
      { href: `${FEASTS_PATH}#jubilee`, label: "Feasts: sabbath years and the Jubilee" },
    ],
  },
  {
    id: "8",
    n: "8",
    name: "Eight",
    short: "The eighth day: circumcision, a new start.",
    counted: "\"eight\" and \"eighth\": 119 times in 117 verses.",
    keyVerse: "gen 17:12",
    appears: [
      { t: "Circumcision on the eighth day; Jesus is circumcised after eight days.", refs: ["gen 17:12", "luk 2:21"] },
      { t: "Priests begin their service on the eighth day; Tabernacles ends with an eighth day.", refs: ["lev 9:1", "lev 23:36", "lev 23:39"] },
      { t: "\"Eight souls were saved by water\"; Noah \"the eighth person\".", refs: ["1pe 3:20", "2pe 2:5"] },
      { t: "Jesse \"had eight sons\" in 1 Samuel; 1 Chronicles lists David as the seventh (the lists differ).", refs: ["1sa 17:12", "1ch 2:15"] },
      { t: "\"After eight days\" Jesus appears to Thomas.", refs: ["jhn 20:26"] },
    ],
    views: [
      { who: "Early Christian writers", t: "Called Sunday \"the eighth day\", the first of a new creation (for example the Epistle of Barnabas and Justin Martyr). Many early baptisteries were eight-sided for the same reason.", refs: ["1pe 3:20-21"] },
      { who: "Jewish tradition", t: "The eighth day of circumcision is the covenant's sign; the rabbis noted it may even be done on the Sabbath.", refs: ["gen 17:12", "lev 12:3"] },
    ],
    caution: LATER,
    see: [{ href: `${COVENANTS_PATH}#cov-abraham`, label: "Covenants: Abraham and circumcision" }],
  },
  {
    id: "10",
    n: "10",
    name: "Ten",
    short: "The ten words of the law, tithes, a full count.",
    counted: "\"ten\" and \"tenth\": 330 times in 290 verses.",
    keyVerse: "exo 34:28",
    appears: [
      { t: "\"The ten commandments\", in Hebrew \"the ten words\".", refs: ["exo 34:28", "deu 4:13", "deu 10:4"] },
      { t: "Abraham pleads down to ten righteous.", refs: ["gen 18:32"] },
      { t: "Israel \"have tempted me now these ten times\".", refs: ["num 14:22"] },
      { t: "The tithe, a tenth.", refs: ["gen 14:20", "lev 27:32", "mal 3:10"] },
      { t: "Daniel's ten days; the ten horns, which the text says are ten kings.", refs: ["dan 1:12", "dan 7:7", "dan 7:24"] },
      { t: "Ten virgins, ten lepers, ten servants with ten pounds.", refs: ["mat 25:1", "luk 17:12", "luk 19:13"] },
      { t: "\"Tribulation ten days\".", refs: ["rev 2:10"] },
    ],
    views: [
      { who: "Many interpreters", t: "Ten is a whole, rounded count, like fingers on two hands.", refs: [] },
      { who: "Jewish tradition", t: "Counts ten plagues (the text never numbers them) and ten trials of Abraham. A minyan of ten is needed for public prayer; the Talmud draws the ten from \"this evil congregation\", the ten spies.", refs: ["exo 7:14-12:30", "num 14:27"] },
    ],
    caution: LATER,
  },
  {
    id: "12",
    n: "12",
    name: "Twelve",
    short: "The people of God: twelve tribes, twelve apostles.",
    counted: "\"twelve\" and \"twelfth\": 212 times in 183 verses. \"Twelve tribes\" in 10 verses.",
    keyVerse: "mat 19:28",
    appears: [
      { t: "\"The sons of Jacob were twelve\"; \"all these are the twelve tribes of Israel\".", refs: ["gen 35:22", "gen 49:28"] },
      { t: "Twelve pillars, twelve stones on the high priest's breastplate, twelve stones from the Jordan, Elijah's twelve stones.", refs: ["exo 24:4", "exo 28:21", "jos 4:3", "1ki 18:31"] },
      { t: "Jesus calls twelve; they will sit on twelve thrones.", refs: ["mat 10:1-4", "mat 19:28"] },
      { t: "Twelve baskets left over.", refs: ["mat 14:20"] },
      { t: "Jesus in the temple at twelve.", refs: ["luk 2:42"] },
      { t: "The woman with twelve stars; the city's twelve gates and foundations; the tree with twelve fruits.", refs: ["rev 12:1", "rev 21:12-14", "rev 22:2"] },
    ],
    views: [
      { who: "Most interpreters", t: "Twelve stands for Israel, the whole people of God, because of the tribes; the text itself makes that link in Revelation 21.", refs: ["rev 21:12-14"] },
      { who: "Many New Testament scholars", t: "Read Jesus choosing twelve as a sign that he was gathering and restoring Israel.", refs: ["mat 19:28", "luk 22:30"] },
      { who: "Acts", t: "The eleven make up the number again with Matthias.", refs: ["act 1:26"] },
    ],
    caution: LATER,
    see: [{ href: `${TEMPLES_PATH}#priests`, label: "Temples: the breastplate of twelve stones" }],
  },
  {
    id: "14",
    n: "14",
    name: "Fourteen",
    short: "Matthew's three sets of fourteen generations.",
    counted: "\"fourteen\" and \"fourteenth\": 51 times in 48 verses. \"Fourteen generations\" three times, all in Matthew 1:17.",
    keyVerse: "mat 1:17",
    appears: [
      { t: "Abraham to David, David to the exile, the exile to Christ: fourteen generations each.", refs: ["mat 1:17"] },
      { t: "Jacob serves fourteen years for Leah and Rachel.", refs: ["gen 31:41"] },
      { t: "Passover is kept on the fourteenth day of the first month.", refs: ["exo 12:6", "num 9:5"] },
      { t: "Paul's \"fourteen years ago\" and \"fourteen years after\".", refs: ["2co 12:2", "gal 2:1"] },
    ],
    views: [
      { who: "Many scholars", t: "Suggest Matthew chose fourteen because the Hebrew letters of David's name, D-W-D, add up to 14 (4 + 6 + 4). Matthew does not say so.", refs: ["mat 1:1", "mat 1:17"] },
      { who: "Scholars on the list itself", t: "Matthew's middle set skips kings that Chronicles names (Ahaziah, Joash and Amaziah fall between Joram and Ozias), and the last set has thirteen names unless Jechonias is counted twice. So the fourteens are a pattern Matthew shaped, not a full roll.", refs: ["mat 1:8", "1ch 3:11-12", "mat 1:12-16"] },
    ],
    caution: LATER,
    see: [{ href: `${GENEALOGIES_PATH}#jesus`, label: "Genealogies: Matthew and Luke side by side" }],
  },
  {
    id: "40",
    n: "40",
    name: "Forty",
    short: "Testing and preparation; a generation.",
    counted: "\"forty\" and \"fortieth\": 162 times in 149 verses. \"Forty days\" in 22 verses, \"forty days and forty nights\" in 11, \"forty years\" in 45.",
    keyVerse: "mat 4:2",
    appears: [
      { t: "The flood, Sinai, the wilderness, Elijah, Nineveh, Jesus' fast and the forty days after Easter (see Patterns).", refs: ["gen 7:12", "exo 24:18", "num 14:33-34", "1ki 19:8", "jon 3:4", "mat 4:2", "act 1:3"] },
      { t: "Saul, David and Solomon each reign forty years; the land rests forty years under the judges.", refs: ["act 13:21", "2sa 5:4", "1ki 11:42", "jdg 3:11"] },
      { t: "Moses' life in three forties: forty when he leaves Egypt, forty more before the bush, 120 at his death.", refs: ["act 7:23", "act 7:30", "deu 34:7"] },
      { t: "No more than forty stripes; Paul \"forty stripes save one\" five times.", refs: ["deu 25:3", "2co 11:24"] },
      { t: "Goliath comes out forty days; Ezekiel lies on his side forty days, \"each day for a year\".", refs: ["1sa 17:16", "ezk 4:6"] },
    ],
    views: [
      { who: "Many interpreters, Jewish and Christian", t: "Forty marks a time of testing, trial or preparation, mostly from the wilderness, which the text calls a time \"to humble thee, and to prove thee\".", refs: ["deu 8:2"] },
      { who: "Many scholars", t: "Forty years was a round figure for a generation, as in \"Forty years long was I grieved with this generation\".", refs: ["psa 95:10", "num 32:13"] },
      { who: "Christian practice", t: "Lent's forty days follow Jesus' forty days in the wilderness.", refs: ["mat 4:1-2"] },
    ],
    caution: "Forty is often a round number, so be careful about reading meaning into every use.",
  },
  {
    id: "50",
    n: "50",
    name: "Fifty",
    short: "Release: the Jubilee year and Pentecost.",
    counted: "\"fifty\" and \"fiftieth\": 161 times in 142 verses. The KJV spells it \"jubile\" (22 times in 20 verses); \"Pentecost\" 3 times.",
    keyVerse: "lev 25:10",
    appears: [
      { t: "\"Ye shall hallow the fiftieth year, and proclaim liberty\": the Jubilee.", refs: ["lev 25:10-11"] },
      { t: "\"Number fifty days\" to the feast of weeks; Pentecost (Greek \"fiftieth\") in Acts.", refs: ["lev 23:16", "deu 16:9-10", "act 2:1"] },
      { t: "Levites serve from thirty to fifty.", refs: ["num 4:3", "num 8:25"] },
      { t: "Abraham begins at fifty righteous.", refs: ["gen 18:24"] },
      { t: "Rulers of fifties; Obadiah hides prophets \"by fifty\"; the crowd sits \"by fifties\".", refs: ["exo 18:21", "1ki 18:4", "mrk 6:40"] },
      { t: "\"Thou art not yet fifty years old\".", refs: ["jhn 8:57"] },
    ],
    views: [
      { who: "Jewish tradition", t: "Shavuot, fifty days after Passover, came to be remembered as the time the law was given at Sinai.", refs: ["exo 19:1"] },
      { who: "Christian traditions", t: "Pentecost is the gift of the Spirit fifty days after Easter; many read the Jubilee's \"liberty\" in Jesus' words at Nazareth.", refs: ["act 2:1-4", "luk 4:18-19"] },
      { who: "Scholars", t: "Debate whether the Jubilee was ever kept in full; the Bible records no year when it was.", refs: [] },
    ],
    caution: LATER,
    see: [
      { href: `${FEASTS_PATH}#jubilee`, label: "Feasts: sabbath years and the Jubilee" },
      { href: `${FEASTS_PATH}#pilgrim`, label: "Feasts: the feast of weeks" },
    ],
  },
  {
    id: "70",
    n: "70",
    name: "Seventy",
    short: "The nations, the elders, the exile, the seventy weeks.",
    counted: "\"seventy\" 61 times, \"threescore and ten\" 22 times and \"threescore years and ten\" once: 84 in 83 verses.",
    keyVerse: "dan 9:24",
    appears: [
      { t: "Jacob's family going into Egypt: seventy souls.", refs: ["gen 46:27", "exo 1:5"] },
      { t: "Seventy elders at Sinai and in the wilderness.", refs: ["exo 24:1", "exo 24:9", "num 11:16", "num 11:24-25"] },
      { t: "Seventy years of Babylon, \"to fulfil threescore and ten years\" of sabbaths.", refs: ["jer 25:11-12", "jer 29:10", "2ch 36:21", "zec 1:12"] },
      { t: "Daniel reads Jeremiah's seventy years, and Gabriel speaks of \"Seventy weeks\".", refs: ["dan 9:2", "dan 9:24-27"] },
      { t: "Jesus sends out \"other seventy also\".", refs: ["luk 10:1", "luk 10:17"] },
      { t: "Lamech's \"seventy and sevenfold\"; Jesus' \"Until seventy times seven\".", refs: ["gen 4:24", "mat 18:22"] },
      { t: "Elim's seventy palm trees; \"threescore years and ten\" of a life.", refs: ["exo 15:27", "psa 90:10"] },
    ],
    views: [
      { who: "Jewish tradition", t: "Counts seventy nations in the Table of Nations of Genesis 10 (how you count the names changes the total) and speaks of the seventy languages. The great Sanhedrin of seventy-one was modelled on Moses and the seventy elders.", refs: ["gen 10:32", "num 11:16"] },
      { who: "The Septuagint", t: "The Greek Old Testament is named \"the Seventy\" from the story (the Letter of Aristeas) of seventy-two translators.", refs: [] },
      { who: "Textual scholars", t: "Luke 10:1 reads \"seventy\" in some old manuscripts and \"seventy-two\" in others; translations differ. In Matthew 18:22 the Greek can mean seventy-seven (as in Gen 4:24 in the Greek Old Testament) or seventy times seven.", refs: ["luk 10:1", "mat 18:22", "gen 4:24"] },
    ],
    proposals: [
      { who: "Many Christian interpreters", t: "Count Daniel's seventy weeks of years (490) to the coming and death of the Messiah.", refs: ["dan 9:25-26"] },
      { who: "Many critical scholars", t: "Read them as ending in the crisis under Antiochus IV in the 160s BC.", refs: ["dan 9:27", "dan 11:31"] },
      { who: "Traditional Jewish commentators (such as Rashi)", t: "Count them to the destruction of the Second Temple.", refs: ["dan 9:26"] },
      { who: "Dispensational Christians", t: "Put a gap before the seventieth week, which they place in the future.", refs: ["dan 9:27"] },
    ],
    caution: "The seventy weeks are among the most argued-over verses in the Bible. Each reading above is held by serious readers.",
    see: [
      { href: `${VISIONS_PATH}#ful-dan9`, label: "Visions: the seventy weeks read side by side" },
      { href: `${VISIONS_PATH}#see-daniel8-12`, label: "Visions: Daniel 8 to 12" },
    ],
  },
  {
    id: "120",
    n: "120",
    name: "A hundred and twenty",
    short: "Moses' years, the limit of Genesis 6, the first church gathered.",
    counted: "\"an hundred and twenty\" meaning exactly 120 in 11 verses (bigger numbers such as 120,000 and 127 left out).",
    keyVerse: "deu 34:7",
    appears: [
      { t: "\"Yet his days shall be an hundred and twenty years\".", refs: ["gen 6:3"] },
      { t: "Moses dies at 120, \"his eye was not dim\".", refs: ["deu 31:2", "deu 34:7"] },
      { t: "120 priests with trumpets at the temple's dedication.", refs: ["2ch 5:12"] },
      { t: "Darius sets 120 princes over the kingdom.", refs: ["dan 6:1"] },
      { t: "About 120 disciples gather before Pentecost.", refs: ["act 1:15"] },
    ],
    views: [
      { who: "Readers of Genesis 6:3", t: "Some take it as a limit on human life; others, including Rashi, as 120 years of patience before the flood.", refs: ["gen 6:3"] },
      { who: "Many interpreters", t: "Note that 120 is three forties, matching Moses' life.", refs: ["act 7:23", "act 7:30", "deu 34:7"] },
      { who: "Jewish custom", t: "\"May you live to 120\" is a birthday wish, after Moses.", refs: [] },
    ],
    caution: LATER,
  },
  {
    id: "144000",
    n: "144,000",
    name: "A hundred and forty-four thousand",
    short: "Twelve thousand from each of twelve tribes, sealed.",
    counted: "\"an hundred and forty and four thousand\" (Rev 7:4), \"an hundred forty and four thousand\" (Rev 14:1) and \"the hundred and forty and four thousand\" (Rev 14:3). The wall of the city is 144 cubits.",
    keyVerse: "rev 7:4",
    appears: [
      { t: "Twelve thousand sealed from each tribe.", refs: ["rev 7:4-8"] },
      { t: "Right after: \"a great multitude, which no man could number\".", refs: ["rev 7:9"] },
      { t: "The 144,000 stand with the Lamb on mount Sion.", refs: ["rev 14:1-5"] },
      { t: "The wall measures 144 cubits.", refs: ["rev 21:17"] },
      { t: "The list leaves out Dan and Ephraim, and names Joseph and Manasses.", refs: ["rev 7:5-8"] },
    ],
    views: [
      { who: "Many interpreters", t: "Read it as 12 x 12 x 1,000, the whole people of God, and see the countless multitude as the same people seen another way.", refs: ["rev 7:4", "rev 7:9"] },
      { who: "Many dispensational Christians", t: "Read it as literal Jewish believers in a future tribulation.", refs: ["rev 7:4"] },
      { who: "Jehovah's Witnesses", t: "Hold that exactly 144,000 go to heaven to rule with Christ.", refs: ["rev 14:1-3"] },
      { who: "Irenaeus", t: "Linked Dan's absence to a belief that the Antichrist would come from Dan.", refs: ["jer 8:16"] },
    ],
    caution: LATER,
    see: [{ href: `${VISIONS_PATH}#see-revelation`, label: "Visions: Revelation" }],
  },
  {
    id: "153",
    n: "153",
    name: "A hundred and fifty-three",
    short: "The fish in the net, John 21.",
    counted: "Once in the Bible: \"an hundred and fifty and three\".",
    keyVerse: "jhn 21:11",
    appears: [
      { t: "After the risen Jesus tells them where to cast, the net holds 153 great fish \"and ... yet was not the net broken\".", refs: ["jhn 21:6", "jhn 21:11"] },
    ],
    views: [{ who: "Many commentators", t: "Take it first as an eyewitness detail: someone counted the catch. The other readings are offered on top of that.", refs: ["jhn 21:11"] }],
    proposals: [
      { who: "Jerome (on Ezekiel 47)", t: "Wrote that writers on fishing (he names Oppian) counted 153 kinds of fish, so the catch stands for every kind of people. Scholars point out that Oppian's surviving poem does not give that figure.", refs: ["ezk 47:9-10"] },
      { who: "Augustine", t: "Noted that 153 is a triangular number, 1 + 2 + 3 ... + 17, and read 17 as 10 (the law) plus 7 (the Spirit).", refs: [] },
      { who: "J. A. Emerton (1958)", t: "Proposed gematria: in Ezekiel's vision of fishermen \"from En-gedi even unto En-eglaim\", the Hebrew letters of Gedi and Eglaim add up to 17 and 153.", refs: ["ezk 47:10"] },
      { who: "Cyril of Alexandria", t: "Is reported to have split it as 100 (the Gentiles) + 50 (Israel) + 3 (the Trinity).", refs: [] },
    ],
    caution: "None of these is in the text, and they do not agree. John only says the net held.",
  },
  {
    id: "666",
    n: "666",
    name: "Six hundred sixty-six",
    short: "\"The number of the beast\", and the 616 of some early manuscripts.",
    counted: "666 in 4 verses: Solomon's gold (1 Kgs 10:14 and 2 Chr 9:13), the sons of Adonikam (Ezra 2:13; Nehemiah 7:18 has 667) and Revelation 13:18.",
    keyVerse: "rev 13:18",
    appears: [
      { t: "\"Let him that hath understanding count the number of the beast: for it is the number of a man\".", refs: ["rev 13:18"] },
      { t: "Solomon's yearly gold: \"six hundred threescore and six talents\".", refs: ["1ki 10:14", "2ch 9:13"] },
      { t: "Adonikam's family: 666 in Ezra, 667 in Nehemiah.", refs: ["ezr 2:13", "neh 7:18"] },
    ],
    views: [
      { who: "Manuscripts", t: "Most read 666. Some early ones read 616, among them a papyrus from Oxyrhynchus (P115, about the 3rd century) and Codex Ephraemi (5th century). Irenaeus, about 180, knew copies with 616 and argued for 666.", refs: ["rev 13:18"] },
    ],
    proposals: [
      { who: "Many modern scholars", t: "Nero Caesar written in Hebrew letters, נרון קסר (Neron Qesar), adds up to 666. Spelled from the Latin form Nero, without the final n (נרו קסר), it gives 616, which would explain the variant.", refs: ["rev 13:18", "rev 17:10-11"] },
      { who: "Some interpreters", t: "Note 666 is the triangular number of 36 (1 + 2 ... + 36), and read it as six repeated, short of seven.", refs: [] },
      { who: "Irenaeus", t: "Tested Greek names that add to 666 (such as Lateinos) but warned against being sure, since John did not name him.", refs: [] },
      { who: "Through history", t: "Readers have matched 666 to emperors, popes, rulers and products. None has gained general acceptance.", refs: [] },
    ],
    caution: "Revelation asks the reader to \"count\", but does not give the answer. Treat every name as a proposal.",
    see: [{ href: LETTERS_AS_NUMBERS_PATH, label: "Letters as numbers: try the letter values yourself" }],
  },
  {
    id: "1000",
    n: "1,000",
    name: "A thousand",
    short: "Fullness beyond counting; the thousand years of Revelation 20.",
    counted: "\"thousand\" 521 and \"thousands\" 62 times (583 in 440 verses). \"Thousand years\" in 9 verses, six of them in Revelation 20:2-7.",
    keyVerse: "rev 20:6",
    appears: [
      { t: "Satan bound and the saints reigning \"a thousand years\".", refs: ["rev 20:2-7"] },
      { t: "\"A thousand years in thy sight are but as yesterday\"; \"one day is with the Lord as a thousand years\".", refs: ["psa 90:4", "2pe 3:8"] },
      { t: "Mercy \"to a thousand generations\"; \"the cattle upon a thousand hills\".", refs: ["deu 7:9", "psa 50:10"] },
      { t: "\"A day in thy courts is better than a thousand\".", refs: ["psa 84:10"] },
    ],
    views: [{ who: "Many interpreters", t: "Read a thousand as a vast, full number rather than a tally.", refs: ["psa 50:10"] }],
    proposals: [
      { who: "Premillennialists", t: "Christ returns and then reigns on earth for the thousand years. Justin Martyr and Irenaeus held an early form; many evangelicals today, including dispensationalists.", refs: ["rev 20:4"] },
      { who: "Amillennialists", t: "The thousand years are the present age of Christ's reign, the number standing for completeness. Augustine (City of God, book 20) set this out, and Catholic, Orthodox and many Protestant churches follow it.", refs: ["rev 20:2-3"] },
      { who: "Postmillennialists", t: "The gospel spreads into a long golden age before Christ returns; common among 18th- and 19th-century Protestants.", refs: ["rev 20:4-6"] },
      { who: "Jewish tradition", t: "A Talmudic saying (Sanhedrin 97a) gives the world six thousand years and a seventh thousand desolate, like the sabbatical year, citing Psalm 90:4.", refs: ["psa 90:4"] },
    ],
    caution: "The thousand years appear in one passage. How to read them divides churches, and each view is held in good faith.",
    see: [{ href: `${VISIONS_PATH}#see-revelation`, label: "Visions: Revelation" }],
  },
];

/* ---------------- patterns ---------------- */

export type Pattern = { id: string; name: string; intro: string; items: Line[]; note?: string; see?: SeeAlso[] };

export const PATTERNS: Pattern[] = [
  {
    id: "genesis",
    name: "Sevens in Genesis 1",
    intro: "Seven days, with the seventh blessed. Here is what we counted in the KJV and the Hebrew on the site.",
    items: [
      { t: "The days are numbered one to six, then \"the seventh day\" three times in Gen 2:2-3, the day God blessed and \"sanctified\".", refs: ["gen 2:2-3"] },
      { t: "\"God saw that it was good\", word for word in the KJV: 5 times (verses 10, 12, 18, 21, 25). Add \"God saw the light, that it was good\" (verse 4) and \"behold, it was very good\" (verse 31) and God sees good 7 times.", refs: ["gen 1:4", "gen 1:10", "gen 1:12", "gen 1:18", "gen 1:21", "gen 1:25", "gen 1:31"] },
      { t: "Genesis 1:1 in Hebrew has 7 words and 28 letters (4 x 7), counted in the Westminster Leningrad text on the site.", refs: ["gen 1:1"] },
      { t: "Genesis 2:1-3 has 35 words (5 x 7) if words joined by a hyphen (maqaf) are counted separately; 30 if they are counted as one. The pattern depends on how you count.", refs: ["gen 2:1-3"] },
      { t: "Scholars note other sevens in the chapter, such as how often \"God\" or \"earth\" occurs in Hebrew. Counts vary with method, so we have not listed them.", refs: [] },
    ],
  },
  {
    id: "revelation",
    name: "The sevens of Revelation",
    intro: "Revelation is built in sevens. In the KJV \"seven\" appears 54 times and \"seventh\" 5 times, in 36 verses.",
    items: [
      { t: "Seven churches, each with a letter.", refs: ["rev 1:11", "rev 2:1-3:22"] },
      { t: "Seven seals on the scroll, opened one by one.", refs: ["rev 5:1", "rev 6:1-8:1"] },
      { t: "Seven trumpets.", refs: ["rev 8:2", "rev 8:6-11:15"] },
      { t: "Seven bowls (the KJV says \"vials\") of wrath.", refs: ["rev 15:7", "rev 16:1-21"] },
      { t: "Also seven Spirits, golden candlesticks, stars, horns and eyes, thunders, heads and kings.", refs: ["rev 1:4", "rev 1:20", "rev 5:6", "rev 10:3-4", "rev 17:9-10"] },
    ],
    note: "Readers differ on whether the seals, trumpets and bowls follow one another in time or tell the same events three times over, each more intense.",
    see: [{ href: `${VISIONS_PATH}#see-revelation`, label: "Visions: Revelation" }],
  },
  {
    id: "forty",
    name: "Forty days and forty years",
    intro: "\"Forty days\" appears in 22 verses of the KJV and \"forty years\" in 45.",
    items: [
      { t: "The flood: rain forty days and forty nights; Noah waits forty days to open the window.", refs: ["gen 7:4", "gen 7:12", "gen 7:17", "gen 8:6"] },
      { t: "Moses on Sinai forty days and forty nights, and again after the golden calf.", refs: ["exo 24:18", "exo 34:28", "deu 9:9", "deu 9:18"] },
      { t: "The spies search the land forty days; Israel wanders forty years, \"each day for a year\".", refs: ["num 13:25", "num 14:33-34", "deu 8:2"] },
      { t: "Elijah walks forty days to Horeb on one meal.", refs: ["1ki 19:8"] },
      { t: "\"Yet forty days, and Nineveh shall be overthrown\".", refs: ["jon 3:4"] },
      { t: "Jesus is forty days in the wilderness, fasting in Matthew and Luke.", refs: ["mat 4:2", "mrk 1:13", "luk 4:2"] },
      { t: "The risen Jesus is seen \"forty days\" before the ascension.", refs: ["act 1:3"] },
    ],
  },
  {
    id: "three",
    name: "Three days",
    intro: "In the KJV \"three days\" appears 63 times and \"the third day\" 52 times.",
    items: [
      { t: "Abraham's journey to Moriah.", refs: ["gen 22:4"] },
      { t: "Joseph holds his brothers three days, then frees them on the third.", refs: ["gen 42:17-18"] },
      { t: "Sinai: \"be ready against the third day\".", refs: ["exo 19:11", "exo 19:16"] },
      { t: "Esther fasts three days and goes in to the king on the third.", refs: ["est 4:16", "est 5:1"] },
      { t: "Jonah in the fish three days and three nights, which Jesus applies to himself.", refs: ["jon 1:17", "mat 12:40"] },
      { t: "\"Destroy this temple, and in three days I will raise it up\".", refs: ["jhn 2:19"] },
      { t: "Raised \"the third day\".", refs: ["luk 24:46", "1co 15:4"] },
    ],
    note: "\"Three days and three nights\" (Matt 12:40) and \"the third day\" are counted the way people then counted, with part of a day as a day. Readers explain the timing in different ways.",
  },
  {
    id: "twelve",
    name: "Twelve",
    intro: "Twelve tribes become twelve apostles, and both are written on the holy city.",
    items: [
      { t: "The twelve tribes, named in Jacob's blessing.", refs: ["gen 49:28"] },
      { t: "The twelve apostles, named.", refs: ["mat 10:2-4", "luk 6:13-16"] },
      { t: "The twelve on twelve thrones \"judging the twelve tribes\".", refs: ["mat 19:28"] },
      { t: "The city's twelve gates with the names of the tribes, twelve foundations with the names of the apostles, twelve pearls.", refs: ["rev 21:12", "rev 21:14", "rev 21:21"] },
      { t: "The city is twelve thousand furlongs; twelve precious stones; a tree of twelve fruits.", refs: ["rev 21:16", "rev 21:19-20", "rev 22:2"] },
    ],
    see: [{ href: `${GENEALOGIES_PATH}#tribes`, label: "Genealogies: the twelve tribes" }],
  },
];

/* ---------------- symbols ---------------- */

export type SymbolItem = { name: string; t: string; refs: Ref[]; views: View[] };
export type SymbolGroup = { id: string; name: string; note: string; items: SymbolItem[]; see?: SeeAlso[] };

export const SYMBOLS: SymbolGroup[] = [
  {
    id: "colours",
    name: "Colours",
    note: "The tabernacle's curtains were \"fine twined linen, and blue, and purple, and scarlet\". Colour often just describes, but some uses are plainly symbolic, and a few verses explain themselves.",
    items: [
      {
        name: "White",
        t: "\"Though your sins be as scarlet, they shall be as white as snow\"; the Ancient of days in white; Jesus' clothes \"white as the light\"; robes \"made ... white in the blood of the Lamb\".",
        refs: ["isa 1:18", "dan 7:9", "mat 17:2", "rev 7:14"],
        views: [{ who: "The text itself", t: "\"The fine linen is the righteousness of saints\": white as purity and being made right.", refs: ["rev 19:8"] }],
      },
      {
        name: "Purple",
        t: "In the tabernacle; worn by the kings of Midian; put on Jesus to mock him as a king; Lydia \"a seller of purple\"; the woman of Babylon.",
        refs: ["exo 26:1", "jdg 8:26", "mrk 15:17", "act 16:14", "rev 17:4"],
        views: [{ who: "Historians", t: "Purple dye came from murex sea snails and was very costly, so purple meant royalty and wealth.", refs: [] }],
      },
      {
        name: "Scarlet",
        t: "Rahab's \"line of scarlet thread\"; scarlet with cedar and hyssop in cleansing; the robe put on Jesus.",
        refs: ["jos 2:18", "lev 14:4", "num 19:6", "mat 27:28", "heb 9:19"],
        views: [
          { who: "Isaiah", t: "Uses scarlet for sin, contrasted with snow.", refs: ["isa 1:18"] },
          { who: "Early Christian writers", t: "1 Clement read Rahab's scarlet cord as a sign of redemption through the Lord's blood.", refs: ["jos 2:18"] },
        ],
      },
      {
        name: "Blue",
        t: "A \"ribband of blue\" on the fringes \"that ye may look upon it, and remember\"; the robe of the ephod \"all of blue\"; the ark covered in blue.",
        refs: ["num 15:38-39", "exo 28:31", "num 4:6"],
        views: [{ who: "Jewish tradition", t: "The Talmud says this blue (tekhelet) is like the sea, the sea like the sky, and the sky like the throne of glory.", refs: ["num 15:39"] }],
      },
    ],
    see: [{ href: `${TEMPLES_PATH}#tabernacle`, label: "Temples: the Tabernacle, its curtains and colours" }],
  },
  {
    id: "materials",
    name: "Materials",
    note: "In the tabernacle, the nearer to the ark, the more precious the metal. Most uses of gold, bronze or cedar are just what things were made of.",
    items: [
      {
        name: "Gold",
        t: "The ark, the mercy seat and the lampstand of pure gold; the temple overlaid with gold; the magi's gift; the city of pure gold.",
        refs: ["exo 25:11", "exo 25:17", "exo 25:31", "1ki 6:22", "mat 2:11", "rev 21:18"],
        views: [
          { who: "Many interpreters", t: "Gold stands for God's presence, kingship and glory.", refs: [] },
          { who: "The text itself", t: "Faith is \"much more precious than of gold that perisheth, though it be tried with fire\".", refs: ["1pe 1:7"] },
          { who: "Early Christian writers (Irenaeus and others)", t: "Read the magi's gifts as gold for a king, frankincense for God, myrrh for his death.", refs: ["mat 2:11"] },
        ],
      },
      {
        name: "Bronze (KJV \"brass\")",
        t: "The altar of burnt offering and the laver; the serpent on the pole; the risen Christ's feet \"like unto fine brass\". The KJV's \"brass\" is usually what we call bronze or copper.",
        refs: ["exo 27:2", "exo 30:18", "num 21:9", "rev 1:15"],
        views: [{ who: "Some interpreters", t: "Since bronze stood at the altar where sin was dealt with, they read it as judgment and sacrifice.", refs: ["exo 27:2"] }],
      },
      {
        name: "Cedar",
        t: "The cedars of Lebanon for the temple; David's \"house of cedar\"; cedar wood in cleansing; the righteous \"grow like a cedar\".",
        refs: ["1ki 5:6", "2sa 7:2", "lev 14:4", "psa 92:12"],
        views: [
          { who: "Many interpreters", t: "Strength, majesty and lasting things; Ezekiel plants a cedar twig as a picture of a coming king.", refs: ["ezk 17:22-23"] },
          { who: "Isaiah", t: "Also uses the cedars for pride that will be brought low.", refs: ["isa 2:12-13"] },
        ],
      },
    ],
    see: [{ href: `${TEMPLES_PATH}#solomon`, label: "Temples: Solomon's Temple" }],
  },
  {
    id: "animals",
    name: "Animals",
    note: "The same animal can stand for opposite things; context decides. Many animals in the Bible are just animals.",
    items: [
      {
        name: "Lamb",
        t: "\"God will provide himself a lamb\"; the Passover lamb; \"as a lamb to the slaughter\"; \"Behold the Lamb of God\"; \"a Lamb as it had been slain\".",
        refs: ["gen 22:8", "exo 12:3-5", "isa 53:7", "jhn 1:29", "rev 5:6"],
        views: [
          { who: "Jewish tradition", t: "The Passover lamb remembers the night of the Exodus.", refs: ["exo 12:26-27"] },
          { who: "Christian traditions", t: "Read Jesus as the Lamb: \"Christ our passover is sacrificed for us\".", refs: ["1co 5:7", "1pe 1:19"] },
        ],
      },
      {
        name: "Lion",
        t: "\"Judah is a lion's whelp\"; \"the Lion of the tribe of Juda\"; but also the devil \"as a roaring lion\".",
        refs: ["gen 49:9", "rev 5:5", "1pe 5:8"],
        views: [{ who: "Many interpreters", t: "Kingship and courage on one side, danger on the other: \"The lion hath roared, who will not fear?\"", refs: ["amo 3:8", "pro 28:1"] }],
      },
      {
        name: "Dove",
        t: "The dove returns with an olive leaf; the Spirit descends \"like a dove\"; \"harmless as doves\"; doves as the offering of the poor.",
        refs: ["gen 8:11", "mat 3:16", "mat 10:16", "luk 2:24"],
        views: [
          { who: "Christian traditions", t: "The dove is the Holy Spirit, from the baptism of Jesus.", refs: ["mat 3:16"] },
          { who: "Later culture", t: "The dove with an olive branch became a sign of peace, from Genesis 8.", refs: ["gen 8:11"] },
        ],
      },
      {
        name: "Serpent",
        t: "The serpent in the garden; the bronze serpent that healed; \"wise as serpents\".",
        refs: ["gen 3:1", "num 21:8-9", "mat 10:16"],
        views: [
          { who: "The text itself (Revelation)", t: "\"That old serpent, called the Devil, and Satan\". Genesis does not name the serpent, and Jewish readings vary.", refs: ["rev 12:9"] },
          { who: "Jesus in John", t: "Uses the bronze serpent lifted up as a picture of himself; Hezekiah later destroyed it when people burned incense to it.", refs: ["jhn 3:14", "2ki 18:4"] },
        ],
      },
      {
        name: "Eagle",
        t: "\"I bare you on eagles' wings\"; \"mount up with wings as eagles\"; the face of an eagle among the living creatures.",
        refs: ["exo 19:4", "deu 32:11", "isa 40:31", "ezk 1:10", "rev 4:7"],
        views: [
          { who: "Scholars", t: "The Hebrew nesher can also mean a vulture.", refs: ["mat 24:28"] },
          { who: "Christian tradition", t: "Jerome's pairing, standard in the West, makes the eagle the sign of John's Gospel; Irenaeus paired them differently.", refs: [] },
        ],
      },
    ],
  },
  {
    id: "objects",
    name: "Everyday things",
    note: "Bread, water, a door: Jesus' \"I am\" sayings take ordinary things and make them pictures. Most of the time they are still just bread and water.",
    items: [
      {
        name: "Oil",
        t: "The holy anointing oil; Samuel anoints David \"and the Spirit of the LORD came upon David\"; \"thou anointest my head with oil\"; anointing the sick.",
        refs: ["exo 30:25-30", "1sa 16:13", "psa 23:5", "jas 5:14"],
        views: [{ who: "Many interpreters", t: "Oil sets someone apart and is linked with the Spirit. \"Messiah\" (Hebrew) and \"Christ\" (Greek) both mean \"anointed one\".", refs: ["isa 61:1", "luk 4:18"] }],
      },
      {
        name: "Salt",
        t: "\"The salt of the covenant\"; \"a covenant of salt for ever\"; \"Ye are the salt of the earth\"; speech \"seasoned with salt\".",
        refs: ["lev 2:13", "num 18:19", "mat 5:13", "col 4:6"],
        views: [{ who: "Many interpreters", t: "Salt keeps food from spoiling, so it stands for lasting faithfulness. Salt could also ruin land.", refs: ["2ch 13:5", "jdg 9:45"] }],
      },
      {
        name: "Bread",
        t: "Manna; the shewbread; \"man doth not live by bread only\"; \"I am the bread of life\"; the broken bread at the Last Supper.",
        refs: ["exo 16:15", "exo 25:30", "deu 8:3", "jhn 6:35", "luk 22:19"],
        views: [{ who: "Christian traditions", t: "The bread of the Lord's Supper, understood differently by different churches.", refs: ["1co 10:16-17"] }],
      },
      {
        name: "Wine",
        t: "Melchizedek's bread and wine; \"wine that maketh glad the heart of man\"; water made wine at Cana; the cup of the new covenant.",
        refs: ["gen 14:18", "psa 104:15", "jhn 2:9-10", "mat 26:27-29"],
        views: [
          { who: "Many interpreters", t: "Joy and blessing, and the blood of the covenant.", refs: ["isa 25:6", "mat 26:28"] },
          { who: "The prophets", t: "Also the cup of God's wrath, and the winepress of judgment. And \"Wine is a mocker\".", refs: ["jer 25:15", "isa 63:3", "pro 20:1"] },
        ],
      },
      {
        name: "Water",
        t: "The waters at creation; water from the rock; still waters; the river from the temple; \"living water\".",
        refs: ["gen 1:2", "exo 17:6", "psa 23:2", "ezk 47:1-9", "jhn 4:10", "rev 22:1"],
        views: [{ who: "The text itself", t: "John explains the \"rivers of living water\": \"this spake he of the Spirit\".", refs: ["jhn 7:38-39"] }],
      },
      {
        name: "Light",
        t: "\"Let there be light\"; \"Thy word is a lamp unto my feet\"; \"The people that walked in darkness have seen a great light\"; \"I am the light of the world\".",
        refs: ["gen 1:3", "psa 119:105", "isa 9:2", "jhn 8:12"],
        views: [{ who: "The text itself", t: "\"God is light, and in him is no darkness at all\"; the city needs no sun.", refs: ["1jn 1:5", "rev 21:23"] }],
      },
      {
        name: "Rock",
        t: "\"He is the Rock, his work is perfect\"; water from the rock; the wise man built \"upon a rock\"; \"upon this rock I will build my church\".",
        refs: ["deu 32:4", "exo 17:6", "mat 7:24", "mat 16:18"],
        views: [
          { who: "Paul", t: "\"That Rock was Christ\".", refs: ["1co 10:4"] },
          { who: "On Matthew 16:18", t: "Catholic teaching reads the rock as Peter; many Protestants as Peter's confession of faith; others as Christ himself.", refs: ["mat 16:16-18"] },
        ],
      },
      {
        name: "Door",
        t: "\"Sin lieth at the door\"; blood on the doorposts at Passover; \"I am the door\"; \"I stand at the door, and knock\".",
        refs: ["gen 4:7", "exo 12:7", "jhn 10:9", "rev 3:20"],
        views: [{ who: "Many interpreters", t: "A way in, to safety or to God, and the choice to open it.", refs: ["rev 3:8"] }],
      },
      {
        name: "Vine",
        t: "\"Thou hast brought a vine out of Egypt\"; the song of the vineyard; \"I am the vine, ye are the branches\"; everyone \"under his vine\".",
        refs: ["psa 80:8", "isa 5:1-7", "jhn 15:5", "mic 4:4"],
        views: [{ who: "The text itself", t: "Isaiah explains: \"the vineyard of the LORD of hosts is the house of Israel\". Jesus calls himself \"the true vine\".", refs: ["isa 5:7", "jhn 15:1"] }],
      },
      {
        name: "Shepherd's staff",
        t: "\"Thy rod and thy staff they comfort me\"; Moses' rod; Aaron's rod that budded; \"I am the good shepherd\".",
        refs: ["psa 23:4", "exo 4:2-4", "num 17:8", "jhn 10:11"],
        views: [{ who: "Many interpreters", t: "Guidance, protection and God-given authority; kings and leaders were called shepherds.", refs: ["ezk 34:23", "mic 7:14"] }],
      },
    ],
  },
  {
    id: "body",
    name: "The body",
    note: "The Bible often speaks of God with human images (a hand, an arm, eyes). Most readers, Jewish and Christian, take these as pictures of what God does.",
    items: [
      {
        name: "Hand",
        t: "\"By strength of hand the LORD brought you out\"; \"a mighty hand, and ... an outstretched arm\"; \"Into thine hand I commit my spirit\".",
        refs: ["exo 13:3", "deu 26:8", "psa 31:5", "luk 23:46"],
        views: [
          { who: "Many interpreters", t: "Power and action.", refs: ["isa 59:1"] },
          { who: "Laying on of hands", t: "Passes on a task or a blessing, and puts a sin on the scapegoat.", refs: ["num 27:18", "act 6:6", "lev 16:21"] },
        ],
      },
      {
        name: "Right hand",
        t: "\"Thy right hand, O LORD, is become glorious in power\"; \"Sit thou at my right hand\"; Jacob crosses his hands to bless the younger son.",
        refs: ["exo 15:6", "psa 110:1", "gen 48:13-19"],
        views: [{ who: "Many interpreters", t: "Honour and authority. The New Testament puts the risen Christ there.", refs: ["act 7:55-56", "heb 1:3", "mat 26:64"] }],
      },
      {
        name: "Horn",
        t: "\"Mine horn is exalted in the LORD\"; \"the horn of my salvation\"; the horns of the altar; Samuel's horn of oil.",
        refs: ["1sa 2:1", "psa 18:2", "exo 27:2", "1ki 1:50", "1sa 16:1"],
        views: [{ who: "The text itself (Daniel)", t: "Explains its horns as kings: \"the ten horns ... are ten kings\", the ram's two horns \"the kings of Media and Persia\".", refs: ["dan 7:24", "dan 8:20"] }],
      },
      {
        name: "Eye",
        t: "\"The eyes of the LORD run to and fro throughout the whole earth\"; \"The light of the body is the eye\"; the Lamb's seven eyes.",
        refs: ["2ch 16:9", "mat 6:22-23", "rev 5:6"],
        views: [
          { who: "Many interpreters", t: "God's watchful care.", refs: ["psa 33:18"] },
          { who: "Scholars of Hebrew idiom", t: "An \"evil eye\" means a grudging, stingy spirit, and a \"bountiful eye\" a generous one.", refs: ["deu 15:9", "pro 23:6", "pro 22:9", "mat 20:15"] },
        ],
      },
    ],
  },
  {
    id: "places",
    name: "Places",
    note: "These are real places first. Their meaning grows from what happened there.",
    items: [
      {
        name: "Wilderness",
        t: "Forty years \"to humble thee, and to prove thee\"; Elijah under the juniper tree; John preaching; Jesus tempted.",
        refs: ["deu 8:2", "1ki 19:4", "mat 3:1", "mat 4:1"],
        views: [{ who: "Many interpreters", t: "A place of testing, and also of meeting and care: \"I will ... bring her into the wilderness, and speak comfortably unto her\".", refs: ["hos 2:14", "isa 40:3"] }],
      },
      {
        name: "Mountain",
        t: "Moriah, Sinai, Carmel, the Sermon on the Mount, the Transfiguration, the holy city seen from \"a great and high mountain\".",
        refs: ["gen 22:2", "exo 19:20", "1ki 18:19-20", "mat 5:1", "mat 17:1-2", "rev 21:10"],
        views: [
          { who: "Many interpreters", t: "The place where heaven and earth meet. Hebrews sets mount Sinai beside mount Sion.", refs: ["isa 2:2-3", "heb 12:18-22"] },
          { who: "Scholars of the ancient Near East", t: "Compare the idea of a cosmic mountain where gods dwelt.", refs: [] },
        ],
      },
      {
        name: "Sea",
        t: "The deep at creation; the sea parted; the beasts rise from the sea; Jesus stills the storm; \"there was no more sea\".",
        refs: ["gen 1:2", "exo 14:21-22", "dan 7:2-3", "mrk 4:39", "rev 21:1"],
        views: [
          { who: "Many interpreters", t: "Chaos and threat that only God can master: \"Hitherto shalt thou come, but no further\".", refs: ["job 38:11", "psa 93:3-4"] },
          { who: "Scholars", t: "Compare Canaanite stories of Baal fighting Yam (Sea), echoed in \"thou brakest the heads of the dragons in the waters\".", refs: ["psa 74:13"] },
        ],
      },
    ],
  },
];

/* ---------------- number words ---------------- */

export type Word = { word: string; script: string; translit: string; strong: string; count: number; means: string; t: string; refs: Ref[] };

/** Counts are the site's Strong's data (data/lexicon/strongs.json), which counts tagged words, not English words. */
export const WORDS: Word[] = [
  { word: "echad", script: "אֶחָד", translit: "ʼechâd", strong: "H259", count: 941, means: "one", t: "The \"one\" of the Shema. It can mean a united one: man and wife become \"one\" flesh.", refs: ["deu 6:4", "gen 2:24"] },
  { word: "shalosh", script: "שָׁלוֹשׁ", translit: "shâlôwsh", strong: "H7969", count: 424, means: "three", t: "Also \"third\" and \"thrice\".", refs: ["jon 1:17"] },
  { word: "sheva", script: "שֶׁבַע", translit: "shebaʻ", strong: "H7651", count: 388, means: "seven", t: "Close to shava, \"to swear\" (H7650): at Beersheba seven lambs witness an oath. Shevi'i (H7637) is \"seventh\".", refs: ["gen 21:28-31", "gen 2:2"] },
  { word: "'eser", script: "עֶשֶׂר", translit: "ʻeser", strong: "H6235", count: 173, means: "ten", t: "\"The ten words\", the commandments.", refs: ["exo 34:28"] },
  { word: "arba'im", script: "אַרְבָּעִים", translit: "ʼarbâʻîym", strong: "H705", count: 136, means: "forty", t: "The plural of arba, four (H702).", refs: ["gen 7:4", "num 14:33"] },
  { word: "shiv'im", script: "שִׁבְעִים", translit: "shibʻîym", strong: "H7657", count: 92, means: "seventy", t: "The plural of sheva.", refs: ["jer 25:11", "dan 9:24"] },
  { word: "'eleph", script: "אֶלֶף", translit: "ʼeleph", strong: "H505", count: 502, means: "thousand", t: "Also used for a clan or unit (see Ancient numbers).", refs: ["num 1:46", "jdg 6:15"] },
  { word: "heis", script: "εἷς", translit: "heîs", strong: "G1520", count: 334, means: "one", t: "\"I and my Father are one\".", refs: ["jhn 10:30"] },
  { word: "treis", script: "τρεῖς", translit: "treîs", strong: "G5140", count: 68, means: "three", t: "\"Three days and three nights\".", refs: ["mat 12:40"] },
  { word: "hepta", script: "ἑπτά", translit: "heptá", strong: "G2033", count: 87, means: "seven", t: "Most of its uses are in Revelation.", refs: ["rev 1:4", "mat 18:22"] },
  { word: "dodeka", script: "δώδεκα", translit: "dṓdeka", strong: "G1427", count: 72, means: "twelve", t: "\"Two and ten\"; often simply \"the twelve\", the apostles.", refs: ["mat 10:1", "rev 21:12"] },
  { word: "tessarakonta", script: "τεσσαράκοντα", translit: "tessarákonta", strong: "G5062", count: 22, means: "forty", t: "Jesus' forty days, and the forty after Easter.", refs: ["mat 4:2", "act 1:3"] },
  { word: "hebdomekonta", script: "ἑβδομήκοντα", translit: "hebdomḗkonta", strong: "G1440", count: 4, means: "seventy", t: "The seventy sent out. \"Seventy times\" in Matthew 18:22 is a related word.", refs: ["luk 10:1"] },
  { word: "chilias", script: "χιλιάς", translit: "chiliás", strong: "G5505", count: 23, means: "a thousand", t: "From its sister word chilioi comes \"chiliasm\", an old name for belief in the thousand-year reign.", refs: ["rev 7:4", "rev 20:2"] },
];

/* ---------------- ancient numbers ---------------- */

export const ANCIENT = {
  writing: [
    { t: "The Hebrew Bible writes its numbers out in words. Hebrew inscriptions from the time of the kings (such as the Samaria and Arad ostraca) mostly used signs borrowed from Egyptian hieratic for numbers." },
    { t: "Later, the letters themselves served as numerals: alef 1, bet 2 ... yod 10, kaf 20 ... qof 100 ... tav 400. Silver shekels of the First Jewish Revolt (66-70 CE) mark the year with a letter, while its bronze coins spell it out (\"year two\"), and Jewish writing has used letter numerals ever since." },
    { t: "Jewish custom writes 15 as 9 + 6 (טו) and 16 as 9 + 7 (טז), not 10 + 5 or 10 + 6, so as not to spell a form of God's name." },
    { t: "Greek did the same with its alphabet, which is why Revelation can ask the reader to \"count\" a name. Some manuscripts write 666 as three Greek letters, χξϛ.", refs: ["rev 13:18"] },
    { t: "Reading words as sums (gematria in Hebrew, isopsephy in Greek, abjad in Arabic) is how the proposals for 14, 153 and 666 work. The public Letters as numbers page lets you try it." },
  ] as Line[],
  copying: {
    intro: "Numbers are easy to miscopy, and parallel passages sometimes differ. Many scholars put these down to copying; others harmonise them.",
    items: [
      { t: "Ahaziah begins to reign at 22 in Kings, \"Forty and two\" in Chronicles.", refs: ["2ki 8:26", "2ch 22:2"] },
      { t: "Jehoiachin is 18 in Kings, 8 in Chronicles.", refs: ["2ki 24:8", "2ch 36:9"] },
      { t: "Solomon's stalls: 40,000 in Kings, 4,000 in Chronicles.", refs: ["1ki 4:26", "2ch 9:25"] },
      { t: "David's census: 800,000 and 500,000 in Samuel; 1,100,000 and 470,000 in Chronicles.", refs: ["2sa 24:9", "1ch 21:5"] },
      { t: "Saul's age is missing from the Hebrew of 1 Samuel 13:1; the KJV smooths it to \"Saul reigned one year\".", refs: ["1sa 13:1"] },
    ] as Line[],
  },
  eleph: {
    intro: "Israel's fighting men number 603,550 in Numbers 1, about six hundred thousand on foot at the Exodus, which with families would make two million or more people. The Hebrew 'eleph means \"thousand\", but it can also mean a clan or a unit: Gideon says \"my family\" (literally \"my 'eleph\") is poor, and Saul tells the people to present themselves \"by your thousands\".",
    refs: ["num 1:46", "exo 12:37", "jdg 6:15", "1sa 10:19", "mic 5:2"],
    views: [
      { who: "Many traditional Jewish and Christian readers, and some conservative scholars", t: "Take the numbers at face value. They point out that the census totals add up as thousands, and that the silver of the half-shekel tax matches 603,550 men.", refs: ["num 1:46", "exo 38:25-26"] },
      { who: "Flinders Petrie (1906), George Mendenhall (1958), Colin Humphreys (1998) and others", t: "Suggest 'eleph in the census lists meant a unit or clan, giving a far smaller army. They differ on the details and on the totals that result.", refs: ["num 1:21", "jdg 6:15"] },
      { who: "Many critical scholars", t: "See the large figures as idealised numbers from a later time, meant to show the greatness of all Israel.", refs: [] },
    ] as View[],
  },
};

/* ---------------- numerology ---------------- */

export const CAUTION = {
  intro: "Numbers in the Bible invite curiosity. Through history some readers have gone further and tried to unlock hidden dates or messages. These are described here so you know what they are, not recommended.",
  items: [
    { name: "Setting dates", t: "Jesus said \"of that day and hour knoweth no man\" and \"It is not for you to know the times or the seasons\". Even so, people have computed dates from prophetic numbers. William Miller, reading the 2,300 days of Daniel 8:14 as years, expected Christ's return in 1843-44; when nothing happened on 22 October 1844 it became known as the Great Disappointment. Harold Camping's predictions for 21 May 2011 also passed.", refs: ["mat 24:36", "act 1:7", "dan 8:14"] },
    { name: "The Bible codes", t: "In 1994 three Israeli researchers (Witztum, Rips and Rosenberg) published a paper in the journal Statistical Science claiming that names of famous rabbis appeared near their dates in letters spaced at equal intervals in Genesis. Michael Drosnin's best-seller The Bible Code (1997) took the idea much further, to predictions. Drosnin challenged critics to find such messages in Moby Dick; the mathematician Brendan McKay did. In 1999 McKay, Dror Bar-Natan, Maya Bar-Hillel and Gil Kalai argued in the same journal that the original results came from choices in the data, not from the text. The codes are not accepted by mainstream scholars or statisticians." },
    { name: "Reading every number", t: "Many numbers in the Bible are simply counts: five loaves were five loaves. A good rule many teachers give: notice a number's meaning when the text itself makes much of it, and hold later meanings lightly." },
  ] as { name: string; t: string; refs?: Ref[] }[],
};

/* ---------------- questions ---------------- */

export const QUESTIONS: string[] = [
  "Genesis 1 says \"God saw that it was good\" five times word for word, and seven times if you include verses 4 and 31. Does the pattern matter more to you in the words or in the days?",
  "Forty days and forty years keep coming back as times of testing. Is there a \"forty\" in your own life, a long wait that shaped you?",
  "Jesus chose exactly twelve. What would his first hearers have thought, given the twelve tribes?",
  "Peter asks if seven times is enough to forgive, and Jesus answers \"seventy times seven\". Is the point the number or the counting?",
  "John says the net held 153 fish \"and ... yet was not the net broken\". Why do you think he kept the exact number?",
  "Revelation asks the reader to \"count the number of the beast\". How can you take the invitation seriously without guessing names?",
  "The thousand years appear in one passage, and churches read them three ways. What helps you hold a view while respecting people who hold another?",
  "The same symbol can mean opposite things: a lion for Judah and for the devil, a serpent that kills and one that heals. How does that change the way you read a symbol?",
];
