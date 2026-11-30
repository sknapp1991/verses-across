/**
 * Sin: a study page for the private lab (my brother, Nov 30: "Sin. By act, individual, outcome, punishment, laws or
 * decrees or covenants against, etc. Also any suggestions you have."). Read by src/components/sin-view.tsx.
 *
 * A study resource: it describes what the texts say and how traditions read them, attributes every view, and does not
 * rank them or moralise about anyone today. Where passages are disputed or applied differently now, it says so plainly.
 *
 * A reference is a short string: "gen 3", "lev 17-26", "num 15:27-31", "lev 5:14-6:7", or "q 2:37" for the Qur'an.
 * Book ids are the site's own (data/catalog.json). Every reference and every quoted phrase was checked against the KJV
 * (and Pickthall for the Qur'an) on disk on Nov 30.
 */
import { readHref, type BookRef } from "./catalog";

export type Ref = string;
/** A line of text with the passages it leans on. */
export type Line = { t: string; refs?: Ref[] };
export type View = { who: string; t: string; refs?: Ref[] };
export type Row = { name: string; t: string; refs: Ref[] };

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", lev: "Lev", num: "Num", deu: "Deut", jos: "Josh", jdg: "Judg", "1sa": "1 Sam", "2sa": "2 Sam",
  "1ki": "1 Kgs", "2ki": "2 Kgs", "1ch": "1 Chr", "2ch": "2 Chr", ezr: "Ezra", neh: "Neh", job: "Job", psa: "Ps", pro: "Prov",
  ecc: "Eccl", isa: "Isa", jer: "Jer", lam: "Lam", ezk: "Ezek", dan: "Dan", hos: "Hos", jol: "Joel", amo: "Amos", oba: "Obad",
  jon: "Jonah", mic: "Mic", zec: "Zech", mal: "Mal", mat: "Matt", mrk: "Mark", luk: "Luke", jhn: "John", act: "Acts",
  rom: "Rom", "1co": "1 Cor", "2co": "2 Cor", gal: "Gal", eph: "Eph", col: "Col", "1ti": "1 Tim", tit: "Titus", heb: "Heb", jas: "Jas",
  "1pe": "1 Pet", "2pe": "2 Pet", "1jn": "1 John", rev: "Rev", q: "Qur'an",
};

export type Parsed = { book: string; work: "bible" | "quran"; chapter: number; verse?: number; endChapter?: number; endVerse?: number };

