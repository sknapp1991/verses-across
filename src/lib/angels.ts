/**
 * Angels and spiritual beings: deep research for the private lab (my brother, Nov 30). Read by
 * src/components/angels-view.tsx.
 *
 * A reference is a short string: "gen 16:7-13", "tob 12:15", or "q 2:34" for the Qur'an (Pickthall). Book ids are the
 * site's own (data/catalog.json). Every reference was checked against the KJV on disk (with its Apocrypha) and the
 * Qur'an against Pickthall on Nov 30. 2 Esdras and 1 Enoch are not on the site, so they are named without links.
 * Views are attributed ("in Jewish tradition", "many Christian interpreters"), never ranked; later traditions are
 * marked as later.
 */
import { readHref, type BookRef } from "./catalog";

export type Ref = string;
/** A line of text with the passages it leans on. */
export type Line = { t: string; refs?: Ref[] };
export type View = { who: string; t: string; refs?: Ref[] };
export type Row = { name: string; t: string; refs?: Ref[] };
export type Moment = { name: string; ref: Ref; t: string; more?: Ref[] };
/** A link to a sibling page in the private lab. */
export type LabLink = { page: "visions" | "temples" | "characters"; hash?: string; label: string };

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", lev: "Lev", num: "Num", deu: "Deut", jos: "Josh", jdg: "Judg", "1sa": "1 Sam", "2sa": "2 Sam",
  "1ki": "1 Kgs", "2ki": "2 Kgs", "1ch": "1 Chr", "2ch": "2 Chr", neh: "Neh", job: "Job", psa: "Ps", isa: "Isa", ezk: "Ezek",
  dan: "Dan", hos: "Hos", hag: "Hag", zec: "Zech", mal: "Mal", tob: "Tobit", wis: "Wisdom", mat: "Matt", mrk: "Mark",
  luk: "Luke", jhn: "John", act: "Acts", rom: "Rom", "1co": "1 Cor", "2co": "2 Cor", eph: "Eph", col: "Col", "1th": "1 Thess",
  "1ti": "1 Tim", "2ti": "2 Tim", heb: "Heb", jas: "Jas", "1pe": "1 Pet", "2pe": "2 Pet", "1jn": "1 John", jud: "Jude", rev: "Rev", q: "Qur'an",
};

export type Parsed = { book: string; work: "bible" | "quran"; chapter: number; verse?: number; endChapter?: number; endVerse?: number };

/** "gen 16:7-13" → its parts; null if it isn't one. */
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

/** "Gen 16:7-13", "Qur'an 2:34". */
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

/* ---------------- 1. angels in the text ---------------- */

/** The word itself: mal'akh and angelos both mean "messenger", and both are used of people. */
export const MESSENGER: Line[] = [
  { t: "Jacob \"sent messengers before him to Esau\": the same Hebrew word, mal'akhim, that two verses earlier names \"the angels of God\" who met him.", refs: ["gen 32:3", "gen 32:1-2"] },
  { t: "A prophet and a priest are each called the LORD's mal'akh: Haggai is \"the LORD's messenger\", and the priest \"is the messenger of the LORD of hosts\".", refs: ["hag 1:13", "mal 2:7"] },
  { t: "Malachi's own name means \"my messenger\". \"Behold, I will send my messenger\" (3:1) is applied in the Gospels to John the Baptist.", refs: ["mal 1:1", "mal 3:1", "mat 11:10"] },
  { t: "In Greek, angelos is used of John's disciples (\"the messengers of John\"), of the men Jesus sent ahead to a Samaritan village, and of the spies Rahab hid.", refs: ["luk 7:24", "luk 9:52", "jas 2:25"] },
  { t: "\"The angels of the seven churches\" in Revelation are read either as heavenly angels set over each church, or as human messengers or leaders of the churches.", refs: ["rev 1:20"] },
  { t: "So translators decide from the context whether to write \"angel\" or \"messenger\". The Arabic malak, the Qur'an's word for angel, is usually traced to the same Semitic root, \"to send\"; the Qur'an calls the angels \"messengers having wings\".", refs: ["q 35:1"] },
];

/** The angel of the LORD: places where he speaks as God, and those who see him say they have seen God. */
export const ANGEL_OF_LORD: Moment[] = [
  { name: "Hagar at the spring", ref: "gen 16:7-13", t: "The angel promises in the first person, \"I will multiply thy seed exceedingly\", and Hagar names \"the LORD that spake unto her, Thou God seest me\"." },
  { name: "Abraham on Moriah", ref: "gen 22:11-12", t: "The angel calls from heaven and says \"thou hast not withheld thy son, thine only son from me\"; the second call opens \"By myself have I sworn, saith the LORD\".", more: ["gen 22:15-16"] },
  { name: "Moses at the bush", ref: "exo 3:2-6", t: "\"The angel of the LORD appeared unto him in a flame of fire\"; two verses later \"God called unto him out of the midst of the bush\" and says \"I am the God of thy father\"." },
  { name: "Gideon at Ophrah", ref: "jdg 6:11-14", t: "The angel sits under the oak; then \"the LORD looked upon him, and said, Go in this thy might\". Gideon fears for his life: \"I have seen an angel of the LORD face to face.\"", more: ["jdg 6:22"] },
  { name: "Manoah and his wife", ref: "jdg 13:3", t: "The angel will not give his name, \"seeing it is secret\" (the Hebrew word can also mean \"wonderful\"), ascends in the altar's flame, and Manoah says \"We shall surely die, because we have seen God.\"", more: ["jdg 13:18-22"] },
  { name: "At Bochim, and in Zechariah", ref: "jdg 2:1", t: "The angel speaks as God (\"I made you to go up out of Egypt\"). Yet in Zechariah the angel of the LORD prays \"O LORD of hosts, how long\", as one distinct from him.", more: ["zec 1:12"] },
];

export const ANGEL_OF_LORD_VIEWS: View[] = [
  { who: "A created angel speaking for God", t: "A messenger speaks in his sender's name, as a herald speaks for a king. This is the usual reading in Jewish tradition and was argued by Augustine (On the Trinity, book 3) for the Old Testament appearances. Readers point to God saying of the angel \"my name is in him\".", refs: ["exo 23:20-21"] },
  { who: "A theophany", t: "God himself showing himself in a visible form: the text moves between \"angel\" and \"LORD\" because the one seen is the LORD.", refs: ["gen 16:13", "jdg 13:22"] },
  { who: "The Son before his birth (some Christian readings)", t: "Justin Martyr (Dialogue with Trypho, 2nd century) and many later Christian, especially Protestant, interpreters identify the angel of the LORD with the pre-incarnate Christ, often pointing to \"the messenger of the covenant\" in Malachi and the Angel \"which redeemed me\" in Jacob's blessing.", refs: ["mal 3:1", "gen 48:16"] },
  { who: "Jewish readings", t: "Rabbinic tradition reads him as an angel and sometimes names him: Exodus Rabbah 2:5 records the opinions that the angel in the bush was Michael, or Gabriel. Medieval commentators debate how far an angel can speak in God's own voice." },
  { who: "Some modern scholars", t: "Suggest that \"angel\" was added to older stories to soften a direct appearance of God; others read the angel as God's presence in a form people could meet. Both views are argued from the same shifting wording." },
];

export type Named = {
  id: string;
  name: string;
  meaning: string;
  /** Where the name is found, and which canon it belongs to. */
  canon: string;
  outside?: boolean;
  short: string;
  lines: Line[];
  views: View[];
  links?: LabLink[];
};

