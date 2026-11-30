/**
 * Weapons, war and battles: deep research for the private lab (my brother's ask, hub 5b66eaa8: "famous battles on the
 * map (Jericho, Gideon, David and Goliath, the fall of Jerusalem), the armies of the kingdoms (pairs with Kingdoms)").
 * Read by src/components/battles-view.tsx.
 *
 * Battles and sieges from Genesis 14 to Masada, one entry each: when (hedged), where (an OpenBible id in
 * public/places/index.json when the place is known; the map takes its coordinates from there, never from here), the
 * sides, the text's account, the outcome, the evidence outside the Bible, and the verses. Then weapons and armies, and
 * war in the text and the traditions, including the hard texts, presented soberly and attributed.
 *
 * A reference is a short string like covenants.ts: "jos 6:20", "1ma 3:56", "q 2:190" for the Qur'an. Book ids are the
 * site's own. Every reference was checked against the KJV (1 Maccabees from the KJV Apocrypha; Pickthall for the
 * Qur'an) on disk on Nov 30 with a throwaway script, and every quotation in double quotes against the verses it cites.
 * Troop numbers are given as the text gives them. Views are attributed and never ranked.
 */
import { readHref, type BookRef } from "./catalog";

export type Ref = string;
/** A line of text with the passages it leans on. */
export type Line = { t: string; refs?: Ref[] };
export type View = { who: string; t: string; refs?: Ref[] };

/* ---------------- references ---------------- */

const ABBR: Record<string, string> = {
  gen: "Gen", exo: "Ex", num: "Num", deu: "Deut", jos: "Josh", jdg: "Judg", "1sa": "1 Sam", "2sa": "2 Sam", "1ki": "1 Kgs",
  "2ki": "2 Kgs", "1ch": "1 Chr", "2ch": "2 Chr", ezr: "Ezra", neh: "Neh", est: "Esth", job: "Job", psa: "Ps", pro: "Prov", ecc: "Eccl", isa: "Isa",
  jer: "Jer", lam: "Lam", ezk: "Ezek", hos: "Hos", jol: "Joel", mic: "Mic", hab: "Hab", zec: "Zech", mat: "Matt", mrk: "Mark",
  luk: "Luke", act: "Acts", rom: "Rom", "2co": "2 Cor", eph: "Eph", "1th": "1 Thess", rev: "Rev", "1ma": "1 Macc", q: "Qur'an",
};

export type Parsed = { book: string; work: "bible" | "quran"; chapter: number; verse?: number; endChapter?: number; endVerse?: number };

