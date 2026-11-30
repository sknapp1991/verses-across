/**
 * Music in the Bible: research for the private lab (my brother, Nov 30: "Music in the Bible. All your suggestions and
 * more. Timelines people instruments importance etc."). Read by src/components/bible-music-view.tsx.
 *
 * A reference is a short string: "gen 4:21", "1ch 15:16-22", "psa 120-134". Book ids are the site's own
 * (data/catalog.json). Every reference and every quoted phrase was checked against the KJV on disk on Nov 30, and every
 * Strong's number against data/lexicon/strongs.json and the interlinear (the word really is in the verses listed).
 * Reconstructions and scholarly views are given cautiously and attributed: nobody has heard these instruments.
 */
import { readHref, type BookRef } from "./catalog";

export type Ref = string;
/** A line of text with the passages it leans on. */
export type Line = { t: string; refs?: Ref[] };

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", lev: "Lev", num: "Num", deu: "Deut", jos: "Josh", jdg: "Judg", "1sa": "1 Sam", "2sa": "2 Sam",
  "1ki": "1 Kgs", "2ki": "2 Kgs", "1ch": "1 Chr", "2ch": "2 Chr", ezr: "Ezra", neh: "Neh", job: "Job", psa: "Ps", isa: "Isa",
  jer: "Jer", lam: "Lam", ezk: "Ezek", dan: "Dan", hos: "Hos", amo: "Amos", hab: "Hab", zep: "Zeph", mat: "Matt", mrk: "Mark",
  sng: "Song", luk: "Luke", act: "Acts", "1co": "1 Cor", eph: "Eph", col: "Col", "1th": "1 Thess", heb: "Heb", jas: "Jas", rev: "Rev",
};

export type Parsed = { book: string; chapter: number; verse?: number; endChapter?: number; endVerse?: number };

/** "1ch 15:16-22" → its parts; null if it isn't one. */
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

/** "1 Chr 15:16-22". */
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

/* ---------------- the instruments ---------------- */

export type Family = "strings" | "wind" | "percussion";
export type Shape = "kinnor" | "nevel" | "tof" | "shofar" | "trumpet" | "pipe" | "flute" | "cymbals" | "sistrum" | "asor";

export type Instrument = {
  id: string;
  name: string;
  /** Hebrew as the lexicon or the text spells it. */
  script: string;
  translit: string;
  strong: string;
  /** Times the word occurs (data/lexicon/strongs.json). */
  count: number;
  family: Family;
  shape: Shape;
  /** How the KJV renders it. */
  kjv: string;
  /** What scholars think it was. */
  what: string;
  /** What the ground and old pictures add (optional). */
  dig?: string;
  played: Line;
  role: string;
  /** Verses where this word is in the Hebrew (checked against the interlinear). */
  verses: Ref[];
  keyVerse: Ref;
};