export const NAMED: Named[] = [
  {
    id: "michael",
    name: "Michael",
    meaning: "\"Who is like God?\"",
    canon: "Daniel, Jude, Revelation",
    short: "\"One of the chief princes\" in Daniel, \"the archangel\" in Jude, leader of the angels in Revelation's war in heaven.",
    lines: [
      { t: "\"Michael, one of the chief princes, came to help me\" against \"the prince of the kingdom of Persia\"; \"Michael your prince\".", refs: ["dan 10:13", "dan 10:21"] },
      { t: "\"The great prince which standeth for the children of thy people\", at a time of trouble when the people \"shall be delivered\".", refs: ["dan 12:1"] },
      { t: "\"Michael the archangel\", disputing with the devil \"about the body of Moses\", says only \"The Lord rebuke thee\". Early church writers (Origen among them) say Jude draws this from a Jewish work, the Assumption of Moses, now mostly lost.", refs: ["jud 1:9", "zec 3:2"] },
      { t: "\"Michael and his angels fought against the dragon\".", refs: ["rev 12:7"] },
    ],
    views: [
      { who: "Jewish tradition", t: "Israel's guardian angel, from Daniel 12:1. In midrash he is often paired with Gabriel, and in the bedtime prayer Michael is said to stand at one's right hand, Gabriel at the left." },
      { who: "Christian traditions", t: "Catholic, Orthodox and Anglican churches honour Michael as an archangel (in the West on 29 September, Michaelmas; in the Orthodox calendar on 8 November). Jehovah's Witnesses and Seventh-day Adventists identify Michael with Christ; most other Christians do not." },
      { who: "Islam", t: "Named once in the Qur'an, beside Gabriel (Mika'il; Pickthall writes \"Michael\").", refs: ["q 2:98"] },
    ],
    links: [{ page: "visions", hash: "see-daniel8-12", label: "Visions: Daniel's last visions" }],
  },
  {
    id: "gabriel",
    name: "Gabriel",
    meaning: "usually \"God is my strength\" or \"man of God\"",
    canon: "Daniel, Luke",
    short: "The interpreter of Daniel's visions, and the angel who announces the births of John and Jesus.",
    lines: [
      { t: "\"Gabriel, make this man to understand the vision\"; he stands before Daniel \"as the appearance of a man\".", refs: ["dan 8:15-16"] },
      { t: "\"The man Gabriel ... being caused to fly swiftly\" comes at the evening offering (the Hebrew phrase is uncertain: some translate \"in my great weariness\").", refs: ["dan 9:21"] },
      { t: "\"I am Gabriel, that stand in the presence of God\", to Zacharias in the temple.", refs: ["luk 1:19"] },
      { t: "\"The angel Gabriel was sent from God unto a city of Galilee, named Nazareth\", to Mary.", refs: ["luk 1:26", "luk 1:30"] },
    ],
    views: [
      { who: "Jewish tradition", t: "One of the great angels around God's throne with Michael; in the Talmud and midrash he is often the angel of strength and judgment." },
      { who: "Christian traditions", t: "The angel of the Annunciation. The Catholic calendar keeps Michael, Gabriel and Raphael together on 29 September; Orthodox churches keep Gabriel on 26 March, the day after the Annunciation." },
      { who: "Islam", t: "Jibril (Gabriel) is the angel who brought the Qur'an to Muhammad's heart \"by Allah's leave\", and is named with Michael.", refs: ["q 2:97-98"] },
    ],
    links: [{ page: "characters", hash: "c=zacharias", label: "Zacharias" }, { page: "characters", hash: "c=mary", label: "Mary" }],
  },
  {
    id: "raphael",
    name: "Raphael",
    meaning: "\"God heals\"",
    canon: "Tobit (the Apocrypha)",
    outside: true,
    short: "The angel who travels with Tobias in disguise, heals Tobit's eyes and binds the evil spirit Asmodeus.",
    lines: [
      { t: "\"Raphael was sent to heal them both\": Tobit's blindness and Sara, troubled by \"Asmodeus the evil spirit\".", refs: ["tob 3:17", "tob 3:8"] },
      { t: "He travels as a man, \"Azarias, the son of Ananias the great\", and is not recognised.", refs: ["tob 5:4", "tob 5:12"] },
      { t: "\"I am Raphael, one of the seven holy angels, which present the prayers of the saints\".", refs: ["tob 12:15"] },
      { t: "\"I did neither eat nor drink, but ye did see a vision\", unlike the visitors Abraham fed, who \"did eat\".", refs: ["tob 12:19", "gen 18:8"] },
    ],
    views: [
      { who: "Canon", t: "Tobit is in the Catholic and Orthodox Old Testaments. Protestant Bibles that include it (the 1611 KJV did) place it among the Apocrypha; it is not in the Jewish Bible. Raphael also appears in 1 Enoch." },
      { who: "Christian traditions", t: "Honoured as an archangel in Catholic and Orthodox churches, often as a patron of travellers and of healing." },
    ],
  },
  {
    id: "uriel",
    name: "Uriel",
    meaning: "\"God is my light\"",
    canon: "2 Esdras and 1 Enoch (outside the Protestant canon; not on this site)",
    outside: true,
    short: "The angel who answers Ezra's questions in 2 Esdras, and one of the named archangels of 1 Enoch.",
    lines: [
      { t: "In 2 Esdras 4:1 \"the angel that was sent unto me, whose name was Uriel\" answers Ezra's questions about suffering and the end. 2 Esdras is in the Apocrypha of the 1611 KJV and in an appendix to the Latin Vulgate." },
      { t: "1 Enoch (written in parts between the 3rd and 1st centuries BCE) lists Uriel among the holy angels who watch (1 Enoch 20) and has him guide Enoch through the heavens. 1 Enoch is Scripture only in the Ethiopian and Eritrean Orthodox churches; Jude 14-15 quotes a line from it.", refs: ["jud 1:14-15"] },
    ],
    views: [
      { who: "Traditions", t: "Uriel is honoured in Ethiopian Orthodox tradition and appears in Jewish lists of the four angels around the throne (Michael, Gabriel, Uriel, Raphael) in later midrash and prayer. He has no place in the Protestant Bible." },
    ],
  },
];

/** Other names and titles of angels in the text. */
export const OTHER_NAMES: Row[] = [
  { name: "Abaddon and Apollyon", t: "\"The angel of the bottomless pit\", king over the locusts: Abaddon is Hebrew for \"destruction\", Apollyon Greek for \"destroyer\".", refs: ["rev 9:11"] },
  { name: "The angel of his presence", t: "\"The angel of his presence saved them\", in Isaiah's memory of the Exodus.", refs: ["isa 63:9", "exo 14:19"] },
  { name: "The man clothed in linen", t: "In Ezekiel with a writer's inkhorn, and in Daniel with a face \"as the appearance of lightning\". He is not named.", refs: ["ezk 9:2", "dan 10:5-6"] },
  { name: "The captain of the LORD's host", t: "A man with a drawn sword by Jericho. He is not called an angel, but Joshua worships and is told to loose his shoe, as Moses was at the bush.", refs: ["jos 5:13-15", "exo 3:5"] },
  { name: "Asmodeus (Tobit)", t: "\"Asmodeus the evil spirit\", driven off by smoke and bound by the angel: a named evil spirit in the Apocrypha.", refs: ["tob 3:8", "tob 8:3"] },
];

/* ---------------- 2. kinds ---------------- */

export type Kind = {
  id: string;
  name: string;
  hebrew?: string;
  short: string;
  /** Wings, faces and form as the text gives them. */
  form: string;
  lines: Line[];
  views?: View[];
  links?: LabLink[];
};

