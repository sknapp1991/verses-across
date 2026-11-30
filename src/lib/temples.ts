/**
 * Tabernacle and Temples: deep research for the private lab (my brother, Nov 30, hub 5b66eaa8). Read by
 * src/components/temples-view.tsx.
 *
 * A reference is a short string: "exo 25", "1ki 6-7", "exo 25:10-22", "1ma 4:52-59". Book ids are the site's own
 * (data/catalog.json). Every reference was checked against the KJV on disk on Nov 30, and dimensions are given in the
 * KJV's own words. Views are attributed ("in Jewish tradition", "Hebrews reads"), never ranked. Dates are approximate
 * and say so; where scholars disagree, the page says that too.
 */
import { readHref, type BookRef } from "./catalog";
import { CHARACTERS_PATH, COVENANTS_PATH, KINGDOMS_PATH } from "./private-lab";

export type Ref = string;
/** A line of text with the passages it leans on. */
export type Line = { t: string; refs?: Ref[] };
export type View = { who: string; t: string; refs?: Ref[] };
/** A link to a sibling page in the private lab. */
export type LabLink = { label: string; href: string };
/** A measurement exactly as the KJV words it, with its value in cubits when it has one. */
export type Dim = { what: string; kjv: string; cubits?: number; ref?: Ref };

/** One thing on a plan: the Tabernacle, Solomon's Temple, or the high priest's garments. */
export type Item = {
  id: string;
  name: string;
  /** The Hebrew name, transliterated, with its meaning. */
  hebrew?: string;
  dims: Dim[];
  dimNote?: string;
  materials: string;
  purpose: Line;
  keyVerse: Ref;
  verses: Ref[];
  views: View[];
  links?: LabLink[];
};

export type Moment = { name: string; when?: string; ref?: Ref; t: string; more?: Ref[]; links?: LabLink[] };
export type Row = { name: string; t: string; refs?: Ref[]; links?: LabLink[] };

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", lev: "Lev", num: "Num", deu: "Deut", jos: "Josh", jdg: "Judg", "1sa": "1 Sam", "2sa": "2 Sam",
  "1ki": "1 Kgs", "2ki": "2 Kgs", "1ch": "1 Chr", "2ch": "2 Chr", ezr: "Ezra", neh: "Neh", psa: "Ps", isa: "Isa", jer: "Jer",
  lam: "Lam", ezk: "Ezek", dan: "Dan", hos: "Hos", hag: "Hag", zec: "Zech", mal: "Mal", "1ma": "1 Macc", "2ma": "2 Macc",
  mat: "Matt", mrk: "Mark", luk: "Luke", jhn: "John", act: "Acts", rom: "Rom", "1co": "1 Cor", "2co": "2 Cor", eph: "Eph",
  heb: "Heb", "1pe": "1 Pet", rev: "Rev",
};

export type Parsed = { book: string; chapter: number; verse?: number; endChapter?: number; endVerse?: number };

/** "exo 25:10-22" → its parts; null if it isn't one. */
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

/** "Ex 25:10-22". */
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

/* ---------------- links to the lab's other pages ---------------- */

const person = (id: string, label: string): LabLink => ({ label, href: `${CHARACTERS_PATH}#c=${id}` });
const L = {
  sinai: { label: "Covenants: Sinai and the tablets", href: `${COVENANTS_PATH}#cov-sinai` },
  priestly: { label: "Covenants: the priesthood", href: `${COVENANTS_PATH}#cov-priestly` },
  davidCov: { label: "Covenants: David's house", href: `${COVENANTS_PATH}#cov-david` },
  newCov: { label: "Covenants: the new covenant", href: `${COVENANTS_PATH}#cov-new` },
  exile: { label: "Kingdoms: exile and return", href: `${KINGDOMS_PATH}#exile` },
  whoRuled: { label: "Kingdoms: who ruled Israel when", href: `${KINGDOMS_PATH}#who-ruled` },
  daniel: { label: "Kingdoms: Daniel's kingdoms", href: `${KINGDOMS_PATH}#daniel` },
  moses: person("moses", "Moses"),
  aaron: person("aaron", "Aaron"),
  joshua: person("joshua", "Joshua"),
  eli: person("eli", "Eli"),
  hannah: person("hannah", "Hannah"),
  samuel: person("samuel", "Samuel"),
  david: person("david", "David"),
  solomon: person("solomon", "Solomon"),
  hezekiah: person("hezekiah", "Hezekiah"),
  josiah: person("josiah", "Josiah"),
  jeremiah: person("jeremiah", "Jeremiah"),
  ezekiel: person("ezekiel", "Ezekiel"),
  daniel2: person("daniel", "Daniel"),
  nebuchadnezzar: person("nebuchadnezzar", "Nebuchadnezzar"),
  cyrus: person("cyrus", "Cyrus"),
  ezra: person("ezra", "Ezra"),
  nehemiah: person("nehemiah", "Nehemiah"),
  herod: person("herod-great", "Herod the Great"),
  zacharias: person("zacharias", "Zacharias"),
  jesus: person("jesus", "Jesus"),
  peter: person("peter", "Peter"),
  stephen: person("stephen", "Stephen"),
  paul: person("paul", "Paul"),
};

/* ---------------- the cubit ---------------- */

/** Metres per cubit used for the "about" figures: the common cubit, roughly 44 to 45 cm. */
export const CUBIT_M = 0.45;
/** Rough metres for a number of cubits, for the notes. */
export const metres = (c: number) => {
  const v = c * CUBIT_M;
  return String(v < 10 ? Math.round(v * 10) / 10 : Math.round(v));
};
export const CUBIT_NOTE =
  `Nobody knows the exact cubit. It was a forearm, elbow to fingertip. Most estimates for the common cubit are about 44 to 45 cm (about 18 inches); a longer 'royal' cubit of about 52 cm was also used, and Ezekiel's measuring cubit is 'a cubit and an hand breadth' (Ezek 40:5). Chronicles says Solomon's Temple was measured in 'cubits after the first measure' (2 Chr 3:3), probably the older, longer cubit. The metres here use ${CUBIT_M} m, so treat them as rough.`;

/* ---------------- 1. the Tabernacle, item by item ---------------- */

