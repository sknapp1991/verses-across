/**
 * Visions, dreams and prophecy: deep research for the private lab (my brother, Nov 30: "visions, dreams, prophecy of
 * Bible. Your suggestions", merged with "Prophecy and fulfilment"). Read by src/components/visions-view.tsx.
 *
 * A reference is a short string: "gen 28:12", "ezk 40-48", "zec 1:7-6:15". Book ids are the site's own
 * (data/catalog.json). Every reference was checked against the KJV on disk on Nov 30. Views are attributed ("in
 * Jewish tradition", "many Christian readers", "most critical scholars"), never ranked, and no reading is presented
 * as proven. Dates are scholarly ranges with the view named.
 */
import { readHref, type BookRef } from "./catalog";

export type Ref = string;
export type Line = { t: string; refs?: Ref[] };
export type View = { who: string; t: string; refs?: Ref[] };

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", lev: "Lev", num: "Num", deu: "Deut", jos: "Josh", jdg: "Judg", rut: "Ruth", "1sa": "1 Sam", "2sa": "2 Sam",
  "1ki": "1 Kgs", "2ki": "2 Kgs", "1ch": "1 Chr", "2ch": "2 Chr", ezr: "Ezra", neh: "Neh", job: "Job", psa: "Ps", pro: "Prov",
  isa: "Isa", jer: "Jer", lam: "Lam", ezk: "Ezek", dan: "Dan", hos: "Hos", jol: "Joel", amo: "Amos", oba: "Obad", jon: "Jonah",
  mic: "Mic", nam: "Nah", hab: "Hab", zep: "Zeph", hag: "Hag", zec: "Zech", mal: "Mal", "1ma": "1 Macc", mat: "Matt", mrk: "Mark",
  luk: "Luke", jhn: "John", act: "Acts", rom: "Rom", "1co": "1 Cor", "2co": "2 Cor", gal: "Gal", eph: "Eph", "1th": "1 Thess",
  heb: "Heb", "1pe": "1 Pet", "2pe": "2 Pet", "1jn": "1 John", rev: "Rev",
};

export type Parsed = { book: string; chapter: number; verse?: number; endChapter?: number; endVerse?: number };

/** "zec 1:7-6:15" → its parts; null if it isn't one. */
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

/** "Zech 1:7-6:15". */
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

/* ---------------- eras (the chart's x axis) ---------------- */

export const ERAS: { id: string; name: string; short: string }[] = [
  { id: "patriarchs", name: "The patriarchs", short: "Patriarchs" },
  { id: "exodus", name: "Exodus and wilderness", short: "Exodus" },
  { id: "judges", name: "Judges and Samuel", short: "Judges" },
  { id: "united", name: "The united kingdom", short: "Kingdom" },
  { id: "divided", name: "Israel and Judah", short: "Divided" },
  { id: "exile", name: "Exile in Babylon", short: "Exile" },
  { id: "return", name: "The return", short: "Return" },
  { id: "gospels", name: "The life of Jesus", short: "Jesus" },
  { id: "church", name: "The early church", short: "Church" },
];

/* ---------------- dreams and visions ---------------- */

export type Kind = "dream" | "vision" | "call";

/** One dream, vision or call. Characters ids open that person's profile on the Characters page. */
export type Seeing = {
  id: string;
  kind: Kind;
  title: string;
  /** A few words for the chart. */
  short: string;
  who: string;
  characters?: string[];
  era: string;
  place: string;
  when?: string;
  refs: Ref[];
  /** Quoted on the card, exactly as the KJV has it. */
  keyVerse: Ref;
  seen: string;
  /** What it meant, and who said so. */
  meaning: string;
  interpreter?: string;
  outcome: Line;
  notes?: View[];
};

export const DREAMS: Seeing[] = [
  {
    id: "abimelech",
    kind: "dream",
    title: "Abimelech warned about Sarah",
    short: "Abimelech",
    who: "Abimelech, king of Gerar",
    characters: ["abraham", "sarah"],
    era: "patriarchs",
    place: "Gerar, in the south of Canaan",
    refs: ["gen 20:1-18"],
    keyVerse: "gen 20:3",
    seen: "God came to him \"in a dream by night\" and told him he was a dead man, because the woman he had taken was another man's wife. Abimelech protested that he had acted \"in the integrity of my heart\", and God answered that he knew, and had kept him from sinning.",
    meaning: "No interpreter was needed: God spoke plainly. It is the first dream in the Bible, and it comes to a king who is not of Abraham's family.",
    interpreter: "None: God speaks directly",
    outcome: { t: "Abimelech gave Sarah back with gifts, Abraham prayed for him, and God healed his household.", refs: ["gen 20:14-18"] },
  },
  {
    id: "ladder",
    kind: "dream",
    title: "Jacob's ladder",
    short: "Ladder",
    who: "Jacob, fleeing from Esau",
    characters: ["jacob"],
    era: "patriarchs",
    place: "Luz, which he renamed Bethel",
    refs: ["gen 28:10-22"],
    keyVerse: "gen 28:12",
    seen: "A ladder (or stairway, Hebrew sullam) set on the earth with its top reaching heaven, the angels of God going up and down on it, and the LORD standing above it, repeating to Jacob the promise made to Abraham and Isaac: the land, a family like the dust of the earth, and \"I am with thee\".",
    meaning: "Jacob read it himself when he woke: \"Surely the LORD is in this place; and I knew it not ... this is none other but the house of God, and this is the gate of heaven.\"",
    interpreter: "Jacob himself",
    outcome: { t: "He set up the stone as a pillar, named the place Bethel (\"house of God\") and vowed to give a tenth. Jesus later alludes to the dream: \"ye shall see heaven open, and the angels of God ascending and descending upon the Son of man.\"", refs: ["gen 28:16-22", "jhn 1:51"] },
    notes: [{ who: "Jewish tradition", t: "Genesis Rabbah 68 gathers many readings, among them the angels as the angels of the four kingdoms (Babylon, Media, Greece, Edom/Rome) rising and falling (68:14), or the ladder as Sinai. Rashi notes the angels ascend first: the ones who had escorted Jacob in the land went up, and those for outside the land came down." }],
  },
  {
    id: "laban",
    kind: "dream",
    title: "Laban warned off Jacob",
    short: "Laban",
    who: "Laban the Syrian",
    characters: ["jacob"],
    era: "patriarchs",
    place: "Mount Gilead, chasing Jacob",
    refs: ["gen 31:24", "gen 31:10-13"],
    keyVerse: "gen 31:24",
    seen: "God came to Laban \"in a dream by night\": \"Take heed that thou speak not to Jacob either good or bad.\" Just before, Jacob tells of his own dream of the speckled and spotted flocks, in which the angel of God said \"I am the God of Bethel\".",
    meaning: "A plain warning, no interpreter needed. Laban admits it to Jacob's face: \"the God of your father spake unto me yesternight\".",
    interpreter: "None needed",
    outcome: { t: "Instead of harm, the two made a covenant with a heap of stones as witness (Galeed, Mizpah): \"The LORD watch between me and thee\".", refs: ["gen 31:29", "gen 31:44-55"] },
  },
  {
    id: "joseph-dreams",
    kind: "dream",
    title: "Joseph's two dreams",
    short: "Sheaves",
    who: "Joseph, aged seventeen",
    characters: ["joseph", "jacob"],
    era: "patriarchs",
    place: "Canaan, at his father's home",
    refs: ["gen 37:5-11"],
    keyVerse: "gen 37:9",
    seen: "First, the brothers' sheaves of grain bowing to Joseph's sheaf. Then the sun, the moon and eleven stars bowing to him.",
    meaning: "His family interpreted it at once, and resented it. The brothers: \"Shalt thou indeed reign over us?\" Jacob: \"Shall I and thy mother and thy brethren indeed come to bow down ourselves to thee?\" Jacob rebuked him but \"observed the saying\".",
    interpreter: "His brothers and his father",
    outcome: { t: "The dreams fed the brothers' hatred and they sold him into Egypt. Years later the brothers bowed before him as governor, again and again, and he \"remembered the dreams\".", refs: ["gen 37:8", "gen 37:28", "gen 42:6-9", "gen 43:26", "gen 50:18"] },
    notes: [{ who: "A puzzle readers note", t: "Rachel had already died (Gen 35:19) when Jacob speaks of \"thy mother\". Rashi suggests the dream pointed to Bilhah, who raised him, or that the dream held something that could not come true, which is why Jacob doubted it.", refs: ["gen 35:19"] }],
  },
  {
    id: "butler-baker",
    kind: "dream",
    title: "The butler and the baker",
    short: "Butler, baker",
    who: "Pharaoh's chief butler and chief baker, in prison",
    characters: ["joseph"],
    era: "patriarchs",
    place: "The prison in Egypt",
    refs: ["gen 40:1-23"],
    keyVerse: "gen 40:8",
    seen: "The butler: a vine with three branches that budded and ripened, and he pressed the grapes into Pharaoh's cup. The baker: three white baskets on his head, and birds eating the baked goods from the top one.",
    meaning: "Joseph first gave the credit away: \"Do not interpretations belong to God?\" Then: three days, and the butler would be restored; three days, and the baker would be hanged and the birds would eat his flesh.",
    interpreter: "Joseph",
    outcome: { t: "On Pharaoh's birthday, three days later, it happened exactly so. But the butler forgot Joseph for two full years.", refs: ["gen 40:20-23", "gen 41:1"] },
  },
  {
    id: "pharaoh",
    kind: "dream",
    title: "Pharaoh's cows and ears of grain",
    short: "Pharaoh",
    who: "Pharaoh, king of Egypt",
    characters: ["joseph"],
    era: "patriarchs",
    place: "Pharaoh's court, Egypt",
    refs: ["gen 41:1-57"],
    keyVerse: "gen 41:16",
    seen: "Seven fat cows (KJV \"kine\") come up out of the river and are eaten by seven thin ones; then seven full ears of grain are swallowed by seven thin ears blasted by the east wind.",
    meaning: "The magicians and wise men of Egypt could not explain it. Joseph, brought from the prison: \"It is not in me: God shall give Pharaoh an answer of peace.\" Seven years of plenty, then seven of famine; the dream came twice \"because the thing is established by God\".",
    interpreter: "Joseph",
    outcome: { t: "Joseph, now thirty, was made ruler over Egypt, stored grain in the good years, and the famine brought his brothers to him.", refs: ["gen 41:8", "gen 41:32", "gen 41:39-46", "gen 42:1-6"] },
  },
  {
    id: "barley-loaf",
    kind: "dream",
    title: "The Midianite's barley loaf",
    short: "Barley loaf",
    who: "A soldier in the camp of Midian",
    characters: ["gideon"],
    era: "judges",
    place: "The Midianite camp in the valley of Jezreel",
    refs: ["jdg 7:9-15"],
    keyVerse: "jdg 7:13",
    seen: "A cake of barley bread tumbled into the camp of Midian, struck a tent and overturned it. Gideon, sent down by night with his servant Phurah, overheard the man telling it.",
    meaning: "The man's companion read it on the spot: \"This is nothing else save the sword of Gideon ... into his hand hath God delivered Midian.\"",
    interpreter: "The dreamer's fellow soldier",
    outcome: { t: "Gideon worshipped, went back, and with three hundred men, trumpets, pitchers and lamps routed the camp.", refs: ["jdg 7:15-22"] },
  },
  {
    id: "gibeon",
    kind: "dream",
    title: "Solomon asks for wisdom",
    short: "Gibeon",
    who: "Solomon, newly king",
    characters: ["solomon"],
    era: "united",
    place: "Gibeon, the great high place",
    refs: ["1ki 3:4-15", "2ch 1:7-12"],
    keyVerse: "1ki 3:5",
    seen: "After a thousand burnt offerings, the LORD appeared \"in a dream by night\": \"Ask what I shall give thee.\" Solomon asked for \"an understanding heart to judge thy people\".",
    meaning: "God answered in the dream itself: wisdom, and riches and honour he had not asked for; long life if he walked in God's ways. \"And Solomon awoke; and, behold, it was a dream.\"",
    interpreter: "None needed",
    outcome: { t: "He went to Jerusalem, offered sacrifices before the ark, and the next story is the judgment between the two mothers. God appeared to him a second time \"as he had appeared unto him at Gibeon\".", refs: ["1ki 3:15-28", "1ki 9:2"] },
    notes: [{ who: "Some scholars", t: "See a link with \"incubation\", sleeping at a shrine after sacrifice to receive a dream, known elsewhere in the ancient world. The text does not say Solomon slept there for that reason." }],
  },
  {
    id: "statue",
    kind: "dream",
    title: "Nebuchadnezzar's great image",
    short: "Statue",
    who: "Nebuchadnezzar, king of Babylon",
    characters: ["nebuchadnezzar", "daniel"],
    era: "exile",
    place: "Babylon",
    when: "His second year (Dan 2:1)",
    refs: ["dan 2:1-49"],
    keyVerse: "dan 2:44",
    seen: "A great image: head of fine gold, breast and arms of silver, belly and thighs of brass, legs of iron, feet part iron and part clay. A stone \"cut out without hands\" struck the feet, the whole image broke to chaff, and the stone became a great mountain that filled the earth.",
    meaning: "The king demanded the dream itself as well as its meaning, and the wise men could not; he ordered them killed. Daniel and his friends prayed, and the secret was shown to Daniel \"in a night vision\". Four kingdoms, beginning with Nebuchadnezzar (\"Thou art this head of gold\"), and then a kingdom the God of heaven sets up that \"shall never be destroyed\".",
    interpreter: "Daniel",
    outcome: { t: "The king fell on his face before Daniel and made him ruler over the province of Babylon.", refs: ["dan 2:5-13", "dan 2:17-19", "dan 2:38", "dan 2:46-49"] },
    notes: [
      { who: "Jewish tradition and many Christian readers", t: "Babylon, Medo-Persia, Greece and Rome (Jerome; Rashi reads the fourth as Rome, too). The stone is God's kingdom: the Messiah's in Jewish tradition, Christ's in Christian reading." },
      { who: "Many modern scholars", t: "Babylon, Media, Persia and Greece, with the iron and clay as the divided Greek kingdoms of the Ptolemies and Seleucids (2:43, the intermarriage of 11:6)." },
    ],
  },
  {
    id: "tree",
    kind: "dream",
    title: "Nebuchadnezzar's great tree",
    short: "Tree",
    who: "Nebuchadnezzar",
    characters: ["nebuchadnezzar", "daniel"],
    era: "exile",
    place: "Babylon, the king's palace",
    refs: ["dan 4:1-37"],
    keyVerse: "dan 4:17",
    seen: "A tree at the centre of the earth reaching to heaven, sheltering birds and beasts. A \"watcher and an holy one\" came down and ordered it cut down, leaving the stump bound with iron and brass, with a beast's heart for \"seven times\".",
    meaning: "Daniel (Belteshazzar), astonished for an hour, told the king: the tree is you. You will be driven from men and eat grass like oxen \"till thou know that the most High ruleth in the kingdom of men\". He urged him to break off his sins by righteousness.",
    interpreter: "Daniel",
    outcome: { t: "Twelve months later, boasting on the roof of his palace (\"is not this great Babylon, that I have built\"), it came upon him. At the end of the days he lifted his eyes to heaven, his reason returned, and he praised the King of heaven. The chapter is told in his own voice, as a royal letter.", refs: ["dan 4:19-27", "dan 4:28-37"] },
    notes: [{ who: "Many scholars", t: "No Babylonian record mentions a madness of Nebuchadnezzar. A Dead Sea Scrolls text, the Prayer of Nabonidus (4Q242), tells of the last Babylonian king, Nabonidus, struck with illness for seven years at Teima; many think the story in Daniel and this one share a source. Others read Daniel 4 as written." }],
  },
  {
    id: "daniel7",
    kind: "dream",
    title: "Daniel's four beasts",
    short: "Four beasts",
    who: "Daniel",
    characters: ["daniel"],
    era: "exile",
    place: "Babylon",
    when: "The first year of Belshazzar (Dan 7:1)",
    refs: ["dan 7:1-28"],
    keyVerse: "dan 7:13",
    seen: "A dream-vision \"upon his bed\": four great beasts from the sea (a lion with eagle's wings, a bear, a four-headed leopard, and a fourth beast with iron teeth and ten horns, from which a little horn rose speaking great things). Thrones were set, the Ancient of days sat, the books were opened, and \"one like the Son of man came with the clouds of heaven\" and was given an everlasting kingdom.",
    meaning: "Daniel asked \"one of them that stood by\", an angel, who explained: four kings (kingdoms) arise, but \"the saints of the most High shall take the kingdom\". It parallels the statue of chapter 2.",
    interpreter: "An angel standing by",
    outcome: { t: "Daniel was troubled and kept the matter in his heart. Jesus took up the Son of man coming with the clouds at his trial.", refs: ["dan 7:15-18", "dan 7:27-28", "mat 26:64", "mrk 14:62"] },
    notes: [
      { who: "Jewish tradition", t: "The one like a son of man is the Messiah in the Talmud (Sanhedrin 98a); Rashi reads him as the King Messiah. Some medieval Jewish commentators read the figure as the people Israel, matching \"the saints of the most High\"." },
      { who: "Christian readers", t: "Jesus' favourite name for himself, \"the Son of man\", is read against this scene." },
      { who: "Many modern scholars", t: "Read the little horn as Antiochus IV Epiphanes (175-164 BC) and the figure as Israel's angelic champion (often Michael) or the faithful people." },
    ],
  },
  {
    id: "joseph-matthew",
    kind: "dream",
    title: "Joseph of Nazareth's four dreams",
    short: "Joseph x4",
    who: "Joseph, betrothed to Mary",
    characters: ["joseph-nazareth", "mary"],
    era: "gospels",
    place: "Nazareth, Bethlehem, Egypt",
    refs: ["mat 1:20-24", "mat 2:13-15", "mat 2:19-21", "mat 2:22-23"],
    keyVerse: "mat 1:20",
    seen: "Four times an angel of the Lord (or simply God, the fourth time) speaks in a dream: take Mary as your wife and name the child Jesus; flee into Egypt; go back, Herod is dead; and a warning that turned him aside into Galilee.",
    meaning: "No interpretation: plain instructions. Like his namesake in Genesis, this Joseph is a man of dreams who ends up in Egypt.",
    interpreter: "None needed",
    outcome: { t: "Each time he rose and did it at once. The family settled in Nazareth.", refs: ["mat 1:24", "mat 2:14", "mat 2:21", "mat 2:23"] },
  },
  {
    id: "magi",
    kind: "dream",
    title: "The magi warned",
    short: "Magi",
    who: "The wise men from the east",
    era: "gospels",
    place: "Bethlehem",
    refs: ["mat 2:1-12"],
    keyVerse: "mat 2:12",
    seen: "A warning from God in a dream not to go back to Herod.",
    meaning: "Plain. The magi (Greek magoi) were likely priestly experts from Persia or Babylon, the same kind of learned men as the \"wise men\" of Daniel's Babylon.",
    interpreter: "None needed",
    outcome: { t: "They went home another way, and Herod, mocked, killed the boys of Bethlehem.", refs: ["mat 2:16"] },
  },
  {
    id: "pilates-wife",
    kind: "dream",
    title: "Pilate's wife",
    short: "Pilate's wife",
    who: "The wife of Pontius Pilate (unnamed)",
    characters: ["pilate"],
    era: "gospels",
    place: "Jerusalem, during the trial",
    refs: ["mat 27:19"],
    keyVerse: "mat 27:19",
    seen: "Matthew gives no details, only that she \"suffered many things this day in a dream because of him\".",
    meaning: "She sent word to Pilate on the judgment seat: \"Have thou nothing to do with that just man\".",
    interpreter: "She herself",
    outcome: { t: "Pilate washed his hands before the crowd but handed Jesus over.", refs: ["mat 27:24-26"] },
    notes: [{ who: "Later tradition", t: "Names her Procla or Claudia Procula; Eastern Orthodox churches honour her as a saint. Ancient Christian writers differed on whether the dream came from God or was an attempt to stop the cross." }],
  },
];

