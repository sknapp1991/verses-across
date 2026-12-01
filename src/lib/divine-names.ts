/**
 * Names of God: deep research for the private lab (my brother, Nov 30, hub 5b66eaa8). Read by
 * src/components/divine-names-view.tsx.
 *
 * A reference is a short string: "gen 22:14", "exo 34:6-7", or "q 7:180" for the Qur'an. Book ids are the site's own
 * (data/catalog.json). Every reference was checked against the KJV (and Pickthall for the Qur'an) on disk on Nov 30.
 * Counts: "in the Hebrew" / "in the Greek" are the `orig` counts in data/lexicon/strongs.json (OSHB Hebrew, TR Greek);
 * KJV phrase counts were taken from public/texts/bible/kjv (the 66 books). Views are attributed, never ranked.
 *
 * Nov 30, second pass (my brother, hub a930a5bb): an Aramaic group (Abba and the Ancient of days moved into it), new
 * Hebrew, Aramaic and Greek names, a `tally` on every name for sorting by frequency, references into the other
 * scriptures on disk (the Guru Granth Sahib, the Gita, the Upanishads, the Gathas, the Tao Te Ching, the Baha'i texts),
 * and YEARS, the approximate dates drawn beside the timeline. The Latin, Qur'an and other traditions' names live in
 * src/lib/divine-names-world.ts. New quotes and counts were checked against the texts on disk the same day.
 */
import { booksOfWork, readHref, type BookRef } from "./catalog";

export type Ref = string;
export type Line = { t: string; refs?: Ref[] };
export type View = { who: string; t: string; refs?: Ref[] };
export type Strong = { n: string; count: number };
/** A count for sorting by frequency, with what it counts ("Hebrew", "KJV", "as a name"); word = only the common word is counted, not its uses as a name (sorted last). */
export type Tally = { n: number; of: string; word?: boolean };

export type Group = "hebrew" | "aramaic" | "compound" | "greek" | "messiah" | "spirit";

export type DivineName = {
  id: string;
  group: Group;
  name: string;
  /** Original script (Hebrew, Aramaic or Greek). */
  script: string;
  lang: "he" | "arc" | "grc";
  translit: string;
  /** What it means, hedged where the etymology is debated. */
  means: string;
  short: string;
  /** Where the name (in this sense) first appears in the Bible's order. */
  first: { ref: Ref; note: string };
  strongs?: Strong[];
  /** Counts in words: Hebrew/Greek and KJV. */
  count: string;
  tally?: Tally;
  keyVerse: Ref;
  verses: { ref: Ref; note: string }[];
  notes?: Line[];
  /** For the compound names: what the text itself makes of it. */
  kind?: string;
  jewish?: View[];
  christian: View[];
  islamic?: View[];
  /** A sibling lab page: which one, an optional section hash, and the words to show. */
  see?: { page: "covenants" | "visions" | "temples"; hash?: string; label: string }[];
};

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", lev: "Lev", num: "Num", deu: "Deut", jos: "Josh", jdg: "Judg", rut: "Ruth", "1sa": "1 Sam", "2sa": "2 Sam",
  "1ki": "1 Kgs", "2ki": "2 Kgs", "2ch": "2 Chr", ezr: "Ezra", neh: "Neh", job: "Job", psa: "Ps", pro: "Prov", isa: "Isa", jer: "Jer", ezk: "Ezek", dan: "Dan",
  hos: "Hos", jol: "Joel", jon: "Jonah", nam: "Nah", zec: "Zech", mal: "Mal", mat: "Matt", mrk: "Mark", luk: "Luke", jhn: "John",
  act: "Acts", rom: "Rom", "1co": "1 Cor", "2co": "2 Cor", gal: "Gal", eph: "Eph", php: "Phil", "1th": "1 Thess", "1ti": "1 Tim",
  heb: "Heb", jas: "Jas", "1jn": "1 John", rev: "Rev", "2pe": "2 Pet", tit: "Titus", jud: "Jude", q: "Qur'an",
};

/**
 * The other scriptures on disk, by a short prefix: "gita 18:61", "japji 1:1". Chapter and verse are the site's own
 * numbering for that text (shown in the reader), which for some texts is not the traditional one; the cards say so.
 */
export const OTHER_BOOKS: Record<string, { work: string; book: string; label: string }> = {
  japji: { work: "ggs", book: "opening-banis-japji-so-dar-sohila", label: "Guru Granth Sahib, Japji" },
  bhatts: { work: "ggs", book: "svaiyay-of-the-bhatts", label: "Guru Granth Sahib, Svaiyay of the Bhatts" },
  gita: { work: "gita", book: "gita", label: "Bhagavad Gita" },
  isha: { work: "upanishads", book: "isha", label: "Isha Upanishad" },
  chand: { work: "upanishads", book: "chandogya", label: "Chandogya Upanishad" },
  taitt: { work: "upanishads", book: "taittiriya", label: "Taittiriya Upanishad" },
  gathas: { work: "gathas", book: "gathas", label: "Gathas" },
  ttc: { work: "tao-te-ching", book: "ttc", label: "Tao Te Ching" },
  hw: { work: "hidden-words", book: "hw", label: "Hidden Words" },
  aqdas: { work: "aqdas", book: "aqdas", label: "Kitab-i-Aqdas" },
};

export type Parsed = { book: string; work: string; chapter: number; verse?: number; endVerse?: number };

/** "exo 34:6-7" → its parts; null if it isn't one. */
export function parseRef(ref: Ref): Parsed | null {
  const m = /^([0-9a-z]+) (\d+)(?::(\d+))?(?:-(\d+))?$/.exec(ref);
  if (!m) return null;
  const other = OTHER_BOOKS[m[1]];
  if (!other && !ABBR[m[1]]) return null;
  const quran = m[1] === "q";
  return {
    book: other ? other.book : quran ? "quran" : m[1],
    work: other ? other.work : quran ? "quran" : "bible",
    chapter: Number(m[2]),
    verse: m[3] ? Number(m[3]) : undefined,
    endVerse: m[3] && m[4] ? Number(m[4]) : undefined,
  };
}

/** "Ex 34:6-7", "Qur'an 7:180", "Bhagavad Gita 18:61". */
export function refLabel(ref: Ref): string {
  const [b, rest] = ref.split(" ");
  return `${OTHER_BOOKS[b]?.label ?? ABBR[b] ?? b} ${rest ?? ""}`.trim();
}

/** The reader's address for a reference (the chapter, at its first verse), optionally in given versions. */
export function refHref(ref: Ref, versions?: string[]): string {
  const p = parseRef(ref);
  if (!p) return "#";
  const r: BookRef = { work: p.work, book: p.book, chapter: p.chapter };
  return readHref(r, versions, p.verse ? String(p.verse) : undefined);
}

/** Where a Qur'an reference sits, 0 (sura 1) to 114 (the end), for the Qur'an track. */
export function quranPos(ref: Ref): number | null {
  const p = parseRef(ref);
  if (!p || p.work !== "quran") return null;
  return p.chapter - 1 + Math.min((p.verse ?? 1) / 300, 0.95);
}

/** Where a Bible reference sits in the 66 books, 0 (Gen 1) to 66 (end of Revelation), for the timeline. */
export function canonPos(ref: Ref): number | null {
  const p = parseRef(ref);
  if (!p || p.work !== "bible") return null;
  const books = booksOfWork("bible").slice(0, 66);
  const i = books.findIndex((b) => b.id === p.book);
  if (i < 0) return null;
  const n = Number(books[i].chapters) || 1;
  return i + (p.chapter - 1) / n;
}

/* ---------------- the names ---------------- */