export const TABERNACLE: Item[] = [
  {
    id: "court",
    name: "The court",
    hebrew: "chatser, \"enclosure\"",
    dims: [
      { what: "Length", kjv: "an hundred cubits", cubits: 100, ref: "exo 27:18" },
      { what: "Breadth", kjv: "fifty every where", cubits: 50, ref: "exo 27:18" },
      { what: "Height of the hangings", kjv: "five cubits", cubits: 5, ref: "exo 27:18" },
    ],
    materials: "Hangings of fine twined linen on pillars with sockets of brass, hooks and fillets of silver: twenty pillars on each long side, ten on the west.",
    purpose: {
      t: "A fence of white linen around the holy ground. Any Israelite could bring an offering into the court; only priests went into the tent. The camp pitched all around it.",
      refs: ["exo 27:9-19", "exo 38:9-20"],
    },
    keyVerse: "exo 27:18",
    verses: ["exo 27:9-19", "exo 38:9-20"],
    views: [
      { who: "Jewish tradition", t: "The rabbis saw the camp in rings of growing holiness: the camp of Israel, the camp of the Levites, and the camp of the Presence, which began at the court. Later Jerusalem was mapped the same way.", refs: ["num 2:2", "num 2:17"] },
      { who: "Christian typology", t: "Many Christian readers take the court, the Holy Place and the Most Holy Place as steps of nearness to God, opened in Christ ('boldness to enter into the holiest').", refs: ["heb 10:19-20"] },
    ],
  },
  {
    id: "gate",
    name: "The gate",
    hebrew: "sha'ar he-chatser, \"gate of the court\"",
    dims: [
      { what: "Width of the gate's hanging", kjv: "an hanging of twenty cubits", cubits: 20, ref: "exo 27:16" },
      { what: "Hangings on each side of it", kjv: "fifteen cubits", cubits: 15, ref: "exo 27:14" },
    ],
    materials: "A screen of blue, purple, scarlet and fine twined linen, needlework, on four pillars.",
    purpose: { t: "The only way in, on the east side, facing the sunrise, where Judah's camp pitched.", refs: ["exo 27:13-16", "num 2:3"] },
    keyVerse: "exo 27:16",
    verses: ["exo 27:13-16", "exo 38:18-19"],
    views: [
      { who: "Christian typology", t: "Many preachers link the one gate with Jesus' words \"I am the door\" (John 10:9). Hebrews does not make this link itself; it is a later reading.", refs: ["jhn 10:9"] },
      { who: "Jewish tradition", t: "Entering from the east, the worshipper walks west, away from the sunrise. The Mishnah (Sukkah 5:4) recalls priests at the Temple's east gate turning west to say: our fathers here faced east and bowed to the sun, but our eyes are to the LORD (compare Ezekiel's vision).", refs: ["ezk 8:16"] },
    ],
  },
  {
    id: "altar",
    name: "The bronze altar",
    hebrew: "mizbach ha-olah, \"altar of the burnt offering\"",
    dims: [
      { what: "Length", kjv: "five cubits long", cubits: 5, ref: "exo 27:1" },
      { what: "Breadth", kjv: "five cubits broad", cubits: 5, ref: "exo 27:1" },
      { what: "Height", kjv: "three cubits", cubits: 3, ref: "exo 27:1" },
    ],
    materials: "Shittim (acacia) wood overlaid with brass (bronze), a horn at each corner, a grate of network, carried on staves. The KJV's 'brass' means bronze or copper.",
    purpose: {
      t: "The first thing you met: the place of the burnt offerings and the daily lambs. Its fire was never to go out. Blood was put on its horns.",
      refs: ["exo 29:38-42", "lev 6:13", "lev 4:25"],
    },
    keyVerse: "exo 27:1",
    verses: ["exo 27:1-8", "exo 38:1-7", "lev 1"],
    views: [
      { who: "Jewish tradition", t: "Korban, 'offering', comes from the root 'to draw near': sacrifice as a way of coming close. After 70 CE the rabbis taught that prayer, study and kindness take its place (see the last section).", refs: ["hos 14:2"] },
      { who: "Christian typology", t: "Hebrews says Christians 'have an altar', and reads the sacrifices as shadows of Christ's one offering.", refs: ["heb 13:10", "heb 10:1-12"] },
    ],
  },
  {
    id: "laver",
    name: "The laver",
    hebrew: "kiyyor, \"basin\"",
    dims: [],
    dimNote: "Exodus gives no size or shape for the laver.",
    materials: "Brass, with a foot (stand) of brass, made from 'the lookingglasses of the women' who served at the door of the tent.",
    purpose: { t: "Between the altar and the tent. Aaron and his sons washed their hands and feet before going in or serving at the altar, \"that they die not\".", refs: ["exo 30:17-21", "exo 40:30-32"] },
    keyVerse: "exo 30:18",
    verses: ["exo 30:17-21", "exo 38:8", "exo 40:30-32"],
    views: [
      { who: "Jewish tradition", t: "A midrash (cited by Rashi on Ex 38:8) says Moses at first refused the women's mirrors as vain, and God told him to take them: they were dearer than everything, because with them the women kept their families going in Egypt.", refs: ["exo 38:8"] },
      { who: "Christian typology", t: "Many read the washing before drawing near as a picture of cleansing, and point to 'washing of water by the word' and 'our bodies washed with pure water'.", refs: ["eph 5:26", "heb 10:22"] },
    ],
  },
  {
    id: "tent",
    name: "The tent and its door",
    hebrew: "mishkan, \"dwelling\"; ohel mo'ed, \"tent of meeting\"",
    dims: [
      { what: "Each upright board", kjv: "Ten cubits shall be the length of a board", cubits: 10, ref: "exo 26:16" },
      { what: "Width of a board", kjv: "a cubit and a half", cubits: 1.5, ref: "exo 26:16" },
      { what: "Boards on the south side (and the north)", kjv: "twenty boards", ref: "exo 26:18" },
      { what: "Boards at the west end", kjv: "six boards", ref: "exo 26:22" },
      { what: "Each inner curtain", kjv: "eight and twenty cubits ... four cubits", cubits: 28, ref: "exo 26:2" },
      { what: "Each goats' hair curtain", kjv: "thirty cubits ... four cubits", cubits: 30, ref: "exo 26:8" },
    ],
    dimNote:
      "Exodus never states the tent's overall size. Working it out from the boards (20 × 1.5 cubits along each side) gives the usual figure of about 30 cubits long, 10 wide and 10 high; the west end's six boards plus two corner boards are reckoned differently by different scholars.",
    materials: "Gold-covered acacia boards in silver sockets; ten inner curtains of linen with blue, purple and scarlet and woven cherubim; then goats' hair, rams' skins dyed red, and an outer covering (KJV 'badgers' skins'; the Hebrew tachash is uncertain). The door was a needlework hanging on five pillars.",
    purpose: { t: "God's dwelling in the middle of the camp, built to be taken apart and carried. 'Tent of meeting' because there God met with Moses and Israel.", refs: ["exo 25:8", "exo 29:42-43", "num 4"] },
    keyVerse: "exo 25:8",
    verses: ["exo 26", "exo 36:8-38"],
    views: [
      { who: "Jewish tradition (Rashi and Ramban)", t: "Rashi held that the Tabernacle was commanded after the golden calf, as a sign of forgiveness; Ramban held that it continues Sinai, a portable mountain where the glory that rested on Sinai would keep resting among the people.", refs: ["exo 24:16", "exo 40:34"] },
      { who: "Josephus and Philo", t: "Both first-century Jewish writers read the Tabernacle as a picture of the universe: the outer room as earth and sea, the inner room as heaven (Josephus, Antiquities 3.181).", },
      { who: "Christian typology", t: "John writes that the Word 'dwelt among us', using the Greek verb for pitching a tent (skenoo). Hebrews calls the earthly tent 'the example and shadow of heavenly things'.", refs: ["jhn 1:14", "heb 8:5", "heb 9:11"] },
    ],
    links: [L.moses],
  },
  {
    id: "holy",
    name: "The Holy Place",
    hebrew: "ha-qodesh, \"the holy\"",
    dims: [],
    dimNote: `No size is given; worked out from the boards and curtains it is usually reckoned 20 cubits long and 10 wide (about ${metres(20)} × ${metres(10)} m).`,
    materials: "Inside the gold-covered boards, under the woven curtains with cherubim. No window: the lampstand was its only light.",
    purpose: { t: "The first room, where the priests served every day: trimming the lamps, burning incense, setting the bread.", refs: ["heb 9:2", "heb 9:6"] },
    keyVerse: "heb 9:2",
    verses: ["exo 26:33-35", "exo 40:22-27"],
    views: [
      { who: "Christian typology", t: "Hebrews calls it 'the first' tabernacle and reads it as the age of the old order, whose standing showed the way into the holiest was not yet open.", refs: ["heb 9:6-8"] },
    ],
  },
  {
    id: "lampstand",
    name: "The lampstand (menorah)",
    hebrew: "menorah, \"lampstand\" (KJV \"candlestick\")",
    dims: [{ what: "Gold in it", kjv: "a talent of pure gold", ref: "exo 25:39" }],
    dimNote: "Exodus gives no height. Rabbinic tradition (Talmud, Menachot 28b) says 18 handbreadths. A talent was very roughly 30 to 35 kg.",
    materials: "One piece of beaten pure gold: a central shaft with six branches, three each side, with cups like almond blossoms, knops and flowers; seven lamps.",
    purpose: { t: "On the south side, opposite the table. Its lamps burned with pure olive oil from evening to morning, every night.", refs: ["exo 26:35", "exo 27:20-21", "lev 24:2-4"] },
    keyVerse: "exo 25:31",
    verses: ["exo 25:31-40", "exo 37:17-24", "num 8:1-4"],
    views: [
      { who: "Jewish tradition", t: "The menorah became the main symbol of Judaism in the ancient world, carved on synagogues and tombs, and is today the emblem of the State of Israel. Its almond-blossom cups echo Aaron's rod that budded with almonds.", refs: ["num 17:8"] },
      { who: "Josephus", t: "Its seven lamps stand for the seven planets known in antiquity (Antiquities 3.182)." },
      { who: "Christian typology", t: "Many link it with Jesus' 'I am the light of the world', spoken in the temple's treasury, and with the seven golden candlesticks of Revelation.", refs: ["jhn 8:12", "jhn 8:20", "rev 1:12-20"] },
    ],
  },
  {
    id: "table",
    name: "The table of showbread",
    hebrew: "shulchan, with lechem ha-panim, \"bread of the Presence\" (KJV \"shewbread\")",
    dims: [
      { what: "Length", kjv: "two cubits", cubits: 2, ref: "exo 25:23" },
      { what: "Breadth", kjv: "a cubit", cubits: 1, ref: "exo 25:23" },
      { what: "Height", kjv: "a cubit and a half", cubits: 1.5, ref: "exo 25:23" },
    ],
    materials: "Acacia wood overlaid with pure gold, a crown (rim) of gold, rings and staves; dishes, spoons, covers and bowls of pure gold.",
    purpose: { t: "On the north side. Twelve loaves, set out fresh every Sabbath in two rows, then eaten by the priests in the holy place.", refs: ["exo 26:35", "lev 24:5-9"] },
    keyVerse: "exo 25:30",
    verses: ["exo 25:23-30", "exo 37:10-16", "lev 24:5-9"],
    views: [
      { who: "Jewish tradition", t: "The twelve loaves are usually tied to the twelve tribes, always before God. The Talmud tells that the bread was still warm a week later when it was taken out (Chagigah 26b), and a later teaching made every Jewish table a little altar.", refs: ["lev 24:8"] },
      { who: "Christian typology", t: "Many read it alongside 'I am the bread of life' and the Lord's Supper. Jesus himself cited David eating the showbread at Nob.", refs: ["jhn 6:35", "mrk 2:25-26"] },
    ],
  },
  {
    id: "incense",
    name: "The altar of incense",
    hebrew: "mizbach ha-qetoret, \"altar of incense\"",
    dims: [
      { what: "Length", kjv: "A cubit", cubits: 1, ref: "exo 30:2" },
      { what: "Breadth", kjv: "a cubit", cubits: 1, ref: "exo 30:2" },
      { what: "Height", kjv: "two cubits", cubits: 2, ref: "exo 30:2" },
    ],
    materials: "Acacia wood overlaid with pure gold, with horns and a crown of gold. The incense had a set recipe (stacte, onycha, galbanum, frankincense) and was not to be copied for private use.",
    purpose: { t: "Right in front of the veil. Sweet incense every morning and evening, when the lamps were tended. Once a year its horns were cleansed with blood.", refs: ["exo 30:6-10", "exo 30:34-38"] },
    keyVerse: "exo 30:8",
    verses: ["exo 30:1-10", "exo 37:25-29", "luk 1:8-11"],
    views: [
      { who: "Jewish and Christian readers", t: "Incense rising is a picture of prayer: 'Let my prayer be set forth before thee as incense'. Zacharias was burning incense here when the angel came, while the people prayed outside.", refs: ["psa 141:2", "luk 1:9-10"] },
      { who: "Christian typology", t: "Revelation shows the prayers of the saints offered with incense on a golden altar before the throne. Hebrews 9:4 mentions a 'golden censer' with the holiest; readers disagree whether it means this altar.", refs: ["rev 8:3-4", "heb 9:4"] },
    ],
  },
  {
    id: "veil",
    name: "The veil",
    hebrew: "parokhet, \"veil, curtain\"",
    dims: [],
    dimNote: "No size is given. It hung 'under the taches' (the clasps joining the curtains), which is how the rooms are usually worked out.",
    materials: "Blue, purple, scarlet and fine twined linen, cunning work, with cherubim woven in; on four pillars of gold-covered acacia with silver sockets.",
    purpose: { t: "It divided 'between the holy place and the most holy'. On the march it was taken down to wrap the ark.", refs: ["exo 26:33", "num 4:5"] },
    keyVerse: "exo 26:33",
    verses: ["exo 26:31-33", "exo 36:35-36", "lev 16:2", "mat 27:51"],
    views: [
      { who: "Christian typology", t: "At Jesus' death 'the veil of the temple was rent in twain from the top to the bottom'. Hebrews reads the veil as his flesh, through which the way into the holiest is opened.", refs: ["mat 27:51", "heb 10:19-20", "heb 6:19-20"] },
      { who: "Josephus", t: "In Herod's temple the curtain at the entrance to the hall was a Babylonian tapestry embroidered with the heavens (Jewish War 5.212-214). The Mishnah (Yoma 5:1) says there were two curtains a cubit apart." },
    ],
  },
  {
    id: "holiest",
    name: "The Most Holy Place",
    hebrew: "qodesh ha-qodashim, \"holy of holies\"",
    dims: [],
    dimNote: `No size is given; worked out from the boards it is usually reckoned a cube of 10 cubits (about ${metres(10)} m). Solomon's inner room was a cube too, of 20 cubits.`,
    materials: "Behind the veil, in darkness: only the ark with its mercy seat.",
    purpose: { t: "God's throne room. The high priest alone went in, once a year on the Day of Atonement, with incense and blood.", refs: ["lev 16:2", "lev 16:12-16", "heb 9:7"] },
    keyVerse: "heb 9:7",
    verses: ["exo 26:33-34", "lev 16"],
    views: [
      { who: "Jewish tradition", t: "The holiest place on earth. In the Second Temple it stood empty, the ark long gone; the Mishnah says a stone, the even shetiyah ('foundation stone'), stood in its place (Yoma 5:2).", refs: ["jer 3:16"] },
      { who: "Christian typology", t: "Revelation's new Jerusalem is a cube ('the length and the breadth and the height of it are equal'), which many read as the whole city become the Most Holy Place.", refs: ["rev 21:16", "rev 21:22"] },
    ],
  },
  {
    id: "ark",
    name: "The ark of the covenant",
    hebrew: "aron ha-berit, \"chest of the covenant\"; aron ha-edut, \"ark of the testimony\"",
    dims: [
      { what: "Length", kjv: "two cubits and a half", cubits: 2.5, ref: "exo 25:10" },
      { what: "Breadth", kjv: "a cubit and a half", cubits: 1.5, ref: "exo 25:10" },
      { what: "Height", kjv: "a cubit and a half", cubits: 1.5, ref: "exo 25:10" },
    ],
    materials: "A chest of acacia wood overlaid with pure gold inside and out, a crown of gold round about, four gold rings and staves that were never to be taken out.",
    purpose: {
      t: "It held 'the testimony', the two tablets of the covenant. Exodus and Numbers also put a pot of manna and Aaron's rod 'before the testimony'; Hebrews says they were inside it, while 1 Kings says that by Solomon's day there was 'nothing in the ark save the two tables of stone'.",
      refs: ["exo 25:16", "exo 16:33-34", "num 17:10", "heb 9:4", "1ki 8:9"],
    },
    keyVerse: "exo 25:10",
    verses: ["exo 25:10-16", "exo 37:1-5", "deu 10:1-5"],
    views: [
      { who: "Jewish tradition", t: "The Talmud says the broken first tablets lay in the ark beside the whole ones (Bava Batra 14b). On where it went, rabbinic tradition says Josiah hid it (Yoma 52b); 2 Maccabees says Jeremiah hid it in a cave on Mount Nebo.", refs: ["2ch 35:3", "2ma 2:4-8"] },
      { who: "Ethiopian Orthodox tradition", t: "The Ethiopian Church holds that the ark rests in a chapel at Aksum, and every church keeps a tabot, a consecrated tablet standing for it. No outsider has been allowed to see it." },
      { who: "Christian typology", t: "Revelation sees 'the ark of his testament' in the temple in heaven.", refs: ["rev 11:19"] },
    ],
    links: [L.sinai],
  },
  {
    id: "mercy",
    name: "The mercy seat and the cherubim",
    hebrew: "kapporet, \"covering, place of atonement\"; keruvim",
    dims: [
      { what: "Length", kjv: "two cubits and a half", cubits: 2.5, ref: "exo 25:17" },
      { what: "Breadth", kjv: "a cubit and a half", cubits: 1.5, ref: "exo 25:17" },
    ],
    dimNote: "No size is given for the cherubim; they were beaten out of the same gold as the mercy seat, at its two ends.",
    materials: "A slab of pure gold for the lid, with two cherubim of beaten gold facing each other, wings spread over it.",
    purpose: {
      t: "The place where God said, \"there I will meet with thee\", speaking from between the cherubim. On the Day of Atonement the high priest sprinkled blood on it and before it.",
      refs: ["exo 25:22", "num 7:89", "lev 16:14-15"],
    },
    keyVerse: "exo 25:22",
    verses: ["exo 25:17-22", "exo 37:6-9", "lev 16:14-15"],
    views: [
      { who: "Jewish tradition", t: "The name is from kipper, 'to cover, atone', the root of Yom Kippur. God is called the one who 'dwellest between the cherubims', the ark as his footstool and throne. The Talmud says the cherubim's faces turned toward each other when Israel did God's will (Bava Batra 99a).", refs: ["psa 80:1", "1ch 28:2"] },
      { who: "Christian typology", t: "The Greek Old Testament calls the mercy seat hilasterion; Hebrews uses that word for it, and Paul uses it of Christ, 'set forth to be a propitiation' (Rom 3:25).", refs: ["heb 9:5", "rom 3:25"] },
    ],
  },
];