export const VISIONS: Seeing[] = [
  {
    id: "abram",
    kind: "vision",
    title: "Abram: \"Fear not\"",
    short: "Abram",
    who: "Abram",
    characters: ["abraham"],
    era: "patriarchs",
    place: "Canaan (the place is not named)",
    refs: ["gen 15:1-21"],
    keyVerse: "gen 15:1",
    seen: "\"The word of the LORD came unto Abram in a vision\": I am thy shield. He was brought outside to count the stars; later a deep sleep and \"an horror of great darkness\" fell on him, and a smoking furnace and a burning lamp passed between the pieces of the animals.",
    meaning: "The first time the Bible uses the word vision (machazeh). God promised descendants like the stars, the land, and foretold four hundred years of affliction in a land not theirs.",
    outcome: { t: "\"In the same day the LORD made a covenant with Abram.\" Abram believed, \"and he counted it to him for righteousness\".", refs: ["gen 15:6", "gen 15:13", "gen 15:18"] },
  },
  {
    id: "bush",
    kind: "call",
    title: "Moses at the burning bush",
    short: "Bush",
    who: "Moses, keeping Jethro's flock",
    characters: ["moses"],
    era: "exodus",
    place: "Horeb, the mountain of God",
    refs: ["exo 3:1-4:17"],
    keyVerse: "exo 3:14",
    seen: "A bush burning with fire and not consumed; the angel of the LORD in the flame; a voice: \"put off thy shoes ... the place whereon thou standest is holy ground\". God gave his name: \"I AM THAT I AM\".",
    meaning: "A call: go to Pharaoh and bring my people out. Moses objected five times (who am I, what is your name, they won't believe me, I am not eloquent, send someone else) and was given signs (the rod, the leprous hand, water to blood) and Aaron.",
    outcome: { t: "Moses went back to Egypt, and the Exodus began.", refs: ["exo 3:11", "exo 4:1-17", "exo 4:20"] },
  },
  {
    id: "elders",
    kind: "vision",
    title: "The elders see the God of Israel",
    short: "Seventy elders",
    who: "Moses, Aaron, Nadab, Abihu and seventy elders",
    characters: ["moses", "aaron"],
    era: "exodus",
    place: "Mount Sinai",
    refs: ["exo 24:9-11"],
    keyVerse: "exo 24:10",
    seen: "\"They saw the God of Israel: and there was under his feet as it were a paved work of a sapphire stone, and as it were the body of heaven in his clearness.\"",
    meaning: "A covenant meal in God's presence: \"they saw God, and did eat and drink\", and God \"laid not his hand\" on them.",
    outcome: { t: "It sealed the Sinai covenant just made with blood (24:8). It stands in tension with \"there shall no man see me, and live\" (33:20), and readers have handled that in different ways: they saw only what was \"under his feet\", or a likeness, not God's face.", refs: ["exo 24:8", "exo 33:20"] },
  },
  {
    id: "samuel",
    kind: "call",
    title: "The boy Samuel's call",
    short: "Samuel",
    who: "Samuel, serving under Eli",
    characters: ["samuel", "eli"],
    era: "judges",
    place: "The tabernacle at Shiloh",
    refs: ["1sa 3:1-21"],
    keyVerse: "1sa 3:10",
    seen: "In days when \"there was no open vision\", the LORD called \"Samuel\" in the night. Three times he ran to Eli; the fourth time, as Eli told him, he answered \"Speak; for thy servant heareth\". The LORD \"came, and stood\".",
    meaning: "A hard first message: judgment on Eli's house. Samuel \"feared to shew Eli the vision\", but told him everything.",
    outcome: { t: "\"All Israel from Dan even to Beersheba knew that Samuel was established to be a prophet of the LORD.\"", refs: ["1sa 3:1", "1sa 3:11-18", "1sa 3:20"] },
  },
  {
    id: "micaiah",
    kind: "vision",
    title: "Micaiah sees the heavenly council",
    short: "Micaiah",
    who: "Micaiah son of Imlah",
    characters: ["ahab"],
    era: "divided",
    place: "The gate of Samaria",
    refs: ["1ki 22:1-38"],
    keyVerse: "1ki 22:19",
    seen: "The LORD on his throne with all the host of heaven around him, asking who would entice Ahab to go to his death at Ramoth-gilead; a spirit offered to be \"a lying spirit in the mouth of all his prophets\". Before that, all Israel \"scattered upon the hills, as sheep that have not a shepherd\".",
    meaning: "Ahab's four hundred prophets all said \"Go up\". Micaiah alone said the battle would be lost and Ahab killed. He was struck and imprisoned.",
    outcome: { t: "Ahab went in disguise, and \"a certain man drew a bow at a venture\" and killed him.", refs: ["1ki 22:6", "1ki 22:17", "1ki 22:24-27", "1ki 22:34-37"] },
  },
  {
    id: "isaiah6",
    kind: "call",
    title: "Isaiah sees the Lord",
    short: "Isaiah 6",
    who: "Isaiah",
    characters: ["isaiah"],
    era: "divided",
    place: "The temple in Jerusalem",
    when: "\"In the year that king Uzziah died\" (c. 740 BC)",
    refs: ["isa 6:1-13"],
    keyVerse: "isa 6:8",
    seen: "The Lord on a throne, high and lifted up, his train filling the temple; seraphim with six wings calling \"Holy, holy, holy, is the LORD of hosts\". Isaiah cried \"Woe is me! for I am undone\", and a seraph touched his lips with a live coal from the altar.",
    meaning: "\"Whom shall I send?\" \"Here am I; send me.\" His message would harden the people, \"until the cities be wasted\", leaving a holy seed like a stump.",
    outcome: { t: "The hardening words are quoted in all four Gospels and Acts; John says Isaiah \"saw his glory, and spake of him\".", refs: ["isa 6:9-13", "mat 13:14-15", "jhn 12:39-41", "act 28:25-27"] },
    notes: [{ who: "Jewish and Christian worship", t: "The seraphim's \"Holy, holy, holy\" is the Kedushah of the synagogue service and the Sanctus of the Christian liturgy." }],
  },
  {
    id: "jeremiah1",
    kind: "call",
    title: "Jeremiah: the almond rod and the boiling pot",
    short: "Almond rod",
    who: "Jeremiah, a priest's son of Anathoth",
    characters: ["jeremiah"],
    era: "divided",
    place: "Anathoth, near Jerusalem",
    when: "The thirteenth year of Josiah (c. 627 BC)",
    refs: ["jer 1:1-19"],
    keyVerse: "jer 1:5",
    seen: "The call: \"Before I formed thee in the belly I knew thee\". Jeremiah protested \"I am a child\", and the LORD touched his mouth. Then two sights: a rod of an almond tree, and a seething pot facing away from the north.",
    meaning: "A wordplay: almond is shaqed and \"I will hasten\" (or \"watch over\") is shoqed: God watches over his word to do it. The pot: disaster boiling over from the north, which proved to be Babylon.",
    outcome: { t: "Forty years of preaching to Judah's last kings; Paul echoes the call (\"separated me from my mother's womb\").", refs: ["jer 1:6-9", "jer 1:11-15", "gal 1:15"] },
  },
  {
    id: "amos",
    kind: "vision",
    title: "Amos's five visions",
    short: "Amos x5",
    who: "Amos, a herdsman of Tekoa",
    characters: ["amos"],
    era: "divided",
    place: "Bethel, the northern kingdom's royal shrine",
    refs: ["amo 7:1-9:10"],
    keyVerse: "amo 8:2",
    seen: "Locusts eating the late crop; fire devouring the great deep; the Lord with a plumbline by a wall; a basket of summer fruit; the Lord standing by the altar commanding the pillars be struck.",
    meaning: "After the first two Amos pleaded \"by whom shall Jacob arise? for he is small\", and \"The LORD repented for this\". After the plumbline there was no more pleading. The fruit is a pun: summer fruit is qayits and \"the end\" is qets: \"The end is come upon my people of Israel\".",
    outcome: { t: "Amaziah the priest of Bethel told him to go home to Judah. Amos: \"I was no prophet, neither was I a prophet's son ... the LORD took me as I followed the flock\".", refs: ["amo 7:2-3", "amo 7:5-6", "amo 7:7-8", "amo 7:10-17", "amo 9:1"] },
  },
  {
    id: "ezekiel1",
    kind: "call",
    title: "Ezekiel's chariot vision: the wheels",
    short: "Wheels",
    who: "Ezekiel, a priest among the exiles",
    characters: ["ezekiel"],
    era: "exile",
    place: "By the river Chebar, in Babylonia",
    when: "The fifth year of Jehoiachin's captivity (593 BC)",
    refs: ["ezk 1:1-3:15"],
    keyVerse: "ezk 1:28",
    seen: "A whirlwind from the north; four living creatures, each with four faces (man, lion, ox, eagle) and four wings; beside them wheels \"in the middle of a wheel\", their rims full of eyes; above, a firmament like crystal, a sapphire throne, and on it the likeness of a man in fire with a rainbow's brightness around him.",
    meaning: "Ezekiel names it himself: \"the appearance of the likeness of the glory of the LORD\". God's glory is not locked in Jerusalem; it comes to the exiles. Then the call: eat the scroll, be a watchman.",
    outcome: { t: "He sat astonished among the exiles seven days, then began. The creatures' four faces return in Revelation 4, and the church later took them as the four Gospel writers.", refs: ["ezk 1:10", "ezk 1:16-18", "ezk 2:8-3:3", "ezk 3:15-17", "rev 4:6-8"] },
    notes: [{ who: "Jewish tradition", t: "The chapter is the Merkavah (\"chariot\"), the root of later Jewish mysticism. The Mishnah (Hagigah 2:1) forbids expounding it even to one student unless he is wise and understands on his own. It is read in synagogue as the haftarah on Shavuot." }],
  },
  {
    id: "ezekiel8",
    kind: "vision",
    title: "Ezekiel 8-11: the glory leaves the temple",
    short: "Glory leaves",
    who: "Ezekiel",
    characters: ["ezekiel"],
    era: "exile",
    place: "Carried in vision from Babylonia to Jerusalem",
    when: "The sixth year (592 BC)",
    refs: ["ezk 8:1-11:25"],
    keyVerse: "ezk 10:18",
    seen: "Lifted by a lock of his hair \"in the visions of God\" to Jerusalem, he saw the image of jealousy, seventy elders burning incense to creeping things, women weeping for Tammuz, and twenty-five men bowing to the sun. Then the glory of God moved from the cherub to the threshold, to the east gate, and away to the mountain east of the city.",
    meaning: "The temple had been abandoned by its people's worship before God abandoned it. Yet the scattered exiles would receive \"one heart\" and \"a new spirit\".",
    outcome: { t: "Jerusalem fell six years later (586). In chapter 43 Ezekiel sees the glory come back by the same east gate.", refs: ["ezk 8:3", "ezk 8:14-16", "ezk 9:3", "ezk 11:19", "ezk 11:23", "ezk 43:1-5"] },
  },
  {
    id: "dry-bones",
    kind: "vision",
    title: "The valley of dry bones",
    short: "Dry bones",
    who: "Ezekiel",
    characters: ["ezekiel"],
    era: "exile",
    place: "A valley, \"in the spirit of the LORD\"",
    refs: ["ezk 37:1-28"],
    keyVerse: "ezk 37:3",
    seen: "A valley full of very dry bones. \"Son of man, can these bones live?\" \"O Lord GOD, thou knowest.\" He prophesied: the bones came together, sinews and flesh came on them, and when he prophesied to the wind (ruach, also breath and spirit), breath came into them and they stood up, \"an exceeding great army\".",
    meaning: "God explains: \"these bones are the whole house of Israel\", who say \"our hope is lost\". He will open their graves and bring them home. Then the sign of two sticks, Judah and Joseph, joined into one under one king, David.",
    outcome: { t: "Read in the exile as a promise of return and a reunited people.", refs: ["ezk 37:11-14", "ezk 37:15-24"] },
    notes: [
      { who: "Jewish tradition", t: "The Talmud (Sanhedrin 92b) debates whether the dead really rose or it was \"truly a parable\"; the chapter is read on the Sabbath of Passover week, and it is a classic text for the resurrection of the dead." },
      { who: "Christian readers", t: "Read it of the Spirit giving life and of the resurrection, and some of Israel's modern return." },
    ],
  },
  {
    id: "ezekiel40",
    kind: "vision",
    title: "Ezekiel's temple",
    short: "New temple",
    who: "Ezekiel",
    characters: ["ezekiel"],
    era: "exile",
    place: "\"A very high mountain\" in the land of Israel, in vision",
    when: "The twenty-fifth year of captivity (573 BC)",
    refs: ["ezk 40:1-48:35"],
    keyVerse: "ezk 47:9",
    seen: "A man like brass with a measuring reed measured a new temple, its gates, courts and altar; the glory returned; a river flowed from under the threshold eastward, deepening until it made the Dead Sea fresh, with fruit trees for food and leaves for medicine; the land was shared among the tribes; and the city's name is \"The LORD is there\".",
    meaning: "Ezekiel is told to show it to Israel \"that they may be ashamed of their iniquities\", and to measure the pattern.",
    outcome: { t: "The second temple was not built to this plan. Revelation's river of life with leaves \"for the healing of the nations\" echoes it.", refs: ["ezk 40:1-4", "ezk 43:10-11", "ezk 47:1-12", "ezk 48:35", "rev 22:1-2"] },
    notes: [
      { who: "Jewish tradition", t: "Mostly reads it as the third temple of the messianic age. Its laws differ from the Torah's in places, and the Talmud (Menachot 45a) says Elijah will explain them." },
      { who: "Christian readers", t: "Some (often dispensational) expect a literal future temple; many read it as a picture of God's presence with his people fulfilled in Christ, the church and the new creation." },
    ],
  },
  {
    id: "daniel8-12",
    kind: "vision",
    title: "Daniel's later visions (8-12)",
    short: "Daniel 8-12",
    who: "Daniel",
    characters: ["daniel"],
    era: "exile",
    place: "Shushan by the river Ulai (in vision); the bank of the Hiddekel (Tigris)",
    when: "Belshazzar's third year to Cyrus's third year",
    refs: ["dan 8:1-27", "dan 9:20-27", "dan 10:1-12:13"],
    keyVerse: "dan 12:2",
    seen: "A ram with two horns trampled by a he-goat with one great horn (ch 8); Gabriel at the evening sacrifice with the seventy weeks (ch 9); a man clothed in linen, kings of the north and the south, Michael the great prince, and the dead waking (chs 10-12).",
    meaning: "Gabriel names them: the ram is \"the kings of Media and Persia\", the goat \"the king of Grecia\". Daniel is told to \"shut up the words, and seal the book, even to the time of the end\".",
    interpreter: "Gabriel and the man in linen",
    outcome: { t: "The clearest Old Testament line on resurrection: \"many of them that sleep in the dust of the earth shall awake\". Daniel himself \"understood not\".", refs: ["dan 8:20-21", "dan 12:1-4", "dan 12:8-9"] },
    notes: [
      { who: "Most critical scholars", t: "Read chapter 11 as a detailed history of the Ptolemies and Seleucids up to Antiochus IV, and date the book's final form to about 167-164 BC." },
      { who: "Traditional Jewish and Christian readers", t: "Hold to Daniel in the sixth century BC, foretelling these events." },
      { who: "The Hebrew Bible", t: "Places Daniel among the Writings, not the Prophets; Christian Bibles place him among the prophets, and Jesus calls him \"Daniel the prophet\".", refs: ["mat 24:15"] },
    ],
  },
  {
    id: "zechariah-night",
    kind: "vision",
    title: "Zechariah's eight night visions",
    short: "Night visions",
    who: "Zechariah son of Berechiah",
    era: "return",
    place: "Jerusalem, among the returned exiles",
    when: "The second year of Darius (519 BC)",
    refs: ["zec 1:7-6:15"],
    keyVerse: "zec 4:6",
    seen: "1. A rider among myrtle trees (1:8-17). 2. Four horns and four carpenters (1:18-21). 3. A man with a measuring line (2:1-13). 4. Joshua the high priest in filthy garments, Satan accusing, clean robes given (3:1-10). 5. A gold lampstand between two olive trees (4:1-14). 6. A flying scroll (5:1-4). 7. A woman in an ephah basket carried to Shinar (5:5-11). 8. Four chariots (6:1-8). Then a crown for Joshua (6:9-15).",
    meaning: "An interpreting angel (\"the angel that talked with me\") explains each one. Together they say: God is jealous for Jerusalem, the temple will be finished, sin will be carried away, and \"Not by might, nor by power, but by my spirit\".",
    interpreter: "\"The angel that talked with me\"",
    outcome: { t: "The temple was finished in Darius's sixth year (515 BC). \"My servant the BRANCH\" became a messianic title.", refs: ["zec 1:9", "zec 3:8", "zec 6:12", "ezr 6:15"] },
  },
  {
    id: "zacharias",
    kind: "vision",
    title: "Zacharias in the temple",
    short: "Zacharias",
    who: "Zacharias the priest",
    characters: ["zacharias", "elisabeth", "john-baptist"],
    era: "gospels",
    place: "The holy place, at the altar of incense",
    refs: ["luk 1:5-25"],
    keyVerse: "luk 1:13",
    seen: "The angel Gabriel standing at the right side of the altar of incense: Elisabeth would bear a son, John, who would go \"in the spirit and power of Elias\".",
    meaning: "Zacharias doubted, and was made unable to speak until it happened. The people \"perceived that he had seen a vision in the temple\".",
    outcome: { t: "John was born and named, and Zacharias's mouth was opened in a song (the Benedictus).", refs: ["luk 1:17-22", "luk 1:57-79"] },
  },
  {
    id: "transfiguration",
    kind: "vision",
    title: "The transfiguration",
    short: "Transfigured",
    who: "Peter, James and John",
    characters: ["peter", "james-zebedee", "john-apostle", "jesus", "moses", "elijah"],
    era: "gospels",
    place: "\"An high mountain\" (tradition: Tabor; many suggest Hermon)",
    refs: ["mat 17:1-9", "mrk 9:2-10", "luk 9:28-36", "2pe 1:16-18"],
    keyVerse: "mat 17:5",
    seen: "Jesus' face shone like the sun and his clothes became white as light; Moses and Elijah talked with him (Luke: about his \"decease ... at Jerusalem\"); a bright cloud overshadowed them and a voice said \"This is my beloved Son ... hear ye him\".",
    meaning: "Matthew calls it a vision (horama): \"Tell the vision to no man, until the Son of man be risen\". Moses and Elijah are often read as the Law and the Prophets.",
    outcome: { t: "Peter later wrote that they were \"eyewitnesses of his majesty\".", refs: ["luk 9:31", "mat 17:9", "2pe 1:16-18"] },
  },
  {
    id: "ananias",
    kind: "vision",
    title: "Saul on the road, Ananias in Damascus",
    short: "Ananias",
    who: "Ananias, a disciple at Damascus (and Saul)",
    characters: ["paul"],
    era: "church",
    place: "Damascus, \"the street which is called Straight\"",
    refs: ["act 9:1-19", "act 26:19"],
    keyVerse: "act 9:10",
    seen: "Saul, struck down by a light on the road, was blind for three days, and in a vision saw a man named Ananias come and lay hands on him. At the same time the Lord spoke to Ananias in a vision: go to the house of Judas and ask for Saul of Tarsus.",
    meaning: "Ananias objected (\"how much evil he hath done to thy saints\"); the Lord answered: \"he is a chosen vessel unto me\". Two visions fit together like a key and a lock.",
    outcome: { t: "Scales fell from Saul's eyes and he was baptized. He later told King Agrippa, \"I was not disobedient unto the heavenly vision\".", refs: ["act 9:12-15", "act 9:18", "act 26:19"] },
  },
  {
    id: "cornelius",
    kind: "vision",
    title: "Cornelius, and Peter's sheet",
    short: "Peter's sheet",
    who: "Cornelius the centurion, and Peter",
    characters: ["peter"],
    era: "church",
    place: "Caesarea, and a rooftop in Joppa",
    refs: ["act 10:1-48", "act 11:1-18"],
    keyVerse: "act 10:15",
    seen: "Cornelius, at the ninth hour, saw an angel: send to Joppa for Peter. Next day at noon, Peter fell into a trance on the housetop and saw a great sheet let down with all kinds of animals: \"Rise, Peter; kill, and eat.\" \"Not so, Lord.\" \"What God hath cleansed, that call not thou common.\" Three times.",
    meaning: "Peter worked it out at Cornelius's door: \"God hath shewed me that I should not call any man common or unclean\", and \"God is no respecter of persons\".",
    interpreter: "Peter, with the Spirit's prompting",
    outcome: { t: "The Holy Spirit fell on the Gentiles as Peter spoke, and they were baptized. Peter retold the whole thing in Jerusalem.", refs: ["act 10:3-6", "act 10:28", "act 10:34-35", "act 10:44-48", "act 11:18"] },
  },
  {
    id: "macedonia",
    kind: "vision",
    title: "The man of Macedonia",
    short: "Macedonia",
    who: "Paul",
    characters: ["paul", "luke"],
    era: "church",
    place: "Troas, on the coast of Asia Minor",
    refs: ["act 16:6-10"],
    keyVerse: "act 16:9",
    seen: "A vision in the night: a man of Macedonia standing and pleading, \"Come over into Macedonia, and help us.\"",
    meaning: "Paul's company read it together: \"assuredly gathering that the Lord had called us\". It came after the Spirit had stopped them going elsewhere.",
    outcome: { t: "The gospel crossed into Europe: Philippi and Lydia. Here Acts begins to say \"we\".", refs: ["act 16:6-7", "act 16:10-15"] },
  },
  {
    id: "third-heaven",
    kind: "vision",
    title: "Paul caught up to the third heaven",
    short: "Third heaven",
    who: "Paul (speaking of \"a man in Christ\")",
    characters: ["paul"],
    era: "church",
    place: "Unknown: \"whether in the body, or out of the body, I cannot tell\"",
    when: "\"Above fourteen years ago\" (from about AD 55)",
    refs: ["2co 12:1-10"],
    keyVerse: "2co 12:4",
    seen: "Caught up to the third heaven, into paradise, he \"heard unspeakable words, which it is not lawful for a man to utter\".",
    meaning: "Most readers take the \"man in Christ\" to be Paul himself, speaking modestly in the third person. He boasts instead of his weakness.",
    outcome: { t: "A \"thorn in the flesh\" was given lest he be exalted, and the answer to his prayer was \"My grace is sufficient for thee\".", refs: ["2co 12:7-9"] },
  },
  {
    id: "revelation",
    kind: "vision",
    title: "The Revelation to John",
    short: "Revelation",
    who: "John, on Patmos (tradition: the apostle; many scholars: another John)",
    characters: ["john-apostle"],
    era: "church",
    place: "The island of Patmos",
    when: "Most scholars: about AD 95 (under Domitian); some: the late 60s",
    refs: ["rev 1:9-19"],
    keyVerse: "rev 1:10",
    seen: "\"I was in the Spirit on the Lord's day\": a series of visions told in seven-fold patterns. See the sections below.",
    meaning: "The book calls itself an apokalypsis, an unveiling, and a prophecy. It draws more on the Old Testament than any other New Testament book, especially Daniel, Ezekiel, Isaiah and Zechariah, though it never quotes them formally.",
    outcome: { t: "It ends with a blessing on whoever keeps its words, and a warning against adding or taking away.", refs: ["rev 1:1-3", "rev 22:7", "rev 22:18-19"] },
    notes: [
      { who: "Preterist readers", t: "Most of it fulfilled in the first centuries: Rome, and the fall of Jerusalem." },
      { who: "Historicist readers", t: "A map of church history from John to the end (common among Reformation writers)." },
      { who: "Futurist readers", t: "Chapters 4-22 mostly still to come (many evangelicals, especially dispensationalists)." },
      { who: "Idealist readers", t: "Timeless pictures of the struggle between God and evil." },
      { who: "Many today", t: "Combine these approaches." },
    ],
  },
];