export const KINDS: Kind[] = [
  {
    id: "cherubim",
    name: "Cherubim",
    hebrew: "keruv, plural keruvim",
    short: "Guardians of Eden and of God's throne, carved over the ark and woven into the Tabernacle.",
    form: "Winged on the ark, in the Temple and in Ezekiel (Genesis 3:24 does not describe them); in Ezekiel four faces and four wings, with hands like a man's.",
    lines: [
      { t: "The first heavenly beings in the Bible: \"he placed at the east of the garden of Eden Cherubims, and a flaming sword\".", refs: ["gen 3:24"] },
      { t: "Two cherubim of beaten gold on the mercy seat of the ark, wings stretched over it, faces toward each other; more woven into the Tabernacle's curtains.", refs: ["exo 25:18-20", "exo 26:1"] },
      { t: "In Solomon's Temple two great cherubim of olive wood, ten cubits high, their wings touching the walls and each other.", refs: ["1ki 6:23-27"] },
      { t: "God \"dwellest between the cherubims\" and \"rode upon a cherub, and did fly\".", refs: ["psa 80:1", "psa 18:10"] },
      { t: "Ezekiel later says the living creatures of his first vision \"were the cherubims\": four faces (a cherub, a man, a lion, an eagle) and four wings.", refs: ["ezk 10:14", "ezk 10:20-21"] },
      { t: "The king of Tyre is called \"the anointed cherub that covereth\" (see The satan below).", refs: ["ezk 28:14"] },
    ],
    views: [
      { who: "The ancient world", t: "Many scholars compare the cherubim with the winged guardian figures of Near Eastern art (human or animal faces on winged bodies) that flanked thrones and temple doors. The word is often compared with Akkadian karibu, \"one who prays or blesses\", though the link is debated." },
    ],
    links: [
      { page: "temples", label: "Tabernacle and Temples: the mercy seat and the cherubim" },
      { page: "visions", hash: "see-ezekiel1", label: "Visions: Ezekiel 1" },
    ],
  },
  {
    id: "seraphim",
    name: "Seraphim",
    hebrew: "saraf, plural serafim, \"burning ones\"",
    short: "Seen only once, in Isaiah's call: six wings, calling \"Holy, holy, holy\".",
    form: "Six wings: \"with twain he covered his face, and with twain he covered his feet, and with twain he did fly\". Hands are implied (one holds a coal).",
    lines: [
      { t: "\"Above it stood the seraphims: each one had six wings\". They cry \"Holy, holy, holy, is the LORD of hosts: the whole earth is full of his glory.\"", refs: ["isa 6:2-3"] },
      { t: "One flies to Isaiah with a live coal from the altar: \"thine iniquity is taken away\".", refs: ["isa 6:6-7"] },
      { t: "Isaiah 6 is the only place the word names heavenly beings. Elsewhere saraf means a \"fiery serpent\": in the wilderness, on Moses' pole, and Isaiah's \"fiery flying serpent\".", refs: ["num 21:6", "num 21:8", "deu 8:15", "isa 14:29", "isa 30:6"] },
    ],
    views: [
      { who: "Scholars", t: "Because the same word means fiery serpent, some scholars think the seraphim were pictured as winged serpents, like the winged cobras of Egyptian and Judean seals. Others take \"burning\" to describe their brightness." },
      { who: "Worship", t: "Their words are sung daily in the Jewish Kedushah and in the Christian Sanctus of the communion service." },
    ],
    links: [{ page: "visions", hash: "see-isaiah6", label: "Visions: Isaiah 6" }],
  },
  {
    id: "living",
    name: "The living creatures",
    hebrew: "chayyot (Ezekiel); Greek zoa (Revelation, KJV \"beasts\")",
    short: "Four creatures around God's throne, with the faces of a man, a lion, an ox and an eagle.",
    form: "Ezekiel: four faces and four wings each, feet like a calf's, running like lightning. Revelation: like a lion, a calf, a man and a flying eagle, six wings each, full of eyes.",
    lines: [
      { t: "\"Four living creatures ... every one had four faces, and every one had four wings\"; beside them wheels \"full of eyes\", \"a wheel in the middle of a wheel\".", refs: ["ezk 1:5-11", "ezk 1:15-18"] },
      { t: "\"The living creatures ran and returned as the appearance of a flash of lightning.\"", refs: ["ezk 1:13-14"] },
      { t: "Around the throne in Revelation, \"four beasts full of eyes\", each with six wings, saying \"Holy, holy, holy, Lord God Almighty\", joining the seraphim's song to Ezekiel's creatures.", refs: ["rev 4:6-8"] },
    ],
    views: [
      { who: "Christian tradition", t: "Since Irenaeus (2nd century) the four faces have been linked with the four Gospels; the usual pairing, from Jerome, is Matthew the man, Mark the lion, Luke the ox, John the eagle." },
      { who: "Jewish tradition", t: "Ezekiel's chariot (merkavah) became the centre of Jewish mystical study; the Mishnah limits who may study it (Hagigah 2:1). Later lists count the hayyot and the ofanim (the wheels) as classes of angels." },
    ],
    links: [{ page: "visions", hash: "see-ezekiel1", label: "Visions: Ezekiel 1" }, { page: "visions", hash: "see-revelation", label: "Visions: Revelation" }],
  },
  {
    id: "host",
    name: "The host of heaven",
    hebrew: "tseva ha-shamayim",
    short: "God's heavenly army and court, and in other places the stars.",
    form: "Not described as a group; \"horses and chariots of fire\" once, when Elisha's servant's eyes are opened.",
    lines: [
      { t: "Micaiah sees \"all the host of heaven standing by him on his right hand and on his left\"; Nehemiah says \"the host of heaven worshippeth thee\".", refs: ["1ki 22:19", "neh 9:6"] },
      { t: "But Israel is warned not to worship \"the sun, and the moon, and the stars, even all the host of heaven\": the same phrase for the stars.", refs: ["deu 4:19"] },
      { t: "\"The LORD of hosts\" (YHWH tseva'ot) is one of the commonest names of God; Jacob calls a camp of angels \"God's host\" (Mahanaim).", refs: ["isa 6:3", "gen 32:1-2"] },
      { t: "At Bethlehem \"a multitude of the heavenly host\" praises God.", refs: ["luk 2:13"] },
    ],
  },
  {
    id: "sons",
    name: "The sons of God",
    hebrew: "bene ha-elohim",
    short: "Heavenly beings in Job's council; in Genesis 6, a much-debated phrase.",
    form: "Not described.",
    lines: [
      { t: "\"The sons of God came to present themselves before the LORD, and Satan came also among them\".", refs: ["job 1:6", "job 2:1"] },
      { t: "At creation \"the morning stars sang together, and all the sons of God shouted for joy\".", refs: ["job 38:7"] },
      { t: "\"The sons of God saw the daughters of men that they were fair\"; the children became \"mighty men which were of old\", and \"there were giants in the earth in those days\" (Hebrew nephilim).", refs: ["gen 6:1-4", "num 13:33"] },
      { t: "In Deuteronomy 32:8 the Hebrew behind the KJV reads \"according to the number of the children of Israel\"; the Greek Old Testament reads \"angels of God\", and a Dead Sea Scroll copy reads \"sons of God\".", refs: ["deu 32:8"] },
    ],
    views: [
      { who: "Angels", t: "The oldest known reading: 1 Enoch (6-11), Jubilees and Josephus (Antiquities 1.73) take them as angels who took human wives, as did many early Christian writers. Readers often connect 1 Peter 3:19-20, 2 Peter 2:4 and Jude 6-7.", refs: ["1pe 3:19-20", "2pe 2:4", "jud 1:6-7"] },
      { who: "The line of Seth", t: "Julius Africanus, Augustine (City of God 15.23) and Chrysostom read them as the godly descendants of Seth marrying the line of Cain; many later Christians follow, noting that angels \"neither marry, nor are given in marriage\".", refs: ["mat 22:30"] },
      { who: "Rulers or nobles", t: "Targum Onkelos renders \"sons of the great ones\", and Genesis Rabbah 26:5 reads \"sons of judges\": powerful men taking whom they chose. This is the main rabbinic reading." },
      { who: "Many modern scholars", t: "Read them as divine beings, as in Job, in a short and ancient story with echoes in other Near Eastern tales." },
    ],
    links: [{ page: "characters", hash: "c=job", label: "Job" }, { page: "characters", hash: "c=noah", label: "Noah" }],
  },
  {
    id: "watchers",
    name: "Watchers",
    hebrew: "Aramaic 'ir, \"wakeful one\"",
    short: "Only in Nebuchadnezzar's dream of the tree: \"a watcher and an holy one came down from heaven\".",
    form: "Not described; they speak and decree.",
    lines: [
      { t: "\"A watcher and an holy one came down from heaven\" and calls for the tree to be cut down.", refs: ["dan 4:13", "dan 4:23"] },
      { t: "\"This matter is by the decree of the watchers ... to the intent that the living may know that the most High ruleth\".", refs: ["dan 4:17"] },
    ],
    views: [
      { who: "Later tradition", t: "1 Enoch and Jubilees make \"Watchers\" the name for the angels of Genesis 6 who came down to earth. That use is later than Daniel and not in the Bible." },
    ],
    links: [{ page: "visions", hash: "see-tree", label: "Visions: Nebuchadnezzar's tree" }],
  },
  {
    id: "archangels",
    name: "Archangels",
    hebrew: "Greek archangelos, \"chief angel\"",
    short: "The word appears twice in the Bible; only Michael is called one.",
    form: "Not described.",
    lines: [
      { t: "\"With the voice of the archangel\" at the Lord's coming, and \"Michael the archangel\".", refs: ["1th 4:16", "jud 1:9"] },
      { t: "\"The seven angels which stood before God\" in Revelation, and Raphael \"one of the seven holy angels\" in Tobit, are often read as seven archangels.", refs: ["rev 8:2", "tob 12:15"] },
    ],
    views: [
      { who: "Traditions", t: "The number of archangels differs: three named in Catholic tradition (Michael, Gabriel, Raphael), seven in Orthodox and Ethiopian lists and in 1 Enoch 20, four around the throne in Jewish tradition." },
    ],
  },
  {
    id: "powers",
    name: "Principalities and powers",
    hebrew: "Greek archai, exousiai, thronoi, kyriotetes",
    short: "Paul's words for unseen rulers: thrones, dominions, principalities, powers.",
    form: "Not described.",
    lines: [
      { t: "\"Whether they be thrones, or dominions, or principalities, or powers: all things were created by him\".", refs: ["col 1:16"] },
      { t: "Christ is \"far above all principality, and power\"; \"angels and authorities and powers being made subject unto him\".", refs: ["eph 1:21", "1pe 3:22"] },
      { t: "\"We wrestle not against flesh and blood, but against principalities, against powers\".", refs: ["eph 6:12", "rom 8:38"] },
    ],
    views: [
      { who: "Readers differ", t: "Many read these as ranks of angels, good and fallen; others as spiritual forces at work in human rulers and systems as well; some scholars read them mainly as earthly powers." },
    ],
  },
];