export const NAMES: DivineName[] = [
  {
    id: "yhwh",
    group: "hebrew",
    name: "YHWH, the LORD",
    script: "יהוה",
    lang: "he",
    translit: "YHWH (Yahweh, as most scholars reconstruct it)",
    means:
      "God's own name. Exodus 3 explains it with the verb \"to be\" (hayah), so it is often taken as \"he is\", \"he who is\" or \"he will be\"; some scholars suggest \"he causes to be\". The exact sense is debated.",
    short: "The four-letter name, the tetragrammaton: the most frequent name of God in the Hebrew Bible, printed \"the LORD\" in the KJV.",
    first: { ref: "gen 2:4", note: "\"the LORD God made the earth and the heavens\". Gen 4:26 says that in Enos's day \"began men to call upon the name of the LORD\"." },
    strongs: [
      { n: "H3068", count: 6521 },
      { n: "H3069", count: 306 },
      { n: "H3050", count: 50 },
    ],
    count:
      "6,521 times in the Hebrew, plus 306 where it follows Adonai and is read \"God\" (about 6,800 in all), and the short form Yah about 50 more. The KJV prints LORD in capitals 6,565 times in the Old Testament, and JEHOVAH in just 4 verses.",
    tally: { n: 6521, of: "in the Hebrew" },
    keyVerse: "exo 3:15",
    verses: [
      { ref: "exo 3:13-15", note: "Moses asks \"What is his name?\" and hears I AM THAT I AM, then the LORD, \"my name for ever\"." },
      { ref: "exo 6:2-3", note: "\"by my name JEHOVAH was I not known to them\": the first of the KJV's four JEHOVAH verses." },
      { ref: "psa 83:18", note: "\"whose name alone is JEHOVAH\"." },
      { ref: "isa 12:2", note: "\"the LORD JEHOVAH is my strength and my song\"." },
      { ref: "isa 26:4", note: "\"in the LORD JEHOVAH is everlasting strength\" (the Hebrew is Yah YHWH)." },
      { ref: "psa 68:4", note: "The short form: \"by his name Jah\"." },
      { ref: "deu 6:4", note: "The Shema: \"The LORD our God is one LORD\"." },
      { ref: "exo 20:7", note: "\"Thou shalt not take the name of the LORD thy God in vain\"." },
      { ref: "num 6:24-27", note: "The priestly blessing puts the name three times on the people: \"they shall put my name upon the children of Israel\"." },
    ],
    notes: [
      {
        t: "I AM THAT I AM (ehyeh asher ehyeh): at the bush God answers Moses with the verb \"to be\" in the first person, \"I am\" or \"I will be\". It can be read \"I am who I am\" or \"I will be what I will be\". The next verse gives the name in the third person, YHWH, \"he is\". The Greek Old Testament reads \"I am the one who is\" (ego eimi ho on).",
        refs: ["exo 3:14", "exo 3:15"],
      },
      {
        t: "Why \"the LORD\": by the time the vowels were written into the Hebrew text (the Masoretes, about 600 to 1000 CE), readers already said Adonai, \"my Lord\", in place of the name. So the Greek Old Testament wrote Kyrios, the Latin Dominus, and English Bibles \"the LORD\", printed in small capitals to show that the Hebrew has the name here. This site shows them as full capitals.",
      },
      {
        t: "Why \"Jehovah\": the Masoretes wrote the four letters with the vowels of Adonai as a reminder to say Adonai. Reading those vowels with the consonants gives \"Yehovah\", which Latin and English spelled Iehovah and Jehovah. Most scholars think it was never how the name was said in ancient times, though it has a long history in Christian use.",
      },
      {
        t: "Why \"Yahweh\": the usual scholarly reconstruction, from the short forms Yah and -yahu in names (Isaiah, Elijah) and from Greek spellings in early Christian writers such as Clement of Alexandria and Theodoret. It is a reconstruction, not a certainty.",
      },
    ],
    jewish: [
      {
        who: "Not saying it",
        t: "Jewish practice is not to pronounce the name. In prayer and in reading Scripture aloud, Jews say Adonai; in ordinary speech, HaShem, \"the Name\". The Mishnah remembers the high priest saying the name on the Day of Atonement, and the people bowing when they heard it (Yoma 6:2), and it lists one who pronounces the name by its letters among those who lose their share in the world to come (Sanhedrin 10:1, in the name of Abba Shaul). The verse often linked with this care is Lev 24:16.",
        refs: ["lev 24:16"],
      },
      { who: "Rashi", t: "Rashi reads ehyeh asher ehyeh as \"I will be with them in this trouble as I will be with them in other troubles\", following the Talmud (Berakhot 9b): a promise of presence more than a definition." },
      { who: "Maimonides", t: "Maimonides (Guide for the Perplexed 1:63) reads it as pointing to God's necessary existence: the one who is, and whose being depends on nothing else." },
    ],
    christian: [
      { who: "Most Christian traditions", t: "Most English Bibles keep \"the LORD\". Some translations print \"Yahweh\" (the Jerusalem Bible of 1966 did). In 2008 a Vatican directive asked Catholic worship not to say or sing \"Yahweh\", following the Church's long practice, which itself kept the Jewish custom." },
      { who: "Thomas Aquinas and others", t: "Many Christian theologians took \"He who is\" (the Greek and Latin of Ex 3:14) as the most fitting name of God, because it names being itself." },
      { who: "Jehovah's Witnesses", t: "They use \"Jehovah\" as God's personal name in worship and in their own translation." },
      { who: "Reading John", t: "Many Christians hear Ex 3:14 behind Jesus's \"Before Abraham was, I am\" (see Ego eimi in the Greek tab).", refs: ["jhn 8:58"] },
    ],
    islamic: [
      { who: "Qur'an", t: "The Qur'an does not use YHWH. At the bush (the \"holy valley of Tuwa\"), Moses hears: \"Lo! I, even I, am Allah. There is no God save Me.\"", refs: ["q 20:11-12", "q 20:14", "q 28:30"] },
      { who: "Muslim tradition", t: "Some hadith speak of a \"greatest name\" of God (al-ism al-a'zam), and Muslim scholars have long discussed which name it is." },
    ],
    see: [
      { page: "visions", label: "The burning bush (Ex 3) in Visions, dreams and prophecy" },
      { page: "temples", label: "The Day of Atonement service, when the high priest spoke the name, in Tabernacle and Temples" },
    ],
  },
  {
    id: "elohim",
    group: "hebrew",
    name: "Elohim, God",
    script: "אֱלֹהִים",
    lang: "he",
    translit: "ʼĕlôhîym",
    means: "\"God\". Plural in form (the -im ending), but used with singular verbs when it means Israel's God. The same word means \"gods\" and, in a few places, mighty ones or judges.",
    short: "The first word for God in the Bible: \"In the beginning God created\". Plural in form, singular in meaning.",
    first: { ref: "gen 1:1", note: "\"In the beginning God created\": the verb \"created\" (bara) is singular." },
    strongs: [{ n: "H430", count: 2598 }],
    count: "2,598 times in the Hebrew, the second most common name after YHWH. Most of the KJV's \"God\" in the Old Testament.",
    tally: { n: 2598, of: "in the Hebrew" },
    keyVerse: "gen 1:1",
    verses: [
      { ref: "gen 1:26", note: "\"Let us make man in our image\": the plural that every tradition has discussed." },
      { ref: "exo 20:3", note: "\"no other gods\": the same word, used of other gods." },
      { ref: "exo 21:6", note: "The KJV renders it \"the judges\" here." },
      { ref: "psa 82:6", note: "\"Ye are gods\", quoted by Jesus in John 10:34." },
      { ref: "gen 2:4", note: "YHWH Elohim, \"the LORD God\", joined for the first time." },
    ],
    jewish: [
      { who: "Many Jewish commentators", t: "The plural shows majesty and fullness of power (a \"plural of majesty\"), not more than one God; the singular verbs make that plain." },
      { who: "Rashi on Gen 1:26", t: "\"Let us\": God consulted the heavenly court, the angels, to teach humility, even though they did not help create." },
      { who: "In speech", t: "Many observant Jews say \"Elokim\" outside prayer, as a mark of respect for the word." },
    ],
    christian: [
      { who: "Some Church Fathers", t: "Saw in the plural and in \"Let us\" a hint of the Trinity.", refs: ["gen 1:26"] },
      { who: "Many modern Christian scholars", t: "Read the plural as majesty or as God speaking with the heavenly court, and do not build the Trinity on the grammar." },
    ],
    islamic: [
      { who: "Comparison", t: "The Qur'an often has God speak as \"We\", which Muslim scholars explain as a royal plural of majesty, never more than one God.", refs: ["q 50:16"] },
    ],
  },
  {
    id: "el",
    group: "hebrew",
    name: "El, God, the Mighty One",
    script: "אֵל",
    lang: "he",
    translit: "ʼêl",
    means: "\"God\", perhaps from a root meaning strength or power (the etymology is debated). The common word for a god across the Semitic languages.",
    short: "The short, ancient word for God, used alone and in most of the descriptive names: El Shaddai, El Elyon, El Olam, El Roi.",
    first: { ref: "gen 14:18", note: "Melchizedek, \"priest of the most high God\" (El Elyon)." },
    strongs: [{ n: "H410", count: 245 }],
    count: "245 times in the Hebrew. It is also built into many names: Israel, Bethel, Daniel, Michael, Samuel, Immanuel.",
    tally: { n: 245, of: "in the Hebrew" },
    keyVerse: "isa 9:6",
    verses: [
      { ref: "gen 33:20", note: "Jacob's altar El-elohe-Israel, \"God, the God of Israel\"." },
      { ref: "exo 34:14", note: "\"the LORD, whose name is Jealous, is a jealous God\" (El qanna)." },
      { ref: "psa 22:1", note: "\"My God, my God\" (Eli, Eli)." },
      { ref: "mat 27:46", note: "Jesus prays Psalm 22 from the cross: \"Eli, Eli, lama sabachthani?\" (Mark 15:34 has the Aramaic Eloi)." },
      { ref: "hos 11:9", note: "\"I am God, and not man; the Holy One in the midst of thee\"." },
    ],
    notes: [{ t: "In texts from ancient Ugarit (in Syria), El is the name of the chief god, the father of the gods. Scholars debate how much that background shaped Israel's use of the word." }],
    jewish: [{ who: "In prayer", t: "The Amidah opens with \"the great, mighty and awesome God\" (ha-El ha-gadol ha-gibbor ve-ha-nora), from Deut 10:17.", refs: ["deu 10:17"] }],
    christian: [{ who: "Isaiah 9:6", t: "Many Christians read \"The mighty God\" (El gibbor) in Isaiah 9:6 as a name of the Messiah, fulfilled in Jesus.", refs: ["isa 9:6"] }],
    islamic: [{ who: "Language", t: "Arabic ilah, \"a god\", is from the same family of words." }],
  },
  {
    id: "eloah",
    group: "hebrew",
    name: "Eloah (and Aramaic Elah)",
    script: "אֱלוֹהַּ",
    lang: "he",
    translit: "ʼĕlôwahh",
    means: "\"God\": usually explained as the singular of Elohim. The Aramaic chapters of Ezra and Daniel use the related Elah.",
    short: "A poetic singular, used most of all in Job; its Aramaic cousin Elah is the word for God in Ezra and Daniel.",
    first: { ref: "deu 32:15", note: "In the Song of Moses: \"then he forsook God which made him\"." },
    strongs: [
      { n: "H433", count: 60 },
      { n: "H426", count: 95 },
    ],
    count: "Eloah: 60 times in the Hebrew, 41 of them in Job. Elah (Aramaic): 95 times, all in Ezra, Daniel and one verse of Jeremiah.",
    tally: { n: 60, of: "in the Hebrew" },
    keyVerse: "job 11:7",
    verses: [
      { ref: "job 11:7", note: "\"Canst thou by searching find out God?\"" },
      { ref: "ezr 7:12", note: "Aramaic Elah: \"the God of heaven\"." },
      { ref: "dan 2:47", note: "Nebuchadnezzar: \"your God is a God of gods\"." },
    ],
    jewish: [{ who: "Job and the poets", t: "Jewish readers have long noticed that Job's speakers, who are not Israelites, mostly use Eloah and Shaddai rather than YHWH." }],
    christian: [{ who: "Aramaic", t: "Elah is close to the Aramaic Jesus spoke: \"Eloi\" in Mark 15:34 is \"my God\".", refs: ["mrk 15:34"] }],
    islamic: [{ who: "Language", t: "Many scholars relate Arabic Allah (from al-ilah, \"the God\") to Aramaic Elah and Hebrew Eloah. See Allah in the Qur'an tab." }],
  },
  {
    id: "adonai",
    group: "hebrew",
    name: "Adonai, the Lord",
    script: "אֲדֹנָי",
    lang: "he",
    translit: "ʼĂdônây",
    means: "\"My Lord\" or \"the Lord\": a special form of adon, \"lord, master\", kept for God alone.",
    short: "\"Lord\", the title read aloud in place of the name. The KJV prints it \"Lord\", in ordinary letters.",
    first: { ref: "gen 15:2", note: "Abram: \"Lord GOD, what wilt thou give me?\", Adonai followed by YHWH." },
    strongs: [
      { n: "H136", count: 445 },
      { n: "H113", count: 328 },
    ],
    count: "445 times in the Hebrew (H136). Adonai with YHWH comes about 300 times; the KJV prints that \"Lord GOD\" 302 times, 217 of them in Ezekiel.",
    tally: { n: 445, of: "in the Hebrew" },
    keyVerse: "isa 6:1",
    verses: [
      { ref: "isa 6:1", note: "\"I saw also the Lord sitting upon a throne\": Adonai, so \"Lord\" in ordinary letters." },
      { ref: "psa 110:1", note: "\"The LORD said unto my Lord\": YHWH speaks to adoni, \"my lord\" (H113), the ordinary word." },
      { ref: "psa 8:1", note: "\"O LORD our Lord\": YHWH, then adon." },
      { ref: "ezk 34:11", note: "\"thus saith the Lord GOD\", Ezekiel's usual opening." },
    ],
    jewish: [{ who: "In prayer", t: "Adonai is what is said whenever YHWH is written, in prayer and in reading the Torah. Outside prayer many say \"Adoshem\" or HaShem instead." }],
    christian: [{ who: "Lord for Jesus", t: "The New Testament's Kyrios, \"Lord\", stands where Adonai and YHWH stand in the Greek Old Testament, and the first Christians used it of Jesus (see Kyrios in the Greek tab)." }],
    islamic: [{ who: "Comparison", t: "Rabb, \"Lord\", is the Qur'an's everyday title: \"Lord of the Worlds\" opens the first sura.", refs: ["q 1:2"] }],
  },
  {
    id: "shaddai",
    group: "hebrew",
    name: "El Shaddai, God Almighty",
    script: "אֵל שַׁדַּי",
    lang: "he",
    translit: "ʼêl Shadday",
    means:
      "Traditionally \"God Almighty\", following the Greek and Latin. The origin of Shaddai is debated: suggestions include \"God of the mountain\" (from Akkadian shadu), a link with shad, \"breast\" (Gen 49:25 puts \"the Almighty\" beside \"blessings of the breasts\"), and the rabbinic \"the one who is enough\" (she-dai).",
    short: "The name God gives himself to Abraham, Isaac and Jacob, and the name Job's book loves.",
    first: { ref: "gen 17:1", note: "\"I am the Almighty God; walk before me, and be thou perfect\", as the covenant of circumcision begins." },
    strongs: [{ n: "H7706", count: 48 }],
    count: "Shaddai: 48 times in the Hebrew, 31 in Job. El Shaddai together: 7 times (Gen 17:1; 28:3; 35:11; 43:14; 48:3; Ex 6:3; Ezek 10:5). The KJV's \"Almighty\" comes 57 times in the 66 books, 8 of them in Revelation.",
    tally: { n: 48, of: "in the Hebrew" },
    keyVerse: "gen 17:1",
    verses: [
      { ref: "exo 6:3", note: "\"by the name of God Almighty, but by my name JEHOVAH was I not known to them\"." },
      { ref: "gen 49:25", note: "Jacob's blessing: \"the Almighty, who shall bless thee ... blessings of the breasts, and of the womb\"." },
      { ref: "rut 1:20", note: "Naomi: \"the Almighty hath dealt very bitterly with me\"." },
      { ref: "psa 91:1", note: "\"under the shadow of the Almighty\"." },
      { ref: "ezk 10:5", note: "The cherubim's wings like \"the voice of the Almighty God\"." },
    ],
    jewish: [
      { who: "The Talmud", t: "Explains Shaddai as the God \"who said to the world: Enough (dai)\", setting limits to creation (Hagigah 12a)." },
      { who: "The mezuzah", t: "Shaddai is written on the back of the parchment in a mezuzah, and its first letter shin often marks the case; it is often read as an acronym for \"guardian of the doors of Israel\"." },
    ],
    christian: [{ who: "Revelation", t: "The Greek Pantokrator, \"Almighty\", carries the idea into the New Testament (see Pantokrator in the Greek tab).", refs: ["rev 4:8"] }],
    islamic: [{ who: "Comparison", t: "Al-Qadir and al-Qawi, \"the Able\" and \"the Strong\", are among the beautiful names; the Qur'an repeats \"Allah is able to do all things\".", refs: ["q 2:20"] }],
    see: [{ page: "covenants", hash: "cov-abraham", label: "The covenant with Abraham (Gen 17) in Covenants" }],
  },
  {
    id: "elyon",
    group: "hebrew",
    name: "El Elyon, God Most High",
    script: "אֵל עֶלְיוֹן",
    lang: "he",
    translit: "ʼêl ʻelyôwn",
    means: "\"God Most High\": elyon means upper, highest.",
    short: "The name Melchizedek, king of Salem, uses; Abram answers by calling the LORD by it.",
    first: { ref: "gen 14:18", note: "\"he was the priest of the most high God\"." },
    strongs: [
      { n: "H5945", count: 53 },
      { n: "H5946", count: 4 },
    ],
    count: "Elyon: 53 times in the Hebrew (some are the ordinary \"upper\"); the Aramaic form 4 times in Daniel 7. El Elyon together: 5 times (Gen 14:18-22 and Ps 78:35). The KJV's \"most High\" comes 49 times.",
    tally: { n: 53, of: "in the Hebrew" },
    keyVerse: "gen 14:22",
    verses: [
      { ref: "gen 14:18-22", note: "Melchizedek blesses Abram by El Elyon; Abram swears by \"the LORD, the most high God\"." },
      { ref: "psa 91:1", note: "\"the secret place of the most High\"." },
      { ref: "dan 7:18", note: "\"the saints of the most High\"." },
      { ref: "luk 1:32", note: "Jesus \"shall be called the Son of the Highest\"." },
      { ref: "heb 7:1", note: "\"Melchisedec ... priest of the most high God\"." },
    ],
    notes: [{ t: "El and Elyon are also known as divine titles in other ancient Near Eastern texts, so some scholars think Genesis 14 shows Abram meeting a Canaanite king who worshipped God by a name Abram could share." }],
    jewish: [{ who: "In prayer", t: "The Amidah's first blessing calls God \"El Elyon, who bestows good kindnesses\"." }],
    christian: [{ who: "Hebrews", t: "Hebrews reads Melchizedek, priest of God Most High, as a figure of Christ's priesthood.", refs: ["heb 7:1"] }],
    islamic: [{ who: "Qur'an", t: "\"Praise the name of thy Lord the Most High\" (al-A'la); and \"He is the Sublime, the Tremendous\" (al-'Aliyy al-'Azim).", refs: ["q 87:1", "q 2:255"] }],
  },
  {
    id: "olam",
    group: "hebrew",
    name: "El Olam, the Everlasting God",
    script: "אֵל עוֹלָם",
    lang: "he",
    translit: "ʼêl ʻôwlâm",
    means: "\"God of eternity\" or \"the Everlasting God\". Olam is time beyond sight, past or future; later Hebrew also uses it for \"world\".",
    short: "Abraham's name for God at Beersheba, where he planted a tree to call on him.",
    first: { ref: "gen 21:33", note: "\"called there on the name of the LORD, the everlasting God\". The \"grove\" is a tamarisk tree (eshel)." },
    strongs: [{ n: "H5769", count: 438 }],
    count: "As a name, only Gen 21:33. The word olam: 438 times in the Hebrew (\"for ever\", \"everlasting\", \"of old\").",
    tally: { n: 1, of: "as a name" },
    keyVerse: "gen 21:33",
    verses: [
      { ref: "isa 40:28", note: "\"the everlasting God, the LORD, the Creator of the ends of the earth, fainteth not\"." },
      { ref: "psa 90:2", note: "\"from everlasting to everlasting, thou art God\"." },
      { ref: "1ti 1:17", note: "\"the King eternal, immortal, invisible\"." },
    ],
    jewish: [{ who: "In every blessing", t: "Jewish blessings begin \"Blessed are you, LORD our God, King of the universe (melekh ha-olam)\", the same word olam." }],
    christian: [{ who: "Doxologies", t: "\"King eternal\" and \"for ever and ever\" in the letters echo the everlasting God." }],
    islamic: [{ who: "Qur'an", t: "\"He is the First and the Last\" (al-Awwal, al-Akhir).", refs: ["q 57:3"] }],
  },
  {
    id: "roi",
    group: "hebrew",
    name: "El Roi, the God who sees me",
    script: "אֵל רֳאִי",
    lang: "he",
    translit: "ʼêl rŏʼîy",
    means: "\"God of seeing\" or \"the God who sees me\". The Hebrew is short and has been read more than one way.",
    short: "The name Hagar, an Egyptian slave woman, gives the LORD in the desert. She is often noted as the only person in the Bible who names God.",
    first: { ref: "gen 16:13", note: "\"Thou God seest me: for she said, Have I also here looked after him that seeth me?\"" },
    strongs: [{ n: "H7210", count: 5 }],
    count: "As a name, only Gen 16:13; the well Beer-lahai-roi, \"well of the living one who sees me\", is named after it (16:14; 24:62; 25:11).",
    tally: { n: 1, of: "as a name" },
    keyVerse: "gen 16:13",
    verses: [
      { ref: "gen 16:13-14", note: "The name and the well." },
      { ref: "gen 25:11", note: "Isaac later lives \"by the well Lahai-roi\"." },
    ],
    jewish: [{ who: "The rabbis", t: "Genesis Rabbah calls Hagar Pharaoh's daughter, and some rabbis (Rashi on Gen 25:1) identify her with Keturah, whom Abraham later married." }],
    christian: [{ who: "Many Christian readers", t: "Find in El Roi a God who notices the overlooked; Paul uses Hagar differently, as an allegory in Galatians 4.", refs: ["gal 4:24"] }],
    islamic: [
      { who: "Muslim tradition", t: "Honours Hagar (Hajar) as the mother of Ishmael; the walk between Safa and Marwa during the pilgrimage recalls her search for water (the story is told in hadith; the Qur'an names the two hills).", refs: ["q 2:158"] },
      { who: "Qur'an", t: "Al-Basir, \"the Seer\": \"He is the Hearer, the Seer\".", refs: ["q 42:11"] },
    ],
  },
  {
    id: "hosts",
    group: "hebrew",
    name: "YHWH Tseva'ot, the LORD of hosts",
    script: "יְהוָה צְבָאוֹת",
    lang: "he",
    translit: "YHWH tsᵉbâʼôwth",
    means: "\"The LORD of armies\": the hosts are Israel's armies, the stars, and the angels around God's throne.",
    short: "The prophets' great title: the LORD as king and commander of heaven's armies.",
    first: { ref: "1sa 1:3", note: "Hannah's family goes up \"to sacrifice unto the LORD of hosts in Shiloh\"." },
    strongs: [{ n: "H6635", count: 485 }],
    count:
      "About 285 times in the Hebrew (counting \"the LORD God of hosts\"): most in Jeremiah (82), Isaiah (63) and Zechariah (54), and 14 in Haggai's two chapters. The KJV prints \"LORD of hosts\" 244 times. The word tsava (host, army) comes 485 times.",
    tally: { n: 285, of: "in the Hebrew, about" },
    keyVerse: "isa 6:3",
    verses: [
      { ref: "1sa 4:4", note: "\"the ark of the covenant of the LORD of hosts, which dwelleth between the cherubims\"." },
      { ref: "1sa 17:45", note: "David to Goliath: \"I come to thee in the name of the LORD of hosts\"." },
      { ref: "1ki 22:19", note: "\"all the host of heaven standing by him\"." },
      { ref: "isa 6:3", note: "\"Holy, holy, holy, is the LORD of hosts\"." },
      { ref: "mal 1:11", note: "\"my name shall be great among the Gentiles ... saith the LORD of hosts\"." },
      { ref: "rom 9:29", note: "The Greek keeps the Hebrew word: \"the Lord of Sabaoth\" (also Jas 5:4)." },
    ],
    jewish: [{ who: "The Kedushah", t: "Isaiah 6:3 is said aloud, standing, in the Kedushah of the daily Amidah." }],
    christian: [{ who: "The Sanctus", t: "Christian liturgies sing \"Holy, holy, holy, Lord God of hosts\" (Sabaoth) at the Eucharist." }],
    islamic: [{ who: "Qur'an", t: "\"Allah's are the hosts of the heavens and the earth\"; and al-Malik, \"the Sovereign Lord\", is among the names.", refs: ["q 48:7", "q 59:23"] }],
    see: [{ page: "temples", label: "The ark and the cherubim in Tabernacle and Temples" }],
  },
  {
    id: "holyone",
    group: "hebrew",
    name: "The Holy One of Israel",
    script: "קְדוֹשׁ יִשְׂרָאֵל",
    lang: "he",
    translit: "qᵉdôwsh yisrâʼêl",
    means: "God set apart, utterly other, and yet bound to one people.",
    short: "Isaiah's signature name for God: 25 of its 31 KJV uses are in Isaiah, in both halves of the book.",
    first: { ref: "2ki 19:22", note: "Isaiah's word to Sennacherib (the same oracle as Isa 37:23)." },
    strongs: [{ n: "H6918", count: 118 }],
    count: "31 times in the KJV, 25 in Isaiah, 3 in Psalms, 2 in Jeremiah, 1 in 2 Kings. Qadosh, \"holy\", 118 times in the Hebrew.",
    tally: { n: 31, of: "in the KJV" },
    keyVerse: "isa 1:4",
    verses: [
      { ref: "isa 6:3", note: "Isaiah's call: \"Holy, holy, holy\"." },
      { ref: "isa 41:14", note: "\"thy redeemer, the Holy One of Israel\"." },
      { ref: "isa 57:15", note: "\"the high and lofty One that inhabiteth eternity, whose name is Holy\"." },
      { ref: "psa 71:22", note: "\"unto thee will I sing with the harp, O thou Holy One of Israel\"." },
    ],
    notes: [{ t: "Scholars often point to this title as one of the threads that ties Isaiah 1-39 to Isaiah 40-66.", refs: ["isa 1:4", "isa 60:14"] }],
    jewish: [{ who: "Rabbinic speech", t: "The rabbis' most common way to speak of God is HaKadosh Baruch Hu, \"the Holy One, blessed be He\"." }],
    christian: [{ who: "Of Jesus", t: "The New Testament calls Jesus \"the Holy One of God\" and \"the Holy One and the Just\".", refs: ["mrk 1:24", "act 3:14"] }],
    islamic: [{ who: "Qur'an", t: "Al-Quddus, \"the Holy One\", is in the list of names at the end of sura 59.", refs: ["q 59:23"] }],
  },
  {
    id: "ancient",
    group: "aramaic",
    name: "The Ancient of days",
    script: "עַתִּיק יוֹמִין",
    lang: "arc",
    translit: "ʻattîyq yôwmîyn",
    means: "Aramaic: \"the one advanced in days\", the eternal judge.",
    short: "Daniel's vision of God enthroned for judgement, white-haired, on a throne of fire.",
    first: { ref: "dan 7:9", note: "\"the Ancient of days did sit, whose garment was white as snow\"." },
    strongs: [{ n: "H6268", count: 3 }],
    count: "3 times, all in Daniel 7 (7:9, 13, 22).",
    tally: { n: 3, of: "in the Aramaic" },
    keyVerse: "dan 7:9",
    verses: [
      { ref: "dan 7:13-14", note: "\"one like the Son of man\" comes to the Ancient of days and is given a kingdom." },
      { ref: "dan 7:22", note: "\"Until the Ancient of days came, and judgment was given to the saints\"." },
      { ref: "rev 1:14", note: "The risen Christ is described with the same white hair: \"white like wool, as white as snow\"." },
    ],
    jewish: [
      { who: "Commentators", t: "Read the one like a son of man as Israel, \"the saints of the most High\" (7:18, 27), or as the Messiah (the Talmud, Sanhedrin 98a, has him coming \"with the clouds of heaven\" if Israel merits it).", refs: ["dan 7:27"] },
      { who: "Kabbalah", t: "The Zohar speaks of Atika Kadisha, \"the Holy Ancient One\", drawing on this title." },
    ],
    christian: [{ who: "In art", t: "Western art often painted God the Father as an old, white-haired man, drawing on Daniel 7; William Blake borrowed the title for his 1794 print of his own figure Urizen. Eastern icons sometimes show Christ with this title, because of Rev 1:14." }],
    see: [{ page: "visions", label: "Daniel's night visions in Visions, dreams and prophecy" }],
  },
  {
    id: "rock",
    group: "hebrew",
    name: "The Rock",
    script: "צוּר",
    lang: "he",
    translit: "tsûwr",
    means: "\"Rock, cliff\": shelter, strength and faithfulness that do not move.",
    short: "The Song of Moses calls God the Rock again and again; the Psalms take it up.",
    first: { ref: "deu 32:4", note: "\"He is the Rock, his work is perfect\". (The word first comes in Ex 17:6, for the rock at Horeb.)" },
    strongs: [{ n: "H6697", count: 77 }],
    count: "Tsur: 77 times in the Hebrew, 25 in Psalms; as a name of God five times in Deuteronomy 32 alone (32:4, 15, 18, 30, 31).",
    tally: { n: 77, of: "as a word", word: true },
    keyVerse: "deu 32:4",
    verses: [
      { ref: "deu 32:15", note: "\"lightly esteemed the Rock of his salvation\"." },
      { ref: "deu 32:31", note: "\"their rock is not as our Rock\"." },
      { ref: "psa 18:2", note: "\"The LORD is my rock, and my fortress\"." },
      { ref: "isa 26:4", note: "\"everlasting strength\" is in Hebrew \"a rock of ages\" (tsur olamim)." },
      { ref: "1co 10:4", note: "\"that Rock was Christ\"." },
    ],
    jewish: [{ who: "Tzur Yisrael", t: "\"Rock of Israel\" is a name for God in the prayer book and in Israel's 1948 Declaration of Independence; the Hanukkah song \"Ma'oz Tzur\" begins \"Rock of my salvation\"." }],
    christian: [{ who: "Hymns", t: "\"Rock of Ages, cleft for me\" (Augustus Toplady, 18th century) joins Isaiah's rock of ages and Paul's \"that Rock was Christ\"." }],
  },
  {
    id: "qanna",
    group: "hebrew",
    name: "El Qanna, the Jealous God",
    script: "אֵל קַנָּא",
    lang: "he",
    translit: "ʼêl qannâʼ",
    means: "\"A jealous God\": qanna is zeal and jealousy, the passion of a partner who will not share, more than envy.",
    short: "The name given in the Ten Commandments and again when the covenant is renewed: \"the LORD, whose name is Jealous\".",
    first: { ref: "exo 20:5", note: "\"for I the LORD thy God am a jealous God\", in the commandment against idols." },
    strongs: [
      { n: "H7067", count: 6 },
      { n: "H7072", count: 2 },
    ],
    count: "Qanna 6 times and the related qanno twice in the Hebrew, always of God (Ex 20:5; 34:14 twice; Deut 4:24; 5:9; 6:15; Josh 24:19; Nah 1:2). The KJV's word \"jealous\" comes 18 times in the Old Testament, some of them of people.",
    tally: { n: 8, of: "in the Hebrew" },
    keyVerse: "exo 34:14",
    verses: [
      { ref: "exo 34:14", note: "\"the LORD, whose name is Jealous, is a jealous God\": jealousy given as a name." },
      { ref: "deu 4:24", note: "\"a consuming fire, even a jealous God\"." },
      { ref: "jos 24:19", note: "\"he is an holy God; he is a jealous God\"." },
      { ref: "nam 1:2", note: "\"God is jealous, and the LORD revengeth\"." },
      { ref: "zec 8:2", note: "\"I was jealous for Zion with great jealousy\": jealous for his people, not only against rivals." },
      { ref: "2co 11:2", note: "Paul: \"I am jealous over you with godly jealousy\"." },
    ],
    jewish: [{ who: "Many Jewish commentators", t: "Rashi among them, read qanna as zeal: God does not let idolatry pass. The prophets picture idolatry as unfaithfulness in a marriage (Hosea 1-3; Ezekiel 16)." }],
    christian: [{ who: "Many Christians", t: "Read it as love that will not share the heart with idols; Paul's \"godly jealousy\" for the church uses the same picture.", refs: ["2co 11:2"] }],
    islamic: [{ who: "Comparison", t: "The gravest sin in the Qur'an is shirk, ascribing partners to God; the list of names in sura 59 ends \"Glorified be Allah from all that they ascribe as partner (unto Him)\".", refs: ["q 59:23", "q 4:48"] }],
  },
  {
    id: "goel",
    group: "hebrew",
    name: "Go'el, the Redeemer",
    script: "גֹּאֵל",
    lang: "he",
    translit: "gôʼēl",
    means: "\"Redeemer, kinsman-redeemer\": the next of kin who buys back family land, frees a relative sold into slavery, or avenges a death (Lev 25; Num 35). Boaz in the book of Ruth is one.",
    short: "The duty of the nearest relative, made a name of God: Job's \"my redeemer liveth\" and Isaiah's \"thy redeemer, the Holy One of Israel\".",
    first: { ref: "job 19:25", note: "\"For I know that my redeemer liveth\": the KJV's first \"redeemer\" in the Bible's order. The verb is used of God earlier: \"I will redeem you with a stretched out arm\" (Ex 6:6)." },
    strongs: [{ n: "H1350", count: 104 }],
    count: "The verb ga'al 104 times in the Hebrew. The KJV calls God \"redeemer\" 18 times in the Old Testament, 13 of them in Isaiah 41-63.",
    tally: { n: 18, of: "in the KJV Old Testament" },
    keyVerse: "job 19:25",
    verses: [
      { ref: "exo 6:6", note: "\"I will redeem you with a stretched out arm\"." },
      { ref: "rut 4:14", note: "\"without a kinsman\": the same word, go'el, of Boaz." },
      { ref: "psa 19:14", note: "\"O LORD, my strength, and my redeemer\"." },
      { ref: "isa 41:14", note: "\"thy redeemer, the Holy One of Israel\"." },
      { ref: "isa 54:5", note: "\"thy Maker is thine husband ... and thy Redeemer the Holy One of Israel\"." },
      { ref: "isa 59:20", note: "\"the Redeemer shall come to Zion\", which Paul quotes in Rom 11:26." },
    ],
    jewish: [{ who: "In prayer", t: "The Amidah's first blessing speaks of God who \"brings a redeemer to their children's children\", and its seventh ends \"Blessed are you, LORD, redeemer of Israel\" (go'el Yisrael)." }],
    christian: [{ who: "Many Christians", t: "Hear Job 19:25 as a hope of resurrection (Handel set it in Messiah) and read Jesus as the kinsman who redeems, \"made like unto his brethren\".", refs: ["heb 2:17"] }],
  },
  {
    id: "melekh",
    group: "hebrew",
    name: "Melekh, the King",
    script: "מֶלֶךְ",
    lang: "he",
    translit: "melek",
    means: "\"King\": God as king over Israel, over the nations and over all creation.",
    short: "\"The LORD is King for ever and ever\": the Psalms' King of glory, and the King Isaiah saw.",
    first: { ref: "num 23:21", note: "Balaam: \"the shout of a king is among them\", usually read of God as Israel's king. Earlier, Ex 15:18 has the verb: \"The LORD shall reign for ever and ever\"." },
    strongs: [{ n: "H4428", count: 2522 }],
    count: "Melekh 2,522 times in the Hebrew, mostly of human kings. \"King of glory\" 5 times, all in Ps 24:7-10.",
    tally: { n: 2522, of: "as a word, mostly human kings", word: true },
    keyVerse: "psa 10:16",
    verses: [
      { ref: "exo 15:18", note: "\"The LORD shall reign for ever and ever\", the end of the Song of the Sea." },
      { ref: "1sa 8:7", note: "When Israel asks for a king: \"they have rejected me, that I should not reign over them\"." },
      { ref: "psa 24:7-10", note: "\"Who is this King of glory? The LORD of hosts, he is the King of glory\"." },
      { ref: "isa 6:5", note: "\"mine eyes have seen the King, the LORD of hosts\"." },
      { ref: "mal 1:14", note: "\"I am a great King, saith the LORD of hosts\"." },
      { ref: "zec 14:9", note: "\"in that day shall there be one LORD, and his name one\"." },
      { ref: "1ti 6:15", note: "\"the King of kings, and Lord of lords\"." },
    ],
    jewish: [{ who: "In prayer", t: "Blessings open \"King of the universe\" (melekh ha-olam); on Rosh Hashanah the Malkhuyot prayers proclaim God as king; and Zech 14:9 closes the Aleinu prayer.", refs: ["zec 14:9"] }],
    christian: [{ who: "The Gospels", t: "Jesus's message is the kingdom of God. Revelation calls the Lamb \"Lord of lords, and King of kings\" (17:14) and writes \"KING OF KINGS\" on the rider's robe (19:16).", refs: ["rev 17:14", "rev 19:16"] }],
    islamic: [{ who: "Qur'an", t: "Al-Malik, \"the Sovereign Lord\" (see the Qur'an tab).", refs: ["q 59:23", "q 20:114"] }],
  },
  {
    id: "hashem",
    group: "hebrew",
    name: "HaShem, the Name",
    script: "הַשֵּׁם",
    lang: "he",
    translit: "ha-shêm",
    means: "\"The Name\": a reverent way to speak of God without saying YHWH.",
    short: "How many Jews speak of God in everyday talk. The Bible itself already lets \"the name\" stand for God.",
    first: { ref: "lev 24:11", note: "The son of an Israelite woman \"blasphemed the name\": the Hebrew has only \"the Name\" (ha-shem), and the KJV supplies \"of the LORD\"." },
    strongs: [{ n: "H8034", count: 864 }],
    count: "Shem, \"name\", 864 times in the Hebrew. As a stand-in for God: Lev 24:11 and 24:16, and Deuteronomy's \"the place which the LORD your God shall choose ... to put his name there\".",
    tally: { n: 864, of: "as a word", word: true },
    keyVerse: "deu 28:58",
    verses: [
      { ref: "lev 24:16", note: "\"he that blasphemeth the name of the LORD\"." },
      { ref: "deu 12:5", note: "\"to put his name there\": the Temple as the place of the Name." },
      { ref: "deu 28:58", note: "\"this glorious and fearful name, THE LORD THY GOD\"." },
      { ref: "isa 26:13", note: "\"by thee only will we make mention of thy name\"." },
      { ref: "mat 6:9", note: "\"Hallowed be thy name\"." },
    ],
    notes: [{ t: "Scholars call Deuteronomy's language about the place where God puts his name \"name theology\": God dwells in heaven, and his name in the Temple.", refs: ["deu 12:11", "1ki 8:29"] }],
    jewish: [{ who: "In practice", t: "HaShem is the everyday word for God outside prayer; in writing, many write \"G-d\" in English, or a single letter with an apostrophe in Hebrew, so that the name is not erased or discarded." }],
    christian: [{ who: "The Lord's Prayer", t: "Begins \"Hallowed be thy name\"; the New Testament also baptizes \"in the name\".", refs: ["mat 6:9", "mat 28:19"] }],
    islamic: [{ who: "Muslim practice", t: "Begins actions \"In the name of Allah\" (bismillah), the words that open the Qur'an.", refs: ["q 1:1"] }],
  },

  /* ---- compound names with YHWH ---- */
  {
    id: "jireh",
    group: "compound",
    name: "YHWH Yireh, the LORD will provide",
    script: "יְהוָה יִרְאֶה",
    lang: "he",
    translit: "Yᵉhôvâh yirʼeh",
    means: "\"The LORD will see (to it)\": yireh is from ra'ah, \"to see\", so \"provide\" is \"see to\".",
    kind: "A place name in the text: Abraham names the mountain, not God.",
    short: "Abraham's name for the mountain where the ram was given in place of Isaac.",
    first: { ref: "gen 22:14", note: "\"Abraham called the name of that place Jehovah-jireh\"." },
    strongs: [{ n: "H3070", count: 1 }],
    count: "Once (Gen 22:14). The KJV keeps it as a name: Jehovah-jireh.",
    tally: { n: 1, of: "verse" },
    keyVerse: "gen 22:14",
    verses: [
      { ref: "gen 22:8", note: "\"God will provide himself a lamb\": the same verb, earlier in the story." },
      { ref: "2ch 3:1", note: "Solomon builds the Temple \"in mount Moriah\"." },
    ],
    jewish: [{ who: "The Akedah", t: "The binding of Isaac (Gen 22) is read on Rosh Hashanah, and the ram's horn, the shofar, recalls the ram." }],
    christian: [{ who: "Many Christians", t: "Read the provided lamb as a picture of Christ, \"the Lamb of God\"." }],
    see: [{ page: "temples", label: "Mount Moriah and Solomon's Temple in Tabernacle and Temples" }],
  },
  {
    id: "nissi",
    group: "compound",
    name: "YHWH Nissi, the LORD is my banner",
    script: "יְהוָה נִסִּי",
    lang: "he",
    translit: "Yᵉhôvâh niççîy",
    means: "\"The LORD is my banner\": nes is a standard or pole raised as a rallying point.",
    kind: "An altar name in the text: Moses names the altar.",
    short: "The altar Moses built after the battle with Amalek, won while his hands were held up.",
    first: { ref: "exo 17:15", note: "\"Moses built an altar, and called the name of it Jehovah-nissi\"." },
    strongs: [
      { n: "H3071", count: 2 },
      { n: "H5251", count: 20 },
    ],
    count: "Once (Ex 17:15). Strong's H3071 is counted per word, so its 2 is the one verse. Nes, \"banner\", 20 times.",
    tally: { n: 1, of: "verse" },
    keyVerse: "exo 17:15",
    verses: [
      { ref: "exo 17:16", note: "The oath that follows." },
      { ref: "num 21:8", note: "The bronze serpent set \"upon a pole\" (nes)." },
      { ref: "isa 11:10", note: "The root of Jesse stands \"for an ensign\" (nes) of the peoples." },
    ],
    jewish: [{ who: "Commentators", t: "Read the banner as a sign of God's victory, not Israel's own, and the raised hands of Moses as turning hearts to heaven (Mishnah Rosh Hashanah 3:8)." }],
    christian: [{ who: "Some Christians", t: "Link the banner, the pole of Num 21 and Jesus's words in John 3:14 about being lifted up.", refs: ["num 21:8"] }],
  },
  {
    id: "shalom",
    group: "compound",
    name: "YHWH Shalom, the LORD is peace",
    script: "יְהוָה שָׁלוֹם",
    lang: "he",
    translit: "Yᵉhôvâh shâlôwm",
    means: "\"The LORD is peace\": shalom is wholeness and well-being, more than the end of war.",
    kind: "An altar name in the text: Gideon names the altar.",
    short: "Gideon's altar at Ophrah, after the angel said \"Peace be unto thee; fear not\".",
    first: { ref: "jdg 6:24", note: "\"Gideon built an altar there unto the LORD, and called it Jehovah-shalom\"." },
    strongs: [
      { n: "H3073", count: 1 },
      { n: "H7965", count: 237 },
    ],
    count: "Once (Judg 6:24). Shalom: 237 times.",
    tally: { n: 1, of: "verse" },
    keyVerse: "jdg 6:24",
    verses: [
      { ref: "jdg 6:23", note: "\"Peace be unto thee; fear not: thou shalt not die\"." },
      { ref: "num 6:24-27", note: "The priestly blessing ends \"and give thee peace\"." },
    ],
    jewish: [{ who: "The Talmud", t: "Says that Peace is one of God's names, from this verse, and so one does not greet another with \"shalom\" in a bathhouse (Shabbat 10b)." }],
    christian: [{ who: "Isaiah 9:6", t: "Christians connect it with \"The Prince of Peace\".", refs: ["isa 9:6"] }],
    islamic: [{ who: "Qur'an", t: "Al-Salam, \"Peace\", is one of the names in sura 59.", refs: ["q 59:23"] }],
  },
  {
    id: "tsidkenu",
    group: "compound",
    name: "YHWH Tsidkenu, the LORD our righteousness",
    script: "יְהוָה צִדְקֵנוּ",
    lang: "he",
    translit: "Yᵉhôvâh tsidqênûw",
    means: "\"The LORD is our righteousness\" (or \"our vindication\").",
    kind: "In the text, the name of a coming king (Jer 23:6) and of Jerusalem (Jer 33:16).",
    short: "The name Jeremiah gives the righteous Branch from David's line.",
    first: { ref: "jer 23:6", note: "\"this is his name whereby he shall be called, THE LORD OUR RIGHTEOUSNESS\"." },
    strongs: [
      { n: "H3072", count: 2 },
      { n: "H6664", count: 119 },
    ],
    count: "Twice (Jer 23:6; 33:16).",
    tally: { n: 2, of: "verses" },
    keyVerse: "jer 23:6",
    verses: [
      { ref: "jer 33:16", note: "The same words, now the city's name: \"wherewith she shall be called\"." },
      { ref: "1co 1:30", note: "Christ \"is made unto us ... righteousness\"." },
    ],
    notes: [{ t: "Many scholars hear a play on the name of Judah's last king, Zedekiah, \"the LORD is my righteousness\", who did not live up to it." }],
    jewish: [{ who: "The Talmud", t: "\"Three are called by the name of the Holy One: the righteous, the Messiah, and Jerusalem\", citing Jer 23:6 for the Messiah (Bava Batra 75b)." }],
    christian: [{ who: "Many Christians", t: "Read the Branch as Jesus, and the name as righteousness given to believers." }],
  },
  {
    id: "shammah",
    group: "compound",
    name: "YHWH Shammah, the LORD is there",
    script: "יְהוָה שָׁמָּה",
    lang: "he",
    translit: "Yᵉhôvâh shâmmâh",
    means: "\"The LORD is there\".",
    kind: "A city name in the text: the last words of Ezekiel name the new city.",
    short: "The name of the city in Ezekiel's closing vision, after the glory has returned to the temple.",
    first: { ref: "ezk 48:35", note: "\"the name of the city from that day shall be, The LORD is there\"." },
    strongs: [{ n: "H3074", count: 1 }],
    count: "Once (Ezek 48:35), the book's final words.",
    tally: { n: 1, of: "verse" },
    keyVerse: "ezk 48:35",
    verses: [{ ref: "rev 21:3", note: "\"the tabernacle of God is with men, and he will dwell with them\"." }],
    jewish: [{ who: "Commentators", t: "Read it as the promise that God's presence (the Shekhinah) will return to Jerusalem." }],
    christian: [{ who: "Many Christians", t: "Read Revelation 21 as its fulfilment: a city with no temple, because God is there.", refs: ["rev 21:3"] }],
    see: [{ page: "temples", label: "Ezekiel's visionary temple in Tabernacle and Temples" }],
  },
  {
    id: "rophe",
    group: "compound",
    name: "YHWH Rophe, the LORD who heals",
    script: "יְהוָה רֹפְאֶךָ",
    lang: "he",
    translit: "YHWH rōphʼekā",
    means: "\"I am the LORD that healeth thee\" (ani YHWH rofe'kha).",
    kind: "A self-description in the text, not a name; \"Jehovah Rapha\" is a later devotional title.",
    short: "God's words at Marah, after the bitter water was made sweet.",
    first: { ref: "exo 15:26", note: "\"for I am the LORD that healeth thee\"." },
    strongs: [{ n: "H7495", count: 67 }],
    count: "The phrase once (Ex 15:26). Rapha, \"to heal\", 67 times.",
    tally: { n: 1, of: "verse" },
    keyVerse: "exo 15:26",
    verses: [{ ref: "exo 15:23-25", note: "Marah: the bitter water and the tree." }],
    jewish: [{ who: "In prayer", t: "The eighth blessing of the Amidah praises God as \"healer of the sick of his people Israel\"." }],
    christian: [{ who: "Many Christians", t: "Use the title in prayer for healing and see it in Jesus's healings." }],
  },
  {
    id: "mekaddesh",
    group: "compound",
    name: "YHWH Mekaddesh, the LORD who sanctifies",
    script: "יְהוָה מְקַדִּשְׁכֶם",
    lang: "he",
    translit: "YHWH mᵉqaddishkem",
    means: "\"I am the LORD that doth sanctify you\": makes you holy, sets you apart.",
    kind: "A self-description in the text, not a name; the title is later and devotional.",
    short: "Said over the Sabbath, the sign of the covenant, and repeated through the holiness laws.",
    first: { ref: "exo 31:13", note: "\"it is a sign between me and you ... that ye may know that I am the LORD that doth sanctify you\"." },
    strongs: [{ n: "H6942", count: 172 }],
    count: "The phrase in Ex 31:13 and several times in Leviticus (20:8; 21:8; 22:32). Qadash, \"to be holy, sanctify\", 172 times.",
    tally: { n: 4, of: "verses" },
    keyVerse: "exo 31:13",
    verses: [
      { ref: "lev 20:8", note: "\"I am the LORD which sanctify you\"." },
      { ref: "lev 22:32", note: "\"I will be hallowed among the children of Israel: I am the LORD which hallow you\"." },
    ],
    jewish: [{ who: "Kiddush", t: "The Sabbath Kiddush ends \"Blessed are you, LORD, who sanctifies the Sabbath\" (mekaddesh ha-Shabbat)." }],
    christian: [{ who: "Many Christians", t: "Connect it with the Spirit's work of sanctification and with 1 Thess 5:23." }],
    see: [{ page: "covenants", hash: "cov-sinai", label: "The Sinai covenant and its sign, the Sabbath, in Covenants" }],
  },
  {
    id: "roi-shepherd",
    group: "compound",
    name: "YHWH Ro'i, the LORD my shepherd",
    script: "יְהוָה רֹעִי",
    lang: "he",
    translit: "YHWH rōʻî",
    means: "\"The LORD is my shepherd\": ra'ah is to tend, feed, pasture.",
    kind: "The opening words of a psalm, not a name; the title is later and devotional.",
    short: "The first words of Psalm 23.",
    first: { ref: "psa 23:1", note: "\"The LORD is my shepherd; I shall not want\"." },
    strongs: [{ n: "H7462", count: 164 }],
    count: "The phrase once (Ps 23:1). Jacob earlier speaks of \"the God which fed me\" (the same verb, Gen 48:15).",
    tally: { n: 1, of: "verse" },
    keyVerse: "psa 23:1",
    verses: [
      { ref: "gen 48:15", note: "\"the God which fed me all my life long\"." },
      { ref: "ezk 34:11-12", note: "\"I, even I, will both search my sheep\"." },
      { ref: "jhn 10:11", note: "\"I am the good shepherd\"." },
    ],
    jewish: [{ who: "In practice", t: "Psalm 23 is sung at the third Sabbath meal in many communities and said at funerals." }],
    christian: [{ who: "John 10", t: "Christians read Jesus's \"I am the good shepherd\" against Psalm 23 and Ezekiel 34.", refs: ["jhn 10:11"] }],
  },

  /* ---- Aramaic (Abba and the Ancient of days are in this group too) ---- */
  {
    id: "elah-shemaya",
    group: "aramaic",
    name: "Elah Shemaya, the God of heaven",
    script: "אֱלָהּ שְׁמַיָּא",
    lang: "arc",
    translit: "ʼĕlâhh shᵉmayyâʼ",
    means: "\"The God of heaven\": the title used in the Aramaic chapters of Ezra and Daniel, and in Hebrew books of the same time.",
    short: "The title of the exile and the return: how Jews under Babylon and Persia spoke of God to their rulers.",
    first: { ref: "ezr 5:11", note: "The elders tell the Persian governor: \"We are the servants of the God of heaven and earth\"." },
    strongs: [
      { n: "H426", count: 95 },
      { n: "H8065", count: 38 },
    ],
    count: "\"God of heaven\" 24 times in the KJV: most in Ezra (9), Nehemiah (4) and Daniel (4), and in Abraham's words in Gen 24:3 and 24:7.",
    tally: { n: 24, of: "in the KJV" },
    keyVerse: "dan 2:44",
    verses: [
      { ref: "dan 2:18", note: "Daniel and his friends \"desire mercies of the God of heaven\"." },
      { ref: "dan 2:44", note: "\"the God of heaven set up a kingdom, which shall never be destroyed\"." },
      { ref: "ezr 1:2", note: "Cyrus's decree, in Hebrew: \"The LORD God of heaven hath given me all the kingdoms of the earth\"." },
      { ref: "neh 1:4", note: "Nehemiah \"prayed before the God of heaven\"." },
      { ref: "jon 1:9", note: "Jonah to the sailors: \"the LORD, the God of heaven, which hath made the sea and the dry land\"." },
      { ref: "gen 24:7", note: "\"The LORD God of heaven\", in Abraham's mouth." },
    ],
    notes: [{ t: "Ezra 4:8-6:18 and 7:12-26 and Daniel 2:4-7:28 are in Aramaic, the language of the Persian empire's letters. Scholars note that \"God of heaven\" was a title Persian officials could understand." }],
    jewish: [{ who: "Rashi on Gen 24:7", t: "Notes that verse 3 says \"the God of heaven, and the God of the earth\" but verse 7 only \"God of heaven\": when God took Abraham from his father's house, people on earth did not know him yet; through Abraham his name became known there." }],
    christian: [{ who: "Many Christians", t: "Read the kingdom \"which shall never be destroyed\" (Dan 2:44) as the kingdom Jesus announced." }],
  },
  {
    id: "illaya",
    group: "aramaic",
    name: "Elaha Illaya, the Most High God",
    script: "אֱלָהָא עִלָּאָה",
    lang: "arc",
    translit: "ʼĕlâhâʼ ʻillâʼâh",
    means: "\"God the Most High\": illay is the Aramaic of Hebrew elyon.",
    short: "Nebuchadnezzar's name for Daniel's God, after the fiery furnace and after his own madness: the one who rules the kingdoms of men.",
    first: { ref: "dan 3:26", note: "\"ye servants of the most high God, come forth\"." },
    strongs: [{ n: "H5943", count: 10 }],
    count: "Illay 10 times, all in Daniel 3-7; the plural elyonin (\"the most High\") 4 more times in Daniel 7.",
    tally: { n: 10, of: "in the Aramaic" },
    keyVerse: "dan 4:34",
    verses: [
      { ref: "dan 4:2", note: "\"the signs and wonders that the high God hath wrought toward me\"." },
      { ref: "dan 4:17", note: "\"the most High ruleth in the kingdom of men\"." },
      { ref: "dan 4:34", note: "\"I blessed the most High, and I praised and honoured him that liveth for ever\"." },
      { ref: "dan 5:18", note: "\"the most high God gave Nebuchadnezzar thy father a kingdom\"." },
    ],
    jewish: [{ who: "Jewish tradition", t: "Places Daniel among the Writings, not the Prophets; its Aramaic chapters tell how foreign kings came to confess Israel's God as Most High." }],
    christian: [{ who: "Luke", t: "Gabriel calls Jesus \"the Son of the Highest\", the Greek equivalent (see Hypsistos).", refs: ["luk 1:32"] }],
    islamic: [{ who: "Qur'an", t: "\"Praise the name of thy Lord the Most High\" (al-A'la).", refs: ["q 87:1"] }],
  },
  {
    id: "mare-shemaya",
    group: "aramaic",
    name: "Mare Shemaya, the Lord of heaven",
    script: "מָרֵא שְׁמַיָּא",
    lang: "arc",
    translit: "mârêʼ shᵉmayyâʼ",
    means: "\"Lord of heaven\": mare is the Aramaic for \"lord, master\", the same word as in maranatha. Daniel also has melekh shemaya, \"King of heaven\".",
    short: "Daniel to Belshazzar, who drank from the Temple's vessels: \"But hast lifted up thyself against the Lord of heaven\".",
    first: { ref: "dan 5:23", note: "\"But hast lifted up thyself against the Lord of heaven\". A chapter earlier Nebuchadnezzar praises \"the King of heaven\" (Dan 4:37), the only time that title comes." },
    strongs: [
      { n: "H4756", count: 4 },
      { n: "H4430", count: 180 },
    ],
    count: "\"King of heaven\" once (Dan 4:37) and \"Lord of heaven\" once in the Old Testament (Dan 5:23). Mare comes 4 times, all in Daniel.",
    tally: { n: 2, of: "verses" },
    keyVerse: "dan 5:23",
    verses: [
      { ref: "dan 2:47", note: "\"your God is a God of gods, and a Lord of kings\": mare again." },
      { ref: "dan 4:37", note: "\"praise and extol and honour the King of heaven\": melekh shemaya, once." },
      { ref: "dan 5:23", note: "\"the God in whose hand thy breath is, and whose are all thy ways\"." },
      { ref: "mat 11:25", note: "Jesus: \"I thank thee, O Father, Lord of heaven and earth\"." },
    ],
    jewish: [{ who: "Language", t: "Mar, \"master\", became a title for the sages of Babylonia (Mar Samuel, Mar Ukba)." }],
    christian: [{ who: "Syriac Christianity", t: "Syriac-speaking churches still call saints and bishops Mar, \"lord\", and Jesus Maran, \"our Lord\"." }],
  },
  {
    id: "maranatha",
    group: "aramaic",
    name: "Maranatha, Our Lord, come",
    script: "μαρὰν ἀθά",
    lang: "grc",
    translit: "maran atha (Aramaic marana tha)",
    means: "Aramaic in Greek letters. Read marana tha it is a prayer, \"Our Lord, come!\"; read maran atha it is a confession, \"Our Lord has come\" (or \"is coming\"). Many scholars prefer the prayer, because of Rev 22:20.",
    short: "An Aramaic prayer the Greek-speaking churches kept untranslated: one of the earliest words of Christian worship.",
    first: { ref: "1co 16:22", note: "\"let him be Anathema Maranatha\": the KJV runs the two words together as one curse; most modern Bibles separate them." },
    strongs: [{ n: "G3134", count: 1 }],
    count: "Once (1 Cor 16:22); Strong's counts it as two Greek words. The early Christian manual called the Didache (chapter 10) has it in a prayer after the meal.",
    tally: { n: 1, of: "verse" },
    keyVerse: "1co 16:22",
    verses: [{ ref: "rev 22:20", note: "The same prayer in Greek: \"Even so, come, Lord Jesus\"." }],
    christian: [{ who: "Many scholars", t: "See it as evidence that Aramaic-speaking believers prayed to Jesus as Lord very early, before Paul's letters were written." }],
  },
  {
    id: "eloi",
    group: "aramaic",
    name: "Eloi, my God",
    script: "Ἐλωΐ",
    lang: "grc",
    translit: "Elōi (Aramaic for \"my God\")",
    means: "\"My God\" in Aramaic, as Mark records it; Matthew has \"Eli\", closer to the Hebrew of Psalm 22.",
    short: "Jesus's cry from the cross, the first words of Psalm 22, kept in his own language.",
    first: { ref: "mrk 15:34", note: "\"Eloi, Eloi, lama sabachthani? which is, being interpreted, My God, my God, why hast thou forsaken me?\"" },
    strongs: [{ n: "G1682", count: 2 }],
    count: "Twice, in one verse (Mark 15:34). Matthew 27:46 has \"Eli, Eli\".",
    tally: { n: 2, of: "in the Greek" },
    keyVerse: "mrk 15:34",
    verses: [
      { ref: "psa 22:1", note: "\"My God, my God, why hast thou forsaken me?\"" },
      { ref: "mat 27:46", note: "\"Eli, Eli, lama sabachthani?\"" },
      { ref: "mrk 15:35", note: "Bystanders think he is calling Elijah (\"he calleth Elias\"), from the sound of the words." },
    ],
    jewish: [{ who: "The Talmud", t: "Connects Psalm 22 with Esther, who is said to have prayed its opening words as she went in to the king (Megillah 15b)." }],
    christian: [{ who: "Christian readers", t: "Some hear the whole psalm in its first line, which moves on to praise; others hear the real desolation of the cross. Both readings are old." }],
    islamic: [{ who: "Qur'an", t: "Holds that Jesus was not crucified: \"They slew him not nor crucified, but it appeared so unto them\".", refs: ["q 4:157"] }],
  },

  /* ---- Greek ---- */
  {
    id: "abba",
    group: "aramaic",
    name: "Abba, Father",
    script: "Ἀββᾶ",
    lang: "grc",
    translit: "Abbâ (Aramaic abba)",
    means: "Aramaic for \"father\" (\"the father\", \"my father\"), kept untranslated in the Greek.",
    short: "Jesus's word for God in Gethsemane, which Paul says the Spirit puts in believers' mouths.",
    first: { ref: "mrk 14:36", note: "\"Abba, Father, all things are possible unto thee\"." },
    strongs: [{ n: "G5", count: 3 }],
    count: "3 times, each time followed by \"Father\" (Mark 14:36; Rom 8:15; Gal 4:6).",
    tally: { n: 3, of: "in the Greek" },
    keyVerse: "rom 8:15",
    verses: [
      { ref: "mrk 14:36", note: "Gethsemane." },
      { ref: "rom 8:15", note: "\"the Spirit of adoption, whereby we cry, Abba, Father\"." },
      { ref: "gal 4:6", note: "\"the Spirit of his Son into your hearts, crying, Abba, Father\"." },
    ],
    notes: [{ t: "It is often said that abba means \"Daddy\". Joachim Jeremias stressed its closeness; James Barr (\"Abba isn't Daddy\", 1988) showed it was also what grown children called their fathers. Warm and familiar, but not baby talk." }],
    jewish: [{ who: "Jewish prayer", t: "Also calls God Father: \"Avinu Malkenu\", \"Our Father, our King\", on the High Holy Days; and the Hebrew Bible does too.", refs: ["isa 63:16", "isa 64:8"] }],
    christian: [{ who: "Paul", t: "Abba is the cry of adoption: not the spirit of fear but of sons and daughters.", refs: ["rom 8:15"] }],
    islamic: [{ who: "Islam", t: "Muslims do not call God Father, holding that \"He begetteth not nor was begotten\".", refs: ["q 112:3"] }],
  },
  {
    id: "theos",
    group: "greek",
    name: "Theos, God",
    script: "θεός",
    lang: "grc",
    translit: "theós",
    means: "\"God\", or \"a god\": the ordinary Greek word, used in the Greek Old Testament for Elohim and El.",
    short: "The New Testament's word for God, more than 1,300 times.",
    first: { ref: "mat 1:23", note: "\"Emmanuel, which being interpreted is, God with us\"." },
    strongs: [{ n: "G2316", count: 1343 }],
    count: "1,343 times in the Greek New Testament (Textus Receptus).",
    tally: { n: 1343, of: "in the Greek" },
    keyVerse: "jhn 1:1",
    verses: [
      { ref: "jhn 1:1", note: "\"the Word was with God, and the Word was God\"." },
      { ref: "jhn 20:28", note: "Thomas: \"My Lord and my God\"." },
      { ref: "1jn 4:8", note: "\"God is love\"." },
      { ref: "jhn 4:24", note: "\"God is a Spirit\"." },
    ],
    jewish: [{ who: "Greek-speaking Jews", t: "Used Theos for God long before the New Testament, in the Greek Old Testament and in Philo of Alexandria." }],
    christian: [{ who: "Many Christians", t: "Read John 1:1 and 20:28 as calling Jesus God; others in history read them differently, and translators still discuss John 1:1." }],
  },
  {
    id: "kyrios",
    group: "greek",
    name: "Kyrios, Lord",
    script: "κύριος",
    lang: "grc",
    translit: "kýrios",
    means: "\"Lord, master, sir\". In the Greek Old Testament it stands where the Hebrew has YHWH.",
    short: "The Greek Old Testament's word for the name; the first Christians' word for Jesus.",
    first: { ref: "mat 1:20", note: "\"the angel of the Lord appeared unto him in a dream\"." },
    strongs: [{ n: "G2962", count: 748 }],
    count: "748 times in the Greek New Testament.",
    tally: { n: 748, of: "in the Greek" },
    keyVerse: "rom 10:9",
    verses: [
      { ref: "gen 2:4", note: "In the Greek Old Testament: \"Kyrios ho Theos\", \"the Lord God\", for YHWH Elohim." },
      { ref: "mat 22:44", note: "Psalm 110:1 in Greek has Kyrios twice; the KJV still prints \"The LORD said unto my Lord\"." },
      { ref: "rom 10:13", note: "\"whosoever shall call upon the name of the Lord shall be saved\", quoting Joel 2:32, where the Hebrew has YHWH." },
      { ref: "php 2:9-11", note: "\"every tongue should confess that Jesus Christ is Lord\", echoing Isa 45:23." },
      { ref: "1co 16:22", note: "Maranatha, Aramaic: \"Our Lord, come\"." },
    ],
    notes: [{ t: "The Greek Old Testament manuscripts we have, copied by Christians, write Kyrios. Some older Jewish Greek fragments write the four Hebrew letters in the middle of the Greek instead, so scholars debate when Kyrios became the norm." }],
    jewish: [{ who: "Jewish readers", t: "Kyrios stands for Adonai, the word said aloud for the name; they do not accept applying YHWH texts to Jesus." }],
    christian: [{ who: "Many Christian interpreters", t: "See Paul applying YHWH texts to Jesus (Joel 2:32 in Rom 10:13; Isa 45:23 in Phil 2) as an early sign of worshipping Jesus as Lord, beside \"one God, the Father\" (1 Cor 8:6).", refs: ["jol 2:32", "isa 45:23", "1co 8:6"] }],
    islamic: [{ who: "Islam", t: "Rabb is \"Lord\"; the Qur'an calls Jesus a messenger and a word from God, not Lord.", refs: ["q 4:171"] }],
  },
  {
    id: "pater",
    group: "greek",
    name: "Pater, Father",
    script: "πατήρ",
    lang: "grc",
    translit: "patḗr",
    means: "\"Father\".",
    short: "Rare as a name for God in the Old Testament, constant in Jesus's mouth.",
    first: { ref: "mat 5:16", note: "\"your Father which is in heaven\": the first time of God (the word itself first comes in Matt 2:22, of Herod)." },
    strongs: [
      { n: "G3962", count: 418 },
      { n: "H1", count: 1213 },
    ],
    count: "418 times in the Greek New Testament, 138 of them in John. In the Old Testament God is called Father only rarely.",
    tally: { n: 418, of: "in the Greek" },
    keyVerse: "mat 6:9",
    verses: [
      { ref: "mat 6:9", note: "\"Our Father which art in heaven, Hallowed be thy name\"." },
      { ref: "jhn 17:11", note: "\"Holy Father, keep through thine own name\"." },
      { ref: "jhn 20:17", note: "\"my Father, and your Father; and to my God, and your God\"." },
      { ref: "deu 32:6", note: "\"is not he thy father that hath bought thee?\"" },
      { ref: "mal 2:10", note: "\"Have we not all one father? hath not one God created us?\"" },
    ],
    jewish: [{ who: "Prayer", t: "\"Our Father, our King\" (Avinu Malkenu), and \"our Father in heaven\" in rabbinic sayings." }],
    christian: [{ who: "The creeds", t: "Begin \"I believe in God the Father Almighty\"; baptism is \"in the name of the Father, and of the Son, and of the Holy Ghost\".", refs: ["mat 28:19"] }],
    islamic: [{ who: "Islam", t: "Does not use Father for God (Q 112:3), though it describes God's closeness: \"nearer to him than his jugular vein\".", refs: ["q 112:3", "q 50:16"] }],
  },
  {
    id: "logos",
    group: "greek",
    name: "Logos, the Word",
    script: "λόγος",
    lang: "grc",
    translit: "lógos",
    means: "\"Word, speech, reason, account\".",
    short: "John's name for the one who was with God and was God, and became flesh.",
    first: { ref: "jhn 1:1", note: "\"In the beginning was the Word\" (as a title; the ordinary word logos first appears in Matt 5:32)." },
    strongs: [{ n: "G3056", count: 330 }],
    count: "As a title, John 1:1 (three times), 1:14, 1 John 1:1 and Rev 19:13. The word logos: 330 times.",
    tally: { n: 6, of: "as a title" },
    keyVerse: "jhn 1:14",
    verses: [
      { ref: "jhn 1:1-3", note: "With God, God, and the maker of all things." },
      { ref: "rev 19:13", note: "\"his name is called The Word of God\"." },
      { ref: "psa 33:6", note: "\"By the word of the LORD were the heavens made\"." },
      { ref: "isa 55:11", note: "\"my word ... shall not return unto me void\"." },
    ],
    notes: [{ t: "Scholars find several backgrounds: the creating word of Genesis 1 and the Psalms, Wisdom personified in Proverbs 8, Greek philosophy's logos (Heraclitus, the Stoics), Philo of Alexandria's logos, and the Aramaic Targums' Memra, \"the Word\" of the LORD." }],
    jewish: [{ who: "The Targums", t: "Often say \"the Memra (Word) of the LORD\" where the Hebrew speaks of God acting, a reverent way of speaking." }],
    christian: [{ who: "Christian creeds", t: "The Word is the eternal Son, who became flesh in Jesus.", refs: ["jhn 1:14"] }],
    islamic: [{ who: "Qur'an", t: "Calls Jesus \"a word from him\" and \"His word which He conveyed unto Mary\", understood as created by God's command, not divine.", refs: ["q 3:45", "q 4:171"] }],
  },
  {
    id: "egoeimi",
    group: "greek",
    name: "Ego eimi, \"I am\"",
    script: "ἐγώ εἰμι",
    lang: "grc",
    translit: "egṓ eimí",
    means: "\"I am\". In ordinary Greek it also means \"it is I\" or \"I am he\".",
    short: "Jesus's \"I am\" sayings in John: seven with a picture, and several that stand alone.",
    first: { ref: "jhn 6:35", note: "\"I am the bread of life\", the first of the seven pictures." },
    count: "Seven \"I am\" sayings with a picture in John, and absolute ones in 8:24, 8:28, 8:58, 13:19 and 18:5-6. The KJV adds \"he\" in most of them (\"I am he\"); in 8:58 it does not.",
    tally: { n: 12, of: "sayings in John" },
    keyVerse: "jhn 8:58",
    verses: [
      { ref: "jhn 6:35", note: "the bread of life" },
      { ref: "jhn 8:12", note: "the light of the world" },
      { ref: "jhn 10:9", note: "the door" },
      { ref: "jhn 10:11", note: "the good shepherd" },
      { ref: "jhn 11:25", note: "the resurrection, and the life" },
      { ref: "jhn 14:6", note: "the way, the truth, and the life" },
      { ref: "jhn 15:1", note: "the true vine" },
      { ref: "jhn 18:5-6", note: "\"I am he\": they went backward, and fell to the ground." },
      { ref: "jhn 9:9", note: "The man born blind uses the same words of himself: \"I am he\"." },
    ],
    notes: [{ t: "The Greek Old Testament has ego eimi in Ex 3:14 (\"I am the one who is\") and in Isaiah's \"I am he\" (Isa 43:10).", refs: ["exo 3:14", "isa 43:10"] }],
    jewish: [{ who: "Jewish readers", t: "Do not read John's \"I am\" as the divine name; many read it as a claim to be the Messiah or a prophet, or as later Christian theology." }],
    christian: [
      { who: "Many Christian interpreters", t: "Hear the divine name of Exodus 3 and Isaiah in \"Before Abraham was, I am\", which is why the crowd took up stones (8:59).", refs: ["jhn 8:59"] },
      { who: "Other scholars", t: "Read it as a claim to existence before Abraham, or to be God's agent, rather than a direct use of the name; the phrase is also ordinary Greek, as 9:9 shows." },
    ],
    islamic: [{ who: "Islam", t: "Accepts Jesus as Messiah and messenger but not divine; at the bush in the Qur'an, God alone says \"I, even I, am Allah\".", refs: ["q 20:14"] }],
    see: [{ page: "visions", label: "I AM at the burning bush (Ex 3) in Visions, dreams and prophecy" }],
  },
  {
    id: "alpha",
    group: "greek",
    name: "Alpha and Omega",
    script: "τὸ Α καὶ τὸ Ω",
    lang: "grc",
    translit: "A kai Ō",
    means: "The first and last letters of the Greek alphabet: the beginning and the end.",
    short: "Revelation's name for God, and for the one who is \"coming quickly\".",
    first: { ref: "rev 1:8", note: "\"I am Alpha and Omega, the beginning and the ending, saith the Lord\"." },
    strongs: [
      { n: "G1", count: 4 },
      { n: "G5598", count: 4 },
    ],
    count: "4 times in the KJV (Rev 1:8; 1:11; 21:6; 22:13). Rev 1:11 is in the Greek text the KJV used but not in most older manuscripts, so many modern Bibles have it 3 times.",
    tally: { n: 4, of: "in the KJV" },
    keyVerse: "rev 22:13",
    verses: [
      { ref: "isa 44:6", note: "\"I am the first, and I am the last; and beside me there is no God\"." },
      { ref: "isa 48:12", note: "\"I am he; I am the first, I also am the last\"." },
      { ref: "rev 21:6", note: "\"It is done. I am Alpha and Omega\"." },
      { ref: "rev 22:12-13", note: "\"I come quickly ... I am Alpha and Omega\"." },
    ],
    jewish: [{ who: "The Talmud", t: "\"The seal of the Holy One is truth (emet)\" (Shabbat 55a). Rashi explains that emet is spelled with the first, middle and last letters of the Hebrew alphabet." }],
    christian: [{ who: "Many Christians", t: "Read 22:13 as Jesus speaking, and so see him sharing God's title from Isaiah 44:6; the letters A and Ω are carved on Easter candles and old church walls." }],
    islamic: [{ who: "Qur'an", t: "\"He is the First and the Last\" (al-Awwal wal-Akhir).", refs: ["q 57:3"] }],
  },
  {
    id: "pantokrator",
    group: "greek",
    name: "Pantokrator, the Almighty",
    script: "παντοκράτωρ",
    lang: "grc",
    translit: "pantokrátōr",
    means: "\"Ruler of all, all-powerful\".",
    short: "Revelation's title for God, from the Greek Old Testament's word for \"of hosts\" and \"Shaddai\".",
    first: { ref: "2co 6:18", note: "\"saith the Lord Almighty\", quoting the Old Testament." },
    strongs: [{ n: "G3841", count: 10 }],
    count: "10 times in the Greek New Testament: 2 Cor 6:18 and 9 times in Revelation (the KJV says \"omnipotent\" once, in 19:6).",
    tally: { n: 10, of: "in the Greek" },
    keyVerse: "rev 4:8",
    verses: [
      { ref: "rev 1:8", note: "\"which is, and which was, and which is to come, the Almighty\"." },
      { ref: "rev 4:8", note: "\"Holy, holy, holy, Lord God Almighty\", the heavenly echo of Isaiah 6:3." },
      { ref: "rev 19:6", note: "\"the Lord God omnipotent reigneth\"." },
      { ref: "rev 21:22", note: "\"the Lord God Almighty and the Lamb are the temple of it\"." },
    ],
    jewish: [{ who: "Greek-speaking Jews", t: "The Greek Old Testament often turns \"LORD of hosts\" into \"Lord Pantokrator\", and Job's Shaddai into Pantokrator." }],
    christian: [{ who: "Icons", t: "\"Christ Pantokrator\", Christ holding the book and blessing, is one of the oldest icons (the 6th-century icon at St Catherine's Monastery, Sinai) and fills the domes of Orthodox churches." }],
  },
  {
    id: "despotes",
    group: "greek",
    name: "Despotes, Sovereign Lord",
    script: "δεσπότης",
    lang: "grc",
    translit: "despótēs",
    means: "\"Master, absolute ruler\": the master of a household or of slaves; used of God when believers call themselves his servants.",
    short: "Simeon's word for God, and the first church's in prayer: \"Lord, now lettest thou thy servant depart in peace\".",
    first: { ref: "luk 2:29", note: "Simeon: \"Lord, now lettest thou thy servant depart in peace\" (the Nunc dimittis)." },
    strongs: [{ n: "G1203", count: 10 }],
    count: "10 times in the Greek: of God or Christ in Luke 2:29, Acts 4:24, Rev 6:10, 2 Pet 2:1 and Jude 4 (and perhaps 2 Tim 2:21), of human masters in the rest. The KJV renders it \"Lord\" or \"master\".",
    tally: { n: 10, of: "in the Greek" },
    keyVerse: "act 4:24",
    verses: [
      { ref: "act 4:24", note: "\"Lord, thou art God, which hast made heaven, and earth, and the sea\"." },
      { ref: "rev 6:10", note: "\"How long, O Lord, holy and true\"." },
      { ref: "2pe 2:1", note: "\"denying the Lord that bought them\"." },
      { ref: "jud 1:4", note: "\"denying the only Lord God\"." },
    ],
    jewish: [{ who: "Greek-speaking Jews", t: "The Greek Old Testament uses despotes in prayer too, for example Abram's \"Lord GOD\" in Gen 15:2.", refs: ["gen 15:2"] }],
    christian: [{ who: "Liturgy", t: "Simeon's song is sung at evening prayer in many churches as the Nunc dimittis." }],
  },
  {
    id: "hypsistos",
    group: "greek",
    name: "Hypsistos, the Most High",
    script: "ὕψιστος",
    lang: "grc",
    translit: "hýpsistos",
    means: "\"Highest\": the Greek Old Testament's word for Elyon.",
    short: "The Greek of El Elyon: in Luke, Jesus is \"the Son of the Highest\"; in Mark, a man with an unclean spirit cries out the same title.",
    first: { ref: "mrk 5:7", note: "\"Jesus, thou Son of the most high God\". (The word itself comes first in Matt 21:9, \"Hosanna in the highest\", meaning heaven.)" },
    strongs: [{ n: "G5310", count: 13 }],
    count: "13 times in the Greek: 9 name God (Mark 5:7; Luke 1:32, 35, 76; 6:35; 8:28; Acts 7:48; 16:17; Heb 7:1) and 4 are \"in the highest\", meaning heaven. The KJV says \"most High\" or \"Highest\".",
    tally: { n: 9, of: "in the Greek, of God" },
    keyVerse: "luk 1:35",
    verses: [
      { ref: "luk 1:32", note: "\"the Son of the Highest\"." },
      { ref: "luk 1:35", note: "\"the power of the Highest shall overshadow thee\"." },
      { ref: "luk 1:76", note: "Of the child John: \"thou, child, shalt be called the prophet of the Highest\"." },
      { ref: "act 7:48", note: "Stephen: \"the most High dwelleth not in temples made with hands\"." },
      { ref: "heb 7:1", note: "Melchizedek, \"priest of the most high God\", as in Gen 14." },
    ],
    jewish: [{ who: "Greek-speaking Jews", t: "Used Theos Hypsistos, \"God Most High\", widely. Inscriptions to \"the Most High God\" come from Jewish and from pagan worshippers, and scholars debate how they relate." }],
    christian: [{ who: "Luke", t: "Uses the title more than any other New Testament writer, linking Jesus's birth with the God of Melchizedek and of the Psalms." }],
    islamic: [{ who: "Qur'an", t: "\"the Most High\" (al-A'la), and \"the Sublime, the Tremendous\".", refs: ["q 87:1", "q 2:255"] }],
  },
  {
    id: "soter",
    group: "greek",
    name: "Soter, Saviour",
    script: "σωτήρ",
    lang: "grc",
    translit: "sōtḗr",
    means: "\"Saviour, deliverer\": used of God and of Jesus. In the Greek world it was also a title for gods and rulers.",
    short: "Mary's \"God my Saviour\", the angel's \"a Saviour, which is Christ the Lord\", and the later letters' \"God our Saviour\".",
    first: { ref: "luk 1:47", note: "Mary: \"my spirit hath rejoiced in God my Saviour\"." },
    strongs: [{ n: "G4990", count: 24 }],
    count: "24 times in the Greek. The KJV prints \"Saviour\" 24 times in the New Testament (6 in Titus, 5 in 2 Peter) and 13 times in the Old (8 in Isaiah).",
    tally: { n: 24, of: "in the Greek" },
    keyVerse: "luk 2:11",
    verses: [
      { ref: "isa 43:11", note: "\"I, even I, am the LORD; and beside me there is no saviour\"." },
      { ref: "isa 45:15", note: "\"O God of Israel, the Saviour\"." },
      { ref: "luk 2:11", note: "\"a Saviour, which is Christ the Lord\"." },
      { ref: "jhn 4:42", note: "The Samaritans: \"the Christ, the Saviour of the world\"." },
      { ref: "1ti 4:10", note: "\"the living God, who is the Saviour of all men\"." },
      { ref: "tit 2:13", note: "\"the great God and our Saviour Jesus Christ\"." },
    ],
    notes: [{ t: "The name Jesus (Yeshua) means \"the LORD saves\", as Matt 1:21 explains: \"he shall save his people from their sins\".", refs: ["mat 1:21"] }],
    jewish: [{ who: "Hebrew Bible", t: "Moshia, \"saviour\", is a title of God in Isaiah and the Psalms, and is also used of human deliverers in Judges, such as Othniel.", refs: ["isa 43:11"] }],
    christian: [{ who: "Early Christians", t: "Used the fish as a sign, its Greek letters ICHTHYS read as \"Jesus Christ, God's Son, Saviour\"." }],
  },

  /* ---- the Messiah and Jesus ---- */
  {
    id: "messiah",
    group: "messiah",
    name: "Messiah, Christ",
    script: "מָשִׁיחַ · Χριστός",
    lang: "he",
    translit: "mâshîyach · Christós",
    means: "\"Anointed\": one set apart by oil, a king or priest. Christos is the Greek translation.",
    short: "Anointed one: Israel's kings and priests, Cyrus once, and the hoped-for king of David's line.",
    first: { ref: "lev 4:3", note: "\"the priest that is anointed\"." },
    strongs: [
      { n: "H4899", count: 39 },
      { n: "G5547", count: 569 },
      { n: "G3323", count: 2 },
    ],
    count: "Mashiach: 39 times in the Hebrew; the KJV says \"Messiah\" only twice (Dan 9:25-26), elsewhere \"anointed\". Christos: 569 times in the Greek; \"Messias\" twice (John 1:41; 4:25).",
    tally: { n: 608, of: "Hebrew and Greek" },
    keyVerse: "jhn 1:41",
    verses: [
      { ref: "1sa 24:6", note: "David on Saul: \"the LORD'S anointed\"." },
      { ref: "psa 2:2", note: "\"against the LORD, and against his anointed\"." },
      { ref: "isa 45:1", note: "\"to his anointed, to Cyrus\", a Persian king." },
      { ref: "dan 9:25", note: "\"unto the Messiah the Prince\"." },
      { ref: "mat 16:16", note: "Peter: \"Thou art the Christ, the Son of the living God\"." },
    ],
    jewish: [{ who: "Jewish tradition", t: "Awaits a human king of David's line who will gather Israel and bring peace; Maimonides set out the signs in his Laws of Kings (chapters 11-12)." }],
    christian: [{ who: "Christians", t: "Confess Jesus as the Christ; the title soon became almost a second name, \"Jesus Christ\"." }],
    islamic: [{ who: "Qur'an", t: "Calls Jesus al-Masih, \"the Messiah, Jesus, son of Mary\", while teaching that he was a messenger, not divine.", refs: ["q 3:45", "q 4:171"] }],
  },
  {
    id: "sonofman",
    group: "messiah",
    name: "Son of man",
    script: "בַּר אֱנָשׁ · ὁ υἱὸς τοῦ ἀνθρώπου",
    lang: "arc",
    translit: "bar ʼĕnâsh · ho huios tou anthrōpou",
    means: "In Hebrew and Aramaic, \"a human being\". In Daniel 7, a human figure given an everlasting kingdom.",
    short: "Jesus's favourite way of speaking of himself in the Gospels.",
    first: { ref: "psa 8:4", note: "\"What is man ... and the son of man, that thou visitest him?\": a human being." },
    count: "93 times in Ezekiel, as God's way of addressing the prophet; Dan 7:13; about 85 times in the KJV Gospels, almost always Jesus about himself; Acts 7:56; Rev 1:13; 14:14.",
    tally: { n: 85, of: "in the Gospels, about" },
    keyVerse: "dan 7:13",
    verses: [
      { ref: "ezk 2:1", note: "\"Son of man, stand upon thy feet\"." },
      { ref: "dan 7:13-14", note: "\"one like the Son of man came with the clouds of heaven\"." },
      { ref: "mrk 14:61-62", note: "Before the high priest: \"I am: and ye shall see the Son of man sitting on the right hand of power\"." },
      { ref: "act 7:56", note: "Stephen: \"the Son of man standing on the right hand of God\"." },
    ],
    jewish: [{ who: "Jewish commentators", t: "Read Daniel's figure as the people of the saints (7:27) or as the Messiah." }],
    christian: [{ who: "Scholars and readers", t: "Debate whether the title stresses Jesus's humanity, Daniel's heavenly figure, or both; Mark 14:62 joins Daniel 7 with Psalm 110." }],
  },
  {
    id: "immanuel",
    group: "messiah",
    name: "Immanuel, God with us",
    script: "עִמָּנוּ אֵל",
    lang: "he",
    translit: "ʻimmânûw ʼêl",
    means: "\"God (is) with us\".",
    short: "The sign-child's name in Isaiah 7, which Matthew reads of Jesus's birth.",
    first: { ref: "isa 7:14", note: "\"shall call his name Immanuel\"." },
    strongs: [
      { n: "H6005", count: 4 },
      { n: "G1694", count: 1 },
    ],
    count: "Isa 7:14; 8:8 (and \"God is with us\" in 8:10); Matt 1:23. Strong's H6005 is counted per word, so its 4 is the two verses.",
    tally: { n: 3, of: "verses" },
    keyVerse: "mat 1:23",
    verses: [
      { ref: "isa 8:8", note: "\"O Immanuel\"." },
      { ref: "mat 1:23", note: "\"Emmanuel, which being interpreted is, God with us\"." },
    ],
    jewish: [{ who: "Jewish readers", t: "Read Isaiah 7:14 as a sign to King Ahaz in his own day (a child of the time, perhaps Hezekiah or Isaiah's son), and the Hebrew almah as \"young woman\"." }],
    christian: [{ who: "Christians", t: "Follow Matthew, who reads the verse in its Greek form (parthenos, \"virgin\") as fulfilled in Jesus's birth." }],
  },
  {
    id: "lord-jesus",
    group: "messiah",
    name: "Lord (of Jesus)",
    script: "κύριος Ἰησοῦς",
    lang: "grc",
    translit: "kyrios Iēsous",
    means: "\"Jesus is Lord\": the earliest Christian confession.",
    short: "The name \"above every name\": Kyrios, the Greek Bible's word for the LORD, given to Jesus.",
    first: { ref: "rom 10:9", note: "\"confess with thy mouth the Lord Jesus\"." },
    strongs: [{ n: "G2962", count: 748 }],
    count: "See Kyrios in the Greek tab.",
    keyVerse: "php 2:9-11",
    verses: [
      { ref: "jhn 20:28", note: "\"My Lord and my God\"." },
      { ref: "1co 8:6", note: "\"one God, the Father ... and one Lord Jesus Christ\"." },
      { ref: "act 4:12", note: "\"none other name under heaven given among men, whereby we must be saved\"." },
      { ref: "rev 19:16", note: "\"KING OF KINGS, AND LORD OF LORDS\"." },
    ],
    jewish: [{ who: "Jewish readers", t: "Hold that the name and worship belong to God alone (Deut 6:4) and do not accept the confession." }],
    christian: [{ who: "Christians", t: "Confess Jesus as Lord, and many read Phil 2 as giving him the name of Isa 45:23." }],
    islamic: [{ who: "Islam", t: "Honours Jesus as a prophet and the Messiah, and rejects calling him Lord or Son.", refs: ["q 4:171", "q 19:88-92"] }],
  },

  /* ---- the Holy Spirit ---- */
  {
    id: "ruach",
    group: "spirit",
    name: "Ruach, Spirit",
    script: "רוּחַ",
    lang: "he",
    translit: "rûwach",
    means: "\"Wind, breath, spirit\": one word for all three.",
    short: "The Spirit of God over the waters, and the \"holy spirit\" of Psalm 51 and Isaiah 63.",
    first: { ref: "gen 1:2", note: "\"the Spirit of God moved upon the face of the waters\"." },
    strongs: [{ n: "H7307", count: 378 }],
    count: "378 times in the Hebrew. \"Holy spirit\" only twice in the Old Testament (Ps 51:11; Isa 63:10-11).",
    tally: { n: 378, of: "in the Hebrew" },
    keyVerse: "psa 51:11",
    verses: [
      { ref: "isa 63:10", note: "\"they rebelled, and vexed his holy Spirit\"." },
      { ref: "isa 61:1", note: "\"The Spirit of the Lord GOD is upon me\", which Jesus reads in Nazareth (Luke 4:18)." },
    ],
    jewish: [{ who: "Rabbinic tradition", t: "Ruach HaKodesh is God's spirit of inspiration and prophecy, not a separate person." }],
    christian: [{ who: "Christians", t: "Confess the Holy Spirit as the third person of the Trinity, already at work in Genesis 1." }],
    islamic: [{ who: "Qur'an", t: "\"the holy Spirit\" (Ruh al-Qudus) supported Jesus; Muslim commentators usually identify it with the angel Gabriel.", refs: ["q 2:87"] }],
  },
  {
    id: "pneuma",
    group: "spirit",
    name: "Pneuma, the Holy Ghost",
    script: "πνεῦμα",
    lang: "grc",
    translit: "pneûma",
    means: "\"Wind, breath, spirit\", like ruach.",
    short: "The New Testament's Spirit; the KJV mostly says \"Holy Ghost\".",
    first: { ref: "mat 1:18", note: "\"she was found with child of the Holy Ghost\"." },
    strongs: [{ n: "G4151", count: 380 }],
    count: "380 times in the Greek. The KJV says \"Holy Ghost\" 90 times and \"holy Spirit\" 4 times (Luke 11:13; Eph 1:13; 4:30; 1 Thess 4:8).",
    tally: { n: 380, of: "in the Greek" },
    keyVerse: "jhn 3:8",
    verses: [
      { ref: "jhn 3:8", note: "\"The wind bloweth where it listeth ... so is every one that is born of the Spirit\": the same Greek word." },
      { ref: "eph 4:30", note: "\"grieve not the holy Spirit of God\"." },
      { ref: "mat 28:19", note: "\"in the name of the Father, and of the Son, and of the Holy Ghost\": one name, three." },
    ],
    jewish: [{ who: "Jewish readers", t: "Use the same idea of God's spirit, without the Trinity." }],
    christian: [{ who: "The creeds", t: "\"the Lord, the giver of life, who proceeds from the Father\" (the Nicene Creed); East and West still differ over \"and the Son\" (filioque).", refs: ["jhn 15:26"] }],
  },
  {
    id: "paraclete",
    group: "spirit",
    name: "Parakletos, the Comforter",
    script: "παράκλητος",
    lang: "grc",
    translit: "paráklētos",
    means: "\"One called alongside\": helper, advocate, comforter.",
    short: "Jesus's name for the Spirit in his last talk with the disciples; John's letter uses it for Jesus.",
    first: { ref: "jhn 14:16", note: "\"he shall give you another Comforter\"." },
    strongs: [{ n: "G3875", count: 5 }],
    count: "5 times: John 14:16; 14:26; 15:26; 16:7 (\"Comforter\") and 1 John 2:1 (\"advocate\", of Jesus).",
    tally: { n: 5, of: "in the Greek" },
    keyVerse: "jhn 14:26",
    verses: [
      { ref: "jhn 15:26", note: "\"the Spirit of truth, which proceedeth from the Father\"." },
      { ref: "jhn 16:7", note: "\"if I go not away, the Comforter will not come\"." },
      { ref: "1jn 2:1", note: "\"we have an advocate with the Father, Jesus Christ the righteous\"." },
    ],
    christian: [{ who: "Christians", t: "\"Another Comforter\" means one like Jesus himself; the Spirit is the Paraclete in the believer." }],
    jewish: [{ who: "Language", t: "The Greek word passed into rabbinic Hebrew as praklit, an advocate before a judge (Pirkei Avot, chapter 4)." }],
    islamic: [{ who: "Some Muslim writers", t: "Link the Paraclete with Muhammad, reading Q 61:6, where Jesus foretells \"a messenger ... whose name is the Praised One\" (Ahmad); Christian scholars reject this reading.", refs: ["q 61:6"] }],
  },
];