export const INSTRUMENTS: Instrument[] = [
  {
    id: "kinnor",
    name: "Kinnor",
    script: "כִּנּוֹר",
    translit: "kinnôwr",
    strong: "H3658",
    count: 42,
    family: "strings",
    shape: "kinnor",
    kjv: "harp",
    what: "Almost certainly a lyre, not a harp: a wooden frame with two arms and a crossbar, the strings running over a sound box. Lyres like this were played all over the ancient Near East. Josephus (Antiquities 7.12.3) says it had ten strings and was played with a plectrum, though he wrote a thousand years after David.",
    dig: "An ivory plaque from Megiddo (about 1200 BC) shows a lyre player before an enthroned ruler, and a painted jug from Megiddo shows another among animals. Assyrian palace reliefs show lyre players too: one from Sennacherib's palace at Nineveh (now in the British Museum) has a soldier leading three lyre players, and some scholars suggest they were captives from Judah, from the same campaign that the Lachish reliefs record (701 BC). That identification is a suggestion, not a certainty. Lyres also appear on Jewish coins of the Bar Kokhba revolt (AD 132-135).",
    played: { t: "Jubal is the father of those who play it; David played it for Saul \"with his hand\"; the Levites of Asaph, Heman and Jeduthun prophesied with it; it was also played at feasts and farewells.", refs: ["gen 4:21", "1sa 16:23", "1ch 25:1-3", "gen 31:27"] },
    role: "The Bible's most named stringed instrument: joy, praise and prophecy. Silenced in judgment (\"the joy of the harp ceaseth\") and hung on the willows in exile.",
    verses: ["gen 4:21", "1sa 16:23", "1ch 25:3", "psa 33:2", "psa 137:2", "psa 150:3", "isa 24:8"],
    keyVerse: "1sa 16:23",
  },
  {
    id: "nevel",
    name: "Nevel",
    script: "נֶבֶל",
    translit: "nebel",
    strong: "H5035",
    count: 37,
    family: "strings",
    shape: "nevel",
    kjv: "psaltery, viol",
    what: "Another stringed instrument, almost always named beside the kinnor. The same word means a skin bottle or a jar, so many scholars guess it had a bulging sound box: perhaps a larger, deeper lyre, or an angular harp. Josephus says it had twelve strings and was plucked with the fingers. Which was which is still argued.",
    dig: "Large lyres and angular harps appear on Egyptian and Mesopotamian art; no instrument found in Israel can be named a nevel with confidence.",
    played: { t: "The prophets coming down from the high place; David's Levites; Solomon made them of almug wood; the singers at the dedication of Jerusalem's wall.", refs: ["1sa 10:5", "1ch 15:16", "1ki 10:12", "neh 12:27"] },
    role: "Temple praise, often in the pair \"psaltery and harp\". Amos hears it at careless feasts: \"I will not hear the melody of thy viols\".",
    verses: ["1sa 10:5", "1ch 15:16", "1ki 10:12", "psa 33:2", "psa 150:3", "amo 5:23", "isa 5:12"],
    keyVerse: "psa 33:2",
  },
  {
    id: "tof",
    name: "Tof",
    script: "תֹּף",
    translit: "tôph",
    strong: "H8596",
    count: 17,
    family: "percussion",
    shape: "tof",
    kjv: "timbrel, tabret",
    what: "A hand-held frame drum: a skin stretched over a round wooden hoop, struck with the hand. Probably without the jingles of a modern tambourine (those are not attested so early).",
    dig: "Dozens of clay figurines of women holding a round frame drum have been found in Israel, Phoenicia and Cyprus from the Iron Age. Carol Meyers (Duke University) has written widely about them and about the tof as a women's instrument.",
    played: { t: "Mostly by women in the texts: Miriam and the women at the sea, Jephthah's daughter, the women who met Saul and David, the damsels in the procession.", refs: ["exo 15:20", "jdg 11:34", "1sa 18:6", "psa 68:25"] },
    role: "Victory, dancing and celebration. It goes with \"dance\" again and again.",
    verses: ["exo 15:20", "jdg 11:34", "1sa 18:6", "gen 31:27", "psa 150:4", "jer 31:4"],
    keyVerse: "exo 15:20",
  },
  {
    id: "shofar",
    name: "Shofar",
    script: "שׁוֹפָר",
    translit: "shôwphâr",
    strong: "H7782",
    count: 72,
    family: "wind",
    shape: "shofar",
    kjv: "trumpet, cornet",
    what: "A ram's horn, softened and shaped. It plays only a couple of notes, so it signals rather than plays tunes. It is the only biblical instrument still in regular use: blown in synagogues at the New Year and at the end of the Day of Atonement.",
    played: { t: "At Sinai (no one is named: \"the voice of the trumpet exceeding loud\"); priests at Jericho; Gideon's three hundred; David bringing up the ark; watchmen warning a city.", refs: ["exo 19:16", "jos 6:4", "jdg 7:20", "2sa 6:15", "ezk 33:3"] },
    role: "Signal and summons: war, alarm, coronation, the new moon and the feasts, and God's own presence at Sinai. Joshua 6 calls them \"trumpets of rams' horns\" using yovel (H3104), the word behind \"jubile\".",
    verses: ["exo 19:16", "jos 6:4", "jdg 7:20", "2sa 6:15", "psa 81:3", "psa 150:3", "lev 25:9"],
    keyVerse: "jos 6:4",
  },
  {
    id: "hatsotsrah",
    name: "Hatsotsrah",
    script: "חֲצֹצְרָה",
    translit: "chătsôtsᵉrâh",
    strong: "H2689",
    count: 29,
    family: "wind",
    shape: "trumpet",
    kjv: "trumpet",
    what: "A straight metal trumpet with a flared end. Numbers 10 has two made of hammered silver. Josephus (Antiquities 3.12.6) describes them as a little under a cubit long, a narrow tube a little thicker than a flute.",
    dig: "The Arch of Titus in Rome (after AD 70) shows trumpets carried among the spoils of the Jerusalem temple, and two trumpets appear on Bar Kokhba coins. Egyptian trumpets survive from Tutankhamun's tomb, which gives a sense of the type.",
    played: { t: "Priests, \"the sons of Aaron\": for gathering the people, breaking camp, war and the feasts; 120 priests at the temple's dedication.", refs: ["num 10:2", "num 10:8-10", "2ch 5:12"] },
    role: "The priests' instrument: calling, marching, alarm in battle, joy at the feasts, and the moment the temple filled with the cloud.",
    verses: ["num 10:2", "num 10:8", "2ch 5:12", "2ch 5:13", "ezr 3:10", "neh 12:35", "psa 98:6"],
    keyVerse: "num 10:2",
  },
  {
    id: "halil",
    name: "Halil",
    script: "חָלִיל",
    translit: "châlîyl",
    strong: "H2485",
    count: 6,
    family: "wind",
    shape: "pipe",
    kjv: "pipe",
    what: "A pipe, from a root meaning \"pierced\" or \"hollow\". Many scholars think it was a reed pipe, often played as a double pipe like the Greek aulos, which is shown in art all over the region.",
    played: { t: "The prophets of 1 Samuel 10; the crowd at Solomon's coronation; pilgrims going up to the mountain of the LORD.", refs: ["1sa 10:5", "1ki 1:40", "isa 30:29"] },
    role: "Both joy and mourning: \"the people piped with pipes\" for Solomon, but Jeremiah's heart \"shall sound for Moab like pipes\". In the New Testament pipers (auletes) play at a funeral.",
    verses: ["1sa 10:5", "1ki 1:40", "isa 5:12", "isa 30:29", "jer 48:36"],
    keyVerse: "1ki 1:40",
  },
  {
    id: "ugav",
    name: "Ugav",
    script: "עוּגָב",
    translit: "ʻûwgâb",
    strong: "H5748",
    count: 4,
    family: "wind",
    shape: "flute",
    kjv: "organ",
    what: "Uncertain. Most guess a pipe or flute (perhaps an end-blown flute); some think a stringed instrument. The KJV's \"organ\" meant any instrument in 1611, not the church organ.",
    played: { t: "Jubal is the father of those who \"handle the harp and organ\"; Job's harp and organ turn to mourning.", refs: ["gen 4:21", "job 30:31"] },
    role: "Named at the very start of music (with Jubal) and at the very end of the Psalter (Psalm 150).",
    verses: ["gen 4:21", "job 21:12", "job 30:31", "psa 150:4"],
    keyVerse: "gen 4:21",
  },
  {
    id: "metsiltayim",
    name: "Metsiltayim",
    script: "מְצִלְתַּיִם",
    translit: "mᵉtsiltayim",
    strong: "H4700",
    count: 13,
    family: "percussion",
    shape: "cymbals",
    kjv: "cymbals",
    what: "A pair of cymbals (the word is dual, \"two of them\"), from a root meaning to tingle or clang. Every use is in Chronicles, Ezra or Nehemiah, nearly always in the Levites' hands (in 1 Chr 13:8 it is David and all Israel).",
    dig: "Small bronze cymbals have been found at a number of sites in the land and its neighbours (Joachim Braun's Music in Ancient Israel/Palestine, 2002, catalogues the finds).",
    played: { t: "Heman, Asaph and Ethan \"with cymbals of brass\"; Asaph led with them; the sons of Asaph at the new temple's foundation.", refs: ["1ch 15:19", "1ch 16:5", "ezr 3:10"] },
    role: "Leading and marking the temple song. Many scholars think the cymbal players signalled when to begin or punctuate.",
    verses: ["1ch 15:16", "1ch 15:19", "1ch 16:5", "2ch 5:13", "ezr 3:10", "neh 12:27"],
    keyVerse: "1ch 15:19",
  },
  {
    id: "tseltselim",
    name: "Tseltselim",
    script: "צֶלְצְלִים",
    translit: "tsᵉltsᵉlîym",
    strong: "H6767",
    count: 6,
    family: "percussion",
    shape: "cymbals",
    kjv: "cymbals",
    what: "Another cymbal word from the same root (it also means a whirring locust and a harpoon). Psalm 150 names two kinds, \"loud\" and \"high sounding\": perhaps two sizes, or two ways of playing. That is a guess.",
    played: { t: "David and all Israel before the ark.", refs: ["2sa 6:5"] },
    role: "Festive praise: the last instruments named in the Psalms.",
    verses: ["2sa 6:5", "psa 150:5"],
    keyVerse: "psa 150:5",
  },
  {
    id: "menaanim",
    name: "Mena'an'im",
    script: "מְנַעַנְעִים",
    translit: "mᵉnaʻanʻîym",
    strong: "H4517",
    count: 1,
    family: "percussion",
    shape: "sistrum",
    kjv: "cornets",
    what: "Used only once. From nua, \"to shake\", so most scholars think it was a rattle: perhaps a sistrum (a U-shaped frame with rattling rods or discs, well known from Egypt) or clay rattles, many of which have been dug up in Israel. The KJV's \"cornets\" is very unlikely.",
    played: { t: "David and all Israel, bringing up the ark.", refs: ["2sa 6:5"] },
    role: "Part of the whole-people celebration around the ark.",
    verses: ["2sa 6:5"],
    keyVerse: "2sa 6:5",
  },
  {
    id: "asor",
    name: "Asor",
    script: "עָשׂוֹר",
    translit: "ʻâsôwr",
    strong: "H6218",
    count: 16,
    family: "strings",
    shape: "asor",
    kjv: "instrument of ten strings",
    what: "The word just means \"ten\" (it is also the \"tenth day\"). In three psalms it names a ten-stringed instrument. In Psalm 144:9 it reads \"nevel asor\", which could mean \"a ten-stringed nevel\", so it may not be a separate instrument at all. Some imagine a zither or a box lyre; nobody knows.",
    played: { t: "The psalmists.", refs: ["psa 33:2", "psa 92:3", "psa 144:9"] },
    role: "Praise and the new song. Only three of the word's 16 uses are musical.",
    verses: ["psa 33:2", "psa 92:3", "psa 144:9"],
    keyVerse: "psa 144:9",
  },
];