/** Revelation by sections: an overview, not every detail. */
export const REVELATION: { part: string; ref: Ref; t: string }[] = [
  { part: "The Son of man among the lampstands", ref: "rev 1:9-20", t: "One like the Son of man (Daniel 7) with hair white as wool and a voice like many waters, holding seven stars." },
  { part: "Letters to seven churches", ref: "rev 2:1-3:22", t: "Ephesus, Smyrna, Pergamos, Thyatira, Sardis, Philadelphia, Laodicea: praise, warning and a promise \"to him that overcometh\"." },
  { part: "The throne and the Lamb", ref: "rev 4:1-5:14", t: "A door open in heaven; the throne, the four living creatures (Ezekiel 1, Isaiah 6), the elders; a sealed scroll that only the Lamb \"as it had been slain\" can open." },
  { part: "Seven seals", ref: "rev 6:1-8:5", t: "The four horsemen, the martyrs under the altar, cosmic shaking; an interlude sealing 144,000 and showing a great multitude from every nation; then silence in heaven." },
  { part: "Seven trumpets", ref: "rev 8:6-11:19", t: "Plagues echoing Egypt's; the little scroll John eats (Ezekiel 3); the two witnesses; the seventh trumpet: \"The kingdoms of this world are become the kingdoms of our Lord\"." },
  { part: "The woman, the dragon and the beasts", ref: "rev 12:1-14:20", t: "A woman clothed with the sun, the dragon cast down, a beast from the sea (Daniel 7's four beasts in one), a beast from the earth, the number 666; the Lamb on Mount Sion." },
  { part: "Seven bowls", ref: "rev 15:1-16:21", t: "The song of Moses and the Lamb; the last plagues poured out; Armageddon named." },
  { part: "Babylon falls", ref: "rev 17:1-19:10", t: "The great city on seven hills, drunk with the blood of the saints; laments of kings and merchants; the marriage supper of the Lamb." },
  { part: "The rider, the thousand years, the judgment", ref: "rev 19:11-20:15", t: "Faithful and True on a white horse; Satan bound; the thousand years (read literally or symbolically, Christians differ); the dead judged before a great white throne." },
  { part: "New heaven and new earth", ref: "rev 21:1-22:21", t: "The holy city coming down, God dwelling with people, no more tears; the river and tree of life (Ezekiel 47). \"Even so, come, Lord Jesus.\"" },
];

