/**
 * Parables and teaching stories: research for the private lab (my brother, Nov 30: "all of Jesus' parables plus
 * Nathan's parable and the Old Testament fables (Jotham's trees), sorted by theme."). Read by
 * src/components/parables-view.tsx.
 *
 * A reference is a short string: "mat 13:3-9", "luk 15", "2sa 12:1-7". Book ids are the site's own
 * (data/catalog.json). Every reference and every quoted phrase was checked against the KJV on disk on Nov 30. Views are
 * attributed to the readers who hold them, never ranked. Gospel of Thomas numbers are its logia (sayings): it is not
 * part of the Bible, and is given only for comparison.
 */
import { readHref, type BookRef } from "./catalog";

export type Ref = string;
/** A line of text with the passages it leans on. */
export type Line = { t: string; refs?: Ref[] };
export type View = { who: string; t: string; refs?: Ref[] };

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", lev: "Lev", num: "Num", deu: "Deut", jdg: "Judg", "1sa": "1 Sam", "2sa": "2 Sam", "1ki": "1 Kgs",
  "2ki": "2 Kgs", "2ch": "2 Chr", heb: "Heb", psa: "Ps", pro: "Prov", ecc: "Eccl", isa: "Isa", jer: "Jer", ezk: "Ezek", hos: "Hos",
  mat: "Matt", mrk: "Mark", luk: "Luke", jhn: "John", act: "Acts", "2pe": "2 Pet",
};

export type Parsed = { book: string; chapter: number; verse?: number; endChapter?: number; endVerse?: number };