export const GROUPS: { id: Group; title: string; intro: string }[] = [
  { id: "hebrew", title: "The Hebrew names", intro: "The names and titles of the Hebrew Bible, in the order they matter most. Tap one to open it." },
  {
    id: "compound",
    title: "The compound names with YHWH",
    intro: "Eight names often listed as \"the names of Jehovah\". In the text itself: three are names of places or altars, one names a king and a city, one names a city, and three are sentences that later devotion turned into titles. Each card says which.",
  },
  {
    id: "aramaic",
    title: "Aramaic",
    intro: "The language of the Persian empire and of Jesus: Ezra 4-7 and Daniel 2-7 are written in it, and the Gospels and Paul keep a few of its words untranslated.",
  },
  { id: "greek", title: "Greek", intro: "How the New Testament speaks of God, and the Greek Old Testament behind it." },
  { id: "messiah", title: "Titles of the Messiah and of Jesus", intro: "Briefly, with each tradition's reading side by side." },
  { id: "spirit", title: "Names of the Holy Spirit", intro: "Wind, breath, spirit, and the one called alongside." },
];

/* ---------------- approximate years, drawn beside the timeline ---------------- */

/**
 * Approximate dates for the story the Bible tells, hedged: `from`/`to` are years (BCE negative), `alt` a second
 * date where traditional and critical datings differ. `ref` is where the moment sits in the Bible's order, so the
 * timeline can draw a line from the year to the book. null = undated.
 */