/* ---------------- the prophets ---------------- */

export type Group = "early" | "writing" | "nt";

export type Prophet = {
  name: string;
  /** Not in the brief's list: my addition (shown as a small tag). */
  addition?: boolean;
  group: Group;
  /** Characters page id, if the person has a profile. */
  character?: string;
  dates: string;
  kings: string;
  /** Kingdoms page ids (the powers of their day). */
  kingdoms: string[];
  audience: string;
  message: string;
  refs: Ref[];
};

export const GROUPS: { id: Group; name: string }[] = [
  { id: "early", name: "Before the writing prophets" },
  { id: "writing", name: "The sixteen writing prophets" },
  { id: "nt", name: "In the New Testament" },
];

export const PROPHETS: Prophet[] = [
  { name: "Moses", group: "early", character: "moses", dates: "The Exodus: c. 1446 BC by the Bible's own count (1 Kgs 6:1); c. 1270-1250 BC for many scholars", kings: "Pharaoh (unnamed)", kingdoms: ["egypt-new"], audience: "Pharaoh and Israel", message: "Let my people go; the covenant and its law. The model prophet: God spoke with him \"mouth to mouth\".", refs: ["exo 3:10", "num 12:6-8", "deu 34:10"] },
  { name: "Miriam", group: "early", character: "miriam", dates: "With Moses", kings: "Pharaoh", kingdoms: ["egypt-new"], audience: "The women of Israel", message: "\"The prophetess\": led the song at the sea. Micah names her with Moses and Aaron as sent by God.", refs: ["exo 15:20-21", "num 12:1-2", "mic 6:4"] },
  { name: "Deborah", group: "early", character: "deborah", dates: "The judges: often placed in the 12th century BC", kings: "Jabin king of Canaan; his captain Sisera", kingdoms: ["canaan"], audience: "Israel's tribes; Barak", message: "A prophetess who judged Israel under a palm tree; summoned Barak to battle and sang the victory.", refs: ["jdg 4:4-9", "jdg 5:1-31"] },
  { name: "Samuel", group: "early", character: "samuel", dates: "c. 11th century BC", kings: "Anointed Saul and David", kingdoms: ["philistia", "united"], audience: "All Israel, and Saul", message: "Called as a boy; warned what a king would cost; \"to obey is better than sacrifice\".", refs: ["1sa 3:20", "1sa 8:10-18", "1sa 15:22-23", "1sa 16:13"] },
  { name: "Nathan", group: "early", character: "nathan", dates: "c. 10th century BC", kings: "David, Solomon", kingdoms: ["united"], audience: "King David", message: "The promise of an everlasting house for David; the parable of the ewe lamb: \"Thou art the man\"; secured Solomon's throne.", refs: ["2sa 7:4-17", "2sa 12:1-14", "1ki 1:11-14"] },
  { name: "Gad", group: "early", dates: "c. 10th century BC", kings: "David", kingdoms: ["united"], audience: "David", message: "\"David's seer\": told him where to hide, and after the census offered him three punishments; told him to build an altar on Araunah's threshing floor.", refs: ["1sa 22:5", "2sa 24:11-19", "1ch 29:29"] },
  { name: "Elijah", group: "early", character: "elijah", dates: "c. 870-850 BC (under Ahab and Ahaziah)", kings: "Ahab, Jezebel, Ahaziah", kingdoms: ["israel", "phoenicia"], audience: "The northern kingdom", message: "The LORD alone is God, against Baal: drought, Mount Carmel, Naboth's vineyard. Malachi promised his return.", refs: ["1ki 17:1", "1ki 18:21", "1ki 18:39", "1ki 21:17-19", "mal 4:5"] },
  { name: "Micaiah", group: "early", dates: "c. 853 BC", kings: "Ahab; Jehoshaphat of Judah", kingdoms: ["israel", "aram"], audience: "Two kings and four hundred prophets", message: "Saw the heavenly council; foretold Ahab's death against the whole court.", refs: ["1ki 22:8", "1ki 22:19-23", "1ki 22:28"] },
  { name: "Elisha", group: "early", character: "elisha", dates: "c. 850-800 BC", kings: "Jehoram, Jehu, Jehoash; Ben-hadad and Hazael of Aram", kingdoms: ["israel", "aram"], audience: "Israel, the sons of the prophets, even Aramaeans", message: "A double portion of Elijah's spirit: miracles of care (oil, a child raised, Naaman healed) and war counsel.", refs: ["2ki 2:9-15", "2ki 5:1-14", "2ki 6:15-17", "2ki 13:14"] },
  { name: "Huldah", group: "early", dates: "622 BC (Josiah's eighteenth year)", kings: "Josiah", kingdoms: ["judah", "assyria"], audience: "King Josiah's officials", message: "Confirmed the book of the law found in the temple: judgment would come, but not in humble Josiah's day.", refs: ["2ki 22:3", "2ki 22:14-20"] },
  { name: "Isaiah", group: "writing", character: "isaiah", dates: "c. 740-700 BC; many scholars assign chs 40-66 to later prophets in the exile and after", kings: "Uzziah, Jotham, Ahaz, Hezekiah", kingdoms: ["judah", "assyria", "babylon", "persia"], audience: "Judah and Jerusalem", message: "The Holy One of Israel; trust, not alliances; a remnant; a coming king; \"Comfort ye my people\"; Cyrus named as God's anointed.", refs: ["isa 1:1", "isa 6:3", "isa 7:9", "isa 40:1", "isa 45:1"] },
  { name: "Jeremiah", group: "writing", character: "jeremiah", dates: "627 to after 586 BC", kings: "Josiah to Zedekiah; then Gedaliah", kingdoms: ["judah", "babylon", "egypt-late"], audience: "Judah, its kings and the exiles", message: "Repent; submit to Babylon; seventy years, then return; a new covenant written on the heart.", refs: ["jer 1:2-3", "jer 25:11", "jer 29:10", "jer 31:31-33"] },
  { name: "Ezekiel", group: "writing", character: "ezekiel", dates: "593 to 571 BC", kings: "Jehoiachin in exile; Zedekiah", kingdoms: ["babylon", "judah"], audience: "The exiles in Babylonia", message: "God's glory leaves and returns; personal responsibility; a new heart and spirit; dry bones live.", refs: ["ezk 1:2", "ezk 18:20", "ezk 36:26", "ezk 29:17"] },
  { name: "Daniel", group: "writing", character: "daniel", dates: "Set 605 to c. 536 BC; most critical scholars date the book's final form c. 167-164 BC", kings: "Nebuchadnezzar, Belshazzar, Darius the Mede, Cyrus", kingdoms: ["babylon", "medes", "persia", "seleucids"], audience: "Exiles, and later readers under persecution", message: "The most High rules the kingdoms of men; faithfulness in a foreign court; the kingdom that shall never be destroyed. (Among the Writings in the Hebrew Bible.)", refs: ["dan 1:1", "dan 4:17", "dan 10:1"] },
  { name: "Hosea", group: "writing", character: "hosea", dates: "c. 750-722 BC", kings: "Jeroboam II of Israel; Uzziah to Hezekiah of Judah", kingdoms: ["israel", "assyria"], audience: "The northern kingdom", message: "Israel as an unfaithful wife and God as the husband who takes her back: \"I desired mercy, and not sacrifice\".", refs: ["hos 1:1-2", "hos 3:1", "hos 6:6", "hos 11:8"] },
  { name: "Joel", group: "writing", dates: "Disputed: from the 9th century to c. 400 BC; many scholars favour after the exile", kings: "None named", kingdoms: ["judah"], audience: "Judah", message: "A locust plague as a call to return; the day of the LORD; the Spirit poured on all flesh.", refs: ["jol 1:4", "jol 2:12-13", "jol 2:28"] },
  { name: "Amos", group: "writing", character: "amos", dates: "c. 760-750 BC (\"two years before the earthquake\")", kings: "Uzziah of Judah; Jeroboam II of Israel", kingdoms: ["israel", "aram", "transjordan"], audience: "The northern kingdom, from a southerner", message: "Justice for the poor over religious show: \"let judgment run down as waters\".", refs: ["amo 1:1", "amo 5:21-24", "amo 7:14-15"] },
  { name: "Obadiah", group: "writing", dates: "Most scholars: soon after 586 BC", kings: "None named", kingdoms: ["transjordan", "babylon"], audience: "Edom (and Judah)", message: "Judgment on Edom for gloating over Jerusalem's fall; \"the kingdom shall be the LORD's\".", refs: ["oba 1:10-15", "oba 1:21"] },
  { name: "Jonah", group: "writing", character: "jonah", dates: "Set under Jeroboam II (c. 780-750 BC); many scholars date the book after the exile", kings: "Jeroboam II; the king of Nineveh", kingdoms: ["assyria", "israel"], audience: "Nineveh", message: "Five words in Hebrew (\"Yet forty days, and Nineveh shall be overthrown\"), and God's mercy even to Israel's enemies.", refs: ["2ki 14:25", "jon 3:4-10", "jon 4:11"] },
  { name: "Micah", group: "writing", dates: "c. 740-700 BC", kings: "Jotham, Ahaz, Hezekiah", kingdoms: ["judah", "assyria"], audience: "Samaria and Jerusalem", message: "\"Do justly, and to love mercy, and to walk humbly with thy God\"; a ruler from Bethlehem. Remembered a century later in Jeremiah's trial.", refs: ["mic 1:1", "mic 5:2", "mic 6:8", "jer 26:18"] },
  { name: "Nahum", group: "writing", dates: "Between the fall of Thebes (663 BC) and of Nineveh (612 BC)", kings: "None named", kingdoms: ["assyria"], audience: "Judah, about Nineveh", message: "Nineveh's fall: comfort for those Assyria crushed.", refs: ["nam 1:1", "nam 3:8", "nam 1:15"] },
  { name: "Habakkuk", group: "writing", dates: "c. 609-597 BC (the Chaldeans rising)", kings: "Probably Jehoiakim", kingdoms: ["babylon", "judah"], audience: "God himself, then Judah", message: "Why does God use the wicked? \"The just shall live by his faith\"; joy though the fig tree fails.", refs: ["hab 1:2-6", "hab 2:4", "hab 3:17-18"] },
  { name: "Zephaniah", group: "writing", dates: "c. 640-609 BC", kings: "Josiah", kingdoms: ["judah", "assyria"], audience: "Judah and the nations", message: "The great day of the LORD; a humble remnant; God \"will rejoice over thee with singing\".", refs: ["zep 1:1", "zep 1:14", "zep 3:17"] },
  { name: "Haggai", group: "writing", dates: "520 BC", kings: "Darius I of Persia; Zerubbabel the governor", kingdoms: ["persia"], audience: "The returned exiles", message: "Build the house: \"Consider your ways\"; the latter glory greater than the former.", refs: ["hag 1:1-8", "hag 2:9"] },
  { name: "Zechariah", group: "writing", dates: "520-518 BC for chs 1-8; many scholars date 9-14 later", kings: "Darius I; Zerubbabel and Joshua the high priest", kingdoms: ["persia", "alexander"], audience: "The returned exiles", message: "Night visions; the temple will be finished by God's Spirit; a humble king riding on a donkey.", refs: ["zec 1:1", "zec 4:6", "zec 9:9"] },
  { name: "Malachi", group: "writing", dates: "Mid-5th century BC (the temple rebuilt, a governor in place)", kings: "A Persian governor", kingdoms: ["persia"], audience: "Priests and people", message: "Careless worship and broken faith; \"my messenger\"; Elijah before the great day.", refs: ["mal 1:8", "mal 3:1", "mal 4:5-6"] },
  { name: "Anna", group: "nt", dates: "Just after Jesus' birth (c. 6-4 BC)", kings: "Herod the Great; Augustus", kingdoms: ["herodians", "rome"], audience: "\"All them that looked for redemption in Jerusalem\"", message: "A prophetess, a widow of about eighty-four years, who \"departed not from the temple\"; gave thanks and spoke of the child.", refs: ["luk 2:36-38"] },
  { name: "John the Baptist", addition: true, group: "nt", character: "john-baptist", dates: "c. AD 28-29 (Tiberius's fifteenth year)", kings: "Herod Antipas; Pontius Pilate", kingdoms: ["herodians", "rome"], audience: "Crowds at the Jordan", message: "Repent, the kingdom is near; \"Behold the Lamb of God\". Jesus called him \"more than a prophet\".", refs: ["luk 3:1-3", "jhn 1:29", "mat 11:9-14"] },
  { name: "Agabus", group: "nt", dates: "c. AD 45-57", kings: "The emperors Claudius (Acts 11) and Nero (Acts 21)", kingdoms: ["rome"], audience: "The churches of Antioch and Caesarea", message: "Foretold a great famine; bound himself with Paul's belt: \"Thus saith the Holy Ghost\".", refs: ["act 11:27-30", "act 21:10-11"] },
  { name: "Philip's four daughters", group: "nt", dates: "c. AD 57", kings: "Nero", kingdoms: ["rome"], audience: "The church at Caesarea", message: "\"Four daughters, virgins, which did prophesy\": no words recorded.", refs: ["act 21:8-9"] },
];