/** The camp around the Tabernacle (Num 2-3). Numbers are as the KJV gives them. */
export const CAMP = {
  sides: [
    { side: "East", leader: "Judah", tribes: [["Judah", 74600], ["Issachar", 54400], ["Zebulun", 57400]], total: 186400, order: "first", ref: "num 2:3-9" },
    { side: "South", leader: "Reuben", tribes: [["Reuben", 46500], ["Simeon", 59300], ["Gad", 45650]], total: 151450, order: "second", ref: "num 2:10-16" },
    { side: "West", leader: "Ephraim", tribes: [["Ephraim", 40500], ["Manasseh", 32200], ["Benjamin", 35400]], total: 108100, order: "third", ref: "num 2:18-24" },
    { side: "North", leader: "Dan", tribes: [["Dan", 62700], ["Asher", 41500], ["Naphtali", 53400]], total: 157600, order: "last", ref: "num 2:25-31" },
  ] as { side: string; leader: string; tribes: [string, number][]; total: number; order: string; ref: Ref }[],
  levites: [
    { side: "East", who: "Moses, Aaron and his sons", ref: "num 3:38" },
    { side: "South", who: "Kohathites", ref: "num 3:29" },
    { side: "West", who: "Gershonites", ref: "num 3:23" },
    { side: "North", who: "Merarites", ref: "num 3:35" },
  ],
  total: 603550,
  note: "The tribes camped 'far off about the tabernacle' in four groups of three under their standards, with the Levites in an inner ring and the priests at the entrance on the east. On the march Judah's camp went first and Dan's last, with the Tabernacle in the middle. The total of men of fighting age is 603,550 (Num 2:32). How to read such large numbers is debated: some take them as given, others suggest the Hebrew 'elef' here meant a clan or unit rather than a thousand.",
  refs: ["num 2:2", "num 2:17", "num 2:32", "num 10:14-28"],
};

/* ---------------- 2. builders and craft ---------------- */

export const BUILDERS: Row[] = [
  {
    name: "Bezalel (KJV Bezaleel)",
    t: "Son of Uri, son of Hur, of Judah: the first person in the Bible said to be filled with the spirit of God, and for craft: wisdom, understanding and knowledge in gold, silver, brass, stone and wood. Exodus says he made the ark himself. His name is usually read as 'in the shadow of God'. The Talmud says he was only thirteen (Sanhedrin 69b) and that he 'knew how to combine the letters by which heaven and earth were made' (Berakhot 55a). His bronze altar was still at Gibeon in Solomon's day.",
    refs: ["exo 31:1-5", "exo 35:30-33", "exo 37:1", "exo 38:22", "2ch 1:5"],
  },
  {
    name: "Oholiab (KJV Aholiab)",
    t: "Son of Ahisamach, of Dan: an engraver, designer and embroiderer in blue, purple, scarlet and fine linen. God put it in both men's hearts 'that he may teach': they trained others, not just worked alone. Rashi notes the pairing: one from Judah, the leading tribe, and one from Dan, among the lowliest.",
    refs: ["exo 31:6", "exo 35:34-35", "exo 38:23"],
  },
  {
    name: "Every wise-hearted person",
    t: "The work was shared: 'all that are wise hearted'. Women spun blue, purple, scarlet and linen yarn and goats' hair; the leaders brought the onyx and the breastplate stones, the spices and the oil.",
    refs: ["exo 31:6", "exo 35:10", "exo 35:25-28", "exo 36:1-2"],
  },
  {
    name: "The freewill offering",
    t: "Nothing was taxed except the half shekel of silver for the sockets. Everything else came from 'every man that giveth it willingly with his heart'. The people brought so much that the builders told Moses, 'The people bring much more than enough', and Moses had it proclaimed through the camp to stop. The only time in the Bible a collection had to be halted for having too much.",
    refs: ["exo 25:2", "exo 35:21-29", "exo 36:5-7", "exo 30:13-16"],
  },
  {
    name: "What it took",
    t: "Gold: twenty-nine talents and 730 shekels. Silver: a hundred talents and 1,775 shekels. Brass: seventy talents and 2,400 shekels. At a rough 30 kg to the talent, that is about a tonne of gold and over three tonnes of silver, though talent weights are estimates.",
    refs: ["exo 38:24-31"],
  },
  {
    name: "Made after the pattern",
    t: "Moses was told to make everything 'after their pattern, which was shewed thee in the mount'. When it was done, he looked at all the work, saw it was made as commanded, 'and Moses blessed them'. Hebrews quotes the pattern verse to call the Tabernacle a copy of a heavenly original.",
    refs: ["exo 25:9", "exo 25:40", "exo 39:42-43", "heb 8:5"],
  },
  {
    name: "The glory fills it",
    t: "It was set up on the first day of the first month of the second year. Then 'a cloud covered the tent of the congregation, and the glory of the LORD filled the tabernacle', so that Moses himself could not go in. From then on the cloud by day and fire by night over it led every move.",
    refs: ["exo 40:17", "exo 40:34-38", "num 9:15-23"],
    links: [L.moses],
  },
];

/* ---------------- 3. the Tabernacle's journey ---------------- */