export type YearMark = { id: string; label: string; years: string; from: number | null; to?: number; alt?: number; ref: Ref; note: string };

export const YEARS: YearMark[] = [
  { id: "creation", label: "Creation", years: "undated", from: null, ref: "gen 1:1", note: "\"In the beginning\": the text gives no date." },
  { id: "abraham", label: "Abraham", years: "c. 2000-1800 BCE", from: -2000, to: -1800, ref: "gen 12:1", note: "On the traditional reckoning; many historians think the stories of the patriarchs cannot be dated." },
  {
    id: "exodus",
    label: "Exodus",
    years: "c. 1446 or 1260 BCE",
    from: -1446,
    alt: -1260,
    ref: "exo 12:41",
    note: "c. 1446 BCE is the early date, from the 480 years of 1 Kgs 6:1; c. 1260 BCE is the late date many scholars prefer. Some doubt it can be dated at all.",
  },
  { id: "david", label: "David", years: "c. 1000 BCE", from: -1000, ref: "2sa 5:4", note: "Reigned c. 1010-970 BCE on the usual reckoning; the Tel Dan inscription (9th century BCE) names the \"house of David\"." },
  { id: "temple", label: "First Temple", years: "c. 966 BCE", from: -966, ref: "1ki 6:1", note: "Solomon begins the Temple in his fourth year (1 Kgs 6:1), c. 966 BCE on the usual reckoning; it stood until 587/586 BCE." },
  { id: "isaiah", label: "Isaiah", years: "c. 740 BCE", from: -740, ref: "isa 6:1", note: "\"In the year that king Uzziah died\". Many scholars date Isaiah 40-66 to the exile and after." },
  { id: "daniel", label: "Daniel", years: "c. 605-536 / 165 BCE", from: -605, to: -536, alt: -165, ref: "dan 1:1", note: "The stories are set at the Babylonian and Persian courts; many scholars date the book's writing to c. 165 BCE, traditional readers to the 6th century BCE." },
  { id: "exile", label: "Exile", years: "587/586 BCE", from: -586, ref: "2ki 25:8", note: "Babylon destroys Jerusalem and the Temple." },
  { id: "return", label: "Return", years: "538 BCE", from: -538, ref: "ezr 1:1", note: "Cyrus lets the exiles go home; the Second Temple is finished c. 516-515 BCE." },
  { id: "malachi", label: "Malachi", years: "c. 450-400 BCE", from: -450, to: -400, ref: "mal 1:1", note: "The last book of the Old Testament in the Christian order (the Hebrew Bible ends with Chronicles)." },
  { id: "jesus", label: "Jesus", years: "c. 4 BCE-33 CE", from: -4, to: 33, ref: "mat 1:1", note: "Born c. 6-4 BCE; crucified c. 30 or 33 CE." },
  { id: "paul", label: "Paul's letters", years: "c. 50-65 CE", from: 50, to: 65, ref: "rom 1:1", note: "1 Thessalonians (c. 50) is usually thought the earliest; scholars debate who wrote some of the letters." },
  { id: "revelation", label: "Revelation", years: "c. 95 (or 68-70) CE", from: 95, alt: 69, ref: "rev 1:1", note: "c. 95 CE is the traditional date, from Irenaeus; some scholars argue for c. 68-70." },
];