/** The later hierarchies: none of these lists is in the Bible. */
export const LATER: Row[] = [
  { name: "Pseudo-Dionysius, The Celestial Hierarchy (about 500 CE)", t: "Nine orders in three groups of three: seraphim, cherubim, thrones; dominions, powers (or virtues), authorities; principalities, archangels, angels. The names are gathered from Isaiah, Ezekiel, Paul's letters, and the word \"archangel\" in 1 Thessalonians 4:16 and Jude 9; translations name the middle ranks differently. Gregory the Great gave a slightly different order; Thomas Aquinas and Dante's Paradiso follow Dionysius.", refs: ["isa 6:2", "col 1:16", "eph 1:21", "1th 4:16", "jud 1:9"] },
  { name: "Maimonides, Mishneh Torah (12th century)", t: "Ten ranks of angels (Foundations of the Torah 2:7), from the hayyot ha-kodesh (Ezekiel's living creatures) and the ofanim (the wheels) down to the ishim, \"men\", the angels who speak with prophets." },
  { name: "1 Enoch (3rd to 1st centuries BCE) and Jubilees (2nd century BCE)", t: "Named archangels, the fall of the Watchers, angels over the stars, the seasons and the nations. These works shaped later Jewish and Christian ideas, though only the Ethiopian churches count them as Scripture." },
  { name: "Talmud and midrash", t: "Angels are created each day from a river of fire, sing, and pass away (Hagigah 14a); Metatron, the scribe of heaven (Hagigah 15a); the angel of death. The rabbis also argued over whether angels were made on the second day or the fifth (Genesis Rabbah 1:3)." },
  { name: "Islamic tradition", t: "Belief in angels is an article of faith in the Qur'an. Besides Gabriel and Michael, hadith and later tradition name Israfil (the trumpet) and Azra'il; the Qur'an itself speaks of \"the angel of death\" without a name, and of recording guardians over every person.", refs: ["q 2:285", "q 32:11", "q 82:10-12"] },
];

/* ---------------- 3. what angels do ---------------- */

export const ROLES: Row[] = [
  { name: "Bring messages", t: "They announce births (Ishmael, Samson, John, Jesus) and explain visions to Daniel, Zechariah and John.", refs: ["gen 16:11", "jdg 13:3", "luk 1:13", "luk 1:30-31", "dan 8:16", "zec 1:9", "rev 1:1"] },
  { name: "Worship", t: "\"Praise ye him, all his angels\"; the seraphim's \"Holy, holy, holy\"; \"ten thousand times ten thousand\" around the throne; \"let all the angels of God worship him\".", refs: ["psa 148:2", "psa 103:20", "isa 6:3", "rev 5:11", "heb 1:6"] },
  { name: "Protect", t: "\"He shall give his angels charge over thee\" (quoted by the devil to Jesus); the mountain \"full of horses and chariots of fire\" around Elisha; the lions' mouths shut for Daniel; Lot pulled out of Sodom.", refs: ["psa 91:11-12", "mat 4:6", "psa 34:7", "2ki 6:16-17", "dan 6:22", "gen 19:15-16"] },
  { name: "Carry out judgment", t: "The angel who struck Jerusalem after David's census, stopped at the threshing floor; 185,000 Assyrians in one night; Herod struck \"because he gave not God the glory\".", refs: ["2sa 24:16", "1ch 21:15-16", "2ki 19:35", "act 12:23", "mat 13:41"] },
  { name: "Guide", t: "\"I send an Angel before thee, to keep thee in the way\"; the angel of God moving with the pillar of cloud; Abraham's servant sent with an angel to find Isaac's wife; Philip sent to the Gaza road.", refs: ["exo 23:20", "exo 14:19", "gen 24:7", "act 8:26"] },
  { name: "Care for the worn out", t: "Elijah under the juniper tree is touched, fed and told \"Arise and eat; because the journey is too great for thee\".", refs: ["1ki 19:5-7"] },
  { name: "Serve Jesus", t: "After the temptation \"angels came and ministered unto him\"; in Gethsemane \"an angel unto him from heaven, strengthening him\" (Luke 22:43-44 is missing from some early manuscripts); he could ask for \"more than twelve legions of angels\".", refs: ["mat 4:11", "mrk 1:13", "luk 22:43", "mat 26:53"] },
  { name: "At the resurrection and ascension", t: "The four Gospels tell it differently: one angel who rolls back the stone (Matthew), a young man in white (Mark), two men in shining garments (Luke), two angels in white (John). At the ascension two men in white say he \"shall so come in like manner\".", refs: ["mat 28:2-7", "mrk 16:5", "luk 24:4", "jhn 20:12", "act 1:10-11"] },
  { name: "In Acts", t: "Prison doors opened for the apostles; Philip sent south; Cornelius told to send for Peter; Peter led out past the guards; Paul told in the storm that all on board would live.", refs: ["act 5:19", "act 8:26", "act 10:3", "act 12:7-10", "act 27:23"] },
  { name: "In Revelation", t: "Angels of the churches, four angels holding the winds, seven with trumpets, an angel with \"the everlasting gospel\", Michael's war, an angel who binds the dragon. Twice John falls down to worship an angel and is told \"worship God\".", refs: ["rev 1:20", "rev 7:1", "rev 8:2", "rev 14:6", "rev 12:7", "rev 20:1-2", "rev 19:10", "rev 22:8-9"] },
  { name: "Gather at the end", t: "\"He shall send his angels with a great sound of a trumpet, and they shall gather together his elect\".", refs: ["mat 24:31", "mat 25:31", "1th 4:16"] },
  { name: "Watch and rejoice", t: "\"Joy in the presence of the angels of God over one sinner that repenteth\"; things \"the angels desire to look into\".", refs: ["luk 15:10", "1pe 1:12", "eph 3:10"] },
  { name: "Not to be worshipped", t: "Paul warns against \"worshipping of angels\"; Hebrews sets the Son above them.", refs: ["col 2:18", "heb 1:4-6", "rev 22:9"] },
];

/** Appearances: who saw an angel, where, and in what form. `person` is a Character profiles id. */
export type Appearance = { who: string; person?: string; where: string; form: string; ref: Ref; more?: Ref[] };