export const JOURNEY: Moment[] = [
  {
    name: "Sinai",
    when: "Second year after the Exodus",
    ref: "exo 40:17",
    t: "Built and raised at the foot of the mountain; about a year after leaving Egypt. On the twentieth day of the second month of the second year the cloud lifted and the camp set out, the Levites carrying the parts and the ark going before them.",
    more: ["num 10:11-12", "num 10:33", "num 4"],
  },
  {
    name: "Across the Jordan to Gilgal",
    when: "Under Joshua",
    ref: "jos 4:19",
    t: "The priests carried the ark into the Jordan and the river stood still. Israel camped at Gilgal. The text doesn't say the Tabernacle was pitched there, but Jewish tradition says it stood at Gilgal for 14 years (Talmud, Zevachim 118b). The ark also went to Mount Ebal near Shechem for the covenant reading.",
    more: ["jos 3:14-17", "jos 5:10", "jos 8:33"],
    links: [L.joshua],
  },
  {
    name: "Shiloh",
    when: "Joshua to Eli",
    ref: "jos 18:1",
    t: "'The whole congregation ... set up the tabernacle of the congregation there.' Shiloh was the centre of worship through the judges: Hannah prayed there, and the boy Samuel slept by the ark 'ere the lamp of God went out'. By then it had a doorpost and is called 'the temple of the LORD', so it may have become a more lasting building. Tradition gives it 369 years (Zevachim 118b). Excavations at Khirbet Seilun found the town destroyed in the mid-11th century BCE, which many archaeologists link with the Philistine war; this is a reading of the evidence, not an inscription.",
    more: ["jdg 18:31", "1sa 1:9", "1sa 3:3", "jer 7:12", "psa 78:60"],
    links: [L.eli, L.hannah, L.samuel],
  },
  {
    name: "The ark captured",
    when: "c. 1050 BCE (approximate)",
    ref: "1sa 4:11",
    t: "Israel took the ark into battle at Ebenezer as if it were a charm. The Philistines won, took the ark and killed Eli's sons; Eli fell and died at the news. His daughter-in-law named her baby Ichabod: 'The glory is departed from Israel'.",
    more: ["1sa 4:1-22"],
    links: [L.eli],
  },
  {
    name: "Among the Philistines, and back",
    when: "Seven months",
    ref: "1sa 6:1",
    t: "In Ashdod the statue of Dagon fell on its face before the ark, twice. Plague followed it to Gath and Ekron. The Philistines sent it back on a new cart pulled by two milk cows, with gold offerings, to Beth-shemesh, where men died for looking into it. It then stayed at Kirjath-jearim, in the house of Abinadab, for twenty years and more.",
    more: ["1sa 5:1-12", "1sa 6:2-21", "1sa 7:1-2"],
  },
  {
    name: "Nob",
    when: "Saul's reign",
    ref: "1sa 21:6",
    t: "The Tabernacle's priests were now at Nob, near Jerusalem. David, running from Saul, ate the showbread there from the priest Ahimelech. Saul had the priests of Nob killed for it; only Abiathar escaped. Jesus later cited this story (Mark says 'in the days of Abiathar'; some read this as 'in the passage about Abiathar' or as naming the better-known priest, others as a slip of memory).",
    more: ["1sa 21:1-6", "1sa 22:9-23", "mrk 2:25-26"],
    links: [L.david],
  },
  {
    name: "Gibeon",
    when: "David and early Solomon",
    ref: "1ch 16:39",
    t: "The Tabernacle Moses made and the bronze altar stood at 'the high place that was at Gibeon', with Zadok and the priests serving there, while the ark was in a tent in Jerusalem: two centres for a time. Solomon offered a thousand burnt offerings at Gibeon, and there God appeared to him in a dream.",
    more: ["1ch 21:29", "2ch 1:3-6", "1ki 3:4-5"],
    links: [L.solomon],
  },
  {
    name: "The ark to Jerusalem",
    when: "c. 1000 BCE (approximate)",
    ref: "2sa 6:17",
    t: "David's first try used a cart, and Uzzah died steadying the ark. After three months at Obed-edom's house, the Levites carried it on their shoulders as the Law said, and David 'danced before the LORD with all his might' as it came into the city and into a tent he had pitched.",
    more: ["2sa 6:1-17", "1ch 15:2", "1ch 15:15"],
    links: [L.david, L.davidCov],
  },
  {
    name: "Into Solomon's Temple",
    when: "c. 960 BCE (approximate)",
    ref: "1ki 8:4",
    t: "The ark, 'the tabernacle of the congregation, and all the holy vessels' were brought up into the new Temple. The ark went into the inner room under the cherubim's wings. After this the Tabernacle itself disappears from the story.",
    more: ["1ki 8:1-11"],
    links: [L.solomon],
  },
  {
    name: "Where did the ark go?",
    ref: "jer 3:16",
    t: "The Bible never says. Josiah told the Levites to put it back in the house (2 Chr 35:3); Jeremiah foresaw a day when no one would miss it. 2 Maccabees says Jeremiah hid it on Mount Nebo; the Talmud says Josiah hid it; the Ethiopian Church says it is at Aksum. Many historians think Babylon took or destroyed it in 586, though the lists of what Babylon carried off don't name it.",
    more: ["2ch 35:3", "2ma 2:4-8", "2ki 25:13-17", "rev 11:19"],
    links: [L.josiah, L.jeremiah],
  },
];

/* ---------------- 4. Solomon's Temple ---------------- */

export const SOLOMON_ITEMS: Item[] = [
  {
    id: "porch",
    name: "The porch",
    hebrew: "ulam, \"porch, vestibule\"",
    dims: [
      { what: "Length (across the front)", kjv: "twenty cubits", cubits: 20, ref: "1ki 6:3" },
      { what: "Depth", kjv: "ten cubits", cubits: 10, ref: "1ki 6:3" },
      { what: "Height (Chronicles only)", kjv: "an hundred and twenty", cubits: 120, ref: "2ch 3:4" },
    ],
    dimNote: `Kings gives no height for the porch. Chronicles' 120 cubits (about ${metres(120)} m) would make it a tower four times the house's height; many scholars think it a copying slip, and some Greek and Syriac copies read 20. Others keep 120 as a tower.`,
    materials: "Stone, cedar, gold-covered within (Chronicles).",
    purpose: { t: "The entrance hall, facing east, with the two bronze pillars before it.", refs: ["1ki 7:21"] },
    keyVerse: "1ki 6:3",
    verses: ["1ki 6:3", "2ch 3:4"],
    views: [],
  },
  {
    id: "pillars",
    name: "Jachin and Boaz",
    hebrew: "Yakhin, \"he will establish\"; Bo'az, \"in him (it) is strength\"",
    dims: [
      { what: "Height of each pillar (Kings)", kjv: "eighteen cubits high apiece", cubits: 18, ref: "1ki 7:15" },
      { what: "Around each pillar", kjv: "a line of twelve cubits", cubits: 12, ref: "1ki 7:15" },
      { what: "Each capital (chapiter)", kjv: "five cubits", cubits: 5, ref: "1ki 7:16" },
      { what: "Height (Chronicles)", kjv: "thirty and five cubits high", cubits: 35, ref: "2ch 3:15" },
      { what: "Capital (2 Kings 25)", kjv: "three cubits", cubits: 3, ref: "2ki 25:17" },
    ],
    dimNote: "The accounts differ: 18 cubits in Kings and Jeremiah, 35 in Chronicles (perhaps the two together, or a different count); a 5-cubit capital in 1 Kings and Chronicles, 3 cubits in 2 Kings 25. Some suggest 2 Kings counts only the upper part of the capital, the 'wreathen work'; others suspect a copying difference. Jeremiah adds that they were hollow, four fingers thick.",
    materials: "Cast bronze by Hiram of Tyre, with capitals of lily-work, nets and two hundred pomegranates in rows.",
    purpose: { t: "Set up at the porch, the right one named Jachin and the left Boaz. Whether they held anything up or stood free is debated; most reconstructions make them free-standing.", refs: ["1ki 7:15-22", "2ch 3:15-17", "jer 52:21"] },
    keyVerse: "1ki 7:21",
    verses: ["1ki 7:15-22", "2ch 3:15-17", "jer 52:21-23"],
    views: [
      { who: "Scholars", t: "Many read the two names as the opening words of a royal blessing or oath (something like 'He will establish [the throne] ... in strength'); this is a guess. Pairs of columns flank temple doors at Tell Tayinat and in other temples of the region." },
      { who: "Christian readers", t: "Some link them with 'him that overcometh will I make a pillar in the temple of my God'.", refs: ["rev 3:12"] },
    ],
  },
  {
    id: "hall",
    name: "The main hall",
    hebrew: "heikhal, \"palace, temple\"",
    dims: [
      { what: "The whole house: length", kjv: "threescore cubits", cubits: 60, ref: "1ki 6:2" },
      { what: "Breadth", kjv: "twenty cubits", cubits: 20, ref: "1ki 6:2" },
      { what: "Height", kjv: "thirty cubits", cubits: 30, ref: "1ki 6:2" },
      { what: "The hall itself", kjv: "forty cubits long", cubits: 40, ref: "1ki 6:17" },
    ],
    materials: "Stone dressed at the quarry, so no hammer or iron tool was heard at the site; lined with cedar carved with gourds and open flowers, floored with fir, all overlaid with gold; doors of fir and olive wood carved with cherubim, palms and flowers.",
    purpose: { t: "Twice the Tabernacle's Holy Place. It held ten golden lampstands, five on each side, ten tables, and the golden altar of incense.", refs: ["1ki 6:7", "1ki 6:15-18", "1ki 7:48-50", "2ch 4:7-8"] },
    keyVerse: "1ki 6:2",
    verses: ["1ki 6:2", "1ki 6:15-18", "1ki 6:31-35"],
    views: [
      { who: "Scholars", t: "Heikhal comes from Sumerian e-gal, 'great house', through Akkadian: the same word means a king's palace. The Temple was the divine king's palace, next to the human king's." },
    ],
  },
  {
    id: "oracle",
    name: "The oracle (Most Holy Place)",
    hebrew: "devir, \"inner room\" (KJV \"oracle\")",
    dims: [
      { what: "Length", kjv: "twenty cubits in length", cubits: 20, ref: "1ki 6:20" },
      { what: "Breadth", kjv: "twenty cubits in breadth", cubits: 20, ref: "1ki 6:20" },
      { what: "Height", kjv: "twenty cubits in the height thereof", cubits: 20, ref: "1ki 6:20" },
    ],
    dimNote: "A perfect cube, twice the Tabernacle's in each direction. Its floor is usually thought to be raised, since the house was 30 cubits high and the oracle 20.",
    materials: "Overlaid with pure gold; Chronicles says fine gold 'amounting to six hundred talents'. Olive-wood doors with cherubim, palms and flowers.",
    purpose: { t: "The ark's resting place, under the wings of two great cherubim.", refs: ["1ki 8:6"] },
    keyVerse: "1ki 6:20",
    verses: ["1ki 6:16", "1ki 6:19-22", "2ch 3:8"],
    views: [],
    links: [L.sinai],
  },
  {
    id: "cherubim",
    name: "The great cherubim",
    hebrew: "keruvim",
    dims: [
      { what: "Height of each", kjv: "each ten cubits high", cubits: 10, ref: "1ki 6:23" },
      { what: "Each wing", kjv: "five cubits", cubits: 5, ref: "1ki 6:24" },
      { what: "Wing tip to wing tip", kjv: "ten cubits", cubits: 10, ref: "1ki 6:24" },
    ],
    materials: "Olive wood overlaid with gold.",
    purpose: { t: "Standing on the floor, their four wings stretched wall to wall across the room, touching in the middle over the ark. These were new, beside the small gold cherubim on the mercy seat.", refs: ["1ki 6:23-28", "2ch 3:10-13"] },
    keyVerse: "1ki 6:23",
    verses: ["1ki 6:23-28", "2ch 3:10-13"],
    views: [
      { who: "Scholars", t: "Winged guardian figures, often with human heads and animal bodies, flanked thrones and doorways across the ancient Near East. Many see the cherubim as the throne of an invisible God: no image sits on it." },
    ],
  },
  {
    id: "chambers",
    name: "The side chambers",
    dims: [
      { what: "Lowest storey", kjv: "five cubits broad", cubits: 5, ref: "1ki 6:6" },
      { what: "Middle storey", kjv: "six cubits broad", cubits: 6, ref: "1ki 6:6" },
      { what: "Top storey", kjv: "seven cubits broad", cubits: 7, ref: "1ki 6:6" },
    ],
    dimNote: "The walls stepped in at each level ('narrowed rests'), so the beams rested on ledges and were not set into the holy walls. Each storey was five cubits high (1 Kgs 6:10).",
    materials: "Stone and cedar; a winding stair to the upper levels.",
    purpose: { t: "Three storeys of rooms around three sides, probably storerooms for the Temple's treasures and offerings.", refs: ["1ki 6:5-10"] },
    keyVerse: "1ki 6:6",
    verses: ["1ki 6:5-10"],
    views: [
      { who: "Scholars", t: "'Ain Dara's temple in Syria has a similar corridor of side rooms around its walls; it is one of the closest known parallels to this plan." },
    ],
  },
  {
    id: "brazen-altar",
    name: "The bronze altar",
    dims: [
      { what: "Length", kjv: "twenty cubits the length thereof", cubits: 20, ref: "2ch 4:1" },
      { what: "Breadth", kjv: "twenty cubits the breadth thereof", cubits: 20, ref: "2ch 4:1" },
      { what: "Height", kjv: "ten cubits the height thereof", cubits: 10, ref: "2ch 4:1" },
    ],
    dimNote: "Only Chronicles gives these figures; Kings mentions the bronze altar (1 Kgs 8:64) without a size. Sixteen times the Tabernacle altar's floor area.",
    materials: "Brass (bronze).",
    purpose: { t: "In the court before the house, for the burnt offerings. At the dedication it was too small for all the offerings, so Solomon used the middle of the court as well.", refs: ["1ki 8:64", "2ch 7:7"] },
    keyVerse: "2ch 4:1",
    verses: ["2ch 4:1", "1ki 8:64", "2ki 16:14-15"],
    views: [],
  },
  {
    id: "sea",
    name: "The bronze sea",
    hebrew: "yam mutsaq, \"molten sea\"",
    dims: [
      { what: "Brim to brim", kjv: "ten cubits from the one brim to the other", cubits: 10, ref: "1ki 7:23" },
      { what: "Height", kjv: "five cubits", cubits: 5, ref: "1ki 7:23" },
      { what: "Around", kjv: "a line of thirty cubits did compass it", cubits: 30, ref: "1ki 7:23" },
      { what: "Held (Kings)", kjv: "two thousand baths", ref: "1ki 7:26" },
      { what: "Held (Chronicles)", kjv: "three thousand baths", ref: "2ch 4:5" },
    ],
    dimNote: "Ten across and thirty around is pi rounded to 3, or the outside width with the inside circumference (the rim was a handbreadth thick). The capacity differs: 2,000 baths in Kings, 3,000 in Chronicles. Some suggest 2,000 was its usual fill and 3,000 its full capacity; others suspect a copying difference. A bath is usually estimated at about 22 litres (some say up to about 40), which would make it 44,000 to 66,000 litres or more; the bath's size is uncertain too.",
    materials: "Cast bronze, a handbreadth thick, its brim like a cup with lily flowers, standing on twelve bronze oxen facing out, three to each direction.",
    purpose: { t: "For the priests to wash in. It stood at the right (south-east) side of the house.", refs: ["1ki 7:39", "2ch 4:6", "2ch 4:10"] },
    keyVerse: "1ki 7:23",
    verses: ["1ki 7:23-26", "2ch 4:2-6", "2ki 16:17", "2ki 25:13"],
    views: [
      { who: "Scholars", t: "Many link the name with the sea as a picture of chaos tamed by God, a theme of creation poems in the region. It is a suggestion, not stated in the text." },
    ],
  },
  {
    id: "lavers",
    name: "The ten lavers on wheeled stands",
    dims: [
      { what: "Each stand: length", kjv: "four cubits was the length of one base", cubits: 4, ref: "1ki 7:27" },
      { what: "Breadth", kjv: "four cubits the breadth thereof", cubits: 4, ref: "1ki 7:27" },
      { what: "Height", kjv: "three cubits the height of it", cubits: 3, ref: "1ki 7:27" },
      { what: "Each laver held", kjv: "forty baths", ref: "1ki 7:38" },
    ],
    materials: "Bronze stands on bronze wheels, decorated with lions, oxen, cherubim and palm trees.",
    purpose: { t: "Five on the right side of the house and five on the left, for washing the parts of the burnt offerings.", refs: ["1ki 7:38-39", "2ch 4:6"] },
    keyVerse: "1ki 7:38",
    verses: ["1ki 7:27-39", "2ch 4:6"],
    views: [
      { who: "Archaeology", t: "Bronze wheeled stands of a similar kind are known from Cyprus, from a little earlier, which helps scholars picture these." },
    ],
  },
];