/** "mat 13:3-9" → its parts; null if it isn't shaped like a reference. Throws on an unknown book id, so a typo can't hide as a dead link. */
export function parseRef(ref: Ref): Parsed | null {
  const m = /^([0-9a-z]+) (\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$/.exec(ref);
  if (!m) return null;
  if (!ABBR[m[1]]) throw new Error(`parables.ts: unknown book id "${m[1]}" in "${ref}"`);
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

/** "Matt 13:3-9". */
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

/* ---------------- Jesus' parables ---------------- */

export type GroupId = "kingdom" | "lost" | "grace" | "prayer" | "wealth" | "ready" | "neighbour" | "judgment" | "hearing";

export const GROUPS: { id: GroupId; name: string; intro: string }[] = [
  { id: "kingdom", name: "The kingdom", intro: "\"The kingdom of heaven is like…\": small beginnings, hidden growth, great worth, and a sorting at the end. Most of these are gathered in Matthew 13 and Mark 4." },
  { id: "lost", name: "The lost and found", intro: "Luke 15: three stories told together, because the Pharisees and scribes murmured that Jesus \"receiveth sinners, and eateth with them\" (Luke 15:2)." },
  { id: "grace", name: "Forgiveness and grace", intro: "Debts cancelled, wages that are not earned, and what a forgiven person owes to others." },
  { id: "prayer", name: "Prayer", intro: "Three stories, all in Luke: keep asking, don't lose heart, and come humbly." },
  { id: "wealth", name: "Wealth", intro: "Money and what it does to the heart. All three are in Luke, the Gospel that says the most about the rich and the poor." },
  { id: "ready", name: "Readiness", intro: "Most of these come from Jesus' last teaching on the Mount of Olives (Matthew 24-25): the master will return, so be found faithful." },
  { id: "neighbour", name: "Neighbour and humility", intro: "Who is my neighbour, what is done to \"the least of these\", and where to sit at the feast." },
  { id: "judgment", name: "Judgment and rejection", intro: "Many of these were told in Jerusalem in the last week, to the temple's leaders, and some of the hearers \"perceived that he spake of them\" (Matt 21:45)." },
  { id: "hearing", name: "Hearing, doing and counting the cost", intro: "Short pictures about how to listen and what following costs. Some lists count these as parables, some as sayings." },
];

export type Parable = {
  id: string;
  title: string;
  group: GroupId;
  /** The Gospel passages: each column is a list because a few sayings appear twice in one Gospel. */
  mat?: Ref[];
  mrk?: Ref[];
  luk?: Ref[];
  /** Gospel of Thomas logion numbers and a note (not a Bible text; given for comparison). */
  thomas?: string;
  /** Who it was told to and why, as the text says. */
  setting: Line;
  /** The story in two or three lines. */
  story: string;
  /** The explanation or application the text itself gives, if any. */
  explained?: Line;
  themes: string[];
  /** One verse quoted on the card, exactly as the KJV has it. */
  keyVerse: Ref;
  note?: string;
  /** Character profiles this card links to (ids in characters.ts). */
  people?: string[];
};

/** How many parables? It depends on the definition (said on the page). */
export const COUNT_NOTE =
  "There is no agreed number. The Gospels never number the parables, and \"parable\" in them covers proverbs and one-line pictures as well as stories, so lists in common use run from about 30 to over 60, depending on whether short sayings (the lamp, the thief, the blind guides) are counted and whether the talents and the pounds, or the wedding feast and the great supper, count as one or two. This page gives 42: the story parables and the best-known short ones, with the wedding feast and the great supper counted once.";

export const PARABLES: Parable[] = [
  /* ---- the kingdom ---- */
  {
    id: "sower",
    title: "The sower",
    group: "kingdom",
    mat: ["mat 13:3-9"],
    mrk: ["mrk 4:3-9"],
    luk: ["luk 8:5-8"],
    thomas: "Thomas 9 (the story, without the explanation)",
    setting: { t: "To great crowds. In Matthew and Mark, Jesus sits in a boat on the Sea of Galilee and teaches the people on the shore; Luke says only that much people came to him out of every city.", refs: ["mat 13:1-2", "mrk 4:1", "luk 8:4"] },
    story: "Seed falls on four kinds of ground: the path, where birds eat it; stony ground, where it springs up and withers; among thorns, where it is choked; and good ground, where it bears thirty, sixty and a hundredfold.",
    explained: { t: "Jesus explains it to the disciples: the seed is \"the word\"; the four grounds are four kinds of hearers, and the good ground is the one who hears, understands and bears fruit.", refs: ["mat 13:18-23", "mrk 4:13-20", "luk 8:11-15"] },
    themes: ["Hearing the word", "Fruitfulness"],
    keyVerse: "mat 13:23",
    note: "The sower and the tares are the two parables Jesus explains point by point, and the sower's explanation is the only one in all three Gospels. Mark has Jesus ask: \"Know ye not this parable? and how then will ye know all parables?\" (Mark 4:13).",
  },
  {
    id: "tares",
    title: "The wheat and the tares",
    group: "kingdom",
    mat: ["mat 13:24-30"],
    thomas: "Thomas 57 (shorter)",
    setting: { t: "The same day, to the crowds; the disciples later ask for its meaning in the house.", refs: ["mat 13:24", "mat 13:36"] },
    story: "An enemy sows tares among a man's wheat by night. The servants want to pull them up, but the owner says to let both grow until harvest, when the reapers will gather the tares to burn and the wheat into the barn.",
    explained: { t: "The sower is the Son of man, the field is the world, the good seed the children of the kingdom, the tares the children of the wicked one, the enemy the devil, the harvest the end of the world, and the reapers the angels.", refs: ["mat 13:37-43"] },
    themes: ["Patience", "The final sorting"],
    keyVerse: "mat 13:30",
    note: "The tares are usually taken to be darnel, a weed that looks like wheat while young. (A common identification, not stated in the text.)",
  },
  {
    id: "seed-growing",
    title: "The seed growing by itself",
    group: "kingdom",
    mrk: ["mrk 4:26-29"],
    thomas: "Thomas 21 (ends with a close saying about the sickle at harvest)",
    setting: { t: "Part of the same day's teaching by the sea, in Mark only.", refs: ["mrk 4:1-2", "mrk 4:26"] },
    story: "A man scatters seed and sleeps and rises night and day; the seed springs up and grows, \"he knoweth not how\": first the blade, then the ear, then the full corn, and then the sickle.",
    themes: ["Hidden growth", "Patience"],
    keyVerse: "mrk 4:27",
    note: "The only parable found in Mark alone.",
  },
  {
    id: "mustard",
    title: "The mustard seed",
    group: "kingdom",
    mat: ["mat 13:31-32"],
    mrk: ["mrk 4:30-32"],
    luk: ["luk 13:18-19"],
    thomas: "Thomas 20",
    setting: { t: "In Matthew and Mark, the same day by the sea. Luke sets it after Jesus heals a woman bent over for eighteen years, in a synagogue on the sabbath.", refs: ["mat 13:31", "luk 13:10-19"] },
    story: "The smallest of seeds is sown and grows into the greatest of herbs, a tree where the birds come and lodge in its branches.",
    themes: ["Small beginnings", "Growth"],
    keyVerse: "mat 13:31",
  },
  {
    id: "leaven",
    title: "The leaven",
    group: "kingdom",
    mat: ["mat 13:33"],
    luk: ["luk 13:20-21"],
    thomas: "Thomas 96",
    setting: { t: "Told right after the mustard seed, as its pair.", refs: ["mat 13:33", "luk 13:20"] },
    story: "A woman hides leaven in three measures of meal, \"till the whole was leavened\".",
    themes: ["Hidden growth", "Small beginnings"],
    keyVerse: "mat 13:33",
    note: "Elsewhere leaven is often a picture of corruption (\"the leaven of the Pharisees\", Matt 16:6); here it pictures the kingdom. Three measures is a very large batch: Sarah made cakes from \"three measures of fine meal\" for three guests (Gen 18:6).",
  },
  {
    id: "treasure",
    title: "The hidden treasure",
    group: "kingdom",
    mat: ["mat 13:44"],
    thomas: "Thomas 109 (a different turn: the owner and his heir never know of it, and the buyer finds it)",
    setting: { t: "In the house, to the disciples, after the crowds have gone.", refs: ["mat 13:36"] },
    story: "A man finds treasure hidden in a field, hides it again, and \"for joy thereof\" sells all he has to buy that field.",
    themes: ["Worth", "Joy"],
    keyVerse: "mat 13:44",
  },
  {
    id: "pearl",
    title: "The pearl of great price",
    group: "kingdom",
    mat: ["mat 13:45-46"],
    thomas: "Thomas 76",
    setting: { t: "In the house, to the disciples, the pair of the hidden treasure.", refs: ["mat 13:36"] },
    story: "A merchant seeking goodly pearls finds one of great price, goes and sells all that he has, and buys it.",
    themes: ["Worth", "Seeking"],
    keyVerse: "mat 13:46",
    note: "The treasure is stumbled upon; the pearl is searched for. Many readers notice the pair.",
  },
  {
    id: "net",
    title: "The net",
    group: "kingdom",
    mat: ["mat 13:47-50"],
    thomas: "Thomas 8 (a wise fisherman keeps one large fish and throws the small ones back)",
    setting: { t: "In the house, to the disciples; Jesus then asks, \"Have ye understood all these things?\"", refs: ["mat 13:36", "mat 13:51"] },
    story: "A net cast into the sea gathers every kind of fish; when it is full the fishermen sit down, keep the good and cast the bad away.",
    explained: { t: "\"So shall it be at the end of the world\": the angels will sever the wicked from among the just.", refs: ["mat 13:49-50"] },
    themes: ["The final sorting"],
    keyVerse: "mat 13:47",
  },
  {
    id: "strong-man",
    title: "The strong man bound",
    group: "kingdom",
    mat: ["mat 12:29"],
    mrk: ["mrk 3:27"],
    luk: ["luk 11:21-22"],
    thomas: "Thomas 35",
    setting: { t: "Answering the charge that he cast out devils by Beelzebub; Mark says he spoke \"in parables\".", refs: ["mrk 3:22-23", "mat 12:24", "luk 11:15"] },
    story: "No one can enter a strong man's house and spoil his goods unless he first binds the strong man.",
    explained: { t: "Jesus' own frame: a kingdom divided against itself cannot stand, and casting out devils shows the kingdom of God has come.", refs: ["mrk 3:24-26", "mat 12:28"] },
    themes: ["The kingdom breaking in"],
    keyVerse: "mrk 3:27",
    note: "Often left off lists, as a short saying.",
  },

  /* ---- the lost and found ---- */
  {
    id: "lost-sheep",
    title: "The lost sheep",
    group: "lost",
    mat: ["mat 18:12-14"],
    luk: ["luk 15:3-7"],
    thomas: "Thomas 107 (the lost sheep is the largest, and the shepherd tells it he cares for it more than the ninety-nine)",
    setting: { t: "In Luke, to the Pharisees and scribes who murmured at his eating with sinners. In Matthew, to the disciples, about not despising \"one of these little ones\".", refs: ["luk 15:1-3", "mat 18:10", "mat 18:14"] },
    story: "A man with a hundred sheep leaves the ninety and nine to seek the one that is lost, and when he finds it he lays it on his shoulders rejoicing and calls his friends together.",
    explained: { t: "\"Joy shall be in heaven over one sinner that repenteth\" (Luke). \"It is not the will of your Father… that one of these little ones should perish\" (Matthew).", refs: ["luk 15:7", "mat 18:14"] },
    themes: ["Seeking the lost", "Joy"],
    keyVerse: "luk 15:7",
  },
  {
    id: "lost-coin",
    title: "The lost coin",
    group: "lost",
    luk: ["luk 15:8-10"],
    setting: { t: "The second of the three, to the same murmuring hearers.", refs: ["luk 15:1-3"] },
    story: "A woman with ten pieces of silver loses one, lights a candle, sweeps the house and seeks diligently till she finds it, then calls her friends and neighbours to rejoice.",
    explained: { t: "\"There is joy in the presence of the angels of God over one sinner that repenteth.\"", refs: ["luk 15:10"] },
    themes: ["Seeking the lost", "Joy"],
    keyVerse: "luk 15:10",
  },
  {
    id: "lost-son",
    title: "The lost son (the prodigal son)",
    group: "lost",
    luk: ["luk 15:11-32"],
    setting: { t: "The third of the three, to the same hearers: the elder brother's complaint echoes their murmuring.", refs: ["luk 15:2", "luk 15:28-30"] },
    story: "A younger son takes his inheritance and wastes it in a far country, comes to himself feeding swine, and goes home to ask to be a hired servant. His father runs to meet him and throws a feast. The elder son is angry and will not go in; the father goes out to him as well.",
    explained: { t: "The father's last words close it: \"thy brother was dead, and is alive again; and was lost, and is found.\" The story ends without saying whether the elder son went in.", refs: ["luk 15:32"] },
    themes: ["Repentance", "The father's love", "Resentment"],
    keyVerse: "luk 15:20",
    note: "Many readers say \"the two sons\" or \"the waiting father\" would be a better title. The name \"prodigal\" is not in the text.",
  },

  /* ---- forgiveness and grace ---- */
  {
    id: "two-debtors",
    title: "The two debtors",
    group: "grace",
    luk: ["luk 7:41-43"],
    setting: { t: "At the table of Simon, a Pharisee, when a woman \"which was a sinner\" washed Jesus' feet with her tears; Simon thought a prophet would know what kind of woman she was.", refs: ["luk 7:36-40"] },
    story: "A creditor forgives two debtors, one owing five hundred pence and one fifty. Jesus asks which will love him more, and Simon answers: the one forgiven most.",
    explained: { t: "Jesus turns to the woman: \"Her sins, which are many, are forgiven; for she loved much: but to whom little is forgiven, the same loveth little.\"", refs: ["luk 7:44-47"] },
    themes: ["Forgiveness", "Love", "The listener judges himself"],
    keyVerse: "luk 7:47",
  },
  {
    id: "unforgiving-servant",
    title: "The unforgiving servant",
    group: "grace",
    mat: ["mat 18:23-35"],
    setting: { t: "Peter asks how often he must forgive his brother: \"till seven times?\" Jesus answers, \"until seventy times seven\".", refs: ["mat 18:21-22"] },
    story: "A king forgives a servant ten thousand talents. That servant then seizes a fellow servant who owes him a hundred pence and has him thrown into prison. The king calls him back and delivers him to the tormentors.",
    explained: { t: "\"So likewise shall my heavenly Father do also unto you, if ye from your hearts forgive not every one his brother their trespasses.\"", refs: ["mat 18:35"] },
    themes: ["Forgiveness", "Mercy received and passed on"],
    keyVerse: "mat 18:33",
    people: ["peter"],
  },
  {
    id: "labourers",
    title: "The labourers in the vineyard",
    group: "grace",
    mat: ["mat 20:1-16"],
    setting: { t: "After Peter says, \"we have forsaken all, and followed thee; what shall we have therefore?\" The parable is framed by the saying that the first shall be last.", refs: ["mat 19:27-30", "mat 20:16"] },
    story: "A householder hires labourers early in the morning for a penny a day, then more at the third, sixth, ninth and eleventh hours. At evening all are paid a penny, and the first hired murmur.",
    explained: { t: "\"Is it not lawful for me to do what I will with mine own? Is thine eye evil, because I am good? So the last shall be first, and the first last.\"", refs: ["mat 20:15-16"] },
    themes: ["Grace", "Envy"],
    keyVerse: "mat 20:16",
    people: ["peter"],
  },

  /* ---- prayer ---- */
  {
    id: "friend-midnight",
    title: "The friend at midnight",
    group: "prayer",
    luk: ["luk 11:5-8"],
    setting: { t: "After a disciple asks, \"Lord, teach us to pray\", and Jesus gives the Lord's Prayer.", refs: ["luk 11:1-4"] },
    story: "A man goes to his friend at midnight to borrow three loaves for a guest. The friend, in bed with his children, will not get up because he is a friend, but will because of his \"importunity\".",
    explained: { t: "\"Ask, and it shall be given you; seek, and ye shall find; knock, and it shall be opened unto you\"; how much more will the heavenly Father give the Holy Spirit.", refs: ["luk 11:9-13"] },
    themes: ["Persistence", "Asking"],
    keyVerse: "luk 11:9",
  },
  {
    id: "unjust-judge",
    title: "The unjust judge (the persistent widow)",
    group: "prayer",
    luk: ["luk 18:1-8"],
    setting: { t: "The text gives the purpose before the story: \"that men ought always to pray, and not to faint\". It follows teaching on the coming of the Son of man.", refs: ["luk 18:1", "luk 17:22-37"] },
    story: "A judge who \"feared not God, neither regarded man\" keeps being troubled by a widow asking for justice, and gives in so she will not weary him.",
    explained: { t: "\"Shall not God avenge his own elect, which cry day and night unto him?… Nevertheless when the Son of man cometh, shall he find faith on the earth?\"", refs: ["luk 18:6-8"] },
    themes: ["Persistence", "Justice", "Faith"],
    keyVerse: "luk 18:1",
  },
  {
    id: "pharisee-publican",
    title: "The Pharisee and the publican",
    group: "prayer",
    luk: ["luk 18:9-14"],
    setting: { t: "\"Unto certain which trusted in themselves that they were righteous, and despised others.\"", refs: ["luk 18:9"] },
    story: "Two men go up to the temple to pray. The Pharisee thanks God he is not like other men and lists his fasting and tithes. The publican stands afar off, will not lift his eyes, and smites his breast.",
    explained: { t: "\"This man went down to his house justified rather than the other: for every one that exalteth himself shall be abased; and he that humbleth himself shall be exalted.\"", refs: ["luk 18:14"] },
    themes: ["Humility", "Mercy"],
    keyVerse: "luk 18:13",
  },

  /* ---- wealth ---- */
  {
    id: "rich-fool",
    title: "The rich fool",
    group: "wealth",
    luk: ["luk 12:16-21"],
    thomas: "Thomas 63",
    setting: { t: "Someone in the crowd asks Jesus to tell his brother to divide the inheritance with him; Jesus warns, \"beware of covetousness\".", refs: ["luk 12:13-15"] },
    story: "A rich man's ground brings forth plentifully, so he plans bigger barns and tells his soul to take its ease. God says to him, \"Thou fool, this night thy soul shall be required of thee.\"",
    explained: { t: "\"So is he that layeth up treasure for himself, and is not rich toward God.\"", refs: ["luk 12:21"] },
    themes: ["Greed", "Death and what lasts"],
    keyVerse: "luk 12:20",
  },
  {
    id: "unjust-steward",
    title: "The unjust steward",
    group: "wealth",
    luk: ["luk 16:1-13"],
    setting: { t: "To the disciples; the Pharisees, \"who were covetous\", heard it and derided him.", refs: ["luk 16:1", "luk 16:14"] },
    story: "A steward accused of wasting his master's goods is about to lose his job, so he quickly cuts the bills of his master's debtors to win friends. The master commends him for acting wisely.",
    explained: { t: "Jesus draws several lessons: the children of this world are wiser in their generation; make friends with the mammon of unrighteousness; he that is faithful in least is faithful in much; \"Ye cannot serve God and mammon.\"", refs: ["luk 16:8-13"] },
    themes: ["Shrewdness", "Faithfulness with money"],
    keyVerse: "luk 16:10",
    note: "Widely called the hardest parable. Readers differ on whether the steward cut his own commission, cut interest the law forbade, or simply cheated, and on whether \"the lord\" in 16:8 is the master or Jesus.",
  },
  {
    id: "rich-man-lazarus",
    title: "The rich man and Lazarus",
    group: "wealth",
    luk: ["luk 16:19-31"],
    setting: { t: "Told after the Pharisees, \"who were covetous\", derided him.", refs: ["luk 16:14-15"] },
    story: "A rich man feasts every day while the beggar Lazarus lies at his gate, full of sores. Both die: Lazarus is carried to Abraham's bosom, the rich man is in torment and begs that Lazarus warn his five brothers.",
    explained: { t: "Abraham answers: \"If they hear not Moses and the prophets, neither will they be persuaded, though one rose from the dead.\"", refs: ["luk 16:29-31"] },
    themes: ["Rich and poor", "Reversal", "Hearing Scripture"],
    keyVerse: "luk 16:31",
    note: "Luke does not call it a parable, and some readers take it as an account rather than a story. Lazarus is the only character Jesus gives a personal name in any of his stories, apart from Abraham in this same one. He is not Lazarus of Bethany (John 11).",
    people: ["abraham"],
  },

  /* ---- readiness ---- */
  {
    id: "ten-virgins",
    title: "The ten virgins",
    group: "ready",
    mat: ["mat 25:1-13"],
    setting: { t: "On the Mount of Olives, to the disciples, in answer to \"what shall be the sign of thy coming, and of the end of the world?\"", refs: ["mat 24:3"] },
    story: "Ten virgins take lamps to meet the bridegroom. Five wise ones bring oil; five foolish do not. The bridegroom is late, they all sleep, and while the foolish go to buy oil the door is shut.",
    explained: { t: "\"Watch therefore, for ye know neither the day nor the hour wherein the Son of man cometh.\"", refs: ["mat 25:13"] },
    themes: ["Readiness", "Delay"],
    keyVerse: "mat 25:13",
  },
  {
    id: "talents",
    title: "The talents",
    group: "ready",
    mat: ["mat 25:14-30"],
    setting: { t: "The same teaching on the Mount of Olives.", refs: ["mat 24:3", "mat 25:14"] },
    story: "A man travelling to a far country gives his servants five talents, two and one. Two trade and double theirs; the third, afraid, hides his in the earth. The master returns after a long time to reckon with them.",
    explained: { t: "\"Unto every one that hath shall be given, and he shall have abundance: but from him that hath not shall be taken away even that which he hath.\"", refs: ["mat 25:29"] },
    themes: ["Faithfulness", "Fear", "Accountability"],
    keyVerse: "mat 25:21",
    note: "The English word \"talent\" for a gift or ability comes from this parable.",
  },
  {
    id: "pounds",
    title: "The pounds",
    group: "ready",
    luk: ["luk 19:11-27"],
    setting: { t: "Near Jerusalem, after the visit to Zacchaeus, \"because they thought that the kingdom of God should immediately appear\".", refs: ["luk 19:11"] },
    story: "A nobleman goes to a far country to receive a kingdom, gives ten servants a pound each, and his citizens send word that they will not have him reign. On his return one servant has gained ten pounds, one five, and one has kept his in a napkin.",
    explained: { t: "The same saying as the talents: \"unto every one which hath shall be given\".", refs: ["luk 19:26"] },
    themes: ["Faithfulness", "Delay", "Rejection of the king"],
    keyVerse: "luk 19:17",
    note: "Some readers see one parable told two ways (talents in Matthew, pounds in Luke); others see two. A pound (mina) is a much smaller sum than a talent.",
  },
  {
    id: "faithful-servant",
    title: "The faithful and wise servant",
    group: "ready",
    mat: ["mat 24:45-51"],
    luk: ["luk 12:42-48"],
    setting: { t: "In Matthew, on the Mount of Olives. In Luke, after Peter asks, \"speakest thou this parable unto us, or even to all?\"", refs: ["mat 24:3", "luk 12:41"] },
    story: "A servant set over the household to give them their meat in due season is blessed if found doing so. But if he says \"My lord delayeth his coming\" and beats his fellow servants, the lord will come in an hour he does not expect.",
    explained: { t: "Luke adds: \"unto whomsoever much is given, of him shall be much required\".", refs: ["luk 12:48"] },
    themes: ["Faithfulness", "Responsibility"],
    keyVerse: "mat 24:46",
    people: ["peter"],
  },
  {
    id: "watchful-servants",
    title: "The watchful servants and the doorkeeper",
    group: "ready",
    mrk: ["mrk 13:34-37"],
    luk: ["luk 12:35-38"],
    setting: { t: "In Mark, to Peter, James, John and Andrew privately on the Mount of Olives. In Luke, to the disciples.", refs: ["mrk 13:3", "luk 12:22"] },
    story: "A man going on a journey leaves his servants their work and commands the porter to watch. In Luke, servants with loins girded and lights burning wait for their lord to return from the wedding, and he girds himself and serves them.",
    explained: { t: "\"And what I say unto you I say unto all, Watch.\"", refs: ["mrk 13:37"] },
    themes: ["Watchfulness"],
    keyVerse: "luk 12:37",
    people: ["peter", "james-zebedee", "john-apostle", "andrew"],
  },
  {
    id: "thief",
    title: "The thief in the night",
    group: "ready",
    mat: ["mat 24:43-44"],
    luk: ["luk 12:39-40"],
    thomas: "Thomas 21 and 103",
    setting: { t: "With the other sayings about readiness.", refs: ["mat 24:42", "luk 12:35"] },
    story: "If the goodman of the house had known when the thief would come, he would have watched and not let his house be broken into.",
    explained: { t: "\"Therefore be ye also ready: for in such an hour as ye think not the Son of man cometh.\"", refs: ["mat 24:44"] },
    themes: ["Watchfulness"],
    keyVerse: "mat 24:44",
  },
  {
    id: "fig-tree-leaves",
    title: "The fig tree in leaf",
    group: "ready",
    mat: ["mat 24:32-35"],
    mrk: ["mrk 13:28-31"],
    luk: ["luk 21:29-33"],
    setting: { t: "The Mount of Olives teaching on the signs of the end.", refs: ["mat 24:3"] },
    story: "When the fig tree's branch is tender and puts forth leaves, you know summer is near.",
    explained: { t: "\"So likewise ye, when ye shall see all these things, know that it is near, even at the doors.\"", refs: ["mat 24:33"] },
    themes: ["Reading the signs"],
    keyVerse: "mat 24:32",
  },
  {
    id: "unprofitable-servants",
    title: "The unprofitable servants",
    group: "ready",
    luk: ["luk 17:7-10"],
    setting: { t: "After the apostles say, \"Increase our faith.\"", refs: ["luk 17:5-6"] },
    story: "A servant who has ploughed or fed cattle all day does not sit down to be served by his master; he first serves his master's supper.",
    explained: { t: "\"When ye shall have done all those things which are commanded you, say, We are unprofitable servants: we have done that which was our duty to do.\"", refs: ["luk 17:10"] },
    themes: ["Duty", "Humility"],
    keyVerse: "luk 17:10",
  },

  /* ---- neighbour and humility ---- */
  {
    id: "good-samaritan",
    title: "The good Samaritan",
    group: "neighbour",
    luk: ["luk 10:30-37"],
    setting: { t: "A lawyer asks, to test him, \"what shall I do to inherit eternal life?\" and then, \"willing to justify himself\", \"who is my neighbour?\"", refs: ["luk 10:25-29"] },
    story: "A man going down from Jerusalem to Jericho is robbed and left half dead. A priest and a Levite pass by on the other side. A Samaritan has compassion, binds his wounds with oil and wine, takes him to an inn and pays for his care.",
    explained: { t: "Jesus turns the question around: which of the three \"was neighbour unto him\"? The lawyer answers, \"He that shewed mercy on him\", and Jesus says, \"Go, and do thou likewise.\"", refs: ["luk 10:36-37"] },
    themes: ["Neighbour love", "Mercy across lines", "The listener judges himself"],
    keyVerse: "luk 10:37",
    note: "The name \"good Samaritan\" is not in the text. Jews and Samaritans had no dealings (John 4:9), which is why the choice of hero would have stung.",
  },
  {
    id: "sheep-goats",
    title: "The sheep and the goats",
    group: "neighbour",
    mat: ["mat 25:31-46"],
    setting: { t: "The end of the Mount of Olives teaching.", refs: ["mat 24:3", "mat 25:31"] },
    story: "When the Son of man comes in his glory, all nations are gathered and separated \"as a shepherd divideth his sheep from the goats\". Those who fed the hungry, welcomed the stranger, clothed the naked and visited the sick and the prisoner are blessed; both groups are surprised.",
    explained: { t: "\"Inasmuch as ye have done it unto one of the least of these my brethren, ye have done it unto me.\"", refs: ["mat 25:40", "mat 25:45"] },
    themes: ["Mercy", "Judgment", "Christ in the needy"],
    keyVerse: "mat 25:40",
    note: "Often listed with the parables, though it is mostly a scene of judgment with one simile (the shepherd). Readers differ on who \"the least of these my brethren\" are: anyone in need, or Jesus' followers.",
  },
  {
    id: "chief-seats",
    title: "The best seats at the wedding",
    group: "neighbour",
    luk: ["luk 14:7-11"],
    setting: { t: "At a chief Pharisee's house on the sabbath, \"when he marked how they chose out the chief rooms\".", refs: ["luk 14:1", "luk 14:7"] },
    story: "When you are invited to a wedding, don't sit in the highest room in case someone more honourable comes and you are moved down. Sit in the lowest place, so your host may say, \"Friend, go up higher.\"",
    explained: { t: "\"For whosoever exalteth himself shall be abased; and he that humbleth himself shall be exalted.\"", refs: ["luk 14:11"] },
    themes: ["Humility", "Honour"],
    keyVerse: "luk 14:11",
    note: "Compare Prov 25:6-7: \"better it is that it be said unto thee, Come up hither\".",
  },

  /* ---- judgment and rejection ---- */
  {
    id: "wicked-husbandmen",
    title: "The wicked husbandmen (the tenants)",
    group: "judgment",
    mat: ["mat 21:33-41"],
    mrk: ["mrk 12:1-9"],
    luk: ["luk 20:9-16"],
    thomas: "Thomas 65, and the rejected stone in 66",
    setting: { t: "In the temple in the last week, after the chief priests and elders ask by what authority he does these things.", refs: ["mat 21:23", "mrk 11:27-28"] },
    story: "A householder plants a vineyard, lets it out to husbandmen and goes away. They beat and kill the servants he sends for the fruit, and at last kill his son. In Matthew the hearers themselves say what the lord will do: \"He will miserably destroy those wicked men.\"",
    explained: { t: "Jesus quotes Ps 118:22, the stone the builders rejected, and says the kingdom will be given to a nation bringing forth its fruits; the chief priests and Pharisees \"perceived that he spake of them\".", refs: ["mat 21:42-45", "psa 118:22"] },
    themes: ["Rejection", "The son", "The listener judges himself"],
    keyVerse: "mat 21:42",
    note: "It opens with the words of Isaiah's song of the vineyard (Isa 5:1-2): he fenced it, built a tower and made a winepress.",
  },
  {
    id: "two-sons",
    title: "The two sons",
    group: "judgment",
    mat: ["mat 21:28-32"],
    setting: { t: "The same day, to the chief priests and elders.", refs: ["mat 21:23", "mat 21:28"] },
    story: "A man asks his two sons to work in the vineyard. The first says \"I will not\" but later repents and goes; the second says \"I go, sir\" and does not. Jesus asks which did the father's will, and they answer: the first.",
    explained: { t: "\"The publicans and the harlots go into the kingdom of God before you\", because they believed John the Baptist and these leaders did not.", refs: ["mat 21:31-32"] },
    themes: ["Doing, not saying", "Repentance", "The listener judges himself"],
    keyVerse: "mat 21:31",
  },
  {
    id: "wedding-feast",
    title: "The wedding feast and the great supper",
    group: "judgment",
    mat: ["mat 22:1-14"],
    luk: ["luk 14:16-24"],
    thomas: "Thomas 64 (the guests' excuses are business; it ends by saying that buyers and merchants will not enter the places of the Father)",
    setting: { t: "In Matthew, in the temple, to the chief priests and Pharisees. In Luke, at a Pharisee's table, after a guest says, \"Blessed is he that shall eat bread in the kingdom of God.\"", refs: ["mat 21:45-22:1", "luk 14:15"] },
    story: "The invited guests make light of the invitation or make excuses. The host sends his servants into the streets and highways to bring in the poor, the maimed, the halt and the blind, so his house may be filled. In Matthew the host is a king, and a guest without a wedding garment is cast out.",
    explained: { t: "\"For many are called, but few are chosen\" (Matthew). \"None of those men which were bidden shall taste of my supper\" (Luke).", refs: ["mat 22:14", "luk 14:24"] },
    themes: ["Invitation refused", "Outsiders brought in"],
    keyVerse: "mat 22:14",
    note: "Some readers see one parable in two tellings, others two parables. They are kept together here and counted once.",
  },
  {
    id: "barren-fig-tree",
    title: "The barren fig tree",
    group: "judgment",
    luk: ["luk 13:6-9"],
    setting: { t: "After some tell him of Galileans whose blood Pilate mingled with their sacrifices; Jesus twice warns, \"except ye repent, ye shall all likewise perish\".", refs: ["luk 13:1-5"] },
    story: "A man looks for fruit on his fig tree for three years and finds none, so he says to cut it down. The dresser of the vineyard asks for one more year to dig about it and dung it.",
    themes: ["Repentance", "Patience before judgment"],
    keyVerse: "luk 13:8",
    note: "No explanation is given, and the story ends before the year is up.",
  },
  {
    id: "children-market",
    title: "The children in the marketplace",
    group: "judgment",
    mat: ["mat 11:16-19"],
    luk: ["luk 7:31-35"],
    setting: { t: "About John the Baptist, after John's disciples come asking whether Jesus is the one who should come.", refs: ["mat 11:2-3", "mat 11:7", "luk 7:24"] },
    story: "This generation is like children in the marketplace calling to their friends: \"We have piped unto you, and ye have not danced; we have mourned unto you, and ye have not lamented.\"",
    explained: { t: "John came fasting and they said he had a devil; the Son of man came eating and drinking and they called him gluttonous. \"But wisdom is justified of her children.\"", refs: ["mat 11:18-19"] },
    themes: ["Rejection", "Never satisfied"],
    keyVerse: "mat 11:17",
    people: ["john-baptist"],
  },

  /* ---- hearing, doing and counting the cost ---- */
  {
    id: "builders",
    title: "The wise and foolish builders",
    group: "hearing",
    mat: ["mat 7:24-27"],
    luk: ["luk 6:47-49"],
    setting: { t: "The end of the Sermon on the Mount (in Luke, the sermon on the plain).", refs: ["mat 7:28", "luk 6:17"] },
    story: "One man builds his house on a rock and one on the sand. The rain, floods and winds beat on both: the first stands and the second falls, \"and great was the fall of it\".",
    explained: { t: "The wise man is the one who hears these sayings \"and doeth them\".", refs: ["mat 7:24", "mat 7:26"] },
    themes: ["Hearing and doing"],
    keyVerse: "mat 7:24",
  },
  {
    id: "lamp",
    title: "The lamp under a bushel",
    group: "hearing",
    mat: ["mat 5:15"],
    mrk: ["mrk 4:21-22"],
    luk: ["luk 8:16", "luk 11:33"],
    thomas: "Thomas 33",
    setting: { t: "In Matthew, the Sermon on the Mount (\"Ye are the light of the world\"). In Mark and Luke, right after the sower is explained.", refs: ["mat 5:14", "mrk 4:20-21"] },
    story: "No one lights a candle to put it under a bushel or a bed; it goes on a candlestick to give light.",
    explained: { t: "In Mark: \"there is nothing hid, which shall not be manifested\". In Matthew: \"Let your light so shine before men.\"", refs: ["mrk 4:22", "mat 5:16"] },
    themes: ["Light", "Hearing"],
    keyVerse: "mrk 4:21",
  },
  {
    id: "new-wine",
    title: "New cloth and new wine",
    group: "hearing",
    mat: ["mat 9:16-17"],
    mrk: ["mrk 2:21-22"],
    luk: ["luk 5:36-39"],
    thomas: "Thomas 47",
    setting: { t: "Asked why his disciples do not fast; Luke says \"he spake also a parable unto them\".", refs: ["mat 9:14-15", "mrk 2:18", "luk 5:33", "luk 5:36"] },
    story: "No one sews new cloth on an old garment, or the tear gets worse. No one puts new wine into old bottles, or the bottles burst; new wine goes into new bottles.",
    themes: ["The new and the old"],
    keyVerse: "mrk 2:22",
    note: "Luke alone adds: \"No man also having drunk old wine straightway desireth new: for he saith, The old is better\" (Luke 5:39). The \"bottles\" are wineskins.",
  },
  {
    id: "tower-king",
    title: "The tower builder and the king at war",
    group: "hearing",
    luk: ["luk 14:28-33"],
    setting: { t: "To the great crowds following him, after he says whoever does not bear his cross cannot be his disciple.", refs: ["luk 14:25-27"] },
    story: "A man building a tower first sits down and counts the cost, or people will mock the unfinished foundation. A king facing an army twice his size first asks whether he can win, or sends for terms of peace.",
    explained: { t: "\"Whosoever he be of you that forsaketh not all that he hath, he cannot be my disciple.\"", refs: ["luk 14:33"] },
    themes: ["Counting the cost"],
    keyVerse: "luk 14:28",
  },
  {
    id: "blind-guides",
    title: "The blind leading the blind",
    group: "hearing",
    mat: ["mat 15:14"],
    luk: ["luk 6:39"],
    thomas: "Thomas 34",
    setting: { t: "In Luke, the sermon on the plain (\"he spake a parable unto them\"). In Matthew, about the Pharisees, after the disciples say they were offended.", refs: ["luk 6:39", "mat 15:12"] },
    story: "Can the blind lead the blind? Shall they not both fall into the ditch?",
    themes: ["Teachers", "Seeing"],
    keyVerse: "luk 6:39",
  },
];

/* ---------------- the Old Testament ---------------- */

export type OtParable = {
  id: string;
  title: string;
  kind: string;
  ref: Ref;
  /** Who told it, to whom, and why. */
  setting: Line;
  story: string;
  meaning: Line;
  /** Where the listener passes sentence on himself. */
  selfJudged?: Line;
  keyVerse: Ref;
  note?: string;
  people?: string[];
};

export const OT_PARABLES: OtParable[] = [
  {
    id: "jotham",
    title: "Jotham's fable of the trees",
    kind: "Fable (the plants talk)",
    ref: "jdg 9:7-15",
    setting: { t: "Jotham, Gideon's youngest son, the only one to escape when Abimelech killed his seventy brothers, calls it out from the top of Mount Gerizim to the men of Shechem who made Abimelech king.", refs: ["jdg 9:5-7"] },
    story: "The trees go to anoint a king. The olive, the fig and the vine each refuse: why leave their oil, sweetness and wine to be promoted over the trees? The bramble accepts, and says: come and trust in my shadow, or fire will come out of the bramble and devour the cedars of Lebanon.",
    meaning: { t: "Jotham applies it himself: if they have dealt truly with Gideon's house, rejoice in Abimelech; if not, let fire come out from Abimelech and from Shechem to devour each other. That is what happens.", refs: ["jdg 9:16-20", "jdg 9:56-57"] },
    keyVerse: "jdg 9:15",
    note: "The first fable in the Bible's order, and one of very few where plants speak. Gideon is also called Jerubbaal in this chapter.",
    people: ["gideon"],
  },
  {
    id: "nathan",
    title: "Nathan's ewe lamb",
    kind: "Parable (a case put to the king)",
    ref: "2sa 12:1-7",
    setting: { t: "The LORD sends Nathan to David after David takes Bathsheba and has Uriah killed.", refs: ["2sa 11:27-12:1"] },
    story: "A rich man with many flocks spares his own and takes a poor man's one little ewe lamb, which \"lay in his bosom, and was unto him as a daughter\", to feed a traveller.",
    meaning: { t: "\"Thou art the man.\" Nathan then gives the LORD's word of judgment, and David says, \"I have sinned against the LORD.\"", refs: ["2sa 12:7-13"] },
    selfJudged: { t: "David's anger burns and he says the man shall surely die and restore the lamb fourfold, before he knows he is that man.", refs: ["2sa 12:5-6"] },
    keyVerse: "2sa 12:7",
    note: "Psalm 51's heading ties it to this moment: \"when Nathan the prophet came unto him\".",
    people: ["nathan", "david", "bathsheba"],
  },
  {
    id: "tekoa",
    title: "The wise woman of Tekoa",
    kind: "Acted parable (a made-up case)",
    ref: "2sa 14:1-20",
    setting: { t: "Joab sends a wise woman from Tekoa to David, with words he puts in her mouth, to bring Absalom home from exile after he killed his brother Amnon.", refs: ["2sa 14:1-3", "2sa 13:28-29", "2sa 13:38"] },
    story: "Dressed as a mourner, she says she is a widow whose one son killed the other in the field, and the family want the killer put to death, which would quench her last coal.",
    meaning: { t: "Then she turns it: why does the king not fetch home his own banished son? David guesses that Joab is behind it, and lets Absalom return.", refs: ["2sa 14:13-14", "2sa 14:19-21"] },
    selfJudged: { t: "David swears \"there shall not one hair of thy son fall to the earth\", and so has already ruled on his own case.", refs: ["2sa 14:11"] },
    keyVerse: "2sa 14:14",
    people: ["david", "absalom"],
  },
  {
    id: "ahab-prophet",
    title: "The prophet's parable to Ahab",
    kind: "Acted parable (a disguise and a made-up case)",
    ref: "1ki 20:35-43",
    setting: { t: "After Ahab spares Benhadad king of Syria and makes a covenant with him, one of the sons of the prophets disguises himself, wounded and with ashes on his face, and waits for the king by the road.", refs: ["1ki 20:34-38"] },
    story: "He says he was told to guard a prisoner on pain of his life or a talent of silver, and while he was busy here and there the man was gone.",
    meaning: { t: "He takes off the disguise: \"Because thou hast let go out of thy hand a man whom I appointed to utter destruction, therefore thy life shall go for his life.\"", refs: ["1ki 20:41-42"] },
    selfJudged: { t: "\"So shall thy judgment be; thyself hast decided it.\"", refs: ["1ki 20:40"] },
    keyVerse: "1ki 20:40",
    people: ["ahab"],
  },
  {
    id: "thistle",
    title: "Jehoash's thistle and cedar",
    kind: "Fable (a taunt)",
    ref: "2ki 14:9",
    setting: { t: "Amaziah king of Judah, proud after a victory over Edom, challenges Jehoash king of Israel: \"Come, let us look one another in the face.\"", refs: ["2ki 14:7-8", "2ch 25:17-18"] },
    story: "The thistle in Lebanon sends to the cedar, \"Give thy daughter to my son to wife\", and a wild beast passes by and treads the thistle down.",
    meaning: { t: "Jehoash spells it out: you have smitten Edom and your heart has lifted you up; stay at home. Amaziah would not hear, and was beaten at Bethshemesh.", refs: ["2ki 14:10-13"] },
    keyVerse: "2ki 14:9",
  },
  {
    id: "vineyard-song",
    title: "Isaiah's song of the vineyard",
    kind: "Song and parable",
    ref: "isa 5:1-7",
    setting: { t: "Isaiah sings it to \"inhabitants of Jerusalem, and men of Judah\".", refs: ["isa 5:3"] },
    story: "\"My wellbeloved\" plants a choice vine on a very fruitful hill, fences it, builds a tower and a winepress, and looks for grapes, but it brings forth wild grapes. So he will take away its hedge and lay it waste.",
    meaning: { t: "\"For the vineyard of the LORD of hosts is the house of Israel\": he looked for judgment, but behold oppression; for righteousness, but behold a cry. In Hebrew these are wordplays (mishpat and mispach, tsedaqah and tse'aqah).", refs: ["isa 5:7"] },
    selfJudged: { t: "The hearers are asked to judge: \"judge, I pray you, betwixt me and my vineyard. What could have been done more to my vineyard?\"", refs: ["isa 5:3-4"] },
    keyVerse: "isa 5:7",
    note: "Jesus' parable of the wicked husbandmen opens with its words (Matt 21:33).",
    people: ["isaiah"],
  },
  {
    id: "eagles",
    title: "The two eagles and the vine",
    kind: "Riddle and allegory",
    ref: "ezk 17:1-10",
    setting: { t: "Ezekiel is told: \"put forth a riddle, and speak a parable unto the house of Israel\".", refs: ["ezk 17:2"] },
    story: "A great eagle crops the top of a cedar and carries it to a land of traffick, then plants a seed that grows into a spreading vine. The vine bends its roots toward another great eagle. Shall it prosper?",
    meaning: { t: "The text explains: the first eagle is the king of Babylon, who took Jerusalem's king to Babylon and made a covenant with one of the royal seed; that king rebelled and sent to Egypt for horses and people, breaking his oath. Then God himself plants a tender twig on a high mountain.", refs: ["ezk 17:11-21", "ezk 17:22-24"] },
    keyVerse: "ezk 17:2",
    note: "The kings are not named in the chapter. Readers identify them, from 2 Kings 24, as Nebuchadnezzar, Jehoiachin (taken away) and Zedekiah (who rebelled), with Egypt as the second eagle.",
    people: ["ezekiel", "nebuchadnezzar"],
  },
  {
    id: "two-sisters",
    title: "The two sisters, Aholah and Aholibah",
    kind: "Allegory",
    ref: "ezk 23:1-49",
    setting: { t: "A word of the LORD to Ezekiel about Samaria and Jerusalem.", refs: ["ezk 23:1-4"] },
    story: "Two sisters, Aholah and Aholibah, are unfaithful from their youth in Egypt and go after Assyria and Babylon. The language is deliberately harsh: an indictment of the two kingdoms' alliances and idolatry.",
    meaning: { t: "The text names them: \"Samaria is Aholah, and Jerusalem Aholibah.\" The chapter ends, \"ye shall know that I am the Lord GOD.\"", refs: ["ezk 23:4", "ezk 23:49"] },
    keyVerse: "ezk 23:4",
    note: "Kept short on purpose. The names are often taken to mean \"her tent\" and \"my tent is in her\" (a common reading, not stated in the text). Ezekiel 16 is a similar allegory of Jerusalem. Many modern readers find the violent imagery of women in these chapters troubling, and discuss it as such.",
    people: ["ezekiel"],
  },
  {
    id: "boiling-pot",
    title: "The boiling pot",
    kind: "Parable",
    ref: "ezk 24:3-14",
    setting: { t: "On the day the king of Babylon set himself against Jerusalem, Ezekiel is told to \"utter a parable unto the rebellious house\".", refs: ["ezk 24:1-3"] },
    story: "Set on a pot, fill it with water and choice pieces, and boil it well. Then set it empty on the coals until its rust (scum) is burnt away, but the scum does not go out of it.",
    meaning: { t: "\"Woe to the bloody city, to the pot whose scum is therein\": Jerusalem's filthiness will not be cleansed until God's fury rests on it.", refs: ["ezk 24:6", "ezk 24:13"] },
    keyVerse: "ezk 24:3",
    note: "Later in the chapter Ezekiel's wife dies, and he is told not to mourn, as another sign (Ezek 24:15-24).",
    people: ["ezekiel"],
  },
];

/** "Doth he not speak parables?" and the wider sense of mashal: proverb, byword, oracle, taunt. */
export const MASHAL: Line[] = [
  { t: "Solomon \"spake three thousand proverbs\": the same word, mashal.", refs: ["1ki 4:32"] },
  { t: "The book of Proverbs opens \"The proverbs of Solomon\" and promises \"to understand a proverb, and the interpretation; the words of the wise, and their dark sayings\". Short sayings that compare one thing with another are its home ground.", refs: ["pro 1:1", "pro 1:6"] },
  { t: "The Preacher \"set in order many proverbs\".", refs: ["ecc 12:9"] },
  { t: "A byword: \"Is Saul also among the prophets?\" became a proverb (mashal).", refs: ["1sa 10:12"] },
  { t: "An oracle: Balaam \"took up his parable\" (mashal) to bless Israel.", refs: ["num 23:7"] },
  { t: "A taunt: \"thou shalt take up this proverb against the king of Babylon\".", refs: ["isa 14:4"] },
  { t: "A psalm: \"I will open my mouth in a parable: I will utter dark sayings of old\", which Matthew quotes about Jesus' parables.", refs: ["psa 78:2", "mat 13:35"] },
  { t: "Ezekiel's complaint shows how people heard him: \"Ah Lord GOD! they say of me, Doth he not speak parables?\"", refs: ["ezk 20:49"] },
];

/* ---------------- why parables ---------------- */

export const WHY: Line[] = [
  { t: "The disciples ask, \"Why speakest thou unto them in parables?\" Jesus answers that it is given to them to know the mysteries of the kingdom, \"but to them it is not given\".", refs: ["mat 13:10-11", "mrk 4:10-11", "luk 8:9-10"] },
  { t: "Matthew: \"Therefore speak I to them in parables: because they seeing see not.\" Mark: \"That seeing they may see, and not perceive.\" Matthew gives the parables as the result of their not seeing; Mark's \"that\" reads as a purpose. Readers have discussed the difference for centuries.", refs: ["mat 13:13", "mrk 4:12"] },
  { t: "Both quote Isaiah's call: \"Hear ye indeed, but understand not; and see ye indeed, but perceive not.\" Matthew quotes it in full; John and Acts use the same words for unbelief.", refs: ["isa 6:9-10", "mat 13:14-15", "jhn 12:39-40", "act 28:25-27"] },
  { t: "\"But blessed are your eyes, for they see: and your ears, for they hear\": many prophets and righteous men desired to see these things.", refs: ["mat 13:16-17"] },
  { t: "\"Without a parable spake he not unto them: and when they were alone, he expounded all things to his disciples.\"", refs: ["mrk 4:33-34", "mat 13:34"] },
  { t: "\"For whosoever hath, to him shall be given\": in the parable chapters this saying is about hearing, before it appears in the talents.", refs: ["mat 13:12", "mrk 4:24-25", "mat 25:29"] },
  { t: "In John, Jesus says he has spoken \"in proverbs\" (paroimia) and that a time is coming when he will speak \"plainly\".", refs: ["jhn 16:25", "jhn 16:29"] },
];

export const WHY_READINGS: View[] = [
  { who: "Judgment on hard hearts", t: "Many interpreters, Calvin among them, read Mark 4:12 as it stands: the parables hide the truth from those who have already refused it, as Isaiah's message hardened his hearers." },
  { who: "Grace in the hiding", t: "Others read the veil as merciful: truth held back from those not ready to receive it, so they are not judged by more than they heard, and the door is left open to ask (\"when he was alone… they asked of him\", Mark 4:10)." },
  { who: "Purpose or result", t: "Many modern scholars stress Matthew's \"because\" and read Mark's \"that\" as Mark's compressed way of quoting Isaiah, which also speaks as if the result were the purpose. Joachim Jeremias argued that the Aramaic behind Mark's \"lest\" could mean \"unless\", which would end the verse with hope; this is a proposal, not a settled reading." },
  { who: "An invitation", t: "Literary readers point out that a story draws the hearer in before he can defend himself, as Nathan did with David: the parable asks for a response, and those who lean in are given more (Mark 4:24-25)." },
];

/* ---------------- words ---------------- */

export type Word = { word: string; script: string; translit: string; strong: string; count: number; means: string; t: string; refs: Ref[] };

export const WORDS: Word[] = [
  { word: "mashal", script: "מָשָׁל", translit: "mâshâl", strong: "H4912", count: 39, means: "proverb, parable, byword", t: "From a root meaning \"to be like\" (the verb H4911, \"to liken, to speak in proverbs\", 16 times). The KJV gives it as \"proverb\", \"parable\" and \"byword\": anything that sets one thing beside another.", refs: ["ezk 17:2", "psa 78:2", "1ki 4:32", "ezk 20:49"] },
  { word: "chidah", script: "חִידָה", translit: "chîydâh", strong: "H2420", count: 17, means: "riddle, dark saying", t: "Often paired with mashal. It is Samson's riddle and the Queen of Sheba's \"hard questions\".", refs: ["jdg 14:12", "1ki 10:1", "psa 78:2", "ezk 17:2"] },
  { word: "parabole", script: "παραβολή", translit: "parabolḗ", strong: "G3850", count: 50, means: "a placing beside, comparison, parable", t: "The Gospels' word (and the source of \"parable\"). Outside Matthew, Mark and Luke it appears only twice, in Hebrews, where the KJV has \"figure\". The Greek Old Testament uses it for mashal.", refs: ["mat 13:3", "mrk 4:34", "luk 8:4", "heb 9:9", "heb 11:19"] },
  { word: "paroimia", script: "παροιμία", translit: "paroimía", strong: "G3942", count: 5, means: "proverb, figure of speech", t: "John's word. John never uses parabole; the good shepherd is called a paroimia (the KJV says \"parable\"). Its other use is 2 Pet 2:22's \"true proverb\".", refs: ["jhn 10:6", "jhn 16:25", "jhn 16:29", "2pe 2:22"] },
];

/** John's figures: no parables in the Synoptic style, but extended pictures. */
export const JOHN: Line[] = [
  { t: "The good shepherd and the door of the sheep (\"This parable spake Jesus unto them\").", refs: ["jhn 10:1-18", "jhn 10:6"] },
  { t: "The true vine and the branches.", refs: ["jhn 15:1-8"] },
  { t: "A woman in labour whose sorrow turns to joy.", refs: ["jhn 16:21"] },
  { t: "A grain of wheat that falls into the ground and dies.", refs: ["jhn 12:24"] },
];

/* ---------------- how parables have been read ---------------- */

export const READINGS: View[] = [
  { who: "The allegorical tradition (the early church to the Middle Ages)", t: "Every detail stands for something. Augustine's reading of the good Samaritan (Questions on the Gospels 2.19) is the famous example: the man is Adam, Jerusalem the heavenly city, Jericho our mortality, the thieves the devil and his angels, the priest and Levite the priesthood and ministry of the Old Testament, the Samaritan the Lord himself, the oil the comfort of hope, the wine the call to work, the beast the flesh of Christ's incarnation, the inn the church, and the innkeeper the apostle Paul. Origen had given a similar reading before him.", refs: ["luk 10:30-35"] },
  { who: "Adolf Jülicher (1886-1899)", t: "Die Gleichnisreden Jesu (\"Jesus' parable speeches\", two volumes) argued that Jesus' parables are not allegories but extended comparisons, each with one main point, usually a broad moral truth. It ended the allegorical method's hold on scholarship, though many now think the \"one point\" rule went too far." },
  { who: "C. H. Dodd (1935)", t: "The Parables of the Kingdom read the parables in the setting of Jesus' own ministry: the kingdom already arriving in his work (\"realized eschatology\"). His definition is often quoted: a parable is a metaphor or simile from nature or common life that arrests the hearer \"by its vividness or strangeness\", leaving the mind in enough doubt about its application \"to tease it into active thought\"." },
  { who: "Joachim Jeremias (1947)", t: "The Parables of Jesus tried to recover each parable's first setting in Jesus' life and Palestinian village life, separating it from the way the early church retold and applied it." },
  { who: "Narrative and literary readings (from the 1960s on)", t: "Writers such as Dan Via, Robert Funk and John Dominic Crossan read the parables as stories that work on the hearer, often by surprise and reversal, rather than as wrappers for an idea. Kenneth Bailey read them through Middle Eastern village culture (the father who runs). Craig Blomberg argued for a main point for each main character. Klyne Snodgrass (Stories with Intent, 2008) and Amy-Jill Levine (Short Stories by Jesus, 2014, reading them as a Jewish scholar) are widely used today." },
];

export const RABBINIC: Line[] = [
  { t: "The rabbis also taught in meshalim (parables), usually in two parts: the story (mashal) and its application (nimshal), often ending with a verse of Scripture. Hundreds survive in the Midrash and the Talmud." },
  { t: "The most common kind is the king parable (\"a parable: to a king who…\"), where God is pictured as a king with a son, a bride, servants or a palace, much like Jesus' kings at the wedding and the reckoning." },
  { t: "A close comparison is credited to Rabbi Yohanan ben Zakkai (Talmud, Shabbat 153a), on \"Let thy garments be always white\" (Eccl 9:8): a king invites his servants to a banquet without naming the hour; the wise dress and wait at the door, the foolish go on with their work, and when the call comes only the ready sit down to eat. Compare the ten virgins and the wedding garment.", refs: ["ecc 9:8", "mat 25:1-13", "mat 22:11-13"] },
  { t: "The rabbinic collections were written down later than the Gospels (from about the third century on), though many sayings are credited to earlier teachers. Scholars such as David Stern (Parables in Midrash, 1991) read both as one Jewish way of teaching, without claiming either borrowed from the other." },
];

/* ---------------- who's who ---------------- */

export const PEOPLE: { name: string; t: string; ids: string[] }[] = [
  { name: "Kings and noblemen", t: "The king who forgives ten thousand talents, the king who makes a marriage for his son, the king counting his soldiers, the nobleman who goes to receive a kingdom, and the King on the throne of glory.", ids: ["unforgiving-servant", "wedding-feast", "tower-king", "pounds", "sheep-goats"] },
  { name: "Fathers", t: "The father who runs to his son, the man with two sons in the vineyard, and the friend in bed with his children at midnight.", ids: ["lost-son", "two-sons", "friend-midnight"] },
  { name: "Servants and stewards", t: "The busiest people in the parables: trusted with talents and pounds, waiting at the door, forgiven and unforgiving, sent out with invitations, beaten by tenants, and one unjust steward.", ids: ["talents", "pounds", "faithful-servant", "watchful-servants", "unforgiving-servant", "unjust-steward", "unprofitable-servants"] },
  { name: "Farmers and vineyard owners", t: "The sower, the man whose field has tares, the man who sleeps while seed grows, the householder hiring labourers, the owner of the barren fig tree, the rich fool and his barns.", ids: ["sower", "tares", "seed-growing", "labourers", "barren-fig-tree", "rich-fool", "wicked-husbandmen"] },
  { name: "Women", t: "The woman hiding leaven in the meal, the woman sweeping for her coin, the widow who wears down the judge, and the ten virgins. Luke often pairs a man's story with a woman's: the mustard seed and the leaven, the lost sheep and the lost coin. (Many readers notice the pairs; Luke does not point them out.)", ids: ["leaven", "lost-coin", "unjust-judge", "ten-virgins", "mustard", "lost-sheep"] },
  { name: "Shepherds, merchants and fishermen", t: "The shepherd with a hundred sheep, the merchant seeking pearls, the fishermen sorting the net, the shepherd dividing sheep from goats.", ids: ["lost-sheep", "pearl", "net", "sheep-goats"] },
  { name: "Religious people and outsiders", t: "A priest and a Levite who pass by, a Samaritan who stops, a Pharisee and a publican at prayer, and a beggar named Lazarus with Abraham.", ids: ["good-samaritan", "pharisee-publican", "rich-man-lazarus"] },
  { name: "Judges, rich men and debtors", t: "An unjust judge, a rich fool, a rich man at his feast, a creditor with two debtors, debtors whose bills are cut.", ids: ["unjust-judge", "rich-fool", "rich-man-lazarus", "two-debtors", "unjust-steward"] },
];

/* ---------------- everyday life ---------------- */

export const LIFE: { name: string; t: string; refs?: Ref[] }[] = [
  { name: "Sowing", t: "Seed was scattered by hand from a bag, so some fell on the path and among stones and thorns. Jeremias argued that in Palestine fields were often sown first and ploughed after, which would explain the sower's \"waste\"; others think ploughing first was usual. Thirty, sixty and a hundredfold would be a very good to astonishing harvest (how good is debated).", refs: ["mat 13:4-8"] },
  { name: "The denarius (penny)", t: "The KJV's \"penny\" is the Roman denarius, a silver coin. Matthew 20 gives its value in the story: the labourers agree \"for a penny a day\", so it was a day's wage for a labourer. The Samaritan leaves two of them at the inn.", refs: ["mat 20:2", "luk 10:35"] },
  { name: "The talent", t: "Not a coin but a weight of silver (or gold), often reckoned at about 6,000 denarii: roughly fifteen to twenty years of a labourer's wages (estimates vary). So ten thousand talents against a hundred pence is a debt hundreds of thousands of times larger, an unpayable sum on purpose. A pound (mina) was about a sixtieth of a talent, roughly a hundred days' wages.", refs: ["mat 18:24", "mat 18:28", "mat 25:15", "luk 19:13"] },
  { name: "The lost coin", t: "The \"pieces of silver\" are drachmas, a Greek coin worth about a denarius. Some suggest the ten were a bride's headdress or dowry; that is a guess, not in the text. A dark one-room house with a stone or dirt floor explains why she lights a lamp and sweeps.", refs: ["luk 15:8"] },
  { name: "Lamps and oil", t: "A household lamp was a small clay dish of olive oil with a wick, set on a lampstand (the KJV's \"candlestick\"). The virgins' lamps may have been torches wrapped in oil-soaked rags that needed refilling; scholars differ.", refs: ["mrk 4:21", "mat 25:3-4", "mat 25:8"] },
  { name: "Wineskins", t: "Wine was kept in goatskins sewn into a bag. A new skin stretches as new wine ferments; an old one is already stretched and brittle and bursts.", refs: ["mrk 2:22"] },
  { name: "Leaven and meal", t: "Leaven was a lump of old dough kept back to start the next batch. Three measures (sata) of meal is often estimated at around 40 litres of flour, enough bread for well over a hundred people (estimates vary).", refs: ["mat 13:33", "gen 18:6"] },
  { name: "The mustard seed", t: "Black mustard was known for its tiny seed and grows into a large annual shrub, a few metres tall by the Sea of Galilee. \"The least of all seeds\" speaks as a farmer would, not as a botanist.", refs: ["mat 13:32"] },
  { name: "The road to Jericho", t: "Jerusalem stands about 750 m above sea level and Jericho about 250 m below it, about 25-30 km away by a steep, lonely road through the wilderness: \"down from Jerusalem\" is literal.", refs: ["luk 10:30"] },
  { name: "Swine and husks", t: "Pigs were unclean under the law, so feeding them is as low as a Jewish son could fall. The \"husks\" are usually taken to be carob pods.", refs: ["luk 15:15-16", "lev 11:7"] },
  { name: "Fig trees", t: "A fig tree could be expected to fruit within a few years; the owner has waited three, and the dresser asks for a fourth. Under the law the fruit of a new tree was not eaten until the fifth year.", refs: ["luk 13:7", "lev 19:23-25"] },
  { name: "Weddings", t: "A village wedding could last days. The bridegroom came to fetch his bride at a time not fixed in advance, and guests were invited ahead and then called when the feast was ready.", refs: ["mat 25:5-6", "luk 14:17"] },
];

/* ---------------- questions ---------------- */

export const QUESTIONS: string[] = [
  "Nathan, the woman of Tekoa and the prophet in 1 Kings 20 all get a king to judge a case before he knows it is his own. Why do you think a story gets past our defences when a plain accusation would not?",
  "In Luke 15 the father runs to the younger son and also goes out to the elder. Which son do you find it easier to be?",
  "The labourers in the vineyard all get the same pay. Does that seem fair to you? What does the householder's question, \"is thine eye evil, because I am good?\", ask of the reader?",
  "Jesus explains the sower and the tares but leaves most parables unexplained. What is gained by leaving a story open?",
  "The lawyer asked \"who is my neighbour?\" and Jesus asked \"who was a neighbour?\" What changes between the two questions?",
  "Several parables end with no ending: the elder brother outside, the fig tree's last year. Why might Jesus stop there?",
  "The servant with one talent says, \"I was afraid.\" How does fear shape what we do with what we have been given?",
  "Read Augustine's good Samaritan alongside the plain story. What does each way of reading notice that the other misses?",
];
