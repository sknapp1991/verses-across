/**
 * Feasts and the sacred calendar: deep research for the private lab (my brother, Nov 30, hub 5b66eaa8). Read by
 * src/components/feasts-view.tsx.
 *
 * A reference is a short string: "lev 23", "exo 12:1-20", "1ki 6:1", "1ma 4:52-59". Book ids are the site's own
 * (data/catalog.json); 1 and 2 Maccabees are in the site's KJV (with the Apocrypha). Every reference was checked against
 * the KJV on disk on Nov 30. Views are attributed ("in Jewish tradition", "many Christian interpreters"), never ranked.
 *
 * This year's dates come from src/lib/seasons.ts (the Hebrew calendar's arithmetic and the Gregorian Easter computus);
 * every other feast is a fixed number of days from Passover or Rosh Hashanah (see hebrewDates below).
 */
import { readHref, type BookRef } from "./catalog";
import { easter, passover, roshHashanah } from "./seasons";

export type Ref = string;
/** A line of text with the passages it leans on. */
export type Line = { t: string; refs?: Ref[] };
export type View = { who: string; t: string; refs?: Ref[] };

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", lev: "Lev", num: "Num", deu: "Deut", jos: "Josh", jdg: "Judg", rut: "Ruth", "1sa": "1 Sam", "2sa": "2 Sam",
  "1ki": "1 Kgs", "2ki": "2 Kgs", "1ch": "1 Chr", "2ch": "2 Chr", ezr: "Ezra", neh: "Neh", est: "Esth", psa: "Ps", pro: "Prov", isa: "Isa", jer: "Jer",
  lam: "Lam", ezk: "Ezek", dan: "Dan", hos: "Hos", jol: "Joel", amo: "Amos", mic: "Mic", zec: "Zech", mal: "Mal", mat: "Matt", mrk: "Mark",
  luk: "Luke", jhn: "John", act: "Acts", rom: "Rom", "1co": "1 Cor", "2co": "2 Cor", gal: "Gal", col: "Col", "1th": "1 Thess",
  heb: "Heb", jas: "Jas", rev: "Rev", "1ma": "1 Macc", "2ma": "2 Macc",
};

export type Parsed = { book: string; chapter: number; verse?: number; endChapter?: number; endVerse?: number };