/* ---------------- how prophecy worked ---------------- */

export type Row = { name: string; t: string; refs: Ref[] };
export type Topic = { id: string; title: string; intro: string; rows: Row[] };

export const HOW: Topic[] = [
  {
    id: "calls",
    title: "Call narratives",
    intro: "Several prophets tell how they were called, and the stories share a shape that scholars (Norman Habel, 1965) have mapped: God meets them, gives the job, they object, God reassures them, and a sign follows.",
    rows: [
      { name: "Moses", t: "Five objections, and signs in his own hands.", refs: ["exo 3:10-12", "exo 4:10-12"] },
      { name: "Gideon", t: "\"My family is poor ... and I am the least\"; the fleece.", refs: ["jdg 6:14-17", "jdg 6:36-40"] },
      { name: "Isaiah", t: "\"I am undone\"; the coal on his lips; \"Here am I; send me\".", refs: ["isa 6:5-8"] },
      { name: "Jeremiah", t: "\"I am a child\"; God's hand on his mouth: \"I have put my words in thy mouth\".", refs: ["jer 1:6-9"] },
      { name: "Ezekiel", t: "Told to eat a scroll \"written within and without\"; it was sweet as honey.", refs: ["ezk 2:8-3:3"] },
      { name: "Amos", t: "No school, no family line: \"the LORD took me as I followed the flock\".", refs: ["amo 7:14-15"] },
      { name: "Paul", t: "Echoes Jeremiah: set apart \"from my mother's womb\".", refs: ["gal 1:15-16", "act 26:16-18"] },
    ],
  },
  {
    id: "signs",
    title: "Sign-acts: prophecy acted out",
    intro: "Prophets sometimes performed the message instead of only saying it. The act was a sign of what God would do.",
    rows: [
      { name: "Isaiah walks stripped and barefoot", t: "Three years, as a sign that Assyria would lead Egypt and Ethiopia away as captives.", refs: ["isa 20:2-4"] },
      { name: "Isaiah's children's names", t: "Shear-jashub (\"a remnant shall return\") and Maher-shalal-hash-baz (\"hasten the spoil\"): \"I and the children ... are for signs\".", refs: ["isa 7:3", "isa 8:1-4", "isa 8:18"] },
      { name: "Jeremiah's linen belt", t: "Worn, then buried by the Euphrates (Hebrew Perath) until it rotted: so the pride of Judah.", refs: ["jer 13:1-11"] },
      { name: "Jeremiah's yoke", t: "He wore a yoke to tell the nations to serve Babylon. Hananiah broke it; God answered with a yoke of iron.", refs: ["jer 27:2-11", "jer 28:10-14"] },
      { name: "Jeremiah's jar and field", t: "A potter's jar smashed before the elders; and, with Babylon at the gates, a field bought at Anathoth: \"Houses and fields ... shall be possessed again\".", refs: ["jer 19:1-11", "jer 32:6-15"] },
      { name: "Ezekiel's brick and siege", t: "Jerusalem drawn on a tile (brick) and besieged in miniature; lying on his left side 390 days and his right 40; siege bread weighed out.", refs: ["ezk 4:1-17"] },
      { name: "Ezekiel's hair, bags and grief", t: "His hair shaved and divided in three; an exile's bag carried through a hole in the wall; not mourning his wife's death.", refs: ["ezk 5:1-4", "ezk 12:3-11", "ezk 24:15-24"] },
      { name: "Hosea's marriage", t: "Told to marry Gomer, \"a wife of whoredoms\", and to name their children Jezreel, Lo-ruhamah (\"not pitied\") and Lo-ammi (\"not my people\"); then to love her again.", refs: ["hos 1:2-9", "hos 3:1-3"] },
      { name: "Others", t: "Ahijah tears a new cloak into twelve pieces; Zedekiah son of Chenaanah makes iron horns; Agabus binds himself with Paul's belt.", refs: ["1ki 11:29-31", "1ki 22:11", "act 21:11"] },
    ],
  },
  {
    id: "formulas",
    title: "The messenger's words",
    intro: "A prophet spoke like a royal envoy. \"Thus saith the LORD\" (koh amar YHWH) is the same form an ancient messenger used for his king; the Assyrian Rabshakeh says \"Thus saith the great king, the king of Assyria\".",
    rows: [
      { name: "\"Thus saith the LORD\"", t: "The messenger formula, hundreds of times in the KJV, most of all in Jeremiah and Ezekiel.", refs: ["exo 4:22", "jer 2:2", "2ki 18:19"] },
      { name: "\"The word of the LORD came\"", t: "How many books and oracles begin.", refs: ["jer 1:4", "hos 1:1", "jol 1:1", "jon 1:1"] },
      { name: "\"Saith the LORD\"", t: "Hebrew ne'um YHWH, \"the utterance of the LORD\", marking the end or middle of an oracle.", refs: ["jer 1:8", "amo 2:11"] },
      { name: "\"Hear the word of the LORD\"", t: "The summons to listen.", refs: ["isa 1:10", "amo 3:1"] },
      { name: "\"The burden of ...\"", t: "Massa, an oracle \"lifted up\" against a nation.", refs: ["isa 13:1", "nam 1:1", "mal 1:1"] },
      { name: "In the New Testament", t: "Agabus: \"Thus saith the Holy Ghost\"; the risen Jesus to the churches: \"These things saith he ...\".", refs: ["act 21:11", "rev 2:1"] },
    ],
  },
  {
    id: "false",
    title: "True and false prophets",
    intro: "The Bible expects false prophets, and gives tests.",
    rows: [
      { name: "The loyalty test", t: "Even if a sign comes true, a prophet who says \"Let us go after other gods\" is not to be followed: \"the LORD your God proveth you\".", refs: ["deu 13:1-5"] },
      { name: "The fulfilment test", t: "\"If the thing follow not, nor come to pass, that is the thing which the LORD hath not spoken.\"", refs: ["deu 18:20-22"] },
      { name: "Prophecy with conditions", t: "When God announces disaster and the nation turns, he \"will repent of the evil\": Nineveh is spared after Jonah's warning. So an unfulfilled warning is not always a false one.", refs: ["jer 18:7-10", "jon 3:4", "jon 3:10"] },
      { name: "Jeremiah 23", t: "Prophets who \"speak a vision of their own heart\", \"I have dreamed, I have dreamed\": \"What is the chaff to the wheat? ... Is not my word like as a fire?\"", refs: ["jer 23:16", "jer 23:25-29"] },
      { name: "Hananiah", t: "Promised the exiles home within two years and broke Jeremiah's yoke. Jeremiah: \"this year thou shalt die\". He died in the seventh month.", refs: ["jer 28:1-4", "jer 28:15-17"] },
      { name: "Peace, peace", t: "Prophets for hire, and those who daub a cracked wall with whitewash, saying \"Peace; and there was no peace\".", refs: ["mic 3:5", "mic 3:11", "ezk 13:10"] },
      { name: "Balaam", t: "A foreign seer hired to curse Israel who could only bless; later remembered as one who loved \"the wages of unrighteousness\".", refs: ["num 22:38", "num 24:15-17", "2pe 2:15"] },
      { name: "In the New Testament", t: "\"By their fruits ye shall know them\"; \"try the spirits whether they are of God\".", refs: ["mat 7:15-20", "1jn 4:1"] },
    ],
  },
  {
    id: "seers",
    title: "Seers, bands and the sons of the prophets",
    intro: "The prophets had names, groups and even music.",
    rows: [
      { name: "Seer, then prophet", t: "\"He that is now called a Prophet was beforetime called a Seer\" (ro'eh). Other titles: chozeh (\"seer\", Gad is \"David's seer\") and \"man of God\".", refs: ["1sa 9:9", "2sa 24:11", "1sa 9:6", "2ki 4:9"] },
      { name: "Bands of prophets with music", t: "A company coming down from the high place with psaltery, tabret, pipe and harp; Saul is caught up among them. Elisha calls for a minstrel before he prophesies.", refs: ["1sa 10:5-6", "1sa 10:10-12", "1sa 19:20-24", "2ki 3:15"] },
      { name: "The sons of the prophets", t: "Communities at Bethel, Jericho and Gilgal around Elijah and Elisha; fifty of them watched at the Jordan; their meeting place grew too small.", refs: ["2ki 2:3", "2ki 2:5-7", "2ki 4:38", "2ki 6:1-2"] },
      { name: "Court prophets", t: "Kings kept prophets, as Ahab's four hundred; Nathan and Gad served David.", refs: ["1ki 22:6", "1ch 29:29"] },
      { name: "Musicians who prophesied", t: "David set apart the sons of Asaph, Heman and Jeduthun \"who should prophesy with harps\".", refs: ["1ch 25:1"] },
    ],
  },
  {
    id: "lots",
    title: "Urim and Thummim, lots and forbidden ways",
    intro: "Alongside prophets, Israel asked God through the priest's Urim and Thummim and by casting lots. Saul lists three ways God could answer, and none did.",
    rows: [
      { name: "Three ways to hear", t: "\"The LORD answered him not, neither by dreams, nor by Urim, nor by prophets.\" So Saul went to the medium at Endor.", refs: ["1sa 28:6-7"] },
      { name: "Urim and Thummim", t: "Kept in the high priest's breastplate \"of judgment\", used to ask God's decision. What they looked like and how they worked is unknown. After the exile no priest had them.", refs: ["exo 28:30", "num 27:21", "1sa 23:9-12", "ezr 2:63"] },
      { name: "Lots", t: "\"The lot is cast into the lap; but the whole disposing thereof is of the LORD.\" Lots found Achan, chose Saul as king, singled out Jonah, and chose Matthias: the last time the Bible tells of lots cast to learn God's choice.", refs: ["pro 16:33", "jos 7:14-18", "1sa 10:20-21", "jon 1:7", "act 1:26"] },
      { name: "Forbidden ways", t: "Divination, observing times, enchanters, witches, charmers, mediums, wizards and necromancers are forbidden, and the promised prophet like Moses is given instead.", refs: ["deu 18:10-15"] },
    ],
  },
  {
    id: "end",
    title: "When prophecy ended",
    intro: "Jewish tradition holds that prophecy in Israel ceased after the last prophets of the return. This was a widespread view, but not the only one, and ancient sources describe it in different ways.",
    rows: [
      { name: "The Tosefta and Talmud", t: "\"When the last prophets, Haggai, Zechariah and Malachi, died, the holy spirit departed from Israel\", though they still heard a bat kol, a heavenly voice (Tosefta Sotah 13:3, numbered 13:2-4 in some editions; Yoma 9b; Sanhedrin 11a).", refs: [] },
      { name: "Bava Batra 12a-b", t: "\"From the day the temple was destroyed, prophecy was taken from the prophets and given to the sages\"; and, in a line that follows, \"to fools and children\".", refs: [] },
      { name: "1 Maccabees", t: "Telling of the 160s and 140s BC, it speaks of keeping the altar's stones \"until there should come a prophet\", and of a time \"since the time that a prophet was not seen among them\".", refs: ["1ma 4:46", "1ma 9:27", "1ma 14:41"] },
      { name: "Josephus", t: "Says the later histories are not as trusted \"because there has not been an exact succession of prophets\" since Artaxerxes (Against Apion 1.41). Yet he also tells of Essene prophets, and claims a prophetic dream himself.", refs: [] },
      { name: "The New Testament", t: "\"The law and the prophets were until John\". Christians read prophecy as renewed at Pentecost.", refs: ["luk 16:16", "act 2:16-18"] },
    ],
  },
  {
    id: "nt",
    title: "Prophecy in the church",
    intro: "Paul ranks prophecy highly among the Spirit's gifts, and gives it rules.",
    rows: [
      { name: "A gift for building up", t: "\"He that prophesieth speaketh unto men to edification, and exhortation, and comfort.\" \"Covet to prophesy.\"", refs: ["1co 14:1-5", "1co 14:39"] },
      { name: "Weighed, not swallowed", t: "Two or three speak, \"and let the other judge\"; \"the spirits of the prophets are subject to the prophets\". \"Despise not prophesyings. Prove all things.\"", refs: ["1co 14:29-33", "1th 5:20-21"] },
      { name: "In part", t: "\"We know in part, and we prophesy in part\"; prophecies \"shall fail\" when the perfect comes.", refs: ["1co 13:8-10"] },
      { name: "Gifts and offices", t: "Prophecy among the gifts; prophets after apostles; the church built \"upon the foundation of the apostles and prophets\".", refs: ["1co 12:10", "1co 12:28-29", "eph 2:20", "eph 4:11"] },
      { name: "Prophets in Acts", t: "At Antioch, \"prophets and teachers\"; Judas and Silas, \"being prophets\", encouraged the church.", refs: ["act 13:1", "act 15:32"] },
      { name: "Readings today", t: "Pentecostal and charismatic churches expect prophecy now; cessationists (many Reformed and some other Protestants) hold that revelatory gifts ended with the apostles, often citing 1 Cor 13:10 and Eph 2:20; Catholic and Orthodox churches speak of private revelation that never adds to public revelation.", refs: ["1co 13:10", "eph 2:20"] },
    ],
  },
];