export const SOLOMON: Row[] = [
  {
    name: "Why David didn't build it",
    t: "David wanted to: 'I dwell in an house of cedar, but the ark of God dwelleth within curtains.' God said his son would build it, and made David a house (a dynasty) instead. Chronicles adds that David had shed much blood. David gathered materials and gave Solomon a written pattern.",
    refs: ["2sa 7:1-13", "1ch 22:8-10", "1ch 28:11-19"],
    links: [L.david, L.davidCov],
  },
  {
    name: "The site: Mount Moriah",
    t: "Chronicles alone places it 'in mount Moriah ... in the threshingfloor of Ornan the Jebusite', where the plague stopped and David bought the floor and built an altar, refusing to offer 'that which doth cost me nothing'. Moriah is also where Abraham was sent to offer Isaac; Jewish tradition counts them the same place, and Genesis' wording leaves room for that without saying it.",
    refs: ["2ch 3:1", "2sa 24:18-25", "1ch 21:18-30", "gen 22:2"],
  },
  {
    name: "When and how long",
    t: "Begun in the fourth year of Solomon, in the month Zif, 'in the four hundred and eightieth year' after the Exodus; finished in the eleventh year in the month Bul: seven years. (His palace took thirteen.) That fourth year is usually dated about 966 BCE. Hiram, king of Tyre, sent cedar and fir; a craftsman also called Hiram, son of a widow and a Tyrian bronzeworker, cast the bronze. Kings calls his mother a widow of Naphtali, Chronicles a woman of Dan. A common reading: she was of Dan by birth and lived, or married, in Naphtali.",
    refs: ["1ki 6:1", "1ki 6:37-38", "1ki 7:1", "1ki 5:1-12", "1ki 7:13-14", "2ch 2:13-14"],
    links: [L.solomon],
  },
  {
    name: "The dedication",
    t: "At the feast in the seventh month the priests brought the ark in; 'the cloud filled the house of the LORD' and the priests could not stand to minister. Solomon prayed: 'the heaven and heaven of heavens cannot contain thee; how much less this house', and asked God to hear whoever prayed 'toward this place', foreigners included. Chronicles adds fire from heaven. A feast of fourteen days followed.",
    refs: ["1ki 8:1-11", "1ki 8:27-30", "1ki 8:41-43", "1ki 8:63-66", "2ch 5:13-14", "2ch 7:1-3"],
  },
  {
    name: "Four centuries of its story",
    t: "Plundered by Shishak of Egypt in Rehoboam's day; stripped by kings to pay tribute; Ahaz copied an altar he saw in Damascus; Hezekiah cleansed it and Manasseh filled it with altars to other gods; Josiah repaired it and the book of the law was found there. Jeremiah warned that trusting 'The temple of the LORD' would not save a city that did wrong.",
    refs: ["1ki 14:25-26", "2ki 16:10-18", "2ch 29:3-19", "2ki 21:4-7", "2ki 22:3-8", "jer 7:4"],
    links: [L.hezekiah, L.josiah, L.jeremiah],
  },
  {
    name: "Destroyed by Babylon, 586 BCE",
    t: "In the fifth month of Nebuchadnezzar's nineteenth year, Nebuzaradan 'burnt the house of the LORD'. The Babylonians broke up the pillars, stands and bronze sea and carried the metal away. Kings dates it the seventh day of the month, Jeremiah the tenth; Jewish tradition mourns on the ninth of Av. The Talmud (Taanit 29a) reconciles them: the Babylonians entered on the seventh, set the fire late on the ninth, and it burned through the tenth. Some scholars date the fall to 587. The Babylonian Chronicle records Nebuchadnezzar's capture of Jerusalem in 597; the tablet for 586 has not been found.",
    refs: ["2ki 25:8-17", "jer 52:12-23", "lam 2:7", "psa 137:1", "psa 74:3-8"],
    links: [L.nebuchadnezzar, L.exile],
  },
];

export const SOLOMON_SCHOLARS: Line[] = [
  { t: "No remains of Solomon's Temple have been identified. The Temple Mount is a holy site to Jews and Muslims and has never been systematically excavated, and the platform built later by Herod covers whatever is left. So the plan comes only from the texts." },
  { t: "Many archaeologists note that the plan (porch, hall, inner shrine in a row, entered on the long axis) matches temples built in Syria and southern Turkey in the same centuries. The closest usually named are 'Ain Dara in northern Syria (in use from about the 13th to the 8th century BCE, with side rooms around it and giant carved footprints at the door; badly damaged in 2018) and Tell Tayinat in southern Turkey (9th to 8th century BCE, with two column bases at its entrance). Scholars such as John Monson have argued these show the biblical plan fits its time and place. They do not date the Temple or prove its details." },
  { t: "Some scholars, especially those who see Solomon's kingdom as small, think the account in Kings is idealised or describes the Temple as it stood later. Others take it as a reliable early record. The evidence doesn't settle it." },
  { t: "Artifacts once claimed as Temple relics need care. A small ivory pomegranate inscribed 'holy to the priests, house of [God]' was bought by the Israel Museum in 1988; an Israeli expert committee judged the inscription a modern forgery in 2004, though a few scholars still defend it." },
];

/* ---------------- 5. Ezekiel's temple ---------------- */

export const EZEKIEL: { intro: Line; points: Line[]; views: View[]; links: LabLink[] } = {
  intro: {
    t: "In 573 BCE, 'in the five and twentieth year of our captivity ... in the fourteenth year after that the city was smitten', the priest-prophet Ezekiel was taken in a vision to a very high mountain and shown a temple measured out in full by a man with a measuring reed. It fills nine chapters, the longest temple description in the Bible.",
    refs: ["ezk 40:1-5"],
  },
  points: [
    { t: "Measured with a reed 'of six cubits long by the cubit and an hand breadth': a long cubit.", refs: ["ezk 40:5"] },
    { t: "Years before, Ezekiel had seen the glory leave the first Temple and the city by the east. Now he sees it come back 'from the way of the east' and fill the house.", refs: ["ezk 10:18-19", "ezk 11:23", "ezk 43:1-5"] },
    { t: "Only the sons of Zadok serve as priests; a 'prince' has a set part; the land is shared out anew among the twelve tribes.", refs: ["ezk 44:15-16", "ezk 45:7-8", "ezk 48:1-29"] },
    { t: "A river flows from under the threshold, growing deeper until it heals the Dead Sea, with trees on its banks whose leaves are 'for medicine'.", refs: ["ezk 47:1-12"] },
    { t: "The city's new name: 'The LORD is there'.", refs: ["ezk 48:35"] },
    { t: "The reason given for the vision: 'shew the house to the house of Israel, that they may be ashamed of their iniquities: and let them measure the pattern.'", refs: ["ezk 43:10-11"] },
  ],
  views: [
    { who: "Jewish tradition", t: "Usually read as the Third Temple, to be built in the days of the Messiah. Its laws differ from the Torah's in places; the Talmud tells that the book was nearly withdrawn until Hananiah ben Hezekiah reconciled them, burning three hundred jars of oil as he worked late into the night (Shabbat 13b). Some later commentators admit many details can't be pictured until Elijah comes to explain them." },
    { who: "Christian readings", t: "Some (dispensationalist) Christians expect a literal temple in a future thousand-year reign. Many others, from the early church on, read it as a picture fulfilled in Christ, the church and the new creation, noting that Revelation borrows its river and trees but has 'no temple therein'.", refs: ["rev 22:1-2", "rev 21:22", "jhn 7:37-39"] },
    { who: "Scholars", t: "Most see a programme for restoring worship written by a priest in exile, perhaps added to over time, never meant (or never able) to be built as described. The Second Temple did not follow it." },
  ],
  links: [L.ezekiel, L.exile],
};