export const APPEARANCES: Appearance[] = [
  { who: "Hagar", person: "hagar", where: "A spring on the way to Shur", form: "Not described; speaks with her", ref: "gen 16:7" },
  { who: "Abraham", person: "abraham", where: "Mamre, at his tent door", form: "Three men, who eat the meal he serves", ref: "gen 18:2", more: ["gen 18:8"] },
  { who: "Lot", person: "lot", where: "The gate of Sodom", form: "Two angels, also called men; they pull Lot inside", ref: "gen 19:1", more: ["gen 19:10"] },
  { who: "Hagar and Ishmael", person: "hagar", where: "The wilderness of Beersheba", form: "A voice out of heaven", ref: "gen 21:17" },
  { who: "Abraham", person: "abraham", where: "Moriah", form: "A voice out of heaven", ref: "gen 22:11" },
  { who: "Jacob", person: "jacob", where: "Bethel, in a dream", form: "Angels ascending and descending a ladder", ref: "gen 28:12" },
  { who: "Jacob", person: "jacob", where: "Mahanaim", form: "A company of angels, \"God's host\"", ref: "gen 32:1-2" },
  { who: "Jacob", person: "jacob", where: "Peniel, by the Jabbok", form: "A man who wrestles with him till daybreak; Hosea calls him the angel", ref: "gen 32:24", more: ["gen 32:30", "hos 12:4"] },
  { who: "Moses", person: "moses", where: "Horeb", form: "A flame of fire in a bush", ref: "exo 3:2" },
  { who: "Balaam", where: "The road to Moab", form: "Sword drawn; the donkey sees him first", ref: "num 22:23", more: ["num 22:31"] },
  { who: "Joshua", person: "joshua", where: "By Jericho", form: "A man with a drawn sword, \"captain of the host of the LORD\"", ref: "jos 5:13-14" },
  { who: "Gideon", person: "gideon", where: "Ophrah, under an oak", form: "Sits, holds a staff; fire from the rock", ref: "jdg 6:11", more: ["jdg 6:21"] },
  { who: "Manoah and his wife", person: "samson", where: "In a field", form: "\"A man of God\" with the countenance of an angel, \"very terrible\"; goes up in the altar's flame", ref: "jdg 13:6", more: ["jdg 13:9", "jdg 13:20"] },
  { who: "David", person: "david", where: "Jerusalem, the threshing floor of Ornan", form: "Between earth and heaven, a drawn sword over the city", ref: "1ch 21:16", more: ["2sa 24:16"] },
  { who: "Elijah", person: "elijah", where: "The wilderness, under a juniper tree", form: "Touches him; a cake and water", ref: "1ki 19:5" },
  { who: "Elisha's servant", person: "elisha", where: "Dothan", form: "Horses and chariots of fire on the mountain", ref: "2ki 6:17", more: ["2ki 6:13"] },
  { who: "Isaiah", person: "isaiah", where: "The temple, in a vision", form: "Seraphim with six wings", ref: "isa 6:2" },
  { who: "Ezekiel", person: "ezekiel", where: "By the river Chebar, in a vision", form: "Four living creatures, later called cherubim", ref: "ezk 1:5", more: ["ezk 10:20"] },
  { who: "Shadrach, Meshach, Abed-nego", where: "Babylon, the furnace", form: "A fourth \"like the Son of God\"; the king calls him \"his angel\"", ref: "dan 3:25", more: ["dan 3:28"] },
  { who: "Daniel", person: "daniel", where: "The lions' den", form: "Not seen; shuts the lions' mouths", ref: "dan 6:22" },
  { who: "Daniel", person: "daniel", where: "By the Ulai", form: "Gabriel, \"as the appearance of a man\"", ref: "dan 8:15-16" },
  { who: "Daniel", person: "daniel", where: "By the Hiddekel (Tigris)", form: "A man in linen, face like lightning, eyes like lamps of fire", ref: "dan 10:5-6", more: ["dan 10:4"] },
  { who: "Zechariah", where: "A night vision", form: "A man on a red horse among myrtle trees", ref: "zec 1:8", more: ["zec 1:11"] },
  { who: "Zacharias", person: "zacharias", where: "The temple, by the altar of incense", form: "Gabriel, standing", ref: "luk 1:11", more: ["luk 1:19"] },
  { who: "Mary", person: "mary", where: "Nazareth", form: "Gabriel", ref: "luk 1:26" },
  { who: "Joseph", person: "joseph-nazareth", where: "In dreams, three times", form: "The angel of the Lord", ref: "mat 1:20", more: ["mat 2:13", "mat 2:19"] },
  { who: "Shepherds", where: "Fields near Bethlehem, by night", form: "Glory shining around; then a multitude of the heavenly host", ref: "luk 2:9", more: ["luk 2:13"] },
  { who: "Jesus", person: "jesus", where: "The wilderness", form: "Angels minister to him", ref: "mat 4:11" },
  { who: "Jesus", person: "jesus", where: "The mount of Olives", form: "An angel strengthening him", ref: "luk 22:43", more: ["luk 22:39"] },
  { who: "The women at the tomb", person: "mary-magdalene", where: "The tomb", form: "Countenance like lightning, raiment white as snow (Matthew); see the four tellings above", ref: "mat 28:2-3", more: ["mrk 16:5", "luk 24:4", "jhn 20:12"] },
  { who: "The apostles", where: "Mount Olivet", form: "Two men in white", ref: "act 1:10", more: ["act 1:12"] },
  { who: "The apostles", where: "Prison in Jerusalem", form: "Opens the doors by night", ref: "act 5:19" },
  { who: "Philip the evangelist", where: "Samaria (sent to the Gaza road)", form: "Speaks; no form given", ref: "act 8:26" },
  { who: "Cornelius", where: "Caesarea", form: "\"A man ... in bright clothing\"", ref: "act 10:3", more: ["act 10:30"] },
  { who: "Peter", person: "peter", where: "Herod's prison", form: "A light shines; he strikes Peter's side and the chains fall", ref: "act 12:7" },
  { who: "Herod Agrippa I", person: "herod-agrippa", where: "Caesarea", form: "Not seen; strikes him", ref: "act 12:23", more: ["act 12:19-21"] },
  { who: "Paul", person: "paul", where: "A ship in a storm", form: "Stands by him at night", ref: "act 27:23" },
  { who: "John", where: "Patmos", form: "Many angels; one forbids John to worship him", ref: "rev 22:8-9", more: ["rev 1:9"] },
];

/* ---------------- 4. the satan / Satan ---------------- */

/** The texts in order: satan as a common noun, the accuser in God's court, the passages later read of Satan, the New Testament devil. */
export const SATAN_STEPS: Moment[] = [
  { name: "The word: satan, \"adversary\"", ref: "num 22:22", t: "First a common noun. God's own angel stands in Balaam's way \"for an adversary\" (le-satan); David and Hadad the Edomite are each called a satan, a human enemy.", more: ["num 22:32", "1sa 29:4", "1ki 11:14"] },
  { name: "Job 1-2: \"the satan\"", ref: "job 1:6-12", t: "With the article, ha-satan, \"the adversary\": one of the heavenly court who comes with the sons of God, questions Job's motives, and can act only as far as God allows.", more: ["job 2:1-7"] },
  { name: "Zechariah 3: the accuser", ref: "zec 3:1-2", t: "Again ha-satan, standing at the high priest's right hand \"to resist him\" (the same root as the noun), as an accuser in court; the LORD rebukes him. A psalm uses the same picture: \"let Satan stand at his right hand\" (many versions: \"an accuser\").", more: ["psa 109:6"] },
  { name: "David's census, told twice", ref: "1ch 21:1", t: "\"Satan stood up against Israel, and provoked David to number Israel\"; the earlier telling says the anger of the LORD \"moved David\". Chronicles has no article, so readers take it as a proper name, or as \"an adversary\". Many see the later writer naming an agent; others say both are true, God allowing what the adversary did, as in Job.", more: ["2sa 24:1"] },
  { name: "The serpent in Eden", ref: "gen 3:1", t: "Genesis calls the tempter only \"the serpent\", \"more subtil than any beast of the field\", cursed to go on its belly. The link to the devil is made later: Wisdom (\"through envy of the devil came death into the world\") and Revelation (\"that old serpent, called the Devil, and Satan\").", more: ["gen 3:14-15", "wis 2:24", "rev 12:9", "rev 20:2"] },
  { name: "Isaiah 14:12: \"Lucifer\"", ref: "isa 14:12-15", t: "Helel ben shachar, \"shining one, son of the dawn\": the morning star. Lucifer (\"light-bearer\") is the Latin Vulgate's word for the morning star, which the KJV kept. The poem is a \"proverb against the king of Babylon\" (14:4). Tertullian, Origen and many later Christians read it of Satan's fall, often beside Luke 10:18; Jewish commentators, Luther, Calvin and most modern scholars read it of the king. The New Testament gives the morning star image to Christ.", more: ["isa 14:4", "luk 10:18", "2pe 1:19", "rev 22:16"] },
  { name: "Ezekiel 28: the king of Tyre", ref: "ezk 28:12-17", t: "A lament for the king of Tyre: \"in Eden the garden of God\", \"the anointed cherub that covereth\", perfect \"till iniquity was found in thee\", but also \"by the multitude of thy merchandise\", and \"thou art a man, and not God\" (28:2). The Greek Old Testament reads 28:14 as \"with the cherub\". Many readers see the king pictured in Eden language; some church fathers and many later Christians see Satan behind the king.", more: ["ezk 28:2"] },
  { name: "Between the Testaments", ref: "wis 2:24", t: "Wisdom of Solomon links the devil with death entering the world. 1 Enoch tells of fallen Watchers; Jubilees names a chief of spirits, Mastema; the Dead Sea Scrolls set Belial and the \"sons of darkness\" against the \"sons of light\"." },
  { name: "The New Testament devil", ref: "mat 4:1-10", t: "A personal tempter (Matthew 4), \"a murderer from the beginning\" and \"the father of\" lies, \"the prince of this world\", \"the god of this world\", \"the accuser of our brethren\", a \"roaring lion\". Believers are told to stand and resist; he is \"cast out\", and at the end \"cast into the lake of fire\".", more: ["jhn 8:44", "jhn 12:31", "2co 4:4", "rev 12:10", "1pe 5:8", "eph 6:11-12", "jas 4:7", "rev 20:10"] },
];