/** The verse that sets the levels: dreams and visions for prophets, mouth to mouth for Moses. */
export const LEVELS_REF: Ref = "num 12:6-8";

/* ---------------- prophecy and fulfilment ---------------- */

export type Fulfilment = {
  id: string;
  title: string;
  /** Not in the brief's list: my addition (shown as a small tag). */
  addition?: boolean;
  ref: Ref;
  keyVerse: Ref;
  /** The passage in its own setting. */
  context: string;
  jewish: View[];
  christian: View[];
  /** Where the New Testament quotes or alludes to it. */
  nt: { ref: Ref; note: string }[];
  note?: string;
  covenant?: string;
};

export const FULFILMENTS: Fulfilment[] = [
  {
    id: "gen3",
    title: "The woman's seed and the serpent",
    ref: "gen 3:14-15",
    keyVerse: "gen 3:15",
    context: "Spoken to the serpent after the first sin, before the curses on the woman and the man: lasting enmity between the serpent's seed and the woman's, \"it shall bruise thy head, and thou shalt bruise his heel\".",
    jewish: [
      { who: "Rashi and the plain sense", t: "The lasting hostility between people and snakes." },
      { who: "The Palestinian Targums (Neofiti, Pseudo-Jonathan)", t: "When Israel keeps the Torah they will strike the serpent; there will be healing \"in the days of King Messiah\"." },
    ],
    christian: [
      { who: "Many Christians since Irenaeus (2nd century)", t: "The \"first gospel\" (protoevangelium): Christ, the seed of a woman, crushing Satan at the cost of his own suffering." },
      { who: "Catholic tradition", t: "Long read the Latin Vulgate's \"she shall crush\" (ipsa) of Mary; modern Catholic Bibles generally follow the Hebrew \"he\" or \"it\"." },
    ],
    nt: [
      { ref: "rom 16:20", note: "an allusion: \"the God of peace shall bruise Satan under your feet shortly\"" },
      { ref: "gal 4:4", note: "\"made of a woman\"" },
      { ref: "rev 12:9", note: "\"that old serpent, called the Devil\"" },
      { ref: "rev 12:17", note: "the dragon at war with the woman's seed" },
    ],
    note: "No New Testament writer quotes this verse directly.",
  },
  {
    id: "gen49",
    title: "The sceptre and Shiloh",
    ref: "gen 49:8-12",
    keyVerse: "gen 49:10",
    context: "Jacob's dying blessing on Judah: the lion's whelp, his brothers bowing, and \"the sceptre shall not depart from Judah ... until Shiloh come\". \"Shiloh\" is one of the hardest words in Genesis: a name, the town of Shiloh, or shelloh, \"until he comes to whom it belongs\" (compare Ezek 21:27).",
    jewish: [
      { who: "Targum Onkelos", t: "\"Until the Messiah comes, whose is the kingdom.\"" },
      { who: "The Talmud (Sanhedrin 98b)", t: "One school says the Messiah's name is Shiloh, citing this verse." },
      { who: "Many Jewish commentators", t: "The leadership of Judah through David's line, until the king to come." },
    ],
    christian: [
      { who: "Many Christian readers", t: "Christ, the Lion of the tribe of Judah, to whom the nations gather. Some argued the sceptre departed only when Herod (an Idumean) ruled and Rome took over, around Jesus' birth." },
    ],
    nt: [
      { ref: "heb 7:14", note: "\"our Lord sprang out of Juda\"" },
      { ref: "rev 5:5", note: "\"the Lion of the tribe of Juda\"" },
    ],
    note: "Many modern scholars read it first as a saying about the rise of the Davidic monarchy. Not quoted directly in the New Testament.",
  },
  {
    id: "deu18",
    title: "A prophet like Moses",
    ref: "deu 18:15-19",
    keyVerse: "deu 18:15",
    context: "Given just after the ban on diviners and mediums: instead of those, God will raise up \"a Prophet ... like unto me\", and people must listen to him.",
    jewish: [
      { who: "Many Jewish commentators", t: "The line of prophets God would keep sending (Ibn Ezra suggests Joshua first)." },
      { who: "Maimonides", t: "No prophet will ever equal Moses (his seventh principle), echoing Deut 34:10.", refs: ["deu 34:10"] },
      { who: "Samaritan tradition", t: "Looks for the Taheb, a restorer like Moses." },
    ],
    christian: [{ who: "The apostles and Christian readers", t: "Jesus is that Prophet, who like Moses brings a covenant, feeds people in the wilderness, and leads a new exodus." }],
    nt: [
      { ref: "act 3:22-23", note: "Peter quotes it of Jesus" },
      { ref: "act 7:37", note: "Stephen quotes it" },
      { ref: "jhn 1:21", note: "\"Art thou that prophet?\" asked of John the Baptist" },
      { ref: "jhn 6:14", note: "\"This is of a truth that prophet\" after the feeding" },
    ],
  },
  {
    id: "2sa7",
    title: "David's house for ever",
    ref: "2sa 7:12-16",
    keyVerse: "2sa 7:16",
    context: "Nathan's oracle when David wanted to build God a house: God will build David a house (a dynasty). His son will build the temple; \"I will be his father, and he shall be his son\"; if he sins he will be corrected, but the throne will stand for ever.",
    jewish: [
      { who: "Jewish tradition", t: "Solomon first (he applies it to himself), and the root of the hope for a Messiah, son of David, who will restore the kingdom; Psalm 89 holds God to the promise.", refs: ["1ki 8:20", "psa 89:3-4", "psa 89:35-37"] },
    ],
    christian: [
      { who: "Christian readers", t: "Fulfilled in Jesus, son of David and Son of God, whose kingdom has no end; often read as near (Solomon) and far (Christ)." },
    ],
    nt: [
      { ref: "luk 1:32-33", note: "Gabriel: \"the throne of his father David\"" },
      { ref: "act 2:30", note: "Peter at Pentecost" },
      { ref: "heb 1:5", note: "quotes \"I will be to him a Father\"" },
      { ref: "2co 6:18", note: "adapted to all believers as \"sons and daughters\"" },
    ],
    covenant: "david",
  },
  {
    id: "isa7",
    title: "Immanuel",
    ref: "isa 7:10-16",
    keyVerse: "isa 7:14",
    context: "About 735-732 BC. Aram and Israel were marching on Jerusalem to replace King Ahaz (7:1-6). Ahaz refused to ask for a sign, and Isaiah gave one: \"a virgin\" (Hebrew almah) will conceive and call her son Immanuel (\"God with us\"), and before the child knows good from evil both enemy kings' lands will be deserted. Assyria took Damascus in 732 BC.",
    jewish: [
      { who: "Jewish readers", t: "A sign for Ahaz's own day: the child was Hezekiah (an old view Justin Martyr already reports), Isaiah's own son (Rashi: the young woman is the prophet's wife, compare 8:3-4), or another child born then.", refs: ["isa 8:3-4"] },
      { who: "On the word", t: "Almah means a young woman of marriageable age; it is used of Rebekah and of Miriam as a girl. The narrower word for a virgin is betulah." },
    ],
    christian: [
      { who: "Matthew and Christian tradition", t: "Fulfilled in the virgin birth of Jesus, \"God with us\". The Greek Old Testament, translated by Jews before Christianity, had already rendered almah as parthenos, \"virgin\"." },
      { who: "Many Christian scholars", t: "See a sign in Ahaz's day and a fuller meaning in Christ; others read it as a direct prediction only." },
    ],
    nt: [{ ref: "mat 1:22-23", note: "quoted from the Greek: \"Behold, a virgin shall be with child\"" }],
    note: "Almah occurs seven times in the Hebrew Bible (STEP data on this site), e.g. Gen 24:43 and Ex 2:8.",
  },
  {
    id: "isa9",
    title: "Unto us a child is born",
    ref: "isa 9:1-7",
    keyVerse: "isa 9:6",
    context: "After darkness falls on Zebulun and Naphtali (Assyria took Galilee in 732 BC), a great light: a child born, the government on his shoulder, named \"Wonderful, Counsellor, The mighty God, The everlasting Father, The Prince of Peace\", on David's throne for ever. In Hebrew Bibles these are verses 9:5-6.",
    jewish: [
      { who: "Jewish readers", t: "Often Hezekiah; the Talmud (Sanhedrin 94a) says God wished to make Hezekiah the Messiah. Many read the long name as a sentence about God: \"the Wonderful Counsellor, the mighty God, the everlasting Father, calls his name Prince of Peace\" (Rashi), or as a throne name praising God." },
    ],
    christian: [{ who: "Christian readers", t: "Jesus, the divine child-king: the titles describe the child himself (sung in Handel's Messiah)." }],
    nt: [
      { ref: "mat 4:15-16", note: "quotes 9:1-2 for Jesus' ministry in Galilee" },
      { ref: "luk 1:32-33", note: "echoes the endless throne of David" },
      { ref: "luk 1:79", note: "\"to give light to them that sit in darkness\"" },
    ],
  },
  {
    id: "isa53",
    title: "The suffering servant",
    ref: "isa 52:13-53:12",
    keyVerse: "isa 53:5",
    context: "The fourth of the servant songs in Isaiah 40-55 (with 42:1-4; 49:1-6; 50:4-9). A servant marred, despised, \"wounded for our transgressions\", silent as a lamb, buried with the wicked and the rich, who yet sees his seed and prolongs his days. Elsewhere in these chapters the servant is named Israel (41:8; 44:1; 49:3), yet in 49:5-6 he also has a mission to Israel.",
    jewish: [
      { who: "Rashi, Ibn Ezra, Radak and most later Jewish readers", t: "The servant is the people Israel, suffering among the nations; in 53:1-9 the astonished kings of the nations are speaking." },
      { who: "Earlier Jewish sources", t: "Some applied it to the Messiah: the Targum calls him \"my servant the Messiah\" (though it turns the suffering onto others), and the Talmud (Sanhedrin 98b) names the Messiah the \"leper scholar\" from 53:4." },
    ],
    christian: [{ who: "Christian readers", t: "From the apostles on, the clearest picture of Jesus' death for sins and his resurrection." }],
    nt: [
      { ref: "act 8:32-35", note: "Philip explains it to the Ethiopian official" },
      { ref: "1pe 2:22-25", note: "\"by whose stripes ye were healed\"" },
      { ref: "luk 22:37", note: "\"he was reckoned among the transgressors\"" },
      { ref: "mat 8:17", note: "53:4 applied to his healings" },
      { ref: "jhn 12:38", note: "\"who hath believed our report?\"" },
      { ref: "rom 15:21", note: "52:15" },
    ],
    note: "Many critical scholars read the servant as Israel, a faithful remnant, or a prophet of the exile.",
  },
  {
    id: "mic5",
    title: "A ruler from Bethlehem",
    ref: "mic 5:1-5",
    keyVerse: "mic 5:2",
    context: "Jerusalem under siege and its judge struck on the cheek (5:1), Assyria at the door (5:5-6). From little Bethlehem Ephratah, David's town, a ruler will come \"whose goings forth have been from of old, from everlasting\". In Hebrew Bibles it is 5:1.",
    jewish: [{ who: "Jewish tradition", t: "The Messiah, from David's line and town (the Targum names the Messiah here); \"from of old\" points to David's ancient family." }],
    christian: [{ who: "Christian readers", t: "Jesus' birthplace; many also read \"from everlasting\" as his eternal existence." }],
    nt: [
      { ref: "mat 2:5-6", note: "Herod's scholars quote it to the magi" },
      { ref: "jhn 7:42", note: "the crowd: \"Christ cometh ... out of the town of Bethlehem\"" },
    ],
    note: "Here both traditions read the verse of a Messiah from David's Bethlehem; Matt 2:5-6 and John 7:42 show the expectation in the first century.",
  },
  {
    id: "dan9",
    title: "The seventy weeks",
    ref: "dan 9:24-27",
    keyVerse: "dan 9:25",
    context: "Daniel, reading Jeremiah's seventy years (9:2), prays; Gabriel answers with seventy \"weeks\" (sevens), from a word to rebuild Jerusalem to an anointed one (mashiach; KJV \"Messiah the Prince\"), an anointed one \"cut off\", a prince who destroys city and sanctuary, and an abomination that makes desolate.",
    jewish: [
      { who: "Rashi and other Jewish readers", t: "490 years from the first temple's fall to the second's in AD 70; the first anointed is Cyrus (called God's anointed in Isa 45:1), and the one cut off a later ruler or high priest.", refs: ["isa 45:1"] },
      { who: "On the punctuation", t: "The traditional Hebrew accents divide \"seven weeks\" from \"threescore and two weeks\", so an anointed one comes after seven weeks; the KJV joins them." },
    ],
    christian: [
      { who: "Many Christian readers", t: "Count from a Persian decree (458 or 445 BC) to Jesus' ministry and death; the anointed \"cut off\" is Christ, and the destruction AD 70." },
      { who: "Dispensational readers", t: "Put a gap before the seventieth week, which is still future." },
    ],
    nt: [
      { ref: "mat 24:15", note: "\"the abomination of desolation, spoken of by Daniel the prophet\"" },
      { ref: "mrk 13:14", note: "the same" },
    ],
    note: "Most critical scholars read it of the 160s BC: the anointed one cut off is the high priest Onias III (killed 171 BC), and the abomination Antiochus IV's altar in the temple (167 BC; 1 Macc 1:54).",
  },
  {
    id: "zec9",
    title: "Your king, riding on a donkey",
    ref: "zec 9:9-10",
    keyVerse: "zec 9:9",
    context: "After oracles against Israel's neighbours (9:1-8): Jerusalem's king comes \"lowly, and riding upon an ass, and upon a colt the foal of an ass\", ending war and speaking peace to the nations.",
    jewish: [
      { who: "Jewish tradition", t: "The King Messiah (Rashi). The Talmud (Sanhedrin 98a) sets it beside Daniel 7: if Israel is worthy he comes \"with the clouds of heaven\"; if not, \"lowly, riding upon an ass\"." },
    ],
    christian: [{ who: "Christian readers", t: "Fulfilled when Jesus rode into Jerusalem on Palm Sunday, a king of peace." }],
    nt: [
      { ref: "mat 21:4-5", note: "quoted at the entry into Jerusalem" },
      { ref: "jhn 12:14-15", note: "\"thy King cometh, sitting on an ass's colt\"" },
    ],
    note: "Matthew alone mentions two animals, a donkey and her colt (21:2, 7), reading the verse's parallel lines as two; readers have explained this in several ways.",
  },
  {
    id: "jer31",
    title: "The new covenant",
    ref: "jer 31:31-34",
    keyVerse: "jer 31:33",
    context: "In Jeremiah's \"book of comfort\" (chs 30-33), as Judah faced Babylon: a covenant not like the one at Sinai, which they broke; the law written in their hearts; all will know God; sins forgiven.",
    jewish: [{ who: "Jewish tradition", t: "A renewed covenant in the messianic future: the same Torah, now written on the heart, not a different law." }],
    christian: [{ who: "Christian readers", t: "Begun by Jesus at the Last Supper; Hebrews quotes it at length." }],
    nt: [
      { ref: "luk 22:20", note: "\"the new testament in my blood\"" },
      { ref: "1co 11:25", note: "the same words" },
      { ref: "heb 8:8-12", note: "the longest Old Testament quotation in the New Testament" },
      { ref: "heb 10:16-17", note: "quoted again" },
    ],
    covenant: "new",
  },
  {
    id: "joel2",
    title: "Your sons and daughters shall prophesy",
    ref: "jol 2:28-32",
    keyVerse: "jol 2:28",
    context: "After the locust plague and God's promise to restore \"the years that the locust hath eaten\": the Spirit poured out on all flesh, young and old, servants too; wonders in the sky; whoever calls on the LORD's name delivered. In Hebrew Bibles it is chapter 3.",
    jewish: [{ who: "Jewish tradition", t: "A promise for the future age, answering Moses' wish \"would God that all the LORD's people were prophets\".", refs: ["num 11:29"] }],
    christian: [{ who: "Peter and Christian readers", t: "Begun at Pentecost: \"this is that which was spoken by the prophet Joel\"." }],
    nt: [
      { ref: "act 2:16-21", note: "Peter's sermon; he says \"in the last days\" where Joel has \"afterward\"" },
      { ref: "rom 10:13", note: "\"whosoever shall call upon the name of the Lord\"" },
    ],
  },
  {
    id: "mal3",
    title: "My messenger, and Elijah",
    ref: "mal 3:1-4",
    keyVerse: "mal 4:5",
    context: "The last words of the prophets in Christian Bibles: a messenger prepares the way, then \"the Lord, whom ye seek, shall suddenly come to his temple\"; Elijah will be sent \"before the coming of the great and dreadful day of the LORD\" to turn fathers' hearts to their children (in Hebrew Bibles Mal 4 is 3:19-24). Malachi itself means \"my messenger\".",
    jewish: [{ who: "Jewish tradition", t: "Elijah still to come before the Messiah: a cup is poured for him at the Passover meal and a chair set for him at a circumcision." }],
    christian: [{ who: "Christian readers", t: "John the Baptist came \"in the spirit and power of Elias\", preparing the way for Jesus." }],
    nt: [
      { ref: "mat 11:10", note: "Jesus applies 3:1 to John" },
      { ref: "mat 11:14", note: "\"this is Elias, which was for to come\"" },
      { ref: "mrk 1:2", note: "opens Mark's Gospel" },
      { ref: "luk 1:17", note: "Gabriel to Zacharias" },
      { ref: "mat 17:10-13", note: "after the transfiguration" },
      { ref: "jhn 1:21", note: "John himself says \"I am not\" Elias" },
    ],
  },
  {
    id: "psa22",
    title: "My God, why hast thou forsaken me",
    addition: true,
    ref: "psa 22:1-31",
    keyVerse: "psa 22:18",
    context: "A psalm of David: a sufferer mocked, surrounded by enemies, his bones out of joint, his clothes divided by lot; then a turn to praise that reaches \"all the ends of the world\". In Hebrew Bibles the title is verse 1, so verse numbers run one higher.",
    jewish: [
      { who: "Jewish readers", t: "David's own suffering, or Israel's in exile (Rashi)." },
      { who: "On verse 16", t: "The standard Hebrew text reads ka'ari, \"like a lion, my hands and my feet\"; the Greek Old Testament has \"they dug\", and the KJV \"they pierced\". A scroll fragment from Nahal Hever reads a verb form that many take to support \"dug\" or \"pierced\"; the reading is still debated." },
    ],
    christian: [{ who: "Christian readers", t: "The psalm of the cross: Jesus prayed its first line, and the Gospels saw the mocking and the divided clothes in his death." }],
    nt: [
      { ref: "mat 27:46", note: "\"Eli, Eli, lama sabachthani?\"" },
      { ref: "jhn 19:24", note: "the soldiers cast lots for his coat" },
      { ref: "mat 27:43", note: "\"He trusted in God; let him deliver him\"" },
      { ref: "heb 2:12", note: "\"I will declare thy name unto my brethren\"" },
    ],
  },
  {
    id: "psa110",
    title: "Sit thou at my right hand",
    addition: true,
    ref: "psa 110:1-7",
    keyVerse: "psa 110:1",
    context: "A psalm of David for a king: \"The LORD said unto my Lord, Sit thou at my right hand\", and \"Thou art a priest for ever after the order of Melchizedek\". Often counted as the Old Testament verse the New Testament quotes or echoes most often.",
    jewish: [{ who: "Jewish readers", t: "Said of Abraham (the Talmud, Nedarim 32b, and Rashi), of David, spoken by a court singer, or of the Messiah in some later sources." }],
    christian: [{ who: "Christian readers", t: "Jesus raised to God's right hand, and a priest-king like Melchizedek." }],
    nt: [
      { ref: "mat 22:41-45", note: "Jesus: \"If David then call him Lord, how is he his son?\"" },
      { ref: "act 2:34-35", note: "Peter at Pentecost" },
      { ref: "heb 1:13", note: "\"to which of the angels said he ...\"" },
      { ref: "heb 5:6", note: "after the order of Melchizedek" },
    ],
  },
  {
    id: "hos11",
    title: "Out of Egypt have I called my son",
    addition: true,
    ref: "hos 11:1-4",
    keyVerse: "hos 11:1",
    context: "Looking back, not forward: \"When Israel was a child, then I loved him, and called my son out of Egypt.\" The verse is about the Exodus.",
    jewish: [{ who: "Jewish readers", t: "Israel, God's firstborn son, as in Ex 4:22.", refs: ["exo 4:22"] }],
    christian: [
      { who: "Matthew and Christian readers", t: "Jesus relives Israel's story: as the son Israel came out of Egypt, so does the Son. This is \"typology\", a pattern repeated, rather than a forecast; it shows that \"fulfil\" in the New Testament can mean more than prediction come true." },
    ],
    nt: [{ ref: "mat 2:15", note: "\"that it might be fulfilled ... Out of Egypt have I called my son\"" }],
  },
];