/* ---------------- 6. the Second Temple ---------------- */

export const SECOND: Moment[] = [
  {
    name: "Cyrus's decree",
    when: "538 BCE (approximate)",
    ref: "ezr 1:2",
    t: "Cyrus of Persia let the exiles go home to rebuild, and gave back 5,400 gold and silver vessels Nebuchadnezzar had taken. The Aramaic copy of the decree in Ezra gives a size: 'the height thereof threescore cubits, and the breadth thereof threescore cubits'. The Cyrus Cylinder (found 1879) shows Cyrus returning other peoples' gods and people too, though it doesn't mention Judah.",
    more: ["ezr 1:1-11", "ezr 6:3-5"],
    links: [L.cyrus, L.exile],
  },
  {
    name: "Laughter and weeping",
    when: "c. 536 BCE",
    ref: "ezr 3:12",
    t: "Under Zerubbabel the governor and Jeshua the priest, the altar was built first, then the foundation laid with trumpets and singing. The young shouted for joy, but the old men who had seen the first house 'wept with a loud voice', 'so that the people could not discern the noise of the shout of joy from the noise of the weeping'.",
    more: ["ezr 3:1-13"],
  },
  {
    name: "Stopped, then started again",
    when: "c. 536 to 520 BCE",
    ref: "hag 2:3",
    t: "Opposition from neighbours halted the work for about sixteen years. Then the prophets Haggai and Zechariah stirred the people: 'Is it time for you ... to dwell in your cieled houses, and this house lie waste?' To those who thought it 'as nothing' beside the first, Haggai promised: 'The glory of this latter house shall be greater than of the former.' Zechariah: 'The hands of Zerubbabel have laid the foundation of this house; his hands shall also finish it.'",
    more: ["ezr 4:1-5", "ezr 4:24", "ezr 5:1-2", "hag 1:1-9", "hag 2:9", "zec 4:9"],
  },
  {
    name: "Finished",
    when: "516 or 515 BCE",
    ref: "ezr 6:15",
    t: "'Finished on the third day of the month Adar, which was in the sixth year of the reign of Darius', usually dated March 515 BCE (some say 516), about seventy years after the first was burned. It was dedicated with joy and the Passover kept. There was no ark in it.",
    more: ["ezr 6:14-22"],
    links: [L.ezra],
  },
  {
    name: "Nehemiah cleans house",
    when: "Mid-5th century BCE",
    ref: "neh 13:7",
    t: "Coming back to Jerusalem, Nehemiah found a temple storeroom given over to Tobiah, an opponent, and threw out his furniture. He restored the Levites' portions.",
    more: ["neh 13:4-13"],
    links: [L.nehemiah],
  },
  {
    name: "Desecrated, and rededicated: Hanukkah",
    when: "167 and 164 BCE",
    ref: "1ma 4:52",
    t: "The Seleucid king Antiochus IV looted the Temple and, on the fifteenth of Kislev in 167 BCE, set up 'the abomination of desolation upon the altar' (compare Daniel 11:31). After Judas Maccabeus retook Jerusalem, the Temple was cleansed and a new altar dedicated on the twenty-fifth of Kislev, 164 BCE, with eight days of celebration, kept every year after: Hanukkah, 'dedication'. The Talmud adds the story of one jar of oil lasting eight days (Shabbat 21b). John's Gospel shows Jesus in the Temple at 'the feast of the dedication'.",
    more: ["1ma 1:20-24", "1ma 1:54", "dan 11:31", "1ma 4:36-59", "2ma 10:1-8", "jhn 10:22-23"],
    links: [L.daniel],
  },
  {
    name: "Pompey walks in",
    when: "63 BCE",
    t: "The Roman general Pompey took Jerusalem and went into the Most Holy Place, finding it empty; Josephus says he touched nothing and had it cleansed the next day (Antiquities 14.72-73). Rome's rule had begun.",
    links: [L.whoRuled],
  },
  {
    name: "Herod rebuilds",
    when: "From about 20/19 BCE",
    ref: "jhn 2:20",
    t: "Herod the Great rebuilt the whole Temple on a grand scale. Josephus says the work began in Herod's eighteenth year, about 20/19 BCE (Antiquities 15.380; his other book says the fifteenth); a thousand priests were trained as masons so that only priests built the holy house, which took a year and a half; the courts took eight years; work went on until about 63 CE. So in Jesus' day: 'Forty and six years was this temple in building.' The rabbis said, 'Whoever has not seen Herod's building has never seen a beautiful building' (Bava Batra 4a).",
    more: ["jhn 2:20", "mrk 13:1"],
    links: [L.herod],
  },
  {
    name: "The Temple Mount platform",
    when: "Herod's work",
    ref: "mrk 13:1",
    t: "Josephus says Herod doubled the area around the Temple (Jewish War 1.401). He did it by building huge retaining walls and filling them in, making a flat platform of about 14 hectares (some 35 acres), still the shape of the Temple Mount today. Some stones are over 12 metres long. 'Master, see what manner of stones and what buildings are here!' A great colonnade, the Royal Stoa, ran along the south side; the Antonia fortress stood at the north-west corner (the 'castle' of Acts).",
    more: ["mrk 13:1-2", "act 21:34"],
  },
  {
    name: "The outer court and the warning stone",
    when: "1st century BCE to 70 CE",
    ref: "act 21:28",
    t: "Anyone could enter the great outer court (now called the Court of the Gentiles, a modern name). A low stone barrier, the soreg, marked how far non-Jews could go, with warning notices in Greek and Latin (Josephus, Jewish War 5.193-194). One complete Greek notice was found in 1871 by Charles Clermont-Ganneau (now in Istanbul) and part of another in 1935-36 near the Lions' Gate (now in Jerusalem). A common translation: 'No foreigner is to enter within the balustrade and enclosure around the temple. Whoever is caught will have himself to blame for his death which follows.' Paul was nearly killed on the rumour that he had taken a Greek past it, and many readers hear this wall in Ephesians' 'middle wall of partition'.",
    more: ["act 21:27-30", "eph 2:14", "mrk 11:17", "isa 56:7"],
    links: [L.paul],
  },
  {
    name: "The Western Wall",
    t: "Part of the western retaining wall of Herod's platform, not of the Temple building itself. For centuries it has been the main place of Jewish prayer near the site, because it is the nearest accessible point to where the Most Holy Place stood. Near the south-west corner a fallen stone was found in 1968-69 inscribed 'to the place of trumpeting', from where a priest blew the trumpet for the Sabbath (Josephus describes the custom).",
  },
  {
    name: "Destroyed by Rome, 70 CE",
    when: "Summer, 70 CE",
    ref: "mat 24:2",
    t: "In the Jewish revolt, Titus's legions besieged Jerusalem and the Temple burned; Josephus (an eyewitness) dates it the tenth of the month Lous (Av), the same day of the year as the first Temple's burning (Jewish War 6.250), and Jewish tradition mourns both on the ninth of Av (Mishnah Taanit 4:6). Jesus had said, 'There shall not be left here one stone upon another'. Jewish tradition says the Temple fell for baseless hatred (Yoma 9b).",
    more: ["luk 19:41-44", "luk 21:20-24"],
    links: [{ label: "Kingdoms: Rome", href: `${KINGDOMS_PATH}#timeline` }],
  },
  {
    name: "The Arch of Titus",
    when: "c. 81 CE",
    t: "In Rome, on the Sacred Way, an arch put up after Titus died shows soldiers carrying the Temple's spoils in the triumph of 71: the seven-branched lampstand, the table of showbread and silver trumpets. Josephus describes the same procession (Jewish War 7.148-152). It is the best-known ancient picture of the Temple's menorah, carved about ten years after the triumph.",
  },
  {
    name: "After",
    when: "130 CE to today",
    t: "Hadrian rebuilt Jerusalem as Aelia Capitolina, a Roman city, and after the Bar Kokhba revolt (132-135) Jews were barred from it. Emperor Julian's attempt to rebuild the Temple in 363 was abandoned. The Dome of the Rock (691-692) and al-Aqsa Mosque now stand on the platform, the Haram al-Sharif, Islam's third holiest site.",
  },
];

/* ---------------- 7. the temple in the New Testament ---------------- */

export const NT: Moment[] = [
  { name: "Zacharias at the incense altar", ref: "luk 1:9", t: "Luke's Gospel opens in the Temple: a priest of the course of Abia, chosen by lot to burn incense, meets an angel while the people pray outside.", more: ["luk 1:5-23"], links: [L.zacharias] },
  { name: "Presented as a baby", ref: "luk 2:22", t: "Mary and Joseph bring Jesus to the Temple with the poor family's offering of two birds; old Simeon takes him in his arms, and Anna the prophetess, who 'departed not from the temple', speaks of him.", more: ["luk 2:22-38", "lev 12:8"] },
  { name: "Twelve years old", ref: "luk 2:49", t: "Found after three days in the Temple among the teachers: 'wist ye not that I must be about my Father's business?'", more: ["luk 2:41-51"], links: [L.jesus] },
  { name: "Clearing the Temple", ref: "mrk 11:17", t: "He drove out the sellers and money-changers: 'My house shall be called of all nations the house of prayer', '... but ye have made it a den of thieves.' John tells it at the start of Jesus' work, the other Gospels in his last week; readers debate whether it happened once or twice.", more: ["jhn 2:13-17", "mat 21:12-13", "luk 19:45-46", "isa 56:7", "jer 7:11"] },
  { name: "\"Destroy this temple\"", ref: "jhn 2:19", t: "'Destroy this temple, and in three days I will raise it up.' His hearers thought of Herod's forty-six years of building; John explains 'he spake of the temple of his body'. The words were twisted at his trial.", more: ["jhn 2:20-21", "mrk 14:58"] },
  { name: "Greater than the temple", ref: "mat 12:6", t: "'In this place is one greater than the temple.' To the Samaritan woman: worship would no longer be tied to 'this mountain' or Jerusalem.", more: ["jhn 4:21-24"] },
  { name: "Foretelling its fall", ref: "mat 24:2", t: "Leaving the Temple, his disciples pointed at its buildings; he answered that not one stone would be left upon another.", more: ["mrk 13:1-2", "luk 21:5-6"] },
  { name: "The veil torn", ref: "mat 27:51", t: "At his death 'the veil of the temple was rent in twain from the top to the bottom'. Christians read it as the way to God opened; Hebrews explains the veil as his flesh.", more: ["mrk 15:38", "luk 23:45", "heb 10:19-20"] },
  { name: "The first church in the Temple", ref: "act 2:46", t: "The first believers kept meeting 'daily with one accord in the temple'. Peter and John went up 'at the hour of prayer, being the ninth hour' (the evening offering) and healed a lame man at the Beautiful gate; they gathered in Solomon's porch.", more: ["act 3:1-11", "act 5:12", "act 5:42"], links: [L.peter] },
  { name: "Stephen", ref: "act 7:48", t: "Accused of speaking against 'this holy place', Stephen answered that 'the most High dwelleth not in temples made with hands', quoting Isaiah.", more: ["act 6:13-14", "act 7:44-50", "isa 66:1-2"], links: [L.stephen] },
  { name: "You are the temple", ref: "1co 3:16", t: "Paul: the church together is God's temple, and each believer's body 'is the temple of the Holy Ghost'. Peter: believers are 'lively stones ... built up a spiritual house'.", more: ["1co 6:19", "2co 6:16", "eph 2:19-22", "1pe 2:5"], links: [L.paul] },
  { name: "The heavenly sanctuary", ref: "heb 9:24", t: "Hebrews reads the Tabernacle as 'the example and shadow of heavenly things'. Christ is high priest of 'a greater and more perfect tabernacle, not made with hands', who entered 'heaven itself' once for all.", more: ["heb 8:1-5", "heb 9:1-14", "heb 10:19-22"], links: [L.newCov] },
  { name: "No temple therein", ref: "rev 21:22", t: "The Bible ends with a city and no temple: 'the Lord God Almighty and the Lamb are the temple of it', and 'the tabernacle of God is with men'. The whole city is a cube, like the Most Holy Place.", more: ["rev 21:3", "rev 21:16", "rev 22:1-5"] },
];