/** Nebuchadnezzar's band (Daniel 3:5, 7, 10, 15), in Aramaic. */
export type DanielWord = { name: string; script: string; strong: string; kjv: string; t: string };
export const DANIEL: DanielWord[] = [
  { name: "qarna", script: "קַרְנָא", strong: "H7162", kjv: "cornet", t: "A horn, the Aramaic of Hebrew qeren. Perhaps an animal horn like the shofar, or a metal horn." },
  { name: "mashroqi", script: "מַשְׁרוֹקִיתָא", strong: "H4953", kjv: "flute", t: "A pipe or whistle, from a root meaning \"to hiss, whistle\"." },
  { name: "qitharos", script: "קַתְרוֹס", strong: "H7030", kjv: "harp", t: "A Greek loanword: kitharis or kithara, the Greek concert lyre." },
  { name: "sabbeka", script: "סַבְּכָא", strong: "H5443", kjv: "sackbut", t: "Probably a small harp; the Greeks had a sambyke. The KJV's \"sackbut\" was a Renaissance trombone, which it surely was not. Strong's gives it an Aramaic root; many think the Greek word was borrowed from the East, not the other way round." },
  { name: "pesanterin", script: "פְּסַנְתֵּרִין", strong: "H6460", kjv: "psaltery", t: "A Greek loanword: psalterion, a plucked stringed instrument (the root of our \"psaltery\" and \"psalm\")." },
  { name: "sumponyah", script: "סוּמְפֹּנְיָה", strong: "H5481", kjv: "dulcimer", t: "A Greek loanword: symphonia. It may be an instrument (a bagpipe and a drum have both been suggested) or simply \"playing together\". It is missing from the list in 3:7." },
];

export const DANIEL_NOTE: Line[] = [
  { t: "Three of the six names are Greek words. S. R. Driver (1891, and again in his 1900 Daniel commentary) argued that they point to a time after Alexander the Great's conquests (after 332 BC), which fits the view, common among critical scholars, that Daniel was written in the 2nd century BC.", refs: ["dan 3:5"] },
  { t: "Others, such as K. A. Kitchen (1965), answered that Greek musicians, soldiers and goods were in the Near East well before Alexander, so Greek instrument names in sixth-century Babylon are possible. The debate is still open.", refs: ["dan 3:10"] },
  { t: "The list is repeated four times (3:5, 3:7, 3:10, 3:15), and the repetition itself has a musical, almost comic, rhythm that many readers think is deliberate.", refs: ["dan 3:7", "dan 3:15"] },
];

/** The handful of Greek music words in the New Testament. */
export type GreekWord = { word: string; script: string; strong: string; means: string; refs: Ref[] };
export const GREEK: GreekWord[] = [
  { word: "hymneo", script: "ὑμνέω", strong: "G5214", means: "sing a hymn", refs: ["mat 26:30", "act 16:25"] },
  { word: "psallo", script: "ψάλλω", strong: "G5567", means: "pluck strings; sing praise", refs: ["eph 5:19", "jas 5:13"] },
  { word: "psalmos", script: "ψαλμός", strong: "G5568", means: "psalm", refs: ["eph 5:19", "col 3:16"] },
  { word: "ode", script: "ᾠδή", strong: "G5603", means: "song", refs: ["rev 5:9", "rev 15:3"] },
  { word: "kithara", script: "κιθάρα", strong: "G2788", means: "lyre (KJV harp)", refs: ["1co 14:7", "rev 15:2"] },
  { word: "salpinx", script: "σάλπιγξ", strong: "G4536", means: "trumpet", refs: ["1co 15:52", "1th 4:16"] },
  { word: "aulos (auleo)", script: "αὐλέω", strong: "G832", means: "play the pipe", refs: ["mat 11:17", "1co 14:7"] },
  { word: "kymbalon", script: "κύμβαλον", strong: "G2950", means: "cymbal", refs: ["1co 13:1"] },
  { word: "symphonia", script: "συμφωνία", strong: "G4858", means: "music (the prodigal's homecoming)", refs: ["luk 15:25"] },
];

/* ---------------- the people ---------------- */

export type Person = { id: string; name: string; when: string; t: string; refs: Ref[]; keyVerse?: Ref; group: "ot" | "nt" };