export const DEVIL_LINES: Line[] = [
  { t: "The temptation: \"If thou be the Son of God\"; Jesus answers each time from Deuteronomy, and \"the devil ... departed from him for a season\".", refs: ["mat 4:3-10", "luk 4:13"] },
  { t: "\"Ye are of your father the devil ... He was a murderer from the beginning, and abode not in the truth\".", refs: ["jhn 8:44"] },
  { t: "\"Be sober, be vigilant; because your adversary the devil, as a roaring lion, walketh about, seeking whom he may devour\".", refs: ["1pe 5:8"] },
  { t: "\"Put on the whole armour of God, that ye may be able to stand against the wiles of the devil\".", refs: ["eph 6:11-12"] },
  { t: "\"Satan himself is transformed into an angel of light\".", refs: ["2co 11:14"] },
  { t: "Satan enters Judas; Peter asks Ananias why Satan has \"filled thine heart\"; Jesus calls Peter \"Satan\" when he resists the road to the cross.", refs: ["luk 22:3", "act 5:3", "mrk 8:33"] },
  { t: "\"I beheld Satan as lightning fall from heaven\"; \"for this purpose the Son of God was manifested, that he might destroy the works of the devil\".", refs: ["luk 10:18", "1jn 3:8"] },
  { t: "\"Everlasting fire, prepared for the devil and his angels\"; the angels \"that sinned\" kept in chains for judgment.", refs: ["mat 25:41", "2pe 2:4", "jud 1:6"] },
];

export const SATAN_NAMES: Row[] = [
  { name: "Satan, Satanas", t: "Hebrew satan, \"adversary\", taken into Greek as Satanas.", refs: ["job 1:6", "mat 4:10"] },
  { name: "The devil", t: "Greek diabolos, \"slanderer\". The Greek Old Testament uses it for ha-satan in Job and Zechariah, which is how the two names came together.", refs: ["mat 4:1", "rev 12:9"] },
  { name: "Beelzebub", t: "\"The prince of the devils\" in the Pharisees' charge. The name recalls Baal-zebub, \"lord of flies\", the god of Ekron; Greek manuscripts spell it Beelzeboul, whose meaning (perhaps \"lord of the dwelling\") is debated.", refs: ["mat 12:24-27", "2ki 1:2"] },
  { name: "Belial", t: "Hebrew beliyya'al, \"worthlessness\": \"sons of Belial\" are scoundrels. By Paul's day it was a name: \"what concord hath Christ with Belial?\" The Dead Sea Scrolls use it for the leader of evil.", refs: ["deu 13:13", "1sa 2:12", "2co 6:15"] },
  { name: "The tempter, the wicked one, the accuser", t: "Titles from what he does.", refs: ["mat 4:3", "mat 13:19", "rev 12:10"] },
  { name: "Lucifer", t: "Only in Isaiah 14:12 in the KJV, of the king of Babylon; a name for Satan by later reading (see above).", refs: ["isa 14:12"] },
];

export const SATAN_VIEWS: { tradition: string; views: View[] }[] = [
  {
    tradition: "Jewish",
    views: [
      { who: "The Hebrew Bible and the rabbis", t: "Ha-satan is usually understood as an angel who serves God as accuser and tester, not a rebel against him. The Talmud says \"Satan, the evil inclination and the angel of death are one\" (Bava Batra 16a)." },
      { who: "Later and modern", t: "Later midrash and Kabbalah speak of Samael as the chief of the accusing angels. Many Jews today read Satan as a picture of the yetzer hara, the inclination to do wrong." },
    ],
  },
  {
    tradition: "Christian",
    views: [
      { who: "Historic teaching", t: "Satan is a fallen angel, created good, who turned against God and leads other fallen angels; tempter and accuser, defeated by Christ, finally judged. The Catholic Catechism (391-395) and the main Protestant and Orthodox confessions teach this.", refs: ["1jn 3:8", "rev 20:10"] },
      { who: "His fall", t: "Often drawn from Isaiah 14, Ezekiel 28 and Revelation 12 read together; the Bible has no single story of it, and some Christians do not read those passages that way.", refs: ["isa 14:12", "ezk 28:14", "rev 12:9"] },
      { who: "Some modern readers", t: "Take Satan as a symbol of evil's power in the world rather than a personal being." },
    ],
  },
  {
    tradition: "Islamic",
    views: [
      { who: "Iblis refuses", t: "God tells the angels to bow to Adam; \"they fell prostrate, all save Iblîs. He demurred through pride\". Iblis says \"I am better than him. Thou createdst me of fire while him Thou didst create of mud.\"", refs: ["q 2:34", "q 7:11-12", "q 38:71-76"] },
      { who: "Reprieved", t: "He asks for and is granted a reprieve until the resurrection, and vows to \"lurk in ambush for them on Thy Right Path\".", refs: ["q 7:14-18"] },
      { who: "Angel or jinn?", t: "\"He was of the Jinn so he rebelled\" (18:50). Muslim scholars differ on whether Iblis was an angel or one of the jinn; many hold he was of the jinn, since the angels \"resist not Allah in that which He commandeth them\".", refs: ["q 18:50", "q 66:6"] },
      { who: "Shaytan and the jinn", t: "As al-Shaytan he whispers to Adam and his wife in the garden. The jinn are a separate creation \"of smokeless fire\", able to believe or not; some heard the Qur'an and believed. The last surah seeks refuge from \"the sneaking whisperer\" of the jinn and of mankind.", refs: ["q 7:20", "q 20:120", "q 55:15", "q 72:1", "q 114:4-6"] },
    ],
  },
];

/* ---------------- 5. demons and spirits ---------------- */

export const SPIRITS: Row[] = [
  { name: "Shedim", t: "\"They sacrificed unto devils, not to God; to gods whom they knew not\". Shed appears only twice, both times in the plural; the word is often compared with Akkadian shedu, a protective spirit. Paul echoes the verse about the gods of the nations.", refs: ["deu 32:17", "psa 106:37", "1co 10:20"] },
  { name: "Se'irim", t: "\"Hairy ones\", the usual word for male goats. The KJV gives \"devils\" in Leviticus and Chronicles and \"satyrs\" in Isaiah: goat-demons of the wilderness, or goat idols, that Israel is told not to sacrifice to.", refs: ["lev 17:7", "2ch 11:15", "isa 13:21", "isa 34:14"] },
  { name: "Lilith", t: "Isaiah 34:14's \"screech owl\" is lilit in Hebrew, a night creature among the ruins. Later Jewish folklore made Lilith a female demon; that story is not in the Bible.", refs: ["isa 34:14"] },
  { name: "The evil spirit from the LORD", t: "\"An evil spirit from the LORD troubled\" Saul; David's harp brought relief. God also \"sent an evil spirit between Abimelech and the men of Shechem\". Readers differ on whether this is a personal spirit or a troubled mind sent as judgment; either way the text keeps it under God's hand.", refs: ["1sa 16:14-16", "1sa 16:23", "1sa 18:10", "jdg 9:23"] },
  { name: "The lying spirit", t: "In Micaiah's vision of the heavenly council, \"a spirit\" offers to be \"a lying spirit in the mouth of all his prophets\" to lead Ahab to battle. Readers ask how this fits God's truthfulness: some see God handing Ahab over to the lies he wanted to hear; Micaiah tells Ahab openly.", refs: ["1ki 22:19-23"] },
  { name: "Unclean spirits and demons", t: "In the Gospels: Greek daimonion (KJV \"devil\") and \"unclean spirit\". Jesus gives the twelve and the seventy power over them; demons \"believe, and tremble\"; \"doctrines of devils\".", refs: ["mat 10:1", "luk 10:17", "jas 2:19", "1ti 4:1"] },
  { name: "In Acts", t: "Paul commands \"a spirit of divination\" (in Greek, a \"python\" spirit) out of a slave girl at Philippi; the seven sons of Sceva try the name of Jesus and are overpowered.", refs: ["act 16:16-18", "act 19:13-16"] },
];

/** Azazel (Lev 16): the readings side by side. */
export const AZAZEL: { intro: Line; views: View[] } = {
  intro: { t: "On the Day of Atonement two goats are chosen by lot, \"one lot for the LORD, and the other lot for the scapegoat\" (Hebrew la-aza'zel, \"for Azazel\"). The high priest confesses Israel's sins over the live goat and sends it into the wilderness. The goat is not offered to Azazel; the sins are carried away.", refs: ["lev 16:8-10", "lev 16:21-22", "lev 16:26"] },
  views: [
    { who: "\"The goat that goes away\"", t: "Read as ez ozel, \"goat that departs\": the Greek Old Testament and the Vulgate translate it so, and Tyndale coined \"scapegoat\", which the KJV kept." },
    { who: "A place", t: "A rugged cliff or hard place in the wilderness: the Talmud (Yoma 67b) and Rashi." },
    { who: "A wilderness spirit", t: "The name of a being in the desert, matching \"for the LORD\": many modern scholars hold this; Ibn Ezra hints at it and Nachmanides explains it so, stressing that the goat is sent at God's command, not offered to the spirit. 1 Enoch makes Azazel a fallen Watcher bound in the desert, a later development." },
    { who: "\"Complete removal\"", t: "An abstract noun, \"entire removal\", as in the Brown-Driver-Briggs lexicon. (Strong's gives \"goat of departure\".)" },
  ],
};