/* ---------------- interpreters of dreams ---------------- */

export const INTERPRETERS: { label: string; joseph: Line; daniel: Line }[] = [
  { label: "Where", joseph: { t: "Egypt: first a prison, then Pharaoh's court.", refs: ["gen 39:20", "gen 41:14"] }, daniel: { t: "Babylon: Nebuchadnezzar's court, then Belshazzar's and Darius's.", refs: ["dan 1:1-6"] } },
  { label: "Who he was", joseph: { t: "A Hebrew slave, sold by his brothers; thirty when he stood before Pharaoh.", refs: ["gen 37:28", "gen 41:46"] }, daniel: { t: "A young captive of Judah's royal line, trained three years in the language and learning of the Chaldeans.", refs: ["dan 1:3-5"] } },
  { label: "The rivals who failed", joseph: { t: "\"All the magicians of Egypt, and all the wise men\".", refs: ["gen 41:8", "gen 41:24"] }, daniel: { t: "The magicians, astrologers, sorcerers and Chaldeans: \"There is not a man upon the earth that can shew the king's matter\".", refs: ["dan 2:2", "dan 2:10-11"] } },
  { label: "Giving God the credit", joseph: { t: "\"Do not interpretations belong to God?\" \"It is not in me\".", refs: ["gen 40:8", "gen 41:16"] }, daniel: { t: "\"There is a God in heaven that revealeth secrets\"; \"not ... for any wisdom that I have\".", refs: ["dan 2:28", "dan 2:30"] } },
  { label: "How", joseph: { t: "Heard the dream told, then explained it.", refs: ["gen 41:17-25"] }, daniel: { t: "Had to know the dream itself first; prayed with his friends and saw it in a night vision.", refs: ["dan 2:5-9", "dan 2:17-19"] } },
  { label: "His own dreams", joseph: { t: "Dreamed as a boy, and lived to see them come true.", refs: ["gen 37:5-9", "gen 42:9"] }, daniel: { t: "Later had his own dreams and visions and needed an angel to explain them.", refs: ["dan 7:1", "dan 7:16"] } },
  { label: "A new name", joseph: { t: "Zaphnath-paaneah, and an Egyptian wife.", refs: ["gen 41:45"] }, daniel: { t: "Belteshazzar.", refs: ["dan 1:7"] } },
  { label: "The reward", joseph: { t: "Pharaoh's ring, fine linen, a gold chain, the second chariot: ruler over Egypt.", refs: ["gen 41:41-43"] }, daniel: { t: "Ruler over the province of Babylon; later scarlet, a gold chain and third ruler in the kingdom.", refs: ["dan 2:48", "dan 5:29"] } },
  { label: "What the dreams were about", joseph: { t: "Harvests, a famine, and his family's survival.", refs: ["gen 45:7"] }, daniel: { t: "Empires rising and falling, and God's kingdom outlasting them all.", refs: ["dan 2:44"] } },
];