/** Where the other scriptures sit in time, for the "Dates" track. Hedged, attributed ranges. */
export const SCRIPTURE_DATES: { trad: string; title: string; years: string; at: number; works?: string[] }[] = [
  { trad: "zoroastrian", title: "Gathas of Zarathustra", years: "c. 1500-1000 BCE? (much debated; some say c. 600 BCE)", at: -1200, works: ["gathas"] },
  { trad: "hb", title: "Hebrew Bible written", years: "c. 1000-165 BCE (over many centuries; dates debated)", at: -600 },
  { trad: "hindu", title: "The oldest Upanishads", years: "c. 700-500 BCE (Brihadaranyaka, Chandogya); others later", at: -600, works: ["upanishads"] },
  { trad: "taoist", title: "Tao Te Ching", years: "traditionally Laozi, 6th c. BCE; most scholars: c. 4th c. BCE", at: -350, works: ["tao-te-ching"] },
  { trad: "hindu", title: "Bhagavad Gita", years: "c. 2nd century BCE to 2nd century CE (estimates vary)", at: -100, works: ["gita"] },
  { trad: "nt", title: "New Testament written", years: "c. 50-100 CE", at: 75 },
  { trad: "islam", title: "Qur'an", years: "610-632 CE, in Muslim tradition", at: 620 },
  { trad: "sikh", title: "Guru Granth Sahib", years: "compiled 1604; Guru since 1708", at: 1604, works: ["ggs"] },
  { trad: "bahai", title: "Hidden Words; Kitab-i-Aqdas", years: "c. 1858; c. 1873", at: 1860, works: ["hidden-words", "aqdas"] },
];