/** Jesus' exorcisms in the Gospels, and two in Acts. */
export type Exorcism = { who: string; where: string; ref: Ref; parallels?: Ref[]; note: string };

export const EXORCISMS: Exorcism[] = [
  { who: "A man in the synagogue", where: "Capernaum, on the sabbath", ref: "mrk 1:23-26", parallels: ["luk 4:33-35"], note: "\"I know thee who thou art, the Holy One of God.\"" },
  { who: "Many at evening", where: "Capernaum, at the door", ref: "mrk 1:32-34", parallels: ["mat 8:16", "luk 4:41"], note: "Healed the sick and cast out devils: the Gospels keep the two apart." },
  { who: "\"Legion\" among the tombs", where: "The country of the Gadarenes (Gergesenes in Matthew)", ref: "mrk 5:1-13", parallels: ["mat 8:28-32", "luk 8:26-33"], note: "Matthew has two men. The spirits beg not to be sent \"into the deep\" and go into about two thousand swine; the man is sent home to tell his friends.", },
  { who: "A dumb man", where: "Galilee", ref: "mat 9:32-33", note: "\"The dumb spake\"." },
  { who: "A blind and dumb man", where: "Galilee", ref: "mat 12:22-24", parallels: ["luk 11:14-15"], note: "Leads to the charge that he casts out devils by Beelzebub." },
  { who: "A Syrophenician woman's daughter", where: "The borders of Tyre and Sidon", ref: "mrk 7:24-30", parallels: ["mat 15:22-28"], note: "Healed from a distance after the mother's answer about the crumbs." },
  { who: "A boy with a dumb spirit", where: "Below the mountain, after the transfiguration", ref: "mrk 9:17-27", parallels: ["mat 17:15-18", "luk 9:38-42"], note: "Seizures from childhood; Matthew's word is \"lunatick\" (literally \"moonstruck\"), and many readers today think of epilepsy. \"Lord, I believe; help thou mine unbelief.\"" },
  { who: "Mary Magdalene", where: "Galilee", ref: "luk 8:2", parallels: ["mrk 16:9"], note: "\"Out of whom went seven devils\": the event itself is not told." },
  { who: "A woman bent double for eighteen years", where: "A synagogue, on the sabbath", ref: "luk 13:11-16", note: "\"A spirit of infirmity\"; Jesus calls her one \"whom Satan hath bound\"." },
  { who: "A slave girl with a spirit of divination (Paul)", where: "Philippi", ref: "act 16:16-18", note: "Commanded out \"in the name of Jesus Christ\"." },
  { who: "The sons of Sceva (failed)", where: "Ephesus", ref: "act 19:13-16", note: "\"Jesus I know, and Paul I know; but who are ye?\"" },
];

export const SPIRITS_TODAY: View[] = [
  { who: "Catholic Church", t: "Teaches that angels and demons are real (Catechism 328-336, 391-395). A formal exorcism is done only by a priest with the bishop's permission, and the Catechism (1673) says illness, especially psychological illness, is a different matter, for medicine. Many churches still ask at baptism, \"Do you renounce Satan?\"" },
  { who: "Orthodox churches", t: "Prayers of exorcism are part of the baptism service, with the renunciation of Satan; healing prayer is pastoral and sacramental." },
  { who: "Protestant churches", t: "A wide range: Pentecostal and charismatic churches practise prayer for deliverance; many others pray against evil but rarely speak of possession; some scholars read the Gospel accounts through the ancient world's understanding of illness." },
  { who: "Judaism", t: "The Talmud discusses shedim (Hagigah 16a); medieval thinkers differed, and Maimonides is generally read as denying that demons exist. Most modern Jewish thought gives them little place." },
  { who: "Islam", t: "Belief in the jinn is part of the faith. Protection is sought by reciting the Qur'an, especially its last two surahs; scholars warn against superstition and against those who exploit fear.", refs: ["q 114:4-6"] },
  { who: "Common ground", t: "Many pastors and doctors, across traditions, urge that medical and mental health care come first and that fear not be used against the vulnerable. The Gospels themselves keep healing the sick and casting out spirits as two different things.", refs: ["mat 10:1", "mrk 1:34"] },
];

/* ---------------- 6. extras ---------------- */

export const ART: Row[] = [
  { name: "Wings", t: "Seraphim have six wings, Ezekiel's creatures (the cherubim) four, the ark's cherubim spread theirs, and Revelation's living creatures have six. Angels who appear as men are never described with wings. A few are said to fly (Daniel 9:21, where the Hebrew is uncertain; Revelation 14:6). The Qur'an gives angels wings \"two, three and four\".", refs: ["isa 6:2", "ezk 1:6", "exo 25:20", "rev 4:8", "gen 18:2", "jdg 13:6", "dan 9:21", "rev 14:6", "q 35:1"] },
  { name: "Men, not women", t: "No angel in the Bible is described as a woman: those who appear in human form are called \"men\" or \"a young man\". The nearest is Zechariah's vision of two women with \"wings like the wings of a stork\", who are not called angels. Jesus says angels do not marry; the Bible does not say whether they have a sex at all.", refs: ["gen 19:10", "dan 9:21", "mrk 16:5", "luk 24:4", "act 1:10", "zec 5:9", "mat 22:30"] },
  { name: "Not babies", t: "The chubby winged children of Renaissance art (putti, from classical cupids) borrowed the name \"cherub\", but the Bible's cherubim guard Eden with a flaming sword and have four faces.", refs: ["gen 3:24", "ezk 10:14"] },
  { name: "Light, not halos", t: "No halo is described, but brightness is: a countenance \"like lightning\", \"shining garments\", a face \"as it were the sun\", and the glory of the Lord shining around the shepherds.", refs: ["mat 28:3", "luk 24:4", "rev 10:1", "luk 2:9"] },
  { name: "Frightening, not soft", t: "People are usually afraid, and the first words are often \"Fear not\". Angels at Jericho and on Balaam's road carry drawn swords.", refs: ["luk 1:12-13", "luk 2:9-10", "mat 28:4-5", "jos 5:13", "num 22:23"] },
  { name: "Singing?", t: "At Bethlehem the host is \"praising God, and saying\"; the text does not say they sang. In Job \"the morning stars sang together\". Harps in Revelation are held by the four beasts and the elders, and by unnamed harpers.", refs: ["luk 2:13", "job 38:7", "rev 5:8", "rev 14:2"] },
  { name: "Names", t: "Only Michael and Gabriel are named in the Protestant Bible, besides Abaddon (Apollyon), \"the angel of the bottomless pit\". Raphael is named in Tobit. The angel who visited Manoah declined to give his name.", refs: ["dan 8:16", "dan 10:13", "rev 9:11", "tob 12:15", "jdg 13:18"] },
];

export const NOT_SAID: Row[] = [
  { name: "People do not become angels", t: "Jesus says the risen \"are as the angels\" and \"equal unto the angels\" in not marrying or dying: like them, not turned into them. Hebrews lists \"an innumerable company of angels\" and \"the spirits of just men made perfect\" separately, and Paul says believers \"shall judge angels\". Some point to \"It is his angel\" in Acts 12:15 as a popular belief of the time; readers differ on what it meant.", refs: ["mat 22:30", "luk 20:36", "heb 12:22-23", "1co 6:3", "act 12:15"] },
  { name: "Guardian angels", t: "\"In heaven their angels do always behold the face of my Father\" is said of \"these little ones\"; angels are \"ministering spirits, sent forth to minister\". The Bible does not say that each person has one assigned angel. Catholic teaching (Catechism 336, quoting Basil: \"Beside each believer stands an angel as protector and shepherd\") and Orthodox tradition hold that each believer does; the Talmud speaks of two angels who walk a person home on the Sabbath eve (Shabbat 119b); many Protestants hold the idea loosely or not at all. Daniel's \"prince of Persia\" and \"Michael your prince\" led many to think nations have angels too.", refs: ["mat 18:10", "heb 1:14", "psa 91:11", "dan 10:20-21"] },
  { name: "How many there are", t: "No number is given: \"thousand thousands ... ten thousand times ten thousand\", \"an innumerable company\", \"more than twelve legions\".", refs: ["dan 7:10", "rev 5:11", "heb 12:22", "mat 26:53"] },
  { name: "That a third of the angels fell", t: "Revelation says the dragon's tail \"drew the third part of the stars of heaven\". Many read the stars as angels (Revelation calls stars angels in 1:20), but the verse itself says stars; it does say \"his angels were cast out with him\", with no number.", refs: ["rev 12:4", "rev 1:20", "rev 12:9"] },
  { name: "When angels were made, and how some fell", t: "Neither is told. They were there when the earth's foundations were laid, and all things \"in heaven\" were created. A few verses speak of angels \"that sinned\" and \"kept not their first estate\"; the full story of a rebellion before creation comes from reading Isaiah 14, Ezekiel 28 and Revelation 12 together, and from later works such as Milton's Paradise Lost.", refs: ["job 38:7", "col 1:16", "2pe 2:4", "jud 1:6"] },
  { name: "That angels are to be prayed to", t: "In the Bible people pray to God; John is twice told not to worship an angel, and Paul warns against \"worshipping of angels\". Catholic and Orthodox Christians ask angels for their prayers, as they do the saints, and distinguish that from worship.", refs: ["rev 19:10", "rev 22:9", "col 2:18"] },
];