export const PEOPLE: Person[] = [
  { id: "jubal", group: "ot", name: "Jubal", when: "Before the flood", t: "The first musician named: \"the father of all such as handle the harp and organ\". His brother Jabal is father of herdsmen and Tubal-cain of metalworkers, so music is counted among the first human crafts.", refs: ["gen 4:20-22"], keyVerse: "gen 4:21" },
  { id: "miriam", group: "ot", name: "Miriam and the women", when: "The Exodus", t: "\"Miriam the prophetess\" takes a timbrel and all the women follow with timbrels and dances, answering the men's song with its first line. Many scholars think this short song may be among the oldest lines in the Bible.", refs: ["exo 15:20-21"], keyVerse: "exo 15:21" },
  { id: "moses", group: "ot", name: "Moses' songs", when: "The Exodus and the plains of Moab", t: "The Song of the Sea after the crossing, and the long Song of Moses before his death (\"Give ear, O ye heavens\"), which Israel was to learn by heart as a witness. Psalm 90 is \"a Prayer of Moses\", and Revelation's victors sing \"the song of Moses\".", refs: ["exo 15:1-18", "deu 31:19-22", "deu 32:1-43", "psa 90:1", "rev 15:3"], keyVerse: "exo 15:2" },
  { id: "well", group: "ot", name: "The Song of the Well", when: "In the wilderness", t: "A work song in four lines: \"Spring up, O well; sing ye unto it\". A glimpse of ordinary singing.", refs: ["num 21:16-18"], keyVerse: "num 21:17" },
  { id: "deborah", group: "ot", name: "Deborah and Barak", when: "The judges", t: "A victory song in 31 verses: \"I, even I, will sing unto the LORD\". Many scholars count Judges 5 among the oldest poems in the Hebrew Bible, perhaps 12th or 11th century BC.", refs: ["jdg 5:1-31"], keyVerse: "jdg 5:3" },
  { id: "jephthah", group: "ot", name: "Jephthah's daughter", when: "The judges", t: "She comes out \"with timbrels and with dances\" to welcome her father home, the custom of women greeting a victor, and walks into his vow.", refs: ["jdg 11:34"], keyVerse: "jdg 11:34" },
  { id: "hannah", group: "ot", name: "Hannah", when: "Before the kings", t: "\"Hannah prayed\": the text calls it a prayer, but it is poetry, and Mary's Magnificat echoes it closely (the proud brought down, the poor lifted up).", refs: ["1sa 2:1-10", "luk 1:46-55"], keyVerse: "1sa 2:1" },
  { id: "women", group: "ot", name: "The women who met Saul and David", when: "Saul's reign", t: "Singing and dancing with tabrets, answering one another: \"Saul hath slain his thousands, and David his ten thousands\". The song set Saul against David.", refs: ["1sa 18:6-9"], keyVerse: "1sa 18:7" },
  { id: "david", group: "ot", name: "David", when: "About 1000 BC (traditional dating)", t: "The shepherd who played the lyre for Saul \"with his hand\"; danced before the LORD \"with all his might\" as the ark came up; wrote the lament for Saul and Jonathan; called \"the sweet psalmist of Israel\"; credited with making instruments and organising the Levites' music. 73 psalms carry his name.", refs: ["1sa 16:23", "2sa 6:14", "2sa 1:17-27", "2sa 23:1", "1ch 23:5", "amo 6:5"], keyVerse: "2sa 23:1" },
  { id: "levites", group: "ot", name: "Asaph, Heman and Jeduthun", when: "David's court (in Chronicles)", t: "The three heads of the Levitical singers, set over cymbals, lyres and harps, who \"should prophesy\" with them; with their families, 288 trained musicians in 24 courses. Ethan appears where Jeduthun does in some lists (perhaps the same man). Heman is called \"the king's seer\", and Asaph \"the seer\". Psalms carry the names of all of them.", refs: ["1ch 15:16-19", "1ch 16:4-7", "1ch 16:41-42", "1ch 25:1-7", "2ch 29:30"], keyVerse: "1ch 25:1" },
  { id: "chenaniah", group: "ot", name: "Chenaniah", when: "The ark comes to Jerusalem", t: "\"Chief of the Levites ... he instructed about the song, because he was skilful.\" The Hebrew word (massa) can mean \"song\" or \"carrying\", so some translations make him master of carrying the ark instead. The KJV reads song.", refs: ["1ch 15:22", "1ch 15:27"], keyVerse: "1ch 15:22" },
  { id: "korah", group: "ot", name: "The sons of Korah", when: "The temple era", t: "A Levite guild of singers and gatekeepers. Eleven psalms carry their name (42, 44-49, 84, 85, 87, 88), among them \"As the hart panteth\" and \"How amiable are thy tabernacles\". In Jehoshaphat's day \"the Korhites\" stood up to praise.", refs: ["psa 42:1", "psa 84:1", "2ch 20:19"], keyVerse: "psa 42:1" },
  { id: "solomon", group: "ot", name: "Solomon", when: "About 970-930 BC (traditional dating)", t: "\"His songs were a thousand and five.\" The Song of Songs bears his name, and Psalms 72 and 127. He made harps and psalteries of almug wood, and his temple was dedicated with 120 trumpeting priests and the Levite singers.", refs: ["1ki 4:32", "sng 1:1", "1ki 10:12", "2ch 5:12-14"], keyVerse: "1ki 4:32" },
  { id: "elisha", group: "ot", name: "Elisha and the minstrel", when: "9th century BC", t: "Asked for a word from God, Elisha says \"bring me a minstrel\", and while the minstrel played, \"the hand of the LORD came upon him\".", refs: ["2ki 3:15"], keyVerse: "2ki 3:15" },
  { id: "jehoshaphat", group: "ot", name: "Jehoshaphat's singers", when: "9th century BC", t: "He sent singers out in front of the army: \"Praise the LORD; for his mercy endureth for ever\". When they began to sing, the enemy armies turned on each other.", refs: ["2ch 20:19-22", "2ch 20:28"], keyVerse: "2ch 20:22" },
  { id: "hezekiah", group: "ot", name: "Hezekiah", when: "About 715 BC", t: "Restored the temple music \"according to the commandment of David\": when the burnt offering began, \"the song of the LORD began also\". After his illness he wrote a psalm: \"we will sing my songs to the stringed instruments\".", refs: ["2ch 29:25-30", "isa 38:9-20"], keyVerse: "2ch 29:27" },
  { id: "habakkuk", group: "ot", name: "Habakkuk", when: "Late 7th century BC", t: "His third chapter is a psalm, with a heading (\"upon Shigionoth\"), three Selahs, and a closing note: \"To the chief singer on my stringed instruments\". It ends in trust: \"Although the fig tree shall not blossom\".", refs: ["hab 3:1", "hab 3:17-19"], keyVerse: "hab 3:19" },
  { id: "exile", group: "ot", name: "The exiles by Babylon's rivers", when: "586-538 BC", t: "\"We hanged our harps upon the willows\": asked for \"one of the songs of Zion\", they cannot sing the LORD's song in a strange land.", refs: ["psa 137:1-4"], keyVerse: "psa 137:2" },
  { id: "returned", group: "ot", name: "The returned singers", when: "About 536 and 445 BC", t: "At the new temple's foundation the priests with trumpets and the sons of Asaph with cymbals \"sang together by course\"; at the wall's dedication, two great choirs walked the walls and \"the singers sang loud\".", refs: ["ezr 3:10-11", "neh 12:27-47"], keyVerse: "ezr 3:11" },
  { id: "mary", group: "nt", name: "Mary: the Magnificat", when: "Luke 1", t: "\"My soul doth magnify the Lord.\" Named from its first word in Latin. Its pattern follows Hannah's song.", refs: ["luk 1:46-55"], keyVerse: "luk 1:46" },
  { id: "zechariah", group: "nt", name: "Zechariah: the Benedictus", when: "Luke 1", t: "Filled with the Holy Ghost, John's father \"prophesied\": \"Blessed be the Lord God of Israel\".", refs: ["luk 1:67-79"], keyVerse: "luk 1:68" },
  { id: "angels", group: "nt", name: "The angels at Bethlehem", when: "Luke 2", t: "\"Glory to God in the highest\". The text says they were \"praising God, and saying\"; singing is how most traditions have pictured it.", refs: ["luk 2:13-14"], keyVerse: "luk 2:14" },
  { id: "simeon", group: "nt", name: "Simeon: the Nunc Dimittis", when: "Luke 2", t: "Holding the child in the temple: \"Lord, now lettest thou thy servant depart in peace\". Sung at evening prayer in many churches ever since.", refs: ["luk 2:28-32"], keyVerse: "luk 2:29" },
  { id: "jesus", group: "nt", name: "Jesus and the disciples", when: "The Last Supper", t: "\"When they had sung an hymn, they went out into the mount of Olives.\" Many scholars think it was part of the Hallel (Psalms 113-118), sung at Passover in later Jewish practice; the Gospels do not say.", refs: ["mat 26:30", "mrk 14:26", "psa 118:1"], keyVerse: "mat 26:30" },
  { id: "paul", group: "nt", name: "Paul and Silas", when: "Philippi, about AD 50", t: "Beaten and in the stocks: \"at midnight Paul and Silas prayed, and sang praises unto God: and the prisoners heard them\". Paul later urges \"psalms and hymns and spiritual songs\".", refs: ["act 16:25", "eph 5:19", "col 3:16"], keyVerse: "act 16:25" },
  { id: "revelation", group: "nt", name: "Revelation's new song", when: "The end", t: "The elders with harps sing \"a new song\" to the Lamb; the 144,000 sing a song no one else can learn; the victors by the sea of glass sing \"the song of Moses ... and the song of the Lamb\". Revelation 18 ends Babylon with the silence of its harpers, pipers and trumpeters.", refs: ["rev 5:8-9", "rev 14:2-3", "rev 15:2-3", "rev 18:22"], keyVerse: "rev 5:9" },
];