/** "lev 5:14-6:7" → its parts; null if it isn't one. */
export function parseRef(ref: Ref): Parsed | null {
  const m = /^([0-9a-z]+) (\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$/.exec(ref);
  if (!m || !ABBR[m[1]]) return null;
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

/** "Lev 5:14-6:7", "Qur'an 2:37". */
export function refLabel(ref: Ref): string {
  const [b, rest] = ref.split(" ");
  return `${ABBR[b] ?? b} ${rest ?? ""}`.trim();
}

/** The reader's address for a reference (the chapter, at its first verse). */
export function refHref(ref: Ref): string {
  const p = parseRef(ref);
  if (!p) return "#";
  const r: BookRef = { work: p.work, book: p.book, chapter: p.chapter };
  return readHref(r, undefined, p.verse ? String(p.verse) : undefined);
}

/* ---------------- 1. words ---------------- */

export type Word = {
  word: string;
  script: string;
  lang: "he" | "grc";
  translit: string;
  strong: string;
  /** Occurrences in the site's Strong's data. */
  count: number;
  means: string;
  t: string;
  refs: Ref[];
};

export const HEBREW: Word[] = [
  {
    word: "chata, chattat",
    script: "חָטָא · חַטָּאת",
    lang: "he",
    translit: "châṭâʼ · chaṭṭâʼâh",
    strong: "H2398",
    count: 238,
    means: "to miss (the mark); sin, sin offering",
    t: "The most common root. Its plain sense shows in the Benjamite slingers who \"could sling stones at an hair breadth, and not miss\": the word is chata. The noun chattat (H2403, about 296 times) means both the sin and the offering that deals with it, so the KJV's \"sin offering\" is one Hebrew word.",
    refs: ["jdg 20:16", "gen 39:9", "lev 4:3", "psa 51:4"],
  },
  {
    word: "avon",
    script: "עָוֹן",
    lang: "he",
    translit: "ʻâvôn",
    strong: "H5771",
    count: 229,
    means: "iniquity, twistedness; its guilt and its penalty",
    t: "Often linked to a root meaning \"bent\" or \"twisted\". Avon is both the wrong and the weight it leaves: Cain says \"My punishment is greater than I can bear\", and the word for punishment is avon. To \"bear his iniquity\" is to carry its guilt; to forgive is, in the Hebrew of Ex 34:7, to lift it, and the goat of Lev 16 \"shall bear upon him all their iniquities\".",
    refs: ["gen 4:13", "exo 34:7", "lev 16:22", "isa 53:6"],
  },
  {
    word: "pesha",
    script: "פֶּשַׁע",
    lang: "he",
    translit: "peshaʻ",
    strong: "H6588",
    count: 93,
    means: "rebellion, transgression",
    t: "A political word before a moral one: the verb (H6586) is used when Israel \"rebelled against the house of David\" and Edom \"revolted\". Pesha is a breach of loyalty, not just a slip. Amos uses it for the nations' crimes: \"For three transgressions ... and for four\".",
    refs: ["1ki 12:19", "2ki 8:20", "amo 1:3", "isa 1:2"],
  },
  {
    word: "resha",
    script: "רֶשַׁע",
    lang: "he",
    translit: "reshaʻ",
    strong: "H7562",
    count: 30,
    means: "wickedness, a wrong",
    t: "Wickedness as a state or a practice, often in a legal or commercial setting: \"the place of judgment, that wickedness was there\", or \"the treasures of wickedness\" and \"wicked balances\". The person is rasha (H7563, about 263 times), the opposite of tsaddiq, \"righteous\", and in a court case the guilty party.",
    refs: ["ecc 3:16", "mic 6:10-11", "psa 45:7", "deu 25:1"],
  },
  {
    word: "avel",
    script: "עֶוֶל",
    lang: "he",
    translit: "ʻevel",
    strong: "H5766",
    count: 53,
    means: "injustice, unrighteousness",
    t: "Wrong done in judging, trading or measuring: \"Ye shall do no unrighteousness in judgment\", and again for false weights. God is described as \"a God of truth and without iniquity\", using the same word.",
    refs: ["lev 19:15", "lev 19:35", "deu 32:4"],
  },
];

export const GREEK: Word[] = [
  {
    word: "hamartia",
    script: "ἁμαρτία",
    lang: "grc",
    translit: "hamartía",
    strong: "G266",
    count: 174,
    means: "sin; (the verb) to miss the mark",
    t: "The Greek Old Testament's usual word for chata, and the New Testament's main word. Like the Hebrew, the verb hamartano (G264) can mean to miss a target. Paul often speaks of sin almost as a power that reigns and pays wages.",
    refs: ["jhn 1:29", "rom 3:23", "rom 6:23", "1jn 1:8"],
  },
  {
    word: "parabasis",
    script: "παράβασις",
    lang: "grc",
    translit: "parábasis",
    strong: "G3847",
    count: 7,
    means: "transgression, stepping over a line",
    t: "Stepping across a known boundary, so it needs a law to step over: \"where no law is, there is no transgression\". Adam's sin is called a transgression in this sense.",
    refs: ["rom 4:15", "rom 5:14", "gal 3:19"],
  },
  {
    word: "anomia",
    script: "ἀνομία",
    lang: "grc",
    translit: "anomía",
    strong: "G458",
    count: 15,
    means: "lawlessness",
    t: "Living as if there were no law. The KJV's \"sin is the transgression of the law\" in 1 John 3:4 renders this word; \"ye that work iniquity\" in Matthew 7 is the same.",
    refs: ["1jn 3:4", "mat 7:23", "mat 24:12"],
  },
  {
    word: "paraptoma",
    script: "παράπτωμα",
    lang: "grc",
    translit: "paráptōma",
    strong: "G3900",
    count: 24,
    means: "a false step, a fall, trespass",
    t: "A stumble or slip to one side. It is the \"trespasses\" of Matt 6:14-15, the \"offence\" of Adam in Romans 5, and Galatians' \"overtaken in a fault\".",
    refs: ["mat 6:14-15", "rom 5:15", "gal 6:1", "eph 2:1"],
  },
  {
    word: "opheilema",
    script: "ὀφείλημα",
    lang: "grc",
    translit: "opheílēma",
    strong: "G3783",
    count: 2,
    means: "debt, what is owed",
    t: "\"Forgive us our debts, as we forgive our debtors\" in Matthew's Lord's Prayer; Luke's version says \"sins\" and then \"every one that is indebted to us\". Many scholars note that the Aramaic word for debt (hoba) was also used for sin, which may lie behind both. Jesus' parable of the unforgiving servant works the same picture out at length.",
    refs: ["mat 6:12", "luk 11:4", "mat 18:23-35", "rom 4:4"],
  },
];

/** Words for turning back and forgiving (my suggestion: the other half of the vocabulary). */
export const TURNING: Word[] = [
  { word: "shuv", script: "שׁוּב", lang: "he", translit: "shûwb", strong: "H7725", count: 1106, means: "turn, return", t: "The everyday verb for turning round, and the prophets' word for repentance; teshuvah, \"returning\", comes from it.", refs: ["ezk 18:30", "jol 2:12", "hos 14:1"] },
  { word: "kaphar", script: "כָּפַר", lang: "he", translit: "kâphar", strong: "H3722", count: 102, means: "atone, cover, wipe clean", t: "The verb behind \"make an atonement\"; Yom Kippur (the Day of Atonement) is named from it. Whether its first sense is \"cover\" or \"wipe away\" is debated.", refs: ["lev 16:30", "lev 17:11"] },
  { word: "salach", script: "סָלַח", lang: "he", translit: "çâlach", strong: "H5545", count: 46, means: "forgive, pardon", t: "In the Hebrew Bible only God is the subject of this verb.", refs: ["num 14:19-20", "jer 31:34"] },
  { word: "metanoia", script: "μετάνοια", lang: "grc", translit: "metánoia", strong: "G3341", count: 24, means: "a change of mind, repentance", t: "Literally an after-thought or change of mind; the New Testament's word for repentance.", refs: ["mat 3:8", "luk 15:7", "act 2:38"] },
  { word: "aphesis", script: "ἄφεσις", lang: "grc", translit: "áphesis", strong: "G859", count: 17, means: "release, forgiveness", t: "Release, as of a debt or a captive: \"deliverance to the captives\" and \"remission of sins\" are the same word.", refs: ["luk 4:18", "mat 26:28", "act 2:38"] },
];

export const ARABIC: { word: string; script: string; t: string; refs: Ref[] }[] = [
  { word: "dhanb", script: "ذَنْب", t: "The most common word for a sin or fault. Classical lexicographers relate it to dhanab, \"tail\": what follows behind a deed. Pickthall renders it \"sins\".", refs: ["q 3:135", "q 39:53", "q 3:16"] },
  { word: "khati'a", script: "خَطِيئَة", t: "A wrong or error, usually taken as cognate with Hebrew chata: the two languages share the picture of missing.", refs: ["q 2:81", "q 26:82", "q 4:112"] },
  { word: "ithm", script: "إِثْم", t: "Guilt or sin that weighs on a person; many lexicons treat the root as cognate with Hebrew asham, \"guilt\" and the guilt offering. Wine and gambling hold \"great sin\" (2:219).", refs: ["q 2:219", "q 4:48", "q 5:2"] },
];

/* ---------------- 2. by act ---------------- */

export type Act = {
  id: string;
  name: string;
  short: string;
  t: string;
  refs: { ref: Ref; note: string }[];
  /** For passages read and applied differently today. */
  note?: string;
};

export const ACTS: Act[] = [
  {
    id: "idolatry",
    name: "Idolatry",
    short: "Other gods, images, and putting anything in God's place.",
    t: "The commandments against other gods and images, and the sin the prophets name most often. The prophets picture it as a broken marriage, and Isaiah 44 mocks the carpenter who burns half a log for warmth and bows to the other half. In the New Testament covetousness is called idolatry.",
    refs: [
      { ref: "exo 20:3-5", note: "No other gods; no graven image." },
      { ref: "exo 32:1-8", note: "The golden calf." },
      { ref: "1ki 18:21", note: "\"How long halt ye between two opinions?\"" },
      { ref: "isa 44:9-20", note: "The log that is half fuel, half god." },
      { ref: "jer 2:13", note: "\"Broken cisterns, that can hold no water\"." },
      { ref: "col 3:5", note: "\"Covetousness, which is idolatry\"." },
      { ref: "1jn 5:21", note: "\"Keep yourselves from idols\"." },
    ],
  },
  {
    id: "violence",
    name: "Violence and murder",
    short: "From Cain onward: life is in God's image and its blood cries out.",
    t: "The first sin outside the garden is a murder. The flood narrative names violence as the earth's corruption, and Gen 9:6 grounds the value of life in God's image. Jesus traces murder back to anger, and 1 John to hatred.",
    refs: [
      { ref: "gen 4:8-10", note: "\"The voice of thy brother's blood crieth unto me\"." },
      { ref: "gen 6:11", note: "\"The earth was filled with violence\"." },
      { ref: "gen 9:6", note: "\"For in the image of God made he man\"." },
      { ref: "exo 20:13", note: "\"Thou shalt not kill\": the Hebrew verb, ratsach, is used of unlawful killing, not of war or lawful execution." },
      { ref: "mat 5:21-22", note: "Anger and contempt." },
      { ref: "1jn 3:15", note: "\"Whosoever hateth his brother is a murderer\"." },
    ],
  },
  {
    id: "theft",
    name: "Theft",
    short: "Taking what is another's, and the law of restoring it.",
    t: "Torah law mostly answers theft with restitution, often more than was taken, and the guilt offering adds a fifth. Zacchaeus goes beyond it. Ephesians answers stealing with work and giving.",
    refs: [
      { ref: "exo 20:15", note: "\"Thou shalt not steal\"." },
      { ref: "exo 22:1-4", note: "Restore five oxen for one, four sheep for one." },
      { ref: "lev 6:1-5", note: "Restore it in full \"and shall add the fifth part more\"." },
      { ref: "luk 19:8", note: "Zacchaeus: \"I restore him fourfold\"." },
      { ref: "eph 4:28", note: "\"Let him that stole steal no more: but rather let him labour\"." },
    ],
  },
  {
    id: "deceit",
    name: "Deceit and false witness",
    short: "Lies, false testimony, and a court turned against the innocent.",
    t: "The commandment against false witness is about testimony, and the law turns a false witness's intended harm back on him. The Naboth story shows false witnesses used to kill. Two of the seven things in Proverbs 6 are lies.",
    refs: [
      { ref: "exo 20:16", note: "\"Thou shalt not bear false witness\"." },
      { ref: "deu 19:16-19", note: "\"Then shall ye do unto him, as he had thought to have done unto his brother\"." },
      { ref: "1ki 21:10-13", note: "Two false witnesses against Naboth." },
      { ref: "pro 12:22", note: "\"Lying lips are abomination to the LORD\"." },
      { ref: "eph 4:25", note: "\"Speak every man truth with his neighbour\"." },
    ],
  },
  {
    id: "sexual",
    name: "Sexual wrongdoing",
    short: "Adultery and the forbidden unions of Torah law; the New Testament's teaching.",
    t: "The texts that address sexual conduct, listed as they stand.",
    refs: [
      { ref: "exo 20:14", note: "\"Thou shalt not commit adultery\"." },
      { ref: "lev 18:6-23", note: "The forbidden unions of the Holiness Code." },
      { ref: "lev 20:10-21", note: "The same list with penalties." },
      { ref: "deu 22:22", note: "Adultery in Deuteronomy." },
      { ref: "2sa 11:2-4", note: "David and Bathsheba." },
      { ref: "mat 5:27-28", note: "Desire in the heart." },
      { ref: "jhn 8:3-11", note: "The woman taken in adultery: \"Neither do I condemn thee: go, and sin no more\"." },
      { ref: "1co 6:9-11", note: "Paul's list, ending \"And such were some of you: but ye are washed\"." },
      { ref: "heb 13:4", note: "Marriage honourable." },
    ],
    note: "These passages are read and applied very differently today. Jewish tradition, through the rabbinic courts, narrowed the Torah's penalties until they were almost never carried out (see Laws below). Christian churches differ on how the Holiness Code applies to Christians, and on what passages such as Lev 18:22, Lev 20:13 and 1 Cor 6:9-10 address and mean now; there is active disagreement among scholars and within many traditions. The passage about the woman taken in adultery (John 7:53-8:11) is missing from the earliest manuscripts, and many modern Bibles bracket it, though many churches read it as part of the Gospel.",
  },
  {
    id: "injustice",
    name: "Injustice to the poor, the widow, the orphan and the stranger",
    short: "The prophets' charge: selling the poor, bent courts, and religion without justice.",
    t: "Alongside idolatry, this is the prophets' great accusation. Amos condemns Israel for selling \"the poor for a pair of shoes\"; Isaiah tells worshippers to \"seek judgment, relieve the oppressed\"; Ezekiel says Sodom's sin included pride and plenty while it did not help the poor. Torah law protects the stranger \"for ye were strangers in the land of Egypt\".",
    refs: [
      { ref: "amo 2:6-7", note: "\"They sold the righteous for silver, and the poor for a pair of shoes\"." },
      { ref: "amo 5:24", note: "\"Let judgment run down as waters\"." },
      { ref: "isa 1:17", note: "\"Judge the fatherless, plead for the widow\"." },
      { ref: "mic 6:8", note: "\"To do justly, and to love mercy, and to walk humbly with thy God\"." },
      { ref: "exo 22:21-24", note: "The stranger, the widow and the fatherless." },
      { ref: "deu 24:17", note: "\"Thou shalt not pervert the judgment of the stranger, nor of the fatherless\"." },
      { ref: "ezk 16:49", note: "Sodom: pride, fulness of bread, and no help for the poor." },
      { ref: "jas 5:4", note: "Wages held back from the reapers." },
    ],
  },
  {
    id: "pride",
    name: "Pride",
    short: "Lifting oneself up: before a fall, and first on the Proverbs list.",
    t: "\"Pride goeth before destruction\". Nebuchadnezzar's boast and restoration in Daniel 4 is the Bible's fullest story of it. The Pharisee and the tax collector set pride beside humility in prayer. Later Christian writers called pride the root of the other sins (see the seven deadly sins).",
    refs: [
      { ref: "pro 16:18", note: "\"Pride goeth before destruction, and an haughty spirit before a fall\"." },
      { ref: "dan 4:30-37", note: "\"Is not this great Babylon, that I have built\", and his restoration." },
      { ref: "oba 1:3", note: "\"The pride of thine heart hath deceived thee\"." },
      { ref: "luk 18:9-14", note: "The Pharisee and the publican." },
      { ref: "jas 4:6", note: "\"God resisteth the proud, but giveth grace unto the humble\"." },
    ],
  },
  {
    id: "covetousness",
    name: "Covetousness",
    short: "The commandment about desire, and where it leads.",
    t: "The commandment against coveting concerns an inward desire, not an act, and Paul says it was this one that showed him sin. In the narratives coveting leads to theft (Achan) and murder (Ahab and Naboth).",
    refs: [
      { ref: "exo 20:17", note: "\"Thou shalt not covet\"." },
      { ref: "jos 7:21", note: "Achan: \"I coveted them, and took them\"." },
      { ref: "1ki 21:2-4", note: "Ahab and Naboth's vineyard." },
      { ref: "luk 12:15", note: "\"A man's life consisteth not in the abundance of the things which he possesseth\"." },
      { ref: "rom 7:7", note: "\"I had not known lust, except the law had said, Thou shalt not covet\"." },
      { ref: "1ti 6:10", note: "\"The love of money is the root of all evil\"." },
    ],
  },
  {
    id: "sabbath",
    name: "Sabbath-breaking",
    short: "The covenant sign, its penalty in Torah law, and the debates in the Gospels.",
    t: "The Sabbath is the sign of the Sinai covenant, and Torah law makes its profanation a capital offence; one case is told in Numbers 15. Nehemiah and Jeremiah treat Sabbath trade as a national sin. In the Gospels the debates are about what keeps the Sabbath: \"The sabbath was made for man\".",
    refs: [
      { ref: "exo 20:8-11", note: "\"Remember the sabbath day, to keep it holy\"." },
      { ref: "exo 31:14-15", note: "The Sabbath as sign, and the penalty." },
      { ref: "num 15:32-36", note: "The man gathering sticks." },
      { ref: "neh 13:15-18", note: "Nehemiah shuts the gates to Sabbath trade." },
      { ref: "isa 58:13-14", note: "\"Call the sabbath a delight\"." },
      { ref: "mrk 2:27", note: "\"The sabbath was made for man, and not man for the sabbath\"." },
    ],
    note: "Jewish tradition keeps the seventh day and defines Sabbath work in detail (the Mishnah lists 39 categories); the rabbinic courts made the death penalty here, as elsewhere, almost impossible to apply. Most Christians worship on Sunday and read the commandment through Jesus' sayings and Col 2:16; Seventh-day Adventists and Seventh Day Baptists keep Saturday.",
  },
  {
    id: "blasphemy",
    name: "Blasphemy",
    short: "Misusing or cursing the Name; the 'unforgivable' saying in the Gospels.",
    t: "The commandment on God's name forbids taking God's name \"in vain\", and Leviticus 24 tells of a man who cursed the Name. In the Gospels blasphemy is the charge brought against Jesus and later Stephen, and Jesus speaks of blasphemy against the Holy Spirit that \"shall not be forgiven\".",
    refs: [
      { ref: "exo 20:7", note: "\"Thou shalt not take the name of the LORD thy God in vain\"." },
      { ref: "lev 24:10-16", note: "The man who blasphemed the Name." },
      { ref: "mat 12:31-32", note: "Blasphemy against the Holy Ghost." },
      { ref: "mat 26:65", note: "The high priest: \"He hath spoken blasphemy\"." },
      { ref: "act 6:11", note: "The charge against Stephen." },
    ],
    note: "Christian interpreters differ on what the sin against the Holy Spirit is: many describe it as a settled, final refusal of God's grace rather than a single word, and say that a person afraid of having committed it has not.",
  },
  {
    id: "mercy",
    name: "Neglect of mercy",
    short: "The sin of what is left undone.",
    t: "Some of the sharpest judgments in the Gospels fall on what was not done. In the sheep and the goats, those on the left are not accused of any act, only of passing by the hungry, the stranger, the sick and the prisoner. James calls knowing the good and not doing it sin.",
    refs: [
      { ref: "mat 25:41-46", note: "\"Inasmuch as ye did it not to one of the least of these\"." },
      { ref: "luk 16:19-31", note: "The rich man and Lazarus at his gate." },
      { ref: "luk 10:30-37", note: "The priest and the Levite pass by on the other side." },
      { ref: "jas 4:17", note: "\"To him that knoweth to do good, and doeth it not, to him it is sin\"." },
      { ref: "1jn 3:17", note: "\"How dwelleth the love of God in him?\"" },
      { ref: "pro 21:13", note: "\"Whoso stoppeth his ears at the cry of the poor\"." },
    ],
  },
  {
    id: "speech",
    name: "Sins of speech",
    short: "The tongue: gossip, slander, cursing and careless words.",
    t: "Wisdom literature and James give the tongue great power: \"Death and life are in the power of the tongue\". Leviticus forbids going about as a talebearer, and Jewish tradition developed this into the laws of lashon hara, \"evil speech\", collected by the Chofetz Chaim (1873).",
    refs: [
      { ref: "jas 3:5-10", note: "\"Behold, how great a matter a little fire kindleth!\"" },
      { ref: "pro 18:21", note: "\"Death and life are in the power of the tongue\"." },
      { ref: "lev 19:16", note: "\"Thou shalt not go up and down as a talebearer\"." },
      { ref: "mat 12:36-37", note: "\"Every idle word\"." },
      { ref: "eph 4:29", note: "\"Let no corrupt communication proceed out of your mouth\"." },
      { ref: "psa 141:3", note: "\"Set a watch, O LORD, before my mouth\"." },
    ],
  },
];

/* ---------------- 3. by individual ---------------- */

export type Person = {
  id: string;
  name: string;
  testament: "OT" | "NT";
  ref: Ref;
  act: Line;
  outcome: Line;
  /** Repentance or restoration in the text; null when the text records none. */
  restored: Line | null;
  note?: string;
};

export const PEOPLE: Person[] = [
  {
    id: "adam",
    name: "Adam and Eve",
    testament: "OT",
    ref: "gen 3",
    act: { t: "They eat from the one tree they were told not to, then hide and blame: the man the woman, the woman the serpent.", refs: ["gen 3:6", "gen 3:12-13"] },
    outcome: { t: "Pain in childbirth, toil from the ground, return to dust, and exile from the garden.", refs: ["gen 3:16-19", "gen 3:23-24"] },
    restored: { t: "Before they leave, God clothes them in \"coats of skins\"; the promise of the woman's seed is read by many Christians as the first gospel. The Qur'an says Adam repented and was forgiven.", refs: ["gen 3:21", "gen 3:15", "q 2:37"] },
  },
  {
    id: "cain",
    name: "Cain",
    testament: "OT",
    ref: "gen 4",
    act: { t: "Warned that \"sin lieth at the door\", he kills his brother Abel in the field, then asks \"Am I my brother's keeper?\"", refs: ["gen 4:7", "gen 4:8-9"] },
    outcome: { t: "The ground is cursed to him; he becomes a fugitive and a vagabond.", refs: ["gen 4:11-12"] },
    restored: { t: "No repentance is recorded, but God answers his fear with a mark \"lest any finding him should kill him\". He builds a city and has a family line.", refs: ["gen 4:15", "gen 4:17"] },
  },
  {
    id: "flood",
    name: "The generation of the flood",
    testament: "OT",
    ref: "gen 6",
    act: { t: "\"Every imagination of the thoughts of his heart was only evil continually\"; the earth \"filled with violence\".", refs: ["gen 6:5", "gen 6:11-12"] },
    outcome: { t: "The flood: all flesh outside the ark perished.", refs: ["gen 7:21-23"] },
    restored: { t: "\"Noah found grace\"; afterwards God promises never again to destroy the earth by flood, while still saying the heart's imagination \"is evil from his youth\".", refs: ["gen 6:8", "gen 8:21-22", "gen 9:11"] },
  },
  {
    id: "babel",
    name: "Babel",
    testament: "OT",
    ref: "gen 11",
    act: { t: "\"Let us make us a name\": a tower to reach heaven, so as not to be scattered.", refs: ["gen 11:4"] },
    outcome: { t: "Their language is confounded and they are scattered over the earth.", refs: ["gen 11:7-9"] },
    restored: null,
    note: "Many Christian readers see Pentecost, where each hears the apostles \"in his own language\", as Babel reversed (Acts 2:6). Gen 12 follows at once with the call of Abram, through whom \"all families of the earth\" will be blessed.",
  },
  {
    id: "lotswife",
    name: "Lot's wife",
    testament: "OT",
    ref: "gen 19",
    act: { t: "Told \"look not behind thee\" as they flee Sodom, she looks back.", refs: ["gen 19:17", "gen 19:26"] },
    outcome: { t: "\"She became a pillar of salt\". Jesus later says, \"Remember Lot's wife\".", refs: ["gen 19:26", "luk 17:32"] },
    restored: null,
  },
  {
    id: "esau",
    name: "Esau's birthright",
    testament: "OT",
    ref: "gen 25",
    act: { t: "Hungry from the field, he sells his birthright to Jacob for bread and lentil stew: \"thus Esau despised his birthright\".", refs: ["gen 25:29-34"] },
    outcome: { t: "He later loses the blessing to Jacob's deception too, and weeps for it. Hebrews says he \"found no place of repentance, though he sought it carefully with tears\".", refs: ["gen 27:34-38", "heb 12:16-17"] },
    restored: { t: "Years later Esau runs to meet Jacob and embraces him: the brothers are reconciled, and Esau has prospered.", refs: ["gen 33:4", "gen 33:9"] },
    note: "Jacob's own deceit (Gen 27) is part of this story; many readers see his years with Laban, who deceives him in turn, as its echo.",
  },
  {
    id: "josephsbrothers",
    name: "Joseph's brothers",
    testament: "OT",
    ref: "gen 37",
    act: { t: "Out of envy they throw Joseph into a pit and sell him for twenty pieces of silver, then show their father his blood-dipped coat.", refs: ["gen 37:26-28", "gen 37:31-33"] },
    outcome: { t: "Years of grief for Jacob; in Egypt their guilt surfaces: \"We are verily guilty concerning our brother\".", refs: ["gen 37:34-35", "gen 42:21"] },
    restored: { t: "Judah offers himself in Benjamin's place; Joseph forgives them: \"ye thought evil against me; but God meant it unto good\".", refs: ["gen 44:33", "gen 45:4-5", "gen 50:20"] },
  },
  {
    id: "goldencalf",
    name: "The golden calf (Aaron)",
    testament: "OT",
    ref: "exo 32",
    act: { t: "While Moses is on the mountain, Aaron makes a calf of the people's gold; asked why, he says the gold went into the fire \"and there came out this calf\".", refs: ["exo 32:4", "exo 32:21-24"] },
    outcome: { t: "Moses breaks the tablets; about three thousand die by the Levites' swords, and a plague follows.", refs: ["exo 32:19", "exo 32:28", "exo 32:35"] },
    restored: { t: "Moses intercedes, even asking to be blotted out in their place; God proclaims his name, \"merciful and gracious\", and renews the covenant with new tablets. Aaron remains high priest.", refs: ["exo 32:30-32", "exo 34:6-7", "exo 34:10"] },
  },
  {
    id: "nadab",
    name: "Nadab and Abihu",
    testament: "OT",
    ref: "lev 10",
    act: { t: "Aaron's sons offer \"strange fire before the LORD, which he commanded them not\".", refs: ["lev 10:1"] },
    outcome: { t: "Fire from the LORD devours them; \"Aaron held his peace\".", refs: ["lev 10:2-3"] },
    restored: null,
    note: "What exactly the \"strange fire\" was is not said. Rabbinic readers offered several explanations, one linking it to the ban on priests drinking wine that follows at once (Lev 10:9).",
  },
  {
    id: "korah",
    name: "Korah",
    testament: "OT",
    ref: "num 16",
    act: { t: "Korah, Dathan and Abiram and 250 leaders challenge Moses and Aaron: \"Ye take too much upon you\".", refs: ["num 16:1-3"] },
    outcome: { t: "The earth opens and swallows them; fire consumes the 250 offering incense.", refs: ["num 16:31-35"] },
    restored: { t: "\"Notwithstanding the children of Korah died not\": their descendants became temple singers, named in the titles of Psalm 42, Psalms 44-49 and others (Psalm 43 has no title).", refs: ["num 26:11", "psa 42:1"] },
  },
  {
    id: "meribah",
    name: "Moses at Meribah",
    testament: "OT",
    ref: "num 20",
    act: { t: "Told to speak to the rock, Moses says \"must we fetch you water\" and strikes it twice.", refs: ["num 20:8-11"] },
    outcome: { t: "\"Because ye believed me not, to sanctify me ... ye shall not bring this congregation into the land\".", refs: ["num 20:12"] },
    restored: { t: "He sees the land from Mount Nebo before he dies; the text says \"he buried him\", usually read as God. In the Gospels he appears with Elijah at the transfiguration.", refs: ["deu 34:4-6", "mat 17:3"] },
  },
  {
    id: "achan",
    name: "Achan",
    testament: "OT",
    ref: "jos 7",
    act: { t: "At Jericho he takes a Babylonish garment, silver and gold from what was devoted to God, and hides them in his tent.", refs: ["jos 7:1", "jos 7:20-21"] },
    outcome: { t: "Israel is defeated at Ai. Achan confesses, and he and his household are stoned in the valley of Achor (\"trouble\").", refs: ["jos 7:4-5", "jos 7:24-26"] },
    restored: { t: "Not for Achan, but Hosea later promises \"the valley of Achor for a door of hope\".", refs: ["hos 2:15"] },
    note: "That his household died with him sits uneasily beside Deut 24:16; readers have explained it in different ways, and some read the text as saying they shared in the hiding.",
  },
  {
    id: "elisons",
    name: "Eli's sons",
    testament: "OT",
    ref: "1sa 2",
    act: { t: "Hophni and Phinehas, priests, take the best of the sacrifices by force and lie with the women at the tabernacle door; Eli rebukes them weakly.", refs: ["1sa 2:12-17", "1sa 2:22-25"] },
    outcome: { t: "God tells Samuel that Eli \"restrained them not\". Both sons die in battle, the ark is taken, and Eli dies at the news.", refs: ["1sa 3:13", "1sa 4:11", "1sa 4:18"] },
    restored: null,
  },
  {
    id: "saul",
    name: "Saul's disobedience",
    testament: "OT",
    ref: "1sa 15",
    act: { t: "Sent against Amalek, he spares king Agag and the best of the flocks, saying they are for sacrifice.", refs: ["1sa 15:9", "1sa 15:15"] },
    outcome: { t: "\"To obey is better than sacrifice\"; the kingdom is torn from him. He dies on Mount Gilboa.", refs: ["1sa 15:22-23", "1sa 15:28", "1sa 31:4"] },
    restored: null,
    note: "Saul does say \"I have sinned\" (1 Sam 15:24), but asks to be honoured before the elders (15:30); readers often contrast this with David's confession. The command to destroy Amalek is itself among the passages modern readers find most troubling, and Jewish and Christian interpreters handle it in different ways.",
  },
  {
    id: "david",
    name: "David and Bathsheba",
    testament: "OT",
    ref: "2sa 11",
    act: { t: "David takes Bathsheba, Uriah's wife, and when she is pregnant arranges Uriah's death in battle.", refs: ["2sa 11:2-4", "2sa 11:14-17"] },
    outcome: { t: "Nathan's parable: \"Thou art the man\". The sword will not leave his house, and the child dies.", refs: ["2sa 12:7", "2sa 12:10", "2sa 12:18"] },
    restored: { t: "\"I have sinned against the LORD\" and Nathan answers \"The LORD also hath put away thy sin\". Psalm 51 is titled as his prayer from this time. Solomon is born to Bathsheba.", refs: ["2sa 12:13", "psa 51:1-4", "2sa 12:24"] },
  },
  {
    id: "solomon",
    name: "Solomon's turning",
    testament: "OT",
    ref: "1ki 11",
    act: { t: "In old age his many wives \"turned away his heart after other gods\", and he builds shrines for them.", refs: ["1ki 11:3-8"] },
    outcome: { t: "The kingdom will be torn from his son, except one tribe kept for David's sake.", refs: ["1ki 11:11-13", "1ki 11:31-32"] },
    restored: null,
    note: "Kings records no repentance. Some Jewish and Christian readers have taken Ecclesiastes as Solomon's reflection late in life, but the text of Kings does not say so.",
  },
  {
    id: "jeroboam",
    name: "Jeroboam",
    testament: "OT",
    ref: "1ki 12",
    act: { t: "To keep the northern tribes from going to Jerusalem, he sets up golden calves at Bethel and Dan: \"behold thy gods, O Israel\".", refs: ["1ki 12:28-30"] },
    outcome: { t: "His house is cut off. For two centuries Kings judges northern kings by whether they walked in \"the sins of Jeroboam ... who made Israel to sin\".", refs: ["1ki 14:10-11", "1ki 15:29-30", "2ki 17:21-22"] },
    restored: null,
  },
  {
    id: "ahab",
    name: "Ahab and Jezebel",
    testament: "OT",
    ref: "1ki 21",
    act: { t: "Ahab covets Naboth's vineyard; Jezebel has Naboth accused by false witnesses and stoned, and Ahab takes the vineyard.", refs: ["1ki 21:2-4", "1ki 21:8-16"] },
    outcome: { t: "Elijah: \"in the place where dogs licked the blood of Naboth shall dogs lick thy blood\". Ahab dies in battle; Jezebel is thrown from a window.", refs: ["1ki 21:19", "1ki 22:37-38", "2ki 9:33-36"] },
    restored: { t: "Ahab tears his clothes, fasts and goes softly; God tells Elijah the disaster will not come in his days.", refs: ["1ki 21:27-29"] },
  },
  {
    id: "manasseh",
    name: "Manasseh",
    testament: "OT",
    ref: "2ch 33",
    act: { t: "The longest reign in Judah, and in Kings the worst: altars to Baal in the temple, his son passed through fire, \"innocent blood very much\".", refs: ["2ki 21:2-6", "2ki 21:16"] },
    outcome: { t: "Chronicles says he was taken to Babylon in fetters. Kings names his sins as a cause of Judah's later exile.", refs: ["2ch 33:11", "2ki 24:3-4"] },
    restored: { t: "In affliction \"he besought the LORD ... and humbled himself greatly\"; God brought him back to Jerusalem, and he removed the foreign gods.", refs: ["2ch 33:12-13", "2ch 33:15-16"] },
    note: "Kings does not mention his repentance; Chronicles does. A later prayer in his name, the Prayer of Manasseh, is in some Orthodox Bibles and the Apocrypha.",
  },
  {
    id: "jonah",
    name: "Jonah",
    testament: "OT",
    ref: "jon 1",
    act: { t: "Sent to Nineveh, he flees toward Tarshish; later he is angry that God spares the city.", refs: ["jon 1:3", "jon 4:1-3"] },
    outcome: { t: "The storm, the sailors, and three days in the great fish.", refs: ["jon 1:4", "jon 1:17"] },
    restored: { t: "He prays from the fish and is sent a second time. Nineveh repents and is spared. The book ends with God's question to Jonah, unanswered.", refs: ["jon 2:1-10", "jon 3:1-3", "jon 3:10", "jon 4:10-11"] },
  },
  {
    id: "gehazi",
    name: "Gehazi",
    testament: "OT",
    ref: "2ki 5",
    act: { t: "After Elisha refuses Naaman's gifts, his servant runs after Naaman, takes silver and clothing in Elisha's name, and lies about it.", refs: ["2ki 5:20-25"] },
    outcome: { t: "\"The leprosy therefore of Naaman shall cleave unto thee\".", refs: ["2ki 5:26-27"] },
    restored: null,
    note: "Gehazi appears again telling the king of Elisha's great deeds (2 Kgs 8:4-5); the text does not say whether that comes before or after.",
  },
  {
    id: "uzziah",
    name: "Uzziah",
    testament: "OT",
    ref: "2ch 26",
    act: { t: "A strong king whose \"heart was lifted up\": he enters the temple to burn incense, a priest's task, and rages at the priests who stop him.", refs: ["2ch 26:16-19"] },
    outcome: { t: "Leprosy breaks out on his forehead; he lives apart in a separate house until his death.", refs: ["2ch 26:19-21"] },
    restored: null,
    note: "Isaiah's vision is dated \"in the year that king Uzziah died\" (Isa 6:1).",
  },
  {
    id: "ananias",
    name: "Ananias and Sapphira",
    testament: "NT",
    ref: "act 5",
    act: { t: "They sell land and keep back part of the price while presenting it as the whole.", refs: ["act 5:1-2"] },
    outcome: { t: "Peter: \"thou hast not lied unto men, but unto God\". Each falls dead.", refs: ["act 5:3-5", "act 5:9-10"] },
    restored: null,
    note: "Peter says the land and the money were theirs to keep (5:4): the wrong in the text is the lie, not the keeping.",
  },
  {
    id: "judas",
    name: "Judas",
    testament: "NT",
    ref: "mat 26",
    act: { t: "He agrees to betray Jesus for thirty pieces of silver and identifies him with a kiss.", refs: ["mat 26:14-16", "mat 26:47-49"] },
    outcome: { t: "He brings back the silver, saying \"I have sinned in that I have betrayed the innocent blood\", and hangs himself. Acts gives a different account of his death.", refs: ["mat 27:3-5", "act 1:18"] },
    restored: null,
    note: "Matthew says he \"repented himself\"; the Greek is metamelomai (regret), not the usual metanoeo, and readers have weighed that difference. How the two accounts of his death fit together is discussed by interpreters.",
  },
  {
    id: "peter",
    name: "Peter's denial",
    testament: "NT",
    ref: "luk 22",
    act: { t: "Three times in the high priest's courtyard he denies knowing Jesus, as he had been told he would.", refs: ["luk 22:54-60", "mat 26:69-74"] },
    outcome: { t: "\"The Lord turned, and looked upon Peter\"; he goes out and weeps bitterly.", refs: ["luk 22:61-62"] },
    restored: { t: "After the resurrection, by a charcoal fire again, Jesus asks him three times \"lovest thou me?\" and three times says \"Feed my sheep\". Jesus had already prayed for him: \"when thou art converted, strengthen thy brethren\".", refs: ["jhn 21:15-17", "luk 22:31-32", "jhn 18:18", "jhn 21:9"] },
  },
];

/* ---------------- 4. laws and decrees ---------------- */

export type Law = { id: string; name: string; t: string; refs: Ref[]; views?: View[] };

export const LAWS: Law[] = [
  {
    id: "ten",
    name: "The Ten Commandments",
    t: "Given twice, at Sinai and on the plains of Moab, with one difference in the Sabbath's reason (creation in Exodus, the Exodus in Deuteronomy). The Hebrew calls them \"the ten words\".",
    refs: ["exo 20:1-17", "deu 5:6-21", "exo 34:28"],
    views: [
      { who: "Jewish tradition", t: "Counts \"I am the LORD thy God\" as the first word, and the two image and other-gods commands as the second." },
      { who: "Catholic and Lutheran", t: "Follow Augustine: other gods and images are one commandment, and coveting is split into two (wife; goods)." },
      { who: "Orthodox and most Protestant churches", t: "Count other gods and images as two, and coveting as one." },
    ],
  },
  {
    id: "holiness",
    name: "The Holiness Code",
    t: "Scholars' name (from August Klostermann, 1877) for Leviticus 17-26, held together by its refrain \"Ye shall be holy: for I the LORD your God am holy\". It joins ritual and ethics on the same page: sacrifice and blood, forbidden unions, gleanings for the poor, honest weights, the stranger, and \"thou shalt love thy neighbour as thyself\".",
    refs: ["lev 17-26", "lev 19:2", "lev 19:9-10", "lev 19:18", "lev 19:33-34"],
  },
  {
    id: "penalties",
    name: "The penalties in Torah law",
    t: "The Torah names death for a number of offences, including murder, striking or cursing a parent, kidnapping, adultery, blasphemy, idolatry and Sabbath-breaking; it also requires two or three witnesses, and its \"eye for eye\" sets a limit on retaliation.",
    refs: ["exo 21:12-17", "lev 20:10", "lev 24:16", "deu 17:6", "deu 19:15", "exo 21:23-25"],
    views: [
      { who: "Rabbinic law (Mishnah and Talmud)", t: "Required two eyewitnesses and a warning given just before the act, and the accused's acknowledgement of it, which made capital cases very rare. The Mishnah (Makkot 1:10) records that a court that executed once in seven years was called destructive; Rabbi Eleazar ben Azariah said once in seventy; Rabbi Tarfon and Rabbi Akiva said that had they sat on the court no one would ever have been put to death. Rabban Shimon ben Gamliel answered that they would then have multiplied murderers in Israel." },
      { who: "Rabbinic law", t: "Reads \"eye for eye\" as monetary compensation for the injury (Talmud, Bava Kamma 83b-84a). The Talmud also records that the Sanhedrin stopped judging capital cases forty years before the Temple fell." },
      { who: "Christian readers", t: "Have often read Jesus' \"resist not evil\" (Matt 5:38-39) and \"He that is without sin among you, let him first cast a stone\" (John 8:7) alongside these laws. Churches have long differed on capital punishment; the Catholic Catechism was revised in 2018 to call it \"inadmissible\".", refs: ["mat 5:38-39", "jhn 8:7"] },
    ],
  },
  {
    id: "refuge",
    name: "The cities of refuge",
    t: "Six cities where one who killed \"unawares\" could flee from the avenger of blood. The congregation judges whether it was murder; the manslayer stays in the city until the death of the high priest, then may go home.",
    refs: ["num 35:9-15", "num 35:22-28", "deu 19:1-13", "jos 20:1-9"],
  },
  {
    id: "intent",
    name: "Unintentional and intentional sin",
    t: "The sacrificial laws are written for sin \"through ignorance\" (Hebrew bishgagah, by mistake), for priest, people, ruler and individual. Numbers 15 sets against this the one who acts \"presumptuously\", literally \"with a high hand\". The Psalms pray for both: cleansing from secret faults, and being kept from presumptuous sins.",
    refs: ["lev 4:2", "lev 4:27-28", "num 15:27-31", "psa 19:12-13"],
    views: [
      { who: "In the New Testament", t: "Jesus prays \"Father, forgive them; for they know not what they do\"; Paul says he obtained mercy \"because I did it ignorantly\".", refs: ["luk 23:34", "1ti 1:13"] },
    ],
  },
  {
    id: "confession",
    name: "Confession and restitution",
    t: "Several laws require the wrongdoer to confess and to repay what was taken plus a fifth before the offering is made: making things right with the person comes with making things right with God. (My suggestion.)",
    refs: ["lev 5:5-6", "lev 6:4-7", "num 5:6-7"],
  },
];

/* ---------------- 5. covenants and sin ---------------- */

export const COVENANT_LINES: Line[] = [
  { t: "Leviticus 26: blessings for keeping the covenant (rain, peace, \"I will walk among you\"), then curses rising in sevens, ending in exile. It closes with a way back: if they confess their iniquity, \"then will I remember my covenant with Jacob\".", refs: ["lev 26:3-13", "lev 26:14-39", "lev 26:40-45"] },
  { t: "Deuteronomy 28: fourteen verses of blessing and fifty-four of curses, the last of them scattering \"among all people\". Deuteronomy 30 promises return when Israel turns back, and sets the choice: \"I have set before you life and death\".", refs: ["deu 28:1-14", "deu 28:15-68", "deu 30:1-6", "deu 30:19"] },
  { t: "The exile as covenant consequence: Kings explains the fall of Samaria by the broken covenant, and Chronicles the fall of Jerusalem. Jeremiah says \"they have broken my covenant\"; Daniel's prayer says \"the curse is poured upon us ... that is written in the law of Moses\".", refs: ["2ki 17:7-23", "2ch 36:15-21", "jer 11:10-11", "dan 9:11"] },
  { t: "Jewish liturgy carries the same reading: the festival prayers say \"because of our sins we were exiled from our land\" (umipnei chata'einu)." },
  { t: "The new covenant's centre is forgiveness: \"I will forgive their iniquity, and I will remember their sin no more\". Ezekiel adds a new heart and spirit. At the Last Supper Jesus calls the cup \"my blood of the new testament ... for the remission of sins\", and Hebrews quotes Jeremiah twice.", refs: ["jer 31:31-34", "ezk 36:25-27", "mat 26:28", "heb 10:16-17"] },
];

/* ---------------- 6. atonement, repentance, forgiveness ---------------- */

export const ATONEMENT: Row[] = [
  { name: "The sin offering (chattat)", t: "For unintentional sin, scaled to who sinned: a bull for the anointed priest or the whole congregation, a goat for a ruler, a female goat or lamb for one of the people, and for the poor two birds or even flour.", refs: ["lev 4:3", "lev 4:22-23", "lev 4:27-28", "lev 5:7", "lev 5:11"] },
  { name: "The guilt offering (asham)", t: "For trespass against holy things or against a neighbour (fraud, theft, a false oath): a ram, with restitution plus a fifth. In the KJV this runs to Lev 6:7; in Hebrew Bibles Lev 6:1-7 is 5:20-26.", refs: ["lev 5:14-19", "lev 6:1-7"] },
  { name: "The Day of Atonement", t: "Once a year the high priest enters the holy of holies with blood. Two goats: one is offered, and on the other he confesses \"all the iniquities ... and all their transgressions in all their sins\" (all three words) and sends it into the wilderness \"for Azazel\" (KJV \"scapegoat\"). \"Ye shall afflict your souls\": a day of fasting.", refs: ["lev 16:8-10", "lev 16:21-22", "lev 16:29-30", "lev 23:27-28"] },
  { name: "Teshuvah in the prophets", t: "\"Turn yourselves, and live\": Ezekiel 18 says a wicked man who turns will live and his transgressions \"shall not be mentioned unto him\". Joel: \"rend your heart, and not your garments\". Hosea: \"take with you words\".", refs: ["ezk 18:21-23", "ezk 18:30-32", "jol 2:12-13", "hos 14:1-2", "isa 1:18"] },
  { name: "Psalm 51", t: "Titled as David's prayer after Nathan came to him. It uses all three Hebrew words in its first verses, asks \"Create in me a clean heart\", and says the sacrifice God wants is \"a broken and a contrite heart\".", refs: ["psa 51:1-4", "psa 51:10", "psa 51:16-17"] },
  { name: "In the New Testament", t: "\"All have sinned, and come short of the glory of God; being justified freely by his grace\". \"If we confess our sins, he is faithful and just to forgive us\". Luke 15's three parables (the lost sheep, the lost coin, the lost son) end each time in rejoicing; the father sees his son \"a great way off\" and runs.", refs: ["rom 3:23-24", "1jn 1:9", "luk 15:4-7", "luk 15:20-24", "mat 6:14-15"] },
];

export const RESPONSIBILITY: { title: string; t: string; refs: Ref[] }[] = [
  { title: "Personal responsibility", t: "\"The son shall not bear the iniquity of the father\"; the law forbids putting children to death for their fathers' sins, and Amaziah is said to have kept it. Jeremiah retires the proverb about sour grapes.", refs: ["ezk 18:20", "deu 24:16", "2ki 14:6", "jer 31:29-30"] },
  { title: "Generational language", t: "\"Visiting the iniquity of the fathers upon the children unto the third and fourth generation of them that hate me\", followed by mercy \"unto thousands\". The disciples ask whether a blind man or his parents sinned; Jesus says neither.", refs: ["exo 20:5-6", "exo 34:7", "num 14:18", "jhn 9:2-3"] },
  { title: "How readers hold them together", t: "Targum Onkelos on Ex 20:5, and the Talmud (Berakhot 7a, working from the same phrase in Ex 34:7), read this phrase as applying when the children continue in their fathers' ways. Many interpreters, Jewish and Christian, speak of consequences that pass down rather than guilt that does. Some scholars see a development within the Bible itself, with Ezekiel and Jeremiah answering a proverb of their time.", refs: ["ezk 18:2-4"] },
];

/* ---------------- 7. traditions ---------------- */

export type Tradition = { name: string; views: View[] };

export const TRADITIONS: Tradition[] = [
  {
    name: "Jewish",
    views: [
      { who: "Two inclinations", t: "Rabbinic teaching speaks of the yetzer hara (the inclination to evil) and the yetzer hatov (to good), drawing on the word yetzer, \"imagination\", in Gen 6:5 and 8:21. The yetzer hara is not simply bad: a midrash (Genesis Rabbah 9:7) says that without it no one would build a house, marry or have children. Each person has both and is free to choose.", refs: ["gen 6:5", "gen 8:21", "deu 30:19"] },
      { who: "No inherited guilt", t: "Judaism does not teach original sin in the Augustinian sense; death and hardship entered with Adam, but each person answers for their own deeds (Ezek 18)." },
      { who: "Teshuvah", t: "Returning is always possible. Maimonides (Laws of Repentance 2) describes it as leaving the sin, resolving in the heart not to do it again, regret, and confession, and says full repentance is shown when one meets the same situation and does not do it again." },
      { who: "Yom Kippur", t: "The Day of Atonement atones for sins between a person and God; for wrongs against another person, the Mishnah (Yoma 8:9) says the day does not atone until one has made peace with them. The Talmud (Yoma 36b) reads chet, avon and pesha as the unwitting, the deliberate and the rebellious." },
    ],
  },
  {
    name: "Catholic",
    views: [
      { who: "Original sin", t: "Following Augustine and the Council of Trent (1546), all inherit from Adam a fallen state, \"a sin contracted and not committed\" (Catechism 404), taken away in baptism, though an inclination to sin (concupiscence) remains.", refs: ["rom 5:12", "psa 51:5"] },
      { who: "Mortal and venial sin", t: "Drawing on 1 John 5:16-17, the Church distinguishes mortal sin (grave matter, full knowledge and deliberate consent, Catechism 1857) from venial sin. Mortal sin is ordinarily forgiven in the sacrament of reconciliation (confession).", refs: ["1jn 5:16-17", "jhn 20:22-23"] },
    ],
  },
  {
    name: "Orthodox",
    views: [
      { who: "Ancestral sin", t: "Many Orthodox theologians prefer \"ancestral sin\": all inherit mortality and corruption from Adam, but not his personal guilt. They often note that Rom 5:12's \"for that all have sinned\" was read in Latin as \"in whom all sinned\", which shaped the Western view.", refs: ["rom 5:12"] },
      { who: "Sin as sickness; theosis", t: "Sin is often described as an illness needing healing more than a crime needing a verdict, and salvation as theosis, becoming \"partakers of the divine nature\". Athanasius: God became man \"that we might be made god\" (On the Incarnation 54).", refs: ["2pe 1:4"] },
    ],
  },
  {
    name: "Protestant",
    views: [
      { who: "Lutheran and Reformed", t: "Luther and Calvin taught that sin affects every part of a person, so that no one can turn to God unaided; later Calvinists called this total depravity (one of the five points of the Synod of Dort, 1618-19). Luther described the believer as \"at once righteous and a sinner\" (simul justus et peccator).", refs: ["rom 3:10-12", "eph 2:1-5"] },
      { who: "Arminian and Wesleyan", t: "The Remonstrants (1610) and later John Wesley also held that humans are fallen, but taught that God's prevenient grace, given to all, frees the will to accept or resist him.", refs: ["jhn 1:9", "tit 2:11"] },
    ],
  },
  {
    name: "Islamic",
    views: [
      { who: "No inherited sin", t: "Adam and his wife both ate and both repented: \"Our Lord! We have wronged ourselves\". God accepted Adam's repentance, and \"no burdened soul can bear another's burden\". Humans are born in the original nature (fitra).", refs: ["q 7:23", "q 2:37", "q 20:122", "q 35:18", "q 6:164", "q 53:38"] },
      { who: "Tawba (repentance)", t: "\"Turn unto Allah in sincere repentance\", and \"despair not of the mercy of Allah, Who forgiveth all sins\". Scholars distinguish major sins (kaba'ir) from small faults, and treat associating partners with God (shirk) as the gravest.", refs: ["q 66:8", "q 39:53", "q 4:31", "q 4:48"] },
    ],
  },
];

/* ---------------- 8. suggestions ---------------- */

export const DEADLY = {
  intro:
    "The seven deadly sins are a later Christian list, not a biblical one. The monk Evagrius of Pontus (4th century) wrote of eight \"evil thoughts\": gluttony, lust, avarice, sadness, anger, acedia (listlessness), vainglory and pride. John Cassian brought them to the West, and Pope Gregory the Great (Moralia on Job, late 6th century) reshaped them as seven with pride as their root. The familiar seven settled in the Middle Ages.",
  seven: [
    { name: "Pride", note: "Gregory's \"queen\" of the vices, the root of the others." },
    { name: "Greed (avarice)", note: "Love of money and possessions." },
    { name: "Lust", note: "Disordered desire." },
    { name: "Envy", note: "Sorrow at another's good (added by Gregory)." },
    { name: "Gluttony", note: "Excess in food and drink." },
    { name: "Wrath (anger)", note: "Anger that seeks harm." },
    { name: "Sloth (acedia)", note: "Spiritual listlessness more than laziness. Gregory kept \"sadness\" on his list; acedia took its place in later medieval lists." },
  ],
  proverbs: [
    "A proud look",
    "A lying tongue",
    "Hands that shed innocent blood",
    "An heart that deviseth wicked imaginations",
    "Feet that be swift in running to mischief",
    "A false witness that speaketh lies",
    "He that soweth discord among brethren",
  ],
  proverbsRef: "pro 6:16-19",
  note: "The Proverbs list is about actions toward others: three of its seven are about speech (a lying tongue, false witness, sowing discord), and it ends with discord among brothers. The later list is about inner dispositions. Pride heads both.",
};

/** A failure and the mercy that met it, side by side. */
export const PAIRS: { sin: Line; mercy: Line }[] = [
  { sin: { t: "Adam and Eve hide among the trees.", refs: ["gen 3:8"] }, mercy: { t: "\"Where art thou?\", then coats of skins.", refs: ["gen 3:9", "gen 3:21"] } },
  { sin: { t: "Cain kills his brother.", refs: ["gen 4:8"] }, mercy: { t: "A mark so that no one kills him.", refs: ["gen 4:15"] } },
  { sin: { t: "The golden calf.", refs: ["exo 32:4"] }, mercy: { t: "\"The LORD, The LORD God, merciful and gracious\".", refs: ["exo 34:6-7"] } },
  { sin: { t: "David and Uriah.", refs: ["2sa 11:15"] }, mercy: { t: "\"The LORD also hath put away thy sin\".", refs: ["2sa 12:13"] } },
  { sin: { t: "Manasseh fills Jerusalem with innocent blood.", refs: ["2ki 21:16"] }, mercy: { t: "\"He was intreated of him\" and brought home.", refs: ["2ch 33:13"] } },
  { sin: { t: "Nineveh's \"evil way\".", refs: ["jon 3:8"] }, mercy: { t: "\"God repented of the evil\"; \"should not I spare Nineveh?\"", refs: ["jon 3:10", "jon 4:11"] } },
  { sin: { t: "The younger son wastes everything.", refs: ["luk 15:13"] }, mercy: { t: "His father runs, \"and fell on his neck, and kissed him\".", refs: ["luk 15:20"] } },
  { sin: { t: "Zacchaeus the chief tax collector.", refs: ["luk 19:2"] }, mercy: { t: "\"This day is salvation come to this house\".", refs: ["luk 19:9"] } },
  { sin: { t: "Peter denies him three times.", refs: ["luk 22:61"] }, mercy: { t: "Three times, \"Feed my sheep\".", refs: ["jhn 21:15-17"] } },
  { sin: { t: "A thief on a cross.", refs: ["luk 23:39-41"] }, mercy: { t: "\"To day shalt thou be with me in paradise\".", refs: ["luk 23:43"] } },
  { sin: { t: "Paul: \"a blasphemer, and a persecutor\".", refs: ["1ti 1:13"] }, mercy: { t: "\"Christ Jesus came into the world to save sinners; of whom I am chief\".", refs: ["1ti 1:15"] } },
];

/** The sin-to-restoration arc: five stages; a stage the text does not record is null. */
export const STAGES = ["The act", "Confronted", "Consequence", "Turning", "Restored"] as const;
export type Arc = { id: string; name: string; steps: ({ label: string; ref: Ref } | null)[]; note: string };

export const ARCS: Arc[] = [
  {
    id: "david",
    name: "David",
    steps: [
      { label: "Bathsheba, Uriah", ref: "2sa 11:4" },
      { label: "\"Thou art the man\"", ref: "2sa 12:7" },
      { label: "The child dies", ref: "2sa 12:18" },
      { label: "\"I have sinned\"", ref: "2sa 12:13" },
      { label: "Solomon born", ref: "2sa 12:24" },
    ],
    note: "Confession and forgiveness come before the consequence, which still follows: the arc is not a straight line.",
  },
  {
    id: "peter",
    name: "Peter",
    steps: [
      { label: "Three denials", ref: "luk 22:57" },
      { label: "The Lord looks", ref: "luk 22:61" },
      { label: "Weeps bitterly", ref: "luk 22:62" },
      { label: "Runs to the tomb", ref: "luk 24:12" },
      { label: "\"Feed my sheep\"", ref: "jhn 21:17" },
    ],
    note: "Three denials answered by three questions.",
  },
  {
    id: "manasseh",
    name: "Manasseh",
    steps: [
      { label: "Idols, innocent blood", ref: "2ki 21:16" },
      { label: "Prophets warn", ref: "2ki 21:10" },
      { label: "Taken in fetters", ref: "2ch 33:11" },
      { label: "Humbled himself", ref: "2ch 33:12" },
      { label: "Brought home", ref: "2ch 33:13" },
    ],
    note: "The full arc is in Chronicles; Kings stops after the third stage.",
  },
  {
    id: "jonah",
    name: "Jonah",
    steps: [
      { label: "Flees to Tarshish", ref: "jon 1:3" },
      { label: "The storm", ref: "jon 1:4" },
      { label: "The great fish", ref: "jon 1:17" },
      { label: "Prays", ref: "jon 2:1" },
      { label: "Sent again", ref: "jon 3:1" },
    ],
    note: "Then he is angry at Nineveh's mercy, and the book ends on a question.",
  },
  {
    id: "son",
    name: "The lost son",
    steps: [
      { label: "Wastes his share", ref: "luk 15:13" },
      { label: "Famine", ref: "luk 15:14" },
      { label: "Feeding swine", ref: "luk 15:15" },
      { label: "\"He came to himself\"", ref: "luk 15:17" },
      { label: "The father runs", ref: "luk 15:20" },
    ],
    note: "Here no one confronts him: hunger does. The elder brother's story is left open.",
  },
  {
    id: "saul",
    name: "Saul",
    steps: [
      { label: "Spares Agag", ref: "1sa 15:9" },
      { label: "Samuel confronts", ref: "1sa 15:14" },
      { label: "Rejected as king", ref: "1sa 15:23" },
      { label: "\"I have sinned\"", ref: "1sa 15:24" },
      null,
    ],
    note: "For contrast: a confession, but the text records no restoration.",
  },
];

export const QUESTIONS: string[] = [
  "Hebrew has several words for sin: missing the mark, twistedness that weighs on you, and rebellion. What does each picture add that the single English word loses?",
  "Exodus 20:5 speaks of iniquity visited on the third and fourth generation; Ezekiel 18:20 says the son shall not bear the father's iniquity. How have readers held these together?",
  "Why might the Bible tell the failures of its central figures (Moses, David, Peter) so openly?",
  "In the narratives, which comes first, the consequence or the mercy? Compare Cain, David and Peter.",
  "The prophets put injustice to the poor beside idolatry. Why might they pair the two?",
  "Torah law separates unintentional from intentional wrongs, and the rabbis made its capital penalties very hard to apply. What does that suggest about how law and mercy relate?",
  "Judaism, Christianity and Islam all read Adam's story and reach different views of inherited sin. Which details in Genesis 3 and in Qur'an 2 and 7 does each lean on?",
  "Compare the seven deadly sins with Proverbs 6:16-19. What does each list care about most?",
];