export const QUESTIONS: string[] = [
  "Hagar is the first person in the Bible to meet the angel of the LORD, and she gives God a name: \"Thou God seest me\" (Gen 16:13). Why might that first meeting go to a runaway servant?",
  "The same word means \"angel\" and \"messenger\". How does Malachi 3:1, or the \"angels\" of the seven churches (Rev 1:20), read if you try \"messenger\"?",
  "2 Samuel 24:1 says the LORD moved David to count Israel; 1 Chronicles 21:1 says Satan did. How would you hold the two tellings together?",
  "In Job the adversary can go only as far as God allows (Job 1:12; 2:6). What does that say, and not say, about suffering?",
  "Angels in human form often go unrecognised (Gen 18; Judg 13; Tobit). What does Hebrews 13:2 ask of us with strangers?",
  "Twice John falls down to worship an angel and is told \"worship God\" (Rev 19:10; 22:9). Why might that need saying twice?",
  "Elijah gets food and sleep before he gets any word from God (1 Kgs 19:5-7). What does that show about care for the worn out?",
  "After Legion leaves him, Jesus sends the man home: \"tell them how great things the Lord hath done for thee\" (Mark 5:19). What do the exorcism stories seem to care about most?",
];

/* ---------------- words ---------------- */

/** `count` is the number of verses in the site's interlinear (STEP Bible) data; printed concordances may differ. */
export type Word = { word: string; script: string; translit: string; strong: string; count?: number; means: string; t: string; refs: Ref[] };

export const WORDS: Word[] = [
  { word: "mal'akh", script: "מַלְאָךְ", translit: "malʼâk", strong: "H4397", count: 198, means: "messenger, angel", t: "Used of God's angels and of human messengers alike.", refs: ["gen 16:7", "gen 32:3", "mal 3:1"] },
  { word: "keruv", script: "כְּרוּב", translit: "kᵉrûwb", strong: "H3742", count: 66, means: "cherub", t: "Mostly in the Tabernacle and Temple chapters and in Ezekiel.", refs: ["gen 3:24", "exo 25:18", "ezk 10:20"] },
  { word: "saraf", script: "שָׂרָף", translit: "sârâph", strong: "H8314", count: 7, means: "burning one; fiery serpent", t: "Twice of the seraphim (Isaiah 6), five times of serpents.", refs: ["isa 6:2", "isa 6:6", "num 21:6"] },
  { word: "satan", script: "שָׂטָן", translit: "sâṭân", strong: "H7854", count: 23, means: "adversary, accuser", t: "Of human enemies, of God's angel blocking Balaam, and of the accuser in Job and Zechariah (with the article: ha-satan).", refs: ["num 22:22", "job 1:6", "zec 3:1", "1ch 21:1"] },
  { word: "she'ol", script: "שְׁאוֹל", translit: "shᵉʼôwl", strong: "H7585", count: 64, means: "the grave, the realm of the dead", t: "The KJV gives \"hell\", \"grave\" and \"pit\"; Isaiah's fallen king is \"brought down to hell\".", refs: ["isa 14:15", "psa 16:10", "gen 37:35"] },
  { word: "shed", script: "שֵׁד", translit: "shêd", strong: "H7700", count: 2, means: "demon, foreign god", t: "Only in the plural, shedim: \"they sacrificed unto devils\".", refs: ["deu 32:17", "psa 106:37"] },
  { word: "sa'ir", script: "שָׂעִיר", translit: "sâʻîyr", strong: "H8163", count: 4, means: "hairy one, goat; goat-demon", t: "57 verses in all, mostly \"kid of the goats\"; four in the sense of goat-demon or satyr (this count).", refs: ["lev 17:7", "isa 13:21", "lev 4:23"] },
  { word: "Aza'zel", script: "עֲזָאזֵל", translit: "ʻăzâʼzêl", strong: "H5799", count: 3, means: "Azazel, scapegoat", t: "Only in Leviticus 16.", refs: ["lev 16:8", "lev 16:10", "lev 16:26"] },
  { word: "'ir", script: "עִיר", translit: "ʻîyr", strong: "H5894", count: 3, means: "watcher (Aramaic)", t: "Only in Daniel 4.", refs: ["dan 4:13", "dan 4:17", "dan 4:23"] },
  { word: "helel", script: "הֵילֵל", translit: "hêylêl", strong: "H1966", count: 1, means: "shining one, the morning star", t: "Once, Isaiah 14:12: KJV \"Lucifer\".", refs: ["isa 14:12"] },
  { word: "angelos", script: "ἄγγελος", translit: "ángelos", strong: "G32", count: 180, means: "messenger, angel", t: "The Greek Old Testament's word for mal'akh, and the New Testament's.", refs: ["luk 1:26", "luk 7:24", "rev 1:20"] },
  { word: "archangelos", script: "ἀρχάγγελος", translit: "archángelos", strong: "G743", count: 2, means: "archangel, chief angel", t: "Twice only.", refs: ["1th 4:16", "jud 1:9"] },
  { word: "diabolos", script: "διάβολος", translit: "diábolos", strong: "G1228", count: 36, means: "slanderer, the devil", t: "Also used of people as \"false accusers\" and \"slanderers\".", refs: ["mat 4:1", "1pe 5:8", "2ti 3:3", "1ti 3:11"] },
  { word: "Satanas", script: "Σατανᾶς", translit: "Satanâs", strong: "G4567", count: 34, means: "Satan", t: "The Hebrew word carried into Greek.", refs: ["mat 4:10", "luk 10:18", "rev 12:9"] },
  { word: "daimonion", script: "δαιμόνιον", translit: "daimónion", strong: "G1140", count: 52, means: "demon (KJV \"devil\")", t: "In the KJV \"devils\" usually translates this word, not diabolos.", refs: ["mat 9:33", "luk 8:30", "1co 10:20"] },
  { word: "hades", script: "ᾅδης", translit: "hádēs", strong: "G86", count: 8, means: "the realm of the dead", t: "The Greek Old Testament's word for she'ol. The KJV's Greek text has it 11 times (Acts 2:27 and 31 and 1 Cor 15:55 among them); the site's data tags 8.", refs: ["mat 16:18", "luk 16:23", "rev 1:18"] },
  { word: "abyssos", script: "ἄβυσσος", translit: "ábyssos", strong: "G12", count: 9, means: "the abyss, the deep", t: "Legion begs not to be sent there; in Revelation \"the bottomless pit\".", refs: ["luk 8:31", "rev 9:1", "rev 20:1-3"] },
  { word: "Beelzeboul", script: "Βεελζεβούλ", translit: "Beelzeboúl", strong: "G954", count: 7, means: "Beelzebub", t: "Always in the charge against Jesus.", refs: ["mat 12:24", "mrk 3:22"] },
];

export const ARABIC: { word: string; script: string; t: string; refs: Ref[] }[] = [
  { word: "malak, mala'ika", script: "مَلَك", t: "Angel, angels: beings who carry out God's command.", refs: ["q 35:1", "q 66:6"] },
  { word: "Jibril, Mika'il", script: "جِبْرِيل، مِيكَال", t: "Gabriel and Michael, both named in one verse.", refs: ["q 2:98"] },
  { word: "Iblis", script: "إِبْلِيس", t: "The one who refused to bow to Adam.", refs: ["q 2:34", "q 18:50"] },
  { word: "shaytan", script: "شَيْطَان", t: "Satan, a devil. Its root is debated (\"to be far\" or \"to burn\"); it is often compared with the Hebrew satan.", refs: ["q 7:20"] },
  { word: "jinn", script: "جِنّ", t: "Beings made of fire, unseen, able to believe or not.", refs: ["q 55:15", "q 72:1", "q 51:56"] },
];