/* ---------------- the timeline ---------------- */

export type Era = { id: string; name: string; when: string };
export const ERAS: Era[] = [
  { id: "begin", name: "Beginnings", when: "Before the patriarchs" },
  { id: "exodus", name: "Exodus and judges", when: "Dates debated" },
  { id: "kings", name: "David, Solomon and the kings", when: "About 1000-586 BC" },
  { id: "exile", name: "Exile and return", when: "586-400s BC" },
  { id: "nt", name: "The New Testament", when: "About 5 BC-AD 95" },
];

export type Moment = { era: string; when: string; title: string; t: string; refs: Ref[]; person?: string; band?: boolean };
export const TIMELINE: Moment[] = [
  { era: "begin", when: "Primeval history", title: "Jubal", t: "The father of lyre and pipe players.", refs: ["gen 4:21"], person: "jubal" },
  { era: "begin", when: "The patriarchs", title: "Laban's farewell", t: "\"With mirth, and with songs, with tabret, and with harp\".", refs: ["gen 31:27"] },
  { era: "exodus", when: "The Exodus", title: "The Song of the Sea", t: "Moses and Israel sing; Miriam and the women answer with timbrels.", refs: ["exo 15:1-21"], person: "miriam" },
  { era: "exodus", when: "Sinai", title: "The shofar on the mountain", t: "And two silver trumpets for the priests.", refs: ["exo 19:16", "num 10:1-10"] },
  { era: "exodus", when: "Moab", title: "The Song of Moses", t: "A song to remember the covenant by.", refs: ["deu 32:1-43"], person: "moses" },
  { era: "exodus", when: "The conquest", title: "Jericho's rams' horns", t: "Seven priests, seven horns, seven days.", refs: ["jos 6:4-20"] },
  { era: "exodus", when: "The judges", title: "Deborah's song", t: "Perhaps among the oldest Hebrew poems.", refs: ["jdg 5:1-31"], person: "deborah" },
  { era: "kings", when: "About 1000 BC", title: "David's lyre and dance", t: "The lyre for Saul; dancing before the ark.", refs: ["1sa 16:23", "2sa 6:14"], person: "david" },
  { era: "kings", when: "David's reign (as Chronicles tells it)", title: "The temple music organised", t: "Asaph, Heman and Jeduthun: 288 trained singers in 24 courses.", refs: ["1ch 15:16-22", "1ch 25:1-31"], person: "levites" },
  { era: "kings", when: "About 960 BC", title: "The temple dedicated", t: "120 trumpeters and the singers \"as one\"; the cloud fills the house.", refs: ["2ch 5:12-14"], person: "solomon" },
  { era: "kings", when: "9th century BC", title: "Elisha's minstrel; Jehoshaphat's singers", t: "Music before prophecy, and praise before battle.", refs: ["2ki 3:15", "2ch 20:21-22"], person: "elisha" },
  { era: "kings", when: "About 715 BC", title: "Hezekiah restores the song", t: "The instruments of David back in the temple.", refs: ["2ch 29:25-30"], person: "hezekiah" },
  { era: "kings", when: "Late 7th century BC", title: "Habakkuk's psalm", t: "\"On my stringed instruments\".", refs: ["hab 3:19"], person: "habakkuk" },
  { era: "exile", when: "586-538 BC", title: "Harps on the willows", t: "No song of Zion in a strange land.", refs: ["psa 137:1-4"], person: "exile" },
  { era: "exile", when: "About 536 BC", title: "The foundation laid", t: "Trumpets, cymbals, and singing by turns.", refs: ["ezr 3:10-11"], person: "returned" },
  { era: "exile", when: "About 445 BC or later", title: "The wall dedicated", t: "Two great choirs on Jerusalem's walls.", refs: ["neh 12:27-47"], person: "returned" },
  { era: "exile", when: "Roughly 500-150 BC (scholarly estimates)", title: "The Psalter takes shape", t: "Many scholars think the five books reached roughly their present form in the Persian or Hellenistic period; the Psalms scrolls from Qumran still differ in the order of the later psalms.", refs: ["psa 72:20"], band: true },
  { era: "nt", when: "About 5 BC", title: "The songs of Luke 1-2", t: "Magnificat, Benedictus, Gloria, Nunc Dimittis.", refs: ["luk 1:46-55", "luk 2:29-32"], person: "mary" },
  { era: "nt", when: "About AD 30", title: "A hymn after supper", t: "Then out to the Mount of Olives.", refs: ["mat 26:30"], person: "jesus" },
  { era: "nt", when: "About AD 50", title: "Midnight in Philippi", t: "Paul and Silas sing in the stocks.", refs: ["act 16:25"], person: "paul" },
  { era: "nt", when: "About AD 60", title: "Psalms, hymns and spiritual songs", t: "Singing as teaching in the churches.", refs: ["eph 5:19", "col 3:16"] },
  { era: "nt", when: "About AD 95 (some say the 60s)", title: "The new song", t: "Harps and a song before the throne.", refs: ["rev 5:9", "rev 15:3"], person: "revelation" },
];