/** "neh 9:38-10:39" → its parts; null if it isn't one. A book id missing from ABBR throws, so a typo fails loudly. */
export function parseRef(ref: Ref): Parsed | null {
  const m = /^([0-9a-z]+) (\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$/.exec(ref);
  if (!m) return null;
  if (!ABBR[m[1]]) throw new Error(`feasts.ts: unknown book id "${m[1]}" in "${ref}"`);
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

/** "Neh 9:38-10:39". */
export function refLabel(ref: Ref): string {
  const [b, rest] = ref.split(" ");
  return `${ABBR[b] ?? b} ${rest ?? ""}`.trim();
}

/** The reader's address for a reference (the chapter, at its first verse). */
export function refHref(ref: Ref): string {
  const p = parseRef(ref);
  if (!p) throw new Error(`feasts.ts: bad reference "${ref}"`);
  const r: BookRef = { work: "bible", book: p.book, chapter: p.chapter };
  return readHref(r, undefined, p.verse ? String(p.verse) : undefined);
}

/* ---------------- the calendar ---------------- */

export type Month = {
  /** 1 = Nisan (the religious year, Ex 12:2). */
  n: number;
  name: string;
  /** Hebrew spelling. */
  script: string;
  /** The older or biblical name and where the Bible names the month. */
  biblical?: Line;
  greg: string;
  farm: string;
};

export const MONTHS: Month[] = [
  { n: 1, name: "Nisan", script: "נִיסָן", biblical: { t: "Abib (\"green ears\") in the Torah; Nisan after the exile.", refs: ["exo 13:4", "exo 23:15", "deu 16:1", "neh 2:1", "est 3:7"] }, greg: "March to April", farm: "Barley ripens (the barley was \"in the ear\" at the plague of hail). The latter rains end." },
  { n: 2, name: "Iyyar", script: "אִיָּר", biblical: { t: "Zif (Ziv, \"brightness\"): the month Solomon began the temple.", refs: ["1ki 6:1", "1ki 6:37"] }, greg: "April to May", farm: "Barley harvest ends; the wheat begins." },
  { n: 3, name: "Sivan", script: "סִיוָן", biblical: { t: "Sivan, named once in the Hebrew Bible.", refs: ["est 8:9"] }, greg: "May to June", farm: "Wheat harvest. The dry summer begins." },
  { n: 4, name: "Tammuz", script: "תַּמּוּז", biblical: { t: "Not named as a month in the Bible (\"the fourth month\"). Tammuz there is a god mourned in Ezekiel's vision.", refs: ["jer 39:2", "ezk 8:14"] }, greg: "June to July", farm: "Early grapes and figs; threshing and winnowing." },
  { n: 5, name: "Av", script: "אָב", biblical: { t: "Not named in the Bible (\"the fifth month\"): the month the temple burned.", refs: ["2ki 25:8-9", "jer 52:12-13"] }, greg: "July to August", farm: "Grapes, figs and summer fruit; the hottest month." },
  { n: 6, name: "Elul", script: "אֱלוּל", biblical: { t: "Elul: the wall of Jerusalem was finished on its 25th day.", refs: ["neh 6:15"] }, greg: "August to September", farm: "Grape harvest and dates; summer fruit dried." },
  { n: 7, name: "Tishri", script: "תִּשְׁרִי", biblical: { t: "Ethanim (\"steady flowing\"): Solomon dedicated the temple at the feast in this month.", refs: ["1ki 8:2"] }, greg: "September to October", farm: "Ingathering: the last grapes and the olives. The early rains are awaited." },
  { n: 8, name: "Marcheshvan", script: "מַרְחֶשְׁוָן", biblical: { t: "Bul: the month Solomon finished the temple.", refs: ["1ki 6:38"] }, greg: "October to November", farm: "The early rains soften the ground; ploughing and sowing begin. Olive pressing." },
  { n: 9, name: "Kislev", script: "כִּסְלֵו", biblical: { t: "Chisleu (Kislev).", refs: ["neh 1:1", "zec 7:1"] }, greg: "November to December", farm: "Sowing of wheat and barley." },
  { n: 10, name: "Tevet", script: "טֵבֵת", biblical: { t: "Tebeth: Esther was taken to the king in this month.", refs: ["est 2:16"] }, greg: "December to January", farm: "Winter rains; the coldest month." },
  { n: 11, name: "Shevat", script: "שְׁבָט", biblical: { t: "Sebat.", refs: ["zec 1:7"] }, greg: "January to February", farm: "Rains; almond trees blossom first." },
  { n: 12, name: "Adar", script: "אֲדָר", biblical: { t: "Adar: the month the lot fell on in Esther, and the month the second temple was finished.", refs: ["est 3:7", "est 9:1", "ezr 6:15"] }, greg: "February to March", farm: "Late rains; flax; the barley is watched. In seven years of every nineteen a second Adar (Adar II) is added." },
];

export const CALENDAR_NOTES: Line[] = [
  {
    t: "A lunar-solar year. Each month begins with the new moon, so months are 29 or 30 days and twelve of them make about 354 days, eleven short of the sun's year. The feasts are tied to harvests, so the months have to stay in their seasons: every few years a thirteenth month is added (a second Adar). The rabbinic calendar fixes this as seven leap years in every nineteen.",
    refs: ["gen 1:14", "psa 104:19"],
  },
  {
    t: "When a month began was first decided by watching: witnesses who saw the new crescent came before the court in Jerusalem, and the news was sent out (Mishnah, Rosh Hashanah 1-2). Whether to add a month was decided by looking at the barley and the season. A fixed, calculated calendar came later; Jewish tradition credits it to Hillel II in the fourth century CE.",
  },
  {
    t: "Numbers, then names. The Torah mostly counts months (\"the first month\", \"the seventh month\"). Four older names appear (Abib, Zif, Ethanim, Bul), close to Canaanite and Phoenician month names. After the exile the Babylonian names (Nisan, Sivan, Elul, Chisleu, Tebeth, Sebat, Adar) are used, and Jews use them to this day.",
    refs: ["exo 13:4", "1ki 6:1", "1ki 8:2", "1ki 6:38", "neh 2:1"],
  },
  {
    t: "Days run from evening to evening, following \"the evening and the morning were the first day\". The feasts begin at sunset.",
    refs: ["gen 1:5", "lev 23:32"],
  },
];

export const TWO_YEARS = {
  religious: { t: "The religious year begins in the spring, with Nisan: \"This month shall be unto you the beginning of months\". The feasts in Leviticus 23 are counted from it, and kings' reigns were often counted from it too.", refs: ["exo 12:2", "lev 23:5", "est 3:7"] } as Line,
  civil: { t: "The civil and farming year turns in the autumn, with Tishri. The ingathering comes \"in the end of the year\", the sabbath years and the Jubilee begin in the seventh month, and Rosh Hashanah (\"head of the year\") on 1 Tishri became the Jewish New Year. The Mishnah names four new years: 1 Nisan for kings and feasts, 1 Elul for tithing animals, 1 Tishri for years, sabbath years and jubilees, and 15 Shevat (or 1 Shevat) for trees.", refs: ["exo 23:16", "exo 34:22", "lev 25:9"] } as Line,
};

export const GEZER = {
  intro:
    "A small limestone tablet found at Gezer in 1908 by R. A. S. Macalister, usually dated to the 10th century BCE, written in an early alphabetic script (whether to call it Hebrew or Phoenician is debated). It is one of the oldest Hebrew-area inscriptions known and is now in the Istanbul Archaeology Museums. It lists the farming year in months, starting in the autumn. Many scholars think it is a school writing exercise or a memory rhyme. Translations of several words vary; this is a common one.",
  lines: [
    { months: "Two months", work: "of ingathering (olives)", now: "Tishri, Marcheshvan", from: 6, to: 8 },
    { months: "Two months", work: "of sowing (grain)", now: "Kislev, Tevet", from: 8, to: 10 },
    { months: "Two months", work: "of late sowing", now: "Shevat, Adar", from: 10, to: 12 },
    { months: "A month", work: "of cutting flax (or hoeing)", now: "Nisan", from: 0, to: 1 },
    { months: "A month", work: "of barley harvest", now: "Iyyar", from: 1, to: 2 },
    { months: "A month", work: "of harvest and measuring (or feasting)", now: "Sivan", from: 2, to: 3 },
    { months: "Two months", work: "of vine tending (pruning)", now: "Tammuz, Av", from: 3, to: 5 },
    { months: "A month", work: "of summer fruit", now: "Elul", from: 5, to: 6 },
  ],
  note: "The month matches in the right column are approximate: a guide only, and scholars line the tablet up with the year in slightly different ways. A name, Abiya, is written in the margin.",
};

/** Rings on the wheel: start and end as month positions (0 = start of Nisan, 12 = end of Adar). Harvest bands don't overlap (one lane); the edges are rough, since harvests ran a few weeks either way. */
export type Band = { label: string; from: number; to: number; kind: "harvest" | "rain" | "dry" };
export const BANDS: Band[] = [
  { label: "Barley", from: 0.2, to: 1.5, kind: "harvest" },
  { label: "Wheat", from: 1.5, to: 3, kind: "harvest" },
  { label: "Grapes, summer fruit", from: 3.2, to: 6, kind: "harvest" },
  { label: "Olives", from: 6, to: 7.8, kind: "harvest" },
  { label: "Ploughing, sowing", from: 7.8, to: 10, kind: "harvest" },
  { label: "Dry summer", from: 1.5, to: 6.6, kind: "dry" },
  { label: "Early rain", from: 6.6, to: 8.3, kind: "rain" },
  { label: "Winter rains", from: 8.3, to: 11, kind: "rain" },
  { label: "Latter rain", from: 11, to: 12.5, kind: "rain" },
];
export const RAIN_REFS: Ref[] = ["deu 11:14", "jol 2:23", "jer 5:24"];

/* ---------------- the feasts ---------------- */

export type Feast = {
  id: string;
  name: string;
  /** Hebrew name and its letters. */
  hebrew: string;
  script: string;
  short: string;
  /** Where it falls on the calendar wheel (1 = Nisan) and how many days it lasts; none for the Sabbath. */
  month?: number;
  day?: number;
  days?: number;
  date: Line;
  done: Line[];
  harvest: Line;
  verses: { ref: Ref; note: string }[];
  /** One verse quoted on the card, exactly as the KJV has it. */
  keyVerse: Ref;
  secondTemple: Line[];
  today: Line[];
  nt: Line[];
  christian: View[];
  /** One of the three pilgrimage feasts. */
  pilgrim?: boolean;
  /** Later than the Torah (Purim, Hanukkah, Tisha B'Av). */
  later?: boolean;
};

export const FEASTS: Feast[] = [
  {
    id: "sabbath",
    name: "The Sabbath",
    hebrew: "Shabbat",
    script: "שַׁבָּת",
    short: "The seventh day, every week: the first of the appointed times in Leviticus 23, and the sign of the covenant at Sinai.",
    date: { t: "Every seventh day, from sunset on Friday to nightfall on Saturday.", refs: ["lev 23:3", "exo 20:8-11"] },
    done: [
      { t: "No work, for the household, servants, animals and the stranger.", refs: ["exo 20:10", "deu 5:14"] },
      { t: "Two reasons are given: God rested on the seventh day of creation, and Israel was a slave in Egypt and was set free.", refs: ["exo 20:11", "deu 5:15"] },
      { t: "\"An holy convocation\": a day of gathering. Double offerings in the sanctuary, and the showbread renewed.", refs: ["lev 23:3", "num 28:9-10", "lev 24:8"] },
      { t: "A sign between God and Israel \"throughout their generations, for a perpetual covenant\".", refs: ["exo 31:13-17", "ezk 20:12"] },
    ],
    harvest: { t: "Even at the busiest times: \"in earing time and in harvest thou shalt rest\".", refs: ["exo 34:21"] },
    verses: [
      { ref: "gen 2:2-3", note: "God rested on the seventh day and blessed it." },
      { ref: "exo 16:23-30", note: "The manna: a double portion on the sixth day, none on the seventh." },
      { ref: "exo 31:13-17", note: "The Sabbath as the covenant's sign." },
      { ref: "isa 58:13-14", note: "\"Call the sabbath a delight\"." },
      { ref: "neh 13:15-22", note: "Nehemiah shuts the gates on traders." },
    ],
    keyVerse: "exo 20:8",
    secondTemple: [
      { t: "Rules sharpened. The book of Jubilees and the Damascus Document (found at Qumran) are stricter than the later rabbis. The Mishnah lists 39 main kinds of forbidden work (Shabbat 7:2)." },
      { t: "In the Maccabean revolt, after loyal Jews died rather than fight on the Sabbath, Mattathias's followers decided to defend themselves if attacked on that day.", refs: ["1ma 2:32-41"] },
      { t: "The weekly reading of the law and the prophets in the synagogue.", refs: ["act 15:21", "luk 4:16"] },
    ],
    today: [
      { t: "Candles lit before sunset on Friday, Kiddush over wine, two loaves of challah, a family meal; synagogue prayers and the weekly Torah portion; Havdalah with wine, spices and a braided candle at nightfall. Observance ranges from strict (no driving, cooking or electricity) to a family meal only." },
    ],
    nt: [
      { t: "Jesus teaches in synagogues on the Sabbath \"as his custom was\".", refs: ["luk 4:16"] },
      { t: "Disputes over healing and plucking grain: \"The sabbath was made for man, and not man for the sabbath\".", refs: ["mrk 2:23-28", "jhn 5:9-18", "jhn 9:14-16"] },
      { t: "The women rest on the Sabbath after the burial; the tomb is found empty on \"the first day of the week\".", refs: ["luk 23:56", "luk 24:1"] },
      { t: "Paul: let no one judge you \"in respect of an holyday, or of the new moon, or of the sabbath days: which are a shadow of things to come\". Hebrews: \"There remaineth therefore a rest to the people of God\".", refs: ["col 2:16-17", "heb 4:9"] },
    ],
    christian: [
      { who: "Most churches", t: "Gather on Sunday, the Lord's Day, the day of the resurrection. The Catholic Catechism (2175) says Sunday fulfils the spiritual truth of the Sabbath.", refs: ["act 20:7", "1co 16:2"] },
      { who: "Seventh-day Adventists and Seventh Day Baptists", t: "Keep Saturday as the Sabbath, reading the fourth commandment as still binding." },
      { who: "Many Protestants", t: "Read Hebrews 4 as rest found in Christ, with Sunday a free choice rather than a law; others (often Reformed) keep Sunday as the \"Christian Sabbath\".", refs: ["heb 4:9-10"] },
    ],
  },
  {
    id: "passover",
    name: "Passover and Unleavened Bread",
    hebrew: "Pesach, Chag HaMatzot",
    script: "פֶּסַח",
    short: "The night of the exodus: a lamb, its blood on the doorposts, and seven days of bread without leaven.",
    month: 1,
    day: 14,
    days: 8,
    date: { t: "The lamb on the 14th of the first month at evening; the feast of unleavened bread from the 15th to the 21st. A second Passover on the 14th of the second month for anyone unclean or far away.", refs: ["lev 23:5-8", "num 9:10-11"] },
    done: [
      { t: "A lamb chosen on the 10th day, killed on the 14th \"in the evening\", its blood put on the doorposts and lintel.", refs: ["exo 12:3-7"] },
      { t: "Eaten roasted that night with unleavened bread and bitter herbs, dressed to travel, \"in haste\". Not a bone broken.", refs: ["exo 12:8-11", "exo 12:46"] },
      { t: "All leaven put out of the house for seven days; the first and seventh days are holy convocations with no work.", refs: ["exo 12:15-20"] },
      { t: "Children are told the story: \"This is done because of that which the LORD did unto me when I came forth out of Egypt\".", refs: ["exo 12:26-27", "exo 13:8"] },
      { t: "Later kept at the one place God would choose, not in every town.", refs: ["deu 16:2-7"] },
    ],
    harvest: { t: "Abib, the month of green ears: the barley is ripening. The first sheaf is brought during the feast (see Firstfruits).", refs: ["exo 9:31", "lev 23:10"] },
    verses: [
      { ref: "exo 12:1-28", note: "The first Passover." },
      { ref: "jos 5:10-12", note: "The first Passover in the land; the manna stops." },
      { ref: "2ch 30:1-27", note: "Hezekiah's Passover, held in the second month." },
      { ref: "2ki 23:21-23", note: "Josiah's: \"there was not holden such a passover\" since the judges." },
      { ref: "ezr 6:19-22", note: "The returned exiles keep it at the rebuilt temple." },
    ],
    keyVerse: "exo 12:13",
    secondTemple: [
      { t: "The lambs were killed at the temple in the afternoon in three groups while the Levites sang the Hallel (Psalms 113 to 118), and eaten in Jerusalem that night (Mishnah, Pesachim 5). Josephus gives a count of 256,500 lambs one year (Jewish War 6.9.3); most historians think the number is inflated." },
      { t: "The meal: diners reclined, four cups of wine, unleavened bread, bitter herbs, and the son's questions (Mishnah, Pesachim 10). How much of the later Seder existed before 70 CE is debated." },
      { t: "Pilgrims filled the city; his parents went up every year, and Jesus with them at twelve.", refs: ["luk 2:41-42", "jhn 11:55"] },
    ],
    today: [
      { t: "The house is cleaned of leaven (chametz). The Seder meal follows the Haggadah: matzah, bitter herbs, four cups, the four questions, the story of the exodus, a cup for Elijah, and \"Next year in Jerusalem\". Seven days in Israel, eight in many communities elsewhere." },
    ],
    nt: [
      { t: "The Last Supper at Passover: bread and the cup given new meaning, \"this is my body\", \"this is my blood of the new testament\".", refs: ["mat 26:17-30", "mrk 14:12-26", "luk 22:7-20"] },
      { t: "John times it differently: the priests had not yet eaten the Passover when Jesus was tried, and he dies on \"the preparation of the passover\". Scholars debate whether the Last Supper was itself a Passover meal; several harmonies are proposed.", refs: ["jhn 18:28", "jhn 19:14"] },
      { t: "\"Behold the Lamb of God\", and \"A bone of him shall not be broken\".", refs: ["jhn 1:29", "jhn 19:36"] },
      { t: "Paul: \"Christ our passover is sacrificed for us: therefore let us keep the feast... with the unleavened bread of sincerity and truth\".", refs: ["1co 5:7-8"] },
    ],
    christian: [
      { who: "Most Christian traditions", t: "See Jesus as the Passover lamb and the Lord's Supper as rising out of the Passover meal. Easter is called Pascha (from pesach) in Greek, Latin and many languages.", refs: ["1co 5:7"] },
      { who: "Messianic Jews and some churches", t: "Hold a Seder that tells the exodus and reads the bread and cup in the light of the Last Supper." },
      { who: "Jewish tradition", t: "Passover is the feast of Israel's freedom from Egypt, retold so that each generation sees itself as if it came out of Egypt (Mishnah, Pesachim 10:5); it is not read as about Jesus." },
    ],
    pilgrim: true,
  },
  {
    id: "firstfruits",
    name: "Firstfruits and the omer",
    hebrew: "Reshit, the omer",
    script: "עֹמֶר",
    short: "The first sheaf of the barley harvest waved before God, and the start of a fifty-day count.",
    month: 1,
    day: 16,
    days: 1,
    date: { t: "\"On the morrow after the sabbath\" in the week of Unleavened Bread. Which sabbath was argued over (see below).", refs: ["lev 23:11"] },
    done: [
      { t: "A sheaf (an omer) of the first barley brought to the priest and waved, with a lamb, flour mixed with oil, and wine.", refs: ["lev 23:10-13"] },
      { t: "No bread, parched corn or green ears of the new crop may be eaten until that day.", refs: ["lev 23:14", "jos 5:11"] },
      { t: "From that day seven full weeks are counted to the feast of Weeks.", refs: ["lev 23:15-16", "deu 16:9"] },
    ],
    harvest: { t: "The barley, the first grain to ripen. The first of everything belonged to God: first fruits, firstborn, first dough.", refs: ["exo 23:19", "pro 3:9"] },
    verses: [
      { ref: "lev 23:9-14", note: "The sheaf of the firstfruits." },
      { ref: "deu 26:1-11", note: "The basket of firstfruits and the confession \"A Syrian ready to perish was my father\"." },
      { ref: "jos 5:11-12", note: "Israel eats the produce of the land \"on the morrow after the passover\"." },
    ],
    keyVerse: "lev 23:10",
    secondTemple: [
      { t: "\"The morrow after the sabbath\" was disputed. The Pharisees and later rabbis read sabbath as the first day of the feast, so the sheaf came on 16 Nisan. The Sadducees (Boethusians) read it as the weekly Sabbath, so it fell on a Sunday. The Qumran calendar placed it differently again (Mishnah, Menachot 10:3; Talmud, Menachot 65a)." },
      { t: "The Mishnah describes the barley cut at dusk with the crowd answering the reaper, then parched and ground for the offering (Menachot 10:3-4)." },
    ],
    today: [
      { t: "The omer is counted every evening for 49 days, from the second night of Passover to Shavuot, with a blessing. Lag BaOmer, the 33rd day, is a day of bonfires and weddings in many communities." },
    ],
    nt: [
      { t: "\"Now is Christ risen from the dead, and become the firstfruits of them that slept\".", refs: ["1co 15:20-23"] },
      { t: "The resurrection is on \"the first day of the week\": the morrow after the Sabbath.", refs: ["mat 28:1", "jhn 20:1"] },
      { t: "Believers are \"a kind of firstfruits of his creatures\"; they have \"the firstfruits of the Spirit\".", refs: ["jas 1:18", "rom 8:23"] },
    ],
    christian: [
      { who: "Many evangelical and Messianic teachers", t: "See the resurrection on the day the first sheaf was waved (on the Sunday reckoning) as a fulfilment of Firstfruits, following 1 Corinthians 15:20." },
      { who: "Other Christian interpreters", t: "Read Paul's \"firstfruits\" as a general harvest picture rather than a pointer to the calendar day, and note that the date depends on which reckoning was followed in Jesus' year." },
    ],
  },
  {
    id: "weeks",
    name: "Weeks (Shavuot, Pentecost)",
    hebrew: "Shavuot",
    script: "שָׁבֻעוֹת",
    short: "Fifty days after the sheaf: the wheat harvest, two loaves baked with leaven, and joy shared with the poor.",
    month: 3,
    day: 6,
    days: 1,
    date: { t: "The fiftieth day of the count (Pentecost means \"fiftieth\"). In the rabbinic calendar, 6 Sivan.", refs: ["lev 23:15-16", "deu 16:9-10"] },
    done: [
      { t: "Two loaves of new wheat, baked with leaven, waved as firstfruits, with burnt, sin and peace offerings.", refs: ["lev 23:17-20", "num 28:26-31"] },
      { t: "A freewill offering, and rejoicing with the Levite, the stranger, the fatherless and the widow.", refs: ["deu 16:10-12"] },
      { t: "Leave the corners of the field and the gleanings for the poor and the stranger: the law is placed right inside the feast.", refs: ["lev 23:22"] },
    ],
    harvest: { t: "The wheat: \"the feast of weeks, of the firstfruits of wheat harvest\". It closes the grain harvest that began at Passover.", refs: ["exo 34:22", "exo 23:16"] },
    verses: [
      { ref: "lev 23:15-22", note: "Counting fifty days; the two loaves." },
      { ref: "num 28:26", note: "\"The day of the firstfruits\"." },
      { ref: "deu 16:9-12", note: "Rejoice, and remember you were a slave." },
      { ref: "exo 19:1", note: "Israel reaches Sinai \"in the third month\": the root of the link to the giving of the law." },
    ],
    keyVerse: "deu 16:10",
    secondTemple: [
      { t: "The book of Jubilees (6:17-21) makes it the feast of covenant renewal; the Qumran community seems to have renewed its covenant at this season." },
      { t: "Farmers brought baskets of firstfruits to the temple in procession, with music, from Shavuot onwards (Mishnah, Bikkurim 1:3, 3:2-4)." },
      { t: "The rabbis later tied it to the giving of the Torah at Sinai (Talmud, Shabbat 86b); the Bible itself never makes that link in so many words." },
    ],
    today: [
      { t: "Called \"the time of the giving of our Torah\". Many stay up all night studying (Tikkun Leil Shavuot), hear the Ten Commandments read, read the book of Ruth (set at the harvest), and eat dairy foods. Synagogues are decorated with greenery." },
    ],
    nt: [
      { t: "\"When the day of Pentecost was fully come\": the Spirit comes as wind and fire on the disciples gathered in Jerusalem, pilgrims from many nations hear in their own languages, and about three thousand are baptised.", refs: ["act 2:1-11", "act 2:41"] },
      { t: "Paul hurries to be in Jerusalem by Pentecost, and stays in Ephesus until it.", refs: ["act 20:16", "1co 16:8"] },
    ],
    christian: [
      { who: "Most churches", t: "Keep Pentecost on the seventh Sunday after Easter as the coming of the Spirit, often called the birthday of the church." },
      { who: "Many Christian preachers", t: "Contrast the law on stone at Sinai with the Spirit writing on hearts, and the three thousand who fell after the golden calf with the three thousand added at Pentecost. This is a reading, not something Acts says.", refs: ["exo 32:28", "jer 31:33", "2co 3:3"] },
    ],
    pilgrim: true,
  },
  {
    id: "trumpets",
    name: "Trumpets (Yom Teruah)",
    hebrew: "Yom Teruah, later Rosh Hashanah",
    script: "יוֹם תְּרוּעָה",
    short: "The new moon of the seventh month, announced with blasts: later the Jewish New Year.",
    month: 7,
    day: 1,
    days: 1,
    date: { t: "The 1st day of the seventh month (Tishri).", refs: ["lev 23:24", "num 29:1"] },
    done: [
      { t: "\"A sabbath, a memorial of blowing of trumpets, an holy convocation\". No servile work, an offering by fire.", refs: ["lev 23:24-25"] },
      { t: "\"It is a day of blowing the trumpets unto you\", with its own offerings beside those of the new moon.", refs: ["num 29:1-6"] },
      { t: "Ezra reads the law to the people on this day; they weep, and are told: \"the joy of the LORD is your strength\".", refs: ["neh 8:2-10"] },
    ],
    harvest: { t: "It opens the month of the ingathering and comes just before the early rains.", refs: ["exo 23:16"] },
    verses: [
      { ref: "lev 23:23-25", note: "The memorial of blowing." },
      { ref: "num 29:1-6", note: "The offerings." },
      { ref: "psa 81:3", note: "\"Blow up the trumpet in the new moon\"." },
      { ref: "neh 8:1-12", note: "The law read on the first day of the seventh month." },
    ],
    keyVerse: "lev 23:24",
    secondTemple: [
      { t: "The shofar was sounded in the temple alongside silver trumpets (Mishnah, Rosh Hashanah 3:3-4)." },
      { t: "By the Mishnah it is \"the new year for years\" and a day of judgment when all the world passes before God (Rosh Hashanah 1:1-2)." },
    ],
    today: [
      { t: "Rosh Hashanah, kept for two days: the shofar's three calls (tekiah, shevarim, teruah), apples dipped in honey for a sweet year, round challah, Tashlich (casting crumbs into water, after Micah 7:19). It opens the ten Days of Awe that end on Yom Kippur.", refs: ["mic 7:19"] },
    ],
    nt: [
      { t: "The feast is not named in the New Testament. Trumpets sound at the end: \"at the last trump\", \"with the trump of God\".", refs: ["1co 15:52", "1th 4:16", "mat 24:31"] },
    ],
    christian: [
      { who: "Many Messianic and dispensational teachers", t: "Link the trumpet of Christ's return to Yom Teruah and read the autumn feasts as still to be fulfilled." },
      { who: "Other Christians", t: "See no calendar link; trumpets were blown at many moments in Israel's life (war, the new moons, the jubilee).", refs: ["num 10:9-10"] },
    ],
  },
  {
    id: "atonement",
    name: "The Day of Atonement",
    hebrew: "Yom Kippur",
    script: "יוֹם הַכִּפֻּרִים",
    short: "The one day the high priest entered the holy of holies: two goats, blood on the mercy seat, a whole people fasting.",
    month: 7,
    day: 10,
    days: 1,
    date: { t: "The 10th day of the seventh month, \"from even unto even\".", refs: ["lev 16:29", "lev 23:27-32"] },
    done: [
      { t: "\"Ye shall afflict your souls\": a fast, with no work at all.", refs: ["lev 23:27-32"] },
      { t: "The high priest, in plain linen, enters within the veil with incense and the blood of a bull and a goat, and sprinkles it on and before the mercy seat.", refs: ["lev 16:4", "lev 16:12-16"] },
      { t: "Two goats: lots are cast, one for the LORD as a sin offering, one the scapegoat (\"for Azazel\"), which carries the people's sins into the wilderness.", refs: ["lev 16:7-10", "lev 16:20-22"] },
      { t: "\"Once a year\" for \"all their sins\": the sanctuary, the priests and the people are cleansed.", refs: ["lev 16:30-34"] },
    ],
    harvest: { t: "No harvest is named. It comes between the new year and the joy of the ingathering, so the harvest feast follows a day of cleansing." },
    verses: [
      { ref: "lev 16:1-34", note: "The whole ritual." },
      { ref: "num 29:7-11", note: "The offerings." },
      { ref: "lev 25:9", note: "The Jubilee trumpet sounds on this day." },
      { ref: "act 27:9", note: "\"The fast was now already past\": the autumn, and sailing turning dangerous." },
    ],
    keyVerse: "lev 16:30",
    secondTemple: [
      { t: "The Mishnah tractate Yoma describes the day: the high priest kept awake the night before, speaking God's name aloud in the confessions, and the people falling on their faces when they heard it (Yoma 6:2)." },
      { t: "A scarlet thread is said to have turned white as a sign of forgiveness; the Talmud says this stopped in the last forty years before the temple fell (Yoma 39b). This is later tradition, not history we can check." },
    ],
    today: [
      { t: "A 25-hour fast with no food or water, white clothing, the Kol Nidre service at evening, confession prayers, a memorial prayer for the dead, the book of Jonah, and the closing Neilah prayer ending with one long shofar blast. With no temple, rabbinic tradition teaches that repentance, prayer and charity atone, and that wrongs against people need their forgiveness first (Mishnah, Yoma 8:9)." },
    ],
    nt: [
      { t: "Hebrews reads the day closely: the high priest went in \"once every year, not without blood\"; Christ \"by his own blood... entered in once into the holy place, having obtained eternal redemption\".", refs: ["heb 9:7", "heb 9:11-12", "heb 9:24-28"] },
      { t: "\"Whom God hath set forth to be a propitiation\": the Greek word (hilasterion) is the same used for the mercy seat in Hebrews 9:5 and the Greek Old Testament.", refs: ["rom 3:25", "heb 9:5"] },
      { t: "At Jesus' death the veil of the temple is torn.", refs: ["mat 27:51"] },
    ],
    christian: [
      { who: "Most Christian traditions", t: "Read Christ as both high priest and offering, entering God's presence once for all; many see the scapegoat as a picture of sins carried away.", refs: ["heb 10:10-14", "isa 53:6"] },
      { who: "Messianic Jews", t: "Often fast on Yom Kippur and pray for Israel." },
      { who: "Jewish tradition", t: "Atonement is God's gift on the day to those who return to him; rabbinic sayings point to Hosea 6:6 (\"I desired mercy, and not sacrifice\") after the temple's fall (Avot de-Rabbi Natan 4).", refs: ["hos 6:6"] },
    ],
  },
  {
    id: "tabernacles",
    name: "Tabernacles (Sukkot) and the eighth day",
    hebrew: "Sukkot, Shemini Atzeret",
    script: "סֻכּוֹת",
    short: "Seven days living in booths at the end of the harvest, \"ye shall rejoice\", then a closing eighth day.",
    month: 7,
    day: 15,
    days: 8,
    date: { t: "The 15th to the 21st of the seventh month, then \"the eighth day\", a solemn assembly, on the 22nd.", refs: ["lev 23:34-36", "num 29:35"] },
    done: [
      { t: "Live in booths for seven days, \"that your generations may know that I made the children of Israel to dwell in booths\" in the wilderness.", refs: ["lev 23:42-43"] },
      { t: "Take \"boughs of goodly trees, branches of palm trees, and the boughs of thick trees, and willows of the brook\", and rejoice seven days.", refs: ["lev 23:40"] },
      { t: "The largest offerings of the year: 13 bulls on the first day, one fewer each day, 70 in all over seven days, then one on the eighth.", refs: ["num 29:12-38"] },
      { t: "Every seventh year, in the year of release, the whole law was to be read to all the people at this feast.", refs: ["deu 31:10-13"] },
    ],
    harvest: { t: "The feast of ingathering, \"in the end of the year, when thou hast gathered in thy labours out of the field\": grapes, olives, the threshing floor and the winepress.", refs: ["exo 23:16", "deu 16:13"] },
    verses: [
      { ref: "lev 23:33-43", note: "Booths and branches." },
      { ref: "deu 16:13-15", note: "\"Thou shalt surely rejoice\"." },
      { ref: "1ki 8:2", note: "Solomon dedicates the temple at the feast in Ethanim." },
      { ref: "neh 8:13-18", note: "Booths on the roofs: not kept like this since Joshua's day." },
      { ref: "zec 14:16-19", note: "The nations will go up every year to keep the feast." },
    ],
    keyVerse: "lev 23:42",
    secondTemple: [
      { t: "The water-drawing: each morning of the feast a priest filled a golden flask at the Pool of Siloam and poured the water on the altar (Mishnah, Sukkah 4:9)." },
      { t: "Lights and joy: great golden lamps were lit in the Court of the Women, men of piety danced with torches and the Levites played on the steps; \"he who has not seen the joy of the place of water-drawing has never seen joy in his life\" (Sukkah 5:1-4)." },
      { t: "Willows were set around the altar and the priests circled it once a day, seven times on the seventh day, singing \"Save now, I beseech thee\" (Psalm 118:25; Sukkah 4:5).", refs: ["psa 118:25"] },
      { t: "These descriptions come from the Mishnah, written down around 200 CE, more than a century after the temple fell. Historians take them as a memory of real practice but cannot confirm every detail or date." },
    ],
    today: [
      { t: "Families build a sukkah with a roof of branches and eat (some sleep) in it; the four species (lulav of palm, myrtle, willow, and the citron or etrog) are waved each day. Hoshana Rabbah on the seventh day; Shemini Atzeret on the eighth, with the prayer for rain, and Simchat Torah (the same day in Israel, the next day elsewhere), when the yearly Torah reading ends and begins again with dancing." },
    ],
    nt: [
      { t: "\"In the last day, that great day of the feast, Jesus stood and cried, saying, If any man thirst, let him come unto me, and drink\": rivers of living water, which John explains as the Spirit.", refs: ["jhn 7:2", "jhn 7:37-39"] },
      { t: "\"I am the light of the world\", spoken in the temple treasury, and the blind man sent to wash in Siloam.", refs: ["jhn 8:12", "jhn 8:20", "jhn 9:5-7"] },
      { t: "At the transfiguration Peter offers to make three tabernacles.", refs: ["mat 17:4"] },
      { t: "\"The Word was made flesh, and dwelt among us\": the Greek verb means to pitch a tent. \"The tabernacle of God is with men\".", refs: ["jhn 1:14", "rev 21:3"] },
    ],
    christian: [
      { who: "Many commentators", t: "Read John 7-8 against the water-drawing and the great lamps, so Jesus offers himself as the water and the light the feast celebrated. This is a reading of the setting; John does not describe the rites." },
      { who: "Some Christians", t: "See the feast's fulfilment still ahead, when God dwells with his people and the nations come (Zechariah 14, Revelation 21). Some Messianic and other Christians build a sukkah each year.", refs: ["zec 14:16", "rev 7:9"] },
      { who: "Jewish tradition", t: "The \"season of our joy\". The Talmud links the seventy bulls to the seventy nations of the world (Sukkah 55b)." },
    ],
    pilgrim: true,
  },
  /* ---- later feasts ---- */
  {
    id: "purim",
    name: "Purim",
    hebrew: "Purim",
    script: "פּוּרִים",
    short: "The rescue in the book of Esther: feasting, gifts of food, and gifts to the poor.",
    month: 12,
    day: 14,
    days: 1,
    later: true,
    date: { t: "14 Adar (in leap years, Adar II); 15 Adar in walled cities, as in Shushan.", refs: ["est 9:17-21"] },
    done: [
      { t: "Named after the lot (pur) Haman cast to choose the day.", refs: ["est 3:7", "est 9:24-26"] },
      { t: "\"Days of feasting and joy, and of sending portions one to another, and gifts to the poor\".", refs: ["est 9:22"] },
      { t: "Fixed by Mordecai's letters and Esther's decree, to be kept every year.", refs: ["est 9:20-32"] },
    ],
    harvest: { t: "Not a harvest feast. It falls a month before Passover." },
    verses: [
      { ref: "est 9:20-32", note: "Purim established." },
      { ref: "est 4:14-16", note: "\"Who knoweth whether thou art come to the kingdom for such a time as this?\", and the fast." },
      { ref: "2ma 15:36", note: "\"The day before Mardocheus' day\": an early mention outside Esther." },
    ],
    keyVerse: "est 9:22",
    secondTemple: [
      { t: "2 Maccabees dates a victory feast to 13 Adar, \"the day before Mardocheus' day\". Josephus retells the story (Antiquities 11.6). No copy of Esther has been found among the Dead Sea Scrolls.", refs: ["2ma 15:36"] },
    ],
    today: [
      { t: "The scroll of Esther is read aloud evening and morning, with noise at Haman's name; gifts of food to friends, gifts to the poor, a festive meal, costumes and plays. The Fast of Esther is kept the day before." },
    ],
    nt: [{ t: "Not mentioned. Some have guessed the unnamed feast of John 5:1 was Purim; most commentators doubt it.", refs: ["jhn 5:1"] }],
    christian: [
      { who: "Christian readers", t: "Rarely keep Purim but often read Esther as hidden providence: the Hebrew text never names God, yet the rescue comes." },
    ],
  },
  {
    id: "hanukkah",
    name: "Hanukkah (the Dedication)",
    hebrew: "Chanukah",
    script: "חֲנֻכָּה",
    short: "Eight days for the rededication of the altar after the Maccabees took back the temple, 164 BCE.",
    month: 9,
    day: 25,
    days: 8,
    later: true,
    date: { t: "25 Kislev, for eight days.", refs: ["1ma 4:52", "1ma 4:59"] },
    done: [
      { t: "After Antiochus IV set \"the abomination of desolation\" on the altar, Judas Maccabeus cleansed the temple, built a new altar and lit the lamps on the candlestick.", refs: ["1ma 1:54", "1ma 4:36-51"] },
      { t: "The dedication was kept eight days with gladness, and Judas and the assembly ordained it be kept every year.", refs: ["1ma 4:56-59"] },
      { t: "2 Maccabees says it was kept \"after the manner of the feast of the tabernacles\", with branches and palms.", refs: ["2ma 10:5-8"] },
    ],
    harvest: { t: "Not a harvest feast. It falls in the dark of winter, near the shortest days." },
    verses: [
      { ref: "1ma 4:36-59", note: "The temple cleansed and the altar dedicated." },
      { ref: "2ma 10:1-8", note: "Eight days, like Tabernacles." },
      { ref: "jhn 10:22-23", note: "\"The feast of the dedication, and it was winter\"." },
    ],
    keyVerse: "jhn 10:22",
    secondTemple: [
      { t: "Josephus calls the feast \"Lights\" (Antiquities 12.7.7). The story of one jar of oil lasting eight days is from the Talmud (Shabbat 21b), centuries later; the books of Maccabees don't tell it." },
      { t: "Many readers see Antiochus and the desecration in Daniel's visions; this dating of Daniel is itself debated.", refs: ["dan 11:31"] },
    ],
    today: [
      { t: "A light added each night on the hanukkiah (eight lights and a helper), set where it can be seen; foods fried in oil (latkes, doughnuts), the dreidel, songs and gifts in many homes." },
    ],
    nt: [{ t: "Jesus walks in Solomon's porch at the feast of the dedication, and says, \"I and my Father are one\".", refs: ["jhn 10:22-30"] }],
    christian: [
      { who: "Catholic and Orthodox Christians", t: "Read 1 and 2 Maccabees as scripture; most Protestants keep them as Apocrypha, valued history." },
      { who: "Some Christians", t: "Note that Jesus, \"whom the Father hath sanctified\" (a related idea to dedication), speaks at this feast.", refs: ["jhn 10:36"] },
    ],
  },
  {
    id: "tishabav",
    name: "Tisha B'Av",
    hebrew: "Tisha B'Av",
    script: "תִּשְׁעָה בְּאָב",
    short: "A fast on 9 Av for the fall of both temples: the saddest day of the Jewish year.",
    month: 5,
    day: 9,
    days: 1,
    later: true,
    date: { t: "9 Av (moved to the 10th if it falls on a Sabbath). Kings and Jeremiah give the 7th and the 10th of the fifth month for the burning; tradition settled on the 9th.", refs: ["2ki 25:8-9", "jer 52:12-13"] },
    done: [
      { t: "A fast of the fifth month was kept in the exile; Zechariah promises these fasts will become \"joy and gladness, and cheerful feasts\".", refs: ["zec 7:3-5", "zec 8:19"] },
    ],
    harvest: { t: "Not a harvest feast. It falls in the summer heat." },
    verses: [
      { ref: "lam 1:1-4", note: "\"How doth the city sit solitary\": Lamentations is read." },
      { ref: "zec 8:19", note: "The four fasts become feasts." },
    ],
    keyVerse: "zec 8:19",
    secondTemple: [
      { t: "The Mishnah lists five disasters on this day, among them both temples' destruction (Taanit 4:6). Josephus dates the burning of the second temple, in 70 CE, to the 10th of the month (Jewish War 6.4.5)." },
    ],
    today: [{ t: "A 25-hour fast, sitting low, Lamentations and dirges (kinot) read by dim light. A three-week mourning period leads up to it." }],
    nt: [{ t: "Not mentioned. Jesus weeps over Jerusalem and foretells the temple's fall.", refs: ["luk 19:41-44", "mat 24:1-2"] }],
    christian: [{ who: "Christians", t: "Do not usually keep it; some churches read Lamentations in Holy Week." }],
  },
  {
    id: "newmoon",
    name: "The new moon",
    hebrew: "Rosh Chodesh",
    script: "רֹאשׁ חֹדֶשׁ",
    short: "The start of every month: trumpets, offerings, and a family meal in Saul's house.",
    date: { t: "The first day of each month, when the new crescent was seen.", refs: ["num 10:10", "num 28:11"] },
    done: [
      { t: "Silver trumpets blown over the offerings \"in the beginnings of your months\".", refs: ["num 10:10"] },
      { t: "Burnt offerings of two bulls, a ram and seven lambs, and a goat for a sin offering.", refs: ["num 28:11-15"] },
      { t: "A family feast: David is missed at Saul's table \"to morrow is the new moon\".", refs: ["1sa 20:5", "1sa 20:18-27"] },
      { t: "A day to visit a prophet, and a day traders resented.", refs: ["2ki 4:23", "amo 8:5"] },
    ],
    harvest: { t: "It sets the dates of every feast and harvest. The east gate of Ezekiel's temple opens on the Sabbath and the new moon.", refs: ["ezk 46:1-3"] },
    verses: [
      { ref: "num 10:10", note: "The trumpets." },
      { ref: "1sa 20:5", note: "Saul's new moon meal." },
      { ref: "isa 1:13-14", note: "\"Your new moons and your appointed feasts my soul hateth\": worship without justice." },
      { ref: "isa 66:23", note: "\"From one new moon to another... shall all flesh come to worship\"." },
      { ref: "col 2:16-17", note: "\"A shadow of things to come\"." },
    ],
    keyVerse: "num 10:10",
    secondTemple: [{ t: "Witnesses who saw the crescent were questioned in the courtyard in Jerusalem, and beacons on the hills (later messengers) spread the news (Mishnah, Rosh Hashanah 2:2-6)." }],
    today: [{ t: "A minor festival: extra prayers and the Hallel, a short Torah reading. Some Jewish women keep it as a special day of rest from some work." }],
    nt: [{ t: "Named once, with the holyday and the Sabbath.", refs: ["col 2:16"] }],
    christian: [{ who: "Christians", t: "Generally do not mark it; Colossians 2:16 is read in different ways: as freedom from the old calendar, or as a warning against judging those who keep it." }],
  },
];

export const feastOf = (id: string) => FEASTS.find((f) => f.id === id);

export const PILGRIM = {
  intro: "\"Three times in a year shall all thy males appear before the LORD thy God in the place which he shall choose\": Unleavened Bread, Weeks and Tabernacles. Each matches a harvest: the barley, the wheat, and the fruit of vine and olive.",
  refs: ["deu 16:16-17", "exo 23:14-17", "exo 34:23-24"] as Ref[],
  points: [
    { t: "\"They shall not appear before the LORD empty\": every man gives as he is able.", refs: ["deu 16:16-17"] },
    { t: "A promise: while they go up, \"neither shall any man desire thy land\".", refs: ["exo 34:24"] },
    { t: "Elkanah's family went up yearly to Shiloh; Jesus' family went up to Jerusalem every year.", refs: ["1sa 1:3", "luk 2:41"] },
    { t: "Psalms 120 to 134 are titled \"A Song of degrees\" (ascents). Many readers, ancient and modern, connect them with pilgrims going up; the title's meaning is debated.", refs: ["psa 122:1", "psa 121:1"] },
    { t: "Jeroboam set up his own feast in the eighth month at Bethel so the northern tribes would not go up to Jerusalem.", refs: ["1ki 12:26-33"] },
  ] as Line[],
};

/* ---------------- sabbath years and the Jubilee ---------------- */

export const SABBATH_YEARS: { name: string; t: string; refs: Ref[] }[] = [
  { name: "The land rests", t: "Every seventh year the fields are not sown and the vines not pruned; what grows by itself is for the poor, the servant, the stranger and the animals.", refs: ["lev 25:2-7", "exo 23:10-11"] },
  { name: "Release of debts", t: "\"At the end of every seven years thou shalt make a release\": loans between Israelites cancelled. Don't refuse a loan because the seventh year is near.", refs: ["deu 15:1-2", "deu 15:9"] },
  { name: "Release of servants", t: "A Hebrew servant goes free after six years of service, and not empty-handed.", refs: ["deu 15:12-14", "exo 21:2"] },
  { name: "The law read aloud", t: "At Tabernacles in the year of release, the whole law read to men, women, children and strangers.", refs: ["deu 31:10-13"] },
  { name: "The Jubilee", t: "After seven sevens of years, the fiftieth: the trumpet sounds on the Day of Atonement, liberty is proclaimed, and land goes back to its families, because \"the land is mine\".", refs: ["lev 25:8-13", "lev 25:23"] },
  { name: "A broken release", t: "Under siege, Zedekiah's Jerusalem freed its Hebrew slaves, then took them back. Jeremiah answers: \"ye have not hearkened unto me, in proclaiming liberty\".", refs: ["jer 34:8-17"] },
  { name: "The land's sabbaths in exile", t: "The seventy years of exile were \"until the land had enjoyed her sabbaths\", as Leviticus warned.", refs: ["2ch 36:21", "lev 26:34-35"] },
  { name: "Promised again", t: "After the exile the people vow to leave the seventh year. Isaiah's \"acceptable year of the LORD\" uses Jubilee words, and Jesus reads it in Nazareth: \"This day is this scripture fulfilled in your ears\".", refs: ["neh 10:31", "isa 61:1-2", "luk 4:18-21"] },
];

export const SABBATH_YEAR_NOTES: Line[] = [
  { t: "A sabbath year is recorded under the Maccabees: the defenders of Bethsura and of the sanctuary ran short of food, \"it being a year of rest to the land\".", refs: ["1ma 6:49", "1ma 6:53"] },
  { t: "Hillel's prosbul (Mishnah, Shevi'it 10:3) let lenders hand a debt to the court so it would survive the seventh year, so people would keep lending." },
  { t: "Whether the Jubilee was ever kept is uncertain. No biblical story shows one, and the Talmud says it lapsed when the tribes were exiled (Arakhin 32b)." },
  { t: "Today the sabbath year (shmita) is still observed for farmland in Israel, with legal arrangements; the most recent began in September 2021." },
  { t: "\"Proclaim liberty throughout all the land unto all the inhabitants thereof\" is cast on the Liberty Bell in Philadelphia.", refs: ["lev 25:10"] },
];

/* ---------------- John's Gospel and the feasts ---------------- */

export type Stop = { feast: string; ref: Ref; t: string; more?: Ref[] };
export const JOHN: Stop[] = [
  { feast: "Passover (1)", ref: "jhn 2:13", t: "Jesus clears the temple: \"Destroy this temple, and in three days I will raise it up\". Many believe \"at the passover, in the feast day\".", more: ["jhn 2:19", "jhn 2:23"] },
  { feast: "An unnamed feast", ref: "jhn 5:1", t: "\"A feast of the Jews\": the healing at Bethesda on the Sabbath. Readers have guessed Passover, Weeks, Trumpets, Tabernacles or Purim.", more: ["jhn 5:9"] },
  { feast: "Passover (2)", ref: "jhn 6:4", t: "Near Passover in Galilee: the five thousand fed, and \"I am the bread of life\".", more: ["jhn 6:35"] },
  { feast: "Tabernacles", ref: "jhn 7:2", t: "He goes up in secret, teaches in the middle of the feast, and on the last great day offers living water; then \"I am the light of the world\".", more: ["jhn 7:14", "jhn 7:37-39", "jhn 8:12"] },
  { feast: "Dedication (Hanukkah)", ref: "jhn 10:22", t: "Winter, Solomon's porch: \"My sheep hear my voice\".", more: ["jhn 10:27"] },
  { feast: "Passover (3)", ref: "jhn 11:55", t: "The last Passover: anointed at Bethany six days before, welcomed with palm branches and \"Hosanna\", from a Hallel psalm, also sung at Tabernacles.", more: ["jhn 12:1", "jhn 12:12-13", "psa 118:25-26"] },
  { feast: "The preparation", ref: "jhn 19:14", t: "Before the feast he washes their feet; he is condemned on the preparation of the passover, and the Sabbath after is \"an high day\".", more: ["jhn 13:1", "jhn 19:31", "jhn 19:36"] },
  { feast: "The first day of the week", ref: "jhn 20:1", t: "The empty tomb; the risen Jesus comes to the disciples that evening and breathes the Spirit on them.", more: ["jhn 20:19-22"] },
];
export const JOHN_NOTE =
  "John names three Passovers (2:13, 6:4, 11:55), which is where the usual estimate of a ministry of about three years comes from (more if the feast of 5:1 was another Passover). The other Gospels mention only the last one during his ministry.";

/* ---------------- across traditions ---------------- */

export type CrossRow = { feast: string; jewish: string; christian: string; messianic: string };
export const ACROSS: CrossRow[] = [
  { feast: "Sabbath", jewish: "Friday sunset to Saturday nightfall, every week.", christian: "Most gather on Sunday, the Lord's Day; Seventh-day Adventists and Seventh Day Baptists keep Saturday.", messianic: "Most keep a Saturday service, many with a Friday evening meal." },
  { feast: "Passover", jewish: "The Seder and eight (in Israel seven) days of matzah.", christian: "Easter (Pascha) and Holy Week; the Lord's Supper grows out of the Passover meal.", messianic: "A Seder that reads the bread and cup as the Last Supper." },
  { feast: "Firstfruits", jewish: "The omer counted for 49 days.", christian: "Not kept; some preach the resurrection as the firstfruits.", messianic: "Often marked as Resurrection Day, with the omer count." },
  { feast: "Weeks", jewish: "Shavuot: the giving of the Torah, Ruth, all-night study.", christian: "Pentecost, seven weeks after Easter: the coming of the Spirit.", messianic: "Shavuot as both the Torah and the Spirit." },
  { feast: "Trumpets", jewish: "Rosh Hashanah, the new year, with the shofar.", christian: "Not kept.", messianic: "Yom Teruah, often linked to Christ's return." },
  { feast: "Atonement", jewish: "Yom Kippur: a fast, prayer and repentance.", christian: "Not kept; read through Hebrews 9 and 10.", messianic: "Many fast and pray, especially for Israel." },
  { feast: "Tabernacles", jewish: "Sukkot, the sukkah and the four species; Simchat Torah.", christian: "Not usually kept; some hold Tabernacles gatherings in Jerusalem.", messianic: "Booths, often linked to God dwelling with his people." },
  { feast: "Hanukkah", jewish: "Eight nights of lights.", christian: "Not kept; mentioned in John 10:22. Catholic and Orthodox Bibles include Maccabees.", messianic: "Often kept, with John 10 and \"the light of the world\"." },
  { feast: "Purim", jewish: "The Esther scroll, gifts and a feast.", christian: "Not kept; Esther is read as providence.", messianic: "Some keep it." },
];

export const EASTER_NOTES: Line[] = [
  { t: "Easter's date comes from Passover's. Western churches keep the first Sunday after the church's full moon on or after 21 March; Orthodox churches use the Julian calendar, so their Easter is often a week or more later. Because the church reckoning is not the Jewish calendar, Easter and Passover usually fall close together but not always in the same week." },
  { t: "The Quartodeciman controversy (from Latin for \"fourteenth\"): in the 2nd century churches in Asia Minor kept Pascha on 14 Nisan, on any weekday, citing the apostle John; Rome and most churches kept it on the Sunday. Polycarp and Anicetus of Rome agreed to differ around 155; Victor of Rome threatened to cut the Asian churches off around 190 and was rebuked by Irenaeus (as told by Eusebius, Church History 5.23-25). The Council of Nicaea (325) moved the churches to a common Sunday reckoning of their own." },
  { t: "Pentecost in the church calendar is the seventh Sunday after Easter, fifty days counting Easter itself, the same counting as Leviticus 23." },
];

/* ---------------- this year's dates ---------------- */

const DAY = 86_400_000;
const add = (t: number, n: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime();
};
const between = (a: number, b: number) => Math.round((b - a) / DAY);

export type Dated = { name: string; day: number; note?: string };
/**
 * The first full day of each feast in a Gregorian year (each begins at sunset the evening before). From seasons.ts:
 * 15 Nisan (Passover) and 1 Tishri (Rosh Hashanah). The rest are fixed gaps in the Hebrew calendar: Purim (14 Adar, or
 * Adar II) is always 30 days before 15 Nisan, Shavuot (6 Sivan) 50 days after it; Yom Kippur is 1 Tishri + 9, Sukkot
 * + 14, Shemini Atzeret + 21; Hanukkah (25 Kislev) is 1 Tishri + 83 (Tishri 30 days, Marcheshvan 29, then 24), or + 84 in a "complete" year when Marcheshvan has
 * 30 days (a year of 355 or 385 days).
 */
export function hebrewDates(y: number): Dated[] {
  const p = passover(y);
  const rh = roshHashanah(y);
  const len = between(rh, roshHashanah(y + 1));
  const complete = len === 355 || len === 385;
  const e = easter(y);
  const out: Dated[] = [
    { name: "Purim", day: add(p, -30) },
    { name: "Passover", day: p, note: "first Seder the evening before" },
    { name: "Easter (Western)", day: e },
    { name: "Shavuot", day: add(p, 50) },
    { name: "Pentecost (Western)", day: add(e, 49) },
    { name: "Rosh Hashanah", day: rh },
    { name: "Yom Kippur", day: add(rh, 9) },
    { name: "Sukkot", day: add(rh, 14) },
    { name: "Shemini Atzeret", day: add(rh, 21) },
    { name: "Hanukkah", day: add(rh, complete ? 84 : 83), note: "first candle the evening before" },
  ];
  return out;
}

/* ---------------- words ---------------- */

export type Word = { word: string; script: string; translit: string; strong: string; count: number; means: string; t: string; refs: Ref[] };
export const WORDS: Word[] = [
  { word: "mo'ed", script: "מוֹעֵד", translit: "môwʻêd", strong: "H4150", count: 223, means: "appointed time, meeting", t: "\"These are the feasts of the LORD\": the feasts are appointments, set times to meet. The same word gives \"seasons\" in Genesis 1:14 and the \"tabernacle of the congregation\" (tent of meeting).", refs: ["lev 23:2", "gen 1:14", "lev 1:1"] },
  { word: "chag", script: "חַג", translit: "chag", strong: "H2282", count: 62, means: "feast, pilgrim festival", t: "Used for the three pilgrim feasts. Its verb may mean to circle or dance in procession, which is why some link it to the Arabic hajj.", refs: ["exo 23:15-16", "deu 16:16"] },
  { word: "miqra qodesh", script: "מִקְרָא קֹדֶשׁ", translit: "miqrâʼ qôdesh", strong: "H4744", count: 23, means: "holy convocation", t: "\"Something called out\": a sacred gathering, a day called together. It also means a reading, as when Ezra read the law. The count is for miqra on its own (it is usually, not always, paired with qodesh).", refs: ["lev 23:3", "lev 23:7", "neh 8:8"] },
  { word: "shabbat", script: "שַׁבָּת", translit: "shabbâth", strong: "H7676", count: 108, means: "sabbath, ceasing", t: "From a verb meaning to stop or cease. Shabbaton (H7677) is a \"solemn rest\", used for Trumpets, Atonement and Tabernacles too.", refs: ["exo 20:8", "lev 23:3", "lev 23:32"] },
  { word: "pesach", script: "פֶּסַח", translit: "peçach", strong: "H6453", count: 49, means: "passover", t: "From pasach, to pass or spring over: \"when I see the blood, I will pass over you\". The Greek pascha is borrowed from it.", refs: ["exo 12:11", "exo 12:27"] },
  { word: "matstsah", script: "מַצָּה", translit: "matstsâh", strong: "H4682", count: 53, means: "unleavened bread", t: "The flat bread of the exodus, baked in haste.", refs: ["exo 12:39", "lev 23:6"] },
  { word: "omer", script: "עֹמֶר", translit: "ʻômer", strong: "H6016", count: 14, means: "sheaf; a dry measure", t: "The sheaf of firstfruits, and the measure of manna gathered daily.", refs: ["lev 23:10", "exo 16:16"] },
  { word: "shavua", script: "שָׁבוּעַ", translit: "shâbûwaʻ", strong: "H7620", count: 20, means: "week, a seven", t: "Shavuot is its plural: \"weeks\". Daniel's seventy \"weeks\" use the same word.", refs: ["deu 16:9", "dan 9:24"] },
  { word: "teruah", script: "תְּרוּעָה", translit: "tᵉrûwʻâh", strong: "H8643", count: 36, means: "shout, trumpet blast", t: "A loud shout or blast: for battle, for joy, for the ark coming up, for the Jubilee.", refs: ["lev 23:24", "num 29:1", "lev 25:9"] },
  { word: "kippur", script: "כִּפֻּר", translit: "kippur", strong: "H3725", count: 8, means: "atonement", t: "Always plural in the Bible, \"atonements\". From kaphar, to cover or wipe clean; the mercy seat is the kapporeth.", refs: ["lev 23:27", "lev 23:28"] },
  { word: "sukkah", script: "סֻכָּה", translit: "çukkâh", strong: "H5521", count: 31, means: "booth, hut", t: "A temporary shelter of branches, for harvesters, cattle or soldiers. Jacob named Succoth after the booths he built.", refs: ["lev 23:42", "gen 33:17"] },
  { word: "yovel", script: "יוֹבֵל", translit: "yôwbêl", strong: "H3104", count: 27, means: "ram's horn, jubilee", t: "The ram's horn, then the year it announced: the English \"jubilee\" comes from it, through Latin.", refs: ["lev 25:10", "jos 6:4"] },
  { word: "chodesh", script: "חֹדֶשׁ", translit: "chôdesh", strong: "H2320", count: 276, means: "new moon, month", t: "From chadash, new: the month is named from its new moon.", refs: ["num 10:10", "1sa 20:5"] },
  { word: "heorte", script: "ἑορτή", translit: "heortḗ", strong: "G1859", count: 27, means: "feast", t: "The usual New Testament word for a festival; 17 of its 27 uses are in John.", refs: ["jhn 7:37", "luk 2:41"] },
  { word: "pascha", script: "πάσχα", translit: "páscha", strong: "G3957", count: 29, means: "Passover", t: "From the Hebrew (through Aramaic). The KJV renders it \"Easter\" once, in Acts 12:4.", refs: ["luk 22:15", "act 12:4"] },
  { word: "pentekoste", script: "πεντηκοστή", translit: "pentēkostḗ", strong: "G4005", count: 3, means: "fiftieth", t: "The fiftieth day, the Greek name for Shavuot.", refs: ["act 2:1", "act 20:16", "1co 16:8"] },
  { word: "sabbaton", script: "σάββατον", translit: "sábbaton", strong: "G4521", count: 68, means: "sabbath; week", t: "Also used for the week: \"the first day of the week\" is literally \"one of the sabbaths\".", refs: ["mrk 2:27", "jhn 20:1"] },
  { word: "azymos", script: "ἄζυμος", translit: "ázymos", strong: "G106", count: 9, means: "unleavened", t: "The feast of unleavened bread, and Paul's \"unleavened bread of sincerity and truth\".", refs: ["mrk 14:1", "1co 5:8"] },
  { word: "skenopegia", script: "σκηνοπηγία", translit: "skēnopēgía", strong: "G4634", count: 1, means: "tent-pitching, Tabernacles", t: "Used only once, for the feast in John 7.", refs: ["jhn 7:2"] },
  { word: "enkainia", script: "ἐγκαίνια", translit: "enkaínia", strong: "G1456", count: 1, means: "renewal, dedication", t: "Used only once, for Hanukkah.", refs: ["jhn 10:22"] },
];

/* ---------------- questions ---------------- */

export const QUESTIONS: string[] = [
  "The feasts are called \"appointed times\". What changes when you think of a holy day as an appointment rather than a rule?",
  "Every pilgrim feast is tied to a harvest. Why might God join worship so closely to farming, food and the seasons?",
  "Deuteronomy tells Israel to rejoice with the stranger, the widow and the fatherless. Who would be at that table in your life?",
  "Passover is told so each generation sees itself coming out of Egypt. What story do you retell so that you remember who you are?",
  "The Day of Atonement comes before the joy of Tabernacles. Does cleansing need to come before celebration?",
  "John sets many of Jesus' words at feasts (bread at Passover, water and light at Tabernacles). Does the setting change how you hear them?",
  "Christians disagree on whether the feasts foreshadow Christ or simply belong to Israel. What do the texts themselves say, and where are readers adding to them?",
  "The sabbath year and the Jubilee build rest and release into a whole economy. What would \"proclaim liberty\" look like where you live?",
];