/* ---------------- how the KJV shows the names ---------------- */

export const KJV_FORMS: { form: string; hebrew: string; t: string; refs: Ref[] }[] = [
  { form: "LORD", hebrew: "YHWH", t: "Capitals mean the Hebrew has the name. 6,565 times in the Old Testament.", refs: ["gen 2:4", "psa 23:1"] },
  { form: "Lord", hebrew: "Adonai (or adon)", t: "Ordinary letters mean the Hebrew has a word for \"lord\".", refs: ["isa 6:1"] },
  { form: "GOD", hebrew: "YHWH after Adonai", t: "When Adonai and YHWH stand together, \"Lord LORD\" would be odd, so the KJV prints \"Lord GOD\" (302 times, 217 in Ezekiel); and \"GOD of hosts\" 16 times.", refs: ["gen 15:2", "ezk 34:11"] },
  { form: "LORD God", hebrew: "YHWH Elohim", t: "The name with the word for God: 228 times, from Gen 2:4.", refs: ["gen 2:4"] },
  { form: "God", hebrew: "Elohim, El, Eloah", t: "The words for God, in ordinary letters.", refs: ["gen 1:1"] },
  { form: "JEHOVAH", hebrew: "YHWH (Yah YHWH in Isaiah)", t: "Only 4 verses print the name itself; three place and altar names keep it too (Jehovah-jireh, -nissi, -shalom), and Ps 68:4 has the short form Jah.", refs: ["exo 6:3", "psa 83:18", "isa 12:2", "isa 26:4", "psa 68:4"] },
  { form: "The LORD said unto my Lord", hebrew: "YHWH ... adoni", t: "Psalm 110:1 shows both. The KJV keeps the capitals when the New Testament quotes it (Matt 22:44; Mark 12:36; Luke 20:42; Acts 2:34), though the Greek has Kyrios both times.", refs: ["psa 110:1", "mat 22:44"] },
  { form: "Capitals for emphasis", hebrew: "printing, not the Hebrew or Greek", t: "Some phrases are printed in capitals for weight: THE LORD THY GOD, THE LORD OUR RIGHTEOUSNESS, I AM THAT I AM, KING OF KINGS, AND LORD OF LORDS. One oddity: Gen 6:5 prints \"GOD saw\" where the Hebrew has YHWH alone.", refs: ["deu 28:58", "jer 23:6", "exo 3:14", "rev 19:16", "gen 6:5"] },
];