/* ---------------- the Psalms as music ---------------- */

export type Term = { term: string; script: string; strong?: string; kjv: string; where: string; t: string; refs: Ref[] };

export const TERMS: Term[] = [
  { term: "Selah", script: "סֶלָה", strong: "H5542", kjv: "Selah", where: "71 times in 39 psalms, and 3 times in Habakkuk 3", t: "Nobody knows. Guesses: a pause or interlude, a sign to lift up (the voice, or the instruments), or a cue for the congregation. The Greek Old Testament wrote diapsalma, \"an interlude\".", refs: ["psa 3:2", "psa 46:3", "hab 3:3"] },
  { term: "To the chief Musician", script: "לַמְנַצֵּחַ", strong: "H5329", kjv: "To the chief Musician", where: "55 psalm headings, and Habakkuk 3:19", t: "Lamnatseach, from a root meaning to oversee or excel: probably \"for the director\" or \"for the leader\". The Greek translators read it as \"unto the end\". Some think it marks psalms from a director's collection.", refs: ["psa 4:1", "psa 22:1", "hab 3:19"] },
  { term: "Maschil (maskil)", script: "מַשְׂכִּיל", strong: "H4905", kjv: "Maschil", where: "13 psalm headings (32, 42, 44, 45, 52-55, 74, 78, 88, 89, 142)", t: "From a root meaning insight or skill: perhaps \"a teaching psalm\", \"a skilful psalm\", or \"a meditation\". Psalm 47:7 uses the same word: \"sing ye praises with understanding\".", refs: ["psa 32:1", "psa 47:7"] },
  { term: "Michtam (miktam)", script: "מִכְתָּם", strong: "H4387", kjv: "Michtam", where: "6 headings (16, 56-60)", t: "Unknown. Guesses include \"a golden psalm\" (ketem is gold), \"an inscription\" (the Greek has \"for a pillar inscription\"), or \"a psalm of atonement\".", refs: ["psa 16:1", "psa 56:1"] },
  { term: "Shiggaion", script: "שִׁגָּיוֹן", strong: "H7692", kjv: "Shiggaion, Shigionoth", where: "Psalm 7 and Habakkuk 3:1", t: "From a root meaning to stray or reel: perhaps a song of strong, changing feeling, or a lament. Uncertain.", refs: ["psa 7:1", "hab 3:1"] },
  { term: "Neginoth", script: "נְגִינוֹת", strong: "H5058", kjv: "Neginoth, Neginah", where: "7 headings (4, 6, 54, 55, 61, 67, 76) and Habakkuk 3:19", t: "One of the clearer ones: \"with stringed instruments\". From nagan, to play strings.", refs: ["psa 4:1", "psa 61:1", "hab 3:19"] },
  { term: "Nehiloth", script: "נְחִילוֹת", strong: "H5155", kjv: "Nehiloth", where: "Psalm 5 only", t: "Perhaps \"with flutes\" (if from halil, pipe); others read \"inheritances\" or a tune name.", refs: ["psa 5:1"] },
  { term: "Sheminith", script: "שְׁמִינִית", strong: "H8067", kjv: "Sheminith", where: "Psalms 6 and 12; 1 Chronicles 15:21", t: "\"The eighth\": an eight-stringed instrument, a lower register (an octave), or the eighth tune or mode. In Chronicles lyres are played \"on the Sheminith\".", refs: ["psa 6:1", "psa 12:1", "1ch 15:21"] },
  { term: "Gittith", script: "גִּתִּית", strong: "H1665", kjv: "Gittith", where: "Psalms 8, 81, 84", t: "\"Of Gath\": a lyre or a tune from the Philistine city of Gath, or a winepress song (gat is a winepress). All three psalms are joyful.", refs: ["psa 8:1", "psa 81:1", "psa 84:1"] },
  { term: "Alamoth", script: "עֲלָמוֹת", strong: "H5961", kjv: "Alamoth", where: "Psalm 46; 1 Chronicles 15:20", t: "\"Young women\": perhaps high voices or a high register, matched by sheminith for the low. A guess, but an old one.", refs: ["psa 46:1", "1ch 15:20"] },
  { term: "Higgaion", script: "הִגָּיוֹן", strong: "H1902", kjv: "Higgaion, solemn sound", where: "Psalm 9:16 (and as \"solemn sound\" in 92:3)", t: "From hagah, to murmur or meditate: perhaps a soft or meditative passage.", refs: ["psa 9:16", "psa 92:3"] },
  { term: "Songs of Ascents", script: "שִׁיר הַמַּעֲלוֹת", strong: "H4609", kjv: "A Song of degrees", where: "Psalms 120-134 (15 psalms)", t: "Short songs, many about Jerusalem and the journey. Most think they were sung by pilgrims going up to the feasts. The Mishnah (Middot 2:5) links them to fifteen steps in the temple where the Levites sang.", refs: ["psa 120:1", "psa 122:1", "psa 134:1"] },
  { term: "Tune names", script: "", kjv: "Aijeleth Shahar, Shoshannim, Al-taschith, Jonath-elem-rechokim, Mahalath, Muth-labben", where: "Psalms 9, 22, 45, 53, 56-59, 60, 69, 75, 80, 88", t: "\"The hind of the morning\" (22), \"lilies\" (45, 69, 80), \"destroy not\" (57-59, 75), \"the silent dove far away\" (56). Most scholars think these name tunes the psalms were sung to, like a hymn book's \"to the tune of\".", refs: ["psa 22:1", "psa 45:1", "psa 56:1", "psa 57:1"] },
];