/* ---------------- 8. timeline ---------------- */

export type TimelineEvent = { year: number; label: string; note: string; approx?: boolean; section?: string };
export const TIMELINE: TimelineEvent[] = [
  { year: -1446, label: "Tabernacle built (early date)", note: "From 1 Kgs 6:1's 480 years", approx: true, section: "tabernacle" },
  { year: -1260, label: "Tabernacle built (late date)", note: "If the Exodus was under Ramesses II", approx: true, section: "tabernacle" },
  { year: -1200, label: "Shiloh", note: "The Tabernacle's long home under the judges", approx: true, section: "journey" },
  { year: -1050, label: "Ark captured; Shiloh falls", note: "1 Sam 4; Jer 7:12", approx: true, section: "journey" },
  { year: -1000, label: "Ark to Jerusalem", note: "2 Sam 6; the Tabernacle at Gibeon", approx: true, section: "journey" },
  { year: -966, label: "Solomon begins the Temple", note: "His fourth year (1 Kgs 6:1)", approx: true, section: "solomon" },
  { year: -959, label: "Temple finished", note: "Seven years (1 Kgs 6:38)", approx: true, section: "solomon" },
  { year: -622, label: "Josiah's repairs", note: "The book of the law found", approx: true, section: "solomon" },
  { year: -586, label: "Burned by Babylon", note: "Some say 587 (2 Kgs 25)", section: "solomon" },
  { year: -573, label: "Ezekiel's vision", note: "Ezek 40:1", section: "ezekiel" },
  { year: -538, label: "Cyrus's decree", note: "Ezra 1", approx: true, section: "second" },
  { year: -520, label: "Haggai and Zechariah", note: "Work resumes", section: "second" },
  { year: -515, label: "Second Temple finished", note: "Or 516 (Ezra 6:15)", section: "second" },
  { year: -167, label: "Desecrated by Antiochus", note: "1 Macc 1:54", section: "second" },
  { year: -164, label: "Rededicated: Hanukkah", note: "1 Macc 4:52", section: "second" },
  { year: -63, label: "Pompey enters", note: "Rome arrives", section: "second" },
  { year: -20, label: "Herod begins rebuilding", note: "20/19 BCE (Josephus)", approx: true, section: "second" },
  { year: 27, label: "\"Forty and six years\"", note: "John 2:20", approx: true, section: "nt" },
  { year: 30, label: "The veil torn", note: "Matt 27:51; c. 30 or 33", approx: true, section: "nt" },
  { year: 70, label: "Destroyed by Rome", note: "Titus; the Arch of Titus", section: "second" },
];
export const ERAS: { from: number; to: number; label: string }[] = [
  { from: -1446, to: -959, label: "Tabernacle" },
  { from: -959, to: -586, label: "First Temple" },
  { from: -586, to: -515, label: "No Temple" },
  { from: -515, to: 70, label: "Second Temple" },
];
export const TIMELINE_NOTE =
  "The Exodus date is debated: about 1446 BCE if 1 Kings 6:1's 480 years are taken literally, about 1260 if the story fits the reign of Ramesses II, and some scholars doubt an exodus on this scale at all. So the Tabernacle's start is drawn as a span. Dates before 586 are approximate; 586 itself is sometimes given as 587.";

/* ---------------- 9. priests and Levites ---------------- */

export const GARMENTS: Item[] = [
  {
    id: "mitre",
    name: "The mitre and the gold plate",
    hebrew: "mitsnefet, \"turban\"; tsits, \"plate, flower\"",
    dims: [],
    materials: "A turban of fine linen with a plate of pure gold tied on its front with a blue lace, engraved like a seal: 'HOLINESS TO THE LORD'.",
    purpose: { t: "Worn on Aaron's forehead 'that Aaron may bear the iniquity of the holy things', so the people's gifts would be accepted.", refs: ["exo 28:36-38", "exo 39:30-31"] },
    keyVerse: "exo 28:36",
    verses: ["exo 28:36-39"],
    views: [{ who: "Jewish and Christian readers", t: "Zechariah foresees 'HOLINESS UNTO THE LORD' written even on the horses' bells: all of life made holy.", refs: ["zec 14:20"] }],
  },
  {
    id: "onyx",
    name: "The shoulder stones",
    hebrew: "avnei shoham, \"onyx stones\"",
    dims: [],
    materials: "Two onyx stones set in gold on the shoulders of the ephod, each engraved with six names of the tribes in birth order.",
    purpose: { t: "'Aaron shall bear their names before the LORD upon his two shoulders for a memorial.'", refs: ["exo 28:9-12"] },
    keyVerse: "exo 28:9",
    verses: ["exo 28:9-12"],
    views: [{ who: "Readers, Jewish and Christian", t: "The people carried on his shoulders (strength) and over his heart (love): a picture many preachers return to.", refs: ["isa 9:6"] }],
  },
  {
    id: "breastplate",
    name: "The breastplate of judgment",
    hebrew: "choshen mishpat",
    dims: [{ what: "Size", kjv: "a span shall be the length thereof, and a span shall be the breadth thereof", ref: "exo 28:16" }],
    dimNote: `A span is half a cubit, about ${Math.round(CUBIT_M * 50)} cm. Folded double, so it formed a square pouch.`,
    materials: "Gold, blue, purple, scarlet and fine linen, set with twelve stones in four rows, each engraved with a tribe's name: sardius, topaz, carbuncle; emerald, sapphire, diamond; ligure, agate, amethyst; beryl, onyx, jasper (the KJV's names; what the Hebrew words meant is often uncertain).",
    purpose: { t: "Aaron bore the names 'upon his heart' whenever he went in. The Urim and Thummim were put in it, by which questions were brought to God.", refs: ["exo 28:15-30", "num 27:21", "1sa 28:6"] },
    keyVerse: "exo 28:30",
    verses: ["exo 28:15-30", "exo 39:8-21"],
    views: [
      { who: "Jewish tradition", t: "How the Urim and Thummim worked is unknown. One view in the Talmud (Yoma 73b) is that letters on the stones lit up to spell the answer; many modern scholars think they were lots. They were already lost after the exile.", refs: ["ezr 2:63"] },
      { who: "Christian readers", t: "Revelation's new Jerusalem has twelve foundation stones, with several of the same names.", refs: ["rev 21:19-20"] },
    ],
  },
  {
    id: "ephod",
    name: "The ephod and its band",
    hebrew: "efod; cheshev, \"band\"",
    dims: [],
    materials: "Gold thread, blue, purple, scarlet and fine twined linen, cunning work: an apron-like garment with two shoulder pieces and a woven band of the same work.",
    purpose: { t: "The outer vestment that held the shoulder stones and, by gold chains and rings, the breastplate.", refs: ["exo 28:6-8", "exo 39:2-5"] },
    keyVerse: "exo 28:6",
    verses: ["exo 28:6-14"],
    views: [{ who: "Scholars", t: "Simpler linen ephods were worn by others too: the boy Samuel, and David dancing before the ark. The word also names an object used to ask God (Judges 8, 1 Sam 23).", refs: ["1sa 2:18", "2sa 6:14", "1sa 23:9"] }],
  },
  {
    id: "robe",
    name: "The robe of the ephod",
    hebrew: "me'il",
    dims: [],
    materials: "All of blue, woven in one piece with a bound neck opening 'that it be not rent'; around the hem, pomegranates of blue, purple and scarlet with golden bells between them.",
    purpose: { t: "The bells were heard when he went in and came out of the holy place, 'that he die not'.", refs: ["exo 28:31-35"] },
    keyVerse: "exo 28:33",
    verses: ["exo 28:31-35", "exo 39:22-26"],
    views: [{ who: "Readers", t: "Some compare the robe 'that it be not rent' with Jesus' seamless coat, which the soldiers would not tear; John doesn't make the link himself.", refs: ["jhn 19:23-24"] }],
  },
  {
    id: "coat",
    name: "The coat and girdle",
    hebrew: "kutonet, \"tunic\"; avnet, \"sash\"",
    dims: [],
    materials: "A long tunic of fine linen in a checkered weave, and an embroidered sash of needlework.",
    purpose: { t: "The base garment, worn by every priest. Aaron's sons wore coats, girdles and bonnets 'for glory and for beauty'.", refs: ["exo 28:39-40"] },
    keyVerse: "exo 28:39",
    verses: ["exo 28:39-40", "exo 39:27-29"],
    views: [],
  },
  {
    id: "breeches",
    name: "The linen breeches",
    hebrew: "mikhnesei vad",
    dims: [],
    materials: "Linen, 'from the loins even unto the thighs'.",
    purpose: { t: "Modesty at the altar, a contrast with the nakedness found in some ancient worship.", refs: ["exo 28:42-43", "exo 20:26"] },
    keyVerse: "exo 28:42",
    verses: ["exo 28:42-43"],
    views: [],
  },
  {
    id: "linen",
    name: "The Day of Atonement garments",
    dims: [],
    materials: "Plain white linen: coat, breeches, girdle and mitre, with no gold.",
    purpose: { t: "Once a year the high priest put off his garments of gold and colour and went into the Most Holy Place in simple linen, after washing (the Mishnah calls the others the 'golden garments').", refs: ["lev 16:4", "lev 16:23-24"] },
    keyVerse: "lev 16:4",
    verses: ["lev 16"],
    views: [
      { who: "Jewish tradition", t: "The Mishnah's tractate Yoma describes the day's service step by step; Jews still read it in the Yom Kippur prayers (the Avodah)." },
      { who: "Christian typology", t: "Hebrews compares Christ entering the true holy place once for all.", refs: ["heb 9:7", "heb 9:11-12"] },
    ],
  },
];