/** "jos 10:9-14" → its parts. Throws on a malformed reference or an unknown book id, so a typo fails the check script. */
export function parseRef(ref: Ref): Parsed {
  const m = /^([0-9a-z]+) (\d+)(?::(\d+))?(?:-(\d+)(?::(\d+))?)?$/.exec(ref);
  if (!m) throw new Error(`battles: malformed reference "${ref}"`);
  if (!ABBR[m[1]]) throw new Error(`battles: unknown book id "${m[1]}" in "${ref}"`);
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

/** "Josh 10:9-14", "Qur'an 2:190". */
export function refLabel(ref: Ref): string {
  parseRef(ref);
  const [b, rest] = ref.split(" ");
  return `${ABBR[b]} ${rest}`;
}

/** The reader's address for a reference (the chapter, at its first verse). */
export function refHref(ref: Ref): string {
  const p = parseRef(ref);
  const r: BookRef = { work: p.work, book: p.book, chapter: p.chapter };
  return readHref(r, undefined, p.verse ? String(p.verse) : undefined);
}

/* ---------------- eras and sides ---------------- */

export type Era = "conquest" | "judges" | "kingdom" | "divided" | "empires" | "second";
export const ERAS: { id: Era; label: string; when: string }[] = [
  { id: "conquest", label: "Abraham to Joshua", when: "Genesis to Joshua; dates debated" },
  { id: "judges", label: "The judges", when: "Judges and 1 Samuel 1-7; roughly 1200-1050 BCE" },
  { id: "kingdom", label: "Saul, David and the united kingdom", when: "about 1025-930 BCE" },
  { id: "divided", label: "Israel and Judah", when: "about 930-750 BCE" },
  { id: "empires", label: "Assyria and Babylon", when: "about 750-586 BCE" },
  { id: "second", label: "The Second Temple age", when: "Maccabees to Masada, 167 BCE to 74 CE" },
];

export type Party =
  | "israel"
  | "judah"
  | "benjamin"
  | "ephraim"
  | "eastkings"
  | "canaan"
  | "amalek"
  | "midian"
  | "moab"
  | "ammon"
  | "edom"
  | "philistia"
  | "aram"
  | "egypt"
  | "cush"
  | "assyria"
  | "babylon"
  | "gog"
  | "seleucids"
  | "rome";

/** Kingdom: the name of its profile on the Kingdoms page, when there is one. */
export const PARTIES: Record<Party, { label: string; kingdom?: string }> = {
  israel: { label: "Israel" },
  judah: { label: "Judah and the Judeans" },
  benjamin: { label: "Benjamin" },
  ephraim: { label: "Ephraim" },
  eastkings: { label: "Four kings from the east" },
  canaan: { label: "Canaanite and Amorite kings", kingdom: "The Canaanite city-states" },
  amalek: { label: "Amalek" },
  midian: { label: "Midian and the people of the east" },
  moab: { label: "Moab", kingdom: "Moab, Ammon and Edom" },
  ammon: { label: "Ammon", kingdom: "Moab, Ammon and Edom" },
  edom: { label: "Edom", kingdom: "Moab, Ammon and Edom" },
  philistia: { label: "The Philistines", kingdom: "Philistia" },
  aram: { label: "Aram (Syria)", kingdom: "Aram-Damascus" },
  egypt: { label: "Egypt", kingdom: "Egypt: the New Kingdom; Egypt: the later dynasties" },
  cush: { label: "Zerah the Ethiopian" },
  assyria: { label: "Assyria", kingdom: "Assyria" },
  babylon: { label: "Babylon", kingdom: "Babylon" },
  gog: { label: "Gog of the land of Magog" },
  seleucids: { label: "The Seleucid kings", kingdom: "The Seleucids" },
  rome: { label: "Rome", kingdom: "Rome" },
};

/* ---------------- the battles ---------------- */

export type Kind = "battle" | "siege" | "campaign" | "prophecy";

export type Battle = {
  id: string;
  n: string;
  /** A few words for the timeline. */
  s: string;
  era: Era;
  kind: Kind;
  /** Approximate year for the timeline (negative = BCE); left out where no date can fairly be given. */
  year?: number;
  /** The date in words, hedged. */
  date: string;
  /** OpenBible id (public/places/index.json) for the map dot, when the place is known. */
  place?: string;
  where: string;
  /** The side the text follows, and the other side. */
  a: Party[];
  b: Party[];
  /** Commanders and forces. */
  sides: string;
  /** Numbers as the text gives them. */
  numbers?: string;
  /** The text's account, in two or three lines. */
  t: string;
  outcome: string;
  /** Evidence outside the Bible, hedged. */
  evidence: string[];
  /** The passage; the first is the main one (empty only for events the Bible does not tell). */
  refs: Ref[];
  /** The verse quoted on the card (inside one of the passages). */
  key?: Ref;
  /** People with a character profile (src/lib/characters.ts). */
  ids?: string[];
  /** Miracle ids on the Miracles page (src/lib/miracles.ts). */
  miracles?: string[];
  /** Not in the Bible: from other ancient sources. */
  outside?: true;
  prophetic?: true;
};

const NO_EVIDENCE = "No record outside the Bible is known.";

export const BATTLES: Battle[] = [
  /* ----- Abraham to Joshua ----- */
  {
    id: "kings", n: "Abram and the four kings", s: "Abram's rescue", era: "conquest", kind: "battle",
    date: "The age of the patriarchs; no date can fairly be fixed",
    place: "a4a5cce/valley-of-siddim", where: "The vale of Siddim by the Dead Sea; Abram's pursuit reaches Dan and Hobah, north of Damascus",
    a: ["israel"], b: ["eastkings"],
    sides: "Abram with his allies Aner, Eshcol and Mamre, against Chedorlaomer king of Elam, Amraphel, Arioch and Tidal, who had beaten the five kings of the plain.",
    numbers: "Abram's 318 trained servants, born in his house.",
    t: "Four kings from the east defeat Sodom and its neighbours and carry off Lot. Abram arms his household, divides his men by night and recovers everything. Melchizedek blesses him, and Abram gives him tithes but keeps nothing of Sodom's goods.",
    outcome: "Lot and the captives freed; Abram refuses the spoil.",
    evidence: ["None. Older attempts to identify Amraphel with Hammurabi are now generally abandoned; Chedorlaomer has the form of an Elamite name (Kudur-), but no such king is known."],
    refs: ["gen 14:1-24", "gen 14:14-16"], key: "gen 14:14", ids: ["abraham", "lot", "melchizedek"],
  },
  {
    id: "red-sea", n: "Pharaoh's chariots at the Red Sea", s: "Red Sea", era: "conquest", kind: "battle",
    date: "The exodus: placed in the 1400s or the 1200s BCE by different readings, and not dated at all by others",
    place: "a3d18b2/red-sea-1", where: "The sea (Hebrew yam suf, \"sea of reeds\"); which water is meant is debated",
    a: ["israel"], b: ["egypt"],
    sides: "Pharaoh with his chariots and horsemen, against Israel on foot, led by Moses. Israel does not fight.",
    numbers: "\"Six hundred chosen chariots, and all the chariots of Egypt\".",
    t: "Israel is trapped between the army and the sea. Moses says, \"The LORD shall fight for you, and ye shall hold your peace.\" The sea parts, the chariot wheels come off, and the waters return.",
    outcome: "Pharaoh's army drowned; Israel sings \"The LORD is a man of war\".",
    evidence: [NO_EVIDENCE + " No Egyptian text mentions the event; the Merneptah Stele (about 1208 BCE) is the first mention of \"Israel\" outside the Bible, as a people in Canaan."],
    refs: ["exo 14:5-31", "exo 14:7", "exo 14:14", "exo 15:3-4"], key: "exo 14:14", ids: ["moses", "aaron", "miriam"], miracles: ["red-sea"],
  },
  {
    id: "rephidim", n: "Amalek at Rephidim", s: "Rephidim", era: "conquest", kind: "battle",
    date: "The wilderness years (dated as the exodus is)",
    place: "a05ebb7/rephidim", where: "Rephidim, in the wilderness on the way to Sinai",
    a: ["israel"], b: ["amalek"],
    sides: "Joshua leads the fighting; Moses holds up the rod of God on the hill with Aaron and Hur, against Amalek.",
    t: "When Moses' hands are raised Israel prevails; when they drop, Amalek prevails, so Aaron and Hur hold them up until sunset. Moses builds an altar and names it Jehovah-nissi (Hebrew for the LORD is my banner). Deuteronomy remembers that Amalek struck the weak at the rear.",
    outcome: "Amalek defeated; \"the LORD will have war with Amalek from generation to generation\".",
    evidence: [NO_EVIDENCE],
    refs: ["exo 17:8-16", "deu 25:17-19"], key: "exo 17:11", ids: ["moses", "joshua", "aaron"],
  },
  {
    id: "arad", n: "Arad and Hormah", s: "Arad", era: "conquest", kind: "battle",
    date: "The end of the wilderness years",
    place: "abc358b/arad-1", where: "The Negev, around Arad; the place was called Hormah",
    a: ["israel"], b: ["canaan"],
    sides: "Israel against King Arad the Canaanite. An earlier attempt to go up without Moses and the ark had been beaten back to Hormah.",
    t: "The king of Arad takes some Israelites captive. Israel vows that if God gives the people into their hand they will \"utterly destroy\" their cities, and the place is named Hormah, from the same root as herem.",
    outcome: "The Canaanites defeated; the name Hormah, \"devoted to destruction\".",
    evidence: ["Tel Arad, the usual identification, has a large Early Bronze city and Judean fortresses of the kingdom period, but its excavators (Aharoni, then Herzog) found no Late Bronze town. Some suggest Arad here names a region, or a different site."],
    refs: ["num 21:1-3", "num 14:44-45"], key: "num 21:3",
  },
  {
    id: "sihon", n: "Sihon at Jahaz", s: "Sihon", era: "conquest", kind: "battle",
    date: "The end of the wilderness years",
    place: "ad9b1cd/jahaz", where: "Jahaz, east of the Jordan; Sihon's city was Heshbon",
    a: ["israel"], b: ["canaan"],
    sides: "Israel under Moses against Sihon king of the Amorites.",
    t: "Israel asks to pass along the king's highway, touching no field or well. Sihon refuses and attacks. Israel takes his land from the Arnon to the Jabbok; Deuteronomy says Moses first sent \"words of peace\".",
    outcome: "Sihon killed; his land taken. The victory is sung in Num 21:27-30 and remembered in the Psalms.",
    evidence: ["Tell Hesban, usually taken to be Heshbon, shows little or no occupation in the Late Bronze Age; whether the biblical Heshbon of this time lay elsewhere is debated."],
    refs: ["num 21:21-31", "deu 2:26-36", "psa 136:17-20"], key: "num 21:24", ids: ["moses"],
  },
  {
    id: "og", n: "Og at Edrei", s: "Og", era: "conquest", kind: "battle",
    date: "The end of the wilderness years",
    place: "aaa6f7a/edrei-1", where: "Edrei in Bashan, east of the sea of Galilee",
    a: ["israel"], b: ["canaan"],
    sides: "Israel under Moses against Og king of Bashan, the last \"of the remnant of giants\".",
    numbers: "Sixty walled cities taken.",
    t: "\"Fear him not: for I have delivered him into thy hand.\" Og's iron bedstead, nine cubits long, is said to be still at Rabbah of Ammon.",
    outcome: "Og killed; Bashan given to the half tribe of Manasseh.",
    evidence: [NO_EVIDENCE + " Daraa in southern Syria is the usual identification of Edrei."],
    refs: ["num 21:33-35", "deu 3:1-11"], key: "num 21:34", ids: ["moses"],
  },
  {
    id: "jericho", n: "Jericho", s: "Jericho", era: "conquest", kind: "siege",
    date: "The conquest: about 1400 BCE on one reading of 1 Kgs 6:1, the 1200s on another; many scholars doubt a single conquest",
    place: "a231f80/jericho-1", where: "Jericho, by the Jordan",
    a: ["israel"], b: ["canaan"],
    sides: "Israel under Joshua, with seven priests carrying rams' horns (shofarot) before the ark, against the king of Jericho. Before it, the \"captain of the host of the LORD\" meets Joshua and takes neither side as Joshua puts the question.",
    t: "Six days the army circles the shut city once; on the seventh, seven times. At the long blast and the shout \"the wall fell down flat\". The city is put under herem; Rahab and her household, who hid the spies, are spared.",
    outcome: "The city destroyed and cursed; Achan's taking of devoted things leads to the defeat at Ai.",
    evidence: [
      "John Garstang (1930s) dated a fallen wall to about 1400 BCE. Kathleen Kenyon (1950s) redated that destruction to about 1550 BCE and found little or nothing of a city in the late 1200s; most archaeologists follow her. Bryant Wood (1990) argued again for about 1400. Erosion of the mound complicates every reading.",
    ],
    refs: ["jos 6:1-27", "jos 5:13-15", "jos 6:20", "jos 2:1-21"], key: "jos 6:20", ids: ["joshua", "rahab"], miracles: ["jericho"],
  },
  {
    id: "ai", n: "Ai", s: "Ai", era: "conquest", kind: "battle",
    date: "The conquest (dated as Jericho is)",
    place: "a7e13e1/ai-1", where: "Ai, east of Bethel",
    a: ["israel"], b: ["canaan"],
    sides: "Israel under Joshua against the king of Ai and the men of Bethel.",
    numbers: "First attack: about three thousand men, thirty-six killed. Second: thirty thousand chosen (8:3), with an ambush of about five thousand (8:12). Twelve thousand of Ai fall.",
    t: "The first attack fails because Achan took devoted things from Jericho. The second uses an ambush behind the city and a feigned retreat; Joshua holds out his spear until the city is taken.",
    outcome: "Ai burned and made \"an heap for ever\".",
    evidence: [
      "The usual site, et-Tell (Ai means \"the ruin\"), was excavated by Judith Marquet-Krause and Joseph Callaway: a large Early Bronze city, then nothing from about 2400 to 1200 BCE. Some take the story as explaining the old ruin; others look for another site, such as Khirbet el-Maqatir (Bryant Wood's team).",
    ],
    refs: ["jos 7:2-5", "jos 8:1-29"], key: "jos 8:1", ids: ["joshua"],
  },
  {
    id: "beth-horon", n: "The five kings at Gibeon and Beth-horon", s: "Gibeon, Beth-horon", era: "conquest", kind: "battle",
    date: "The conquest (dated as Jericho is)",
    place: "a75b45e/beth-horon", where: "From Gibeon down the ascent of Beth-horon to Azekah and Makkedah",
    a: ["israel"], b: ["canaan"],
    sides: "Joshua, marching all night from Gilgal, against Adoni-zedek king of Jerusalem and the kings of Hebron, Jarmuth, Lachish and Eglon, who were besieging Gibeon for its treaty with Israel.",
    t: "Israel defends its new treaty partner. The kings flee down the pass; \"they were more which died with hailstones than they whom the children of Israel slew with the sword\". Joshua asks the sun to stand still, citing the book of Jasher.",
    outcome: "The five kings caught in a cave at Makkedah and killed; a campaign through the southern cities follows.",
    evidence: [
      "The Amarna letters (1300s BCE) include letters from Abdi-Heba, king of Jerusalem, asking Pharaoh for help against the 'Apiru. They show city-kings like these, but any link to Joshua's story is debated.",
    ],
    refs: ["jos 10:1-27", "jos 10:11", "jos 10:12-14", "jos 9:3-15"], key: "jos 10:11", ids: ["joshua"], miracles: ["hail", "sun"],
  },
  {
    id: "merom", n: "The waters of Merom and Hazor", s: "Merom", era: "conquest", kind: "battle",
    date: "The conquest (dated as Jericho is)",
    place: "a6ee047/waters-of-merom", where: "The waters of Merom, in Galilee (the site is uncertain); then Hazor",
    a: ["israel"], b: ["canaan"],
    sides: "Joshua against Jabin king of Hazor and the northern kings, \"as the sand that is upon the sea shore in multitude, with horses and chariots very many\".",
    t: "A sudden attack at the waters. Israel is told to hamstring (\"hough\") the horses and burn the chariots. Of the northern cities, only Hazor is burned.",
    outcome: "The northern coalition broken; Hazor burned.",
    evidence: [
      "Hazor's great Late Bronze city ended in a fierce fire in the 1200s BCE. Yigael Yadin and Amnon Ben-Tor attribute it to the Israelites; others suggest Egyptians, Sea Peoples or a local revolt. Judges 4 also names a Jabin of Hazor, a tension readers discuss.",
    ],
    refs: ["jos 11:1-15", "jos 11:6", "jos 11:13"], key: "jos 11:6", ids: ["joshua"],
  },

  /* ----- the judges ----- */
  {
    id: "kishon", n: "Deborah and Barak at the Kishon", s: "Kishon", era: "judges", kind: "battle",
    date: "The judges, perhaps the 1100s BCE (approximate)",
    place: "a5a6458/kishon", where: "Mount Tabor and the river Kishon, in the Jezreel valley",
    a: ["israel"], b: ["canaan"],
    sides: "Deborah the prophetess and Barak with men of Naphtali and Zebulun, against Sisera, captain of Jabin's army.",
    numbers: "Ten thousand with Barak; Sisera's \"nine hundred chariots of iron\".",
    t: "Barak will go only if Deborah goes with him; she says the honour will go to a woman. Barak comes down from Tabor and Sisera's army breaks. Sisera flees on foot and is killed by Jael with a tent peg.",
    outcome: "Jabin's power broken. Deborah's song: \"the stars in their courses fought against Sisera\", and \"the river of Kishon swept them away\".",
    evidence: [NO_EVIDENCE + " Many scholars count the Song of Deborah (Judges 5) among the oldest poems in the Bible."],
    refs: ["jdg 4:1-24", "jdg 4:3", "jdg 5:19-21"], key: "jdg 5:20", ids: ["deborah"],
  },
  {
    id: "gideon", n: "Gideon at the hill of Moreh", s: "Gideon", era: "judges", kind: "battle",
    date: "The judges (approximate)",
    place: "a772880/moreh-2", where: "The well of Harod and the hill of Moreh, in the Jezreel valley",
    a: ["israel"], b: ["midian", "amalek"],
    sides: "Gideon against the Midianites, the Amalekites and \"the children of the east\", with their camels \"without number\".",
    numbers: "Thirty-two thousand reduced to ten thousand, then to three hundred who lapped the water. Of the enemy, 120,000 \"that drew sword\" fall; fifteen thousand remain.",
    t: "God cuts the army down \"lest Israel vaunt themselves against me, saying, Mine own hand hath saved me\". At night the three hundred blow trumpets, break pitchers to show torches, and cry \"The sword of the LORD, and of Gideon\"; the camp turns on itself and flees.",
    outcome: "Midian routed; Oreb and Zeeb, then Zebah and Zalmunna, killed. Gideon refuses to be king.",
    evidence: [NO_EVIDENCE + " Camels as war animals this early are debated; domesticated camels are well attested in the region only from about the 900s BCE."],
    refs: ["jdg 7:1-25", "jdg 7:2", "jdg 7:20-22", "jdg 8:10", "jdg 8:22-23"], key: "jdg 7:2", ids: ["gideon"],
  },
  {
    id: "jephthah", n: "Jephthah against Ammon", s: "Jephthah", era: "judges", kind: "battle",
    date: "The judges (approximate)",
    place: "a0f8af9/mizpah-1", where: "From Mizpeh of Gilead into Ammon's cities (the site of Mizpeh is uncertain)",
    a: ["israel"], b: ["ammon"],
    sides: "Jephthah the Gileadite against the king of Ammon; afterwards against the men of Ephraim.",
    numbers: "Twenty cities taken; afterwards 42,000 of Ephraim killed at the fords.",
    t: "Jephthah first sends messengers with a history of the land and appeals: \"the LORD the Judge be judge this day\". Then he vows a burnt offering of whatever comes out of his door, and his daughter comes out. Ephraim quarrels with him; at the Jordan fords those who say \"Sibboleth\" for \"Shibboleth\" are killed.",
    outcome: "Ammon subdued; the vow and its cost; civil killing at the fords.",
    evidence: [NO_EVIDENCE],
    refs: ["jdg 11:12-33", "jdg 11:27", "jdg 11:30-40", "jdg 12:1-6"], key: "jdg 11:27",
  },
  {
    id: "lehi", n: "Samson at Lehi", s: "Samson", era: "judges", kind: "battle",
    date: "The judges (approximate)",
    place: "aeeaca0/lehi", where: "Lehi, in Judah (the site is uncertain)",
    a: ["israel"], b: ["philistia"],
    sides: "Samson alone, handed over bound by three thousand men of Judah, against the Philistines.",
    numbers: "A thousand killed with a jawbone.",
    t: "A cycle of private revenge: the burned fields, the killing of his wife, and Samson's \"as they did unto me, so have I done unto them\". The ropes melt \"as flax that was burnt with fire\" and he kills with the fresh jawbone of an ass.",
    outcome: "No lasting change: Samson \"shall begin to deliver Israel\", and dies pulling down Dagon's house.",
    evidence: [NO_EVIDENCE],
    refs: ["jdg 15:9-17", "jdg 15:11", "jdg 13:5", "jdg 16:30"], key: "jdg 15:11", ids: ["samson"], miracles: ["jawbone", "dagon-temple"],
  },
  {
    id: "gibeah", n: "Gibeah: the war against Benjamin", s: "Gibeah", era: "judges", kind: "battle",
    date: "The judges (the story is set early, soon after Joshua's generation)",
    place: "ac24f5f/gibeah-1", where: "Gibeah of Benjamin, north of Jerusalem",
    a: ["israel"], b: ["benjamin"],
    sides: "The other tribes, gathered at Mizpeh, against Benjamin, which refused to hand over the men of Gibeah who abused and killed the Levite's concubine.",
    numbers: "Benjamin: 26,000 and seven hundred left-handed slingers of Gibeah. Israel: 400,000. Israel loses 22,000 and then 18,000; Benjamin loses 25,100; six hundred escape to the rock Rimmon.",
    t: "A civil war. Twice Israel is beaten; the third time an ambush sets Gibeah alight and Benjamin breaks. The tribes then grieve that a tribe is nearly lost and find wives for the survivors by violence again.",
    outcome: "Benjamin almost destroyed. The book ends: \"In those days there was no king in Israel\".",
    evidence: [NO_EVIDENCE + " Tell el-Ful is the usual identification of Gibeah."],
    refs: ["jdg 20:1-48", "jdg 20:15-17", "jdg 20:35", "jdg 21:25"], key: "jdg 21:25",
  },
  {
    id: "aphek", n: "Aphek: the ark taken", s: "Aphek, the ark", era: "judges", kind: "battle",
    date: "About 1050 BCE (approximate)",
    place: "a7b2e63/aphek-2", where: "The Philistines at Aphek; Israel at Eben-ezer (often taken to be Izbet Sartah)",
    a: ["israel"], b: ["philistia"],
    sides: "Israel, with Hophni and Phinehas, Eli's sons, bringing the ark from Shiloh, against the Philistines.",
    numbers: "About four thousand killed in the first battle, thirty thousand footmen in the second.",
    t: "After a defeat the elders send for the ark, \"that... it may save us\". The Philistines fear it but fight harder. The ark is taken, Eli's sons die, Eli falls when he hears, and his daughter-in-law names her son Ichabod: \"The glory is departed from Israel\".",
    outcome: "Defeat; the ark in Philistine hands for seven months.",
    evidence: [
      "Many archaeologists date a destruction at Shiloh to about this time (Danish excavations, then Israel Finkelstein), and Jeremiah and Psalm 78 remember Shiloh's fall; whether the two are connected is debated.",
    ],
    refs: ["1sa 4:1-22", "1sa 4:3", "psa 78:60-61", "jer 7:12"], key: "1sa 4:3", ids: ["eli", "samuel"], miracles: ["dagon-falls"],
  },
  {
    id: "mizpah", n: "Mizpah: the Philistines routed", s: "Mizpah", era: "judges", kind: "battle",
    date: "Samuel's judgeship, after about 1050 BCE (approximate)",
    place: "a736f6c/mizpah-3", where: "Mizpeh in Benjamin (usually Tell en-Nasbeh), and the pursuit to Beth-car",
    a: ["israel"], b: ["philistia"],
    sides: "Israel, gathered by Samuel to fast and confess, against the Philistine lords who came up against them.",
    t: "While Samuel offers a lamb, \"the LORD thundered with a great thunder\" and the Philistines are thrown into confusion. Samuel sets up a stone, Eben-ezer: \"Hitherto hath the LORD helped us.\"",
    outcome: "The Philistines subdued in Samuel's days, by this account; later chapters show them strong again.",
    evidence: [NO_EVIDENCE],
    refs: ["1sa 7:7-14", "1sa 7:10", "1sa 7:12"], key: "1sa 7:12", ids: ["samuel"], miracles: ["mizpeh-thunder"],
  },

  /* ----- Saul, David and the united kingdom ----- */
  {
    id: "jabesh", n: "Jabesh-gilead rescued", s: "Jabesh-gilead", era: "kingdom", kind: "siege", year: -1025,
    date: "Early in Saul's reign, about 1025 BCE (approximate; Saul's dates are uncertain)",
    place: "af92088/jabesh-gilead", where: "Jabesh-gilead, east of the Jordan",
    a: ["israel"], b: ["ammon"],
    sides: "Saul against Nahash the Ammonite, besieging Jabesh-gilead.",
    numbers: "Israel 300,000 and Judah 30,000, as the text numbers them at Bezek.",
    t: "Nahash offers peace if he may thrust out every man's right eye. Saul cuts up a yoke of oxen and sends the pieces through Israel; he attacks in three companies at the morning watch.",
    outcome: "The city saved; Saul's kingship renewed at Gilgal. Jabesh later rescues his body.",
    evidence: [
      "A longer passage about Nahash, found in a Dead Sea Scrolls copy of Samuel (4QSam-a) and known to Josephus, sits before this chapter; some modern translations (the NRSV, for one) include it.",
    ],
    refs: ["1sa 11:1-15", "1sa 31:11-13"], key: "1sa 11:11", ids: ["saul", "samuel"],
  },
  {
    id: "michmash", n: "Michmash: Jonathan and his armourbearer", s: "Michmash", era: "kingdom", kind: "battle", year: -1020,
    date: "Saul's reign (approximate)",
    place: "adea06c/michmash", where: "The pass of Michmash, between the crags Bozez and Seneh",
    a: ["israel"], b: ["philistia"],
    sides: "Jonathan and his armourbearer, then Saul's men, against a Philistine garrison and army.",
    numbers: "Philistines: \"thirty thousand chariots, and six thousand horsemen\" (the Greek and Syriac have three thousand chariots); Saul about six hundred men.",
    t: "With no smith in Israel, only Saul and Jonathan carry sword and spear. Jonathan climbs to the garrison: \"there is no restraint to the LORD to save by many or by few.\" The two kill about twenty; an earthquake and panic follow.",
    outcome: "The Philistines routed; Saul's rash oath nearly costs Jonathan his life.",
    evidence: [NO_EVIDENCE + " The rock-walled wadi (Wadi es-Suweinit) fits the description of the crags."],
    refs: ["1sa 13:5", "1sa 13:15-22", "1sa 14:1-23", "1sa 14:6", "1sa 14:24-45"], key: "1sa 14:6", ids: ["jonathan", "saul"],
  },
  {
    id: "amalek-saul", n: "Saul against Amalek", s: "Saul and Amalek", era: "kingdom", kind: "campaign", year: -1015,
    date: "Saul's reign (approximate)",
    where: "From Havilah to Shur, in the south; Saul gathered the army at Telaim",
    a: ["israel"], b: ["amalek"],
    sides: "Saul against Agag king of the Amalekites; the Kenites warned to leave first.",
    numbers: "200,000 footmen and ten thousand men of Judah.",
    t: "Samuel gives the command of herem against Amalek. Saul spares Agag and the best of the flocks. Samuel: \"to obey is better than sacrifice\"; he kills Agag himself, and Saul is rejected as king.",
    outcome: "Amalek defeated; Saul rejected. Amalekites appear again soon after (1 Sam 30).",
    evidence: [NO_EVIDENCE],
    refs: ["1sa 15:1-35", "1sa 15:3", "1sa 15:6", "1sa 15:22"], key: "1sa 15:22", ids: ["saul", "samuel"],
  },
  {
    id: "elah", n: "The valley of Elah: David and Goliath", s: "Elah", era: "kingdom", kind: "battle", year: -1012,
    date: "Late in Saul's reign (approximate)",
    place: "ab183f8/valley-of-elah", where: "The valley of Elah, between Shochoh and Azekah",
    a: ["israel"], b: ["philistia"],
    sides: "Saul's army against the Philistines. Their champion, Goliath of Gath, offers single combat; David, a shepherd boy bringing food, takes it up.",
    numbers: "Goliath \"six cubits and a span\" tall (four cubits and a span in the Greek, a Dead Sea Scrolls copy of Samuel and Josephus).",
    t: "David refuses Saul's armour: \"I cannot go with these\". He takes his staff, five smooth stones and his sling: \"the battle is the LORD's\". The stone sinks into Goliath's forehead, and David cuts off his head with Goliath's own sword.",
    outcome: "The Philistines flee to Gath and Ekron; David's rise begins.",
    evidence: [
      "Khirbet Qeiyafa, a fortified town above the valley with a casemate wall and two gates, was dated by its excavators (Yosef Garfinkel and Saar Ganor) to about 1000 BCE; who built it is debated.",
      "At Tell es-Safi (Gath) a 10th or 9th century potsherd bears two names, ALWT and WLT, that its excavators compare with the name Goliath; it is not about Goliath himself.",
      "2 Sam 21:19 says Elhanan of Bethlehem killed \"the brother of\" Goliath; the words in italics are the KJV's addition, following 1 Chr 20:5. How the two accounts relate is debated.",
    ],
    refs: ["1sa 17:1-54", "1sa 17:4-7", "1sa 17:38-40", "1sa 17:45-47", "2sa 21:19", "1ch 20:5"], key: "1sa 17:45", ids: ["david", "goliath", "saul"],
  },
  {
    id: "ziklag", n: "Ziklag: David pursues the Amalekites", s: "Ziklag", era: "kingdom", kind: "battle", year: -1010,
    date: "Just before Saul's death (approximate)",
    place: "a0ed7ff/ziklag", where: "Ziklag, and the pursuit past the brook Besor",
    a: ["israel"], b: ["amalek"],
    sides: "David and his six hundred against an Amalekite raiding band.",
    t: "Amalekites burn Ziklag and carry off the women and children. David's men speak of stoning him; he \"encouraged himself in the LORD\". Two hundred too tired to cross the Besor stay with the baggage.",
    outcome: "Everything recovered. David rules that those who stayed with the stuff share alike: a statute in Israel.",
    evidence: [NO_EVIDENCE],
    refs: ["1sa 30:1-25", "1sa 30:6", "1sa 30:24-25"], key: "1sa 30:24", ids: ["david"],
  },
  {
    id: "gilboa", n: "Mount Gilboa: the death of Saul", s: "Gilboa", era: "kingdom", kind: "battle", year: -1010,
    date: "About 1010 BCE (approximate)",
    place: "acf57c5/mount-gilboa", where: "Mount Gilboa, above the Jezreel valley; the Philistines camped at Shunem",
    a: ["israel"], b: ["philistia"],
    sides: "Saul and his sons against the Philistine lords; David is sent away from their army.",
    t: "The archers find Saul; Jonathan and two other sons are killed. Saul asks his armourbearer to kill him, and falls on his own sword. The Philistines hang the bodies on the wall of Beth-shan; the men of Jabesh-gilead take them down.",
    outcome: "Saul dead; David's lament: \"How are the mighty fallen\".",
    evidence: [
      NO_EVIDENCE + " An Amalekite tells David a different story (2 Sam 1), claiming he killed Saul; many readers take it as a lie told for reward.",
    ],
    refs: ["1sa 31:1-13", "2sa 1:1-27", "2sa 1:19", "1ch 10:1-14"], key: "2sa 1:19", ids: ["saul", "jonathan", "david"],
  },
  {
    id: "gibeon-pool", n: "The pool of Gibeon: Abner and Joab", s: "Pool of Gibeon", era: "kingdom", kind: "battle", year: -1008,
    date: "The years of rival kings after Saul (approximate)",
    place: "aede336/gibeon", where: "By the pool of Gibeon",
    a: ["judah"], b: ["israel"],
    sides: "David's men under Joab against Ish-bosheth's men under Abner.",
    numbers: "Twelve and twelve in the contest; David's side loses nineteen and Asahel, Abner's three hundred and sixty.",
    t: "Twelve young men from each side \"play\" before the leaders and all twenty-four die together. Battle follows. Abner kills Asahel, who will not stop chasing him, and calls out: \"Shall the sword devour for ever?\"",
    outcome: "A truce at evening; \"long war between the house of Saul and the house of David\".",
    evidence: [
      "At el-Jib (Gibeon) James Pritchard (1956-1962) excavated a great rock-cut pool, about 11-12 metres across, with a stair spiralling down, and jar handles stamped with the name gb'n. Whether it is the pool of this story is a guess.",
    ],
    refs: ["2sa 2:12-32", "2sa 2:26", "2sa 3:1"], key: "2sa 2:26", ids: ["david"],
  },
  {
    id: "jerusalem-david", n: "David takes Jerusalem", s: "Jerusalem taken", era: "kingdom", kind: "siege", year: -1003,
    date: "About 1000 BCE (approximate)",
    place: "a15257a/jerusalem", where: "Jerusalem: the stronghold of Zion",
    a: ["israel"], b: ["canaan"],
    sides: "David and his men against the Jebusites. Chronicles says Joab went up first and so became chief.",
    t: "The Jebusites taunt that \"the blind and the lame\" could keep David out. David takes the stronghold of Zion; his men go up by \"the gutter\" (Hebrew tsinnor, perhaps a water shaft). It becomes the city of David.",
    outcome: "Jerusalem made David's capital.",
    evidence: [
      "Warren's Shaft was long identified as the tsinnor; Ronny Reich and Eli Shukron's work showed it was not usable as a shaft in the Bronze Age, though a fortified spring system of that age exists. Large stone structures in the City of David are dated by some (Eilat Mazar) to David's time and by others later.",
    ],
    refs: ["2sa 5:6-10", "1ch 11:4-9"], key: "2sa 5:7", ids: ["david"],
  },
  {
    id: "rephaim", n: "Baal-perazim and the valley of Rephaim", s: "Rephaim", era: "kingdom", kind: "battle", year: -1002,
    date: "Early in David's reign (approximate)",
    place: "a7559e6/valley-of-rephaim", where: "The valley of Rephaim, south-west of Jerusalem",
    a: ["israel"], b: ["philistia"],
    sides: "David against the Philistines, who come up twice when they hear he is king.",
    t: "Each time David asks the LORD. The first: \"The LORD hath broken forth upon mine enemies\" (Baal-perazim). The second: wait for \"the sound of a going in the tops of the mulberry trees\", then attack from behind.",
    outcome: "The Philistines driven back from Geba to Gazer; their idols left behind and burned.",
    evidence: [NO_EVIDENCE],
    refs: ["2sa 5:17-25", "1ch 14:8-17", "isa 28:21"], key: "2sa 5:24", ids: ["david"],
  },
  {
    id: "david-wars", n: "David's wars", s: "David's wars", era: "kingdom", kind: "campaign", year: -995,
    date: "David's reign, about 1000-970 BCE (approximate)",
    where: "Philistia, Moab, Zobah and Damascus in Syria, and Edom (the valley of salt)",
    a: ["israel"], b: ["philistia", "moab", "aram", "edom"],
    sides: "David, with Joab and Abishai, against Hadadezer king of Zobah, the Syrians of Damascus, Moab and Edom.",
    numbers: "From Hadadezer a thousand chariots, seven hundred horsemen and twenty thousand footmen taken; 22,000 Syrians killed; 18,000 in the valley of salt.",
    t: "A summary of conquests. David hamstrings the chariot horses but keeps a hundred chariots. The treatment of Moab is told plainly: two lines measured for death and one to keep alive.",
    outcome: "Garrisons in Damascus and Edom; tribute brought to Jerusalem. \"The LORD preserved David whithersoever he went.\"",
    evidence: [
      "The Tel Dan Stele (found 1993-1994), an Aramaic inscription of the 800s BCE, probably by Hazael of Damascus, speaks of the \"house of David\" (bytdwd). Most scholars read it as the earliest mention of David's dynasty outside the Bible. Nothing outside the Bible describes his wars.",
    ],
    refs: ["2sa 8:1-14", "2sa 8:2", "2sa 8:4", "1ch 18:1-13"], key: "2sa 8:14", ids: ["david"],
  },
  {
    id: "rabbah", n: "Ammon and the siege of Rabbah", s: "Rabbah", era: "kingdom", kind: "siege", year: -990,
    date: "David's reign (approximate)",
    place: "ae067b5/rabbah-1", where: "Medeba, then Rabbah of the Ammonites (modern Amman)",
    a: ["israel"], b: ["ammon", "aram"],
    sides: "Joab and Abishai against Hanun of Ammon and the Syrians he hired.",
    numbers: "The men of seven hundred chariots and forty thousand horsemen of Syria killed (Chronicles: seven thousand who fought in chariots and forty thousand footmen).",
    t: "Hanun shames David's envoys, shaving half their beards. Joab, caught between two armies, splits his: \"be of good courage, and let us play the men for our people\". During the siege David has Uriah placed where the fighting is hardest.",
    outcome: "Rabbah taken; David wears its king's crown.",
    evidence: [NO_EVIDENCE],
    refs: ["2sa 10:1-19", "2sa 10:12", "2sa 11:14-17", "2sa 12:26-31", "1ch 19:18"], key: "2sa 10:12", ids: ["david", "bathsheba"],
  },
  {
    id: "absalom", n: "Absalom in the wood of Ephraim", s: "Absalom", era: "kingdom", kind: "battle", year: -975,
    date: "Late in David's reign (approximate)",
    place: "aa24ad4/ephraim-3", where: "The wood of Ephraim, east of the Jordan near Mahanaim (the exact place is unknown)",
    a: ["israel"], b: ["israel"],
    sides: "David's servants under Joab, Abishai and Ittai, against the army of his son Absalom under Amasa.",
    numbers: "Twenty thousand killed; \"the wood devoured more people that day than the sword devoured\".",
    t: "David asks his captains to \"deal gently\" with the young man. Absalom's head catches in an oak; Joab thrusts three darts through his heart. David weeps: \"O my son Absalom, my son, my son Absalom\".",
    outcome: "The revolt ended; David returns, grieving.",
    evidence: [NO_EVIDENCE],
    refs: ["2sa 18:1-33", "2sa 18:5", "2sa 18:8", "2sa 18:33"], key: "2sa 18:33", ids: ["absalom", "david"],
  },

  /* ----- Israel and Judah ----- */
  {
    id: "shishak", n: "Shishak's campaign", s: "Shishak", era: "divided", kind: "campaign", year: -925,
    date: "The fifth year of Rehoboam, about 925 BCE",
    place: "a15257a/jerusalem", where: "Judah's fortified cities and Jerusalem",
    a: ["judah"], b: ["egypt"],
    sides: "Shishak king of Egypt, with Libyans, Sukkiim and Ethiopians, against Rehoboam.",
    numbers: "Twelve hundred chariots and sixty thousand horsemen, \"and the people were without number\" (Chronicles).",
    t: "Shishak takes Judah's fenced cities and comes to Jerusalem. The princes humble themselves, and the LORD says he will not destroy them, \"Nevertheless they shall be his servants\". He carries off the treasures, and the golden shields are replaced with bronze.",
    outcome: "Tribute; Jerusalem not destroyed.",
    evidence: [
      "Shishak is generally identified with Sheshonq I, founder of the 22nd dynasty. His relief at Karnak (the Bubastite Portal) lists towns of the campaign, mostly in the Negev and the northern kingdom; Jerusalem is not among the names that can be read. A fragment of a Sheshonq stele was found at Megiddo.",
    ],
    refs: ["1ki 14:25-28", "2ch 12:1-12"], key: "1ki 14:26", ids: ["rehoboam"],
  },
  {
    id: "zemaraim", n: "Abijah and Jeroboam at Zemaraim", s: "Zemaraim", era: "divided", kind: "battle", year: -912,
    date: "About 912 BCE (approximate)",
    place: "a5a92d1/mount-zemaraim", where: "Mount Zemaraim, in the hill country of Ephraim (the site is uncertain)",
    a: ["judah"], b: ["israel"],
    sides: "Abijah king of Judah against Jeroboam king of Israel.",
    numbers: "Four hundred thousand against eight hundred thousand; five hundred thousand of Israel killed.",
    t: "Abijah speaks from the mountain: \"fight ye not against the LORD God of your fathers\". Jeroboam's ambush surrounds Judah; they cry to the LORD, the priests sound the trumpets, and Israel flees.",
    outcome: "Judah takes Bethel and other towns. Told only in Chronicles; Kings says only that there was war between them.",
    evidence: [NO_EVIDENCE],
    refs: ["2ch 13:1-20", "2ch 13:12", "1ki 15:6-7"], key: "2ch 13:12", ids: ["jeroboam"],
  },
  {
    id: "zerah", n: "Asa and Zerah at Mareshah", s: "Zerah", era: "divided", kind: "battle", year: -900,
    date: "Asa's reign, about 900 BCE (approximate)",
    place: "a5cda86/mareshah", where: "The valley of Zephathah at Mareshah, and the pursuit to Gerar",
    a: ["judah"], b: ["cush"],
    sides: "Asa king of Judah against Zerah the Ethiopian (Hebrew Cushite).",
    numbers: "Judah 300,000 and Benjamin 280,000; Zerah \"an host of a thousand thousand, and three hundred chariots\".",
    t: "Asa prays: \"it is nothing with thee to help, whether with many, or with them that have no power\". The Ethiopians flee to Gerar.",
    outcome: "Judah victorious; spoil from the cities around Gerar.",
    evidence: [NO_EVIDENCE + " Who Zerah was is debated: an Egyptian commander (some suggest under Osorkon I), a Nubian, or a chief of the Cushites of Arabia or the Negev."],
    refs: ["2ch 14:8-15", "2ch 14:11"], key: "2ch 14:11",
  },
  {
    id: "aphek-ahab", n: "Ahab against Ben-hadad: Samaria and Aphek", s: "Aphek (Ahab)", era: "divided", kind: "battle", year: -856,
    date: "Ahab's reign, about 870-850 BCE (approximate)",
    place: "a6fc60d/aphek-3", where: "First at Samaria, then at Aphek, east of the sea of Galilee",
    a: ["israel"], b: ["aram"],
    sides: "Ahab king of Israel against Ben-hadad king of Syria and thirty-two kings with him.",
    numbers: "Seven thousand of Israel; a hundred thousand Syrian footmen killed in a day, and a wall falls on 27,000 more.",
    t: "Ben-hadad demands Ahab's silver, wives and children. Ahab answers: \"Let not him that girdeth on his harness boast himself as he that putteth it off.\" The Syrians say Israel's gods are gods of the hills, so they fight on the plain, and lose again.",
    outcome: "Ahab spares Ben-hadad and makes a treaty; a prophet condemns it.",
    evidence: [
      "Many scholars think this chapter first belonged to a later reign (Jehoash's three victories over Ben-hadad son of Hazael, 2 Kgs 13:25), since Assyrian records show Ahab and Damascus as allies at Qarqar in 853.",
    ],
    refs: ["1ki 20:1-43", "1ki 20:11", "1ki 20:23", "1ki 20:28-30", "2ki 13:25"], key: "1ki 20:11", ids: ["ahab"],
  },
  {
    id: "qarqar", n: "Qarqar (not in the Bible)", s: "Qarqar", era: "divided", kind: "battle", year: -853, outside: true,
    date: "853 BCE, Shalmaneser III's sixth year",
    where: "Qarqar on the Orontes river in Syria (not in the places index, so not on the map)",
    a: ["israel", "aram"], b: ["assyria"],
    sides: "A coalition of about a dozen kings, led by Hadadezer (Adad-idri) of Damascus, Irhuleni of Hamath and \"Ahab the Israelite\", against Shalmaneser III of Assyria.",
    numbers: "The Kurkh Monolith credits Ahab with 2,000 chariots and 10,000 soldiers, the largest chariot force in the list (some scholars suspect a scribal error).",
    t: "The Bible does not mention it. Shalmaneser's monolith says he defeated the coalition and filled the Orontes with their bodies.",
    outcome: "Claimed as an Assyrian victory, but Shalmaneser fought the same coalition again in 849, 848 and 845, so many historians think it was not decisive.",
    evidence: [
      "The Kurkh Monoliths (found 1861, British Museum) are the first mention of an Israelite king in a dated record outside the Bible. Later inscriptions of the same king raise the number of enemy dead, a reminder that ancient war reports rounded and grew.",
    ],
    refs: [], ids: ["ahab"],
  },
  {
    id: "ramoth", n: "Ramoth-gilead: the death of Ahab", s: "Ramoth-gilead", era: "divided", kind: "battle", year: -852,
    date: "About 853 or 852 BCE",
    place: "a2fe63c/ramoth-gilead", where: "Ramoth-gilead, east of the Jordan",
    a: ["israel", "judah"], b: ["aram"],
    sides: "Ahab of Israel and Jehoshaphat of Judah against the king of Syria, whose captains are told to fight only with the king of Israel.",
    t: "Four hundred prophets promise victory; Micaiah sees \"all Israel scattered upon the hills, as sheep that have not a shepherd\". Ahab goes disguised, and \"a certain man drew a bow at a venture\" and hits him between the joints of the harness.",
    outcome: "Ahab dies at evening; the army scatters. Ramoth-gilead is fought over again later, where Jehoram is wounded.",
    evidence: [NO_EVIDENCE],
    refs: ["1ki 22:1-40", "1ki 22:17", "1ki 22:34-35", "2ch 18:1-34", "2ki 8:28-29"], key: "1ki 22:34", ids: ["ahab"],
  },
  {
    id: "moab", n: "Moab's revolt and Kir-hareseth", s: "Moab's revolt", era: "divided", kind: "campaign", year: -849,
    date: "About 850 BCE (approximate)",
    place: "ab55371/kir-hareseth", where: "Through the wilderness of Edom to Moab; the siege of Kir-hareseth (modern Kerak)",
    a: ["israel", "judah", "edom"], b: ["moab"],
    sides: "Jehoram of Israel, Jehoshaphat of Judah and the king of Edom against Mesha king of Moab.",
    numbers: "Mesha had paid \"an hundred thousand lambs, and an hundred thousand rams, with the wool\".",
    t: "The armies run out of water; Elisha has ditches dug, and water comes. The kings stop the wells, fell the good trees and mar the fields. At Kir-hareseth the slingers attack; Mesha offers his eldest son as a burnt offering on the wall.",
    outcome: "\"There was great indignation against Israel\": the allies withdraw. Moab stays free.",
    evidence: [
      "The Mesha Stele (about 840 BCE, found 1868 at Dhiban, now in the Louvre) is Mesha's own account: Omri and his son oppressed Moab because Chemosh was angry; Mesha took back the land, took Nebo and \"devoted\" its 7,000 people to Ashtar-Chemosh (the same word as Hebrew herem), and carried off vessels of YHWH. It does not describe this campaign, and the two accounts are hard to fit together exactly.",
    ],
    refs: ["2ki 3:4-27", "2ki 3:19", "2ki 3:25-27"], key: "2ki 3:27", ids: ["elisha"], miracles: ["ditches"],
  },
  {
    id: "berachah", n: "Jehoshaphat and the singers", s: "Berachah", era: "divided", kind: "battle", year: -850,
    date: "Jehoshaphat's reign, about 870-848 BCE (approximate)",
    place: "a2e3aa0/tekoa", where: "The wilderness of Tekoa, then the valley of Berachah",
    a: ["judah"], b: ["moab", "ammon", "edom"],
    sides: "Jehoshaphat against Moab, Ammon and the men of mount Seir.",
    t: "A prophet says, \"the battle is not yours, but God's\". Singers go out before the army praising \"the beauty of holiness\"; the invaders turn on one another, and Judah finds only bodies.",
    outcome: "Three days gathering spoil; the valley named Berachah, \"blessing\". Told only in Chronicles.",
    evidence: [NO_EVIDENCE],
    refs: ["2ch 20:1-30", "2ch 20:15", "2ch 20:21-23"], key: "2ch 20:15",
  },
  {
    id: "dothan", n: "Dothan: the Syrian army blinded", s: "Dothan", era: "divided", kind: "siege", year: -845,
    date: "Elisha's time, the 800s BCE (the kings are not named)",
    place: "ab635e4/dothan", where: "Dothan, then Samaria",
    a: ["israel"], b: ["aram"],
    sides: "The king of Syria's horses, chariots and \"a great host\" against Elisha.",
    t: "Elisha's servant sees the city surrounded; Elisha prays, and the young man sees \"horses and chariots of fire round about\". The Syrians are struck blind and led into Samaria. Elisha forbids killing them: \"wouldest thou smite those whom thou hast taken captive with thy sword and with thy bow?\"",
    outcome: "They are fed and sent home; \"the bands of Syria came no more\" for a while.",
    evidence: [NO_EVIDENCE],
    refs: ["2ki 6:8-23", "2ki 6:17", "2ki 6:22-23"], key: "2ki 6:17", ids: ["elisha"], miracles: ["chariots", "syrians-blind"],
  },
  {
    id: "samaria-siege", n: "Aram's siege of Samaria", s: "Samaria besieged", era: "divided", kind: "siege", year: -842,
    date: "Elisha's time, the 800s BCE (the king of Israel is not named)",
    place: "a041bb3/samaria-1", where: "Samaria",
    a: ["israel"], b: ["aram"],
    sides: "Ben-hadad king of Syria against the king of Israel.",
    t: "Famine: an ass's head sold for eighty pieces of silver, and two mothers' terrible bargain. Four lepers at the gate find the Syrian camp empty, for the LORD had made them hear \"a noise of chariots\".",
    outcome: "The siege lifted; food sold at the gate as Elisha said.",
    evidence: [NO_EVIDENCE],
    refs: ["2ki 6:24-33", "2ki 7:1-20", "2ki 7:6"], key: "2ki 7:6", ids: ["elisha"], miracles: ["siege"],
  },
  {
    id: "beth-shemesh", n: "Amaziah and Jehoash at Beth-shemesh", s: "Beth-shemesh", era: "divided", kind: "battle", year: -790,
    date: "About 790 BCE (approximate)",
    place: "a3b5b53/beth-shemesh-1", where: "Beth-shemesh in Judah, then Jerusalem",
    a: ["judah"], b: ["israel"],
    sides: "Amaziah of Judah, proud after beating Edom in the valley of salt, against Jehoash of Israel.",
    t: "Jehoash answers Amaziah's challenge with a fable of a thistle and a cedar: \"tarry at home\". Amaziah will not hear; Judah is beaten and the king taken.",
    outcome: "Four hundred cubits of Jerusalem's wall broken down; Temple and palace treasures taken.",
    evidence: [NO_EVIDENCE],
    refs: ["2ki 14:7-14", "2ki 14:9-10", "2ch 25:17-24"], key: "2ki 14:9",
  },

  /* ----- Assyria and Babylon ----- */
  {
    id: "samaria-722", n: "The fall of Samaria", s: "Samaria falls", era: "empires", kind: "siege", year: -722,
    date: "722 BCE (some date the final capture to 720)",
    place: "a041bb3/samaria-1", where: "Samaria, capital of the northern kingdom",
    a: ["israel"], b: ["assyria"],
    sides: "Hoshea of Israel, who stopped tribute and looked to So king of Egypt, against Shalmaneser king of Assyria.",
    t: "Hoshea is imprisoned; Samaria is besieged three years and taken. Israel is carried away to Halah, Habor and the cities of the Medes, and others are brought in to settle Samaria. Kings gives a long theological reason.",
    outcome: "The end of the northern kingdom.",
    evidence: [
      "A Babylonian chronicle says Shalmaneser V \"ravaged\" Samaria. His successor Sargon II claims the capture in his own inscriptions and the deportation of 27,290 people (27,280 in another copy).",
    ],
    refs: ["2ki 17:3-6", "2ki 18:9-12", "2ki 17:7-23"], key: "2ki 17:6", ids: [],
  },
  {
    id: "lachish", n: "Sennacherib against Lachish", s: "Lachish", era: "empires", kind: "siege", year: -701,
    date: "701 BCE (\"the fourteenth year of king Hezekiah\")",
    place: "a3cc590/lachish", where: "Lachish, Judah's second city",
    a: ["judah"], b: ["assyria"],
    sides: "Sennacherib king of Assyria against Hezekiah's fortified cities.",
    numbers: "Hezekiah pays three hundred talents of silver and thirty of gold.",
    t: "Sennacherib takes \"all the fenced cities of Judah\". From Lachish he sends Tartan, Rabsaris and Rabshakeh to Jerusalem. Hezekiah sends word to Lachish: \"I have offended; return from me\".",
    outcome: "Lachish taken and its people deported.",
    evidence: [
      "The Lachish reliefs from Sennacherib's palace at Nineveh (British Museum) show the siege: ramps, battering rams, archers and slingers, and families led away.",
      "At Tel Lachish, David Ussishkin's excavations (1973-1987, with restoration into the 1990s) uncovered the Assyrian siege ramp of stones, a counter-ramp inside the wall, hundreds of arrowheads and sling stones, and the burnt destruction of the city's Level III.",
      "Sennacherib's annals (the Taylor and Oriental Institute prisms) claim 46 walled cities taken and tribute of thirty talents of gold and eight hundred of silver; they do not name Lachish, which the reliefs do.",
    ],
    refs: ["2ki 18:13-17", "2ki 18:14", "2ch 32:9", "isa 36:1-2"], key: "2ki 18:14", ids: ["hezekiah"],
  },
  {
    id: "jerusalem-701", n: "Sennacherib before Jerusalem", s: "Jerusalem 701", era: "empires", kind: "siege", year: -701,
    date: "701 BCE",
    place: "a15257a/jerusalem", where: "Jerusalem",
    a: ["judah"], b: ["assyria"],
    sides: "Hezekiah, with Isaiah, against Sennacherib's officers and army.",
    numbers: "\"An hundred fourscore and five thousand\" in the Assyrian camp.",
    t: "Rabshakeh speaks to the people on the wall in Hebrew. Hezekiah spreads the letter before the LORD; Isaiah answers that the king \"shall not come into this city, nor shoot an arrow there\". In the night the angel of the LORD strikes the camp, and Sennacherib goes home to Nineveh, where his sons kill him.",
    outcome: "Jerusalem not taken.",
    evidence: [
      "Sennacherib's annals say he shut Hezekiah up in Jerusalem \"like a bird in a cage\" and received tribute; they do not claim to have taken the city. Herodotus (2.141) tells an Egyptian story of mice gnawing the Assyrians' bowstrings. Sennacherib's murder by a son in 681 BCE is attested in Babylonian sources.",
      "Hezekiah's tunnel (2 Kgs 20:20), with the Siloam inscription found in 1880, and the Broad Wall in Jerusalem's Jewish Quarter (compare Isa 22:9-10) are usually dated to his preparations.",
    ],
    refs: ["2ki 18:17-19:37", "2ki 19:32-35", "isa 36:1-37:38", "2ch 32:1-22"], key: "2ki 19:32", ids: ["hezekiah", "isaiah"], miracles: ["sennacherib"],
  },
  {
    id: "megiddo", n: "Megiddo: the death of Josiah", s: "Megiddo", era: "empires", kind: "battle", year: -609,
    date: "609 BCE",
    place: "a8554e3/megiddo", where: "Megiddo",
    a: ["judah"], b: ["egypt"],
    sides: "Josiah of Judah against Pharaoh Necho, marching north to the Euphrates.",
    t: "Kings says only that Necho killed Josiah at Megiddo. Chronicles adds that Necho warned him, \"forbear thee from meddling with God\", that Josiah disguised himself, and that archers shot him; he died in Jerusalem and Jeremiah lamented him.",
    outcome: "Josiah killed; Judah becomes Egypt's vassal for a few years.",
    evidence: [
      "Babylonian chronicles show Egypt marching to help the last Assyrian king against Babylon at Harran in 609. The KJV's \"against the king of Assyria\" renders a Hebrew word ('al) that can also mean \"to\"; most modern translations read \"to\" in the light of the chronicles.",
    ],
    refs: ["2ki 23:29-30", "2ch 35:20-25"], key: "2ki 23:29", ids: ["josiah", "jeremiah"],
  },
  {
    id: "carchemish", n: "Carchemish", s: "Carchemish", era: "empires", kind: "battle", year: -605,
    date: "605 BCE, \"the fourth year of Jehoiakim\"",
    place: "af6c730/carchemish", where: "Carchemish on the Euphrates",
    a: ["babylon"], b: ["egypt"],
    sides: "Nebuchadnezzar, crown prince of Babylon, against Pharaoh Necho's army. Judah did not fight.",
    t: "Jeremiah's oracle on Egypt: \"Order ye the buckler and shield... Harness the horses\"; \"Let not the swift flee away... they shall stumble, and fall toward the north by the river Euphrates.\"",
    outcome: "Egypt beaten; Babylon becomes master of Syria and Judah. \"The king of Egypt came not again any more out of his land.\"",
    evidence: ["A Babylonian chronicle in the British Museum records the crown prince's victory over the Egyptian army at Carchemish in that year."],
    refs: ["jer 46:2-12", "2ki 24:7", "2ch 35:20"], key: "jer 46:6", ids: ["nebuchadnezzar", "jeremiah"],
  },
  {
    id: "jerusalem-597", n: "Jerusalem 597: Jehoiachin taken", s: "Jerusalem 597", era: "empires", kind: "siege", year: -597,
    date: "Spring 597 BCE",
    place: "a15257a/jerusalem", where: "Jerusalem",
    a: ["judah"], b: ["babylon"],
    sides: "Jehoiachin of Judah against Nebuchadnezzar's army, after his father Jehoiakim rebelled.",
    numbers: "Ten thousand captives; seven thousand men of might and a thousand craftsmen and smiths.",
    t: "The city is besieged; the young king goes out and surrenders. The Temple and palace treasures are taken, and the princes, soldiers and craftsmen are carried to Babylon, Ezekiel among them. Zedekiah is made king.",
    outcome: "The first great deportation.",
    evidence: [
      "The Babylonian Chronicle dates the capture to the second day of Adar in Nebuchadnezzar's seventh year (about 16 March 597 BCE): one of the most exactly dated events in the Bible. Ration tablets from Babylon list oil for \"Ya'ukin king of Judah\" and his sons (compare 2 Kgs 25:27-30).",
    ],
    refs: ["2ki 24:10-17", "2ki 24:14", "2ch 36:9-10"], key: "2ki 24:14", ids: ["nebuchadnezzar", "ezekiel"],
  },
  {
    id: "jerusalem-586", n: "Jerusalem 586: the city and Temple burned", s: "Jerusalem 586", era: "empires", kind: "siege", year: -586,
    date: "587 or 586 BCE (scholars differ on how to count the years)",
    place: "a15257a/jerusalem", where: "Jerusalem; Zedekiah is taken at the plains of Jericho and brought to Riblah",
    a: ["judah"], b: ["babylon"],
    sides: "Zedekiah of Judah against Nebuchadnezzar's army; Nebuzar-adan, captain of the guard, burns the city.",
    numbers: "Jeremiah counts 3,023, then 832, then 745 people deported: \"four thousand and six hundred\" in all.",
    t: "A siege of about eighteen months, and famine. The wall is breached; Zedekiah flees by night, is caught, sees his sons killed and is blinded. The Temple, the palace and the houses are burned and the walls broken down.",
    outcome: "The end of the kingdom of Judah; Lamentations mourns it.",
    evidence: [
      "The Lachish letters (ostraca found 1935) include one that says the writer can see the signals of Lachish but not Azekah (compare Jer 34:7). In Jerusalem, a burnt layer with arrowheads, the \"Burnt Room\" and the House of Ahiel in the City of David, and clay seals baked hard by the fire are widely tied to this destruction.",
    ],
    refs: ["2ki 25:1-21", "jer 39:1-10", "jer 52:4-30", "jer 52:28-30", "jer 34:7", "lam 1:1-3"], key: "2ki 25:9", ids: ["jeremiah", "nebuchadnezzar"],
  },
  {
    id: "gog", n: "Gog and Magog (prophecy)", s: "Gog", era: "empires", kind: "prophecy", prophetic: true,
    date: "A prophecy of Ezekiel in exile (500s BCE) about \"the latter years\"; not a battle that took place",
    where: "\"The mountains of Israel\"",
    a: ["israel"], b: ["gog"],
    sides: "Gog, \"the chief prince of Meshech and Tubal\", with Persia, Ethiopia, Libya, Gomer and Togarmah, against a land living in peace without walls.",
    t: "God brings Gog against Israel and fights him with earthquake, pestilence, hail, fire and brimstone; the weapons serve as firewood for seven years and the burying takes seven months. Revelation takes up the names after the thousand years.",
    outcome: "Gog falls on the mountains of Israel; \"the heathen shall know\".",
    evidence: [
      "A prophecy, not history. Jewish tradition speaks of a war of Gog and Magog before the messianic age; Christian readers differ between futurist readings and symbolic ones (the last enemies of God's people). The KJV's \"chief prince\" is read by some as \"prince of Rosh\".",
    ],
    refs: ["ezk 38:1-23", "ezk 38:2", "ezk 39:1-16", "rev 20:7-9"], key: "ezk 38:2", ids: ["ezekiel"],
  },

  /* ----- the Second Temple age ----- */
  {
    id: "sabbath", n: "The sabbath massacre and Mattathias' decision", s: "Sabbath", era: "second", kind: "battle", year: -167,
    date: "167 BCE (approximate)",
    where: "Hiding places in the wilderness of Judea",
    a: ["judah"], b: ["seleucids"],
    sides: "Faithful Jews in hiding against the king's troops, in the persecution of Antiochus IV Epiphanes.",
    numbers: "About a thousand people killed.",
    t: "Attacked on the sabbath, they will not fight or even block their caves: \"Let us die all in our innocency\". Mattathias and his friends decide: whoever attacks on the sabbath, \"we will fight against him\".",
    outcome: "The revolt's first rule of war; Jewish law later allowed defensive fighting on the sabbath.",
    evidence: ["Josephus (Antiquities 12.272-277) tells the same story, following 1 Maccabees."],
    refs: ["1ma 2:29-41", "1ma 2:37", "1ma 2:41", "1ma 2:15-28"], key: "1ma 2:41",
  },
  {
    id: "beth-horon-macc", n: "Judas at Beth-horon", s: "Beth-horon (Judas)", era: "second", kind: "battle", year: -166,
    date: "About 166 BCE",
    place: "a75b45e/beth-horon", where: "The ascent of Beth-horon, the pass of Joshua's battle",
    a: ["judah"], b: ["seleucids"],
    sides: "Judas Maccabeus against Apollonius (killed earlier, near Samaria), then Seron, a commander of the army of Syria.",
    numbers: "Judas' men are \"few\" and fasting; about eight hundred of Seron's men killed.",
    t: "His men ask how so few can fight so many. Judas answers that \"the victory of battle standeth not in the multitude of an host; but strength cometh from heaven\".",
    outcome: "Seron routed down the pass into the Philistine plain. Judas takes Apollonius' sword and uses it all his life.",
    evidence: ["Told also by Josephus (Antiquities 12.287-292)."],
    refs: ["1ma 3:10-24", "1ma 3:12", "1ma 3:18-19"], key: "1ma 3:19",
  },
  {
    id: "emmaus", n: "Emmaus", s: "Emmaus", era: "second", kind: "battle", year: -165,
    date: "About 165 BCE",
    where: "Emmaus in the Shephelah (usually Emmaus Nicopolis; the places index has only Luke's Emmaus, so no dot)",
    a: ["judah"], b: ["seleucids"],
    sides: "Judas against Nicanor and Gorgias, sent by Lysias.",
    numbers: "Forty thousand footmen and seven thousand horsemen sent; Judas with three thousand.",
    t: "Before the battle Judas sends home, \"according to the law\", those building houses, newly betrothed, planting vineyards, or afraid: the exemptions of Deuteronomy 20. Gorgias makes a night attack on an empty camp while Judas falls on the main camp at dawn.",
    outcome: "The camp taken; Gorgias' force flees when it sees the smoke.",
    evidence: ["Told also by Josephus (Antiquities 12.298-312)."],
    refs: ["1ma 3:38-4:25", "1ma 3:56", "1ma 4:6", "deu 20:5-8"], key: "1ma 3:56",
  },
  {
    id: "beth-zur", n: "Beth-zur and the Temple rededicated", s: "Beth-zur", era: "second", kind: "battle", year: -164,
    date: "About 164 BCE",
    place: "addba2a/beth-zur", where: "Beth-zur (Bethsura), on the road south of Jerusalem",
    a: ["judah"], b: ["seleucids"],
    sides: "Judas against Lysias.",
    numbers: "Lysias with sixty thousand footmen and five thousand horsemen; Judas with ten thousand.",
    t: "Judas prays, remembering David and Jonathan; Lysias withdraws to gather a larger army. Judas goes up to the Temple, cleanses it and builds a new altar.",
    outcome: "The Temple rededicated on the 25th of Casleu (Kislev): the eight days later kept as Hanukkah.",
    evidence: ["2 Maccabees and Josephus give accounts that differ in order and detail; 2 Maccabees places the rededication before Lysias' campaign."],
    refs: ["1ma 4:28-35", "1ma 4:36-59", "1ma 4:52-59"], key: "1ma 4:52",
  },
  {
    id: "beth-zacharias", n: "Beth-zacharias: Eleazar and the elephant", s: "Beth-zacharias", era: "second", kind: "battle", year: -162,
    date: "About 162 BCE",
    where: "Beth-zacharias, south of Jerusalem (not in the places index)",
    a: ["judah"], b: ["seleucids"],
    sides: "Judas against the boy-king Antiochus V and Lysias.",
    numbers: "\"An hundred thousand footmen, and twenty thousand horsemen, and two and thirty elephants\".",
    t: "The elephants are shown \"the blood of grapes and mulberries\" to rouse them, each with a wooden tower on its back. Eleazar, Judas' brother, runs under the largest, thinking the king is on it, stabs it and is crushed when it falls.",
    outcome: "Judas withdraws; Jerusalem besieged, until the king makes peace to deal with a rival.",
    evidence: [
      "War elephants were a Seleucid speciality. The KJV's \"two and thirty strong men\" on each beast is generally thought too many; scholars suppose a copying error, with three or four as a realistic crew.",
    ],
    refs: ["1ma 6:28-63", "1ma 6:30", "1ma 6:34-37", "1ma 6:43-46"], key: "1ma 6:43",
  },
  {
    id: "elasa", n: "Elasa: Judas falls", s: "Elasa", era: "second", kind: "battle", year: -160,
    date: "About 160 BCE",
    where: "Eleasa, north of Jerusalem (not in the places index)",
    a: ["judah"], b: ["seleucids"],
    sides: "Judas against Bacchides and Alcimus.",
    numbers: "Twenty thousand footmen and two thousand horsemen against three thousand, of whom only eight hundred stay.",
    t: "His men urge retreat; Judas will not: \"if our time be come, let us die manfully for our brethren\".",
    outcome: "Judas killed; his brothers Jonathan and Simon carry on. The lament: \"How is the valiant man fallen\".",
    evidence: ["Told also by Josephus (Antiquities 12.420-434)."],
    refs: ["1ma 9:1-22", "1ma 9:5-6", "1ma 9:10", "1ma 9:21"], key: "1ma 9:10",
  },
  {
    id: "pompey", n: "Pompey takes Jerusalem (not in the Bible)", s: "Pompey", era: "second", kind: "siege", year: -63, outside: true,
    date: "63 BCE",
    place: "a15257a/jerusalem", where: "Jerusalem: the Temple mount",
    a: ["judah"], b: ["rome"],
    sides: "The Roman general Pompey, invited into a civil war between the Hasmonean brothers Hyrcanus II and Aristobulus II, against Aristobulus' supporters holding the Temple mount.",
    t: "Hyrcanus' party opens the city; the Temple mount holds out about three months. Josephus says the Romans built their earthworks on sabbaths, when the defenders would not stop them, and took the mount on a fast day.",
    outcome: "Judea under Rome. Pompey enters the Holy of Holies but, Josephus says, touches nothing.",
    evidence: [
      "Josephus, Antiquities 14.54-79 and Jewish War 1.141-154; Tacitus, Histories 5.9. Josephus says about twelve thousand Jews died. The Psalms of Solomon 2 and 8 (not in the KJV) are widely read as a response.",
    ],
    refs: [],
  },
  {
    id: "jerusalem-70", n: "Jerusalem 70 CE: the Temple destroyed", s: "Jerusalem 70", era: "second", kind: "siege", year: 70, outside: true,
    date: "Spring to late summer 70 CE; the revolt began in 66",
    place: "a15257a/jerusalem", where: "Jerusalem",
    a: ["judah"], b: ["rome"],
    sides: "Titus with four legions against the Jewish factions in the city (John of Gischala, Simon bar Giora and the Zealots), who also fought one another.",
    numbers: "Josephus says 1,100,000 died and 97,000 were taken captive; historians consider these numbers far too high.",
    t: "The Bible does not narrate it, but Jesus' words are often read in its light: \"thine enemies shall cast a trench about thee\", \"there shall not be left one stone upon another\", \"Jerusalem compassed with armies\".",
    outcome: "The Temple burned; the city destroyed. Rome's Tenth Legion camps on the ruins.",
    evidence: [
      "Josephus, an eyewitness on the Roman side, tells the siege in Jewish War books 5 and 6: a wall of circumvallation, famine, and the Temple burned on the tenth of the month (Jewish tradition mourns it on the ninth of Av).",
      "The Arch of Titus in Rome shows the menorah carried in triumph. In Jerusalem the \"Burnt House\" and the street below the Temple mount buried under fallen stones bear witness to the destruction.",
    ],
    refs: ["luk 19:41-44", "luk 21:20-24", "mrk 13:1-2", "mat 24:1-2"], key: "luk 21:20", ids: ["jesus"],
  },
  {
    id: "masada", n: "Masada (not in the Bible)", s: "Masada", era: "second", kind: "siege", year: 73, outside: true,
    date: "73 or 74 CE (Josephus gives no year; inscriptions of the governor Flavius Silva suggest 74 to many scholars)",
    where: "Masada, Herod's fortress above the Dead Sea (not in the places index, which follows the Bible)",
    a: ["judah"], b: ["rome"],
    sides: "Sicarii under Eleazar ben Yair against the Tenth Legion under Flavius Silva.",
    numbers: "Josephus: 960 died; two women and five children survived.",
    t: "The Romans build a ramp up the western side. Josephus tells that on the last night Eleazar urged the defenders to die rather than be enslaved, and that they killed their families and one another.",
    outcome: "The fortress taken; the end of the revolt.",
    evidence: [
      "Josephus, Jewish War 7.252-406. The Roman camps, the siege wall and the ramp can still be seen. Yigael Yadin excavated the site in 1963-1965 and found, among much else, ostraca with names that he linked to the drawing of lots (one reads \"ben Yair\").",
      "Scholars debate Josephus' account: he was not there, and the speeches are his own composition in the style of ancient historians. Some (Shaye Cohen, 1982) think part of the garrison may have fought or fled; skeletal remains found in a cave are few and their identity is disputed. Nachman Ben-Yehuda's The Masada Myth (1995) studies how the story was used in the 20th century.",
    ],
    refs: [],
  },
];

/* ---------------- weapons and armies ---------------- */

export type Weapon = { id: string; name: string; hebrew?: string; t: string; refs: Ref[]; finds?: string };

export const WEAPONS: Weapon[] = [
  {
    id: "sling", name: "Sling", hebrew: "qela'",
    t: "A pouch on two cords, whirled and released: cheap, deadly in trained hands, and used by shepherds and armies alike. Benjamin's seven hundred left-handed slingers \"could sling stones at an hair breadth, and not miss\". David brought down Goliath with one. Uzziah stocked slings for his army.",
    refs: ["jdg 20:16", "1sa 17:40", "1sa 17:49-50", "1ch 12:2", "2ch 26:14", "2ki 3:25"],
    finds: "Hundreds of flint sling stones about the size of a tennis ball were found at Lachish from the siege of 701, and the Lachish reliefs show Assyrian slingers in the second rank behind the archers.",
  },
  {
    id: "bow", name: "Bow and arrows", hebrew: "qeshet, chets",
    t: "The bow killed Saul and Ahab from a distance. David taught Judah \"the use of the bow\" (the words in italics are the KJV's) through his lament. \"A bow of steel\" in the KJV is a bow of bronze in the Hebrew.",
    refs: ["1sa 31:3", "1ki 22:34", "2sa 1:18", "psa 18:34", "1ch 12:2", "gen 21:20"],
    finds: "The composite bow (wood, horn and sinew glued in layers) gave the range of the age. Bronze and iron arrowheads are among the commonest finds at destroyed cities, including the trilobate (three-bladed) arrowheads in Jerusalem's 586 layer.",
  },
  {
    id: "spear", name: "Spear and javelin", hebrew: "chanit, romach, kidon",
    t: "The chanit was the long spear; Saul twice threw his at David. Goliath's spear-staff was \"like a weaver's beam\", and its head weighed six hundred shekels of iron. Between his shoulders he carried a kidon, which the KJV calls a \"target\" and a \"shield\"; many translators now take it as a javelin, and the Dead Sea War Scroll describes the kidon as a sword.",
    refs: ["1sa 18:10-11", "1sa 19:10", "1sa 17:6-7", "1sa 17:45", "1sa 26:7", "num 25:7"],
    finds: "The \"weaver's beam\" may describe the thick shaft, or a throwing spear with a loop and cord like a weaver's heddle rod (Yigael Yadin's suggestion).",
  },
  {
    id: "sword", name: "Sword and dagger", hebrew: "chereb",
    t: "The commonest word for a weapon in the Old Testament. Ehud's two-edged blade was \"of a cubit length\". Goliath's sword was kept wrapped in a cloth behind the ephod at Nob. In Saul's time the Philistines allowed no smith in Israel, \"Lest the Hebrews make them swords or spears\", and the Israelites went down to them to sharpen their tools for a pim (KJV \"a file\").",
    refs: ["jdg 3:16", "1sa 21:9", "1sa 13:19-22"],
    finds: "Small stone weights inscribed pym (about two thirds of a shekel) have been found in Judah, explaining the word the KJV rendered \"file\". Whether there was a Philistine iron monopoly is now doubted: iron appears slowly at sites of many peoples around 1200-1000 BCE, and many scholars read the passage as about control of the smiths rather than a secret technology.",
  },
  {
    id: "armour", name: "Shield and armour", hebrew: "magen, tsinnah, shiryon",
    t: "The magen was a small round shield, the tsinnah a large one covering the body, often carried by a shield-bearer as Goliath's was. Goliath wore a bronze helmet, bronze greaves and a \"coat of mail\" (literally \"armour of scales\") weighing five thousand shekels. Saul's armour did not fit David. Solomon made two hundred great shields and three hundred smaller ones of beaten gold, which Shishak took. Paul's \"whole armour of God\" draws on Isaiah's picture of God's own armour of righteousness.",
    refs: ["1sa 17:5-7", "1sa 17:38-39", "1ki 10:16-17", "1ki 14:26-27", "2ch 26:14", "eph 6:11-17", "isa 59:17", "1th 5:8"],
    finds: "Goliath's weights, roughly: if a shekel was about 11.4 grams, the coat was about 57 kg (125 lb) and the spearhead about 7 kg (15 lb). Six cubits and a span is about 3 m (9 ft 9 in); the four cubits and a span of the Greek, a Dead Sea Scroll and Josephus is about 2 m (6 ft 9 in). Cubits and shekels varied, so these are estimates. Scale armour like his is shown in Egyptian and Assyrian art and found at Nuzi and elsewhere.",
  },
  {
    id: "chariots", name: "Chariots", hebrew: "rekeb, merkabah",
    t: "Pharaoh had six hundred chosen chariots. Canaanite \"chariots of iron\" held the plains against Judah and against Joseph's tribes; Sisera had nine hundred. Solomon had fourteen hundred chariots and twelve thousand horsemen in chariot cities. The Law tells the king not to \"multiply horses\", and the Psalms answer: \"Some trust in chariots, and some in horses: but we will remember the name of the LORD\".",
    refs: ["exo 14:7", "jos 17:16-18", "jdg 1:19", "jdg 4:3", "1ki 10:26", "1ki 4:26", "deu 17:16", "psa 20:7", "isa 31:1"],
    finds: "\"Chariots of iron\" are usually taken as wooden chariots with iron fittings. 1 Kgs 4:26 says forty thousand stalls of horses, 2 Chr 9:25 four thousand. The pillared buildings at Megiddo were once called Solomon's stables; others think them storehouses or barracks, and many date them to Ahab's time. 1 Kgs 10:28's \"linen yarn\" is read by most modern translators as Kue (Cilicia), a source of horses.",
  },
  {
    id: "horses", name: "Horses and cavalry",
    t: "Horses in the Bible are mostly war animals, not farm animals. Joshua and David hamstrung captured horses. Job paints the war horse that \"mocketh at fear\". \"The horse is prepared against the day of battle: but safety is of the LORD.\" Zechariah's king comes on an ass and cuts off the horse from Jerusalem.",
    refs: ["jos 11:6", "2sa 8:4", "job 39:19-25", "pro 21:31", "zec 9:9-10"],
    finds: "Mounted cavalry, rather than chariots, became important from the 800s BCE with the Assyrians.",
  },
  {
    id: "siege", name: "Siege works", hebrew: "matsor, solelah, kar",
    t: "Armies built bulwarks (matsor) and cast up mounds (solelah) against walls, and brought battering rams (kar). Deuteronomy allows only trees that do not bear fruit to be cut for siege works. Ezekiel acts out a siege on a tile, with fort, mount and rams. Isaiah promises Sennacherib will not \"cast a bank\" against Jerusalem.",
    refs: ["deu 20:19-20", "2sa 20:15", "ezk 4:1-2", "ezk 21:22", "2ki 19:32", "2ki 25:1", "jer 32:24"],
    finds: "The Assyrian ramp at Lachish, of tightly packed stones, is thought to be the oldest siege ramp known and the only surviving Assyrian one. Rome's ramp at Masada still stands. The \"engines\" Uzziah set on Jerusalem's towers to shoot arrows and great stones are read by some as protective screens on the battlements, since catapults are not known before about 400 BCE.",
  },
  {
    id: "walls", name: "Walls, gates and water", hebrew: "chomah, sha'ar",
    t: "Cities lived or died by their walls, gates and water. The gate was also the court and market. Nehemiah's builders worked with one hand and held a weapon in the other. Hezekiah stopped the springs outside the city and brought the water in by a tunnel, \"Why should the kings of Assyria come, and find much water?\" A woman on Thebez' tower killed Abimelech with a millstone.",
    refs: ["neh 4:17-18", "2ch 32:2-4", "2ch 32:30", "2ki 20:20", "isa 22:9-11", "jdg 9:50-54", "2ch 26:9"],
    finds: "Casemate walls (two parallel walls joined into rooms) and six-chambered gates at Hazor, Megiddo and Gezer were linked by Yigael Yadin to Solomon's building (1 Kgs 9:15); others (Israel Finkelstein's \"low chronology\") date them to the 800s. Water shafts at Megiddo, Hazor and Gibeon reached springs from inside the walls. Hezekiah's tunnel runs about 533 m; the Siloam inscription, found in 1880, tells how the two teams of diggers met.",
  },
];

export type Army = { id: string; name: string; kingdom: string; t: string; refs: Ref[] };

export const ARMIES: Army[] = [
  {
    id: "israel", name: "Israel and Judah", kingdom: "The united kingdom; Israel; Judah",
    t: "First a tribal levy of men \"from twenty years old and upward\", called out by trumpet; then Saul's standing band of three thousand, David's mighty men and his foreign guard (the Cherethites and Pelethites, often taken as Cretans and Philistines), and Chronicles' twelve monthly divisions of 24,000. Kings later built fortresses and stockpiled weapons.",
    refs: ["num 1:3", "num 10:9", "1sa 13:2", "2sa 23:8-39", "2sa 8:18", "1ch 27:1", "2ch 26:11-15"],
  },
  {
    id: "egypt", name: "Egypt", kingdom: "Egypt: the New Kingdom; Egypt: the later dynasties",
    t: "The New Kingdom fought with chariots and archers (at Kadesh, about 1274 BCE, against the Hittites). The Merneptah Stele (about 1208 BCE) names Israel. In the Bible Egypt is the chariot power of the exodus, Shishak's raiders, the ally that fails (\"the staff of this bruised reed\") and Necho's army at Megiddo and Carchemish.",
    refs: ["exo 14:7", "1ki 14:25", "2ki 18:21", "isa 31:1", "jer 46:2"],
  },
  {
    id: "philistia", name: "The Philistines", kingdom: "Philistia",
    t: "Part of the Sea Peoples who settled the southern coast about 1175 BCE; Ramesses III's reliefs at Medinet Habu show them with plumed or reed headdresses, round shields and ox-carts. Five cities with five lords; chariots, champions in single combat, and garrisons in the hills.",
    refs: ["1sa 6:17", "1sa 13:5", "1sa 17:4", "1sa 13:3"],
  },
  {
    id: "aram", name: "Aram-Damascus", kingdom: "Aram-Damascus",
    t: "Israel's northern rival in the 800s: chariots and \"thirty and two captains\" of chariots, and long wars over Ramoth-gilead. Allied with Ahab against Assyria at Qarqar; Hazael's power is remembered in the Tel Dan Stele.",
    refs: ["1ki 20:1", "1ki 22:31", "2ki 8:12", "2ki 13:3-7"],
  },
  {
    id: "assyria", name: "Assyria", kingdom: "Assyria",
    t: "The first great professional army of the region, enlarged under Tiglath-pileser III (745-727 BCE): infantry, archers with shield-bearers, cavalry, chariots, engineers with rams and ramps, and a policy of deporting conquered peoples. Isaiah calls Assyria \"the rod of mine anger\" and pictures its army: \"none shall be weary nor stumble among them\".",
    refs: ["isa 10:5-15", "isa 5:26-29", "2ki 15:29", "2ki 17:6", "2ki 18:13"],
  },
  {
    id: "babylon", name: "Babylon", kingdom: "Babylon",
    t: "Nebuchadnezzar II's army broke Egypt at Carchemish and took Jerusalem twice. Habakkuk describes the Chaldeans' horses \"swifter than the leopards\" and their way with fortresses: \"they shall heap dust, and take it\".",
    refs: ["hab 1:6-10", "jer 46:2", "2ki 24:10-11", "2ki 25:1-4"],
  },
  {
    id: "persia", name: "Persia", kingdom: "Persia",
    t: "The Bible tells of no Persian battle against Israel: Cyrus is the LORD's \"anointed\" who lets the exiles go home. Herodotus describes an elite guard of ten thousand, the Immortals. Esther tells of the Jews allowed to defend themselves in the empire's provinces.",
    refs: ["isa 45:1", "ezr 1:1-4", "est 8:11", "est 9:16"],
  },
  {
    id: "seleucids", name: "The Seleucids", kingdom: "The Seleucids",
    t: "Heirs of Alexander in Syria: a Macedonian-style phalanx of long pikes, cavalry and war elephants. Their attempt to suppress Judaism under Antiochus IV sparked the Maccabean revolt.",
    refs: ["1ma 1:16-20", "1ma 6:30-37", "1ma 3:38-41"],
  },
  {
    id: "rome", name: "Rome", kingdom: "Rome",
    t: "In the 1st century a legion was about 5,000 to 6,000 heavy infantry in ten cohorts, each under centurions, with auxiliaries. The Gospels and Acts know centurions well (two are praised for their faith), a cohort called \"the Italian band\", and the word itself: the man possessed by \"Legion\". Josephus describes the army in detail (Jewish War 3.70-107). The Tenth Legion, Fretensis, was stationed at Jerusalem after 70.",
    refs: ["mat 8:5-10", "act 10:1-2", "mrk 5:9", "mat 26:53", "luk 3:14"],
  },
];

/** How scholars talk about the large numbers. */
export const NUMBERS_NOTE: View[] = [
  { who: "What the text gives", t: "This page gives every number as the KJV has it. Some are very large: 400,000 against Benjamin, a million under Zerah, 500,000 killed at Zemaraim, the 603,550 men of the census.", refs: ["jdg 20:17", "2ch 14:9", "2ch 13:17", "num 1:46"] },
  { who: "The word 'eleph", t: "The Hebrew 'eleph means \"thousand\" but also a clan or a military unit. George Mendenhall (1958) and Colin Humphreys (1998) proposed reading some numbers as counts of units, which would make the armies far smaller; others note that the census totals are summed as thousands, which they take to count against that reading.", refs: ["jdg 6:15", "num 1:46"] },
  { who: "Copying differences", t: "Parallel texts sometimes disagree: seven hundred or seven thousand chariots, thirty thousand or three thousand. Many scholars think some numbers were miscopied over centuries.", refs: ["2sa 10:18", "1ch 19:18", "1sa 13:5"] },
  { who: "Ancient war reports", t: "Assyrian, Egyptian and Moabite inscriptions also round up and inflate, and later copies of one king's report can give bigger numbers than earlier ones (Shalmaneser III's for Qarqar). Many scholars read biblical numbers in that setting; others defend them as accurate or read them as symbolic of completeness." },
];

/* ---------------- war in the text and the traditions ---------------- */

export const GOD_FIGHTS: Line[] = [
  { t: "\"The LORD shall fight for you, and ye shall hold your peace\": at the Red Sea Israel does not fight at all. Moses' song calls God \"a man of war\".", refs: ["exo 14:14", "exo 15:3"] },
  { t: "\"The LORD of hosts\" (YHWH Tseva'ot) first appears at Shiloh in 1 Samuel. The \"hosts\" can be Israel's armies, the armies of heaven, or the stars; the title is used hundreds of times, most of all in the prophets.", refs: ["1sa 1:3", "1sa 17:45", "isa 6:3"] },
  { t: "Before Jericho the captain of the LORD's host does not answer Joshua's question, \"Art thou for us, or for our adversaries?\", with either: \"Nay; but as captain of the host of the LORD am I now come.\"", refs: ["jos 5:13-15"] },
  { t: "Victory with few, so that Israel cannot boast: Gideon's three hundred, Jonathan's \"by many or by few\", Asa's prayer, and Judas Maccabeus' \"strength cometh from heaven\".", refs: ["jdg 7:2", "1sa 14:6", "2ch 14:11", "1ma 3:19"] },
  { t: "Jehoshaphat's singers: \"the battle is not yours, but God's\". David to Goliath: \"the battle is the LORD's\".", refs: ["2ch 20:15", "2ch 20:21-22", "1sa 17:47"] },
  { t: "The same God fights against Israel when it is unfaithful: the ark does not save at Aphek, and the prophets read Assyria and Babylon as his instruments.", refs: ["1sa 4:3-11", "isa 10:5-6", "jer 21:4-5"] },
  { t: "\"Not by might, nor by power, but by my spirit, saith the LORD of hosts.\"", refs: ["zec 4:6"] },
];

export const LAWS: { name: string; t: string; refs: Ref[] }[] = [
  { name: "The priest speaks first", t: "Before battle a priest tells the army not to fear, \"For the LORD your God is he that goeth with you\".", refs: ["deu 20:1-4"] },
  { name: "Who goes home", t: "Officers send home the man who has built a house and not dedicated it, planted a vineyard and not eaten from it, or betrothed a wife and not married her, and the man who is afraid, \"lest his brethren's heart faint as well as his heart\". A newly married man is free of war for a year. Judas Maccabeus applied these exemptions before Emmaus.", refs: ["deu 20:5-9", "deu 24:5", "1ma 3:56"] },
  { name: "Offer peace first", t: "A city is to be offered peace before it is besieged; if it accepts, its people become tributaries. Distant cities that refuse may be fought; the cities of the land's seven nations are set apart for herem.", refs: ["deu 20:10-18"] },
  { name: "Spare the fruit trees", t: "\"Thou shalt not destroy the trees thereof... for the tree of the field is man's life\": only trees that do not bear food may be cut for siege works. (In Moab's revolt the kings did the opposite.)", refs: ["deu 20:19-20", "2ki 3:19", "2ki 3:25"] },
  { name: "The camp kept clean", t: "The camp is to be holy, with rules for cleanliness, \"For the LORD thy God walketh in the midst of thy camp\".", refs: ["deu 23:9-14"] },
  { name: "Women taken captive", t: "A captive woman taken as a wife is given a month to mourn her parents and may not be sold or treated as a slave if sent away. Readers differ on whether this law limited or permitted an ancient practice.", refs: ["deu 21:10-14"] },
  { name: "Sharing the spoil", t: "Spoil is divided between those who fought and the congregation; David makes it a statute that those who guard the baggage share equally with those who fight.", refs: ["num 31:27", "1sa 30:24-25"] },
  { name: "Trumpets", t: "Silver trumpets sound the alarm for war, \"and ye shall be remembered before the LORD your God\".", refs: ["num 10:9"] },
  { name: "The season of war", t: "\"At the time when kings go forth to battle\": spring, after the rains. That spring David stayed home.", refs: ["2sa 11:1"] },
];

export const HEREM = {
  intro: [
    { t: "Herem means something set apart, \"devoted\", to God: either given to the sanctuary or destroyed. In war the KJV renders it \"utterly destroy\". It is commanded against the seven nations of Canaan and against Amalek, and carried out at Jericho and elsewhere.", refs: ["deu 7:1-2", "deu 20:16-18", "jos 6:17-21", "1sa 15:3"] },
    { t: "These are among the most difficult texts in the Bible, for Jewish and Christian readers alike. What follows sets out the main ways they have been read, attributed and not ranked. It is not a defence and not an attack." },
    { t: "The texts themselves give reasons: the nations' wickedness, not Israel's righteousness; the danger of their gods; and \"the iniquity of the Amorites is not yet full\" as a reason for waiting. The same root names Hormah, and Mesha of Moab used it of his own war against Israel.", refs: ["deu 9:4-5", "deu 20:18", "gen 15:16", "num 21:3"] },
  ] as Line[],
  readings: [
    { who: "Hyperbole in ancient war reports", t: "Scholars such as K. Lawson Younger (Ancient Conquest Accounts, 1990) argue that ancient Near Eastern annals routinely describe total annihilation in stock phrases while the enemy survives. Joshua says all were destroyed, yet Joshua and Judges also say the Canaanites remained and lived among Israel. Some Christian writers (Paul Copan and Matthew Flannagan, 2014) build on this; critics answer that the commands still say what they say.", refs: ["jos 10:40", "jos 15:63", "jdg 1:21", "jdg 1:27-28"] },
    { who: "Limited to that time and those nations (Jewish tradition)", t: "The rabbis restricted herem to the seven nations and to Amalek. Maimonides rules that peace must be offered even to the seven nations (Laws of Kings 6:1, following a midrash that Joshua sent letters offering peace), and the Mishnah (Yadayim 4:4) holds that Sennacherib mixed the nations, so the ancient peoples can no longer be identified. Amalek came to be read by many as a name for absolute evil rather than a living people.", refs: ["deu 20:10", "deu 25:17-19"] },
    { who: "Limited and unique (some Christian readers)", t: "Others read herem as a one-time judgment tied to the land and that age, not a pattern to copy; Christopher J. H. Wright (The God I Don't Understand, 2008) is one example. Augustine treated wars God commanded as just because God commanded them (Questions on the Heptateuch 6.10).", refs: ["deu 9:5"] },
    { who: "Spiritual readings", t: "Origen's Homilies on Joshua (3rd century) read the wars as pictures of the soul's battle against sin, partly because he would not read them literally as examples for Christians. Many preachers have read them this way since.", refs: ["eph 6:12"] },
    { who: "Historical-critical scholars", t: "Many date the conquest stories to centuries after the events (often the 600s BCE, with the Deuteronomistic history), and note that archaeology does not show a sweeping conquest in the late Bronze Age. On this view herem is a later theological idea of loyalty written back into the past; some see that as easing the moral problem, others not." },
    { who: "Readers who reject the texts' picture of God", t: "Some readers, Jewish and Christian, hold that these passages reflect their writers' time rather than God's character; Eric Seibert (Disturbing Divine Behavior, 2009) distinguishes the God of the text from the God revealed in Jesus. Others respond that this sets parts of Scripture against each other." },
  ] as View[],
};

export const PEACE: Line[] = [
  { t: "\"They shall beat their swords into plowshares, and their spears into pruninghooks: nation shall not lift up sword against nation, neither shall they learn war any more.\" The same words are in Isaiah and Micah; Micah adds \"every man under his vine and under his fig tree\".", refs: ["isa 2:4", "mic 4:3-4"] },
  { t: "Joel reverses it in a call to the nations: \"Beat your plowshares into swords\".", refs: ["jol 3:10"] },
  { t: "\"He maketh wars to cease unto the end of the earth; he breaketh the bow\". Hosea: \"I will break the bow and the sword and the battle out of the earth\".", refs: ["psa 46:9", "hos 2:18"] },
  { t: "\"A time of war, and a time of peace.\"", refs: ["ecc 3:8"] },
  { t: "David may not build the Temple because he \"hast shed blood abundantly\".", refs: ["1ch 22:8"] },
  { t: "\"Blessed are the peacemakers\"; \"resist not evil\"; \"love your enemies\".", refs: ["mat 5:9", "mat 5:39", "mat 5:44"] },
  { t: "To Peter in Gethsemane: \"Put up again thy sword into his place: for all they that take the sword shall perish with the sword.\" Luke tells of the servant's ear healed.", refs: ["mat 26:51-52", "luk 22:49-51"] },
  { t: "John the Baptist tells soldiers to do violence to no one and be content with their wages; he does not tell them to leave the army.", refs: ["luk 3:14"] },
  { t: "\"If it be possible... live peaceably with all men\"; \"the weapons of our warfare are not carnal\"; \"we wrestle not against flesh and blood\".", refs: ["rom 12:18-21", "2co 10:3-4", "eph 6:12"] },
  { t: "Revelation's rider on the white horse makes war in righteousness, but the sword comes \"out of his mouth\".", refs: ["rev 19:11-15"] },
];

export const TRADITIONS: { title: string; views: View[] }[] = [
  {
    title: "Christian traditions",
    views: [
      { who: "Early Christian writers", t: "Many early writers were wary of soldiering. Tertullian (On Idolatry 19): in disarming Peter, the Lord \"unbelted every soldier\". Origen (Against Celsus 8.73) said Christians help the emperor by prayer rather than by fighting. Yet Christians did serve in the army by the late 2nd century.", refs: ["mat 26:52"] },
      { who: "Just war: Augustine", t: "Augustine (4th-5th century) argued that war can be just when waged by proper authority to restrain wrong and restore peace, and with love even for the enemy: \"we go to war that we may have peace\" (Letter 189 to Boniface).", refs: ["rom 13:4"] },
      { who: "Just war: Aquinas", t: "Thomas Aquinas (Summa Theologiae II-II, question 40) set out three conditions: the authority of the ruler, a just cause, and a right intention. Later writers added rules for how war is fought: sparing non-combatants and keeping force proportionate. This is the main tradition of the Catholic and most Protestant churches; Orthodox churches have generally not adopted a formal just war doctrine and speak of war as at best a lesser evil." },
      { who: "Peace churches", t: "The Anabaptists' Schleitheim Confession (1527) placed the sword \"outside the perfection of Christ\"; Mennonites, Amish and the Church of the Brethren continue that refusal. The Quakers' declaration to Charles II (dated 1660 old style; January 1661) says: \"We utterly deny all outward wars and strife\".", refs: ["mat 5:39", "mat 5:44"] },
    ],
  },
  {
    title: "Jewish tradition",
    views: [
      { who: "Commanded and optional war", t: "The Mishnah (Sotah 8:7) distinguishes milchemet mitzvah, a commanded war from milchemet reshut, an optional war. The Talmud (Sotah 44b) gives Joshua's wars as the example of the first and David's wars of expansion as the example of the second; Maimonides adds the war on Amalek and the defence of the people of Israel when attacked. The exemptions of Deuteronomy 20 apply only to optional war; in a commanded war \"even a bridegroom from his chamber\" goes out.", refs: ["deu 20:5-8", "deu 24:5"] },
      { who: "Who may declare war", t: "An optional war needs the consent of the great Sanhedrin of seventy-one (Mishnah Sanhedrin 1:5). Maimonides gathers the laws of war in the Mishneh Torah, Laws of Kings chapters 5-7, including offering peace first and leaving one side of a besieged city open for those who wish to flee." },
      { who: "The sabbath", t: "Mattathias' decision to fight when attacked on the sabbath became accepted law: saving life overrides the sabbath, and the Talmud permits defence on it.", refs: ["1ma 2:41"] },
    ],
  },
  {
    title: "Islamic tradition, briefly",
    views: [
      { who: "The Qur'an", t: "\"Fight in the way of Allah against those who fight against you, but begin not hostilities. Lo! Allah loveth not aggressors.\" And: \"if they incline to peace, incline thou also to it\" (Pickthall). Muslim jurists developed detailed rules of war from these and other verses; how the verses around 2:190 relate to one another is discussed by commentators.", refs: ["q 2:190", "q 2:192", "q 8:61"] },
      { who: "Restraint in war", t: "Abu Bakr's instructions to his army, as reported in Malik's Muwatta, forbid killing women, children and the old and cutting down fruit-bearing trees, a parallel often noted with Deuteronomy 20:19.", refs: ["deu 20:19"] },
    ],
  },
];

export const QUESTIONS: string[] = [
  "At Jericho the captain of the LORD's host answers \"Nay\" when Joshua asks whose side he is on. What does that answer change about how the rest of the war stories read?",
  "Gideon's army is cut from 32,000 to 300 \"lest Israel vaunt themselves\". Where else does the Bible tie victory to having fewer, and why might that matter?",
  "Deuteronomy sends home the man with a new house, a new vineyard or a new bride, and the man who is afraid. What does that say about what war costs and who should bear it?",
  "\"Spare the fruit trees\" is a law about a siege. What other limits on war do you find in the text, and where are they broken?",
  "Herem is one of the hardest subjects in the Bible. Which of the ways of reading it do you find most honest to the text, and what questions does it leave open for you?",
  "The ark does not save Israel at Aphek, and the prophets call Assyria the LORD's rod. How do these stories complicate the idea that God is simply on Israel's side?",
  "Isaiah's \"swords into plowshares\" and Joel's \"plowshares into swords\" sit in the same Bible. How do you hold them together?",
  "Jesus tells Peter to put away his sword, and John the Baptist tells soldiers to be content with their wages. How have Christians come to both the just war tradition and the peace churches from the same Gospels?",
];