export type PsalmBook = { name: string; range: string; first: number; last: number; doxology: Ref; note: string };
export const PSALM_BOOKS: PsalmBook[] = [
  { name: "Book I", range: "Psalms 1-41", first: 1, last: 41, doxology: "psa 41:13", note: "Almost all \"of David\"." },
  { name: "Book II", range: "Psalms 42-72", first: 42, last: 72, doxology: "psa 72:18-19", note: "Korah and David; ends \"The prayers of David the son of Jesse are ended\" (72:20), though more David psalms follow." },
  { name: "Book III", range: "Psalms 73-89", first: 73, last: 89, doxology: "psa 89:52", note: "Asaph and Korah; ends with the crisis of David's line (Ps 89)." },
  { name: "Book IV", range: "Psalms 90-106", first: 90, last: 106, doxology: "psa 106:48", note: "Opens with Moses (Ps 90); \"the LORD reigneth\" psalms." },
  { name: "Book V", range: "Psalms 107-150", first: 107, last: 150, doxology: "psa 150:6", note: "Ascents, Hallel and the closing five \"Praise ye the LORD\" psalms; Psalm 150 is the doxology of the whole." },
];

export const BOOKS_NOTE: Line = { t: "Each book closes with a blessing (\"Blessed be the LORD ... Amen, and Amen\"). A Jewish midrash (Midrash Tehillim on Psalm 1) compares the five books to the five books of Moses.", refs: ["psa 41:13", "psa 106:48"] };

export type Credit = { who: string; count: string; psalms: string; t: string; refs: Ref[] };
export const CREDITS: Credit[] = [
  { who: "David", count: "73", psalms: "Most of 3-41, 51-65, 68-70, and others", t: "In the Hebrew headings. The Greek Old Testament credits more. The Hebrew le-David can mean \"by\", \"for\" or \"about\" David, so authorship is debated.", refs: ["psa 3:1", "psa 23:1", "psa 145:1"] },
  { who: "Asaph", count: "12", psalms: "50, 73-83", t: "One of David's chief Levite musicians, and a guild after him.", refs: ["psa 50:1", "psa 73:1"] },
  { who: "The sons of Korah", count: "11", psalms: "42, 44-49, 84, 85, 87, 88", t: "A Levite guild. Psalm 43 has no heading and many read it with 42.", refs: ["psa 42:1", "psa 84:1"] },
  { who: "Solomon", count: "2", psalms: "72, 127", t: "\"For Solomon\" in the KJV.", refs: ["psa 72:1", "psa 127:1"] },
  { who: "Moses", count: "1", psalms: "90", t: "\"A Prayer of Moses the man of God\": by tradition the oldest psalm.", refs: ["psa 90:1"] },
  { who: "Heman the Ezrahite", count: "1", psalms: "88", t: "Also a Korah psalm; the darkest in the book.", refs: ["psa 88:1"] },
  { who: "Ethan the Ezrahite", count: "1", psalms: "89", t: "On God's covenant with David.", refs: ["psa 89:1"] },
  { who: "Jeduthun", count: "3", psalms: "39, 62, 77", t: "Named in the heading (\"to Jeduthun\"), perhaps as the director or his guild, not the author.", refs: ["psa 39:1", "psa 77:1"] },
  { who: "No name", count: "about 50", psalms: "e.g. 1, 2, 10, 33, 91, 119", t: "Jewish tradition calls them \"orphan psalms\".", refs: ["psa 1:1", "psa 119:1"] },
];

/* ---------------- what music did ---------------- */