export const ROLES: Row[] = [
  { name: "The high priest", t: "Aaron, then a son of his line in each generation (Eleazar after him). He alone wore the golden garments and entered the Most Holy Place on the Day of Atonement.", refs: ["exo 28:1-4", "lev 16:32-34", "num 20:25-28"], links: [L.aaron, L.priestly] },
  { name: "The priests", t: "All Aaron's descendants: they served at the altar and in the Holy Place, blessed the people with the priestly blessing, taught the law, and judged between clean and unclean.", refs: ["num 6:22-27", "lev 10:10-11", "deu 33:10"] },
  { name: "The Levites", t: "The rest of the tribe of Levi, given to serve in place of Israel's firstborn. In the wilderness the Gershonites carried the curtains, the Kohathites the holy furniture (covered, never touched), the Merarites the boards and pillars. Their working age is given as thirty to fifty, twenty-five, and in David's day twenty.", refs: ["num 3:5-13", "num 4", "num 4:3", "num 8:24", "1ch 23:24"] },
  { name: "Twenty-four courses", t: "David divided the priests into 24 courses by lot, each serving in turn; the Levites likewise. Zacharias was of the eighth, Abijah (Abia). The courses continued into the Second Temple.", refs: ["1ch 24:1-19", "1ch 24:10", "luk 1:5", "luk 1:8"], links: [L.zacharias] },
  { name: "Singers and musicians", t: "Asaph, Heman and Jeduthun's families sang and played in 24 courses; many psalms carry their names.", refs: ["1ch 25:1-8", "2ch 5:12-13"] },
  { name: "Gatekeepers and treasurers", t: "Levites kept the gates and the treasuries.", refs: ["1ch 26:1-28"] },
  { name: "Support", t: "With no land of their own, the Levites lived on the tithes, and gave a tenth of them to the priests.", refs: ["num 18:21-28"] },
];

export const DAILY: Row[] = [
  { name: "The tamid, the continual offering", t: "Two year-old lambs every day, one in the morning and one 'at even', each with flour, oil and a drink offering of wine. It was the heartbeat of the Temple; its stopping marked disaster (Daniel speaks of the 'daily sacrifice' taken away).", refs: ["exo 29:38-42", "num 28:3-8", "dan 11:31"] },
  { name: "The fire", t: "'The fire shall ever be burning upon the altar; it shall never go out.' A priest added wood every morning.", refs: ["lev 6:12-13"] },
  { name: "Incense and lamps", t: "Incense morning and evening, when the lamps were dressed and lit; the lamps burned from evening to morning. The hour of incense was a time of prayer for the people outside.", refs: ["exo 30:7-8", "exo 27:20-21", "luk 1:10", "act 3:1"] },
  { name: "The showbread", t: "Twelve cakes, each of two tenth deals of fine flour, set in two rows with frankincense every Sabbath; the old loaves were eaten by the priests.", refs: ["lev 24:5-9"] },
  { name: "The blessing and the song", t: "The priests blessed the people with the words of Numbers 6, and the Levites sang. The Mishnah (Tamid 7:4) lists a psalm for each day of the week: 24, 48, 82, 94, 81, 93, and 92 for the Sabbath, which is still the custom in synagogue.", refs: ["num 6:24-26", "psa 24", "psa 92"] },
  { name: "Beyond the daily", t: "Extra offerings on Sabbaths and new moons; the three pilgrim feasts when 'all thy males' came up (Passover, Weeks, Tabernacles); and the Day of Atonement.", refs: ["num 28:9-15", "deu 16:16", "lev 16"] },
];

/* ---------------- after 70 CE ---------------- */

export const AFTER70: Row[] = [
  { name: "Yohanan ben Zakkai and Yavneh", t: "Rabbinic tradition tells that Rabban Yohanan ben Zakkai was carried out of besieged Jerusalem in a coffin and asked the Roman commander for 'Yavneh and its sages' (Talmud, Gittin 56a-b). At Yavneh the sages rebuilt Jewish life without a Temple. When a disciple wept at the ruins, saying the place of atonement was gone, he answered that there is another atonement like it, deeds of lovingkindness, quoting Hosea (Avot de-Rabbi Natan 4).", refs: ["hos 6:6"] },
  { name: "Prayer in place of sacrifice", t: "The daily prayers took the place of the daily offerings; the Talmud (Berakhot 26b) ties the morning and afternoon prayers to the morning and evening tamid. Hosea's 'so will we render the calves of our lips' (the bulls of our lips) was read as words offered in place of bulls.", refs: ["hos 14:2", "psa 141:2"] },
  { name: "The synagogue", t: "Synagogues existed before 70 (Jesus read in one at Nazareth; an inscription in Jerusalem from about the 1st century records Theodotos building one 'for reading the law'), but after 70 they became the centre: a 'small sanctuary', as the Talmud calls it (Megillah 29a, reading Ezekiel 11:16). Prayer faces Jerusalem, as Solomon and Daniel prayed.", refs: ["luk 4:16", "ezk 11:16", "1ki 8:48", "dan 6:10"] },
  { name: "Study as offering", t: "The Talmud teaches that whoever studies the laws of an offering is as if he had offered it (Menachot 110a). The Mishnah, written down about 200 CE, keeps detailed records of the Temple: its measurements (Middot), its daily service (Tamid) and the Day of Atonement (Yoma)." },
  { name: "The table as altar", t: "With the altar gone, 'a man's table atones for him' by hospitality to the poor (Berakhot 55a). Washing hands and salting bread echo the priests." },
  { name: "Remembering", t: "The ninth of Av is a fast for both Temples. At weddings a glass is broken; a small patch of wall is traditionally left unfinished (Bava Batra 60b); prayers ask for Jerusalem and the Temple to be rebuilt. Many Jews hope for a Third Temple in the days of the Messiah; others read the prayers spiritually." },
];

/* ---------------- words ---------------- */

export type Word = { word: string; script: string; translit: string; strongs: string[]; count?: number; means: string; t: string; refs: Ref[] };

/** Counts are the site's Strong's data (data/lexicon/strongs.json), words not verses. */
export const WORDS: Word[] = [
  { word: "mishkan", script: "מִשְׁכָּן", translit: "mishkân", strongs: ["H4908"], count: 139, means: "dwelling, tabernacle", t: "From shakan, 'to dwell' (H7931): 'that I may dwell among them'. Later Jewish writing coined Shekhinah from the same root for God's dwelling presence.", refs: ["exo 25:9", "exo 40:34", "psa 84:1"] },
  { word: "ohel mo'ed", script: "אֹהֶל מוֹעֵד", translit: "ʼôhel môwʻêd", strongs: ["H168", "H4150"], means: "tent of meeting", t: "The KJV says 'tabernacle of the congregation'. Ohel is any tent (345 times); mo'ed is an appointed time or place of meeting, the same word as the appointed feasts.", refs: ["exo 29:42", "exo 33:7", "exo 40:34"] },
  { word: "mikdash", script: "מִקְדָּשׁ", translit: "miqdâsh", strongs: ["H4720"], count: 74, means: "sanctuary, holy place", t: "From qadash, 'to be holy': 'let them make me a sanctuary'. Today the Temple is called the Beit ha-Mikdash, 'the house of the sanctuary'.", refs: ["exo 25:8", "ezk 37:26-28"] },
  { word: "heikhal", script: "הֵיכָל", translit: "hêykâl", strongs: ["H1964"], count: 80, means: "palace, temple", t: "Both a king's palace and God's house, and the name for the Temple's main hall. Used of Shiloh too.", refs: ["1sa 1:9", "1ki 6:17", "psa 11:4"] },
  { word: "devir", script: "דְּבִיר", translit: "dᵉbîyr", strongs: ["H1687"], count: 16, means: "inner room (KJV oracle)", t: "The Most Holy Place of Solomon's Temple. The KJV's 'oracle' follows a guess linking it with davar, 'word'; many now read it as 'back room'.", refs: ["1ki 6:16", "1ki 8:6"] },
  { word: "kapporet", script: "כַּפֹּרֶת", translit: "kappôreth", strongs: ["H3727"], count: 27, means: "mercy seat, place of atonement", t: "From kipper, 'to cover, atone' (as in Yom Kippur). Tyndale coined 'mercy seat', after Luther's Gnadenstuhl.", refs: ["exo 25:17", "lev 16:14"] },
  { word: "aron", script: "אָרוֹן", translit: "ʼârôwn", strongs: ["H727"], count: 202, means: "ark, chest", t: "A box: also Joseph's coffin and the money chest in Josiah's day. Noah's 'ark' is a different word (tevah, used also for Moses' basket).", refs: ["exo 25:10", "gen 50:26", "2ki 12:9"] },
  { word: "parokhet", script: "פָּרֹכֶת", translit: "pôreketh", strongs: ["H6532"], count: 25, means: "veil", t: "The curtain before the Most Holy Place.", refs: ["exo 26:31-33", "lev 16:2"] },
  { word: "naos", script: "ναός", translit: "naós", strongs: ["G3485"], count: 46, means: "sanctuary, the holy house", t: "The building itself, where God dwells: used of the inner sanctuary, of Jesus' body ('destroy this temple'), of the church and the believer's body, and of the veil 'of the temple'.", refs: ["jhn 2:19", "mat 27:51", "1co 3:16", "rev 21:22"] },
  { word: "hieron", script: "ἱερόν", translit: "hierón", strongs: ["G2411"], count: 71, means: "temple, the temple courts", t: "The whole complex, courts and porches included: where Jesus taught, where the money-changers sat, where the church met. Never used of believers.", refs: ["luk 2:46", "mrk 11:15", "act 2:46"] },
  { word: "skene", script: "σκηνή", translit: "skēnḗ", strongs: ["G4633"], count: 20, means: "tent, tabernacle", t: "The Greek Old Testament's word for the Tabernacle. Hebrews' 'true tabernacle', and Revelation's 'the tabernacle of God is with men'. Its verb skenoo is John's 'dwelt among us'.", refs: ["heb 8:2", "heb 9:2", "rev 21:3", "jhn 1:14"] },
  { word: "katapetasma", script: "καταπέτασμα", translit: "katapétasma", strongs: ["G2665"], count: 6, means: "veil", t: "The torn veil of the Gospels, and Hebrews' veil that is his flesh.", refs: ["mat 27:51", "heb 10:20"] },
];

/* ---------------- questions ---------------- */

export const QUESTIONS: string[] = [
  "The Tabernacle was paid for entirely by gifts given 'willingly with his heart', until Moses had to stop them. What made people give like that, so soon after the golden calf?",
  "Bezalel is the first person the Bible says was 'filled with the spirit of God', and it was for craft. What does that say about the work of your hands?",
  "Solomon prayed, 'the heaven and heaven of heavens cannot contain thee; how much less this house'. How can God be everywhere and also dwell in one place?",
  "At the new foundation the young shouted and the old men wept. When have you felt both at once about a new beginning?",
  "The ark went into battle at Ebenezer like a charm, and was lost. What do people treat that way today?",
  "Jesus called the Temple 'the house of prayer' for 'all nations', and Paul was nearly killed over a wall keeping Gentiles out. Who is kept at the edge of our places of worship?",
  "After 70 CE, Judaism said kindness and prayer could take the place of sacrifice, and Christians said Christ and his people are the temple. What do both answers share?",
  "Revelation ends with 'no temple therein'. Is that a loss, or the point the whole story was moving toward?",
];