/* ---------------- Exodus 34:6-7, the name proclaimed ---------------- */

export const PROCLAIMED: { he: string; translit: string; kjv: string; strongs: string[]; note?: string }[] = [
  { he: "יְהוָה יְהוָה", translit: "YHWH YHWH", kjv: "The LORD, The LORD", strongs: ["H3068"], note: "The name, twice." },
  { he: "אֵל", translit: "El", kjv: "God", strongs: ["H410"] },
  { he: "רַחוּם", translit: "rachum", kjv: "merciful", strongs: ["H7349"], note: "From the root of rechem, \"womb\": a mother's compassion. The Arabic al-Rahim is from the same root." },
  { he: "וְחַנּוּן", translit: "ve-channun", kjv: "and gracious", strongs: ["H2587"], note: "Giving favour that is not earned." },
  { he: "אֶרֶךְ אַפַּיִם", translit: "erekh appayim", kjv: "longsuffering", strongs: ["H750", "H639"], note: "Literally \"long of nostrils\": slow to flare up." },
  { he: "וְרַב־חֶסֶד", translit: "ve-rav chesed", kjv: "and abundant in goodness", strongs: ["H7227", "H2617"], note: "Chesed is covenant loyalty, steadfast love." },
  { he: "וֶאֱמֶת", translit: "ve-emet", kjv: "and truth", strongs: ["H571"], note: "Faithfulness, reliability." },
  { he: "נֹצֵר חֶסֶד לָאֲלָפִים", translit: "notser chesed la-alafim", kjv: "Keeping mercy for thousands", strongs: ["H5341", "H2617", "H505"] },
  { he: "נֹשֵׂא עָוֺן וָפֶשַׁע וְחַטָּאָה", translit: "nose avon va-fesha ve-chatta'ah", kjv: "forgiving iniquity and transgression and sin", strongs: ["H5375", "H5771", "H6588", "H2403"], note: "Nasa is \"to lift, carry\": forgiving as carrying away. Three words for wrong." },
  { he: "וְנַקֵּה לֹא יְנַקֶּה", translit: "ve-naqqeh lo yenaqqeh", kjv: "and that will by no means clear the guilty", strongs: ["H5352"] },
  { he: "פֹּקֵד עֲוֺן אָבוֹת", translit: "poqed avon avot", kjv: "visiting the iniquity of the fathers", strongs: ["H6485", "H5771", "H1"], note: "Against \"thousands\" of mercy, three or four generations." },
];