export type Role = { id: string; title: string; lines: Line[] };
export const ROLES: Role[] = [
  {
    id: "worship",
    title: "Worship and the temple",
    lines: [
      { t: "David sets Levites \"to record, and to thank and praise the LORD\" before the ark, Asaph with cymbals.", refs: ["1ch 16:4-7"] },
      { t: "At the dedication, when trumpeters and singers \"were as one, to make one sound\", the cloud filled the house.", refs: ["2ch 5:13-14"] },
      { t: "Song kept time with sacrifice: \"when the burnt offering began, the song of the LORD began also\".", refs: ["2ch 29:27-28"] },
      { t: "The Psalter ends with everything that has breath praising, to every instrument.", refs: ["psa 150:1-6"] },
    ],
  },
  {
    id: "war",
    title: "Warfare",
    lines: [
      { t: "The silver trumpets sound the alarm in war, \"and ye shall be remembered before the LORD\".", refs: ["num 10:9"] },
      { t: "Jericho: seven priests with rams' horns, a long blast, a great shout, and the wall falls.", refs: ["jos 6:4-5", "jos 6:20"] },
      { t: "Gideon's three hundred: horns, broken pitchers and lamps.", refs: ["jdg 7:16-22"] },
      { t: "Abijah's priests sound the trumpets; Jehoshaphat sends singers ahead of the army.", refs: ["2ch 13:12-14", "2ch 20:21-22"] },
    ],
  },
  {
    id: "prophecy",
    title: "Prophecy",
    lines: [
      { t: "A company of prophets comes down \"with a psaltery, and a tabret, and a pipe, and a harp\" and Saul prophesies among them.", refs: ["1sa 10:5-6"] },
      { t: "\"Bring me a minstrel\": the hand of the LORD comes on Elisha as the music plays.", refs: ["2ki 3:15"] },
      { t: "The Levite musicians \"prophesied with a harp, to give thanks and to praise\". Miriam, who led the women's song, is called a prophetess.", refs: ["1ch 25:1-3", "exo 15:20"] },
    ],
  },
  {
    id: "healing",
    title: "Healing and calming",
    lines: [
      { t: "When the evil spirit troubled Saul, David played \"so Saul was refreshed, and was well\".", refs: ["1sa 16:14-23"] },
      { t: "It did not always work: twice Saul hurled a javelin while David played.", refs: ["1sa 18:10-11", "1sa 19:9-10"] },
    ],
  },
  {
    id: "lament",
    title: "Lament and grief",
    lines: [
      { t: "David's lament for Saul and Jonathan, \"How are the mighty fallen\", written in the book of Jasher.", refs: ["2sa 1:17-27"] },
      { t: "Jeremiah lamented for Josiah, and singing men and women kept his memory in their laments.", refs: ["2ch 35:25"] },
      { t: "Lamentations: four of its five poems are alphabet acrostics, grief given an order.", refs: ["lam 1:1", "lam 3:1"] },
      { t: "\"My harp also is turned to mourning\"; mourning women are called for; pipers play at a girl's deathbed.", refs: ["job 30:31", "jer 9:17-18", "mat 9:23"] },
    ],
  },
  {
    id: "joy",
    title: "Celebration, weddings and feasts",
    lines: [
      { t: "Songs, tabret and harp for a farewell; women dancing out to meet the victors; pipes at a coronation.", refs: ["gen 31:27", "1sa 18:6", "1ki 1:39-40"] },
      { t: "\"The voice of the bridegroom, and the voice of the bride\" is the sound of a living city, and its silence is judgment.", refs: ["jer 7:34", "jer 33:11", "rev 18:22-23"] },
      { t: "Psalm 45 is \"A Song of loves\", a royal wedding song; the Song of Songs is a whole book of love song.", refs: ["psa 45:1", "sng 1:1"] },
      { t: "The prophets warn against feasts full of music that \"regard not the work of the LORD\".", refs: ["isa 5:12", "amo 6:5"] },
      { t: "When the prodigal comes home, his brother hears \"musick and dancing\" (symphonia).", refs: ["luk 15:25"] },
    ],
  },
  {
    id: "time",
    title: "Holy time: jubilee, new moons and the day of blowing",
    lines: [
      { t: "The jubilee began with a shofar on the Day of Atonement every fiftieth year: \"proclaim liberty throughout all the land\".", refs: ["lev 25:9-10"] },
      { t: "The first day of the seventh month is \"a day of blowing the trumpets\" (yom teruah, a day of shouting or blasts; the Hebrew does not name the instrument). Jewish tradition keeps it as Rosh Hashanah, the New Year, with the shofar.", refs: ["num 29:1", "lev 23:24"] },
      { t: "\"Blow up the trumpet in the new moon\"; the silver trumpets over the offerings on feast days and new moons.", refs: ["psa 81:3", "num 10:10"] },
    ],
  },
  {
    id: "god",
    title: "Heaven sings too",
    lines: [
      { t: "At creation \"the morning stars sang together\".", refs: ["job 38:7"] },
      { t: "God himself \"will joy over thee with singing\".", refs: ["zep 3:17"] },
      { t: "\"The trump of God\" and \"the last trump\" in Paul; harps and a new song before the throne.", refs: ["1th 4:16", "1co 15:52", "rev 5:8-9"] },
    ],
  },
];

/* ---------------- later traditions ---------------- */

export const TRADITIONS: { title: string; t: string }[] = [
  {
    title: "Jewish cantillation",
    t: "The Hebrew Bible is chanted, not just read. The Masoretes (scribes working roughly AD 600-1000) added small accent marks, te'amim (\"trope\" in Yiddish), above and below the words. They show both how a verse divides and the melody to sing it to. Ashkenazi, Sephardi, Yemenite and other communities sing the same marks to different melodies, and Psalms, Proverbs and Job have their own system of marks.",
  },
  {
    title: "Byzantine chant",
    t: "The sung prayer of the Greek-speaking churches: psalms and hymns in eight modes (the Octoechos), a system tradition links to John of Damascus (8th century). It is still sung in Orthodox churches, in many languages.",
  },
  {
    title: "Gregorian chant",
    t: "The Latin plainchant of the Western church, named after Pope Gregory I (died 604), though most historians think the repertory took shape in the Frankish lands in the 8th and 9th centuries. The Rule of Benedict (about 530) has monks sing all 150 psalms every week.",
  },
  {
    title: "The Psalter in the Reformation",
    t: "Luther wrote hymns for congregations to sing, \"A Mighty Fortress\" among them, based on Psalm 46 (about 1529). Calvin's Geneva sang only psalms and canticles: the Genevan Psalter (complete 1562) set all 150 in French verse by Clément Marot and Théodore de Bèze, with tunes by Louis Bourgeois and others (the tune \"Old Hundredth\" comes from it). In English came metrical psalms: Sternhold and Hopkins (1562), the Scottish Psalter (1650), and the Bay Psalm Book (1640), the first book printed in British North America.",
  },
];

/* ---------------- listen ---------------- */

/** Open recordings on Wikimedia Commons, licences checked on Nov 30. Linked, not embedded (they are .ogg files, which old Safari can't play). */
export const LISTEN: { title: string; href: string; licence: string; licenceUrl?: string; by: string; t: string }[] = [
  {
    title: "The four shofar calls",
    href: "https://commons.wikimedia.org/wiki/File:4_sjofar_tonen.ogg",
    licence: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    by: "Tfursten (a cantor and shofar blower of a Jewish community in Deventer)",
    t: "Tekiah, shevarim, teruah, tekiah: the calls blown at the New Year.",
  },
  {
    title: "Hurrian Hymn h.6, a hypothetical reading",
    href: "https://commons.wikimedia.org/wiki/File:Hurrian_Song_H6.ogg",
    licence: "CC0 (public domain)",
    by: "Kapoios2026",
    t: "Not biblical: the oldest nearly complete notated song known, on a clay tablet from Ugarit on the Syrian coast (about 1400 BC), a northern neighbour of Israel's world. This recording is one modern guess at the first two lines; scholars read the notation in very different ways.",
  },
];

/* ---------------- questions ---------------- */

export const QUESTIONS: string[] = [
  "Jubal's music is listed beside herding and metalwork among the first crafts. What does it say that music is part of being human from the start?",
  "Miriam, Deborah, Hannah and Mary all sing after God acts. Why might singing, more than speaking, be the first response to rescue?",
  "Saul was refreshed by David's playing, yet he threw a javelin while David played. What can music do for a troubled heart, and what can't it do?",
  "Jehoshaphat put singers in front of the army. What would it look like to put praise before the battle in an ordinary week?",
  "The exiles hung up their harps. Is there a time to not sing? What brought the song back?",
  "Amos says God will not hear the melody of their viols. When does beautiful music become noise to God?",
  "Jesus sang a hymn on the night he was betrayed, and Paul and Silas sang in the stocks. What might they have been singing toward?",
  "Revelation's song is a \"new song\", yet it is also \"the song of Moses\". How can an old song be new?",
];