/** Jewish tradition on dreams (my suggestion). */
export const DREAM_SAYINGS: Line[] = [
  { t: "The Talmud gives most of Berakhot 55a-57b to dreams. \"A dream that is not interpreted is like a letter that is not read\" (55a)." },
  { t: "\"Just as there is no grain without straw, so there is no dream without nonsense\" (55a), a saying the rabbis tie to Joseph's dream, which came true even though his mother had died." },
  { t: "\"All dreams follow the mouth\": the interpretation shapes the outcome (55b), drawn from the butler's words, \"as he interpreted to us, so it was\".", refs: ["gen 41:13"] },
  { t: "\"A dream is one-sixtieth of prophecy\" (57b)." },
];

/* ---------------- dreams in the ancient world ---------------- */

export const ANCIENT: Row[] = [
  { name: "The Egyptian dream book", t: "Papyrus Chester Beatty III (British Museum), copied around the 13th century BC, lists dreams as \"good\" or \"bad\" with a meaning for each, in the form \"If a man sees himself in a dream ...\". It shows Egypt had experts and manuals for dreams, which is the world of Pharaoh's magicians.", refs: ["gen 41:8"] },
  { name: "Egypt's magicians", t: "The Hebrew word for Pharaoh's magicians, chartummim, is widely thought to come from an Egyptian title for a lector priest, a learned reader of sacred books.", refs: ["gen 41:24", "exo 7:11"] },
  { name: "The Dream Stela of Thutmose IV", t: "Set between the paws of the Great Sphinx (around 1400 BC): the young prince says the Sphinx promised him the throne in a dream if he cleared away the sand.", refs: [] },
  { name: "The Assyrian Dream Book", t: "Clay tablets, many from Ashurbanipal's library at Nineveh (7th century BC), list dream omens: \"If a man (in his dream) ...\" followed by what it means. Other texts give rituals to undo a bad dream. A. Leo Oppenheim published the main study in 1956.", refs: [] },
  { name: "Gudea's dream", t: "Gudea, ruler of Lagash (around 2100 BC), records on clay cylinders a dream telling him to build a temple for his god, explained to him by the goddess Nanshe: a temple-building dream long before Solomon's or Ezekiel's.", refs: [] },
  { name: "Gilgamesh", t: "In the epic, Gilgamesh's dreams of Enkidu's coming are explained by his mother Ninsun, and Enkidu dreams of the underworld before he dies.", refs: [] },
  { name: "Mari's prophets", t: "Letters from Mari on the Euphrates (18th century BC) report prophets and ecstatics speaking for the gods, and dreams reported to King Zimri-Lim; a lock of the prophet's or dreamer's hair and the hem of their garment were sometimes sent along so the message could be checked.", refs: [] },
  { name: "Balaam at Deir Alla", t: "A plaster inscription found in Jordan in 1967 (around 800 BC) tells of \"Balaam son of Beor, a seer of the gods\", who saw a night vision of disaster: the same name as the seer in Numbers.", refs: ["num 22:5"] },
  { name: "What stands out in the Bible", t: "In Egypt and Babylon the experts with their manuals fail, and a Hebrew who credits God succeeds. Most dreams given to Israel's own people are plain speech that needs no decoding, and the prophets warn that a dream is not the same as God's word.", refs: ["jer 23:28", "deu 13:1-3"] },
];

/* ---------------- words ---------------- */

export type Word = { word: string; script: string; translit: string; strong: string; count: number; means: string; t: string; refs: Ref[] };

export const WORDS: Word[] = [
  { word: "chazon", script: "חָזוֹן", translit: "châzôwn", strong: "H2377", count: 35, means: "vision", t: "From chazah, to see or behold. The title of whole books: \"The vision of Isaiah\", \"The vision of Obadiah\". Samuel's day had \"no open vision\"; \"Where there is no vision, the people perish\".", refs: ["isa 1:1", "oba 1:1", "1sa 3:1", "pro 29:18"] },
  { word: "mar'eh", script: "מַרְאֶה", translit: "marʼeh", strong: "H4758", count: 103, means: "sight, appearance", t: "From ra'ah, to see: mostly \"appearance\" (Rachel was \"well favoured\", literally beautiful in appearance), but also the sight Moses turned aside to see and Daniel's visions.", refs: ["exo 3:3", "dan 8:16", "dan 10:1"] },
  { word: "chalom", script: "חֲלוֹם", translit: "chălôwm", strong: "H2472", count: 65, means: "dream", t: "The ordinary word for a dream, God-given or not. Nearly half are in Joseph's story; Joseph's brothers call him \"this dreamer\" (literally \"master of dreams\").", refs: ["gen 37:19", "gen 41:25", "num 12:6", "deu 13:1"] },
  { word: "navi", script: "נָבִיא", translit: "nâbîyʼ", strong: "H5030", count: 315, means: "prophet", t: "The main word. Its root is debated; many link it to an Akkadian word for \"to call\": one who is called, or who calls out. Abraham is the first person called one. Aaron is Moses' navi, his spokesman, a picture of what a prophet is.", refs: ["gen 20:7", "exo 7:1", "deu 18:15"] },
  { word: "ro'eh", script: "רֹאֶה", translit: "rôʼeh", strong: "H7203", count: 12, means: "seer", t: "\"One who sees\", the older title: Samuel is \"the seer\". (Strong's lists it only once, under Isa 28:7, filing the rest under ra'ah; the site's interlinear tags all twelve.)", refs: ["1sa 9:9", "1ch 29:29", "isa 30:10"] },
  { word: "chozeh", script: "חֹזֶה", translit: "chôzeh", strong: "H2374", count: 17, means: "seer, visionary", t: "Another word for seer, from chazah. Gad is \"David's seer\"; Amaziah sneers at Amos, \"O thou seer, go, flee\".", refs: ["2sa 24:11", "amo 7:12", "2ch 29:30"] },
  { word: "horama", script: "ὅραμα", translit: "hórama", strong: "G3705", count: 12, means: "vision, something seen", t: "Used of the transfiguration, and eleven times in Acts: Ananias, Cornelius, Peter, Paul's Macedonian man.", refs: ["mat 17:9", "act 10:17", "act 16:9"] },
  { word: "onar", script: "ὄναρ", translit: "ónar", strong: "G3677", count: 6, means: "dream", t: "Only in Matthew, and only in the phrase \"in a dream\": Joseph's four dreams, the magi, and Pilate's wife.", refs: ["mat 1:20", "mat 2:12", "mat 27:19"] },
  { word: "prophetes", script: "προφήτης", translit: "prophḗtēs", strong: "G4396", count: 147, means: "prophet", t: "(Count: STEP Bible tags in the site's interlinear; Strong's own count is 149.) One who speaks for (pro) another; the Greek Old Testament's word for navi. Used of the Old Testament prophets, John, Jesus, and prophets in the church.", refs: ["mat 13:57", "luk 7:26", "act 13:1"] },
  { word: "apokalypsis", script: "ἀποκάλυψις", translit: "apokálypsis", strong: "G602", count: 18, means: "revelation, unveiling", t: "An uncovering: the first word of Revelation, which gave \"apocalyptic\" its name. Paul uses it of his own gospel and of his visions.", refs: ["rev 1:1", "gal 1:12", "2co 12:1"] },
];

/* ---------------- questions ---------------- */

export const QUESTIONS: string[] = [
  "Abimelech, Laban, Pharaoh, a Midianite soldier, Nebuchadnezzar, the magi and Pilate's wife: why do you think God so often speaks in dreams to people outside Israel?",
  "Joseph and Daniel both say the interpretation belongs to God. What does it look like to give God the credit for a gift you really have?",
  "Numbers 12:6-8 ranks dreams and visions below \"mouth to mouth\". Why might God speak to most prophets in pictures and riddles?",
  "Isaiah, Jeremiah and Moses all felt unfit when called. Which of their objections sounds most like yours?",
  "Jeremiah and Hananiah both said \"Thus saith the LORD\". If you had stood in the temple that day, how would you have known which to believe?",
  "Jonah's warning to Nineveh did not come true, because Nineveh repented. What does that say about what prophecy is for?",
  "Matthew uses \"fulfilled\" for a prediction (Micah 5:2) and for a pattern (Hosea 11:1). How does that change the way you read the Old Testament?",
  "Joel says sons and daughters, old and young, servants too, will prophesy. Who around you might God be speaking through that you would overlook?",
];