export const PROCLAIMED_ECHOES: { ref: Ref; note: string }[] = [
  { ref: "exo 33:19", note: "The promise: \"I will proclaim the name of the LORD before thee\"." },
  { ref: "exo 34:5", note: "\"and proclaimed the name of the LORD\"." },
  { ref: "num 14:18", note: "Moses prays it back to God after the spies." },
  { ref: "neh 9:17", note: "\"a God ready to pardon, gracious and merciful\"." },
  { ref: "psa 86:15", note: "\"full of compassion, and gracious, longsuffering\"." },
  { ref: "psa 103:8", note: "\"merciful and gracious, slow to anger\"." },
  { ref: "psa 145:8", note: "\"gracious, and full of compassion\"." },
  { ref: "jol 2:13", note: "\"rend your heart, and not your garments\"." },
  { ref: "jon 4:2", note: "Jonah complains of it: \"I knew that thou art a gracious God\"." },
  { ref: "nam 1:3", note: "The other half: \"will not at all acquit the wicked\"." },
];

export const PROCLAIMED_VIEWS: View[] = [
  {
    who: "Jewish tradition",
    t: "These verses are the Thirteen Attributes of Mercy (Shelosh Esreh Middot), sung when the ark is opened on festivals and at the heart of the Selichot prayers. The Talmud says God, wrapped like a prayer leader, showed Moses this order of prayer (Rosh Hashanah 17b). The liturgy stops at \"ve-naqqeh\", \"and clearing\", leaving out \"will by no means clear\". Authorities count the thirteen differently.",
  },
  { who: "Many Christian commentators", t: "Hear \"full of grace and truth\" in John 1:14 as an echo of \"abundant in goodness and truth\": the glory Moses asked to see, now seen in Jesus.", refs: ["jhn 1:14", "exo 33:18"] },
  { who: "Islamic comparison", t: "Every sura but one opens \"In the name of Allah, the Beneficent, the Merciful\" (al-Rahman, al-Rahim), from the same root as rachum. The Arabic Bible (Van Dyck) renders Ex 34:6 with rahim.", refs: ["q 1:1"] },
];

/* ---------------- Islam: Allah and the beautiful names ---------------- */

export const ISLAM_INTRO: Line[] = [
  { t: "Allah is the Arabic word for God, used by Muslims and also by Arabic-speaking Jews and Christians: the Arabic Bible begins \"In the beginning Allah created\". Many scholars derive it from al-ilah, \"the God\", and relate it to Aramaic Elah and Hebrew Eloah; some Muslim scholars hold that Allah is God's proper name and not derived from another word." },
  { t: "The Qur'an says \"His are the most beautiful names\" (al-asma al-husna) four times.", refs: ["q 7:180", "q 17:110", "q 20:8", "q 59:24"] },
  { t: "The number ninety-nine comes from a hadith in the collections of al-Bukhari and Muslim: \"Allah has ninety-nine names, one hundred less one; whoever counts them will enter Paradise.\" The familiar list of the 99 comes from a longer version of this hadith in al-Tirmidhi, who himself marked it gharib (rare); many scholars hold that the list itself was added by a narrator, and the lists differ. Many Muslims recite them with prayer beads." },
  { t: "The densest list in the Qur'an itself closes sura 59.", refs: ["q 59:22-24"] },
];

export const ISLAM_PARALLELS: { ar: string; translit: string; pickthall: string; q: Ref[]; bible: string; refs: Ref[] }[] = [
  { ar: "الرحمن الرحيم", translit: "al-Rahman, al-Rahim", pickthall: "the Beneficent, the Merciful", q: ["q 1:1", "q 1:3"], bible: "rachum, \"merciful\" (H7349), the same root r-h-m", refs: ["exo 34:6", "psa 103:8"] },
  { ar: "القدوس", translit: "al-Quddus", pickthall: "the Holy One", q: ["q 59:23"], bible: "the Holy One of Israel; \"Holy, holy, holy\"", refs: ["isa 1:4", "isa 6:3"] },
  { ar: "السلام", translit: "al-Salam", pickthall: "Peace", q: ["q 59:23"], bible: "YHWH Shalom", refs: ["jdg 6:24"] },
  { ar: "الحي القيوم", translit: "al-Hayy al-Qayyum", pickthall: "the Alive, the Eternal", q: ["q 2:255", "q 3:2"], bible: "the living God", refs: ["jos 3:10", "psa 42:2"] },
  { ar: "الخالق", translit: "al-Khaliq", pickthall: "the Creator", q: ["q 59:24"], bible: "\"the Creator of the ends of the earth\"", refs: ["isa 40:28"] },
  { ar: "الأول والآخر", translit: "al-Awwal, al-Akhir", pickthall: "the First and the Last", q: ["q 57:3"], bible: "the first and the last; Alpha and Omega", refs: ["isa 44:6", "rev 22:13"] },
  { ar: "الملك", translit: "al-Malik", pickthall: "the Sovereign Lord", q: ["q 59:23"], bible: "\"the LORD the King of Israel\"", refs: ["isa 44:6"] },
  { ar: "الأحد الصمد", translit: "al-Ahad, al-Samad", pickthall: "the One, the eternally Besought of all", q: ["q 112:1-4"], bible: "\"The LORD our God is one LORD\"", refs: ["deu 6:4"] },
  { ar: "البصير", translit: "al-Basir", pickthall: "the Seer", q: ["q 42:11"], bible: "El Roi, \"Thou God seest me\"", refs: ["gen 16:13"] },
  { ar: "العلي العظيم", translit: "al-'Aliyy, al-'Azim", pickthall: "the Sublime, the Tremendous", q: ["q 2:255"], bible: "El Elyon, God Most High", refs: ["gen 14:18"] },
  { ar: "الغفور الودود", translit: "al-Ghafur, al-Wadud", pickthall: "the Forgiving, the Loving", q: ["q 85:14"], bible: "\"forgiving iniquity\"; \"God is love\"", refs: ["exo 34:7", "1jn 4:8"] },
  { ar: "رب العالمين", translit: "Rabb al-'alamin", pickthall: "Lord of the Worlds", q: ["q 1:2"], bible: "Adonai; \"O LORD our Lord\"", refs: ["psa 8:1"] },
];

export const ISLAM_VIEWS: View[] = [
  { who: "Shared ground", t: "All three traditions confess one God, merciful and holy, the Creator, the First and the Last, and many of the names line up closely, as the table shows." },
  { who: "Where they differ", t: "The Qur'an teaches that God \"begetteth not nor was begotten\" and warns against saying \"Three\"; so Muslims do not call God Father, and reject the Trinity. Christians confess one God, Father, Son and Holy Spirit. Jews confess God's oneness (Deut 6:4) without the Trinity.", refs: ["q 112:3", "q 4:171", "deu 6:4"] },
  { who: "Moses at the bush", t: "The Qur'an tells it too: Moses is called from the tree and told to take off his shoes in the holy valley, and hears \"I, even I, am Allah, the Lord of the Worlds\".", refs: ["q 20:11-12", "q 28:30", "exo 3:5"] },
];

/* ---------------- questions ---------------- */

export const QUESTIONS: string[] = [
  "Moses asks God's name and hears \"I AM THAT I AM\" (Ex 3:14). Is that an answer, a promise, or a refusal to be pinned down? What would each mean?",
  "Jewish readers will not say the name; Christians say \"Jesus\" freely. What do you think it means to \"hallow\" a name (Matt 6:9)?",
  "Hagar, a runaway slave, is the one who names God \"Thou God seest me\" (Gen 16:13). Why might the Bible give that moment to her?",
  "Three of the YHWH compound names are names of places and altars, not titles God gave himself. Does that change how you use them in prayer?",
  "When God proclaims his own name (Ex 34:6-7), mercy comes first and is \"for thousands\". What does the order tell you?",
  "Abba, Father, and \"God is love\" sit beside \"the LORD of hosts\" and \"the Almighty\". Which names do you reach for most, and which do you avoid?",
  "Al-Rahim in the Qur'an and rachum in Exodus share a root that means womb. What does that picture add to \"merciful\"?",
  "Which name of God would you give from your own life, the way Abraham, Moses and Gideon named places after what God did there?",
];

/* ---------------- the timeline strip: an evenly spaced "stops" line ---------------- */

/**
 * Lays out the timeline strip (src/components/divine-names-view.tsx): names in first-appearance order as evenly
 * spaced stops on one line, alternating above and below, grouped under soft labelled bands (the Bible's sections,
 * sura ranges, or traditions). Pure, so a script can check that no text overlaps at any width. Text widths are
 * estimated (about 0.6em a character), with gaps to spare.
 */
export type Stop = { id: string; name: string; sub: string; band: string };
export type Band = { key: string; label: string; era?: string; title?: string };
export type Box = { x: number; y: number; w: number; h: number };
export type StripLayout = {
  width: number;
  height: number;
  lineY: number;
  stops: (Stop & { x: number; above: boolean; nameY: number; subY: number; box: Box })[];
  bands: (Band & { x: number; w: number; labelY: number; eraY: number; labelBox: Box })[];
};

export const STRIP_PX = { name: 15, sub: 12, band: 13, era: 12 };
const est = (t: string, px: number, k = 0.6) => t.length * px * k;
const STRIP_PAD = 16;
const BAND_GAP = 10;

export function layoutStrip(stops: Stop[], bands: Band[], avail: number, withEra: boolean): StripLayout {
  const bandOf = new Map(bands.map((b) => [b.key, b]));
  // Runs of consecutive stops in the same band.
  const groups: { band: Band; items: Stop[] }[] = [];
  for (const s of stops) {
    const last = groups[groups.length - 1];
    if (last && last.band.key === s.band) last.items.push(s);
    else groups.push({ band: bandOf.get(s.band) ?? { key: s.band, label: s.band }, items: [s] });
  }
  const nameW = (s: Stop) => Math.max(est(s.name, STRIP_PX.name), est(s.sub, STRIP_PX.sub, 0.56));
  const labelW = (b: Band) => Math.max(est(b.label, STRIP_PX.band, 0.62), withEra && b.era ? est(b.era, STRIP_PX.era, 0.56) : 0) + 24;
  // Same-side labels are two stops apart, so a stop needs half of its widest label plus a gap.
  const minS = Math.max(128, ...stops.map((s) => (nameW(s) + 28) / 2));
  const groupW = (g: (typeof groups)[number], S: number) => Math.max(g.items.length * S, labelW(g.band), g.items.length === 1 ? nameW(g.items[0]) + 24 : 0);
  const total = (S: number) => groups.reduce((t, g) => t + groupW(g, S), 0) + Math.max(0, groups.length - 1) * BAND_GAP + 2 * STRIP_PAD;
  let S = minS;
  while (total(S) < avail && S < 220) S += 4;
  if (total(S) > avail && S > minS) S -= 4;
  const width = Math.max(avail, total(S));
  let gx = STRIP_PAD + Math.max(0, (avail - total(S)) / 2);

  // Vertical rhythm: band label (and era), names above, the line, names below.
  const top = 6;
  const labelY = top + STRIP_PX.band;
  const eraY = labelY + 15;
  const headH = withEra ? 34 : 20;
  const aboveName = top + headH + 8 + STRIP_PX.name;
  const aboveSub = aboveName + 15;
  const lineY = aboveSub + 14;
  const belowName = lineY + 14 + STRIP_PX.name;
  const belowSub = belowName + 15;
  const height = belowSub + 8;

  const outStops: StripLayout["stops"] = [];
  const outBands: StripLayout["bands"] = [];
  let i = 0;
  for (const g of groups) {
    const w = groupW(g, S);
    const first = gx + (w - g.items.length * S) / 2 + S / 2;
    g.items.forEach((s, k) => {
      const x = first + k * S;
      const above = i % 2 === 0;
      const nameY = above ? aboveName : belowName;
      const subY = above ? aboveSub : belowSub;
      const nw = nameW(s);
      outStops.push({ ...s, x, above, nameY, subY, box: { x: x - nw / 2, y: nameY - STRIP_PX.name, w: nw, h: subY - nameY + STRIP_PX.name + 3 } });
      i++;
    });
    const lw = labelW(g.band) - 24;
    outBands.push({ ...g.band, era: withEra ? g.band.era : undefined, x: gx, w, labelY, eraY, labelBox: { x: gx + 12, y: top, w: lw, h: headH } });
    gx += w + BAND_GAP;
  }
  return { width, height, lineY, stops: outStops, bands: outBands };
}
